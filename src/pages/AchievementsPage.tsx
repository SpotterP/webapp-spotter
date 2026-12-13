import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import type { ExerciseAchievements } from '../types';

// Logros: por cada ejercicio que el usuario ha hecho, las medallas de peso conseguidas (25, 50, 75, 100, 125,
// 150 y 200 kg) con su fecha, y cuánto falta para la siguiente (GET /users/me/achievements).
export function AchievementsPage() {
  const { t, lang } = useI18n();
  const [achievements, setAchievements] = useState<ExerciseAchievements[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .myAchievements()
      .then(({ achievements }) => {
        if (!cancelled) setAchievements(achievements);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadAchievements'));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const locale = LANGUAGES[lang].locale;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale);

  return (
    <>
      <Link to="/progreso" className="back-link">
        <span aria-hidden="true">←</span> {t('achievements.back')}
      </Link>
      <h1 className="display-lg">{t('achievements.title')}</h1>
      <p className="muted">{t('achievements.intro')}</p>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !achievements && <p className="muted">{t('common.loading')}</p>}

      {/* Sin entrenamientos, un mensaje que anima a entrenar en vez de una lista vacía */}
      {achievements && achievements.length === 0 && (
        <p className="notice" role="status">
          {t('achievements.empty')}
        </p>
      )}

      {achievements?.map((item) => (
        <section key={item.exercise._id} className="card" aria-labelledby={`achievement-${item.exercise._id}`}>
          <h2 id={`achievement-${item.exercise._id}`} className="display-sm">
            {item.exercise.name}
          </h2>
          <p className="body-sm muted">{t('achievements.best', { n: number.format(item.bestWeight) })}</p>
          {item.unlocked.length === 0 ? (
            <p className="body-sm muted">{t('achievements.none')}</p>
          ) : (
            <ul className="achievements__list">
              {item.unlocked.map((milestone) => (
                <li key={milestone.weight}>
                  <span aria-hidden="true">🏅</span> <strong>{number.format(milestone.weight)} kg</strong>{' '}
                  <span className="muted">{day(milestone.date)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="body-sm">
            <strong>
              {item.next === null ? t('achievements.all') : t('achievements.next', { n: number.format(item.next) })}
            </strong>
          </p>
        </section>
      ))}
    </>
  );
}
