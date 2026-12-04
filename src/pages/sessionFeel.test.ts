import { describe, expect, it } from 'vitest';
import { ratingStars } from './sessionFeel';

describe('ratingStars', () => {
  it('pinta llenas las estrellas que se dieron y vacías las demás', () => {
    expect(ratingStars(4)).toBe('★★★★☆');
    expect(ratingStars(1)).toBe('★☆☆☆☆');
    expect(ratingStars(5)).toBe('★★★★★');
  });

  it('siempre son 5 estrellas, aunque el número se salga de 1 a 5', () => {
    expect(ratingStars(9)).toBe('★★★★★');
    expect(ratingStars(0)).toBe('☆☆☆☆☆');
    expect(ratingStars(-2)).toBe('☆☆☆☆☆');
  });
});
