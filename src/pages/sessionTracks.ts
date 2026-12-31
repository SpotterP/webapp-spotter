import type { SessionTrack } from '../types';

// Ordena las canciones del entrenamiento de la primera a la última por su hora de reproducción.
export function orderedSessionTracks(tracks?: SessionTrack[] | null): SessionTrack[] {
  if (!tracks || tracks.length === 0) return [];
  return tracks
    .filter((track) => track.title.trim().length > 0 && track.artist.trim().length > 0)
    .map((track, index) => ({
      track,
      index,
      time: Date.parse(track.playedAt),
    }))
    .sort((a, b) => {
      const aValid = !Number.isNaN(a.time);
      const bValid = !Number.isNaN(b.time);
      if (aValid && bValid && a.time !== b.time) return a.time - b.time;
      return a.index - b.index;
    })
    .map((item) => item.track);
}

// Formatea la hora en la que sonó una canción en el idioma activo (HH:MM). Devuelve null si la fecha no vale.
export function formatTrackTime(iso: string, locale: string): string | null {
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) return null;
  return new Date(timestamp).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}
