import { describe, expect, it } from 'vitest';
import { validateForgotForm, validateResetForm } from './recoveryValidation';

describe('validateForgotForm', () => {
  it('acepta un email correcto, con espacios a los lados', () => {
    expect(validateForgotForm(' marta@example.com ').valid).toBe(true);
  });

  it('falla con un email que no lo parece', () => {
    for (const email of ['', '   ', 'marta', 'marta@', 'marta@example', '@example.com']) {
      expect(validateForgotForm(email)).toEqual({ valid: false, errorKey: 'profile.emailInvalid' });
    }
  });
});

describe('validateResetForm', () => {
  it('acepta una contraseña de 8 caracteres o más que coincide', () => {
    expect(validateResetForm({ password: 'seminari8-nueva', confirm: 'seminari8-nueva' }).valid).toBe(true);
    expect(validateResetForm({ password: '12345678', confirm: '12345678' }).valid).toBe(true);
  });

  it('falla si tiene menos de 8 caracteres', () => {
    expect(validateResetForm({ password: '1234567', confirm: '1234567' })).toEqual({
      valid: false,
      field: 'password',
      errorKey: 'register.passwordTooShort',
    });
  });

  it('falla si la repetición no coincide', () => {
    expect(validateResetForm({ password: 'seminari8-nueva', confirm: 'otra-distinta' })).toEqual({
      valid: false,
      field: 'confirm',
      errorKey: 'register.mismatch',
    });
  });
});
