import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { useI18n } from './i18n';

// Cada pantalla se descarga solo cuando se abre, para que la primera carga pese menos.
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage })),
);
const ProgressPhotosPage = lazy(() =>
  import('./pages/ProgressPhotosPage').then((m) => ({ default: m.ProgressPhotosPage })),
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })),
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const FriendProfilePage = lazy(() =>
  import('./pages/FriendProfilePage').then((m) => ({ default: m.FriendProfilePage })),
);
const FriendSessionPage = lazy(() =>
  import('./pages/FriendSessionPage').then((m) => ({ default: m.FriendSessionPage })),
);
const FriendsPage = lazy(() =>
  import('./pages/FriendsPage').then((m) => ({ default: m.FriendsPage })),
);
const GroupsPage = lazy(() =>
  import('./pages/GroupsPage').then((m) => ({ default: m.GroupsPage })),
);
const GroupPage = lazy(() => import('./pages/GroupPage').then((m) => ({ default: m.GroupPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const MealsPage = lazy(() => import('./pages/MealsPage').then((m) => ({ default: m.MealsPage })));
const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const PlanPage = lazy(() => import('./pages/PlanPage').then((m) => ({ default: m.PlanPage })));
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const RoutineEditPage = lazy(() =>
  import('./pages/RoutineEditPage').then((m) => ({ default: m.RoutineEditPage })),
);
const MyWorkoutsPage = lazy(() =>
  import('./pages/MyWorkoutsPage').then((m) => ({ default: m.MyWorkoutsPage })),
);
const SessionDetailPage = lazy(() =>
  import('./pages/SessionDetailPage').then((m) => ({ default: m.SessionDetailPage })),
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const SharedSessionPage = lazy(() =>
  import('./pages/SharedSessionPage').then((m) => ({ default: m.SharedSessionPage })),
);

export function App() {
  const { t } = useI18n();
  return (
    <Suspense fallback={<p className="muted">{t('common.loading')}</p>}>
      <Routes>
        {/* Pública: la abre quien recibe el enlace, tenga o no cuenta */}
        <Route path="/compartido/:token" element={<SharedSessionPage />} />
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/olvide-contrasena" element={<ForgotPasswordPage />} />
          <Route path="/restablecer" element={<ResetPasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/inicio" element={<HomePage />} />
            <Route path="/plan" element={<PlanPage view="week" />} />
            <Route path="/plan/mes" element={<PlanPage view="month" />} />
            <Route path="/rutinas" element={<Navigate to="/plan" replace />} />
            <Route path="/rutinas/:id" element={<RoutineEditPage />} />
            <Route path="/calendario" element={<Navigate to="/plan/mes" replace />} />
            <Route path="/comidas" element={<MealsPage />} />
            <Route path="/amigos" element={<FriendsPage />} />
            <Route path="/amigos/:friendId/comparar" element={<ComparePage />} />
            <Route path="/amigos/:friendId" element={<FriendProfilePage />} />
            <Route path="/amigos/:friendId/entrenos/:sessionId" element={<FriendSessionPage />} />
            <Route path="/grupos" element={<GroupsPage />} />
            <Route path="/grupos/:groupId" element={<GroupPage />} />
            <Route path="/progreso" element={<ProgressPage />} />
            <Route path="/logros" element={<AchievementsPage />} />
            <Route path="/progreso/fotos" element={<ProgressPhotosPage />} />
            <Route path="/progreso/:id" element={<SessionDetailPage />} />
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/perfil/entrenos" element={<MyWorkoutsPage />} />
            <Route path="/ajustes" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/inicio" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
