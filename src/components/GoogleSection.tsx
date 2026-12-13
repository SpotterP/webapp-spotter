import { GOOGLE_CLIENT_ID } from '../config';
import { useI18n } from '../i18n';
import { GoogleButton } from './GoogleButton';

interface Props {
  onCredential: (idToken: string) => void;
  onLoadError: () => void;
}

// La línea "o" y el botón de Google, para el login y el registro. Sin client ID no se enseña nada.
export function GoogleSection(props: Props) {
  const { t } = useI18n();

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <div className="google-section">
      <p className="google-section__or body-sm muted">{t('login.or')}</p>
      <GoogleButton {...props} />
    </div>
  );
}
