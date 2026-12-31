import { describe, expect, it } from 'vitest';
import {
  SPOTIFY_AUTHORIZE_URL,
  SPOTIFY_SCOPES,
  SPOTIFY_STATE_KEY,
  buildSpotifyAuthorizeUrl,
  cleanSpotifyUrl,
  prepareSpotifyConnect,
  readSpotifyCallback,
  spotifyRedirectUri,
} from './spotifyConnect';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe('spotifyConnect', () => {
  it('construye la URL de autorización con los permisos y redirectUri de /perfil', () => {
    const redirectUri = spotifyRedirectUri('https://spotter.example/');
    expect(redirectUri).toBe('https://spotter.example/perfil');

    const url = new URL(
      buildSpotifyAuthorizeUrl({ clientId: 'cid-1', redirectUri, state: 'st-42' }),
    );
    expect(`${url.origin}${url.pathname}`).toBe(SPOTIFY_AUTHORIZE_URL);
    expect(url.searchParams.get('client_id')).toBe('cid-1');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('redirect_uri')).toBe('https://spotter.example/perfil');
    expect(url.searchParams.get('scope')).toBe(SPOTIFY_SCOPES);
    expect(url.searchParams.get('state')).toBe('st-42');
  });

  it('guarda state y acepta la vuelta solo si el state coincide', () => {
    const storage = memoryStorage();
    const url = new URL(prepareSpotifyConnect('cid-1', 'https://spotter.example/perfil', storage));
    const state = url.searchParams.get('state')!;
    expect(storage.getItem(SPOTIFY_STATE_KEY)).toBe(state);

    expect(readSpotifyCallback(`?code=abc999&state=${state}`, storage)).toEqual({
      kind: 'code',
      code: 'abc999',
    });
    expect(storage.getItem(SPOTIFY_STATE_KEY)).toBeNull();
  });

  it('detecta cancelación, state distinto o falta de código', () => {
    const storage = memoryStorage();
    storage.setItem(SPOTIFY_STATE_KEY, 'esperado');
    expect(readSpotifyCallback('?error=access_denied&state=esperado', storage)).toEqual({
      kind: 'cancelled',
    });

    storage.setItem(SPOTIFY_STATE_KEY, 'esperado');
    expect(readSpotifyCallback('?code=abc&state=otro', storage)).toEqual({ kind: 'invalid' });

    storage.setItem(SPOTIFY_STATE_KEY, 'esperado');
    expect(readSpotifyCallback('?state=esperado', storage)).toEqual({ kind: 'invalid' });

    expect(readSpotifyCallback('', storage)).toEqual({ kind: 'none' });
  });

  it('limpia solo los parámetros de Spotify de la URL', () => {
    expect(cleanSpotifyUrl('/perfil', '?code=a&state=b&tab=1', '#top')).toBe('/perfil?tab=1#top');
    expect(cleanSpotifyUrl('/perfil', '?error=access_denied', '')).toBe('/perfil');
  });
});
