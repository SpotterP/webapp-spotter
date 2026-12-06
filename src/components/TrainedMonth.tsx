import { LANGUAGES, useI18n } from '../i18n';
import { monthCells } from '../pages/calendarDays';

// Un mes del calendario con los días entrenados marcados. Si hay un error, se enseña el mensaje en vez de
// un calendario sin marcas.
interface Props {
  month: Date;
  trainedDays: string[];
  error: string | null;
  onPrevious: () => void;
  onNext: () => void;
}

export function TrainedMonth({ month, trainedDays, error, onPrevious, onNext }: Props) {
  const { t, lang } = useI18n();
  const locale = LANGUAGES[lang].locale;
  const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month);
  // Las iniciales de lunes a domingo (el 5 de enero de 2026 fue lunes)
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(new Date(2026, 0, 5 + i)),
  );

  return (
    <section className="card trained-month" aria-labelledby="trained-month-title">
      <div className="trained-month__head">
        <button type="button" className="btn" aria-label={t('calendar.prevMonth')} onClick={onPrevious}>
          ‹
        </button>
        <h2 id="trained-month-title" className="display-sm">
          {title}
        </h2>
        <button type="button" className="btn" aria-label={t('calendar.nextMonth')} onClick={onNext}>
          ›
        </button>
      </div>

      {error ? (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      ) : (
        <ul className="trained-month__grid" aria-label={t('calendar.trainedTitle')}>
          {weekdays.map((letter, i) => (
            <li key={i} className="trained-month__weekday" aria-hidden="true">
              {letter}
            </li>
          ))}
          {monthCells(month, trainedDays).map((cell, i) =>
            cell ? (
              <li
                key={cell.date}
                className={`trained-month__day${cell.trained ? ' is-trained' : ''}`}
                aria-label={cell.trained ? t('calendar.trainedDay', { n: cell.day }) : String(cell.day)}
              >
                {cell.day}
              </li>
            ) : (
              <li key={`blank-${i}`} aria-hidden="true" />
            ),
          )}
        </ul>
      )}
    </section>
  );
}
