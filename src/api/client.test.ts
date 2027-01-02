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

describe('readiness', () => {
  it('consulta readiness de una fecha concreta', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, { readiness: { date: '2026-12-31', enoughData: false } }));

    await api.readinessToday('2026-12-31');

    expect(call(0).path).toBe('/users/me/readiness/today');
    expect(new URL(fetchMock.mock.calls[0][0] as string).search).toBe('?date=2026-12-31');
    expect(call(0).init.method).toBeUndefined();
  });

  it('guarda señales manuales', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(201, { signal: { _id: 's1', date: '2026-12-31', mood: 5, source: 'MANUAL' } }));

    await api.saveReadinessSignals({ sleepHours: 8, mood: 5, source: 'MANUAL', date: '2026-12-31' });

    expect(call(0).path).toBe('/users/me/readiness/signals');
    expect(call(0).init.method).toBe('POST');
    expect(JSON.parse(call(0).init.body as string)).toEqual({ sleepHours: 8, mood: 5, source: 'MANUAL', date: '2026-12-31' });
  });
});

describe('supplements', () => {
  const supplement = { _id: 's1', name: 'Creatina' };

  beforeEach(() => saveSession(session));

  it('lista los suplementos', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { supplements: [supplement] }));
    await expect(api.mySupplements()).resolves.toEqual({ supplements: [supplement] });
    expect(call(0).path).toBe('/users/me/supplements');
  });

  it('crea un suplemento', async () => {
    fetchMock.mockResolvedValueOnce(json(201, { supplement }));
    await api.createSupplement({ name: 'Creatina' });
    expect(call(0).init.method).toBe('POST');
    expect(JSON.parse(String(call(0).init.body))).toEqual({ name: 'Creatina' });
  });

  it('actualiza el suplemento con el objeto completo', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { supplement }));
    await api.updateSupplement('s/1', { name: 'Creatina', reminderTime: '08:30' });
    expect(call(0).path).toBe('/users/me/supplements/s%2F1');
    expect(call(0).init.method).toBe('PUT');
    expect(JSON.parse(String(call(0).init.body))).toEqual({ name: 'Creatina', reminderTime: '08:30' });
  });

  it('borra el suplemento', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(api.deleteSupplement('s1')).resolves.toBeNull();
    expect(call(0).init.method).toBe('DELETE');
  });
});

describe('estimateMealPhoto', () => {
  const estimate = {
    description: 'arroz con pollo',
    items: [],
    byMeal: {},
    totals: { day: 0, desayuno: 0, comida: 0, cena: 0, snack: 0 },
    source: 'USDA',
    attribution: 'USDA FoodData Central',
  };

  it('manda la foto en multipart al campo photo con la sesión', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, estimate));

    const result = await api.estimateMealPhoto(new Blob([new Uint8Array([1, 2])], { type: 'image/jpeg' }));

    expect(call(0).path).toBe('/users/me/meals/estimate-photo');
    expect(call(0).init.method).toBe('POST');
    const body = call(0).init.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    const file = body.get('photo') as File;
    expect(file.name).toBe('foto.jpg');
    // El Content-Type lo pone el navegador (con el boundary): no se manda a mano
    expect(new Headers(call(0).init.headers).has('Content-Type')).toBe(false);
    expect(new Headers(call(0).init.headers).get('Authorization')).toBe('Bearer viejo');
    expect(result.description).toBe('arroz con pollo');
  });

  it('el nombre de fichero lleva la extensión del tipo de imagen', async () => {
    saveSession(session);
    fetchMock.mockResolvedValue(json(200, estimate));

    await api.estimateMealPhoto(new Blob([new Uint8Array([1])], { type: 'image/png' }));
    expect(((call(0).init.body as FormData).get('photo') as File).name).toBe('foto.png');

    await api.estimateMealPhoto(new Blob([new Uint8Array([1])], { type: 'image/webp' }));
    expect(((call(1).init.body as FormData).get('photo') as File).name).toBe('foto.webp');

    // Un tipo desconocido cae en jpg
    await api.estimateMealPhoto(new Blob([new Uint8Array([1])], { type: 'image/gif' }));
    expect(((call(2).init.body as FormData).get('photo') as File).name).toBe('foto.jpg');
  });

  it('un 422 de la API se propaga como ApiError', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(422, { message: 'no se reconoce comida' }));

    await expect(
      api.estimateMealPhoto(new Blob([new Uint8Array([1])], { type: 'image/jpeg' })),
    ).rejects.toMatchObject({ status: 422 });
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

describe('rutinas de una amiga', () => {
  it('friendWorkouts pide las rutinas de la amiga con la sesión', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, { friend: { _id: 'f1', name: 'Marta' }, workouts: [] }));

    const { workouts } = await api.friendWorkouts('f1');

    expect(workouts).toEqual([]);
    expect(call(0).path).toBe('/users/me/friends/f1/workouts');
    expect(new Headers(call(0).init.headers).get('Authorization')).toBe(`Bearer ${session.token}`);
  });

  it('copyFriendWorkout manda POST a la copia y devuelve la rutina nueva', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(201, { workout: { _id: 'w2', name: 'Pierna (2)', exercises: [] } }));

    const { workout } = await api.copyFriendWorkout('f1', 'w1');

    expect(workout.name).toBe('Pierna (2)');
    expect(call(0).path).toBe('/users/me/friends/f1/workouts/w1/copy');
    expect(call(0).init.method).toBe('POST');
  });

  it('un 404 de la copia (no son amigas o la rutina no es suya) se propaga como ApiError', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(404, { message: 'not found' }));

    await expect(api.copyFriendWorkout('f1', 'w1')).rejects.toMatchObject({ status: 404 });
  });
});

