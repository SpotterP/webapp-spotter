import { useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TemplatePicker } from '../components/TemplatePicker';
import { useI18n } from '../i18n';
import type { Workout } from '../types';

export function RoutinesPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Elegir una plantilla de rutina para copiarla a las propias
  const [pickingTemplate, setPickingTemplate] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<Workout | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .myWorkouts()
      .then(({ workouts }) => {
        if (!cancelled) setWorkouts(workouts);
      })
      .catch((e) => {
        if (!cancelled) {
          setLoadError(e instanceof ApiError ? e.message : t('errors.loadRoutines'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  async function onCreate(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setCreateError(null);
    setCreating(true);
    try {
      const { workout } = await api.createMyWorkout(trimmed);
      navigate(`/rutinas/${workout._id}`);
    } catch (e) {
      setCreateError(e instanceof ApiError ? e.message : t('errors.createRoutine'));
      setCreating(false);
    }
  }

  // Se ha copiado una plantilla: la rutina nueva sale en la lista (se vuelve a pedir, con su nombre final, que
  // puede llevar un "(2)") y se avisa
  function onTemplateCopied(workout: Workout) {
    setPickingTemplate(false);
    setCopiedNotice(t('templates.copied', { name: workout.name }));
    api
      .myWorkouts()
      .then(({ workouts }) => setWorkouts(workouts))
      .catch((e) => setLoadError(e instanceof ApiError ? e.message : t('errors.loadRoutines')));
  }

  async function onConfirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteMyWorkout(toDelete._id);
      setWorkouts((current) => current?.filter((w) => w._id !== toDelete._id) ?? null);
      setToDelete(null);
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : t('errors.deleteRoutine'));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <h1 className="display-lg">{t('routines.title')}</h1>

      <form className="create" onSubmit={onCreate}>
        <div className="field create__field">
          <label htmlFor="new-routine">{t('routines.new')}</label>
          <input
            id="new-routine"
            type="text"
            placeholder={t('routines.placeholder')}
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <button type="submit" className="button button--primary" disabled={creating || !name.trim()}>
          {creating ? t('routines.creating') : t('routines.create')}
        </button>
        <button
          type="button"
          className="button button--secondary"
          onClick={() => {
            setCopiedNotice(null);
            setPickingTemplate(true);
          }}
        >
          {t('routines.fromTemplate')}
        </button>
      </form>
      {copiedNotice && (
        <p className="notice notice--ok" role="status">
          {copiedNotice}
        </p>
      )}
      {createError && (
        <p className="notice notice--error" role="alert">
          {createError}
        </p>
      )}
      {deleteError && (
        <p className="notice notice--error" role="alert">
          {deleteError}
        </p>
      )}

      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      {!loadError && !workouts && <p className="muted">{t('common.loading')}</p>}

      {workouts && workouts.length === 0 && (
        <p className="empty">{t('routines.empty')}</p>
      )}

      {workouts && workouts.length > 0 && (
        <ul className="cards">
          {workouts.map((w) => (
            <li key={w._id} className="card card--row">
              <Link to={`/rutinas/${w._id}`} className="card__link">
                <h2 className="display-sm">{w.name}</h2>
                {w.description && <p className="body-sm muted">{w.description}</p>}
                <span className="status">{t(w.exercises.length === 1 ? 'routines.exercisesOne' : 'routines.exercisesMany', { n: w.exercises.length })}</span>
              </Link>
              <button
                type="button"
                className="button button--secondary button--small"
                onClick={() => setToDelete(w)}
                aria-label={t('routines.deleteAria', { name: w.name })}
              >
                {t('common.delete')}
              </button>
            </li>
          ))}
        </ul>
      )}

      <TemplatePicker open={pickingTemplate} onCopied={onTemplateCopied} onClose={() => setPickingTemplate(false)} />

      <ConfirmDialog
        open={toDelete !== null}
        title={t('routines.deleteTitle')}
        message={t('routines.deleteConfirm', { name: toDelete?.name ?? '' })}
        confirmLabel={t('common.delete')}
        busy={deleting}
        onConfirm={onConfirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
