import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSession, saveSession } from '../auth/session';
import type { Session } from '../auth/session';
import { api, restoreSession } from './client';

const user = { _id: 'u1', name: 'Ana', email: 'ana@example.com', role: 'USER' } as const;
const session: Session = { token: 'viejo', user };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

let fetchMock: ReturnType<typeof vi.fn>;

function call(index: number): { path: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls[index] as [string, RequestInit];
  return { path: new URL(url).pathname, init };
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  saveSession(null);
  vi.unstubAllGlobals();
});

describe('cookie del refresh token', () => {
  it('el login manda y recibe cookies', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { token: 't', user }));

    await api.login({ email: 'ana@example.com', password: 'x' });

    expect(call(0).path).toBe('/auth/login');
    expect(call(0).init.credentials).toBe('include');
  });

  it('cerrar sesión llama a POST /auth/logout con la cookie', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await api.logout();

    expect(call(0).path).toBe('/auth/logout');
    expect(call(0).init.method).toBe('POST');
    expect(call(0).init.credentials).toBe('include');
  });

  it('las llamadas que no son de /auth no mandan cookies', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, { user }));

    await api.me();

    expect(call(0).path).toBe('/users/me');
    expect(call(0).init.credentials).toBeUndefined();
  });

  it('renueva un token caducado con la cookie y sin refreshToken en el cuerpo', async () => {
    saveSession(session);
    fetchMock
      .mockResolvedValueOnce(json(401, { message: 'caducado', code: 'TOKEN_EXPIRED' }))
      .mockResolvedValueOnce(json(200, { token: 'nuevo' }))
      .mockResolvedValueOnce(json(200, { user }));

    await api.me();

    expect(call(1).path).toBe('/auth/refresh');
    expect(call(1).init.method).toBe('POST');
    expect(call(1).init.credentials).toBe('include');
    expect(call(1).init.body).toBeUndefined();
    expect(new Headers(call(2).init.headers).get('Authorization')).toBe('Bearer nuevo');
    expect(loadSession()?.token).toBe('nuevo');
  });
});

describe('restoreSession', () => {
  it('recarga la página: pide token con la cookie y recupera al usuario', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { token: 'nuevo' }))
      .mockResolvedValueOnce(json(200, { user }));

    await restoreSession();

    expect(call(0).path).toBe('/auth/refresh');
    expect(call(0).init.credentials).toBe('include');
    expect(call(0).init.body).toBeUndefined();
    expect(call(1).path).toBe('/users/me');
    expect(loadSession()).toEqual({ token: 'nuevo', user });
  });

  it('la sesión caducó: recibe 401 y se queda sin sesión', async () => {
    fetchMock.mockResolvedValueOnce(json(401, { message: 'Falta', code: 'TOKEN_MISSING' }));

    await expect(restoreSession()).resolves.toBeUndefined();

    expect(loadSession()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sin red se queda sin sesión en vez de romper', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

    await expect(restoreSession()).resolves.toBeUndefined();

    expect(loadSession()).toBeNull();
  });
});

describe('entrenamiento compartido (público)', () => {
  it('se lee sin sesión: sin token, sin cookies y sin intentar refrescar', async () => {
    saveSession(null);
    fetchMock.mockResolvedValueOnce(json(200, { session: { user: { name: 'Marta' }, exercises: [] } }));

    const { session } = await api.sharedSession('abc/1');

    expect(session.user.name).toBe('Marta');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(call(0).path).toBe('/shared/sessions/abc%2F1');
    expect(call(0).init.method).toBe('GET');
    expect(new Headers(call(0).init.headers).has('Authorization')).toBe(false);
    expect(call(0).init.credentials).toBeUndefined();
  });

  it('un enlace que ya no existe da un ApiError 404 y no toca la sesión', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(404, { message: 'not found' }));

    await expect(api.sharedSession('viejo')).rejects.toMatchObject({ status: 404 });
    expect(loadSession()).toEqual(session);
  });
});
