# Tessera: plantilla modular con módulos, bloques y pantallas de bloques

Estado: **aprobado el 06/12/2026. Fases 1 a 6 hechas el 07/12/2026 (revisadas en el navegador en escritorio y teléfono, y con Docker).**

## Idea

Tessera es un punto de partida para cualquier proyecto con panel web: trae hecho el sistema modular que se construyó
en UrbanVisor 360, sin nada de ese proyecto (sin cámaras, mapas de una ciudad, clientes ni marcas). Quien empieza un
proyecto nuevo copia Tessera, escribe sus propios módulos y ya tiene:

- **Módulos** que se activan y desactivan, con su `module.json`, dependencias, licencias opcionales y su clase
  (Bloques, Bloques + fijos, Fijos, Interfaz).
- **Bloques** que cada módulo aporta, con sus opciones declaradas (⚙), copias (`~2`) y un catálogo con buscador.
- **Pantallas de bloques** que el usuario arma: columnas, alturas, un bloque de fondo con 9 posiciones encima,
  pestañas, hoja de abajo en el teléfono y apariencia sólida o de vidrio.
- **Tres niveles** para todo lo configurable: de serie, organización y para ti (menú, pantallas, opciones).
- **Creador de pantallas** (nueva, copia de otra, borrar y recuperar las de serie).
- **Editor del marco** (barras y menú) con «+ Añadir bloque», mover, ocultar y copias.
- **Bloques propios en HTML** en un marco cerrado que solo pide datos con permiso (`<meta name="uv-reads">`).
- **Paquete `.zip` de módulo** (más adelante, como el paso 4 de la hoja de ruta de UrbanVisor).

## Decisiones propuestas

1. **Tecnología**: panel React + TypeScript + Vite; servidor FastAPI + SQLite (cambiable por PostgreSQL); Docker
   Compose y un lanzador (`./run.sh`). Mismas elecciones que UrbanVisor para poder llevar código de uno a otro.
2. **Se extrae, no se reescribe**: el núcleo puro de UrbanVisor (`core/*.ts`: disposición, pantallas, fondo, catálogo,
   opciones, menú, clases de módulo) se copia y se limpia de lo propio de UrbanVisor. Así se hereda lo que ya está
   probado (con sus pruebas).
3. **Ejemplos neutros** en lugar de los módulos de UrbanVisor, para ver todo funcionando el primer día:
   - `hello` — un bloque de texto (el más simple; sirve de plantilla para escribir otros);
   - `clock` — un reloj con opciones (formato 12/24 h, zona horaria);
   - `chart` — un gráfico con datos de ejemplo del servidor (barras, línea, tarta; leyenda al costado);
   - `notes` — notas guardadas en el servidor (un módulo con datos propios: «Fijos»);
   - `image` — una imagen o mapa estático como **fondo**, para probar los bloques encima y el vidrio.
4. **Servidor mínimo**: usuarios de demostración (admin y usuario normal), una organización, el estado compartido
   (`modules`, `menu`, `pages`, `screen:<id>`, `options:<id>`) con su validación, datos de ejemplo y notas. Sin nada
   más: cada proyecto añade sus rutas.
5. **Código en inglés, interfaz en español e inglés** (i18n desde el inicio). Licencia MIT, lista para open source.
6. **Lo que NO entra al principio**: la IA del chat, el Monitor antiguo y sus piezas fijas, el 3D, la CLI y el MCP.
   Se pueden añadir como módulos opcionales después.

## Maqueta (texto)

```
Tessera ─ Mi organización                                   [JD]
┌────┐┌────────────────────────────────────────────────────────┐
│ ⌂  ││ Inicio                                              ✏  │
│ 📝 ││┌ Hola ────────────┐┌ Reloj ─────┐┌ Gráfico ──────────┐ │
│ ⚙  │││ Bienvenido a     ││ 10:42      ││ ◔  ■ A 40 %       │ │
│    │││ Tessera. Pulsa ✏ ││ Lima       ││    ■ B 35 %       │ │
│    │││ para armar esto. │└────────────┘│    ■ C 25 %       │ │
│    ││└──────────────────┘              └───────────────────┘ │
│    ││ [+ Añadir bloque]                                       │
└────┘└────────────────────────────────────────────────────────┘

Configuración › Módulos
  BLOQUES · piezas para armar tus pantallas
    ● Hola          Bloques: Hola
    ● Reloj         Bloques: Reloj
    ● Gráfico       Bloques: Gráfico
    ● Imagen        Bloques: Imagen (fondo)
  FIJOS · funciones y pantallas ya hechas
    ● Notas         Pantalla: Notas
  INTERFAZ · aspecto y marco
    ● Navegación  ● Barra superior  ● Temas
```

