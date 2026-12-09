# Servidor de salas · La Senda del Ingeniero

Servidor pequeño en Node.js que:
- sirve los archivos del juego (la carpeta de arriba), y
- abre el WebSocket `/ws` para las salas online (protocolo v1).

No guarda partidas, ni cuentas, ni datos personales. Solo reenvía, dentro de cada sala, la presencia de cada jugador.

## Probarlo en tu computadora
1. Instala Node.js 18 o más nuevo (https://nodejs.org).
2. Abre una terminal en esta carpeta (`server`).
3. Escribe `npm install` y luego `npm start`.
4. Abre `http://localhost:8080` en dos navegadores distintos → MODO ONLINE → crea una sala en uno y únete con el código en el otro.

## Variables
| Variable | Por defecto | Para qué |
|---|---|---|
| `PORT` | 8080 | Puerto |
| `MAX_ROOM` | 4 | Jugadores por sala |
| `GRACE_MS` | 10000 | Cuánto se guarda el puesto tras un corte |
| `STATIC_DIR` | `..` | Carpeta del juego |

## Límites que aplica
Mensajes de hasta 8 KB, presencia de hasta 4 KB, 40 mensajes por segundo (ráfagas de 80), códigos de sala con letras minúsculas, números, punto, guion y guion bajo, máximo 4 salas a la vez por conexión. Las carpetas `server/`, `src/` y los archivos ocultos no se sirven.

El despliegue paso a paso (con https/wss) se entrega en la fase 5.
