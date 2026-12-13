import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { figureRanks, missingStrength, rankProgress, RANK_COLORS } from '../pages/muscleRanks';
import type { RankName } from '../pages/muscleRanks';
import type { MuscleRanks } from '../types';

interface MuscleRanksCardProps {
  // Cambia cada vez que se vuelve a pedir el progreso (por ejemplo, al guardar un entrenamiento):
  // entonces los rangos se piden otra vez
  refreshKey: unknown;
}

// Los rangos de fuerza relativa de cada grupo muscular, en Progreso (GET /users/me/progress/muscle-ranks).
// Cada grupo enseña su rango con su color (y el nombre escrito) y cuánto le falta para el siguiente.
// Sin rango sale "Sin rango" con el motivo. Si falla una recarga, se sigue enseñando lo último que se cargó.
export function MuscleRanksCard({ refreshKey }: MuscleRanksCardProps) {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const [ranks, setRanks] = useState<MuscleRanks | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    api
      .muscleRanks()
      .then(({ ranks }) => {
        if (cancelled) return;
        setRanks(ranks);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadRanks'));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => load(), [load, refreshKey]);

  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale]);
  const groups = ranks ? figureRanks(ranks.muscles) : [];

  return (
    <section className="card ranks-card" aria-labelledby="ranks-title">
      <h2 id="ranks-title" className="display-sm">
        {t('ranks.title')}
      </h2>
      <p className="muted">{t('ranks.help')}</p>

      {error && !ranks && (
        <>
          <p className="notice notice--error" role="alert">
            {error}
          </p>
          <button type="button" className="button button--secondary" onClick={load}>
            {t('progress.summary.retry')}
          </button>
        </>
      )}
      {!error && !ranks && <p className="muted">{t('common.loading')}</p>}

      {ranks && ranks.bodyWeightKg === null && <p className="empty">{t('ranks.noWeight')}</p>}

      {ranks && (
        <ul className="ranks-card__list">
          {groups.map((group) => {
            const name = group.rank as RankName | null;
            const missing = missingStrength(group);
            return (
              <li key={group.category} className="ranks-card__item">
                <span className="ranks-card__group">{t(`category.${group.category}`)}</span>
                <span className="ranks-card__rank">
                  <span
                    className="ranks-card__dot"
                    aria-hidden="true"
                    style={{ background: name ? RANK_COLORS[name] : 'transparent' }}
                  />
                  {name ? t(`ranks.${name}`) : t('ranks.none')}
                </span>
                {group.status === 'ready' && (
                  <>
                    <span
                      className="ranks-card__bar"
                      aria-hidden="true"
                      style={{ '--fill': `${Math.round(rankProgress(group) * 100)}%`, '--rank': RANK_COLORS[name!] } as React.CSSProperties}
                    />
                    <span className="muted ranks-card__next">
                      {group.nextRank && missing !== null
                        ? t('ranks.missing', { n: number.format(missing), rank: t(`ranks.${group.nextRank.name as RankName}`) })
                        : t('ranks.max')}
                    </span>
                  </>
                )}
                {group.status === 'missing_valid_sets' && <span className="muted ranks-card__next">{t('ranks.noSets')}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
