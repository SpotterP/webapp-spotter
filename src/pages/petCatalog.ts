import type { PetSpecies, PetStyle } from '../types';

export type PetFilter = 'all' | PetStyle;

// Icono visual para cada especie del catálogo de la API
const PET_SPECIES_ICONS: Record<string, string> = {
  dragon: '🐉',
  panda: '🐼',
  perro: '🐶',
  gato: '🐱',
  tigre: '🐯',
  zorro: '🦊',
  lobo: '🐺',
  conejo: '🐰',
  tiburon: '🦈',
  buho: '🦉',
  pinguino: '🐧',
  unicornio: '🦄',
  koala: '🐨',
  leon: '🦁',
  elefante: '🐘',
  jirafa: '🦒',
  mono: '🐵',
  rana: '🐸',
  tortuga: '🐢',
  ballena: '🐋',
  delfin: '🐬',
  pulpo: '🐙',
  abeja: '🐝',
  mariposa: '🦋',
  dinosaurio: '🦖',
  hipopotamo: '🦛',
  canguro: '🦘',
  erizo: '🦔',
  mapache: '🦝',
};

// Devuelve el icono de una especie del catálogo o una huella si llega una especie nueva
export function petIcon(speciesId: string): string {
  return PET_SPECIES_ICONS[speciesId] ?? '🐾';
}

// Filtra las especies por estilo sin modificar la lista original
export function filterPets(pets: PetSpecies[], filter: PetFilter): PetSpecies[] {
  if (filter === 'all') return [...pets];
  return pets.filter((pet) => pet.style === filter);
}
