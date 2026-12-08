import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { Friend, FriendSession } from '../types';
import { mergeSessions, WORKOUTS_PER_PAGE } from './myWorkouts';

// El perfil de una amiga: sus entrenamientos, el más reciente primero. Solo se mira, no se cambia nada
export function FriendProfilePage() {
  const { friendId = '' } = useParams();
  // Desde Amigos llega ya su nombre; si se entra por la dirección, lo trae la API
  const passed = (useLocation().state as { friend?: Friend } | null)?.friend;
  const { t, formatDateTime } = useI18n();
  const [name, setName] = useState(passed?.name ?? '');
  const [sessions, setSessions] = useState<FriendSession[]>([]);
  const [hasNext, setHasNext] = useState(false);
  // La página que se quiere ver y la última que ha llegado
  const [wanted, setWanted] = useState(1);
  const [loaded, setLoaded] = useState(0);
  const [attempt, setAttempt] = useState(0);
  // La API contesta 404 cuando ya no son amigas
  const [gone, setGone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Una marca al final de la lista: cuando se ve, se pide la página siguiente
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .friendSessions(friendId, wanted, WORKOUTS_PER_PAGE)
      .then(({ friend, sessions, pagination }) => {
        if (cancelled) return;
        setName(friend.name);
        setSessions((current) => mergeSessions(current, sessions));
        setHasNext(pagination.hasNextPage);
        setLoaded(wanted);
        setError(null);
      })
      .catch((e) => {
        if (cancelled) return;
        // 400: el id de la dirección no vale, se trata igual que una desconocida
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) setGone(true);
        else setError(e instanceof ApiError ? e.message : t('errors.loadWorkouts'));
      });
    return () => {
      cancelled = true;
    };
  }, [friendId, wanted, attempt, t]);

  useEffect(() => {
    const mark = end.current;
    if (!mark || !hasNext || loaded !== wanted) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setWanted(loaded + 1);
    });
    observer.observe(mark);
    return () => observer.disconnect();
  }, [hasNext, loaded, wanted]);

  return (
    <>
      <Link to="/amigos" className="back-link">
        <span aria-hidden="true">←</span> {t('friendProfile.back')}
      </Link>
      {name && <h1 className="display-lg">{name}</h1>}

      {gone ? (
        <p className="empty">{t('friendProfile.gone')}</p>
      ) : (
        <>
          <ul className="cards">
            {sessions.map((session) => (
              <li key={session._id} className="card">
                <Link to={`/amigos/${friendId}/entrenos/${session._id}`} className="card__link">
                  <h2 className="display-sm">{session.workoutName ?? t('progress.free')}</h2>
                  <p className="body-sm muted">
                    {formatDateTime(session.startedAt)}
                    {session.photos.length > 0 && (
                      <span role="img" aria-label={t('friendProfile.hasPhotos')}>
                        {' '}
                        📷
                      </span>
                    )}
                  </p>
                </Link>
              </li>
            ))}
          </ul>

          {error && (
            <>
              <p className="notice notice--error" role="alert">
                {error}
              </p>
              <button type="button" className="button button--secondary" onClick={() => setAttempt(attempt + 1)}>
                {t('progress.summary.retry')}
              </button>
            </>
          )}
          {!error && loaded < wanted && <p className="muted">{t('common.loading')}</p>}
          {!error && loaded === 1 && sessions.length === 0 && <p className="empty">{t('friendProfile.none', { name })}</p>}
          <div ref={end} aria-hidden="true" style={{ height: 1 }} />
        </>
      )}
    </>
  );
}
