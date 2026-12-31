import { describe, expect, it } from 'vitest';
import { MAX_DOSE, MAX_NAME, MAX_NOTES, validateSupplementInput } from './supplements';

describe('validateSupplementInput', () => {
  it('recorta el nombre y omite los opcionales vacíos', () => {
    expect(validateSupplementInput({ name: '  Vitamina D  ', dose: ' ', reminderTime: '', notes: '  ' })).toEqual({
      valid: true, value: { name: 'Vitamina D' },
    });
  });

  it.each(['00:00', '23:59'])('acepta la hora %s', (reminderTime) => {
    expect(validateSupplementInput({ name: 'Creatina', reminderTime })).toMatchObject({ valid: true, value: { reminderTime } });
  });

  it.each(['24:00', '7:30', '25:00', '12:60'])('rechaza la hora %s', (reminderTime) => {
    expect(validateSupplementInput({ name: 'Creatina', reminderTime })).toEqual({ valid: false, errorKey: 'supplements.reminderTimeInvalid' });
  });

  it('valida el nombre obligatorio y sus límites', () => {
    expect(validateSupplementInput({ name: '  ' })).toMatchObject({ valid: false, errorKey: 'supplements.nameRequired' });
    expect(validateSupplementInput({ name: 'x'.repeat(MAX_NAME) })).toMatchObject({ valid: true });
    expect(validateSupplementInput({ name: 'x'.repeat(MAX_NAME + 1) })).toMatchObject({ valid: false, errorKey: 'supplements.nameTooLong' });
  });

  it('acepta las longitudes máximas de dosis y nota y rechaza el exceso', () => {
    expect(validateSupplementInput({ name: 'A', dose: 'x'.repeat(MAX_DOSE), notes: 'x'.repeat(MAX_NOTES) })).toMatchObject({ valid: true });
    expect(validateSupplementInput({ name: 'A', dose: 'x'.repeat(MAX_DOSE + 1) })).toMatchObject({ valid: false, errorKey: 'supplements.doseTooLong' });
    expect(validateSupplementInput({ name: 'A', notes: 'x'.repeat(MAX_NOTES + 1) })).toMatchObject({ valid: false, errorKey: 'supplements.notesTooLong' });
  });
});
