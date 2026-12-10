// Cuentas de la estimación por audio en la página de Comidas.
import { MEAL_TIMES } from '../types';
import type { MealTime } from '../types';

/** Máximo de items que acepta la API en una llamada a addEstimatedMeal (el límite de /batch). */
export const MAX_BATCH_ITEMS = 8;

/** Formatos de audio que se prueban en orden. Gana el primero que soporte el navegador. */
export const AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
] as const;

/**
 * El primer formato de grabación que soporte el navegador, o null si no hay ninguno.
 * Recibe el predicado `MediaRecorder.isTypeSupported` para poder probarlo sin navegador.
 */
export function pickAudioMime(
  isTypeSupported: (mime: string) => boolean,
): (typeof AUDIO_MIME_TYPES)[number] | null {
  for (const mime of AUDIO_MIME_TYPES) {
    if (isTypeSupported(mime)) return mime;
  }
  return null;
}

/** Trocea una lista en tandas con un máximo de `size` elementos, conservando el orden. Si `size` no vale, devuelve vacío. */
export function chunkIntoBatches<T>(items: T[], size: number): T[][] {
  if (size < 1) return [];
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}

/** Une items por franja del día, en el orden desayuno, comida, cena y snack. Las franjas sin items no salen. */
export function groupAudioByMealTime<T extends { mealTime: MealTime }>(
  items: T[],
): Array<{ time: MealTime; items: T[] }> {
  return MEAL_TIMES.map((time) => ({ time, items: items.filter((item) => item.mealTime === time) })).filter(
    (group) => group.items.length > 0,
  );
}