import type { TrainingSession } from '../types';

/** Cuántos entrenamientos se piden en cada página. */
export const WORKOUTS_PER_PAGE = 20;

/**
 * Añade una página a lo que ya había, sin repetir. Un entrenamiento puede venir en dos páginas
 * seguidas si se guarda uno nuevo mientras se baja por la lista.
 */
export function mergeSessions(current: TrainingSession[], page: TrainingSession[]): TrainingSession[] {
  const known = new Set(current.map((session) => session._id));
  return [...current, ...page.filter((session) => !known.has(session._id))];
}
