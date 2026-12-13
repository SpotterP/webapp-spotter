import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { TrainingSession } from '../types';
import { WorkoutLinks } from './WorkoutLinks';

// Cuántos se enseñan en el perfil
const SHOWN = 3;

// "Mis entrenos" en el perfil: los tres últimos y un enlace para verlos todos
export function RecentWorkouts() {
  const { t } = useI18n();
  const [sessions, setSessions] = useState<TrainingSession[] | null>(null);
  const [total, setTotal] = useState(0);
  const [names, setNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  // Sube al pulsar Reintentar, para volver a pedirlos
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.mySessionsPage(1, SHOWN), api.myWorkouts()])
      .then(([{ sessions, pagination }, { workouts }]) => {
        if (cancelled) return;
        setSessions(sessions);
        setTotal(pagination.total);
        setNames(Object.fromEntries(workouts.map((workout) => [workout._id, workout.name])));
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadWorkouts'));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, t]);

  return (
    <section aria-labelledby="recent-title">
      <h2 id="recent-title" className="display-sm section-title">
        {t('workouts.title')}
      </h2>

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
      {!error && !sessions && <p className="muted">{t('common.loading')}</p>}
      {!error && sessions?.length === 0 && <p className="empty">{t('workouts.none')}</p>}
      {!error && sessions && sessions.length > 0 && (
        <>
          <WorkoutLinks sessions={sessions} names={names} from="/perfil" />
          {total > SHOWN && (
            <p>
              <Link to="/perfil/entrenos">{t('workouts.all')}</Link>
            </p>
          )}
        </>
      )}
    </section>
  );
}
