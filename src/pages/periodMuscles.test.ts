import { describe, expect, it } from 'vitest';
import { lastDay, periodRange } from './periodMuscles';

// Las fechas se crean en la hora local, así las pruebas valen en cualquier zona horaria

describe('periodRange: la semana', () => {
  it('va del lunes a las 00:00 al lunes siguiente a las 00:00', () => {
    // Jueves 3 de diciembre de 2026
    const range = periodRange('week', new Date(2026, 11, 3, 16, 30));
    expect(range.from).toEqual(new Date(2026, 10, 30));
    expect(range.to).toEqual(new Date(2026, 11, 7));
  });

  it('el lunes a primera hora ya es la semana nueva', () => {
    const range = periodRange('week', new Date(2026, 11, 7, 0, 10));
    expect(range.from).toEqual(new Date(2026, 11, 7));
  });

  it('el domingo a las 23:50 es todavía la semana que acaba', () => {
    const range = periodRange('week', new Date(2026, 11, 6, 23, 50));
    expect(range.from).toEqual(new Date(2026, 10, 30));
    // El entrenamiento entra en esta semana (to no entra) y no en la siguiente
    const training = new Date(2026, 11, 6, 23, 50);
    expect(training >= range.from && training < range.to).toBe(true);
    const next = periodRange('week', new Date(2026, 11, 7, 9, 0));
    expect(training >= next.from).toBe(false);
  });

  it('una semana que cruza de año', () => {
    const range = periodRange('week', new Date(2027, 0, 1, 12, 0));
    expect(range.from).toEqual(new Date(2026, 11, 28));
    expect(range.to).toEqual(new Date(2027, 0, 4));
  });

  it('una semana con cambio de hora sigue empezando y acabando a las 00:00', () => {
    // El 28 de marzo de 2027 se adelanta la hora en Europa
    const range = periodRange('week', new Date(2027, 2, 27, 12, 0));
    expect([range.from.getHours(), range.to.getHours()]).toEqual([0, 0]);
    expect(range.to).toEqual(new Date(2027, 2, 29));
  });
});

describe('periodRange: el mes', () => {
  it('es el mes natural', () => {
    const range = periodRange('month', new Date(2026, 11, 3, 16, 30));
    expect(range.from).toEqual(new Date(2026, 11, 1));
    expect(range.to).toEqual(new Date(2027, 0, 1));
  });

  it('febrero acaba el último día de febrero', () => {
    expect(lastDay(periodRange('month', new Date(2028, 1, 10)))).toEqual(new Date(2028, 1, 29));
  });
});

describe('lastDay', () => {
  it('el último día de la semana es el domingo', () => {
    expect(lastDay(periodRange('week', new Date(2026, 11, 3)))).toEqual(new Date(2026, 11, 6));
  });
});
