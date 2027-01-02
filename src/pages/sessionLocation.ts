// Normaliza el lugar de un entrenamiento: quita espacios sobrantes y devuelve null si está vacío.
// Así los entrenamientos antiguos o con solo espacios no enseñan etiquetas vacías.
export function cleanSessionLocation(location?: string | null): string | null {
  if (typeof location !== 'string') return null;
  const trimmed = location.trim();
  return trimmed.length > 0 ? trimmed : null;
}
