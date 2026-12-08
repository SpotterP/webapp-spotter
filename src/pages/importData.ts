/** Lo que devuelve POST /users/me/import: cuántas cosas se han guardado. */
export interface ImportResult {
  routines: number;
  sessions: number;
  bodyWeights: number;
  bodyMeasurements: number;
}

/**
 * Lee el texto de un archivo elegido para importar. Devuelve el JSON tal cual, sin tocarlo, o
 * null si no es un JSON de Spotter (no es un objeto con `routines`). La API hace la validación
 * completa y responde 422 con el motivo; esto solo evita enviar lo que seguro no vale.
 */
export function parseImportFile(text: string): Record<string, unknown> | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (!Array.isArray((data as { routines?: unknown }).routines)) return null;
  return data as Record<string, unknown>;
}
