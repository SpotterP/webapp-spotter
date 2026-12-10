import { useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { BodyMuscles } from '../components/BodyMuscles';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TemplatePicker } from '../components/TemplatePicker';
import { useI18n } from '../i18n';
import type { DayOfWeek, Workout } from '../types';
import { CalendarPage } from './CalendarPage';
import { sameDays, WEEK_DAYS, withDays } from './calendarDays';
import { toggleDay, weekMonths, weekStrip, workoutGroups, workoutSets, workoutTones } from './planWeek';
import './PlanPage.css';

// Plan junta en una página las rutinas y el calendario: la vista Semana crea y organiza las rutinas,
// y la vista Mes enseña el calendario de siempre.
export function PlanPage({ view }: { view: 'week' | 'month' }) {
  const navigate = useNavigate();
  const { t } = useI18n();

  // El nombre de la rutina nueva y si se está creando
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Elegir una plantilla de rutina para copiarla a las propias
  const [pickingTemplate, setPickingTemplate] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  // Sube al copiar una plantilla, para que la lista de rutinas se vuelva a pedir
  const [reloadKey, setReloadKey] = useState(0);

  async function onCreate(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || creating) return;
    setCreateError(null);
    setCreating(true);
    try {
      const { workout } = await api.createMyWorkout(trimmed);
      navigate(`/rutinas/${workout._id}`);
    } catch (e) {
      setCreateError(e instanceof ApiError ? e.message : t('errors.createRoutine'));
      setCreating(false);
    }
  }

  // Se ha copiado una plantilla: la rutina nueva sale en la lista y se avisa
  function onTemplateCopied(workout: Workout) {
    setPickingTemplate(false);
    setCopiedNotice(t('templates.copied', { name: workout.name }));
    setReloadKey((current) => current + 1);
  }

  return (
    <>
      <header className="plan-header">
        <h1 className="display-lg">{t('plan.title')}</h1>
        <nav className="plan-views" aria-label={t('plan.views')}>
          <NavLink
            to="/plan"
            end
            className={({ isActive }) => `plan-views__link${isActive ? ' is-active' : ''}`}
          >
            {t('plan.week')}
          </NavLink>
          <NavLink
            to="/plan/mes"
            className={({ isActive }) => `plan-views__link${isActive ? ' is-active' : ''}`}
          >
            {t('plan.month')}
          </NavLink>
        </nav>
        {view === 'week' && (
          <div className="plan-header__actions">
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={() => {
                setCopiedNotice(null);
                setPickingTemplate(true);
              }}
            >
              {t('routines.fromTemplate')}
            </button>
            {/* El botón envía el formulario del nombre, que está debajo de la cabecera */}
            <button
              type="submit"
              form="plan-create"
              className="button button--primary button--small"
              disabled={creating || !name.trim()}
            >
              {creating ? t('routines.creating') : t('routines.create')}
            </button>
          </div>
        )}
      </header>

      {view === 'week' && (
        <>
          <form id="plan-create" className="create plan-create" onSubmit={onCreate}>
            <label className="plan-create__label" htmlFor="new-routine">
              {t('routines.new')}
            </label>
            <input
              id="new-routine"
              className="plan-create__input"
              type="text"
              placeholder={t('routines.placeholder')}
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </form>
          {copiedNotice && (
            <p className="notice notice--ok" role="status">
              {copiedNotice}
            </p>
          )}
          {createError && (
            <p className="notice notice--error" role="alert">
              {createError}
            </p>
          )}
        </>
      )}

      {view === 'week' ? <PlanWeek reloadKey={reloadKey} /> : <CalendarPage embedded />}

      {view === 'week' && (
        <TemplatePicker
          open={pickingTemplate}
          onCopied={onTemplateCopied}
          onClose={() => setPickingTemplate(false)}
        />
      )}
    </>
  );
}

