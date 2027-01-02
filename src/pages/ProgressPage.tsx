import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { connectRealtime } from '../api/realtime';
import { ExerciseStatsPanel } from '../components/ExerciseStatsPanel';
import { BodyWeightCard } from '../components/BodyWeightCard';
import { HeartRateCard } from '../components/HeartRateCard';
import { MeasurementsCard } from '../components/MeasurementsCard';
import { MuscleRanksCard } from '../components/MuscleRanksCard';
import { MusclesCard } from '../components/MusclesCard';
import { ProgressSummaryCard } from '../components/ProgressSummaryCard';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import type { Progress, TrainingSession } from '../types';

// Las series de un ejercicio, por ejemplo "10 × 60 kg · 8 × 65 kg"
function formatSets(sets: TrainingSession['exercises'][number]['sets']): string {
  return sets.map((s) => `${s.reps} × ${s.weight} kg`).join(' · ');
}

export function ProgressPage() {
  const { t } = useI18n();
  const { formatDateTime, exerciseName } = useI18n();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  // Nombre de cada rutina por su id, para enseñar la rutina de cada entrenamiento
  const [workoutNames, setWorkoutNames] = useState<Record<string, string>>({});
  // La rutina elegida para filtrar la lista: 'all', 'free' (sin rutina) o el id de una rutina
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState<string | null>(null);
  // Un aviso que llega de otra pantalla, por ejemplo al abrir un entrenamiento que no existe
  const notice = (useLocation().state as { notice?: MessageKey } | null)?.notice;

  // Pide el resumen, los entrenamientos y los nombres de las rutinas a la vez
  const load = useCallback(
    () =>
      Promise.all([api.myProgress(), api.mySessions(), api.myWorkouts()])
        .then(([{ progress }, { sessions }, { workouts }]) => {
          setProgress(progress);
          setSessions(sessions);
          setWorkoutNames(Object.fromEntries(workouts.map((w) => [w._id, w.name])));
          setError(null);
        })
        .catch((e) => {
          setError(e instanceof ApiError ? e.message : t('errors.loadProgress'));
        }),
    [t],
  );

  useEffect(() => {
    let closeRealtime: (() => void) | undefined;
    let cancelled = false;

    // Primero cargamos los datos y después abrimos la conexión en tiempo real:
    // si el token había caducado, la carga lo renueva y el socket se conecta ya con uno que vale.
    // Cuando llega un entrenamiento nuevo, volvemos a pedir el resumen y la lista.
    load().then(() => {
      if (!cancelled) closeRealtime = connectRealtime(load);
    });

    // Al salir de la pantalla (o cerrar sesión) se cierra la conexión
    return () => {
      cancelled = true;
      closeRealtime?.();
    };
  }, [load]);

  // Nombre de la rutina de un entrenamiento. Sin rutina, es un entrenamiento libre.
  // Si tiene rutina pero ya no está en la lista, es que se borró.
  function routineName(session: TrainingSession): string {
    if (!session.workout) return t('progress.free');
    return workoutNames[session.workout] ?? t('progress.deleted');
  }

  // Clave de filtro de un entrenamiento: su rutina, o 'free' si no tiene
  const filterKey = (session: TrainingSession) => session.workout ?? 'free';
  // Las rutinas que aparecen en el historial, para el selector
  const filterOptions = [...new Set(sessions.map(filterKey))].map((key) => ({
    key,
    label: key === 'free' ? t('progress.free') : (workoutNames[key] ?? t('progress.deleted')),
  }));
  const shown = filter === 'all' ? sessions : sessions.filter((session) => filterKey(session) === filter);

  return (
    <>
      <h1 className="display-lg">{t('progress.title')}</h1>
      <p>
        <Link to="/logros">🏅 {t('achievements.link')}</Link>
      </p>
      <p>
        <Link to="/progreso/fotos">📷 {t('progressPhotos.link')}</Link>
      </p>

      {notice && (
        <p className="notice notice--error" role="alert">
          {t(notice)}
        </p>
      )}
      {error && (
        <>
          <p className="notice notice--error" role="alert">
            {error}
          </p>
          <button type="button" className="button button--secondary" onClick={() => void load()}>
            {t('progress.summary.retry')}
          </button>
        </>
      )}
      {!error && !progress && <p className="muted">{t('common.loading')}</p>}

      {progress && (
        <>
          {/* Arriba del todo: la racha, los récords y el volumen por semana. Se vuelve a pedir cuando cambia el progreso */}
          <ProgressSummaryCard refreshKey={progress} />

          <ul className="stats">
            <li className="stat">
              <span className="stat__value">{progress.totalSessions}</span>
              <span className="stat__label">{t('progress.sessions')}</span>
            </li>
            <li className="stat">
              <span className="stat__value">{progress.trainedDays.length}</span>
              <span className="stat__label">{t('progress.days')}</span>
            </li>
            <li className="stat">
              <span className="stat__value">{progress.exercises.length}</span>
              <span className="stat__label">{t('progress.distinct')}</span>
            </li>
          </ul>

          {/* La figura del cuerpo, con dos pestañas: músculos trabajados en la semana o el mes, y recuperación por el
              tiempo desde su último entrenamiento. Se vuelven a pedir cuando cambia el progreso */}
          <MusclesCard refreshKey={progress} />

          {/* El rango de fuerza de cada grupo muscular. Se vuelve a pedir cuando cambia el progreso */}
          <MuscleRanksCard refreshKey={progress} />

          {/* Récords y evolución del ejercicio que se elija. Se vuelve a pedir cada vez que cambia el progreso */}
          {progress.exercises.length > 0 && (
            <ExerciseStatsPanel exercises={progress.exercises.map((item) => item.exercise)} refreshKey={progress} />
          )}

          {/* Las medidas del cuerpo, con su gráfica */}
          <MeasurementsCard />

          {/* El peso corporal, con su gráfica */}
          <BodyWeightCard />

          {/* Las pulsaciones, con su gráfica */}
          <HeartRateCard />

          {progress.exercises.length > 0 && (
            <>
              <h2 className="display-sm section-title">{t('progress.done')}</h2>
              <ul className="cards">
                {progress.exercises.map((item) => (
                  <li key={item.exercise._id} className="card card--row">
                    <span>{exerciseName(item.exercise)}</span>
                    <span className="status">
                      {t(item.timesDone === 1 ? 'progress.timeOne' : 'progress.timeMany', { n: item.timesDone })}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className="display-sm section-title">{t('progress.mine')}</h2>
          {sessions.length > 0 && (
            <div className="field">
              <label htmlFor="sessions-filter">{t('progress.filter')}</label>
              <select id="sessions-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
                <option value="all">{t('progress.filterAll')}</option>
                {filterOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {sessions.length === 0 ? (
            <p className="empty">{t('progress.none')}</p>
          ) : shown.length === 0 ? (
            <p className="empty">{t('progress.filterNone')}</p>
          ) : (
            <ul className="cards">
              {shown.map((session) => (
                <li key={session._id} className="card">
                  {/* Cada entrenamiento abre su detalle, con los músculos trabajados */}
                  <Link to={`/progreso/${session._id}`} className="card__link">
                    <h3 className="display-sm">{routineName(session)}</h3>
                    <p className="body-sm muted">{formatDateTime(session.startedAt)}</p>
                    {typeof session.caloriesBurned === 'number' && (
                      <p className="body-sm">
                        <strong>{t('progress.calories', { n: session.caloriesBurned })}</strong>{' '}
                        <span className="muted">{t('progress.caloriesNote')}</span>
                      </p>
                    )}
                    {session.exercises
                      .filter((item) => item.exercise)
                      .map((item) => (
                        <p key={item.exercise!._id} className="body-sm">
                          <strong>{exerciseName(item.exercise!)}</strong>
                          {item.sets.length > 0 && <span className="muted"> · {formatSets(item.sets)}</span>}
                          {typeof item.caloriesBurned === 'number' && (
                            <span className="muted"> · {t('progress.calories', { n: item.caloriesBurned })}</span>
                          )}
                        </p>
                      ))}
                  </Link>
                  {/* El aviso lleva un enlace, y un enlace no puede ir dentro de otro */}
                  {typeof session.caloriesBurned !== 'number' && (
                    <p className="body-sm muted">
                      {t('progress.noWeight')} <Link to="/perfil">{t('progress.noWeightLink')}</Link>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
