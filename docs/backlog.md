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
- [ ] **Fase 4 — Módulos de ejemplo**: hello, clock, chart, image (fondo), notes; temas y vidrio. ~1 día.
- [ ] **Fase 4 — Módulos de ejemplo**: hello, clock, chart, image (fondo), notes; temas y vidrio. ~1 día.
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
