import { useState } from 'react';
import { api } from '../api/client';
import { useI18n } from '../i18n';

type Format = 'json' | 'csv';

// Descargar todos los datos (GET /users/me/export). El JSON lleva todo y se puede volver a importar;
// el CSV lleva los entrenamientos, una fila por serie, para abrirlo en una hoja de cálculo.
export function ExportDataForm() {
  const { t } = useI18n();
  const [format, setFormat] = useState<Format>('json');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDownload() {
    setBusy(true);
    setError(null);
    try {
      const file = await api.exportData(format);
      // El navegador descarga el archivo a través de un enlace temporal
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = `spotter-mis-datos.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t('errors.exportData'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card profile">
      <h2 className="display-sm">{t('profile.export.title')}</h2>
      <small className="caption muted">{t('profile.export.hint')}</small>
      <div className="field">
        <label htmlFor="export-format">{t('profile.export.format')}</label>
        <select
          id="export-format"
          value={format}
          disabled={busy}
          onChange={(e) => setFormat(e.target.value as Format)}
        >
          <option value="json">{t('profile.export.json')}</option>
          <option value="csv">{t('profile.export.csv')}</option>
        </select>
      </div>
      <button
        type="button"
        className="button button--secondary"
        disabled={busy}
        onClick={() => void onDownload()}
      >
        {busy ? t('profile.export.busy') : t('profile.export.button')}
      </button>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
