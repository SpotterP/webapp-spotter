export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:1337').replace(
  /\/$/,
  '',
);

// Client ID de Google para el botón "Entrar con Google". No es un secreto. Si no está, el botón no se ve.
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

export const KEYCLOAK_URL: string = (import.meta.env.VITE_KEYCLOAK_URL ?? '').replace(/\/$/, '');
export const KEYCLOAK_REALM: string = import.meta.env.VITE_KEYCLOAK_REALM || 'spotter';
export const KEYCLOAK_CLIENT_ID: string = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'spotter-app';
