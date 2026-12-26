import { MATOMO_SITE_ID, MATOMO_URL } from './config';

declare global {
  interface Window {
    _paq?: unknown[][];
  }
}

// Carga el script de Matomo. Si no hay MATOMO_URL en el .env, no hace nada.
export function initMatomo() {
  if (!MATOMO_URL || window._paq) return;
  const paq: unknown[][] = (window._paq = []);
  paq.push(['enableLinkTracking']);
  paq.push(['setTrackerUrl', `${MATOMO_URL}/matomo.php`]);
  paq.push(['setSiteId', MATOMO_SITE_ID]);

  const script = document.createElement('script');
  script.async = true;
  script.src = `${MATOMO_URL}/matomo.js`;
  document.head.appendChild(script);
}

// Última pantalla avisada, para no contarla dos veces (en desarrollo React repite los efectos)
let lastPath = '';

// La web es una SPA: hay que avisar a Matomo cada vez que cambia la pantalla.
export function trackPageView(path: string) {
  if (!window._paq || path === lastPath) return;
  lastPath = path;
  window._paq.push(['setCustomUrl', window.location.origin + path]);
  window._paq.push(['setDocumentTitle', document.title]);
  window._paq.push(['trackPageView']);
}
