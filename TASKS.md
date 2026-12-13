# The Scarecrow · Estado de trabajo

## Recuperación inicial · 13 de diciembre de 2026

- Recuperados capture.js, farm.js, firstperson.js, game.js, index.html, language.js, story.js, style.css y tests/checks.js. Se conservaron creature.js, predator.js y los tres GLB de la criatura, manos y víctima.
- La sesión previa completó 188 comprobaciones por modalidad en Chromium de escritorio y táctil emulado. El PNG facial coincide byte a byte y git diff --check pasó al recuperar. Aún faltan pruebas tras integrar los cambios remotos.
- Riesgos abiertos. La rama parte de 61fb0f6 y falta combinar la actualización de mapa, HUD e iluminación de 11693cd. Revisar encuadre del armario, picado y pérdida de contacto. Validar las compilaciones y Pages antes de considerar estable.
- Los archivos privados, las fuentes de Blender y los recursos de trabajo están fuera del índice. Sigue AGENTS.md en cada checkpoint.

## Integración de main · 13 de diciembre

Se resolvieron los conflictos de index.html, language.js y style.css sin cambiar la distribución de la granja. Pasaron 197 comprobaciones por modalidad tras la integración. Los tres modelos pasan glTF Validator sin errores ni avisos. Por probar con la interfaz integrada quedan la previsión del ataque, el sonido, el rastro, el campo visual dentro del armario y la publicación.

## Percepción y ataque · 13 de diciembre

- En game.js y predator.js se eliminó el seguimiento en pleno picado. Al oír sin ver, el enemigo investiga un punto. El vuelo puede empezar desde una patrulla aérea. tests/checks.js cubre rumbo, ocultación, ruido, calma y caducidad del rastro.
- Chromium pasó 222 comprobaciones en cada modalidad. Revisados el aviso en pantalla, la aproximación y la captura. Portada verificada en cuatro modos, incluido el respaldo en canvas.
- Queda verificar visualmente la esquiva, los armarios, el mapa, el HUD pequeño, las copias autónomas y la versión en Pages. No se ha medido rendimiento en un teléfono físico.

## Carga y HUD · 13 de diciembre

- Verificados el picado lateral, el rastro, el armario desde dentro, las puertas, la cámara en mano, el mapa, las transcripciones y el final en capturas del motor. Se corrigieron dos solapamientos táctiles de style.css.
- Prueba en Chromium bloqueando hands.glb dos veces y cambiando de español a inglés. Se observó Cargando, Retry y Play tras recargar. Las comprobaciones de lógica pasaron 222 por modalidad.
- Pendientes las copias autónomas, Pages y el rendimiento en un móvil real. En poses extremas del final, parte del borde del abrigo puede atravesar el suelo.

## Memoria y sigilo · 13 de diciembre

- game.js, predator.js y tests/checks.js distinguen una visita física de un escondite usado en secreto. Verificados visualmente la búsqueda tras las rendijas, el aviso al regresar y la ausencia de seguimiento tras el tercer lanzamiento lejano.
- Pasaron 228 pruebas por modalidad, incluidas la memoria tras reiniciar, las inspecciones con el armario vacío y las botellas sin testigos. Sigue pendiente ajustar la postura agachada del final, comprobar las copias autónomas y publicar.

## Cinemática y modelos · 13 de diciembre

- capture.js compensa la inclinación del torso en el faldón, cambia el apoyo de los pies y ajusta garras y encuadre. Se observaron los dos ángulos en Chromium horizontal y vertical. En 47 muestras del plano trasero ya no se detectó tela, pies ni garras por debajo de las tablas.
- En el respaldo se guardaron el GLB animado y el archivo Blender con 24 huesos, siete acciones y tres texturas empaquetadas. Los tres GLB web y la exportación animada pasan el validador sin errores ni avisos. El apoyo de las patas durante la carrera requiere revisión antes de migrar a otro motor.
- Las dos ediciones autónomas pasaron 228 comprobaciones cada una en escritorio y táctil. El navegador administrado bloquea file://, así que se cargaron en memoria mediante Playwright sin servir la privada. La portada local pasó los cuatro modos y la prueba de entrada con Jugar.
- Pendiente revisar el punto de búsqueda tras la campana, probar Pages y medir en un teléfono físico.

## Candidata v15 · 13 de diciembre

- game.js fija la patrulla de la campana en la carretera. tests/checks.js verifica la transición normal y la omitida. Se comprobaron visualmente la campana, el regreso al interior y la persecución una vez que el jugador sale a la vista.
- En Chromium la edición pública pasó 230 comprobaciones en escritorio y otras 230 con táctil emulado. tests/launch.py abrió el menú, descargó los actores, entró a la carretera y abrió el mapa sin errores en ambas modalidades. Las pruebas de portada, sintaxis, glTF y git diff --check pasaron.
- .gitignore protege los formatos privados comunes. Se archivaron las exportaciones históricas fuera del directorio web y se comprobaron las sumas SHA-256 de los dos paquetes autónomos. El protocolo está en AGENTS.md.
- Siguiente paso de publicación. Comparar la rama remota, avanzar main sin forzar, verificar el build y los recursos de Pages. Siguen sin medirse el rendimiento en hardware móvil y el equilibrio de una partida humana completa.

## Publicación verificada · 13 de diciembre

