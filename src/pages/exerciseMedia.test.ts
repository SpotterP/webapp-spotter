import { describe, expect, it } from 'vitest';
import { mediaSrc } from './exerciseMedia';

const API = 'http://localhost:1337';

describe('mediaSrc', () => {
  it('uses an absolute address as the API sends it', () => {
    expect(mediaSrc({ mediaUrl: 'https://cdn.spotter.app/bulgara.gif' }, API)).toBe(
      'https://cdn.spotter.app/bulgara.gif',
    );
  });

  it('prefixes a path with the API address', () => {
    expect(mediaSrc({ mediaUrl: '/media/bulgara.gif' }, API)).toBe(`${API}/media/bulgara.gif`);
  });

  it('returns null when the exercise has no image', () => {
    expect(mediaSrc({}, API)).toBeNull();
    expect(mediaSrc({ mediaUrl: null }, API)).toBeNull();
    expect(mediaSrc({ mediaUrl: '   ' }, API)).toBeNull();
  });

  it('returns null for an address that is not http(s) or a path', () => {
    expect(mediaSrc({ mediaUrl: 'javascript:alert(1)' }, API)).toBeNull();
    expect(mediaSrc({ mediaUrl: 'bulgara.gif' }, API)).toBeNull();
  });
});
