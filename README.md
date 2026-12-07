# Servidor de salas · La Senda del Ingeniero

Servidor WebSocket del modo online (protocolo v1). Solo reenvía la presencia de cada jugador dentro de su sala; no guarda partidas.

- Ruta del WebSocket: `/ws` · comprobación de salud: `/healthz`
- Variables: `PORT` (la pone Render), `ORIGINS` (webs que pueden conectarse, separadas por comas), `STATIC_DIR` (`public`), `MAX_ROOM` (4)
- Despliegue en Render: New → Blueprint → este repositorio (usa `render.yaml`).
