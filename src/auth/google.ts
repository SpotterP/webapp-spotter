// Carga el script de Google (Google Identity Services) una sola vez.
// El script crea window.google, que usamos para pintar el botón y recibir el ID token.

interface GoogleId {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

let loading: Promise<GoogleId> | null = null;

export function loadGoogle(): Promise<GoogleId> {
  if (window.google) return Promise.resolve(window.google.accounts.id);
  if (!loading) {
    loading = new Promise<GoogleId>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () =>
        window.google ? resolve(window.google.accounts.id) : reject(new Error('google'));
      script.onerror = () => {
        // Si falla (sin red, bloqueado), se podrá volver a intentar
        loading = null;
        script.remove();
        reject(new Error('google'));
      };
      document.head.append(script);
    });
  }
  return loading;
}
