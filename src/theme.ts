export type Theme = 'dark' | 'light';
export type VisualTheme = 'cromo' | 'neon' | 'pastel' | 'oceano';

export interface ThemePalette {
  bg: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkMuted: string;
  spot: string;
  spotPressed: string;
  onSpot: string;
  spotText: string;
  spotTint: string;
  accent2: string;
  success: string;
  danger: string;
  onDanger: string;
  cardTop: string;
  cardMid: string;
  cardEnd: string;
  edge: string;
  buttonTop: string;
  buttonMid: string;
  buttonBottom: string;
  onButton: string;
  buttonAltTop: string;
  buttonAltBottom: string;
  figureBody: string;
  figureSkin: string;
  figureSilhouette: string;
  figureEdge: string;
  figureIntensity: readonly [string, string, string, string];
  figureRecovery: readonly [string, string, string];
}

export interface VisualThemeOption {
  id: VisualTheme;
  signatureTheme: Theme;
  swatches: readonly [string, string, string];
}

const STORAGE_KEY = 'theme';
const VISUAL_STORAGE_KEY = 'visualTheme';

const listeners = new Set<() => void>();
const visualListeners = new Set<() => void>();

// Paletas exactas de los cuatro temas visuales en oscuro y claro (paridad con app_palette.dart).
export const THEME_PALETTES: Record<VisualTheme, Record<Theme, ThemePalette>> = {
  cromo: {
    dark: {
      bg: '#0a0a0c',
      surface: '#15161a',
      surfaceRaised: '#1f2026',
      border: '#2a2c31',
      borderStrong: '#6e7480',
      ink: '#f2f4f6',
      inkMuted: '#9aa0a8',
      spot: '#ffd012',
      spotPressed: '#e6b800',
      onSpot: '#12110d',
      spotText: '#ffd012',
      spotTint: '#2b2607',
      accent2: '#ffd012',
      success: '#3ad6b4',
      danger: '#ff7366',
      onDanger: '#12110d',
      cardTop: '#2b2e34',
      cardMid: '#141519',
      cardEnd: '#1d1f24',
      edge: '#3c3f46',
      buttonTop: '#ffe96b',
      buttonMid: '#f3c400',
      buttonBottom: '#ffd012',
      onButton: '#17140a',
      buttonAltTop: '#2e3138',
      buttonAltBottom: '#1a1c21',
      figureBody: '#3a3a35',
      figureSkin: '#2c2c28',
      figureSilhouette: '#0b0b0a',
      figureEdge: '#4a4a44',
      figureIntensity: ['#5c4c09', '#9b7c06', '#dcb00c', '#ffd84a'],
      figureRecovery: ['#ff5a4e', '#ffa23a', '#34cb86'],
    },
    light: {
      bg: '#eff1f4',
      surface: '#ffffff',
      surfaceRaised: '#f2f4f7',
      border: '#e4e8ed',
      borderStrong: '#78808f',
      ink: '#12151a',
      inkMuted: '#5f6875',
      spot: '#ffd012',
      spotPressed: '#e6b800',
      onSpot: '#12110d',
      spotText: '#725500',
      spotTint: '#fff3b5',
      accent2: '#725500',
      success: '#006b58',
      danger: '#b92718',
      onDanger: '#ffffff',
      cardTop: '#ffffff',
      cardMid: '#f8fafc',
      cardEnd: '#f2f5f8',
      edge: '#dde3ea',
      buttonTop: '#ffe96b',
      buttonMid: '#f3c400',
      buttonBottom: '#ffd012',
      onButton: '#17140a',
      buttonAltTop: '#ffffff',
      buttonAltBottom: '#f2f5f8',
      figureBody: '#dddcd6',
      figureSkin: '#cbcac3',
      figureSilhouette: '#b9b8b1',
      figureEdge: '#9e9d95',
      figureIntensity: ['#ffeea0', '#ffd84a', '#f5b300', '#d98600'],
      figureRecovery: ['#d7372b', '#f08a1c', '#23a26b'],
    },
  },
  neon: {
    dark: {
      bg: '#07070f',
      surface: '#10101e',
      surfaceRaised: '#191a2e',
      border: '#2a2b4a',
      borderStrong: '#7e82bc',
      ink: '#f2f3ff',
      inkMuted: '#a7abce',
      spot: '#00e5ff',
      spotPressed: '#00b8d4',
      onSpot: '#06131a',
      spotText: '#00e5ff',
      spotTint: '#0e2a3a',
      accent2: '#ff2bd6',
      success: '#3dffb0',
      danger: '#ff5c7a',
      onDanger: '#24060e',
      cardTop: '#1c1d36',
      cardMid: '#10101e',
      cardEnd: '#161728',
      edge: '#3a3c6e',
      buttonTop: '#66f0ff',
      buttonMid: '#00e5ff',
      buttonBottom: '#00c4e0',
      onButton: '#06131a',
      buttonAltTop: '#1c1d36',
      buttonAltBottom: '#161728',
      figureBody: '#3c3e60',
      figureSkin: '#191a2e',
      figureSilhouette: '#25263a',
      figureEdge: '#7e82bc',
      figureIntensity: ['#047687', '#02aec3', '#00e5ff', '#00b8d4'],
      figureRecovery: ['#ff5c7a', '#f08a1c', '#3dffb0'],
    },
    light: {
      bg: '#f4f5ff',
      surface: '#ffffff',
      surfaceRaised: '#eceeff',
      border: '#d4d8f5',
      borderStrong: '#5f6499',
      ink: '#0d0f24',
      inkMuted: '#4f5480',
      spot: '#00cfe8',
      spotPressed: '#00b0c6',
      onSpot: '#04171d',
      spotText: '#00758f',
      spotTint: '#e0f9ff',
      accent2: '#b8008f',
      success: '#007a63',
      danger: '#c4004b',
      onDanger: '#ffffff',
      cardTop: '#ffffff',
      cardMid: '#f7f8ff',
      cardEnd: '#eff1ff',
      edge: '#d4d8f5',
      buttonTop: '#5ce1f2',
      buttonMid: '#00cfe8',
      buttonBottom: '#00b8d4',
      onButton: '#04171d',
      buttonAltTop: '#ffffff',
      buttonAltBottom: '#eff1ff',
      figureBody: '#c2c5e0',
      figureSkin: '#eceeff',
      figureSilhouette: '#cfd1e6',
      figureEdge: '#5f6499',
      figureIntensity: ['#7ae2f4', '#3dd9ee', '#00cfe8', '#00b0c6'],
      figureRecovery: ['#c4004b', '#f08a1c', '#007a63'],
    },
  },
  pastel: {
    dark: {
      bg: '#1b1320',
      surface: '#251b2c',
      surfaceRaised: '#312338',
      border: '#453350',
      borderStrong: '#a88bbc',
      ink: '#fbeef5',
      inkMuted: '#c5aecb',
      spot: '#f7a8c4',
      spotPressed: '#ef92b3',
      onSpot: '#3a1027',
      spotText: '#f9b6ce',
      spotTint: '#3b2436',
      accent2: '#c9a7f5',
      success: '#6fe0b0',
      danger: '#ff7a9c',
      onDanger: '#2a0713',
      cardTop: '#35263e',
      cardMid: '#251b2c',
      cardEnd: '#2b2033',
      edge: '#4e3a5c',
      buttonTop: '#fbc0d5',
      buttonMid: '#f7a8c4',
      buttonBottom: '#ef92b3',
      onButton: '#3a1027',
      buttonAltTop: '#35263e',
      buttonAltBottom: '#2b2033',
      figureBody: '#5b4766',
      figureSkin: '#312338',
      figureSilhouette: '#3e3147',
      figureEdge: '#a88bbc',
      figureIntensity: ['#895e72', '#c0839b', '#f7a8c4', '#ef92b3'],
      figureRecovery: ['#ff7a9c', '#f08a1c', '#6fe0b0'],
    },
    light: {
      bg: '#fdf5f7',
      surface: '#ffffff',
      surfaceRaised: '#fbeff4',
      border: '#f0dce6',
      borderStrong: '#8a5b73',
      ink: '#3a2632',
      inkMuted: '#7a5a6c',
      spot: '#f4a6c2',
      spotPressed: '#e98fb2',
      onSpot: '#4a1630',
      spotText: '#a8326a',
      spotTint: '#fce4ee',
      accent2: '#9b7be8',
      success: '#2f7a5e',
      danger: '#b4304f',
      onDanger: '#ffffff',
      cardTop: '#ffffff',
      cardMid: '#fff8fb',
      cardEnd: '#fbeff5',
      edge: '#f1d8e4',
      buttonTop: '#fbc4d8',
      buttonMid: '#f4a6c2',
      buttonBottom: '#ec93b5',
      onButton: '#4a1630',
      buttonAltTop: '#ffffff',
      buttonAltBottom: '#fbeff5',
      figureBody: '#d9c3cd',
      figureSkin: '#fbeff4',
      figureSilhouette: '#e0cfd6',
      figureEdge: '#8a5b73',
      figureIntensity: ['#f9cedd', '#f6bacf', '#f4a6c2', '#e98fb2'],
      figureRecovery: ['#b4304f', '#f08a1c', '#2f7a5e'],
    },
  },
  oceano: {
    dark: {
      bg: '#06141c',
      surface: '#0c2130',
      surfaceRaised: '#123043',
      border: '#1d4358',
      borderStrong: '#5d8fa8',
      ink: '#eaf6fb',
      inkMuted: '#9dbcd0',
      spot: '#2dd4bf',
      spotPressed: '#22b8a6',
      onSpot: '#04201c',
      spotText: '#4fe3d0',
      spotTint: '#0e2e3a',
      accent2: '#38bdf8',
      success: '#5ee6a8',
      danger: '#ff7a70',
      onDanger: '#2a0a08',
      cardTop: '#16394f',
      cardMid: '#0c2130',
      cardEnd: '#102b3d',
      edge: '#2a5a72',
      buttonTop: '#6fe6d3',
      buttonMid: '#2dd4bf',
      buttonBottom: '#22b8a6',
      onButton: '#04201c',
      buttonAltTop: '#16394f',
      buttonAltBottom: '#102b3d',
      figureBody: '#2c5166',
      figureSkin: '#123043',
      figureSilhouette: '#1c333f',
      figureEdge: '#5d8fa8',
      figureIntensity: ['#1a746e', '#23a496', '#2dd4bf', '#22b8a6'],
      figureRecovery: ['#ff7a70', '#f08a1c', '#5ee6a8'],
    },
    light: {
      bg: '#eef7fb',
      surface: '#ffffff',
      surfaceRaised: '#e4f1f8',
      border: '#cde3ef',
      borderStrong: '#3f6e86',
      ink: '#0b2735',
      inkMuted: '#3f6478',
      spot: '#16a9c9',
      spotPressed: '#0f9bb8',
      onSpot: '#03222b',
      spotText: '#0a6e8a',
      spotTint: '#d6eef7',
      accent2: '#1b6fbf',
      success: '#167a5c',
      danger: '#c0362c',
      onDanger: '#ffffff',
      cardTop: '#ffffff',
      cardMid: '#f5fbfe',
      cardEnd: '#e7f3fa',
      edge: '#cfe4f0',
      buttonTop: '#4fc4dd',
      buttonMid: '#16a9c9',
      buttonBottom: '#1096b3',
      onButton: '#03222b',
      buttonAltTop: '#ffffff',
      buttonAltBottom: '#e7f3fa',
      figureBody: '#b3cad6',
      figureSkin: '#e4f1f8',
      figureSilhouette: '#c2d5de',
      figureEdge: '#3f6e86',
      figureIntensity: ['#82d0e2', '#4cbdd6', '#16a9c9', '#0f9bb8'],
      figureRecovery: ['#c0362c', '#f08a1c', '#167a5c'],
    },
  },
};

