import { describe, expect, it } from 'vitest';
import { petGrew, petStage } from './streakPet';

describe('petStage', () => {
  it('sin racha es un huevo', () => {
    expect(petStage(0)).toBe('egg');
  });

  it('cada etapa empieza en sus semanas: 1 cría, 2-3 joven, 4-7 adulta, 8 o más campeona', () => {
    expect(petStage(1)).toBe('baby');
    expect(petStage(2)).toBe('young');
    expect(petStage(3)).toBe('young');
    expect(petStage(4)).toBe('adult');
    expect(petStage(7)).toBe('adult');
    expect(petStage(8)).toBe('champion');
    expect(petStage(30)).toBe('champion');
  });

  it('con 3 semanas de racha es joven, y con la cuarta pasa a adulta', () => {
    expect(petStage(3)).toBe('young');
    expect(petStage(4)).toBe('adult');
  });

  it('si pierde la racha vuelve a ser un huevo', () => {
    expect(petStage(5)).toBe('adult');
    expect(petStage(0)).toBe('egg');
  });
});

describe('petGrew', () => {
  it('avisa si ahora está en una etapa mayor que la última que se vio', () => {
    expect(petGrew('young', 'adult')).toBe(true);
    expect(petGrew('egg', 'champion')).toBe(true);
  });

  it('no avisa si sigue igual ni si ha bajado', () => {
    expect(petGrew('young', 'young')).toBe(false);
    expect(petGrew('adult', 'egg')).toBe(false);
  });

  it('la primera vez, sin etapa guardada (o rota), no avisa', () => {
    expect(petGrew(null, 'baby')).toBe(false);
    expect(petGrew('dragon', 'baby')).toBe(false);
  });
});
