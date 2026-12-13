import { describe, expect, it } from 'vitest';
import { linePath, nearestIndex, niceTicks, spreadLabels } from './lineChartMath';

describe('niceTicks', () => {
  it('pone marcas redondas que cubren el rango', () => {
    const { ticks, min, max } = niceTicks(62, 87);

    expect(min).toBeLessThanOrEqual(62);
    expect(max).toBeGreaterThanOrEqual(87);
    expect(ticks[0]).toBe(min);
    expect(ticks[ticks.length - 1]).toBe(max);
    expect(ticks).toEqual([60, 70, 80, 90]);
  });

  it('usa pasos de 1, 2 o 5 por una potencia de 10', () => {
    expect(niceTicks(0, 100).ticks).toEqual([0, 50, 100]);
    expect(niceTicks(0, 10).ticks).toEqual([0, 5, 10]);
    expect(niceTicks(0, 1000).ticks).toEqual([0, 500, 1000]);
    expect(niceTicks(0, 40).ticks).toEqual([0, 10, 20, 30, 40]);
  });

  it('con un solo valor abre un rango alrededor', () => {
    const { ticks, min, max } = niceTicks(80, 80);

    expect(min).toBeLessThan(80);
    expect(max).toBeGreaterThan(80);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
  });

  it('con cero abre el rango sin romperse', () => {
    const { ticks } = niceTicks(0, 0);

    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks.every(Number.isFinite)).toBe(true);
  });

  it('no deja ruido de decimales en las marcas', () => {
    expect(niceTicks(0, 0.3, 3).ticks).toEqual([0, 0.1, 0.2, 0.3]);
    expect(niceTicks(0, 0.9).ticks).toEqual([0, 0.5, 1]);
  });
});

describe('nearestIndex', () => {
  it('da el índice del valor más cercano', () => {
    expect(nearestIndex([10, 50, 90], 12)).toBe(0);
    expect(nearestIndex([10, 50, 90], 60)).toBe(1);
    expect(nearestIndex([10, 50, 90], 1000)).toBe(2);
  });

  it('sin valores da -1', () => {
    expect(nearestIndex([], 5)).toBe(-1);
  });
});

describe('spreadLabels', () => {
  it('con espacio de sobra, todos los puntos llevan fecha', () => {
    expect(spreadLabels([0, 100, 200, 300], 90)).toEqual([0, 1, 2, 3]);
  });

  it('salta los puntos que se pisarían con la fecha anterior', () => {
    // 0, 40 y 80 están muy juntos; 300 queda lejos
    expect(spreadLabels([0, 40, 80, 300], 90)).toEqual([0, 3]);
  });

  it('el primero y el último siempre salen; si el último se pisa con el anterior, se quita el anterior', () => {
    expect(spreadLabels([0, 100, 150], 90)).toEqual([0, 2]);
    expect(spreadLabels([0, 100, 200, 250], 90)).toEqual([0, 1, 3]);
  });

  it('con un solo punto, solo ese; sin puntos, ninguno', () => {
    expect(spreadLabels([50], 90)).toEqual([0]);
    expect(spreadLabels([], 90)).toEqual([]);
  });

  it('con dos puntos muy juntos solo sale el primero: las dos fechas se pisarían', () => {
    expect(spreadLabels([0, 30], 90)).toEqual([0]);
    expect(spreadLabels([0, 90], 90)).toEqual([0, 1]);
  });

  it('nunca deja dos fechas a menos de minGap, y el primero siempre sale', () => {
    const xs = [0, 20, 60, 140, 170, 260, 300, 310];
    const chosen = spreadLabels(xs, 90);

    for (let i = 1; i < chosen.length; i += 1) {
      expect(xs[chosen[i]] - xs[chosen[i - 1]]).toBeGreaterThanOrEqual(90);
    }
    expect(chosen[0]).toBe(0);
    // Aquí el último queda lejos de la anterior, así que también sale
    expect(chosen.at(-1)).toBe(xs.length - 1);
  });
});

describe('linePath', () => {
  it('une los puntos en orden', () => {
    expect(linePath([{ x: 0, y: 10 }, { x: 5.55, y: 20 }])).toBe('M0.0 10.0 L5.5 20.0');
  });

  it('sin puntos no hay camino', () => {
    expect(linePath([])).toBe('');
  });
});