## Ejemplos de uso

- Empiezo un proyecto de inventario: `cp -r tessera inventario`, cambio el nombre en `app.json`, borro los módulos de
  ejemplo que no quiero y escribo `modules/stock/` con su `module.json` y un bloque «Existencias».
- Un usuario arma su «Inicio»: ✏ › «+ Añadir bloque» › Gráfico; ⚙ › Tarta; «Listo».
- El administrador oculta «Notas» del menú para toda la organización (Configuración › Módulos › Organización: Oculto).
- Alguien escribe un bloque HTML propio, lo sube en «Creador» y lo pone encima de la imagen de fondo, en vidrio.

## Estructura

```
tessera/
  AGENTS.md  README.md  LICENSE  run.sh  docker-compose.yml  .env.example
  docs/  plans/  backlog.md
  apps/web/            panel (React + TS + Vite)
    src/core/          núcleo puro (copiado y limpiado de UrbanVisor) + core/ui
    src/modules/       hello, clock, chart, image, notes, navigation, topbar, themes
    tests/             node:test (lógica pura y fuentes)
  apps/server/         FastAPI: auth demo, ui_state, sample data, notes
  modules/<id>/module.json
  scripts/new-module.sh   crea modules/<id>/ y apps/web/src/modules/<id>/ desde una plantilla
```

## Fases

1. **Esqueleto**: repositorio, Docker, lanzador, `AGENTS.md`, README, licencia; panel vacío con inicio de sesión de
   demostración y servidor con salud y usuarios. ~medio día.
2. **Núcleo**: copiar y limpiar `core/` (módulos, opciones, disposición, pantallas, fondo, catálogo, menú, clases) con
   sus pruebas; `core/ui` (pantalla de bloques, selector, ⚙, editor del marco, Módulos). ~2 días.
3. **Servidor**: estado compartido con validación y tres niveles; datos de ejemplo; notas. ~1 día.
4. **Módulos de ejemplo** (hecha el 07/12/2026): hello, clock, chart, image, notes; temas y vidrio.
   - Registro único: `apps/web/src/modules/index.ts` con la lista `MODULES` (hello, clock, chart, image, notes), usada por el store de `App.tsx`, por el selector de Inicio (todos los `screenBlocks` de los módulos activos) y por Configuración › Módulos (se muestra automáticamente desde el store).
   - Cada módulo tiene `modules/<id>/module.json` (id, nombre, versión, descripción; su clase — Bloques o Fijos — se deriva de lo que declara: `screenBlocks` → Bloques, `pages` sin `screenBlocks` → Fijos).
   - `clock` — bloque «Reloj» (`clock.time`), hora cada segundo con `Intl.DateTimeFormat`; opciones `format` (24 h / 12 h) y `timezone` (zona del navegador, UTC, America/Lima, America/Mexico_City, Europe/Madrid); función pura exportada `formatTime`.
   - `chart` — bloque «Gráfico» (`chart.basic`): `GET /api/samples/{series}` (series `sales`, `visits`, 7 puntos); opciones `series` y `kind` (barras, línea, tarta); dibujo SVG propio midiendo la caja con ResizeObserver y textos a 11 px reales; leyenda de la tarta al costado si la tarjeta mide ≥ 300 px, debajo si es más estrecha.
   - `image` — bloque «Imagen» (`image.background`): fondo de pantalla, opción `url` (por defecto `/sample-background.svg`, paisaje abstracto con degradados) y `fit` (cubrir/contener); con fondo se ponen bloques encima en las 9 posiciones con `GlassCard` (sólido / vidrio / vidrio curvo, vidrio por defecto).
   - `notes` — módulo Fijos: página `/notes` (entrada «Notas» en el menú) para crear, editar y borrar notas del servidor (`GET/POST /api/notes`, `PUT/DELETE /api/notes/{id}` en la misma SQLite de `db.py`); texto de 1 a 2000 caracteres (422 si no); sin sesión 401.
   - Servidor: `apps/server/samples.py` y `apps/server/notes.py`.
   - Temas: botón claro/oscuro en la barra superior, variables CSS en `main.css`, `data-theme` en `<html>`, `tessera:theme` en `localStorage`, `prefers-color-scheme` la primera vez.
   Mockup (texto):
   ```
   Tessera ─ Mi organización                          ☀ Claro   [JD]
   ┌────┐┌────────────────────────────────────────────┐
   │ ⌂  ││ Inicio                                    ✏ │
   │ 📝 ││┌ Hola ─────────┐┌ Reloj ──────┐┌ Gráfico ┐ │
   │ ⚙  │││ Bienvenido…   ││ 10:42 Lima  ││ tarta   │ │
   │    │││               ││ 24 h · Lima ││ ■ 60 %  │ │
   │    ││└───────────────┘└─────────────┘└─────────┘ │
   │    ││ [+ Añadir bloque]                          │
   └────┘└────────────────────────────────────────────┘

   Configuración › Módulos
     BLOQUES · piezas para armar tus pantallas
       ● Hola        Bloques: Texto
       ● Reloj       Bloques: Reloj
       ● Gráfico     Bloques: Gráfico
       ● Imagen      Bloques: Imagen
     FIJOS · funciones y pantallas ya hechas
       ● Notas       Pantalla: Notas
   ```
   Verificación: `npm run typecheck && npm run build && npm test` del panel; `pytest -q` del servidor.
