export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:1337').replace(
  /\/$/,
  '',
);

// Keycloak para el login social (Google, GitHub y usuarios del realm). Ninguna es un secreto.
// Si no hay URL, el botón "Entrar con Keycloak" no se ve.
export const KEYCLOAK_URL: string = (import.meta.env.VITE_KEYCLOAK_URL ?? '').replace(/\/$/, '');
export const KEYCLOAK_REALM: string = import.meta.env.VITE_KEYCLOAK_REALM || 'spotter';
export const KEYCLOAK_CLIENT_ID: string = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'spotter-app';

// Cliente público de Spotify (no es un secreto). Si está vacío, la tarjeta avisa de que falta configurarlo.
export const SPOTIFY_CLIENT_ID: string = (import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '').trim();

// Matomo, para las estadísticas de uso. Si no hay URL, no se manda nada.
export const MATOMO_URL: string = (import.meta.env.VITE_MATOMO_URL ?? '').replace(/\/$/, '');
export const MATOMO_SITE_ID: string = import.meta.env.VITE_MATOMO_SITE_ID || '1';
