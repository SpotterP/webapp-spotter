import { describe, expect, it } from 'vitest';
import type { Meal, MealTime } from '../types';
import { dayMacros, formatGrams, goalStatus, groupByMealTime, macroShare, mealCalories, parseGrams, todayLocal } from './mealsMath';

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

describe('dayMacros', () => {
  const conMacros = (id: string, protein?: number, carbs?: number, fat?: number): Meal => ({
    _id: id,
    grams: 150,
    date: '2026-12-05',
    calories: 248,
    protein,
    carbs,
    fat,
  });

  it('usa los totales de la API cuando vienen', () => {
    const day = { meals: [conMacros('1', 46.5, 0, 5.4)], totalProtein: 46.5, totalCarbs: 0, totalFat: 5.4 };

    expect(dayMacros(day)).toEqual({ protein: 46.5, carbs: 0, fat: 5.4 });
  });

  it('si la API no trae totales, suma las comidas', () => {
    const day = { meals: [conMacros('1', 46.5, 0, 5.4), conMacros('2', 5.4, 56.4, 0.6)] };

    expect(dayMacros(day)).toEqual({ protein: 51.9, carbs: 56.4, fat: 6 });
  });

  it('las comidas sin macros suman 0, sin inventar valores', () => {
    expect(dayMacros({ meals: [conMacros('1'), conMacros('2', 10)] })).toEqual({ protein: 10, carbs: 0, fat: 0 });
    expect(dayMacros({ meals: [] })).toEqual({ protein: 0, carbs: 0, fat: 0 });
  });
});

describe('macroShare', () => {
  it('da la parte de cada macro de los gramos del día', () => {
    const totals = { protein: 50, carbs: 100, fat: 50 };

    expect(macroShare(50, totals)).toBe(25);
    expect(macroShare(100, totals)).toBe(50);
  });

  it('sin nada apuntado no llena ninguna barra', () => {
    expect(macroShare(0, { protein: 0, carbs: 0, fat: 0 })).toBe(0);
  });
});

describe('formatGrams', () => {
  it('enseña los gramos enteros tal cual y una décima como mucho', () => {
    expect(formatGrams(0, 'es-ES')).toBe('0');
    expect(formatGrams(150, 'en-GB')).toBe('150');
    expect(formatGrams(5.44, 'es-ES')).toBe('5,4');
    expect(formatGrams(46.95, 'es-ES')).toBe('47');
  });

  it('usa el separador decimal del idioma activo: coma en es y ca, punto en inglés', () => {
    expect(formatGrams(46.5, 'es-ES')).toBe('46,5');
    expect(formatGrams(46.5, 'ca-ES')).toBe('46,5');
    expect(formatGrams(46.5, 'en-GB')).toBe('46.5');
  });

  it('no mete separador de miles, que cambiaría lo que ya se veía', () => {
    expect(formatGrams(1500, 'es-ES')).toBe('1500');
    expect(formatGrams(5000, 'en-GB')).toBe('5000');
  });
});
