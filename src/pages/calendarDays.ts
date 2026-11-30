import type { DayOfWeek, Workout } from '../types';

// Los días de la semana, de lunes a domingo, con las claves que usa la API
export const WEEK_DAYS: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

/**
 * Reparte las rutinas por día de la semana. Una rutina con varios días sale en cada uno de ellos.
 * Todos los días salen en el resultado, aunque no tengan rutinas (lista vacía). Dentro de cada día
 * se ordenan por nombre. Un día que no sea de la semana (un dato raro de la API) se ignora.
 */
export function groupByDay(workouts: Workout[]): Record<DayOfWeek, Workout[]> {
  const week = Object.fromEntries(WEEK_DAYS.map((day) => [day, [] as Workout[]])) as Record<
    DayOfWeek,
    Workout[]
  >;

  for (const workout of workouts) {
    for (const day of new Set(workout.days ?? [])) {
      week[day]?.push(workout);
    }
  }

  for (const day of WEEK_DAYS) {
    week[day].sort((a, b) => a.name.localeCompare(b.name));
  }

  return week;
}

/** El día de la semana de una fecha, con las claves de la API (Date.getDay() empieza en domingo). */
export function dayOfWeekOf(date: Date): DayOfWeek {
  return WEEK_DAYS[(date.getDay() + 6) % 7];
}

/** Cuántas rutinas tienen al menos un día asignado. */
export function countAssigned(workouts: Workout[]): number {
  return workouts.filter((workout) => (workout.days ?? []).length > 0).length;
}

/**
 * Los días de una rutina después de moverla de un día a otro: se quita `from`, se pone `to` (sin
 * repetirlo si ya estaba) y los días quedan en el orden de la semana. Si `from` y `to` son el mismo
 * día, no cambia nada.
 */
export function moveDay(days: DayOfWeek[], from: DayOfWeek, to: DayOfWeek): DayOfWeek[] {
  const next = new Set(days.filter((day) => day !== from));
  next.add(to);
  return WEEK_DAYS.filter((day) => next.has(day));
}

/** La misma lista de rutinas, con los días de una cambiados. El resto no se toca. */
export function withDays(workouts: Workout[], id: string, days: DayOfWeek[]): Workout[] {
  return workouts.map((workout) => (workout._id === id ? { ...workout, days } : workout));
}
