> **17 dic · v10, propuesta de cierre:** leer [docs/STORY_BIBLE.md](docs/STORY_BIBLE.md). Ignacio pidió final trágico con victoria del Carroñero y muerte de un protagonista; propuesta: Nico. Preservar la apertura v9; Andy desarrolla Unreal. No implementar actos III–VI ni publicar main hasta validación de Ignacio. Esta rama solo contiene la revisión documental.

# AVISO DE PRIORIDAD — 17 dic 2026

Lee primero [docs/ROAD_OPENING_RESET.md](docs/ROAD_OPENING_RESET.md). El propietario rechazó el autobús v51a; el encargo actual es el prólogo rural + conducción y persecución física. Este aviso prevalece sobre todas las instrucciones anteriores del autobús descritas más abajo. Conserva el código antiguo en Git, no amplíes Bus 12 y no publiques main sin aprobación. El estado de esta rama es solo documentación; la implementación no ha comenzado.

# The Scarecrow · Continuidad de primera persona

Lee AGENTS.md, HANDOFF.md y TASKS.md. Base ea17f75, rama dev/manos48. Conserva el laboratorio de huida, el autobús y los resortes de cabeza de game.js. Comprueba el remoto antes de editar. No fuerces pushes.

## Dos entregas

GitHub Pages debe funcionar sin window.actorMotion. Las animaciones públicas se calculan en firstperson.js. No subas capturas de movimiento, archivos personales ni HTML autónomos. Para reproducir la variante privada, extrae los archivos del usuario a.psa y a.psk en un directorio externo. Ejecuta desde la raíz con Python, NumPy y SciPy

    python tools/hand_motion.py ../work/anims ../work/motion48.json

El adaptador reconoce el esqueleto Hero de 73 huesos. Genera 10 pistas de manos y cuatro de pasajeros. En una copia privada de la página define window.actorMotion con el JSON antes de iniciar game.js. Los primeros 13 números conservan compatibilidad con las pistas anteriores. Desde 13 y 31 hay tres componentes de rotación local de muñeca y tres flexiones por dedo (índice, medio, anular, meñique, pulgar). Se limita el movimiento según el agarre. Desde 49a los brazos son cadenas de dos huesos (hombro, codo, muñeca) resueltas en firstperson.js limb(); las pistas privadas siguen moviendo solo muñeca y dedos. No describir esto como transferencia corporal completa.

    python bundle.py ../work/Manos48.html --private-motion ../work/motion48.json

El empaquetador valida el formato de las manos y rechaza una salida privada dentro del checkout. Para la web pública sirve la raíz con `python -m http.server 8964 --bind 127.0.0.1`. No hace falta crear un HTML ni descargar los recursos del usuario para jugar la versión pública.

## Qué probar primero

1. Desde la portada abre El autobús. El restaurante es el arranque normal. Corre con Shift y W con la cámara arriba y abajo, salta con Espacio, cambia el zoom y agáchate. Con cámara arriba solo queda libre la izquierda durante la carrera. Las opciones de reducir movimiento deben anular las oscilaciones adicionales.
2. En la campaña prueba las dos caras de las puertas de la casa, granero y capilla con E o el botón de mano. doors.js mueve la palanca con la hoja. firstperson.js fija el lado al empezar la acción y proyecta el centro de la palanca en una cámara de brazos separada. Duraciones de 0,91 s al abrir, 0,80 al cerrar y 0,34 al forzar. Conserva las colisiones y el ruido. Al girar lejos se suelta el agarre.
3. Entra y sal del armario. Revisa cómo se separan las manos y cómo recuperan la videocámara. Comprueba batería, cintas, tablones y reinicio. En modo desarrollador también existe Capítulos → Prueba de huida, aislada de la campaña. No integrarla automáticamente.
4. Consulta tests/README.md. Con ego-browser usa `tests/probe.sh tests/checks.js both`, `tests/probe.sh bus-menu both` y `tests/probe.sh bus-touch both`. En la nube se ejecutaron estos mismos guiones mediante Playwright Chromium, inyectados en lugar de la llamada final a frame() y tras esperar assetsReady y C.detailReady. Las pruebas de lógica omiten dibujo. Para revisar imágenes hay que conservar renderer.render en los fotogramas elegidos.

## Deuda y límites

- La mano se alinea visualmente al picaporte mediante proyección. No hay colisión física por falange. Afinar acercamientos extremos, puertas bajas y retirada en carrera. No cambiar la IA ni la geometría de navegación para compensar un fallo de cámara.
- Los clips de dedos se mezclan con límites anatómicos y el cierre del agarre. Los brazos tienen IK de dos huesos desde 49a (limb() en firstperson.js: hombro con protracción, polo por estado, límite de muñeca ~70°). El salto con la cámara arriba solo muestra la izquierda hasta el apoyo de aterrizaje. El movimiento andando se aprecia sobre todo como balanceo.
- La comparativa privada a 20 fps aísla manos sobre un fotograma fijo del restaurante. No sirve para medir rendimiento ni para valorar la cámara del mundo. Antes de tocar amplitudes compara contra ea17f75 con iguales tiempos, fase de zancada y encuadre.
- Pendiente probar Safari en dispositivo físico, controles simultáneos durante giros bruscos y todas las combinaciones de inventario. Mantener las voces, créditos, alas, rig del enemigo y música. El usuario quiere preservar el misterio hasta la decisión en el autobús.

## Último control · 48b

Chromium, escritorio 430 y táctil emulado 433 comprobaciones en tests/checks.js, incluidas doce nuevas de palancas. En la pasada inicial de 48b, bus-menu 17 y bus-touch 64 por perfil. Inspección visual por capturas controladas de portada, restaurante, autobús, sigilo, vuelo, derrota, reinicio, puertas y cámara. Para aislar las manos se activaron poses de escondite por código. Paquete privado verificado hasta la llamada del restaurante con 14 pistas cargadas. Ver HANDOFF.md para actualizaciones posteriores.

## 49a–49b (Claude)

Brazos con IK de dos huesos (limb() en firstperson.js). Alas plegadas en la espalda: C.wingOut y C.perch en game.js, stowK() para cinemáticas; el cazador no despega hasta desplegarlas. Noche de la granja con NIGHT_AMB, NIGHT_SKY, NIGHT_GROUND y NIGHT_MOON al principio de game.js. Ver HANDOFF.md.

## 49c · La última noche

La campaña sigue docs/SCREENPLAY.md: STORY.journey en story.js (sermon, rescue, twelve, lit, station, bell; archive para lo antiguo). El autobús entra con storyBus y vuelve con roll. Inés vive en companion.js. Ver HANDOFF.md.

## 51a · La vigilia del autobús

Entre la ventana rota y la elección, bus.js corre st='vigil' (VIGIL, vigil(), endVigil()). La criatura sigue oculta; solo ojos, maíz y garras. coachDir.vigil y coachDir.skipVigil() para pruebas. tests/probes/bus-vigil.js. Ver HANDOFF.md.
