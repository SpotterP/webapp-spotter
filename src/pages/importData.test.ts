import { describe, expect, it } from 'vitest';
import { parseImportFile } from './importData';

describe('parseImportFile', () => {
  it('devuelve el archivo tal cual cuando es un export de Spotter', () => {
    const text = JSON.stringify({ routines: [{ name: 'Pierna' }], bodyWeights: [] });
    expect(parseImportFile(text)).toEqual({ routines: [{ name: 'Pierna' }], bodyWeights: [] });
  });

  it('rechaza lo que no es JSON', () => {
    expect(parseImportFile('hola')).toBeNull();
  });

  it('rechaza un JSON que no es un objeto o no trae rutinas', () => {
    expect(parseImportFile('[1,2]')).toBeNull();
    expect(parseImportFile('null')).toBeNull();
    expect(parseImportFile('{"foo":1}')).toBeNull();
    expect(parseImportFile('{"routines":"x"}')).toBeNull();
  });
});
