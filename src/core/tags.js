// ─────────────────────────────────────────────
// Extracción de Tags y Formateo Personalizado (┃ / ⟨⟩ / [] / ())
// ─────────────────────────────────────────────

import { ESTILOS_SEPARADOR, CLAVES } from '../config/constants.js';
import { MAX_FILENAME_LENGTH, sanearNombreArchivoFileSystem, leerValorGM } from '../utils/dom.js';
import { formatearNombreAutor } from './author.js';


/**
 * Limpia el texto de un tag removiendo símbolos de género (♀, ♂) y prefijos de categoría.
 * Ejemplo: "female:anal intercourse ♀" -> "anal intercourse"
 * Ejemplo: "glasses ♀" -> "glasses"
 * @param {string} rawTag - Texto bruto del tag.
 * @returns {string} Nombre limpio del tag.
 */
export function limpiarNombreTag(rawTag = "") {
  if (!rawTag || typeof rawTag !== "string") return "";

  let tag = rawTag.trim();
  tag = tag.replace(/[♀♂]/g, "").trim();
  tag = tag.replace(/^(?:female|male|group|parody|character|language):/i, "").trim();
  return tag.replace(/\s+/g, " ");
}

/**
 * Capitaliza cada palabra de una cadena de texto (Title Case).
 * Ejemplo: "gundam wing" -> "Gundam Wing"
 * @param {string} str - Nombre bruto de la serie.
 * @returns {string} Nombre de la serie formateado en Title Case.
 */
