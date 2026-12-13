import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { MAX_PHOTOS, photoProblem } from '../pages/sessionPhotos';
import type { PhotoVisibility, SessionPhoto } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

// La imagen de una foto. No tiene dirección pública: se descarga con la sesión y se pinta desde memoria
export function PhotoImage({ sessionId, photoId, alt, friendId }: { sessionId: string; photoId: string; alt: string; friendId?: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;
    const download = friendId ? api.friendPhotoImage(friendId, sessionId, photoId) : api.sessionPhotoImage(sessionId, photoId);
    download
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      })
      // Si no se puede descargar se queda el hueco; las opciones de la foto siguen funcionando
      .catch(() => {});
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [sessionId, photoId, friendId]);

  return url ? <img src={url} alt={alt} /> : <div className="photos__placeholder" />;
}

// Las fotos de un entrenamiento: añadir, elegir quién las ve y borrar
export function SessionPhotos({ sessionId, initial }: { sessionId: string; initial: SessionPhoto[] }) {
  const { t } = useI18n();
  const [photos, setPhotos] = useState(initial);
  // Quién verá la próxima foto que se añada. Por defecto, solo yo
  const [forFriends, setForFriends] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // Hace un cambio en la API y vuelve a pedir las fotos. Si falla, se enseña el motivo
  async function change(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      const { session } = await api.mySession(sessionId);
      setPhotos(session.photos ?? []);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.photos'));
    } finally {
      setBusy(false);
    }
  }

  function add() {
    if (photos.length >= MAX_PHOTOS) {
      setError(t('photos.max', { n: MAX_PHOTOS }));
      return;
    }
    input.current?.click();
  }

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Se vacía para que se pueda volver a elegir el mismo archivo
    event.target.value = '';
    if (!file) return;

    const problem = photoProblem(file);
    if (problem) {
      setError(t(problem === 'type' ? 'photos.badType' : 'photos.tooBig'));
      return;
    }
    void change(() => api.addSessionPhoto(sessionId, file, forFriends ? 'FRIENDS' : 'ONLY_ME'));
  }

  const visibilityLabel = (visibility: PhotoVisibility) =>
    t(visibility === 'FRIENDS' ? 'photos.friends' : 'photos.onlyMe');

  return (
    <section className="card photos" aria-labelledby="photos-title">
      <h2 id="photos-title" className="display-sm">
        {t('photos.title')}
      </h2>

      {photos.length > 0 && (
        <ul className="photos__list">
          {photos.map((photo) => (
            <li key={photo._id}>
              <PhotoImage sessionId={sessionId} photoId={photo._id} alt={t('photos.alt')} />
              <label className="body-sm">
                {t('photos.who')}
                <select
                  value={photo.visibility}
                  disabled={busy}
                  onChange={(event) =>
                    void change(() =>
                      api.setPhotoVisibility(sessionId, photo._id, event.target.value as PhotoVisibility),
                    )
                  }
                >
                  <option value="ONLY_ME">{visibilityLabel('ONLY_ME')}</option>
                  <option value="FRIENDS">{visibilityLabel('FRIENDS')}</option>
                </select>
              </label>
              <button type="button" className="link-button" disabled={busy} onClick={() => setToDelete(photo._id)}>
                {t('photos.delete')}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}

      <label className="body-sm">
        <input type="checkbox" checked={forFriends} onChange={(event) => setForFriends(event.target.checked)} />{' '}
        {t('photos.shareNew')}
      </label>
      <input ref={input} type="file" accept="image/jpeg,image/png" hidden onChange={onFile} />
      <button type="button" className="button button--secondary" disabled={busy} onClick={add}>
        {busy ? t('common.loading') : t('photos.add')}
      </button>

      <ConfirmDialog
        open={toDelete !== null}
        title={t('photos.deleteTitle')}
        message={t('photos.deleteMessage')}
        confirmLabel={t('photos.delete')}
        busy={busy}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete!;
          setToDelete(null);
          void change(() => api.deleteSessionPhoto(sessionId, id));
        }}
      />
    </section>
  );
}
