import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { formatMinutes, weeksOf, weekValue } from '../pages/weeklyBars';
import type { WeekMetric, WeekPeriod } from '../pages/weeklyBars';
import type { ProgressSummary } from '../types';

const METRICS: WeekMetric[] = ['duration', 'volume', 'repetitions'];
const PERIODS: WeekPeriod[] = ['3months', 'year', 'all'];

// En el Perfil: las horas de esta semana y una gráfica de barras con una barra por semana, como la de Hevy.
// Se cambia entre duración, volumen y repeticiones, y entre los últimos 3 meses, el último año o todo.
// Al pulsar una barra se ve la fecha de esa semana y su valor exacto. Los datos vienen de GET /users/me/progress/summary.
export function WeeklyBarsCard() {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const [weeks, setWeeks] = useState<ProgressSummary['weeks'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<WeekMetric>('duration');
  const [period, setPeriod] = useState<WeekPeriod>('3months');
  // La barra pulsada; sin pulsar ninguna se enseña la de esta semana
  const [selected, setSelected] = useState<number | null>(null);
  // Sube al pulsar Reintentar, para volver a pedirlo
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .progressSummary()
      .then(({ summary }) => {
        if (cancelled) return;
        setWeeks(summary.weeks);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadSummary'));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, t]);

  const shown = useMemo(() => (weeks ? weeksOf(weeks, period) : []), [weeks, period]);
  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);

  const format = (value: number) => {
    if (metric === 'duration') return formatMinutes(value);
    if (metric === 'volume') return `${number.format(value)} kg`;
    return number.format(value);
  };
  const day = (weekStart: string) => {
    const [year, month, date] = weekStart.split('-').map(Number);
    return new Date(year, month - 1, date).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const values = shown.map((week) => weekValue(week, metric));
  const max = Math.max(...values, 0);
  const current = selected !== null && selected < shown.length ? selected : shown.length - 1;

  return (
    <section className="card weekly" aria-labelledby="weekly-title">
      <h2 id="weekly-title" className="display-sm">
        {t('profile.weekly.title')}
      </h2>

      {error && !weeks && (
        <>
          <p className="notice notice--error" role="alert">
            {error}
          </p>
          <button type="button" className="button button--secondary" onClick={() => setAttempt(attempt + 1)}>
            {t('progress.summary.retry')}
          </button>
        </>
      )}
      {!error && !weeks && <p className="muted">{t('common.loading')}</p>}
      {weeks && weeks.length === 0 && <p className="empty">{t('profile.weekly.empty')}</p>}

      {weeks && weeks.length > 0 && (
        <>
          <p className="weekly__total">
            <strong className="display-sm">{format(values[shown.length - 1])}</strong>{' '}
            <span className="muted">{t(`profile.weekly.thisWeek.${metric}`)}</span>
          </p>

          <div className="segmented" role="group" aria-label={t('profile.weekly.metric')}>
            {METRICS.map((option) => (
              <button
                key={option}
                type="button"
                className={`button button--secondary button--small${metric === option ? ' is-active' : ''}`}
                aria-pressed={metric === option}
                onClick={() => {
                  setMetric(option);
                  setSelected(null);
                }}
              >
                {t(`profile.weekly.${option}`)}
              </button>
            ))}
          </div>

          <p className="body-sm weekly__detail" aria-live="polite">
            {t('profile.weekly.week', { date: day(shown[current].weekStart) })}: <strong>{format(values[current])}</strong>
          </p>

          <div className="weekly__bars" role="group" aria-label={t('profile.weekly.chart')}>
            {shown.map((week, i) => (
              <button
                key={week.weekStart}
                type="button"
                className={`weekly__slot${i === current ? ' is-active' : ''}`}
                aria-label={`${day(week.weekStart)}: ${format(values[i])}`}
                aria-pressed={i === current}
                onClick={() => setSelected(i)}
              >
                {/* Una semana sin entrenar tiene su hueco, pero sin barra */}
                {values[i] > 0 && <span className="weekly__bar" style={{ height: `${Math.max((values[i] / max) * 100, 2)}%` }} />}
              </button>
            ))}
          </div>

          <div className="segmented" role="group" aria-label={t('profile.weekly.period')}>
            {PERIODS.map((option) => (
              <button
                key={option}
                type="button"
                className={`button button--secondary button--small${period === option ? ' is-active' : ''}`}
                aria-pressed={period === option}
                onClick={() => {
                  setPeriod(option);
                  setSelected(null);
                }}
              >
                {t(`profile.weekly.period.${option}`)}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
