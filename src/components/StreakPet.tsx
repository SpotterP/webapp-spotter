import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n';
import { petIcon } from '../pages/petCatalog';
import { PET_ICONS, petGrew, petStage } from '../pages/streakPet';
import type { PetSpecies, ProgressSummary } from '../types';

interface StreakPetProps {
  summary: ProgressSummary;
}

// La mascota que crece con las semanas seguidas cumpliendo el objetivo de entrenos (weeklyStreak).
// Sin racha es un huevo. Un día de descanso no le afecta: solo cuentan las semanas.
// Si ha crecido desde la última vez que se abrió Progreso, avisa.
export function StreakPet({ summary }: StreakPetProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const stage = petStage(summary.weeklyStreak);
  const stageName = t(`progress.pet.stage.${stage}`);
  const key = `spotter.petStage.${user?._id}`;
  const [chosenPet, setChosenPet] = useState<PetSpecies | null>(null);

  // La última etapa que vio Marta se guarda en el navegador, una por usuario. Se lee al abrir la pantalla
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  // Si la etapa cambia con la pantalla abierta (por ejemplo, al guardar un entreno), la anterior pasa a ser la vista
  const [current, setCurrent] = useState(stage);
  if (current !== stage) {
    setSeen(current);
    setCurrent(stage);
  }
  const grew = petGrew(seen, stage);

  // Carga en silencio la especie elegida por el usuario; si falla o no tiene, se usa el icono genérico
  useEffect(() => {
    let cancelled = false;
    api
      .myPet()
      .then(({ pet }) => {
        if (!cancelled) setChosenPet(pet);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Y se guarda la de ahora, para que el aviso salga una sola vez
  useEffect(() => {
    try {
      localStorage.setItem(key, stage);
    } catch {
      // Sin almacenamiento (modo privado), la mascota se ve igual pero sin aviso
    }
  }, [key, stage]);

  const icon = chosenPet && stage !== 'egg' ? petIcon(chosenPet.id) : PET_ICONS[stage];
  const title = chosenPet && stage !== 'egg' ? `${chosenPet.name} · ${stageName}` : stageName;

  return (
    <div className="pet">
      <span className="pet__icon" role="img" aria-label={title}>
        {icon}
      </span>
      <div className="pet__text">
        <p className="display-sm pet__stage">{title}</p>
        <p className="body-sm">
          {t(summary.weeklyStreak === 1 ? 'progress.pet.streakOne' : 'progress.pet.streakMany', { n: summary.weeklyStreak })}
        </p>
        <p className="body-sm muted">
          {t(summary.weeklyStreak === 0 ? 'progress.pet.eggHint' : 'progress.pet.week', {
            done: summary.weekSessions,
            goal: summary.weeklyGoal,
          })}
        </p>
        {grew && (
          <p className="notice pet__grew" role="status">
            {t('progress.pet.grew', { stage: stageName })}
          </p>
        )}
      </div>
    </div>
  );
}
