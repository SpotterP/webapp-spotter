// Formatea la altura a la que se dejó una máquina (0 es válido; vacío o negativo devuelve null).
export function formatMachineHeight(height: number | null | undefined, locale: string): string | null {
  if (typeof height !== 'number' || !Number.isFinite(height) || height < 0) return null;
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(height);
}
