# Combate en equipo y combos de dúo/cuarteto · diseño

Fecha: 2026-12-10 · Versión objetivo: 3.16.0

## Intención

En el modo online los golpes de cada uno cuentan, pero no hay nada que premie pelear **juntos**. Valeria pide tres cosas:

- que el anfitrión pueda volver al valle con todo el grupo;
- que pelear en conjunto se sienta mejor;
- combos que se hagan en equipo, con una cinemática de dúo o de cuarteto.

## Decisiones

- **Cómo se activa el combo (decisión de Valeria):** la barra de SINCRONÍA tiene que estar llena. Uno lo lanza con una tecla y los demás tienen 3 s para unirse. Se lanza si se juntan al menos 2 jugadores.
- **Volver al valle con el grupo:** solo el anfitrión, desde la pausa dentro de un capítulo. Todos reciben un aviso de 5 s y vuelven juntos al valle, junto al portal. El capítulo queda sin completar: se recuperan los puntos y el capital que había antes de entrar, igual que con «VOLVER AL VALLE» en solitario.
- **Pelear mejor juntos** (vale para cualquier zona cooperativa: capítulos en cooperativo y valle con grupo):
  - **Ataque coordinado:** un golpe al mismo enemigo que golpeó otro jugador hace menos de 2 s hace +25 % de daño. Además sube el contador «COMBO DE GRUPO ×N» (se reinicia tras 3 s sin coordinados) y +3 de sincronía.
  - **Remate en equipo:** si un compañero aturdió al enemigo, el remate (pesado sobre un aturdido) también funciona en el equipo del invitado. Rematar al enemigo que aturdió otro muestra «¡REMATE EN EQUIPO!» y da +12 de sincronía.
  - **Reanimar** a un compañero da +10 de sincronía.
  - **Formación:** con un compañero a menos de 7 casillas, recibes −10 % de daño y recuperas energía un 30 % más rápido. El HUD lo indica con «FORMACIÓN».
  - **Reparto:** los enemigos eligen objetivo penalizando al jugador que ya tiene muchos enemigos encima.
- **SINCRONÍA:** una barra compartida de 0 a 100. La lleva el anfitrión del cooperativo y la ven todos. Al lanzar un combo vuelve a 0.
- **Combo de equipo:**
  - **Tecla:** B (teclado), LT+RT a la vez (mando) y un botón táctil «EQUIPO» que aparece cuando sirve.
  - **Dúo (2 jugadores): «DOBLE ENGRANAJE».** Los dos héroes se colocan frente a frente y alzan las espadas con un aura dorada. Se cruzan en X dejando estelas y un engranaje dorado gigante cae girando y estalla.
  - **Trío o cuarteto (3–4 jugadores): «GRAN CIRCUITO».** Los héroes forman un círculo y rayos de luz los unen. Una runa gigante se enciende en el suelo, saltan a la vez, sube un pilar de luz y estalla.
  - **Duración:** unos 4 s, sin poder saltarla, para que todos estén a la vez. La ven todos los jugadores de la zona, también quien no se unió, porque el mundo se detiene para todos.
  - **Daño (lo aplica el anfitrión en el impacto):** a todos los enemigos en 10 casillas. El dúo hace 14 de daño y el cuarteto 20, y además los aturden. A los jefes, el dúo les quita el 10 % de su vida máxima y el cuarteto el 16 %.
  - **Recompensa:** cada participante recibe +25 de furia.
  - Al terminar, cada héroe vuelve a su sitio.

## No objetivos

- El servidor de salas no cambia.
- El cooperativo local (J2 en el mismo equipo) no cambia.
- La arena PvP no cambia.

## Diseño técnico

- Módulo nuevo `src/x_team.js` (`TC`).
- La sincronía, el contador y el combo en curso viajan en la instantánea del anfitrión (`co.y`, `co.g`, `co.tc`). La llamada y la unión viajan en la presencia de cada jugador (`tcc`, `tcj`).
- El atacante se identifica con `CO.hitBy` en el anfitrión mientras procesa los golpes de los invitados.
- Para la coreografía, los compañeros se mueven en local (`R.cine`) y se restauran al terminar. Los efectos 3D se dibujan en `tcSync`.
- Volver al valle con el grupo: evento de grupo `vv` (solo lo emite el anfitrión).

## Pruebas

Con 2 navegadores y el servidor real: volver al valle con el grupo, golpe coordinado, remate en equipo, formación, combo de dúo (cinemática, daño y posiciones restauradas), llamada sin respuesta y la ruta del cuarteto. Regresiones: grupo, cooperativo, PvP y solo.
