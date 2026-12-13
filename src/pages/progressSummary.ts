import type { ChartPoint } from '../components/LineChart';
import type { ProgressSummary } from '../types';

// Sin ningún entrenamiento no hay nada que enseñar en el resumen (la mascota sale siempre, aunque sea un huevo)
export function isSummaryEmpty(summary: ProgressSummary): boolean {
  return summary.weeklyStreak === 0 && summary.records.length === 0 && summary.weeks.length === 0;
}

// Un punto de la gráfica por semana. El lunes llega como AAAA-MM-DD y se lee como día local (con la hora
// a las 00:00 local, no UTC), para que el día que se escribe sea el mismo en cualquier zona horaria.
// `label` escribe la fecha del lunes y `detail` el texto de una línea más del tooltip.
export function weekPoints(
  weeks: ProgressSummary['weeks'],
  label: (date: Date) => string,
  detail?: (week: ProgressSummary['weeks'][number]) => string,
): ChartPoint[] {
  return weeks.map((week) => {
    const [year, month, day] = week.weekStart.split('-').map(Number);
    const monday = new Date(year, month - 1, day);

    return { x: monday.getTime(), y: week.volume, dateLabel: label(monday), detail: detail?.(week) };
  });
}
