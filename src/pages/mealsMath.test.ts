import { describe, expect, it } from 'vitest';
import type { Meal, MealTime } from '../types';
import { goalStatus, groupByMealTime, mealCalories, parseGrams, todayLocal } from './mealsMath';

describe('mealCalories', () => {
  it('calcula kcal por 100 g × gramos / 100, redondeando', () => {
    expect(mealCalories(165, 150)).toBe(248);
    expect(mealCalories(130, 200)).toBe(260);
    expect(mealCalories(884, 10)).toBe(88);
  });
});

describe('parseGrams', () => {
  it('acepta números positivos, con coma o punto', () => {
    expect(parseGrams('150')).toBe(150);
    expect(parseGrams(' 150,5 ')).toBe(150.5);
    expect(parseGrams('5000')).toBe(5000);
  });

  it('rechaza vacío, cero, negativos, texto y demasiado', () => {
    for (const text of ['', '  ', '0', '-5', 'mucho', '1 0', '5001']) {
      expect(parseGrams(text)).toBeNull();
    }
  });
});

describe('todayLocal', () => {
  it('da AAAA-MM-DD con ceros', () => {
    expect(todayLocal(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(todayLocal(new Date(2026, 11, 2))).toBe('2026-12-02');
  });
});

describe('goalStatus', () => {
  it('dice lo que queda para el objetivo', () => {
    expect(goalStatus(1800, 2500)).toEqual({ kind: 'left', n: 700 });
    expect(goalStatus(2500, 2500)).toEqual({ kind: 'left', n: 0 });
    expect(goalStatus(0, 2500)).toEqual({ kind: 'left', n: 2500 });
  });

  it('dice lo que se ha pasado', () => {
    expect(goalStatus(2800, 2500)).toEqual({ kind: 'over', n: 300 });
  });
});

describe('groupByMealTime', () => {
  const food = { _id: 'f', name: 'Avena', caloriesPer100g: 389 };
  const meal = (id: string, calories: number, mealTime?: MealTime): Meal => ({ _id: id, food, grams: 50, date: '2026-12-05', calories, mealTime });

  it('junta por franja en el orden del día y suma cada una', () => {
    const groups = groupByMealTime([meal('1', 100, 'comida'), meal('2', 200, 'desayuno'), meal('3', 50, 'comida'), meal('4', 80, 'snack')]);

    expect(groups.map((g) => [g.time, g.calories])).toEqual([
      ['desayuno', 200],
      ['comida', 150],
      ['snack', 80],
    ]);
  });

  it('no enseña las franjas vacías', () => {
    expect(groupByMealTime([meal('1', 100, 'desayuno')]).map((g) => g.time)).toEqual(['desayuno']);
    expect(groupByMealTime([])).toEqual([]);
  });

  it('una comida sin franja cuenta como snack', () => {
    expect(groupByMealTime([meal('1', 100)]).map((g) => g.time)).toEqual(['snack']);
  });
});
