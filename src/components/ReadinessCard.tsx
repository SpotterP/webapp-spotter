import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { validateReadinessForm } from '../pages/readiness';
import { todayLocal } from '../pages/mealsMath';
import type { Readiness } from '../types';

export function ReadinessCard() {
  const { t } = useI18n();
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [sleepText, setSleepText] = useState('');
  const [mood, setMood] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.readinessToday(todayLocal())
      .then(({ readiness: result }) => {
        setReadiness(result);
        setLoadError(null);
      })
      .catch((error: unknown) => setLoadError(error instanceof ApiError ? error.message : t('errors.readinessLoad')));
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  function save(event: FormEvent) {
    event.preventDefault();
    const result = validateReadinessForm({ sleepText, mood });
    if (!result.valid) {
      setFormError(t(result.errorKey));
      return;
    }
    setBusy(true);
    setFormError(null);
    api.saveReadinessSignals({ ...result.value, source: 'MANUAL', date: todayLocal() })
      .then(() => {
        setSleepText('');
        setMood(null);
        load();
      })
      .catch((error: unknown) => setFormError(error instanceof ApiError ? error.message : t('errors.readinessSave')))
      .finally(() => setBusy(false));
  }

  return (
    <section className="card readiness" aria-labelledby="readiness-title">
      <h2 id="readiness-title" className="display-sm">{t('readiness.title')}</h2>
      {!readiness && !loadError && <p className="muted">{t('common.loading')}</p>}
      {readiness && (
        <div className="readiness__result" aria-live="polite">
          {readiness.enoughData ? (
            <>
              {readiness.level && <p className={`readiness__level readiness__level--${readiness.level}`}>{t(`readiness.${readiness.level}`)}</p>}
              {readiness.recommendation && <p><strong>{t(`readiness.${readiness.recommendation}`)}</strong></p>}
              <p>{readiness.summary}</p>
              {readiness.signals.length > 0 && <ul className="readiness__reasons">
                {readiness.signals.map((signal, index) => <li key={`${signal.key}-${index}`}>
                  <strong>{signal.value} {signal.unit}</strong>{' · '}{signal.reason}{' · '}{t(`readiness.${signal.effect}`)}
                </li>)}
              </ul>}
              {readiness.note && <p className="muted">{readiness.note}</p>}
            </>
          ) : <p>{readiness.summary || t('readiness.insufficient')}</p>}
        </div>
      )}
      {loadError && <p className="notice notice--error" role="alert">{loadError}</p>}
      <form onSubmit={(event) => void save(event)} noValidate>
        <div className="field">
          <label htmlFor="readiness-sleep">{t('readiness.sleep')}</label>
          <input id="readiness-sleep" inputMode="decimal" value={sleepText} onChange={(event) => { setSleepText(event.target.value); setFormError(null); }} />
        </div>
        <fieldset className="readiness__mood">
          <legend>{t('readiness.mood')}</legend>
          <div className="readiness__mood-options">
            {[1, 2, 3, 4, 5].map((value) => <button
              key={value}
              type="button"
              className={`button button--secondary${mood === value ? ' is-selected' : ''}`}
              aria-pressed={mood === value}
              aria-label={t('readiness.moodOption', { n: value })}
              onClick={() => { setMood(value); setFormError(null); }}
            >{value}</button>)}
          </div>
        </fieldset>
        {formError && <p className="notice notice--error" role="alert">{formError}</p>}
        <button type="submit" className="button button--primary" disabled={busy}>{t('readiness.save')}</button>
      </form>
    </section>
  );
}
