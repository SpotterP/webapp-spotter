import { describe, expect, it } from 'vitest';
import { parseWeight, validatePasswordChange, validateProfileForm } from './profileValidation';

describe('validateProfileForm', () => {
  it('acepta un nombre y un email correctos, con espacios a los lados', () => {
    expect(validateProfileForm({ name: ' Marta ', email: ' marta@example.com ' }).valid).toBe(true);
  });

  it('falla con el nombre vacío o de solo espacios', () => {
    const res = validateProfileForm({ name: '   ', email: 'marta@example.com' });
    expect(res).toEqual({ valid: false, field: 'name', errorKey: 'profile.nameRequired' });
  });

  it('falla con un email que no lo parece', () => {
    for (const email of ['', 'marta', 'marta@', 'marta@example', '@example.com', 'mar ta@example.com']) {
      const res = validateProfileForm({ name: 'Marta', email });
      expect(res).toEqual({ valid: false, field: 'email', errorKey: 'profile.emailInvalid' });
    }
  });
});

describe('validatePasswordChange', () => {
  it('acepta la actual, una nueva de 8 caracteres o más y su repetición', () => {
    expect(validatePasswordChange({ current: 'seminari7', next: 'seminari8-nueva', confirm: 'seminari8-nueva' }).valid).toBe(true);
    expect(validatePasswordChange({ current: 'x', next: '12345678', confirm: '12345678' }).valid).toBe(true);
  });

  it('falla si falta la contraseña actual', () => {
    const res = validatePasswordChange({ current: '', next: 'seminari8-nueva', confirm: 'seminari8-nueva' });
    expect(res).toEqual({ valid: false, field: 'current', errorKey: 'profile.currentRequired' });
  });

  it('falla si la nueva tiene menos de 8 caracteres', () => {
    const res = validatePasswordChange({ current: 'seminari7', next: '1234567', confirm: '1234567' });
    expect(res).toEqual({ valid: false, field: 'next', errorKey: 'register.passwordTooShort' });
  });

  it('falla si la repetición no coincide', () => {
    const res = validatePasswordChange({ current: 'seminari7', next: 'seminari8-nueva', confirm: 'otra-distinta' });
    expect(res).toEqual({ valid: false, field: 'confirm', errorKey: 'register.mismatch' });
  });
});

describe('peso en el perfil', () => {
  it('sin peso o vacío, el formulario vale', () => {
    expect(validateProfileForm({ name: 'Marta', email: 'marta@example.com' }).valid).toBe(true);
    expect(validateProfileForm({ name: 'Marta', email: 'marta@example.com', weight: '  ' }).valid).toBe(true);
  });

  it('acepta un peso entre 20 y 400, con coma o punto', () => {
    for (const weight of ['62', '62,5', '62.5', '20', '400']) {
      expect(validateProfileForm({ name: 'Marta', email: 'marta@example.com', weight }).valid).toBe(true);
    }
  });

  it('falla con un peso negativo, fuera de rango o que no es un número', () => {
    for (const weight of ['-5', '0', '19', '401', 'mucho', '6 2']) {
      const res = validateProfileForm({ name: 'Marta', email: 'marta@example.com', weight });
      expect(res).toEqual({ valid: false, field: 'weight', errorKey: 'profile.weightInvalid' });
    }
  });

  it('parseWeight convierte lo escrito', () => {
    expect(parseWeight('62,5')).toBe(62.5);
    expect(parseWeight('')).toBeNull();
    expect(parseWeight('abc')).toBeNaN();
  });
});
