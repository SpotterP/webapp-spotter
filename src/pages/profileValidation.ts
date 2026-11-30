// Un email tiene que llevar algo, una @, algo, un punto y algo (como "a@b.com").
// La API hace su propia comprobación; esto solo evita enviar lo que seguro falla.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ProfileValidationInput {
  name: string;
  email: string;
}

export interface ProfileValidationResult {
  valid: boolean;
  field?: 'name' | 'email';
  errorKey?: 'profile.nameRequired' | 'profile.emailInvalid';
}

/** Valida el formulario de editar perfil antes de enviarlo: nombre no vacío y email con forma de email. */
export function validateProfileForm(input: ProfileValidationInput): ProfileValidationResult {
  if (!input.name.trim()) {
    return { valid: false, field: 'name', errorKey: 'profile.nameRequired' };
  }

  if (!EMAIL.test(input.email.trim())) {
    return { valid: false, field: 'email', errorKey: 'profile.emailInvalid' };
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
