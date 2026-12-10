import { LANGUAGES, useI18n } from '../i18n';
import type { DayOfWeek, Workout } from '../types';
import { dayOfWeekOf, monthCells } from '../pages/calendarDays';

// Un mes del calendario donde se puede elegir un día. Cada día sale con el número y, debajo, las
// rutinas asignadas a ese día de la semana: los entrenados llevan ✓ y fondo teñido, los planificados
// borde discontinuo, hoy borde amarillo y el elegido relleno de amarillo. Si hay un error, se enseña
// el mensaje en vez de un calendario.
interface Props {
  month: Date;
  trainedDays: string[];
  error: string | null;
  onPrevious: () => void;
  onNext: () => void;
  // Las rutinas por día de la semana (null mientras cargan)
  week: Record<DayOfWeek, Workout[]> | null;
  // El día elegido y el de hoy, como AAAA-MM-DD
  selected: string;
  todayKey: string;
  onSelect: (date: string) => void;
}

export function TrainedMonth({
  month,
  trainedDays,
  error,
  onPrevious,
  onNext,
  week,
  selected,
  todayKey,
  onSelect,
}: Props) {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long' }).format(month);
  // Las iniciales de los días de lunes a domingo (el 5 de enero de 2026 fue lunes)
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2026, 0, 5 + i)),
  );
  const dayLabel = (date: Date) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(date);

  const cells = monthCells(month, trainedDays);
  // Los días antes del día 1 y después del último son del mes de al lado: se ven atenuados y no se
  // pueden elegir, así la rejilla queda de filas completas
  const blanks = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevLast = new Date(year, monthIndex, 0).getDate();
  const before = Array.from({ length: blanks }, (_, i) =>
    new Date(year, monthIndex - 1, prevLast - blanks + 1 + i),
  );
  const after = Array.from({ length: (7 - ((blanks + daysInMonth) % 7)) % 7 }, (_, i) =>
    new Date(year, monthIndex + 1, i + 1),
  );

  // Las rutinas del día de la semana de una fecha, con sus nombres, para la etiqueta de la casilla
  const routineNames = (date: Date) =>
    week ? week[dayOfWeekOf(date)].map((workout) => workout.name).join(', ') : '';

  const outDay = (date: Date) => (
    <li key={`out-${date.getTime()}`}>
      <button type="button" className="mcal-day is-out" disabled aria-label={dayLabel(date)}>
        <b>{date.getDate()}</b>
      </button>
    </li>
  );

  return (
    <section className="card mcal-month" aria-labelledby="mcal-month-title">
      <div className="mcal-month__head">
        <button type="button" className="mcal-month__nav" aria-label={t('calendar.prevMonth')} onClick={onPrevious}>
          ‹
        </button>
        <h2 id="mcal-month-title" className="mcal-month__title">
          {monthName} <span className="mcal-month__year">{year}</span>
        </h2>
        <button type="button" className="mcal-month__nav" aria-label={t('calendar.nextMonth')} onClick={onNext}>
          ›
        </button>
      </div>

      {error ? (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      ) : (
        <ul className="mcal-grid" aria-labelledby="mcal-month-title">
          {weekdays.map((letter, i) => (
            <li key={i} className="mcal-grid__weekday" aria-hidden="true">
              {letter}
            </li>
          ))}
          {before.map(outDay)}
          {cells.map((cell) => {
            if (!cell) return null;
            const date = new Date(year, monthIndex, cell.day);
            const names = routineNames(date);
            const isSelected = cell.date === selected;
            const isToday = cell.date === todayKey;
            const label = `${dayLabel(date)}${names ? `, ${names}` : `, ${t('plan.rest')}`}${
              cell.trained ? `, ${t('plan.trained')}` : ''
            }${isToday ? `, ${t('calendar.today')}` : ''}`;
            return (
              <li key={cell.date}>
                <button
                  type="button"
                  className={`mcal-day${cell.trained ? ' is-trained' : ''}${
                    names && !cell.trained ? ' is-planned' : ''
                  }${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                  aria-label={label}
                  aria-pressed={isSelected}
                  onClick={() => onSelect(cell.date)}
                >
                  <b>{cell.day}</b>
                  <small>{cell.trained ? `✓ ${names}` : names}</small>
                </button>
              </li>
            );
          })}
          {after.map(outDay)}
        </ul>
      )}
    </section>
  );
}