describe('mascotas (/pets y /users/me/pet)', () => {
  it('pide el catálogo de mascotas y la mascota actual con el token de la sesión', async () => {
    saveSession(session);
    fetchMock
      .mockResolvedValueOnce(json(200, { pets: [{ id: 'dragon', name: 'Dragón', style: 'masculino' }] }))
      .mockResolvedValueOnce(json(200, { pet: null }));

    const { pets } = await api.pets();
    const { pet } = await api.myPet();

    expect(pets).toEqual([{ id: 'dragon', name: 'Dragón', style: 'masculino' }]);
    expect(pet).toBeNull();
    expect(call(0).path).toBe('/pets');
    expect(call(1).path).toBe('/users/me/pet');
  });

  it('elige una mascota con PUT /users/me/pet', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, { pet: { id: 'panda', name: 'Panda', style: 'mono' } }));

    const { pet } = await api.chooseMyPet('panda');

    expect(pet).toEqual({ id: 'panda', name: 'Panda', style: 'mono' });
    expect(call(0).path).toBe('/users/me/pet');
    expect(call(0).init.method).toBe('PUT');
    expect(JSON.parse(call(0).init.body as string)).toEqual({ species: 'panda' });
  });
});

describe('música y Spotify (/users/me/music)', () => {
  it('consulta el estado de música con GET /users/me/music', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, { music: null }));

    const result = await api.musicStatus();

    expect(result).toEqual({ music: null });
    expect(call(0).path).toBe('/users/me/music');
  });

  it('envía code y redirectUri a POST /users/me/music/spotify', async () => {
    saveSession(session);
    const connected = { provider: 'spotify', accountName: 'Marta', playlist: null };
    fetchMock.mockResolvedValueOnce(json(200, { music: connected }));

    const { music } = await api.connectSpotify('abc123', 'https://app.spotter.test/perfil');

    expect(music).toEqual(connected);
    expect(call(0).path).toBe('/users/me/music/spotify');
    expect(call(0).init.method).toBe('POST');
    expect(JSON.parse(call(0).init.body as string)).toEqual({
      code: 'abc123',
      redirectUri: 'https://app.spotter.test/perfil',
    });
  });

  it('un código rechazado (422) lanza ApiError sin borrar la sesión', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(422, { message: 'Código inválido' }));

    await expect(api.connectSpotify('malo', 'https://app.spotter.test/perfil')).rejects.toMatchObject({ status: 422 });
    expect(loadSession()).toEqual(session);
  });

  it('lista playlists, elige una y desconecta', async () => {
    saveSession(session);
    const chosen = { provider: 'spotify', accountName: 'Marta', playlist: { id: 'pl1', name: 'Fuerza' } };
    fetchMock
      .mockResolvedValueOnce(json(200, { playlists: [{ id: 'pl1', name: 'Fuerza', tracks: 24 }] }))
      .mockResolvedValueOnce(json(200, { music: chosen }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const { playlists } = await api.musicPlaylists();
    const { music } = await api.selectMusicPlaylist('pl1');
    await api.disconnectMusic();

    expect(playlists).toEqual([{ id: 'pl1', name: 'Fuerza', tracks: 24 }]);
    expect(music.playlist).toEqual({ id: 'pl1', name: 'Fuerza' });
    expect(call(0).path).toBe('/users/me/music/playlists');
    expect(call(1).path).toBe('/users/me/music/playlist');
    expect(call(1).init.method).toBe('PUT');
    expect(JSON.parse(call(1).init.body as string)).toEqual({ playlistId: 'pl1' });
    expect(call(2).path).toBe('/users/me/music');
    expect(call(2).init.method).toBe('DELETE');
  });
});

describe('pulsaciones', () => {
  const heartRate = { _id: 'h1', bpm: 68, date: '2026-12-31' };

  it('lista las mediciones', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(200, { heartRates: [heartRate] }));

    const { heartRates } = await api.myHeartRates();

    expect(heartRates).toEqual([heartRate]);
    expect(call(0).path).toBe('/users/me/heart-rate');
  });

  it('añade una medición con bpm y fecha', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(201, { heartRate }));

    const result = await api.addHeartRate({ bpm: 68, date: '2026-12-31' });

    expect(result.heartRate).toEqual(heartRate);
    expect(call(0).path).toBe('/users/me/heart-rate');
    expect(call(0).init.method).toBe('POST');
    expect(JSON.parse(call(0).init.body as string)).toEqual({ bpm: 68, date: '2026-12-31' });
  });

  it('borra una medición', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await api.deleteHeartRate('h1');

    expect(call(0).path).toBe('/users/me/heart-rate/h1');
    expect(call(0).init.method).toBe('DELETE');
  });

  it('un valor rechazado (422) lanza ApiError', async () => {
    saveSession(session);
    fetchMock.mockResolvedValueOnce(json(422, { message: 'bpm inválido' }));

    await expect(api.addHeartRate({ bpm: 300, date: '2026-12-31' })).rejects.toMatchObject({ status: 422 });
  });
});
