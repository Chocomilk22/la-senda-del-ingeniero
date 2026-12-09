# JUGAR JUNTOS · diseño (modo historia en grupo online)

Fecha: 2026-12-09 · Versión objetivo: 3.15.0

## Intención

Hoy, en el modo online cada jugador lleva su propia partida y solo coincide con los demás por casualidad: comparten enemigos únicamente si están en el mismo capítulo, y en el valle cada uno tiene los suyos. Valeria quiere que un grupo de la misma sala **juegue la historia junto**:

- Elegir una sola dificultad desde el menú online y entrar todos a la vez.
- Avanzar la historia a la vez: portales, capítulos, cinemáticas y vuelta al valle.
- Hacerlo todo juntos, incluido pelear contra **los mismos enemigos dentro y fuera de los capítulos**.

## Objetivos

1. Un botón **JUGAR JUNTOS** en MODO ONLINE, visible cuando estás en una sala.
2. **Lo elige el anfitrión** (decisión de Valeria): la dificultad y el punto de partida.
   - Puntos de partida: *Partida nueva*, una de sus **PARTIDAS ONLINE** guardadas, o *Copiar mi partida en solitario*. La copia crea una partida online nueva y la partida en solitario no cambia.
   - Los demás ven la propuesta y pulsan **LISTO**.
   - Con todos listos hay una cuenta atrás 3-2-1 y todos entran a la vez.
3. **Una sola historia.** El progreso del anfitrión (capítulos hechos, corazones, hora del día, eventos de historia) es el del grupo. Los invitados lo adoptan al entrar.
4. **Transiciones juntas:**
   - Portal: si cualquiera entra, todos reciben «X entra al capítulo N · 5 s» y entran juntos.
   - Puerta del capítulo: si cualquiera la cruza, todos pasan a la pantalla de capítulo completado.
   - CONTINUAR: cuando todos pulsan, todos vuelven al valle juntos, con la revelación del siguiente portal.
   - Repetir el capítulo y el final del juego (epílogo y victoria) también son de grupo.
5. **Cinemáticas:** cada jugador ve las suyas en su pantalla, a su ritmo.
   - Tras cada transición hay una **puerta de espera**: quien termina antes se queda congelado con «Esperando a David…» hasta que todos están listos.
   - Si alguien tarda más de 30 s, el grupo sigue sin esa persona.
   - Las decisiones y los QTE son personales: cada uno recibe su propia bendición.
6. **Misiones secundarias y santuarios en grupo** (decisión de Valeria). Las misiones del valle y los santuarios son del grupo:
   - Si cualquiera habla con el PNJ, la misión se activa para todos.
   - Las páginas que recoge cualquiera, el cofre que abre cualquiera, la entrega y las derrotas de caza cuentan para todos.
   - Al completarla, **cada jugador** recibe la recompensa: oro, capital y skin.
   - El corazón extra se suma una sola vez a la historia del grupo.
   - Los diálogos y las cinemáticas de los PNJ los ve quien habla con ellos. A los demás les llega el aviso «Valeria aceptó: Los apuntes perdidos» o «¡Misión completada!».
   - Los santuarios los resuelve quien está dentro. Al superarlos quedan superados para todos y cada uno recibe su premio.
7. **Mismos enemigos en el valle y en los capítulos.** El anfitrión del grupo simula todos los enemigos y los demás los replican. Es el sistema de cooperativo que ya existe en los capítulos, ampliado al valle.
   - El anfitrión hace aparecer enemigos alrededor de **cada** miembro, por turnos, y solo los retira cuando están lejos de **todos**.
   - Los eventos del valle que crean enemigos (santuarios, guardianes) solo los crea el anfitrión.
   - Cada derrota cuenta para todos: puntos, oro, misiones de caza y logros.
8. **Caer y reanimar** funciona también en el valle (20 s en el suelo, un compañero te levanta).
   - Si caen todos a la vez en un capítulo, el grupo lo repite junto.
   - Si caen todos en el valle, todos reaparecen juntos en la aldea.
