import type { WorkoutExercise } from '../types';

/** El texto «series × repeticiones» de un ejercicio de una rutina, como «3 × 10». */
export function formatSetsReps(item: Pick<WorkoutExercise, 'sets' | 'reps'>): string {
  return `${item.sets} × ${item.reps}`;
}

/** Si el ejercicio comparte su grupo de superserie con otro de la rutina (para marcarlo con el enlace). */
export function hasSupersetPartner(item: WorkoutExercise, all: WorkoutExercise[]): boolean {
  if (!item.supersetGroup) return false;
  return all.some((other) => other !== item && other.supersetGroup === item.supersetGroup);
}