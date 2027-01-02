// ==UserScript==
// @name         Hitomi Clicker
// @namespace    https://github.com/Baalgarthem/
// @version      2.13.1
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

import { activeSite } from './sites/registry.js';
import { ID_PESTANA, CLAVES } from './config/constants.js';
import { obtenerHora, guardarValorGM } from './utils/dom.js';
import { publicarEstadoPestana, eliminarPresenciaPestana, limpiarRegistrosPestanasAntiguas } from './core/presence.js';
import { ejecutarOrdenDescarga, interceptarDescargasNativas } from './core/download.js';

import { aplicarEstilosModal } from './ui/modal.js';
import { aplicarEstilosPastilla, montarPastilla } from './ui/pill.js';

let timerObservador = null;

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
  const listeners = new Map([
    [CLAVES.orden, async order => {
      if (order.pestañaDestino !== ID_PESTANA) return;
      const result = await ejecutarOrdenDescarga(order.nonce, order);
      guardarValorGM(CLAVES.respuesta(order.nonce, ID_PESTANA), result);
    }],
    [CLAVES.pingPresencia, ping => {
      if (ping.solicitante !== ID_PESTANA) return publicarEstadoPestana();
    }],
    [CLAVES.ordenCerrarPestanas, order => {
      if (!Array.isArray(order.ids) || !order.ids.includes(ID_PESTANA)) return;
      setTimeout(() => window.close(), 100);
    }]
  ]);

  async function dispatch(key, value) {
    if (!value || typeof value !== "object") return;
    try {
      await listeners.get(key)?.(value);
    } catch (error) {
      console.error("Error al procesar orden entre pestañas:", error);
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

  window.addEventListener("storage", event => {
    if (!event.newValue || !listeners.has(event.key)) return;
    try {
      dispatch(event.key, JSON.parse(event.newValue));
    } catch (error) {
      console.warn("Orden de pestaña inválida:", error);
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
    pestaña: ID_PESTANA,
    pagina: location.href
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarScript, { once: true });
} else {
  iniciarScript();
}