9. **Guardado en un apartado nuevo, solo para el modo online** (decisión de Valeria): **PARTIDAS ONLINE**.
   - Las partidas de grupo se guardan aquí y **nunca** en la partida en solitario.
   - Cada jugador del grupo guarda su propia copia, con el mismo identificador de grupo. Así, cualquiera de ellos puede continuarla más tarde como anfitrión.
   - Hay hasta 5 partidas online. El anfitrión, si la lista está llena, elige cuál sustituir. Un invitado sustituye la más antigua.
   - Se ven en MODO ONLINE → **PARTIDAS ONLINE** (con nombre, compañeros, capítulo, dificultad y fecha, y con BORRAR) y en el panel de JUGAR JUNTOS.
   - No se pueden cargar desde CARGAR PARTIDA del título, que sigue siendo solo para la partida en solitario.
   - Se guarda en los mismos momentos que ahora: al completar capítulos, misiones y santuarios.
10. **Unirse tarde:** alguien de la sala que no estaba en el grupo puede pulsar **UNIRSE AL GRUPO**. Adopta la historia del grupo y aparece junto al anfitrión.
11. **Si el anfitrión se va**, el siguiente miembro (el de `tk` menor) pasa a serlo y el grupo continúa. Todos tienen el mismo estado, así que nadie lo nota.

## No objetivos

- No se cambia el servidor de salas (Render) ni el formato de la sala: todo viaja como presencia, igual que el cooperativo actual. Tiene que funcionar igual con el servidor WebSocket y con la capacidad «room» de Claude.
- No se toca el modo online actual (cada uno con su partida y la arena PvP): JUGAR JUNTOS es un modo aparte.
- El inventario (pociones, objetos), el oro, las skins y las mejoras siguen siendo personales.
- No hay voto en las decisiones de las cinemáticas.

## Antiobjetivos (fallo aunque «funcione»)

- Que un jugador acabe en otro capítulo o en otro punto de la historia sin darse cuenta.
- Que los enemigos se dupliquen (cada uno ve los suyos) o se teletransporten a saltos.
- Que una partida en solitario se sobrescriba por jugar en grupo.
- Que una misión o un santuario se queden a medias para un jugador y completos para otro, o que la recompensa se cobre dos veces o ninguna.
- Que el grupo se quede bloqueado para siempre esperando a alguien que se desconectó.
- Bajar los fps en iPad o iPhone por la red.

## Restricciones

- Presencia de hasta unos 4 KB por mensaje (límite del servidor), unas 12 veces por segundo, con tope de 40 mensajes por segundo. La capacidad «room» de Claude ya usa listas recortadas (`OL.tr==='claude'`).
- Todo lo que llega de otros jugadores se valida y se acota (`olNum`, `coN`), como ahora.
- El juego tiene una sola partida guardada (`SV.slot`). Las partidas online van en una lista nueva (`SV.oslots`).
- Cada cambio en `game.js` obliga a volver a firmar con las credenciales de la creadora.

## Enfoques considerados

1. **Capa de grupo sobre la presencia actual, con el anfitrión como autoridad (elegido).** Se reaprovecha el sistema de cooperativo (`x_onco.js`): instantáneas de enemigos, golpes enviados al anfitrión, derrotas confirmadas y reanimación. Se añade un estado de grupo con eventos numerados (inicio, portal, puerta, continuar, repetir, final) y puertas de espera. No cambia el servidor y funciona con los dos transportes.
2. **Servidor autoritativo en Render.** Descartado: obliga a cambiar el servidor, a reescribir la simulación en Node y deja fuera la sala de Claude.
3. **Simulación en paralelo idéntica en cada equipo (lockstep).** Descartado: el juego usa `Math.random` y tiempos variables por todas partes, así que cada equipo acabaría en un estado distinto.

## Diseño

### Estado del grupo (nuevo módulo `src/x_party.js`)

```
PT = {on, id, lead (tk del anfitrión), me ('lead'|'mem'), stage ('lobby'|'cuenta'|'juego'),
      dif, src ('new'|'slot'|'gslot'), rdy, sn (número del último evento aplicado),
      evs[] (eventos que emite el anfitrión), req[] (peticiones de los miembros),
      gate {id, t0}, story (instantánea de historia), name (nombre del anfitrión)}
```

