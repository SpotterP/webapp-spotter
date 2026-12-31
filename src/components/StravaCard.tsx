import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useI18n } from '../i18n';
import {
  applyStravaCallback,
  clientIdOf,
  connectErrorView,
  connectedView,
  disconnectFailedView,
  prepareStravaConnect,
  readStravaCallback,
  retryAction,
  stravaRedirectUri,
  viewFromStatus,
} from '../pages/stravaConnect';
import type { StravaCallback, StravaView } from '../pages/stravaConnect';
import { ConfirmDialog } from './ConfirmDialog';

// Estado de la conexión de Marta con Strava. Los tokens viven en la API: aquí solo se pide el estado,
// se manda el code de la vuelta y se desconecta. La lógica de cada estado está en pages/stravaConnect.ts.
export function StravaCard() {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [view, setView] = useState<StravaView>({ status: 'loading' });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // StrictMode ejecuta el efecto dos veces y el code de Strava solo vale una vez: se procesa una sola vez
  const started = useRef(false);

  async function loadStatus(): Promise<StravaView> {
    try {
      return viewFromStatus(await api.stravaStatus());
    } catch {
      return { status: 'loadError' };
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const callback: StravaCallback = readStravaCallback(location.search, sessionStorage);
    // La vuelta de Strava ya está leída: se quitan sus parámetros de la URL
    if (callback.kind !== 'none') navigate('/perfil', { replace: true });

    void (async () => {
      const loaded = await loadStatus();
      setView(applyStravaCallback(loaded, callback));
      if (callback.kind !== 'connect') return;

      try {
        setView(connectedView(await api.stravaConnect(callback.code)));
      } catch {
        setView(connectErrorView(clientIdOf(loaded)));
      }
    })();
  }, [location.search, navigate]);

  // Se va a Strava a pedir el permiso. El state queda guardado para comprobarlo al volver
  function authorize(clientId: string) {
    window.location.assign(
      prepareStravaConnect(clientId, stravaRedirectUri(window.location.origin), sessionStorage),
    );
  }

  async function retry() {
    if (view.status === 'connectError' && view.clientId && retryAction(view) === 'authorize') {
      authorize(view.clientId);
      return;
    }
    setView({ status: 'loading' });
    setView(await loadStatus());
  }

  async function disconnect() {
    setBusy(true);
    try {
      await api.stravaDisconnect();
      setConfirmOpen(false);
      setView(await loadStatus());
    } catch {
      setConfirmOpen(false);
      setView((current) => (current.status === 'connected' ? disconnectFailedView(current) : current));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card profile" aria-labelledby="strava-title">
      <h2 id="strava-title" className="display-sm">
        {t('profile.strava.title')}
      </h2>
      <small className="caption muted">{t('profile.strava.hint')}</small>

      {view.status === 'loading' && <p className="muted">{t('common.loading')}</p>}

      {view.status === 'connecting' && <p className="muted">{t('profile.strava.connecting')}</p>}

      {view.status === 'unavailable' && <p className="muted">{t('profile.strava.unavailable')}</p>}

      {view.status === 'disconnected' && (
        <>
          {view.notice === 'cancelled' && (
            <p className="notice" role="status">
              {t('profile.strava.cancelled')}
            </p>
          )}
          <button
            type="button"
            className="button button--primary"
            onClick={() => authorize(view.clientId)}
          >
            {t('profile.strava.connect')}
          </button>
        </>
      )}

      {view.status === 'connected' && (
        <>
          <p className="notice notice--ok" role="status">
            {view.athleteName
              ? t('profile.strava.connectedAs', { name: view.athleteName })
              : t('profile.strava.connectedPlain')}
          </p>
          {view.disconnectFailed && (
            <p className="notice notice--error" role="alert">
              {t('profile.strava.disconnectFailed')}
            </p>
          )}
          <button type="button" className="button button--secondary" onClick={() => setConfirmOpen(true)}>
            {t('profile.strava.disconnect')}
          </button>
          <ConfirmDialog
            open={confirmOpen}
            title={t('profile.strava.disconnectTitle')}
            message={t('profile.strava.disconnectMessage')}
            confirmLabel={t('profile.strava.disconnectConfirm')}
            busy={busy}
            onConfirm={() => void disconnect()}
            onCancel={() => setConfirmOpen(false)}
          />
        </>
      )}

      {view.status === 'connectError' && (
        <>
          <p className="notice notice--error" role="alert">
            {t(view.missingScope ? 'profile.strava.missingScope' : 'profile.strava.connectFailed')}
          </p>
          <button type="button" className="button button--secondary" onClick={() => void retry()}>
            {t('profile.strava.retry')}
          </button>
        </>
      )}

      {view.status === 'loadError' && (
        <>
          <p className="notice notice--error" role="alert">
            {t('profile.strava.loadFailed')}
          </p>
          <button type="button" className="button button--secondary" onClick={() => void retry()}>
            {t('profile.strava.retry')}
          </button>
        </>
      )}
    </section>
  );
}
