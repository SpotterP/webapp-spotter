// La página pública de un entrenamiento compartido. El código es el que devuelve la API al compartir
export function sharedPagePath(token: string): string {
  return `/compartido/${encodeURIComponent(token)}`;
}

// El enlace que se copia: con el origen de la web, no el de la API (la API solo da el código)
export function sharedPageUrl(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}${sharedPagePath(token)}`;
}
