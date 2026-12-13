import { FIGURE_CATEGORIES } from '../components/bodyFigure';
import type { MuscleRank } from '../types';

// Rangos de fuerza relativa por grupo muscular, de menor a mayor (los mismos que calcula la API).
// Cada rango lleva su color; el nombre se escribe siempre al lado para no depender solo del color.
export const RANK_ORDER = ['Principiante', 'Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'] as const;
export type RankName = (typeof RANK_ORDER)[number];

export const RANK_COLORS: Record<RankName, string> = {
  Principiante: '#8b8a80',
  Bronce: '#cd7f32',
  Plata: '#c0c4cc',
  Oro: '#ffd012',
  Platino: '#7fe3d8',
  Diamante: '#6cb6ff',
};

// Mínimo de cada rango (igual que en la API), para calcular la barra
const RANK_FLOOR: Record<RankName, number> = {
  Principiante: 0,
  Bronce: 0.5,
  Plata: 0.75,
  Oro: 1,
  Platino: 1.5,
  Diamante: 2,
};

// Solo los grupos que salen en la figura (la API también devuelve cardio) y en este orden
export function figureRanks(muscles: MuscleRank[]): MuscleRank[] {
  return FIGURE_CATEGORIES.flatMap((category) => muscles.filter((muscle) => muscle.category === category));
}

// Cuánto le falta a un grupo para el siguiente rango, en veces su peso corporal (por ejemplo 0,25).
// null si ya está en el máximo o no tiene rango.
export function missingStrength(rank: MuscleRank): number | null {
  if (rank.status !== 'ready' || !rank.nextRank || rank.relativeStrength === null) return null;
  return Math.round((rank.nextRank.minimum - rank.relativeStrength) * 100) / 100;
}

// Cuánto de la barra se llena hacia el siguiente rango, de 0 a 1. Con el rango máximo, llena.
export function rankProgress(rank: MuscleRank): number {
  if (rank.status !== 'ready' || rank.relativeStrength === null || !rank.rank) return 0;
  if (!rank.nextRank) return 1;
  const current = RANK_FLOOR[rank.rank as RankName] ?? 0;
  const span = rank.nextRank.minimum - current;
  return Math.min(1, Math.max(0, (rank.relativeStrength - current) / span));
}
