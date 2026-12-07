# Backlog — Tessera

## Fase 1 — Esqueleto (en curso)

- [x] Repositorio, LICENSE (MIT, Tessera contributors), .gitignore, .gitattributes, run.sh, docker-compose.yml
- [x] README.md (inglés) y AGENTS.md (español)
- [x] Servidor FastAPI: GET /api/health, POST /api/auth/login con usuarios de demostración y JWT, GET /api/auth/me
- [x] Panel Vite + React 18 + TypeScript: login que llama al servidor y guarda el token, marco con barra superior (nombre de app y usuario, salir), barra lateral vacía, página Inicio con "Aquí irán tus bloques", tema oscuro con variables CSS
- [x] Pruebas del servidor: tests/test_auth.py (login bueno, malo, me con y sin token)
- [x] Pruebas del panel: tests/smoke.test.cjs que lee package.json y comprueba los scripts dev, build, typecheck
- [ ] Arranque completo con Docker Compose (`./run.sh`) — pendiente de red/Docker
- [ ] Flujo de login end-to-end en el navegador contra el servidor vivo
- [ ] Construir imágenes Docker: `docker compose build`
- [ ] Núcleo puro en `apps/web/src/core` (fase 2, copiado y limpiado de UrbanVisor)

Lo que no se pudo probar en esta fase: arranque completo con Docker Compose y login end-to-end en el navegador contra el servidor vivo.

- Fase 1 hecha el 07/12/2026 (revisada en el navegador: entrar, recordar sesión, salir; escritorio y teléfono). Pendiente para la fase 2: con una contraseña incorrecta sale «Could not reach the server.» en lugar de «Correo o contraseña incorrectos», y la pantalla de inicio de sesión tiene textos en inglés sin traducir. Sin probar: el arranque con Docker (`./run.sh` sin argumentos).
