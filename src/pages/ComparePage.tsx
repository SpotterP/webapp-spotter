import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import type { MuscleComparison } from '../types';
import { barPercent, isComparisonEmpty, maxVolume } from './compareMath';

// Los dos periodos: la última semana (7 días) o el último mes (30 días, el de siempre)
const PERIODS = [
  { days: 7, label: 'compare.week' },
  { days: 30, label: 'compare.month' },
] as const;

// Comparar con una amiga: por cada músculo, una barra con el volumen de Marta y otra con el de su amiga,
// en la última semana o en el último mes. Se llega desde Amigos.
export function ComparePage() {
  const { t } = useI18n();
  const { friendId = '' } = useParams();
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<MuscleComparison | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Al cambiar de periodo se vuelve a pedir la comparación
  useEffect(() => {
    let cancelled = false;
    api
      .compareWithFriend(friendId, days)
      .then((result) => {
        if (cancelled) return;
        setData(result.comparison);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadCompare'));
      });
    return () => {
      cancelled = true;
    };
  }, [friendId, days, t]);

  const max = data ? maxVolume(data) : 0;

  return (
    <>
      <h1 className="display-lg">{t('compare.title')}</h1>
      {data && <p className="muted">{t('compare.intro', { name: data.friend.name })}</p>}

      <div className="segmented" role="group" aria-label={t('compare.period')}>
        {PERIODS.map((option) => (
          <button
            key={option.days}
            type="button"
            className={`button button--secondary button--small${days === option.days ? ' is-active' : ''}`}
            aria-pressed={days === option.days}
            onClick={() => setDays(option.days)}
          >
            {t(option.label)}
          </button>
        ))}
      </div>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !data && <p className="muted">{t('common.loading')}</p>}

      {/* Sin entrenamientos de ninguna de las dos, un mensaje en vez de las barras vacías */}
      {data && isComparisonEmpty(data) && <p className="empty">{t('compare.empty')}</p>}

      {data && !isComparisonEmpty(data) && (
        <section className="compare" aria-label={t('compare.title')}>
          <p className="compare__legend body-sm">
            <span className="compare__key compare__key--me">{t('compare.you')}</span>
            <span className="compare__key compare__key--friend">{data.friend.name}</span>
          </p>
          <ul className="compare__list">
            {data.muscles.map((muscle) => (
              <li key={muscle.category} className="compare__row">
                <span className="compare__name">{t(`category.${muscle.category}`)}</span>
                <div className="compare__bars">
                  <div className="compare__line">
                    <div className="compare__track">
                      <div className="compare__bar compare__bar--me" style={{ width: `${barPercent(muscle.me, max)}%` }} />
                    </div>
                    <span className="body-sm">{t('compare.kg', { n: Math.round(muscle.me) })}</span>
                  </div>
                  <div className="compare__line">
                    <div className="compare__track">
                      <div className="compare__bar compare__bar--friend" style={{ width: `${barPercent(muscle.friend, max)}%` }} />
                    </div>
                    <span className="body-sm">{t('compare.kg', { n: Math.round(muscle.friend) })}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="body-sm muted">{t('compare.unit')}</p>
        </section>
      )}

      <p>
        <Link to="/amigos">{t('compare.back')}</Link>
      </p>
    </>
  );
}
