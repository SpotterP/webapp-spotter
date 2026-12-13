import { describe, expect, it } from 'vitest';
import { readWeight, weightSeries } from './bodyWeights';

describe('peso corporal', () => {
  it('lee el peso con coma o con punto', () => {
    expect(readWeight('78,5')).toBe(78.5);
    expect(readWeight(' 80 ')).toBe(80);
  });

  it('un texto, un 0 o más de 500 kg no valen', () => {
    expect(readWeight('')).toBeNull();
    expect(readWeight('abc')).toBeNull();
    expect(readWeight('0')).toBeNull();
    expect(readWeight('501')).toBeNull();
  });

  it('la serie va del día más viejo al más nuevo', () => {
    const list = [
      { _id: 'b', date: '2026-12-02', weightKg: 79 },
      { _id: 'a', date: '2026-11-25', weightKg: 80 },
    ];
    expect(weightSeries(list).map((point) => point.value)).toEqual([80, 79]);
  });
});
