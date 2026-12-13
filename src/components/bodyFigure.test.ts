import { describe, expect, it } from 'vitest';
import backSvg from '../assets/body/body-back.svg?raw';
import frontSvg from '../assets/body/body-front.svg?raw';
import { BODY_MUSCLES, intensityLevel, intensityRanges, musclesOf, parseBodyShapes, trainedTones } from './bodyFigure';

describe('parseBodyShapes', () => {
  const front = parseBodyShapes(frontSvg);
  const back = parseBodyShapes(backSvg);

  it('lee el fondo de las dos vistas, con su mitad en espejo', () => {
    for (const shapes of [front, back]) {
      for (const parts of [shapes.silhouette, shapes.edge, shapes.skin, shapes.detail]) {
        expect(parts.map((part) => part.mirrored)).toEqual([false, true]);
      }
    }
  });

  it('cada músculo tiene su mitad izquierda y la derecha en espejo', () => {
    for (const { parts } of [...front.muscles, ...back.muscles]) {
      expect(parts.map((part) => part.mirrored)).toEqual([false, true]);
    }
  });

  it('entre las dos vistas salen los 21 músculos', () => {
    const ids = new Set([...front.muscles, ...back.muscles].map((muscle) => muscle.id));
    expect([...ids].sort()).toEqual(Object.keys(BODY_MUSCLES).sort());
    expect(front.muscles).toHaveLength(14);
    expect(back.muscles).toHaveLength(13);
  });

  it('ignora los ids que no conoce', () => {
    const shapes = parseBodyShapes('<path id="NOSE" d="M0 0 L1 1 Z"/><path id="ABS" d="M0 0 L2 2 Z"/>');
    expect(shapes.muscles).toEqual([{ id: 'ABS', parts: [{ d: 'M0 0 L2 2 Z', mirrored: false }] }]);
  });
});

describe('músculos y grupos', () => {
  it('cada grupo de la figura tiene sus músculos y el cardio ninguno', () => {
    expect(musclesOf('CHEST')).toEqual(['UPPER_CHEST', 'LOWER_CHEST']);
    expect(musclesOf('LEGS')).toHaveLength(6);
    expect(musclesOf('CARDIO')).toEqual([]);
  });
});

describe('intensityLevel', () => {
  it('semana: 1, 4, 7 y 10 series', () => {
    expect([0, 1, 3, 4, 6, 7, 9, 10, 30].map((sets) => intensityLevel(sets, 'week'))).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it('mes: 1, 9, 17 y 25 series', () => {
    expect([0, 1, 8, 9, 16, 17, 24, 25].map((sets) => intensityLevel(sets, 'month'))).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });

  it('la escala de la leyenda', () => {
    expect(intensityRanges('week')).toEqual(['1-3', '4-6', '7-9', '10+']);
    expect(intensityRanges('month')).toEqual(['1-8', '9-16', '17-24', '25+']);
  });
});

describe('trainedTones', () => {
  it('da un tono por grupo con series y deja fuera el cardio y los grupos sin series', () => {
    const tones = trainedTones(
      [
        { category: 'LEGS', sets: 9 },
        { category: 'BACK', sets: 3 },
        { category: 'CARDIO', sets: 4 },
        { category: 'ARMS', sets: 0 },
      ],
      'week',
    );
    expect(tones).toEqual({ LEGS: 'level3', BACK: 'level1' });
  });
});
