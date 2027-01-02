import { useState } from 'react';
import type { SyntheticEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useI18n } from '../i18n';
import { cleanUsername } from '../pages/friends';
import { parseCalorieGoal, parseWeeklyGoal, parseWeight, validateProfileForm } from '../pages/profileValidation';
import type { User } from '../types';

interface EditProfileFormProps {
  user: User;
  onSaved: (user: User) => void;
}

// Formulario para editar el nombre, el email, el peso y los objetivos de calorías y de entrenos por semana (PUT /users/me).
// El botón se desactiva mientras no haya cambios. Si el email ya lo usa otra persona, la API
// responde 409 y el mensaje sale aquí; el perfil se queda como estaba.
export function EditProfileForm({ user, onSaved }: EditProfileFormProps) {
  const { t } = useI18n();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [username, setUsername] = useState(user.username ?? '');
  const [weight, setWeight] = useState(user.weightKg === undefined ? '' : String(user.weightKg));
  const [weightGoal, setWeightGoal] = useState(user.weightGoalKg === undefined ? '' : String(user.weightGoalKg));
  const [goal, setGoal] = useState(user.calorieGoal === undefined ? '' : String(user.calorieGoal));
  const [weekly, setWeekly] = useState(user.weeklyGoal === undefined ? '' : String(user.weeklyGoal));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // El nombre de usuario vacío tampoco se envía
  const newUsername = cleanUsername(username);
  const usernameChanged = newUsername !== '' && newUsername !== user.username;
  // El peso vacío no se envía (la API no deja quitarlo), así que cuenta como sin cambios
  const newWeight = parseWeight(weight);
  const weightChanged = newWeight !== null && newWeight !== user.weightKg;
  // Y con el objetivo de peso: vacío no se envía
  const newWeightGoal = parseWeight(weightGoal);
  const weightGoalChanged = newWeightGoal !== null && newWeightGoal !== user.weightGoalKg;
  // Con el objetivo pasa igual: vacío no se envía
  const newGoal = parseCalorieGoal(goal);
  const goalChanged = newGoal !== null && newGoal !== user.calorieGoal;
  const newWeekly = parseWeeklyGoal(weekly);
  const weeklyChanged = newWeekly !== null && newWeekly !== user.weeklyGoal;
  const unchanged = name.trim() === user.name && email.trim() === user.email && !usernameChanged && !weightChanged && !weightGoalChanged && !goalChanged && !weeklyChanged;

  async function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    const validation = validateProfileForm({ name, email, username: newUsername, weight, weightGoal, calorieGoal: goal, weeklyGoal: weekly });
    if (!validation.valid) {
      setError(t(validation.errorKey ?? 'errors.generic'));
      return;
    }

    setBusy(true);
    try {
      const { user: updated } = await api.updateMe({
        name: name.trim(),
        email: email.trim(),
        ...(usernameChanged ? { username: newUsername } : {}),
        ...(weightChanged ? { weightKg: newWeight } : {}),
        ...(weightGoalChanged ? { weightGoalKg: newWeightGoal } : {}),
        ...(goalChanged ? { calorieGoal: newGoal } : {}),
        ...(weeklyChanged ? { weeklyGoal: newWeekly } : {}),
      });
      setName(updated.name);
      setEmail(updated.email);
      setUsername(updated.username ?? '');
      setWeight(updated.weightKg === undefined ? '' : String(updated.weightKg));
      setWeightGoal(updated.weightGoalKg === undefined ? '' : String(updated.weightGoalKg));
      setGoal(updated.calorieGoal === undefined ? '' : String(updated.calorieGoal));
      setWeekly(updated.weeklyGoal === undefined ? '' : String(updated.weeklyGoal));
      onSaved(updated);
      setSaved(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('errors.saveProfile'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card profile" onSubmit={onSubmit} noValidate>
      <h2 className="display-sm">{t('profile.edit.title')}</h2>
      <div className="field">
        <label htmlFor="profile-name">{t('common.name')}</label>
        <input
          id="profile-name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="profile-username">{t('friends.username')}</label>
        <input
          id="profile-username"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setSaved(false);
          }}
        />
        <p className="body-sm muted">{t('profile.usernameHint')}</p>
      </div>
      <div className="field">
        <label htmlFor="profile-email">{t('common.email')}</label>
        <input
          id="profile-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="profile-weight">{t('profile.weight')}</label>
        <input
          id="profile-weight"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={weight}
          onChange={(e) => {
            setWeight(e.target.value);
            setSaved(false);
          }}
        />
        <p className="body-sm muted">{t('profile.weightHint')}</p>
      </div>
      <div className="field">
        <label htmlFor="profile-weight-goal">{t('profile.weightGoal')}</label>
        <input
          id="profile-weight-goal"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={weightGoal}
          onChange={(e) => {
            setWeightGoal(e.target.value);
            setSaved(false);
          }}
        />
        <p className="body-sm muted">{t('profile.weightGoalHint')}</p>
      </div>
      <div className="field">
        <label htmlFor="profile-goal">{t('profile.calorieGoal')}</label>
        <input
          id="profile-goal"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={goal}
          onChange={(e) => {
            setGoal(e.target.value);
            setSaved(false);
          }}
        />
        <p className="body-sm muted">{t('profile.calorieGoalHint')}</p>
      </div>
      <div className="field">
        <label htmlFor="profile-weekly">{t('profile.weeklyGoal')}</label>
        <input
          id="profile-weekly"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={weekly}
          onChange={(e) => {
            setWeekly(e.target.value);
            setSaved(false);
          }}
        />
        <p className="body-sm muted">{t('profile.weeklyGoalHint')}</p>
      </div>
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="notice notice--ok" role="status">
          {t('profile.edit.saved')}
        </p>
      )}
      <button type="submit" className="button button--primary" disabled={busy || unchanged}>
        {busy ? t('profile.edit.saving') : t('profile.edit.save')}
      </button>
    </form>
  );
}
