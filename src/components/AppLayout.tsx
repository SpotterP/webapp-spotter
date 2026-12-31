import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { UsageQuestion } from './UsageQuestion';
import './AppLayout.css';

type IconName = 'dumbbell' | 'calendar' | 'chart' | 'meals' | 'friends' | 'profile' | 'sliders';

// Iconos de 20px, con el trazo del color del texto
const ICONS: Record<IconName, ReactNode> = {
  dumbbell: <path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" />,
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  chart: <path d="M3 20h18M7 20V10M12 20V4M17 20V14" />,
  meals: (
    <>
      <path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3Zm0 0v7" />
    </>
  ),
  friends: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  profile: (
    <>
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  sliders: <path d="M4 21v-6M4 9V3M12 21v-9M12 6V3M20 21v-4M20 11V3M1 15h6M9 6h6M17 13h6" />,
};

function NavIcon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

// Iniciales del avatar: la primera letra de, como máximo, dos palabras del nombre
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

const LINKS: { to: string; key: MessageKey; icon: IconName }[] = [
  { to: '/inicio', key: 'nav.home', icon: 'dumbbell' },
  { to: '/plan', key: 'nav.plan', icon: 'calendar' },
  { to: '/progreso', key: 'nav.progress', icon: 'chart' },
  { to: '/comidas', key: 'nav.meals', icon: 'meals' },
  { to: '/amigos', key: 'nav.friends', icon: 'friends' },
  { to: '/grupos', key: 'nav.groups', icon: 'friends' },
  { to: '/perfil', key: 'nav.profile', icon: 'profile' },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const name = user?.name ?? '';

  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/inicio" className="sidebar__logo" aria-label="Spotter">
          <Logo height={30} />
        </NavLink>
        <nav className="sidebar__nav" aria-label={t('nav.main')}>
          {LINKS.map(({ to, key, icon }) => (
            <NavLink key={to} to={to} className="sidebar__link">
              <NavIcon name={icon} />
              <span>{t(key)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__spacer" />
        <div className="sidebar__bottom">
          <NavLink to="/ajustes" className="sidebar__link">
            <NavIcon name="sliders" />
            <span>{t('nav.settings')}</span>
          </NavLink>
          <ThemeToggle />
        </div>
        <div className="sidebar__card">
          <div className="sidebar__card-head">
            <span className="sidebar__avatar" aria-hidden="true">
              {initials(name)}
            </span>
            <span className="sidebar__card-name">{name}</span>
          </div>
          <button
            type="button"
            className="button button--secondary button--small sidebar__logout"
            onClick={() => void logout()}
          >
            {t('common.logout')}
          </button>
        </div>
      </aside>
      <main className="shell__main page">
        <div className="shell__content">
          {/* El menú se queda en pantalla mientras se descarga la pantalla nueva */}
          <Suspense fallback={<p className="muted">{t('common.loading')}</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <UsageQuestion />
    </div>
  );
}
