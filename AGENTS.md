# Guía para agentes

## Descripción del repositorio

Hitomi Clicker es un userscript que gestiona descargas de Hitomi y nhentai mediante una estrategia por sitio y un menú compartido.

## Estructura

- `src/`: Código fuente modular. Cada sitio implementa el contrato de `src/sites/site-strategy.js` y se registra en `src/sites/registry.js`.
- `docs/`: Documentación técnica (requisitos, funciones, bugs, módulos, diario de desarrollo) y archivo base `legacy_hitomi-download-clicker.user.js` como referencia/backup.
- `dist/`: Archivos construidos para distribución (ej. `dist/hitomi-download-clicker.user.js` generado por esbuild).

## Convenciones de trabajo

- Mantén el proyecto compatible con gestores de userscripts (Tampermonkey, Violentmonkey).
- Se utiliza `esbuild` para agrupar módulos ES6. No introduzcas dependencias de NPM que se empaqueten en producción a menos que sea estrictamente necesario.
- Los metadatos de UserScript (bloque `// ==UserScript==`) deben colocarse en el punto de entrada (`src/index.js`).

## Protocolos Obligatorios

1. **Gestión de Errores (Bug Trace):** Todo bug sin excepción se debe revisar, reportar y analizar desde el archivo `docs/bug-trace.md`, siguiendo estrictamente la estructura tabular y las reglas irrevocables definidas en la cabecera de ese archivo.
2. **Registro de Cambios (Diario de Desarrollo):** Todo cambio en el código se debe documentar obligatoriamente en el archivo `docs/desarrollo.md`. El archivo debe estar seccionado por módulos. Si se crea un nuevo módulo, se añade una nueva sección. Si los módulos se relacionan o interactúan, se debe indicar claramente en este documento el porqué, de qué forma y con qué elementos o funciones del otro módulo se vinculan.
3. **Control de Versiones y Despliegue Continuo:**
   - **Compila siempre con la versión existente, excepto cuando el usuario solicite expresamente cambiarla.** Una petición de compilación, commit o push por sí sola conserva la versión.
   - Para compilar usa `node build.js` o `npm run build`. Evita `--publish`, `npm run publish` y `npm run deploy` sin autorización expresa de cambio de versión, ya que incrementan la versión automáticamente.
   - Documenta los cambios sin incremento en una sección de cambios pendientes de versión en `docs/desarrollo.md`.
   - Cuando el usuario autorice un incremento, sigue SemVer (`MAJOR.MINOR.PATCH`) y sincroniza `src/index.js` (`@version`), `package.json`, la versión raíz de `package-lock.json`, `docs/desarrollo.md` y el archivo generado.
   - Tras cada modificación, se debe compilar (`node build.js`), validar sintaxis (`node --check dist/hitomi-download-clicker.user.js`), crear el commit representativo y hacer push al repositorio remoto.

## Verificación

- Ejecuta `npx esbuild` según las instrucciones de `requerimientos.md` para verificar que el código transpila sin errores.
- Prueba el script cargando el archivo `dist/hitomi-download-clicker.user.js`.

## Alcance de los cambios

- Solo manipula archivos dentro de `src/` cuando programes características o soluciones.
- Asegúrate de empaquetar si se solicita antes de dar por terminado un trabajo.
