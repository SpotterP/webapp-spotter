import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { LANGUAGES, useI18n } from '../i18n';
import type { ProgressPhoto } from '../types';
import { newestFirst, uploadProblem } from './progressPhotos';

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
      setPhotos((current) => [...(current ?? []), photo]);
    } catch (e) {
      setUploadError(e instanceof ApiError ? e.message : t('errors.progressPhotoUpload'));
    } finally {
      setBusy(false);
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
      {loadError && (
        <p className="notice notice--error" role="alert">
          {loadError}
        </p>
      )}
      {!loadError && !photos && <p className="muted">{t('common.loading')}</p>}

      {photos && photos.length === 0 && <p className="empty">{t('progressPhotos.empty')}</p>}
      {photos && photos.length > 0 && (
        <ul className="photos__list progress-photos">
          {newestFirst(photos).map((photo) => (
            <li key={photo._id}>
              <ProgressPhotoImage photoId={photo._id} alt={t('progressPhotos.alt', { date: formatDay(photo.date) })} />
              <span className="body-sm">{formatDay(photo.date)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
