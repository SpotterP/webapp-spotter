import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useI18n } from '../i18n';

// Cada cuánto se vuelve a preguntar cuántos hay conectados
const REFRESH_MS = 60_000;

// Muestra cuántos usuarios hay conectados ahora. Si la petición falla, no se ve nada.
export function OnlineUsers() {
  const { t } = useI18n();
  const [online, setOnline] = useState<number | null>(null);

  useEffect(() => {
    const load = () => {
      api
        .onlineUsers()
        .then((data) => setOnline(data.online))
        .catch(() => setOnline(null));
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  if (online === null) return null;

  return (
    <p className="sidebar__online">
      <span className="sidebar__online-dot" aria-hidden="true" />
      {t('stats.online', { count: online })}
    </p>
  );
}
