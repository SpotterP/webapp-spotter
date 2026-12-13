import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';

interface DeleteAccountFormProps {
  // Se llama cuando la cuenta ya está borrada. El servidor ha cerrado todas las sesiones
  onDeleted: () => void;
}

// Borrar la cuenta (DELETE /users/me). Primero hay que pulsar el botón y después escribir la contraseña.
// Con la contraseña equivocada la API responde 400 y no borra nada; el 409 es el único administrador.
// Ninguno es un 401, así que la sesión no se cierra por escribirla mal.
export function DeleteAccountForm({ onDeleted }: DeleteAccountFormProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function close() {
    setOpen(false);
    setPassword('');
    setPasswordError(null);
    setError(null);
  }

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setError(null);

    if (!password) {
      setPasswordError(t('profile.deleteAccount.passwordRequired'));
      return;
    }

    setBusy(true);
    try {
      await api.deleteAccount(password);
      onDeleted();
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setPasswordError(e.message);
      else setError(e instanceof ApiError && e.status === 409 ? e.message : t('errors.deleteAccount'));
      setBusy(false);
    }
  }

  return (
    <form className="card profile" onSubmit={onSubmit} noValidate>
      <h2 className="display-sm">{t('profile.deleteAccount.title')}</h2>
      <small className="caption muted">{t('profile.deleteAccount.hint')}</small>

      {!open && (
        <button type="button" className="button button--danger" onClick={() => setOpen(true)}>
          {t('profile.deleteAccount.button')}
        </button>
      )}

      {open && (
        <>
          <div className="field">
            <label htmlFor="delete-account-password">{t('profile.deleteAccount.password')}</label>
            <input
              id="delete-account-password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'delete-account-password-error' : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
            />
            {passwordError && (
              <p id="delete-account-password-error" className="notice notice--error" role="alert">
                {passwordError}
              </p>
            )}
          </div>
          {error && (
            <p className="notice notice--error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="button button--danger" disabled={busy}>
            {busy ? t('profile.deleteAccount.busy') : t('profile.deleteAccount.confirm')}
          </button>
          <button type="button" className="button button--secondary" disabled={busy} onClick={close}>
            {t('common.cancel')}
          </button>
        </>
      )}
    </form>
  );
}
