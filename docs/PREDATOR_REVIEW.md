# Revisión de las mecánicas de depredador del cazador

**17 dic 2026.** Lectura del código de `predator.js` y de `cUpdate`, `sees`, `searchAt`, `roamPick`, `appear`, `placeFair` y `siegeStep` en `game.js` (main c00fbac). Comparación con las referencias del brief: Alien: Isolation, Outlast 2, RE7, Alan Wake 2 y Jeepers Creepers 1 y 2. Este documento analiza el diseño y no cambia código. Los números citados vienen del código.

## Resumen

La base es buena: oído por eventos, rastro de olor, sospecha gradual, memoria de escondites, picado avisado, pasos en el techo y asedio por ventanas. Lo que falla es la **dosis y la amenaza**:

1. **Está siempre cerca.** Deambula en un radio de 16 a 40 m alrededor del jugador y, en La cosecha y Las alas, sube a un tejado cada 12 a 21 s. No hay un director que lo aleje tras un momento intenso. Por eso se siente como spam.
2. **No da miedo cazando.** En caza corre a 5,1 m/s (+0,3 por pieza). El jugador esprinta a 6,4 m/s durante 6 s, así que basta correr en línea recta. En las persecuciones con guion, el cazador mantiene una distancia fija detrás del jugador (CHASE_GAP de 10 m, CHASE_CLOSE de 3,6 m/s): nunca alcanza, y se nota.
3. **Agacharse en el maíz lo resuelve casi todo.** Lo ve a 3,5 m como máximo, el picado falla y el miedo baja. Es una estrategia dominante sin coste.
4. **Explica demasiado.** «¡CORRE!», «¡En picado! Esquiva hacia un lado.» y «Puede oler el miedo. Agáchate y respira.» le dicen al jugador qué hacer, en vez de que lo deduzca por el sonido o la imagen.
5. **Hay apariciones de la nada.** `appear('hunt')` en la granja lo coloca visible a 30 m al lado, ya cazando. En el asedio, «Aguantó. Se fue a otra.» lo mueve al exterior de la siguiente ventana al instante (`C.pos.copy(b2.out)`). En el autobús, `stage()` lo sitúa en cada escena.

## Mecánica por mecánica

| Mecánica | Qué hace | Útil | Divertida | Lógica | Veredicto |
|---|---|---|---|---|---|
| Oído (`noise`) | Cada paso, salto o puerta es un punto en el mapa. El cazador va al punto, no a ti. | Sí | Sí: puedes engañarlo con ruido | Sí | **Conservar.** Es como Alien: Isolation. Falta usarlo más: lanzar la botella como señuelo debería ser la herramienta principal. |
| Rastro de miedo (`tracks`) | Con miedo ≥ 0,68 y de pie, dejas puntos de olor cada 1,85 s. | Poco | Poco: es invisible | Es fiel a Jeepers Creepers (huele el miedo) | **Rehacer la forma.** Mostrarlo con el cazador olfateando el aire y un sonido de husmeo, no con un mensaje. |
| Sospecha (`aware`) | De 0,6 s a 6 s según la distancia. Al llenarse, ruge y espera 1 s. | Sí | Sí | Sí | **Conservar.** Bajar el texto «¡CORRE!»: el rugido ya avisa. |
| Caza (`hunt`) | Corre a 5,1 m/s y te pierde tras 4,5 s sin verte. | Poco | No: correr recto siempre gana | No: un depredador alado más lento que una persona | **Cambiar.** Que sea más rápido en terreno abierto y la salida esté en romper la línea de visión, cruzar una puerta o meterse donde no cabe. Si te pierde de vista, que vuele y corte el paso. |
| Persecución con guion | Mantiene la distancia fija de CHASE_GAP. | Sí, para el ritmo | Al principio | No: se nota que es elástica | **Cambiar.** Persecuciones cortas con rutas legibles y un final claro, como Outlast 2, en vez de una banda elástica larga. |
| Picado (`attack`) | Sube, apunta a tu trayectoria y avisa 1 s antes. Esquivas hacia un lado. | Sí | Sí | Sí | **Conservar.** Quitar el texto y dejar el aviso en el silbido y la sombra. |
| Pasada aérea y sombra de alas | Cruza alto, en silencio, con sombra. | Sí | Muy | Sí | **Lo mejor del juego.** Es justo la amenaza aérea de Jeepers Creepers 2. Usarla como señal, no como ataque. |
| Patrulla de tejados | Sube a un tejado cada 12 a 21 s en La cosecha y Las alas. | Sí | La primera vez | Demasiado frecuente | **Espaciar.** Que lo decida un director de tensión, no un temporizador. |
| Pasos en el techo, polvo, ventanas | Pasos de bota y tablón, polvo bajo cada pisada, entrada por la ventana. | Sí | Sí | Sí | **Conservar.** Es lo que más se parece a RE7. |
| Escondites con memoria | Si te vio entrar, te saca. Si ya te escondiste ahí, vuelve a revisar. | Sí | Sí | Sí | **Conservar.** Es como Alien: Isolation. Se puede ampliar: si te escondes demasiado, empieza a revisar escondites. |
| Deambular (`roamPick`) | Va a puntos al azar a 16 a 40 m de ti, el 40 % a puntos de guardia. | Para mantener presión | No: no tiene intención | Regular | **Rehacer** con un director de tensión (abajo). |
| Aparición (`placeFair`, `appear`) | Lo coloca donde no lo ves, a la distancia justa. | Sí | Neutro | Fuera de cuadro sí; `appear('hunt')` y el asedio no | **Arreglar.** Llegar siempre de forma física: aterrizaje fuera de cuadro con sonido, o salir del maíz. |
| Asedio por ventanas | Golpea tablas y, si aguantan, va a otra. | Sí | Sí | El salto a la otra ventana es teletransporte | **Arreglar.** Que camine o vuele hasta la otra ventana, con pasos por fuera o en el techo. |

