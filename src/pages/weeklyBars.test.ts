import { describe, expect, it } from 'vitest';
import type { ProgressSummary } from '../types';
import { formatMinutes, weekValue, weeksOf } from './weeklyBars';

type Week = ProgressSummary['weeks'][number];

// 60 semanas seguidas, una vacía en medio
const weeks: Week[] = Array.from({ length: 60 }, (_, i) => ({
  weekStart: `w${i}`,
  volume: i === 30 ? 0 : 1000 + i,
  durationMinutes: i === 30 ? 0 : 60,
  repetitions: i === 30 ? 0 : 100,
}));

describe('weeksOf', () => {
  it('3 meses son las últimas 13 semanas', () => {
    const result = weeksOf(weeks, '3months');
    expect(result).toHaveLength(13);
    expect(result[12].weekStart).toBe('w59');
  });

  it('un año son las últimas 52', () => {
    expect(weeksOf(weeks, 'year')).toHaveLength(52);
  });

  it('todo enseña todas', () => {
    expect(weeksOf(weeks, 'all')).toHaveLength(60);
  });

  it('con pocas semanas enseña las que hay', () => {
    expect(weeksOf(weeks.slice(0, 4), '3months')).toHaveLength(4);
  });

  it('la semana sin entrenar no se salta', () => {
    const result = weeksOf(weeks, 'year');
    expect(result.find((week) => week.weekStart === 'w30')?.durationMinutes).toBe(0);
  });
});

describe('weekValue', () => {
  it('saca el dato elegido', () => {
    const week = { weekStart: 'w', volume: 1200, durationMinutes: 150, repetitions: 100 };
    expect(weekValue(week, 'duration')).toBe(150);
    expect(weekValue(week, 'volume')).toBe(1200);
    expect(weekValue(week, 'repetitions')).toBe(100);
  });
});

describe('formatMinutes', () => {
  it('escribe horas y minutos', () => {
    expect(formatMinutes(180)).toBe('3 h');
    expect(formatMinutes(90)).toBe('1 h 30 min');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(0)).toBe('0 min');
  });
});
