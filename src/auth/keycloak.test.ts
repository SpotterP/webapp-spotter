import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import {
  codeChallenge,
  exchangeKeycloakCode,
  isKeycloakCallback,
  prepareKeycloakLogin,
} from './keycloak';

const config = { url: 'http://kc', realm: 'spotter', clientId: 'spotter-app' };
const redirect = 'http://localhost:5173/login';

// sessionStorage de mentira: los tests corren en Node
function memory(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  } as Storage;
}

async function start(storage: Storage) {
  return new URL(await prepareKeycloakLogin(redirect, '/plan', storage, config));
}

function tokenReply(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('entrar con Keycloak', () => {
  it('calcula el code_challenge del ejemplo del RFC 7636', async () => {
    expect(await codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('va a Keycloak con PKCE y cambia el code por el access token', async () => {
    const storage = memory();
    const url = await start(storage);

    expect(url.pathname).toBe('/realms/spotter/protocol/openid-connect/auth');
    expect(url.searchParams.get('redirect_uri')).toBe(redirect);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');

    const fetchMock = tokenReply(200, { access_token: 'at' });
    const search = `?state=${url.searchParams.get('state')}&code=abc`;

    expect(await exchangeKeycloakCode(search, redirect, storage, config)).toEqual({
      accessToken: 'at',
      from: '/plan',
    });
    const body = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(body.get('code')).toBe('abc');
    expect(await codeChallenge(body.get('code_verifier')!)).toBe(
      url.searchParams.get('code_challenge'),
    );
  });

  it('con otro state no pide ningún token', async () => {
    const storage = memory();
    await start(storage);
    const fetchMock = tokenReply(200, { access_token: 'at' });

    await expect(
      exchangeKeycloakCode('?state=otro&code=abc', redirect, storage, config),
    ).rejects.toMatchObject({ reason: 'failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('distingue cancelar de un error y del code que no vale', async () => {
    const cases = [
      ['error=access_denied', 'cancelled'],
      ['error=server_error', 'failed'],
      ['code=caducado', 'failed'],
    ];

    for (const [query, reason] of cases) {
      const storage = memory();
      const url = await start(storage);
      tokenReply(400, { error: 'invalid_grant' });
      const search = `?state=${url.searchParams.get('state')}&${query}`;

      await expect(
        exchangeKeycloakCode(search, redirect, storage, config),
      ).rejects.toMatchObject({ reason });
    }
  });

  it('el state se gasta: la misma vuelta no sirve dos veces', async () => {
    const storage = memory();
    const url = await start(storage);
    const search = `?state=${url.searchParams.get('state')}&code=abc`;
    tokenReply(200, { access_token: 'at' });
    await exchangeKeycloakCode(search, redirect, storage, config);

    await expect(exchangeKeycloakCode(search, redirect, storage, config)).rejects.toMatchObject({
      reason: 'failed',
    });
  });

  it('solo reconoce como vuelta las direcciones con state y code o error', () => {
    expect(isKeycloakCallback('?state=a&code=b')).toBe(true);
    expect(isKeycloakCallback('?state=a&error=access_denied')).toBe(true);
    expect(isKeycloakCallback('?code=b')).toBe(false);
    expect(isKeycloakCallback('')).toBe(false);
  });

  it('la API recibe el access token en POST /auth/keycloak', async () => {
    const fetchMock = tokenReply(200, { token: 't', user: {} });

    await api.keycloakLogin({ accessToken: 'at' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(url as string).pathname).toBe('/auth/keycloak');
    expect(init.body).toBe(JSON.stringify({ accessToken: 'at' }));
    expect(init.credentials).toBe('include');
  });
});
