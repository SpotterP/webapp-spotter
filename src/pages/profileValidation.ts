// Un email tiene que llevar algo, una @, algo, un punto y algo (como "a@b.com").
// La API hace su propia comprobación; esto solo evita enviar lo que seguro falla.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ProfileValidationInput {
  name: string;
  email: string;
  /** El nombre de usuario ya limpio (sin @ y en minúsculas). Es opcional: vacío significa que no se toca. */
  username?: string;
  /** El peso tal y como se ha escrito. Es opcional: vacío significa que no se toca. */
  weight?: string;
  /** El objetivo de peso tal y como se ha escrito. Es opcional: vacío significa que no se toca. */
  weightGoal?: string;
  /** El objetivo de calorías tal y como se ha escrito. Es opcional: vacío significa que no se toca. */
  calorieGoal?: string;
  /** Los entrenos por semana tal y como se han escrito. Es opcional: vacío significa que no se toca. */
  weeklyGoal?: string;
}

/** Convierte lo escrito en kg ("62" o "62,5") en número. Devuelve null si está vacío y NaN si no es un número. */
export function parseWeight(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return null;
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

/** Convierte lo escrito en calorías al día ("2500") en un número entero. Devuelve null si está vacío y NaN si no es un entero. */
export function parseCalorieGoal(text: string): number | null {
  const clean = text.trim();
  if (clean === '') return null;
  return /^\d+$/.test(clean) ? Number(clean) : NaN;
}

/** Convierte lo escrito en entrenos por semana en un número entero. Devuelve null si está vacío y NaN si no es un entero. */
export function parseWeeklyGoal(text: string): number | null {
  const clean = text.trim();
  if (clean === '') return null;
  return /^\d+$/.test(clean) ? Number(clean) : NaN;
}

export interface ProfileValidationResult {
  valid: boolean;
  field?: 'name' | 'email' | 'username' | 'weight' | 'weightGoal' | 'calorieGoal' | 'weeklyGoal';
  errorKey?: 'profile.nameRequired' | 'profile.emailInvalid' | 'profile.usernameInvalid' | 'profile.weightInvalid' | 'profile.weightGoalInvalid' | 'profile.calorieGoalInvalid' | 'profile.weeklyGoalInvalid';
}

/** Valida el formulario de editar perfil antes de enviarlo: nombre no vacío, email con forma de email y, si hay peso, entre 20 y 400 kg, si hay objetivo de peso, entre 20 y 400 kg, y, si hay objetivo de calorías, un entero entre 500 y 10000 (lo que exige la API). */
export function validateProfileForm(input: ProfileValidationInput): ProfileValidationResult {
  if (!input.name.trim()) {
    return { valid: false, field: 'name', errorKey: 'profile.nameRequired' };
  }

  if (!EMAIL.test(input.email.trim())) {
    return { valid: false, field: 'email', errorKey: 'profile.emailInvalid' };
  }

  if (input.username && !/^[a-z0-9._]{3,20}$/.test(input.username)) {
    return { valid: false, field: 'username', errorKey: 'profile.usernameInvalid' };
  }

  const weight = parseWeight(input.weight ?? '');
  if (weight !== null && !(weight >= 20 && weight <= 400)) {
    return { valid: false, field: 'weight', errorKey: 'profile.weightInvalid' };
  }

  const weightGoal = parseWeight(input.weightGoal ?? '');
  if (weightGoal !== null && !(weightGoal >= 20 && weightGoal <= 400)) {
    return { valid: false, field: 'weightGoal', errorKey: 'profile.weightGoalInvalid' };
  }

  const calorieGoal = parseCalorieGoal(input.calorieGoal ?? '');
  if (calorieGoal !== null && !(calorieGoal >= 500 && calorieGoal <= 10000)) {
    return { valid: false, field: 'calorieGoal', errorKey: 'profile.calorieGoalInvalid' };
  }

  const weeklyGoal = parseWeeklyGoal(input.weeklyGoal ?? '');
  if (weeklyGoal !== null && !(weeklyGoal >= 1 && weeklyGoal <= 7)) {
    return { valid: false, field: 'weeklyGoal', errorKey: 'profile.weeklyGoalInvalid' };
  }

  return { valid: true };
}

export interface PasswordChangeInput {
  current: string;
  next: string;
  confirm: string;
}

export interface PasswordChangeValidationResult {
  valid: boolean;
  field?: 'current' | 'next' | 'confirm';
  errorKey?: 'profile.currentRequired' | 'register.passwordTooShort' | 'register.mismatch';
}

/**
 * Valida el formulario de cambiar la contraseña: hay que dar la actual, la nueva tiene que tener
 * 8 caracteres o más (lo que exige la API) y la repetición tiene que coincidir.
 */
export function validatePasswordChange(input: PasswordChangeInput): PasswordChangeValidationResult {
  if (!input.current) {
    return { valid: false, field: 'current', errorKey: 'profile.currentRequired' };
  }

  if (input.next.length < 8) {
    return { valid: false, field: 'next', errorKey: 'register.passwordTooShort' };
  }

  if (input.next !== input.confirm) {
    return { valid: false, field: 'confirm', errorKey: 'register.mismatch' };
  }

  return { valid: true };
}
