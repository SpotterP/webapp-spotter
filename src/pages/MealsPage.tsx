import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { SyntheticEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { MEAL_TIMES } from '../types';
import type { DayMeals, Food, MealTime } from '../types';
import { goalStatus, groupByMealTime, mealCalories, parseGrams, todayLocal } from './mealsMath';

// Comidas: Marta busca un alimento, pone los gramos y ve las calorías; lo apunta en su día y ve el total.
export function MealsPage() {
  const { t } = useI18n();
  const [date, setDate] = useState(todayLocal);
  const [day, setDay] = useState<DayMeals | null>(null);
  const [error, setError] = useState<string | null>(null);
  // El objetivo de calorías al día del usuario. Es null si no lo ha puesto (o si no se ha podido pedir)
  const [goal, setGoal] = useState<number | null>(null);

  // Buscador de alimentos
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [foods, setFoods] = useState<Food[] | null>(null);
  const [foodsError, setFoodsError] = useState<string | null>(null);

  // El alimento elegido y los gramos que escribe
  const [picked, setPicked] = useState<Food | null>(null);
  const [gramsText, setGramsText] = useState('');
  // La franja donde se apunta. Si no se toca, es snack (igual que en la API)
  const [mealTime, setMealTime] = useState<MealTime>('snack');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiDescription, setAiDescription] = useState('');
  const [aiEstimate, setAiEstimate] = useState<Awaited<ReturnType<typeof api.estimateMeal>> | null>(null);
  const [aiGrams, setAiGrams] = useState<string[]>([]);
  const [estimating, setEstimating] = useState(false);

  const loadDay = useCallback(
    (forDate: string) =>
      api
        .myMeals(forDate)
        .then((result) => {
          setDay(result);
          setError(null);
        })
        .catch((e) => setError(e instanceof ApiError ? e.message : t('errors.loadMeals'))),
    [t],
  );

  // El objetivo está en el perfil. Si falla, las comidas se ven igual, sin objetivo
  useEffect(() => {
    api
      .me()
      .then(({ user }) => setGoal(user.calorieGoal ?? null))
      .catch(() => setGoal(null));
  }, []);

  // Al cambiar el día se vuelven a pedir sus comidas
  useEffect(() => {
    void loadDay(date);
  }, [date, loadDay]);

  // Mientras llegan las comidas del día nuevo, no se enseñan las del anterior
  const current = day && day.date === date ? day : null;

  // Espera un momento a que termine de escribir para buscar
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    let cancelled = false;
    api
      .foods(search)
      .then((result) => {
        if (!cancelled) {
          setFoods(result.foods);
          setFoodsError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setFoodsError(e instanceof ApiError ? e.message : t('errors.loadFoods'));
      });
    return () => {
      cancelled = true;
    };
  }, [search, t]);

  const grams = parseGrams(gramsText);
  // Lo que queda (o lo que se pasa) del objetivo con lo comido ese día
  const status = goalStatus(current?.totalCalories ?? 0, goal ?? 0);

  async function onAdd(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!picked) return;
    if (grams === null) {
      setFormError(t('meals.gramsInvalid'));
      return;
    }
    setFormError(null);
    setBusy(true);
    try {
      await api.addMeal({ food: picked._id, grams, date, mealTime });
      setPicked(null);
      setGramsText('');
      await loadDay(date);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('errors.saveMeal'));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(mealId: string) {
    try {
      await api.deleteMeal(mealId);
      await loadDay(date);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.deleteMeal'));
    }
  }

  async function onEstimate() {
    setEstimating(true);
    setFormError(null);
    setAiEstimate(null);
    try {
      const estimate = await api.estimateMeal(aiDescription.trim());
      setAiEstimate(estimate);
      setAiGrams(estimate.items.map((item) => String(item.grams)));
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('meals.aiError'));
    } finally {
      setEstimating(false);
    }
  }

  async function onSaveEstimate() {
    if (!aiEstimate) return;
    const confirmedGrams = aiGrams.map(parseGrams);
    if (confirmedGrams.some((value) => value === null)) {
      setFormError(t('meals.gramsInvalid'));
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await api.addEstimatedMeal({
        items: aiEstimate.items.map(({ estimateToken }, index) => ({ estimateToken, grams: confirmedGrams[index]! })),
        date,
        mealTime,
      });
      setAiEstimate(null);
      setAiDescription('');
      await loadDay(date);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('meals.aiError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="display-lg">{t('meals.title')}</h1>
      <p className="muted">{t('meals.intro')}</p>

      <div className="field">
        <label htmlFor="meals-date">{t('meals.date')}</label>
        <input
          id="meals-date"
          type="date"
          required
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </div>

      <h2 className="display-sm section-title">{t('meals.add')}</h2>
      <form className="card profile" onSubmit={(event) => { event.preventDefault(); void onEstimate(); }}>
        <h3 className="display-sm">{t('meals.aiTitle')}</h3>
        <p className="muted">{t('meals.aiHint')}</p>
        <div className="field">
          <label htmlFor="meals-ai-description">{t('meals.aiDescription')}</label>
          <textarea
            id="meals-ai-description"
            value={aiDescription}
            maxLength={500}
            rows={3}
            onChange={(event) => { setAiDescription(event.target.value); setAiEstimate(null); }}
          />
        </div>
        <button className="button button--secondary" type="submit" disabled={estimating || aiDescription.trim().length < 3}>
          {estimating ? t('meals.aiSearching') : t('meals.aiEstimate')}
        </button>
        {aiEstimate && (
          <div className="profile" aria-live="polite">
            <p><strong>{t('meals.aiSource')}</strong></p>
            <ul>
              {aiEstimate.items.map((item, index) => (
                <li key={item.estimateToken.slice(0, 20)}>
                  {item.food.name} · {parseGrams(aiGrams[index] ?? '') ?? item.grams} g · {Math.round(item.food.caloriesPer100g * (parseGrams(aiGrams[index] ?? '') ?? item.grams) / 100)} kcal
                  {' '}<a href={item.source.url} target="_blank" rel="noreferrer">{item.source.name} ({item.source.dataType})</a>
                  <label className="field">
                    {t('meals.grams')}
                    <input type="text" inputMode="decimal" value={aiGrams[index] ?? ''} onChange={(event) => { const value = event.target.value; setAiGrams((previous) => previous.map((grams, itemIndex) => itemIndex === index ? value : grams)); }} />
                  </label>
                </li>
              ))}
            </ul>
            <p><strong>{t('meals.total')}: {t('meals.kcal', { n: aiEstimate.items.reduce((sum, item, index) => sum + Math.round(item.food.caloriesPer100g * (parseGrams(aiGrams[index] ?? '') ?? item.grams) / 100), 0) })}</strong></p>
            <div className="field">
              <label htmlFor="meals-ai-time">{t('meals.time')}</label>
              <select id="meals-ai-time" value={mealTime} onChange={(e) => setMealTime(e.target.value as MealTime)}>
                {MEAL_TIMES.map((time) => <option key={time} value={time}>{t(`meals.time.${time}`)}</option>)}
              </select>
            </div>
            <button type="button" className="button button--primary" onClick={() => void onSaveEstimate()} disabled={busy}>
              {busy ? t('meals.adding') : t('meals.aiSave')}
            </button>
          </div>
        )}
        {formError && <p className="notice notice--error" role="alert">{formError}</p>}
      </form>
      <p className="muted">{t('meals.aiOrCatalog')}</p>
      <div className="field">
        <label htmlFor="meals-search">{t('meals.search')}</label>
        <input
          id="meals-search"
          type="search"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {foodsError && (
        <p className="notice notice--error" role="alert">
          {foodsError}
        </p>
      )}
      {foods && foods.length === 0 && !foodsError && <p className="empty">{t('meals.noResults')}</p>}
      {foods && foods.length > 0 && (
        <ul className="cards meals__list">
          {foods.map((food) => (
            <li key={food._id} className="card card--row">
              <span>
                {food.name} <span className="muted body-sm">· {t('meals.per100', { n: food.caloriesPer100g })}</span>
              </span>
              <button
                type="button"
                className="button button--secondary button--small"
                aria-pressed={picked?._id === food._id}
                onClick={() => {
                  setPicked(food);
                  setFormError(null);
                }}
              >
                {t('meals.pick')}
              </button>
            </li>
          ))}
        </ul>
      )}

      {picked && (
        <form className="card profile" onSubmit={onAdd} noValidate>
          <h3 className="display-sm">{picked.name}</h3>
          <div className="field">
            <label htmlFor="meals-grams">{t('meals.grams')}</label>
            <input
              id="meals-grams"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              value={gramsText}
              onChange={(e) => setGramsText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="meals-time">{t('meals.time')}</label>
            <select id="meals-time" value={mealTime} onChange={(e) => setMealTime(e.target.value as MealTime)}>
              {MEAL_TIMES.map((time) => (
                <option key={time} value={time}>
                  {t(`meals.time.${time}`)}
                </option>
              ))}
            </select>
          </div>
          {grams !== null && (
            <p role="status">
              <strong>{t('meals.preview', { n: mealCalories(picked.caloriesPer100g, grams) })}</strong>
            </p>
          )}
          {formError && (
            <p className="notice notice--error" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="button button--primary" disabled={busy}>
            {busy ? t('meals.adding') : t('meals.addButton')}
          </button>
        </form>
      )}

      <h2 className="display-sm section-title">{t('meals.day')}</h2>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !current && <p className="muted">{t('common.loading')}</p>}
      {current && current.meals.length === 0 && <p className="empty">{t('meals.empty')}</p>}
      {current && current.meals.length > 0 && (
        <>
          {/* Las comidas del día, separadas por franja y con lo que suma cada una */}
          {groupByMealTime(current.meals).map((group) => (
            <section key={group.time} aria-labelledby={`meals-group-${group.time}`}>
              <h3 id={`meals-group-${group.time}`} className="display-sm section-title">
                {t(`meals.time.${group.time}`)} · {t('meals.kcal', { n: group.calories })}
              </h3>
              <ul className="cards meals__list">
                {group.meals.map((meal) => (
                  <li key={meal._id} className="card card--row">
                    <span>
                      {meal.food?.name ?? meal.foodName ?? ''} <span className="muted body-sm">· {t('meals.gramsShort', { n: meal.grams })}{meal.source ? ` · ${meal.source}` : ''}</span>
                    </span>
                    <span className="status">{t('meals.kcal', { n: meal.calories })}</span>
                    <button type="button" className="button button--secondary button--small" onClick={() => void onDelete(meal._id)}>
                      {t('meals.delete')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="stat__value" aria-live="polite">
            {t('meals.total')}: {t('meals.kcal', { n: current.totalCalories })}
          </p>
        </>
      )}
      {/* Cuánto falta para el objetivo, o cuánto se ha pasado. Sin objetivo, un aviso con enlace al perfil */}
      {current && goal !== null && (
        <p role="status">
          <strong>{t(status.kind === 'left' ? 'meals.goalLeft' : 'meals.goalOver', { n: status.n })}</strong>
        </p>
      )}
      {current && goal === null && (
        <p className="body-sm muted">
          {t('meals.noGoal')} <Link to="/perfil">{t('progress.noWeightLink')}</Link>
        </p>
      )}
    </>
  );
}
