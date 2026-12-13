import { EXERCISE_CATEGORIES } from '../types';
import type { ExerciseCategory, TrainingSession } from '../types';
import { setsVolume } from './sessionStats';

// Un grupo muscular trabajado en un entrenamiento, con sus series, su volumen y los ejercicios que lo trabajaron
export interface SessionGroup {
  category: ExerciseCategory;
  sets: number;
  // Repeticiones × peso, en kg
  volume: number;
  exercises: Array<{ _id: string; name: string; nameEn?: string | null; nameCa?: string | null; sets: number }>;
}

// Agrupa los ejercicios de un entrenamiento por grupo muscular (su categoría). Cada grupo sale una sola vez,
// aunque se hayan hecho varios ejercicios de él. Solo cuenta lo que se hizo de verdad: los ejercicios que ya no
// existen, los que no tienen categoría y los que se guardaron sin series no se pintan.
// Van del grupo con más series al que menos; si empatan, en el orden de siempre (Pecho, Espalda, Piernas...).
export function sessionGroups(session: Pick<TrainingSession, 'exercises'>): SessionGroup[] {
  const groups = new Map<ExerciseCategory, SessionGroup>();

  for (const item of session.exercises) {
    const exercise = item.exercise;
    if (!exercise?.category || item.sets.length === 0) continue;

    const group = groups.get(exercise.category) ?? { category: exercise.category, sets: 0, volume: 0, exercises: [] };
    group.sets += item.sets.length;
    group.volume += setsVolume(item.sets);

    // Un mismo ejercicio repetido en el entrenamiento suma sus series en una sola línea
    const known = group.exercises.find((done) => done._id === exercise._id);
    if (known) known.sets += item.sets.length;
    else group.exercises.push({
        _id: exercise._id,
        name: exercise.name,
        nameEn: exercise.nameEn,
        nameCa: exercise.nameCa,
        sets: item.sets.length,
      });

    groups.set(exercise.category, group);
  }

  const order = (category: ExerciseCategory) => EXERCISE_CATEGORIES.indexOf(category);
  return [...groups.values()].sort((a, b) => b.sets - a.sets || order(a.category) - order(b.category));
}
