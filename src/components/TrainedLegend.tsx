import { useI18n } from '../i18n';
import type { ExerciseCategory } from '../types';
import { ToneSwatch } from './BodyMuscles';
import { intensityRanges } from './bodyFigure';
import type { BodyTone, IntensityPeriod } from './bodyFigure';

// La escala de la leyenda: qué tono es cuántas series ("0", "1-3", "4-6", "7-9" y "10+" en la semana)
export function IntensityScale({ period, caption }: { period: IntensityPeriod; caption: string }) {
  return (
    <ul className="muscle-scale" aria-label={caption}>
      <li>
        <ToneSwatch />0
      </li>
      {intensityRanges(period).map((range, index) => (
        <li key={range}>
          <ToneSwatch tone={`level${index + 1}` as BodyTone} />
          {range}
        </li>
      ))}
      <li>{caption}</li>
    </ul>
  );
}

// El icono del cardio, que no tiene músculo en la figura: va con un icono en vez de un color
export function CardioIcon({ label }: { label: string }) {
  return (
    <svg className="muscle-group__icon" viewBox="0 0 24 24" role="img" aria-label={label}>
      <path d="M2 12h4l3-7 4 14 3-7h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface TrainedGroupListProps {
  groups: ReadonlyArray<{ category: ExerciseCategory; sets: number }>;
  tones: Partial<Record<ExerciseCategory, BodyTone>>;
  // El grupo que se está viendo en el detalle
  active?: ExerciseCategory | null;
  onSelect: (category: ExerciseCategory) => void;
}

// La lista de grupos trabajados, cada uno una sola vez, con el mismo color que tiene en la figura y sus series.
// Es la leyenda de la figura: cada grupo se puede pulsar para ver su detalle
export function TrainedGroupList({ groups, tones, active, onSelect }: TrainedGroupListProps) {
  const { t } = useI18n();

  return (
    <ul className="muscle-groups" aria-label={t('muscles.groups')}>
      {groups.map((group) => (
        <li key={group.category}>
          <button
            type="button"
            className={`muscle-group${active === group.category ? ' is-active' : ''}`}
            aria-pressed={active === group.category}
            onClick={() => onSelect(group.category)}
          >
            {group.category === 'CARDIO' ? <CardioIcon label={t('muscles.cardio')} /> : <ToneSwatch tone={tones[group.category]} />}
            <span className="muscle-group__name">{t(`category.${group.category}`)}</span>
            <span className="muscle-group__value">
              {t(group.sets === 1 ? 'progress.stats.setOne' : 'progress.stats.setMany', { n: group.sets })}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
