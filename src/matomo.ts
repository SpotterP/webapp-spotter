import { MATOMO_SITE_ID, MATOMO_URL } from './config';
import { canShareUsage } from './usageConsent';

declare global {
  interface Window {
    _paq?: unknown[][];
  }
}

// Carga el script de Matomo, una sola vez. Si Matomo no responde, la web sigue igual
function loadMatomo() {
  if (window._paq) return;
  const paq: unknown[][] = (window._paq = []);
  // Sin cookies ni datos de la pantalla o del navegador
  paq.push(['disableCookies']);
  paq.push(['disableBrowserFeatureDetection']);
  // Se manda solo el dominio, no la página en la que está el usuario
  paq.push(['setCustomUrl', window.location.origin]);
  paq.push(['setReferrerUrl', '']);
  paq.push(['setTrackerUrl', `${MATOMO_URL}/matomo.php`]);
  paq.push(['setSiteId', MATOMO_SITE_ID]);

  const script = document.createElement('script');
  script.async = true;
  script.src = `${MATOMO_URL}/matomo.js`;
  document.head.appendChild(script);
}

// Apunta un ejercicio que se ha buscado y no está en el catálogo, solo si el usuario ha dado permiso
export function trackExerciseNotFound(search: string) {
  if (!MATOMO_URL || !canShareUsage()) return;
  loadMatomo();
  window._paq?.push(['trackSiteSearch', search, false, 0]);
}
