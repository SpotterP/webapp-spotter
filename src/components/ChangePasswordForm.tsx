import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { validatePasswordChange } from '../pages/profileValidation';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface ChangePasswordFormProps {
  // Se llama cuando la contraseña ya se ha cambiado. El servidor ha cerrado todas las sesiones
  onChanged: () => void;
}

// Formulario para cambiar la contraseña (PUT /users/me/password).
// Si la actual no es correcta, la API responde 400 y el motivo sale junto a su campo: no es un 401,
// así que la sesión no se cierra por escribirla mal.
export function ChangePasswordForm({ onChanged }: ChangePasswordFormProps) {
  const { t } = useI18n();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [currentError, setCurrentError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setCurrentError(null);
    setError(null);

    const validation = validatePasswordChange({ current, next, confirm });
    if (!validation.valid) {
      const message = t(validation.errorKey ?? 'errors.generic');
      if (validation.field === 'current') setCurrentError(message);
      else setError(message);
      return;
    }

    setBusy(true);
    try {
      await api.changePassword({ currentPassword: current, newPassword: next });
      onChanged();
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setCurrentError(e.message);
      else setError(e instanceof ApiError ? e.message : t('errors.changePassword'));
      setBusy(false);
    }
  }

  return (
    <form className="card profile" onSubmit={onSubmit} noValidate>
      <h2 className="display-sm">{t('profile.password.title')}</h2>
      <div className="field">
        <label htmlFor="current-password">{t('profile.password.current')}</label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(currentError)}
          aria-describedby={currentError ? 'current-password-error' : undefined}
          value={current}
          onChange={(e) => {
            setCurrent(e.target.value);
            if (currentError) setCurrentError(null);
          }}
        />
        {currentError && (
          <p id="current-password-error" className="notice notice--error" role="alert">
            {currentError}
          </p>
        )}
      </div>
      <div className="field">
        <label htmlFor="new-password">{t('profile.password.new')}</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
            if (error) setError(null);
          }}
        />
        <PasswordStrengthMeter password={next} />
      </div>
      <div className="field">
        <label htmlFor="confirm-new-password">{t('profile.password.confirm')}</label>
        <input
          id="confirm-new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            if (error) setError(null);
          }}
        />
      </div>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      <small className="caption muted">{t('profile.password.hint')}</small>
      <button type="submit" className="button button--primary" disabled={busy}>
        {busy ? t('profile.password.busy') : t('profile.password.submit')}
      </button>
    </form>
  );
}
