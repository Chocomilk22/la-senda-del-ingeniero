# Combate AAA, animación y red · diagnóstico y plan

Fecha: 2026-12-11 · Base: versión 3.16.0 · Prompt aplicado: «MASTER PROMPT — AAA COMBAT SYSTEM…»

## 1. Resumen

- **El juego no es Unreal Engine 5.** Está hecho con JavaScript y Three.js (WebGL 2) y se juega en el navegador. Adapto cada módulo a esa arquitectura. Lo que solo existe en UE5 (Motion Matching con base de mocap, Game Thread, VRAM) lo marco como no aplicable o lo sustituyo por su equivalente web.
- **Ya existe mucho de lo que pide el prompt:** combos de 3 golpes, ataque pesado, parada y contraataque, esquiva con invulnerabilidad, aturdimiento y remate, cinemáticas con cámaras mezcladas, animación procedural con pies fijos al suelo, autoridad del anfitrión, reconexión y calidad adaptativa. No lo reconstruyo: lo mejoro donde la medición o el código muestran un problema.
- **Medido:** el coste extra de ser anfitrión en CPU es pequeño (unos 0,5 ms por fotograma). Los dos problemas que más pesan son:
  - **El dibujo (GPU):** 1647 llamadas de dibujo y 2,2 millones de triángulos por fotograma en calidad Alta.
  - **La red:** el anfitrión baja 25 KB/s y el 70 % es el eco de su propia presencia, que el servidor le devuelve. Además envía 18 KB/s aunque esté solo en la sala.
- **Animación:** no hay emotes animados (solo 6 frases de texto).
- **Combate:** el ataque ligero pierde las pulsaciones hechas durante el golpe anterior, porque no tiene búfer de entrada.

## 2. Arquitectura actual

| Capa | Cómo funciona hoy |
|---|---|
| Bucle | `loop()` con `requestAnimationFrame`. Con pocos fps hace hasta 3 subpasos de lógica y después dibuja (`render`). |
| Combate | `updatePlayer` (`logic_a.js`) y `x_combat.js`, que tiene armas, ataque pesado, aturdimiento, remate y hacha. Los impactos se resuelven con distancia y arco en un instante del golpe (`swordHit`, `spinHit`, `jumpLand`). |
| Animación | Héroe procedural: marcha generada con pies fijos (`x_loco.js`), cuerpo propio (`x_body.js`), poses de golpe, guardia, desenvainar e inclinación (`x_anim.js`, `r3_actors.js`). Los enemigos usan clips (robot) y una inclinación genérica al recibir golpes. |
| Cinemáticas | `cine(beats)` con cámaras mezcladas, títulos y presentaciones de jefe (`logic_b.js`, `x_cine.js`); dramas por capítulo (`x_drama.js`); QTE y decisiones (`x_icine.js`); combos de equipo (`x_team.js`). |
| Online | Presencia de estado completo (JSON) cada 1/12 s, o al instante si hay una acción. El anfitrión simula a los enemigos y envía una instantánea; los invitados mandan sus golpes y el anfitrión los valida. El grupo usa eventos numerados y sin duplicados. Reconexión con reintentos (`x_net.js`). El servidor reenvía cada presencia a toda la sala, **también al que la envió**. |
| Calidad | Resolución dinámica y niveles Alta, Media y Baja (sombras, AO, posproceso, hierba). Perfil Apple. |
| Pruebas | Arnés con 2–3 navegadores y el servidor real (`ptest.py`), medición de fps (`perf.py`) y perfil de CPU (`prof.py`). |

## 3. Mediciones reales (este entorno)

**Entorno:** sandbox con GPU por software (SwiftShader) y 2 CPU. Los fps aquí **no representan** un equipo real: dibujando van a 0,7 fps. Por eso medí la lógica y la red **sin dibujar** (fps reales de 60), y el dibujo con los contadores de WebGL (`renderer.info`). La latencia de internet hasta Render no se puede medir desde aquí.

