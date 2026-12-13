import { useEffect, useState } from 'react';
import type { DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { BodyMuscles } from '../components/BodyMuscles';
import { TrainedMonth } from '../components/TrainedMonth';
import { LANGUAGES, useI18n } from '../i18n';
import type { DayOfWeek, Workout } from '../types';
import {
  addDay,
  availableFor,
  countAssigned,
  dayOfWeekOf,
  groupByDay,
  monthKey,
  moveDay,
  removeDay,
  sameDays,
  shiftMonth,
  unassigned,
  WEEK_DAYS,
  withDays,
} from './calendarDays';
import { isoDate, workoutTones } from './planWeek';
import './CalendarPage.css';

// Lo que se suelta encima de la zona "Sin día"
const NO_DAY = 'NO_DAY';
type DropTarget = DayOfWeek | typeof NO_DAY;

// Vuelve a una fecha local desde una clave de fecha (AAAA-MM-DD)
function dateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// La vista Mes: el calendario del mes con el panel del día elegido (TrainedMonth) y, debajo, la
// organización de la semana (GET /users/me/workouts). Desde aquí se organiza la semana entera:
// - mover una rutina a otro día: arrastrándola, o con el selector "Mover a…";
// - añadir una rutina a un día: con el selector "Añadir rutina…" de ese día, o arrastrándola desde "Sin día";
// - quitar una rutina de un día (no se borra la rutina): con la ×, o arrastrándola a "Sin día".
// "Sin día" es la zona con las rutinas que no están en ningún día. Al pulsar una rutina se abre su edición.
export function CalendarPage({ embedded = false }: { embedded?: boolean }) {
  const { t, lang } = useI18n();
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // El día de hoy, calculado al abrir la página (no cambia si se deja abierta pasada la medianoche)
  const [today] = useState(() => dayOfWeekOf(new Date()));
  // La fecha de hoy (AAAA-MM-DD) y el día elegido: el panel empieza en hoy
  const [todayKey] = useState(() => isoDate(new Date()));
  const [selected, setSelected] = useState(todayKey);

  // El mes que se ve (su primer día) y sus días entrenados (GET /users/me/sessions/days)
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [trainedDays, setTrainedDays] = useState<string[]>([]);
  const [daysError, setDaysError] = useState<string | null>(null);

  // Lo que se está arrastrando (la rutina y el día del que sale; null si sale de "Sin día") y dónde está encima
  const [dragging, setDragging] = useState<{ id: string; from: DayOfWeek | null } | null>(null);
  const [over, setOver] = useState<DropTarget | null>(null);
  // Rutinas que se están guardando: mientras tanto no se pueden volver a tocar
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
  }, [t]);

  // Pasa al mes anterior (-1) o al siguiente (1) y quita las marcas del mes que se deja
  function changeMonth(step: number) {
    setMonth((current) => shiftMonth(current, step));
    setTrainedDays([]);
    setDaysError(null);
  }

  // Cada vez que cambia el mes se piden sus días entrenados. Si se cambia de mes antes de que llegue la respuesta, se descarta
  useEffect(() => {
    let cancelled = false;
    api
      .trainedDays(monthKey(month))
      .then(({ days }) => {
        if (!cancelled) setTrainedDays(days);
      })
      .catch((e) => {
        if (!cancelled) setDaysError(e instanceof ApiError ? e.message : t('errors.loadTrainedDays'));
      });
    return () => {
      cancelled = true;
    };
  }, [month, t]);

  // Guarda los días nuevos de una rutina: se ven al instante y se mandan a la API (solo el nombre y los
  // días: la API deja los ejercicios como están). Si falla, la rutina vuelve a como estaba y se avisa.
  async function save(workout: Workout, days: DayOfWeek[], message: string) {
    if (sameDays(days, workout.days) || saving.includes(workout._id)) return;

    setStatus(null);
    setSaveError(null);
    setWorkouts((current) => current && withDays(current, workout._id, days));
    setSaving((current) => [...current, workout._id]);

    try {
      const { workout: saved } = await api.updateMyWorkout(workout._id, { name: workout.name, days });
      // Los días que ha guardado la API son los que valen
      setWorkouts((current) => current && withDays(current, workout._id, saved.days));
      setStatus(message);
    } catch (e) {
      setWorkouts((current) => current && withDays(current, workout._id, workout.days));
      setSaveError(e instanceof ApiError ? e.message : t('errors.saveCalendar'));
    } finally {
      setSaving((current) => current.filter((id) => id !== workout._id));
    }
  }

  const dayName = (day: DayOfWeek) => t(`day.${day}`);

  const move = (workout: Workout, from: DayOfWeek, to: DayOfWeek) =>
    save(workout, moveDay(workout.days, from, to), t('calendar.moved', { name: workout.name, day: dayName(to) }));
  const add = (workout: Workout, day: DayOfWeek) =>
    save(workout, addDay(workout.days, day), t('calendar.added', { name: workout.name, day: dayName(day) }));
  const remove = (workout: Workout, day: DayOfWeek) =>
    save(workout, removeDay(workout.days, day), t('calendar.removed', { name: workout.name, day: dayName(day) }));

  // Se suelta una rutina en un día (la mueve, o la añade si venía de "Sin día") o en la zona "Sin día" (la quita del día de donde sale)
  function onDrop(event: DragEvent<HTMLElement>, target: DropTarget) {
    event.preventDefault();
    const dropped = dragging;
    setDragging(null);
    setOver(null);

    const workout = dropped && workouts?.find((item) => item._id === dropped.id);
    if (!dropped || !workout) return;

    if (target === NO_DAY) {
      if (dropped.from) void remove(workout, dropped.from);
    } else if (dropped.from) {
      void move(workout, dropped.from, target);
    } else {
      void add(workout, target);
    }
  }

  // Una zona solo deja soltar encima si se está arrastrando una rutina que puede ir ahí
  function onDragOver(event: DragEvent<HTMLElement>, target: DropTarget) {
    if (!dragging || (target === NO_DAY && !dragging.from)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (over !== target) setOver(target);
  }

  function onDragLeave(event: DragEvent<HTMLElement>) {
    // Al pasar de una zona a un elemento que está dentro de ella no se ha salido de la zona
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
  }

  // Lo que hace falta para arrastrar una rutina desde un día (from) o desde "Sin día" (from = null)
  function dragProps(workout: Workout, from: DayOfWeek | null) {
    return {
      draggable: !saving.includes(workout._id),
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.dataTransfer.effectAllowed = 'move';
        // Firefox no empieza a arrastrar si no se guarda algún dato
        event.dataTransfer.setData('text/plain', workout._id);
        setDragging({ id: workout._id, from });
      },
      onDragEnd: () => {
        setDragging(null);
        setOver(null);
      },
    };
  }

  const itemClass = (workout: Workout, from: DayOfWeek | null) =>
    `day__item${dragging?.id === workout._id && dragging.from === from ? ' is-dragging' : ''}${saving.includes(workout._id) ? ' is-saving' : ''}`;

  const week = workouts ? groupByDay(workouts) : null;
  const withoutDay = workouts ? unassigned(workouts) : [];

  // El día elegido: sus rutinas, si se entrenó y su estado. El estado solo sale si es entrenado,
  // hoy con rutina o descanso (un día planificado que no es hoy no tiene clave que lo nombre)
  const selectedDate = dateFromKey(selected);
  const selectedRoutines = week ? week[dayOfWeekOf(selectedDate)] : [];
  const selectedTrained = trainedDays.includes(selected);
  const selectedLabel = new Intl.DateTimeFormat(LANGUAGES[lang].locale, {
    weekday: 'long',
    day: 'numeric',
  }).format(selectedDate);
  const dayStatus = selectedTrained
    ? t('plan.trained')
    : selected === todayKey && selectedRoutines.length > 0
      ? t('calendar.today')
      : selectedRoutines.length === 0
        ? t('plan.rest')
        : null;

  return (
    <>
      {!embedded && <h1 className="display-lg">{t('calendar.title')}</h1>}
      <p className="muted">{t('calendar.intro')}</p>

      <div className="mcal-split">
        <TrainedMonth
          month={month}
          trainedDays={trainedDays}
          error={daysError}
          onPrevious={() => changeMonth(-1)}
          onNext={() => changeMonth(1)}
          week={week}
          selected={selected}
          todayKey={todayKey}
          onSelect={setSelected}
        />

        {week && (
          <section className="card mcal-day-card" aria-labelledby="mcal-day-title">
            {dayStatus && <p className="mcal-day-card__status">{dayStatus}</p>}
            <h2 id="mcal-day-title" className="mcal-day-card__date">
              {selectedLabel}
            </h2>
            {selectedRoutines.map((workout) => (
              <article key={workout._id} className="mcal-day-card__routine">
                {/* La figura solo decora el panel: no se puede pulsar */}
                <div className="mcal-day-card__figure" aria-hidden="true" inert>
                  <BodyMuscles
                    tones={workoutTones(workout)}
                    onSelect={() => {}}
                    describe={() => ''}
                    label={t('home.musclesAria', { name: workout.name })}
                  />
                </div>
                <h3 className="mcal-day-card__name">{workout.name}</h3>
                <Link
                  to={`/rutinas/${workout._id}`}
                  className="mcal-day-card__edit"
                  aria-label={t('plan.editAria', { name: workout.name })}
                >
                  {t('plan.edit')}
                </Link>
              </article>
            ))}
          </section>
        )}
      </div>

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
      {workouts && workouts.length > 0 && <p className="body-sm muted">{t('calendar.dragHint')}</p>}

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

      {week && workouts && (
        <ul className="week">
          {WEEK_DAYS.map((day) => {
            const canAdd = availableFor(workouts, day);
            return (
              <li
                key={day}
                className={`card day${day === today ? ' day--today' : ''}${over === day ? ' day--over' : ''}`}
                aria-current={day === today ? 'date' : undefined}
                onDragOver={(event) => onDragOver(event, day)}
                onDragLeave={onDragLeave}
                onDrop={(event) => onDrop(event, day)}
              >
                <h2 className="display-sm day__name">
                  {dayName(day)}
                  {day === today && <span className="day__badge">{t('calendar.today')}</span>}
                </h2>
                <div className="day__body">
                  <ul className="day__routines">
                    {week[day].map((workout) => (
                      <li key={workout._id} className={itemClass(workout, day)} {...dragProps(workout, day)}>
                        {/* draggable=false: si no, el navegador arrastra el enlace en vez de la rutina */}
                        <Link to={`/rutinas/${workout._id}`} className="day__routine" draggable={false}>
                          {workout.name}
                        </Link>
                        <button
                          type="button"
                          className="day__remove"
                          aria-label={t('calendar.removeAria', { name: workout.name, day: dayName(day) })}
                          title={t('calendar.removeAria', { name: workout.name, day: dayName(day) })}
                          disabled={saving.includes(workout._id)}
                          onClick={() => void remove(workout, day)}
                        >
                          ×
                        </button>
                        <select
                          className="day__move"
                          aria-label={t('calendar.moveAria', { name: workout.name })}
                          value=""
                          disabled={saving.includes(workout._id)}
                          onChange={(event) => void move(workout, day, event.target.value as DayOfWeek)}
                        >
                          <option value="" disabled>
                            {t('calendar.moveTo')}
                          </option>
                          {WEEK_DAYS.filter((other) => other !== day).map((other) => (
                            <option key={other} value={other}>
                              {dayName(other)}
                            </option>
                          ))}
                        </select>
                      </li>
                    ))}
                    {week[day].length === 0 && (
                      <li className="body-sm muted">{t('calendar.empty')}</li>
                    )}
                    {canAdd.length > 0 && (
                      <li>
                        <select
                          className="day__add"
                          aria-label={t('calendar.addAria', { day: dayName(day) })}
                          value=""
                          onChange={(event) => {
                            const workout = workouts.find((item) => item._id === event.target.value);
                            if (workout) void add(workout, day);
                          }}
                        >
                          <option value="" disabled>
                            {t('calendar.add')}
                          </option>
                          {canAdd.map((workout) => (
                            <option key={workout._id} value={workout._id}>
                              {workout.name}
                            </option>
                          ))}
                        </select>
                      </li>
                    )}
                  </ul>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {workouts && workouts.length > 0 && (
        <section
          className={`card unassigned${over === NO_DAY ? ' day--over' : ''}`}
          aria-labelledby="unassigned-title"
          onDragOver={(event) => onDragOver(event, NO_DAY)}
          onDragLeave={onDragLeave}
          onDrop={(event) => onDrop(event, NO_DAY)}
        >
          <h2 id="unassigned-title" className="display-sm">
            {t('calendar.unassigned')}
          </h2>
          <p className="body-sm muted">
            {withoutDay.length === 0 ? t('calendar.allAssigned') : t('calendar.unassignedHint')}
          </p>
          {withoutDay.length > 0 && (
            <ul className="unassigned__list">
              {withoutDay.map((workout) => (
                <li key={workout._id} className={itemClass(workout, null)} {...dragProps(workout, null)}>
                  <Link to={`/rutinas/${workout._id}`} className="day__routine" draggable={false}>
                    {workout.name}
                  </Link>
                  <select
                    className="day__add"
                    aria-label={t('calendar.assignAria', { name: workout.name })}
                    value=""
                    disabled={saving.includes(workout._id)}
                    onChange={(event) => void add(workout, event.target.value as DayOfWeek)}
                  >
                    <option value="" disabled>
                      {t('calendar.assignTo')}
                    </option>
                    {WEEK_DAYS.map((day) => (
                      <option key={day} value={day}>
                        {dayName(day)}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}