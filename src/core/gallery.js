import { obtenerAutorOEstadoInicial } from './author.js';
import { capitalizarPersonaje, capitalizarSerie, limpiarNombreTag } from './tags.js';

/**
 * Normalize the active gallery once for both the tab list and native filenames.
 * @param {import('../sites/site-strategy.js').SiteStrategy} site
 * @param {Document} doc
 */
export function readGallery(site, doc) {
  const metadata = site.readMetadata(doc);
  const artist = obtenerAutorOEstadoInicial(metadata.artists);
  const group = obtenerAutorOEstadoInicial([], metadata.groups);
  const titleAuthor = artist === "Unknown" ? site.readFallbackAuthor(doc, group !== "Unknown") : "";
  const autor = artist !== "Unknown" ? artist : obtenerAutorOEstadoInicial([titleAuthor], metadata.groups);
  const titulo = site.readTitle(doc, autor);
  const serie = metadata.series.map(capitalizarSerie).filter(Boolean).join(", ");
  const personajesDisponibles = [...new Set(metadata.characters.map(capitalizarPersonaje).filter(Boolean))];
  const tagsDisponibles = [];
  const seen = new Set();

  for (const { key } of site.menu.tagGroups) {
    for (const raw of metadata[key] ?? []) {
      const clean = limpiarNombreTag(raw);
      if (!clean || seen.has(clean)) continue;
      seen.add(clean);
      tagsDisponibles.push({ raw, clean, group: key });
    }
  }

  return { autor, titulo, serie, personajesDisponibles, tagsDisponibles };
}
