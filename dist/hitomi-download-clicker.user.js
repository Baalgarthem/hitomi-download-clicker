// ==UserScript==
// @name         Hitomi Clicker
// @namespace    https://github.com/Baalgarthem/
// @version      2.13.2
// @description  Recorre pestañas abiertas de Hitomi y nhentai y ejecuta descargas automáticas organizando archivos en 3 componentes: 「Autor/Grupo」 Título ┃ TAGS：tag1 tag2 tag3 ┃. Incluye edición de autor y título por ítem, fallback automático a grupo o Unknown en N/A, selección de delimitadores, extensión .cbz, sufijo de serie 【Serie】 y personajes 【Personaje1 Personaje2】, y menú modal de confirmación con IPC.
// @author       Baalgarthem
// @icon         https://raw.githubusercontent.com/Baalgarthem/hitomi-download-clicker/principal/media/hitomi-logo.ico
// @downloadURL  https://raw.githubusercontent.com/Baalgarthem/hitomi-download-clicker/principal/dist/hitomi-download-clicker.user.js
// @updateURL    https://raw.githubusercontent.com/Baalgarthem/hitomi-download-clicker/principal/dist/hitomi-download-clicker.user.js
// @match        https://hitomi.la/*
// @match        https://nhentai.net/*
// @grant        unsafeWindow
// @grant        GM_download
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addValueChangeListener
// @grant        GM_listValues
// @grant        GM_deleteValue
// @run-at       document-idle
// @noframes
// @license      MIT
// ==/UserScript==


