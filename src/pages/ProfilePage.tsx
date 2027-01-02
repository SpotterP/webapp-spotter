import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { setLoginNotice } from '../auth/loginNotice';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { DeleteAccountForm } from '../components/DeleteAccountForm';
import { EditProfileForm } from '../components/EditProfileForm';
import { ExportDataForm } from '../components/ExportDataForm';
import { ImportDataForm } from '../components/ImportDataForm';
import { MusicCard } from '../components/MusicCard';
import { PetPickerCard } from '../components/PetPickerCard';
import { RecentWorkouts } from '../components/RecentWorkouts';
import { SupplementsCard } from '../components/SupplementsCard';
import { WeeklyBarsCard } from '../components/WeeklyBarsCard';
import { useI18n, LANGUAGES } from '../i18n';
import type { User } from '../types';
import { formatKg, weightGoalLeft } from './weightGoal';

export function ProfilePage() {
  const { user: cachedUser, logout, updateUser, forgetSession } = useAuth();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(cachedUser);
  const [loading, setLoading] = useState(!cachedUser);
  const [error, setError] = useState<string | null>(null);
  // Los kilos que le faltan para su objetivo de peso, si tiene uno y sabe cuánto pesa
  const goalLeft = weightGoalLeft(user?.weightGoalKg, user?.weightKg);

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then(({ user }) => {
        if (!cancelled) {
          setUser(user);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof ApiError ? e.message : t('errors.loadProfile'));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  // El servidor cierra todas las sesiones al cambiar la contraseña, también esta: se borra la sesión
  // de este navegador y se va al login con un aviso (sin llamar a /auth/logout, que ya no valdría)
  function onPasswordChanged() {
    setLoginNotice('passwordChanged');
    forgetSession();
    navigate('/login', { replace: true });
  }

  // La cuenta ya está borrada y el servidor ha cerrado las sesiones: se va al login con un aviso
  function onAccountDeleted() {
    setLoginNotice('accountDeleted');
    forgetSession();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <h1 className="display-lg">{t('profile.title')}</h1>

      {/* Solo en el móvil: ahí el menú no tiene sitio para Ajustes */}
      <Link to="/ajustes" className="button button--secondary profile__settings">
        {t('nav.settings')}
      </Link>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="muted">{t('common.loading')}</p>}

      {user && (
        <div className="card profile">
          <dl className="profile__info">
            <div>
              <dt className="overline muted">{t('common.name')}</dt>
              <dd>{user.name}</dd>
            </div>
            {user.username && (
              <div>
                <dt className="overline muted">{t('friends.username')}</dt>
                <dd>@{user.username}</dd>
              </div>
            )}
            <div>
              <dt className="overline muted">{t('common.email')}</dt>
              <dd>{user.email}</dd>
            </div>
            {user.weightKg !== undefined && (
              <div>
                <dt className="overline muted">{t('profile.weight')}</dt>
                <dd>{user.weightKg} kg</dd>
              </div>
            )}
            {user.calorieGoal !== undefined && (
              <div>
                <dt className="overline muted">{t('profile.calorieGoal')}</dt>
                <dd>{t('meals.kcal', { n: user.calorieGoal })}</dd>
              </div>
            )}
            {user.weightGoalKg !== undefined && (
              <div>
                <dt className="overline muted">{t('profile.weightGoal')}</dt>
                <dd>{t('profile.weightGoalKg', { kg: formatKg(user.weightGoalKg, LANGUAGES[lang].locale) })}</dd>
              </div>
            )}
          </dl>
          {/* Lo que le falta para su objetivo de peso, si tiene uno y sabe cuánto pesa (#201) */}
          {goalLeft !== null && (
            <p className="body-sm muted">
              {goalLeft === 0 ? t('profile.weightGoalReached') : t('profile.weightGoalLeft', { n: formatKg(goalLeft, LANGUAGES[lang].locale) })}
            </p>
          )}
          <button type="button" className="button button--secondary" onClick={() => void logout()}>
            Cerrar sesión
          </button>
        </div>
      )}

      {/* Horas y barras por semana */}
      {user && <WeeklyBarsCard />}

      {/* Los últimos entrenamientos, con acceso a todos */}
      {user && <RecentWorkouts />}

      {user && (
        <EditProfileForm
          user={user}
          onSaved={(updated) => {
            setUser(updated);
            updateUser(updated);
          }}
        />
      )}
      {user && <SupplementsCard />}
      {user && <PetPickerCard />}
      {user && <MusicCard />}
      {user && <ExportDataForm />}
      {user && <ImportDataForm />}
      {user && <ChangePasswordForm onChanged={onPasswordChanged} />}
      {user && <DeleteAccountForm onDeleted={onAccountDeleted} />}
    </>
  );
}
