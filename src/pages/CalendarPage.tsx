import { useEffect, useState } from 'react';
import type { DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { DayOfWeek, Workout } from '../types';
import { countAssigned, dayOfWeekOf, groupByDay, moveDay, WEEK_DAYS, withDays } from './calendarDays';

// Calendario de la semana: de lunes a domingo, con las rutinas que el usuario tiene asignadas a cada
// día (GET /users/me/workouts). Una rutina se cambia de día arrastrándola a otro día, o con el selector
// "Mover a…" que tiene cada una (para el teclado y el móvil, donde arrastrar no funciona bien).
// Al pulsar una rutina se abre su edición.
export function CalendarPage() {
  const { t } = useI18n();
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // El día de hoy, calculado al abrir la página (no cambia si se deja abierta pasada la medianoche)
  const [today] = useState(() => dayOfWeekOf(new Date()));

  // Lo que se está arrastrando (la rutina y el día del que sale) y el día por el que pasa
  const [dragging, setDragging] = useState<{ id: string; from: DayOfWeek } | null>(null);
  const [over, setOver] = useState<DayOfWeek | null>(null);
  // Rutinas que se están guardando: mientras tanto no se pueden volver a mover
  const [saving, setSaving] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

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

  // Cambia una rutina de día: se ve al instante y se guarda en la API (solo el nombre y los días: la API
  // deja los ejercicios como están). Si falla, la rutina vuelve a su día de antes y se avisa.
  async function move(workout: Workout, from: DayOfWeek, to: DayOfWeek) {
    if (from === to || saving.includes(workout._id)) return;

    const days = moveDay(workout.days, from, to);
    setStatus(null);
    setMoveError(null);
    setWorkouts((current) => current && withDays(current, workout._id, days));
    setSaving((current) => [...current, workout._id]);

    try {
      const { workout: saved } = await api.updateMyWorkout(workout._id, { name: workout.name, days });
      // Los días que ha guardado la API son los que valen
      setWorkouts((current) => current && withDays(current, workout._id, saved.days));
      setStatus(t('calendar.moved', { name: workout.name, day: t(`day.${to}`) }));
    } catch (e) {
      setWorkouts((current) => current && withDays(current, workout._id, workout.days));
      setMoveError(e instanceof ApiError ? e.message : t('errors.moveRoutine'));
    } finally {
      setSaving((current) => current.filter((id) => id !== workout._id));
    }
  }

  function onDrop(event: DragEvent<HTMLLIElement>, day: DayOfWeek) {
    event.preventDefault();
    const dropped = dragging;
    setDragging(null);
    setOver(null);

    const workout = dropped && workouts?.find((item) => item._id === dropped.id);
    if (dropped && workout) void move(workout, dropped.from, day);
  }

  function onDragLeave(event: DragEvent<HTMLLIElement>) {
    // Al pasar de un día a un elemento que está dentro de él no se ha salido del día
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
  }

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
      {workouts && countAssigned(workouts) > 0 && <p className="body-sm muted">{t('calendar.dragHint')}</p>}

      {moveError && (
        <p className="notice notice--error" role="alert">
          {moveError}
        </p>
      )}
      {status && (
        <p className="notice notice--ok" role="status">
          {status}
        </p>
      )}

      {week && (
        <ul className="week">
          {WEEK_DAYS.map((day) => (
            <li
              key={day}
              className={`card day${day === today ? ' day--today' : ''}${over === day ? ' day--over' : ''}`}
              aria-current={day === today ? 'date' : undefined}
              onDragOver={(event) => {
                // Solo se puede soltar si se está arrastrando una rutina
                if (!dragging) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                if (over !== day) setOver(day);
              }}
              onDragLeave={onDragLeave}
              onDrop={(event) => onDrop(event, day)}
            >
              <h2 className="display-sm day__name">
                {t(`day.${day}`)}
                {day === today && <span className="day__badge">{t('calendar.today')}</span>}
              </h2>
              {week[day].length === 0 ? (
                <p className="body-sm muted">{t('calendar.empty')}</p>
              ) : (
                <ul className="day__routines">
                  {week[day].map((workout) => {
                    const busy = saving.includes(workout._id);
                    const isDragged = dragging?.id === workout._id && dragging.from === day;
                    return (
                      <li
                        key={workout._id}
                        className={`day__item${isDragged ? ' is-dragging' : ''}${busy ? ' is-saving' : ''}`}
                        draggable={!busy}
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = 'move';
                          // Firefox no empieza a arrastrar si no se guarda algún dato
                          event.dataTransfer.setData('text/plain', workout._id);
                          setDragging({ id: workout._id, from: day });
                        }}
                        onDragEnd={() => {
                          setDragging(null);
                          setOver(null);
                        }}
                      >
                        {/* draggable=false: si no, el navegador arrastra el enlace en vez de la rutina */}
                        <Link to={`/rutinas/${workout._id}`} className="day__routine" draggable={false}>
                          {workout.name}
                        </Link>
                        <select
                          className="day__move"
                          aria-label={t('calendar.moveAria', { name: workout.name })}
                          value=""
                          disabled={busy}
                          onChange={(event) => void move(workout, day, event.target.value as DayOfWeek)}
                        >
                          <option value="" disabled>
                            {t('calendar.moveTo')}
                          </option>
                          {WEEK_DAYS.filter((other) => other !== day).map((other) => (
                            <option key={other} value={other}>
                              {t(`day.${other}`)}
                            </option>
                          ))}
                        </select>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
