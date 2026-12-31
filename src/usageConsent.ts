// Si el usuario quiere compartir sus datos de uso. Se guarda en el navegador, como el tema y el idioma.
const STORAGE_KEY = 'spotter.shareUsage';
const listeners = new Set<() => void>();

// null = todavía no ha contestado
let choice: boolean | null = readChoice();

function readChoice(): boolean | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'yes') return true;
    if (stored === 'no') return false;
  } catch {}
  return null;
}

export function hasAnswered(): boolean {
  return choice !== null;
}

// Sin respuesta es como un no: solo se comparte si ha dicho que sí
export function canShareUsage(): boolean {
  return choice === true;
}

export function setShareUsage(share: boolean): void {
  choice = share;
  try {
    localStorage.setItem(STORAGE_KEY, share ? 'yes' : 'no');
  } catch {}
  listeners.forEach((listener) => listener());
}

export function subscribeUsage(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
