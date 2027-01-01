// ─────────────────────────────────────────────
// Extracción de Autor y Formateo en Comillas Japonesas 「xxxx」
// ─────────────────────────────────────────────

/**
 * Capitaliza adecuadamente la primera letra de cada palabra de un texto.
 * Ejemplo: "nodo" -> "Nodo", "john doe" -> "John Doe"
 * @param {string} texto - Texto a capitalizar.
 * @returns {string} Texto capitalizado.
 */
export function capitalizarNombre(texto = "") {
  if (!texto || typeof texto !== "string") return "";
  return texto
    .trim()
    .split(/\s+/)
    .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
    .join(" ");
}

/** Prefer artists, then the publishing group, skipping placeholder names. */
export function obtenerAutorOEstadoInicial(artists = [], groups = []) {
  for (const credits of [artists, groups]) {
    const names = credits.filter(name => name && !/^(n\/?a|none|unknown)$/i.test(name.trim()));
    if (names.length) return capitalizarNombre(names.join(", "));
  }
  return "Unknown";
}

/**
 * Formatea un nombre de autor capitalizándolo y envolviéndolo en comillas japonesas 「xxxx」.
 * Si el autor es "N/A", "n/a", "none" o está vacío, se sobreescribe como 「Unknown」
 * para prevenir errores de nombrado en el sistema de archivos de Windows.
 * Ejemplo: "nodo" -> "「Nodo」"
 * Ejemplo: "N/A"  -> "「Unknown」"
 * @param {string} autor - Nombre del autor.
 * @returns {string} Nombre formateado en comillas japonesas 「xxxx」.
 */
export function formatearNombreAutor(autor) {
  let autorLimpio = (autor || "").trim();
  // Eliminar comillas japonesas preexistentes si el usuario las introdujo manualmente
  autorLimpio = autorLimpio.replace(/^「\s*/, "").replace(/\s*」$/, "").trim();

  const esInvalidoOSinAutor =
    !autorLimpio ||
    /^n\/?a$/i.test(autorLimpio) ||
    /^none$/i.test(autorLimpio) ||
    /^unknown$/i.test(autorLimpio);

  if (esInvalidoOSinAutor) {
    return "「Unknown」";
  }

  const nombreCapitalizado = capitalizarNombre(autorLimpio);
  return `「${nombreCapitalizado}」`;
}