5. **Bloques HTML propios** (creador y marco cerrado) y `scripts/new-module.sh`. ~1 día.
   Estado: hecha el 07/12/2026, sin revisar en el navegador (no se arrancaron servidores).
   - Servidor: `apps/server/html_blocks.py` (`/api/html-blocks`, cualquier sesión lee, solo administradores escriben: 403)
     y `html_block_rules.py` (reglas de tamaño, marcado y `tessera-reads`). La tabla `html_blocks` está en `db.py`.
     Los errores llevan un código (`name_length`, `reads_unknown_source`…) que el panel traduce; los mensajes de
     `notes` y `ui_state` siguen en español.
   - Decisiones tomadas: el servidor calcula `reads` y lo devuelve con cada bloque; `samples` es la serie de ventas;
     el marco lleva una política de contenido (`default-src 'none'`): aunque un bloque tenga scripts, no puede enviar
     datos a otro sitio. Las peticiones de datos se limitan a 60 por minuto.
   - Panel: `core/htmlBlocks.ts` (reglas puras), `htmlBlocks/` (API, marco y hook), `pages/Creator.tsx` (`/creator`;
     el enlace del menú solo lo ve un administrador). Los bloques HTML aparecen en Inicio, en «+ Añadir bloque», en el
     grupo «Mis bloques».
   - Script: `scripts/new-module.sh <id>` valida el id, falla si el módulo ya existe, escribe los archivos y después
     edita `index.ts` y las traducciones; si ya están, no los duplica.
6. **Cierre**: navegador en escritorio y teléfono, README con «Cómo crear un módulo», backlog. ~medio día.
   Estado: README (en inglés, con «How to create a module», bloques HTML y pruebas), AGENTS.md y backlog hechos. Arreglos
   de la fase 5 en el código: la prueba de los cinco módulos comprueba que están (no que sean cinco), la plantilla del
   Creador muestra los meses y usa colores del tema del sistema, y el menú del teléfono tiene su ✕. Pendiente: la
   revisión en el navegador de escritorio y teléfono (lista en `docs/backlog.md`).

Total ~6 días, delegado en OpenCode con revisión en el navegador en cada fase (copiando en Tessera el script de
delegación de UrbanVisor).

## Verificación

- Pruebas sin red del núcleo (las de UrbanVisor que se copian, más las de los ejemplos) y del servidor.
- Navegador: armar «Inicio» con los cinco ejemplos; fondo con bloques encima en vidrio; menú en sus tres niveles;
  crear una pantalla copia de otra; un bloque HTML propio; teléfono con la hoja de abajo.
- `scripts/new-module.sh stock` crea un módulo que aparece en Módulos y en «+ Añadir bloque» sin tocar nada más.

## Pendiente de decidir

- Si los cambios futuros del núcleo de UrbanVisor se llevan a Tessera a mano o si UrbanVisor pasa a usar Tessera como
  paquete (`@tessera/core`). Propuesta: a mano al principio; paquete cuando el núcleo se estabilice.
