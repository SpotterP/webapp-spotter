import type { ReadinessSignalInput } from '../types';

export type ReadinessFormErrorKey = 'readiness.sleepInvalid' | 'readiness.moodRequired';

export function parseSleepHours(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const hours = Number(clean);
  return hours >= 0 && hours <= 24 ? hours : null;
}

export function validateReadinessForm({ sleepText, mood }: { sleepText: string; mood: number | null }):
  | { valid: true; value: ReadinessSignalInput }
  | { valid: false; errorKey: ReadinessFormErrorKey } {
  const hasSleep = sleepText.trim() !== '';
  const sleepHours = hasSleep ? parseSleepHours(sleepText) : null;
  if (hasSleep && sleepHours === null) return { valid: false, errorKey: 'readiness.sleepInvalid' };
  if (mood !== null && (!Number.isInteger(mood) || mood < 1 || mood > 5)) {
    return { valid: false, errorKey: 'readiness.moodRequired' };
  }
  if (sleepHours === null && mood === null) return { valid: false, errorKey: 'readiness.moodRequired' };
  return { valid: true, value: { ...(sleepHours === null ? {} : { sleepHours }), ...(mood === null ? {} : { mood }) } };
}