// Vista Semana: la tira de los siete días y las rutinas, con sus días asignados y su botón de borrar.
// `reloadKey` sube al copiar una plantilla y hace que la lista se vuelva a pedir.
function PlanWeek({ reloadKey }: { reloadKey: number }) {
  const { t, exerciseName } = useI18n();

  // El día de hoy, calculado al abrir la vista (no cambia si se deja abierta pasada la medianoche)
  const [today] = useState(() => new Date());

  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Los días entrenados de los meses que toca la semana (puede caer entre dos)
  const [trainedDates, setTrainedDates] = useState<string[]>([]);
  const [daysError, setDaysError] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<Workout | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Rutinas cuyos días se están guardando: mientras tanto no se pueden volver a tocar
  const [saving, setSaving] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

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
  }, [t, reloadKey]);

  // Cada mes de la semana se pide por separado y los días se juntan
  useEffect(() => {
    let cancelled = false;
    Promise.all(weekMonths(today).map((month) => api.trainedDays(month)))
      .then((results) => {
        if (!cancelled) setTrainedDates(results.flatMap((result) => result.days));
      })
      .catch((e) => {
        if (!cancelled) {
          setDaysError(e instanceof ApiError ? e.message : t('errors.loadTrainedDays'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [today, t]);

  async function onConfirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteMyWorkout(toDelete._id);
      setWorkouts((current) => current?.filter((w) => w._id !== toDelete._id) ?? null);
      setToDelete(null);
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : t('errors.deleteRoutine'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  // Un día se ve al instante y se guarda; si falla, la rutina vuelve a como estaba y se avisa
  async function onToggleDay(workout: Workout, day: DayOfWeek) {
    if (saving.includes(workout._id)) return;
    const days = toggleDay(workout.days, day);
    if (sameDays(days, workout.days)) return;

    setStatus(null);
    setSaveError(null);
    setWorkouts((current) => current && withDays(current, workout._id, days));
    setSaving((current) => [...current, workout._id]);

    try {
      const { workout: saved } = await api.updateMyWorkout(workout._id, { name: workout.name, days });
      // Los días que ha guardado la API son los que valen
      setWorkouts((current) => current && withDays(current, workout._id, saved.days));
      setStatus(t('plan.saved', { name: workout.name }));
    } catch (e) {
      setWorkouts((current) => current && withDays(current, workout._id, workout.days));
      setSaveError(e instanceof ApiError ? e.message : t('errors.saveCalendar'));
    } finally {
      setSaving((current) => current.filter((id) => id !== workout._id));
    }
  }

  const strip = workouts ? weekStrip(workouts, trainedDates, today) : [];

  return (
    <>
      <section className="plan-week" aria-labelledby="plan-week-title">
        <h2 id="plan-week-title" className="display-sm">
          {t('plan.weekTitle')}
        </h2>
        {daysError && (
          <p className="notice notice--error" role="alert">
            {daysError}
          </p>
        )}
        {workouts && (
          <ul className="plan-week__strip">
            {strip.map((day) => {
              const weekday = t(`day.short.${day.day}`);
              return (
                <li
                  key={day.date}
                  className={`plan-week__day${day.isToday ? ' is-today' : ''}${day.trained ? ' is-trained' : ''}`}
                  aria-current={day.isToday ? 'date' : undefined}
                >
                  <span className="plan-week__weekday">
                    {day.isToday ? `${weekday} · ${t('plan.today')}` : weekday}
                  </span>
                  <span className="plan-week__number">{day.dayNumber}</span>
                  <span className={`plan-week__routines${day.workouts.length === 0 ? ' is-rest' : ''}`}>
                    {day.workouts.length > 0
                      ? day.workouts.map((workout) => workout.name).join(', ')
                      : t('plan.rest')}
                  </span>
                  {day.trained && (
                    <span className="plan-week__check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {deleteError && (
        <p className="notice notice--error" role="alert">
          {deleteError}
        </p>
      )}

      <section className="plan-routines" aria-labelledby="plan-routines-title">
        <div className="plan-routines__head">
          <h2 id="plan-routines-title" className="display-sm">
            {t('plan.routines')}
          </h2>
          <p className="body-sm muted">{t('plan.daysHint')}</p>
        </div>

        {loadError && (
          <p className="notice notice--error" role="alert">
            {loadError}
          </p>
        )}
        {!loadError && !workouts && <p className="muted">{t('common.loading')}</p>}

        {saveError && (
          <p className="notice notice--error" role="alert">
            {saveError}
          </p>
        )}
        {status && (
          <p className="notice notice--ok" role="status">
            {status}
          </p>
        )}

        {workouts && workouts.length === 0 && <p className="empty">{t('routines.empty')}</p>}

        {workouts && workouts.length > 0 && (
          <div className="plan-routines__grid">
            {workouts.map((workout) => (
              <article key={workout._id} className="card plan-card">
                <div className="plan-card__top">
                  {/* La figura solo decora la tarjeta: no se puede pulsar */}
                  <div className="plan-card__figure" aria-hidden="true" inert>
                    <BodyMuscles
                      tones={workoutTones(workout)}
                      onSelect={() => {}}
                      describe={() => ''}
                      label={t('home.musclesAria', { name: workout.name })}
                    />
                  </div>
                  <div className="plan-card__info">
                    <h3 className="plan-card__name">{workout.name}</h3>
                    <p className="body-sm muted">
                      {t(
                        workout.exercises.length === 1 ? 'routines.exercisesOne' : 'routines.exercisesMany',
                        { n: workout.exercises.length },
                      )}
                      {' · '}
                      {t('plan.sets', { n: workoutSets(workout) })}
                    </p>
                    <div className="plan-card__chips">
                      {workoutGroups(workout).map((group) => (
                        <span key={group.category} className="plan-chip">
                          {t(`category.${group.category}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Link
                    to={`/rutinas/${workout._id}`}
                    className="plan-card__edit"
                    aria-label={t('plan.editAria', { name: workout.name })}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                    </svg>
                  </Link>
                </div>

                {workout.exercises.length > 0 && (
                  <ul className="plan-card__exercises">
                    {workout.exercises.slice(0, 4).map((item, index) => (
                      <li key={index}>
                        {typeof item.exercise === 'string' ? item.exercise : exerciseName(item.exercise)}
                        {' '}
                        {item.sets}×{item.reps}
                      </li>
                    ))}
                  </ul>
                )}

                <div
                  className="plan-card__days"
                  role="group"
                  aria-label={t('plan.daysAria', { name: workout.name })}
                >
                  {WEEK_DAYS.map((day) => {
                    const active = workout.days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        className={`plan-day${active ? ' is-active' : ''}`}
                        aria-label={t('plan.dayAria', { name: workout.name, day: t(`day.${day}`) })}
                        aria-pressed={active}
                        disabled={saving.includes(workout._id)}
                        onClick={() => void onToggleDay(workout, day)}
                      >
                        {t(`day.short.${day}`)}
                      </button>
                    );
                  })}
                </div>

                <div className="plan-card__actions">
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={() => setToDelete(workout)}
                    aria-label={t('routines.deleteAria', { name: workout.name })}
                  >
                    {t('common.delete')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={toDelete !== null}
        title={t('routines.deleteTitle')}
        message={t('routines.deleteConfirm', { name: toDelete?.name ?? '' })}
        confirmLabel={t('common.delete')}
        busy={deleting}
        onConfirm={onConfirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}