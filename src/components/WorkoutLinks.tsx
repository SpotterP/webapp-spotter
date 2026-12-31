import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { cleanSessionLocation } from '../pages/sessionLocation';
import type { TrainingSession } from '../types';

interface WorkoutLinksProps {
  sessions: TrainingSession[];
  // Nombre de cada rutina por su id
  names: Record<string, string>;
  // La página desde la que se abren, para que el detalle sepa volver
  from: string;
}

// Una lista de entrenamientos: su rutina, su fecha y, si la tiene, el lugar. Cada uno abre su detalle
export function WorkoutLinks({ sessions, names, from }: WorkoutLinksProps) {
  const { t, formatDateTime } = useI18n();

  return (
    <ul className="cards">
      {sessions.map((session) => {
        const place = cleanSessionLocation(session.location);
        return (
          <li key={session._id} className="card">
            <Link to={`/progreso/${session._id}`} state={{ from }} className="card__link">
              <h3 className="display-sm">
                {session.workout ? (names[session.workout] ?? t('progress.deleted')) : t('progress.free')}
              </h3>
              <p className="body-sm muted">
                {formatDateTime(session.startedAt)}
                {place ? ` · ${place}` : ''}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
