import { describe, expect, it } from 'vitest';
import type { DayOfWeek, Workout } from '../types';
import {
  addDay,
  availableFor,
  countAssigned,
  dayOfWeekOf,
  groupByDay,
  moveDay,
  removeDay,
  sameDays,
  unassigned,
  WEEK_DAYS,
  withDays,
} from './calendarDays';

function workout(name: string, days: DayOfWeek[]): Workout {
  return { _id: name.toLowerCase(), name, days, exercises: [] };
}

describe('WEEK_DAYS', () => {
  it('va de lunes a domingo, siete días', () => {
    expect(WEEK_DAYS).toHaveLength(7);
    expect(WEEK_DAYS[0]).toBe('MONDAY');
    expect(WEEK_DAYS[6]).toBe('SUNDAY');
  });
});

describe('groupByDay', () => {
  it('sin rutinas, los siete días salen vacíos', () => {
    const week = groupByDay([]);

    expect(Object.keys(week)).toEqual(WEEK_DAYS);
    for (const day of WEEK_DAYS) expect(week[day]).toEqual([]);
  });

  it('pone cada rutina en su día y deja vacíos los demás', () => {
    const pierna = workout('Pierna', ['MONDAY']);
    const pecho = workout('Pecho', ['WEDNESDAY']);

    const week = groupByDay([pierna, pecho]);

    expect(week.MONDAY).toEqual([pierna]);
    expect(week.WEDNESDAY).toEqual([pecho]);
    expect(week.TUESDAY).toEqual([]);
    expect(week.SUNDAY).toEqual([]);
  });

  it('una rutina con varios días sale en cada uno', () => {
    const fullBody = workout('Full body', ['MONDAY', 'THURSDAY', 'SATURDAY']);

    const week = groupByDay([fullBody]);

    expect(week.MONDAY).toEqual([fullBody]);
    expect(week.THURSDAY).toEqual([fullBody]);
    expect(week.SATURDAY).toEqual([fullBody]);
    expect(week.FRIDAY).toEqual([]);
  });

  it('si un día se repite en la misma rutina, sale una sola vez', () => {
    const pierna = workout('Pierna', ['MONDAY', 'MONDAY']);

    expect(groupByDay([pierna]).MONDAY).toEqual([pierna]);
  });

  it('dentro de un día las rutinas van ordenadas por nombre', () => {
    const week = groupByDay([
      workout('Pierna', ['FRIDAY']),
      workout('Cardio', ['FRIDAY']),
      workout('Espalda', ['FRIDAY']),
    ]);

    expect(week.FRIDAY.map((w) => w.name)).toEqual(['Cardio', 'Espalda', 'Pierna']);
  });

  it('una rutina sin días no sale en ningún día, y un día raro de la API se ignora', () => {
    const sinDias = workout('Sin días', []);
    const rara = workout('Rara', ['FUNDAY' as DayOfWeek, 'TUESDAY']);

    const week = groupByDay([sinDias, rara]);

    expect(WEEK_DAYS.flatMap((day) => week[day])).toEqual([rara]);
    expect(week.TUESDAY).toEqual([rara]);
  });
});

describe('dayOfWeekOf', () => {
  it('da el día de la semana con la semana empezando en lunes', () => {
    // 2026-11-30 es lunes y 2026-12-06 es domingo
    expect(dayOfWeekOf(new Date(2026, 10, 30))).toBe('MONDAY');
    expect(dayOfWeekOf(new Date(2026, 11, 2))).toBe('WEDNESDAY');
    expect(dayOfWeekOf(new Date(2026, 11, 5))).toBe('SATURDAY');
    expect(dayOfWeekOf(new Date(2026, 11, 6))).toBe('SUNDAY');
  });
});

describe('countAssigned', () => {
  it('cuenta las rutinas que tienen algún día', () => {
    expect(countAssigned([])).toBe(0);
    expect(countAssigned([workout('A', []), workout('B', ['MONDAY']), workout('C', ['TUESDAY', 'FRIDAY'])])).toBe(2);
  });
});

describe('moveDay', () => {
  it('quita el día de origen y pone el de destino', () => {
    expect(moveDay(['MONDAY'], 'MONDAY', 'WEDNESDAY')).toEqual(['WEDNESDAY']);
  });

  it('con varios días, solo cambia el que se mueve', () => {
    expect(moveDay(['MONDAY', 'THURSDAY'], 'MONDAY', 'TUESDAY')).toEqual(['TUESDAY', 'THURSDAY']);
  });

  it('si el destino ya estaba, no se repite: queda solo ese día', () => {
    expect(moveDay(['MONDAY', 'THURSDAY'], 'MONDAY', 'THURSDAY')).toEqual(['THURSDAY']);
  });

  it('deja los días en el orden de la semana, vengan como vengan', () => {
    expect(moveDay(['FRIDAY', 'MONDAY'], 'FRIDAY', 'WEDNESDAY')).toEqual(['MONDAY', 'WEDNESDAY']);
    expect(moveDay(['THURSDAY', 'MONDAY'], 'MONDAY', 'SUNDAY')).toEqual(['THURSDAY', 'SUNDAY']);
  });

  it('con el mismo día de origen y destino no cambia nada', () => {
    expect(moveDay(['MONDAY', 'THURSDAY'], 'MONDAY', 'MONDAY')).toEqual(['MONDAY', 'THURSDAY']);
  });

  it('no cambia la lista que recibe', () => {
    const days: DayOfWeek[] = ['MONDAY'];

    moveDay(days, 'MONDAY', 'TUESDAY');

    expect(days).toEqual(['MONDAY']);
  });
});

