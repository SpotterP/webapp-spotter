import { describe, expect, it } from 'vitest';
import { toPayload, toRows } from './routineRows';
import { canLinkSuperset, renumber, supersetGroups, supersetLinks } from './supersets';

describe('superseries', () => {
  it('los seguidos que van unidos comparten número', () => {
    expect(supersetGroups([true, false, false, true, false])).toEqual([1, 1, undefined, 2, 2]);
    expect(supersetLinks([1, 1, undefined, 2, 2])).toEqual([true, false, false, true, false]);
  });

  it('no deja pasar de cuatro ejercicios', () => {
    expect(canLinkSuperset([true, true, false, false, false], 2)).toBe(true);
    expect(canLinkSuperset([true, true, true, false, false], 3)).toBe(false);
  });

  it('al separar dos de la pareja, el que se queda solo pierde el número', () => {
    expect(renumber([{ supersetGroup: 1 }, {}, { supersetGroup: 1 }]).map((r) => r.supersetGroup)).toEqual([undefined, undefined, undefined]);
  });

  it('el editor conserva la superserie al guardar', () => {
    const exercise = { _id: 'e1', name: 'Press banca' };
    const rows = toRows([{ exercise, sets: 4, reps: 10, supersetGroup: 1 }]);

    expect(toPayload(rows)).toEqual([{ exercise: 'e1', sets: 4, reps: 10, supersetGroup: 1 }]);
  });
});
