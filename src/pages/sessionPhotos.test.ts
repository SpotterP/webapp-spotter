import { describe, expect, it } from 'vitest';
import { MAX_PHOTO_BYTES, photoProblem } from './sessionPhotos';

describe('photoProblem', () => {
  it('acepta JPG y PNG', () => {
    expect(photoProblem({ type: 'image/jpeg', size: 2000 })).toBeNull();
    expect(photoProblem({ type: 'image/png', size: MAX_PHOTO_BYTES })).toBeNull();
  });

  it('rechaza un PDF y una foto de más de 10 MB', () => {
    expect(photoProblem({ type: 'application/pdf', size: 10 })).toBe('type');
    expect(photoProblem({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toBe('size');
  });
});
