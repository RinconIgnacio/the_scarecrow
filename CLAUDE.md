# The Scarecrow · Continuidad de primera persona

Lee AGENTS.md, HANDOFF.md y TASKS.md. Base ea17f75, rama dev/manos48. Conserva el laboratorio de huida, el autobús y los resortes de cabeza de game.js. Comprueba el remoto antes de editar. No fuerces pushes.

## Dos entregas

GitHub Pages debe funcionar sin window.actorMotion. Las animaciones públicas se calculan en firstperson.js. No subas capturas de movimiento, archivos personales ni HTML autónomos. Para reproducir la variante privada, extrae los archivos del usuario a.psa y a.psk en un directorio externo. Ejecuta desde la raíz con Python, NumPy y SciPy

    python tools/hand_motion.py ../work/anims ../work/motion48.json

El adaptador reconoce el esqueleto Hero de 73 huesos. Genera 10 pistas de manos y cuatro de pasajeros. En una copia privada de la página define window.actorMotion con el JSON antes de iniciar game.js. Los primeros 13 números conservan compatibilidad con las pistas anteriores. Desde 13 y 31 hay tres componentes de rotación local de muñeca y tres flexiones por dedo (índice, medio, anular, meñique, pulgar). Se limita el movimiento según el agarre. Los brazos del juego usan mangas orientadas, sin esqueleto continuo de hombro a muñeca. No describir esto como transferencia corporal completa.
