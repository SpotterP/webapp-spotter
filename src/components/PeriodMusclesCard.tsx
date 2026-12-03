import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { lastDay, periodRange } from '../pages/periodMuscles';
import type { MusclePeriod, PeriodRange } from '../pages/periodMuscles';
import type { ExerciseCategory, PeriodMuscles } from '../types';
import { BodyMuscles } from './BodyMuscles';
import { BODY_MUSCLES, musclesOf, trainedTones } from './bodyFigure';
import type { MuscleId } from './bodyFigure';
import { MuscleDetail } from './MuscleDetail';
import { IntensityScale, TrainedGroupList } from './TrainedLegend';

interface PeriodMusclesCardProps {
  // Cambia cada vez que se vuelve a pedir el progreso (por ejemplo, al llegar un entrenamiento nuevo):
  // entonces los músculos se piden otra vez
  refreshKey: unknown;
  // Es una pestaña de MusclesCard: su id, el de la pestaña que la nombra y si es la que se ve
  id: string;
  tabId: string;
  active: boolean;
}

// Lo que se ve en el detalle: un grupo, y el músculo pulsado si se llegó desde la figura
interface Selection {
  category: ExerciseCategory;
  muscle?: MuscleId;
}

// Músculos trabajados en Progreso (pestaña "Trabajados" de MusclesCard): selector Semana / Mes, la figura del cuerpo con cada grupo en amarillo según
// sus series en el periodo, la leyenda y, al pulsar un músculo, el detalle de su grupo. Los datos vienen de
// GET /users/me/progress/muscles, con el periodo en la hora del navegador.
// Si falla una recarga, se sigue enseñando lo último que se cargó.
export function PeriodMusclesCard({ refreshKey, id, tabId, active }: PeriodMusclesCardProps) {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const [period, setPeriod] = useState<MusclePeriod>('week');
  // Lo último cargado de cada periodo, con su rango y el progreso con que se pidió
  const [loaded, setLoaded] = useState<Partial<Record<MusclePeriod, { data: PeriodMuscles; range: PeriodRange; key: unknown }>>>({});
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);

  const cached = loaded[period];
  const data = cached?.data ?? null;
  const range = cached?.range ?? null;
  const refreshing = Boolean(data) && !error && cached?.key !== refreshKey;

  // Se piden la semana y el mes a la vez: así cambiar de periodo es inmediato y la página no salta.
  // El periodo se calcula cada vez que se pide: si la página lleva abierta desde la semana pasada, se pide la nueva
  const load = useCallback(() => {
    let cancelled = false;
    const now = new Date();
    const periods = ['week', 'month'] as const;
    const ranges = periods.map((option) => periodRange(option, now));
    Promise.all(ranges.map((range) => api.muscles(range.from, range.to)))
      .then((results) => {
        if (cancelled) return;
        setLoaded({
          week: { data: results[0].muscles, range: ranges[0], key: refreshKey },
          month: { data: results[1].muscles, range: ranges[1], key: refreshKey },
        });
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof ApiError ? e.message : t('errors.loadMuscles'));
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey, t]);

  useEffect(load, [load]);

  const groups = useMemo(() => data?.groups ?? [], [data]);
  const tones = useMemo(() => trainedTones(groups, period), [groups, period]);
  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);

  const sets = (n: number) => t(n === 1 ? 'progress.stats.setOne' : 'progress.stats.setMany', { n });
  const day = (date: Date | string, options: Intl.DateTimeFormatOptions) => new Date(date).toLocaleDateString(locale, options);
  const week = period === 'week';

  // "30 nov – 6 dic" o "diciembre de 2026"
  const rangeText = !range
    ? ''
    : week
      ? `${day(range.from, { day: 'numeric', month: 'short' })} – ${day(lastDay(range), { day: 'numeric', month: 'short' })}`
      : day(range.from, { month: 'long', year: 'numeric' });

  function changePeriod(next: MusclePeriod) {
    setPeriod(next);
    setSelection(null);
  }

  function describe(muscle: MuscleId) {
    const category = BODY_MUSCLES[muscle];
    const done = groups.find((group) => group.category === category)?.sets ?? 0;
    return t('muscles.aria', {
      muscle: t(`body.muscle.${muscle}`),
      group: t(`category.${category}`),
      value: done > 0 ? sets(done) : t('muscles.untrained'),
    });
  }

  const selectedGroup = selection ? groups.find((group) => group.category === selection.category) : undefined;
  const selectedMuscles = selection ? (selection.muscle ? [selection.muscle] : musclesOf(selection.category)) : [];

  return (
    <div className={`muscles-panel${active ? '' : ' is-hidden'}`} role="tabpanel" id={id} aria-labelledby={tabId}>
      <div className="period-muscles__header">
        <p className="body-sm muted">{rangeText}</p>
        <div className="segmented" role="group" aria-label={t('muscles.period')}>
          {(['week', 'month'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={`button button--secondary button--small${period === option ? ' is-active' : ''}`}
              aria-pressed={period === option}
              onClick={() => changePeriod(option)}
            >
              {t(option === 'week' ? 'muscles.week' : 'muscles.month')}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          {error}{' '}
          <button type="button" className="link-button" onClick={load}>
            {t('muscles.retry')}
          </button>
        </div>
      )}
      {!error && !data && <p className="muted">{t('common.loading')}</p>}

      {/* Mientras se vuelve a pedir, se deja lo que había un poco apagado en vez de vaciarlo */}
      {data && (
        <div className={`period-muscles__body${refreshing ? ' is-refreshing' : ''}`}>
          <div className="period-muscles__figure">
            <BodyMuscles
              tones={tones}
              selected={selectedMuscles}
              onSelect={(muscle) => setSelection({ category: BODY_MUSCLES[muscle], muscle })}
              describe={describe}
              label={t(week ? 'muscles.labelWeek' : 'muscles.labelMonth')}
            />
            <IntensityScale period={period} caption={t(week ? 'muscles.scaleWeek' : 'muscles.scaleMonth')} />
          </div>

          <div className="period-muscles__side">
            {groups.length === 0 ? (
              <p className="empty">{t(week ? 'muscles.emptyWeek' : 'muscles.emptyMonth')}</p>
            ) : (
              <>
                <TrainedGroupList groups={groups} tones={tones} active={selection?.category} onSelect={(category) => setSelection({ category })} />
                {!selection && <p className="body-sm muted">{t('muscles.hint')}</p>}
              </>
            )}

            {selection && (
              <MuscleDetail
                title={t(`category.${selection.category}`)}
                subtitle={selection.muscle ? t(`body.muscle.${selection.muscle}`) : undefined}
                stats={
                  selectedGroup
                    ? [
                        { value: number.format(selectedGroup.sets), label: t('muscles.sets') },
                        { value: `${number.format(selectedGroup.volume)} kg`, label: t('muscles.volume') },
                        { value: day(selectedGroup.lastDate, { day: 'numeric', month: 'short' }), label: t('muscles.lastDate') },
                      ]
                    : []
                }
                exercises={(selectedGroup?.exercises ?? []).map((exercise) => ({ ...exercise, sets: sets(exercise.sets) }))}
                empty={selectedGroup ? undefined : t(week ? 'muscles.notTrainedWeek' : 'muscles.notTrainedMonth')}
                onClose={() => setSelection(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
