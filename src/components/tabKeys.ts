// Pestaña a la que se pasa con el teclado en un grupo de pestañas (role="tablist"):
// flechas izquierda y derecha (dan la vuelta al llegar al final), Inicio y Fin.
// Devuelve null si la tecla no mueve nada.
export function tabFromKey(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
      return (current + 1) % count;
    case 'ArrowLeft':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