function makeOption(id: VisualTheme, signatureTheme: Theme): VisualThemeOption {
  const palette = THEME_PALETTES[id][signatureTheme];
  return {
    id,
    signatureTheme,
    swatches: [palette.bg, palette.spot, palette.spotText],
  };
}

// Catálogo de temas visuales con los tres colores de muestra de su variante característica.
export const VISUAL_THEMES: readonly VisualThemeOption[] = [
  makeOption('cromo', 'dark'),
  makeOption('neon', 'dark'),
  makeOption('pastel', 'light'),
  makeOption('oceano', 'light'),
];

export function isVisualTheme(value: unknown): value is VisualTheme {
  return value === 'cromo' || value === 'neon' || value === 'pastel' || value === 'oceano';
}

export function getTheme(): Theme {
  if (typeof document !== 'undefined') {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
  return 'dark';
}

export function setTheme(theme: Theme): void {
  const next: Theme = theme === 'light' ? 'light' : 'dark';
  if (typeof document !== 'undefined') {
    if (next === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
  }
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getVisualTheme(): VisualTheme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-visual-theme');
    if (isVisualTheme(attr)) return attr;
    if (attr !== null) return 'cromo';
  }
  try {
    const stored = localStorage.getItem(VISUAL_STORAGE_KEY);
    if (isVisualTheme(stored)) return stored;
  } catch {}
  return 'cromo';
}

export function setVisualTheme(visualTheme: VisualTheme): void {
  const next: VisualTheme = isVisualTheme(visualTheme) ? visualTheme : 'cromo';
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-visual-theme', next);
  }
  try {
    localStorage.setItem(VISUAL_STORAGE_KEY, next);
  } catch {}
  visualListeners.forEach((listener) => listener());
}

export function subscribeVisualTheme(listener: () => void): () => void {
  visualListeners.add(listener);
  return () => visualListeners.delete(listener);
}
