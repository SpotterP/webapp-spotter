// Las cuentas de la gráfica de líneas, aparte del dibujo para poder probarlas.

/**
 * Marcas "redondas" para un eje entre `min` y `max`: de 1, 2 o 5 por una potencia de 10 (0, 20, 40...).
 * Devuelve el primer y el último valor del eje (que cubren de `min` a `max`) y todas las marcas.
 * Si `min` y `max` son iguales, abre un poco el rango para que haya eje que dibujar.
 */
export function niceTicks(min: number, max: number, count = 4): { ticks: number[]; min: number; max: number } {
  let low = min;
  let high = max;

  if (low === high) {
    // Un solo valor (o todos iguales): se abre un rango alrededor
    const gap = low === 0 ? 1 : Math.abs(low) * 0.1;
    low -= gap;
    high += gap;
  }

  const rough = (high - low) / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;

  const start = Math.floor(low / step) * step;
  const end = Math.ceil(high / step) * step;

  const ticks: number[] = [];
  // Se calcula cada marca como un número entero de pasos y se limpia el ruido de la coma flotante
  // (3 × 0.1 da 0.30000000000000004 y el eje tiene que decir 0.3)
  const steps = Math.round((end - start) / step);
  for (let i = 0; i <= steps; i += 1) {
    ticks.push(Number((start + i * step).toFixed(10)));
  }

  return { ticks, min: start, max: end };
}

/** El índice del valor de `xs` más cercano a `x` (con `xs` ordenado de menor a mayor). -1 si no hay valores. */
export function nearestIndex(xs: number[], x: number): number {
  let best = -1;
  let bestDistance = Infinity;

  xs.forEach((value, index) => {
    const distance = Math.abs(value - x);
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });

  return best;
}

/**
 * Qué puntos llevan fecha en el eje horizontal, para que las fechas no se pisen: se recorren de izquierda
 * a derecha y se pone la fecha de un punto solo si queda al menos `minGap` píxeles de la anterior.
 * El primero siempre lleva fecha, y el último también si no se pisa con la anterior (si se pisaba, se quita
 * la anterior, que es menos importante que el extremo). `xs` son las posiciones de los puntos, de menor a mayor.
 */
export function spreadLabels(xs: number[], minGap: number): number[] {
  if (xs.length === 0) return [];

  const chosen = [0];
  for (let index = 1; index < xs.length - 1; index += 1) {
    if (xs[index] - xs[chosen[chosen.length - 1]] >= minGap) chosen.push(index);
  }

  const last = xs.length - 1;
  if (last > 0) {
    // Si el último se pisa con la anterior, se quita la anterior (menos el primero, que siempre sale)
    while (chosen.length > 1 && xs[last] - xs[chosen[chosen.length - 1]] < minGap) chosen.pop();
    if (xs[last] - xs[chosen[chosen.length - 1]] >= minGap) chosen.push(last);
  }

  return chosen;
}

/** El camino de una línea (atributo `d` de un `<path>`) que pasa por los puntos, en orden. */
export function linePath(points: Array<{ x: number; y: number }>): string {
  return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
}
