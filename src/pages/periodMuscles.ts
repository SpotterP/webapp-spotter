// Los dos periodos que se pueden ver en Progreso: el actual, semana o mes
export type MusclePeriod = 'week' | 'month';

// Un periodo con su principio (incluido) y su fin (excluido), en la hora del navegador
export interface PeriodRange {
  from: Date;
  to: Date;
}

// El periodo en curso. La semana va del lunes a las 00:00 al lunes siguiente a las 00:00, y el mes es el mes
// natural. Se construye con new Date(año, mes, día) y no sumando milisegundos, para que un cambio de hora no lo
// desplace. Como `to` no entra, un entrenamiento del domingo a las 23:50 cuenta en la semana que acaba y el del
// lunes a las 00:10 en la siguiente. Es lo mismo que hace la app (app-spotter/lib/models/period_muscles.dart).
export function periodRange(period: MusclePeriod, now: Date): PeriodRange {
  if (period === 'week') {
    // getDay(): domingo = 0, lunes = 1... Los días que han pasado desde el lunes
    const sinceMonday = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - sinceMonday);
    return { from: monday, to: new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7) };
  }
  return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: new Date(now.getFullYear(), now.getMonth() + 1, 1) };
}

// El último día del periodo (el domingo de la semana, el último día del mes), para escribir "30 nov – 6 dic"
export function lastDay(range: PeriodRange): Date {
  return new Date(range.to.getFullYear(), range.to.getMonth(), range.to.getDate() - 1);
}
