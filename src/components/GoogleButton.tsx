import { useEffect, useRef } from 'react';
import { loadGoogle } from '../auth/google';
import { GOOGLE_CLIENT_ID } from '../config';
import { useI18n } from '../i18n';

interface Props {
  // Recibe el ID token cuando Marta elige su cuenta. Si cierra la ventana no pasa nada.
  onCredential: (idToken: string) => void;
  // Avisa si no se ha podido cargar el script de Google
  onLoadError: () => void;
}

// Botón "Entrar con Google". Lo pinta Google (así el texto y el logo son los oficiales) en el idioma de la web.
// Si no hay client ID configurado, no se enseña nada.
export function GoogleButton({ onCredential, onLoadError }: Props) {
  const { lang } = useI18n();
  const box = useRef<HTMLDivElement>(null);

  // La función de la página puede cambiar en cada render: se guarda en una referencia para
  // no volver a pintar el botón cada vez
  const callbacks = useRef({ onCredential, onLoadError });
  useEffect(() => {
    callbacks.current = { onCredential, onLoadError };
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGoogle()
      .then((google) => {
        if (cancelled || !box.current) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => callbacks.current.onCredential(response.credential),
        });
        box.current.replaceChildren();
        google.renderButton(box.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          width: 320,
          locale: lang,
        });
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onLoadError();
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  if (!GOOGLE_CLIENT_ID) return null;
  return <div className="google-button" ref={box} />;
}
