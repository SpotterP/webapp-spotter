import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { Workout } from '../types';
import { countAssigned, dayOfWeekOf, groupByDay, WEEK_DAYS } from './calendarDays';

// Calendario de la semana: de lunes a domingo, con las rutinas que el usuario tiene asignadas a cada
// día (GET /users/me/workouts). Es de solo lectura: los días se asignan desde la app.
// Al pulsar una rutina se abre su edición.
export function CalendarPage() {
  const { t } = useI18n();
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // El día de hoy, calculado al abrir la página (no cambia si se deja abierta pasada la medianoche)
  const [today] = useState(() => dayOfWeekOf(new Date()));

  useEffect(() => {
    let cancelled = false;
    api
      .myWorkouts()
      .then(({ workouts }) => {
        if (!cancelled) setWorkouts(workouts);
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(e instanceof ApiError ? e.message : t('errors.loadRoutines'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const week = workouts ? groupByDay(workouts) : null;

  return (
    <>
      <h1 className="display-lg">{t('calendar.title')}</h1>
      <p className="muted">{t('calendar.intro')}</p>

      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      {!loadError && !workouts && <p className="muted">{t('common.loading')}</p>}

      {workouts && countAssigned(workouts) === 0 && (
        <p className="notice" role="status">
          {workouts.length === 0 ? t('routines.empty') : t('calendar.noneAssigned')}
        </p>
      )}

      {week && (
        <ul className="week">
          {WEEK_DAYS.map((day) => (
            <li
              key={day}
              className={`card day${day === today ? ' day--today' : ''}`}
              aria-current={day === today ? 'date' : undefined}
            >
              <h2 className="display-sm day__name">
                {t(`day.${day}`)}
                {day === today && <span className="day__badge">{t('calendar.today')}</span>}
              </h2>
              {week[day].length === 0 ? (
                <p className="body-sm muted">{t('calendar.empty')}</p>
              ) : (
                <ul className="day__routines">
                  {week[day].map((workout) => (
                    <li key={workout._id}>
                      <Link to={`/rutinas/${workout._id}`} className="day__routine">
                        {workout.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
