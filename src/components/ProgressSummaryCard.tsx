import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { isSummaryEmpty, weekPoints } from '../pages/progressSummary';
import type { ProgressSummary } from '../types';
import { LineChart } from './LineChart';

interface ProgressSummaryCardProps {
  // Cambia cada vez que se vuelve a pedir el progreso (por ejemplo, al guardar un entrenamiento nuevo):
  // entonces el resumen se pide otra vez
  refreshKey: unknown;
}

// Arriba del Progreso: los días seguidos entrenando (racha), el récord de cada ejercicio y una gráfica con lo que
// se ha levantado cada semana (GET /users/me/progress/summary).
// Sin entrenamientos anima a hacer el primero. Si falla la carga, dice el error y deja reintentar.
export function ProgressSummaryCard({ refreshKey }: ProgressSummaryCardProps) {
  const { t, lang, exerciseName } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    api
      .progressSummary()
      .then(({ summary }) => {
        if (cancelled) return;
        setSummary(summary);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadSummary'));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => load(), [load, refreshKey]);

  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale]);
  const kg = (value: number) => `${number.format(value)} kg`;
  const day = (date: Date) => date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <section className="card summary-card" aria-labelledby="summary-title">
      <h2 id="summary-title" className="display-sm">
        {t('progress.summary.title')}
      </h2>

      {/* Si ya había datos se dejan; el error solo sustituye a la tarjeta cuando no hay nada que enseñar */}
      {error && !summary && (
        <>
          <p className="notice notice--error" role="alert">
            {error}
          </p>
          <button type="button" className="button button--secondary" onClick={load}>
            {t('progress.summary.retry')}
          </button>
        </>
      )}
      {!error && !summary && <p className="muted">{t('common.loading')}</p>}

      {summary && isSummaryEmpty(summary) && <p className="empty">{t('progress.summary.empty')}</p>}

      {summary && !isSummaryEmpty(summary) && (
        <>
          <p className="summary-card__streak display-sm">
            {t(summary.streak === 1 ? 'progress.summary.streakOne' : 'progress.summary.streakMany', { n: summary.streak })}
          </p>

          <h3 className="body-sm summary-card__heading">{t('progress.summary.records')}</h3>
          <ul className="summary-card__records">
            {summary.records.map((record) => (
              <li key={record.exercise._id}>
                <span>{exerciseName(record.exercise)}</span>
                <span className="muted">
                  {kg(record.weight)} · {day(new Date(record.date))}
                </span>
              </li>
            ))}
          </ul>

          <h3 className="body-sm summary-card__heading">{t('progress.summary.weeks')}</h3>
          <LineChart points={weekPoints(summary.weeks, day)} formatValue={kg} ariaLabel={t('progress.summary.chart')} />
        </>
      )}
    </section>
  );
}
