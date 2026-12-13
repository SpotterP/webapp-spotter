/** Los límites que pone la API. */
export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/**
 * Por qué no se puede subir este archivo, antes de gastar la subida. Null si vale.
 * La API lo vuelve a comprobar.
 */
export function photoProblem(file: { type: string; size: number }): 'type' | 'size' | null {
  if (file.type !== 'image/jpeg' && file.type !== 'image/png') return 'type';
  if (file.size > MAX_PHOTO_BYTES) return 'size';
  return null;
}
