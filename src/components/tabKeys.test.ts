import { describe, expect, it } from 'vitest';
import { tabFromKey } from './tabKeys';

describe('tabFromKey', () => {
  it('la flecha derecha pasa a la siguiente y da la vuelta al final', () => {
    expect(tabFromKey('ArrowRight', 0, 2)).toBe(1);
    expect(tabFromKey('ArrowRight', 1, 2)).toBe(0);
  });

  it('la flecha izquierda pasa a la anterior y da la vuelta al principio', () => {
    expect(tabFromKey('ArrowLeft', 1, 2)).toBe(0);
    expect(tabFromKey('ArrowLeft', 0, 2)).toBe(1);
  });

  it('Inicio y Fin van a la primera y a la última', () => {
    expect(tabFromKey('Home', 2, 3)).toBe(0);
    expect(tabFromKey('End', 0, 3)).toBe(2);
  });

  it('otras teclas no mueven nada', () => {
    expect(tabFromKey('Enter', 0, 2)).toBeNull();
    expect(tabFromKey('ArrowDown', 0, 2)).toBeNull();
    expect(tabFromKey('a', 1, 2)).toBeNull();
  });

  it('sin pestañas no hay a dónde ir', () => {
    expect(tabFromKey('ArrowRight', 0, 0)).toBeNull();
  });
});