describe('withDays', () => {
  it('cambia los días de la rutina indicada y deja las demás igual', () => {
    const a = workout('A', ['MONDAY']);
    const b = workout('B', ['TUESDAY']);

    const result = withDays([a, b], a._id, ['FRIDAY']);

    expect(result[0].days).toEqual(['FRIDAY']);
    expect(result[1]).toBe(b);
    expect(a.days).toEqual(['MONDAY']);
  });

  it('un id que no existe no cambia nada', () => {
    const a = workout('A', ['MONDAY']);

    expect(withDays([a], 'no-existe', ['FRIDAY'])).toEqual([a]);
  });
});

describe('addDay', () => {
  it('añade el día, sin repetirlo, y deja los días en el orden de la semana', () => {
    expect(addDay([], 'TUESDAY')).toEqual(['TUESDAY']);
    expect(addDay(['MONDAY'], 'THURSDAY')).toEqual(['MONDAY', 'THURSDAY']);
    expect(addDay(['FRIDAY'], 'MONDAY')).toEqual(['MONDAY', 'FRIDAY']);
    expect(addDay(['MONDAY', 'THURSDAY'], 'MONDAY')).toEqual(['MONDAY', 'THURSDAY']);
  });

  it('no cambia la lista que recibe', () => {
    const days: DayOfWeek[] = ['MONDAY'];

    addDay(days, 'TUESDAY');

    expect(days).toEqual(['MONDAY']);
  });
});

describe('removeDay', () => {
  it('quita el día y deja los demás, en el orden de la semana', () => {
    expect(removeDay(['MONDAY', 'THURSDAY'], 'MONDAY')).toEqual(['THURSDAY']);
    expect(removeDay(['THURSDAY', 'MONDAY', 'FRIDAY'], 'THURSDAY')).toEqual(['MONDAY', 'FRIDAY']);
  });

  it('quitar el último día deja la lista vacía', () => {
    expect(removeDay(['MONDAY'], 'MONDAY')).toEqual([]);
  });

  it('quitar un día que no estaba no cambia nada', () => {
    expect(removeDay(['MONDAY'], 'FRIDAY')).toEqual(['MONDAY']);
  });

  it('no cambia la lista que recibe', () => {
    const days: DayOfWeek[] = ['MONDAY', 'FRIDAY'];

    removeDay(days, 'MONDAY');

    expect(days).toEqual(['MONDAY', 'FRIDAY']);
  });
});

describe('sameDays', () => {
  it('son las mismas aunque vengan en otro orden', () => {
    expect(sameDays(['MONDAY', 'THURSDAY'], ['THURSDAY', 'MONDAY'])).toBe(true);
    expect(sameDays([], [])).toBe(true);
  });

  it('no son las mismas si falta o sobra un día', () => {
    expect(sameDays(['MONDAY'], ['MONDAY', 'THURSDAY'])).toBe(false);
    expect(sameDays(['MONDAY'], ['TUESDAY'])).toBe(false);
    expect(sameDays([], ['MONDAY'])).toBe(false);
  });
});

describe('unassigned', () => {
  it('da las rutinas sin ningún día, ordenadas por nombre', () => {
    const lista = [workout('Pierna', ['MONDAY']), workout('Cardio', []), workout('Abdomen', [])];

    expect(unassigned(lista).map((w) => w.name)).toEqual(['Abdomen', 'Cardio']);
  });

  it('si todas tienen día, no hay ninguna', () => {
    expect(unassigned([workout('Pierna', ['MONDAY'])])).toEqual([]);
    expect(unassigned([])).toEqual([]);
  });

  it('no cambia la lista que recibe', () => {
    const lista = [workout('B', []), workout('A', [])];

    unassigned(lista);

    expect(lista.map((w) => w.name)).toEqual(['B', 'A']);
  });
});

describe('availableFor', () => {
  it('da las rutinas que todavía no están en ese día, incluidas las de otros días y las sin día', () => {
    const pierna = workout('Pierna', ['MONDAY']);
    const pecho = workout('Pecho', ['TUESDAY']);
    const cardio = workout('Cardio', []);

    expect(availableFor([pierna, pecho, cardio], 'MONDAY').map((w) => w.name)).toEqual(['Cardio', 'Pecho']);
    expect(availableFor([pierna, pecho, cardio], 'SUNDAY').map((w) => w.name)).toEqual(['Cardio', 'Pecho', 'Pierna']);
  });

  it('si todas están ya en ese día, no queda ninguna', () => {
    expect(availableFor([workout('Pierna', ['MONDAY'])], 'MONDAY')).toEqual([]);
  });
});
