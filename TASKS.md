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
