import { useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { clearLoginNotice, readLoginNotice } from '../auth/loginNotice';
import { AuthShell } from '../components/AuthShell';
import { GoogleSection } from '../components/GoogleSection';
import { useI18n } from '../i18n';

interface LocationState {
  from?: string;
  registered?: boolean;
}

export function LoginPage() {
  const { login, googleLogin } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as LocationState;

  // Aviso pendiente (por ejemplo, tras cambiar la contraseña). Se lee al abrir y se borra enseguida:
  // se enseña solo una vez, y no vuelve si se recarga la página
  const [notice] = useState(readLoginNotice);
  useEffect(() => {
    clearLoginNotice();
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(state.from && state.from !== '/login' ? state.from : '/rutinas', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.login'));
      setBusy(false);
    }
  }

  // Marta ha elegido su cuenta de Google: se entra igual que con la contraseña
  async function onGoogle(idToken: string) {
    setError(null);
    setBusy(true);
    try {
      await googleLogin(idToken);
      navigate(state.from && state.from !== '/login' ? state.from : '/rutinas', { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.google'));
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('login.title')} intro={t('login.intro')}>
      {state.registered && (
        <p className="notice notice--ok" role="status">
          {t('login.registered')}
        </p>
      )}
      {notice === 'passwordChanged' && (
        <p className="notice notice--ok" role="status">
          {t('login.passwordChanged')}
        </p>
      )}
      {notice === 'accountDeleted' && (
        <p className="notice notice--ok" role="status">
          {t('login.accountDeleted')}
        </p>
      )}
      <form className="form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="email">{t('common.email')}</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">{t('common.password')}</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p className="notice notice--error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="button button--primary button--block" disabled={busy}>
          {busy ? t('login.busy') : t('login.submit')}
        </button>
      </form>
      <GoogleSection onCredential={onGoogle} onLoadError={() => setError(t('errors.googleScript'))} />
      <p className="auth__alt body-sm muted">
        <Link to="/olvide-contrasena">{t('login.forgot')}</Link>
      </p>
      <p className="auth__alt body-sm muted">
        {t('login.noAccount')} <Link to="/registro">{t('login.toRegister')}</Link>
      </p>
    </AuthShell>
  );
}
