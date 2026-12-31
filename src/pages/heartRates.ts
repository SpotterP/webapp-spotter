import type { HeartRate } from '../types';

/** Los límites que acepta la API, en latidos por minuto. */
export const MIN_BPM = 30;
export const MAX_BPM = 220;

/** Lee las pulsaciones escritas. Solo vale un entero entre 30 y 220; si no, devuelve null. */
export function readBpm(text: string): number | null {
  const clean = text.trim();
  if (!/^\d+$/.test(clean)) return null;
  const value = Number(clean);
  return value >= MIN_BPM && value <= MAX_BPM ? value : null;
}

/** La evolución de las pulsaciones, del día más viejo al más nuevo (la API las manda al revés). */
export function heartRateSeries(list: HeartRate[]): { date: string; value: number }[] {
  return list.map((item) => ({ date: item.date, value: item.bpm })).sort((a, b) => a.date.localeCompare(b.date));
}
