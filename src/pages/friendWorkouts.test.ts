import { describe, expect, it } from 'vitest';
import type { WorkoutExercise } from '../types';
import { formatSetsReps, hasSupersetPartner, workoutsFailureMessage } from './friendWorkouts';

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

// Un fallo de la API tal como lo suelta la web: el 404 del servidor dice "not found"
const httpError = (status: number) => ({ status, message: 'not found' });
const texts = { loadError: 'No se han podido cargar las rutinas.', copyGone: 'Esa rutina ya no está.', copyError: 'No se ha podido copiar.' };

describe('workoutsFailureMessage', () => {
  it('al cargar las rutinas nunca enseña el mensaje del servidor, ni con un 404', () => {
    expect(workoutsFailureMessage('load', httpError(404), texts)).toBe(texts.loadError);
    expect(workoutsFailureMessage('load', httpError(500), texts)).toBe(texts.loadError);
    expect(workoutsFailureMessage('load', new Error('boom'), texts)).toBe(texts.loadError);
  });

  it('al copiar, un 404 dice que la rutina ya no está, no "not found"', () => {
    expect(workoutsFailureMessage('copy', httpError(404), texts)).toBe(texts.copyGone);
  });

  it('al copiar, solo se enseña el mensaje de los fallos con status; cualquier otro, el genérico', () => {
    expect(workoutsFailureMessage('copy', httpError(500), texts)).toBe('not found');
    expect(workoutsFailureMessage('copy', httpError(0), texts)).toBe('not found');
    expect(workoutsFailureMessage('copy', new Error('sin red'), texts)).toBe(texts.copyError);
    expect(workoutsFailureMessage('copy', 'vaya', texts)).toBe(texts.copyError);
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