import type { MuscleComparison } from '../types';

// Ninguna de las dos ha entrenado en el periodo: la página enseña un mensaje en vez de las barras vacías
export function isComparisonEmpty(data: MuscleComparison): boolean {
  return data.muscles.every((muscle) => muscle.me === 0 && muscle.friend === 0);
}

// El volumen más alto de toda la comparación: la barra más larga ocupa el ancho entero
export function maxVolume(data: MuscleComparison): number {
  return Math.max(0, ...data.muscles.flatMap((muscle) => [muscle.me, muscle.friend]));
}

// El ancho de una barra (de 0 a 100) respecto a la más larga
export function barPercent(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.round((value / max) * 100);
}
