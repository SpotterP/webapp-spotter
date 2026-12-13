import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { setLoginNotice } from '../auth/loginNotice';
import { AuthShell } from '../components/AuthShell';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { useI18n } from '../i18n';
import { validateResetForm } from './recoveryValidation';

// Pantalla a la que lleva el enlace del correo (/restablecer?token=...): elegir la contraseña nueva
// (POST /auth/reset-password). Si el token no vale, ya se usó o ha caducado, se dice y se ofrece
// pedir otro enlace. Al terminar se va al login con el aviso de contraseña cambiada.
export function ResetPasswordPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const token = useSearchParams()[0].get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  // true cuando la API dice que el enlace no vale: entonces solo queda pedir otro
  const [invalidLink, setInvalidLink] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const validation = validateResetForm({ password, confirm });
    if (!validation.valid) {
      setError(t(validation.errorKey ?? 'errors.generic'));
      return;
    }

    setBusy(true);
    try {
      await api.resetPassword({ token, newPassword: password });
      setLoginNotice('passwordChanged');
      navigate('/login', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setInvalidLink(true);
      else setError(e instanceof ApiError ? e.message : t('errors.reset'));
      setBusy(false);
    }
  }

  // Sin token en la dirección (o con el enlace ya rechazado) no hay nada que rellenar
  if (!token || invalidLink) {
    return (
      <AuthShell title={t('reset.title')} intro={t('reset.invalidIntro')}>
        <p className="notice notice--error" role="alert">
          {t('reset.invalid')}
        </p>
        <p className="auth__alt body-sm muted">
          <Link to="/olvide-contrasena">{t('reset.askAgain')}</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('reset.title')} intro={t('reset.intro')}>
      <form className="form" onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="reset-password">{t('profile.password.new')}</label>
          <input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
          />
          <PasswordStrengthMeter password={password} />
        </div>
        <div className="field">
          <label htmlFor="reset-confirm">{t('profile.password.confirm')}</label>
          <input
            id="reset-confirm"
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
        <button type="submit" className="button button--primary button--block" disabled={busy}>
          {busy ? t('reset.busy') : t('reset.submit')}
        </button>
      </form>
    </AuthShell>
  );
}
