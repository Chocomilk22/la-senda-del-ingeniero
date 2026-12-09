# JUGAR JUNTOS · plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Modo historia en grupo online: misma dificultad, inicio a la vez, historia, misiones, santuarios y enemigos compartidos dentro y fuera de los capítulos, con guardado en PARTIDAS ONLINE.

**Architecture:** Módulo nuevo `src/x_party.js` con el estado del grupo, que viaja como clave `pt` de la presencia. El anfitrión del grupo es la autoridad: emite eventos numerados y una instantánea de historia. Los miembros envían peticiones. Los enemigos compartidos reutilizan el cooperativo de `x_onco.js`, ampliado al valle cuando hay grupo.

**Tech Stack:** JavaScript del juego (módulos concatenados con `build.sh`), Three.js r187, presencia de salas (servidor `ws` y capacidad «room» de Claude). Pruebas con Playwright: dos o tres navegadores y el servidor real.

**Spec:** `docs/superpowers/specs/2026-12-09-jugar-juntos-design.md`

## Global Constraints

- El servidor de salas no cambia. Todo viaja como presencia: `pt` < 1 KB y la presencia completa < 4 KB.
- Todo lo que llega de otros jugadores pasa por `coN`/`olNum`/`olClean` y se acota.
- `SV.slot` (la partida en solitario) nunca se escribe mientras hay grupo activo.
- `SV.oslots` tiene un máximo de 5 entradas.
- Puertas de espera: 30 s como máximo. Aviso de portal: 5 s. Cuenta atrás de inicio: 3 s.
- El modo online sin grupo, el cooperativo actual por capítulos y la arena PvP se comportan igual que en la 3.14.0.
- Textos de interfaz en español y con el estilo actual (`uiBtn`, `panel`, `txt`).
- Versión 3.15.0. Al terminar: `tools/manifest.py`, firma (`tools/sign.py`), artefacto, zips y repositorio.

## Review Focus

1. **Desconexión en mitad de una puerta de espera o de la pantalla de capítulo completado.** El grupo debe seguir en 30 s como mucho, sin quedarse congelado. Lo prueban la Task 3 (`gate_timeout`) y la Task 6 (`lead_leaves`).
2. **Dos peticiones a la vez** (los dos cruzan la puerta o entran a un portal casi al mismo tiempo). Debe aplicarse un solo evento, sin dobles transiciones. Lo prueba la Task 3 (`double_door`).
3. **Recompensa de misión cobrada dos veces** (evento repetido tras reconectar) o ninguna. Lo prueba la Task 5 (`reward_once`).
4. **Enemigos locales del santuario** de un invitado, que el espejo del anfitrión no debe borrar. Lo prueba la Task 4 (`guest_local_trial`).
5. **Partida en solitario intacta** tras jugar en grupo y guardar. Lo prueba la Task 2 (`solo_slot_untouched`).

---

### Task 1: Banco de pruebas del grupo

**Files:**
- Create: `tools/ptest.py`, una copia de `tools/shot3.py` con dos pasos nuevos:
  - `{"p":"A","assert":"<expr JS>","name":"..."}` imprime `PASS name` o `FAIL name → <valor>`.
  - `{"p":"A","waitfor":"<expr>","name":"...","timeout":ms}`, igual que `until` pero cuenta como aserción.
  - Al final imprime `N/M PASS` y sale con código 1 si hay algún FAIL o error de página.
- Create: `tools/pt_lib.js`, ayudantes que se inyectan con `js`:
  - `SK()`: salta las cinemáticas.
  - `prep(name)`: calidad baja, nombre e intro hecha.
  - `ptGoA(dif)`: el anfitrión crea el grupo y empieza.
  - `ptReadyB()`.
- Create: `tools/pt_lobby.json`, `pt_story.json`, `pt_world.json`, `pt_quest.json` y `pt_late.json` (un escenario por tarea, del 2 al 6).

