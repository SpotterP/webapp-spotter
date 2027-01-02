/** Los kilos que le faltan para su objetivo, siempre en positivo: da igual si quiere bajar o subir.
 *  0 es que ha llegado. Es null si no tiene objetivo o si todavía no sabe cuánto pesa. */
export function weightGoalLeft(goalKg: number | undefined, weightKg: number | undefined): number | null {
  if (goalKg === undefined || weightKg === undefined) return null;
  return Math.round(Math.abs(goalKg - weightKg) * 10) / 10;
}

/** Un peso en kg con la coma del idioma y sin ceros de más: 4, 1,5, 62,5 */
export function formatKg(value: number, locale = 'es-ES'): string {
  return value.toLocaleString(locale, { maximumFractionDigits: 1, useGrouping: false });
}