(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

/* ════════════════════════════════════════════════════════════ */
/*             MÓDULO: src/sites/site-strategy.js             */
/* ════════════════════════════════════════════════════════════ */
  var SiteStrategy;
  var init_site_strategy = __esm({
    "src/sites/site-strategy.js"() {
      SiteStrategy = class {
        /** @param {string} id @param {string} host @param {SiteMenu} menu */
        constructor(id, host, menu) {
          this.id = id;
          this.host = host;
          this.menu = menu;
        }
        matches(url) {
          return url.protocol === "https:" && url.hostname === this.host;
        }
        /** @returns {GalleryMetadata} */
        readMetadata(doc) {
          throw new Error("Implement readMetadata");
        }
        /** Consulted only if both the artist and group credits are missing or invalid. */
        readFallbackAuthor(doc) {
          return "";
        }
        readTitle(doc, author) {
          throw new Error("Implement readTitle");
        }
        findDownloadButton(doc, isVisible) {
          throw new Error("Implement findDownloadButton");
        }
        /** Return the actual action, which may appear asynchronously in a native menu. */
        async resolveAction(trigger, format, isVisible) {
          return trigger;
        }
        /** A direct download is also its own trigger. Menus only commit a format item. */
        getManualAction(element) {
          const trigger = element.closest("[data-hitomi-trigger]");
          return trigger ? { trigger, format: null } : null;
        }
        isDownload(element, isProgrammatic, reference) {
          throw new Error("Implement isDownload");
        }
        // Most sites need no repairs to native links.
        prepareLinks(doc) {
        }
      };
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                MÓDULO: src/sites/hitomi.js                 */
/* ════════════════════════════════════════════════════════════ */
  function readList(doc, candidates) {
    for (const selector of candidates) {
      const names = Array.from(doc.querySelectorAll(selector), (el) => el.textContent.trim()).filter(Boolean);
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
  var selectors, navigation, HitomiStrategy;
  var init_hitomi = __esm({
    "src/sites/hitomi.js"() {
      init_site_strategy();
      selectors = {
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
        ]
      };
      navigation = [
        "a[href*='/reader/']",
        "a[href*='/galleries/']",
        "a[href*='/artist/']",
        "a[href*='/group/']",
        "a[href*='/tag/']",
        "a[href*='/series/']",
        "a[href*='/character/']",
        "a[href*='/language/']",
        ".thumbnail-container",
        ".thumbnail-list",
        "#gallery-images",
        ".gallery-preview",
        "[class*='thumbnail']"
      ].join(", ");
      HitomiStrategy = class extends SiteStrategy {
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
          if (!titulo || /^(?:hitomi(?:\.la)?|read online at hitomi(?:\.la)?)$/i.test(titulo) || titulo.startsWith("http")) {
            const elH1 = doc.querySelector("h1 a, #gallery-brand a, .gallery-info h1, h1");
            if (elH1 && elH1.textContent) {
              titulo = elH1.textContent.trim();
            }
          }
          if (!titulo) {
            titulo = doc.title || doc.URL || "";
          }
          titulo = titulo.replace(/\s*[\|║\-\/┃]\s*Hitomi(?:\.la)?.*$/i, "").trim();
          titulo = titulo.replace(/^Read online at Hitomi(?:\.la)?\s*[\|║\-\/┃]\s*/i, "").trim();
          titulo = titulo.replace(/「[^」]+」/g, "").replace(/【[^】]+】/g, "").trim();
          const autorLimpio = (author || "").trim();
          if (autorLimpio) {
            const regexByAutor = new RegExp(`\\s+(?:by|por)\\s+${autorLimpio.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
            titulo = titulo.replace(regexByAutor, "").trim();
          }
          titulo = titulo.replace(/\s+(?:by|por)\s+[\w\s\.\-]+$/i, "").trim();
          titulo = titulo.split("\u2503")[0].trim();
          titulo = titulo.replace(/\s*[⟨\[\(].*?[⟩\]\)]\s*$/g, "").trim();
          return titulo.replace(/\s+/g, " ");
        }
        findDownloadButton(doc, isVisible) {
          const available = (el) => !el.closest(navigation) && isVisible(el);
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
          return isProgrammatic || element.hasAttribute("data-hitomi-nombre-final") || /dl-button|download/i.test(`${element.id} ${element.className}`) || /\/download\/|\.(zip|cbz)(?:[?#]|$)|^blob:/i.test(href) || filename.includes(".");
        }
        prepareLinks(doc) {
          for (const link of doc.querySelectorAll("a[href*='/reader/'][download], .thumbnail-container a[download], .thumbnail-list a[download]")) {
            link.removeAttribute("download");
          }
        }
      };
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                MÓDULO: src/sites/nhentai.js                */
/* ════════════════════════════════════════════════════════════ */
  function isGallery(doc) {
    return /^\/g\/\d+\/?$/.test(doc.location.pathname);
  }
  function enabled(element) {
    return element && !element.matches(":disabled, [aria-disabled='true'], .disabled");
  }
  function getMenu(trigger) {
    const wrapper = trigger.closest("#download-wrapper");
    if (wrapper) return wrapper.querySelector('.download-menu[role="menu"]');
    const sibling = trigger.nextElementSibling;
    return sibling?.matches('.download-menu[role="menu"]') ? sibling : null;
  }
  function getFormat(item) {
    const format = item.textContent.trim().toLowerCase();
    return formats.includes(format) ? format : null;
  }
  function readTag(link) {
    const name = link.querySelector(".name");
    if (name) return name.textContent.trim();
    const copy = link.cloneNode(true);
    copy.querySelectorAll(".count").forEach((node) => node.remove());
    return copy.textContent.trim().replace(/\s+/g, " ");
  }
  var fields, triggerSelector, itemSelector, formats, headingSelector, NHentaiStrategy;
  var init_nhentai = __esm({
    "src/sites/nhentai.js"() {
      init_site_strategy();
      fields = /* @__PURE__ */ new Map([
        ["artist", "artists"],
        ["group", "groups"],
        ["parody", "series"],
        ["character", "characters"],
        ["tag", "tags"],
        ["category", "categories"],
        ["language", "languages"]
      ]);
      triggerSelector = 'button#download[aria-haspopup="menu"]';
      itemSelector = 'button.download-menu-item[role="menuitem"]';
      formats = ["zip", "cbz"];
      headingSelector = "#info h1.title, #info h1, #info-block h1, h1.title";
      NHentaiStrategy = class extends SiteStrategy {
        constructor() {
          super("nhentai", "nhentai.net", {
            name: "nhentai",
            seriesLabel: "Parodias",
            formats,
            tagGroups: [
              { key: "tags", label: "Etiquetas" },
              { key: "categories", label: "Categor\xEDas" },
              { key: "languages", label: "Idiomas" },
              { key: "artists", label: "Artistas" },
              { key: "groups", label: "Grupos" }
            ]
          });
        }
        readMetadata(doc) {
          const values = Object.fromEntries(Array.from(fields.values(), (key) => [key, /* @__PURE__ */ new Set()]));
          const root = doc.querySelector("#tags") ?? doc;
          for (const link of root.querySelectorAll(".tag-container .tags a[href]")) {
            const field = fields.get(link.pathname.split("/")[1]);
            if (!field || link.origin !== doc.location.origin) continue;
            const name = readTag(link);
            if (name) values[field].add(name);
          }
          return Object.fromEntries(Object.entries(values).map(([key, names]) => [key, [...names]]));
        }
        readFallbackAuthor(doc, hasGroup = false) {
          const heading = doc.querySelector(headingSelector);
          const before = heading?.querySelector(".before")?.textContent;
          const credit = before?.match(/\[([^\[\]]+)\]\s*$/u)?.[1].trim();
          if (!credit) return "";
          const artist = credit.match(/^[^()]+\s*\(\s*([^()]+?)\s*\)$/u)?.[1];
          if (artist) return artist.trim();
          return hasGroup || /[()]/u.test(credit) ? "" : credit;
        }
        readTitle(doc) {
          const heading = doc.querySelector(headingSelector);
          const pretty = heading?.querySelector(".pretty")?.textContent.trim();
          if (pretty) return pretty.replace(/\s+/g, " ");
          const plain = heading?.cloneNode(true);
          plain?.querySelectorAll(".before, .after").forEach((node) => node.remove());
          const title = plain?.textContent ?? doc.title;
          return title.replace(/\s*[\-|–—┃]\s*nhentai(?:\.net)?\b.*$/i, "").replace(/\s+/g, " ").trim();
        }
        findDownloadButton(doc, isVisible) {
          if (!isGallery(doc)) return null;
          const trigger = doc.querySelector(triggerSelector);
          if (enabled(trigger)) this.mountDownloader(trigger);
          return enabled(trigger) && isVisible(trigger) ? trigger : null;
        }
        mountDownloader(trigger) {
          const doc = trigger.ownerDocument;
          if (doc.getElementById("nhentai-custom-downloader")) return;
          const wrapper = trigger.closest("#download-wrapper") || trigger;
          const button = doc.createElement("button");
          button.id = "nhentai-custom-downloader";
          button.type = "button";
          const label = doc.createElement("span");
          label.className = "nhentai-downloader-label";
          label.textContent = "Descargar";
          button.appendChild(label);
          button.setAttribute("aria-label", "Abrir nhentai downloader");
          button.style.cssText = "position:relative;overflow:hidden;isolation:isolate;cursor:pointer;padding:10px 18px;border:1px solid #e75b83;border-radius:8px;background:#a82050;color:white;font-weight:700;";
          const ghost = doc.createElement("span");
          ghost.textContent = "nhentai downloader";
          ghost.setAttribute("aria-hidden", "true");
          ghost.style.cssText = "position:absolute;inset:0;z-index:-1;display:grid;place-items:center;white-space:nowrap;font-size:18px;opacity:.22;pointer-events:none;";
          button.prepend(ghost);
          button.addEventListener("click", () => doc.getElementById("hitomi-clicker-pastilla")?.click());
          wrapper.insertAdjacentElement("afterend", button);
          wrapper.style.position = "absolute";
          wrapper.style.clipPath = "inset(50%)";
          wrapper.style.pointerEvents = "none";
          wrapper.setAttribute("aria-hidden", "true");
          trigger.tabIndex = -1;
        }
        updateDownloaderState(doc, processed, forced = false) {
          const button = doc.getElementById("nhentai-custom-downloader");
          if (!button) return;
          const label = button.querySelector(".nhentai-downloader-label");
          const text = processed ? forced ? "Re-descargado" : "Descargado" : "Descargar";
          if (label.textContent !== text) label.textContent = text;
          button.disabled = processed;
          button.setAttribute("aria-label", text);
          button.style.cursor = processed ? "not-allowed" : "pointer";
          button.style.background = processed ? "#355d49" : "#a82050";
          button.style.borderColor = processed ? "#58a879" : "#e75b83";
        }
        async resolveAction(trigger, format, isVisible) {
          if (!formats.includes(format) || !enabled(trigger)) return null;
          const findItem = () => {
            const items = getMenu(trigger)?.querySelectorAll(itemSelector) ?? [];
            return Array.from(items).find((item2) => getFormat(item2) === format && enabled(item2) && isVisible(item2));
          };
          if (trigger.getAttribute("aria-expanded") !== "true" && !findItem()) trigger.click();
          const item = findItem();
          if (item) return item;
          return new Promise((resolve) => {
            const finish = (result) => {
              clearTimeout(timer);
              observer.disconnect();
              resolve(result);
            };
            const observer = new MutationObserver(() => {
              const action = findItem();
              if (action) finish(action);
            });
            const timer = setTimeout(() => finish(findItem() ?? null), 1500);
            observer.observe(trigger.parentElement, { childList: true, subtree: true, attributes: true, characterData: true });
          });
        }
        getManualAction(element) {
          const item = element.closest(itemSelector);
          if (!enabled(item) || !isGallery(item.ownerDocument)) return null;
          const trigger = item.ownerDocument.querySelector(triggerSelector);
          const format = getFormat(item);
          if (!trigger || !format || !getMenu(trigger)?.contains(item)) return null;
          return { trigger, format };
        }
        isDownload(element, isProgrammatic, reference) {
          if (!isGallery(element.ownerDocument) || element.tagName !== "A") return false;
          const href = element.getAttribute("href") || "";
          const name = reference || element.getAttribute("download") || "";
          if (/\.torrent\b|\/torrent\/|^magnet:/i.test(href + " " + name)) return false;
          return /\.(zip|cbz)(?:[?#]|$)/i.test(name) || /\.(zip|cbz)(?:[?#]|$)/i.test(href) || isProgrammatic && href.startsWith("blob:");
        }
      };
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*               MÓDULO: src/sites/registry.js                */
/* ════════════════════════════════════════════════════════════ */
  function resolveSite(url, strategies = sites) {
    return strategies.find((site) => site.matches(url)) ?? null;
  }
  var sites, activeSite;
  var init_registry = __esm({
    "src/sites/registry.js"() {
      init_hitomi();
      init_nhentai();
      sites = [new HitomiStrategy(), new NHentaiStrategy()];
      activeSite = resolveSite(window.location);
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*              MÓDULO: src/config/constants.js               */
/* ════════════════════════════════════════════════════════════ */
  function generarIdPestana() {
    const CLAVE = `${prefix}_clicker_identidad_pestana`;
    try {
      let id = sessionStorage.getItem(CLAVE);
      if (!id) {
        id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem(CLAVE, id);
      }
      return id;
    } catch {
      return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
  }
  var CONFIGURACION, ESTILOS_SEPARADOR, prefix, ID_PESTANA, CLAVES, ESTADO;
  var init_constants = __esm({
    "src/config/constants.js"() {
      init_registry();
      CONFIGURACION = {
        intervaloBusquedaBoton: 150,
        intentosBusquedaBoton: 40,
        tiempoEntreOrdenes: 120,
        tiempoRespuestaPestana: 4e3,
        ids: {
          pastilla: "hitomi-clicker-pastilla",
          anfitrion: "hitomi-clicker-interfaz",
          modalBackdrop: "hitomi-clicker-modal-backdrop"
        }
      };
      ESTILOS_SEPARADOR = {
        pipe: { id: "pipe", label: "\u2503 Pipe", prefijo: " \u2503 TAGS\uFF1A", sufijo: " \u2503" },
        angle: { id: "angle", label: "\u27E8\u27E9 Angular", prefijo: " \u27E8", sufijo: "\u27E9" },
        square: { id: "square", label: "[] Corchete", prefijo: " [", sufijo: "]" },
        paren: { id: "paren", label: "() Par\xE9ntesis", prefijo: " (", sufijo: ")" }
      };
      prefix = activeSite?.id;
      ID_PESTANA = activeSite ? generarIdPestana() : null;
      CLAVES = {
        presencia: (id) => `${prefix}_presencia_${id}`,
        orden: `${prefix}_orden_global`,
        respuesta: (nonce, id) => `${prefix}_respuesta_${nonce}_${id}`,
        memoriaPaginas: `${prefix}_paginas_procesadas`,
        urlPestana: (id) => `${prefix}_url_${id}`,
        tituloPestana: (id) => `${prefix}_titulo_${id}`,
        autorPestana: (id) => `${prefix}_autor_${id}`,
        tagsPestana: (id) => `${prefix}_tags_${id}`,
        seriePestana: (id) => `${prefix}_serie_${id}`,
        personajesPestana: (id) => `${prefix}_personajes_${id}`,
        timestampPestana: (id) => `${prefix}_timestamp_${id}`,
        pingPresencia: `${prefix}_ping_presencia_global`,
        estiloSeparador: `${prefix}_estilo_separador_tags`,
        usarCbz: `${prefix}_usar_extension_cbz`,
        cerrarPestana: `${prefix}_cerrar_pestana_al_descargar`,
        modoForzado: `${prefix}_modo_forzado`,
        bloquearBotonNativo: `${prefix}_bloquear_boton_nativo`,
        incluirSerie: `${prefix}_incluir_serie_sufijo`,
        ordenCerrarPestanas: `${prefix}_orden_cerrar_pestanas`
      };
      ESTADO = {
        bloqueado: false,
        permitirClicForzado: false,
        ordenesEjecutadas: /* @__PURE__ */ new Set(),
        botonPastilla: null,
        archiveFormat: null,
        tagsSeleccionadosPorPestana: /* @__PURE__ */ new Map(),
        personajesSeleccionadosPorPestana: /* @__PURE__ */ new Map(),
        titulosEditadosPorPestana: /* @__PURE__ */ new Map(),
        autoresEditadosPorPestana: /* @__PURE__ */ new Map(),
        ultimoNombreFinal: null
      };
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                MÓDULO: src/core/storage.js                 */
/* ════════════════════════════════════════════════════════════ */
  var StorageService, GMStorageService, defaultStorage;
  var init_storage = __esm({
    "src/core/storage.js"() {
      StorageService = class {
        /**
         * Obtiene un valor almacenado.
         * @param {string} clave - Clave de almacenamiento.
         * @param {any} valorDefecto - Valor predeterminado si no existe.
         * @returns {any}
         */
        get(clave, valorDefecto = null) {
          throw new Error("M\xE9todo 'get' no implementado");
        }
        /**
         * Guarda un valor en el almacenamiento.
         * @param {string} clave - Clave de almacenamiento.
         * @param {any} valor - Valor a almacenar.
         */
        set(clave, valor) {
          throw new Error("M\xE9todo 'set' no implementado");
        }
        /**
         * Elimina un valor del almacenamiento.
         * @param {string} clave - Clave a eliminar.
         */
        delete(clave) {
          throw new Error("M\xE9todo 'delete' no implementado");
        }
        /**
         * Retorna una lista con todas las claves disponibles.
         * @returns {string[]}
         */
        listKeys() {
          throw new Error("M\xE9todo 'listKeys' no implementado");
        }
      };
      GMStorageService = class extends StorageService {
        get(clave, valorDefecto = null) {
          try {
            if (typeof GM_getValue !== "undefined") {
              const valor = GM_getValue(clave, valorDefecto);
              if (valor !== void 0 && valor !== null) return valor;
            }
            if (typeof localStorage !== "undefined") {
              const item = localStorage.getItem(clave);
              if (item !== null) {
                try {
                  return JSON.parse(item);
                } catch {
                  return item;
                }
              }
            }
          } catch (e) {
            console.error(`[GMStorageService] Error al leer clave ${clave}:`, e);
          }
          return valorDefecto;
        }
        set(clave, valor) {
          try {
            if (typeof GM_setValue !== "undefined") {
              GM_setValue(clave, valor);
            }
            if (typeof localStorage !== "undefined") {
              localStorage.setItem(clave, typeof valor === "string" ? valor : JSON.stringify(valor));
            }
          } catch (e) {
            console.error(`[GMStorageService] Error al guardar clave ${clave}:`, e);
          }
        }
        delete(clave) {
          try {
            if (typeof GM_deleteValue !== "undefined") {
              GM_deleteValue(clave);
            }
            if (typeof localStorage !== "undefined") {
              localStorage.removeItem(clave);
            }
          } catch (e) {
            console.error(`[GMStorageService] Error al eliminar clave ${clave}:`, e);
          }
        }
        listKeys() {
          try {
            if (typeof GM_listValues !== "undefined") {
              return GM_listValues();
            }
            if (typeof localStorage !== "undefined") {
              return Object.keys(localStorage);
            }
          } catch (e) {
            console.error("[GMStorageService] Error al listar claves:", e);
          }
          return [];
        }
      };
      defaultStorage = new GMStorageService();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                  MÓDULO: src/utils/dom.js                  */
/* ════════════════════════════════════════════════════════════ */
  function normalizarUrl(url) {
    if (!url || typeof url !== "string") return "";
    try {
      const urlObjeto = new URL(url.trim());
      return `${urlObjeto.protocol}//${urlObjeto.host.toLowerCase()}${urlObjeto.pathname.replace(/\/+$/, "")}`;
    } catch {
      return url.trim().split("#")[0].split("?")[0].replace(/\/+$/, "");
    }
  }
  function elementoVisible(elemento) {
    if (!elemento || !document.body || !document.body.contains(elemento)) return false;
    try {
      const estilo = getComputedStyle(elemento);
      const rectangulo = elemento.getBoundingClientRect();
      return estilo.display !== "none" && estilo.visibility !== "hidden" && estilo.opacity !== "0" && (rectangulo.width > 0 || elemento.offsetWidth > 0) && (rectangulo.height > 0 || elemento.offsetHeight > 0);
    } catch {
      return false;
    }
  }
  function escapeHtml(texto = "") {
    return (texto || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  function obtenerOCrearAnfitrionUI(idAnfitrion) {
    let anfitrion = document.getElementById(idAnfitrion);
    if (!anfitrion) {
      anfitrion = document.createElement("div");
      anfitrion.id = idAnfitrion;
      Object.assign(anfitrion.style, {
        all: "initial",
        position: "fixed",
        inset: "0",
        zIndex: "2147483647",
        pointerEvents: "none"
      });
      (document.body || document.documentElement).appendChild(anfitrion);
    }
    return anfitrion;
  }
  function inyectarEstilos(css = "") {
    if (!css || typeof css !== "string") return;
    try {
      if (typeof GM_addStyle !== "undefined") {
        GM_addStyle(css);
      } else {
        const estilo = document.createElement("style");
        estilo.textContent = css;
        (document.head || document.documentElement).appendChild(estilo);
      }
    } catch {
      try {
        const estilo = document.createElement("style");
        estilo.textContent = css;
        (document.head || document.documentElement).appendChild(estilo);
      } catch (e) {
        console.error("Error al inyectar estilos CSS:", e);
      }
    }
  }
  function sanearNombreArchivoFileSystem(nombre = "") {
    if (!nombre || typeof nombre !== "string") return "";
    let saneado = nombre.trim();
    const replacements = {
      "/": "\uFF0F",
      "\\": "\uFF3C",
      ":": "\uFF1A",
      "*": "\uFF0A",
      "?": "\uFF1F",
      '"': "\uFF02",
      "<": "\uFF1C",
      ">": "\uFF1E",
      "|": "\uFF5C"
    };
    saneado = saneado.replace(/[/\\:*?"<>|]/g, (character) => replacements[character]);
    saneado = saneado.replace(/[\x00-\x1F]/g, "");
    saneado = saneado.replace(/[\u201C\u201D]/g, "'");
    saneado = saneado.replace(/\s+/g, " ");
    saneado = saneado.replace(/-{2,}/g, "-");
    saneado = saneado.replace(/[\.\s]+$/, "");
    if (saneado.length > MAX_FILENAME_LENGTH) {
      saneado = saneado.slice(0, MAX_FILENAME_LENGTH).trim();
    }
    return saneado;
  }
  function leerValorGM(clave, valorDefecto = null) {
    return defaultStorage.get(clave, valorDefecto);
  }
  function guardarValorGM(clave, valor) {
    defaultStorage.set(clave, valor);
  }
  function eliminarValorGM(clave) {
    defaultStorage.delete(clave);
  }
  function renderSiteIcon({ icon, name }) {
    if (icon) return `<img src="${escapeHtml(icon)}" class="hitomi-logo-img" alt="${escapeHtml(name)}" />`;
    return `<span class="hitomi-logo-img hitomi-logo-letter" aria-hidden="true">${escapeHtml(name[0])}</span>`;
  }
  var esperar, obtenerHora, MAX_FILENAME_LENGTH;
  var init_dom = __esm({
    "src/utils/dom.js"() {
      init_storage();
      esperar = (milisegundos) => new Promise((resolver) => setTimeout(resolver, milisegundos));
      obtenerHora = () => `[${(/* @__PURE__ */ new Date()).toTimeString().slice(0, 8)}]`;
      MAX_FILENAME_LENGTH = 200;
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                 MÓDULO: src/core/memory.js                 */
/* ════════════════════════════════════════════════════════════ */
  function obtenerMemoriaPaginasProcesadas() {
    try {
      const datosBrutos = leerValorGM(CLAVES.memoriaPaginas, {});
      const memoria = /* @__PURE__ */ new Map();
      if (Array.isArray(datosBrutos)) {
        for (const url of datosBrutos) {
          if (typeof url === "string" && url.trim()) {
            const urlLimpia = normalizarUrl(url);
            memoria.set(urlLimpia, { esForzada: false, timestamp: Date.now() });
          }
        }
      } else if (datosBrutos && typeof datosBrutos === "object") {
        for (const [url, info] of Object.entries(datosBrutos)) {
          const urlLimpia = normalizarUrl(url);
          if (typeof info === "object" && info !== null) {
            memoria.set(urlLimpia, {
              esForzada: !!info.esForzada,
              timestamp: info.timestamp || Date.now()
            });
          } else {
            memoria.set(urlLimpia, { esForzada: !!info, timestamp: Date.now() });
          }
        }
      }
      return memoria;
    } catch (e) {
      console.error("Error al leer memoria de p\xE1ginas procesadas:", e);
      return /* @__PURE__ */ new Map();
    }
  }
  function guardarPaginaProcesada(url, esForzada = false) {
    const urlLimpia = normalizarUrl(url);
    if (!urlLimpia) return;
    try {
      const memoria = obtenerMemoriaPaginasProcesadas();
      const registroExistente = memoria.get(urlLimpia);
      const estaForzada = esForzada || (registroExistente ? registroExistente.esForzada : false);
      memoria.set(urlLimpia, {
        esForzada: estaForzada,
        timestamp: Date.now()
      });
      const objetoSerializable = {};
      for (const [u, info] of memoria.entries()) {
        objetoSerializable[u] = info;
      }
      guardarValorGM(CLAVES.memoriaPaginas, objetoSerializable);
    } catch (e) {
      console.error("Error al guardar p\xE1gina procesada en memoria:", e);
    }
  }
  function obtenerEstadoPaginaProcesada(url, memoriaMap = null) {
    const urlLimpia = normalizarUrl(url);
    if (!urlLimpia) return { procesada: false, esForzada: false };
    try {
      const memoria = memoriaMap || obtenerMemoriaPaginasProcesadas();
      const info = memoria.get(urlLimpia);
      if (!info) return { procesada: false, esForzada: false };
      return { procesada: true, esForzada: !!info.esForzada };
    } catch {
      return { procesada: false, esForzada: false };
    }
  }
  function paginaYaProcesada(url, memoriaMap = null) {
    return obtenerEstadoPaginaProcesada(url, memoriaMap).procesada;
  }
  function limpiarMemoriaProcesadas() {
    try {
      eliminarValorGM(CLAVES.memoriaPaginas);
    } catch (e) {
      console.error("Error al limpiar memoria:", e);
    }
  }
  var init_memory = __esm({
    "src/core/memory.js"() {
      init_constants();
      init_dom();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                  MÓDULO: src/ui/badge.js                   */
/* ════════════════════════════════════════════════════════════ */
  function marcarBotonComoProcesado(boton, esForzado = false) {
    if (!boton) return;
    try {
      const estadoMemoria = obtenerEstadoPaginaProcesada(location.href);
      const debeSerForzado = esForzado || estadoMemoria.esForzada;
      boton.setAttribute("data-hitomi-procesado", "true");
      boton.style.opacity = "0.75";
      boton.style.cursor = "not-allowed";
      activeSite.updateDownloaderState?.(document, true, debeSerForzado);
      activeSite.updateDownloaderState?.(document, true, debeSerForzado);
      if (activeSite.id === "nhentai") {
        boton.querySelector(".hitomi-badge-procesado")?.remove();
        return;
      }
      const badgeBloqueado = boton.querySelector(".hitomi-badge-bloqueado");
      if (badgeBloqueado) badgeBloqueado.remove();
      let badge = boton.querySelector(".hitomi-badge-procesado");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "hitomi-badge-procesado";
        badge.style.cssText = "font-weight: bold; margin-left: 6px; font-size: 0.88em;";
        boton.appendChild(badge);
      }
      const text = debeSerForzado ? " \u2713 Re-descargado" : " \u2713 Descargado";
      if (badge.textContent !== text) badge.textContent = text;
      badge.style.color = debeSerForzado ? "#f59e0b" : "#12b886";
    } catch (e) {
      console.error("Error al aplicar estado procesado al bot\xF3n:", e);
    }
  }
  function resetearEstadoBotonDescarga() {
    try {
      const boton = obtenerElementoBotonDescarga();
      if (boton) {
        boton.removeAttribute("data-hitomi-procesado");
        boton.style.opacity = "";
        boton.style.cursor = "";
        const badge = boton.querySelector(".hitomi-badge-procesado");
        if (badge) badge.remove();
        activeSite.updateDownloaderState?.(document, false);
        actualizarEstadoVisualBotonNativo(boton);
      }
    } catch (e) {
      console.error("Error al resetear estado del bot\xF3n:", e);
    }
  }
  function actualizarEstadoVisualBotonNativo(boton = null) {
    try {
      const target = boton || obtenerElementoBotonDescarga();
      if (!target) return;
      const estaBloqueadoNativo = leerValorGM(CLAVES.bloquearBotonNativo, false);
      const estaProcesado = target.getAttribute("data-hitomi-procesado") === "true";
      let badgeBloqueado = target.querySelector(".hitomi-badge-bloqueado");
      if (estaBloqueadoNativo && !estaProcesado) {
        target.setAttribute("title", `\u{1F512} Descargas de ${activeSite.menu.name} gestionadas desde el panel`);
        if (!badgeBloqueado) {
          badgeBloqueado = document.createElement("span");
          badgeBloqueado.className = "hitomi-badge-bloqueado";
          badgeBloqueado.style.cssText = "font-weight: bold; margin-left: 6px; font-size: 0.88em; color: #f87171;";
          badgeBloqueado.textContent = " \u{1F512} Bloqueado";
          target.appendChild(badgeBloqueado);
        }
      } else {
        if (badgeBloqueado) badgeBloqueado.remove();
        if (!estaProcesado) {
          target.removeAttribute("title");
        }
      }
    } catch (e) {
      console.error("Error al actualizar estado visual del bot\xF3n nativo:", e);
    }
  }
  function handleManualDownload(evento, boton) {
    const estaBloqueadoNativo = leerValorGM(CLAVES.bloquearBotonNativo, false);
    if (estaBloqueadoNativo) {
      console.warn(obtenerHora(), "Clic en bot\xF3n nativo evitado: El bot\xF3n de descarga nativo est\xE1 bloqueado por configuraci\xF3n.");
      evento.preventDefault();
      evento.stopImmediatePropagation();
      actualizarEstadoVisualBotonNativo(boton);
      return false;
    }
    if (paginaYaProcesada(location.href) || boton.getAttribute("data-hitomi-procesado") === "true") {
      console.warn(obtenerHora(), "Clic evitado: La p\xE1gina ya ha sido descargada previamente.");
      evento.preventDefault();
      evento.stopImmediatePropagation();
      const estadoLocal = obtenerEstadoPaginaProcesada(location.href);
      marcarBotonComoProcesado(boton, estadoLocal.esForzada);
      return false;
    }
    try {
      guardarPaginaProcesada(location.href, false);
      marcarBotonComoProcesado(boton, false);
      publicarEstadoPestana();
    } catch (e) {
      console.error("Error al registrar clic en bot\xF3n:", e);
    }
    return true;
  }
  var init_badge = __esm({
    "src/ui/badge.js"() {
      init_registry();
      init_constants();
      init_memory();
      init_download();
      init_presence();
      init_dom();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                 MÓDULO: src/core/author.js                 */
/* ════════════════════════════════════════════════════════════ */
  function capitalizarNombre(texto = "") {
    if (!texto || typeof texto !== "string") return "";
    return texto.trim().split(/\s+/).map((palabra) => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase()).join(" ");
  }
  function obtenerAutorOEstadoInicial(artists = [], groups = []) {
    for (const credits of [artists, groups]) {
      const names = credits.filter((name) => name && !/^(n\/?a|none|unknown)$/i.test(name.trim()));
      if (names.length) return capitalizarNombre(names.join(", "));
    }
    return "Unknown";
  }
  function formatearNombreAutor(autor) {
    let autorLimpio = (autor || "").trim();
    autorLimpio = autorLimpio.replace(/^「\s*/, "").replace(/\s*」$/, "").trim();
    const esInvalidoOSinAutor = !autorLimpio || /^n\/?a$/i.test(autorLimpio) || /^none$/i.test(autorLimpio) || /^unknown$/i.test(autorLimpio);
    if (esInvalidoOSinAutor) {
      return "\u300CUnknown\u300D";
    }
    const nombreCapitalizado = capitalizarNombre(autorLimpio);
    return `\u300C${nombreCapitalizado}\u300D`;
  }
  var init_author = __esm({
    "src/core/author.js"() {
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                  MÓDULO: src/core/tags.js                  */
/* ════════════════════════════════════════════════════════════ */
  function limpiarNombreTag(rawTag = "") {
    if (!rawTag || typeof rawTag !== "string") return "";
    let tag = rawTag.trim();
    tag = tag.replace(/[♀♂]/g, "").trim();
    tag = tag.replace(/^(?:female|male|group|parody|character|language):/i, "").trim();
    return tag.replace(/\s+/g, " ");
  }
  function capitalizarSerie(str = "") {
    if (!str || typeof str !== "string") return "";
    let texto = str.trim();
    texto = texto.replace(/\s*-\s*all$/i, "").trim();
    if (/^(?:n\/?a|none)$/i.test(texto)) return "";
    return texto.replace(/\b[a-zA-ZáéíóúÁÉÍÓÚñÑ]+/g, (word) => {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    });
  }
  function formatearCadenaTags(tagsSeleccionados = [], estiloId = null) {
    if (!Array.isArray(tagsSeleccionados) || tagsSeleccionados.length === 0) {
      return "";
    }
    const tagsValidos = tagsSeleccionados.map((t) => typeof t === "string" ? limpiarNombreTag(t) : typeof t === "object" && t ? limpiarNombreTag(t.clean || t.raw) : "").filter(Boolean);
    if (tagsValidos.length === 0) return "";
    const estiloFinal = estiloId || leerValorGM(CLAVES.estiloSeparador, "pipe");
    const configEstilo = ESTILOS_SEPARADOR[estiloFinal] || ESTILOS_SEPARADOR.pipe;
    return `${configEstilo.prefijo}${tagsValidos.join(" ")}${configEstilo.sufijo}`;
  }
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
  function obtenerNombreFinalCompleto(opciones = {}) {
    const {
      tituloOriginal = "",
      autor = null,
      tagsSeleccionados = [],
      personajesSeleccionados = [],
      estiloSeparador = null,
      serie = "",
      incluirSerie = null
    } = opciones;
    const autorFormateado = formatearNombreAutor(autor);
    const tituloLimpio = tituloOriginal.trim();
    const seccionTags = formatearCadenaTags(tagsSeleccionados, estiloSeparador);
    const debeIncluirSerie = incluirSerie !== null ? incluirSerie : leerValorGM(CLAVES.incluirSerie, false);
    let seccionSerie = "";
    if (debeIncluirSerie) {
      const serieLimpia = capitalizarSerie(serie);
      if (serieLimpia) {
        seccionSerie = ` \u3010${serieLimpia}\u3011`;
      }
    }
    const seccionPersonajes = formatearCadenaPersonajes(personajesSeleccionados);
    const base = `${autorFormateado} ${tituloLimpio}`.trim();
    const taggedTitle = joinTitleAndTags(base, seccionTags);
    return sanearNombreArchivoFileSystem(taggedTitle + seccionSerie + seccionPersonajes);
  }
  function capitalizarPersonaje(str = "") {
    if (!str || typeof str !== "string") return "";
    let texto = str.trim();
    texto = texto.replace(/\s*-\s*all$/i, "").trim();
    texto = texto.replace(/^character:/i, "").trim();
    texto = texto.replace(/[♀♂]/g, "").trim();
    if (/^(?:n\/?a|none)$/i.test(texto)) return "";
    return texto.replace(/\b[a-zA-ZáéíóúÁÉÍÓÚñÑ]+/g, (word) => {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    });
  }
  function formatearCadenaPersonajes(personajesSeleccionados = []) {
    if (!Array.isArray(personajesSeleccionados) || personajesSeleccionados.length === 0) {
      return "";
    }
    const limpios = personajesSeleccionados.map((p) => capitalizarPersonaje(p)).filter(Boolean);
    if (limpios.length === 0) return "";
    return ` \u3010${limpios.join(" ")}\u3011`;
  }
  var init_tags = __esm({
    "src/core/tags.js"() {
      init_constants();
      init_dom();
      init_author();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                MÓDULO: src/core/gallery.js                 */
/* ════════════════════════════════════════════════════════════ */
  function readGallery(site, doc) {
    const metadata = site.readMetadata(doc);
    const artist = obtenerAutorOEstadoInicial(metadata.artists);
    const group = obtenerAutorOEstadoInicial([], metadata.groups);
    const titleAuthor = artist === "Unknown" ? site.readFallbackAuthor(doc, group !== "Unknown") : "";
    const autor = artist !== "Unknown" ? artist : obtenerAutorOEstadoInicial([titleAuthor], metadata.groups);
    const titulo = site.readTitle(doc, autor);
    const serie = metadata.series.map(capitalizarSerie).filter(Boolean).join(", ");
    const personajesDisponibles = [...new Set(metadata.characters.map(capitalizarPersonaje).filter(Boolean))];
    const tagsDisponibles = [];
    const seen = /* @__PURE__ */ new Set();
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
  var init_gallery = __esm({
    "src/core/gallery.js"() {
      init_author();
      init_tags();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                MÓDULO: src/core/download.js                */
/* ════════════════════════════════════════════════════════════ */
  function obtenerElementoBotonDescarga() {
    return activeSite.findDownloadButton(document, (el) => !el.closest(uiSelector) && elementoVisible(el));
  }
  async function buscarBotonDescarga(opciones = {}) {
    const intentos = opciones.intentos ?? CONFIGURACION.intentosBusquedaBoton;
    const pausa = opciones.pausa ?? CONFIGURACION.intervaloBusquedaBoton;
    for (let intento = 0; intento < intentos; intento++) {
      try {
        const boton = obtenerElementoBotonDescarga();
        if (boton) {
          boton.dataset.hitomiTrigger = "true";
          actualizarEstadoVisualBotonNativo(boton);
          return boton;
        }
      } catch (e) {
        console.error("Error en b\xFAsqueda de bot\xF3n:", e);
      }
      await esperar(pausa);
    }
    return null;
  }
  function buildFilename(style = leerValorGM(CLAVES.estiloSeparador, "pipe")) {
    const gallery = readGallery(activeSite, document);
    return obtenerNombreFinalCompleto({
      tituloOriginal: ESTADO.titulosEditadosPorPestana.get(ID_PESTANA) || gallery.titulo,
      autor: ESTADO.autoresEditadosPorPestana.get(ID_PESTANA) || gallery.autor,
      serie: gallery.serie,
      tagsSeleccionados: ESTADO.tagsSeleccionadosPorPestana.get(ID_PESTANA),
      personajesSeleccionados: ESTADO.personajesSeleccionadosPorPestana.get(ID_PESTANA),
      estiloSeparador: style
    });
  }
  function generarNombreFinalConExtension(referenciaUrl = "") {
    const nombreBase = ESTADO.ultimoNombreFinal || buildFilename();
    if (!nombreBase) return "";
    const base = nombreBase.replace(/\.(zip|cbz)$/i, "");
    const extension = referenciaUrl.match(/\.(\w{2,4})(?:[?#]|$)/i)?.[1] || "zip";
    const fallback = extension.toLowerCase() === "cbz" ? "zip" : extension;
    const format = ESTADO.archiveFormat || (leerValorGM(CLAVES.usarCbz, false) ? "cbz" : fallback);
    return `${base}.${format}`.replace(/[/\\]/g, "-");
  }
  function esElementoBotonDescarga(element, reference = "") {
    if (!element?.closest || element.closest(uiSelector)) return false;
    return activeSite.isDownload(element, ESTADO.permitirClicForzado, reference);
  }
  function applyFilename(target, filename) {
    if (!filename) return;
    const elements = /* @__PURE__ */ new Set([target, target.closest("a"), ...target.querySelectorAll("a")]);
    for (const el of elements) {
      if (el) el.setAttribute("download", filename);
    }
  }
  function interceptClick(event) {
    const target = event.target?.closest?.("a, button, [role='button'], [download], [data-hitomi-trigger]");
    if (!target || target.closest(uiSelector)) return;
    activeSite.prepareLinks(document);
    if (!ESTADO.permitirClicForzado) {
      const action = activeSite.getManualAction(target);
      if (action) {
        if (!handleManualDownload(event, action.trigger)) return;
        ESTADO.archiveFormat = action.format;
        ESTADO.ultimoNombreFinal = buildFilename();
      }
    }
    if (!esElementoBotonDescarga(target)) return;
    const ref = target.getAttribute("download") || target.getAttribute("href") || "";
    applyFilename(target, generarNombreFinalConExtension(ref));
  }
  function prepareArchive(filename) {
    const request = { filename, expires: Date.now() + 12e4, urls: /* @__PURE__ */ new Set() };
    pendingArchive = request;
    return request;
  }
  function pendingFilename(link) {
    const request = pendingArchive;
    if (!request || Date.now() > request.expires) return "";
    const href = link.getAttribute("href") || "";
    const download = link.getAttribute("download") || "";
    if (/torrent|^magnet:/i.test(href + " " + download)) return "";
    if (request.urls.has(href) || /\.(zip|cbz)(?:[?#]|$)/i.test(download) || /\.(zip|cbz)(?:[?#]|$)/i.test(href)) return request.filename;
    return "";
  }
  function saveManagedArchive(link, fallback) {
    if (activeSite.id !== "nhentai" || typeof GM_download !== "function") return false;
    const url = link.href;
    const request = pendingArchive;
    if (!request || Date.now() > request.expires || !url.startsWith("blob:")) return false;
    const filename = pendingFilename(link);
    if (!filename) return false;
    pendingArchive = null;
    let recovered = false;
    const recover = () => {
      if (recovered) return;
      recovered = true;
      link.setAttribute("download", filename);
      fallback();
    };
    try {
      GM_download({ url, name: filename, onerror: recover, ontimeout: recover });
      return true;
    } catch {
      recover();
      return true;
    }
  }
  function interceptarDescargasNativas() {
    if (interceptorRegistrado) return;
    interceptorRegistrado = true;
    try {
      activeSite.prepareLinks(document);
      document.addEventListener("click", interceptClick, true);
      const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
      const Anchor = page.HTMLAnchorElement;
      if (Anchor) {
        const originalClick = Anchor.prototype.click;
        Anchor.prototype.click = function(...args) {
          if (saveManagedArchive(this, () => originalClick.apply(this, args))) return;
          try {
            const pending = pendingFilename(this);
            if (pending) {
              this.setAttribute("download", pending);
              this.download = pending;
            } else if (esElementoBotonDescarga(this)) {
              const ref = this.getAttribute("download") || this.download || this.getAttribute("href") || this.href || "";
              const nombreConExt = generarNombreFinalConExtension(ref);
              if (nombreConExt) {
                this.setAttribute("download", nombreConExt);
                this.download = nombreConExt;
              }
            }
          } catch (err) {
            console.error("Error en Anchor.prototype.click:", err);
          }
          return originalClick.apply(this, args);
        };
        const originalDispatch = Anchor.prototype.dispatchEvent;
        Anchor.prototype.dispatchEvent = function(event) {
          if (event.type === "click" && saveManagedArchive(this, () => originalDispatch.call(this, event))) return true;
          if (event.type === "click") {
            const filename = pendingFilename(this);
            if (filename) this.download = filename;
          }
          return originalDispatch.call(this, event);
        };
        try {
          const descriptor = Object.getOwnPropertyDescriptor(Anchor.prototype, "download");
          if (descriptor && descriptor.set) {
            const originalSet = descriptor.set;
            Object.defineProperty(Anchor.prototype, "download", {
              set: function(valor) {
                if (esElementoBotonDescarga(this, valor)) {
                  const nombreConExt = generarNombreFinalConExtension(valor || this.href || "");
                  return originalSet.call(this, nombreConExt || valor);
                }
                return originalSet.call(this, valor);
              },
              get: descriptor.get,
              configurable: true,
              enumerable: true
            });
          }
        } catch {
        }
        try {
          const originalSetAttribute = Anchor.prototype.setAttribute;
          Anchor.prototype.setAttribute = function(nombreAtributo, valorAtributo, ...restoArgs) {
            if (typeof nombreAtributo === "string" && nombreAtributo.toLowerCase() === "download") {
              if (esElementoBotonDescarga(this, valorAtributo)) {
                const nombreConExt = generarNombreFinalConExtension(valorAtributo || this.href || "");
                return originalSetAttribute.call(this, nombreAtributo, nombreConExt || valorAtributo, ...restoArgs);
              }
              return originalSetAttribute.call(this, nombreAtributo, valorAtributo, ...restoArgs);
            }
            return originalSetAttribute.call(this, nombreAtributo, valorAtributo, ...restoArgs);
          };
        } catch {
        }
      }
      if (typeof window !== "undefined" && page.URL && typeof page.URL.createObjectURL === "function") {
        try {
          const originalCreateObjectURL = page.URL.createObjectURL;
          page.URL.createObjectURL = function(object) {
            const url = originalCreateObjectURL.call(this, object);
            if (pendingArchive && Date.now() <= pendingArchive.expires) pendingArchive.urls.add(url);
            try {
              setTimeout(() => {
                for (const link of document.querySelectorAll(`a[href="${url}"]`)) {
                  if (esElementoBotonDescarga(link)) applyFilename(link, generarNombreFinalConExtension(url));
                }
              }, 0);
            } catch {
            }
            return url;
          };
        } catch {
        }
      }
    } catch (e) {
      console.error("Error al registrar interceptor multinivel de descargas:", e);
    }
  }
  function confirmarYEjecutarClic(action, options) {
    const { tagsSeleccionados = [], personajesSeleccionados = [], estiloSeparador, tituloPersonalizado, autorPersonalizado, format } = options;
    ESTADO.tagsSeleccionadosPorPestana.set(ID_PESTANA, tagsSeleccionados);
    ESTADO.personajesSeleccionadosPorPestana.set(ID_PESTANA, personajesSeleccionados);
    if (tituloPersonalizado) ESTADO.titulosEditadosPorPestana.set(ID_PESTANA, tituloPersonalizado.trim());
    if (autorPersonalizado) ESTADO.autoresEditadosPorPestana.set(ID_PESTANA, autorPersonalizado.trim());
    const name = buildFilename(estiloSeparador);
    ESTADO.ultimoNombreFinal = name;
    ESTADO.archiveFormat = format;
    const filename = generarNombreFinalConExtension();
    if (name) {
      document.title = name.replace(/\.(cbz|zip)$/i, "");
      action.setAttribute("data-hitomi-nombre-final", filename);
      if (tagsSeleccionados.length) {
        action.setAttribute("data-hitomi-tags", formatearCadenaTags(tagsSeleccionados, estiloSeparador));
      }
      action.title = filename;
      applyFilename(action, filename);
    }
    const request = prepareArchive(filename);
    let clicked = false;
    const confirmClick = () => {
      clicked = true;
    };
    action.addEventListener("click", confirmClick, { capture: true, once: true });
    ESTADO.permitirClicForzado = true;
    try {
      action.click();
      if (!clicked && pendingArchive === request) pendingArchive = null;
      return clicked;
    } finally {
      ESTADO.permitirClicForzado = false;
      action.removeEventListener("click", confirmClick, true);
    }
  }
  async function ejecutarOrdenDescarga(identificadorOrden, opciones = {}) {
    const { forzar = false, format = leerValorGM(CLAVES.usarCbz, false) ? "cbz" : "zip" } = opciones;
    const galleryUrl = normalizarUrl(opciones.url || location.href);
    if (galleryUrl !== normalizarUrl(location.href)) return "galeria_cambiada";
    if (format !== "zip" && format !== "cbz") return "formato_invalido";
    if (ESTADO.ordenesEjecutadas.has(identificadorOrden)) {
      return "orden_repetida";
    }
    const estadoPagina = obtenerEstadoPaginaProcesada(location.href);
    if (!forzar && estadoPagina.procesada) {
      const botonActual = await buscarBotonDescarga({ intentos: 3, pausa: 100 });
      if (botonActual) marcarBotonComoProcesado(botonActual, estadoPagina.esForzada);
      return "ya_procesada";
    }
    const boton = await buscarBotonDescarga();
    if (!boton) {
      return "sin_boton";
    }
    if (!forzar && boton.getAttribute("data-hitomi-procesado") === "true") {
      return "ya_procesada";
    }
    try {
      ESTADO.ordenesEjecutadas.add(identificadorOrden);
      const action = await activeSite.resolveAction(boton, format, elementoVisible);
      if (!action || !action.isConnected) return "formato_no_disponible";
      if (galleryUrl !== normalizarUrl(location.href)) return "galeria_cambiada";
      const clicConfirmado = confirmarYEjecutarClic(action, { ...opciones, format });
      if (!clicConfirmado) {
        console.warn(obtenerHora(), "Clic no confirmado o bloqueado en el elemento objetivo.");
        return "error_click";
      }
      guardarPaginaProcesada(galleryUrl, forzar);
      marcarBotonComoProcesado(boton, forzar);
      const cerrarPestana = leerValorGM(CLAVES.cerrarPestana, false);
      if (cerrarPestana) {
        setTimeout(() => {
          try {
            if (galleryUrl !== normalizarUrl(location.href)) return;
            console.log(obtenerHora(), "Cerrando pesta\xF1a tras iniciar descarga...");
            window.close();
          } catch (e) {
            console.warn("No se pudo cerrar la pesta\xF1a autom\xE1ticamente:", e);
          }
        }, 1800);
      }
      await esperar(400);
      return "correcto";
    } catch (error) {
      ESTADO.permitirClicForzado = false;
      console.error("Error al ejecutar orden de descarga en esta pesta\xF1a:", error);
      return "error";
    }
  }
  var uiSelector, pendingArchive, interceptorRegistrado;
  var init_download = __esm({
    "src/core/download.js"() {
      init_constants();
      init_dom();
      init_memory();
      init_badge();
      init_registry();
      init_gallery();
      init_tags();
      uiSelector = `#${CONFIGURACION.ids.anfitrion}`;
      pendingArchive = null;
      interceptorRegistrado = false;
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                  MÓDULO: src/ui/modal.js                   */
/* ════════════════════════════════════════════════════════════ */
  function aplicarEstilosModal() {
    inyectarEstilos(`
    .hitomi-modal-backdrop, .hitomi-tag-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(5px);
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      animation: hitomi_fade_in 0.2s ease;
    }

    @keyframes hitomi_fade_in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .hitomi-modal-contenedor, .hitomi-tag-modal-contenedor {
      background: #11151c;
      color: #c9d1d9;
      border: 1px solid #30363d;
      border-radius: 14px;
      width: 100%;
      max-width: 660px;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.7);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      overflow: hidden;
      pointer-events: auto;
    }

    .hitomi-modal-header {
      padding: 14px 20px;
      border-bottom: 2px solid #b580b5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: linear-gradient(135deg, #2d3b47 0%, #1c232b 100%);
    }

    .hitomi-modal-titulo {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #f0f6fc;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .hitomi-modal-badge-modo {
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .hitomi-modal-badge-modo.normal {
      background: rgba(35, 134, 54, 0.2);
      color: #3fb950;
      border: 1px solid rgba(63, 185, 80, 0.4);
    }

    .hitomi-modal-badge-modo.forzado {
      background: rgba(217, 119, 6, 0.2);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.4);
    }

    .hitomi-modal-cerrar {
      background: transparent;
      border: none;
      color: #8b949e;
      font-size: 18px;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 6px;
      line-height: 1;
      transition: background 0.15s ease, color 0.15s ease;
    }

    .hitomi-modal-cerrar:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #f0f6fc;
    }

    .hitomi-btn-cerrar-procesadas-icono {
      background: rgba(176, 0, 32, 0.18);
      color: #f87171;
      border: 1px solid rgba(239, 68, 68, 0.4);
      padding: 4px 8px;
      font-size: 12px;
      font-weight: 700;
      border-radius: 5px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease, color 0.15s ease;
      user-select: none;
    }

    .hitomi-btn-cerrar-procesadas-icono:hover {
      background: rgba(176, 0, 32, 0.35);
      color: #ffffff;
      border-color: rgba(239, 68, 68, 0.7);
      transform: translateY(-1px);
    }

    .hitomi-modal-body {
      padding: 16px 20px;
      overflow-y: auto;
      flex: 1;
      max-height: 52vh;
    }

    .hitomi-modal-instruccion {
      font-size: 12px;
      color: #9ab0c7;
      margin: 0 0 12px 0;
      line-height: 1.45;
    }

    .hitomi-modal-lista {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .hitomi-modal-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      background: #192028;
      border: 1px solid #2d3748;
      border-radius: 8px;
      transition: border-color 0.15s ease, background 0.15s ease;
      user-select: none;
    }

    .hitomi-modal-item:hover {
      border-color: #4a5568;
      background: #202934;
    }

    .hitomi-modal-item.es-forzada {
      border-left: 4px solid #f59e0b;
    }

    .hitomi-modal-item input[type="checkbox"] {
      width: 15px;
      height: 15px;
      accent-color: #ec4899;
      cursor: pointer;
    }

    .hitomi-modal-item-info {
      flex: 1;
      min-width: 0;
    }

    .hitomi-modal-inputs-row {
      display: flex;
      gap: 6px;
      margin-bottom: 2px;
    }

    .hitomi-input-autor-item {
      background: #0f141a;
      color: #3fb950;
      border: 1px solid #2d3748;
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 12px;
      font-weight: 600;
      width: 120px;
      box-sizing: border-box;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .hitomi-input-autor-item:focus {
      border-color: #b580b5;
      outline: none;
      background: #161c24;
      box-shadow: 0 0 0 2px rgba(181, 128, 181, 0.25);
    }

    .hitomi-input-titulo-item {
      background: #0f141a;
      color: #f0f6fc;
      border: 1px solid #2d3748;
      border-radius: 6px;
      padding: 3px 8px;
      font-size: 12px;
      font-weight: 600;
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .hitomi-input-titulo-item:focus {
      border-color: #b580b5;
      outline: none;
      background: #161c24;
      box-shadow: 0 0 0 2px rgba(181, 128, 181, 0.25);
    }

    .hitomi-modal-item-url {
      font-size: 11px;
      color: #768390;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .hitomi-item-tag {
      font-size: 10px;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 600;
      white-space: nowrap;
    }

    .hitomi-tag-nueva {
      background: rgba(46, 160, 67, 0.15);
      color: #3fb950;
      border: 1px solid rgba(63, 185, 80, 0.3);
    }

    .hitomi-tag-forzada {
      background: rgba(217, 119, 6, 0.18);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.3);
    }

    /* Estilos del Selector de Tags */
    .hitomi-btn-abrir-tags {
      font-size: 11px;
      padding: 4px 8px;
      border-radius: 6px;
      background: #252e38;
      color: #9ab0c7;
      border: 1px solid #3b4754;
      cursor: pointer;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .hitomi-btn-abrir-tags:hover {
      background: #323e4c;
      border-color: #b580b5;
      color: #ffffff;
    }

    .hitomi-btn-abrir-tags.tiene-tags {
      background: rgba(181, 128, 181, 0.15);
      color: #d8b4d8;
      border-color: rgba(181, 128, 181, 0.4);
    }

    .hitomi-estilo-separador-contenedor, .hitomi-custom-tags-contenedor {
      margin-bottom: 12px;
      padding: 10px 12px;
      background: #192028;
      border: 1px solid #2d3748;
      border-radius: 8px;
    }

    .hitomi-input-custom-tag-field {
      background: #0f141a;
      color: #f0f6fc;
      border: 1px solid #2d3748;
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .hitomi-input-custom-tag-field:focus {
      border-color: #b580b5;
      outline: none;
      background: #161c24;
      box-shadow: 0 0 0 2px rgba(181, 128, 181, 0.25);
    }

    .hitomi-selector-estilos {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .hitomi-btn-estilo-tag {
      font-size: 11px;
      padding: 4px 9px;
      border-radius: 6px;
      background: #252e38;
      color: #9ab0c7;
      border: 1px solid #3b4754;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.15s ease;
      user-select: none;
    }

    .hitomi-btn-estilo-tag:hover {
      border-color: #b580b5;
      color: #f0f6fc;
    }

    .hitomi-btn-estilo-tag.activo {
      background: rgba(181, 128, 181, 0.2);
      color: #e2c2e2;
      border-color: #b580b5;
      font-weight: 600;
    }

    .hitomi-grid-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 10px 0;
      max-height: 38vh;
      overflow-y: auto;
    }

    .hitomi-seccion-opciones input[type="checkbox"] {
      margin: 0;
    }

    #hitomi-contenedor-pills {
      max-height: none;
    }

    .hitomi-tag-group {
      flex-basis: 100%;
      font-size: 12px;
      color: #bfcfe1;
      margin-top: 4px;
    }

    #hitomi-archive-format {
      padding: 3px 6px;
      border-radius: 5px;
      background: #252e38;
      color: #f0f6fc;
      border: 1px solid #4f6275;
      font: inherit;
    }

    .hitomi-pill-tag {
      font-size: 11px;
      padding: 5px 10px;
      border-radius: 999px;
      background: #252e38;
      color: #9ab0c7;
      border: 1px solid #3b4754;
      cursor: pointer;
      user-select: none;
      font-weight: 500;
      transition: all 0.15s ease;
    }

    .hitomi-pill-tag:hover {
      border-color: #b580b5;
      color: #ffffff;
    }

    .hitomi-pill-tag.activa {
      background: linear-gradient(135deg, #4f6275 0%, #3a4b5c 100%);
      color: #ffffff;
      border-color: #b580b5;
      font-weight: 600;
      box-shadow: 0 0 8px rgba(181, 128, 181, 0.4);
    }

    .hitomi-modal-vacio {
      text-align: center;
      padding: 24px 16px;
      color: #768390;
      font-size: 13px;
    }

    .hitomi-modal-footer {
      padding: 10px 16px;
      border-top: 1px solid #2d3748;
      background: #161c24;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .hitomi-modal-acciones-secundarias {
      display: flex;
      align-items: center;
      gap: 5px;
      flex-wrap: wrap;
    }

    .hitomi-modal-acciones-principales {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .hitomi-btn {
      padding: 5px 10px;
      border-radius: 5px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      line-height: 1.25;
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease, opacity 0.15s ease;
      user-select: none;
    }

    .hitomi-btn:hover {
      transform: translateY(-1px);
    }

    .hitomi-btn-secundario {
      background: #252e38;
      color: #c9d1d9;
      border-color: #3b4754;
    }

    .hitomi-btn-secundario:hover {
      background: #323e4c;
      color: #f0f6fc;
      border-color: #4a5568;
    }

    .hitomi-btn-peligro {
      background: rgba(176, 0, 32, 0.18);
      color: #f87171;
      border-color: rgba(239, 68, 68, 0.4);
    }

    .hitomi-btn-peligro:hover {
      background: rgba(176, 0, 32, 0.35);
      color: #fca5a5;
      border-color: rgba(239, 68, 68, 0.6);
    }

    .hitomi-btn-advertencia {
      background: rgba(217, 119, 6, 0.18);
      color: #fbbf24;
      border-color: rgba(245, 158, 11, 0.4);
    }

    .hitomi-btn-advertencia:hover {
      background: rgba(217, 119, 6, 0.35);
      color: #fde047;
      border-color: rgba(245, 158, 11, 0.6);
    }

    .hitomi-btn-primario {
      background: linear-gradient(to bottom, #4f6275, #3a4b5c);
      color: #ffffff;
      border-color: #5d738a;
    }

    .hitomi-btn-primario:hover {
      background: linear-gradient(to bottom, #5a6f84, #44576b);
      border-color: #b580b5;
    }

    .hitomi-btn-forzado-confirmar {
      background: linear-gradient(to bottom, #d97706, #b45309);
      color: #ffffff;
      border-color: #f59e0b;
    }

    .hitomi-btn-forzado-confirmar:hover {
      background: linear-gradient(to bottom, #f59e0b, #d97706);
    }
  `);
  }
  function vincularSeleccionMultipleCheckboxes(listaContenedor) {
    let ultimoCheckClickeado = null;
    listaContenedor.addEventListener("click", (evento) => {
      const checkbox = evento.target.closest(".hitomi-check-pestana");
      if (!checkbox) return;
      const todosCheckboxes = Array.from(listaContenedor.querySelectorAll(".hitomi-check-pestana"));
      if (evento.shiftKey && ultimoCheckClickeado && ultimoCheckClickeado !== checkbox) {
        const idxInicio = todosCheckboxes.indexOf(ultimoCheckClickeado);
        const idxFin = todosCheckboxes.indexOf(checkbox);
        if (idxInicio !== -1 && idxFin !== -1) {
          const inicio = Math.min(idxInicio, idxFin);
          const fin = Math.max(idxInicio, idxFin);
          const estadoMarcado = checkbox.checked;
          for (let i = inicio; i <= fin; i++) {
            todosCheckboxes[i].checked = estadoMarcado;
          }
          checkbox.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      ultimoCheckClickeado = checkbox;
    });
  }
  function mostrarModalSeleccionTags(tab, callbackGuardar) {
    const { id: pestanaId, tagsDisponibles, personajesDisponibles, serie } = tab;
    const tituloPestana = ESTADO.titulosEditadosPorPestana.get(pestanaId) || tab.titulo;
    const interfaz = obtenerOCrearAnfitrionUI(CONFIGURACION.ids.anfitrion);
    const backdropTag = document.createElement("div");
    backdropTag.className = "hitomi-tag-modal-backdrop";
    const tagsSeleccionadosSet = new Set(ESTADO.tagsSeleccionadosPorPestana.get(pestanaId));
    const personajesSeleccionadosSet = new Set(ESTADO.personajesSeleccionadosPorPestana.get(pestanaId));
    const groupByTag = /* @__PURE__ */ new Map();
    for (const tag of tagsDisponibles) {
      const name = typeof tag === "string" ? tag : tag.clean;
      if (name) groupByTag.set(name, tag.group || "tags");
    }
    const todosLosTagsDisponibles = /* @__PURE__ */ new Set([...groupByTag.keys(), ...tagsSeleccionadosSet]);
    const estiloActual = leerValorGM(CLAVES.estiloSeparador, "pipe");
    const pipeExample = formatearCadenaTags(["tag1", "tag2", "tag3"], "pipe").trim();
    const incluirSerieActual = leerValorGM(CLAVES.incluirSerie, false);
    function generarHtmlPills() {
      const listaOrdenada = Array.from(todosLosTagsDisponibles);
      if (listaOrdenada.length === 0) {
        return `<div class="hitomi-modal-vacio"><p>No hay etiquetas seleccionadas ni disponibles. Ingresa una abajo.</p></div>`;
      }
      const groups = [...activeSite.menu.tagGroups, { key: "custom", label: "Personalizadas" }];
      return groups.map(({ key, label }) => {
        const values = listaOrdenada.filter((tag) => (groupByTag.get(tag) || "custom") === key);
        if (!values.length) return "";
        const heading = activeSite.menu.tagGroups.length > 1 || key === "custom" ? `<strong class="hitomi-tag-group">${escapeHtml(label)}</strong>` : "";
        return heading + values.map((tag) => {
          const selected = tagsSeleccionadosSet.has(tag);
          return `<div class="hitomi-pill-tag ${selected ? "activa" : ""}" data-tag="${escapeHtml(tag)}" title="Alternar etiqueta">${escapeHtml(tag)}</div>`;
        }).join("");
      }).join("");
    }
    backdropTag.innerHTML = `
    <div class="hitomi-tag-modal-contenedor">
      <div class="hitomi-modal-header">
        <h3 class="hitomi-modal-titulo">
          ${renderSiteIcon(activeSite.menu)}
          <span>\u{1F3F7}\uFE0F Seleccionar Tags: ${escapeHtml(tituloPestana)} <span id="hitomi-tag-badge-count" style="font-size: 11px; padding: 2px 8px; border-radius: 999px; background: rgba(236,72,153,0.2); color: #ec4899; border: 1px solid rgba(236,72,153,0.4); margin-left: 6px;" title="Total de etiquetas seleccionadas actualmente">(${tagsSeleccionadosSet.size} seleccionados)</span></span>
        </h3>
        <button class="hitomi-modal-cerrar" id="hitomi-tag-btn-cerrar" title="Cerrar esta ventana">\u2715</button>
      </div>

      <div class="hitomi-modal-body">
        <!-- SECCI\xD3N DE OPCI\xD3N DE SERIE -->
        <div class="hitomi-custom-tags-contenedor" style="margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; user-select: none;">
          <label style="display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: #f0f6fc; cursor: pointer;" title="Incluye ${activeSite.menu.seriesLabel} entre corchetes japoneses como sufijo al final del archivo despu\xE9s de las etiquetas">
            <input type="checkbox" id="hitomi-tag-check-incluir-serie" ${incluirSerieActual ? "checked" : ""} style="width: 15px; height: 15px; accent-color: #ec4899; cursor: pointer;" />
            <span>\u{1F4FA} <strong>Incluir ${activeSite.menu.seriesLabel}</strong> \u3010${escapeHtml(serie || "...")}\u3011</span>
          </label>
        </div>

        <!-- SECCI\xD3N DE PERSONAJES DETECTADOS -->
        <div class="hitomi-custom-tags-contenedor" style="margin-bottom: 12px;">
          <div style="font-size: 12px; font-weight: 600; color: #c9d1d9; margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between;">
            <span>\u{1F464} Personajes Detectados:</span>
            ${personajesDisponibles && personajesDisponibles.length > 0 ? `<span id="hitomi-personajes-count-badge" style="font-size: 11px; color: #3fb950; font-weight: 600;">(${personajesSeleccionadosSet.size} de ${personajesDisponibles.length} seleccionados)</span>` : ""}
          </div>
          ${!personajesDisponibles || personajesDisponibles.length === 0 ? `<div style="font-size: 12px; color: #768390; font-style: italic;">No hay personajes por a\xF1adir</div>` : `<div class="hitomi-grid-tags" id="hitomi-contenedor-pills-personajes">
                   ${personajesDisponibles.map((pName) => {
      const estaActivo = personajesSeleccionadosSet.has(pName);
      return `<div class="hitomi-pill-tag ${estaActivo ? "activa" : ""}" data-personaje="${escapeHtml(pName)}" title="Clic para ${estaActivo ? "desmarcar" : "seleccionar"} el personaje '${escapeHtml(pName)}'">${escapeHtml(pName)}</div>`;
    }).join("")}
                 </div>`}
        </div>

        <div class="hitomi-estilo-separador-contenedor">
          <div style="font-size: 12px; font-weight: 600; color: #c9d1d9; margin-bottom: 8px;">
            \u{1F4D0} Estilo del Separador de Tags:
          </div>
          <div class="hitomi-selector-estilos" id="hitomi-selector-estilos-tags">
            <button class="hitomi-btn-estilo-tag ${estiloActual === "pipe" ? "activo" : ""}" data-estilo="pipe" title="${pipeExample}">
              Pipe (${pipeExample})
            </button>
            <button class="hitomi-btn-estilo-tag ${estiloActual === "angle" ? "activo" : ""}" data-estilo="angle" title="Formato Angular: Envolver entre ' \u27E8tag1 tag2\u27E9'">
              \u27E8\u27E9 Angular ( \u27E8tags\u27E9)
            </button>
            <button class="hitomi-btn-estilo-tag ${estiloActual === "square" ? "activo" : ""}" data-estilo="square" title="Formato Corchete: Envolver entre ' [tag1 tag2]'">
              [] Corchete ( [tags])
            </button>
            <button class="hitomi-btn-estilo-tag ${estiloActual === "paren" ? "activo" : ""}" data-estilo="paren" title="Formato Par\xE9ntesis: Envolver entre ' (tag1 tag2)'">
              () Par\xE9ntesis ( (tags))
            </button>
          </div>
        </div>

        <div class="hitomi-custom-tags-contenedor">
          <div style="font-size: 12px; font-weight: 600; color: #c9d1d9; margin-bottom: 6px;">
            \u270D\uFE0F Ingresar Tags Personalizados Manualmente (separados por ESPACIOS):
          </div>
          <div style="display: flex; gap: 8px;">
            <input type="text" id="hitomi-input-custom-tag" placeholder="Escribe tags separados por ESPACIOS (ej. schoolgirl blonde)..." class="hitomi-input-custom-tag-field" title="\u26A0\uFE0F Importante: Separa cada etiqueta \xDANICAMENTE con ESPACIOS (ej. schoolgirl blonde female). No se permiten comas ni caracteres especiales." />
            <button type="button" id="hitomi-btn-add-custom-tag" class="hitomi-btn hitomi-btn-secundario" style="white-space: nowrap;" title="A\xF1adir la etiqueta o etiquetas ingresadas a la lista de selecci\xF3n">\u2795 A\xF1adir Tag</button>
          </div>
          <div id="hitomi-custom-tag-warning" style="display: none; font-size: 11px; color: #f87171; margin-top: 6px; font-weight: 600; align-items: center; gap: 4px;">
            \u26A0\uFE0F Car\xE1cter no permitido bloqueado. Usa \xFAnicamente ESPACIOS para separar etiquetas (ej. schoolgirl blonde).
          </div>
        </div>

        <p class="hitomi-modal-instruccion" id="hitomi-tag-instruccion-contador">
          Selecciona las etiquetas que deseas incluir en el nombre final del archivo (<strong style="color:#ec4899;" id="hitomi-count-sel">${tagsSeleccionadosSet.size}</strong> de <strong style="color:#9ab0c7;" id="hitomi-count-total">${todosLosTagsDisponibles.size}</strong> seleccionadas):
        </p>

        <div class="hitomi-grid-tags" id="hitomi-contenedor-pills">
          ${generarHtmlPills()}
        </div>
      </div>

      <div class="hitomi-modal-footer">
        <div class="hitomi-modal-acciones-secundarias">
          <button class="hitomi-btn hitomi-btn-secundario" id="hitomi-tag-btn-todos" title="Marcar todas las etiquetas disponibles">Seleccionar Todos</button>
          <button class="hitomi-btn hitomi-btn-secundario" id="hitomi-tag-btn-ninguno" title="Desmarcar todas las etiquetas seleccionadas">Limpiar Selecci\xF3n</button>
        </div>
        <div class="hitomi-modal-acciones-principales">
          <button class="hitomi-btn hitomi-btn-secundario" id="hitomi-tag-btn-cancelar" title="Descartar cambios y cerrar ventana">Cancelar</button>
          <button class="hitomi-btn hitomi-btn-primario" id="hitomi-tag-btn-guardar" title="Guardar etiquetas seleccionadas para este archivo">Guardar Tags</button>
        </div>
      </div>
    </div>
  `;
    interfaz.appendChild(backdropTag);
    const inputCustom = backdropTag.querySelector("#hitomi-input-custom-tag");
    const btnAddCustom = backdropTag.querySelector("#hitomi-btn-add-custom-tag");
    const warningCustom = backdropTag.querySelector("#hitomi-custom-tag-warning");
    const contenedorPills = backdropTag.querySelector("#hitomi-contenedor-pills");
    const contenedorPersonajes = backdropTag.querySelector("#hitomi-contenedor-pills-personajes");
    const checkIncluirSerieTag = backdropTag.querySelector("#hitomi-tag-check-incluir-serie");
    if (checkIncluirSerieTag) {
      checkIncluirSerieTag.addEventListener("change", () => {
        guardarValorGM(CLAVES.incluirSerie, checkIncluirSerieTag.checked);
      });
    }
    if (contenedorPersonajes) {
      contenedorPersonajes.addEventListener("click", (ev) => {
        const pill = ev.target.closest(".hitomi-pill-tag");
        if (!pill) return;
        const pName = pill.getAttribute("data-personaje");
        if (personajesSeleccionadosSet.has(pName)) {
          personajesSeleccionadosSet.delete(pName);
          pill.classList.remove("activa");
        } else {
          personajesSeleccionadosSet.add(pName);
          pill.classList.add("activa");
        }
        const countBadge = backdropTag.querySelector("#hitomi-personajes-count-badge");
        if (countBadge) {
          countBadge.textContent = `(${personajesSeleccionadosSet.size} de ${personajesDisponibles.length} seleccionados)`;
        }
      });
    }
    let timerWarningTag = null;
    function validarYLimpiarEntradaCustomTag() {
      if (!inputCustom) return;
      const valOriginal = inputCustom.value;
      const valLimpio = valOriginal.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_\-\s]/g, "");
      if (valOriginal !== valLimpio) {
        inputCustom.value = valLimpio;
        if (warningCustom) {
          warningCustom.style.display = "flex";
          if (timerWarningTag) clearTimeout(timerWarningTag);
          timerWarningTag = setTimeout(() => {
            warningCustom.style.display = "none";
          }, 3500);
        }
        inputCustom.style.borderColor = "#f87171";
        inputCustom.style.boxShadow = "0 0 0 2px rgba(248, 113, 113, 0.3)";
        setTimeout(() => {
          if (inputCustom) {
            inputCustom.style.borderColor = "";
            inputCustom.style.boxShadow = "";
          }
        }, 1500);
      }
    }
    function actualizarContadoresTags() {
      const badgeCount = backdropTag.querySelector("#hitomi-tag-badge-count");
      if (badgeCount) {
        badgeCount.textContent = `(${tagsSeleccionadosSet.size} seleccionados)`;
      }
      const countSel = backdropTag.querySelector("#hitomi-count-sel");
      if (countSel) {
        countSel.textContent = tagsSeleccionadosSet.size;
      }
      const countTotal = backdropTag.querySelector("#hitomi-count-total");
      if (countTotal) {
        countTotal.textContent = todosLosTagsDisponibles.size;
      }
    }
    function actualizarGridPills() {
      if (contenedorPills) {
        contenedorPills.innerHTML = generarHtmlPills();
      }
      actualizarContadoresTags();
    }
    function agregarTagPersonalizado() {
      if (!inputCustom) return;
      validarYLimpiarEntradaCustomTag();
      const valorBruto = inputCustom.value || "";
      if (!valorBruto.trim()) return;
      const tagsNuevos = valorBruto.split(/\s+/).map((t) => limpiarNombreTag(t)).filter(Boolean);
      if (tagsNuevos.length === 0) return;
      tagsNuevos.forEach((tagClean) => {
        tagsSeleccionadosSet.add(tagClean);
        todosLosTagsDisponibles.add(tagClean);
      });
      inputCustom.value = "";
      if (warningCustom) warningCustom.style.display = "none";
      actualizarGridPills();
    }
    if (btnAddCustom) {
      btnAddCustom.addEventListener("click", agregarTagPersonalizado);
    }
    if (inputCustom) {
      inputCustom.addEventListener("input", validarYLimpiarEntradaCustomTag);
      inputCustom.addEventListener("paste", () => setTimeout(validarYLimpiarEntradaCustomTag, 10));
      inputCustom.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          agregarTagPersonalizado();
        }
      });
    }
    const selectorEstilos = backdropTag.querySelector("#hitomi-selector-estilos-tags");
    if (selectorEstilos) {
      selectorEstilos.addEventListener("click", (ev) => {
        const btnEstilo = ev.target.closest(".hitomi-btn-estilo-tag");
        if (!btnEstilo) return;
        const nuevoEstilo = btnEstilo.getAttribute("data-estilo");
        guardarValorGM(CLAVES.estiloSeparador, nuevoEstilo);
        selectorEstilos.querySelectorAll(".hitomi-btn-estilo-tag").forEach((b) => b.classList.remove("activo"));
        btnEstilo.classList.add("activo");
      });
    }
    if (contenedorPills) {
      contenedorPills.addEventListener("click", (ev) => {
        const pill = ev.target.closest(".hitomi-pill-tag");
        if (!pill) return;
        const tagNombre = pill.getAttribute("data-tag");
        if (tagsSeleccionadosSet.has(tagNombre)) {
          tagsSeleccionadosSet.delete(tagNombre);
          pill.classList.remove("activa");
        } else {
          tagsSeleccionadosSet.add(tagNombre);
          pill.classList.add("activa");
        }
        actualizarContadoresTags();
      });
    }
    const btnTodos = backdropTag.querySelector("#hitomi-tag-btn-todos");
    if (btnTodos) {
      btnTodos.addEventListener("click", () => {
        todosLosTagsDisponibles.forEach((tagNombre) => {
          tagsSeleccionadosSet.add(tagNombre);
        });
        actualizarGridPills();
      });
    }
    const btnNinguno = backdropTag.querySelector("#hitomi-tag-btn-ninguno");
    if (btnNinguno) {
      btnNinguno.addEventListener("click", () => {
        tagsSeleccionadosSet.clear();
        actualizarGridPills();
      });
    }
    const cerrar = () => backdropTag.remove();
    backdropTag.querySelector("#hitomi-tag-btn-cerrar").addEventListener("click", cerrar);
    backdropTag.querySelector("#hitomi-tag-btn-cancelar").addEventListener("click", cerrar);
    backdropTag.querySelector("#hitomi-tag-btn-guardar").addEventListener("click", () => {
      const listaFinalTags = Array.from(tagsSeleccionadosSet);
      const listaFinalPersonajes = Array.from(personajesSeleccionadosSet);
      ESTADO.tagsSeleccionadosPorPestana.set(pestanaId, listaFinalTags);
      ESTADO.personajesSeleccionadosPorPestana.set(pestanaId, listaFinalPersonajes);
      cerrar();
      if (typeof callbackGuardar === "function") callbackGuardar(listaFinalTags, listaFinalPersonajes);
    });
  }
  function renderFormatControl(menu, useCbz) {
    if (menu.formats) {
      const format = useCbz ? "cbz" : "zip";
      return `<label style="font-size: 12px; color: #c9d1d9;">\u{1F4E6} Formato
      <select id="hitomi-archive-format" title="Formato de descarga nativo de ${menu.name}">
        ${menu.formats.map((value) => `<option value="${value}" ${value === format ? "selected" : ""}>${value.toUpperCase()}</option>`).join("")}
      </select>
    </label>`;
    }
    return `<label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #c9d1d9; cursor: pointer;" title="Guardar con extensi\xF3n .cbz">
    <input type="checkbox" id="hitomi-check-usar-cbz" ${useCbz ? "checked" : ""} style="accent-color: #ec4899; cursor: pointer; width: 15px; height: 15px;" />
    <span>\u{1F4E6} Formato <strong>.cbz</strong></span>
  </label>`;
  }
  function mostrarPopupConfirmacion(pastilla, modoForzadoInicial = null) {
    let modoForzado = modoForzadoInicial !== null ? modoForzadoInicial : leerValorGM(CLAVES.modoForzado, false);
    const interfaz = obtenerOCrearAnfitrionUI(CONFIGURACION.ids.anfitrion);
    const modalExistente = document.getElementById(CONFIGURACION.ids.modalBackdrop);
    if (modalExistente) modalExistente.remove();
    const backdrop = document.createElement("div");
    backdrop.id = CONFIGURACION.ids.modalBackdrop;
    backdrop.className = "hitomi-modal-backdrop";
    const pestanasMarcadasSet = /* @__PURE__ */ new Set();
    let pestanasInicializadas = false;
    function renderizarContenidoModal() {
      const pestanasInfo = obtenerInformacionPestanas(modoForzado);
      const totalPestanas = pestanasInfo.length;
      const forzadasCount = pestanasInfo.filter((p) => p.yaProcesada).length;
      const usarCbz = leerValorGM(CLAVES.usarCbz, false);
      const cerrarPestana = leerValorGM(CLAVES.cerrarPestana, false);
      const bloquearBotonNativo = leerValorGM(CLAVES.bloquearBotonNativo, false);
      if (!pestanasInicializadas && totalPestanas > 0) {
        pestanasInfo.forEach((p) => pestanasMarcadasSet.add(p.id));
        pestanasInicializadas = true;
      }
      const marcadosInicialCount = pestanasInfo.filter((p) => pestanasMarcadasSet.has(p.id)).length;
      const todosMarcadosInicial = totalPestanas > 0 && marcadosInicialCount === totalPestanas;
      backdrop.innerHTML = `
      <div class="hitomi-modal-contenedor">
        <div class="hitomi-modal-header">
          <h3 class="hitomi-modal-titulo">
            ${renderSiteIcon(activeSite.menu)}
            <span>\u{1F4CB} ${activeSite.menu.name} \xB7 Pesta\xF1as Detectadas (${totalPestanas})</span>
            <span class="hitomi-modal-badge-modo ${modoForzado ? "forzado" : "normal"}" title="${modoForzado ? "Modo Forzado: Permite volver a descargar c\xF3mics que ya hab\xEDas procesado previamente" : "Modo Normal: Omite c\xF3mics ya procesados y solo descarga c\xF3mics nuevos"}">
              ${modoForzado ? "\u26A1 Modo Forzado" : "\u2713 Modo Normal"}
            </span>
          </h3>
          <button class="hitomi-modal-cerrar" id="hitomi-btn-cerrar-modal" title="Cerrar esta ventana">\u2715</button>
        </div>

        <div class="hitomi-modal-body">
          <p class="hitomi-modal-instruccion">
            ${modoForzado ? `\u26A1 <strong>Modo Forzado Activo:</strong> Se volver\xE1n a descargar los c\xF3mics seleccionados aunque ya hayan sido procesados (${forzadasCount} ya descargados).<br><small style="color:#768390">Usa <strong>Shift + Clic</strong> para seleccionar rangos o <strong>\u{1F3F7}\uFE0F Tags</strong> para personalizar etiquetas.</small>` : 'Selecciona los c\xF3mics que deseas descargar en lote desde tus pesta\xF1as abiertas:<br><small style="color:#768390">Usa <strong>Shift + Clic</strong> para seleccionar rangos o <strong>\u{1F3F7}\uFE0F Tags</strong> para personalizar etiquetas.</small>'}
          </p>

          ${totalPestanas === 0 ? `<div class="hitomi-modal-vacio">
                   <p>No se encontraron pesta\xF1as de ${activeSite.menu.name} ${modoForzado ? "disponibles" : "pendientes"}.</p>
                 </div>` : `
                 <!-- SECCI\xD3N DE OPCIONES Y CONFIGURACI\xD3N -->
                 <div class="hitomi-seccion-opciones" style="margin-bottom: 12px; padding: 10px 14px; background: #192028; border: 1px solid #2d3748; border-radius: 10px;">
                   <div style="font-size: 11px; font-weight: 700; color: #b580b5; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
                     \u2699\uFE0F OPCIONES DE DESCARGA
                   </div>
                   <div style="display: flex; align-items: center; justify-content: flex-start; gap: 14px; flex-wrap: wrap; user-select: none;">
                     <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                       <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: #f0f6fc; cursor: pointer;" title="Marcar o desmarcar todos los c\xF3mics de la lista de una sola vez">
                         <input type="checkbox" id="hitomi-check-master-pestanas" ${todosMarcadosInicial ? "checked" : ""} style="width: 15px; height: 15px; accent-color: #ec4899; cursor: pointer;" title="Marcar o desmarcar todo" />
                         <span id="hitomi-label-master-pestanas">${todosMarcadosInicial ? "Deseleccionar Todo" : "Seleccionar Todo"}</span>
                       </label>

                       ${renderFormatControl(activeSite.menu, usarCbz)}

                       <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #c9d1d9; cursor: pointer;" title="Cierra autom\xE1ticamente cada pesta\xF1a del navegador despu\xE9s de iniciar su descarga">
                         <input type="checkbox" id="hitomi-check-cerrar-pestana" ${cerrarPestana ? "checked" : ""} style="accent-color: #ec4899; cursor: pointer; width: 15px; height: 15px;" title="Activar/desactivar cierre autom\xE1tico de pesta\xF1as descargadas" />
                         <span>\u{1F6AA} <strong>Cerrar pesta\xF1as</strong></span>
                       </label>

                       <label style="display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #c9d1d9; cursor: pointer;" title="Bloquea los clics directos sobre el bot\xF3n de descarga nativo de ${activeSite.host} para prevenir descargas accidentales">
                         <input type="checkbox" id="hitomi-check-bloquear-boton-nativo" ${bloquearBotonNativo ? "checked" : ""} style="accent-color: #ec4899; cursor: pointer; width: 15px; height: 15px;" title="Activar/desactivar bloqueo de bot\xF3n de descarga nativo de la p\xE1gina" />
                         <span>\u{1F6E1}\uFE0F <strong>Bloquear bot\xF3n nativo</strong></span>
                       </label>
                     </div>

                     </div>
                  </div>


                 <!-- SECCI\xD3N DE C\xD3MICS DETECTADOS -->
                 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                   <span style="font-size: 11px; font-weight: 700; color: #9ab0c7; text-transform: uppercase; letter-spacing: 0.5px;">
                     \u{1F4DA} C\xF3mics Detectados (${totalPestanas})
                   </span>
                   <span style="font-size: 11px; color: #768390;" title="Mant\xE9n presionado Shift al hacer clic en las casillas para marcar/desmarcar un rango entero">\u{1F4A1} Tip: Usa <strong>Shift + Clic</strong> para rangos</span>
                 </div>

                 <div class="hitomi-modal-lista" id="hitomi-modal-lista-items">
                   ${pestanasInfo.map(
        (p) => {
          const estaMarcada = pestanasMarcadasSet.has(p.id);
          const tagsSel = ESTADO.tagsSeleccionadosPorPestana.get(p.id) || [];
          const personajesSel = ESTADO.personajesSeleccionadosPorPestana.get(p.id) || [];
          const totalSelCount = tagsSel.length + personajesSel.length;
          const tieneTags = totalSelCount > 0;
          const autorEditado = ESTADO.autoresEditadosPorPestana.get(p.id);
          let autorMostrar = autorEditado !== void 0 && autorEditado !== null ? autorEditado : p.autor || "";
          if (!autorMostrar || /^n\/?a$/i.test(autorMostrar.trim()) || /^none$/i.test(autorMostrar.trim())) {
            autorMostrar = "Unknown";
          } else {
            autorMostrar = capitalizarNombre(autorMostrar);
          }
          const tituloEditado = ESTADO.titulosEditadosPorPestana.get(p.id);
          const tituloMostrar = tituloEditado !== void 0 && tituloEditado !== null ? tituloEditado : p.titulo;
          return `
                            <div class="hitomi-modal-item ${p.yaProcesada ? "es-forzada" : ""}">
                              <input type="checkbox" class="hitomi-check-pestana" data-id="${p.id}" ${estaMarcada ? "checked" : ""} style="accent-color: #ec4899;" title="Marcar/desmarcar este c\xF3mic para la descarga" />
                              <div class="hitomi-modal-item-info">
                                <div class="hitomi-modal-inputs-row">
                                  <input type="text" class="hitomi-input-autor-item" data-id="${p.id}" value="${escapeHtml(autorMostrar)}" title="Editar autor o grupo (se antepondr\xE1 entre corchetes \u300C...\u300D al inicio)" placeholder="Autor..." />
                                  <input type="text" class="hitomi-input-titulo-item" data-id="${p.id}" value="${escapeHtml(tituloMostrar)}" title="Editar el nombre de archivo con el que se guardar\xE1 este c\xF3mic en tu computadora" placeholder="T\xEDtulo del archivo..." />
                                </div>
                                <div class="hitomi-modal-item-url" title="${escapeHtml(p.url)}">${escapeHtml(p.url)}</div>
                              </div>
                              <button class="hitomi-btn-abrir-tags ${tieneTags ? "tiene-tags" : ""}" data-id="${p.id}" title="Abrir el panel para elegir qu\xE9 etiquetas y personajes concatenar al nombre de este c\xF3mic">
                                \u{1F3F7}\uFE0F Tags ${tieneTags ? `(${totalSelCount})` : ""}
                              </button>
                              ${p.yaProcesada ? `<span class="hitomi-item-tag hitomi-tag-forzada" title="Indica si este c\xF3mic es nuevo o si ya se hab\xEDa descargado antes">${p.esForzada ? "\u26A0\uFE0F Re-descargada" : "\u26A0\uFE0F Ya descargada"}</span>` : `<span class="hitomi-item-tag hitomi-tag-nueva" title="C\xF3mic nuevo pendiente de descarga">Nueva</span>`}
                            </div>
                          `;
        }
      ).join("")}
                  </div>`}
        </div>

        <!-- PIE DE MODAL / SECCI\xD3N DE ACCIONES (BOTONES DE EJECUCI\xD3N) -->
        <div class="hitomi-modal-footer">
          <div class="hitomi-modal-acciones-secundarias">
            <button class="hitomi-btn hitomi-btn-secundario" id="hitomi-btn-reescanear" title="Volver a buscar las pesta\xF1as de ${activeSite.menu.name} abiertas en el navegador y actualizar la lista">
              \u{1F504} Re-escanear
            </button>
            ${!modoForzado ? `<button class="hitomi-btn hitomi-btn-advertencia" id="hitomi-btn-modo-forzado" title="Permitir volver a descargar c\xF3mics que ya hab\xEDas guardado anteriormente">
                     \u26A1 Re-descargar
                   </button>` : `<button class="hitomi-btn hitomi-btn-secundario" id="hitomi-btn-modo-normal" title="Desactivar modo forzado y descargar \xFAnicamente los c\xF3mics que est\xE9n pendientes">
                     \u2713 Modo Normal
                   </button>`}
            <button class="hitomi-btn hitomi-btn-peligro" id="hitomi-btn-limpiar-memoria" title="Borrar el registro de descargas realizadas para volver a empezar desde cero">
              \u{1F5D1}\uFE0F Limpiar Memoria
            </button>
            ${totalPestanas === 0 ? `<button class="hitomi-btn-cerrar-procesadas-icono" id="hitomi-btn-cerrar-procesadas-icono" title="Cerrar todas aquellas pesta\xF1as que tengan la etiqueta de descargadas o re-descargadas">\u2715</button>` : ""}
          </div>

          <div class="hitomi-modal-acciones-principales">
            <button class="hitomi-btn ${modoForzado ? "hitomi-btn-forzado-confirmar" : "hitomi-btn-primario"}" id="hitomi-btn-confirmar" ${marcadosInicialCount === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ""} title="Enviar la orden de descarga a todos los c\xF3mics marcados con la casilla rosada">
              ${modoForzado ? `\u26A1 Re-descargar Forzado (${marcadosInicialCount})` : `\u25B6 Iniciar Descarga (${marcadosInicialCount})`}
            </button>
          </div>
        </div>
      </div>
    `;
      backdrop.querySelector("#hitomi-archive-format")?.addEventListener("change", (event) => {
        guardarValorGM(CLAVES.usarCbz, event.target.value === "cbz");
      });
      const checkCbz = backdrop.querySelector("#hitomi-check-usar-cbz");
      if (checkCbz) {
        checkCbz.addEventListener("change", () => {
          guardarValorGM(CLAVES.usarCbz, checkCbz.checked);
        });
      }
      const checkCerrarPestana = backdrop.querySelector("#hitomi-check-cerrar-pestana");
      if (checkCerrarPestana) {
        checkCerrarPestana.addEventListener("change", () => {
          guardarValorGM(CLAVES.cerrarPestana, checkCerrarPestana.checked);
        });
      }
      const checkBloquearBotonNativo = backdrop.querySelector("#hitomi-check-bloquear-boton-nativo");
      if (checkBloquearBotonNativo) {
        checkBloquearBotonNativo.addEventListener("change", () => {
          guardarValorGM(CLAVES.bloquearBotonNativo, checkBloquearBotonNativo.checked);
          actualizarEstadoVisualBotonNativo();
        });
      }
      const checkMaster = backdrop.querySelector("#hitomi-check-master-pestanas");
      const labelMaster = backdrop.querySelector("#hitomi-label-master-pestanas");
      const listaItems = backdrop.querySelector("#hitomi-modal-lista-items");
      function sincronizarEstadoCheckboxes() {
        if (!listaItems) return;
        const checkboxes = Array.from(listaItems.querySelectorAll(".hitomi-check-pestana"));
        if (checkboxes.length === 0) return;
        checkboxes.forEach((cb) => {
          const id = cb.getAttribute("data-id");
          if (cb.checked) {
            pestanasMarcadasSet.add(id);
          } else {
            pestanasMarcadasSet.delete(id);
          }
        });
        const marcadosCount = checkboxes.filter((cb) => cb.checked).length;
        const todosMarcados = marcadosCount === checkboxes.length;
        if (checkMaster && labelMaster) {
          checkMaster.checked = todosMarcados;
          labelMaster.textContent = todosMarcados ? "Deseleccionar Todo" : "Seleccionar Todo";
        }
        const btnConfirmar2 = backdrop.querySelector("#hitomi-btn-confirmar");
        if (btnConfirmar2) {
          btnConfirmar2.disabled = marcadosCount === 0;
          btnConfirmar2.style.opacity = marcadosCount === 0 ? "0.5" : "1";
          btnConfirmar2.style.cursor = marcadosCount === 0 ? "not-allowed" : "pointer";
          btnConfirmar2.textContent = modoForzado ? `\u26A1 Re-descargar Forzado (${marcadosCount})` : `\u25B6 Iniciar Descarga (${marcadosCount})`;
        }
      }
      if (checkMaster && listaItems) {
        checkMaster.addEventListener("change", () => {
          const estadoNuevo = checkMaster.checked;
          const checkboxes = listaItems.querySelectorAll(".hitomi-check-pestana");
          checkboxes.forEach((cb) => {
            cb.checked = estadoNuevo;
            const id = cb.getAttribute("data-id");
            if (estadoNuevo) pestanasMarcadasSet.add(id);
            else pestanasMarcadasSet.delete(id);
          });
          sincronizarEstadoCheckboxes();
        });
      }
      if (listaItems) {
        vincularSeleccionMultipleCheckboxes(listaItems);
        listaItems.addEventListener("change", (ev) => {
          if (ev.target.classList.contains("hitomi-check-pestana")) {
            sincronizarEstadoCheckboxes();
          }
        });
        listaItems.addEventListener("input", (ev) => {
          const inputAutor = ev.target.closest(".hitomi-input-autor-item");
          if (inputAutor) {
            const pId = inputAutor.getAttribute("data-id");
            ESTADO.autoresEditadosPorPestana.set(pId, inputAutor.value);
            return;
          }
          const inputTitulo = ev.target.closest(".hitomi-input-titulo-item");
          if (inputTitulo) {
            const pId = inputTitulo.getAttribute("data-id");
            ESTADO.titulosEditadosPorPestana.set(pId, inputTitulo.value);
            return;
          }
        });
        listaItems.addEventListener("click", (ev) => {
          const btnTags = ev.target.closest(".hitomi-btn-abrir-tags");
          if (!btnTags) return;
          const pId = btnTags.getAttribute("data-id");
          const pInfo = pestanasInfo.find((item) => item.id === pId);
          if (!pInfo) return;
          sincronizarEstadoCheckboxes();
          mostrarModalSeleccionTags(pInfo, renderizarContenidoModal);
        });
      }
      backdrop.querySelector("#hitomi-btn-cerrar-modal").addEventListener("click", cerrarModal);
      const ejecutarCierreProcesadas = () => {
        const cantidad = cerrarPestanasProcesadas();
        cerrarModal();
        if (typeof pastilla !== "undefined" && pastilla) {
          Promise.resolve().then(() => (init_pill(), pill_exports)).then(({ mostrarEstado: mostrarEstado2 }) => {
            mostrarEstado2(pastilla, `${cantidad} cerradas`, "correcto");
          }).catch(() => {
          });
        }
      };
      const btnCerrarIcono = backdrop.querySelector("#hitomi-btn-cerrar-procesadas-icono");
      if (btnCerrarIcono) {
        btnCerrarIcono.addEventListener("click", ejecutarCierreProcesadas);
      }
      backdrop.querySelector("#hitomi-btn-reescanear").addEventListener("click", async () => {
        const btnReescanear = backdrop.querySelector("#hitomi-btn-reescanear");
        if (btnReescanear) {
          btnReescanear.disabled = true;
          btnReescanear.style.opacity = "0.7";
          btnReescanear.innerHTML = "\u{1F504} Re-escaneando...";
        }
        await solicitarSincronizacionGlobalPestanas(modoForzado);
        renderizarContenidoModal();
      });
      backdrop.querySelector("#hitomi-btn-limpiar-memoria").addEventListener("click", async () => {
        limpiarMemoriaProcesadas();
        resetearEstadoBotonDescarga();
        ESTADO.titulosEditadosPorPestana.clear();
        ESTADO.autoresEditadosPorPestana.clear();
        ESTADO.tagsSeleccionadosPorPestana.clear();
        ESTADO.personajesSeleccionadosPorPestana.clear();
        pestanasMarcadasSet.clear();
        pestanasInicializadas = false;
        await solicitarSincronizacionGlobalPestanas(modoForzado);
        renderizarContenidoModal();
      });
      const btnForzado = backdrop.querySelector("#hitomi-btn-modo-forzado");
      if (btnForzado) {
        btnForzado.addEventListener("click", () => {
          modoForzado = true;
          guardarValorGM(CLAVES.modoForzado, true);
          sincronizarEstadoCheckboxes();
          renderizarContenidoModal();
        });
      }
      const btnNormal = backdrop.querySelector("#hitomi-btn-modo-normal");
      if (btnNormal) {
        btnNormal.addEventListener("click", () => {
          modoForzado = false;
          guardarValorGM(CLAVES.modoForzado, false);
          sincronizarEstadoCheckboxes();
          renderizarContenidoModal();
        });
      }
      const btnConfirmar = backdrop.querySelector("#hitomi-btn-confirmar");
      if (btnConfirmar && totalPestanas > 0) {
        btnConfirmar.addEventListener("click", () => {
          sincronizarEstadoCheckboxes();
          const idsSeleccionados = Array.from(pestanasMarcadasSet);
          cerrarModal();
          if (idsSeleccionados.length > 0) {
            recorrerPestanasDescarga(pastilla, idsSeleccionados, { forzar: modoForzado });
          }
        });
      }
    }
    function cerrarModal() {
      backdrop.remove();
    }
    interfaz.appendChild(backdrop);
    renderizarContenidoModal();
    solicitarSincronizacionGlobalPestanas(modoForzado).then(() => {
      if (backdrop.isConnected) {
        renderizarContenidoModal();
      }
    }).catch(() => {
    });
  }
  var init_modal = __esm({
    "src/ui/modal.js"() {
      init_registry();
      init_constants();
      init_presence();
      init_memory();
      init_badge();
      init_dom();
      init_author();
      init_tags();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                   MÓDULO: src/ui/pill.js                   */
/* ════════════════════════════════════════════════════════════ */
  var pill_exports = {};
  __export(pill_exports, {
    aplicarEstilosPastilla: () => aplicarEstilosPastilla,
    montarPastilla: () => montarPastilla,
    mostrarEstado: () => mostrarEstado
  });
  function aplicarEstilosPastilla() {
    inyectarEstilos(`
    #${CONFIGURACION.ids.pastilla} {
      position: fixed;
      right: 15px;
      bottom: 15px;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: linear-gradient(135deg, #3d4e5e 0%, #2d3b47 100%);
      color: #ffffff;
      border: 1px solid #4f6275;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
      font: 700 13px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      cursor: pointer;
      user-select: none;
      pointer-events: auto;
      transition: transform .2s ease, background .2s ease, border-color .2s ease, box-shadow .2s ease;
    }

    #${CONFIGURACION.ids.pastilla}:hover {
      transform: translateY(-2px);
      background: linear-gradient(135deg, #4f6275 0%, #3a4b5c 100%);
      border-color: #b580b5;
      box-shadow: 0 8px 24px rgba(181, 128, 181, 0.3);
    }

    .hitomi-logo-img {
      width: 18px;
      height: 18px;
      border-radius: 4px;
      object-fit: contain;
      vertical-align: middle;
    }

    .hitomi-logo-letter {
      display: inline-grid;
      place-items: center;
      background: #c92454;
      color: white;
      font: italic 800 15px/1 system-ui, sans-serif;
      flex-shrink: 0;
    }

    .hitomi-punto {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #238636;
      box-shadow: 0 0 6px rgba(35, 134, 54, 0.6);
    }

    .hitomi-ok {
      animation: animacion_exito .5s ease;
    }

    .hitomi-error {
      animation: animacion_error .8s ease;
    }

    @keyframes animacion_exito {
      0% { background: linear-gradient(135deg, #3d4e5e 0%, #2d3b47 100%); }
      50% { background: #12b886; color: #06140f; }
      100% { background: linear-gradient(135deg, #3d4e5e 0%, #2d3b47 100%); }
    }

    @keyframes animacion_error {
      0%, 100% { background: linear-gradient(135deg, #3d4e5e 0%, #2d3b47 100%); }
      50% { background: #b00020; }
    }
  `);
  }
  function renderPill(message = `${activeSite.menu.name} DL`) {
    return `
    ${renderSiteIcon(activeSite.menu)}
    <span class="hitomi-punto"></span>
    <strong>${escapeHtml(message)}</strong>
  `;
  }
  function mostrarEstado(elemento, mensaje, tipo) {
    if (!elemento) return;
    if (timerMostrarEstado) {
      clearTimeout(timerMostrarEstado);
      timerMostrarEstado = null;
    }
    elemento.innerHTML = renderPill(mensaje);
    elemento.classList.remove("hitomi-ok", "hitomi-error");
    elemento.classList.add(tipo === "correcto" ? "hitomi-ok" : "hitomi-error");
    timerMostrarEstado = setTimeout(() => {
      elemento.innerHTML = renderPill();
      elemento.classList.remove("hitomi-ok", "hitomi-error");
      timerMostrarEstado = null;
    }, 1500);
  }
  function montarPastilla() {
    if (ESTADO.botonPastilla || !activeSite) return;
    const interfaz = obtenerOCrearAnfitrionUI(CONFIGURACION.ids.anfitrion);
    const pastilla = document.createElement("div");
    pastilla.id = CONFIGURACION.ids.pastilla;
    pastilla.innerHTML = renderPill();
    pastilla.title = `\u26A1 ${activeSite.menu.name} Download Manager
- Clic normal: Abrir panel de descargas de pesta\xF1as abiertas
- Shift + Clic: Limpiar memoria de p\xE1ginas procesadas`;
    pastilla.addEventListener("click", (evento) => {
      if (evento.shiftKey) {
        limpiarMemoriaProcesadas();
        resetearEstadoBotonDescarga();
        publicarEstadoPestana();
        mostrarEstado(pastilla, "Memoria limpiada", "correcto");
        return;
      }
      mostrarPopupConfirmacion(pastilla, false);
    });
    interfaz.appendChild(pastilla);
    ESTADO.botonPastilla = pastilla;
  }
  var timerMostrarEstado;
  var init_pill = __esm({
    "src/ui/pill.js"() {
      init_constants();
      init_registry();
      init_dom();
      init_memory();
      init_badge();
      init_presence();
      init_modal();
      timerMostrarEstado = null;
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                MÓDULO: src/core/presence.js                */
/* ════════════════════════════════════════════════════════════ */
  function syncGallery(id, url) {
    const current = normalizarUrl(url);
    const previous = galleryUrls.get(id);
    galleryUrls.set(id, current);
    if (!previous || previous === current) return;
    ESTADO.autoresEditadosPorPestana.delete(id);
    ESTADO.titulosEditadosPorPestana.delete(id);
    ESTADO.tagsSeleccionadosPorPestana.delete(id);
    ESTADO.personajesSeleccionadosPorPestana.delete(id);
    if (id === ID_PESTANA) {
      ESTADO.ultimoNombreFinal = null;
      ESTADO.archiveFormat = null;
    }
  }
  async function publicarEstadoPestana() {
    if (!activeSite || publicandoEstado) return;
    publicandoEstado = true;
    try {
      const boton = await buscarBotonDescarga({ intentos: 3, pausa: 80 });
      if (!boton || !elementoVisible(boton)) {
        if (leerValorGM(CLAVES.presencia(ID_PESTANA), 0)) eliminarPresenciaPestana();
        return;
      }
      syncGallery(ID_PESTANA, location.href);
      const estadoActual = obtenerEstadoPaginaProcesada(location.href);
      if (estadoActual.procesada) {
        marcarBotonComoProcesado(boton, estadoActual.esForzada);
      } else if (boton.hasAttribute("data-hitomi-procesado")) {
        resetearEstadoBotonDescarga();
      }
      const gallery = readGallery(activeSite, document);
      guardarValorGM(CLAVES.urlPestana(ID_PESTANA), location.href);
      guardarValorGM(CLAVES.tituloPestana(ID_PESTANA), gallery.titulo);
      guardarValorGM(CLAVES.autorPestana(ID_PESTANA), gallery.autor);
      guardarValorGM(CLAVES.tagsPestana(ID_PESTANA), gallery.tagsDisponibles);
      guardarValorGM(CLAVES.seriePestana(ID_PESTANA), gallery.serie);
      guardarValorGM(CLAVES.personajesPestana(ID_PESTANA), gallery.personajesDisponibles);
      guardarValorGM(CLAVES.timestampPestana(ID_PESTANA), Date.now());
      guardarValorGM(CLAVES.presencia(ID_PESTANA), 1);
    } catch (e) {
      console.error("Error al publicar estado de pesta\xF1a:", e);
    } finally {
      publicandoEstado = false;
    }
  }
  function removeTab(id) {
    const keys = [
      CLAVES.presencia,
      CLAVES.urlPestana,
      CLAVES.tituloPestana,
      CLAVES.autorPestana,
      CLAVES.tagsPestana,
      CLAVES.seriePestana,
      CLAVES.personajesPestana,
      CLAVES.timestampPestana
    ];
    for (const key of keys) eliminarValorGM(key(id));
  }
  function eliminarPresenciaPestana() {
    removeTab(ID_PESTANA);
  }
  function obtenerInformacionPestanas(incluirProcesadas = false) {
    try {
      const prefijo = CLAVES.presencia("");
      const memoria = obtenerMemoriaPaginasProcesadas();
      const todasLasClaves = defaultStorage.listKeys();
      const resultado = [];
      for (let i = 0; i < todasLasClaves.length; i++) {
        const clave = todasLasClaves[i];
        if (!clave.startsWith(prefijo)) continue;
        const id = clave.slice(prefijo.length);
        const tieneBoton = Number(leerValorGM(clave, 0)) > 0;
        if (!tieneBoton) continue;
        const url = leerValorGM(CLAVES.urlPestana(id), "");
        if (!url || !url.startsWith(`https://${activeSite.host}/`)) continue;
        syncGallery(id, url);
        const estado = obtenerEstadoPaginaProcesada(url, memoria);
        const titulo = leerValorGM(CLAVES.tituloPestana(id), url);
        const autor = leerValorGM(CLAVES.autorPestana(id), "");
        const tagsDisponibles = leerValorGM(CLAVES.tagsPestana(id), []);
        const serie = leerValorGM(CLAVES.seriePestana(id), "");
        const personajesDisponibles = leerValorGM(CLAVES.personajesPestana(id), []);
        if (!estado.procesada || incluirProcesadas) {
          resultado.push({
            id,
            url,
            titulo,
            autor,
            tagsDisponibles,
            serie,
            personajesDisponibles,
            yaProcesada: estado.procesada,
            esForzada: estado.esForzada
          });
        }
      }
      return resultado.sort((a, b) => a.id.localeCompare(b.id));
    } catch (e) {
      console.error("Error al consultar informaci\xF3n de pesta\xF1as:", e);
      return [];
    }
  }
  async function recorrerPestanasDescarga(pastilla, listaIds = null, opciones = {}) {
    const { forzar = false } = opciones;
    if (ESTADO.bloqueado) return;
    ESTADO.bloqueado = true;
    mostrarEstado(pastilla, forzar ? "Forzando..." : "Procesando...", "correcto");
    try {
      const pesta\u00F1asInfo = obtenerInformacionPestanas(forzar);
      const selected = listaIds && new Set(listaIds);
      const pesta\u00F1as = pesta\u00F1asInfo.filter((p) => !selected || selected.has(p.id));
      if (!pesta\u00F1as.length) {
        mostrarEstado(pastilla, "Sin pesta\xF1as", "error");
        return;
      }
      let procesadas = 0;
      let unavailable = 0;
      const estiloSeparador = leerValorGM(CLAVES.estiloSeparador, "pipe");
      const format = leerValorGM(CLAVES.usarCbz, false) ? "cbz" : "zip";
      for (const { id: idPestana, url } of pesta\u00F1as) {
        const nonce = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const tagsSeleccionados = ESTADO.tagsSeleccionadosPorPestana.get(idPestana) || [];
        const personajesSeleccionados = ESTADO.personajesSeleccionadosPorPestana.get(idPestana) || [];
        const tituloPersonalizado = ESTADO.titulosEditadosPorPestana.get(idPestana) || null;
        const autorPersonalizado = ESTADO.autoresEditadosPorPestana.get(idPestana) || null;
        const order = {
          pesta\u00F1aDestino: idPestana,
          url,
          nonce,
          forzar,
          format,
          tagsSeleccionados,
          personajesSeleccionados,
          estiloSeparador,
          tituloPersonalizado,
          autorPersonalizado
        };
        let respuesta = null;
        if (idPestana === ID_PESTANA) {
          respuesta = await ejecutarOrdenDescarga(nonce, order);
        } else {
          const claveRespuesta = CLAVES.respuesta(nonce, idPestana);
          eliminarValorGM(claveRespuesta);
          guardarValorGM(CLAVES.orden, order);
          const inicio = Date.now();
          while (Date.now() - inicio < CONFIGURACION.tiempoRespuestaPestana) {
            await esperar(100);
            respuesta = leerValorGM(claveRespuesta, null);
            if (respuesta) break;
          }
          eliminarValorGM(claveRespuesta);
        }
        console.info(obtenerHora(), `Pesta\xF1a ${idPestana} (forzar=${forzar}, local=${idPestana === ID_PESTANA}):`, respuesta);
        if (respuesta === "correcto") procesadas++;
        if (respuesta === "formato_no_disponible") unavailable++;
        await esperar(CONFIGURACION.tiempoEntreOrdenes);
      }
      if (unavailable) {
        mostrarEstado(pastilla, `${format.toUpperCase()} no disponible en ${unavailable}`, "error");
      } else if (procesadas > 0) {
        mostrarEstado(pastilla, `${procesadas} iniciada${procesadas === 1 ? "" : "s"}`, "correcto");
      } else {
        mostrarEstado(pastilla, forzar ? "Sin acciones" : "Sin pendientes", "error");
      }
    } finally {
      ESTADO.bloqueado = false;
      publicarEstadoPestana();
    }
  }
  function limpiarRegistrosPestanasAntiguas() {
    try {
      const prefijoUrl = CLAVES.urlPestana("");
      const todasLasClaves = defaultStorage.listKeys();
      const clavesUrl = todasLasClaves.filter((clave) => clave.startsWith(prefijoUrl));
      const ahora = Date.now();
      const UMBRAL_EXPIRACION_MS = 6e4;
      for (const clave of clavesUrl) {
        const id = clave.replace(prefijoUrl, "");
        const presencia = leerValorGM(CLAVES.presencia(id), null);
        const timestamp = Number(leerValorGM(CLAVES.timestampPestana(id), 0));
        const caducado = id !== ID_PESTANA && timestamp > 0 && ahora - timestamp > UMBRAL_EXPIRACION_MS;
        if (presencia === null || presencia === 0 || caducado) {
          removeTab(id);
        }
      }
    } catch (e) {
      console.error("Error al limpiar registros de pesta\xF1as antiguas:", e);
    }
  }
  async function solicitarSincronizacionGlobalPestanas(modoForzado = false) {
    try {
      const noncePing = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      guardarValorGM(CLAVES.pingPresencia, {
        solicitante: ID_PESTANA,
        nonce: noncePing,
        timestamp: Date.now()
      });
    } catch (e) {
      console.error("Error al emitir ping de presencia IPC:", e);
    }
    await publicarEstadoPestana();
    await esperar(180);
    limpiarRegistrosPestanasAntiguas();
    return obtenerInformacionPestanas(modoForzado);
  }
  function cerrarPestanasProcesadas() {
    try {
      const pestanasTodas = obtenerInformacionPestanas(true);
      const pestanasCerrar = pestanasTodas.filter((p) => p.yaProcesada);
      const idsCerrar = pestanasCerrar.map((p) => p.id);
      console.log(obtenerHora(), `[Cerrar Procesadas] Pesta\xF1as detectadas en total: ${pestanasTodas.length}, Pesta\xF1as procesadas/descargadas a cerrar: ${idsCerrar.length}`, idsCerrar);
      if (idsCerrar.length === 0) {
        return 0;
      }
      const payload = {
        timestamp: Date.now(),
        ids: idsCerrar,
        origen: ID_PESTANA
      };
      guardarValorGM(CLAVES.ordenCerrarPestanas, payload);
      if (idsCerrar.includes(ID_PESTANA)) {
        setTimeout(() => {
          try {
            console.log(obtenerHora(), "[Cerrar Procesadas] Cerrando pesta\xF1a local por estar procesada:", ID_PESTANA);
            window.close();
          } catch (e) {
            console.warn("No se pudo cerrar la pesta\xF1a actual local:", e);
          }
        }, 300);
      }
      return idsCerrar.length;
    } catch (e) {
      console.error("Error al emitir orden de cierre de pesta\xF1as procesadas:", e);
      return 0;
    }
  }
  var publicandoEstado, galleryUrls;
  var init_presence = __esm({
    "src/core/presence.js"() {
      init_constants();
      init_dom();
      init_memory();
      init_download();
      init_badge();
      init_pill();
      init_gallery();
      init_registry();
      init_storage();
      publicandoEstado = false;
      galleryUrls = /* @__PURE__ */ new Map();
    }
  });

/* ════════════════════════════════════════════════════════════ */
/*                    MÓDULO: src/index.js                    */
/* ════════════════════════════════════════════════════════════ */
  var require_index = __commonJS({
    "src/index.js"() {
      init_registry();
      init_constants();
      init_dom();
      init_presence();
      init_download();
      init_modal();
      init_pill();
      var timerObservador = null;
      function registrarObservadorDOM() {
        const OBSERVADOR_DOM = new MutationObserver(() => {
          if (timerObservador) clearTimeout(timerObservador);
          timerObservador = setTimeout(() => {
            publicarEstadoPestana();
          }, 300);
        });
        if (document.documentElement) {
          OBSERVADOR_DOM.observe(document.documentElement, {
            childList: true,
            subtree: true
          });
        }
        window.addEventListener("beforeunload", eliminarPresenciaPestana);
      }
      function registrarEscuchadorOrdenesIPC() {
        const listeners = /* @__PURE__ */ new Map([
          [CLAVES.orden, async (order) => {
            if (order.pesta\u00F1aDestino !== ID_PESTANA) return;
            const result = await ejecutarOrdenDescarga(order.nonce, order);
            guardarValorGM(CLAVES.respuesta(order.nonce, ID_PESTANA), result);
          }],
          [CLAVES.pingPresencia, (ping) => {
            if (ping.solicitante !== ID_PESTANA) return publicarEstadoPestana();
          }],
          [CLAVES.ordenCerrarPestanas, (order) => {
            if (!Array.isArray(order.ids) || !order.ids.includes(ID_PESTANA)) return;
            setTimeout(() => window.close(), 100);
          }]
        ]);
        async function dispatch(key, value) {
          if (!value || typeof value !== "object") return;
          try {
            await listeners.get(key)?.(value);
          } catch (error) {
            console.error("Error al procesar orden entre pesta\xF1as:", error);
          }
        }
        if (typeof GM_addValueChangeListener !== "undefined") {
          for (const key of listeners.keys()) {
            GM_addValueChangeListener(key, (_, previous, value, remote) => {
              if (remote) dispatch(key, value);
            });
          }
          return;
        }
        window.addEventListener("storage", (event) => {
          if (!event.newValue || !listeners.has(event.key)) return;
          try {
            dispatch(event.key, JSON.parse(event.newValue));
          } catch (error) {
            console.warn("Orden de pesta\xF1a inv\xE1lida:", error);
          }
        });
      }
      function iniciarScript() {
        if (!activeSite) return;
        aplicarEstilosPastilla();
        aplicarEstilosModal();
        interceptarDescargasNativas();
        limpiarRegistrosPestanasAntiguas();
        montarPastilla();
        publicarEstadoPestana();
        registrarObservadorDOM();
        registrarEscuchadorOrdenesIPC();
        console.info(obtenerHora(), `${activeSite.menu.name} DL iniciado`, {
          pesta\u00F1a: ID_PESTANA,
          pagina: location.href
        });
      }
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciarScript, { once: true });
      } else {
        iniciarScript();
      }
    }
  });
  require_index();
})();
// @license      MIT
