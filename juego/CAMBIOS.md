# La Senda del Ingeniero · Cambios

## 3.18.0 · Evolución visual y técnica (4A)
- **Carga más ligera:**
  - Al arrancar solo se cargan los 2 entornos de luz (HDR) que necesita el comienzo. Los otros 5 se descargan después, en segundo plano, o cuando un nivel los pide.
  - El código va minificado.
  - Cada archivo lleva la versión en la dirección (`?v=3.18.0`). El navegador puede guardarlo un año y, al publicar una versión nueva, lo descarga otra vez.
  - La comprobación de integridad ya no vuelve a descargar el juego entero: pregunta si cambió.
- **Calidad inicial según tu equipo:**
  - El juego reconoce la tarjeta gráfica (NVIDIA RTX/GTX, AMD, Intel, Apple, Adreno, Mali…), la memoria y los núcleos, y elige BAJA, MEDIA, ALTA o ULTRA.
  - En automático sube un nivel si va sobrado y nunca vuelve a un nivel que ya fue demasiado.
- **Desenfoque de movimiento** (Ajustes → NO / SUAVE / FUERTE; viene apagado):
  - Difumina al girar la cámara rápido. El personaje queda nítido.
  - No actúa en cortes de plano ni al volver de una pausa, y no gasta nada con la cámara quieta. Necesita calidad Media o superior.
- **Lluvia que moja el Valle:**
  - Al llover, el suelo se oscurece y brilla: la tierra, la roca y el empedrado más que la hierba.
  - Aparecen charcos que reflejan el cielo, con ondas de gotas mientras llueve.
  - El suelo se empapa en segundos y tarda casi un minuto en secarse.
- **Sonido situado:** los golpes, derrotas, disparos, rugidos e invocaciones de los enemigos suenan a la izquierda o a la derecha según dónde estén, y más bajo cuanto más lejos.
- **Música que reacciona al combate también en los capítulos:**
  - Con enemigos cerca entran bombo, caja, bajo y cuerdas.
  - Contra un jefe la intensidad sube más cuanto más herido está.
  - Al terminar la pelea vuelve la calma.
- **La voz se ve:**
  - Quien habla en una escena ilumina su visor (o el engranaje del casco del Guardián) al ritmo de la frase.
  - Los visores que brillan parpadean cada pocos segundos.
  - Los enemigos parpadean de forma natural y mueven la mandíbula con lo que dicen.
- **Sin tirones al caminar por el Valle:** el terreno de detalle se calcula en un hilo aparte (Web Worker), con la misma malla exacta. Si el navegador no lo permite, se hace como antes.
- **Netlify:** cabeceras de seguridad y caché (`_headers`), página 404 propia y `netlify.toml` para publicar el repositorio directamente.
- **Medido** (mediana de 3 cargas en frío por versión, en el mismo equipo de pruebas sin tarjeta gráfica):
  - Descargas al estar listo: de 48 a 40.
  - Datos: de 22,3 a 15,7 MB (−30 %).
  - Memoria JS en el capítulo 1: de 136 a 123 MB.
  - Tiempo hasta el título: de 34,3 a 28,6 s. Este dato es muy irregular en ese equipo (10–36 s).
  - El coste por cuadro no cambió de forma apreciable (4,3 y 5,1 ms, dentro del margen de ruido).

## 3.17.0 · Combate AAA, online más ligero y rendimiento medido
- **Combate más responsivo:**
  - Un golpe pulsado durante otro golpe o durante la pausa de impacto ya no se pierde: espera 0,2 s (la esquiva, 0,15 s).
  - La esquiva cancela el golpe que aún no ha impactado.
  - **Acercamiento al objetivo:** si hay un enemigo a menos de 78 px delante, el golpe te acerca (46 px como máximo) y te orienta hacia él.
  - 3 variaciones de golpe (horizontal, ascendente y descendente) que no se repiten seguidas.
- **Reacciones según el impacto:** ligera, pesada y derribo. Con el derribo el enemigo cae, queda tendido, se levanta y mientras tanto no ataca. El aturdimiento sigue igual.
- **Equilibrio:** tres golpes seguidos te hacen tambalear 0,5 s. Rodar te recupera antes.
- **Cinemáticas de combate** (la partida no se detiene):
  - Remates con 4 planos de cámara. Nunca se repite el último.
  - **Presentación de élites:** la primera vez que una élite se acerca hay rugido, banner y un plano de cámara.
  - Animación de victoria al vencer a un jefe.
  - En línea solo se mueve tu cámara y no hay cámara lenta para nadie.
- **Gestos (tecla Y):**
  - Rueda con 12 gestos animados y 2 de equipo. 4 se desbloquean jugando.
  - Los gestos se ven en línea. Se cancelan al moverte, atacar o recibir daño, y no se pueden usar en pleno combate.
  - En los gestos de equipo se unen solos los compañeros cercanos que estén libres.
  - La rueda se abre con «Saludar» elegido: pulsa Y y luego J para enviar el «¡Hola!» de siempre.
