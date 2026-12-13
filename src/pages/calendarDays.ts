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

/** Los días de una rutina después de añadirle un día: sin repetirlo y en el orden de la semana. */
export function addDay(days: DayOfWeek[], day: DayOfWeek): DayOfWeek[] {
  const next = new Set(days);
  next.add(day);
  return WEEK_DAYS.filter((other) => next.has(other));
}

/** Los días de una rutina después de quitarle un día (en el orden de la semana). */
export function removeDay(days: DayOfWeek[], day: DayOfWeek): DayOfWeek[] {
  return WEEK_DAYS.filter((other) => other !== day && days.includes(other));
}

/**
 * Los días de una rutina después de moverla de un día a otro: se quita `from`, se pone `to` (sin
 * repetirlo si ya estaba) y los días quedan en el orden de la semana. Si `from` y `to` son el mismo
 * día, no cambia nada.
 */
export function moveDay(days: DayOfWeek[], from: DayOfWeek, to: DayOfWeek): DayOfWeek[] {
  return addDay(removeDay(days, from), to);
}

/** Si dos listas de días son las mismas, da igual el orden en que vengan. */
export function sameDays(a: DayOfWeek[], b: DayOfWeek[]): boolean {
  const order = (days: DayOfWeek[]) => WEEK_DAYS.filter((day) => days.includes(day)).join();
  return order(a) === order(b);
}

/** Las rutinas que no están en ningún día, ordenadas por nombre. */
export function unassigned(workouts: Workout[]): Workout[] {
  return workouts
    .filter((workout) => (workout.days ?? []).length === 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Las rutinas que se pueden añadir a un día: las que todavía no están en él, ordenadas por nombre. */
export function availableFor(workouts: Workout[], day: DayOfWeek): Workout[] {
  return workouts
    .filter((workout) => !(workout.days ?? []).includes(day))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** La misma lista de rutinas, con los días de una cambiados. El resto no se toca. */
export function withDays(workouts: Workout[], id: string, days: DayOfWeek[]): Workout[] {
  return workouts.map((workout) => (workout._id === id ? { ...workout, days } : workout));
}

/** El mes de una fecha en el formato de la API: AAAA-MM. */
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** El primer día del mes anterior (step -1) o del siguiente (step 1) al de una fecha. */
export function shiftMonth(date: Date, step: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + step, 1);
}

/**
 * Las casillas de un mes en filas de siete (la semana empieza en lunes): primero los huecos de antes del
 * día 1 (null) y luego cada día con su fecha AAAA-MM-DD y si se entrenó ese día. La última fila no se rellena.
 */
export function monthCells(month: Date, trained: string[]): Array<{ day: number; date: string; trained: boolean } | null> {
  const key = monthKey(month);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const blanks = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const cells: Array<{ day: number; date: string; trained: boolean } | null> = Array(blanks).fill(null);

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${key}-${String(day).padStart(2, '0')}`;
    cells.push({ day, date, trained: trained.includes(date) });
  }
  return cells;
}
