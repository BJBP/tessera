# Backlog — Tessera

Plan: `docs/plans/tessera.md`. Lo que aquí figura como «sin probar» se comprobó con pruebas o con la lectura del código,
no en el navegador ni con servidores arrancados, salvo que se diga otra cosa.

## Pendiente: revisión en el navegador

Probar con `./run.sh dev` en escritorio y en teléfono. Hasta ahora no se arrancó ningún servidor.

Fase 5 (bloques HTML y Creador):
- [ ] Creador: crear un bloque con la plantilla de ejemplo, ver la vista previa, editarlo, borrarlo. Comprobar que la
  plantilla muestra los meses (ene…jul) y que el texto se lee en el tema claro y en el oscuro.
- [ ] Con un usuario normal, `/creator` solo muestra «Solo los administradores…» y el menú no tiene el enlace.
- [ ] «+ Añadir bloque» muestra el bloque en el grupo «Mis bloques» con la etiqueta HTML; la plantilla pide las ventas
  y dibuja las barras.
- [ ] Un bloque que pide `notes` sin declararlo recibe `not_declared`; uno con errores se rechaza con su mensaje.
- [ ] Qué pasa en Inicio cuando se borra un bloque que ya estaba en la pantalla (debería verse «no disponible»).
- [ ] `scripts/new-module.sh demo` en una copia del repositorio: el módulo aparece en Configuración › Módulos y en
  «+ Añadir bloque». Después de crearlo, `npm run typecheck` debe pasar.

Fase 4 (módulos de ejemplo):
- [ ] Inicio: los bloques de los cinco módulos aparecen en «+ Añadir bloque»; el reloj avanza cada segundo y respeta
  el formato y la zona horaria.
- [ ] Gráfico: barras, línea y tarta; la leyenda de la tarta va al costado desde 300 px de ancho y debajo si la tarjeta es
  más estrecha. La cifra de la barra más alta ya no se corta.
- [ ] Imagen como fondo (⚙ › Usar como fondo), con bloques encima en vidrio, y el ajuste cubrir o contener.
- [ ] Notas: crear, editar y borrar; otro usuario no ve ni cambia las notas.
- [ ] Tema claro y oscuro, también en el teléfono; sin elección guardada, sigue el sistema.
- [ ] Añadir un bloque encima del fondo hasta el final (el selector pide antes el ancla) y en el teléfono.

Fase 3 (servidor y panel):
- [ ] Teléfono: el menú abierto muestra ✕ dentro del panel y lo cierra (corregido en el código; antes el ✕ de la cabecera
  quedaba debajo del panel).

Fase 2b:
- [ ] `./run.sh dev`: el servidor con `--reload` vigila toda la carpeta (también `.venv`) y se quedó colgado gastando
  CPU. `run.sh` ya usa `--reload-dir .`; comprobar que ya no pasa.

Fase 6 (cierre):
- [ ] Navegador en escritorio y teléfono, con la lista de comprobaciones de arriba.

## Pendiente: arranque y repositorio

- [ ] Sin probar: el arranque con Docker (`./run.sh` sin argumentos, `docker compose build`). El README lo documenta.
- [ ] Sin repositorio en GitHub (decidir cuenta y si es público).

## Pendiente de la fase 5 (código)

- [ ] Limitar cuántos bloques HTML puede crear la organización (hoy no hay tope).
- [ ] Un bloque no puede pedir una serie concreta de ventas: `samples` devuelve siempre la serie `sales`. Si hace
  falta elegir, añadir parámetros a la petición.
- [ ] Si el script falla después de crear los archivos (al editar `index.ts` o las traducciones), queda a medias: se
  borra la carpeta nueva a mano. Valorar comprobar la escritura antes de empezar.
- [ ] `module.json` y `manifest.ts` siguen repitiendo los mismos datos (el script los escribe a la vez). Una sola fuente
  sería mejor: que el manifiesto lea `module.json`.
- [ ] La página Creador y el marco no tienen pruebas de componentes React (ver «Conocido»).
- [ ] El marco de los bloques HTML no recibe el tema del panel: la plantilla sigue el tema del sistema operativo, no el
  botón ☀/☾ de la cabecera. Pasar el tema al marco.

## Conocido

- [ ] `module.json` repite los datos de `manifest.ts`; la prueba `modules.test.cjs` comprueba que coinciden (solo para
  los cinco ejemplos).
- [ ] Modo claro: los colores `text-slate-*` se corrigen con reglas en `main.css`. Los componentes nuevos deben usar variables.
- [ ] Si se apaga Notas, `/notes` queda vacío en lugar de mostrar un aviso.
- [ ] Las pruebas del panel son de lógica pura y de fuentes; no hay pruebas de componentes React (Testing Library, ver sugerencias).

## Sugerencias

- [ ] **CI.** Un flujo de GitHub Actions que ejecute `npm run typecheck`, `npm run build`, `npm test` y `pytest`
  en cada cambio. Hoy todo se comprueba a mano.
- [ ] **CLI.** Un comando `tessera` con subórdenes como `tessera new-module <id>` y `tessera check`, en lugar de
  `scripts/new-module.sh` y de recordar los comandos de `npm`.
- [ ] **MCP.** Un servidor MCP que deje a un agente crear módulos, leer el estado de las pantallas o ejecutar las
  pruebas, con los mismos guardarraíles que el script.
- [ ] `./run.sh dev` no instala las dependencias del panel: si falta `apps/web/node_modules`, el arranque falla. Instalarlas
  si no están.
- [ ] Las claves de traducción de un módulo nuevo no se comprueban: la prueba de claves solo recorre los cinco ejemplos.
  Comprobar también los módulos de `modules/`.
- [ ] Testing Library para la página Creador, el marco de bloques HTML y el menú del teléfono.
- [ ] Una plantilla de bloque HTML que cambie sus colores con el tema del panel (ver el pendiente de la fase 5).

## Revisión final (07/12/2026)

Probado con Docker (`docker compose up -d --build`: panel en 5180 y servidor detrás de `/api`) y en el teléfono (Pixel
7): entrar, ☰ con ✕, Notas, añadir un Reloj en Inicio y guardar. Pendiente:
- [ ] En el teléfono la barra superior va apretada: el correo del usuario ocupa dos líneas (mejor solo el avatar o el
  nombre corto, y el correo en un menú).
