import { SiteStrategy } from './site-strategy.js';

const selectors = {
  download: [
    "#dl-button",
    "a#dl-button",
    "button#dl-button",
    "a[href*='download']",
    "button[onclick*='download']",
    ".download-button",
    ".dl-button",
    "[data-action='download']",
    "a.btn-download",
    "button.btn-download"
  ],
  artists: [
    "#artists ul.comma-list li a",
    "#artists a",
    "#artists li",
    "#artists",
    ".gallery-info td a[href*='/artist/']",
    "#artist-list a",
    ".artist-list a"
  ],
  groups: [
    "#groups ul.comma-list li a",
    "#groups a",
    "#groups li",
    "#groups",
    "td#groups a[href*='/group/']",
    ".gallery-info td#groups a",
    "#group-list a",
    ".group-list a"
  ],
  tags: [
    "#tags ul.tags li a",
    "#tags li a",
    "#tags a",
    ".tags li a",
    ".tags a",
    "a[href*='/tag/']"
  ],
  series: [
    "#series ul.comma-list li a",
    "#series a",
    "#series li",
    "#series",
    "td#series a[href*='/series/']",
    ".gallery-info td#series a",
    "a[href*='/series/']",
    ".series-list a"
  ],
  characters: [
    "#characters ul.tags li a",
    "#characters li a",
    "#characters a",
    ".tags li a[href*='/character/']",
    "a[href*='/character/']"
  ],
};

const navigation = [
  "a[href*='/reader/']", "a[href*='/galleries/']", "a[href*='/artist/']",
  "a[href*='/group/']", "a[href*='/tag/']", "a[href*='/series/']",
  "a[href*='/character/']", "a[href*='/language/']", ".thumbnail-container",
  ".thumbnail-list", "#gallery-images", ".gallery-preview", "[class*='thumbnail']"
].join(", ");

function readList(doc, candidates) {
  for (const selector of candidates) {
    const names = Array.from(doc.querySelectorAll(selector), el => el.textContent.trim()).filter(Boolean);
    if (names.length) return [...new Set(names)];
  }
  return [];
}

function readCredits(doc, candidates, label) {
  const names = readList(doc, candidates);
  if (names.length) return names;

  for (const cell of doc.querySelectorAll("td, th, .gallery-info tr")) {
    if (!label.test(cell.textContent)) continue;
    const name = cell.parentElement?.querySelector("a")?.textContent.trim();
    if (name) return [name];
  }
  return [];
}

export class HitomiStrategy extends SiteStrategy {
  constructor() {
    super("hitomi", "hitomi.la", {
      name: "Hitomi",
      icon: "https://raw.githubusercontent.com/Baalgarthem/hitomi-download-clicker/principal/media/hitomi-logo.png",
      seriesLabel: "Serie",
      tagGroups: [{ key: "tags", label: "Tags" }]
    });
  }

  readMetadata(doc) {
    return {
      artists: readCredits(doc, selectors.artists, /artist/i),
      groups: readCredits(doc, selectors.groups, /group|grupo/i),
      series: readList(doc, selectors.series).slice(0, 1),
      characters: readList(doc, selectors.characters),
      tags: readList(doc, selectors.tags)
    };
  }

  readTitle(doc, author) {
    let titulo = (doc.title || "").trim();

    // Si el título viene vacío, es genérico del sitio o es una URL, buscar en elementos H1 del DOM
    if (!titulo || /^(?:hitomi(?:\.la)?|read online at hitomi(?:\.la)?)$/i.test(titulo) || titulo.startsWith("http")) {
      const elH1 = doc.querySelector("h1 a, #gallery-brand a, .gallery-info h1, h1");
      if (elH1 && elH1.textContent) {
        titulo = elH1.textContent.trim();
      }
    }

    if (!titulo) {
      titulo = doc.title || doc.URL || "";
    }

    // 1. Eliminar sufijos del sitio web (ej. | Hitomi.la, - Hitomi.la, / Hitomi.la, ┃ Hitomi.la)
    titulo = titulo.replace(/\s*[\|║\-\/┃]\s*Hitomi(?:\.la)?.*$/i, "").trim();
    titulo = titulo.replace(/^Read online at Hitomi(?:\.la)?\s*[\|║\-\/┃]\s*/i, "").trim();

    // 2. Eliminar cualquier etiqueta 「...」 o corchete de serie 【...】 preexistente en el cuerpo del título
    titulo = titulo.replace(/「[^」]+」/g, "").replace(/【[^】]+】/g, "").trim();

    // 3. Eliminar 'by <autor>' o 'por <autor>' si está presente al final o dentro del título
    const autorLimpio = (author || "").trim();
    if (autorLimpio) {
      const regexByAutor = new RegExp(`\\s+(?:by|por)\\s+${autorLimpio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      titulo = titulo.replace(regexByAutor, "").trim();
    }

    // Eliminar cualquier 'by ...' residual al final si fue cortado
    titulo = titulo.replace(/\s+(?:by|por)\s+[\w\s\.\-]+$/i, "").trim();

    // 4. Eliminar delimitadores de tags antiguos que pudieran estar en el título
    titulo = titulo.split("┃")[0].trim();
    titulo = titulo.replace(/\s*[⟨\[\(].*?[⟩\]\)]\s*$/g, "").trim();

    return titulo.replace(/\s+/g, " ");
  }

  findDownloadButton(doc, isVisible) {
    const available = el => !el.closest(navigation) && isVisible(el);
    for (const selector of selectors.download) {
      const button = Array.from(doc.querySelectorAll(selector)).find(available);
      if (button) return button;
    }

    for (const el of doc.querySelectorAll("button, a, div[role='button'], span[role='button']")) {
      const label = [el.id, el.className, el.textContent, el.title, el.getAttribute("aria-label")].join(" ");
      if (/dl-button|download|descargar/i.test(label) && available(el)) return el;
    }
    return null;
  }

  isDownload(element, isProgrammatic) {
    if (element.closest(navigation)) {
      element.removeAttribute("download");
      return false;
    }

    const href = element.getAttribute("href") || "";
    const filename = element.getAttribute("download") || "";
    return isProgrammatic ||
      element.hasAttribute("data-hitomi-nombre-final") ||
      /dl-button|download/i.test(`${element.id} ${element.className}`) ||
      /\/download\/|\.(zip|cbz)(?:[?#]|$)|^blob:/i.test(href) ||
      filename.includes(".");
  }

  prepareLinks(doc) {
    for (const link of doc.querySelectorAll("a[href*='/reader/'][download], .thumbnail-container a[download], .thumbnail-list a[download]")) {
      link.removeAttribute("download");
    }
  }
}
