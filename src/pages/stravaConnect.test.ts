import { describe, expect, it } from 'vitest';
import {
  STRAVA_STATE_KEY,
  applyStravaCallback,
  clientIdOf,
  connectErrorView,
  connectedView,
  disconnectFailedView,
  prepareStravaConnect,
  readStravaCallback,
  retryAction,
  stravaRedirectUri,
  viewFromStatus,
} from './stravaConnect';
import type { StravaView } from './stravaConnect';

// Almacenamiento en memoria: en el entorno de pruebas (node) no hay sessionStorage
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, String(value)),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  } as Storage;
}

const REDIRECT = 'https://spotter.test/perfil';

describe('URL de autorización de Strava', () => {
  it('manda client_id, vuelta a Perfil, response_type=code, permisos de subir y leer actividades y el state guardado', () => {
    const storage = memoryStorage();

    const url = new URL(prepareStravaConnect('123456', REDIRECT, storage));

    expect(`${url.origin}${url.pathname}`).toBe('https://www.strava.com/oauth/authorize');
    expect(url.searchParams.get('client_id')).toBe('123456');
    expect(url.searchParams.get('redirect_uri')).toBe(REDIRECT);
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('activity:write,activity:read');
    expect(url.searchParams.get('state')).toBe(storage.getItem(STRAVA_STATE_KEY));
  });

  it('cada conexión usa un state distinto y difícil de adivinar', () => {
    const first = memoryStorage();
    const second = memoryStorage();

    prepareStravaConnect('1', REDIRECT, first);
    prepareStravaConnect('1', REDIRECT, second);

    const a = first.getItem(STRAVA_STATE_KEY)!;
    const b = second.getItem(STRAVA_STATE_KEY)!;
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(32);
  });

  it('la vuelta es la página de Perfil del mismo origen', () => {
    expect(stravaRedirectUri('https://spotter.test')).toBe('https://spotter.test/perfil');
  });
});

describe('vuelta de Strava a Perfil', () => {
  it('sin parámetros de Strava no hace nada y no gasta el state', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    expect(readStravaCallback('?tab=x', storage)).toEqual({ kind: 'none' });
    expect(readStravaCallback('', storage)).toEqual({ kind: 'none' });
    expect(storage.getItem(STRAVA_STATE_KEY)).toBe('abc');
  });

  it('code con el state guardado: pide conectar con ese code y gasta el state', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    expect(readStravaCallback('?state=abc&code=9f8e7d6c&scope=activity:write', storage)).toEqual({
      kind: 'connect',
      code: '9f8e7d6c',
    });
    expect(storage.getItem(STRAVA_STATE_KEY)).toBeNull();
  });

  it('code con un state que no es el guardado: falla y no conecta', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    expect(readStravaCallback('?state=otro&code=9f8e7d6c', storage)).toEqual({ kind: 'failed' });
    expect(storage.getItem(STRAVA_STATE_KEY)).toBeNull();
  });

  it('code sin state guardado (otra pestaña, o recarga tras usarlo): falla', () => {
    expect(readStravaCallback('?state=abc&code=9f8e7d6c', memoryStorage())).toEqual({ kind: 'failed' });
  });

  it('code vacío: falla aunque el state sea bueno', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    expect(readStravaCallback('?state=abc&code=', storage)).toEqual({ kind: 'failed' });
  });

  it('el mismo code no vale dos veces: la segunda lectura falla', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');
    const search = '?state=abc&code=9f8e7d6c';

    expect(readStravaCallback(search, storage).kind).toBe('connect');
    expect(readStravaCallback(search, storage)).toEqual({ kind: 'failed' });
  });

  it('access_denied (Marta ha cancelado el permiso): cancelado, sin tratarlo como error, y gasta el state', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    expect(readStravaCallback('?state=abc&error=access_denied', storage)).toEqual({ kind: 'cancelled' });
    expect(storage.getItem(STRAVA_STATE_KEY)).toBeNull();
  });

  it('sin el permiso para subir actividades: lo dice y deja reintentar', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    const callback = readStravaCallback('?state=abc&code=9f8e7d6c&scope=read,activity:read', storage);

    expect(callback).toEqual({ kind: 'missingScope' });
    expect(applyStravaCallback({ status: 'disconnected', clientId: '123456', notice: 'none' }, callback)).toEqual({
      status: 'connectError',
      clientId: '123456',
      missingScope: true,
    });
  });

  it('otro error de Strava: falla', () => {
    const storage = memoryStorage();
    storage.setItem(STRAVA_STATE_KEY, 'abc');

    expect(readStravaCallback('?state=abc&error=server_error', storage)).toEqual({ kind: 'failed' });
  });
});

