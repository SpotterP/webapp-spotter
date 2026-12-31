import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useI18n } from '../i18n';
import { hasAnswered, setShareUsage, subscribeUsage } from '../usageConsent';

// Pregunta, una sola vez, si se quieren compartir los datos de uso.
// Si se cierra con Escape no se comparte nada, y se vuelve a preguntar al entrar otra vez.
export function UsageQuestion() {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const answered = useSyncExternalStore(subscribeUsage, hasAnswered);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  if (answered) return null;

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="usage-title">
      {/* El foco empieza en el título, para que ningún botón salga marcado */}
      <h2 id="usage-title" className="display-sm usage__title" tabIndex={-1}>
        {t('usage.title')}
      </h2>
      <p>{t('usage.what')}</p>
      <p>{t('usage.notShared')}</p>
      {/* Los dos botones son iguales a propósito: decir que no es tan fácil como decir que sí */}
      <div className="usage__actions">
        <button type="button" className="button button--secondary" onClick={() => setShareUsage(true)}>
          {t('usage.accept')}
        </button>
        <button type="button" className="button button--secondary" onClick={() => setShareUsage(false)}>
          {t('usage.reject')}
        </button>
      </div>
    </dialog>
  );
}
