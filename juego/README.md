# La Senda del Ingeniero

Aventura 3D de mundo abierto que se juega en el navegador, inspirada en la vida de una ingeniera: el colegio, la universidad, el código, el trabajo, el liderazgo y el equilibrio, contados como 20 capítulos en un valle de fantasía.

> Versión actual: **3.17.0** · Hecho con JavaScript y Three.js · Funciona en iPad, computadora y con mando.

![El Guardián de la Senda](../docs/img/protagonista.jpg)

Más capturas en calidad Ultra en el [README principal del repositorio](../README.md#galería).

## Jugar

- **En línea:** [enlace a tu versión publicada](https://lustrous-brigadeiros-4b168c.netlify.app/)
- **En tu computadora:** mira [Ejecutarlo en local](#ejecutarlo-en-local).

## Qué tiene

- **Mundo abierto** de unos 0,66 km², con montañas, lagos, bosques y ruinas. El terreno es 3D, tiene físicas y un ciclo de día y noche.
- **20 capítulos** con misiones, santuarios, jefes y cinemáticas.
- **Cinemáticas interactivas:** pulsaciones a tiempo con cámara lenta, decisiones con consecuencias y escenas en las que caminas mientras hablas.
- **Combate:** combo de espada, ataque pesado, carga giratoria, escudo, hacha arrojadiza y Golpe Maestro. Los enemigos reaccionan según el impacto (ligera, pesada, derribo) y los remates tienen planos de cámara variados.
- **Gestos:** rueda con 14 gestos (2 de equipo) que se ven también en línea.
- **Animación:** carrera por fases con IK de pies que se ajusta a las pendientes.
- **Bosque de los Susurros:** haces de luz volumétricos, helechos y menhires con glifos de circuito que se encienden.
- **Personalización:** 13 skins, armas y mejoras.
- **Cooperativo local** con teclado, mando, mando + mando o teclado + teclado. Admite mandos de Xbox, PlayStation, Switch y genéricos, con asistente de calibración.
- **Controles táctiles opcionales** para jugar sin teclado ni mando.
- **Escalado inteligente:** resolución dinámica con filtro de nitidez para mantener la fluidez.
- **Modo online:** salas privadas con código y sala pública, de hasta 4 jugadores, y **arena PvP** todos contra todos.
- **JUGAR JUNTOS:** toda la historia en grupo. Misma dificultad, inicio a la vez, capítulos, misiones y santuarios compartidos, y los mismos enemigos dentro y fuera de los capítulos. Se guarda en **PARTIDAS ONLINE**, aparte de tu partida en solitario.
- **Combate en equipo:** ataque coordinado, remate en equipo, formación y la barra de SINCRONÍA. Con ella llena, combos de **dúo «Doble Engranaje»** y **cuarteto «Gran Circuito»**, con cinemática. El anfitrión puede volver al valle con todo el grupo.
- **Firma de la creadora:** la integridad de cada versión se verifica con una firma ECDSA P-256.

## Controles

| Acción | Teclado | Mando |
|---|---|---|
| Moverse | WASD | Stick izquierdo |
| Espada (combo ×3) / carga giratoria | J o Espacio / mantener J | A / X |
| Escudo / golpe de escudo | K / K+J | LB / L1 |
| Rodar | Shift o L | B / Círculo |
| Salto de ataque | F | — |
| Ataque pesado | I | — |
| Fijar objetivo | Z | — |
| Poderes | Q · E · R | — |
| Armas / lanzar hacha | 1-4 / T | — |
| Golpe Maestro | G | — |
| Mapa · Inventario · Objeto rápido | TAB · U · X | — |
| Cámara · Modo foto · Pausa | C/V · O · P | Stick derecho · — · Menú |
| Gestos (rueda) · saludo online | Y | — |
| Panel de rendimiento · informe | F8 · F9 | — |

Puedes cambiar los botones del mando en **Pausa → Mando y cooperativo**.

**Pantalla táctil:** al tocar la pantalla sin teclado ni mando, el juego pregunta si quieres controles táctiles: joystick a la izquierda, botones a la derecha y arrastre para la cámara. Se cambia en **Configuración → Controles táctiles**.

**Cinemáticas:** ENTER, Ⓐ o tocar la pantalla avanzan. Para saltar una escena, mantén ESC, Ⓑ o SALTAR.

## Ejecutarlo en local

El juego son archivos estáticos, pero necesita un servidor web: si abres `index.html` con doble clic, no carga.

**Opción A · solo el juego**
```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

**Opción B · juego y modo online (Node.js 18 o más nuevo)**
```bash
cd server
npm install
npm start
# abre http://localhost:8080 en dos navegadores distintos → MODO ONLINE
```

## Estructura

```
index.html            página de entrada
game.js               el juego compilado (se genera con build.sh)
build.sh              une los módulos de src/ en game.js
src/                  código fuente por módulos
  logic_a.js          núcleo: jugador, enemigos, daño, guardado
  r3_*.js             motor 3D: escena, mundo, personajes
  x_*.js              sistemas: terreno, bosque, combate, carrera, cooperativo, online, táctil, cinemáticas interactivas, firma…
  logic_b.js          menús, interfaz y bucle principal
lib/three.bundle.js   Three.js r187
assets/               texturas, modelos, cielos HDR, efectos
server/               servidor de salas online (Node.js + WebSocket)
CAMBIOS.md            historial de versiones
CREDITS.txt           atribuciones de recursos de terceros
```

## Desarrollo

1. Edita los archivos de `src/`. No edites `game.js` a mano, porque se sobrescribe.
2. Ejecuta `./build.sh`, que regenera `game.js` y comprueba la sintaxis.
3. Recarga el navegador.

El orden de los módulos importa: `build.sh` ya lo respeta.

## Firma e integridad

`assets/firma_manifest.json` guarda el SHA-256 de cada archivo y la firma de la creadora. Al iniciar, el juego recalcula los hashes y verifica la firma. Si cambias `game.js` o cualquier recurso, la versión aparece como **pendiente de firma** hasta que la creadora la vuelva a firmar desde **Firma del creador**.

El repositorio no contiene ninguna clave privada ni contraseña.

## Tecnología

JavaScript (ES2020) · HTML5 · CSS · Three.js r187 (WebGL 2) · Web Audio · Gamepad API · WebCrypto · WebSocket · Node.js (servidor).

## Créditos

- [three.js](https://threejs.org) — MIT
- Cielos HDRI de [Poly Haven](https://polyhaven.com) — CC0
- Modelos Soldier, RobotExpressive, Parrot y Stork, de los ejemplos de three.js — CC0 / CC BY
- Texturas y modelo de espada de [BabylonJS Assets](https://github.com/BabylonJS/Assets) — CC BY 4.0

Las atribuciones completas están en [CREDITS.txt](CREDITS.txt).

## Licencia

© 2026 David Villacres. Todos los derechos reservados.

El código y el diseño del juego son propietarios. Los recursos de terceros conservan sus propias licencias (ver Créditos).
