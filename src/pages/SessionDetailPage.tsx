import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { BodyMuscles } from '../components/BodyMuscles';
import { BODY_MUSCLES, musclesOf, trainedTones } from '../components/bodyFigure';
import type { MuscleId } from '../components/bodyFigure';
import { MuscleDetail } from '../components/MuscleDetail';
import { IntensityScale, TrainedGroupList } from '../components/TrainedLegend';
import { SessionExerciseList } from '../components/SessionExerciseList';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SessionPhotos } from '../components/SessionPhotos';
import { LANGUAGES, useI18n } from '../i18n';
import type { ExerciseCategory, TrainingSession } from '../types';
import { ratingStars } from './sessionFeel';
import { cleanSessionLocation } from './sessionLocation';
import { sharedPageUrl } from './sharedLink';
import { initialShared, shareActions, sharedAfter } from './shareState';
import { sessionGroups } from './sessionMuscles';
import { previousSession, recordCount, sessionVolume, sortedSoreness } from './sessionStats';
import { formatTrackTime, orderedSessionTracks } from './sessionTracks';

// Lo que se ve en el detalle: un grupo, y el músculo pulsado si se llegó desde la figura
interface Selection {
  category: ExerciseCategory;
  muscle?: MuscleId;
}

// El detalle de un entrenamiento hecho (GET /users/me/sessions/:id): la fecha, la rutina, los ejercicios con
// sus series y la figura del cuerpo con los músculos que se trabajaron, en amarillo según las series de cada
// grupo (los mismos tonos que la semana: 1, 4, 7 y 10 series). Si el entrenamiento no existe o es de otro
// usuario, se vuelve a Progreso con un aviso.
export function SessionDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const { t, lang, formatDateTime } = useI18n();
  const [session, setSession] = useState<TrainingSession | null>(null);
  const [routine, setRoutine] = useState<string | null>(null);
  // Lo levantado en el entrenamiento anterior de la misma rutina. Es null si no hay anterior
  const [previousVolume, setPreviousVolume] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  // Compartir con un enlace: el aviso de lo que pasó y la confirmación de dejar de compartir
  const [shareNotice, setShareNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [sharing, setSharing] = useState(false);
  const [confirmingStop, setConfirmingStop] = useState(false);
  // Si tiene un enlace activo: lo dice la API al cargar y cambia al compartir o dejar de compartir
  const [shared, setShared] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Si la lista de entrenos falla, el detalle se ve igual pero sin comparación
    Promise.all([api.mySession(id), api.myWorkouts(), api.mySessions().catch(() => null)])
      .then(([{ session }, { workouts }, history]) => {
        if (cancelled) return;
        // Sin rutina, es un entrenamiento libre. Si tiene rutina pero ya no está en la lista, es que se borró
        const name = session.workout ? workouts.find((workout) => workout._id === session.workout)?.name : null;
        setRoutine(session.workout ? (name ?? t('progress.deleted')) : t('progress.free'));
        const previous = history ? previousSession(session, history.sessions) : undefined;
        setPreviousVolume(previous ? sessionVolume(previous) : null);
        setSession(session);
        setShared(initialShared(session));
        setShareNotice(null);
        setSelection(null);
      })
      .catch((e) => {
        if (cancelled) return;
        // 404: no existe o es de otro usuario. 400: el id de la URL no es un id válido
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) {
          navigate('/progreso', { replace: true, state: { notice: 'session.notFound' } });
          return;
        }
        setError(e instanceof ApiError ? e.message : t('errors.loadSession'));
      });
    return () => {
      cancelled = true;
    };
  }, [id, navigate, t]);

  async function copyLink() {
    setSharing(true);
    setShareNotice(null);
    try {
      const { token } = await api.shareSession(id);
      setShared((current) => sharedAfter(current, 'share'));
      await navigator.clipboard.writeText(sharedPageUrl(window.location.origin, token));
      setShareNotice({ kind: 'ok', text: t('session.share.copied') });
    } catch (e) {
      setShareNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('session.share.copyError') });
    } finally {
      setSharing(false);
    }
  }

  async function stopSharing() {
    setSharing(true);
    try {
      await api.unshareSession(id);
      setShared((current) => sharedAfter(current, 'stop'));
      setShareNotice({ kind: 'ok', text: t('session.share.stopped') });
    } catch (e) {
      setShareNotice({ kind: 'error', text: e instanceof ApiError ? e.message : t('session.share.stopError') });
    } finally {
      setSharing(false);
      setConfirmingStop(false);
    }
  }

  const groups = useMemo(() => (session ? sessionGroups(session) : []), [session]);
  const tones = useMemo(() => trainedTones(groups, 'week'), [groups]);
  const number = useMemo(() => new Intl.NumberFormat(LANGUAGES[lang].locale, { maximumFractionDigits: 1 }), [lang]);

  const sets = (n: number) => t(n === 1 ? 'progress.stats.setOne' : 'progress.stats.setMany', { n });
  const setsOf = (category: ExerciseCategory) => groups.find((group) => group.category === category)?.sets ?? 0;

  function describe(muscle: MuscleId) {
    const category = BODY_MUSCLES[muscle];
    const done = setsOf(category);
    return t('muscles.aria', {
      muscle: t(`body.muscle.${muscle}`),
      group: t(`category.${category}`),
      value: done > 0 ? sets(done) : t('muscles.untrained'),
    });
  }

  // Se vuelve a donde se abrió: el perfil, mis entrenos o, si no, Progreso
  const back = (
    <Link to={from ?? '/progreso'} className="back-link">
      <span aria-hidden="true">←</span> {t(from ? 'session.backList' : 'session.back')}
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
  if (!session) return <p className="muted">{t('common.loading')}</p>;

  const minutes = Math.max(0, Math.round((new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime()) / 60000));
  const place = cleanSessionLocation(session.location);
  const volume = sessionVolume(session);
  const records = recordCount(session);
  const soreness = sortedSoreness(session);
  const tracks = orderedSessionTracks(session.tracks);
  // La diferencia con la última vez. Un entrenamiento libre no se compara
  const difference = previousVolume === null ? null : volume - previousVolume;
  const selectedGroup = selection ? groups.find((group) => group.category === selection.category) : undefined;
  // Se marca el músculo pulsado, o todos los del grupo si se eligió en la lista
  const selectedMuscles = selection ? (selection.muscle ? [selection.muscle] : musclesOf(selection.category)) : [];
  const actions = shareActions(shared);

  return (
    <>
      {back}
      <header className="session-detail__header">
        <h1 className="display-lg">{routine}</h1>
        <p className="muted">
          {formatDateTime(session.startedAt)} · {t('session.duration', { n: minutes })}
        </p>
        {place && <p className="body-sm muted">{t('session.location', { place })}</p>}
        <p className="body-sm">
          <strong>{t('session.total', { n: number.format(volume) })}</strong>
        </p>
        {records > 0 && (
          <p className="body-sm session-records">
            <strong>🏆 {t(records === 1 ? 'session.recordsOne' : 'session.recordsMany', { n: records })}</strong>
          </p>
        )}
        {session.workout && (
          <p className="body-sm muted">
            {difference === null
              ? t('session.first')
              : difference === 0
                ? t('session.same')
                : t(difference > 0 ? 'session.more' : 'session.less', { n: number.format(Math.abs(difference)) })}
          </p>
        )}
        {/* Las calorías son aproximadas. Sin el peso del usuario no se pueden calcular y se le avisa */}
        {typeof session.caloriesBurned === 'number' ? (
          <p className="body-sm">
            <strong>{t('progress.calories', { n: session.caloriesBurned })}</strong>{' '}
            <span className="muted">{t('progress.caloriesNote')}</span>
          </p>
        ) : (
          <p className="body-sm muted">
            {t('progress.noWeight')} <Link to="/perfil">{t('progress.noWeightLink')}</Link>
          </p>
        )}
        <div className="session-share">
          {actions.indicator && <span className="session-share__status">✓ {t('session.share.shared')}</span>}
          {actions.copy && (
            <button type="button" className="button" onClick={copyLink} disabled={sharing}>
              {t('session.share.copy')}
            </button>
          )}
          {actions.stop && (
            <button type="button" className="button button--secondary" onClick={() => setConfirmingStop(true)} disabled={sharing}>
              {t('session.share.stop')}
            </button>
          )}
        </div>
        {shareNotice && (
          <p
            className={shareNotice.kind === 'ok' ? 'notice notice--ok' : 'notice notice--error'}
            role={shareNotice.kind === 'ok' ? 'status' : 'alert'}
          >
            {shareNotice.text}
          </p>
        )}
      </header>

      <ConfirmDialog
        open={confirmingStop}
        title={t('session.share.stopTitle')}
        message={t('session.share.stopMessage')}
        confirmLabel={t('session.share.stop')}
        busy={sharing}
        onConfirm={stopSharing}
        onCancel={() => setConfirmingStop(false)}
      />

      {/* La valoración y la nota, solo si el entrenamiento las tiene (los antiguos no) */}
      {(session.rating || session.note) && (
        <section className="card session-feel" aria-label={t('session.note')}>
          {session.rating && (
            <p className="session-feel__stars" role="img" aria-label={t('session.rating', { n: session.rating })}>
              {ratingStars(session.rating)}
            </p>
          )}
          {session.note && <p className="session-feel__note">{session.note}</p>}
        </section>
      )}

      {/* Las molestias que Marta anotó al terminar, solo si el entrenamiento las tiene (los antiguos no) */}
      {soreness.length > 0 && (
        <section className="card" aria-labelledby="session-soreness">
          <h2 id="session-soreness" className="display-sm">
            {t('session.soreness')}
          </h2>
          <ul className="session-soreness">
            {soreness.map((item) => (
              <li key={item.category}>
                <strong>{t(`category.${item.category}`)}</strong> {t('session.sorenessLevel', { n: item.level })}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Las canciones que sonaron durante el entrenamiento, solo si hay */}
      {tracks.length > 0 && (
        <section className="card" aria-labelledby="session-tracks">
          <h2 id="session-tracks" className="display-sm">
            {t('session.tracks')}
          </h2>
          <ul className="measures__history">
            {tracks.map((track, index) => {
              const playedAt = formatTrackTime(track.playedAt, LANGUAGES[lang].locale);
              return (
                <li key={`${track.playedAt}-${index}`}>
                  <span>
                    <strong>{track.title}</strong>
                    <span className="muted"> · {track.artist}</span>
                  </span>
                  {playedAt && <span className="muted">{playedAt}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Las fotos del entrenamiento. La key reinicia la sección al cambiar de entrenamiento */}
      <SessionPhotos key={session._id} sessionId={session._id} initial={session.photos ?? []} />

      <div className="session-detail">
        <section className="card muscles-card" aria-labelledby="session-muscles">
          <h2 id="session-muscles" className="display-sm">
            {t('session.muscles')}
          </h2>

          <BodyMuscles
            tones={tones}
            selected={selectedMuscles}
            onSelect={(muscle) => setSelection({ category: BODY_MUSCLES[muscle], muscle })}
            describe={describe}
            label={t('session.musclesLabel')}
          />
          <IntensityScale period="week" caption={t('session.scale')} />

          {groups.length === 0 ? (
            <p className="empty">{t('session.noExercises')}</p>
          ) : (
            <>
              <TrainedGroupList
                groups={groups}
                tones={tones}
                active={selection?.category}
                onSelect={(category) => setSelection({ category })}
              />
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
                    ]
                  : []
              }
              exercises={(selectedGroup?.exercises ?? []).map((exercise) => ({ ...exercise, sets: sets(exercise.sets) }))}
              empty={selectedGroup ? undefined : t('session.notTrained')}
              onClose={() => setSelection(null)}
            />
          )}
        </section>

        <section className="card" aria-labelledby="session-exercises">
          <h2 id="session-exercises" className="display-sm">
            {t('session.exercises')}
          </h2>
          <SessionExerciseList exercises={session.exercises} />
        </section>
      </div>
    </>
  );
}