export function capitalizarSerie(str = "") {
  if (!str || typeof str !== "string") return "";
  let texto = str.trim();
  texto = texto.replace(/\s*-\s*all$/i, "").trim();

  if (/^(?:n\/?a|none)$/i.test(texto)) return "";

  return texto.replace(/\b[a-zA-ZáéíóúÁÉÍÓÚñÑ]+/g, word => {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

/**
 * Formatea un arreglo de tags seleccionados aplicando el estilo de separador / envolvente elegido.
 * Estilos:
 *  - 'pipe'   -> " ┃ TAGS：tag1 tag2 ┃"
 *  - 'angle'  -> " ⟨tag1 tag2⟩"
 *  - 'square' -> " [tag1 tag2]"
 *  - 'paren'  -> " (tag1 tag2)"
 * @param {Array<string>} tagsSeleccionados - Arreglo con los nombres limpios de los tags elegidos.
 * @param {string} estiloId - Identificador del estilo ('pipe', 'angle', 'square', 'paren').
 * @returns {string} Cadena formateada según el estilo elegido.
 */
export function formatearCadenaTags(tagsSeleccionados = [], estiloId = null) {
  if (!Array.isArray(tagsSeleccionados) || tagsSeleccionados.length === 0) {
    return "";
  }

  const tagsValidos = tagsSeleccionados
    .map(t => (typeof t === "string" ? limpiarNombreTag(t) : (typeof t === "object" && t ? limpiarNombreTag(t.clean || t.raw) : "")))
    .filter(Boolean);

  if (tagsValidos.length === 0) return "";

  const estiloFinal = estiloId || leerValorGM(CLAVES.estiloSeparador, "pipe");

  const configEstilo = ESTILOS_SEPARADOR[estiloFinal] || ESTILOS_SEPARADOR.pipe;
  return `${configEstilo.prefijo}${tagsValidos.join(" ")}${configEstilo.sufijo}`;
}

// Keep both delimiters when the filename limit would cut through the Pipe section.
function joinTitleAndTags(title, section) {
  const { prefijo, sufijo } = ESTILOS_SEPARADOR.pipe;
  if (!section.startsWith(prefijo)) return title + section;
  const combined = sanearNombreArchivoFileSystem(title + section);
  if (combined.endsWith(sufijo)) return combined;

  const base = sanearNombreArchivoFileSystem(title);
  const tags = sanearNombreArchivoFileSystem(section.slice(prefijo.length, -sufijo.length));
  if (!tags) return base;

  const capacity = MAX_FILENAME_LENGTH - prefijo.length - sufijo.length;
  const firstWordLength = tags.split(" ", 1)[0].length;
  const visibleTitle = base.slice(0, Math.max(1, capacity - firstWordLength)).trimEnd();
  const room = capacity - visibleTitle.length;
  const boundary = tags.length > room ? tags.lastIndexOf(" ", room) : tags.length;
  const visibleTags = tags.slice(0, boundary > 0 ? boundary : room);
  return visibleTitle + prefijo + visibleTags + sufijo;
}

/**
 * Genera el título/nombre final completo combinando autor, título base limpio, tags y sufijo de serie.
 * Formatos de salida:
 *  - Sin tags ni serie: 「Nodo」 Good Teachers 4
 *  - Con tags: 「Nodo」 Good Teachers 4 ┃ TAGS：tag1 tag2 tag3 ┃
 *  - Con tags y serie: 「Nodo」 Good Teachers 4 ┃ TAGS：tag1 tag2 ┃ 【Gundam Wing】
 * @param {Object} opciones - Parámetros de formateo.
 * @param {string} opciones.tituloOriginal - Título de la estrategia o edición manual.
 * @param {string} opciones.autor - Nombre del autor.
 * @param {Array<string>} opciones.tagsSeleccionados - Lista de tags seleccionados.
 * @param {string} opciones.estiloSeparador - Estilo del separador ('pipe', 'angle', etc.).
 * @param {string} opciones.serie - Nombre de la serie (opcional).
 * @param {boolean} opciones.incluirSerie - Si debe forzarse la inclusión de la serie.
 * @returns {string} Nombre final estructurado sin repeticiones ni sitio web.
 */
export function obtenerNombreFinalCompleto(opciones = {}) {
  const {
    tituloOriginal = "",
    autor = null,
    tagsSeleccionados = [],
    personajesSeleccionados = [],
    estiloSeparador = null,
    serie = "",
    incluirSerie = null
  } = opciones;

  // Elemento 1 (Prefijo): Autor o Grupo formateado (ej. 「Nodo」, 「Kemusi」 o 「Unknown」 si es N/A)
  const autorFormateado = formatearNombreAutor(autor);
  const tituloLimpio = tituloOriginal.trim();

  // Elemento 3: Tags con su respectivo separador/envolvente (ej. ┃ TAGS：tags ┃ / ⟨tags⟩)
  const seccionTags = formatearCadenaTags(tagsSeleccionados, estiloSeparador);

  // Elemento 4 (Sufijo Serie): Serie con corchetes japoneses 【Serie】 al final del nombre si la opción está activa
  const debeIncluirSerie = incluirSerie !== null ? incluirSerie : leerValorGM(CLAVES.incluirSerie, false);
  let seccionSerie = "";

  if (debeIncluirSerie) {
    const serieLimpia = capitalizarSerie(serie);
    if (serieLimpia) {
      seccionSerie = ` 【${serieLimpia}】`;
    }
  }

  // Elemento 5 (Sufijo Personajes): Personajes seleccionados entre corchetes japoneses 【Personaje1 Personaje2】 siempre después de la serie
  const seccionPersonajes = formatearCadenaPersonajes(personajesSeleccionados);

  const base = `${autorFormateado} ${tituloLimpio}`.trim();
  const taggedTitle = joinTitleAndTags(base, seccionTags);
  return sanearNombreArchivoFileSystem(taggedTitle + seccionSerie + seccionPersonajes);
}

/**
 * Capitaliza cada palabra de un nombre de personaje (Title Case).
 * Ejemplo: "relena peacecraft" -> "Relena Peacecraft"
 * Ejemplo: "dermail catalonia" -> "Dermail Catalonia"
 * @param {string} str - Nombre bruto del personaje.
 * @returns {string} Nombre del personaje formateado en Title Case.
 */
export function capitalizarPersonaje(str = "") {
  if (!str || typeof str !== "string") return "";
  let texto = str.trim();
  texto = texto.replace(/\s*-\s*all$/i, "").trim();
  texto = texto.replace(/^character:/i, "").trim();
  texto = texto.replace(/[♀♂]/g, "").trim();

  if (/^(?:n\/?a|none)$/i.test(texto)) return "";

  return texto.replace(/\b[a-zA-ZáéíóúÁÉÍÓÚñÑ]+/g, word => {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

/**
 * Formatea un arreglo de personajes seleccionados en el sufijo corchete japonés 【Personaje1 Personaje2】.
 * @param {Array<string>} personajesSeleccionados - Arreglo de personajes seleccionados.
 * @returns {string} Cadena formateada ej. " 【Relena Peacecraft Dermail Catalonia】".
 */
export function formatearCadenaPersonajes(personajesSeleccionados = []) {
  if (!Array.isArray(personajesSeleccionados) || personajesSeleccionados.length === 0) {
    return "";
  }
  const limpios = personajesSeleccionados.map(p => capitalizarPersonaje(p)).filter(Boolean);
  if (limpios.length === 0) return "";
  return ` 【${limpios.join(" ")}】`;
}

/**
 * Formatea el título de un cómic con su autor para visualización general.
 * @param {string} tituloBruto - Título original del cómic.
 * @param {string} autorNombre - Nombre del autor del cómic (opcional).
 * @returns {string} Título formateado con autor.
 */
export function obtenerTituloConAutor(tituloBruto = "", autorNombre = "") {
  return obtenerNombreFinalCompleto({ tituloOriginal: tituloBruto, autor: autorNombre });
}