- **Reposo:** tras 6 s quieto, el héroe mira alrededor, se estira o revisa la espada.
- **Cooperativo local:**
  - El teletransporte a 290 px se sustituye por una correa elástica entre los jugadores.
  - El jugador 2 reaparece junto al 1 y los dos ya no se pisan.
  - El zoom de cámara es suave y hay un límite de partículas para dos jugadores.
- **Online más ligero y suave** (medido en pruebas con 2 jugadores y 20 enemigos):
  - El servidor ya no te devuelve tu propia presencia y solo se envía lo que cambia.
    - Anfitrión: descarga de 30,6 a 1,6 KB/s y subida de 23,2 a 15,5 KB/s.
    - Solo en una sala: subida de 23,0 a 0,24 KB/s.
  - La frecuencia de envío depende de quién te ve: 12 Hz con compañeros en tu zona, 4 Hz si están en otra zona y 1 Hz si estás solo.
  - **Interpolación con búfer adaptativo:** con una conexión irregular (0-60 ms), los tirones de compañeros y enemigos bajan del 13 % al 0 %. A cambio, se ven entre 60 y 90 ms más atrás.
  - Los jugadores con la versión anterior siguen pudiendo jugar con los nuevos.
- **Rendimiento:**
  - La oclusión ambiental reutiliza la profundidad de la escena: en calidad alta hay un 44 % menos de llamadas de dibujo y un 50 % menos de triángulos.
  - **Escalado automático:** antes de bajar la resolución, el juego reduce partículas y efectos lejanos, actualiza las sombras en fotogramas alternos y anima a la mitad a los personajes lejanos.
- **Panel de rendimiento (F8) e informe (F9):**
  - El panel muestra FPS medio y mínimo (1 %), tiempo de lógica y de dibujo, llamadas, triángulos, memoria, red, ida y vuelta, jitter y llegada de los compañeros.
  - F9 descarga el informe en JSON.

## 3.16.0 · Combate en equipo y combos de dúo y cuarteto
- **VOLVER AL VALLE CON EL GRUPO:** en la pausa, dentro de un capítulo, el anfitrión puede llevar a todo el grupo de vuelta al valle. Todos reciben un aviso de 5 s y el capítulo queda sin completar.
- **Pelear juntos rinde más** (capítulos en cooperativo y valle en grupo):
  - **Ataque coordinado:** golpear al mismo enemigo que un compañero, en menos de 2 s, hace +25 % de daño y sube el contador **COMBO DE GRUPO ×N**.
  - **Remate en equipo:** si un compañero aturde a un enemigo, cualquiera puede rematarlo con el ataque pesado, también los invitados.
  - **Formación:** con un compañero cerca recibes un 10 % menos de daño y recuperas energía un 30 % más rápido.
  - **Reparto:** los enemigos se reparten entre los jugadores en vez de ir todos a por uno.
  - El daño de los invitados ya no recibe dos veces la bendición «El Valor».
- **SINCRONÍA y COMBOS DE EQUIPO:**
  - La barra de SINCRONÍA se llena con golpes coordinados, remates en equipo y reanimaciones.
  - Con la barra llena, uno lanza el combo (B, LT+RT o el botón táctil EQUIPO) y los demás tienen 3 s para unirse.
  - **Dúo «Doble Engranaje»:** los dos héroes se cruzan en X y un engranaje de oro gigante cae y estalla.
  - **Trío o cuarteto «Gran Circuito»:** los héroes forman un círculo unido por rayos, se enciende una runa gigante y sube un pilar de luz.
  - La cinemática dura unos 4 s y la ven todos los jugadores de la zona. Daña y aturde a todos los enemigos cercanos y a los jefes les quita un porcentaje de su vida.

## 3.15.0 · JUGAR JUNTOS: toda la historia en grupo online
- Botón nuevo **JUGAR JUNTOS** en MODO ONLINE:
  - El anfitrión crea el grupo y elige la partida (nueva, una de sus PARTIDAS ONLINE o una copia de su partida en solitario) y la dificultad.
  - Los demás pulsan **LISTO** y, tras una cuenta 3-2-1, todos entran a la vez con la misma dificultad.
- **Una sola historia para el grupo:**
  - Si alguien entra a un portal, todos reciben un aviso de 5 s y entran juntos al capítulo.
  - Si alguien cruza la puerta, todos pasan a la pantalla de capítulo completado.
  - CONTINUAR espera a que todos lo pulsen y el grupo vuelve junto al valle, donde se revela el siguiente portal.
