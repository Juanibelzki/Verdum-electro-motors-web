/**
 * Verdun Automotores — Christmas Edition 2026.
 *
 * Interruptor manual: en `false` la web vuelve a su apariencia original,
 * sin importar la fecha.
 */
export const CHRISTMAS_THEME_ENABLED = true;

/** Primer instante en que se muestra el tema: 1 de diciembre de 2026, 00:00 (hora local). */
const SEASON_START = new Date(2026, 11, 1);
/** Primer instante en que deja de mostrarse: 1 de enero de 2027, 00:00 (hora local). */
const SEASON_END = new Date(2027, 0, 1);

/**
 * Permite previsualizar el tema fuera de fecha (`?navidad=on`) o verlo apagado
 * (`?navidad=off`). No puede encenderlo si CHRISTMAS_THEME_ENABLED es false.
 */
const readPreviewOverride = (): boolean | null => {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("navidad");
  if (value === "on") return true;
  if (value === "off") return false;
  return null;
};

export function isChristmasThemeActive(now: Date = new Date()): boolean {
  if (!CHRISTMAS_THEME_ENABLED) return false;

  const override = readPreviewOverride();
  if (override !== null) return override;

  // Comparar instantes completos (y no solo el mes) evita que el tema
  // reaparezca en diciembre de otros años o se corte mal en el cambio de año.
  return now >= SEASON_START && now < SEASON_END;
}

/** Se evalúa una vez por carga de página. */
export const christmasThemeActive = isChristmasThemeActive();
