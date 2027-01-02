import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let scripts: { src?: string }[];
let share: string | null;

// Carga el módulo de nuevo, con o sin la dirección de Matomo
async function load(url: string) {
  vi.resetModules();
  vi.stubEnv('VITE_MATOMO_URL', url);
  return import('./matomo');
}

const searches = () => (window._paq ?? []).filter(([name]) => name === 'trackSiteSearch');

beforeEach(() => {
  scripts = [];
  share = 'yes';
  vi.stubGlobal('localStorage', { getItem: () => share, setItem: () => {} });
  vi.stubGlobal('window', { location: { origin: 'http://localhost:5173' } });
  vi.stubGlobal('document', {
    createElement: () => ({}),
    head: { appendChild: (script: { src?: string }) => scripts.push(script) },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('matomo', () => {
  it('con permiso apunta la búsqueda con 0 resultados', async () => {
    const matomo = await load('http://matomo.test/');

    matomo.trackExerciseNotFound('hip thrust');

    expect(scripts.map((script) => script.src)).toEqual(['http://matomo.test/matomo.js']);
    expect(searches()).toEqual([['trackSiteSearch', 'hip thrust', false, 0]]);
  });

  it('el script solo se carga una vez', async () => {
    const matomo = await load('http://matomo.test');

    matomo.trackExerciseNotFound('hip thrust');
    matomo.trackExerciseNotFound('nordico');

    expect(scripts).toHaveLength(1);
    expect(searches()).toHaveLength(2);
  });

  it.each([null, 'no'])('sin permiso (%s) no carga Matomo', async (answer) => {
    share = answer;
    const matomo = await load('http://matomo.test');

    matomo.trackExerciseNotFound('hip thrust');

    expect(scripts).toHaveLength(0);
    expect(window._paq).toBeUndefined();
  });

  it('sin la dirección de Matomo no hace nada', async () => {
    const matomo = await load('');

    matomo.trackExerciseNotFound('hip thrust');

    expect(scripts).toHaveLength(0);
    expect(window._paq).toBeUndefined();
  });
});