| Métrica | Anfitrión | Invitado | Comentario |
|---|---|---|---|
| Lógica por fotograma, sin dibujar (60 fps) | 0,56 ms | 0,40 ms | Valle con grupo, combatiendo |
| Lógica por fotograma, dibujando, con 18 enemigos | 3,7 ms | 2,1 ms | Solo: 3,2 ms. El extra del anfitrión es ≈0,5 ms |
| Envío de una presencia | 0,45 ms | 0,42 ms | El JSON se serializa 3 veces por envío |
| Tamaño de la presencia | 1300 B | 271 B | 830 B son los 20 enemigos de la instantánea; 243 B, el grupo |
| Red: subida | 16–18 KB/s | 7–8 KB/s | Unos 12 mensajes por segundo |
| Red: bajada | 25–26 KB/s | 25 KB/s | **≈18 KB/s es el eco de su propia presencia** |
| Anfitrión solo en la sala | sube 18 KB/s y baja 18 KB/s | — | Envía igual aunque nadie lo reciba |
| Ida y vuelta (servidor local) | p50 1 ms | p50 1 ms | Ping/pong del servidor. Hoy el juego ignora el pong |
| Latencia de la presencia A→B (local) | — | p50 2 ms, p95 5 ms | |
| Intervalo entre presencias | — | p50 49 ms, p95 83 ms, desviación 25 ms | Llegan de forma irregular |
| Dibujo, calidad Alta | 1647 llamadas · 2,19 M triángulos | igual | 1121 mallas visibles (261 instanciadas, con 69 479 instancias) y **590 con sombra** |
| Dibujo, calidad Baja | 850 llamadas · 1,08 M triángulos | igual | |
| Recursos de GPU | 285 programas · 149 texturas · 378 geometrías | igual | 3200 objetos en escena |
| Memoria JS | 106–140 MB | 106–140 MB | No hay forma de medir la VRAM en el navegador |

## 4. Diagnóstico por módulo

### M1 · Combate
- **Ya existe:** ligero ×3, carga giratoria, pesado, golpe de escudo, parada perfecta con contraataque (×2 durante 1,3 s), esquiva con invulnerabilidad, salto de ataque, aturdimiento por acumulación y remate, armas, tiempo de golpe (hitstop), sacudida y sonido.
- **Problemas:**
  - El ataque ligero solo acepta la pulsación en los últimos 0,08 s del golpe anterior. **No tiene búfer** (el pesado y el lanzamiento sí: 0,25 s), así que se pierden pulsaciones del combo.
  - **Esquivar no cancela el golpe en curso:** el golpe sigue y puede impactar mientras ruedas. No hay ventanas de cancelación definidas.
  - Los enemigos tienen **una sola reacción** (inclinarse 0,12 s), sea el golpe ligero, pesado, un derribo o un aturdimiento.
  - El jugador no tiene **equilibrio**: no se tambalea con los golpes fuertes ni tiene una recuperación propia.

### M2 · Cinemáticas
- **Ya existe:** cámaras con mezcla de 0,55 s entre planos, títulos, presentaciones de jefe, cinemáticas de puerta y de revelación, dramas, QTE, combos de equipo sincronizados y esperas de grupo.
- **Problemas:**
  - El remate tiene **una sola versión y sin cámara**.
  - **No hay animación de victoria** al completar un capítulo.
  - Los enemigos élite no tienen presentación.

### M3 · Animación
- **Ya existe:** marcha procedural con pies fijos al suelo (IK de pies en la práctica), inclinación al acelerar, compresión al aterrizar, desenvainar, guardia de combate y poses de golpe.
- **Problemas:**
  - El ataque solo avanza 70 px fijos hacia delante y apunta solo a 44 px, sin **acercarse al objetivo** (motion warping).
  - No hay variaciones de reposo ni de golpe.
  - Las reacciones del jugador a los golpes son limitadas.
- **No aplica:** Motion Matching, porque necesita una base de captura de movimiento que el juego no tiene. Lo sustituyo por mezcla procedural.

### M4 · Emotes
- **Ya existe:** 6 frases de texto sobre la cabeza y la tecla Y.
- **Falta todo lo demás:** rueda, emotes animados, categorías, emotes de equipo, desbloqueables y restricciones.

### M5 · Combate local
- **Ya existe:** jugador 2 con mando o teclado y cámara que se aleja según la distancia.
- **Problemas:**
  - **No hay control de distancia:** el jugador 2 puede salir de la pantalla, porque el alejamiento de la cámara tiene un límite.
  - No hay presupuesto de efectos para dos jugadores.

### M6 · Online
- **Ya existe:** autoridad clara (el anfitrión decide enemigos, derrotas, puertas e historia), validación de todo lo recibido, eventos sin duplicados, reconexión, relevo del anfitrión e interpolación con extrapolación de hasta 250 ms.
- **Problemas:**
  - **El eco del servidor** duplica la bajada de cada jugador.
  - **Siempre se envía el estado completo a 12 Hz**, aunque no haya nadie en tu zona o estés solo en la sala.
  - La interpolación no tiene **búfer para el jitter**: con llegadas irregulares, los compañeros y los enemigos dan saltos.
  - No se mide la latencia: el pong se ignora.

