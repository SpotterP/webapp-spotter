// Las estrellas de la valoración de un entrenamiento: llenas las que se dieron y vacías el resto, hasta 5.
// Si llega algo fuera de 1 a 5 se ajusta, para que nunca se pinten más o menos de 5 estrellas.
export function ratingStars(rating: number): string {
  const full = Math.min(5, Math.max(0, Math.round(rating)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}
