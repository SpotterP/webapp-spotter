import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { AuthShell } from '../components/AuthShell';
import { SessionExerciseList } from '../components/SessionExerciseList';
import { useI18n } from '../i18n';
import type { SharedSession } from '../types';

type State = { kind: 'loading' } | { kind: 'ok'; session: SharedSession } | { kind: 'gone' } | { kind: 'error'; text: string };

// La página pública de un entrenamiento compartido (GET /shared/sessions/:token). No pide sesión: la abre
// quien recibe el enlace. Un enlace que no existe o que se dejó de compartir da 404 y se dice que ya no está.
export function SharedSessionPage() {
  const { token = '' } = useParams();
  const { t, formatDateTime } = useI18n();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    api
      .sharedSession(token)
      .then(({ session }) => !cancelled && setState({ kind: 'ok', session }))
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) setState({ kind: 'gone' });
        else if (e instanceof ApiError && e.status === 429) setState({ kind: 'error', text: t('shared.tooMany') });
        else setState({ kind: 'error', text: t('shared.error') });
      });
    return () => {
      cancelled = true;
    };
  }, [token, t]);

  if (state.kind === 'ok') {
    const { session } = state;
    return (
      <AuthShell
        title={t('shared.heading', { name: session.user.name })}
        intro={formatDateTime(session.startedAt)}
      >
        <SessionExerciseList exercises={session.exercises} />
      </AuthShell>
    );
  }
  if (state.kind === 'gone') {
    return (
      <AuthShell title={t('shared.gone')} intro={t('shared.goneHint')}>
        {null}
      </AuthShell>
    );
  }
  return (
    <AuthShell title={t('shared.title')} intro={state.kind === 'loading' ? t('common.loading') : ''}>
      {state.kind === 'error' && (
        <p className="notice notice--error" role="alert">
          {state.text}
        </p>
      )}
    </AuthShell>
  );
}
