import type { ExerciseCategory } from '../types';

// Los músculos de la figura del cuerpo y el grupo (categoría) al que pertenece cada uno.
// Son los mismos 21 ids que tienen los dibujos de src/assets/body/body-front.svg y body-back.svg,
// y los mismos que usa la app (app-spotter/lib/models/body_muscles.dart). Los nombres visibles están
// en src/i18n (claves `body.muscle.*`). El color se decide por grupo: cada músculo hereda el de su categoría.
export const BODY_MUSCLES = {
  UPPER_CHEST: 'CHEST',
  LOWER_CHEST: 'CHEST',
  ABS: 'CORE',
  OBLIQUES: 'CORE',
  SERRATUS: 'CORE',
  FRONT_DELTS: 'SHOULDERS',
  SIDE_DELTS: 'SHOULDERS',
  REAR_DELTS: 'SHOULDERS',
  BICEPS: 'ARMS',
  TRICEPS: 'ARMS',
  FOREARMS: 'ARMS',
  TRAPS: 'BACK',
  UPPER_BACK: 'BACK',
  LATS: 'BACK',
  LOWER_BACK: 'BACK',
  GLUTES: 'LEGS',
  QUADS: 'LEGS',
  HAMSTRINGS: 'LEGS',
  ADDUCTORS: 'LEGS',
  CALVES: 'LEGS',
  SOLEUS: 'LEGS',
} as const satisfies Record<string, ExerciseCategory>;

export type MuscleId = keyof typeof BODY_MUSCLES;

export function isMuscleId(id: string): id is MuscleId {
  return id in BODY_MUSCLES;
}

// Los grupos que tienen músculo en la figura (el cardio no tiene)
export const FIGURE_CATEGORIES = ['CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'] as const;

// Los ids de los músculos de un grupo
export function musclesOf(category: ExerciseCategory): MuscleId[] {
  return (Object.keys(BODY_MUSCLES) as MuscleId[]).filter((id) => BODY_MUSCLES[id] === category);
}

// Un trazo del dibujo: su `d` y si es la mitad derecha (la izquierda en espejo)
export interface BodyPart {
  d: string;
  mirrored: boolean;
}

// Lo que sale de leer un SVG de la figura: el fondo (cuerpo, contorno, piel y detalles) y un músculo por id,
// en el orden en que se dibujan (el último queda encima)
export interface BodyShapes {
  silhouette: BodyPart[];
  edge: BodyPart[];
  skin: BodyPart[];
  detail: BodyPart[];
  muscles: Array<{ id: MuscleId; parts: BodyPart[] }>;
}

// Cada <path id="..." [transform="..."] d="..."/> del SVG. La mitad derecha lleva
// transform="translate(200 0) scale(-1 1)": es la izquierda en espejo, así que un id sale dos veces.
const PATH_TAG = /<path\s+id="([^"]+)"(\s+transform="[^"]*")?\s+d="([^"]+)"\s*\/>/g;

// Lee un SVG de la figura. Los ids que no son músculos ni fondo se ignoran
export function parseBodyShapes(svg: string): BodyShapes {
  const shapes: BodyShapes = { silhouette: [], edge: [], skin: [], detail: [], muscles: [] };
  const muscles = new Map<MuscleId, BodyPart[]>();

  for (const match of svg.matchAll(PATH_TAG)) {
    const [, id, transform, d] = match;
    const part = { d, mirrored: Boolean(transform) };

    if (id === 'silhouette') shapes.silhouette.push(part);
    else if (id === 'silhouette-edge') shapes.edge.push(part);
    else if (id === 'skin') shapes.skin.push(part);
    else if (id === 'detail') shapes.detail.push(part);
    else if (isMuscleId(id)) {
      const parts = muscles.get(id) ?? [];
      parts.push(part);
      muscles.set(id, parts);
    }
  }

  shapes.muscles = [...muscles].map(([id, parts]) => ({ id, parts }));
  return shapes;
}

// Series que hacen falta para llegar a cada tono (1 a 4). El mes pide más porque tiene más entrenamientos.
// Son los mismos umbrales que la app (app-spotter/lib/models/period_muscles.dart)
export const INTENSITY_STEPS = {
  week: [1, 4, 7, 10],
  month: [1, 9, 17, 25],
} as const;

export type IntensityPeriod = keyof typeof INTENSITY_STEPS;

// Tono de un grupo según sus series: 0 (sin entrenar, gris) y de 1 (suave) a 4 (fuerte)
export function intensityLevel(sets: number, period: IntensityPeriod): 0 | 1 | 2 | 3 | 4 {
  let level = 0;
  INTENSITY_STEPS[period].forEach((step, index) => {
    if (sets >= step) level = index + 1;
  });
  return level as 0 | 1 | 2 | 3 | 4;
}

// Los textos de la escala de la leyenda: "1-3", "4-6", "7-9" y "10+" en la semana
export function intensityRanges(period: IntensityPeriod): string[] {
  const steps = INTENSITY_STEPS[period];
  return steps.map((step, index) => (index < steps.length - 1 ? `${step}-${steps[index + 1] - 1}` : `${step}+`));
}

// Los tonos con que se puede pintar un grupo en la figura. Un grupo sin tono se ve en gris.
// Los colores están en src/styles/index.css (--figure-*), para el tema claro y el oscuro.
// Modo "entrenado": 4 tonos del amarillo de Spotter, del más suave al más fuerte
export type TrainedTone = 'level1' | 'level2' | 'level3' | 'level4';
// Modo "recuperación": rojo (cargado), naranja (casi recuperado) y verde (recuperado)
export type RecoveryTone = 'loaded' | 'almost' | 'recovered';
export type BodyTone = TrainedTone | RecoveryTone;

// El tono "entrenado" de cada grupo según sus series. Los grupos sin series y el cardio (sin músculo) no salen
export function trainedTones(
  groups: ReadonlyArray<{ category: string; sets: number }>,
  period: IntensityPeriod,
): Partial<Record<ExerciseCategory, BodyTone>> {
  const tones: Partial<Record<ExerciseCategory, BodyTone>> = {};
  for (const group of groups) {
    const level = intensityLevel(group.sets, period);
    if (level > 0 && (FIGURE_CATEGORIES as readonly string[]).includes(group.category)) {
      tones[group.category as ExerciseCategory] = `level${level}` as BodyTone;
    }
  }
  return tones;
}
