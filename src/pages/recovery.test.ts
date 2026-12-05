import { describe, expect, it } from 'vitest';
import { groupRecovery, recoveryByGroup, recoveryRange } from './recovery';

const now = new Date('2026-12-03T15:00:00.000Z');
// La fecha de hace n horas
const ago = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);

describe('groupRecovery: grupo grande (pierna, 72 h)', () => {
  it('recién entrenado (0 h): cargado, faltan 72 h', () => {
    expect(groupRecovery('LEGS', ago(0), now)).toEqual({ category: 'LEGS', state: 'loaded', hoursSince: 0, hoursLeft: 72, window: 72 });
  });

  it('35 h: todavía cargado (rojo)', () => {
    const recovery = groupRecovery('LEGS', ago(35), now);
    expect(recovery.state).toBe('loaded');
    expect(recovery.hoursLeft).toBe(37);
  });

  it('36 h: casi recuperado (naranja)', () => {
    expect(groupRecovery('LEGS', ago(36), now).state).toBe('almost');
  });

  it('71 h: casi recuperado, falta 1 h', () => {
    const recovery = groupRecovery('LEGS', ago(71), now);
    expect(recovery.state).toBe('almost');
    expect(recovery.hoursLeft).toBe(1);
  });

  it('72 h: recuperado (verde)', () => {
    const recovery = groupRecovery('LEGS', ago(72), now);
    expect(recovery.state).toBe('recovered');
    expect(recovery.hoursLeft).toBe(0);
  });

  it('las horas que faltan se redondean hacia arriba', () => {
    expect(groupRecovery('CHEST', ago(46.2), now).hoursLeft).toBe(26);
  });

  it('8 días: sin entrenar esta semana (gris)', () => {
    expect(groupRecovery('LEGS', ago(8 * 24), now)).toEqual({ category: 'LEGS', state: 'untrained', hoursSince: null, hoursLeft: 0, window: 72 });
  });

  it('6 días: recuperado, todavía cuenta', () => {
    expect(groupRecovery('BACK', ago(6 * 24), now).state).toBe('recovered');
  });
});

describe('groupRecovery: grupo pequeño (brazo, 48 h)', () => {
  it.each([
    [23, 'loaded'],
    [24, 'almost'],
    [47, 'almost'],
    [48, 'recovered'],
  ] as const)('%i h: %s', (hours, state) => {
    expect(groupRecovery('ARMS', ago(hours), now).state).toBe(state);
  });

  it('hombro y core también son de 48 h', () => {
    expect(groupRecovery('SHOULDERS', ago(48), now).state).toBe('recovered');
    expect(groupRecovery('CORE', ago(23), now).state).toBe('loaded');
  });
});

describe('groupRecovery: casos raros', () => {
  it('sin fecha o con una fecha que no vale: gris', () => {
    expect(groupRecovery('CHEST', null, now).state).toBe('untrained');
    expect(groupRecovery('CHEST', 'no es una fecha', now).state).toBe('untrained');
  });

  it('una fecha en el futuro cuenta como recién entrenado', () => {
    expect(groupRecovery('CHEST', new Date(now.getTime() + 60_000), now)).toMatchObject({ state: 'loaded', hoursSince: 0, hoursLeft: 72 });
  });

  it('acepta la fecha en texto ISO, como llega de la API', () => {
    expect(groupRecovery('CHEST', '2026-12-01T17:00:00.000Z', now).state).toBe('almost');
  });
});

describe('recoveryByGroup', () => {
  it('da los 6 grupos de la figura en orden, sin el cardio, y los que faltan en gris', () => {
    const groups = recoveryByGroup(
      [
        { category: 'LEGS', lastDate: ago(8).toISOString() },
        { category: 'CARDIO', lastDate: ago(1).toISOString() },
        { category: 'BACK', lastDate: ago(80).toISOString() },
      ],
      now,
    );
    expect(groups.map((group) => [group.category, group.state])).toEqual([
      ['CHEST', 'untrained'],
      ['BACK', 'recovered'],
      ['LEGS', 'loaded'],
      ['SHOULDERS', 'untrained'],
      ['ARMS', 'untrained'],
      ['CORE', 'untrained'],
    ]);
  });
});

describe('recoveryRange', () => {
  it('pide los últimos 7 días, hasta un minuto después de ahora', () => {
    expect(recoveryRange(now)).toEqual({ from: new Date('2026-11-26T15:00:00.000Z'), to: new Date('2026-12-03T15:01:00.000Z') });
  });
});
