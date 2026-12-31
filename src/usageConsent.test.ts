import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let data: Map<string, string>;

// Carga el módulo de nuevo, como al recargar la página
async function reload() {
  vi.resetModules();
  return import('./usageConsent');
}

beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('usageConsent', () => {
  it('sin contestar no se comparte nada', async () => {
    const usage = await reload();

    expect(usage.hasAnswered()).toBe(false);
    expect(usage.canShareUsage()).toBe(false);
  });

  it.each([true, false])('recuerda la elección al recargar (%s)', async (share) => {
    (await reload()).setShareUsage(share);

    const usage = await reload();
    expect(usage.hasAnswered()).toBe(true);
    expect(usage.canShareUsage()).toBe(share);
  });

  it('al cambiar de idea deja de compartir y avisa', async () => {
    const usage = await reload();
    usage.setShareUsage(true);
    const listener = vi.fn();
    usage.subscribeUsage(listener);

    usage.setShareUsage(false);

    expect(usage.canShareUsage()).toBe(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('un valor guardado que no se entiende cuenta como no contestado', async () => {
    data.set('spotter.shareUsage', 'quizás');

    expect((await reload()).hasAnswered()).toBe(false);
  });

  it('funciona aunque el navegador no deje guardar', async () => {
    const blocked = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });

    const usage = await reload();
    usage.setShareUsage(false);

    expect(usage.hasAnswered()).toBe(true);
  });
});
