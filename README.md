<p align="center">
  <img src="docs/img/banner.png" alt="La Senda del Ingeniero" width="100%">
</p>

<p align="center">
  <a href="https://lustrous-brigadeiros-4b168c.netlify.app/"><img alt="Jugar ahora" src="https://img.shields.io/badge/%E2%96%B6%20JUGAR%20AHORA-navegador-ffd84a?style=for-the-badge&labelColor=0b0a24"></a>
</p>

<p align="center">
  <img alt="Versión" src="https://img.shields.io/badge/versi%C3%B3n-3.18.0-ffd84a?labelColor=0b0a24">
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-5ad8ff?logo=threedotjs&logoColor=white&labelColor=0b0a24">
  <img alt="WebGL 2" src="https://img.shields.io/badge/WebGL-2-990000?logo=webgl&logoColor=white&labelColor=0b0a24">
  <img alt="Plataformas" src="https://img.shields.io/badge/iPad%20%C2%B7%20iPhone%20%C2%B7%20PC%20%C2%B7%20Mando-compatible-c9b8ff?labelColor=0b0a24">
  <img alt="Online" src="https://img.shields.io/badge/online-cooperativo%20y%20PvP-34c759?labelColor=0b0a24">
  <img alt="Firma" src="https://img.shields.io/badge/firma-ECDSA%20P--256-ffd84a?labelColor=0b0a24">
</p>

<p align="center">
  <b>Aventura 3D de mundo abierto que se juega en el navegador</b>, inspirada en la vida de una ingeniera:<br>
  el colegio, la universidad, el código, el trabajo, el liderazgo y el equilibrio, contados como 20 capítulos en un valle de fantasía.
</p>

<p align="center">
  <a href="#galería">Galería</a> ·
  <a href="#qué-tiene">Qué tiene</a> ·
  <a href="#controles">Controles</a> ·
  <a href="#ejecutarlo-en-tu-computadora">Ejecutarlo</a> ·
  <a href="#estructura-del-repositorio">Estructura</a> ·
  <a href="juego/CAMBIOS.md">Cambios</a>
</p>

---

<p align="center">
  <img src="docs/img/protagonista.jpg" alt="El Guardián de la Senda, protagonista del juego" width="100%">
  <br><sub><b>El Guardián de la Senda</b> · cuerpo atlético propio, rostro con facciones y esquirlas de oro en la espalda</sub>
</p>

## Galería

Capturas reales del juego a 1920×1080, con la calidad **Ultra**.

<table>
  <tr>
    <td width="50%"><img src="docs/img/titulo.jpg" alt="Pantalla de título"><br><sub><b>Pantalla de título</b> · el menú se abre sobre el mundo en vivo</sub></td>
    <td width="50%"><img src="docs/img/ciudadela.jpg" alt="Prólogo: la ciudadela del amanecer"><br><sub><b>Prólogo</b> · la ciudadela del amanecer</sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/carrera.jpg" alt="Carrera procedural"><br><sub><b>Carrera</b> · tronco inclinado, rodilla alta y brazos a 90°, generada paso a paso</sub></td>
    <td><img src="docs/img/combate.jpg" alt="Combate contra un minijefe"><br><sub><b>Combate</b> · minijefe «El Agotamiento»</sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/bosque.jpg" alt="Bosque de los Susurros"><br><sub><b>Bosque de los Susurros</b> · helechos, menhires con glifos y haces de luz</sub></td>
    <td><img src="docs/img/espalda.jpg" alt="Esquirlas de oro y anillo de runas"><br><sub><b>Esquirlas de oro</b> · núcleo de luz, aura y anillo de runas</sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/valle.jpg" alt="El valle"><br><sub><b>El valle</b> · mundo abierto de unos 0,66 km²</sub></td>
    <td><img src="docs/img/montanas.jpg" alt="Las montañas"><br><sub><b>Las montañas</b> · terreno 3D con nieve, lagos y ruinas</sub></td>
  </tr>
</table>

## Jugar

