import type { ProgressSummary } from '../types';

export type WeekMetric = 'duration' | 'volume' | 'repetitions';
export type WeekPeriod = '3months' | 'year' | 'all';

type Week = ProgressSummary['weeks'][number];

// Cuántas semanas enseña cada periodo (todo = todas las que hay)
const PERIOD_WEEKS: Record<WeekPeriod, number> = { '3months': 13, year: 52, all: Infinity };

// Las últimas semanas del periodo elegido. Las semanas sin entrenar vienen con ceros y se quedan: no se saltan.
export function weeksOf(weeks: Week[], period: WeekPeriod): Week[] {
  const count = PERIOD_WEEKS[period];
  return count >= weeks.length ? weeks : weeks.slice(weeks.length - count);
}

// El valor de una semana según el dato elegido
export function weekValue(week: Week, metric: WeekMetric): number {
  if (metric === 'duration') return week.durationMinutes;
  if (metric === 'volume') return week.volume;
  return week.repetitions;
}

// Los minutos escritos como horas: "3 h", "1 h 30 min" o "45 min"
export function formatMinutes(minutes: number): string {
  const total = Math.round(minutes);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
