import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import { recoveryByGroup, recoveryRange } from '../pages/recovery';
import type { FigureCategory, GroupRecovery, RecoveryState } from '../pages/recovery';
import type { ExerciseCategory, PeriodMuscles } from '../types';
import { BodyMuscles } from './BodyMuscles';
import { BODY_MUSCLES, musclesOf } from './bodyFigure';
import type { BodyTone, MuscleId } from './bodyFigure';
import { MuscleDetail } from './MuscleDetail';

interface RecoveryCardProps {
  // Cambia cada vez que se vuelve a pedir el progreso (al llegar un entrenamiento nuevo): se recalcula
  refreshKey: unknown;
  // Es una pestaña de MusclesCard: su id, el de la pestaña que la nombra y si es la que se ve
  id: string;
  tabId: string;
  active: boolean;
}

interface Selection {
  category: FigureCategory;
  muscle?: MuscleId;
}

const STATES: RecoveryState[] = ['loaded', 'almost', 'recovered', 'untrained'];

// El tono de la figura de cada estado. Sin entrenar no tiene tono: se ve en gris
const TONE: Record<RecoveryState, BodyTone | undefined> = {
  loaded: 'loaded',
  almost: 'almost',
  recovered: 'recovered',
  untrained: undefined,
};

// El texto largo (leyenda) y el corto (lista) de cada estado
const LEGEND: Record<RecoveryState, MessageKey> = {
  loaded: 'recovery.loaded',
  almost: 'recovery.almost',
  recovered: 'recovery.recovered',
  untrained: 'recovery.untrained',
};
const SHORT: Record<RecoveryState, MessageKey> = {
  loaded: 'recovery.short.loaded',
  almost: 'recovery.short.almost',
  recovered: 'recovery.short.recovered',
  untrained: 'recovery.short.untrained',
};

