# Arquitectura y Estructura del Proyecto

Esta guía está diseñada de manera pedagógica para que cualquier persona o agente pueda entender rápidamente cómo está organizado el proyecto, cuál es el propósito de cada pieza y cómo interactúan entre sí.

## Árbol del Proyecto (Tree)

```text
hitomi-download-clicker/
├── media/                     # Recursos estáticos (iconos, imágenes)
├── src/                       # Código fuente modular
│   ├── config/                # ⚙️ Configuración y constantes del sistema
│   │   └── constants.js       # Configuración global, claves GM y constantes
│   ├── core/                  # 🧠 El cerebro y la lógica principal
│   │   ├── author.js          # Extracción de autor y formateo 「xxxx」
│   │   ├── download.js        # Detección multinivel de botón, inyección de título final y ejecutor
│   │   ├── memory.js          # Almacenamiento persistente en GM_storage
│   │   ├── presence.js        # Presencia IPC e intercomunicación entre pestañas (URL, títulos, tags)
│   │   ├── tags.js            # 🏷️ Extracción y formateador de Tags con delimitador ┃ + tags
│   │   ├── gallery.js         # Modelo común de metadatos para la lista y el nombre
│   │   └── storage.js         # Almacenamiento GM y localStorage
│   ├── sites/                 # Estrategias por sitio
│   │   ├── site-strategy.js   # Contrato SiteStrategy y tipos de datos del menú
│   │   ├── registry.js        # Selección por protocolo y dominio
│   │   ├── hitomi.js          # Botón directo y selectores de Hitomi
│   │   └── nhentai.js         # Desplegable ZIP/CBZ y categorías de nhentai
│   ├── tests/                 # Pruebas de integración con el userscript compilado
│   ├── ui/                    # 🎨 Interfaz gráfica de usuario
│   │   ├── badge.js           # Insignias visuales de estado (Descargado / Re-descargado)
│   │   ├── modal.js           # Diálogo popup principal y sub-modal selector de tags
│   │   └── pill.js            # Pastilla flotante de control principal
│   ├── utils/                 # 🛠️ Funciones auxiliares y manipulación DOM
│   │   └── dom.js             # Normalización de URLs, visibilidad y retardos
│   └── index.js               # 🚀 Punto de Entrada: orquesta los módulos e inicializa escuchadores
├── docs/                      # 📚 Documentación técnica y registros
├── dist/                      # 📦 Código construido listo para usarse
├── build.js                   # 🚀 Deployment Manager (Build, Publish y Auto-Push)
├── package.json               # Configuración de npm (comandos y dependencias)
├── AGENTS.md                  # Reglas irrevocables para los agentes de IA
└── .gitignore                 # Archivos y directorios explícitamente ignorados
```

## Flujo por sitio

1. `src/index.js` declara los dominios. `resolveSite` elige la estrategia de la pestaña antes de crear su identidad. Las claves se derivan de su identificador.
2. `readGallery(site, doc)` normaliza los datos que devuelve `readMetadata`. El contrato `SiteMenu` define el nombre, icono, grupos visibles, rótulo de la serie y formatos nativos.
3. `presence.js` publica los metadatos y coordina las órdenes por sitio. El mismo panel de `modal.js` gestiona edición, selección y reescaneo.
4. `download.js` pide a la estrategia el control visible y resuelve la acción real mediante `resolveAction`. Hitomi usa el propio botón. nhentai espera el elemento ZIP o CBZ dentro del desplegable.
5. `badge.js` distingue el clic de descarga de la apertura del menú. La memoria refleja el inicio, sin verificar la escritura del archivo en disco.

Para añadir otro sitio, implementa `SiteStrategy`, registra una instancia en `registry.js`, declara el `@match` correspondiente y añade pruebas del DOM representativo.
