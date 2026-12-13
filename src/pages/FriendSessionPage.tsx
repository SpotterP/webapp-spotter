import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { SessionExerciseList } from '../components/SessionExerciseList';
import { PhotoImage } from '../components/SessionPhotos';
import { LANGUAGES, useI18n } from '../i18n';
import type { FriendRef, FriendSession } from '../types';
import { sessionVolume } from './sessionStats';

// Un entrenamiento de una amiga: las fotos que comparte y sus ejercicios con las series. Solo se mira
export function FriendSessionPage() {
  const { friendId = '', sessionId = '' } = useParams();
  const { t, lang, formatDateTime } = useI18n();
  const [data, setData] = useState<{ friend: FriendRef; session: FriendSession } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const number = useMemo(() => new Intl.NumberFormat(LANGUAGES[lang].locale, { maximumFractionDigits: 1 }), [lang]);

  useEffect(() => {
    let cancelled = false;
    api
      .friendSession(friendId, sessionId)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) setError(t('friendProfile.sessionGone'));
        else setError(e instanceof ApiError ? e.message : t('errors.loadSession'));
      });
    return () => {
      cancelled = true;
    };
  }, [friendId, sessionId, t]);

  const back = (
    <Link to={`/amigos/${friendId}`} className="back-link">
      <span aria-hidden="true">←</span> {t('session.backList')}
    </Link>
  );

  if (error) {
    return (
      <>
        {back}
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      </>
    );
  }
  if (!data) return <p className="muted">{t('common.loading')}</p>;

  const { friend, session } = data;
  const minutes = Math.max(0, Math.round((new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime()) / 60000));

  return (
    <>
      {back}
      <header className="session-detail__header">
        <h1 className="display-lg">{session.workoutName ?? t('progress.free')}</h1>
        <p>{t('friendProfile.of', { name: friend.name })}</p>
        <p className="muted">
          {formatDateTime(session.startedAt)} · {t('session.duration', { n: minutes })}
        </p>
        <p className="body-sm">
          <strong>{t('session.total', { n: number.format(sessionVolume(session)) })}</strong>
        </p>
      </header>

      {session.photos.length > 0 && (
        <section className="card photos" aria-label={t('photos.title')}>
          <ul className="photos__list">
            {session.photos.map((photo) => (
              <li key={photo._id}>
                <PhotoImage
                  friendId={friendId}
                  sessionId={session._id}
                  photoId={photo._id}
                  alt={t('friendProfile.photoAlt', { name: friend.name })}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="friend-session-exercises">
        <h2 id="friend-session-exercises" className="display-sm">
          {t('session.exercises')}
        </h2>
        <SessionExerciseList exercises={session.exercises} />
      </section>
    </>
  );
}
