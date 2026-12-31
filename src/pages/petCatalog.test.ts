import { describe, expect, it } from 'vitest';
import type { PetSpecies } from '../types';
import { filterPets, petIcon } from './petCatalog';

const sample: PetSpecies[] = [
  { id: 'dragon', name: 'Dragón', style: 'masculino' },
  { id: 'panda', name: 'Panda', style: 'mono' },
  { id: 'erizo', name: 'Erizo', style: 'masculino' },
];

describe('petIcon', () => {
  it('devuelve un icono conocido para especies del catálogo', () => {
    expect(petIcon('dragon')).toBe('🐉');
    expect(petIcon('panda')).toBe('🐼');
    expect(petIcon('mapache')).toBe('🦝');
  });

  it('usa huella como respaldo si la especie no está en el mapa', () => {
    expect(petIcon('desconocida')).toBe('🐾');
  });
});

describe('filterPets', () => {
  it('devuelve todas las especies con all', () => {
    expect(filterPets(sample, 'all')).toHaveLength(3);
  });

  it('filtra por estilo masculino o mono', () => {
    expect(filterPets(sample, 'masculino').map((p) => p.id)).toEqual(['dragon', 'erizo']);
    expect(filterPets(sample, 'mono').map((p) => p.id)).toEqual(['panda']);
  });
});