- Estable en main y Pages con 980760a. El historial incluye la recuperación 4e59c65 y la integración del trabajo remoto 11693cd. Se verificó cada push comparando el SHA remoto. HANDOFF.md y TASKS.md son los únicos archivos de este último checkpoint de desarrollo.
- SHA-256 idéntico en el HTML de inicio, nueve scripts y estilos, tres actores, el silbido alternativo, la música y el vídeo de portada. La comprobación en Chromium se repitió fuera del entorno restringido por un error local de confianza del certificado. tests/title.py pasó en cuatro modos y tests/launch.py pasó en ambas modalidades desde Pages. Se revisaron capturas del menú, el primer tramo y el mapa.
- En las copias autónomas pública y privada pasaron 230 comprobaciones por modalidad. El respaldo privado local conserva el historial completo de la edición estable, las fuentes originales, las exportaciones y las huellas de integridad. No se subió a GitHub.
- Pendientes para una iteración posterior. Medir la fluidez en un teléfono físico, evaluar una partida humana completa y comprobar el contacto de los pies al transferir las animaciones a otro motor. No hay errores de publicación abiertos.

## v16 · Apoyo y migración

- game.js y assets/creeper.glb corrigen un hundimiento de hasta 7,5 cm en carrera. Se observaron cuatro poses de perfil por ciclo y se midieron 120 muestras por cada una de cinco velocidades. Los mínimos de cada pie quedaron entre 0,7 y 2,8 mm sobre la referencia plana.
- Pasaron 232 comprobaciones por modalidad. El validador glTF no encontró errores ni avisos en el modelo web ni en la exportación. Blender recuperó 24 huesos, siete acciones y las tres texturas originales.
- Pendiente medir la carga gráfica con emulación táctil, jugar una ruta continua con IA, comprobar las copias autónomas y publicar. No hay teléfono físico conectado.

## v16 · Geometría a distancia

- En el mismo encuadre táctil de 740 × 382 con sombras, Chromium con SwiftShader pasó de 465 732 a 238 722 triángulos por fotograma a 47 m. A 6 m se conservan 465 732. Con el enemigo a la espalda bajó de 433 496 a 294 657. No son mediciones de FPS en hardware móvil. Revisados los tres encuadres antes y después.
- creature.js, game.js, bundle.py, assets/creeper-lod.bin y tools/creature-lod.cjs implementan el cambio. El generador reproduce el índice byte a byte. tests/checks.js pasó 234 controles por modalidad.
- Siguen pendientes el recorrido continuo, las pruebas de los paquetes finales y el despliegue de v16.

## v16 · Interacción en la huida

- game.js y tests/checks.js corrigen un conflicto detectado en dos recorridos táctiles. Comprobado visualmente el cambio entre «Tomar batería» y «Reparar y arrancar» al girar la cámara. Los dos intentos antes bloqueados llegaron a la victoria tras el ajuste.
- 236 controles por modalidad. En 48 recorridos automáticos con movimiento, colisión, puertas, búsqueda y captura activos hubo cinco huidas con teclado y dos con entradas táctiles. Las rutas son fijas y no reaccionan a las persecuciones, por lo que el resultado no estima la tasa de éxito de una persona.
- Falta dejar el recorrido reproducible en el proyecto, facilitar la medición en dispositivos físicos y validar la candidata en Pages.

## v16 · Rendimiento en el dispositivo

- game.js mide tiempo real por fotograma. index.html y style.css muestran el promedio en los ajustes de imagen durante la pausa. README.md describe la medición. No hay cambios automáticos de calidad.
- 239 controles por modalidad. tests/checks.js comprueba pausa, ventana de diez segundos y reinicio al cambiar la resolución. Revisados 390 × 844, 812 × 413 y 1140 × 740 con tiempos simulados. Ningún dato simulado debe citarse como FPS de hardware real.
- Falta conservar la prueba de recorrido, verificar los paquetes y publicar la entrega. Continúa pendiente una prueba en teléfono físico.

## v16 · Recorrido reproducible · 13 de diciembre

- Continuación con Claude tras el límite de Codex. Se verificó primero el trabajo heredado en 5287ff2 desde un clon limpio: tests/checks.js pasó 239 controles en escritorio y 239 con táctil emulado, tests/title.py pasó los cuatro modos y tests/launch.py pasó ambas modalidades con servidor local. Revisadas las capturas de la carretera y el mapa.
- Nuevos tests/route.js y tests/route.py. Partidas continuas con semilla, teclado y táctil reales, puertas, piezas, llave del candado, regreso a la camioneta y escondite al ser cazado. route.html queda fuera del índice. Falla si una partida se atasca o la página lanza un error.
- 16 partidas por modalidad con semilla 1: ninguna atascada, 1 huida y 15 capturas, resultados idénticos en escritorio y táctil. El bot corre al armario a la vista del enemigo, que puede seguirlo; no estima la dificultad para una persona.
- Siguiente paso: reconstruir y verificar las dos ediciones autónomas y publicar v16 en main y Pages. Sigue pendiente una prueba en teléfono físico.

## v16 · Paquete autónomo · 13 de diciembre

- bundle.py generó The-Scarecrow.html público de 56,9 MB fuera del repositorio. Con tests/checks.js inyectado pasó 239 controles en escritorio y 239 en táctil. Sin modificar, abierto desde file://, pasó portada, Jugar, salto de la introducción, HUD y mapa en ambas modalidades, sin errores ni peticiones externas fallidas. Revisadas las capturas de la carretera táctil.
- La edición privada no se pudo comprobar: sus recursos no están en este clon y el respaldo privado de Codex no está en esta PC.
- index.html ya usa ?v=16 en sus 24 recursos. main no tiene commits fuera de la rama de desarrollo, así que puede avanzar sin forzar.
