import { useMemo } from 'react';
import { LANGUAGES, useI18n } from '../i18n';
import { formatMachineHeight } from '../pages/machineHeight';
import { bestSetIndex } from '../pages/sessionStats';
import type { TrainingSession } from '../types';

// Los ejercicios de un entrenamiento con sus series. Lo usan mi detalle y el de una amiga
export function SessionExerciseList({ exercises: all }: { exercises: TrainingSession['exercises'] }) {
  const { t, lang, exerciseName } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const number = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);
  // Un ejercicio que ya no está en el catálogo llega vacío y se salta
  const exercises = all.filter((item) => item.exercise);

  if (exercises.length === 0) return <p className="muted">{t('session.noExercises')}</p>;

  return (
    <ul className="session-exercises">
      {exercises.map((item, index) => {
        const machineHeight = formatMachineHeight(item.height, locale);
        return (
          <li key={`${item.exercise!._id}-${index}`} className="session-exercise">
            {/* Solo se marca si en este entreno hizo al menos dos de la superserie */}
            {item.supersetGroup && exercises.filter((e) => e.supersetGroup === item.supersetGroup).length > 1 && (
              <span className="superset-mark">🔗 {t('superset.label', { n: item.supersetGroup })}</span>
            )}
            <strong>{exerciseName(item.exercise!)}</strong>
            {item.exercise!.category && <span className="body-sm muted">{t(`category.${item.exercise!.category}`)}</span>}
            {machineHeight && (
              <span className="body-sm muted">{t('session.machineHeight', { n: machineHeight })}</span>
            )}
            {typeof item.caloriesBurned === 'number' && (
              <span className="body-sm">{t('progress.calories', { n: item.caloriesBurned })}</span>
            )}
            {item.sets.length > 0 && (
              <table className="session-exercise__table" aria-label={exerciseName(item.exercise!)}>
                <thead>
                  <tr>
                    <th scope="col">{t('session.set')}</th>
                    <th scope="col">{t('session.reps')}</th>
                    <th scope="col">{t('session.weight')}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.sets.map((set, setIndex) => (
                    <tr key={setIndex} className={set.type === 'WARMUP' ? 'is-warmup' : setIndex === bestSetIndex(item.sets) ? 'is-best' : undefined}>
                      <th scope="row">{setIndex + 1}</th>
                      <td>{set.reps}</td>
                      <td>
                        {number.format(set.weight)} kg
                        {/* La etiqueta del tipo: la serie normal no lleva */}
                        {set.type && set.type !== 'NORMAL' && <span className="session-exercise__type"> · {t(`session.type.${set.type}`)}</span>}
                        {set.isRecord && <span className="session-exercise__record"> 🏆 {t('session.record')}</span>}
                        {setIndex === bestSetIndex(item.sets) && <span className="session-exercise__best"> ★ {t('session.best')}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </li>
        );
      })}
    </ul>
  );
}
