import { describe, expect, it } from 'vitest';
import { trainedTones } from '../components/bodyFigure';
import type { ExerciseCategory, SessionExercise } from '../types';
import { sessionGroups } from './sessionMuscles';

// Un ejercicio hecho con n series de 10 × 50 kg
function done(id: string, name: string, category: ExerciseCategory | undefined, n: number): SessionExercise {
  return { exercise: { _id: id, name, category }, sets: Array.from({ length: n }, () => ({ reps: 10, weight: 50 })) };
}

describe('sessionGroups', () => {
  it('agrupa por grupo muscular, con sus series, su volumen y sus ejercicios', () => {
    const groups = sessionGroups({
      exercises: [done('s', 'Sentadilla', 'LEGS', 4), done('p', 'Peso muerto', 'BACK', 3), done('z', 'Zancadas', 'LEGS', 3)],
    });
    expect(groups).toEqual([
      {
        category: 'LEGS',
        sets: 7,
        volume: 3500,
        exercises: [
          { _id: 's', name: 'Sentadilla', sets: 4 },
          { _id: 'z', name: 'Zancadas', sets: 3 },
        ],
      },
      { category: 'BACK', sets: 3, volume: 1500, exercises: [{ _id: 'p', name: 'Peso muerto', sets: 3 }] },
    ]);
  });

  it('el calentamiento no suma al volumen del grupo', () => {
    const press: SessionExercise = {
      exercise: { _id: 'p', name: 'Press banca', category: 'CHEST' },
      sets: [{ reps: 10, weight: 100, type: 'WARMUP' }, { reps: 5, weight: 80 }],
    };
    expect(sessionGroups({ exercises: [press] })[0].volume).toBe(400);
  });

  it('un grupo sale una sola vez aunque se repita el ejercicio', () => {
    const groups = sessionGroups({ exercises: [done('b', 'Press banca', 'CHEST', 3), done('b', 'Press banca', 'CHEST', 2)] });
    expect(groups).toHaveLength(1);
    expect(groups[0].exercises).toEqual([{ _id: 'b', name: 'Press banca', sets: 5 }]);
  });

  it('solo cuenta lo que se hizo: sin ejercicio borrado, sin categoría y sin series', () => {
    const groups = sessionGroups({
      exercises: [{ exercise: null, sets: [{ reps: 5, weight: 5 }] }, done('x', 'Sin grupo', undefined, 3), done('c', 'Curl', 'ARMS', 0)],
    });
    expect(groups).toEqual([]);
  });

  it('un entrenamiento sin ejercicios no tiene grupos', () => {
    expect(sessionGroups({ exercises: [] })).toEqual([]);
  });

  it('si empatan en series, van en el orden de siempre', () => {
    const groups = sessionGroups({ exercises: [done('c', 'Curl', 'ARMS', 2), done('b', 'Press banca', 'CHEST', 2)] });
    expect(groups.map((group) => group.category)).toEqual(['CHEST', 'ARMS']);
  });
});

describe('los tonos de un entrenamiento', () => {
  it('solo el pecho en color si solo se hizo pecho', () => {
    const tones = trainedTones(sessionGroups({ exercises: [done('b', 'Press banca', 'CHEST', 4)] }), 'week');
    expect(tones).toEqual({ CHEST: 'level2' });
  });

  it('el cardio no se pinta en la figura', () => {
    const tones = trainedTones(sessionGroups({ exercises: [done('r', 'Correr', 'CARDIO', 1), done('s', 'Sentadilla', 'LEGS', 10)] }), 'week');
    expect(tones).toEqual({ LEGS: 'level4' });
  });
});