## Qué hacen bien las referencias y qué nos falta

**Alien: Isolation.** El alien tiene dos cerebros: un director que sabe dónde estás y un alien que no. El director controla una **amenaza acumulada**. Cuando la tensión dura demasiado, el alien se retira a los conductos un buen rato, y ese alivio hace que la siguiente aparición duela. **Falta**: un director de tensión que decida cuándo acercarse y cuándo irse lejos de verdad (60 a 120 s de silencio), en vez de temporizadores fijos y el radio de 16 a 40 m.

**Outlast 2.** Eres indefenso. Las persecuciones son cortas, con una ruta visible y un sitio claro donde perderlo. El peligro es real: si te alcanzan, mueres. **Falta**: persecuciones cortas que de verdad te pueden alcanzar, con salidas legibles en el escenario, no una banda elástica.

**RE7.** Jack es lento pero imparable dentro de la casa. Rompe paredes, habla y aparece por rutas que entiendes después. El miedo viene del sonido y de no saber por dónde vendrá. **Falta**: que el cazador use la arquitectura: por dónde entra, que el jugador lo oiga moverse por fuera de las paredes.

**Alan Wake 2.** No es un acechador, pero la luz y el sonido construyen la amenaza: lo que no ves pesa más que lo que ves. **Falta**: mostrar menos al cazador y apoyarse más en sombra, silencio repentino y luz que falla.

**Jeepers Creepers 1 y 2.** El Creeper es paciente: observa desde lejos, elige una víctima y la persigue sin prisa porque sabe que puede volar. Huele el miedo. Rara vez se le ve entero. **Falta**: elegir una víctima concreta (en el autobús, un compañero o el jugador) y presión aérea que corta el paso en campo abierto.

## Propuestas, por prioridad

1. **Director de tensión.** Un valor de 0 a 1 que sube con la cercanía, las miradas y la caza, y baja con el tiempo. Por encima de 0,8 durante 20 s, el cazador se va de verdad (vuela lejos, silencio largo, sin roam cercano). Por debajo de 0,2, investiga un ruido o hace una señal: pasada, sombra o pasos. Sustituye `flyT` 12 a 21 s y el radio fijo de `roamPick`.
2. **Caza peligrosa.** Velocidad de 6,6 a 7 m/s en abierto. Si te pierde de vista más de 2 s, despega y vuelve a buscarte desde el aire. Se escapa rompiendo la línea de visión, cerrando una puerta, en el maíz quieto o en un escondite, no corriendo.
3. **Corregir la ventaja del maíz.** Moverse agachado en el maíz hace ruido (cañas). Quieto sigues invisible, pero si buscó en ese punto por un ruido tuyo, te encuentra a 2 m. La regla pasa a ser la quietud, no agacharse.
4. **Menos texto.** Mover «¡CORRE!», «En picado» y «Puede oler el miedo» a una opción de pistas en Ajustes. Por defecto, solo sonido e imagen.
5. **Nada de apariciones visibles.** `appear('hunt')` en la granja y el cambio de ventana del asedio deben llegar caminando, aterrizando fuera de cuadro o por el techo.
6. **Elegir víctima.** Con compañeros, el cazador marca a uno (el más asustado o el más expuesto) y lo acecha. El jugador puede protegerlo o usarlo de cebo: una decisión moral que encaja con el tema del guion («el miedo hace que las personas se abandonen»).

## Cambio relacionado ya hecho (v47a)

Peso en primera persona, en `game.js` (`pUpdate`, `headSprings`) y `firstperson.js`:
- **Inercia.** Andando llega a velocidad en unos 0,4 s, esprintando en unos 0,6 s, y frena en unos 0,25 s (unos 27 cm de deslizamiento).
- **Pasos.** Cada paso hunde la vista unos 4 mm andando y 9 mm corriendo, con recuperación por resorte.
- **Cabeza.** Inclinación hacia el giro y hacia el desplazamiento lateral; cabeceo hacia atrás al arrancar y hacia delante al frenar; compresión al aterrizar según la caída.
- **Manos y cámara de vídeo.** Se retrasan un poco al girar.

La puntería nunca se retrasa. Todo se desactiva con «cámara estable» o movimiento reducido. «Moverse» para el sigilo sigue significando intentar avanzar y recorrer terreno: frenar no hace ruido.
