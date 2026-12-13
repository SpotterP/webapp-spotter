import type { Exercise } from '../types';

// Dirección final de la foto o GIF de un ejercicio, o null si no hay nada que enseñar.
// La API puede mandar una dirección absoluta o una ruta (`/media/...`) de su propio servidor.
export function mediaSrc(exercise: Pick<Exercise, 'mediaUrl'>, apiUrl: string): string | null {
  const url = exercise.mediaUrl?.trim();
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/') && !url.startsWith('//')) return `${apiUrl}${url}`;
  return null;
}
