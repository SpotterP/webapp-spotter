import type { FriendsData } from '../types';

// Sin amigos ni solicitudes (ni recibidas ni enviadas): la página enseña un mensaje en vez de las listas vacías
export function hasNoFriends(data: FriendsData): boolean {
  return data.friends.length === 0 && data.requests.length === 0 && data.sent.length === 0;
}

/** Lo escrito como nombre de usuario: sin espacios a los lados, sin la @ del principio y en minúsculas. */
export function cleanUsername(text: string): string {
  return text.trim().replace(/^@/, '').toLowerCase();
}
