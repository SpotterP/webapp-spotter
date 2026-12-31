// Conectar la cuenta de Spotter con Strava desde Perfil (OAuth de Strava, código de autorización).
// Lógica pura: la tarjeta de Perfil la usa y sus pruebas van en stravaConnect.test.ts.
//
// Los tokens de Strava nunca llegan a la web: aquí solo viaja el `code` de la vuelta, que se manda
// a POST /users/me/strava y la API lo cambia por los tokens en el servidor.
import type { StravaStatus } from '../types';

export const STRAVA_AUTHORIZE_URL = 'https://www.strava.com/oauth/authorize';
// Clave de sessionStorage con el state de CSRF que se manda a Strava y se comprueba al volver
export const STRAVA_STATE_KEY = 'spotter.strava.state';
// Crear actividades y leerlas: con la lectura, la API comprueba si un envío ya llegó antes de repetirlo
const WRITE_SCOPE = 'activity:write';
const STRAVA_SCOPE = `${WRITE_SCOPE},activity:read`;

// Lo que se ve en la tarjeta de Strava de Perfil
export type StravaView =
  | { status: 'loading' }
  // No se ha podido leer el estado de la conexión: el reintento lo vuelve a leer
  | { status: 'loadError' }
  // La API no tiene credenciales de Strava: no se ofrece conectar
  | { status: 'unavailable' }
  // notice 'cancelled': Marta ha cancelado el permiso en Strava (aviso tranquilo, no un error)
  | { status: 'disconnected'; clientId: string; notice: 'none' | 'cancelled' }
  | { status: 'connecting'; clientId: string | null }
  | { status: 'connected'; athleteName?: string; disconnectFailed?: boolean }
  // Falló la conexión: el reintento vuelve a pedir la autorización (con clientId) o recarga el estado
  // missingScope: se ha desmarcado en Strava el permiso para subir actividades
  | { status: 'connectError'; clientId: string | null; missingScope?: boolean };

// Lo que trae la vuelta de Strava a Perfil
export type StravaCallback =
  | { kind: 'none' }
  | { kind: 'cancelled' }
  | { kind: 'failed' }
  | { kind: 'missingScope' }
  | { kind: 'connect'; code: string };

type ConnectedView = Extract<StravaView, { status: 'connected' }>;

/** La vuelta de Strava es la página de Perfil del mismo origen. */
export function stravaRedirectUri(origin: string): string {
  return `${origin}/perfil`;
}

const base64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

/**
 * Guarda un state nuevo (para CSRF) y devuelve la dirección de autorización de Strava.
 * El state se comprueba cuando Strava vuelve a Perfil.
 */
export function prepareStravaConnect(clientId: string, redirectUri: string, storage: Storage): string {
  const state = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  storage.setItem(STRAVA_STATE_KEY, state);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: STRAVA_SCOPE,
    state,
  });
  return `${STRAVA_AUTHORIZE_URL}?${params}`;
}

/**
 * Lee la vuelta de Strava (la URL de Perfil con code o error). El state guardado se gasta siempre
 * que la vuelta trae parámetros de Strava: un code solo vale una vez.
 */
export function readStravaCallback(search: string, storage: Storage): StravaCallback {
  const params = new URLSearchParams(search);
  if (!params.has('code') && !params.has('error')) return { kind: 'none' };

  const saved = storage.getItem(STRAVA_STATE_KEY);
  storage.removeItem(STRAVA_STATE_KEY);

  // Marta ha dicho que no: no es un error, solo se queda desconectada
  if (params.get('error') === 'access_denied') return { kind: 'cancelled' };
  if (params.has('error')) return { kind: 'failed' };

  // Sin el state guardado o distinto, la vuelta no es de una conexión nuestra
  if (!saved || params.get('state') !== saved) return { kind: 'failed' };

  // En la pantalla de Strava se pueden desmarcar permisos. La vuelta dice cuáles se han dado
  const scope = params.get('scope');
  if (scope && !scope.split(/[ ,]+/).includes(WRITE_SCOPE)) return { kind: 'missingScope' };

  const code = params.get('code')?.trim();
  if (!code) return { kind: 'failed' };
  return { kind: 'connect', code };
}

/** Pasa el estado que devuelve GET /users/me/strava a la vista de la tarjeta. */
export function viewFromStatus(status: StravaStatus): StravaView {
  if (status.connected) return { status: 'connected', athleteName: status.athleteName };
  if (!status.configured || !status.clientId) return { status: 'unavailable' };
  return { status: 'disconnected', clientId: status.clientId, notice: 'none' };
}

/** El clientId solo se conoce cuando la cuenta no está conectada (la API lo manda en ese caso). */
export function clientIdOf(view: StravaView): string | null {
  if (view.status === 'disconnected' || view.status === 'connecting' || view.status === 'connectError') {
    return view.clientId;
  }
  return null;
}

/** Aplica la vuelta de Strava sobre la vista ya cargada. */
export function applyStravaCallback(view: StravaView, callback: StravaCallback): StravaView {
  switch (callback.kind) {
    case 'none':
      return view;
    case 'cancelled':
      return view.status === 'disconnected' ? { ...view, notice: 'cancelled' } : view;
    case 'failed':
      return connectErrorView(clientIdOf(view));
    case 'missingScope':
      return { ...connectErrorView(clientIdOf(view)), missingScope: true };
    case 'connect':
      return { status: 'connecting', clientId: clientIdOf(view) };
  }
}

export function connectedView(result: { athleteName?: string }): StravaView {
  return { status: 'connected', athleteName: result.athleteName };
}

export function connectErrorView(clientId: string | null): Extract<StravaView, { status: 'connectError' }> {
  return { status: 'connectError', clientId };
}

export function disconnectFailedView(view: ConnectedView): StravaView {
  return { ...view, disconnectFailed: true };
}

/** Qué hace el botón Reintentar: pedir otra vez la autorización o volver a cargar el estado. */
export function retryAction(view: StravaView): 'authorize' | 'reload' {
  return view.status === 'connectError' && view.clientId ? 'authorize' : 'reload';
}
