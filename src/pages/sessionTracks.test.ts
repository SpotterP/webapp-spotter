import { describe, expect, it } from 'vitest';
import { formatTrackTime, orderedSessionTracks } from './sessionTracks';

describe('orderedSessionTracks', () => {
  it('devuelve lista vacía si no hay canciones', () => {
    expect(orderedSessionTracks(undefined)).toEqual([]);
    expect(orderedSessionTracks(null)).toEqual([]);
    expect(orderedSessionTracks([])).toEqual([]);
  });

  it('ordena cronológicamente de la primera a la última sin mutar el array original', () => {
    const input = [
      { title: 'Tití Me Preguntó', artist: 'Bad Bunny', playedAt: '2026-12-31T18:25:00.000Z' },
      { title: 'Blinding Lights', artist: 'The Weeknd', playedAt: '2026-12-31T18:05:00.000Z' },
    ];
    const result = orderedSessionTracks(input);
    expect(result.map((t) => t.title)).toEqual(['Blinding Lights', 'Tití Me Preguntó']);
    expect(input[0].title).toBe('Tití Me Preguntó');
  });

  it('descarta canciones sin título o sin artista', () => {
    const result = orderedSessionTracks([
      { title: '  ', artist: 'Artista', playedAt: '2026-12-31T18:05:00.000Z' },
      { title: 'Canción', artist: ' ', playedAt: '2026-12-31T18:10:00.000Z' },
      { title: 'Lose Yourself', artist: 'Eminem', playedAt: '2026-12-31T18:15:00.000Z' },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Lose Yourself');
  });
});

describe('formatTrackTime', () => {
  it('formatea una fecha ISO válida y devuelve null si no vale', () => {
    expect(formatTrackTime('2026-12-31T18:05:00.000Z', 'es-ES')).toMatch(/^\d{2}:\d{2}$/);
    expect(formatTrackTime('no-es-fecha', 'es-ES')).toBeNull();
  });
});
