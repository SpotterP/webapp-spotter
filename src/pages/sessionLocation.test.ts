import { describe, expect, it } from 'vitest';
import { cleanSessionLocation } from './sessionLocation';

describe('cleanSessionLocation', () => {
  it('devuelve el lugar sin espacios sobrantes', () => {
    expect(cleanSessionLocation('  Parque de calistenia  ')).toBe('Parque de calistenia');
    expect(cleanSessionLocation('Casa')).toBe('Casa');
  });

  it('devuelve null si falta o solo tiene espacios', () => {
    expect(cleanSessionLocation(undefined)).toBeNull();
    expect(cleanSessionLocation(null)).toBeNull();
    expect(cleanSessionLocation('')).toBeNull();
    expect(cleanSessionLocation('   \t\n  ')).toBeNull();
  });
});
