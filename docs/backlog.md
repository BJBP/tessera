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
- [x] **Fase 4 — Módulos de ejemplo** (hecha el 07/12/2026; revisión en el navegador parcial, ver abajo): registro
  `apps/web/src/modules/index.ts` (`MODULES`) usado por el store, Inicio y Configuración › Módulos; `hello`, `clock`
  (reloj de 12 o 24 h con zona horaria), `chart` (barras, línea o tarta con datos del servidor), `image` (fondo con
  bloques encima) y `notes` (página `/notes` con las notas del servidor; cada usuario solo ve, edita y borra las suyas).
  Cada módulo tiene `modules/<id>/module.json`. Tema claro y oscuro en la barra superior (`tessera:theme`).
- [ ] **Fase 5 — Extensible** (hecha el 07/12/2026, sin revisar en el navegador): bloques HTML propios en marco cerrado,
  página Creador (`/creator`, solo administradores) y `scripts/new-module.sh`. Detalle en el plan, fase 5.
- [ ] **Fase 6 — Cierre**: navegador en escritorio y teléfono; README con «Cómo crear un módulo». ~½ día.

## Pendiente de la fase 5

Sin revisar en el navegador: no se arrancaron servidores. Probar con `./run.sh dev`:
- [ ] Creador: crear un bloque con la plantilla de ejemplo, ver la vista previa, editarlo, borrarlo; con un usuario
  normal, `/creator` solo muestra «Solo los administradores…» y el menú no tiene el enlace.
- [ ] «+ Añadir bloque» muestra el bloque en el grupo «Mis bloques» con la etiqueta HTML; la plantilla pide las ventas
  y dibuja las barras.
- [ ] Un bloque que pide `notes` sin declararlo recibe `not_declared`; uno con errores se rechaza con su mensaje.
- [ ] Qué pasa en Inicio cuando se borra un bloque que ya estaba en la pantalla (debería verse «no disponible»).
- [ ] `scripts/new-module.sh demo` en una copia del repositorio: el módulo aparece en Configuración › Módulos y en
  «+ Añadir bloque». Después de crearlo, `npm run typecheck` debe pasar.

Sugerencias de la fase 5:
- [ ] Limitar cuántos bloques HTML puede crear la organización (hoy no hay tope).
- [ ] Un bloque no puede pedir una serie concreta de ventas: `samples` devuelve siempre la serie `sales`. Si hace
  falta elegir, añadir parámetros a la petición.
- [ ] Si el script falla después de crear los archivos (al editar `index.ts` o las traducciones), queda a medias: se
  borra la carpeta nueva a mano. Valorar comprobar la escritura antes de empezar.
- [ ] `module.json` y `manifest.ts` siguen repitiendo los mismos datos (el script los escribe a la vez). Una sola fuente
  sería mejor: que el manifiesto lea `module.json`.
- [ ] La página Creador y el marco no tienen pruebas de componentes React (ver «Conocido»).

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

Sin revisar en el navegador: no se arrancaron servidores. Las traducciones que faltaban, los márgenes del ⚙ y el gráfico
(margen superior y meses traducidos) se corrigieron en la fase 5 y tienen pruebas. Revisar:
- [ ] Inicio: los bloques de los cinco módulos aparecen en «+ Añadir bloque»; el reloj avanza cada segundo y respeta
  el formato y la zona horaria.
- [ ] Gráfico: barras, línea y tarta; la leyenda de la tarta va al costado desde 300 px de ancho y debajo si la tarjeta es
  más estrecha. La cifra de la barra más alta ya no se corta.
- [ ] Imagen como fondo (⚙ › Usar como fondo), con bloques encima en vidrio, y el ajuste cubrir o contener.
- [ ] Notas: crear, editar y borrar; otro usuario no ve ni cambia las notas.
- [ ] Tema claro y oscuro, también en el teléfono; sin elección guardada, sigue el sistema.
- [ ] Sin probar en el navegador: añadir un bloque encima del fondo hasta el final (el selector pide antes el ancla)
  y el teléfono.

Conocido:
- [ ] `module.json` repite los datos de `manifest.ts`; la prueba `modules.test.cjs` comprueba que coinciden.
- [ ] Modo claro: los colores `text-slate-*` se corrigen con reglas en `main.css`. Los componentes nuevos deben usar variables.
- [ ] Si se apaga Notas, `/notes` queda vacío en lugar de mostrar un aviso.
- [ ] Las pruebas del panel son de lógica pura y de fuentes; no hay pruebas de componentes React (valorar Testing Library en la fase 6).

## Revisión de la fase 4 en el navegador (07/12/2026)

Funciona: Reloj, Gráfico (barras con datos del servidor), Imagen y Texto en Inicio; Notas separadas por usuario (lo
que escribe el administrador no lo ve el usuario); tema claro/oscuro; la Imagen se marca «Usar como fondo» y ofrece
apariencia (vidrio 70 % de serie) y «+ Añadir encima…». Pendiente (corregido en la fase 5, sin volver a probar en el
navegador):
- [x] Traducciones que faltan: `block_ui.screen.block_title`, las 9 anclas, `block_ui.screen.move` y
  `block_ui.modules.also_delete`. Una prueba recorre las claves usadas en `src/` y falla si falta alguna.
- [x] El ⚙ (ventana de opciones) no tiene márgenes interiores: se le dio padding.
- [x] En el gráfico, la cifra de la barra más alta se cortaba arriba: se dejó margen superior.
- [x] Los meses llegaban en inglés: el servidor devuelve `m1`…`m7` y el panel los traduce.

## Revisión de la fase 5 en el navegador (07/12/2026)

Funciona: Creador (solo admin) con plantilla y vista previa; el bloque guardado sale en «+ Añadir bloque» y se dibuja
en un iframe `sandbox="allow-scripts"` leyendo `samples`. `scripts/new-module.sh stock` en una copia temporal: crea el
módulo y el panel compila. Pendiente:
- [ ] La plantilla de ejemplo del Creador muestra las claves `m1`…`m7` en lugar de los meses y tiene fondo blanco
  también en el tema oscuro.
- [ ] La prueba «MODULES lists the five example modules» exige exactamente cinco: falla en cuanto se crea un módulo
  con `new-module.sh`. Debe comprobar que están los cinco, no que solo haya cinco.