### M7 · Rendimiento del anfitrión (prioridad máxima)
- **CPU:** el coste propio del anfitrión es bajo (≈0,5 ms por fotograma). La triple serialización es fácil de quitar.
- **GPU:** es el cuello de botella para todos, no solo para el anfitrión. Hay **590 mallas con sombra** y 1647 llamadas de dibujo en Alta.
- **Red:** el anfitrión es quien más sube (la instantánea de enemigos) y quien más baja (el eco).

### M8 · Adaptación
- **Ya existe:** resolución dinámica y niveles de calidad.
- **Falta:** reducir partículas, efectos lejanos, animaciones secundarias lejanas y objetos actualizados **antes** de bajar la resolución o la calidad general.

### M9 · Pruebas
- **Ya existe:** el arnés automático.
- **Falta:** medir dentro del juego (fps medio y mínimo, tiempo por fotograma, llamadas de dibujo, memoria, red, latencia y jitter), un informe exportable y pruebas con latencia simulada.

## 5. Plan de implementación (propuesto)

Cada fase termina con sus pruebas, sus mediciones antes y después, y una versión firmada.

**Fase 1 · Rendimiento, red y métricas (M7, M6, M8, M9)**
1. **Panel de rendimiento en el juego.** Muestra fps medio y mínimo, tiempo por fotograma (p95), ms de lógica y de dibujo, llamadas de dibujo y triángulos, memoria JS, red (KB/s), ida y vuelta, y jitter. Permite exportar un informe.
2. **Red:**
   - Quitar el eco en el servidor.
   - Frecuencia adaptativa: 12 Hz con compañeros en tu zona, 4 Hz si están en otra zona y 1 Hz si estás solo.
   - Serializar una sola vez por envío.
   - Medir ida y vuelta y jitter con el ping que ya existe.
   - **Meta medida:** −50 % de bajada para el anfitrión y −80 % de subida cuando está solo.
3. **Interpolación con búfer adaptativo al jitter** para compañeros y enemigos, con corrección suave. Se mide con latencia y jitter simulados (`NETLAG`): error de posición y número de saltos, antes y después.
4. **GPU:** sombras solo para lo cercano o grande, y fusionar o instanciar los decorados estáticos repetidos. **Meta medida:** −30 % de llamadas de dibujo en Alta, en el mismo punto y con la misma vista.
5. **Adaptación:** antes de bajar la resolución, se reducen partículas, efectos lejanos y animaciones secundarias lejanas. Nunca se tocan la animación principal ni la precisión del combate.

**Fase 2 · Combate y animación (M1, M3)**
1. **Búfer de 0,2 s para el ataque ligero**, ventanas de cancelación (esquivar después del impacto, o cancelar el golpe si aún no ha impactado) y una cadencia constante.
2. **Reacciones según el impacto** (ligera, pesada, derribo, aturdido, lanzamiento) y **equilibrio** del jugador: se tambalea con los golpes fuertes y se recupera rodando.
3. **Motion warping:** el golpe se acerca y se orienta hacia el objetivo, con un límite. Variaciones de golpe y de reposo.

**Fase 3 · Cinemáticas y emotes (M2, M4)**
1. **Remates cinematográficos** con 4–6 variantes. En el online solo se mueve tu cámara y no se detiene a nadie.
2. **Animación de victoria** al completar un capítulo y presentación de los enemigos élite.
3. **Rueda de emotes** con 12 o más emotes animados en cuatro categorías: celebración y baile, saludo y comunicación, burla, sorpresa.
   - Más 2 **emotes de equipo:** choque de manos y grito de grupo.
   - Algunos **se desbloquean con logros**.
   - Están sincronizados online y se cancelan al moverte o atacar.

**Fase 4 · Combate local y pruebas finales (M5, M9)**
1. **Correa elástica** y reaparición del jugador 2 junto al jugador 1, cámara adaptativa, colisión entre jugadores y presupuesto de efectos.
2. **Batería final:** combate local, online, anfitrión con 2–3 jugadores, latencia alta, reconexión, emotes simultáneos, cinemáticas sincronizadas y carga gráfica. Termina en un informe con las métricas.

## 6. Límites honestos

- No puedo medir fps reales de iPad, iPhone o PC desde aquí. Las cifras de dibujo serán contadores (llamadas, triángulos), no fps de tu equipo. El panel de la Fase 1 te dejará medirlo a ti en tus dispositivos.
- No puedo medir la VRAM, porque el navegador no la expone. La pérdida de paquetes no existe en WebSocket (va sobre TCP); en su lugar mediré los huecos y los retrasos.
- No habrá Motion Matching real ni animaciones de captura de movimiento: todo será procedural, sobre el esqueleto actual.
