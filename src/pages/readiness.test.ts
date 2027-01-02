import { describe, expect, it } from 'vitest';
import { parseSleepHours, validateReadinessForm } from './readiness';

describe('parseSleepHours', () => {
  it.each([['0', 0], ['7,5', 7.5], ['7.5', 7.5], ['24', 24]])('acepta %s', (text, expected) => {
    expect(parseSleepHours(text)).toBe(expected);
  });
  it.each(['-1', '24.1', 'abc', ''])('rechaza %s', (text) => {
    expect(parseSleepHours(text)).toBeNull();
  });
});

describe('validateReadinessForm', () => {
  it('acepta sueño, ánimo o ambos', () => {
    expect(validateReadinessForm({ sleepText: '8', mood: null })).toEqual({ valid: true, value: { sleepHours: 8 } });
    expect(validateReadinessForm({ sleepText: '', mood: 5 })).toEqual({ valid: true, value: { mood: 5 } });
    expect(validateReadinessForm({ sleepText: '7,5', mood: 3 })).toEqual({ valid: true, value: { sleepHours: 7.5, mood: 3 } });
  });
  it.each([1, 2, 3, 4, 5])('acepta ánimo %i', (mood) => {
    expect(validateReadinessForm({ sleepText: '', mood }).valid).toBe(true);
  });
  it('rechaza ánimo fuera de rango y el envío vacío', () => {
    expect(validateReadinessForm({ sleepText: '', mood: 0 }).valid).toBe(false);
    expect(validateReadinessForm({ sleepText: '', mood: null })).toEqual({ valid: false, errorKey: 'readiness.moodRequired' });
  });
  it('rechaza texto de sueño inválido aunque haya ánimo', () => {
    expect(validateReadinessForm({ sleepText: 'mucho', mood: 5 })).toEqual({ valid: false, errorKey: 'readiness.sleepInvalid' });
  });
});
