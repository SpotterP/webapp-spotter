import { describe, expect, it } from 'vitest';
import { parseCalorieGoal, parseWeight, validatePasswordChange, validateProfileForm } from './profileValidation';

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

describe('objetivo de peso en el perfil', () => {
  it('sin objetivo o vacío, el formulario vale', () => {
    expect(validateProfileForm({ name: 'Marta', email: 'marta@example.com' }).valid).toBe(true);
    expect(validateProfileForm({ name: 'Marta', email: 'marta@example.com', weightGoal: '  ' }).valid).toBe(true);
  });

  it('acepta un objetivo entre 20 y 400, con coma o punto', () => {
    for (const weightGoal of ['64', '62,5', '62.5', '20', '400']) {
      expect(validateProfileForm({ name: 'Marta', email: 'marta@example.com', weightGoal }).valid).toBe(true);
    }
  });

  it('falla con un objetivo fuera de rango o que no es un número', () => {
    for (const weightGoal of ['10', '0', '19,5', '401', 'mucho']) {
      const res = validateProfileForm({ name: 'Marta', email: 'marta@example.com', weightGoal });
      expect(res).toEqual({ valid: false, field: 'weightGoal', errorKey: 'profile.weightGoalInvalid' });
    }
  });
});

describe('objetivo de calorías', () => {
  const base = { name: 'Marta', email: 'marta@example.com' };

  it('vacío no se toca y un entero entre 500 y 10000 vale', () => {
    expect(validateProfileForm({ ...base, calorieGoal: '  ' }).valid).toBe(true);
    for (const calorieGoal of ['500', '2500', '10000']) {
      expect(validateProfileForm({ ...base, calorieGoal }).valid).toBe(true);
    }
  });

  it('rechaza lo que la API rechazaría', () => {
    for (const calorieGoal of ['0', '100', '499', '10001', '2500,5', '2500.5', 'mucho', '-2500']) {
      expect(validateProfileForm({ ...base, calorieGoal })).toEqual({
        valid: false,
        field: 'calorieGoal',
        errorKey: 'profile.calorieGoalInvalid',
      });
    }
  });

  it('parseCalorieGoal convierte lo escrito', () => {
    expect(parseCalorieGoal('2500')).toBe(2500);
    expect(parseCalorieGoal('')).toBeNull();
    expect(parseCalorieGoal('abc')).toBeNaN();
  });
});

describe('nombre de usuario', () => {
  const base = { name: 'Marta', email: 'marta@example.com' };

  it('vale uno de 3 a 20 letras, números, puntos o guiones bajos, o ninguno', () => {
    for (const username of ['ana', 'marta_fit.2', '']) {
      expect(validateProfileForm({ ...base, username }).valid).toBe(true);
    }
  });

  it('no vale con espacios, muy corto o muy largo', () => {
    for (const username of ['con espacio', 'ab', 'x'.repeat(21)]) {
      expect(validateProfileForm({ ...base, username }).errorKey).toBe('profile.usernameInvalid');
    }
  });
});

describe('objetivo de entrenos por semana', () => {
  const base = { name: 'Marta', email: 'marta@example.com' };

  it('acepta de 1 a 7 y vacío', () => {
    for (const weeklyGoal of ['', '1', '4', '7']) {
      expect(validateProfileForm({ ...base, weeklyGoal }).valid).toBe(true);
    }
  });

  it('rechaza 0, más de 7 y lo que no es un entero', () => {
    for (const weeklyGoal of ['0', '8', '2,5', 'tres']) {
      expect(validateProfileForm({ ...base, weeklyGoal }).errorKey).toBe('profile.weeklyGoalInvalid');
    }
  });
});