- [ ] Escribir `ptest.py` y `pt_lib.js`. Ejecutar `pt_lobby.json` y verificar que **falla** con «PT is not defined».
- [ ] Commit (en `/home/claude/site`, que no es un repositorio: se anota en `CAMBIOS.md` al final).

### Task 2: Grupo, vestíbulo, inicio a la vez y PARTIDAS ONLINE

**Files:**
- Create: `src/x_party.js`
- Modify: `src/x_online.js`
  - `olState`: añadir `o.pt=ptState()` **antes** del `return` de la zona menú.
  - `olRecv`: llamar a `ptRecv(R,pr)` aunque la presencia esté en el menú.
  - `olPump`: `ptTick(dt)`.
  - `drawOnline`: botones JUGAR JUNTOS y PARTIDAS ONLINE.
- Modify: `src/logic_b.js`
  - `loadSV`: leer `oslots` (array de hasta 5, validado).
  - `saveGame`: si `ptOn()`, llamar a `ptSave()` y salir.
  - `uiDraw`: añadir los paneles `party` y `oslots`.

**Interfaces (produce):**
- `PT`: `{id:'', lead:0, me:'', stage:'off'|'lobby'|'cuenta'|'juego', dif:'normal', src:'new'|'oslot'|'solo', osi:-1, rdy:false, sn:0, evs:[], req:[], rq:0, seen:{}, gate:0, gateT0:0, gid:'', paid:{}, cr:0, h:null}`
- `ptOn():bool`: `PT.stage==='juego'`.
- `ptLead():bool`.
- `ptMembers():R[]`: los compañeros presentes con `R.pt.i===PT.id`.
- `ptState():object|null`, que se envía como `pt`.
- `ptRecv(R,pr):void` y `ptTick(dt):void`.
- `ptCreate()`: abre el vestíbulo como anfitrión. `ptPropose(src,dif,osi)`. `ptJoin(R)`: acepta la invitación de R. `ptSetReady(bool)`. `ptStart()`: solo el anfitrión, cuando todos están listos.
- `ptEmit(type,arg)`: solo el anfitrión; añade `[++sn,type,arg]` a `PT.evs`, que conserva los últimos 8. `ptReq(type,arg)`: el anfitrión la convierte en `ptEmit` tras validarla. `ptApply(ev)`: el despachador local por tipo.
- `ptStory():object`: la instantánea `h`. `ptAdopt(h)`: la aplica en `G`.
- `ptSave():void`: escribe en `SV.oslots[PT.osi]`; crea la entrada si no existe. `ptSlotList():object[]`.
- Evento `go` con arg `{d:dif, s:src, gid, h, w:wpos, t:segundos hasta empezar}`.
  - Al aplicarlo: `setDif(d)` y cuenta atrás de 3 s.
  - Si `s==='new'`: `newGame()`. Si no: se construye `G` como `loadGame()` desde `h`, más los datos propios (puntos, capital, inventario) de la entrada `SV.oslots` con el mismo `gid`, si existe. Después `enterWorld({})` cerca de `w`.

- [ ] Completar `tools/pt_lobby.json`. Aserciones, con dos navegadores A y B en la sala `prueba`:
  - `lobby_invite`: B ve la invitación de A (`PT_inv` contiene A).
  - `both_ready`: A ve a B listo.
  - `same_start`: tras `ptStart()`, los dos acaban en `olZone()==='valle'` con el mismo `DIF` (`'dificil'`) y el mismo `G.prog`.
  - `solo_slot_untouched`: el `JSON.stringify(SV.slot)` de A es igual antes y después de `saveGame()` en grupo.
  - `oslot_created`: los dos tienen `SV.oslots.length===1` y el mismo `gid`.
  - `pt_size`: `JSON.stringify(ptState()).length<1000`.
