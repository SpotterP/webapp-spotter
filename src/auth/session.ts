import type { User } from '../types';

/**
 * La sesión vive solo en memoria. El token de acceso no se guarda en el navegador y el
 * refresh token ni siquiera lo ve JavaScript: va en una cookie HttpOnly que gestiona el
 * navegador. Al recargar la página se recupera con POST /auth/refresh (ver `restoreSession`).
 */
export interface Session {
  token: string;
  user: User;
}

type Listener = (session: Session | null) => void;
const listeners = new Set<Listener>();

let current: Session | null = null;

// Clave donde una versión anterior guardaba {token, refreshToken, user}.
const LEGACY_KEY = 'spotter.session';

export function loadSession(): Session | null {
  return current;
}

export function saveSession(session: Session | null): void {
  current = session;
  listeners.forEach((listener) => listener(session));
}

export function subscribeSession(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Borra la sesión que una versión anterior dejó en localStorage: sin esto, el refresh token
 * viejo seguiría ahí, al alcance de cualquier script, hasta que alguien limpiara el navegador.
 */
export function purgeLegacySession(): void {
  try {
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* sin acceso al almacenamiento no hay nada que borrar */
  }
}