- **Cinemáticas a tu ritmo:** cada uno ve las suyas. Al terminar, el juego espera a los demás («Esperando a…») durante 30 s como máximo. Las decisiones siguen siendo de cada jugador.
- **Mismos enemigos también en el valle:**
  - El anfitrión mueve a todos los enemigos, que aparecen alrededor de cada jugador.
  - Los golpes de todos cuentan y cada derrota suma para el grupo.
  - Puedes caer y que te reanimen en cualquier sitio. Si cae todo el grupo, reaparece junto en la aldea o repite el capítulo.
- **Misiones secundarias y santuarios en grupo:**
  - Si cualquiera acepta una misión, se activa para todos.
  - Las páginas que recoge cualquiera, los cofres, las entregas y las derrotas de caza cuentan para todos.
  - Cada jugador cobra su recompensa una sola vez.
  - Los santuarios superados quedan superados para todos.
- **PARTIDAS ONLINE:** un apartado nuevo, solo para el modo online, con hasta 5 partidas de grupo.
  - Cada jugador guarda su copia y cualquiera puede continuarla después como anfitrión.
  - La partida en solitario nunca se toca.
- Se puede **unir alguien tarde** (aparece donde está el anfitrión y con la historia del grupo). Si el anfitrión se desconecta, otro jugador toma el relevo y la partida sigue.
- El servidor de salas no cambia. El modo online anterior y la arena PvP funcionan igual.

## 3.14.0 · Inicio y cargas sin tirones, más fluidez en iPad y iPhone
- Sin tirones al empezar:
  - Los efectos se compilaban con una variante que el juego no usaba (la de pantalla y no la del búfer de post-proceso), así que el primer fotograma de cada capítulo los volvía a compilar todos y se congelaba.
  - Ahora se compila la variante correcta y se dibuja un fotograma de prueba invisible con sombras, cielo y post-proceso.
  - En la prueba, el primer fotograma de la partida pasó de 66 compilaciones nuevas a 0.
- Pantalla de carga nueva: emblema girando, barra con brillo y fases («Compilando efectos y materiales…»).
  - Las animaciones son de CSS y las mueve el navegador por su cuenta, así que siguen fluidas aunque el juego esté cargando.
  - Al terminar se funde en vez de cortarse de golpe.
- Al empezar partida, cargar o pasar de capítulo aparece una cortina animada mientras se monta el mundo; después se funde y entra la escena ya lista. Dentro del juego, los cambios de nivel hacen un fundido desde negro.
- La iluminación HDRI se decodifica cientos de veces más rápido (tabla por exponente) y las texturas se suben a la GPU durante la carga.
- La intro de la red neuronal es más ligera:
  - El fondo lo pinta el navegador en vez de rellenar millones de píxeles por fotograma.
  - Los dígitos que caen son imágenes en lugar de texto.
- Los textos que se repiten en el interfaz se dibujan una vez y se copian (escribir letras es de lo más caro en iOS).
- iPad y iPhone, rumbo a 60 fps:
  - Una sola luz dinámica en el iPhone y dos en el iPad.
  - Terreno con la mitad de lecturas de textura.
  - El escalado inteligente reacciona antes. En el iPhone puede bajar hasta el 50 %.

## 3.13.0 · Rendimiento en iPad y iPhone
- El juego reconoce iPad y iPhone y usa un perfil ligero pensado para sus GPU. Va dirigido a los iPad de 9.ª, 10.ª y 11.ª generación y a los iPhone.
- Resolución interna más baja: en el iPad dibuja un 35 % menos de píxeles y en el iPhone un 48 % menos. Un filtro de nitidez reescala la imagen a la pantalla y el escalado inteligente la sube o la baja según cómo vaya.
- Mucho menos trabajo por fotograma:
  - Un 60 % menos de triángulos y un 30 % menos de llamadas de dibujo.
  - Las sombras se redibujan en fotogramas alternos y usan un mapa de 1024.
  - Hay 3 luces dinámicas en el iPad y 2 en el iPhone, en vez de 6.
  - Los materiales no usan barniz ni terciopelo, que cuestan dos reflejos extra por píxel.
  - El brillo se calcula a la mitad de resolución.
  - Sin oclusión ambiental, desenfoque de cine ni suavizado SMAA. El iPad conserva los rayos de sol, con menos muestras.
- Mallas y texturas más ligeras: rocas con menos polígonos, cabeza y cuerpo del protagonista con menos vértices, texturas reducidas (1024 en el iPad, 512 en el iPhone) y menos hierba.
- Si el equipo no llega ni con lo mínimo, por ser antiguo o por calentarse, el juego fija 30 fps estables en vez de ir a saltos.
- En modo de bajo consumo, el iPhone o el iPad limitan el juego a 30 fps. El juego lo detecta y ya no baja la calidad sin motivo.
- Si iOS le quita los gráficos a la pestaña al volver de otra app, el juego se recarga solo en vez de quedarse en negro.
- En computadoras y Android no cambia nada.

