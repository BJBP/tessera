# Backlog — Tessera

Plan: `docs/plans/tessera.md`.

## Fase 1 — Esqueleto (hecha el 07/12/2026)

Revisada en el navegador, en escritorio y teléfono: entrar, recordar la sesión al recargar y salir.

Pendiente de la fase 1:
- [ ] Con una contraseña incorrecta sale «Could not reach the server.»; debe decir «Correo o contraseña incorrectos»
  (y el aviso de red solo cuando el servidor no responde).
- [ ] La pantalla de inicio de sesión tiene textos en inglés sin traducir (i18n es/en).
- [ ] Sin probar: el arranque con Docker (`./run.sh` sin argumentos, `docker compose build`).
- [ ] Sin repositorio en GitHub (decidir cuenta y si es público).

## Fases del plan

- [ ] **Fase 2 — Núcleo**: copiar y limpiar `core/` de UrbanVisor (módulos, opciones, disposición, pantallas, fondo,
  catálogo, menú, clases de módulo) con sus pruebas; `core/ui` (pantalla de bloques, selector, ⚙, editor del marco,
  Configuración › Módulos). ~2 días.
- [ ] **Fase 3 — Servidor**: estado compartido con validación y tres niveles (de serie, organización, para ti); datos de
  ejemplo; notas. ~1 día.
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
