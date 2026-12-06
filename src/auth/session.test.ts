import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSession, purgeLegacySession, saveSession, subscribeSession } from './session';
import type { Session } from './session';

const LEGACY_KEY = 'spotter.session';

const validSession: Session = {
  token: 'token-1',
  user: { _id: 'u1', name: 'Ana', email: 'ana@example.com', role: 'USER' },
};

class MemoryStorage {
  readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

function useStorage(storage: unknown): void {
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });
}

let storage: MemoryStorage;
const unsubscribes: Array<() => void> = [];

beforeEach(() => {
  storage = new MemoryStorage();
  useStorage(storage);
});

afterEach(() => {
  while (unsubscribes.length > 0) unsubscribes.pop()?.();
  saveSession(null);
  Reflect.deleteProperty(globalThis, 'localStorage');
});

describe('loadSession', () => {
  it('no devuelve nada si no se ha iniciado sesión', () => {
    expect(loadSession()).toBeNull();
  });

  it('devuelve la sesión que vive en memoria', () => {
    saveSession(validSession);

    expect(loadSession()).toEqual(validSession);
  });

  it('no lee nada del almacenamiento del navegador', () => {
    storage.setItem(LEGACY_KEY, JSON.stringify({ ...validSession, refreshToken: 'viejo' }));

    expect(loadSession()).toBeNull();
  });
});

describe('saveSession', () => {
  it('no escribe nada en el almacenamiento del navegador', () => {
    saveSession(validSession);

    expect(storage.data.size).toBe(0);
  });

  it('avisa a los suscriptores del login y del cierre', () => {
    const seen: Array<Session | null> = [];
    unsubscribes.push(subscribeSession((session) => seen.push(session)));

    saveSession(validSession);
    saveSession(null);

    expect(seen).toEqual([validSession, null]);
    expect(loadSession()).toBeNull();
  });

  it('deja de avisar al darse de baja', () => {
    const seen: Array<Session | null> = [];
    subscribeSession((session) => seen.push(session))();

    saveSession(validSession);

    expect(seen).toEqual([]);
  });
});

describe('purgeLegacySession', () => {
  it('borra la sesión vieja con el refreshToken que dejó una versión anterior', () => {
    storage.setItem(LEGACY_KEY, JSON.stringify({ ...validSession, refreshToken: 'viejo' }));

    purgeLegacySession();

    expect(storage.getItem(LEGACY_KEY)).toBeNull();
  });

  it('no rompe cuando el almacenamiento no deja borrar', () => {
    useStorage({
      removeItem() {
        throw new Error('bloqueado');
      },
    });

    expect(() => purgeLegacySession()).not.toThrow();
  });
});
