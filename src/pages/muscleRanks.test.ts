import { describe, expect, it } from 'vitest';
import { figureRanks, missingStrength, rankProgress } from './muscleRanks';
import type { MuscleRank } from '../types';

const ready = (rank: string, relativeStrength: number, nextRank: MuscleRank['nextRank']): MuscleRank => ({
  category: 'CHEST',
  status: 'ready',
  bodyWeightKg: 80,
  relativeStrength,
  rank,
  nextRank,
});

describe('missingStrength', () => {
  it('Oro con 1,25: faltan 0,25 para Platino', () => {
    expect(missingStrength(ready('Oro', 1.25, { name: 'Platino', minimum: 1.5 }))).toBe(0.25);
  });

  it('rango máximo: no falta nada', () => {
    expect(missingStrength(ready('Diamante', 2.4, null))).toBeNull();
  });

  it('sin rango: no hay cuenta que hacer', () => {
    const rank: MuscleRank = { ...ready('Oro', 1, null), status: 'missing_valid_sets', rank: null, relativeStrength: null };
    expect(missingStrength(rank)).toBeNull();
  });
});

describe('rankProgress', () => {
  it('a mitad de camino entre Oro (1) y Platino (1,5)', () => {
    expect(rankProgress(ready('Oro', 1.25, { name: 'Platino', minimum: 1.5 }))).toBe(0.5);
  });

  it('rango máximo: barra llena', () => {
    expect(rankProgress(ready('Diamante', 2.4, null))).toBe(1);
  });

  it('sin rango: barra vacía', () => {
    expect(rankProgress({ ...ready('Oro', 1, null), status: 'missing_body_weight', rank: null, relativeStrength: null })).toBe(0);
  });
});

describe('figureRanks', () => {
  it('quita el cardio y ordena como la figura', () => {
    const muscles = (['CARDIO', 'LEGS', 'CHEST'] as const).map((category) => ({ ...ready('Oro', 1, null), category }));
    expect(figureRanks(muscles).map((muscle) => muscle.category)).toEqual(['CHEST', 'LEGS']);
  });
});
