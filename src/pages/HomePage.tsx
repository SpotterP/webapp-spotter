import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { BodyMuscles } from '../components/BodyMuscles';
import { BODY_MUSCLES } from '../components/bodyFigure';
import { RecentWorkouts } from '../components/RecentWorkouts';
import { ReadinessCard } from '../components/ReadinessCard';
import { StreakPet } from '../components/StreakPet';
import { LANGUAGES, useI18n } from '../i18n';
import type { ProgressSummary, Workout } from '../types';
import {
  todaysWorkouts,
  weekMonths,
  weekStrip,
  workoutGroups,
  workoutSets,
  workoutTones,
} from './planWeek';
import './HomePage.css';

// Inicio: lo que toca hoy, la semana de un vistazo, la racha y los últimos entrenos.
export function HomePage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  // El día de hoy se calcula una vez al abrir (no cambia si la página se queda abierta)
  const [today] = useState(() => new Date());

  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Los días entrenados de los meses que toca la semana de hoy
  const [trainedDates, setTrainedDates] = useState<string[]>([]);
  const [daysError, setDaysError] = useState<string | null>(null);

  // Un fallo del resumen no impide ver el resto: solo se deja de enseñar la racha
  const [summary, setSummary] = useState<ProgressSummary | null>(null);
  const [summaryError, setSummaryError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .myWorkouts()
      .then(({ workouts }) => {
        if (!cancelled) setWorkouts(workouts);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e instanceof ApiError ? e.message : t('errors.loadRoutines'));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    let cancelled = false;
    Promise.all(weekMonths(today).map((month) => api.trainedDays(month)))
      .then((results) => {
        if (!cancelled) setTrainedDates([...new Set(results.flatMap((result) => result.days))]);
      })
      .catch((e) => {
        if (!cancelled) setDaysError(e instanceof ApiError ? e.message : t('errors.loadTrainedDays'));
      });
    return () => {
      cancelled = true;
    };
  }, [today, t]);

  useEffect(() => {
    let cancelled = false;
    api
      .progressSummary()
      .then(({ summary }) => {
        if (!cancelled) setSummary(summary);
      })
      .catch(() => {
        if (!cancelled) setSummaryError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const todaysList = workouts ? todaysWorkouts(workouts, today) : [];
  const hero = todaysList[0];
  const alsoToday = todaysList.slice(1).map((workout) => workout.name);
  // Los grupos musculares de la rutina de hoy, para los chips del bloque amarillo
  const heroGroups = hero ? workoutGroups(hero) : [];
  const strip = weekStrip(workouts ?? [], trainedDates, today);
  const goal = Math.max(1, summary?.weeklyGoal ?? 0);
  const percent = summary ? Math.min(100, Math.round((summary.weekSessions / goal) * 100)) : 0;
  // La fecha de hoy en el idioma activo (no hay claves de i18n para los meses)
  const dateLabel = today.toLocaleDateString(LANGUAGES[lang].locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="home-page">
      <header className="home-header">
        <p className="home-kick">{dateLabel}</p>
        <h1 className="display-lg">{t('home.greeting', { name: user?.name ?? '' })}</h1>
      </header>

      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      {daysError && (
        <p className="notice notice--error" role="alert">
          {daysError}
        </p>
      )}
      {!workouts && !loadError && <p className="muted">{t('common.loading')}</p>}

      <div className="home-split">
        <div className="home-split__left">
          {workouts && (
            <>
              {hero ? (
                <section className="home-hero" aria-labelledby="home-today-title">
                  <div className="home-hero__figure">
                    <BodyMuscles
                      tones={workoutTones(hero)}
                      onSelect={() => {}}
                      describe={(id) => t(`category.${BODY_MUSCLES[id]}`)}
                      label={t('home.musclesAria', { name: hero.name })}
                    />
                  </div>
                  <div className="home-hero__body">
                    <h2 id="home-today-title" className="home-hero__eyebrow">
                      {t('home.today')}
                    </h2>
                    <p className="home-hero__name">{hero.name}</p>
                    <p className="home-hero__meta">
                      {t(hero.exercises.length === 1 ? 'routines.exercisesOne' : 'routines.exercisesMany', {
                        n: hero.exercises.length,
                      })}{' '}
                      · {t('plan.sets', { n: workoutSets(hero) })}
                    </p>
                    {heroGroups.length > 0 && (
                      <ul className="home-hero__chips">
                        {heroGroups.map((group) => (
                          <li key={group.category} className="home-chip">
                            {t(`category.${group.category}`)}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link to={`/rutinas/${hero._id}`} className="home-hero__cta">
                      {t('home.seeRoutine')}
                    </Link>
                    {alsoToday.length > 0 && (
                      <p className="home-hero__also">{t('home.alsoToday', { names: alsoToday.join(', ') })}</p>
                    )}
                  </div>
                </section>
              ) : (
                <section className="home-rest" aria-labelledby="home-today-title">
                  <h2 id="home-today-title" className="display-sm">
                    {t('home.today')}
                  </h2>
                  <div className="card home-rest__card">
                    <p className="display-sm">{workouts.length > 0 ? t('home.restTitle') : t('home.noRoutines')}</p>
                    {workouts.length > 0 && <p>{t('home.restText')}</p>}
                    <Link to="/plan">{t('home.organize')}</Link>
                  </div>
                </section>
              )}

              <section className="card home-week" aria-labelledby="home-week-title">
                <div className="home-week__head">
                  <h2 id="home-week-title" className="display-sm">
                    {t('home.week')}
                  </h2>
                  {summary && (
                    <p className="home-week__goal body-sm muted">
                      {t('home.weekGoal', { done: summary.weekSessions, goal: summary.weeklyGoal })}
                    </p>
                  )}
                  <Link to="/plan">{t('home.seePlan')}</Link>
                </div>
                <div
                  className="home-week__track"
                  role="progressbar"
                  aria-label={t('home.week')}
                  aria-valuemin={0}
                  aria-valuemax={goal}
                  aria-valuenow={summary?.weekSessions ?? 0}
                >
                  <div className="home-week__bar" style={{ width: `${percent}%` }} />
                </div>
                <ul className="home-week__days">
                  {strip.map((day) => {
                    const names = day.workouts.map((workout) => workout.name).join(', ');
                    const label = `${t(`day.${day.day}`)} ${day.dayNumber}: ${names || t('plan.rest')}${
                      day.trained ? `, ${t('plan.trained')}` : ''
                    }${day.isToday ? `, ${t('plan.today')}` : ''}`;
                    return (
                      <li key={day.date}>
                        <Link
                          to="/plan/mes"
                          className={`home-day${day.trained ? ' is-trained' : ''}${day.isToday ? ' is-today' : ''}`}
                          aria-current={day.isToday ? 'date' : undefined}
                          aria-label={label}
                        >
                          <span className="home-day__name">
                            {t(`day.short.${day.day}`)}
                            {day.isToday && <span className="home-day__today">{` · ${t('plan.today')}`}</span>}
                          </span>
                          <span className="home-day__number">{day.dayNumber}</span>
                          <span className={`home-day__routines${names ? '' : ' is-rest'}`}>
                            {names || t('plan.rest')}
                          </span>
                          {day.trained && (
                            <span className="home-day__check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}

          <RecentWorkouts />
        </div>

        <aside className="home-split__right">
          {/* Si el resumen falla, la tarjeta de la racha no sale */}
          {!summaryError && (
            <section className="card home-streak" aria-labelledby="home-streak-title">
              <h2 id="home-streak-title" className="home-streak__title">
                {t('home.streak')}
              </h2>
              {summary ? (
                <>
                  <StreakPet summary={summary} />
                  <p className="home-streak__weeks">{t('home.streakWeeks', { n: summary.weeklyStreak })}</p>
                </>
              ) : (
                <p className="muted">{t('common.loading')}</p>
              )}
            </section>
          )}
          <ReadinessCard />
        </aside>
      </div>
    </div>
  );
}
