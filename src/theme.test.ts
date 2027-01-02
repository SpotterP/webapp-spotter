import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ca } from './i18n/ca';
import { en } from './i18n/en';
import { es } from './i18n/es';
import {
  THEME_PALETTES,
  VISUAL_THEMES,
  getTheme,
  getVisualTheme,
  isVisualTheme,
  setTheme,
  setVisualTheme,
  subscribeTheme,
  subscribeVisualTheme,
} from './theme';
import type { Theme, VisualTheme } from './theme';

interface NodeFs {
  readFileSync: (path: URL, encoding: 'utf8') => string;
}

function readProjectFile(relativePath: string): string {
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fs = proc?.getBuiltinModule?.('node:fs') as NodeFs | undefined;
  if (!fs) throw new Error('Se necesita Node para leer archivos en los tests');
  return fs.readFileSync(new URL(relativePath, import.meta.url), 'utf8');
}

function createDomStubs() {
  const attrs = new Map<string, string>();
  const store = new Map<string, string>();

  const documentElement = {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value);
    },
    removeAttribute: (name: string) => {
      attrs.delete(name);
    },
  };

  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };

  return { attrs, store, documentElement, storage };
}

function parseDeclarations(body: string): Map<string, string> {
  const props = new Map<string, string>();
  for (const rawDecl of body.split(';')) {
    const colon = rawDecl.indexOf(':');
    if (colon === -1) continue;
    const name = rawDecl.slice(0, colon).trim();
    const value = rawDecl.slice(colon + 1).trim().replace(/\s+/g, ' ');
    if (name) props.set(name, value);
  }
  return props;
}

function parseCssBlocks(css: string): Map<string, Map<string, string>> {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = new Map<string, Map<string, string>>();
  let cursor = 0;

  while (cursor < clean.length) {
    const open = clean.indexOf('{', cursor);
    if (open === -1) break;
    const header = clean.slice(cursor, open).trim().replace(/\s+/g, ' ');

    let depth = 1;
    let index = open + 1;
    while (index < clean.length && depth > 0) {
      if (clean[index] === '{') depth += 1;
      else if (clean[index] === '}') depth -= 1;
      index += 1;
    }

    const inner = clean.slice(open + 1, index - 1);
    if (header.startsWith('@media')) {
      for (const [subSelector, props] of parseCssBlocks(inner)) {
        blocks.set(`${header} ${subSelector}`, props);
      }
    } else if (header) {
      blocks.set(header, parseDeclarations(inner));
    }

    cursor = index;
  }

  return blocks;
}

describe('catálogo y paletas de temas visuales', () => {
  it('incluye los 4 temas visuales con las mismas muestras que la app', () => {
    expect(VISUAL_THEMES.map((item) => item.id)).toEqual(['cromo', 'neon', 'pastel', 'oceano']);

    expect(VISUAL_THEMES).toEqual([
      { id: 'cromo', signatureTheme: 'dark', swatches: ['#0a0a0c', '#ffd012', '#ffd012'] },
      { id: 'neon', signatureTheme: 'dark', swatches: ['#07070f', '#00e5ff', '#00e5ff'] },
      { id: 'pastel', signatureTheme: 'light', swatches: ['#fdf5f7', '#f4a6c2', '#a8326a'] },
      { id: 'oceano', signatureTheme: 'light', swatches: ['#eef7fb', '#16a9c9', '#0a6e8a'] },
    ]);
  });

  it('mantiene paridad exacta con los tokens clave de app_palette.dart en claro y oscuro', () => {
    const expected = {
      cromo: {
        light: {
          bg: '#eff1f4',
          spot: '#ffd012',
          spotText: '#725500',
          cardTop: '#ffffff',
          edge: '#dde3ea',
          ink: '#12151a',
          onButton: '#17140a',
        },
        dark: {
          bg: '#0a0a0c',
          spot: '#ffd012',
          spotText: '#ffd012',
          cardTop: '#2b2e34',
          edge: '#3c3f46',
          ink: '#f2f4f6',
          onButton: '#17140a',
        },
      },
      neon: {
        light: {
          bg: '#f4f5ff',
          spot: '#00cfe8',
          spotText: '#00758f',
          cardTop: '#ffffff',
          edge: '#d4d8f5',
          ink: '#0d0f24',
          onButton: '#04171d',
        },
        dark: {
          bg: '#07070f',
          spot: '#00e5ff',
          spotText: '#00e5ff',
          cardTop: '#1c1d36',
          edge: '#3a3c6e',
          ink: '#f2f3ff',
          onButton: '#06131a',
        },
      },
      pastel: {
        light: {
          bg: '#fdf5f7',
          spot: '#f4a6c2',
          spotText: '#a8326a',
          cardTop: '#ffffff',
          edge: '#f1d8e4',
          ink: '#3a2632',
          onButton: '#4a1630',
        },
        dark: {
          bg: '#1b1320',
          spot: '#f7a8c4',
          spotText: '#f9b6ce',
          cardTop: '#35263e',
          edge: '#4e3a5c',
          ink: '#fbeef5',
          onButton: '#3a1027',
        },
      },
      oceano: {
        light: {
          bg: '#eef7fb',
          spot: '#16a9c9',
          spotText: '#0a6e8a',
          cardTop: '#ffffff',
          edge: '#cfe4f0',
          ink: '#0b2735',
          onButton: '#03222b',
        },
        dark: {
          bg: '#06141c',
          spot: '#2dd4bf',
          spotText: '#4fe3d0',
          cardTop: '#16394f',
          edge: '#2a5a72',
          ink: '#eaf6fb',
          onButton: '#04201c',
        },
      },
    } as const;

    for (const visual of ['cromo', 'neon', 'pastel', 'oceano'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        expect(THEME_PALETTES[visual][mode]).toMatchObject(expected[visual][mode]);
      }
    }
  });

  it('valida identificadores de tema visual', () => {
    expect(isVisualTheme('cromo')).toBe(true);
    expect(isVisualTheme('neon')).toBe(true);
    expect(isVisualTheme('pastel')).toBe(true);
    expect(isVisualTheme('oceano')).toBe(true);
    expect(isVisualTheme('sepia')).toBe(false);
    expect(isVisualTheme(null)).toBe(false);
  });
});

