import { describe, expect, it } from 'vitest';
import { formatKg, weightGoalLeft } from './weightGoal';

describe('weightGoalLeft', () => {
  it('dice los kilos que le faltan, hacia abajo o hacia arriba', () => {
    expect(weightGoalLeft(64, 68)).toBe(4);
    expect(weightGoalLeft(70, 68)).toBe(2);
    expect(weightGoalLeft(64, 62.5)).toBe(1.5);
  });

  it('cero es que ha llegado', () => {
    expect(weightGoalLeft(64, 64)).toBe(0);
  });

  it('sin objetivo o sin peso no hay nada que decir', () => {
    expect(weightGoalLeft(undefined, 68)).toBeNull();
    expect(weightGoalLeft(64, undefined)).toBeNull();
    expect(weightGoalLeft(undefined, undefined)).toBeNull();
  });
});

describe('formatKg', () => {
  it('quita los ceros de más y pone la coma del idioma', () => {
    expect(formatKg(4, 'es-ES')).toBe('4');
    expect(formatKg(1.5, 'es-ES')).toBe('1,5');
    expect(formatKg(62.5, 'ca-ES')).toBe('62,5');
    expect(formatKg(1.5, 'en-GB')).toBe('1.5');
  });
});
