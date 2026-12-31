import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { formatMachineHeight } from '../pages/machineHeight';
import { cleanSessionLocation } from '../pages/sessionLocation';
import type { TrainingSession } from '../types';

interface RoutineHistoryProps {
  workoutId: string;
}

// Historial de una rutina: las veces que se ha hecho, con la fecha y el peso de cada ejercicio
// (GET /users/me/workouts/:id/history). Así Marta ve lo que levantó la última vez antes de entrenar.
export function RoutineHistory({ workoutId }: RoutineHistoryProps) {
  const { t, lang, exerciseName } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const [sessions, setSessions] = useState<TrainingSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .workoutHistory(workoutId)
      .then(({ sessions }) => {
        if (!cancelled) setSessions(sessions);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadHistory'));
      });
    return () => {
      cancelled = true;
    };
  }, [workoutId, t]);

  const day = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <section className="history" aria-labelledby="history-title">
      <h2 id="history-title" className="display-sm">
        {t('history.title')}
      </h2>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !sessions && <p className="muted">{t('common.loading')}</p>}

      {/* Si nunca ha hecho la rutina, un mensaje en vez de la lista vacía */}
      {sessions && sessions.length === 0 && <p className="empty">{t('history.empty')}</p>}

      {sessions && sessions.length > 0 && (
        <ol className="history__list">
          {sessions.map((session) => {
            const place = cleanSessionLocation(session.location);
            return (
              <li key={session._id} className="history__item">
                <h3 className="history__date">
                  {day(session.startedAt)}
                  {place ? ` · ${place}` : ''}
                </h3>
                <ul className="history__exercises">
                  {session.exercises.map((item, index) => {
                    const machineHeight = formatMachineHeight(item.height, locale);
                    return (
                      <li key={item.exercise?._id ?? `missing-${index}`}>
                        <span className="history__name">
                          {item.exercise ? exerciseName(item.exercise) : t('edit.missingName')}
                        </span>
                        {/* Cada serie como "10 × 80 kg" y, si tiene, la altura de la máquina */}
                        <span className="muted">
                          {item.sets.map((set) => `${set.reps} × ${set.weight} kg`).join(' · ')}
                          {machineHeight ? ` · ${t('session.machineHeight', { n: machineHeight })}` : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
