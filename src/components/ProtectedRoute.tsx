import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n';

// Mientras se recupera la sesión con la cookie no se sabe si hay usuario: redirigir ya
// mandaría al login a quien solo ha recargado la página.
function Restoring() {
  const { t } = useI18n();
  return <p role="status">{t('common.loading')}</p>;
}

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Restoring />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Restoring />;
  if (user) return <Navigate to="/rutinas" replace />;
  return <Outlet />;
}
