import type { WorkoutExercise } from '../types';

/** El texto «series × repeticiones» de un ejercicio de una rutina, como «3 × 10». */
export function formatSetsReps(item: Pick<WorkoutExercise, 'sets' | 'reps'>): string {
  return `${item.sets} × ${item.reps}`;
}

/** El fallo de la API tal como lo suelta la web: su estado y su mensaje, si los trae (la red caída no trae). */
function httpFailure(error: unknown): { status: number; message: string } | null {
  if (typeof error !== 'object' || error === null) return null;
  const { status, message } = error as { status?: unknown; message?: unknown };
  return typeof status === 'number' && typeof message === 'string' ? { status, message } : null;
}

/** Los textos traducidos de los fallos de las rutinas de una amiga. */
export interface WorkoutsErrorTexts {
  /** Las rutinas no se han podido cargar. */
  loadError: string;
  /** Al copiar: esa rutina ya no está disponible. */
  copyGone: string;
  /** Al copiar: fallo genérico. */
  copyError: string;
}

/**
 * El mensaje de un fallo con las rutinas de una amiga. Al cargarlas nunca se enseña el del servidor
 * (un 404 ahí no significa que la amiga ya no exista: puede ser un backend desplegado sin la ruta),
 * así que el perfil se queda y el fallo se explica en la sección de rutinas. Al copiar, un 404 es
 * que esa rutina ya no está, y también se dice con nuestras palabras.
 */
export function workoutsFailureMessage(
  failure: 'load' | 'copy',
  error: unknown,
  texts: WorkoutsErrorTexts,
): string {
  if (failure === 'load') return texts.loadError;
  const apiFailure = httpFailure(error);
  if (apiFailure?.status === 404) return texts.copyGone;
  // Los fallos de la API ya vienen con su mensaje (también el status 0 de la red, que ya es un texto
  // traducido). Cualquier otro error se queda en el genérico: no se enseña un mensaje interno en crudo
  return apiFailure ? apiFailure.message : texts.copyError;
}

/** Si el ejercicio comparte su grupo de superserie con otro de la rutina (para marcarlo con el enlace). */
export function hasSupersetPartner(item: WorkoutExercise, all: WorkoutExercise[]): boolean {
  if (!item.supersetGroup) return false;
  return all.some((other) => other !== item && other.supersetGroup === item.supersetGroup);
}