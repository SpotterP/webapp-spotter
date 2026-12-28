import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { Friend, FriendSession, Workout } from '../types';
import { formatSetsReps, hasSupersetPartner, workoutsFailureMessage } from './friendWorkouts';
import { mergeSessions, WORKOUTS_PER_PAGE } from './myWorkouts';
import './FriendProfilePage.css';

// El mensaje de un fallo con las rutinas de una amiga, ya en el idioma activo. Al cargarlas nunca
// es el del servidor: un 404 ahí no dice que ya no seáis amigas (puede ser una web desplegada antes
// que el backend con esa ruta)
const workoutsFailure = (
  failure: 'load' | 'copy',
  error: unknown,
  t: ReturnType<typeof useI18n>['t'],
): string =>
  workoutsFailureMessage(failure, error, {
    loadError: t('friendWorkouts.loadError'),
    copyGone: t('friendWorkouts.copyGone'),
    copyError: t('friendWorkouts.copyError'),
  });

// El perfil de una amiga: sus entrenamientos, el más reciente primero. Solo se mira, no se cambia nada
export function FriendProfilePage() {
  const { friendId = '' } = useParams();
  // Desde Amigos llega ya su nombre; si se entra por la dirección, lo trae la API
  const passed = (useLocation().state as { friend?: Friend } | null)?.friend;
  const { t, formatDateTime, exerciseName } = useI18n();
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
  // Sus rutinas: null mientras cargan, [] si no tiene ninguna. Con sus ejercicios, solo lectura
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [workoutsError, setWorkoutsError] = useState<string | null>(null);
  const [workoutsAttempt, setWorkoutsAttempt] = useState(0);
  // La rutina que se está copiando: mientras tanto no se puede copiar otra
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  // El nombre de la copia que ya está en mis rutinas, tal como la dejó el servidor ("Pierna (2)" si el nombre estaba repetido)
  const [copiedName, setCopiedName] = useState<string | null>(null);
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
    let cancelled = false;
    api
      .friendWorkouts(friendId)
      .then(({ workouts }) => {
        if (cancelled) return;
        setWorkouts(workouts);
        setWorkoutsError(null);
      })
      .catch((e) => {
        if (cancelled) return;
        // Un fallo con sus rutinas se queda en su sección, con reintento: NO tumba el perfil que sí
        // carga, porque un 404 aquí puede ser una web desplegada antes que el backend con esa ruta
        setWorkoutsError(workoutsFailure('load', e, t));
      });
    return () => {
      cancelled = true;
    };
  }, [friendId, workoutsAttempt, t]);

  // Copia la rutina de la amiga a mis rutinas. El servidor devuelve la copia con su nombre final,
  // que puede llevar "(2)" si yo ya tenía una con ese nombre: se enseña tal cual
  async function copyWorkout(workout: Workout) {
    setCopyingId(workout._id);
    setCopyError(null);
    setCopiedName(null);
    try {
      const { workout: copy } = await api.copyFriendWorkout(friendId, workout._id);
      setCopiedName(copy.name);
    } catch (e) {
      // Un 404 es que esa rutina ya no está (o ya no sois amigas): se dice claro, no "not found".
      // En el finally el botón vuelve a quedar activo
      setCopyError(workoutsFailure('copy', e, t));
    } finally {
      setCopyingId(null);
    }
  }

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
          <section className="friend-workouts" aria-labelledby="friend-workouts-title">
            <h2 id="friend-workouts-title" className="display-sm">
              {t('friendWorkouts.title', { name })}
            </h2>
            {copiedName && (
              <p className="notice notice--ok" role="status">
                {t('templates.copied', { name: copiedName })}
              </p>
            )}
            {copyError && (
              <p className="notice notice--error" role="alert">
                {copyError}
              </p>
            )}
            {workoutsError && (
              <>
                <p className="notice notice--error" role="alert">
                  {workoutsError}
                </p>
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={() => setWorkoutsAttempt(workoutsAttempt + 1)}
                >
                  {t('progress.summary.retry')}
                </button>
              </>
            )}
            {!workoutsError && workouts === null && <p className="muted">{t('common.loading')}</p>}
            {!workoutsError && workouts?.length === 0 && (
              <p className="empty">{t('friendWorkouts.empty', { name })}</p>
            )}
            {workouts && workouts.length > 0 && (
              <ul className="friend-workouts__list">
                {workouts.map((workout) => (
                  <li key={workout._id} className="friend-workout">
                    <h3 className="display-sm">{workout.name}</h3>
                    {workout.description && <p className="body-sm muted">{workout.description}</p>}
                    {workout.exercises.length === 0 ? (
                      <p className="body-sm muted">{t('friendWorkouts.noExercises')}</p>
                    ) : (
                      <ul className="friend-workout__exercises body-sm">
                        {/* Un ejercicio que llega sin objeto (daño del servidor) se salta, como en los entrenos */}
                        {workout.exercises.map((item, index) => {
                          if (typeof item.exercise === 'string') return null;
                          return (
                            <li key={`${item.exercise._id}-${index}`}>
                              {item.supersetGroup !== undefined &&
                                hasSupersetPartner(item, workout.exercises) && (
                                  <span className="superset-mark">
                                    🔗 {t('superset.label', { n: item.supersetGroup })}
                                  </span>
                                )}
                              {exerciseName(item.exercise)}
                              <span className="muted"> · {formatSetsReps(item)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <button
                      type="button"
                      className="button button--primary button--small"
                      disabled={copyingId !== null}
                      onClick={() => void copyWorkout(workout)}
                    >
                      {copyingId === workout._id ? t('templates.copying') : t('templates.copy')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
