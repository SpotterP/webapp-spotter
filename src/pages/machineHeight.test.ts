import { describe, expect, it } from 'vitest';
import { formatMachineHeight } from './machineHeight';

describe('formatMachineHeight', () => {
  it('formatea enteros y decimales según el idioma', () => {
    expect(formatMachineHeight(7, 'es-ES')).toBe('7');
    expect(formatMachineHeight(7.5, 'es-ES')).toBe('7,5');
    expect(formatMachineHeight(7.5, 'en-US')).toBe('7.5');
    expect(formatMachineHeight(7.5, 'ca-ES')).toBe('7,5');
  });

  it('acepta el 0 como altura válida', () => {
    expect(formatMachineHeight(0, 'es-ES')).toBe('0');
  });

  it('devuelve null cuando falta o no es válida', () => {
    expect(formatMachineHeight(undefined, 'es-ES')).toBeNull();
    expect(formatMachineHeight(null, 'es-ES')).toBeNull();
    expect(formatMachineHeight(-1, 'es-ES')).toBeNull();
    expect(formatMachineHeight(Number.NaN, 'es-ES')).toBeNull();
  });
});
