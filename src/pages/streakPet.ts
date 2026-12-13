// Las etapas de la mascota, de la más pequeña a la más grande
export const PET_STAGES = ['egg', 'baby', 'young', 'adult', 'champion'] as const;

export type PetStage = (typeof PET_STAGES)[number];

// Un icono por etapa, hasta que el equipo ponga los dibujos
export const PET_ICONS: Record<PetStage, string> = {
  egg: '🥚',
  baby: '🐣',
  young: '🐥',
  adult: '🐓',
  champion: '🦅',
};

// La etapa según las semanas de racha: 0 huevo, 1 cría, 2-3 joven, 4-7 adulta y 8 o más campeona
export function petStage(weeks: number): PetStage {
  if (weeks >= 8) return 'champion';
  if (weeks >= 4) return 'adult';
  if (weeks >= 2) return 'young';
  if (weeks >= 1) return 'baby';
  return 'egg';
}

// Si la mascota ha crecido desde la última vez que se vio. La primera vez (sin etapa guardada) no hay aviso
export function petGrew(before: string | null, now: PetStage): boolean {
  const index = PET_STAGES.findIndex((stage) => stage === before);
  return index !== -1 && PET_STAGES.indexOf(now) > index;
}
