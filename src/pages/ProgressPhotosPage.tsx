import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { ProgressPhoto } from '../types';
import {
  comparePair,
  newestFirst,
  pruneSelection,
  toggleSelection,
  uploadProblem,
  withoutPhoto,
} from './progressPhotos';

// La imagen de una foto de progreso. No tiene dirección pública: se descarga con la sesión y se pinta desde memoria
function ProgressPhotoImage({ photoId, alt }: { photoId: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let created: string | null = null;
    api
      .progressPhotoImage(photoId)
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      })
      // Si no se puede descargar se queda el hueco
      .catch(() => {});
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [photoId]);

  return url ? <img src={url} alt={alt} /> : <div className="photos__placeholder" />;
}

// Mis fotos de progreso: de la más reciente a la más antigua, y subir una nueva desde la galería
export function ProgressPhotosPage() {
  const { t, lang } = useI18n();
  // null mientras carga o si la carga falló; así el mensaje de "ninguna foto" solo sale tras cargar bien
  const [photos, setPhotos] = useState<ProgressPhoto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Ids elegidos para comparar y si se está viendo la comparación
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listProgressPhotos()
      .then(({ photos }) => {
        if (!cancelled) setPhotos(photos);
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e instanceof ApiError ? e.message : t('errors.progressPhotos'));
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  // El día de la foto es AAAA-MM-DD en UTC: se pinta en UTC para que no se mueva de día
  const formatDay = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(LANGUAGES[lang].locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });

  async function upload(file: File) {
    setBusy(true);
    setUploadError(null);
    try {
      const { photo } = await api.addProgressPhoto(file);
      if (photos) {
        setPhotos((current) => [...(current ?? []), photo]);
      } else {
        // La lista no llegó a cargar: se vuelve a pedir entera, para no enseñar una lista con solo la foto nueva
        try {
          const { photos: all } = await api.listProgressPhotos();
          setPhotos(all);
          setLoadError(null);
        } catch {
          // Se queda el error de carga; la foto ya está subida y saldrá al recargar
        }
      }
    } catch (e) {
      setUploadError(e instanceof ApiError ? e.message : t('errors.progressPhotoUpload'));
    } finally {
      setBusy(false);
    }
  }

  // La foto sale de la lista solo cuando la API confirma el borrado; si falla se queda y se enseña el motivo
  async function remove(id: string) {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteProgressPhoto(id);
      const rest = photos ? withoutPhoto(photos, id) : null;
      setPhotos(rest);
      // Una foto borrada sale también de la selección, y con menos de dos fotos no queda ninguna elegida
      setSelected((current) => (rest ? pruneSelection(current, rest) : []));
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : t('errors.progressPhotoDelete'));
    } finally {
      setDeleting(false);
    }
  }

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Se vacía para que se pueda volver a elegir el mismo archivo
    event.target.value = '';
    if (!file) return;

    const problem = uploadProblem(file);
    if (problem) {
      setUploadError(t(problem === 'type' ? 'photos.badType' : 'photos.tooBig'));
      return;
    }
    void upload(file);
  }

  const pair = photos && comparing ? comparePair(photos, selected) : null;

  if (pair) {
    return (
      <>
        <h1 className="display-lg">{t('progressPhotos.compareTitle')}</h1>
        <p>
          <button type="button" className="link-button" onClick={() => setComparing(false)}>
            ← {t('progressPhotos.back')}
          </button>
        </p>
        {/* De la más antigua (izquierda) a la más reciente (derecha); en pantallas estrechas se apilan */}
        <div className="photo-compare">
          {pair.map((photo) => (
            <figure key={photo._id}>
              <ProgressPhotoImage photoId={photo._id} alt={t('progressPhotos.alt', { date: formatDay(photo.date) })} />
              <figcaption className="body-sm">{formatDay(photo.date)}</figcaption>
            </figure>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="display-lg">{t('progressPhotos.title')}</h1>
      <p>
        <Link to="/progreso">← {t('progress.title')}</Link>
      </p>

      <input ref={input} type="file" accept="image/jpeg,image/png" hidden onChange={onFile} />
      <button type="button" className="button" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? t('common.loading') : t('progressPhotos.add')}
      </button>

      {uploadError && (
        <p className="notice notice--error" role="alert">
          {uploadError}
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
      {!loadError && !photos && <p className="muted">{t('common.loading')}</p>}

      {photos && photos.length > 1 && (
        <div className="photo-compare__bar">
          <span className="body-sm">{t('progressPhotos.pick', { n: selected.length })}</span>
          <button type="button" className="button" disabled={selected.length !== 2} onClick={() => setComparing(true)}>
            {t('progressPhotos.compare')}
          </button>
        </div>
      )}

      {photos && photos.length === 0 && <p className="empty">{t('progressPhotos.empty')}</p>}
      {photos && photos.length > 0 && (
        <ul className="photos__list progress-photos">
          {newestFirst(photos).map((photo) => (
            <li key={photo._id}>
              <ProgressPhotoImage photoId={photo._id} alt={t('progressPhotos.alt', { date: formatDay(photo.date) })} />
              <span className="body-sm">{formatDay(photo.date)}</span>
              {photos.length > 1 && (
                <label className="body-sm">
                  <input
                    type="checkbox"
                    checked={selected.includes(photo._id)}
                    // Con dos elegidas, las demás se deshabilitan (ver toggleSelection)
                    disabled={!selected.includes(photo._id) && selected.length >= 2}
                    onChange={() => setSelected((current) => toggleSelection(current, photo._id))}
                  />{' '}
                  {t('progressPhotos.select')}
                </label>
              )}
              <button type="button" className="link-button" disabled={deleting} onClick={() => setToDelete(photo._id)}>
                {t('photos.delete')}
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={t('photos.deleteTitle')}
        message={t('photos.deleteMessage')}
        confirmLabel={t('photos.delete')}
        busy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          const id = toDelete!;
          setToDelete(null);
          void remove(id);
        }}
      />
    </>
  );
}
