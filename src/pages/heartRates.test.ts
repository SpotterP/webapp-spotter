import { describe, expect, it } from 'vitest';
import { heartRateSeries, readBpm } from './heartRates';

describe('pulsaciones', () => {
  it('acepta enteros entre 30 y 220', () => {
    expect(readBpm('30')).toBe(30);
    expect(readBpm('68')).toBe(68);
    expect(readBpm(' 220 ')).toBe(220);
  });

  it('rechaza lo que está fuera de rango', () => {
    expect(readBpm('29')).toBeNull();
    expect(readBpm('221')).toBeNull();
    expect(readBpm('0')).toBeNull();
  });

  it('rechaza decimales, texto y vacío', () => {
    expect(readBpm('68.5')).toBeNull();
    expect(readBpm('68,5')).toBeNull();
    expect(readBpm('')).toBeNull();
    expect(readBpm('   ')).toBeNull();
    expect(readBpm('abc')).toBeNull();
    expect(readBpm('-70')).toBeNull();
  });

  it('la serie va del día más viejo al más nuevo', () => {
    const list = [
      { _id: 'b', date: '2026-12-02', bpm: 70 },
      { _id: 'a', date: '2026-11-25', bpm: 66 },
    ];
    expect(heartRateSeries(list)).toEqual([
      { date: '2026-11-25', value: 66 },
      { date: '2026-12-02', value: 70 },
    ]);
  });

  it('una lista vacía da una serie vacía', () => {
    expect(heartRateSeries([])).toEqual([]);
  });
});
