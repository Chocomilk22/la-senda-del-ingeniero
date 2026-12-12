# Combate AAA · plan de implementación

> Ejecución en línea, tarea a tarea, con TDD. Libro de seguimiento: `/home/claude/site/.superpowers/aaa.md`.

**Spec:** `docs/superpowers/specs/2026-12-11-combate-aaa-diagnostico.md`
**Decisiones de Valeria:** todas las fases seguidas, con una sola versión al final; se puede cambiar el servidor.
**Versión:** 3.17.0

## Restricciones globales

- No se eliminan mecánicas que ya funcionan ni se cambia la identidad visual.
- Cada mejora se mide antes y después con la misma prueba. **No se afirma nada sin medirlo.**
- Compatibilidad: un cliente viejo con el servidor nuevo, y uno nuevo con el servidor viejo, siguen funcionando.
- La adaptación nunca toca la animación principal ni la precisión del combate.

## Fase 1 · Rendimiento, red y métricas

| # | Tarea | Archivos | Prueba (rojo → verde) |
|---|---|---|---|
| 1 | Panel de rendimiento (F8) e informe (F9). Mide fps medio y 1 % bajo, tiempo por fotograma (p50 y p95), ms de lógica y de dibujo, llamadas de dibujo y triángulos (`RN.info` acumulado), memoria JS, red (KB/s y mensajes/s), ida y vuelta, y jitter. | `src/x_perf.js` (nuevo), `logic_b.js` (`loop`), `x_net.js` | `aaa_perf.json`: `perfReport()` con todas las claves; ida y vuelta > 0; bytes > 0 |
| 2 | Red: sin eco, parches de presencia (`pp`, pactados en el saludo) y frecuencia adaptativa (12, 4 o 1 Hz) | `server/server.js`, `server.js` (raíz), `x_net.js`, `x_online.js` | `aaa_net.json`: bajada del anfitrión −50 % y subida a solas −80 %, frente al valor de referencia |
| 3 | Interpolación con búfer adaptativo al jitter (compañeros y enemigos) y jitter simulado en orden (`NETJIT`) | `x_net.js`, `x_online.js`, `x_onco.js` | `aaa_interp.json`: menos fotogramas con salto de velocidad, con `NETLAG`=60 y `NETJIT`=60 |
| 4 | GPU: la oclusión ambiental reutiliza la profundidad del render principal y no repite el dibujo de la escena | `r3_core.js` | `aaa_gpu.json`: −30 % de llamadas de dibujo en Alta con la misma vista |
| 5 | Adaptación: pasos de detalle (partículas, efectos lejanos, sombras a medio ritmo, animación secundaria lejana) antes de bajar la resolución | `r3_core.js`, `logic_a.js`, `x_online.js` | `aaa_adapt.json`: con fotogramas lentos sube primero el detalle y después la resolución |

## Fase 2 · Combate y animación

| # | Tarea | Prueba |
|---|---|---|
| 6 | Búfer de 0,2 s para el ataque ligero. La esquiva cancela el golpe si aún no ha impactado. | `aaa_combat.json`: la pulsación hecha durante el golpe no se pierde; rodar antes del impacto no golpea |
| 7 | Reacciones según el impacto (ligera, pesada, derribo, aturdido) y equilibrio del jugador (tambaleo y recuperación rodando) | `aaa_combat.json` |
| 8 | Motion warping (acercarse y orientarse al objetivo, con límite), variaciones de golpe y de reposo | `aaa_combat.json` |

## Fase 3 · Cinemáticas y emotes

| # | Tarea | Prueba |
|---|---|---|
| 9 | Remates cinematográficos (4 variantes, sin repetir la última; en el online solo se mueve tu cámara), animación de victoria y presentación de élites | `aaa_cine.json` |
| 10 | Rueda de emotes (12 animados y 2 de equipo, algunos desbloqueables), sincronizados online y con cancelación y restricciones | `aaa_emote.json` (2 navegadores) |

## Fase 4 · Combate local y pruebas finales

| # | Tarea | Prueba |
|---|---|---|
| 11 | Cooperativo local: correa elástica y reaparición del jugador 2, cámara adaptativa, separación entre jugadores y presupuesto de efectos | `aaa_local.json` |
| 12 | Batería final (local, online, anfitrión con 3 jugadores, latencia alta, reconexión, emotes simultáneos, cinemáticas sincronizadas, carga gráfica) e informe | toda la batería |
