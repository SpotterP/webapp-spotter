import { describe, expect, it } from 'vitest';
import type { MealTime } from '../types';
import { AUDIO_MIME_TYPES, MAX_BATCH_ITEMS, chunkIntoBatches, groupAudioByMealTime, pickAudioMime } from './mealsAudio';

describe('chunkIntoBatches', () => {
  it('trocea en tandas del tamaño pedido conservando el orden', () => {
    expect(chunkIntoBatches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('con el límite de la API deja tandas de como máximo 8', () => {
    const items = Array.from({ length: 20 }, (_, i) => i);
    const batches = chunkIntoBatches(items, MAX_BATCH_ITEMS);
    expect(batches.map((b) => b.length)).toEqual([8, 8, 4]);
    expect(batches.flat()).toEqual(items);
  });

  it('una lista que cabe entera sale en una sola tanda', () => {
    expect(chunkIntoBatches([1, 2, 3], MAX_BATCH_ITEMS)).toEqual([[1, 2, 3]]);
  });

  it('una lista vacía no produce tandas', () => {
    expect(chunkIntoBatches([], MAX_BATCH_ITEMS)).toEqual([]);
  });

  it('un tamaño que no vale devuelve vacío (no bucla para siempre)', () => {
    expect(chunkIntoBatches([1, 2], 0)).toEqual([]);
    expect(chunkIntoBatches([1, 2], -1)).toEqual([]);
  });
});

describe('groupAudioByMealTime', () => {
  const item = (mealTime: MealTime, id: string) => ({ mealTime, id });

  it('junta por franja en el orden del día', () => {
    const groups = groupAudioByMealTime([
      item('comida', 'a'),
      item('desayuno', 'b'),
      item('comida', 'c'),
      item('snack', 'd'),
    ]);
    expect(groups.map((g) => [g.time, g.items.map((i) => i.id)])).toEqual([
      ['desayuno', ['b']],
      ['comida', ['a', 'c']],
      ['snack', ['d']],
    ]);
  });

  it('no enseña las franjas vacías', () => {
    expect(groupAudioByMealTime([item('cena', 'x')]).map((g) => g.time)).toEqual(['cena']);
    expect(groupAudioByMealTime([])).toEqual([]);
  });

  it('respeta la franja editada de cada item', () => {
    const groups = groupAudioByMealTime([item('snack', 'a'), item('desayuno', 'b')]);
    expect(groups.map((g) => g.time)).toEqual(['desayuno', 'snack']);
  });
});

describe('pickAudioMime', () => {
  it('devuelve el primer formato soportado en el orden de preferencia', () => {
    const supported = new Set(['audio/webm', 'audio/mp4']);
    expect(pickAudioMime((mime) => supported.has(mime))).toBe('audio/webm');
  });

  it('prefiere opus sobre webm a secas si el navegador lo soporta', () => {
    expect(pickAudioMime(() => true)).toBe(AUDIO_MIME_TYPES[0]);
  });

  it('salta los formatos que el navegador no soporte', () => {
    expect(pickAudioMime((mime) => mime === 'audio/ogg')).toBe('audio/ogg');
  });

  it('devuelve null si no hay ningún formato', () => {
    expect(pickAudioMime(() => false)).toBeNull();
  });
});