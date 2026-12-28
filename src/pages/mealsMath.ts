// Cuentas de la página de Comidas.
import { MEAL_TIMES } from '../types';
import type { DayMeals, Meal, MealTime } from '../types';

/** Los gramos máximos que acepta la API en una comida. */
export const MAX_GRAMS = 5000;

/** Calorías de una comida: kcal por 100 g × gramos / 100, redondeadas (igual que la API). */
export function mealCalories(caloriesPer100g: number, grams: number): number {
  return Math.round((caloriesPer100g * grams) / 100);
}

/** Convierte lo escrito en gramos ("150" o "150,5") en número. Devuelve null si no vale (vacío, 0, negativo o demasiado). */
export function parseGrams(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const grams = Number(clean);
  return grams > 0 && grams <= MAX_GRAMS ? grams : null;
}

/** La fecha de hoy en el ordenador del usuario, como AAAA-MM-DD (no en UTC: así una cena tarde cuenta para hoy). */
export function todayLocal(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Lo que queda para llegar al objetivo del día (`left`) o lo que se ha pasado (`over`). Con 0 justo, queda 0. */
export function goalStatus(total: number, goal: number): { kind: 'left' | 'over'; n: number } {
  return total > goal ? { kind: 'over', n: total - goal } : { kind: 'left', n: goal - total };
}

/** Una décima como mucho: media décima de gramo no le sirve a nadie y así no salen decimales raros. */
function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Los gramos de proteína, hidratos y grasa de un día. */
export interface MacroTotals {
  protein: number;
  carbs: number;
  fat: number;
}

/** Los macros del día: los totales de la API si vienen, y si no la suma de las comidas.
 * Las comidas y los alimentos sin macros suman 0: no se les inventa un valor. */
export function dayMacros(day: Pick<DayMeals, 'meals' | 'totalProtein' | 'totalCarbs' | 'totalFat'>): MacroTotals {
  const sum = (key: 'protein' | 'carbs' | 'fat') =>
    round1(day.meals.reduce((total, meal) => total + (typeof meal[key] === 'number' ? meal[key] : 0), 0));

  return {
    protein: day.totalProtein ?? sum('protein'),
    carbs: day.totalCarbs ?? sum('carbs'),
    fat: day.totalFat ?? sum('fat'),
  };
}

/** Qué parte del total de gramos del día es cada macro, en % (0 si todavía no hay nada apuntado).
 * Es lo que llena su barra: los tres gramos del día repartidos, sin inventar objetivos de nutrición. */
export function macroShare(value: number, totals: MacroTotals): number {
  const all = totals.protein + totals.carbs + totals.fat;
  return all > 0 ? Math.round((value / all) * 100) : 0;
}

/** Los gramos con una décima como mucho y el separador decimal del idioma activo (coma en es y ca,
 * punto en inglés): «46,5» / «46.5». Sin separador de miles, para no cambiar lo que ya se veía. */
export function formatGrams(value: number, locale: string): string {
  return round1(value).toLocaleString(locale, { maximumFractionDigits: 1, useGrouping: false });
}

/** Una franja del día con sus comidas y lo que suman. */
export interface MealGroup {
  time: MealTime;
  meals: Meal[];
  calories: number;
}

/** Junta las comidas por franja, en el orden desayuno, comida, cena y snack. Las franjas sin comidas no salen.
 * Una comida sin franja (apuntada antes de que existieran) cuenta como snack. */
export function groupByMealTime(meals: Meal[]): MealGroup[] {
  return MEAL_TIMES.map((time) => {
    const own = meals.filter((meal) => (meal.mealTime ?? 'snack') === time);
    return { time, meals: own, calories: own.reduce((sum, meal) => sum + meal.calories, 0) };
  }).filter((group) => group.meals.length > 0);
}
