import type { BodyMeasurement, Measure } from '../types';

/** Las medidas que se pueden apuntar, en el orden en que se enseñan. */
export const MEASURES: Measure[] = ['chestCm', 'waistCm', 'hipsCm', 'armCm', 'thighCm'];

/** Los límites que acepta la API, en cm. */
export const MIN_CM = 10;
export const MAX_CM = 300;

export type MeasureFields = Partial<Record<Measure, string>>;

/**
 * Lee lo escrito en el formulario (vale con coma o con punto). Devuelve las medidas rellenadas,
 * o la primera que no vale, o `empty` si no se ha escrito ninguna.
 */
export function readMeasures(
  fields: MeasureFields,
): { values: Partial<Record<Measure, number>> } | { invalid: Measure } | { empty: true } {
  const values: Partial<Record<Measure, number>> = {};

  for (const measure of MEASURES) {
    const text = (fields[measure] ?? '').trim().replace(',', '.');
    if (!text) continue;

    const value = Number(text);
    if (!Number.isFinite(value) || value < MIN_CM || value > MAX_CM) return { invalid: measure };
    values[measure] = value;
  }

  return Object.keys(values).length > 0 ? { values } : { empty: true };
}

/** Las medidas que se han apuntado alguna vez: solo de esas hay gráfica. */
export function measuredOnes(list: BodyMeasurement[]): Measure[] {
  return MEASURES.filter((measure) => list.some((item) => item[measure] !== undefined));
}

/** La evolución de una medida, del día más viejo al más nuevo (la API los manda al revés). */
export function measureSeries(list: BodyMeasurement[], measure: Measure): { date: string; value: number }[] {
  return list
    .flatMap((item) => (item[measure] === undefined ? [] : [{ date: item.date, value: item[measure] }]))
    .sort((a, b) => a.date.localeCompare(b.date));
}
