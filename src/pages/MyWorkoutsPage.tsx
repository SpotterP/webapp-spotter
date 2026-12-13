import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { WorkoutLinks } from '../components/WorkoutLinks';
import { useI18n } from '../i18n';
import type { TrainingSession } from '../types';
import { mergeSessions, WORKOUTS_PER_PAGE } from './myWorkouts';

// Todos mis entrenamientos, el más reciente primero. Se piden de 20 en 20: al llegar al final salen más
export function MyWorkoutsPage() {
  const { t } = useI18n();
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [hasNext, setHasNext] = useState(false);
  // La página que se quiere ver y la última que ha llegado
  const [wanted, setWanted] = useState(1);
  const [loaded, setLoaded] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // Una marca al final de la lista: cuando se ve, se pide la página siguiente
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .myWorkouts()
      .then(({ workouts }) => {
        if (!cancelled) setNames(Object.fromEntries(workouts.map((workout) => [workout._id, workout.name])));
      })
      // Sin los nombres la lista se ve igual; el error de verdad lo enseña la carga de los entrenos
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .mySessionsPage(wanted, WORKOUTS_PER_PAGE)
      .then(({ sessions, pagination }) => {
        if (cancelled) return;
        setSessions((current) => mergeSessions(current, sessions));
        setHasNext(pagination.hasNextPage);
        setLoaded(wanted);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadWorkouts'));
      });
    return () => {
      cancelled = true;
    };
  }, [wanted, attempt, t]);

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
      <Link to="/perfil" className="back-link">
        <span aria-hidden="true">←</span> {t('workouts.backProfile')}
      </Link>
      <h1 className="display-lg">{t('workouts.title')}</h1>

      <WorkoutLinks sessions={sessions} names={names} from="/perfil/entrenos" />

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
      {!error && loaded === 1 && sessions.length === 0 && <p className="empty">{t('workouts.none')}</p>}
      <div ref={end} aria-hidden="true" style={{ height: 1 }} />
    </>
  );
}