Presencia nueva bajo la clave `pt` (pequeña y siempre acotada):

```
pt: { i: id del grupo, L: tk del anfitrión, s: etapa, d: dificultad, o: origen,
      r: listo (0/1), g: puerta de espera en la que estoy listo,
      e: [[sn, tipo, arg]...]  (solo el anfitrión, los últimos 8),
      q: [[seq, tipo, arg]...] (peticiones de un miembro, las últimas 6),
      h: historia {p: prog, dn: bits de capítulos hechos, hc, tod, ev, n: nombre,
                   qs: misiones {id: [estado, n, páginas]}, sh: santuarios superados}  (solo el anfitrión, cada ~1 s y en cada evento) }
```

Tipos de evento: `go` (empezar: dificultad + historia), `ch` (entrar al capítulo n), `cl` (capítulo completado), `nx` (continuar al valle), `rt` (repetir), `vw` (reaparecer en la aldea), `end` (epílogo y victoria), `qa`/`qp`/`qx`/`qd` (misión aceptada, página recogida, cofre abierto, misión completada) y `sd` (santuario superado).

- Los miembros piden el evento (`q`) y el anfitrión lo valida y lo emite (`e`) con un `sn` creciente.
- Cada equipo aplica los eventos con `sn` mayor que el último aplicado, en orden y sin repetir ninguno.
- Si alguien se reconecta, recibe el último evento y la historia (`h`) y se coloca donde está el grupo.

### Flujo

1. **Vestíbulo:** en una sala, el botón JUGAR JUNTOS abre un panel.
   - El primero que lo pulsa es el anfitrión del grupo. Elige el origen y la dificultad, y los demás de la sala ven «Valeria te invita…» con **LISTO**.
   - El anfitrión ve la lista de miembros con su estado y el botón **EMPEZAR**, que se activa cuando todos están listos. Si tiene a alguien listo, también puede empezar sin esperar al resto.
2. **Cuenta atrás:** evento `go` con hora de inicio (el anfitrión envía cuánto falta y cada equipo cuenta en local) → 3-2-1 → todos aplican la dificultad (`setDif`) y la historia.
   - En partida nueva, todos llaman a `newGame()`, con la cinemática de inicio del mundo.
   - En otro caso, todos entran al valle con la historia del grupo, cerca del anfitrión.
3. **Portal:** `ch n` → todos hacen `fadeTo(startLevel(n))`, con un aviso de 5 s para los demás.
4. **Puerta:** el primero que la cruza → `cl` → todos pasan a `levelClear()`.
   - En el panel de capítulo completado, CONTINUAR marca «listo» y muestra «Esperando a…».
   - Cuando todos están listos, o pasados 30 s, llega `nx` y todos ejecutan `nextLevel()`.
5. **Jefe final:** `end` → todos ven el epílogo y la victoria.
6. **Puertas de espera:** después de `go`, `ch` y `nx`, cada jugador, al quedar sin cinemática ni panel abierto en `state==='play'`, se marca listo en esa puerta (`g`).
   - Mientras falte alguien, el juego se congela para quien ya está listo (no se actualiza) y muestra «Esperando a X…».
   - Se libera cuando todos están listos o a los 30 s.
   - El anfitrión también se congela, así que los enemigos no avanzan mientras se espera.

### Misiones y santuarios compartidos

- El anfitrión es el dueño de `G.qs` y de los santuarios superados (`G.av.shr[id].done`).
- Lo que haga un miembro con una misión (aceptar, recoger una página, abrir el cofre, entregar o cobrar) se aplica primero en su equipo, para que lo vea al instante, y además se envía como petición. El anfitrión la aplica y emite el evento.
- Cada equipo aplica los eventos de misión y, cuando una misión pasa a completada, entrega **su** recompensa una sola vez. Lleva la cuenta de las recompensas ya cobradas en la propia partida online (`paid`).
- Al aplicar un evento, cada equipo actualiza lo que se ve: crea o quita el PNJ de entrega, las páginas y el cofre, y muestra el aviso.
- Las derrotas de caza las cuenta solo el anfitrión, que ya confirma todas las derrotas, y se reparten con `qs` en la historia.
- La instantánea `h.qs` corrige cualquier diferencia cada segundo.