const connected: StravaView = { status: 'connected', athleteName: 'Marta Robles' };
const disconnected: StravaView = { status: 'disconnected', clientId: '123456', notice: 'none' };

describe('estado de la conexión que devuelve la API', () => {
  it('si la API no tiene credenciales de Strava no se ofrece conectar', () => {
    expect(
      viewFromStatus({ connected: false, configured: false, clientId: '123456', authorizeUrl: 'x' }),
    ).toEqual({ status: 'unavailable' });
  });

  it('conectada: muestra el atleta', () => {
    expect(
      viewFromStatus({ connected: true, configured: true, athleteId: '2659941', athleteName: 'Marta Robles' }),
    ).toEqual({ status: 'connected', athleteName: 'Marta Robles' });
  });

  it('desconectada y configurada: se ofrece conectar con el clientId de la API', () => {
    expect(viewFromStatus({ connected: false, configured: true, clientId: '123456' })).toEqual({
      status: 'disconnected',
      clientId: '123456',
      notice: 'none',
    });
  });

  it('desconectada sin clientId: no hay a dónde mandar a Marta, se trata como no disponible', () => {
    expect(viewFromStatus({ connected: false, configured: true })).toEqual({ status: 'unavailable' });
  });
});

describe('aplicar la vuelta sobre el estado cargado', () => {
  it('sin vuelta de Strava la vista no cambia', () => {
    expect(applyStravaCallback(disconnected, { kind: 'none' })).toBe(disconnected);
  });

  it('cancelado: sigue desconectada con un aviso no alarmante', () => {
    expect(applyStravaCallback(disconnected, { kind: 'cancelled' })).toEqual({
      status: 'disconnected',
      clientId: '123456',
      notice: 'cancelled',
    });
  });

  it('cancelado estando ya conectada: no cambia nada', () => {
    expect(applyStravaCallback(connected, { kind: 'cancelled' })).toBe(connected);
  });

  it('code válido: pasa a conectando conservando el clientId', () => {
    expect(applyStravaCallback(disconnected, { kind: 'connect', code: 'abc' })).toEqual({
      status: 'connecting',
      clientId: '123456',
    });
  });

  it('vuelta fallida: error con reintento que vuelve a pedir la autorización', () => {
    const view = applyStravaCallback(disconnected, { kind: 'failed' });

    expect(view).toEqual({ status: 'connectError', clientId: '123456' });
    expect(retryAction(view)).toBe('authorize');
  });

  it('vuelta fallida sin estado cargado: el reintento vuelve a cargar el estado', () => {
    const view = applyStravaCallback({ status: 'loadError' }, { kind: 'failed' });

    expect(view).toEqual({ status: 'connectError', clientId: null });
    expect(retryAction(view)).toBe('reload');
  });
});

describe('resultado de conectar, desconectar y reintentar', () => {
  it('conexión aceptada: conectada con el nombre del atleta', () => {
    expect(connectedView({ athleteName: 'Marta Robles' })).toEqual(connected);
    expect(connectedView({})).toEqual({ status: 'connected' });
  });

  it('conexión rechazada o sin red: error con el clientId para reintentar', () => {
    const view = connectErrorView('123456');

    expect(view).toEqual({ status: 'connectError', clientId: '123456' });
    expect(retryAction(view)).toBe('authorize');
  });

  it('error al cargar el estado: el reintento vuelve a cargarlo', () => {
    expect(retryAction({ status: 'loadError' })).toBe('reload');
  });

  it('fallo al desconectar: sigue conectada y lo marca para mostrar el error', () => {
    expect(disconnectFailedView(connected)).toEqual({ status: 'connected', athleteName: 'Marta Robles', disconnectFailed: true });
  });

  it('el clientId sale solo de las vistas que lo conocen', () => {
    expect(clientIdOf(disconnected)).toBe('123456');
    expect(clientIdOf(connected)).toBeNull();
    expect(clientIdOf({ status: 'loadError' })).toBeNull();
  });
});
