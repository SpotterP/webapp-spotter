import type { BodyWeight } from '../types';

/** Los límites que acepta la API, en kg (más de 0 y hasta 500). */
export const MAX_KG = 500;

/** Lee el peso escrito (vale con coma o con punto). Devuelve null si no vale. */
export function readWeight(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() && Number.isFinite(value) && value > 0 && value <= MAX_KG ? value : null;
}

/** La evolución del peso, del día más viejo al más nuevo (la API los manda al revés). */
export function weightSeries(list: BodyWeight[]): { date: string; value: number }[] {
  return list.map((item) => ({ date: item.date, value: item.weightKg })).sort((a, b) => a.date.localeCompare(b.date));
}
