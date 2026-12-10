import type { ProgressPhoto } from '../types';
import { photoProblem } from './sessionPhotos';

/** Las fotos de la más reciente a la más antigua. El mismo día, la que se subió más tarde va antes. */
export function newestFirst<T extends Pick<ProgressPhoto, 'date' | 'createdAt'>>(photos: T[]): T[] {
  return [...photos].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
  });
}

/** Por qué no se puede subir este archivo (mismas reglas que las fotos de un entrenamiento). Null si vale. */
export function uploadProblem(file: { type: string; size: number }): 'type' | 'size' | null {
  return photoProblem(file);
}

/** La lista sin la foto con ese id (la original no se toca). */
export function withoutPhoto<T extends Pick<ProgressPhoto, '_id'>>(photos: T[], id: string): T[] {
  return photos.filter((photo) => photo._id !== id);
}

/** Cuántas fotos se comparan a la vez. */
export const COMPARE_SIZE = 2;

/**
 * Marca o desmarca una foto para comparar. Con dos ya elegidas no se admite una tercera:
 * la selección queda igual (la pantalla deshabilita las demás) y hay que desmarcar antes.
 */
export function toggleSelection(selected: string[], id: string): string[] {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  if (selected.length >= COMPARE_SIZE) return selected;
  return [...selected, id];
}

/** Las dos fotos elegidas, la más antigua primero (izquierda). Null si no son dos fotos que existan. */
export function comparePair<T extends Pick<ProgressPhoto, '_id' | 'date' | 'createdAt'>>(
  photos: T[],
  selected: string[],
): [T, T] | null {
  if (selected.length !== COMPARE_SIZE) return null;
  const chosen = photos.filter((photo) => selected.includes(photo._id));
  if (chosen.length !== COMPARE_SIZE) return null;
  const [newer, older] = newestFirst(chosen);
  return [older, newer];
}
