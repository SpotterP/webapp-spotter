import { describe, expect, it } from 'vitest';
import { measuredOnes, measureSeries, readMeasures } from './measurements';
import type { BodyMeasurement } from '../types';

const list: BodyMeasurement[] = [
  { _id: 'c', date: '2026-12-01', waistCm: 80 },
  { _id: 'b', date: '2026-11-24', waistCm: 81, chestCm: 98 },
  { _id: 'a', date: '2026-11-17', waistCm: 82 },
];

describe('medidas corporales', () => {
  it('lee solo las rellenadas, con coma o con punto', () => {
    expect(readMeasures({ waistCm: '74,5', armCm: '31', hipsCm: '  ' })).toEqual({
      values: { waistCm: 74.5, armCm: 31 },
    });
  });

  it('una cintura de 5 cm o un texto no valen', () => {
    expect(readMeasures({ waistCm: '5' })).toEqual({ invalid: 'waistCm' });
    expect(readMeasures({ chestCm: 'abc' })).toEqual({ invalid: 'chestCm' });
    expect(readMeasures({ thighCm: '301' })).toEqual({ invalid: 'thighCm' });
  });

  it('sin nada escrito está vacío', () => {
    expect(readMeasures({})).toEqual({ empty: true });
  });

  it('la serie va de la más vieja a la más nueva y solo con las apuntadas', () => {
    expect(measuredOnes(list)).toEqual(['chestCm', 'waistCm']);
    expect(measureSeries(list, 'waistCm').map((point) => point.value)).toEqual([82, 81, 80]);
    expect(measureSeries(list, 'chestCm')).toEqual([{ date: '2026-11-24', value: 98 }]);
  });
});
