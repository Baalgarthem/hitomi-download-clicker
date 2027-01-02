// ─────────────────────────────────────────────
// Detección Multinivel y Ejecución del Botón de Descarga
// ─────────────────────────────────────────────

import { CONFIGURACION, ESTADO, CLAVES, ID_PESTANA } from '../config/constants.js';
import { normalizarUrl, elementoVisible, esperar, obtenerHora, leerValorGM } from '../utils/dom.js';
import { obtenerEstadoPaginaProcesada, guardarPaginaProcesada } from './memory.js';
import { actualizarEstadoVisualBotonNativo, handleManualDownload, marcarBotonComoProcesado } from '../ui/badge.js';
import { activeSite } from '../sites/registry.js';
import { readGallery } from './gallery.js';
import { obtenerNombreFinalCompleto, formatearCadenaTags } from './tags.js';

const uiSelector = `#${CONFIGURACION.ids.anfitrion}`;

export function obtenerElementoBotonDescarga() {
  return activeSite.findDownloadButton(document, el => !el.closest(uiSelector) && elementoVisible(el));
}

export async function buscarBotonDescarga(opciones = {}) {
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
      console.error("Error en búsqueda de botón:", e);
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

export function generarNombreFinalConExtension(referenciaUrl = "") {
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
  const elements = new Set([target, target.closest("a"), ...target.querySelectorAll("a")]);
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

// Native sites may create the save link after the click resolves.
let pendingArchive = null;

function prepareArchive(filename) {
  const request = { filename, expires: Date.now() + 120000, urls: new Set() };
  pendingArchive = request;
  return request;
}

function pendingFilename(link) {
  const request = pendingArchive;
  if (!request || Date.now() > request.expires) return "";
  const href = link.getAttribute("href") || "";
  const download = link.getAttribute("download") || "";
  if (/torrent|^magnet:/i.test(href + " " + download)) return "";
  if (request.urls.has(href) || /\.(zip|cbz)(?:[?#]|$)/i.test(download) ||
      /\.(zip|cbz)(?:[?#]|$)/i.test(href)) return request.filename;
  return "";
}

// Save nhentai archives through the userscript manager when available.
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

let interceptorRegistrado = false;

export function interceptarDescargasNativas() {
  if (interceptorRegistrado) return;
  interceptorRegistrado = true;

  try {
    activeSite.prepareLinks(document);
    document.addEventListener("click", interceptClick, true);

    const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
    const Anchor = page.HTMLAnchorElement;
    if (Anchor) {
      // 2. Prototype .click override
      const originalClick = Anchor.prototype.click;
      Anchor.prototype.click = function (...args) {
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

      // Some save helpers dispatch a click on a detached anchor.
      const originalDispatch = Anchor.prototype.dispatchEvent;
      Anchor.prototype.dispatchEvent = function (event) {
        if (event.type === "click" && saveManagedArchive(this, () => originalDispatch.call(this, event))) return true;
        if (event.type === "click") {
          const filename = pendingFilename(this);
          if (filename) this.download = filename;
        }
        return originalDispatch.call(this, event);
      };

      // 3. Property descriptor setter override for .download
      try {
        const descriptor = Object.getOwnPropertyDescriptor(Anchor.prototype, "download");
        if (descriptor && descriptor.set) {
          const originalSet = descriptor.set;
          Object.defineProperty(Anchor.prototype, "download", {
            set: function (valor) {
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
      } catch { }

      // 4. setAttribute override for 'download'
      try {
        const originalSetAttribute = Anchor.prototype.setAttribute;
        Anchor.prototype.setAttribute = function (nombreAtributo, valorAtributo, ...restoArgs) {
          if (typeof nombreAtributo === "string" && nombreAtributo.toLowerCase() === "download") {
            if (esElementoBotonDescarga(this, valorAtributo)) {
              const nombreConExt = generarNombreFinalConExtension(valorAtributo || this.href || "");
              return originalSetAttribute.call(this, nombreAtributo, nombreConExt || valorAtributo, ...restoArgs);
            }
            // No es botón de descarga nuestro: dejar pasar el setAttribute original sin modificar
            return originalSetAttribute.call(this, nombreAtributo, valorAtributo, ...restoArgs);
          }
          return originalSetAttribute.call(this, nombreAtributo, valorAtributo, ...restoArgs);
        };
      } catch { }
    }

    // Process blob URLs after the page attaches its links.
    if (typeof window !== "undefined" && page.URL && typeof page.URL.createObjectURL === "function") {
      try {
        const originalCreateObjectURL = page.URL.createObjectURL;
        page.URL.createObjectURL = function (object) {
          const url = originalCreateObjectURL.call(this, object);
          if (pendingArchive && Date.now() <= pendingArchive.expires) pendingArchive.urls.add(url);
          try {
            setTimeout(() => {
              for (const link of document.querySelectorAll(`a[href="${url}"]`)) {
                if (esElementoBotonDescarga(link)) applyFilename(link, generarNombreFinalConExtension(url));
              }
            }, 0);
          } catch { }
          return url;
        };
      } catch { }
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
  const confirmClick = () => { clicked = true; };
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

export async function ejecutarOrdenDescarga(identificadorOrden, opciones = {}) {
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

    // Verificar si el usuario activó la opción de cerrar pestaña automáticamente al descargar
    const cerrarPestana = leerValorGM(CLAVES.cerrarPestana, false);
    if (cerrarPestana) {

      setTimeout(() => {
        try {
          if (galleryUrl !== normalizarUrl(location.href)) return;
          console.log(obtenerHora(), "Cerrando pestaña tras iniciar descarga...");
          window.close();
        } catch (e) {
          console.warn("No se pudo cerrar la pestaña automáticamente:", e);
        }
      }, 1800);
    }

    await esperar(400);
    return "correcto";
  } catch (error) {
    ESTADO.permitirClicForzado = false;
    console.error("Error al ejecutar orden de descarga en esta pestaña:", error);
    return "error";
  }
}
