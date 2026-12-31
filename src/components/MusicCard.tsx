import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { SPOTIFY_CLIENT_ID } from '../config';
import { useI18n } from '../i18n';
import {
  cleanSpotifyUrl,
  prepareSpotifyConnect,
  readSpotifyCallback,
  spotifyRedirectUri,
} from '../pages/spotifyConnect';
import type { MusicConnection, MusicPlaylist } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import './MusicCard.css';

// Tarjeta de música (Spotify) en Perfil: conectar cuenta, elegir la playlist del entreno y desconectar.
// Los tokens se quedan en el servidor; aquí solo se gestiona el code de vuelta y la playlist activa.
export function MusicCard() {
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [music, setMusic] = useState<MusicConnection | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [playlists, setPlaylists] = useState<MusicPlaylist[] | null>(null);
  const [loadingPlaylists, setLoadingPlaylists] = useState(false);
  const [savingPlaylist, setSavingPlaylist] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // StrictMode ejecuta el efecto dos veces y el code de Spotify solo vale una vez
  const handledCallback = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const callback = handledCallback.current
      ? { kind: 'none' as const }
      : readSpotifyCallback(location.search, sessionStorage);

    if (callback.kind !== 'none') {
      handledCallback.current = true;
      navigate(cleanSpotifyUrl(location.pathname, location.search, location.hash), { replace: true });
    }

    const loadCurrent = () =>
      api
        .musicStatus()
        .then((result) => {
          if (!cancelled) {
            setMusic(result.music);
            setLoaded(true);
          }
        })
        .catch((e) => {
          if (!cancelled) {
            setNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('errors.musicLoad') });
            setLoaded(true);
          }
        });

    if (callback.kind === 'code') {
      const redirectUri = spotifyRedirectUri(window.location.origin);
      Promise.resolve()
        .then(() => {
          if (!cancelled) setConnecting(true);
          return api.connectSpotify(callback.code, redirectUri);
        })
        .then((result) => {
          if (!cancelled) {
            setMusic(result.music);
            setNotice({ kind: 'ok', text: t('music.connectedNotice', { name: result.music.accountName }) });
            setLoaded(true);
          }
        })
        .catch((e) => {
          if (!cancelled) {
            setNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('errors.musicConnect') });
            void loadCurrent();
          }
        })
        .finally(() => {
          if (!cancelled) setConnecting(false);
        });
    } else {
      if (callback.kind === 'cancelled') {
        Promise.resolve().then(() => {
          if (!cancelled) setNotice({ kind: 'error', text: t('music.cancelled') });
        });
      } else if (callback.kind === 'invalid') {
        Promise.resolve().then(() => {
          if (!cancelled) setNotice({ kind: 'error', text: t('errors.musicConnect') });
        });
      }
      void loadCurrent();
    }

    return () => {
      cancelled = true;
    };
  }, [location.hash, location.pathname, location.search, navigate, t]);

  function startConnect() {
    if (!SPOTIFY_CLIENT_ID) return;
    const url = prepareSpotifyConnect(
      SPOTIFY_CLIENT_ID,
      spotifyRedirectUri(window.location.origin),
      sessionStorage,
    );
    window.location.assign(url);
  }

  function loadPlaylists() {
    setLoadingPlaylists(true);
    setNotice(null);
    api
      .musicPlaylists()
      .then((result) => setPlaylists(result.playlists))
      .catch((e) => {
        setNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('errors.musicPlaylists') });
      })
      .finally(() => setLoadingPlaylists(false));
  }

  function choosePlaylist(playlistId: string) {
    setSavingPlaylist(true);
    setNotice(null);
    api
      .selectMusicPlaylist(playlistId)
      .then((result) => {
        setMusic(result.music);
        setPlaylists(null);
        setNotice({
          kind: 'ok',
          text: t('music.playlistSaved', { name: result.music.playlist?.name ?? '' }),
        });
      })
      .catch((e) => {
        setNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('errors.musicPlaylistSave') });
      })
      .finally(() => setSavingPlaylist(false));
  }

  function disconnect() {
    setDisconnecting(true);
    setNotice(null);
    api
      .disconnectMusic()
      .then(() => {
        setMusic(null);
        setPlaylists(null);
        setConfirmDisconnect(false);
        setNotice({ kind: 'ok', text: t('music.disconnectedNotice') });
      })
      .catch((e) => {
        setNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('errors.musicDisconnect') });
      })
      .finally(() => setDisconnecting(false));
  }

  return (
    <section className="card profile" aria-labelledby="music-title">
      <h2 id="music-title" className="display-sm">
        {t('music.title')}
      </h2>
      <p className="body-sm muted">{t('music.hint')}</p>

      {(connecting || !loaded) && (
        <p className="muted">{connecting ? t('music.connecting') : t('common.loading')}</p>
      )}

      {loaded && !connecting && !music && (
        <>
          <p className="muted">{t('music.notConnected')}</p>
          {SPOTIFY_CLIENT_ID ? (
            <button type="button" className="button button--primary" onClick={startConnect}>
              {t('music.connect')}
            </button>
          ) : (
            <p className="body-sm muted">{t('music.unconfigured')}</p>
          )}
        </>
      )}

      {loaded && !connecting && music && (
        <>
          <p>
            <strong>{t('music.connectedAs', { name: music.accountName })}</strong>
          </p>
          <p className="body-sm muted">
            {music.playlist
              ? t('music.currentPlaylist', { name: music.playlist.name })
              : t('music.noPlaylist')}
          </p>
          <div className="music-card__actions">
            <button
              type="button"
              className="button button--secondary"
              disabled={loadingPlaylists || savingPlaylist}
              onClick={loadPlaylists}
            >
              {loadingPlaylists
                ? t('common.loading')
                : t(music.playlist ? 'music.changePlaylist' : 'music.choosePlaylist')}
            </button>
            <button
              type="button"
              className="button button--secondary"
              disabled={disconnecting}
              onClick={() => setConfirmDisconnect(true)}
            >
              {t('music.disconnect')}
            </button>
          </div>

          {playlists && playlists.length === 0 && <p className="empty">{t('music.playlistsEmpty')}</p>}
          {playlists && playlists.length > 0 && (
            <ul className="music-card__playlists">
              {playlists.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="button button--secondary music-card__playlist-btn"
                    aria-pressed={music.playlist?.id === item.id}
                    disabled={savingPlaylist}
                    onClick={() => choosePlaylist(item.id)}
                  >
                    <span>{item.name}</span>
                    <span className="muted">{t('music.trackCount', { n: item.tracks })}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <ConfirmDialog
            open={confirmDisconnect}
            title={t('music.disconnectTitle')}
            message={t('music.disconnectMessage')}
            confirmLabel={t('music.disconnect')}
            busy={disconnecting}
            onConfirm={disconnect}
            onCancel={() => setConfirmDisconnect(false)}
          />
        </>
      )}

      {notice && (
        <p
          className={notice.kind === 'ok' ? 'notice notice--ok' : 'notice notice--error'}
          role={notice.kind === 'ok' ? 'status' : 'alert'}
        >
          {notice.text}
        </p>
      )}
    </section>
  );
}
