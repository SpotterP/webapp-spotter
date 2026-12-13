import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearLoginNotice, readLoginNotice, setLoginNotice } from './loginNotice';

// Los tests corren en Node, que no tiene sessionStorage: se pone uno de mentira
function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe('loginNotice', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', fakeStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sin aviso guardado no hay nada que enseñar', () => {
    expect(readLoginNotice()).toBeNull();
  });

  it('guarda el aviso y se puede leer más de una vez hasta que se borra', () => {
    setLoginNotice('passwordChanged');

    expect(readLoginNotice()).toBe('passwordChanged');
    expect(readLoginNotice()).toBe('passwordChanged');

    clearLoginNotice();
    expect(readLoginNotice()).toBeNull();
  });

  it('ignora un valor que no es un aviso conocido', () => {
    sessionStorage.setItem('spotter.loginNotice', 'otra-cosa');

    expect(readLoginNotice()).toBeNull();
  });

  it('si el navegador no deja usar el almacenamiento no falla', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
      removeItem: () => {
        throw new Error('bloqueado');
      },
    });

    expect(() => setLoginNotice('passwordChanged')).not.toThrow();
    expect(readLoginNotice()).toBeNull();
    expect(() => clearLoginNotice()).not.toThrow();
  });
});
