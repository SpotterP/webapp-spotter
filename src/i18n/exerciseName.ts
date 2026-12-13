// Lo mínimo que hace falta de un ejercicio para ponerle nombre. La API devuelve name (español) y, si los
// tiene, nameEn y nameCa; los dos últimos pueden venir null o no venir (ejercicios creados a mano).
export interface ExerciseNames {
  name: string;
  nameEn?: string | null;
  nameCa?: string | null;
}

type NameLang = 'es' | 'ca' | 'en';

// El nombre del ejercicio en el idioma de la web. Si no hay traducción, el español: nunca queda en blanco.
export function exerciseName(exercise: ExerciseNames, lang: NameLang): string {
  const translated = lang === 'en' ? exercise.nameEn : lang === 'ca' ? exercise.nameCa : null;
  return translated?.trim() ? translated : exercise.name;
}
