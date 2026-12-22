import { useCallback, useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { connectGroupInvitations } from '../api/realtime';
import { useI18n } from '../i18n';
import type { Group, GroupsData, Workout } from '../types';

export function GroupsPage() {
  const { t } = useI18n();
  const [data, setData] = useState<GroupsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);

  // Mis rutinas, para elegir la del grupo (opcional)
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [workoutId, setWorkoutId] = useState('');

  const load = useCallback(
    () =>
      api
        .myGroups()
        .then((result) => {
          setData(result);
          setError(null);
        })
        .catch((e) => setError(e instanceof ApiError ? e.message : t('groups.errorLoad'))),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Las rutinas solo hacen falta para el desplegable: si fallan, el desplegable sale vacio
  useEffect(() => {
    api
      .myWorkouts()
      .then((result) => setWorkouts(result.workouts))
      .catch(() => setWorkouts([]));
  }, []);

  // Si me invitan a un grupo mientras estoy en esta pantalla, la lista se refresca sola
  useEffect(() => {
    return connectGroupInvitations(() => void load());
  }, [load]);

  async function onCreate(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      // la fecha es opcional, si no se pone nose envia
      await api.createGroup(
        name.trim(),
        date ? new Date(date).toISOString() : undefined,
        workoutId || undefined,
      );
      setName('');
      setDate('');
      setWorkoutId('');
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('groups.errorCreate'));
    } finally {
      setBusy(false);
    }
  }

  async function onAccept(group: Group) {
    try {
      await api.acceptGroup(group._id);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('groups.errorLoad'));
    }
  }

  async function onReject(group: Group) {
    try {
      await api.rejectGroup(group._id);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('groups.errorLoad'));
    }
  }

  return (
    <>
      <h1 className="display-lg">{t('groups.title')}</h1>
      <p className="muted">{t('groups.intro')}</p>

      <h2 className="display-sm section-title">{t('groups.createTitle')}</h2>
      <form className="card profile" onSubmit={onCreate} noValidate>
        <div className="field">
          <label htmlFor="group-name">{t('groups.name')}</label>
          <input
            id="group-name"
            type="text"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="group-date">{t('groups.date')}</label>
          <input
            id="group-date"
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        {/* Si no tiene rutinas no hace falta el desplegable */}
        {workouts.length > 0 && (
          <div className="field">
            <label htmlFor="group-workout">{t('groups.workout')}</label>
            <select
              id="group-workout"
              value={workoutId}
              onChange={(e) => setWorkoutId(e.target.value)}
            >
              <option value="">{t('groups.noWorkout')}</option>
              {workouts.map((workout) => (
                <option key={workout._id} value={workout._id}>
                  {workout.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <button type="submit" className="button button--primary" disabled={busy}>
          {t('groups.create')}
        </button>
      </form>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !data && <p className="muted">{t('common.loading')}</p>}

      {data && data.invitations.length > 0 && (
        <section aria-labelledby="groups-invitations">
          <h2 id="groups-invitations" className="display-sm section-title">
            {t('groups.invitations')}
          </h2>
          <ul className="cards meals__list">
            {data.invitations.map((group) => (
              <li key={group._id} className="card card--row">
                <span>
                  {group.name}
                  <span className="muted"> {t('groups.by', { name: group.owner.name })}</span>
                </span>
                <button
                  type="button"
                  className="button button--secondary button--small"
                  onClick={() => void onReject(group)}
                >
                  {t('friends.reject')}
                </button>
                <button
                  type="button"
                  className="button button--secondary button--small"
                  onClick={() => void onAccept(group)}
                >
                  {t('friends.accept')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.groups.length === 0 && <p className="empty">{t('groups.empty')}</p>}

      {data && data.groups.length > 0 && (
        <section aria-labelledby="groups-list">
          <h2 id="groups-list" className="display-sm section-title">
            {t('groups.list')}
          </h2>
          <ul className="cards meals__list">
            {data.groups.map((group) => (
              <li key={group._id} className="card card--row">
                <Link to={`/grupos/${group._id}`}>{group.name}</Link>
                <span className="muted">
                  {group.date
                    ? new Date(group.date).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                    : ''}
                </span>
                <span className="muted">
                  {group.members.length === 1
                    ? t('groups.oneMember')
                    : t('groups.members', { n: group.members.length })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
