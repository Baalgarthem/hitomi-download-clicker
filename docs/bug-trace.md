# Rastreo de Bugs (Bug Trace)

> **⚠️ REGLAS OBLIGATORIAS DE SEGUIMIENTO**
> 1. **NUNCA** se dará por cerrado (Resuelto) un bug a menos que el USUARIO lo haya validado y autorizado explícitamente.
> 2. **CUALQUIER** bug puede y debe ser reabierto si se identifica que su comportamiento persiste, ha reaparecido o es una regresión de un fallo previamente tratado.

Este documento registra de manera rigurosa los errores detectados en la herramienta para evitar retrabajos y la repetición de soluciones que ya demostraron ser ineficaces.

## Registro de Errores

| Folio / Núm. | Nombre del Bug | Explicación y Ejemplo | Estado | Soluciones Aplicadas (Historial) |
| :---: | :--- | :--- | :---: | :--- |
| **#001** | _(Ejemplo) Botón no detectado_ | **Explicación:** Ejemplo. <br><br> **Ejemplo:** Ejemplo | Abierto | <ul><li>❌ Intento 1: Ejemplo.</li></ul> |
| **#002** | Repetición de publicaciones al mostrar el distintivo | El observador de cambios de nodos puede volver a publicar la pestaña cada vez que se escribe el mismo texto en el distintivo de una galería procesada. | Pendiente de validación | Se compara el texto antes de modificarlo en `badge.js`. La prueba de redescarga comprueba el cambio de estado. |
| **#003** | Estado anterior al cambiar de galería | Una navegación dentro de la misma pestaña puede conservar el título editado o el distintivo del contenido anterior si se reutiliza el botón. | Pendiente de validación | Se compara la URL normalizada, se descartan ediciones anteriores y se sincroniza el distintivo con la memoria. Prueba local de cambio de galería superada. |
| **#004** | Autor desconocido pese a los créditos del título en nhentai | Al faltar artista y grupo en las etiquetas, una galería con `[Grupo (Autor)]` en `.before` recibía el prefijo `「Unknown」`. | Pendiente de validación | Se consulta `.before` solo al agotar los metadatos. Se validaron localmente en Chrome los dos formatos de crédito y la exclusión de `.after`. |
| **#005** | Nombre nativo en descargas finales | El título de pestaña cambia, pero el archivo puede conservar el nombre del sitio cuando sus enlaces se crean en otro contexto JavaScript. | Pendiente de validación | Se conectan los interceptores al contexto de la página mediante unsafeWindow cuando está disponible. Pruebas locales pendientes de validación con el gestor real. |
| **#006** | Grupo confundido con autor | El grupo de las etiquetas podía ocultar al autor entre paréntesis del título. | Pendiente de validación | Se prioriza el artista explícito del título cuando falta el artista en las etiquetas. Se añade prueba de integración. |
