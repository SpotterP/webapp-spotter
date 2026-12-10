import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { AchievementsPage } from './pages/AchievementsPage';
import { ProgressPhotosPage } from './pages/ProgressPhotosPage';
import { ComparePage } from './pages/ComparePage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { FriendProfilePage } from './pages/FriendProfilePage';
import { FriendSessionPage } from './pages/FriendSessionPage';
import { FriendsPage } from './pages/FriendsPage';
import { LoginPage } from './pages/LoginPage';
import { MealsPage } from './pages/MealsPage';
import { HomePage } from './pages/HomePage';
import { PlanPage } from './pages/PlanPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProgressPage } from './pages/ProgressPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RoutineEditPage } from './pages/RoutineEditPage';
import { MyWorkoutsPage } from './pages/MyWorkoutsPage';
import { SessionDetailPage } from './pages/SessionDetailPage';
import { SettingsPage } from './pages/SettingsPage';
import { SharedSessionPage } from './pages/SharedSessionPage';

export function App() {
  return (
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
  );
}
