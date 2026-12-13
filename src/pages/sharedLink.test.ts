import { describe, expect, it } from 'vitest';
import { sharedPagePath, sharedPageUrl } from './sharedLink';

describe('sharedPageUrl', () => {
  it('arma el enlace público con el origen de la web y el código', () => {
    expect(sharedPageUrl('https://spotter.example', 'abc123')).toBe('https://spotter.example/compartido/abc123');
  });

  it('no deja una barra doble si el origen acaba en barra', () => {
    expect(sharedPageUrl('https://spotter.example/', 'abc123')).toBe('https://spotter.example/compartido/abc123');
  });

  it('codifica el código para que no rompa la ruta', () => {
    expect(sharedPagePath('a/b?c')).toBe('/compartido/a%2Fb%3Fc');
  });
});
