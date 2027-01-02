// Lógica OAuth de conexión con Spotify en la web: prepara la URL con state y valida la vuelta.
// Los tokens nunca pasan por la web: aquí solo se obtiene el code y se manda a la API.

export const SPOTIFY_AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
export const SPOTIFY_SCOPES = 'user-read-recently-played playlist-read-private';
export const SPOTIFY_STATE_KEY = 'spotter.spotify.state';

export type SpotifyCallback =
  | { kind: 'none' }
  | { kind: 'cancelled' }
  | { kind: 'invalid' }
  | { kind: 'code'; code: string };

export function spotifyRedirectUri(origin: string): string {
  return `${origin.replace(/\/$/, '')}/perfil`;
}

export function buildSpotifyAuthorizeUrl({
  clientId,
  redirectUri,
  state,
}: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: SPOTIFY_SCOPES,
    state,
  });
  return `${SPOTIFY_AUTHORIZE_URL}?${params.toString()}`;
}

function randomState(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Genera el state, lo guarda en sessionStorage para comprobar la vuelta y devuelve la URL de Spotify
export function prepareSpotifyConnect(
  clientId: string,
  redirectUri: string,
  storage: Pick<Storage, 'setItem'>,
): string {
  const state = randomState();
  storage.setItem(SPOTIFY_STATE_KEY, state);
  return buildSpotifyAuthorizeUrl({ clientId, redirectUri, state });
}

// Lee la vuelta de Spotify (?code=...&state=... o ?error=...). Borra el state guardado al comprobarlo
export function readSpotifyCallback(
  search: string,
  storage: Pick<Storage, 'getItem' | 'removeItem'>,
): SpotifyCallback {
  const params = new URLSearchParams(search);
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');

  if (!code && !state && !error) return { kind: 'none' };

  const expected = storage.getItem(SPOTIFY_STATE_KEY);
  storage.removeItem(SPOTIFY_STATE_KEY);

  if (error === 'access_denied') return { kind: 'cancelled' };
  if (error) return { kind: 'invalid' };
  if (!expected || !state || state !== expected) return { kind: 'invalid' };
  if (!code || !code.trim()) return { kind: 'invalid' };

  return { kind: 'code', code: code.trim() };
}

// Limpia los parámetros de Spotify de la dirección conservando el resto de la URL
export function cleanSpotifyUrl(pathname: string, search: string, hash: string): string {
  const params = new URLSearchParams(search);
  params.delete('code');
  params.delete('state');
  params.delete('error');
  const rest = params.toString();
  return `${pathname}${rest ? `?${rest}` : ''}${hash}`;
}