## 3.12.0 · Caminar y correr propios, cuerpo atlético y efectos nuevos
- Caminar y correr ya no usan las animaciones del modelo: el juego genera cada paso.
  - Caminar: porte erguido y firme, pecho abierto, hombros bajos y zancada larga y medida (talón, planta, punta). Los brazos van algo separados, con un balanceo contenido, y la cadera y los hombros giran en sentidos opuestos.
  - Correr: tronco inclinado, rodilla alta, talón hacia el glúteo, la pierna de atrás empuja estirada, hay una fase de vuelo y los brazos bombean a unos 90°.
  - Rodillas, pies y codos siempre miran al frente: nada sale torcido.
  - La cadera se apoya en el pie que pisa y ese pie queda fijo en el suelo hasta que despega: no flota ni patina.
  - Vale para todos los personajes y para los compañeros online. Ataques, escudo, cooperativo y PvP siguen igual.
- El protagonista tiene un cuerpo nuevo, atlético y fibroso:
  - Hombros anchos y cintura estrecha.
  - Pectorales, dorsales, abdomen, glúteos, deltoides, bíceps, cuádriceps y gemelos.
  - Piernas largas, manos con dedos y botas.
  - La ropa de la hoja va sobre el cuerpo y se mueve con él: túnica negra con solapas doradas y banda blanca cruzada, mangas perla con puños dorados, pantalón negro y botas con ribete de oro.
  - Cinturón dorado con hebilla y gema.
- Cabeza más proporcionada y rostro con mejores facciones: mandíbula, mentón, cejas, pómulos, nariz y labios más definidos.
- Efectos nuevos en la espalda:
  - Esquirlas de oro dentadas con un núcleo de luz y un aura suave, en lugar de los rayos planos.
  - Anillo de runas que gira.
  - Chispas que suben.
  - Pequeños arcos eléctricos entre las esquirlas, que se intensifican con la furia y el golpe maestro.

## 3.11.1 · Rostro humano para el protagonista
- El casco del Guardián de la Senda ya no es una esfera: tiene forma de cabeza humana, con frente, cejas, nariz, pómulos, labios, mentón y mandíbula.
- El rostro es una máscara oscura y brillante, con ribete dorado y el engranaje dorado luminoso en la frente, como en la hoja del personaje. El engranaje late más con la furia y el golpe maestro.
- La cabeza original del modelo queda oculta dentro del casco.

## 3.11.0 · Nuevo protagonista y nueva forma de caminar y correr
- Nuevo protagonista, el Guardián de la Senda. Viene equipado desde el inicio y también está en la tienda de aspectos.
  - Casco blanco perlado con el emblema del engranaje dorado brillando en el visor.
  - Túnica negra con banda blanca cruzada, cinturón dorado y faldones partidos que ondean al moverse.
  - Fragmentos de energía dorada con un anillo en la espalda: brillan más con la furia y el golpe maestro.
  - Suelas y tobilleras doradas que dejan chispas al correr.
- Caminar nuevo (según el vídeo): porte erguido, pecho abierto, brazos algo separados con balanceo moderado y pasos sobre una línea.
- Correr nuevo (según el vídeo): tronco inclinado hacia delante, zancada larga con la pierna de atrás estirada y brazos largos en arco amplio.
- Los compañeros online también caminan y corren así. Los pasos solo suenan para tu personaje.
- Combate, cooperativo y PvP sin cambios: al atacar, cubrirte o cargar, los brazos hacen lo de siempre.

## 3.10.0 · Cooperativo online de verdad y arena PvP
- Capítulos en cooperativo: los jugadores de una sala que están en el mismo capítulo pelean contra los mismos enemigos.
  - Quien llegó primero es el anfitrión. Simula los enemigos, sus proyectiles, los objetos del capítulo y la puerta.
  - Los golpes de los demás se le envían y él los aplica. Si se va, otro toma el relevo sin perder el estado.
  - Los objetos del capítulo son compartidos: cuando alguien recoge uno, cuenta para todos.
  - La puerta se abre para todos. Al vencer al jefe, el capítulo termina para todo el grupo.
  - Cada jugador se lleva el capítulo completo y su oro.
- Caídas en cooperativo: quedas en el suelo 20 s. Un compañero cerca te reanima manteniendo ENTER, Ⓐ o ACCIÓN. Si nadie llega, reapareces al inicio del capítulo con media vida.
- MODO ONLINE tiene un botón nuevo, IR AL CAPÍTULO DE…, para unirte al capítulo en el que está un compañero.
- Arena PvP, aparte de tu partida: todos contra todos, 3 vidas, por rondas. Gana quien queda en pie y luego empieza otra ronda.
  - Funcionan todos los golpes, poderes y proyectiles.
  - Quien recibe el golpe lo resuelve con su escudo, su parada perfecta y su voltereta.
