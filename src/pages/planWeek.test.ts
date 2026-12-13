import { describe, expect, it } from 'vitest';
import type { DayOfWeek, ExerciseCategory, Workout, WorkoutExercise } from '../types';
import {
  isoDate,
  todaysWorkouts,
  toggleDay,
  weekDates,
  weekMonths,
  weekStrip,
  workoutGroups,
  workoutSets,
  workoutTones,
} from './planWeek';

// Las fechas se crean en la hora local, así las pruebas valen en cualquier zona horaria

function workout(name: string, days: DayOfWeek[], exercises: WorkoutExercise[] = []): Workout {
  return { _id: name.toLowerCase(), name, days, exercises };
}

function exercise(name: string, sets: number, category?: ExerciseCategory): WorkoutExercise {
  return { exercise: { _id: name.toLowerCase(), name, category }, sets, reps: 10 };
}

describe('isoDate', () => {
  it('da la fecha local como AAAA-MM-DD, sin pasar a UTC', () => {
    // A las 23:30 locales, toISOString ya sería otro día en algunas zonas
    expect(isoDate(new Date(2026, 11, 5, 23, 30))).toBe('2026-12-05');
    expect(isoDate(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
  });
});

describe('weekDates', () => {
  it('da los siete días de lunes a domingo a medianoche', () => {
    // Jueves 31 de diciembre de 2026
    const days = weekDates(new Date(2026, 11, 31, 16, 30));

    expect(days).toHaveLength(7);
    expect(days[0]).toEqual(new Date(2026, 11, 28));
    expect(days[6]).toEqual(new Date(2027, 0, 3));
    expect(days.every((day) => day.getHours() === 0 && day.getMinutes() === 0)).toBe(true);
  });

  it('si hoy es domingo, la semana empieza el lunes anterior', () => {
    // Domingo 6 de diciembre de 2026
    const days = weekDates(new Date(2026, 11, 6));

    expect(days[0]).toEqual(new Date(2026, 10, 30));
    expect(days[6]).toEqual(new Date(2026, 11, 6));
  });
});

describe('weekMonths', () => {
  it('da los meses que toca la semana, sin repetir y en orden', () => {
    expect(weekMonths(new Date(2026, 11, 31))).toEqual(['2026-12', '2027-01']);
  });

  it('un mes que cabe entero en la semana da un solo mes', () => {
    expect(weekMonths(new Date(2026, 11, 10))).toEqual(['2026-12']);
  });
});

describe('weekStrip', () => {
  it('da siete días de lunes a domingo con su fecha, número, rutinas y estado', () => {
    const pierna = workout('Pierna', ['MONDAY']);
    const pecho = workout('Pecho', ['THURSDAY']);
    const strip = weekStrip([pierna, pecho], ['2026-12-31'], new Date(2026, 11, 31, 10, 0));

    expect(strip).toHaveLength(7);
    expect(strip[0].day).toBe('MONDAY');
    expect(strip[0].date).toBe('2026-12-28');
    expect(strip[0].dayNumber).toBe(28);
    expect(strip[0].workouts).toEqual([pierna]);
    expect(strip[3].day).toBe('THURSDAY');
    expect(strip[3].workouts).toEqual([pecho]);
    expect(strip[3].date).toBe('2026-12-31');
    expect(strip[3].trained).toBe(true);
    expect(strip[3].isToday).toBe(true);
    expect(strip[0].isToday).toBe(false);
    expect(strip[6].day).toBe('SUNDAY');
    expect(strip[6].date).toBe('2027-01-03');
  });
});

describe('todaysWorkouts', () => {
  it('da las rutinas del día de hoy, ordenadas por nombre', () => {
    const today = new Date(2026, 11, 31); // jueves
    const lista = [
      workout('Pierna', ['THURSDAY']),
      workout('Cardio', ['THURSDAY']),
      workout('Pecho', ['MONDAY']),
    ];

    expect(todaysWorkouts(lista, today).map((w) => w.name)).toEqual(['Cardio', 'Pierna']);
  });

  it('un día sin rutinas da una lista vacía', () => {
    expect(todaysWorkouts([workout('Pecho', ['MONDAY'])], new Date(2026, 11, 31))).toEqual([]);
  });
});

describe('workoutSets', () => {
  it('suma las series de todos los ejercicios', () => {
    const routine = workout('Full', ['MONDAY'], [
      exercise('Press', 3),
      { exercise: 'Sentadilla', sets: 4, reps: 8 },
    ]);

    expect(workoutSets(routine)).toBe(7);
  });

  it('una rutina sin ejercicios suma cero', () => {
    expect(workoutSets(workout('Vacía', []))).toBe(0);
  });
});

describe('workoutGroups', () => {
  it('suma las series por categoría, sin repetir, e ignora textos y ejercicios sin categoría', () => {
    const routine = workout('Push', ['MONDAY'], [
      exercise('Press', 3, 'CHEST'),
      exercise('Aperturas', 4, 'CHEST'),
      exercise('Extensiones', 2, 'ARMS'),
      { exercise: 'Sentadilla', sets: 5, reps: 5 },
      { exercise: { _id: 'plancha', name: 'Plancha' }, sets: 3, reps: 30 },
    ]);

    expect(workoutGroups(routine)).toEqual([
      { category: 'CHEST', sets: 7 },
      { category: 'ARMS', sets: 2 },
    ]);
  });

  it('una rutina sin ejercicios con categoría no da grupos', () => {
    expect(workoutGroups(workout('Vacía', []))).toEqual([]);
  });
});

describe('workoutTones', () => {
  it('pinta cada grupo según sus series de la semana', () => {
    const routine = workout('Push', ['MONDAY'], [
      exercise('Press', 4, 'CHEST'),
      exercise('Aperturas', 3, 'CHEST'),
      exercise('Curl', 1, 'ARMS'),
    ]);

    // CHEST tiene 7 series (nivel 3), ARMS tiene 1 (nivel 1)
    expect(workoutTones(routine)).toEqual({ CHEST: 'level3', ARMS: 'level1' });
  });

  it('el cardio no se pinta porque no tiene músculo en la figura', () => {
    const routine = workout('Cardio', ['MONDAY'], [exercise('Correr', 5, 'CARDIO')]);

    expect(workoutTones(routine)).toEqual({});
  });
});

describe('toggleDay', () => {
  it('quita el día si ya estaba y lo deja en orden de la semana', () => {
    expect(toggleDay(['MONDAY', 'THURSDAY'], 'MONDAY')).toEqual(['THURSDAY']);
  });

  it('añade el día si no estaba y lo deja en orden de la semana', () => {
    expect(toggleDay(['FRIDAY'], 'MONDAY')).toEqual(['MONDAY', 'FRIDAY']);
  });

  it('no cambia la lista que recibe', () => {
    const days: DayOfWeek[] = ['MONDAY'];

    toggleDay(days, 'MONDAY');

    expect(days).toEqual(['MONDAY']);
  });
});
