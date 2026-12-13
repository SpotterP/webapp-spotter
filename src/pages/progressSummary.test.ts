import { describe, expect, it } from 'vitest';
import type { ProgressSummary } from '../types';
import { isSummaryEmpty, weekPoints } from './progressSummary';

// Las fechas se crean en la hora local, así las pruebas valen en cualquier zona horaria

const summary: ProgressSummary = {
  streak: 3,
  weeklyStreak: 2,
  weekSessions: 1,
  weeklyGoal: 3,
  records: [{ exercise: { _id: 'e1', name: 'Sentadilla' }, weight: 85, date: '2026-12-02T17:30:00.000Z' }],
  weeks: [
    { weekStart: '2026-11-23', volume: 1800, durationMinutes: 120, repetitions: 80 },
    { weekStart: '2026-11-30', volume: 2400, durationMinutes: 180, repetitions: 110 },
  ],
};

describe('isSummaryEmpty', () => {
  it('sin racha, récords ni semanas no hay nada que enseñar', () => {
    expect(isSummaryEmpty({ streak: 0, weeklyStreak: 0, weekSessions: 0, weeklyGoal: 3, records: [], weeks: [] })).toBe(true);
  });

  it('con entrenamientos sí hay', () => {
    expect(isSummaryEmpty(summary)).toBe(false);
  });
});

describe('weekPoints', () => {
  it('saca un punto por semana, en orden, con el volumen como valor', () => {
    const points = weekPoints(summary.weeks, (date) => date.toDateString());

    expect(points.map((p) => p.y)).toEqual([1800, 2400]);
    expect(points[0].x).toBeLessThan(points[1].x);
  });

  it('el lunes se lee como día local, sin saltar de día', () => {
    const [first] = weekPoints(summary.weeks, (date) => `${date.getDate()}/${date.getMonth() + 1}`);

    expect(first.x).toBe(new Date(2026, 10, 23).getTime());
    expect(first.dateLabel).toBe('23/11');
  });

  it('el texto extra del tooltip sale de la semana', () => {
    const [first] = weekPoints(summary.weeks, () => '', (week) => `${week.volume} kg`);

    expect(first.detail).toBe('1800 kg');
  });

  it('sin semanas no hay puntos', () => {
    expect(weekPoints([], () => '')).toEqual([]);
  });
});
