import { describe, expect, it } from 'vitest';
import type { WorkoutExercise } from '../types';
import { formatSetsReps, hasSupersetPartner } from './friendWorkouts';

const exercise = { _id: 'e1', name: 'Sentadilla' } as const;
const item = (over: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  exercise,
  sets: 3,
  reps: 10,
  ...over,
});

describe('formatSetsReps', () => {
  it('pone las series y las repeticiones con su signo', () => {
    expect(formatSetsReps(item({ sets: 4, reps: 8 }))).toBe('4 × 8');
  });
});

describe('hasSupersetPartner', () => {
  it('un ejercicio suelto no tiene compañero', () => {
    expect(hasSupersetPartner(item(), [item()])).toBe(false);
  });

  it('lo tiene si otro ejercicio de la rutina comparte el grupo', () => {
    const all = [item({ supersetGroup: 1 }), item({ exercise: { _id: 'e2', name: 'Press' }, supersetGroup: 1 })];
    expect(hasSupersetPartner(all[0], all)).toBe(true);
    expect(hasSupersetPartner(all[1], all)).toBe(true);
  });

  it('un grupo distinto no cuenta como compañero', () => {
    const all = [item({ supersetGroup: 1 }), item({ supersetGroup: 2 })];
    expect(hasSupersetPartner(all[0], all)).toBe(false);
  });
});