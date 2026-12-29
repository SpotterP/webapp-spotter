import { useCallback, useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { connectGroupChat } from '../api/realtime';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useI18n } from '../i18n';
import type { Group, GroupMessage, GroupStats } from '../types';
import { barPercent } from './compareMath';

export function GroupPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { groupId = '' } = useParams();

  const [group, setGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [stats, setStats] = useState<GroupStats | null>(null);
  const [days, setDays] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [text, setText] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadGroup = useCallback(
    () =>
      api
        .group(groupId)
        .then((result) => setGroup(result.group))
        .catch((e) => setError(e instanceof ApiError ? e.message : t('groups.errorLoad'))),
    [groupId, t],
  );

  const loadMessages = useCallback(
    () =>
      api
        .groupMessages(groupId)
        .then((result) => setMessages(result.messages))
        .catch(() => {}),
    [groupId],
  );

  useEffect(() => {
    void loadGroup();
    void loadMessages();
  }, [loadGroup, loadMessages]);

  const loadStats = useCallback(
    () =>
      api
        .groupStats(groupId, days)
        .then((result) => setStats(result.stats))
        .catch(() => setStats(null)),
    [groupId, days],
  );

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  // chat en tiempo real. El mensaje que envio yo llega dos veces (respuesta del POST y socket),
  // por eso solo se añade al final si su _id no estaba ya
  useEffect(() => {
    return connectGroupChat((message) => {
      if (message.group !== groupId) return;
      setMessages((old) => (old.some((m) => m._id === message._id) ? old : [...old, message]));
    });
  }, [groupId]);

  const isOwner = group !== null && user !== null && group.owner._id === user._id;

  async function onInvite(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = username.trim().replace(/^@/, '');
    if (!clean) return;
    setInviteError(null);
    try {
      await api.inviteToGroup(groupId, clean);
      setUsername('');
      await loadGroup();
    } catch (e) {
      // Los errores que conocemos se traducen; el resto se enseña tal cual llega de la API
      if (e instanceof ApiError && e.status === 404)
        setInviteError(t('friends.notFound', { username: clean }));
      else if (e instanceof ApiError && e.status === 409)
        setInviteError(t('groups.alreadyInvited'));
      else if (e instanceof ApiError && e.status === 422) setInviteError(t('groups.inviteSelf'));
      else setInviteError(e instanceof ApiError ? e.message : t('groups.errorInvite'));
    }
  }

  async function onSend(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) return;
    try {
      const result = await api.sendGroupMessage(groupId, text.trim());
      setText('');
      setMessages((old) =>
        old.some((m) => m._id === result.message._id) ? old : [...old, result.message],
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('groups.errorSend'));
    }
  }

  async function onRemove(memberId: string) {
    try {
      await api.removeGroupMember(groupId, memberId);
      await loadGroup();
      await loadStats();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('groups.errorLoad'));
    }
  }

  async function onDelete() {
    try {
      await api.deleteGroup(groupId);
      navigate('/grupos');
    } catch (e) {
      setConfirmDelete(false);
      setError(e instanceof ApiError ? e.message : t('groups.errorLoad'));
    }
  }

  // la barra mas larga de cada grafica ocupa todo el ancho
  const maxMuscle = stats ? Math.max(0, ...stats.muscles.map((m) => m.volume)) : 0;
  const maxMember = stats ? Math.max(0, ...stats.members.map((m) => m.volume)) : 0;

  return (
    <>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !group && <p className="muted">{t('common.loading')}</p>}

      {group && (
        <>
          <h1 className="display-lg">{group.name}</h1>
          <p className="muted">
            {t('groups.by', { name: group.owner.name })}
            {group.date &&
              ` · ${new Date(group.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}`}
          </p>

          {group.workout && (
            <section className="card">
              <h2 className="display-sm">
                {t('groups.workoutTitle', { name: group.workout.name })}
              </h2>
              <ul>
                {group.workout.exercises.map((item, index) => (
                  <li key={index}>
                    {item.exercise ? item.exercise.name : t('edit.missingName')} · {item.sets} ×{' '}
                    {item.reps}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <h2 className="display-sm section-title">{t('groups.membersTitle')}</h2>
          <ul className="cards meals__list">
            {group.members.map((member) => (
              <li key={member._id} className="card card--row">
                <span>
                  {member.name}
                  {member.username && <span className="muted"> @{member.username}</span>}
                </span>
                {isOwner && member._id !== group.owner._id && (
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={() => void onRemove(member._id)}
                  >
                    {t('common.remove')}
                  </button>
                )}
              </li>
            ))}
            {group.invited.map((person) => (
              <li key={person._id} className="card card--row">
                <span>
                  {person.name}
                  {person.username && <span className="muted"> @{person.username}</span>}
                </span>
                <span className="status">{t('friends.pending')}</span>
              </li>
            ))}
          </ul>

          {isOwner && (
            <form className="card profile" onSubmit={onInvite} noValidate>
              <div className="field">
                <label htmlFor="group-invite">{t('groups.invite')}</label>
                <input
                  id="group-invite"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  placeholder={t('groups.usernamePlaceholder')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              {inviteError && (
                <p className="notice notice--error" role="alert">
                  {inviteError}
                </p>
              )}
              <button type="submit" className="button button--primary">
                {t('groups.inviteButton')}
              </button>
            </form>
          )}

          <h2 className="display-sm section-title">{t('groups.chat')}</h2>
          <div className="card group-chat">
            {messages.length === 0 && <p className="muted">{t('groups.noMessages')}</p>}
            <ul className="group-chat__list">
              {messages.map((message) => (
                <li key={message._id}>
                  <strong>{message.author.name}</strong>{' '}
                  <span className="muted body-sm">
                    {new Date(message.createdAt).toLocaleTimeString([], { timeStyle: 'short' })}
                  </span>
                  <p>{message.text}</p>
                </li>
              ))}
            </ul>
            <form className="group-chat__form" onSubmit={onSend}>
              <div className="field group-chat__field">
                <input
                  type="text"
                  maxLength={500}
                  aria-label={t('groups.write')}
                  placeholder={t('groups.write')}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
              <button type="submit" className="button button--primary button--small">
                {t('groups.send')}
              </button>
            </form>
          </div>

          <h2 className="display-sm section-title">{t('groups.stats')}</h2>
          <div className="segmented" role="group" aria-label={t('compare.period')}>
            <button
              type="button"
              className={`button button--secondary button--small${days === 7 ? ' is-active' : ''}`}
              onClick={() => setDays(7)}
            >
              {t('compare.week')}
            </button>
            <button
              type="button"
              className={`button button--secondary button--small${days === 30 ? ' is-active' : ''}`}
              onClick={() => setDays(30)}
            >
              {t('compare.month')}
            </button>
          </div>

          {stats && (
            <section className="compare">
              <h3>{t('groups.byMuscle')}</h3>
              <ul className="compare__list">
                {stats.muscles.map((muscle) => (
                  <li key={muscle.category} className="compare__row">
                    <span className="compare__name">{t(`category.${muscle.category}`)}</span>
                    <div className="compare__line">
                      <div className="compare__track">
                        <div
                          className="compare__bar compare__bar--me"
                          style={{ width: `${barPercent(muscle.volume, maxMuscle)}%` }}
                        />
                      </div>
                      <span className="body-sm">
                        {t('compare.kg', { n: Math.round(muscle.volume) })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <h3>{t('groups.byMember')}</h3>
              <ul className="compare__list">
                {stats.members.map((member) => (
                  <li key={member._id} className="compare__row">
                    <span className="compare__name">{member.name}</span>
                    <div className="compare__line">
                      <div className="compare__track">
                        <div
                          className="compare__bar compare__bar--friend"
                          style={{ width: `${barPercent(member.volume, maxMember)}%` }}
                        />
                      </div>
                      <span className="body-sm">
                        {t('compare.kg', { n: Math.round(member.volume) })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="body-sm muted">{t('compare.unit')}</p>
            </section>
          )}

          {isOwner && (
            <p>
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setConfirmDelete(true)}
              >
                {t('groups.delete')}
              </button>
            </p>
          )}
        </>
      )}

      <p>
        <Link to="/grupos">{t('groups.back')}</Link>
      </p>

      <ConfirmDialog
        open={confirmDelete}
        title={t('groups.delete')}
        message={t('groups.deleteConfirm')}
        confirmLabel={t('common.delete')}
        onConfirm={() => void onDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
