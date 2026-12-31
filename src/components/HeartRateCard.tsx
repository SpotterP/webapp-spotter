import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { heartRateSeries, readBpm, MAX_BPM, MIN_BPM } from '../pages/heartRates';
import { todayLocal } from '../pages/mealsMath';
import type { HeartRate } from '../types';
import { LineChart } from './LineChart';

// Cuántas mediciones se enseñan en el historial
const RECENT = 5;

// La tarjeta "Pulsaciones" de Progreso: apuntar una medición, la gráfica y las últimas apuntadas
export function HeartRateCard() {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  // De la más reciente a la más vieja. null mientras cargan
  const [list, setList] = useState<HeartRate[] | null>(null);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api
        .myHeartRates()
        .then(({ heartRates }) => {
          setList(heartRates);
          setLoadError(null);
        })
        .catch((e) => setLoadError(e instanceof ApiError ? e.message : t('errors.heartRate'))),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const bpmText = (value: number) => `${value} lpm`;
  const day = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  const save = useCallback(
    (event: FormEvent) => {
      event.preventDefault();

      const bpm = readBpm(text);
      if (bpm === null) {
        setFormError(t('heartRate.invalid', { min: MIN_BPM, max: MAX_BPM }));
        return;
      }

      setSaving(true);
      setFormError(null);
      api
        .addHeartRate({ bpm, date: todayLocal() })
        .then(() => {
          setText('');
          return load();
        })
        .catch((e) => setFormError(e instanceof ApiError ? e.message : t('errors.heartRate')))
        .finally(() => setSaving(false));
    },
    [text, load, t],
  );

  const remove = useCallback(
    (id: string) => {
      setFormError(null);
      api
        .deleteHeartRate(id)
        .then(() => load())
        .catch((e) => setFormError(e instanceof ApiError ? e.message : t('errors.heartRate')));
    },
    [load, t],
  );

  return (
    <section className="card measures" aria-labelledby="heart-rate-title">
      <h2 id="heart-rate-title" className="display-sm">
        {t('heartRate.title')}
      </h2>

      {/* noValidate: el rango lo comprobamos nosotros para poder dar el mensaje en el idioma elegido */}
      <form onSubmit={save} noValidate>
        <div className="field">
          <label htmlFor="heart-rate">{t('heartRate.label')}</label>
          <input
            id="heart-rate"
            inputMode="numeric"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setFormError(null);
            }}
          />
        </div>
        <button type="submit" className="button button--secondary" disabled={saving}>
          {t('heartRate.save')}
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
      {list && list.length === 0 && <p className="empty">{t('heartRate.none')}</p>}

      {list && list.length > 0 && (
        <>
          <LineChart
            points={heartRateSeries(list).map((point) => ({
              x: new Date(`${point.date}T00:00:00`).getTime(),
              y: point.value,
              dateLabel: day(point.date),
            }))}
            formatValue={bpmText}
            ariaLabel={t('heartRate.chart')}
          />

          <ul className="measures__history">
            {list.slice(0, RECENT).map((item) => (
              <li key={item._id}>
                <span>
                  <strong>{day(item.date)}</strong>
                  <span className="muted">
                    {' · '}
                    {bpmText(item.bpm)}
                  </span>
                </span>
                <button type="button" className="link-button" onClick={() => remove(item._id)}>
                  {t('heartRate.delete')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