| Dónde | Cómo |
|---|---|
| **Navegador** (iPad, iPhone, PC, Mac, Android) | [lustrous-brigadeiros-4b168c.netlify.app](https://lustrous-brigadeiros-4b168c.netlify.app/) |
| **Modo online** | Desde el menú → **MODO ONLINE** → crea o únete a una sala → **JUGAR JUNTOS**. Usa el servidor de salas de este repositorio, publicado en Render. |
| **En tu computadora** | Mira [Ejecutarlo en tu computadora](#ejecutarlo-en-tu-computadora). |

> En Render (plan gratuito) el servidor se duerme si nadie juega. La primera conexión online del día puede tardar hasta un minuto.

## Novedades de la 3.18.0 · Evolución 4A

- **Arranque más ligero:**
  - Solo se cargan al principio los 2 entornos de luz necesarios. El código va minificado y cada archivo lleva su versión en la dirección, así el navegador puede guardarlo en caché un año.
  - Medido en 3 cargas en frío: de 48 a 40 descargas y de 22,3 a 15,7 MB (−30 %).
- **Calidad inicial según tu tarjeta gráfica, memoria y núcleos.** En automático sube de nivel si va sobrado.
- **Desenfoque de movimiento** opcional al girar la cámara (Ajustes → NO / SUAVE / FUERTE).
- **La lluvia moja el Valle:** suelo oscuro y brillante, y charcos con ondas que reflejan el cielo y se secan poco a poco.
- **Sonido situado:** los enemigos suenan a la izquierda o a la derecha según dónde estén, y más bajo cuanto más lejos.
- **Música de combate también en los capítulos**, y más intensa contra un jefe herido.
- **La voz se ve:** el visor o el casco de quien habla se ilumina al ritmo de la frase, y los enemigos parpadean de forma natural.
- **Sin tirones al caminar por el Valle:** el terreno de detalle se calcula en un hilo aparte. En un recorrido de prueba, el hilo principal pasó de 579 ms a 15 ms de trabajo de terreno, con la misma malla exacta.
- **Lista para Netlify:** cabeceras de seguridad y caché, página 404 y `netlify.toml` (mira [Publicar en Netlify](#publicar-en-netlify)).

## Novedades de la 3.17.0 · Combate AAA

- **Combate más responsivo:** los golpes y esquivas pulsados durante otro golpe ya no se pierden y la esquiva cancela el golpe que aún no ha impactado. El golpe te acerca al enemigo que tienes delante y tiene 3 variaciones.
- **Reacciones y equilibrio:** los enemigos reaccionan según el impacto (ligera, pesada o derribo). Si recibes tres golpes seguidos te tambaleas, y rodando te recuperas.
- **Cinemáticas de combate sin parar la partida:** remates con 4 planos de cámara que no se repiten, presentación de élites y animación de victoria. En línea solo se mueve tu cámara.
- **Gestos (Y):** rueda con 12 gestos animados y 2 de equipo, algunos desbloqueables, sincronizados en línea.
- **Online más ligero:** el servidor ya no devuelve a cada jugador su propia presencia y solo se envía lo que cambia.
  - En las pruebas, la descarga del anfitrión bajó de 30,6 a 1,6 KB/s.
  - La interpolación adaptativa elimina los tirones con conexiones irregulares.
- **Rendimiento:** en calidad alta hay un 44 % menos de llamadas de dibujo, y el escalado automático reduce detalle antes que resolución. Con F8 se ve el panel de rendimiento y con F9 se descarga el informe.

## Novedades de la 3.16.0 · Combate en equipo

- **Combos de equipo con cinemática:** al pelear juntos se llena la barra de **SINCRONÍA**. Con ella llena, uno lanza el combo y los demás se unen en 3 s:
  - **Dúo «Doble Engranaje»**, con un engranaje de oro gigante.
  - **Trío o cuarteto «Gran Circuito»**, con rayos, una runa y un pilar de luz.
- **Ataque coordinado** (+25 %), **remate en equipo**, **formación** (−10 % de daño) y reparto de enemigos.
- **VOLVER AL VALLE CON EL GRUPO:** el anfitrión puede sacar a todos de un capítulo.

## Novedades de la 3.15.0 · JUGAR JUNTOS

- **Toda la historia en grupo online.** En MODO ONLINE → JUGAR JUNTOS, el anfitrión elige la partida y la dificultad, los demás pulsan LISTO y todos entran a la vez.
- **Avanzáis juntos:** portales, capítulos, pantalla de capítulo completado y vuelta al valle. Las cinemáticas las ve cada uno a su ritmo y el juego espera a todos.
- **Los mismos enemigos dentro y fuera de los capítulos**, con reanimación en cualquier sitio.
- **Misiones secundarias y santuarios en grupo**, y cada uno cobra su recompensa.
- **PARTIDAS ONLINE:** un apartado nuevo para las partidas de grupo, que no toca tu partida en solitario.

En la 3.14.0 llegaron el inicio y las cargas sin tirones, y el perfil para iPad y iPhone rumbo a 60 fps.

El historial completo está en [juego/CAMBIOS.md](juego/CAMBIOS.md).

## Qué tiene

**Mundo y historia**
- **Mundo abierto** de unos 0,66 km², con montañas, lagos, bosques y ruinas. El terreno es 3D, tiene físicas y un ciclo de día y noche.
- **20 capítulos** con misiones, santuarios, jefes y cinemáticas.
- **Cinemáticas interactivas:** pulsaciones a tiempo con cámara lenta, decisiones con consecuencias y escenas en las que caminas mientras hablas.
- **Bosque de los Susurros:** haces de luz volumétricos, helechos y menhires con glifos de circuito que se encienden.

**Protagonista y animación**
- **El Guardián de la Senda:** cuerpo atlético y fibroso, generado por el juego, con la ropa encima y moviéndose con él. El casco tiene forma de cabeza humana y lleva una máscara oscura con el engranaje dorado en la frente.
- **Caminar y correr propios:** cada paso se genera en tiempo real. Al caminar el porte es erguido y la zancada larga. Al correr, el tronco se inclina, hay una fase de vuelo y los brazos bombean. Los pies quedan fijos en el suelo mientras pisan, sin flotar ni patinar.
- **Efectos en la espalda:** esquirlas de oro con núcleo de luz, anillo de runas, chispas y arcos eléctricos que crecen con la furia y el Golpe Maestro.

**Combate y progreso**
- Combo de espada, ataque pesado, carga giratoria, escudo, hacha arrojadiza y Golpe Maestro.
- 13 skins, armas, mejoras, tienda, casillero y logros.

**Multijugador**
- **Cooperativo local:** teclado, mando, mando + mando o teclado + teclado. Admite mandos de Xbox, PlayStation, Switch y genéricos, con asistente de calibración.
- **JUGAR JUNTOS (online):** toda la historia en grupo, de hasta 4 jugadores. Misma dificultad, inicio a la vez, capítulos, misiones y santuarios compartidos, y los mismos enemigos en el valle y en los capítulos. Si el anfitrión se va, otro toma el relevo.
- **PARTIDAS ONLINE:** hasta 5 partidas de grupo guardadas aparte de la partida en solitario.
- **Combate en equipo:** ataque coordinado, remate en equipo, formación, la barra de SINCRONÍA y combos de dúo y cuarteto con cinemática.
- **Online libre:** salas privadas con código y sala pública, cooperativo por capítulos y una **arena PvP** de todos contra todos.

**Rendimiento**
- **Escalado inteligente:** resolución dinámica con filtro de nitidez para mantener la fluidez.
- **Perfil Apple:** en iPad y iPhone usa menos luces, texturas más ligeras, sombras alternas y un terreno simplificado. Si el equipo se calienta o está en bajo consumo, fija 30 fps estables.
- **Calidad gráfica** Automática, Baja, Media, Alta o Ultra, en **Configuración**.

**Firma de la creadora**
- Cada versión lleva una firma ECDSA P-256 y el juego comprueba su integridad al iniciar.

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
| Combo de equipo (online, con la SINCRONÍA llena) | B | LT + RT |

- **Mando:** los botones se cambian en **Pausa → Mando y cooperativo**.
- **Pantalla táctil:** si tocas la pantalla sin teclado ni mando, el juego ofrece controles táctiles: joystick a la izquierda, botones a la derecha y arrastre para la cámara. Se cambian en **Configuración → Controles táctiles**.
- **Cinemáticas:** ENTER, Ⓐ o tocar la pantalla avanzan. Para saltar una escena, mantén ESC, Ⓑ o SALTAR.

## Ejecutarlo en tu computadora

El juego son archivos estáticos dentro de [`juego/`](juego/), pero necesita un servidor web. Si abres `index.html` con doble clic, no carga.

**Opción A · solo el juego (con Python)**
```bash
cd juego
python3 -m http.server 8080
# abre http://localhost:8080
```

**Opción B · juego y modo online (Node.js 18 o más nuevo)**
```bash
cd juego/server
npm install
npm start
# abre http://localhost:8080 en dos navegadores distintos → MODO ONLINE
```

En Windows o Mac también puedes hacer doble clic en `juego/INICIAR_WINDOWS.bat` o `juego/INICIAR_MAC.command`, después de hacer `npm install` en `juego/server` una vez.

## Estructura del repositorio

```
├─ juego/                 el juego completo
│  ├─ index.html          página de entrada
│  ├─ game.js             el juego compilado (se genera con build.sh)
│  ├─ build.sh            une los módulos de src/ en game.js
│  ├─ src/                código fuente por módulos
│  │  ├─ logic_a.js       núcleo: jugador, enemigos, daño, guardado, perfil Apple
│  │  ├─ r3_*.js          motor 3D: render, escena, mundo, personajes
│  │  ├─ x_*.js           sistemas: terreno, bosque, cuerpo, pasos, combate,
│  │  │                   cooperativo, online, grupo (JUGAR JUNTOS), táctil, cinemáticas, firma…
│  │  └─ logic_b.js       menús, interfaz y bucle principal
│  ├─ lib/                Three.js r187
│  ├─ assets/             texturas, modelos, cielos HDR, efectos y manifiesto de firma
│  ├─ server/             servidor de salas para jugar online en tu computadora
│  ├─ desktop/            versión de escritorio (Electron) e icono
│  ├─ CAMBIOS.md          historial de versiones
│  └─ CREDITS.txt         atribuciones de recursos de terceros
├─ docs/img/              logo, banner y capturas del README
├─ server.js              servidor de salas que usa Render
├─ package.json           dependencias del servidor (ws)
├─ render.yaml            configuración del despliegue en Render
└─ index.html             página informativa del servidor
```

> Los archivos de la raíz (`server.js`, `package.json`, `package-lock.json` y `render.yaml`) son los que usa Render para el servidor online. No los muevas de sitio, porque Render dejaría de encontrarlos.

## Desarrollo

1. Edita los archivos de `juego/src/`. No edites `game.js` a mano, porque se sobrescribe.
2. Ejecuta `./build.sh` dentro de `juego/`, que regenera `game.js` y comprueba la sintaxis.
3. Recarga el navegador.

El orden de los módulos importa, y `build.sh` ya lo respeta.

Para probar el perfil de iPad o iPhone en una computadora, añade `?apple=tablet` o `?apple=phone` a la dirección. Con `?apple=0` se desactiva.

## Publicar en Netlify

**Opción A · arrastrar y soltar (sin cuenta de GitHub):**
1. Descarga `senda_netlify_3.18.0.zip` y descomprímelo.
2. En Netlify, abre tu sitio → **Deploys**.
3. Arrastra la carpeta descomprimida a la zona «Drag and drop». Trae `index.html`, `_headers` y `404.html`: no hay que configurar nada.

**Opción B · conectar este repositorio:**
1. En Netlify, elige **Add new site → Import an existing project → GitHub** y este repositorio.
2. Netlify lee `netlify.toml` de la raíz: carpeta base `juego`, orden `bash netlify_dist.sh` y carpeta publicada `dist`. No hace falta cambiar nada.
3. Cada `git push` a `main` publica la versión nueva.

**Notas:**
- `game.js` ya va compilado, minificado y firmado en el repositorio. Netlify no lo vuelve a compilar, así la firma sigue siendo válida.
- `_headers` da caché de un año a los archivos con versión (`?v=…`). `index.html` y el manifiesto de firma se revisan en cada visita.
- El modo online usa el servidor de Render. Pon la dirección de Netlify en su variable `ORIGINS`.

## Servidor online (Render)

El servicio `senda-salas` se despliega solo desde la rama `main` con [`render.yaml`](render.yaml):

| Ajuste | Valor |
|---|---|
| Build | `npm install` |
| Arranque | `node server.js` |
| Comprobación | `/healthz` |
| `ORIGINS` | la dirección del juego en Netlify (solo esa web puede abrir salas) |

Si publicas el juego en otra dirección, cambia `ORIGINS` en Render (**Environment**) o en `render.yaml`.

El servidor no guarda partidas, cuentas ni datos personales: solo reenvía, dentro de cada sala, la posición y el estado de cada jugador.

Desde la 3.17.0 el servidor no devuelve a cada jugador su propia presencia. Además, a los clientes que lo piden en el saludo inicial les reenvía solo los cambios (mensajes `pp`). Los clientes antiguos siguen recibiendo el estado completo.

## Firma e integridad

`juego/assets/firma_manifest.json` guarda el SHA-256 de cada archivo y la firma de la creadora. Al iniciar, el juego recalcula los hashes y verifica la firma. Si cambias `game.js` o cualquier recurso, la versión aparece como **pendiente de firma** hasta que la creadora la vuelva a firmar desde **Firma del creador**.

El repositorio no contiene ninguna clave privada ni contraseña: la clave se calcula al momento a partir de las credenciales de la creadora y nunca se guarda.

## Tecnología

JavaScript (ES2020) · HTML5 · CSS · Three.js r187 (WebGL 2) · Web Audio · Gamepad API · WebCrypto · WebSocket · Node.js (servidor) · Electron (escritorio).

## Créditos

- [three.js](https://threejs.org) — MIT
- Cielos HDRI de [Poly Haven](https://polyhaven.com) — CC0
- Modelos Soldier, RobotExpressive, Parrot y Stork, de los ejemplos de three.js — CC0 / CC BY
- Texturas y modelo de espada de [BabylonJS Assets](https://github.com/BabylonJS/Assets) — CC BY 4.0

Las atribuciones completas están en [juego/CREDITS.txt](juego/CREDITS.txt).

## Licencia

© 2026 David Villacres. Todos los derechos reservados.

El código y el diseño del juego son propietarios. Los recursos de terceros conservan sus propias licencias (ver [Créditos](#créditos) y [LICENSE.md](LICENSE.md)).

<p align="center"><img src="docs/img/logo.png" alt="Logo" width="96"></p>
