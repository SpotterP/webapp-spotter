import { describe, expect, it } from 'vitest';
import { initialShared, shareActions, sharedAfter } from './shareState';

describe('initialShared', () => {
  it('toma si el entrenamiento ya está compartido', () => {
    expect(initialShared({ shared: true })).toBe(true);
    expect(initialShared({ shared: false })).toBe(false);
  });

  it('trata como no compartido un entrenamiento sin el campo (respuestas antiguas)', () => {
    expect(initialShared({})).toBe(false);
  });
});

describe('shareActions', () => {
  it('si está compartido, avisa y deja copiar el enlace y dejar de compartir', () => {
    expect(shareActions(true)).toEqual({ indicator: true, copy: true, stop: true });
  });

  it('si no está compartido, solo deja compartir (copiar el enlace)', () => {
    expect(shareActions(false)).toEqual({ indicator: false, copy: true, stop: false });
  });
});

describe('sharedAfter', () => {
  it('queda compartido tras compartir con éxito', () => {
    expect(sharedAfter(false, 'share')).toBe(true);
    expect(sharedAfter(true, 'share')).toBe(true);
  });

  it('deja de estar compartido tras dejar de compartir con éxito', () => {
    expect(sharedAfter(true, 'stop')).toBe(false);
  });
});
