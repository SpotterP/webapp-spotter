import { describe, expect, it } from 'vitest';
import { exerciseName } from './exerciseName';

const curl = { name: 'Curl con barra', nameEn: 'Barbell curl', nameCa: 'Curl amb barra' };

describe('exerciseName', () => {
  it('uses the Spanish name for es', () => {
    expect(exerciseName(curl, 'es')).toBe('Curl con barra');
  });

  it('uses nameEn for en and nameCa for ca', () => {
    expect(exerciseName(curl, 'en')).toBe('Barbell curl');
    expect(exerciseName(curl, 'ca')).toBe('Curl amb barra');
  });

  it('falls back to the Spanish name when the translation is null', () => {
    const untranslated = { name: 'Press banca', nameEn: null, nameCa: null };
    expect(exerciseName(untranslated, 'en')).toBe('Press banca');
    expect(exerciseName(untranslated, 'ca')).toBe('Press banca');
  });

  it('falls back to the Spanish name when the translation is missing or blank', () => {
    expect(exerciseName({ name: 'Sentadilla' }, 'en')).toBe('Sentadilla');
    expect(exerciseName({ name: 'Sentadilla', nameEn: '   ', nameCa: '' }, 'en')).toBe('Sentadilla');
    expect(exerciseName({ name: 'Sentadilla', nameEn: '   ', nameCa: '' }, 'ca')).toBe('Sentadilla');
  });
});
