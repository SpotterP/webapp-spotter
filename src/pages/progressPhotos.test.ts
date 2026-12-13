import { describe, expect, it } from 'vitest';
import { MAX_PHOTO_BYTES } from './sessionPhotos';
import { comparePair, newestFirst, pruneSelection, toggleSelection, uploadProblem, withoutPhoto } from './progressPhotos';

const photo = (_id: string, date: string, createdAt?: string) => ({ _id, date, contentType: 'image/jpeg', createdAt });

describe('newestFirst', () => {
  it('ordena de la más reciente a la más antigua sin tocar la lista original', () => {
    const list = [photo('a', '2026-01-02'), photo('b', '2026-03-01'), photo('c', '2025-12-31')];
    expect(newestFirst(list).map((p) => p._id)).toEqual(['b', 'a', 'c']);
    expect(list.map((p) => p._id)).toEqual(['a', 'b', 'c']);
  });

  it('el mismo día, la subida más tarde va antes', () => {
    const list = [
      photo('a', '2026-03-01', '2026-03-01T08:00:00.000Z'),
      photo('b', '2026-03-01', '2026-03-01T20:00:00.000Z'),
    ];
    expect(newestFirst(list).map((p) => p._id)).toEqual(['b', 'a']);
  });

  it('con una lista vacía devuelve una lista vacía', () => {
    expect(newestFirst([])).toEqual([]);
  });
});

describe('uploadProblem', () => {
  it('acepta JPG y PNG de hasta 10 MB', () => {
    expect(uploadProblem({ type: 'image/jpeg', size: 1000 })).toBeNull();
    expect(uploadProblem({ type: 'image/png', size: MAX_PHOTO_BYTES })).toBeNull();
  });

  it('rechaza un PDF y una foto de más de 10 MB', () => {
    expect(uploadProblem({ type: 'application/pdf', size: 10 })).toBe('type');
    expect(uploadProblem({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toBe('size');
  });
});

describe('withoutPhoto', () => {
  it('quita la foto con ese id sin tocar la lista original', () => {
    const list = [photo('a', '2026-01-02'), photo('b', '2026-03-01')];
    expect(withoutPhoto(list, 'a').map((p) => p._id)).toEqual(['b']);
    expect(list).toHaveLength(2);
  });

  it('si el id no está, deja la lista igual', () => {
    const list = [photo('a', '2026-01-02')];
    expect(withoutPhoto(list, 'zzz')).toEqual(list);
  });
});

describe('toggleSelection', () => {
  it('marca y desmarca una foto', () => {
    expect(toggleSelection([], 'a')).toEqual(['a']);
    expect(toggleSelection(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('no deja elegir una tercera: la selección queda igual', () => {
    const selected = ['a', 'b'];
    expect(toggleSelection(selected, 'c')).toEqual(['a', 'b']);
    expect(selected).toEqual(['a', 'b']);
  });
});

describe('comparePair', () => {
  const list = [
    photo('sep', '2026-09-10'),
    photo('dic', '2026-12-01'),
    photo('x', '2026-12-01', '2026-12-01T20:00:00.000Z'),
    photo('y', '2026-12-01', '2026-12-01T08:00:00.000Z'),
  ];

  it('pone la más antigua a la izquierda y la más reciente a la derecha, elijas en el orden que elijas', () => {
    expect(comparePair(list, ['dic', 'sep'])?.map((p) => p._id)).toEqual(['sep', 'dic']);
    expect(comparePair(list, ['sep', 'dic'])?.map((p) => p._id)).toEqual(['sep', 'dic']);
  });

  it('el mismo día, la subida antes va a la izquierda', () => {
    expect(comparePair(list, ['x', 'y'])?.map((p) => p._id)).toEqual(['y', 'x']);
  });

  it('sin exactamente dos fotos existentes no hay comparación', () => {
    expect(comparePair(list, ['sep'])).toBeNull();
    expect(comparePair(list, ['sep', 'nope'])).toBeNull();
    expect(comparePair(list, [])).toBeNull();
  });
});

describe('pruneSelection', () => {
  const two = [photo('sep', '2026-09-01'), photo('dic', '2026-12-01')];

  it('quita los ids de fotos que ya no existen', () => {
    expect(pruneSelection(['sep', 'nope'], two)).toEqual(['sep']);
  });

  it('con menos de dos fotos no queda nada elegido', () => {
    expect(pruneSelection(['sep'], [photo('sep', '2026-09-01')])).toEqual([]);
    expect(pruneSelection(['sep'], [])).toEqual([]);
  });

  it('con dos fotos o más conserva la selección válida', () => {
    expect(pruneSelection(['sep', 'dic'], two)).toEqual(['sep', 'dic']);
  });
});

describe('regresiones de la verificación', () => {
  const two = [photo('sep', '2026-09-01'), photo('dic', '2026-12-01')];

  it('comparePair: el mismo id dos veces no es una pareja', () => {
    expect(comparePair(two, ['sep', 'sep'])).toBeNull();
  });

  it('comparePair: si una de las elegidas se borra, no hay comparación', () => {
    expect(comparePair(withoutPhoto(two, 'dic'), ['sep', 'dic'])).toBeNull();
  });

  it('newestFirst: diciembre antes que septiembre se suban en el orden que se suban', () => {
    expect(newestFirst(two).map((p) => p._id)).toEqual(['dic', 'sep']);
    expect(newestFirst([...two].reverse()).map((p) => p._id)).toEqual(['dic', 'sep']);
  });

  it('uploadProblem: un PDF vacío o un archivo sin tipo no valen', () => {
    expect(uploadProblem({ type: 'application/pdf', size: 0 })).toBe('type');
    expect(uploadProblem({ type: '', size: 10 })).toBe('type');
  });
});
