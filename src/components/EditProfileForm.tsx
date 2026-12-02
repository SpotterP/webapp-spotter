import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { parseWeight, validateProfileForm } from '../pages/profileValidation';
import type { User } from '../types';

interface EditProfileFormProps {
  user: User;
  onSaved: (user: User) => void;
}

// Formulario para editar el nombre, el email y el peso (PUT /users/me).
// El botón se desactiva mientras no haya cambios. Si el email ya lo usa otra persona, la API
// responde 409 y el mensaje sale aquí; el perfil se queda como estaba.
export function EditProfileForm({ user, onSaved }: EditProfileFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [weight, setWeight] = useState(user.weightKg === undefined ? '' : String(user.weightKg));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // El peso vacío no se envía (la API no deja quitarlo), así que cuenta como sin cambios
  const newWeight = parseWeight(weight);
  const weightChanged = newWeight !== null && newWeight !== user.weightKg;
  const unchanged = name.trim() === user.name && email.trim() === user.email && !weightChanged;

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    const validation = validateProfileForm({ name, email, weight });
    if (!validation.valid) {
      setError(t(validation.errorKey ?? 'errors.generic'));
      return;
    }

    setBusy(true);
    try {
      const { user: updated } = await api.updateMe({
        name: name.trim(),
        email: email.trim(),
        ...(weightChanged ? { weightKg: newWeight } : {}),
      });
      setName(updated.name);
      setEmail(updated.email);
      setWeight(updated.weightKg === undefined ? '' : String(updated.weightKg));
      onSaved(updated);
      setSaved(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.saveProfile'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card profile" onSubmit={onSubmit} noValidate>
      <h2 className="display-sm">{t('profile.edit.title')}</h2>
      <div className="field">
        <label htmlFor="profile-name">{t('common.name')}</label>
        <input
          id="profile-name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="profile-email">{t('common.email')}</label>
        <input
          id="profile-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="profile-weight">{t('profile.weight')}</label>
        <input
          id="profile-weight"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={weight}
          onChange={(e) => {
            setWeight(e.target.value);
            setSaved(false);
          }}
        />
        <p className="body-sm muted">{t('profile.weightHint')}</p>
      </div>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="notice notice--ok" role="status">
          {t('profile.edit.saved')}
        </p>
      )}
      <button type="submit" className="button button--primary" disabled={busy || unchanged}>
        {busy ? t('profile.edit.saving') : t('profile.edit.save')}
      </button>
    </form>
  );
}
