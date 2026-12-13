import { FIGURE_CATEGORIES } from '../components/bodyFigure';

// Recuperación muscular por tiempo: cuánto ha pasado desde la última vez que se entrenó cada grupo,
// comparado con lo que suele tardar en recuperarse. Es la misma regla que la app (lib/models/recovery.dart).
// Son heurísticas de entrenamiento, no ciencia exacta: los grupos grandes tardan de 48 a 72 h (se usa 72 h)
// y los pequeños de 24 a 48 h (se usa 48 h).

export type FigureCategory = (typeof FIGURE_CATEGORIES)[number];

// Horas que tarda en recuperarse cada grupo. El cardio no tiene músculo en la figura y no se pinta
export const RECOVERY_HOURS: Record<FigureCategory, number> = {
  CHEST: 72,
  BACK: 72,
  LEGS: 72,
  SHOULDERS: 48,
  ARMS: 48,
  CORE: 48,
};

// Solo se miran los últimos 7 días: lo de antes cuenta como "sin entrenar"
export const RECOVERY_DAYS = 7;
const HOUR = 60 * 60 * 1000;

// rojo: cargado, hoy no toca; naranja: casi recuperado, se puede entrenar suave;
// verde: recuperado, toca entrenarlo; gris: sin entrenar en los últimos 7 días
export type RecoveryState = 'loaded' | 'almost' | 'recovered' | 'untrained';

export interface GroupRecovery {
  category: FigureCategory;
  state: RecoveryState;
  // Horas desde la última vez (null si no se ha entrenado en los últimos 7 días)
  hoursSince: number | null;
  // Horas que faltan para estar recuperado, redondeadas hacia arriba (0 si ya lo está o no se ha entrenado)
  hoursLeft: number;
  // Lo que tarda este grupo en recuperarse
  window: number;
}

// El estado de un grupo según la última vez que se entrenó (f = horas desde entonces / horas de su ventana):
// f < 0,5 cargado; 0,5 ≤ f < 1 casi recuperado; f ≥ 1 recuperado. Sin fecha, o hace más de 7 días, sin entrenar.
// Una fecha en el futuro (un reloj adelantado) cuenta como recién entrenado.
export function groupRecovery(category: FigureCategory, lastDate: Date | string | null | undefined, now: Date): GroupRecovery {
  const window = RECOVERY_HOURS[category];
  const untrained: GroupRecovery = { category, state: 'untrained', hoursSince: null, hoursLeft: 0, window };
  if (!lastDate) return untrained;

  const last = new Date(lastDate).getTime();
  if (Number.isNaN(last)) return untrained;

  const hoursSince = Math.max(0, (now.getTime() - last) / HOUR);
  if (hoursSince > RECOVERY_DAYS * 24) return untrained;

  const f = hoursSince / window;
  const state: RecoveryState = f < 0.5 ? 'loaded' : f < 1 ? 'almost' : 'recovered';
  return { category, state, hoursSince, hoursLeft: Math.max(0, Math.ceil(window - hoursSince)), window };
}

// El estado de los 6 grupos de la figura, siempre en el mismo orden, a partir de los grupos entrenados
// (lo que devuelve GET /users/me/progress/muscles). Los que no salen se quedan en gris.
export function recoveryByGroup(groups: ReadonlyArray<{ category: string; lastDate: string }>, now: Date): GroupRecovery[] {
  return FIGURE_CATEGORIES.map((category) =>
    groupRecovery(category, groups.find((group) => group.category === category)?.lastDate, now),
  );
}

// El rango que se pide a la API: los últimos 7 días, hasta un minuto después de ahora (para no dejar fuera
// un entrenamiento que se acaba de guardar con la hora del servidor un poco por delante)
export function recoveryRange(now: Date): { from: Date; to: Date } {
  return { from: new Date(now.getTime() - RECOVERY_DAYS * 24 * HOUR), to: new Date(now.getTime() + 60 * 1000) };
}
