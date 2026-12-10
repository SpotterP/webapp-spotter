import { describe, expect, it } from 'vitest';
import { MAX_PHOTO_BYTES } from './sessionPhotos';
import { newestFirst, uploadProblem, withoutPhoto } from './progressPhotos';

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