### Enemigos compartidos en el valle

- `coChap(z)` pasa a aceptar `'valle'` **solo si hay grupo activo**. Así se reutilizan `coSnap`, `coApply`, `coMirror`, `coHitSend` y `coKilled` tal como están.
- En el grupo, el anfitrión del cooperativo es siempre el anfitrión del grupo, en lugar de quien llegó primero a la zona.
- `worldSpawn` en el anfitrión: alterna el punto de aparición entre los miembros y aplica el tope a cada uno.
- El retiro de enemigos usa la distancia al miembro **más cercano**.
- En los invitados no se ejecutan `worldSpawn` ni las apariciones de los santuarios. En la aventura: los santuarios con oleadas (`temple`, `sellado`) los resuelve quien está dentro. Si es un invitado, sus enemigos de prueba son locales y quedan fuera de la instantánea.
- `coKillFx` llama a `questKill(e)` en el valle, para que las misiones de caza cuenten en todos.
- La caída y la reanimación (`coDie`) valen en el valle cuando hay grupo. Si se agota el tiempo en el suelo, reapareces en la aldea.

### Guardado: PARTIDAS ONLINE

- Lista nueva `SV.oslots`, con hasta 5 entradas. Cada entrada tiene el formato de `SV.slot` y además `gid` (identificador del grupo), `lead` (nombre del anfitrión), `mates` (nombres de los compañeros) y `paid` (recompensas ya cobradas).
- Con el grupo activo, `saveGame()` escribe **siempre** en la entrada de `SV.oslots` del grupo actual y nunca toca `SV.slot`.
- Al empezar con *Copiar mi partida en solitario* se crea una entrada nueva a partir de `SV.slot`, sin modificarla.
- Antes de entrar a un grupo, si estabas jugando en solitario, se guarda tu partida en solitario como siempre.

### Interfaz

- Panel JUGAR JUNTOS:
  - El anfitrión elige el origen (Partida nueva, una de sus PARTIDAS ONLINE o Copiar mi partida en solitario), elige la dificultad (4 botones) y tiene EMPEZAR. Si continúa una partida online, la dificultad es la que tenía esa partida.
  - Cada miembro ve su LISTO / NO LISTO y la lista de miembros con su estado.
- Panel PARTIDAS ONLINE, en MODO ONLINE: la lista con nombre, compañeros, capítulo, dificultad y fecha, y el botón BORRAR (pide confirmación).
- HUD: «GRUPO · N jugadores · anfitrión: X», con el mismo estilo que el aviso de cooperativo actual.
- Avisos: «X entra al capítulo 3…», «Esperando a X…», «X salió del grupo».
- La tecla Y para saludar sigue igual.

## Lo que queda a criterio de quien lo construye

- Los nombres exactos de las funciones, cómo se reparten los cambios entre módulos y el tope de enemigos por miembro en el valle.
- Cómo encajar los congelados de las puertas de espera en el bucle (`update`), siempre que el render siga y los avisos se vean.

## Pruebas

- Con dos navegadores y el servidor real (`shot3.py`): vestíbulo, LISTO, cuenta atrás, misma dificultad en los dos, valle con los mismos enemigos (mismos `nid` y posiciones parecidas), portal que arrastra al otro, puerta, capítulo completado, CONTINUAR con espera y vuelta al valle con el siguiente portal revelado.
- Misiones: aceptar desde un jugador y verla activa en el otro, recoger páginas entre los dos, cobrar la recompensa una vez en cada uno y que el santuario superado se vea superado para ambos.
- Guardado: que la partida en solitario no cambie, que aparezca la entrada en PARTIDAS ONLINE de cada jugador y que el anfitrión pueda continuarla después.
- Reconexión de un miembro, salida del anfitrión con relevo y tope de 30 s en las puertas de espera.
- Regresiones: un jugador solo (`z5`), el cooperativo actual (`co4`), PvP (`pv`) y el perfil de iPad.
- El tamaño de `pt` se mide y se mantiene por debajo de 1 KB.
