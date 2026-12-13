import { useState } from 'react';
import { API_URL } from '../config';
import { useI18n } from '../i18n';
import { mediaSrc } from '../pages/exerciseMedia';
import type { Exercise } from '../types';

interface Props {
  exercise: Pick<Exercise, 'name' | 'nameEn' | 'nameCa' | 'mediaUrl'>;
  // thumb: miniatura pequeña de una fila; large: ficha del ejercicio
  size?: 'thumb' | 'large';
}

// Foto o GIF de un ejercicio. Sin imagen, o si falla la carga, deja un hueco con el nombre
// (nunca una imagen rota). El GIF se anima solo porque es un <img> normal.
export function ExerciseMedia({ exercise, size = 'large' }: Props) {
  const { t, exerciseName } = useI18n();
  const src = mediaSrc(exercise, API_URL);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src !== null && failedSrc !== src;

  return (
    <div className={`exercise-media exercise-media--${size}`}>
      {showImage ? (
        <img
          src={src}
          alt={t('media.alt', { name: exerciseName(exercise) })}
          loading="lazy"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span
          className="exercise-media__placeholder"
          title={src === null ? t('media.none') : t('media.error')}
        >
          {exerciseName(exercise)}
        </span>
      )}
    </div>
  );
}