// Un icono por estado, para que no dependa solo del color: pausa (cargado), media luna (casi), visto (recuperado)
// y un círculo vacío (sin entrenar). Van con el color del estado
export function RecoveryIcon({ state }: { state: RecoveryState }) {
  return (
    <svg className={`recovery-icon tone--${TONE[state] ?? 'none'}`} viewBox="0 0 20 20" aria-hidden="true">
      {state === 'untrained' ? (
        <circle cx="10" cy="10" r="7.5" fill="none" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="3 2.4" />
      ) : (
        <circle cx="10" cy="10" r="9" fill="currentColor" />
      )}
      {state === 'loaded' && <path d="M7.5 6v8M12.5 6v8" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" />}
      {state === 'almost' && <path d="M10 4.5a5.5 5.5 0 0 1 0 11z" fill="var(--bg)" />}
      {state === 'recovered' && <path d="M6 10.4l2.7 2.7L14.2 7.4" fill="none" stroke="var(--bg)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

// Recuperación muscular en Progreso (pestaña "Recuperación" de MusclesCard): la figura del cuerpo con cada grupo en rojo (cargado), naranja (casi
// recuperado), verde (recuperado) o gris (sin entrenar en 7 días), según las horas que han pasado desde la última
// vez que se entrenó (src/pages/recovery.ts). Los datos son los de los últimos 7 días de
// GET /users/me/progress/muscles; no depende del selector Semana / Mes.
export function RecoveryCard({ refreshKey, id, tabId, active }: RecoveryCardProps) {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  // Los datos y el momento en que se pidieron: los estados se calculan con esa hora
  const [loaded, setLoaded] = useState<{ data: PeriodMuscles; now: Date; key: unknown } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);

  const load = useCallback(() => {
    let cancelled = false;
    const now = new Date();
    const { from, to } = recoveryRange(now);
    api
      .muscles(from, to)
      .then(({ muscles }) => {
        if (cancelled) return;
        setLoaded({ data: muscles, now, key: refreshKey });
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadRecovery'));
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey, t]);

  useEffect(load, [load]);

  const groups = useMemo(() => (loaded ? recoveryByGroup(loaded.data.groups, loaded.now) : []), [loaded]);
  const tones = useMemo(() => {
    const result: Partial<Record<ExerciseCategory, BodyTone>> = {};
    for (const group of groups) result[group.category] = TONE[group.state];
    return result;
  }, [groups]);
  const empty = groups.length > 0 && groups.every((group) => group.state === 'untrained');
  const refreshing = Boolean(loaded) && !error && loaded?.key !== refreshKey;

  const recoveryOf = (category: ExerciseCategory) => groups.find((group) => group.category === category);

  // "recuperado en 37 h", "recuperado" o "sin entrenar"
  function status(group: GroupRecovery) {
    if (group.state === 'untrained') return t('recovery.short.untrained');
    return group.hoursLeft > 0 ? t('recovery.in', { n: group.hoursLeft }) : t('recovery.done');
  }

  function describe(muscle: MuscleId) {
    const group = recoveryOf(BODY_MUSCLES[muscle]);
    return t('muscles.aria', {
      muscle: t(`body.muscle.${muscle}`),
      group: t(`category.${BODY_MUSCLES[muscle]}`),
      value: group && group.hoursLeft > 0 ? `${t(SHORT[group.state])}, ${status(group)}` : t(SHORT[group?.state ?? 'untrained']),
    });
  }

  const selected = selection ? recoveryOf(selection.category) : undefined;
  const selectedData = selection ? loaded?.data.groups.find((group) => group.category === selection.category) : undefined;
  const selectedMuscles = selection ? (selection.muscle ? [selection.muscle] : musclesOf(selection.category)) : [];
  const dateTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className={`muscles-panel${active ? '' : ' is-hidden'}`} role="tabpanel" id={id} aria-labelledby={tabId}>
      <p className="body-sm muted muscles-panel__intro">{t('recovery.intro')}</p>

      {error && (
        <div className="notice notice--error" role="alert">
          {error}{' '}
          <button type="button" className="link-button" onClick={load}>
            {t('muscles.retry')}
          </button>
        </div>
      )}
      {!error && !loaded && <p className="muted">{t('common.loading')}</p>}

      {loaded && (
        <div className={`period-muscles__body${refreshing ? ' is-refreshing' : ''}`}>
          <div className="period-muscles__figure">
            <BodyMuscles
              tones={tones}
              selected={selectedMuscles}
              onSelect={(muscle) => setSelection({ category: BODY_MUSCLES[muscle] as FigureCategory, muscle })}
              describe={describe}
              label={t('recovery.label')}
            />
            <ul className="recovery-legend" aria-label={t('recovery.legend')}>
              {STATES.map((state) => (
                <li key={state}>
                  <RecoveryIcon state={state} />
                  {t(LEGEND[state])}
                </li>
              ))}
            </ul>
          </div>

          <div className="period-muscles__side">
            {empty && <p className="empty">{t('recovery.empty')}</p>}

            <ul className="muscle-groups" aria-label={t('recovery.groups')}>
              {groups.map((group) => (
                <li key={group.category}>
                  <button
                    type="button"
                    className={`muscle-group${selection?.category === group.category ? ' is-active' : ''}`}
                    aria-pressed={selection?.category === group.category}
                    onClick={() => setSelection({ category: group.category })}
                  >
                    <RecoveryIcon state={group.state} />
                    <span className="muscle-group__name">{t(`category.${group.category}`)}</span>
                    <span className="recovery-group__state">
                      <strong>{t(SHORT[group.state])}</strong>
                      {group.hoursLeft > 0 && <span>{status(group)}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {!selection && !empty && <p className="body-sm muted">{t('muscles.hint')}</p>}

            {selection && selected && (
              <MuscleDetail
                title={t(`category.${selection.category}`)}
                subtitle={selection.muscle ? t(`body.muscle.${selection.muscle}`) : undefined}
                badge={
                  <>
                    <span className={`recovery-badge tone--${TONE[selected.state] ?? 'none'}`}>
                      <RecoveryIcon state={selected.state} />
                      {t(LEGEND[selected.state])}
                    </span>
                    <p className="body-sm muted">{t('recovery.window', { n: selected.window })}</p>
                  </>
                }
                stats={
                  selectedData && selected.hoursSince !== null
                    ? [
                        { value: dateTime(selectedData.lastDate), label: t('muscles.lastDate') },
                        { value: t('recovery.hours', { n: Math.floor(selected.hoursSince) }), label: t('recovery.since') },
                        { value: t('recovery.hours', { n: selected.hoursLeft }), label: t('recovery.left') },
                      ]
                    : []
                }
                exercises={(selectedData?.exercises ?? []).map((exercise) => ({
                  ...exercise,
                  sets: t(exercise.sets === 1 ? 'progress.stats.setOne' : 'progress.stats.setMany', { n: exercise.sets }),
                }))}
                empty={selected.state === 'untrained' ? t('recovery.notTrained') : undefined}
                onClose={() => setSelection(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
