# Documentación de Funciones del Sistema

Este documento describe las funciones clave organizadas por módulos en la arquitectura modular de Hitomi Clicker.

Para comprender en detalle las guías pedagógicas del sistema:
- [Guía Pedagógica de Intercepción de Descargas](guia-intercepcion-descargas.md)
- [Guía Pedagógica de Persistencia de Configuración](guia-persistencia-configuracion.md)

---

## Estrategias y metadatos

- `resolveSite(url, strategies)` elige una implementación de `SiteStrategy` para el dominio exacto.
- `readMetadata(doc)` devuelve listas por categoría. `readTitle(doc, author)` elige el título según el sitio.
- `readFallbackAuthor(doc)` se consulta únicamente si los metadatos de artista y grupo dejan el autor en `Unknown`. En nhentai lee el último crédito entre corchetes de `.before` y prioriza el autor entre paréntesis. Hitomi conserva su comportamiento.
- `readGallery(site, doc)` combina la autoría, el título, las etiquetas agrupadas, la serie o parodias y los personajes para la interfaz y la descarga.
- `findDownloadButton(doc, isVisible)` localiza el control de la galería. `resolveAction(trigger, format, isVisible)` devuelve el elemento que inicia la descarga.
- `getManualAction(element)` identifica una selección manual. `isDownload(element, isProgrammatic, reference)` decide qué enlaces admiten el nombre generado.

## Descarga y comunicación

- `buscarBotonDescarga(opciones)` busca el control de la estrategia con reintentos y actualiza sus insignias.
- `generarNombreFinalConExtension(referenciaUrl)` aplica el formato de la orden, de la selección manual o de las preferencias.
- `interceptarDescargasNativas()` observa clics y adapta el nombre en enlaces, asignaciones de `download` y URLs de objetos.
- `ejecutarOrdenDescarga(identificadorOrden, opciones)` comprueba dominio, página, formato y memoria antes de disparar la acción. Una opción ausente deja la ficha pendiente.
- `recorrerPestanasDescarga` envía la misma estructura para la pestaña actual y las remotas. Las claves de presencia, respuesta y cierre pertenecen al sitio activo.

## 🏷️ Módulo: `src/core/tags.js`
- **`limpiarNombreTag(rawTag)`**: Remueve símbolos de género (`♀`, `♂`) y prefijos de categoría (`female:`, `male:`, `group:`, etc.).
- **`formatearCadenaTags(tagsSeleccionados, estiloId)`**: Aplica el estilo de separador elegido (`pipe` `┃`, `angle` `⟨⟩`, `square` `[]`, `paren` `()`).
- **`obtenerNombreFinalCompleto(opciones)`**: Construye los 3 componentes (`「Autor/Grupo」 Título ┃ TAGS：tag1 tag2 tag3 ┃`) y aplica `sanearNombreArchivoFileSystem()`.

---

## ✍️ Módulo: `src/core/author.js`
- **`capitalizarNombre(texto)`**: Capitaliza adecuadamente la primera letra de cada palabra (`shinama` -> `Shinama`).
- **`obtenerAutorOEstadoInicial(artists, groups)`**: Obtiene el autor primario o aplica fallback automático al grupo publicador. Si ambos son `N/A`, retorna `"Unknown"`.
- **`formatearNombreAutor(autor)`**: Envuelve el autor entre comillas japonesas `「xxxx」` o `「Unknown」` si es `N/A`.

---

## 🌐 Módulo: `src/utils/dom.js`
- **`sanearNombreArchivoFileSystem(nombre)`**: Sanea nombres de archivo para eliminar caracteres ilícitos en Linux/Windows (`/ \ : * ? " < > |`).
- **`inyectarEstilos(css)`**: Inyecta estilos CSS de forma segura con fallback a `<style>` si `GM_addStyle` no está disponible.
- **`elementoVisible(elemento)`**: Verifica visibilidad real en el viewport (display, visibility, opacity, dimensions).
- **`escapeHtml(texto)`**: Sanitiza entidades HTML para prevenir inyecciones XSS en la UI.
- **`leerValorGM(clave, valorDefecto)`**: Lee valores del almacenamiento de Tampermonkey/Violentmonkey con fallback automático a `localStorage`.
- **`guardarValorGM(clave, valor)`**: Guarda valores en el almacenamiento de Tampermonkey/Violentmonkey con fallback automático a `localStorage`.
- **`eliminarValorGM(clave)`**: Elimina valores del almacenamiento de Tampermonkey/Violentmonkey con fallback automático a `localStorage`.
