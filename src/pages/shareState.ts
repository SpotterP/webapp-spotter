// Compartir un entrenamiento con un enlace: si ya está compartido y qué se ofrece en cada caso.
// La API dice `shared` en cada entrenamiento (nunca el código); en las respuestas antiguas no viene y cuenta como no compartido.
export function initialShared(session: { shared?: boolean }): boolean {
  return session.shared === true;
}

export interface ShareActions {
  /** El aviso «Ya compartido». */
  indicator: boolean;
  /** «Copiar enlace»: comparte (o reutiliza el enlace que ya hay) y lo copia. */
  copy: boolean;
  /** «Dejar de compartir». */
  stop: boolean;
}

// Si está compartido se avisa y se puede copiar o dejar de compartir; si no, solo compartir
export function shareActions(shared: boolean): ShareActions {
  return { indicator: shared, copy: true, stop: shared };
}

// Cómo queda tras una acción que salió bien
export function sharedAfter(_shared: boolean, action: 'share' | 'stop'): boolean {
  return action === 'share';
}