- [ ] Ejecutar y comprobar que falla.
- [ ] Implementar `x_party.js`: estado, presencia, vestíbulo, `go`, guardado, paneles `party` y `oslots` (lista, BORRAR con confirmación y sustitución cuando está lleno) y los enganches en `x_online.js` y `logic_b.js`.
- [ ] Ejecutar `ptest.py /tmp/pt pt_lobby.json 2`: todo PASS.

### Task 3: Historia juntos y puertas de espera

**Files:**
- Modify: `src/x_party.js`
  - Eventos `ch` (capítulo n, con aviso de 5 s), `cl`, `nx`, `rt`, `vw` y `end`.
  - Puertas de espera: `ptGateOpen(sn)`, `ptFrozen():bool` y `ptGateDraw()`.
  - Panel de capítulo completado: «Esperando a…» y CONTINUAR → `PT.cr=sn`.
- Modify: `src/x_world.js` → `worldTick`: con `ptOn()`, ENTER en un portal hace `ptReq('ch',li)` en vez de `startLevel`.
- Modify: `src/logic_a.js`
  - `doorOut` → `levelClear`: con `ptOn()`, también `ptReq('cl',G.lvl)`.
  - Estado `clear` con ENTER: con `ptOn()`, `ptClearReady()` en vez de `nextLevel`.
  - `update`, estado `play`: si `ptFrozen()`, no se actualiza el juego.
  - `endGame`/epílogo: `ptReq('end')`.

**Interfaces:**
- Consume: `ptReq`, `ptEmit`, `ptApply` y `ptMembers` (Task 2).
- Produce:
  - `ptGate:{id,t0}`.
  - `ptFrozen()`: es `true` si yo estoy listo para la puerta abierta, falta algún miembro presente y han pasado menos de 30 s.
  - El anfitrión emite `nx` cuando todos los miembros presentes tienen `cr>=sn` del `cl`, o pasados 30 s.

- [ ] `tools/pt_story.json`:
  - `portal_pulls`: A pide `ch 0` y, en menos de 7 s, los dos tienen `olZone()==='c0'`.
  - `gate_freezes`: con B en una cinemática, `G.time` de A no avanza en 1 s y `ptFrozen()` es `true`.
  - `gate_timeout`: B se queda en la cinemática 31 s y A sigue.
  - `door_together`: B cruza la puerta abierta → los dos en `state==='clear'`.
  - `continue_waits`: A pulsa CONTINUAR → A sigue en `clear` (esperando). B pulsa → los dos en el valle con `G.prog===1`.
  - `double_door`: los dos piden `cl` en el mismo instante → `PT.sn` sube 1 y `levelClear` se aplica una sola vez (contador `PT.nClear===1`).
- [ ] Comprobar que falla, implementar y comprobar que pasa.

### Task 4: Mismos enemigos en el valle, caer y reanimar

**Files:**
- Modify: `src/x_onco.js`
  - `coChap(z)`: `/^c\d+$/` o (`z==='valle'` y `ptOn()`).
  - `coPeers()`: con `ptOn()`, solo los miembros del grupo.
  - `coTick`: con `ptOn()`, el anfitrión es el del grupo (si está en mi zona).
  - `coKillFx`: en el valle, `questKill(e)`.
  - `coDie`/`coDownTick`: en el valle, reaparecer en la aldea. Si caen todos, el anfitrión emite `rt` (capítulo) o `vw` (valle).
  - `coApply`: no borrar los enemigos con `e.loc`.
- Modify: `src/x_world.js`
  - `worldSpawn`: solo `CO.role!=='guest'`. Con `ptOn()`, el punto de aparición rota entre `G.p` y los miembros (`R.q`), con tope por miembro.
  - Retiro de enemigos por la distancia al miembro más cercano.
- Modify: `src/logic_a.js` → `updateEnemies`: un invitado con enemigos `e.loc` los simula con la IA normal y replica el resto.
- Modify: `src/x_zaventura.js`: los enemigos de prueba de santuario creados por un invitado del grupo llevan `e.loc=true`.

