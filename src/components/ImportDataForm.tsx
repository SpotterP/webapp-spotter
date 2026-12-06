import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { parseImportFile } from '../pages/importData';

// Importar los datos desde el archivo spotter-mis-datos.json (POST /users/me/import).
// Un archivo que no es de Spotter se rechaza aquí; si la API lo rechaza (422) se muestra su motivo,
// y en ambos casos no se importa nada. Tras un fallo se puede volver a elegir el archivo.
export function ImportDataForm() {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Se vacía el input para que elegir el mismo archivo otra vez (reintento) dispare el evento
    event.target.value = '';
    if (!file) return;
    setDone(null);
    setError(null);

    const data = parseImportFile(await file.text());
    if (!data) {
      setError(t('profile.import.invalidFile'));
      return;
    }

    setBusy(true);
    try {
      const result = await api.importData(data);
      setDone(t('profile.import.done', { ...result }));
    } catch (e) {
      setError(e instanceof ApiError && e.status === 422 ? e.message : t('errors.importData'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card profile">
      <h2 className="display-sm">{t('profile.import.title')}</h2>
      <small className="caption muted">{t('profile.import.hint')}</small>
      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => void onFile(e)}
      />
      <button
        type="button"
        className="button button--secondary"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? t('profile.import.busy') : t('profile.import.button')}
      </button>
      {done && (
        <p className="notice notice--ok" role="status">
          {done}
        </p>
      )}
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