- No hace falta cambiar nada en el servidor de salas: todo viaja como presencia.

## 3.9.1 · Online en la web publicada
- El juego publicado en Netlify se conecta solo al servidor de salas de Render (wss://senda-salas.onrender.com/ws).
- En tu computadora, en tu red local y en la versión de escritorio sigue usando el servidor que va con el juego. Con ?srv= se puede elegir otro.
- El servidor solo acepta conexiones desde la web del juego (variable ORIGINS).

## 3.9.0 · Versión final: cinemáticas interactivas, controles táctiles y escalado inteligente
- Cinemáticas interactivas, con cámara lenta y avisos del botón según uses teclado, mando o pantalla:
  - Parada del jefe: en la presentación de cada jefe, pulsa ESCUDO a tiempo. Si aciertas, el jefe queda aturdido y ganas furia; si fallas, pierdes medio corazón.
  - Bendición del capítulo: al empezar un capítulo por primera vez, tu yo del futuro te deja elegir entre Valor (+20 % de daño), Calma (energía un 35 % más rápida) o Curiosidad (+50 % de oro).
  - Bosque de los Susurros: pulsa ATACAR muchas veces para sacudirte las dudas.
  - Altos del Esfuerzo: RODAR a tiempo para esquivar una roca.
  - Llanos de las Ideas: mantén ACCIÓN para atrapar una idea antes de que se escape.
  - Confín del Mañana: eliges qué quieres construir y el epílogo lo recuerda.
  - Caminar y hablar: después del primer capítulo, tu yo del futuro camina contigo por el valle mientras tú controlas al héroe.
- Fallar nunca te hace perder la partida: solo cambia lo que pasa después.
- Para saltar una escena hay que mantener pulsado ESC, Ⓑ o SALTAR, así no se salta sin querer. Hay avance automático de diálogos opcional y, en pantalla táctil, se avanza tocando.
- Controles táctiles opcionales:
  - Solo aparecen si los aceptas: el juego pregunta una vez cuando tocas la pantalla sin teclado ni mando en uso.
  - Se ocultan solos al conectar un mando o pulsar una tecla.
  - Joystick a la izquierda, botones a la derecha y arrastre para girar la cámara.
- Escalado inteligente: la escena se dibuja a una resolución interna y se reescala con un filtro de nitidez adaptativo.
  - Cambia solo en escalones fijos y espera entre cambios; los tirones sueltos no cuentan.
  - En Configuración: INTELIGENTE, NATIVO (100 %) o RENDIMIENTO (75 %).
- Online más ligero:
  - Los avatares de los compañeros se preparan al entrar en la sala, para que no haya tirón cuando alguien llega.
  - Se evitan trabajos repetidos en cada fotograma.
  - Si tienes dos ventanas del juego abiertas en la misma computadora, la que no usas se dibuja a 30 fps para dejar la tarjeta gráfica libre.

## 3.8.1 · Firma con usuario y contraseña
- FIRMA DEL CREADOR → ENTRAR CON USUARIO Y CONTRASEÑA: funciona en cualquier dispositivo.
- La clave de firma se calcula al momento a partir del usuario y la contraseña (PBKDF2-SHA256, 600 000 vueltas). Ni la contraseña ni la clave privada se guardan en ningún sitio; el juego solo contiene la clave pública.
- Se acepta también la clave del dispositivo usada en la 2.5.3.

## 3.8.0 · Nueva animación de correr
- Ciclo de carrera nuevo por fases, como una hoja de referencia de animación: apoyo bajo la cadera, empuje con la pierna estirada atrás, talón al glúteo, rodilla alta y la pierna que se estira para volver a apoyar.
- Brazos opuestos a las piernas con el codo a unos 90°: el puño sube a la altura de la cara al ir delante.
- Tronco inclinado hacia delante, cadera que gira con la pierna que avanza y hombros que la contrarrestan.
- El pie de apoyo toca el suelo y hay una fase de vuelo entre pasos.
- Se mezcla suavemente al pasar de caminar a correr, y cede los brazos al atacar, cubrirse o desenvainar.

## 3.7.0 · Bosque cinematográfico y nuevas heroínas
- Bosque de los Susurros rehecho:
  - Árboles milenarios con la copa alta, así que el sotobosque queda abierto.
  - Helechos, flores rojas y rocas con musgo.
  - Menhires con glifos de circuito que se encienden cuando te acercas.
- Haces de luz en tres capas con polvo dorado en suspensión, bruma verde y algo más de resplandor.
- En el bosque, la cámara baja y mira algo hacia arriba, bajo las copas.
- Los troncos, raíces y helechos que tapan a la protagonista se vuelven translúcidos.
- Tres skins nuevas y originales: Guardiana de Brasas, Exploradora del Bosque y Arquitecta de las Ruinas.
- La tienda muestra las 13 skins sin salirse de la pantalla.
- Se incluye el plugin «Senda Cinemática» para Unreal Engine 5: una Agent Skill de dirección cinematográfica.

## 3.6.0 · Online fuera de Claude (fase 1)
- Nueva capa de transporte: el modo online usa el room de Claude dentro de Claude y un servidor propio por WebSocket fuera de Claude, con la misma interfaz.
- Servidor de salas en Node.js (carpeta server): salas de hasta 4 jugadores, sala pública PLAZA, validación de tipo, tamaño, frecuencia y pertenencia, latidos y protocolo v1.
- Reconexión automática con espera creciente (1, 2, 4, 8 y 15 s). Tras un corte, el puesto se guarda 10 s y los demás no ven «salió/entró».
- Avisos en español: sala llena, código no válido, servidor caído, versión distinta y reconexión con cuenta atrás.
- Invitación con enlace: …#sala-CODIGO entra directo a esa sala.
- Textos actualizados: dentro de Claude se pide cuenta de Claude; fuera, no.
- Pendiente para la fase 2: enemigos, vida y daño compartidos.

## 3.5.0 · Modo online
- Nuevo MODO ONLINE en el menú principal y en la pausa: crea una sala privada con código, únete con un código, entra a la sala pública PLAZA o elige una de las salas abiertas.
- Se ven los compañeros de la sala en el mismo lugar del mundo, con su nombre, su vida, su aspecto y su arma. Caminan, corren, atacan, ruedan y saltan en tu pantalla.
- Si un compañero no está a la vista, una flecha en el borde indica hacia dónde está y a cuántos metros.
- Saludos rápidos (¡Hola!, ¡Por aquí!, ¡Ayuda!, ¡Bien hecho!, ¡Vamos!, ¡Gracias!) desde el panel o con la tecla Y.
- Cada jugador tiene sus propios enemigos; los golpes de un compañero cercano también dañan a los tuyos.
- Funciona con la capacidad «room» de Claude: solo viaja la presencia de cada jugador y no se guarda nada. Cada persona debe abrir el juego con su cuenta de Claude y estar invitada; quien entra por enlace público puede jugar, pero sin modo online.
- Modelos 3D guardados como texto (números) y texturas del personaje como JPEG aparte, para que Claude pueda revisarlos al compartir el juego públicamente. Las mallas y animaciones son idénticas.
- Firma: el juego reconoce solo la clave pública de la creadora; una firma hecha con otra clave aparece como no válida. Esta versión queda «pendiente de firma» hasta que la creadora la firme desde su iPad.

## 3.4.2 · Sin pausas por perder el foco
- Con un mando conectado, el juego nunca se pausa solo, aunque la página pierda el foco o parezca salir de la pestaña. Al volver, recupera el foco.
- Sin mando, si se pausó solo al salir de la pestaña, continúa solo al regresar.
- Nuevo botón PAUSA AUTO: SÍ/NO en Mando y cooperativo, para desactivar del todo la pausa automática.

## 3.4.1 · El mando ya no pone pausa al moverse
- Causa probable: en iPadOS el mando puede mover el foco del sistema fuera de la página, y el juego pausaba cada vez que la página perdía el foco.
- Ahora, si se está jugando con mando, perder el foco no pausa y el juego recupera el foco solo. Al salir de la pestaña o de la app sí se pausa.
- La pausa indica su causa en la esquina inferior: un botón del mando, la tecla P o Escape, o la pérdida de foco.
- Mando y cooperativo muestra en vivo qué botones y ejes del mando 1 se activan.

## 3.4.0 · Modos y tipos de mando siempre a la vista
- Mando y cooperativo muestra siempre los cuatro modos como botones independientes: Un jugador, Teclado + Mando, Mando + Mando y Teclado + Teclado.
- Tipo de mando elegible por separado para el jugador 1 y el jugador 2: Automático, Xbox Series/One, Xbox 360, PS5 DualSense, PS4 DualShock 4, Switch Pro o Genérico.
  - Cambia los nombres de los botones en pantalla (✕ ○ □ △ L1 R1 en PlayStation; Back/Start en Xbox 360; B A Y X ZL ZR en Switch).
  - Si el navegador no entrega el mando como estándar, aplica la disposición conocida de ese modelo.
  - Automático reconoce el modelo por su nombre.
- Nuevo modo Teclado + Teclado:
  - El jugador 1 usa WASD y sus teclas de siempre.
  - El jugador 2 usa las flechas y el bloque derecho (. - , Ñ y los números 5 a 0), o el teclado numérico si lo hay.
  - En este modo las flechas ya no mueven al jugador 1.
  - El panel muestra las teclas de los dos jugadores.

## 3.3.0 · Cooperativo con mandos de cualquier tipo
- Teclado + Mando funciona con cualquier mando que el navegador detecte, por USB-C o Bluetooth: Xbox, PlayStation, Switch Pro, 8BitDo y genéricos.
- Cada mando se traduce a una disposición estándar:
  - Los mandos estándar funcionan directamente.
  - Los demás usan una configuración automática que reconoce la cruceta de tipo "hat" y los gatillos analógicos.
- Nuevo asistente CONFIGURAR MANDO (en Mando y cooperativo):
  - Pide cada botón (con sus nombres en Xbox, PlayStation y Nintendo), la cruceta y los dos sticks.
  - Guarda un perfil por modelo de mando.
  - Se puede omitir un botón, guardar antes de terminar o cancelar.
- El panel muestra el nombre de cada mando conectado y si es estándar, configurado o sin configurar.
- Al conectar un mando no estándar sin configurar, aparece un aviso.
- RESTABLECER también borra la configuración del mando conectado.

## 3.2.0 · Red neuronal, locomoción nueva y golpes sin tirones

### Corrección: el héroe y los enemigos ya no se elevan al atacar
- Causa: varias poses cambiaban de golpe, sin transición.
  - Al empezar cada golpe se soltaba la guardia, y el cuerpo subía unos 6 cm en un fotograma.
  - El tercer golpe tenía un salto de 28 cm en 0,1 s.
  - El arma saltaba entre la guardia y la posición de carrera.
- Además, desde la 3.1.0 los enemigos se elevaban en casi cada golpe, sobre todo con armas pesadas.
- Solución:
  - La guardia, las piernas, el torso, los brazos y el arma se mezclan de forma continua.
  - El arma pasa de la espalda a la mano con una transición.
  - El tercer golpe ahora se agacha con el impacto en vez de saltar.
  - Solo el salto de ataque, los ataques pesados y los remates levantan enemigos.
- En la prueba con espada, lanza y martillo, ningún fotograma cambia de altura más de 6 cm, y los enemigos no se elevan con golpes normales.
- También se corrigió que las capas de animación se acumularan cuando la pose del clip no cambiaba entre fotogramas.

### Caminar y correr
- Walk y Run comparten una sola fase, así los pies nunca se cruzan al mezclar los dos clips.
- La cadencia y la zancada se ajustan a la velocidad real: al trotar, el pie apoyado patina un 80 % menos.
- IK de piernas:
  - Cada pie se apoya a la altura de su propio terreno.
  - En pendientes la cadera baja, el pie se inclina y la pierna que sube dobla la rodilla.
- Además:
  - Brazos que bombean al esprintar.
  - Cabeza estable.
  - Rebote de carrera sincronizado.
  - Frenada con polvo.
  - Pasitos al girar en el sitio.
  - Pisadas con sonido y polvo justo al apoyar el pie.
  - Respiración agitada después de esprintar.
- Con mando, la inclinación del stick decide si el héroe camina, trota o corre, y el movimiento es de 360°.

### Intro: red neuronal interactiva
- Reemplaza la intro neón. Una red de 6 capas gira en 3D: Colegio, Universidad, Código, Trabajo, Liderazgo y Tu camino.
- Interacción:
  - Al tocar una neurona, se activa y sus pulsos recorren las sinapsis.
  - Cada neurona suena en la escala de la música del menú.
  - Al arrastrar, la red gira.
  - Con mando o teclado: un cursor, Ⓐ o Enter para activar, y el stick derecho para girar.
- Cuando la señal llega a "Tu camino", la red aprende:
  - Una onda dorada recorre la red hacia atrás.
  - Las sinapsis cambian de grosor.
  - La curva de pérdida baja.
- Al llegar al 100 %, las neuronas forman el título y un destello da paso al menú.
- Si nadie toca nada, la red juega sola y la intro dura unos 15 s. Se salta con SALTAR, Esc o Ⓑ.

### Música
- El audio se prepara al cargar la página y suena en cuanto el navegador lo permite.
- Si el navegador lo bloquea hasta el primer gesto (Safari en iPad y Chrome lo hacen), aparece el aviso "Toca la pantalla para activar el sonido". El primer toque o tecla en cualquier parte lo activa.

## 3.1.0 · Valle ampliado, prólogo del castillo y animaciones de combate

### Mundo
- El valle mide 1.148 × 859 m (0,99 km² de mapa rectangular). El área alcanzable es de unos 0,74 km², y la caminable (pendiente < 50°), de unos 0,70 km².
- Cordilleras grandes que se abren en valles alrededor del camino, los portales y la aldea, y 62 lagos.
- El terreno, los árboles, las rocas y la hierba se cargan por zonas alrededor del jugador (64 m de terreno con tres niveles de detalle; 32 m de vegetación).
- Viaje rápido desde el mapa 3D (tecla T o botón VIAJAR). Se bloquea si hay enemigos a menos de 9 m.
- Marca de destino en el mapa 3D, que desaparece al llegar.

### Cinemática inicial
- Nuevo prólogo en tres planos:
  - Una órbita a la ciudadela al amanecer.
  - Una grúa que revela el valle.
  - Un vuelo sobre el camino desde el Capítulo 1 hasta la aldea.
- Los diálogos de inicio se reescribieron.

### Animaciones
- Correr y esprintar: rebote de zancada e inclinación hacia adelante, mayor en subida.
- Desenvainar (0,46 s) y envainar (0,5 s) automáticos al entrar y salir de combate. Al cambiar de arma se repite el desenvainado.
- Guardia de combate con el arma en alto, respiración y piernas abiertas.
- Floritura de contraataque tras un bloqueo perfecto.
- Retroceso del héroe al recibir un golpe.

### Físicas
- Los golpes fuertes y los remates levantan a los enemigos en arco, con caída y polvo al aterrizar.
- En pendientes fuertes el héroe resbala, y avanza más lento al subir.
- Gravedad y aterrizaje con polvo y sacudida de cámara.

### Gráficos
- La niebla se aclara al subir.
- Agua de los lagos más profunda.
- Roca y nieve del terreno según la altura y la pendiente, con menos vetas en los acantilados.

### Rendimiento
- Prueba del valle: 1.049 draw calls, 1,99 M triángulos y 149 MB de memoria. El mundo se construye en 1,8 s.

### Guardado
- Las partidas antiguas convierten la posición del jugador a la nueva escala.

## 2.5.1 · Interfaz animada y HUD limpio
- Todas las pantallas (título, pausa, inventario, mapa, ajustes, tienda, logros, mando, derrota y capítulo superado) entran con fundido y escala suave, cambian con fundido cruzado y salen con un desvanecimiento.
- Los botones aparecen en cascada, y la selección se desliza con un brillo animado en lugar de saltar.
- Las barras de energía y Golpe Maestro se llenan suavemente, los corazones laten al ganar o perder vida, y los mensajes y avisos entran deslizándose.
- Se quitaron del HUD los botones CONFIG, GUARDAR, SALIR y MAPA, el recuadro del objetivo, la casilla del objeto rápido, las casillas Q/E/R/F/G y la del arma. Todo sigue disponible desde Pausa (P), el mapa (TAB), el inventario (U) y las teclas de siempre.

## 2.5.0

## Nuevos sistemas (src/x_zaventura.js)
- **Inventario** (tecla U o Pausa → Inventario) con cuatro pestañas: Objetos, Recuerdos, Santuarios y Equipo.
- **Consumibles**: Poción de Ánimo (+2 corazones), Café de Madrugada (+60 energía) y Tónico de Furia (+50 % de Golpe Maestro). Los hábitos derrotados a veces los sueltan. La tecla X usa el objeto rápido, que se elige en el inventario.
- **Nado** en los lagos del valle: no se puede atacar, SHIFT bucea con invulnerabilidad breve, y los enemigos no entran al agua.
- **15 recuerdos ocultos**, 3 por región, con un texto de la historia. Cada 5 recuerdos se gana un corazón.
- **5 santuarios**, uno por región, cada uno con un puzle distinto:
  - Memoria: repetir una secuencia de runas.
  - Llamas: encender braseros contra reloj.
  - Temple: superar 3 oleadas sin salir del círculo.
  - Sellado: reunir 3 fragmentos de llave protegidos para abrir la puerta.
  - Equilibrio: puzle de losas que también cambian a sus vecinas.
- **Recompensas de los santuarios**: Brújula de Recuerdos (marca los recuerdos en el mapa), Amuleto del Temple (−20 % de daño recibido), Pluma del Equilibrio (+30 % de recarga de energía), corazones, oro y consumibles.
- **Rutina nocturna**: de noche los aldeanos vuelven a la puerta de su casa con un farol.
- **Música adaptativa**: en el valle, al acercarse enemigos se suma una capa de tambores, cuerdas y trompas que se desvanece al terminar el combate.
- **LOD por distancia**: los detalles pequeños lejanos dejan de dibujarse. En la prueba del valle, los draw calls bajaron de 1.547 a 947 y los triángulos de 1,15 M a 671 k.
- **5 logros nuevos** (22 en total).

## Correcciones
- Se eliminó el error 404 de cada carga (`assets/voces.json` vacío por defecto).
- La pantalla de logros y la de mando se reorganizaron para que quepan las entradas nuevas.
- Las acciones nuevas aparecen en la pantalla de remapeo del mando.

## Guardado
- El inventario, los recuerdos y el estado de los santuarios se guardan con la partida. Se comprobó guardando, cargando y comparando los datos.

## Pruebas
- Prueba automática de los 5 santuarios, el nado, el botín, la tecla X, el guardado y la carga: 0 errores en consola.
- Prueba de regresión completa (mundo, capítulo, hacha, ataque pesado, Golpe Maestro, siguiente capítulo, modo foto): 0 errores.
