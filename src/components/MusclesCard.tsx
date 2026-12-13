import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useI18n } from '../i18n';
import { PeriodMusclesCard } from './PeriodMusclesCard';
import { RecoveryCard } from './RecoveryCard';
import { tabFromKey } from './tabKeys';

interface MusclesCardProps {
  // Cambia cada vez que se vuelve a pedir el progreso: las dos pestañas vuelven a pedir sus datos
  refreshKey: unknown;
}

type Mode = 'trained' | 'recovery';
const MODES: Mode[] = ['trained', 'recovery'];

// La figura del cuerpo en Progreso, en una sola tarjeta con dos pestañas: "Trabajados" (músculos de la semana o
// del mes) y "Recuperación". Las dos se quedan montadas y una encima de la otra: así cada una guarda lo que ya
// cargó (no se vuelve a pedir al cambiar) y la tarjeta mide lo que la más alta, para que no salte al cambiar.
export function MusclesCard({ refreshKey }: MusclesCardProps) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>('trained');
  const tabs = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({});

  // Flechas, Inicio y Fin cambian de pestaña y le pasan el foco
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = tabFromKey(event.key, MODES.indexOf(mode), MODES.length);
    if (next === null) return;
    event.preventDefault();
    setMode(MODES[next]);
    tabs.current[MODES[next]]?.focus();
  }

  return (
    <section className="card muscles-card period-muscles" aria-labelledby="muscles-title">
      <div className="period-muscles__header">
        <h2 id="muscles-title" className="display-sm">
          {t('muscles.heading')}
        </h2>
        <div className="segmented" role="tablist" aria-label={t('muscles.mode')}>
          {MODES.map((option) => (
            <button
              key={option}
              ref={(element) => {
                tabs.current[option] = element;
              }}
              id={`muscles-tab-${option}`}
              type="button"
              role="tab"
              className={`button button--secondary button--small${mode === option ? ' is-active' : ''}`}
              aria-selected={mode === option}
              aria-controls={`muscles-panel-${option}`}
              tabIndex={mode === option ? 0 : -1}
              onClick={() => setMode(option)}
              onKeyDown={onKeyDown}
            >
              {t(option === 'trained' ? 'muscles.modeTrained' : 'muscles.modeRecovery')}
            </button>
          ))}
        </div>
      </div>

      <div className="muscles-panels">
        <PeriodMusclesCard
          refreshKey={refreshKey}
          id="muscles-panel-trained"
          tabId="muscles-tab-trained"
          active={mode === 'trained'}
        />
        <RecoveryCard
          refreshKey={refreshKey}
          id="muscles-panel-recovery"
          tabId="muscles-tab-recovery"
          active={mode === 'recovery'}
        />
      </div>
    </section>
  );
}
