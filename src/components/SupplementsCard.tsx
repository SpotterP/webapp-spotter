import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { validateSupplementInput } from '../pages/supplements';
import type { Supplement, SupplementInput } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

const emptyForm = (): SupplementInput => ({ name: '', dose: '', reminderTime: '', notes: '' });

// Tarjeta de suplementos en Perfil: ver la lista, añadir, editar y borrar con confirmación
export function SupplementsCard() {
  const { t } = useI18n();
  const [supplements, setSupplements] = useState<Supplement[] | null>(null);
  const [form, setForm] = useState<SupplementInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Supplement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api
        .mySupplements()
        .then((result) => {
          setSupplements(result.supplements);
          setLoadError(null);
        })
        .catch((e) => setLoadError(e instanceof ApiError ? e.message : t('errors.supplementsLoad'))),
    [t],
  );

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(item: Supplement) {
    setEditingId(item._id);
    setForm({ name: item.name, dose: item.dose ?? '', reminderTime: item.reminderTime ?? '', notes: item.notes ?? '' });
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm());
    setError(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const result = validateSupplementInput(form);
    if (!result.valid) {
      setError(t(result.errorKey));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editingId) await api.updateSupplement(editingId, result.value);
      else await api.createSupplement(result.value);
      resetForm();
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.supplementsSave'));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteSupplement(deleting._id);
      setDeleting(null);
      if (editingId === deleting._id) resetForm();
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.supplementsDelete'));
    } finally {
      setBusy(false);
    }
  }

  function change(field: keyof SupplementInput, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  return (
    <section className="card profile" aria-labelledby="supplements-title">
      <h2 id="supplements-title" className="display-sm">{t('supplements.title')}</h2>
      <form onSubmit={(event) => void save(event)} noValidate>
        <div className="field">
          <label htmlFor="supplement-name">{t('supplements.name')}</label>
          <input id="supplement-name" value={form.name} maxLength={200} onChange={(e) => change('name', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="supplement-dose">{t('supplements.dose')}</label>
          <input id="supplement-dose" value={form.dose} maxLength={200} onChange={(e) => change('dose', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="supplement-time">{t('supplements.reminderTime')}</label>
          <input id="supplement-time" type="time" value={form.reminderTime} onChange={(e) => change('reminderTime', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="supplement-notes">{t('supplements.notes')}</label>
          <textarea id="supplement-notes" value={form.notes} maxLength={500} onChange={(e) => change('notes', e.target.value)} />
        </div>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <button type="submit" className="button button--primary" disabled={busy}>{editingId ? t('supplements.save') : t('supplements.add')}</button>
        {editingId && <button type="button" className="button button--secondary" onClick={resetForm}>{t('common.cancel')}</button>}
      </form>

      {loadError && <p className="notice notice--error" role="alert">{loadError}</p>}
      {!loadError && !supplements && <p className="muted">{t('common.loading')}</p>}
      {supplements?.length === 0 && <p className="empty">{t('supplements.empty')}</p>}
      {supplements && supplements.length > 0 && (
        <ul className="measures__history">
          {supplements.map((item) => (
            <li key={item._id}>
              <span>
                <strong>{item.name}</strong>
                {item.dose && <span className="muted">{' · '}{item.dose}</span>}
                {item.reminderTime && <span className="muted">{' · '}{item.reminderTime}</span>}
                {item.notes && <span className="muted">{' · '}{item.notes}</span>}
              </span>
              <span>
                <button type="button" className="link-button" onClick={() => startEdit(item)}>{t('supplements.edit')}</button>{' '}
                <button type="button" className="link-button" onClick={() => setDeleting(item)}>{t('supplements.delete')}</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={deleting !== null} title={t('supplements.delete')} message={t('supplements.deleteConfirm', { name: deleting?.name ?? '' })} confirmLabel={t('supplements.delete')} busy={busy} onConfirm={() => void remove()} onCancel={() => setDeleting(null)} />
    </section>
  );
}
