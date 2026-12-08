import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import { todayLocal } from '../pages/mealsMath';
import { MAX_CM, MEASURES, measuredOnes, measureSeries, MIN_CM, readMeasures } from '../pages/measurements';
import type { MeasureFields } from '../pages/measurements';
import type { BodyMeasurement, Measure } from '../types';
import { LineChart } from './LineChart';

const LABELS: Record<Measure, MessageKey> = {
  chestCm: 'measures.chest',
  waistCm: 'measures.waist',
  hipsCm: 'measures.hips',
  armCm: 'measures.arm',
  thighCm: 'measures.thigh',
};

// Cuántas mediciones se enseñan en el historial
const RECENT = 5;

// La tarjeta "Medidas" de Progreso: apuntar las de hoy, la gráfica de cada una y las últimas apuntadas
export function MeasurementsCard() {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  // De la más reciente a la más vieja. null mientras cargan
  const [list, setList] = useState<BodyMeasurement[] | null>(null);
  const [fields, setFields] = useState<MeasureFields>({});
  // La medida de la gráfica; si no tiene datos se enseña la primera que sí
  const [chosen, setChosen] = useState<Measure | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api
        .myMeasurements()
        .then(({ bodyMeasurements }) => {
          setList(bodyMeasurements);
          setLoadError(null);
        })
        .catch((e) => setLoadError(e instanceof ApiError ? e.message : t('errors.measures'))),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const cm = (value: number) => `${number.format(value)} cm`;
  const day = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  async function save(event: FormEvent) {
    event.preventDefault();

    const read = readMeasures(fields);
    if ('empty' in read) {
      setFormError(t('measures.empty'));
      return;
    }
    if ('invalid' in read) {
      setFormError(t('measures.invalid', { measure: t(LABELS[read.invalid]), min: MIN_CM, max: MAX_CM }));
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await api.addMeasurement({ ...read.values, date: todayLocal() });
      setFields({});
      await load();
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('errors.measures'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setFormError(null);
    try {
      await api.deleteMeasurement(id);
      await load();
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t('errors.measures'));
    }
  }

  const available = measuredOnes(list ?? []);
  const shown = chosen && available.includes(chosen) ? chosen : available[0];

  return (
    <section className="card measures" aria-labelledby="measures-title">
      <h2 id="measures-title" className="display-sm">
        {t('measures.title')}
      </h2>

      {/* noValidate: el rango lo comprobamos nosotros para poder dar el mensaje en el idioma elegido */}
      <form onSubmit={(event) => void save(event)} noValidate>
        <div className="measures__fields">
          {MEASURES.map((measure) => (
            <div key={measure} className="field">
              <label htmlFor={`measure-${measure}`}>{t(LABELS[measure])} (cm)</label>
              <input
                id={`measure-${measure}`}
                inputMode="decimal"
                value={fields[measure] ?? ''}
                onChange={(event) => {
                  setFields({ ...fields, [measure]: event.target.value });
                  setFormError(null);
                }}
              />
            </div>
          ))}
        </div>
        <button type="submit" className="button button--secondary" disabled={saving}>
          {t('measures.save')}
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
      {list && list.length === 0 && <p className="empty">{t('measures.none')}</p>}

      {list && shown && (
        <>
          <div className="segmented" role="group" aria-label={t('measures.choose')}>
            {available.map((measure) => (
              <button
                key={measure}
                type="button"
                className={`button button--secondary${shown === measure ? ' is-active' : ''}`}
                aria-pressed={shown === measure}
                onClick={() => setChosen(measure)}
              >
                {t(LABELS[measure])}
              </button>
            ))}
          </div>

          <LineChart
            points={measureSeries(list, shown).map((point) => ({
              x: new Date(`${point.date}T00:00:00`).getTime(),
              y: point.value,
              dateLabel: day(point.date),
            }))}
            formatValue={cm}
            ariaLabel={t('measures.chart', { measure: t(LABELS[shown]) })}
          />

          <ul className="measures__history">
            {list.slice(0, RECENT).map((item) => (
              <li key={item._id}>
                <span>
                  <strong>{day(item.date)}</strong>
                  <span className="muted">
                    {' · '}
                    {MEASURES.filter((measure) => item[measure] !== undefined)
                      .map((measure) => `${t(LABELS[measure])} ${cm(item[measure]!)}`)
                      .join(' · ')}
                  </span>
                </span>
                <button type="button" className="link-button" onClick={() => void remove(item._id)}>
                  {t('measures.delete')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
