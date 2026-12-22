import { GOOGLE_CLIENT_ID, KEYCLOAK_URL } from '../config';
import { useI18n } from '../i18n';

export function KeycloakSection({ disabled, onStart }: { disabled: boolean; onStart: () => void }) {
  const { t } = useI18n();

  if (!KEYCLOAK_URL) return null;
  return (
    <div className="google-section">
      {/* La "o" ya la pone el botón de Google si está */}
      {!GOOGLE_CLIENT_ID && <p className="google-section__or body-sm muted">{t('login.or')}</p>}
      <button
        type="button"
        className="button button--secondary button--block"
        disabled={disabled}
        onClick={onStart}
      >
        {t('login.keycloak')}
      </button>
    </div>
  );
}
