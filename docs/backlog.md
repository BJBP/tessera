# Backlog — Tessera

Plan: `docs/plans/tessera.md`.

## Fase 1 — Esqueleto (hecha el 07/12/2026)

Revisada en el navegador, en escritorio y teléfono: entrar, recordar la sesión al recargar y salir.

Pendiente de la fase 1:
- [ ] Sin probar: el arranque con Docker (`./run.sh` sin argumentos, `docker compose build`).
- [ ] Sin repositorio en GitHub (decidir cuenta y si es público).

## Fase 2a — Núcleo puro (hecha el 07/12/2026)

Núcleo sin pantallas copiado de UrbanVisor y limpio en `apps/web/src/core/` (sin aiPlan, explain, pageBlock, styles ni
core/ui). Claves `tessera:`, ids neutros. 147 pruebas del panel y 8 del servidor pasan; una prueba comprueba que no
quedan restos del proyecto de origen. Revisado en el navegador: contraseña incorrecta → «Correo o contraseña
incorrectos»; contraseña buena → Inicio.

## Fases del plan

- [x] **Fase 2b — Núcleo con pantallas** (hecha el 07/12/2026): `core/ui` limpio (sin IA, chat, mapas, cámaras, `Monitor`,
  `uv360`, `aiPlan`, `styles`/`StylePicker`/`useStyles`, `explain`), componentes base `Button`, `Input`, `Modal`,
  `StyledSelect` + `LensFilter`, traducciones es/en con solo las claves usadas, módulo `hello` con bloque `hello.text`
  y opción `text`, «Inicio» (`/`) con `BlockScreen` (✏, «+ Añadir bloque», ⚙, «Listo», localStorage `tessera:screen:`)
  y Configuración › Módulos en `/settings/modules` con `ModulesPanel` y enlace en el menú lateral. Pruebas nuevas:
  Inicio usa `BlockScreen`, existe `hello.text`, ruta `/settings/modules`, `no-leftovers` cubre `src/core/ui` y
  `src/components` (`chat`, `aiPlan`, `Monitor`). `typecheck`, `build` y `test` pasan (150 pruebas).
- [x] **Fase 3 — Servidor y panel** (hecha el 07/12/2026): el servidor ya exponía `GET /api/ui/state` y
  `PUT /api/ui/state/{key}` con validación (403, 409, 422). El panel ahora sincroniza con el servidor mediante
  `src/sharedPort.ts` (GET/PUT; 409 → `{ status: 409 }`, 422 → `{ status: 422, detail }`) y `startSharedSync` arranca
  al iniciar sesión y se para al salir. «Guardar para la organización» solo aparece si `shared.canEdit`, el menú se
  abre en el teléfono con ☰ (panel, se cierra con ✕, Escape o al elegir) y los textos («Empty text block» y las pistas
  de inicio de sesión) están en i18n (es por defecto, en). `typecheck`, `build` y los 158 testes del panel y las 17
  pruebas del servidor pasan.
- [x] **Fase 4 — Módulos de ejemplo** (hecha el 07/12/2026, sin revisar en el navegador): registro `apps/web/src/modules/index.ts`
  (`MODULES`) usado por el store, Inicio y Configuración › Módulos; `hello`, `clock` (reloj de 12 o 24 h con zona horaria),
  `chart` (barras, línea o tarta con datos del servidor), `image` (fondo con bloques encima) y `notes` (página `/notes`
  con las notas del servidor; cada usuario solo ve, edita y borra las suyas). Cada módulo tiene `modules/<id>/module.json`.
  Tema claro y oscuro en la barra superior (`tessera:theme`). Pruebas: 196 del panel y 26 del servidor, todas pasan.
- [ ] **Fase 5 — Extensible**: bloques HTML propios en marco cerrado y `scripts/new-module.sh`. ~1 día.
- [ ] **Fase 6 — Cierre**: navegador en escritorio y teléfono; README con «Cómo crear un módulo». ~½ día.

## Sugerencias (fuera del plan, por orden de valor)

- [ ] **CLI `tessera`** (después de la fase 3, usa su estado compartido): listar módulos, activarlos o desactivarlos,
  crear pantallas, añadir o quitar bloques y cambiar sus opciones, con salida en JSON (`--json`). Facilita que un agente
  de IA maneje el proyecto sin navegador. Con pruebas sin red. Hecha con **Typer** (MIT) sobre las mismas rutas del
  servidor.
- [ ] **Servidor MCP** sobre la misma lógica de la CLI: las mismas acciones como herramientas para una IA. Con
  **fastapi_mcp** (MIT), que convierte las rutas de FastAPI en herramientas MCP casi sin código (comprobar licencia y
  actividad antes de integrarlo).
