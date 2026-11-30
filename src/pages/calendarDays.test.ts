import { describe, expect, it } from 'vitest';
import type { DayOfWeek, Workout } from '../types';
import { countAssigned, dayOfWeekOf, groupByDay, WEEK_DAYS } from './calendarDays';

function workout(name: string, days: DayOfWeek[]): Workout {
  return { _id: name.toLowerCase(), name, days, exercises: [] };
}

describe('WEEK_DAYS', () => {
  it('va de lunes a domingo, siete días', () => {
    expect(WEEK_DAYS).toHaveLength(7);
    expect(WEEK_DAYS[0]).toBe('MONDAY');
    expect(WEEK_DAYS[6]).toBe('SUNDAY');
  });
});

describe('groupByDay', () => {
  it('sin rutinas, los siete días salen vacíos', () => {
    const week = groupByDay([]);

    expect(Object.keys(week)).toEqual(WEEK_DAYS);
    for (const day of WEEK_DAYS) expect(week[day]).toEqual([]);
  });

  it('pone cada rutina en su día y deja vacíos los demás', () => {
    const pierna = workout('Pierna', ['MONDAY']);
    const pecho = workout('Pecho', ['WEDNESDAY']);

    const week = groupByDay([pierna, pecho]);

    expect(week.MONDAY).toEqual([pierna]);
    expect(week.WEDNESDAY).toEqual([pecho]);
    expect(week.TUESDAY).toEqual([]);
    expect(week.SUNDAY).toEqual([]);
  });

  it('una rutina con varios días sale en cada uno', () => {
    const fullBody = workout('Full body', ['MONDAY', 'THURSDAY', 'SATURDAY']);

    const week = groupByDay([fullBody]);

    expect(week.MONDAY).toEqual([fullBody]);
    expect(week.THURSDAY).toEqual([fullBody]);
    expect(week.SATURDAY).toEqual([fullBody]);
    expect(week.FRIDAY).toEqual([]);
  });

  it('si un día se repite en la misma rutina, sale una sola vez', () => {
    const pierna = workout('Pierna', ['MONDAY', 'MONDAY']);

    expect(groupByDay([pierna]).MONDAY).toEqual([pierna]);
  });

  it('dentro de un día las rutinas van ordenadas por nombre', () => {
    const week = groupByDay([
      workout('Pierna', ['FRIDAY']),
      workout('Cardio', ['FRIDAY']),
      workout('Espalda', ['FRIDAY']),
    ]);

    expect(week.FRIDAY.map((w) => w.name)).toEqual(['Cardio', 'Espalda', 'Pierna']);
  });

  it('una rutina sin días no sale en ningún día, y un día raro de la API se ignora', () => {
    const sinDias = workout('Sin días', []);
    const rara = workout('Rara', ['FUNDAY' as DayOfWeek, 'TUESDAY']);

    const week = groupByDay([sinDias, rara]);

    expect(WEEK_DAYS.flatMap((day) => week[day])).toEqual([rara]);
    expect(week.TUESDAY).toEqual([rara]);
  });
});

describe('dayOfWeekOf', () => {
  it('da el día de la semana con la semana empezando en lunes', () => {
    // 2026-11-30 es lunes y 2026-12-06 es domingo
    expect(dayOfWeekOf(new Date(2026, 10, 30))).toBe('MONDAY');
    expect(dayOfWeekOf(new Date(2026, 11, 2))).toBe('WEDNESDAY');
    expect(dayOfWeekOf(new Date(2026, 11, 5))).toBe('SATURDAY');
    expect(dayOfWeekOf(new Date(2026, 11, 6))).toBe('SUNDAY');
  });
});

describe('countAssigned', () => {
  it('cuenta las rutinas que tienen algún día', () => {
    expect(countAssigned([])).toBe(0);
    expect(countAssigned([workout('A', []), workout('B', ['MONDAY']), workout('C', ['TUESDAY', 'FRIDAY'])])).toBe(2);
  });
});
