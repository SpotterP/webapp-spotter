import { useId } from 'react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';

interface MuscleDetailProps {
  // El grupo (Pecho, Piernas...) y, debajo, el músculo pulsado
  title: string;
  subtitle?: string;
  // Algo que va delante del título (por ejemplo, el estado de recuperación)
  badge?: ReactNode;
  // Las cifras del grupo: series, volumen, última vez...
  stats: Array<{ value: string; label: string }>;
  // Los ejercicios que lo trabajaron, con sus series ya escritas ("3 series")
  exercises: Array<{ _id: string; name: string; nameEn?: string | null; nameCa?: string | null; sets: string }>;
  // El texto que sale cuando el grupo no se ha trabajado
  empty?: string;
  onClose: () => void;
}

// El detalle de un grupo muscular, debajo de la figura, al pulsar un músculo o un grupo de la lista.
// Se anuncia a los lectores de pantalla cuando cambia (aria-live), sin mover el foco.
export function MuscleDetail({ title, subtitle, badge, stats, exercises, empty, onClose }: MuscleDetailProps) {
  const { t, exerciseName } = useI18n();
  const titleId = useId();

  return (
    <section className="muscle-detail" aria-labelledby={titleId} aria-live="polite">
      <div className="muscle-detail__header">
        <div>
          <h3 id={titleId} className="display-sm">
            {title}
          </h3>
          {subtitle && <p className="body-sm muted">{subtitle}</p>}
        </div>
        <button type="button" className="button button--secondary button--small muscle-detail__close" aria-label={t('common.close')} onClick={onClose}>
          ×
        </button>
      </div>

      {badge}

      {empty ? (
        <p className="body-sm muted">{empty}</p>
      ) : (
        <>
          <ul className="stats stats--compact">
            {stats.map((stat) => (
              <li key={stat.label} className="stat">
                <span className="stat__value">{stat.value}</span>
                <span className="stat__label">{stat.label}</span>
              </li>
            ))}
          </ul>
          {exercises.length > 0 && (
            <>
              <p className="overline muted">{t('muscles.exercises')}</p>
              <ul className="muscle-detail__exercises">
                {exercises.map((exercise) => (
                  <li key={exercise._id}>
                    <span>{exerciseName(exercise)}</span>
                    <span className="muted">{exercise.sets}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