- Revisado el 07/12/2026: ningún software hace lo mismo que Tessera (Grafana, Appsmith, Budibase, ToolJet, Directus,
  Backstage y Refine cubren partes; varios con licencias AGPL, GPL o BSL). Si un proyecto es solo de métricas, Grafana
  puede bastar sin programar.
- [ ] **CI en GitHub**: tipos, pruebas del panel y del servidor en cada cambio. Conviene junto a la fase 2.
- [ ] **Usuarios y permisos reales**: usuarios en la base de datos, roles (administrador, usuario) y permisos que
  declara cada módulo. Hoy solo hay usuarios de demostración.
- [ ] **Migraciones de la base de datos** (Alembic) para que cada proyecto pueda cambiar sus tablas sin perder datos.
- [ ] **Cómo llegan las mejoras del núcleo a los proyectos ya creados**: a mano al principio; paquete `@tessera/core`
  cuando el núcleo se estabilice (el nombre `tessera` en npm está ocupado; el ámbito `@tessera` estaba libre).
- [ ] Módulos opcionales más adelante: chat de IA con respuestas hechas de bloques, paquete `.zip` de módulo,
  exportar e importar pantallas.

## Revisión de la fase 2b en el navegador (07/12/2026)

Funciona: Inicio como pantalla de bloques (✏, «+ Añadir bloque», «Hola › Texto», «Listo», se mantiene al recargar);
Configuración › Módulos con la sección BLOQUES. Pendiente:
- [ ] `./run.sh dev`: el servidor con `--reload` vigila toda la carpeta (también `.venv`) y se quedó colgado gastando
  CPU; limitar con `--reload-dir` a los archivos del servidor.

## Revisión de la fase 3 en el navegador (07/12/2026)

Funciona: un administrador pone un bloque en Inicio y pulsa «Guardar para la organización»; un usuario normal, en otro
navegador, lo ve al entrar; el usuario no tiene ese botón. En el teléfono, ☰ abre el menú. Corregido en la revisión:
Inicio no pasaba a la pantalla la disposición de la organización (llegaba del servidor pero no se veía). Pendiente:
- [ ] El menú abierto en el teléfono no muestra ✕ para cerrarlo (se cierra con Escape o al elegir una entrada).

## Pendiente de la fase 4

Sin probar en el navegador: no se arrancaron servidores. Revisar:
- [ ] Inicio: los bloques de los cinco módulos aparecen en «+ Añadir bloque»; el reloj avanza cada segundo y respeta
  el formato y la zona horaria.
- [ ] Gráfico: barras, línea y tarta; la leyenda de la tarta va al costado desde 300 px de ancho y debajo si la tarjeta es
  más estrecha.
- [ ] Imagen como fondo (⚙ › Usar como fondo), con bloques encima en vidrio, y el ajuste cubrir o contener.
- [ ] Notas: crear, editar y borrar; otro usuario no ve ni cambia las notas.
- [ ] Tema claro y oscuro, también en el teléfono; sin elección guardada, sigue el sistema.

Conocido:
- [ ] Los datos de ejemplo del gráfico llegan en inglés (Jan, Feb…) aunque la interfaz esté en español.
- [ ] `module.json` repite los datos de `manifest.ts`; la prueba `modules.test.cjs` comprueba que coinciden. Con el script
  de módulos nuevos (fase 5), una sola fuente.
- [ ] Modo claro: los colores `text-slate-*` se corrigen con reglas en `main.css`. Los componentes nuevos deben usar variables.
- [ ] Si se apaga Notas, `/notes` queda vacío en lugar de mostrar un aviso.
- [ ] Las pruebas del panel son de lógica pura y de fuentes; no hay pruebas de componentes React (valorar Testing Library en la fase 6).

## Revisión de la fase 4 en el navegador (07/12/2026)

Funciona: Reloj, Gráfico (barras con datos del servidor), Imagen y Texto en Inicio; Notas separadas por usuario (lo
que escribe el administrador no lo ve el usuario); tema claro/oscuro; la Imagen se marca «Usar como fondo» y ofrece
apariencia (vidrio 70 % de serie) y «+ Añadir encima…». Pendiente:
- [ ] Traducciones que faltan: `block_ui.screen.block_title` (sale la clave en el ⚙), las 9 anclas
  (`block_ui.screen.anchor_tl`…`anchor_br`), `block_ui.screen.move` y `block_ui.modules.also_delete`.
- [ ] El ⚙ (ventana de opciones) no tiene márgenes interiores: los textos tocan el borde.
- [ ] En el gráfico, la cifra de la barra más alta se corta arriba («80»); los meses llegan en inglés del servidor.
- [ ] Sin probar en el navegador: añadir un bloque encima del fondo hasta el final (el selector pide antes el ancla,
  con los textos sin traducir) y el teléfono.
