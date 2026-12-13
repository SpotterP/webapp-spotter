// Avisos que se enseñan una vez en la pantalla de login, por ejemplo tras cambiar la contraseña.
// Se guardan en sessionStorage y no en el estado del router: al borrar la sesión, ProtectedRoute
// redirige al login por su cuenta y el estado que se pasara al navegar se perdería.
const KEY = 'spotter.loginNotice';

export type LoginNotice = 'passwordChanged' | 'accountDeleted';

export function setLoginNotice(notice: LoginNotice): void {
  try {
    sessionStorage.setItem(KEY, notice);
  } catch {
    // Sin almacenamiento no hay aviso, pero lo importante (cambiar la contraseña) ya está hecho
  }
}

/** Lee el aviso pendiente sin borrarlo (React puede pintar dos veces); se borra con clearLoginNotice. */
export function readLoginNotice(): LoginNotice | null {
  try {
    const notice = sessionStorage.getItem(KEY);
    return notice === 'passwordChanged' || notice === 'accountDeleted' ? notice : null;
  } catch {
    return null;
  }
}

export function clearLoginNotice(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nada que borrar
  }
}
