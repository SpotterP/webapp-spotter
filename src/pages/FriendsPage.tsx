import { useCallback, useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useI18n } from '../i18n';
import type { Friend, FriendRequest, FriendsData } from '../types';
import { cleanUsername, hasNoFriends } from './friends';

// Amigos: Marta añade a una amiga por su nombre de usuario, acepta las solicitudes que le llegan y ve quién es su amiga.
export function FriendsPage() {
  const { t } = useI18n();
  const [data, setData] = useState<FriendsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // El formulario para añadir
  const [username, setUsername] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // La amiga que se va a quitar (mientras no confirme, sigue en la lista)
  const [toRemove, setToRemove] = useState<Friend | null>(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(
    () =>
      api
        .myFriends()
        .then((result) => {
          setData(result);
          setError(null);
        })
        .catch((e) => setError(e instanceof ApiError ? e.message : t('errors.loadFriends'))),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function onAdd(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = cleanUsername(username);
    if (!clean) return;
    setFormError(null);
    setBusy(true);
    try {
      await api.sendFriendRequest(clean);
      setUsername('');
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setFormError(t('friends.notFound', { username: clean }));
      else setFormError(e instanceof ApiError ? e.message : t('errors.sendFriend'));
    } finally {
      setBusy(false);
    }
  }

  async function onAccept(request: FriendRequest) {
    try {
      await api.acceptFriendRequest(request._id);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.acceptFriend'));
    }
  }

  // Cancela una solicitud que envié o rechaza una que recibí: es la misma llamada
  async function onDeleteRequest(request: FriendRequest, errorKey: 'errors.cancelFriend' | 'errors.rejectFriend') {
    try {
      await api.deleteFriendRequest(request._id);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t(errorKey));
    }
  }

  async function onConfirmRemove() {
    if (!toRemove) return;
    setRemoving(true);
    try {
      await api.removeFriend(toRemove._id);
      setToRemove(null);
      await load();
    } catch (e) {
      setToRemove(null);
      setError(e instanceof ApiError ? e.message : t('errors.removeFriend'));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <>
      <h1 className="display-lg">{t('friends.title')}</h1>
      <p className="muted">{t('friends.intro')}</p>

      <h2 className="display-sm section-title">{t('friends.addTitle')}</h2>
      <form className="card profile" onSubmit={onAdd} noValidate>
        <div className="field">
          <label htmlFor="friends-username">{t('friends.username')}</label>
          <input
            id="friends-username"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            placeholder="@usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        {formError && (
          <p className="notice notice--error" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" className="button button--primary" disabled={busy}>
          {busy ? t('friends.adding') : t('friends.add')}
        </button>
      </form>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!error && !data && <p className="muted">{t('common.loading')}</p>}

      {/* Sin amigos ni solicitudes, un mensaje en vez de las listas vacías */}
      {data && hasNoFriends(data) && <p className="empty">{t('friends.empty')}</p>}

      {data && data.requests.length > 0 && (
        <section aria-labelledby="friends-requests">
          <h2 id="friends-requests" className="display-sm section-title">
            {t('friends.requests')}
          </h2>
          <ul className="cards meals__list">
            {data.requests.map((request) => (
              <li key={request._id} className="card card--row">
                <span>
                  {request.user.name}
                  {request.user.username && <span className="muted"> @{request.user.username}</span>}
                </span>
                <button type="button" className="button button--secondary button--small" onClick={() => void onDeleteRequest(request, 'errors.rejectFriend')}>
                  {t('friends.reject')}
                </button>
                <button type="button" className="button button--secondary button--small" onClick={() => void onAccept(request)}>
                  {t('friends.accept')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.sent.length > 0 && (
        <section aria-labelledby="friends-sent">
          <h2 id="friends-sent" className="display-sm section-title">
            {t('friends.sent')}
          </h2>
          <ul className="cards meals__list">
            {data.sent.map((request) => (
              <li key={request._id} className="card card--row">
                <span>
                  {request.user.name}
                  {request.user.username && <span className="muted"> @{request.user.username}</span>}
                </span>
                <span />
                <span className="status">{t('friends.pending')}</span>
                <button type="button" className="button button--secondary button--small" onClick={() => void onDeleteRequest(request, 'errors.cancelFriend')}>
                  {t('friends.cancel')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.friends.length > 0 && (
        <section aria-labelledby="friends-list">
          <h2 id="friends-list" className="display-sm section-title">
            {t('friends.list')}
          </h2>
          <ul className="cards meals__list">
            {data.friends.map((friend) => (
              <li key={friend._id} className="card card--row">
                {/* El nombre abre su perfil, con sus entrenos */}
                <Link to={`/amigos/${friend._id}`} state={{ friend }}>
                  {friend.name}
                  {friend.username && <span className="muted"> @{friend.username}</span>}
                </Link>
                {/* Comparar los músculos con ella, o quitarla de las amigas */}
                <Link className="button button--secondary button--small" to={`/amigos/${friend._id}/comparar`}>
                  {t('compare.button')}
                </Link>
                <button type="button" className="button button--secondary button--small" onClick={() => setToRemove(friend)}>
                  {t('friends.remove')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={toRemove !== null}
        title={t('friends.removeTitle')}
        message={t('friends.removeConfirm', { name: toRemove?.name ?? '' })}
        confirmLabel={t('friends.remove')}
        busy={removing}
        onConfirm={() => void onConfirmRemove()}
        onCancel={() => setToRemove(null)}
      />
    </>
  );
}
