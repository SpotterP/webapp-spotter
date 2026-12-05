import { describe, expect, it } from 'vitest';
import type { TrainingSession } from '../types';
import { bestSetIndex, previousSession, sessionVolume, setsVolume } from './sessionStats';

function session(id: string, startedAt: string, workout?: string, sets = [{ reps: 10, weight: 50 }]): TrainingSession {
  return {
    _id: id,
    workout,
    startedAt,
    finishedAt: startedAt,
    exercises: [{ exercise: { _id: 'e1', name: 'Sentadilla' }, sets }],
  };
}

describe('setsVolume y sessionVolume', () => {
  it('suma repeticiones × peso', () => {
    expect(setsVolume([{ reps: 10, weight: 60 }, { reps: 8, weight: 65 }])).toBe(1120);
  });

  it('sin series da 0', () => {
    expect(setsVolume([])).toBe(0);
  });

  it('suma todos los ejercicios del entrenamiento', () => {
    const s = session('a', '2026-01-01T10:00:00Z');
    s.exercises.push({ exercise: { _id: 'e2', name: 'Prensa' }, sets: [{ reps: 12, weight: 100 }] });
    expect(sessionVolume(s)).toBe(500 + 1200);
  });
});

describe('bestSetIndex', () => {
  it('elige la serie con más peso', () => {
    expect(bestSetIndex([{ reps: 10, weight: 60 }, { reps: 6, weight: 80 }, { reps: 8, weight: 70 }])).toBe(1);
  });

  it('con el mismo peso, gana la de más repeticiones', () => {
    expect(bestSetIndex([{ reps: 6, weight: 80 }, { reps: 8, weight: 80 }])).toBe(1);
  });

  it('si son iguales, la primera', () => {
    expect(bestSetIndex([{ reps: 8, weight: 80 }, { reps: 8, weight: 80 }])).toBe(0);
  });

  it('sin series da -1', () => {
    expect(bestSetIndex([])).toBe(-1);
  });
});

describe('previousSession', () => {
  const lunes = session('1', '2026-03-02T10:00:00Z', 'pierna');
  const martes = session('2', '2026-03-03T10:00:00Z', 'pierna');
  const miercoles = session('3', '2026-03-04T10:00:00Z', 'pierna');
  const otra = session('4', '2026-03-03T12:00:00Z', 'espalda');
  const todas = [miercoles, otra, lunes, martes];

  it('da el más reciente de la misma rutina que empezó antes', () => {
    expect(previousSession(miercoles, todas)?._id).toBe('2');
    expect(previousSession(martes, todas)?._id).toBe('1');
  });

  it('el primero de la rutina no tiene anterior', () => {
    expect(previousSession(lunes, todas)).toBeUndefined();
  });

  it('un entrenamiento libre no se compara', () => {
    const libre = session('5', '2026-03-05T10:00:00Z');
    expect(previousSession(libre, [libre, lunes])).toBeUndefined();
  });
});
