// Cuentas de la página de Comidas.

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
