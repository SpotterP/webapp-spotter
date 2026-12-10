import type { DayOfWeek, ExerciseCategory, Workout } from '../types';
import { trainedTones, type BodyTone } from '../components/bodyFigure';
import { addDay, dayOfWeekOf, groupByDay, monthKey, removeDay, WEEK_DAYS } from './calendarDays';

/** Una fecha como AAAA-MM-DD en la hora local del navegador (no usa toISOString, que va en UTC). */
export function isoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Los siete días de la semana de `today`, de lunes a domingo, a medianoche local. Se construyen con
 * new Date(año, mes, día) para que un cambio de hora no los desplace.
 */
export function weekDates(today: Date): Date[] {
  const sinceMonday = (today.getDay() + 6) % 7;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - sinceMonday);
  return Array.from(
    { length: 7 },
    (_, index) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index),
  );
}

/** Los meses (AAAA-MM) que tocan los días de la semana de `today`, sin repetir y en orden (1 o 2). */
export function weekMonths(today: Date): string[] {
  return [...new Set(weekDates(today).map(monthKey))];
}

/** Un día de la tira de la semana que enseña Plan. */
export interface WeekDay {
  day: DayOfWeek;
  date: string;
  dayNumber: number;
  workouts: Workout[];
  trained: boolean;
  isToday: boolean;
}

/** Las rutinas de cada día de la semana de `today`, con su fecha, si se entrenó y si es hoy. */
export function weekStrip(workouts: Workout[], trainedDates: string[], today: Date): WeekDay[] {
  const byDay = groupByDay(workouts);
  const todayKey = isoDate(today);

  return weekDates(today).map((date, index) => {
    const key = isoDate(date);
    return {
      day: WEEK_DAYS[index],
      date: key,
      dayNumber: date.getDate(),
      workouts: byDay[WEEK_DAYS[index]],
      trained: trainedDates.includes(key),
      isToday: key === todayKey,
    };
  });
}

/** Las rutinas asignadas al día de la semana de `today`, ordenadas por nombre. */
export function todaysWorkouts(workouts: Workout[], today: Date): Workout[] {
  return groupByDay(workouts)[dayOfWeekOf(today)];
}

/** La suma de las series de todos los ejercicios de una rutina. */
export function workoutSets(workout: Workout): number {
  return workout.exercises.reduce((total, item) => total + item.sets, 0);
}

/**
 * Las series de una rutina por categoría (grupo muscular), sin repetir categorías. Se ignoran los
 * ejercicios que vienen como texto o los que no tienen categoría.
 */
export function workoutGroups(workout: Workout): Array<{ category: ExerciseCategory; sets: number }> {
  const setsByCategory = new Map<ExerciseCategory, number>();

  for (const item of workout.exercises) {
    if (typeof item.exercise === 'string' || !item.exercise.category) continue;
    const category = item.exercise.category;
    setsByCategory.set(category, (setsByCategory.get(category) ?? 0) + item.sets);
  }

  return [...setsByCategory].map(([category, sets]) => ({ category, sets }));
}

/** El tono "entrenado" de cada grupo de la rutina, para pintar la figura del cuerpo. */
export function workoutTones(workout: Workout): Partial<Record<ExerciseCategory, BodyTone>> {
  return trainedTones(workoutGroups(workout), 'week');
}

/** Los días de una rutina tras pulsar un día: si estaba se quita, si no se añade. */
export function toggleDay(days: DayOfWeek[], day: DayOfWeek): DayOfWeek[] {
  return days.includes(day) ? removeDay(days, day) : addDay(days, day);
}
