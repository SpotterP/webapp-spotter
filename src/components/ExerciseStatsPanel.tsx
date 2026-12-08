import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import type { ExerciseStats } from '../types';
import { LineChart } from './LineChart';
import type { ChartPoint } from './LineChart';

interface ExerciseStatsPanelProps {
  // Los ejercicios que el usuario ha hecho (para elegir uno)
  exercises: Array<{ _id: string; name: string; nameEn?: string | null; nameCa?: string | null }>;
  // Cambia cada vez que se vuelve a pedir el progreso (por ejemplo, al guardar un entrenamiento nuevo):
  // entonces las estadísticas del ejercicio elegido se piden otra vez
  refreshKey: unknown;
}

type Metric = 'weight' | 'volume' | 'oneRepMax';

// El texto del botón y de la gráfica de cada vista
const METRICS = {
  weight: { button: 'progress.stats.metricWeight', chart: 'progress.stats.chartWeight' },
  volume: { button: 'progress.stats.metricVolume', chart: 'progress.stats.chartVolume' },
  oneRepMax: { button: 'progress.stats.metricOneRepMax', chart: 'progress.stats.chartOneRepMax' },
} as const;

// Estadísticas por ejercicio: se elige un ejercicio y se ven su récord, su mejor serie, su volumen y una gráfica
// de cómo ha ido evolucionando entrenamiento a entrenamiento (GET /users/me/progress/exercises/:id).
// Es una sola gráfica a la vez: peso máximo, volumen o 1RM estimado, y los dos primeros que tienen escalas distintas y no se mezclan en un eje.
export function ExerciseStatsPanel({ exercises, refreshKey }: ExerciseStatsPanelProps) {
  const { t, lang, exerciseName } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const [selectedId, setSelectedId] = useState(exercises[0]?._id ?? '');
  const [metric, setMetric] = useState<Metric>('weight');
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  // Con qué `refreshKey` se pidieron las estadísticas que se están enseñando
  const [fetchedFor, setFetchedFor] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    api
      .exerciseStats(selectedId)
      .then(({ stats }) => {
        if (cancelled) return;
        setStats(stats);
        setFetchedFor(refreshKey);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadStats'));
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, refreshKey, t]);

  // Se está volviendo a pedir si lo que se enseña no es del ejercicio elegido o de la última versión del progreso
  const loading = stats !== null && !error && (stats.exercise._id !== selectedId || fetchedFor !== refreshKey);

  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale]);
  const kg = (value: number) => `${number.format(value)} kg`;
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  const oneRepMax = stats?.estimatedOneRepMax ?? 0;
  // Los días sin 1RM estimado no se dibujan: un 0 parecería una bajada
  const shown = (stats?.points ?? []).filter((point) => metric !== 'oneRepMax' || (point.estimatedOneRepMax ?? 0) > 0);
  const points: ChartPoint[] = shown.map((point) => ({
    x: new Date(point.date).getTime(),
    y: metric === 'weight' ? point.maxWeight : metric === 'volume' ? point.volume : (point.estimatedOneRepMax ?? 0),
    dateLabel: day(point.date),
    detail: t(point.sets === 1 ? 'progress.stats.setOne' : 'progress.stats.setMany', { n: point.sets }),
  }));

  const selected = stats?.exercise ?? exercises.find((item) => item._id === selectedId);
  const selectedName = selected ? exerciseName(selected) : '';

  return (
    <section className="card stats-panel" aria-labelledby="stats-title">
      <h2 id="stats-title" className="display-sm">
        {t('progress.stats.title')}
      </h2>

      {/* Los filtros, en una fila encima de lo que filtran */}
      <div className="stats-panel__filters">
        <div className="field">
          <label htmlFor="stats-exercise">{t('progress.stats.exercise')}</label>
          <select id="stats-exercise" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
            {exercises.map((item) => (
              <option key={item._id} value={item._id}>
                {exerciseName(item)}
              </option>
            ))}
          </select>
        </div>
        <div className="segmented" role="group" aria-label={t('progress.stats.show')}>
          {(['weight', 'volume', 'oneRepMax'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={`button button--secondary${metric === option ? ' is-active' : ''}`}
              aria-pressed={metric === option}
              onClick={() => setMetric(option)}
            >
              {t(METRICS[option].button)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !stats && <p className="muted">{t('common.loading')}</p>}

      {/* Mientras se vuelve a pedir, se deja lo que había un poco apagado en vez de vaciarlo */}
      {stats && (
        <div className={loading ? 'is-refreshing' : undefined}>
          <ul className="stats stats--compact">
            <li className="stat">
              <span className="stat__value">{kg(stats.maxWeight)}</span>
              <span className="stat__label">{t('progress.stats.maxWeight')}</span>
            </li>
            <li className="stat">
              <span className="stat__value">
                {stats.bestSet ? `${stats.bestSet.reps} × ${kg(stats.bestSet.weight)}` : '—'}
              </span>
              <span className="stat__label">{t('progress.stats.bestSet')}</span>
            </li>
            {oneRepMax > 0 && (
              <li className="stat">
                <span className="stat__value">{kg(oneRepMax)}</span>
                <span className="stat__label">{t('progress.stats.oneRepMax')}</span>
              </li>
            )}
            <li className="stat">
              <span className="stat__value">{kg(stats.totalVolume)}</span>
              <span className="stat__label">{t('progress.stats.totalVolume')}</span>
            </li>
            <li className="stat">
              <span className="stat__value">{number.format(stats.sessions)}</span>
              <span className="stat__label">{t('progress.stats.sessions')}</span>
            </li>
          </ul>

          {stats.sessions === 0 ? (
            <p className="empty">{t('progress.stats.empty')}</p>
          ) : (
            <>
              {metric === 'oneRepMax' && oneRepMax === 0 ? (
                <p className="empty">{t('progress.stats.noOneRepMax')}</p>
              ) : (
                <LineChart points={points} formatValue={kg} ariaLabel={t(METRICS[metric].chart, { exercise: selectedName })} />
              )}

              {/* La misma información en una tabla: no depende del ratón ni de ver la gráfica */}
              <details className="stats-panel__table">
                <summary>{t('progress.stats.table')}</summary>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t('progress.stats.date')}</th>
                      <th scope="col">{t('progress.stats.metricWeight')}</th>
                      <th scope="col">{t('progress.stats.metricVolume')}</th>
                      <th scope="col">{t('progress.stats.sets')}</th>
                      <th scope="col">{t('progress.stats.metricOneRepMax')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.points.map((point, index) => (
                      <tr key={`${point.date}-${index}`}>
                        <th scope="row">{day(point.date)}</th>
                        <td>{kg(point.maxWeight)}</td>
                        <td>{kg(point.volume)}</td>
                        <td>{number.format(point.sets)}</td>
                        <td>{point.estimatedOneRepMax ? kg(point.estimatedOneRepMax) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
        </div>
      )}
    </section>
  );
}
