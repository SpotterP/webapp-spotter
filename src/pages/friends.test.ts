import { describe, expect, it } from 'vitest';
import type { FriendsData } from '../types';
import { cleanUsername, hasNoFriends } from './friends';

const empty: FriendsData = { friends: [], requests: [], sent: [] };
const ana = { _id: 'u2', name: 'Ana' };

describe('hasNoFriends', () => {
  it('sin nada, no tiene amigos', () => {
    expect(hasNoFriends(empty)).toBe(true);
  });

  it('con una amiga, una solicitud recibida o una enviada, ya no está vacío', () => {
    expect(hasNoFriends({ ...empty, friends: [ana] })).toBe(false);
    expect(hasNoFriends({ ...empty, requests: [{ _id: 'r1', user: ana }] })).toBe(false);
    expect(hasNoFriends({ ...empty, sent: [{ _id: 'r2', user: ana }] })).toBe(false);
  });
});

describe('cleanUsername', () => {
  it('quita la @ y los espacios y lo pone en minúsculas', () => {
    expect(cleanUsername('  @Ana.Fit ')).toBe('ana.fit');
    expect(cleanUsername('@')).toBe('');
  });
});