- [ ] `tools/pt_world.json`:
  - `same_nids`: en el valle, el conjunto de `nid` de B está dentro del de A.
  - `guest_hit`: B golpea un enemigo y su vida baja en A.
  - `kill_credit`: A derrota uno y la puntuación de B sube.
  - `spawn_near_b`: con B lejos de A, aparecen enemigos cerca de B.
  - `revive_valley`: B cae y A lo reanima.
  - `all_down_valley`: los dos caen → los dos reaparecen en la aldea.
  - `guest_local_trial`: el enemigo `loc` de B sobrevive 2 s al espejo.
- [ ] Comprobar que falla, implementar y comprobar que pasa.

### Task 5: Misiones secundarias y santuarios del grupo

**Files:**
- Modify: `src/x_party.js`: eventos `qa` (id), `qp` ([id,k]), `qx` (id) y `qd` (id); `sd` (id); y la reconciliación con `h.qs`/`h.sh`.
- Modify: `src/x_world.js`
  - `talkNPC`: al aceptar, `ptReq('qa',id)`. Al completar, `ptReq('qd',id)`.
  - `questCollect`: `ptReq('qp',[id,k])`.
  - `openChest`: `ptReq('qx',id)`.
  - Crear `questApplyNet(type,id,k)`, que actualiza el estado y lo que se ve sin cinemáticas.
- Modify: `src/x_zaventura.js` → `shrSolve`: `ptReq('sd',id)`; al recibir `sd`, se marca superado y se paga el premio.
- Modify: `completeQuest`: la recompensa personal se paga una vez por `gid` (`PT.paid[id]`). El corazón solo se suma desde la historia (`h.hc`).

- [ ] `tools/pt_quest.json`:
  - `accept_shared`: B acepta `apuntes` → `G.qs.apuntes.st==='active'` en A.
  - `pages_shared`: A recoge 3 páginas y B 2 → los dos ven `ready`.
  - `reward_once`: tras `qd`, el oro de cada uno sube exactamente `rw.gold`. Al repetir el evento tras una reconexión no sube más.
  - `shrine_shared`: B supera un santuario → `shrState(id).done` en A.
- [ ] Comprobar que falla, implementar y comprobar que pasa.

### Task 6: Unirse tarde, relevo del anfitrión y reconexión

**Files:**
- Modify: `src/x_party.js`
  - Botón UNIRSE AL GRUPO para quien está en la sala sin grupo.
  - `ptLateJoin(R)`: adopta `h` y la zona del anfitrión.
  - Relevo: si el anfitrión falta más de 3 s, pasa a serlo el miembro de `tk` menor, que sigue con `sn` = máximo visto.

- [ ] `tools/pt_late.json` (3 navegadores):
  - `late_join`: C se une y queda en la zona de A con `G.prog` igual.
  - `lead_leaves`: se cierra A → B o C pasa a ser anfitrión en menos de 5 s, los enemigos siguen y CONTINUAR funciona.
  - `rejoin`: A vuelve a abrir el juego y se une, y no se repite ninguna transición.
- [ ] Comprobar que falla, implementar y comprobar que pasa.

### Task 7: Regresión, versión y publicación

- [ ] Regresiones:
  - `run.sh` con `/tmp/z5.json` (solo).
  - `shot3.py` con `/tmp/co4.json` (cooperativo) y `/tmp/pv.json` (PvP).
  - `perf.py ipad` antes y después, con el mismo valor de referencia.
- [ ] Versión 3.15.0 en `manifest.py`, en los `package.json` de escritorio y .exe, en `LEEME.txt` y en `patch.js`. Añadir la sección en `CAMBIOS.md` y en los README (sitio y repositorio).
- [ ] `build.sh`, `manifest.py` y `sign.py` con las credenciales de la creadora (sin mostrar la contraseña).
- [ ] Volver a publicar el artefacto (público), rehacer los zips (Netlify, .exe y completo), copiar a `juego/` del repositorio y hacer commit y push.
