# Evolución 4A · diagnóstico (3.17.0) y alcance de la 3.18.0

Fecha: 2026-12-14 · Decisiones de Valeria: ejecución «todo seguido», opcional «Worker del terreno», renombrar la página a «La Senda del Ingeniero · 3D Web».

## Medición de partida (Chrome sin GPU, solo para comparar antes/después)
- Arranque: 47 peticiones, 22,3 MB (7 HDR 7,3 MB aunque cada escena usa uno; texturas 5,8 MB; modelos 5 MB ≈1,2 MB comprimidos; JS 1,8 MB sin minificar). Título listo en 15,5 s.
- Juego (capítulo 1, preset automático «media»): ≈570 llamadas, 0,93 M triángulos, 123 MB de memoria JS.
- Los 20 capítulos y el Valle cargan sin excepciones ni texturas perdidas.

## Ya existe (no se rehace)
Sombras PCF suaves, GTAO, rayos de luz, IBL con 7 HDR, niebla, ciclo día/noche, lluvia, vegetación con viento, terreno por zonas con 3 niveles de detalle, PBR, bloom, gradación, DOF en cinemáticas, SMAA, ACES, presets Ultra/Alta/Media/Baja + automático, resolución dinámica, escalones de detalle, animación procedural con pies anclados, gestos, cinemáticas, menú, pantalla de carga, inventario, pausa, panel F8, táctil.

## Alcance 3.18.0
1. Carga progresiva de HDR (2 al arrancar, el resto en segundo plano o al necesitarlo).
2. Build de producción minificado y versión en las URL para caché larga.
3. Netlify: netlify.toml, _headers, 404.html, caché, tipos MIME, cabeceras de seguridad.
4. Detección de hardware para el preset inicial.
5. Motion blur de cámara configurable (apagado por defecto).
6. Superficies mojadas con lluvia.
7. Audio espacial (paneo y distancia).
8. Música que reacciona al combate.
9. Parpadeo y boca al hablar.
10. Worker para la geometría del terreno.

## No viable sin rehacer el juego
UE5 nativo, iluminación global en tiempo real, WebGPU (shaders y posproceso GLSL), conversión a TypeScript, personajes nuevos de alto detalle.
