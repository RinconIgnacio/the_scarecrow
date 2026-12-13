# The Scarecrow · Estado de trabajo

## Recuperación inicial · 13 de diciembre de 2026

- Recuperados capture.js, farm.js, firstperson.js, game.js, index.html, language.js, story.js, style.css y tests/checks.js. Se conservaron creature.js, predator.js y los tres GLB de la criatura, manos y víctima.
- La sesión previa completó 188 comprobaciones por modalidad en Chromium de escritorio y táctil emulado. El PNG facial coincide byte a byte y git diff --check pasó al recuperar. Aún faltan pruebas tras integrar los cambios remotos.
- Riesgos abiertos. La rama parte de 61fb0f6 y falta combinar la actualización de mapa, HUD e iluminación de 11693cd. Revisar encuadre del armario, picado y pérdida de contacto. Validar las compilaciones y Pages antes de considerar estable.
- Los archivos privados, las fuentes de Blender y los recursos de trabajo están fuera del índice. Sigue AGENTS.md en cada checkpoint.

## Integración de main · 13 de diciembre

Se resolvieron los conflictos de index.html, language.js y style.css sin cambiar la distribución de la granja. Pasaron 197 comprobaciones por modalidad tras la integración. Los tres modelos pasan glTF Validator sin errores ni avisos. Por probar con la interfaz integrada quedan la previsión del ataque, el sonido, el rastro, el campo visual dentro del armario y la publicación.