describe('estado de modo y tema visual en DOM y localStorage', () => {
  let stubs = createDomStubs();

  beforeEach(() => {
    stubs = createDomStubs();
    vi.stubGlobal('document', { documentElement: stubs.documentElement });
    vi.stubGlobal('localStorage', stubs.storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('usa oscuro y cromo por defecto cuando no hay nada guardado', () => {
    expect(getTheme()).toBe('dark');
    expect(getVisualTheme()).toBe('cromo');
  });

  it('setVisualTheme actualiza data-visual-theme, localStorage y avisa a los suscriptores', () => {
    const calls: VisualTheme[] = [];
    const unsubscribe = subscribeVisualTheme(() => {
      calls.push(getVisualTheme());
    });

    for (const next of ['neon', 'pastel', 'oceano', 'cromo'] as const) {
      setVisualTheme(next);
      expect(getVisualTheme()).toBe(next);
      expect(stubs.documentElement.getAttribute('data-visual-theme')).toBe(next);
      expect(stubs.storage.getItem('visualTheme')).toBe(next);
    }

    expect(calls).toEqual(['neon', 'pastel', 'oceano', 'cromo']);
    unsubscribe();
    setVisualTheme('neon');
    expect(calls).toHaveLength(4);
  });

  it('recupera el tema visual desde localStorage si el atributo aún no está puesto', () => {
    stubs.storage.setItem('visualTheme', 'oceano');
    expect(getVisualTheme()).toBe('oceano');
  });

  it('cae en cromo ante valores inválidos en setVisualTheme, DOM o localStorage sin romper el modo', () => {
    const themeCalls: Theme[] = [];
    const unsubscribe = subscribeTheme(() => themeCalls.push(getTheme()));

    setTheme('light');
    expect(getTheme()).toBe('light');
    expect(stubs.documentElement.getAttribute('data-theme')).toBe('light');

    stubs.storage.setItem('visualTheme', 'inexistente');
    expect(getVisualTheme()).toBe('cromo');

    stubs.storage.setItem('visualTheme', 'neon');
    stubs.documentElement.setAttribute('data-visual-theme', 'desconocido');
    expect(getVisualTheme()).toBe('cromo');

    setVisualTheme('invalido' as VisualTheme);
    expect(getVisualTheme()).toBe('cromo');
    expect(stubs.documentElement.getAttribute('data-visual-theme')).toBe('cromo');
    expect(stubs.storage.getItem('visualTheme')).toBe('cromo');
    expect(getTheme()).toBe('light');

    setTheme('dark');
    expect(getTheme()).toBe('dark');
    expect(stubs.documentElement.getAttribute('data-theme')).toBeNull();
    expect(themeCalls).toEqual(['light', 'dark']);
    unsubscribe();
  });
});

describe('bloques CSS en chrome.css, arranque en index.html e idiomas', () => {
  const chromeCss = readProjectFile('./styles/chrome.css');
  const indexHtml = readProjectFile('../index.html');
  const blocks = parseCssBlocks(chromeCss);

  const selectors: Record<VisualTheme, Record<Theme, string>> = {
    cromo: {
      dark: ":root, :root[data-visual-theme='cromo']",
      light: ":root[data-theme='light'], :root[data-theme='light'][data-visual-theme='cromo']",
    },
    neon: {
      dark: ":root[data-visual-theme='neon']",
      light: ":root[data-theme='light'][data-visual-theme='neon']",
    },
    pastel: {
      dark: ":root[data-visual-theme='pastel']",
      light: ":root[data-theme='light'][data-visual-theme='pastel']",
    },
    oceano: {
      dark: ":root[data-visual-theme='oceano']",
      light: ":root[data-theme='light'][data-visual-theme='oceano']",
    },
  };

  it('define los 8 bloques de tema × modo con todos los tokens alineados con la paleta', () => {
    for (const visual of ['cromo', 'neon', 'pastel', 'oceano'] as const) {
      for (const mode of ['dark', 'light'] as const) {
        const selector = selectors[visual][mode];
        const props = blocks.get(selector);
        expect(props, `Falta el bloque CSS ${selector}`).toBeDefined();

        const palette = THEME_PALETTES[visual][mode];
        expect(props!.get('--bg')).toBe(palette.bg);
        expect(props!.get('--surface')).toBe(palette.surface);
        expect(props!.get('--surface-raised')).toBe(palette.surfaceRaised);
        expect(props!.get('--border')).toBe(palette.border);
        expect(props!.get('--border-strong')).toBe(palette.borderStrong);
        expect(props!.get('--ink')).toBe(palette.ink);
        expect(props!.get('--ink-muted')).toBe(palette.inkMuted);
        expect(props!.get('--spot')).toBe(palette.spot);
        expect(props!.get('--spot-pressed')).toBe(palette.spotPressed);
        expect(props!.get('--on-spot')).toBe(palette.onSpot);
        expect(props!.get('--spot-text')).toBe(palette.spotText);
        expect(props!.get('--spot-tint')).toBe(palette.spotTint);
        expect(props!.get('--accent-2')).toBe(palette.accent2);
        expect(props!.get('--success')).toBe(palette.success);
        expect(props!.get('--danger')).toBe(palette.danger);
        expect(props!.get('--on-danger')).toBe(palette.onDanger);
        expect(props!.get('--edge')).toBe(palette.edge);
        expect(props!.get('--on-button')).toBe(palette.onButton);
        expect(props!.get('--chrome-card')).toContain(palette.cardTop);
        expect(props!.get('--chrome-card')).toContain(palette.cardMid);
        expect(props!.get('--chrome-card')).toContain(palette.cardEnd);
        expect(props!.get('--chrome-btn')).toContain(palette.buttonTop);
        expect(props!.get('--chrome-btn')).toContain(palette.buttonMid);
        expect(props!.get('--chrome-btn')).toContain(palette.buttonBottom);
        expect(props!.get('--chrome-ghost')).toContain(palette.buttonAltTop);
        expect(props!.get('--chrome-ghost')).toContain(palette.buttonAltBottom);
        expect(props!.get('--chrome-bevel')).toBeTruthy();
        expect(props!.get('--chrome-btn-shadow')).toBeTruthy();
        expect(props!.get('--number-glow')).toBeTruthy();
        expect(props!.get('--screen-backdrop')).toBeTruthy();
        expect(props!.get('--figure-body')).toBe(palette.figureBody);
        expect(props!.get('--figure-skin')).toBe(palette.figureSkin);
        expect(props!.get('--figure-silhouette')).toBe(palette.figureSilhouette);
        expect(props!.get('--figure-edge')).toBe(palette.figureEdge);
        expect(props!.get('--figure-level-1')).toBe(palette.figureIntensity[0]);
        expect(props!.get('--figure-level-2')).toBe(palette.figureIntensity[1]);
        expect(props!.get('--figure-level-3')).toBe(palette.figureIntensity[2]);
        expect(props!.get('--figure-level-4')).toBe(palette.figureIntensity[3]);
        expect(props!.get('--recovery-loaded')).toBe(palette.figureRecovery[0]);
        expect(props!.get('--recovery-almost')).toBe(palette.figureRecovery[1]);
        expect(props!.get('--recovery-recovered')).toBe(palette.figureRecovery[2]);
      }
    }
  });

  it('usa tokens semánticos en botones y menú móvil y restaura data-visual-theme en index.html', () => {
    expect(blocks.get('.button--primary')?.get('color')).toBe('var(--on-button)');
    expect(
      blocks.get('@media (max-width: 900px) .shell .sidebar__link.active')?.get('color'),
    ).toBe('var(--on-spot)');
    expect(
      blocks
        .get(
          "@media (max-width: 900px) [data-theme='light'] .shell .sidebar, [data-theme='light'] .shell .theme-toggle",
        )
        ?.get('background'),
    ).toBe('var(--surface)');
    expect(indexHtml).toContain("localStorage.getItem('visualTheme')");
    expect(indexHtml).toContain("setAttribute('data-visual-theme'");
  });

  it('traduce el selector de estilo visual en español, inglés y catalán', () => {
    for (const dict of [es, en, ca]) {
      expect(dict['settings.visualTheme']).toBeTruthy();
      expect(dict['settings.visualThemeHelp']).toBeTruthy();
      for (const id of ['cromo', 'neon', 'pastel', 'oceano'] as const) {
        expect(dict[`settings.visualTheme.${id}`]).toBeTruthy();
        expect(dict[`settings.visualTheme.${id}Desc`]).toBeTruthy();
      }
    }
  });
});
