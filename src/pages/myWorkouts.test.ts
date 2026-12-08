import { describe, expect, it } from 'vitest';
import type { TrainingSession } from '../types';
import { mergeSessions } from './myWorkouts';

const session = (_id: string) => ({ _id }) as TrainingSession;

describe('mergeSessions', () => {
  it('añade la página siguiente detrás, sin repetir', () => {
    const merged = mergeSessions([session('a'), session('b')], [session('b'), session('c')]);
    expect(merged.map((item) => item._id)).toEqual(['a', 'b', 'c']);
  });
});
