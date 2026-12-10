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
