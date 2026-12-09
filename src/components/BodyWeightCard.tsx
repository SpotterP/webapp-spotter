import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { readWeight, weightSeries, MAX_KG } from '../pages/bodyWeights';
import { todayLocal } from '../pages/mealsMath';
import type { BodyWeight } from '../types';
import { LineChart } from './LineChart';

// Cuántos pesos se enseñan en el historial
const RECENT = 5;

// La tarjeta "Peso corporal" de Progreso: apuntar el de hoy, la gráfica y los últimos apuntados
export function BodyWeightCard() {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  // De la más reciente a la más vieja. null mientras cargan
  const [list, setList] = useState<BodyWeight[] | null>(null);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api
        .myBodyWeights()
        .then(({ bodyWeights }) => {
          setList(bodyWeights);
          setLoadError(null);
        })
        .catch((e) => setLoadError(e instanceof ApiError ? e.message : t('errors.bodyWeight'))),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const kg = (value: number) => `${number.format(value)} kg`;
  const day = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  async function save(event: FormEvent) {
    event.preventDefault();

    const weightKg = readWeight(text);
    if (weightKg === null) {
      setFormError(t('bodyWeight.invalid', { max: MAX_KG }));
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await api.addBodyWeight({ weightKg, date: todayLocal() });
      setText('');
      await load();
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('errors.bodyWeight'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setFormError(null);
    try {
      await api.deleteBodyWeight(id);
      await load();
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('errors.bodyWeight'));
    }
  }

  return (
    <section className="card measures" aria-labelledby="body-weight-title">
      <h2 id="body-weight-title" className="display-sm">
        {t('bodyWeight.title')}
      </h2>

      {/* noValidate: el rango lo comprobamos nosotros para poder dar el mensaje en el idioma elegido */}
      <form onSubmit={(event) => void save(event)} noValidate>
        <div className="field">
          <label htmlFor="body-weight">{t('bodyWeight.label')}</label>
          <input
            id="body-weight"
            inputMode="decimal"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setFormError(null);
            }}
          />
        </div>
        <button type="submit" className="button button--secondary" disabled={saving}>
          {t('bodyWeight.save')}
        </button>
      </form>

      {formError && (
        <p className="notice notice--error" role="alert">
          {formError}
        </p>
      )}
      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      {!loadError && !list && <p className="muted">{t('common.loading')}</p>}
      {list && list.length === 0 && <p className="empty">{t('bodyWeight.none')}</p>}

      {list && list.length > 0 && (
        <>
          <LineChart
            points={weightSeries(list).map((point) => ({
              x: new Date(`${point.date}T00:00:00`).getTime(),
              y: point.value,
              dateLabel: day(point.date),
            }))}
            formatValue={kg}
            ariaLabel={t('bodyWeight.chart')}
          />

          <ul className="measures__history">
            {list.slice(0, RECENT).map((item) => (
              <li key={item._id}>
                <span>
                  <strong>{day(item.date)}</strong>
                  <span className="muted">
                    {' · '}
                    {kg(item.weightKg)}
                  </span>
                </span>
                <button type="button" className="link-button" onClick={() => void remove(item._id)}>
                  {t('bodyWeight.delete')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
