import { activeSite } from '../sites/registry.js';

// ─────────────────────────────────────────────
// Configuración general y constantes del sistema
// ─────────────────────────────────────────────

export const CONFIGURACION = {
  intervaloBusquedaBoton: 150,
  intentosBusquedaBoton: 40,
  tiempoEntreOrdenes: 120,
  tiempoRespuestaPestana: 4000,
  ids: {
    pastilla: "hitomi-clicker-pastilla",
    anfitrion: "hitomi-clicker-interfaz",
    modalBackdrop: "hitomi-clicker-modal-backdrop"
  }
};

export const ESTILOS_SEPARADOR = {
  pipe: { id: "pipe", label: "┃ Pipe", prefijo: " ┃ TAGS：", sufijo: " ┃" },
  angle: { id: "angle", label: "⟨⟩ Angular", prefijo: " ⟨", sufijo: "⟩" },
  square: { id: "square", label: "[] Corchete", prefijo: " [", sufijo: "]" },
  paren: { id: "paren", label: "() Paréntesis", prefijo: " (", sufijo: ")" }
};

const prefix = activeSite?.id;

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

export const ID_PESTANA = activeSite ? generarIdPestana() : null;

export const CLAVES = {
  presencia: id => `${prefix}_presencia_${id}`,
  orden: `${prefix}_orden_global`,
  respuesta: (nonce, id) => `${prefix}_respuesta_${nonce}_${id}`,
  memoriaPaginas: `${prefix}_paginas_procesadas`,
  urlPestana: id => `${prefix}_url_${id}`,
  tituloPestana: id => `${prefix}_titulo_${id}`,
  autorPestana: id => `${prefix}_autor_${id}`,
  tagsPestana: id => `${prefix}_tags_${id}`,
  seriePestana: id => `${prefix}_serie_${id}`,
  personajesPestana: id => `${prefix}_personajes_${id}`,
  timestampPestana: id => `${prefix}_timestamp_${id}`,
  pingPresencia: `${prefix}_ping_presencia_global`,
  estiloSeparador: `${prefix}_estilo_separador_tags`,
  usarCbz: `${prefix}_usar_extension_cbz`,
  cerrarPestana: `${prefix}_cerrar_pestana_al_descargar`,
  modoForzado: `${prefix}_modo_forzado`,
  bloquearBotonNativo: `${prefix}_bloquear_boton_nativo`,
  incluirSerie: `${prefix}_incluir_serie_sufijo`,
  ordenCerrarPestanas: `${prefix}_orden_cerrar_pestanas`
};


export const ESTADO = {
  bloqueado: false,
  permitirClicForzado: false,
  ordenesEjecutadas: new Set(),
  botonPastilla: null,
  archiveFormat: null,
  tagsSeleccionadosPorPestana: new Map(),
  personajesSeleccionadosPorPestana: new Map(),
  titulosEditadosPorPestana: new Map(),
  autoresEditadosPorPestana: new Map(),
  ultimoNombreFinal: null
};
