// Un email tiene que llevar algo, una @, algo, un punto y algo (como "a@b.com").
// La API hace su propia comprobación; esto solo evita enviar lo que seguro falla.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ForgotValidationResult {
  valid: boolean;
  errorKey?: 'profile.emailInvalid';
}

/** Valida el formulario de pedir el correo de recuperar la contraseña: un email con forma de email. */
export function validateForgotForm(email: string): ForgotValidationResult {
  if (!EMAIL.test(email.trim())) {
    return { valid: false, errorKey: 'profile.emailInvalid' };
  }
  return { valid: true };
}

export interface ResetValidationResult {
  valid: boolean;
  field?: 'password' | 'confirm';
  errorKey?: 'register.passwordTooShort' | 'register.mismatch';
}

/** Valida el formulario de elegir la contraseña nueva: 8 caracteres o más (lo que exige la API) y que coincida. */
export function validateResetForm(input: { password: string; confirm: string }): ResetValidationResult {
  if (input.password.length < 8) {
    return { valid: false, field: 'password', errorKey: 'register.passwordTooShort' };
  }
  if (input.password !== input.confirm) {
    return { valid: false, field: 'confirm', errorKey: 'register.mismatch' };
  }
  return { valid: true };
}
