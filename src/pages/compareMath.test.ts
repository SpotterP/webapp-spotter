import { describe, expect, it } from 'vitest';
import type { MuscleComparison } from '../types';
import { barPercent, isComparisonEmpty, maxVolume } from './compareMath';

const comparison = (muscles: [number, number][]): MuscleComparison => ({
  friend: { _id: 'u2', name: 'Ana' },
  days: 30,
  muscles: muscles.map(([me, friend], i) => ({ category: (['CHEST', 'BACK', 'LEGS'] as const)[i], me, friend })),
});

describe('isComparisonEmpty', () => {
  it('con todo a 0, ninguna ha entrenado', () => {
    expect(isComparisonEmpty(comparison([[0, 0], [0, 0], [0, 0]]))).toBe(true);
  });

  it('si una de las dos ha entrenado algo, ya no está vacía', () => {
    expect(isComparisonEmpty(comparison([[0, 0], [0, 400], [0, 0]]))).toBe(false);
    expect(isComparisonEmpty(comparison([[940, 0], [0, 0], [0, 0]]))).toBe(false);
  });
});

describe('maxVolume', () => {
  it('es el volumen más alto de las dos', () => {
    expect(maxVolume(comparison([[940, 1440], [0, 400], [800, 1000]]))).toBe(1440);
  });

  it('sin músculos es 0', () => {
    expect(maxVolume({ friend: { _id: 'u2', name: 'Ana' }, days: 30, muscles: [] })).toBe(0);
  });
});

describe('barPercent', () => {
  it('la barra más larga ocupa el 100 % y las demás, su parte', () => {
    expect(barPercent(1440, 1440)).toBe(100);
    expect(barPercent(720, 1440)).toBe(50);
    expect(barPercent(940, 1440)).toBe(65);
  });

  it('un volumen a 0, o sin máximo, es una barra vacía', () => {
    expect(barPercent(0, 1440)).toBe(0);
    expect(barPercent(100, 0)).toBe(0);
  });
});
