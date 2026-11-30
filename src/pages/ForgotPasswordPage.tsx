import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { AuthShell } from '../components/AuthShell';
import { useI18n } from '../i18n';
import { validateForgotForm } from './recoveryValidation';

// Pantalla para pedir el correo de recuperar la contraseña (POST /auth/forgot-password).
// La API responde igual exista el email o no, así que aquí también se dice lo mismo: no se
// revela qué emails están registrados.
export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const validation = validateForgotForm(email);
    if (!validation.valid) {
      setError(t(validation.errorKey ?? 'errors.generic'));
      return;
    }

    setBusy(true);
    try {
      await api.forgotPassword({ email: email.trim() });
      setSent(true);
    } catch (e) {
      // Por ejemplo, demasiados intentos (429) o sin conexión
      setError(e instanceof ApiError ? e.message : t('errors.forgot'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('forgot.title')} intro={t('forgot.intro')}>
      {sent ? (
        <p className="notice notice--ok" role="status">
          {t('forgot.sent')}
        </p>
      ) : (
        <form className="form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="forgot-email">{t('common.email')}</label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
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
            {busy ? t('forgot.busy') : t('forgot.submit')}
          </button>
        </form>
      )}
      <p className="auth__alt body-sm muted">
        <Link to="/login">{t('forgot.back')}</Link>
      </p>
    </AuthShell>
  );
}
