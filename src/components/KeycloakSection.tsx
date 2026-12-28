import { KEYCLOAK_URL } from '../config';
import { useI18n } from '../i18n';

export function KeycloakSection({ disabled, onStart }: { disabled: boolean; onStart: () => void }) {
  const { t } = useI18n();

  if (!KEYCLOAK_URL) return null;
  return (
    <div className="keycloak-section">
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