export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:1337').replace(
  /\/$/,
  '',
);

// Matomo (estadísticas de uso). Si MATOMO_URL está vacío, no se manda nada.
export const MATOMO_URL: string = (import.meta.env.VITE_MATOMO_URL ?? '').replace(/\/$/, '');
export const MATOMO_SITE_ID: string = import.meta.env.VITE_MATOMO_SITE_ID ?? '1';

// Client ID de Google para el botón "Entrar con Google". No es un secreto. Si no está, el botón no se ve.
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
