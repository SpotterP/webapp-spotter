import { EXERCISE_CATEGORIES } from '../types';
import type { SessionSet, SessionSoreness, TrainingSession } from '../types';

// El calentamiento no cuenta para el volumen ni para la mejor serie
export function isWorkingSet(set: SessionSet): boolean {
  return set.type !== 'WARMUP';
}

// Lo levantado en una lista de series: repeticiones × peso de cada una, sumado (sin el calentamiento)
export function setsVolume(sets: SessionSet[]): number {
  return sets.filter(isWorkingSet).reduce((sum, set) => sum + set.reps * set.weight, 0);
}

// Lo levantado en todo el entrenamiento
export function sessionVolume(session: Pick<TrainingSession, 'exercises'>): number {
  return session.exercises.reduce((sum, item) => sum + setsVolume(item.sets), 0);
}

// La posición de la mejor serie: la de más peso y, si empatan, la de más repeticiones.
// Si hay varias iguales, la primera. Sin series (o solo de calentamiento), -1
export function bestSetIndex(sets: SessionSet[]): number {
  let best = -1;
  sets.forEach((set, index) => {
    if (!isWorkingSet(set)) return;
    const current = best === -1 ? undefined : sets[best];
    if (!current || set.weight > current.weight || (set.weight === current.weight && set.reps > current.reps)) best = index;
  });
  return best;
}

// Cuántas series de un entrenamiento batieron un récord
export function recordCount(session: TrainingSession): number {
  return session.exercises.reduce((sum, item) => sum + item.sets.filter((set) => set.isRecord).length, 0);
}

// El entrenamiento anterior de la misma rutina: el más reciente que empezó antes que este.
// Un entrenamiento libre (sin rutina) no se compara con nada
export function previousSession(session: TrainingSession, all: TrainingSession[]): TrainingSession | undefined {
  if (!session.workout) return undefined;
  const start = new Date(session.startedAt).getTime();
  return all
    .filter((other) => other._id !== session._id && other.workout === session.workout && new Date(other.startedAt).getTime() < start)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())[0];
}

// Las molestias de un entrenamiento, de la más fuerte a la más suave (con el mismo nivel, en el orden de los grupos).
// Un entrenamiento antiguo no trae el campo: sin molestias
export function sortedSoreness(session: TrainingSession): SessionSoreness[] {
  return [...(session.soreness ?? [])]
    .filter((item) => item.level > 0)
    .sort((a, b) => b.level - a.level || EXERCISE_CATEGORIES.indexOf(a.category) - EXERCISE_CATEGORIES.indexOf(b.category));
}
