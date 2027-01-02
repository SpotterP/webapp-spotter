import type { SupplementInput } from '../types';

export const MAX_NAME = 80;
export const MAX_DOSE = 80;
export const MAX_NOTES = 300;
const REMINDER_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export type SupplementValidationResult =
  | { valid: true; value: SupplementInput }
  | { valid: false; errorKey: 'supplements.nameRequired' | 'supplements.nameTooLong' | 'supplements.doseTooLong' | 'supplements.reminderTimeInvalid' | 'supplements.notesTooLong' };

export function validateSupplementInput(input: SupplementInput): SupplementValidationResult {
  const name = input.name.trim();
  const dose = input.dose?.trim() ?? '';
  const reminderTime = input.reminderTime?.trim() ?? '';
  const notes = input.notes?.trim() ?? '';

  if (!name) return { valid: false, errorKey: 'supplements.nameRequired' };
  if (name.length > MAX_NAME) return { valid: false, errorKey: 'supplements.nameTooLong' };
  if (dose.length > MAX_DOSE) return { valid: false, errorKey: 'supplements.doseTooLong' };
  if (reminderTime && !REMINDER_TIME.test(reminderTime)) {
    return { valid: false, errorKey: 'supplements.reminderTimeInvalid' };
  }
  if (notes.length > MAX_NOTES) return { valid: false, errorKey: 'supplements.notesTooLong' };

  return {
    valid: true,
    value: { name, ...(dose ? { dose } : {}), ...(reminderTime ? { reminderTime } : {}), ...(notes ? { notes } : {}) },
  };
}
