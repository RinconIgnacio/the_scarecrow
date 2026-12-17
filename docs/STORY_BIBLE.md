# THE SCARECROW · LA ÚLTIMA NOCHE
## Biblia narrativa y base de producción · v4 (17 dic 2026)

> **Estado:** v4: El Carroñero pasa a ser un personaje (inteligente, sádico, con humor perverso y obsesionado con coser cuerpos en composiciones) y conserva solo su identidad visual original, sin la ropa de sus víctimas. En la v3 empezó a conducir la cisterna y a transportar los cuerpos en ella. La v2 incorporó las notas a la v1. Es la fuente única de historia del juego, pensada para producirse en Unreal Engine. El prototipo web solo sirve como banco de pruebas de física, audio y ritmo.
>
> **Cambios desde la v1:**
> - Texas rural en 2003.
> - Prólogo de Abel reescrito como pieza cinematográfica.
> - El destino de Tomás queda abierto hasta el acto VI.
> - El conductor del camión es un misterio durante la persecución; en el acto I se revela que es El Carroñero (v3).
> - La despensa se traslada de la capilla a la desmotadora abandonada, para alejarse de la tubería de la iglesia de la película (v3). En la v4 pasa a ser **el taller** de sus composiciones.
> - El Carroñero es un personaje: inteligencia, sadismo, humor, manipulación y obras de horror corporal (§3). No lleva la ropa de sus víctimas: conserva su modelo, su vestimenta y sus texturas originales (v4).
> - El Carroñero es el antagonista principal.
> - Debilidades rediseñadas: no hay ninguna absoluta.
> - Duraciones recalculadas.
> - El autobús sigue archivado.
>
> **Prevalece sobre** SCREENPLAY.md y CINEMATIC_STORYLINE.md. Bus 12, Ramón, Dani y la vigilia quedan en el historial de Git y fuera de la historia.
>
> **Originalidad:** no se reproducen escenas, diálogos, personajes, vehículos, música ni encuadres de Jeepers Creepers. La criatura se llama **El Carroñero** (EN: *the Scavenger*); el título es *The Scarecrow*. El modelo, la vestimenta, las texturas, el rig y las alas membranosas aprobadas no se modifican, y la criatura no lleva prendas ni accesorios añadidos.

---

## 1. Núcleo

**Logline (ES):** En la última noche de la cosecha, dos hermanos tejanos regresan a la carretera donde desapareció el mayor, siguiendo una cinta que alguien dejó en su porche. Descubren que algo los está llamando y que el pueblo lleva generaciones decidiendo a quién deja fuera.

**Logline (EN):** On the last night of harvest, two Tejano siblings drive back to the road where their older brother vanished, following a tape someone left on their porch. They learn something is calling them, and that the town has spent generations deciding who gets left outside.

**Tema:** el miedo hace que la gente se abandone; el jugador puede elegir no hacerlo. Cada acto pone a Lucía frente a alguien a quien sería más seguro dejar atrás: un hermano, una desconocida, un culpable, un pueblo entero.

**Pregunta dramática:** ¿Lucía saldrá del condado con Nico o se quedará para saber qué le pasó a Tomás?

**Los dos antagonistas:**
1. **El Carroñero, antagonista principal.** Caza, elige, marca, conduce y empuja la trama. Todo lo que ocurre esta noche ocurre porque él ha despertado y ha marcado a la familia Ibarra. Su herramienta es **la Siete**, una cisterna del distrito de aguas que desapareció en 1977 y vuelve a las carreteras cada última noche de cosecha.
2. **El pueblo, antagonista secundario.** Su cara visible es Celso Velasco. No crea la amenaza: la administra. Le deja la carretera libre, le corta la luz a quien ha elegido y le pone barreras a quien intenta huir hacia las casas. Su complicidad es la respuesta humana y cobarde a algo que no entiende.

**Tono:** realista, luminoso y seco antes de oscurecer. El terror nace del espacio, el sonido, el silencio y la consecuencia física, no de sustos repetidos. La criatura se ve poco y nunca aparece de la nada: siempre hay una causa (viento, sonido, sombra, peso o rastro).

---

## 2. Mundo

**Lugar:** condado de **Harrow** (ficticio), en el Llano Estacado del Panhandle de Texas, a unas dos horas de Lubbock. Es tierra plana de algodón, sorgo y maíz, regada con pivotes centrales que bombean del acuífero, con molinos de viento oxidados, elevadores de grano, canales de riego del distrito de aguas y caminos *farm-to-market* rectos durante kilómetros.
- **Gilead** es la cabecera: 1.900 habitantes, mitad tejanos y mitad anglos. Tiene una desmotadora, un elevador de grano, el diner **Last Light**, la iglesia metodista y una capilla católica antigua a las afueras, la de **San Isidro Labrador**.
- La carretera principal es la **FM 9** (*Farm-to-Market Road 9*), que cruza 40 km de campo entre Gilead y la autopista estatal.

**Cuándo:** viernes **3 de octubre de 2003**, último día de la cosecha de maíz y sorgo. Hay sequía y el aire está inmóvil y caliente. La radio anuncia todo el día un **frente frío (*blue norther*) que llegará antes del amanecer**. Ese viento es un reloj natural de la noche (ver §2.3).

**Tecnología de 2003:** el móvil no tiene cobertura fuera del pueblo. Los camiones de trabajo llevan radio CB y hay teléfono fijo en las instalaciones del distrito. La cámara de vídeo es una Sony Hi8 con visor y luz de grabación roja, y las cintas se rebobinan.

**Idioma:** los Ibarra son tejanos bilingües. En la versión inglesa conservan expresiones en español (*mijo*, *ándale*, *¿qué haces?*) y en la española las réplicas del pueblo anglo se traducen. Los nombres y la identidad hispana no se cambian.

### 2.1 La mitología de los espantapájaros
En Harrow cada familia planta espantapájaros al terminar la cosecha. Para los jóvenes es una tradición de feria. Para los mayores es un sistema:
- Los espantapájaros se plantan **lejos de las casas**, en los lindes, porque **allí es donde él se queda quieto a mirar**. Durante la noche se mezcla entre ellos.
- Cuando alguien cuenta uno de más, sabe que ha llegado.
- **Origen (1931):** al amanecer de una última noche de cosecha, el pueblo encontró en el campo de los Harlan un espantapájaros que no había plantado nadie: un hombre, el temporero que dormía en el granero, **abierto, rellenado de algodón, cosido con cordel de empacar y colocado en la cruz con un brazo levantado, saludando hacia el pueblo**. Fue la primera obra que vieron de él.
- **La costumbre:** desde entonces el pueblo practica un rito que nadie escribe. Vestir un espantapájaros con la ropa de una persona elegida y dejarlo en un campo apartado. Al principio fue la ropa de un temporero de paso; después, la de alguien "que sobraba". Creen que así le ofrecen el material de su próxima obra, para que no venga a buscarlo a las casas.
- **Lo que el pueblo no sabe** (verdad del guion): él no necesita que le señalen a nadie. La costumbre le parece **un chiste excelente**: un pueblo entero imitando su arte con trapos. A veces acepta la ofrenda porque le divierte que se la preparen. Otras veces, para recordarles quién elige, deja la ofrenda intacta y se lleva a alguien de dentro del pueblo.

### 2.1b La Siete
- **Qué es:** la cisterna número 7 del distrito de aguas de Harrow, un camión de riego de 1978 (diseño original). Tiene un depósito de acero de 8.000 litros con escotilla superior y escalerilla, un parachoques de tubo, faros de trabajo sobre la cabina, un aspersor trasero y el logotipo del distrito medio borrado.
- **Su historia:** en octubre de 1977 desapareció con su conductor, Ruperto Salas, en la FM 9. El condado la dio por robada. Desde entonces, cada última noche de cosecha, alguien la ve por los caminos con los faros apagados.
- **Por qué le sirve:** en un condado de regadío nadie mira dos veces una cisterna polvorienta. Con el parabrisas cubierto de polvo de sorgo y las luces apagadas, la cabina es una sombra. **Él conduce tal como es**, con su vestimenta, su modelo y sus texturas originales. No se disfraza: su camuflaje es la indiferencia del pueblo y la oscuridad.
- **El depósito:** va seco y forrado de paja y arpillera. **En él transporta los cuerpos** desde los campos hasta su taller (§3.6). La escotilla se cierra por fuera.
- **La complicidad:** el pueblo lo sabe a medias. Los viejos llaman al camión "la Siete" y se apartan al arcén cuando la ven, y nadie la denuncia. Celso Velasco y algunos más le despejan el camino.

### 2.2 Los golpes
- **Dos golpes** sobre metal o madera, y **él responde con uno**. No responde por instinto, sino porque es **su saludo y su broma**: sabe que quien golpea quiere saber dónde está, y le encanta contestar desde donde no debería estar.
- **La Siete conserva su radio CB.** Él golpea dos veces el micrófono con la uña para ver quién responde en el canal. El pueblo copió el código. En la radio CB, en las puertas y en los teléfonos, **dos golpes significan "hay un elegido esta noche, cerrad y no salgáis"**. Por eso el jugador oye golpes de dos orígenes, y durante buena parte del juego no sabe cuáles son humanos. **Él lo sabe, y lo aprovecha.**
- Golpear dos veces es una apuesta: si responde, sabes dónde está. Y él sabe que lo sabes.

### 2.3 El viento
El Carroñero trabaja en **noches sin viento**. En el cultivo inmóvil lee cada movimiento: si una hoja se mueve cuando nada debería moverse, alguien se esconde ahí. Con viento el campo entero se mueve, pierde esa lectura y el escenario deja de ser suyo, así que se retira a su taller. Esta noche el aire está quieto hasta que llegue el frente frío, cuya hora nadie conoce con exactitud (la radio dice "entre las cuatro y las seis"). **El viento no es un interruptor:** lo aleja de los campos, pero no le impide terminar una obra empezada, y él lo sabe. Cuanto más se acerca el frente, más prisa tiene y menos juega.

---

## 3. El Carroñero: personaje

### 3.1 Quién es
El Carroñero no mata para comer, o no solo. **Es un artista sádico con una inteligencia extraordinaria y un sentido del humor perverso.** Disfruta del miedo como otros disfrutan de la música: lo provoca, lo afina, lo deja crecer y lo corta en el momento justo. Juega con sus víctimas, las observa, las manipula y prepara encuentros como quien prepara una escena. Su obsesión es **el cuerpo como material**: abrirlo, rellenarlo, coserlo y colocarlo en composiciones que imitan la vida del pueblo. Cada cosecha trabaja en una obra.

No es un animal ni un monstruo genérico. **Tiene intención, gusto, paciencia y memoria.** Conoce al pueblo mejor que el pueblo a sí mismo: sus costumbres, sus rutas, sus culpas y la letra de las canciones de la radio. Lleva setenta años observándolo.

**Regla de oro del personaje:** *no mata a nadie mientras su miedo pueda crecer más.* Esa regla explica por qué deja escapar, por qué finge desaparecer y por qué vuelve. También explica cuándo deja de jugar: cuando el miedo de su víctima se apaga (resignación, calma, aburrimiento), cuando lo humillan o cuando llega el viento.

### 3.2 Cómo piensa (rasgos que guían guion, IA y animación)
| Rasgo | En la historia | En el juego |
|---|---|---|
| **Inteligencia** | Prepara la noche con semanas de antelación. La cámara de Tomás en el porche, la cinta del campo de Abel y la estación de bombeo forman un recorrido que él diseñó para los Ibarra. | Anticipa rutas, usa los atajos de los caminos de tierra, cierra salidas antes de que el jugador llegue y reutiliza lo que el jugador le enseña. |
| **Humor perverso** | Contesta golpes desde donde no puede estar. Coloca a sus obras saludando. Pone en la radio de la Siete la canción alegre del parte agrícola mientras persigue a alguien. | Tiene un repertorio de *burlas* (ver §3.4) que activa cuando el jugador se siente a salvo. |
| **Sadismo** | Prefiere el miedo prolongado a la muerte rápida. Hiere sin matar, deja ir y vuelve. Cose heridas que él mismo abrió para que la víctima viva con su firma. | El director de miedo (§9.3) le prohíbe rematar mientras la tensión pueda escalar, salvo en los estados de rabia y prisa. |
| **Manipulación** | Usa voces grabadas, objetos queridos, las cintas de Tomás y el código de golpes del pueblo para llevar a la gente adonde quiere. | Señuelos con contenido emocional: la voz de Tomás por la CB, la foto de los tres hermanos movida de sitio, la cámara grabando en un poste. |
| **Observación** | Le interesa cómo reacciona cada persona: quién huye, quién protege a quién, quién reza. Ajusta su obra a lo que ve. | Mide el miedo del jugador (§9.3) y su estilo: si se esconde, corre o se enfrenta. Prepara el siguiente encuentro contra ese estilo. |
| **Orgullo** | No soporta que le roben la Siete, que le estropeen una obra ni que alguien se ría de él. | Pasa al estado de **rabia**: deja de jugar y se vuelve directo y rápido, sin burlas. Es el momento más peligroso y también el más legible. |

### 3.3 No habla: cita
No dice ni una palabra en toda la historia. **Se comunica con lo que ha recogido de sus víctimas:**
- **Golpes:** su saludo (dos y uno), su aplauso (dos golpes lentos después de que alguien escape por poco) y su llamada (golpes que se acercan pared por pared).
- **Voces grabadas:** la Siete lleva en la cabina un radiocasete y la radio CB. Por ellos reproduce frases de las cintas de Tomás, de la radio y de víctimas anteriores, cortadas y reordenadas.
  - Ejemplo: por la CB, la voz de Tomás dice «Lucía» y luego, de otra cinta, «aquí se bajó».
  - Nunca imita voces con la garganta: **monta** las grabaciones. Es lo que hace con los cuerpos, aplicado al sonido.
- **La canción:** la canción de verano que suena en la radio de Abel en el prólogo. La tararea en un registro grave y roto mientras trabaja y la pone en la Siete cuando caza. Es su tema y nunca se usa sin él.
- **La risa:** un chasquido seco y rítmico de la garganta, como una carraca de feria. Corto, siempre a destiempo: cuando alguien tropieza, cuando una puerta no abre o cuando Lucía dice algo valiente.

### 3.4 Repertorio de comportamiento
Cada comportamiento tiene un propósito en la historia y una lectura jugable. Ninguno es invencible, y todos dependen de su humor y de su prisa.

1. **El juego del espantapájaros.** Cuando no lo miras, se acerca; cuando lo miras, se queda quieto como uno más. **No es una debilidad: es un juego al que él decide jugar**, y lo deja en cuanto le aburre. Si lo miras demasiado tiempo, inclina la cabeza despacio para que sepas que sabe que lo has visto, y la quietud se acaba.
2. **Persecución sin captura.** Persigue a distancia exacta, la justa para que la víctima oiga sus pasos. Si la víctima se cansa y se rinde, él se detiene: no le interesa. Si corre, la deja ganar terreno. Sirve para conducirla adonde quiere.
3. **La falsa desaparición.** Deja el camión con la puerta abierta y el motor en marcha, vacío. Hace silencio total durante un minuto o deja de contestar golpes. **Cuando la víctima se relaja, reaparece en el lugar que ella acaba de comprobar.** Nunca se teletransporta: siempre hay una ruta física que el jugador puede reconstruir después (el tejado, la acequia, el maíz).
4. **Burlas.**
   - Imita la postura de Lucía al otro lado de un cristal: si ella se agacha, él se agacha.
   - Aplaude con golpes.
   - Deja un objeto que ella ha perdido justo donde lo va a ver.
   - Enciende los faros de la Siete y los apaga al ritmo de la canción.
   - Coloca una de sus obras mirando en la dirección en la que Lucía tendrá que volver la cabeza.
5. **Encuentros preparados.** Antes de un encuentro clave **prepara el escenario**: mueve una obra, apaga una luz, deja la cámara de Tomás grabando sobre un poste apuntando al pasillo. El jugador puede encontrar la escena antes de que se active y adivinar lo que viene; eso también le divierte a él.
6. **La marca.** Cuando elige a alguien, toma algo personal y se lo devuelve a su familia o a la propia víctima, en el sitio y momento exactos para que vuelva. **La cámara de Tomás en el porche de los Ibarra, un año después, es su invitación.** Lo calculó con la fecha del aniversario.
7. **Heridas con firma.** Cuando quiere dejar vivo a alguien con un mensaje, lo abre y lo cose con cordel de empacar, con puntadas perfectas (ver Celso, §4).
8. **La Siete.** Conduce con intención, pero no como un humano:
   - lleva las luces apagadas y las enciende de golpe para deslumbrar;
   - no frena en las curvas: las toma con la masa;
   - se detiene a distancia con el motor en marcha y la canción sonando;
   - empuja a sus presas lejos de la gente, hacia los campos y hacia los escenarios que ha preparado.
   - **No quiere estrellar a nadie en el asfalto:** lo destrozado no le sirve para trabajar.
   - **Límite:** dentro de la cabina el diésel lo deja medio sordo y no puede usar las alas, así que para atrapar a alguien tiene que salir. El camión se puede dañar, atascar, volcar o robar.

### 3.5 Lo que no puede hacer y por qué (las debilidades)
Todas nacen de su cuerpo o de su carácter. Ninguna garantiza nada.
| Límite | Razón | Lectura jugable | Por qué no se puede explotar |
|---|---|---|---|
| **Luz directa en los ojos** | Sus ojos son de noche: medio segundo de deslumbramiento. | Da tiempo para cerrar una puerta o dar un volantazo. | Revela al jugador. Repetida, la tolera mejor, y la toma como una ofensa: activa una burla o la rabia. |
| **Agua en movimiento** | Le tapa el oído y empapa las membranas de las alas. No le gusta trabajar en desventaja. | Canales, compuertas y pivotes dan tiempo y ruido. | Se sienta en la orilla a esperar y deja que la víctima crea que está a salvo. **La cruza** cuando el miedo de la víctima se relaja, cuando tiene prisa por el viento o cuando está furioso. El agua de un pivote o una compuerta se acaba. |
| **Aburrimiento** | Una táctica repetida le aburre. | Lo que funcionó una vez puede funcionar otra. | A la tercera la castiga: revisa primero el escondite usado y rodea el señuelo para buscar al que golpeó. |
| **Orgullo** | No tolera la humillación. | Robarle la Siete o estropear una obra lo saca de su juego y lo vuelve predecible (va directo). | En rabia es más rápido, no juega y no deja escapar. Provocarlo es una apuesta. |
| **El viento y el alba** | Sin campo quieto pierde su escenario; antes del día busca un lugar alto y cerrado. | El frente frío es el reloj de la noche. | No llegan a una hora exacta, y antes de irse tiene más prisa y es más brutal. |
| **No se le puede matar** | Se le puede herir con un vehículo, una caída o una máquina. | Herido se retira. | Vuelve más tarde con rabia y con una idea nueva. |

### 3.6 El taller (dirección de arte de horror corporal, original)
Su guarida es **la desmotadora de algodón abandonada de 1926** a las afueras de Gilead: la nave de las desmotadoras, la prensa de balas, el foso de semillas y la oficina del capataz. Lo que hay dentro es lo que él es.
- **Materiales:** algodón en rama, arpillera de sacos de semilla, cordel de empacar, alambre de balas, las sierras circulares de las desmotadoras y agujas de colchonero. Todo es del pueblo y todo tiene un uso agrícola, retorcido.
- **El oficio:** sus obras están hechas con **una pulcritud insoportable**: puntadas regulares, simetría y rellenos de algodón limpio. No hay salpicaduras gratuitas. El horror está en el cuidado y en la intención, no en la cantidad de sangre.
- **Las composiciones** imitan la vida de Harrow como la ve él:
  - una **mesa de domingo** de balas de algodón con una familia cosida sentada a ella, con las manos unidas para bendecir la mesa;
  - un **coro** de espantapájaros en las gradas de la oficina, con las bocas cosidas en distintas notas;
  - un **pivote de riego** de juguete hecho con brazos;
  - un **retablo de la cosecha** con figuras de varias décadas, cada una con la ropa de su época, que permite leer setenta años de historia del pueblo pared por pared.
- **La obra de este año:** **tres sillas** de cocina frente a una ventana que da a la FM 9. En la primera está sentada una figura terminada, con una chaqueta vaquera como la de Tomás y la cara cubierta por un saco de arpillera. Las otras dos sillas están vacías y tienen las patas atadas con cordel nuevo. En la pared, clavada con una aguja de colchonero, está la foto de los tres hermanos de la taquilla de Tomás. **Es la obra para la que ha traído a los Ibarra.**
- **Luz y sonido:** lámparas de trabajo colgadas con alambre, polvo de algodón suspendido en el aire, el zumbido de un generador, y en una radio de pilas sobre la prensa, siempre, **la canción**.
- **Límites de contenido:** horror implícito y de composición. No se muestra el acto de cortar en pantalla. Desmembramientos y órganos van fuera de cuadro o cubiertos por arpillera y algodón. Se busca que el jugador entienda y se le hiele la sangre, no el shock gratuito. Se prevé una opción de "contenido gráfico reducido" que sustituye las figuras humanas por siluetas de arpillera.

### 3.7 Cómo se expresa (animación y sonido, sin tocar el modelo)
- **Modelo, vestimenta y texturas:** los originales aprobados, sin añadidos. No lleva ropa de víctimas, accesorios nuevos ni cambios de silueta. Toda la personalidad sale de la animación, el sonido y la puesta en escena.
- **Lenguaje corporal:**
  - Cabeza ladeada con lentitud, como quien escucha un chiste.
  - Dedos que tamborilean dos veces en la chapa.
  - Postura erguida y teatral cuando se deja ver, y encogida y paciente cuando espera.
  - Manos que se mueven con precisión de costurero.
  - Alas plegadas que se abren un poco cuando se divierte, como un escalofrío de gusto.
  - Imita gestos de sus víctimas con un retraso exacto de medio segundo.
- **Expresión facial:** dentro de lo que permite el rig aprobado, sin modificarlo. Si un gesto no cabe en los controles existentes, se expresa con la cabeza, las manos y las alas, nunca con un rediseño.
- **Ritmo de movimiento:** pasea; nunca corre si no está furioso o con prisa. Cuando corre, el cambio de ritmo asusta por sí solo.
- **Sonidos firma:** la risa de carraca, el tarareo de la canción, la respiración nasal al oler un objeto querido, la aguja atravesando arpillera, los golpes y las voces montadas en la radio.
- **Estados emocionales visibles** (para animación y IA): *curiosidad*, *diversión*, *puesta en escena*, *caza*, *rabia* y *prisa* (viento o alba). Cada uno tiene su postura base, su ritmo y su paleta de sonidos, y el jugador aprende a leerlos.

### 3.8 Cómo se le ve
Primero por el sonido y por sus obras. Después como silueta inmóvil a distancia. Luego, partes: un ala, unas manos sobre el cristal, el peso sobre un techo, la cabeza inclinada al otro lado de una ventana. Su cuerpo entero aparece por primera vez al final del acto II, sentado en la orilla del canal, mirando. **Nunca se muestra como jefe de videojuego. Se muestra como un anfitrión.**

---

## 4. Personajes

### Lucía Ibarra · 24 · protagonista jugable
- **Quién es:** estudia enfermería en Lubbock. Es pragmática, controladora y está cansada. Vuelve a Gilead lo menos posible.
- **Su secreto:** hace un año, en la gasolinera cerrada de la FM 9, discutió con Tomás, lo dejó allí ("Si quieres volver andando, vuelve andando") y él no llegó a casa. Nunca se lo ha contado a nadie.
- **Por qué viene esta noche:** su madre la llamó. Nico encontró en el porche la cámara de Tomás y quiere buscar el campo que aparece en la cinta. Lucía viene para impedírselo y, en el fondo, para verlo.
- **Arco:** de "salvar lo que se pueda" a "no vuelvo a dejar a nadie", aunque cueste.
- **Actuación:** habla en frases cortas, con humor seco. Cuando tiene miedo baja la voz en lugar de gritar. Sus manos tiemblan después del peligro, no durante.

### Nico Ibarra · 19 · acompañante
- **Quién es:** filma todo con la cámara de Tomás y habla para no pensar. Cree que Tomás se fue a propósito porque es más soportable que lo contrario.
- **Por qué viene:** la cinta del porche. Está convencido de que es un mensaje de Tomás.
- **Arco:** de mirar el mundo a través del visor a actuar sin él. En el acto V suelta la cámara para ayudar a otro.
- **Actuación y juego:** lleva el mapa y la linterna, y se agarra físicamente durante la persecución. A pie es un compañero con IA, estado de miedo y opinión propia: puede negarse, adelantarse o quedarse quieto.

### Tomás Ibarra · 27 cuando desapareció · ausente
- **Quién era:** se quedó en el pueblo y trabajaba en el distrito de aguas, en la estación de bombeo, con contratos de temporada en la cuadrilla de los Velasco.
- **Qué descubrió:** la costumbre, y empezó a grabarla.
- **Cuándo desapareció:** la última noche de la cosecha de 2002, poco después de que Lucía lo dejara en la gasolinera.
- **Destino:** **incierto hasta el acto VI.** El jugador encuentra rastros que admiten varias lecturas (sigue vivo, huyó, se lo llevó, se sacrificó). La verdad de guion está en §7, reservada.

### Abel Duarte · 61 · protagonista del prólogo
- **Quién es:** regador viudo, que ha trabajado cuarenta cosechas para los Velasco. Es el mejor amigo de Celso desde la infancia.
- **Su culpa:** ha vestido espantapájaros para la costumbre al menos seis veces, y con él lo hizo Tomás el año pasado. Lo sabe, reza y nunca preguntó.
- **Esta noche:** descubre que la ropa que le toca colgar es la suya.

### El conductor de la Siete · El Carroñero (revelado al final del acto I)
- **Lo que ve el jugador durante la persecución:** luces, motor, polvo y una silueta detrás del cristal sucio, encorvada, demasiado alta para la cabina. La luz del salpicadero no le alcanza la cara.
- **La primera lectura:** el jugador puede pensar que es un hombre del pueblo; Nico pregunta si es Abel. La silueta escucha la pregunta por la ventanilla abierta, ladea la cabeza y sube el volumen de la canción.
- **Por la radio CB:** el camión solo emite dos golpes.
- **Su intención real:** no es cerrarles el camino al pueblo, sino **llevarlos** por el recorrido que preparó: el campo de Abel, la carretera y la estación donde Tomás desapareció. Los Ibarra no huyen de él: van exactamente adonde él quiere.
- **La revelación:** al final de la persecución abandona la cabina en marcha y salta a la caja de la pickup (§6.1, I-e). El misterio deja de ser *quién* conduce y pasa a ser *qué* es, *por qué tiene un camión* y *quién le deja la carretera libre*.

### Celso Velasco · 58 · antagonista humano secundario (revelado en el acto IV)
- **Quién es:** dueño de la cuadrilla de riego, concejal, diácono de San Isidro y hombre respetado.
- **Qué cree:** que la costumbre ha salvado al pueblo durante setenta años.
- **Qué hizo esta noche:** eligió a Abel, porque enfermo y sin familia "era lo más justo", y no ha dormido desde entonces.
- **Su herida:** volvió al campo de Abel después de que pasara la Siete, "para rezarle". Despertó en el suelo con el antebrazo abierto de la muñeca al codo **y cosido con cordel de empacar, con puntadas perfectas**. No se lo hizo él. Es la firma del Carroñero: *te he visto y te dejo vivir, por ahora*.
- **Qué hace contra los Ibarra:** nada con sus manos, y eso es lo peor. Corta la corriente del pivote de Abel para que el agua no lo proteja. Pide al condado que cierre el puente del canal "por obras". Avisa al despachador de que esta noche hay marcados en la FM 9 y nadie debe mandar ayuda. Cree que la Siete sigue a los marcados y que, si los hermanos llegan al pueblo, la traerán a las casas.
- **Cómo funciona como espejo:** es Lucía si hubiera elegido no mirar nunca. **No es un villano de película:** reza, llora y aun así cierra la barrera.

### Inés Varela · 22 · aliada
- **Quién es:** camarera del Last Light, de El Paso. Llegó hace dos veranos y alquila la caravana de Abel.
- **Por qué está en peligro:** Abel no volvió a cenar; ella salió a buscarlo, vio pasar la Siete hacia la desmotadora abandonada, la siguió y cayó al foso de semillas.
- **Cómo es:** lista y sarcástica, y la única que dice en voz alta lo que el pueblo hace.
- **Función dramática:** es la primera persona a la que sería fácil abandonar.

### Ayudante Marta Reyes · 45 · ambigua
- **Quién es:** la única agente de guardia esa noche. Nació en Gilead y sabe más de lo que admite.
- **Qué hace:** cumple la costumbre "para que nadie más salga herido". En el acto III encierra a los hermanos en la capilla "por su seguridad".
- **Su giro:** en el acto IV puede cambiar de bando, según lo que el jugador le muestre y cómo la trate.

### Personajes de fondo
- **Pilar Velasco, 86:** madre de Celso y la única que recuerda 1931.
- **"Radio Harrow" KHRW:** locutor del parte agrícola y meteorológico. Es la voz de la normalidad.
- **El despachador:** voz en los teléfonos del distrito.

---

## 5. Estructura y duraciones

Las duraciones son de juego medio, explorando sin prisa; los rangos dependen de la libertad del jugador.

| Bloque | Acto | Lugar | Duración |
|---|---|---|---|
| **Apertura** | Prólogo · *La ropa de Abel* | Pivote y caseta de bombeo de Abel | 4–5 min |
| | I · *FM 9* | Carretera, gasolinera, campo de Abel, persecución | 10–14 min |
| | II · *La estación* | Estación de bombeo del distrito | 18–24 min |
| | **Total de la apertura** | | **32–43 min** |
| **Noche** | III · *Lo que hay debajo* | Capilla de San Isidro y desmotadora abandonada | 30–40 min |
| | IV · *El pueblo cierra las puertas* | Gilead, Last Light, casa Velasco | 35–45 min |
| | V · *Los campos* | Maizales, pivotes, canal | 35–45 min |
| | VI · *Norther* | Elevador de grano | 20–30 min |
| | **Total de la campaña** | | **152–203 min (2,5–3,4 h)** |

**Corte vertical** (equivale al encargo de ROAD_OPENING_RESET): prólogo más acto I hasta el desvío a la estación, **14–19 min**. Es la primera pieza que se produce en Unreal. Las cifras de 6–10 min del documento de reset y de 8–12 min de la v1 se refieren a una apertura más corta que ya no existe; esta tabla las sustituye.

---

## 6. La apertura, escena a escena

Cada escena indica **qué ocurre**, **por qué ocurre** (razón narrativa y emocional) y **cómo se juega o se filma**. Los diálogos van en ES / EN.

### 6.0 Prólogo · La ropa de Abel
**Hora:** 19:10, sol rasante y aire inmóvil, con polvo dorado suspendido. **Control:** Abel en primera persona, sin HUD.

**Por qué esta escena:**
- Mostrar la costumbre desde dentro, a través de un hombre que la ha practicado.
- Presentar al Carroñero como personaje desde el primer minuto: no ataca, **juega**. Abel muere porque a él le divierte cómo tiene miedo un hombre que creía conocer las reglas.
- Demostrar que la costumbre no protege a nadie, ni siquiera a quien la cumple.
- Plantar los espantapájaros, los golpes, el agua, el viento y la Siete en cuatro minutos, sin explicar ninguno.

1. **El final del trabajo.** El último camión de grano se aleja hacia Gilead por el camino de tierra; el polvo queda colgando porque no hay viento. Abel está solo con su camioneta, el pivote de riego y la radio sobre el capó (KHRW: precios del sorgo, sequía y "frente frío antes del amanecer, por fin").
   - *Juego:* el jugador detiene el pivote desde el cuadro eléctrico. El motor se apaga y el silencio pesa más que el ruido.
   - *Actuación:* Abel tararea, desafinado, la canción de la radio. Le cuesta agacharse.
2. **El encargo.** En la caja de la camioneta hay un fardo de arpillera atado con cuerda de embalar y una nota con la letra de Celso: «Gracias por todo, compadre. Dios te lo pague.» Abel sonríe: cree que es el espantapájaros de la costumbre que le toca colgar este año. Lo ha hecho seis veces.
   - *Juego:* el jugador lleva el fardo hasta el poste del linde, donde ya hay otros tres espantapájaros de familias vecinas.
3. **La ropa.** Al abrir el fardo aparecen **su camisa de franela, la que "perdió" la semana pasada en el comedor de la cuadrilla, y su gorra de la cooperativa**. Abel tarda en entender, y el jugador con él: la cámara no subraya nada, solo sus manos que se detienen.
   - **Abel:** «No… Celso, no.» / "No… Celso, no."
   - *Actuación:* no hay grito. Se sienta en el suelo con la camisa en las manos y mira hacia Gilead, donde se encienden las primeras luces. Prueba con el walkie de la cuadrilla.
   - **Abel:** «Celso. Contesta, cabrón. Contesta.» / "Celso. Answer me, you son of a bitch. Answer me."
   - La respuesta del canal son **dos golpes** y luego nada. *(El jugador no sabe aún que es el código del pueblo.)*
4. **La cuenta.** Abel vuelve a contar los espantapájaros del linde, como le enseñó su padre. Tres. El sol baja un grado. Uno, dos, tres… y un cuarto, más lejos, en contraluz, en un sitio donde no hay poste.
   - *Juego:* es el juego del espantapájaros (§3.4.1), y él lo está jugando con Abel. El jugador puede mirar cuanto quiera: el cuarto no se mueve. **Si aparta la mirada y vuelve, está diez metros más cerca.** Nunca se le ve moverse. Si el jugador lo mira fijamente mucho tiempo, la cabeza del cuarto espantapájaros **se inclina despacio hacia un lado**, como quien escucha un chiste. Luego vuelve a su sitio.
   - **Abel:** «Todavía hay luz. Todavía hay luz…» / "There's still light. There's still light…"
5. **El agua.** Abel recuerda lo que decía su padre ("no le gusta el agua que corre") y vuelve corriendo al cuadro para arrancar el pivote. Los aspersores sueltan una cortina de agua que avanza despacio por el campo, y Abel camina bajo ella, empapado.
   - *Por qué:* plantar la regla del agua y su fragilidad.
   - *Juego:* el jugador debe mantenerse bajo el brazo del pivote, que se mueve a paso humano. Fuera del agua, el maíz cruje en algún sitio, siempre a la misma distancia. Él camina junto a la cortina de agua, al ritmo de Abel, **acompañándolo**. Cuando Abel se detiene, él se detiene. Desde el maíz llega el tarareo grave de la canción de la radio.
6. **La avería.** El pivote se detiene con un chasquido: alguien ha cortado la corriente en el transformador del camino. Al fondo, en el camino de tierra, se encienden un instante los **faros de trabajo de un camión cisterna** y se vuelven a apagar. Abel reconoce la forma. **Abel:** «La Siete. Dios mío, la Siete.» / "Number Seven. God, it's Number Seven." Abel deja de oír el agua y empieza a oír **otra cosa respirando en el maíz, a su izquierda, a la altura de su cabeza**.
7. **La caseta.** Abel corre a la caseta de la bomba. La puerta no cierra: el pestillo está doblado **hacia fuera**, desde hace tiempo. El jugador sujeta la puerta con el cuerpo. Abel, temblando, hace lo que le enseñaron de niño: **golpea dos veces la chapa para saber dónde está**.
   - Llega **un golpe**, desde dentro de la caseta, en la oscuridad detrás de él. Después, la risa: un chasquido seco de garganta, como una carraca de feria.
   - *Cámara:* el jugador conserva el control. Si se gira, la linterna de Abel ilumina un instante algo de pie, demasiado alto para el techo, con la cabeza ladeada contra las vigas. **Si no se gira, no lo ve nunca.** Las dos versiones terminan igual.
8. **Fuera.** El único plano no jugable del prólogo es un plano fijo exterior, a la altura del maíz:
   - La puerta de la caseta se abre despacio sobre la oscuridad.
   - Una figura alta sale de la caseta y se detiene en el poste del linde. Sus manos trabajan un momento: el espantapájaros vacío que Abel no quiso vestir ahora lleva **la camisa de franela y la gorra de Abel**, con el brazo atado en alto, **saludando hacia la carretera**, y la radio colgada del cuello. Es su chiste: completa la costumbre del pueblo con la ropa del hombre que la practicaba.
   - Luego vuelve a la caseta y sale cargando al hombro un fardo de arpillera del tamaño de un hombre. Camina sin prisa hacia el camino y se ve de espaldas, a contraluz, sin rasgos. Sube el fardo por la escalerilla de la cisterna y lo deja caer por la escotilla. El depósito suena hueco.
   - La figura entra en la cabina. El camión se aleja **sin luces**.
   - El pivote vuelve a arrancar solo cuando alguien restablece la corriente desde el transformador, y el agua avanza sobre la camioneta vacía.
   - La radio, ahora colgada del espantapájaros que saluda, termina la canción y el locutor dice: «…y no olviden: viernes de cosecha, ventanas cerradas.»
   - **Título: THE SCARECROW.**

### 6.1 Acto I · FM 9
**Hora:** 19:45, el mismo atardecer visto desde la carretera. **Vehículo:** pickup de la tienda Ibarra, con dos balas de paja y una lona en la caja.

**Por qué este acto:**
- Mostrar a los hermanos antes del miedo, para que el miedo les cueste algo.
- Hacer que el jugador conduzca en calma el tiempo suficiente para sentir la carretera como un lugar real.
- Convertir la cinta del porche en una pregunta que los lleva al campo de Abel.
- Introducir una amenaza mecánica sin rostro.

**I-a · La cinta del porche (en marcha, 3–4 min de conducción libre).** Nico reproduce en el visor la cinta que apareció en el porche: un campo de noche, un pivote y espantapájaros. Dura cuatro minutos y no pasa nada en ella. Al final, algo tapa el objetivo y se oyen dos golpes sobre la cámara.

El diálogo se dispara por posición en la carretera y por lo que hace el jugador, nunca por un temporizador. Si el jugador para, la conversación también se detiene.

| Momento | ES | EN | Por qué |
|---|---|---|---|
| Salida de la gasolinera | **Nico:** «Mira el poste. El de la izquierda tiene un trapo azul. Es este campo, Lucía. Está aquí.» **Lucía:** «Hay diez mil campos con un poste.» | **Nico:** "Look at the post. The left one has a blue rag. It's this field, Lucía. It's out here." **Lucía:** "There's ten thousand fields with a post." | Fija la búsqueda. |
| Km 3 | **Lucía:** «¿Por qué la cámara iba a aparecer en el porche, Nico? ¿Quién la iba a dejar?» **Nico:** «Él.» **Lucía:** *(silencio)* | **Lucía:** "Why would the camera show up on the porch, Nico? Who'd leave it?" **Nico:** "Him." **Lucía:** *(silence)* | La esperanza de Nico frente a la culpa de Lucía. |
| La gasolinera cerrada (km 6) | **Nico:** «Aquí lo dejaste, ¿verdad?» **Lucía:** «Aquí se bajó.» **Nico:** «Mamá dice que lo dejaste.» **Lucía:** «Mamá no estaba.» | **Nico:** "This is where you left him, right?" **Lucía:** "This is where he got out." **Nico:** "Mom says you left him." **Lucía:** "Mom wasn't there." | Primera grieta del secreto. |
| Espantapájaros en los lindes | **Nico:** «¿Por qué aquí plantan tantos? Si ya no queda nada que comer.» **Lucía:** «Abuela decía que no son para los pájaros.» **Nico:** «¿Y para qué son?» **Lucía:** «No me acuerdo.» *(Sí se acuerda.)* | **Nico:** "Why do they put up so many? There's nothing left to eat." **Lucía:** "Abuela used to say they're not for the birds." **Nico:** "Then what for?" **Lucía:** "I don't remember." *(She does.)* | Siembra la mitología con la voz de la familia. |

**I-b · El campo de Abel.** El pivote está regando y no hay nadie. La camioneta tiene la puerta abierta. En el poste hay un trapo azul y, junto a él, un espantapájaros con camisa de franela y gorra que **saluda hacia la carretera** con el brazo atado en alto. Lleva una radio colgada del cuello que sigue sonando.
- *Por qué así:* él sabía que la cinta los traería aquí. El espantapájaros que saluda es **su bienvenida**.
- *Por qué:* es el campo de la cinta. La búsqueda de Nico tenía sentido, y eso es peor.
- *Juego:* frenar es opcional y nadie obliga a nada.
  - **Si Lucía para:** Nico baja a filmar. Lucía puede apagar la radio, encontrar la nota de Celso en el suelo de la cabina (firmada solo «C.») y ver huellas de bota que entran en la caseta y no salen.
  - **Si no para:** Nico filma por la ventanilla.
- *Detalle clave:* en el visor, entre el maíz, al fondo, se ve un espantapájaros que a simple vista no está. Nico rebobina y ya no aparece en la cinta. *(Es él, de pie, antes de volver al camión.)*
  - **Nico:** «Lucía. En la cinta no está. Lo estoy viendo ahí y en la cinta no está.» / "Lucía. It's not on the tape. I'm looking right at it and it's not on the tape."
  - **Lucía:** «Sube al carro. Ya.» / "Get in the truck. Now."

**I-c · Faros.** Cuando arrancan, unos faros de trabajo se encienden en el camino de tierra que hay detrás de ellos, a 200 metros. El vehículo estaba allí, parado y a oscuras, mirando. El motor diésel se oye antes de verlo.
- *Por qué:* la amenaza ha estado viendo cómo encontraban el campo. Es de origen desconocido y llega con intención. Lucía reconoce el tipo de camión (una cisterna del distrito, como la que conducía Tomás) y eso la desarma un segundo.
- *Juego:* el vehículo sale a la FM 9 detrás de ellos y se queda a 40 metros. Si Lucía acelera, acelera; si frena, frena; si se aparta al arcén, se detiene detrás con los faros encendidos y no baja nadie. La radio de la pickup, que está en el canal CB del pueblo porque es la radio de la tienda, emite **dos golpes**.
  - **Nico:** «¿Quién es? ¿Por qué no nos adelanta?» / "Who is that? Why won't he pass?"
  - **Lucía:** «Pon el seguro.» / "Lock your door."
  - Si el camión se pone en paralelo, se ve una silueta encorvada contra el techo de la cabina y un brazo apoyado en la ventanilla **demasiado largo, con el codo doblado en un sitio que no es el codo**. Por la ventanilla abierta llega la canción de la radio de Abel, a todo volumen. **Nico:** «¿Es el señor Abel? ¡Señor Abel!» / "Is that Mr. Abel? Mr. Abel!" La silueta no gira la cabeza. Los dedos del brazo largo tamborilean **dos veces** sobre la puerta.

**I-d · La persecución (sistémica, 4–6 min).** El camión no quiere estrellarlos: **quiere llevarlos**. Los aparta del pueblo y los empuja hacia el camino de la estación de bombeo, donde los espera la siguiente escena que preparó (§3.4). El jugador lo intuye si se fija: el camión solo ataca cuando la pickup va hacia el pueblo, a veces apaga los faros y conduce a oscuras, lo que ningún hombre haría a esa velocidad, y **juega**.
- *Su repertorio en la carretera:*
  - **Persecución sin captura:** se queda a la distancia exacta.
  - **Falsa desaparición:** apaga las luces y se mete por un camino de tierra. Un minuto después reaparece **delante de ellos**, parado en el cruce con los faros encendidos, porque conoce los atajos.
  - **Burla:** enciende y apaga los faros al ritmo de la canción, y golpea dos veces el micrófono de la CB cuando Lucía se libra de un golpe.
- *Intenciones de la IA (ver §9.3):*
  - adelantar y bloquear el carril en dirección a Gilead;
  - empujar en paralelo hacia los caminos de tierra;
  - retirarse si la pickup va hacia los campos.
- *Física:* masa de 9 t contra 1,85 t. Cada contacto nace de la geometría y de la velocidad relativa; no hay golpes guionizados.
  - un roce cambia la trayectoria;
  - un golpe en el paragolpes trasero desestabiliza;
  - un impacto en la aleta trasera provoca un giro.
- *Nico* reacciona en proporción al impulso real:

| Evento físico | ES | EN |
|---|---|---|
| Roce leve | «¡Nos ha tocado!» | "He clipped us!" |
| Golpe fuerte trasero | grito físico, se golpea contra el reposacabezas. «¡¿Qué quiere?!» | "What does he want?!" |
| Derrape recuperado | «Vale. Vale. Sigue, sigue.» | "Okay. Okay. Keep going." |
| Camión en paralelo | «¡Izquierda! ¡Está a tu izquierda!» | "Left! He's on your left!" |
| Pickup hacia el pueblo | «¡No nos deja ir al pueblo! ¡¿Por qué no nos deja ir al pueblo?!» | "He won't let us get to town! Why won't he let us get to town?!" |

- *Salidas reales:*
  1. **Insistir hacia Gilead:** el camión escala la presión. Un jugador hábil puede ganar terreno hasta el puente del canal (km 20), pero el puente está cortado con vallas de obra (puestas esta tarde por el condado: otra señal de complicidad). Hay que volver y cruzarse con el camión de frente.
  2. **El camino del distrito de aguas** (km 14): tierra estrecha entre acequias, hacia la estación de bombeo donde trabajaba Tomás. Lucía lo conoce: lo recorría para llevarle la comida. Es la salida principal.
  3. **Salir al campo (fallo recuperable):** la pickup queda en el maíz. El camión se detiene en la carretera con los faros sobre el campo, como un foco, y no baja nadie. El jugador debe volver a la carretera mientras el maíz cruje alrededor, porque el ruido del motor ha atraído **otra cosa**. Tras un segundo fallo, la pickup queda dañada y la escena continúa en I-f desde otra entrada.

**I-e · El salto.** Es el momento de la criatura del acto. Ocurre en el tramo largo antes del km 14, cuando el camión lleva un minuto pegado a la aleta trasera y no consigue sacarlos del asfalto.
1. **La puerta del camión se abre en marcha.** Con los dos vehículos en paralelo, a 80 km/h, la figura de la cabina sale por la ventanilla. Se despliega más alta de lo que cabía dentro y trepa al techo de la cabina.
   - *Por qué:* no porque el camión no baste, sino porque **quiere verles la cara de cerca**. Es la revelación, y también una exhibición: el conductor nunca fue un hombre, y quiere que lo sepan.
   - El camión sin conductor sigue recto, pierde el carril y se va a la cuneta levantando una nube de polvo. Esa física es simulada y distinta en cada partida.
2. Por la ventanilla, a dos metros de Lucía, la ve agachada en el techo del camión, contra el cielo morado, con las alas a medio abrir para equilibrarse. Mira a Lucía y **ladea la cabeza**.
3. **Salta a la caja de la pickup.** La suspensión trasera se hunde de verdad con su peso, la dirección se vuelve ligera, una bala de paja sale despedida y la lona se rasga. Por la ventanilla trasera aparecen unas garras sobre el cristal y una respiración que empaña el vidrio.
   - *Juego:* no hay QTE. Lucía tiene el coche y la física.
     - Frenar en seco lo desplaza hacia la cabina.
     - Un volantazo lo hace agarrarse a la batea.
     - El guardaganado del camino de tierra lo sacude.
   - **No intenta entrar.** Pega la cara al cristal trasero, a un palmo de la nuca de Nico, y lo mira mientras Nico grita. Golpea el cristal dos veces con la uña, muy suave, y espera. Si Nico, temblando, responde con un golpe, **la risa de carraca** se oye a través del vidrio.
   - Se va cuando quiere, a los pocos segundos: **la noche es larga y esto era solo el saludo**. Antes de saltar al maíz arranca la antena de la radio. *(Volverá a aparecer en el acto II, atada al pomo de la puerta de la estación con cordel de empacar.)*
   - **Nico** (mirando atrás, sin cámara): «Iba conduciendo. Lucía, eso iba conduciendo.» / "It was driving. Lucía, that thing was driving."
   - **Lucía:** «Ya lo sé. Ya lo sé, mijo.» / "I know. I know, mijo."

**I-f · El desvío.** Lucía toma el camino del distrito. Por el retrovisor, lejos, en la cuneta, los faros de trabajo de la Siete se encienden de nuevo: **ha vuelto a la cabina**. Si el radiador está roto, el vapor sale por el capó. El motor se ahoga junto al canal de la estación y llega el silencio. Respiran.
- *Actuación:* Lucía no puede soltar el volante. Nico le pone la mano encima.
- **Fin del control de conducción; fin del corte vertical.**

### 6.2 Acto II · La estación
**Hora:** 20:30, crepúsculo azul. **Control:** Lucía a pie, con Nico como compañero.

**Por qué este acto:**
- Llevar a los hermanos al último lugar donde Tomás fue visto.
- Darles la primera evidencia de que la costumbre existe.
- Enseñar al jugador a convivir con la criatura sin herramientas seguras.
- Terminar con una traición que lanza la noche.

**El lugar (diseño original):** estación de bombeo del distrito de aguas de Harrow, construida en 1958 en ladrillo y hormigón. Incluye:
- la sala de bombas, la sala de control con teléfono y cuaderno de turnos, y los vestuarios;
- un molino de viento de hierro, parado;
- compuertas al canal, un depósito elevado y un cobertizo de herramientas;
- alrededor, maíz sin cosechar y acequias secas.

1. **Curarse.** Lucía cura la ceja de Nico con el botiquín de la sala de control. Es la primera escena íntima en calma.
   - *Por qué:* enseña quién es Lucía cuando no tiene miedo.
   - **Nico:** «Tú sabías lo de los espantapájaros.» **Lucía:** «Abuela contaba cosas. Yo tenía ocho años.» **Nico:** «¿Qué cosas?» **Lucía:** «Que si cuentas uno de más, no lo vuelvas a contar.»
   - EN: "You knew about the scarecrows." "Abuela used to tell stories. I was eight." "What stories?" "That if you count one too many, don't count again."
2. **El teléfono.** La línea funciona. Contesta el despachador del condado. Cuando Lucía dice "una cisterna del distrito nos sacó de la FM 9", hay un silencio largo.
   - **Despachador:** «¿Dónde están exactamente?… Quédense ahí dentro. No salgan. Mando a alguien.» / "Where are you exactly?… Stay inside. Don't go out. I'm sending someone."
   - Antes de colgar se oyen **dos golpes** en la línea. Lucía golpea dos veces el auricular sin pensar, y **un golpe responde desde el tejado de chapa**, encima de ellos. Ahora el jugador sabe que hay golpes humanos y golpes que no lo son, pero no cuál es cuál.
3. **El cuaderno de turnos.** En los vestuarios está la taquilla de Tomás, con su nombre escrito en cinta adhesiva. Dentro hay su ropa de trabajo, una foto de los tres hermanos y el cuaderno de turnos, que el distrito no se llevó. Las anotaciones de la noche del 4 de octubre de 2002 están escritas con su letra:
   - «21:10 C.V. dice que esta noche la estación se queda sin turno y que no abra compuertas. No da razón.»
   - «23:05 Ha entrado una cisterna por el camino de servicio. Número 7. La 7 la robaron en el 77. Llena en la toma 3 y se va. No he visto al chófer.»
   - «23:40 Abro compuertas 2 y 3. Hay alguien en el linde del km 14.»
   - «00:15 Voy a por él.»
   - Las siguientes líneas están escritas por otra persona: «Turno sin incidencias.»
   - *Por qué:* Tomás vio la Siete un año antes que ellos. Intentó salvar a alguien y el cuaderno no dice si lo consiguió ni qué le pasó. La mentira del distrito es la primera prueba de la complicidad.
   - **Nico:** «"Voy a por él." No se fue, Lucía. No se fue a ningún lado.» / "'Going after him.' He didn't run off, Lucía. He didn't go anywhere."
4. **La primera cinta.** Pegada con cinta adhesiva en la tapa de la taquilla hay una cinta Hi8 etiquetada «COSECHA 02». Nico la mete en la cámara y el jugador la ve en el visor. Es un plano robado desde un granero: tres hombres visten un espantapájaros con la ropa de un temporero. **Sus caras están en sombra y sus voces son irreconocibles por la distancia.** Uno dice: «Que Dios nos perdone, pero mejor él que uno de los nuestros.» Luego se oye la voz de Tomás, cerca del micrófono: «Lo hacen todos los años. Todos. Y le llaman costumbre.» / "They do it every year. Every one of them. And they call it custom."
   - *Por qué:* el jugador ya sabe qué conducía el camión, y ahora sabe que el pueblo le prepara la mesa. No sabe quiénes son esos tres hombres, y sospechará de todos.
5. **La caza en la estación (sigilo, 8–12 min).** La Siete entra por el camino de servicio con los faros apagados, como hizo hace un año. Va a la toma 3, como dice el cuaderno: el motor al ralentí y la manguera dejando caer agua dentro del depósito, para lavarlo. Luego, la puerta de la cabina, y después nada. La criatura sigue a los marcados por el tejado: chapa que cede, polvo, una sombra en el depósito elevado.
   - *Opcional y terrible:* la escalerilla de la cisterna. Si Lucía sube y abre la escotilla, ve con la linterna paja mojada, arpillera y **un fardo con la forma de un hombre y una bota de trabajo que asoma**. Es Abel. Nico se niega a mirar. No hay nada que recoger: es para saber, y cuesta tiempo y ruido.
   - *El objetivo nace de la historia:* la cinta de la taquilla nombra las compuertas, y abrirlas llenará el canal y el ruido del agua cubrirá su huida hacia la carretera de servicio. La palanca está al otro lado del patio.
   - *Juego:*
     - En el aire quieto se puede seguir su posición por el sonido.
     - La linterna de Nico lo deslumbra a corta distancia, pero lo atrae.
     - Los dos golpes lo desvían una vez.
     - El camión al ralentí enmascara el sonido de los pasos cerca de él, y también el de la criatura.
     - El maíz delata a quien corre.
     - No hay combate ni contador visible.
     - Nico puede quedarse inmóvil de miedo: hay que convencerlo (acercarse y mantener la interacción) o dejarlo y volver a por él.
     - La IA usa el aburrimiento y el repertorio de §3.4–3.5.
     - **Sus juegos en la estación:**
       - La foto de los tres hermanos de la taquilla desaparece mientras Lucía lee el cuaderno y reaparece apoyada en la ventana de la sala de control, mirando hacia dentro.
       - Por la CB de la Siete, al ralentí en la toma 3, suena la voz de Tomás, montada de dos cintas: «Lucía…» y luego «aquí se bajó». Es la manipulación más cruel de la apertura: Nico sale corriendo hacia el camión y hay que detenerlo o seguirlo.
6. **El agua.** Lucía empuja la palanca de las compuertas, que pesa: interviene el cuerpo entero y la animación responde a la resistencia real. El canal ruge y se llena alrededor de la sala de bombas.
   - Por primera vez se ve la criatura **de cuerpo entero**: en la otra orilla del canal, **sentada** en el pretil, con las piernas colgando sobre el agua, en contraluz del último resplandor azul. Mira a los hermanos con la paciencia de quien espera el siguiente acto. No cruza, por ahora: el miedo todavía está creciendo.
   - **Nico** (susurrando): «¿Por qué no cruza?» **Lucía:** «No lo sé. No le preguntes.» / "Why won't it cross?" "I don't know. Don't ask it."
   - Luego la criatura gira la cabeza hacia el camino de servicio, por donde llegan unos faros. Se levanta, **golpea dos veces el pretil, despacio, como un aplauso**, y se aleja hacia el maíz sin prisa.
7. **La patrulla.** Llega el coche de la ayudante Reyes. Es el alivio que el jugador espera.
   - **Reyes:** «Suban. Los llevo a un sitio seguro.» / "Get in. I'm taking you somewhere safe."
   - Lucía no sabe que Reyes contestó a la llamada sabiendo qué conducía el camión, ni que esperó a oír el motor de la Siete alejarse antes de venir. El jugador tampoco.
   - Cuando la patrulla sale por el camino de servicio, la toma 3 ya no tiene camión.
   - En el asiento del copiloto de la patrulla hay una gorra de la cooperativa, igual que la de Abel. **Nadie la menciona.**
   - **Punto de control:** «Estación de bombeo del distrito de Harrow» / "Harrow Water District Pump Station". **Fin de la apertura.**

---

## 7. La noche (actos III–VI)

### III · Lo que hay debajo
**Por qué:** la seguridad que ofrece el pueblo es una trampa. Lucía encuentra a alguien a quien rescatar a costa de sí misma, y el misterio de Tomás se hace más hondo, no más claro.
- Reyes los lleva a la capilla de San Isidro, a las afueras, en lugar de al pueblo. Lo hace "porque es piedra y tiene puerta de roble". Los deja dentro y cierra con llave desde fuera.
  - **Reyes:** «Hasta las seis. Lo siento de verdad.» / "Until six. I really am sorry."
  - Es la primera traición clara de alguien con uniforme.
- Desde el campanario, la única ventana a la que se llega, Lucía ve a medio kilómetro la **desmotadora de algodón abandonada** de 1926. La Siete está aparcada en el muelle de carga con la escotilla abierta. Por la radio de la patrulla, que Reyes olvidó en la sacristía, se oye a una mujer susurrar en el canal de la cuadrilla: «¿Abel? Abel, ¿eres tú? Estoy abajo.» Es Inés.
- *Por qué van:* Lucía podría quedarse encerrada hasta las seis, que es lo que el pueblo quiere. Va porque alguien está vivo. Bajan del campanario por la cuerda de la campana, que suena una vez.
- La desmotadora es **el taller** de la criatura (§3.6). Lucía recorre setenta años de sus obras: la mesa de domingo, el coro y el retablo de la cosecha. Abel está en la prensa, a medio coser, y es la primera vez que el jugador entiende qué hace con los cuerpos. Por último aparecen **las tres sillas** frente a la ventana: una figura con la chaqueta de Tomás y la cara tapada, dos sillas vacías y la foto de los hermanos clavada con una aguja de colchonero.
  - *Por qué:* es la escena central del misterio de Tomás. Lucía no puede saber si la figura es él, y no se atreve a levantar el saco; el jugador puede intentarlo, pero en ese momento llega la Siete y hay que esconderse. **La duda es parte de la obra:** él quiere que Lucía no lo sepa.
  - **Inés** está atrapada en el foso de semillas, bajo la nave, con la pierna rota. Él la dejó viva a propósito, como cebo, porque sabía que Lucía bajaría a por ella.
- **Elección I:** sacar a Inés, que tiene la pierna rota, o ir a buscar ayuda y volver.
  - Sacarla es lento y ruidoso, y la IA lo escucha.
  - Volver a por ella es más rápido, pero al regresar solo queda su zapato, y su destino se decide en el acto V según lo que haga el jugador.
- **La segunda cinta de Tomás** aparece en el regazo de la figura de la primera silla y es ambigua a propósito. **Nadie sabe si está montada.** Tomás está en los túneles y está vivo. Dice que el temporero escapó, que él no puede salir del foso y que va a "seguir el canal hasta el elevador". La cinta se corta con dos golpes.
  - *Lectura del jugador:* quizá Tomás salió; quizá no.
- **Salida:** por el canal de descarga de la desmotadora, que da al canal de riego. Hay que recorrer en la oscuridad un tramo donde el agua baja y la criatura espera. Arriba, en el muelle, la Siete arranca con la canción a todo volumen: él los deja ir, porque las sillas siguen vacías y la noche no ha terminado.

### IV · El pueblo cierra las puertas
**Por qué:** la amenaza humana tiene cara, y conocerla duele porque se entiende. El tema se pone a prueba con un culpable.
- Gilead a medianoche: todas las ventanas cerradas y espantapájaros en cada porche. Nadie abre. Desde dentro, alguien golpea dos veces la puerta: **"vete"**.
- El Last Light es el único sitio con luz. Detrás está aparcada la camioneta de Celso, con una barrera de obra del condado en la caja, la llave del transformador del pivote de Abel en el contacto y el walkie de la cuadrilla en el asiento. Es la revelación por evidencia, no por diálogo: el que cortó la luz, cerró el puente y contestó con dos golpes a Abel es un hombre.
- Dentro está **Celso Velasco**, con el antebrazo cosido con cordel de empacar en puntadas perfectas (§4). No se lo cosió él. No huye.
  - **Celso:** «Abel era mi compadre. Bauticé a su hija, que en paz descanse. Lo elegí yo, porque si no lo elegía yo, lo elegía él. Y él elige niños.» / "Abel was my compadre. I baptized his girl, God rest her. I chose him, because if I didn't choose, it would. And it chooses children."
  - Lo que Celso cree no es verdad, pero él lo cree.
- **Pilar Velasco**, la madre de Celso, cuenta 1931: la primera vez, la primera ropa y cómo el pueblo decidió que "uno de fuera" era un precio justo.
  - **Pilar:** «No lo inventamos para él. Lo inventamos para nosotros. Para poder dormir.» / "We didn't make it up for him. We made it up for us. So we could sleep."
- Reyes aparece. Según lo que el jugador le muestre (las cintas o el cuaderno de turnos) y cómo la trate, se une a Lucía o se queda en su coche con las luces apagadas.
- **Elección II:** la criatura llega al Last Light porque la costura de Celso era una cita, y viene a terminar lo que firmó. Hay que decidir si se deja a Celso fuera, aplicándole la costumbre, o se le mete dentro, arriesgando a todos.
  - No hay juicio en pantalla.
  - Las consecuencias llegan en los actos V y VI: Celso, vivo y dentro, es quien sabe arrancar el elevador.

### V · Los campos
**Por qué:** la criatura deja de rondar y caza. Nico deja de mirar para actuar.
- La Siete embiste marcha atrás la puerta trasera del Last Light, y la criatura se lleva la cámara de Tomás del cuello de Nico **con delicadeza, como quien recupera un regalo**. Es la segunda marca sobre la familia, ahora sobre Nico. Poco después, la luz roja de grabación aparece encendida en un espantapájaros en medio de un maizal de varios kilómetros. **La cámara está grabando:** él quiere tener la cara de Nico cuando llegue.
- Nico va a por ella: la cámara es lo único que le queda de Tomás. Lucía va a por Nico.
- **Juego abierto:** los campos son un espacio grande con pivotes que se pueden encender (agua en movimiento, ruido y tiempo limitado), caminos de tierra, el canal, molinos y vehículos abandonados de la cosecha, como una cosechadora. La Siete patrulla los caminos con los faros apagados. Hay muchas rutas y ninguna segura.
- **Robar la Siete:** si la criatura deja la cabina para cazar a pie, Lucía puede llevarse el camión. Es pesado y lento, el depósito vacío retumba y el olor es insoportable, pero no la pueden empujar. **Él lo persigue en estado de rabia (§3.2), sin burlas ni juego:** la persecución del acto I, invertida. Abandonarlo a tiempo es una decisión.
- **Inés:** si quedó en el túnel, aparece aquí, viva y escondida en una tolva. Rescatarla tiene un precio en tiempo y en ruido.
- **Nico encuentra la cámara.** Rebobina: la cinta tiene su propia cara, grabada mientras corría por el maizal buscándola, y al final, girado hacia la lente, **el rostro de la criatura, de cerca, ladeado**. **Nico deja la cámara en el suelo** para ayudar a Lucía o a Inés a cruzar el canal. *(Es su arco: lo hace sin que se lo pida el juego; es una escena dirigida dentro del juego abierto.)*
- A las 3:40, la radio anuncia que el frente frío "ha cruzado Amarillo". Falta poco y nadie sabe cuánto.

### VI · Norther
**Por qué:** el pueblo, el culpable y los hermanos tienen que hacer lo que la costumbre impedía: salir juntos. Y Lucía tiene que saber qué le pasó a Tomás.
- **El elevador de grano de Gilead** es el edificio más alto del condado y el lugar alto y cerrado donde la criatura pasa el día (§3.5). Lo indicaba la segunda cinta de Tomás.
- Arriba, en la galería de cintas transportadoras, está **la obra que él quiere terminar al alba**: las tres sillas, trasladadas desde la desmotadora. Allí se revela la verdad sobre Tomás.
- **El clímax:**
  - Faltan veinte minutos para el viento. Si conserva la Siete, la criatura lleva a Nico en el depósito hasta el pie del elevador, y Lucía la persigue por la FM 9: el acto I, del revés. Si perdió el camión, se lo lleva volando a ras de maíz, más despacio y herida.
  - Lucía debe llegar arriba del elevador, sacar a Nico y bajar.
  - Si Reyes es aliada, enciende las sirenas y los faros de la patrulla y llama casa por casa. Si Celso vive, arranca las cintas y los ventiladores de aireación del silo, y el ruido y el aire forzado ciegan a la criatura en el interior.
  - Cuantos más aliados se han conservado, más herramientas hay. **Sin aliados, es posible pero brutal.**
- **El frente frío llega** (4:50–5:20, según el ritmo de la partida): una pared de polvo, el viento de golpe y todos los cultivos del condado moviéndose a la vez. La criatura se retira, sin morir.

### Destino de Tomás (verdad de guion, reservada para el acto VI; propuesta)
Tomás salió del foso de la desmotadora la noche de 2002 con el temporero y lo llevó hasta el elevador. Ninguno de los dos vio el alba: la criatura los dejó llegar, porque quería que Tomás creyera que lo había salvado.
- En la galería superior del elevador, Lucía encuentra su última cinta. Tomás está herido y tranquilo, y habla a la cámara para sus hermanos. Dice que no culpa a Lucía, que se bajó de la camioneta porque quiso grabar esa noche, y que dejó la cámara a la vista "para que alguien termine de grabar".
- **La cámara del porche no la llevó Tomás: la llevó la criatura**, la semana del aniversario, con una cinta del campo de Abel grabada por él mismo. Era su invitación para completar la obra de los tres hermanos.
- **La figura de la primera silla no es Tomás.** Es el temporero que Tomás intentó salvar, vestido con la chaqueta de Tomás: el último chiste del Carroñero, que dejó a Lucía toda la noche sin saberlo.
- **No se muestra el cuerpo.** La certeza es emocional, no forense. *(Ignacio puede decidir mantener una puerta abierta para continuar la historia; la cinta lo admite si se corta antes de su última frase.)*

### Finales
| Final | Condición | Cierre |
|---|---|---|
| **Norther** | Inés y Nico vivos; Celso dentro (elección II) | Amanece con viento. Reyes abre la desmotadora y el condado ve setenta años de obras, y la Siete queda precintada por la policía estatal. Lucía entrega las cintas a la policía estatal. Último plano: el campo de Abel, sin espantapájaros. Fin de la costumbre. |
| **Costumbre** | Celso fuera | Amanece. A Celso no se le encuentra. En su campo hay un espantapájaros con su camisa, cosido con cordel de empacar, saludando hacia el pueblo. Nadie dice nada, tampoco Lucía. El pueblo ha aprendido a elegir de otra manera. |
| **Dos golpes** | Nico o Inés perdidos | Lucía, sola al alba en la estación, golpea dos veces el teléfono de servicio. No contesta nadie. Corte. |

El único final completo exige no abandonar a nadie, **incluido el culpable**. Es el tema convertido en sistema.

---

## 8. Dirección cinematográfica (Unreal)

- **Cámara del jugador casi siempre.** Las escenas dirigidas son *cinemáticas jugables*: el jugador conserva la mirada y a menudo el movimiento, y la escena se adapta (en el prólogo, girarse o no girarse en la caseta). Los planos no jugables se limitan a cortes de título y finales, y se señalan en el guion.
- **Actuación:** captura facial y corporal (MetaHuman Animator o equivalente) para Lucía, Nico, Celso, Inés, Reyes, Pilar y Abel. Las reacciones físicas en el vehículo y a pie se mezclan en tiempo real sobre la captura según las fuerzas de la simulación: inercias, golpes y miedo.
- **El Carroñero es un actor, no una amenaza ambiental.** Sus escenas se dirigen como las de un personaje: tiene intención, timing cómico perverso y miradas sostenidas. Su repertorio de animación (§3.7) se graba con un intérprete de movimiento con indicaciones de carácter (anfitrión, artesano, espectador), no solo de locomoción.
- **El Carroñero** usa animación de cuerpo completo con IK de pies, ajuste al terreno y a tejados, simulación secundaria del abrigo y las membranas, y una respiración audible a corta distancia. La pose de espantapájaros es un estado de animación propio, sin microvariación: es lo que lo delata cuando se mira bien.
- **Luz:** cada acto tiene una hora real (dorado, azul, noche cerrada, la llegada del frente) y la luz cuenta la historia. No se usan filtros para esconder.
- **Sonido antes que imagen:** cada aparición se anuncia por sonido (peso, crujido, respiración, silencio del maíz). La música original se reserva para el título, la pérdida y el final. Nunca sustituye al sonido físico.

---

## 9. Base técnica para Unreal

### 9.1 Estructura modular
- **Un nivel persistente por acto**, con World Partition y Data Layers para los estados del mundo: hora, viento, compuertas abiertas, pueblo cerrado y vehículos dañados.
- **Estado narrativo** con Gameplay Tags (`Story.Act.II`, `Choice.Ines.Rescued`, `Ally.Reyes`, `Marked.Nico`, `Wind.Arrived`…) en un *StorySubsystem* guardado en cada punto de control. Cada módulo lee y escribe solo sus tags, así que los actos se pueden probar sueltos.
- **Cada escena es un módulo** con un ID, sus condiciones de entrada y de salida, sus assets y su Sequencer. Ejemplos: `P0_Clothes`, `I_PorchTape`, `I_AbelField`, `I_Headlights`, `I_Chase`, `I_Roof`, `I_Turnoff`, `II_Ledger`, `II_Tape1`, `II_StationHunt`, `II_Gates`, `II_Patrol`, `III_Chapel`…
- **Puntos de control:** al final del prólogo, del desvío, de la estación y de cada acto. Al volver a uno se restablecen la física, los daños, el audio y la memoria de la IA a su estado guardado.

### 9.2 Física
- **Vehículos:** Chaos Vehicles, con los datos validados en el prototipo:

| Parámetro | Pickup Ibarra | Sedán (Lada, licencia sin confirmar) | Cisterna |
|---|---|---|---|
| Masa | 1.850 kg | 1.060 kg | 5.500 kg vacía / 9.500 kg llena (el agua cambia el centro de masa) |
| Caja | automática de 3 | 4 marchas (3,753 / 2,303 / 1,493 / 1,0), grupo 4,3 | 5 marchas, lenta |
| Datos medidos | 0–100 km/h en 9,1 s; 90–0 en 42 m (asfalto) y 56 m (grava) | 0–100 en 14,3 s; punta 143 km/h; 90–0 en 43,3 m | objetivo: punta 95 km/h; cabe justo en los caminos del distrito y rompe los bordes |

- **La Siete sin conductor:** al salir la criatura, el camión mantiene el último acelerador y la última dirección, que se relajan en 1–2 s, y la física decide si sigue, se cala o se va a la cuneta.
- **Carga variable:** cuando la criatura cae en la caja de la pickup, se aplica como una masa puntual de unos 140 kg sobre la suspensión trasera, con sus propios impulsos de agarre.
- **Daños persistentes** por zona: guardabarros, paragolpes, radiador, neumático y cristales. Un radiador roto limita el tiempo que queda de conducción.
- **A pie:** puertas, palancas y compuertas con resistencia física y animación por fuerza; empujar, sujetar y forzar responden a esa resistencia.

### 9.3 Inteligencia artificial
- **El Carroñero:** StateTree con percepción propia:
  - oído con enmascaramiento;
  - movimiento en el cultivo, usando el campo de viento del Data Layer;
  - vista con deslumbramiento;
  - memoria por noche: escondites, señuelos y rutas;
  - contadores de aburrimiento por táctica (§3.5);
  - **capa emocional** (§3.7) con los estados `Curiosidad`, `Diversión`, `PuestaEnEscena`, `Caza`, `Rabia` y `Prisa`, que eligen el repertorio, el ritmo de locomoción, la postura base y los sonidos;
  - **modelo del miedo del jugador**, estimado con señales observables: corre o camina, tiempo escondido, giros de cámara hacia atrás, uso de la linterna, distancia a los compañeros y respuestas a los golpes. La regla de oro (§3.1) prohíbe rematar mientras el miedo esté subiendo, salvo en `Rabia` y `Prisa`;
  - **perfil del jugador** (escondedor, corredor, desafiante), que elige qué encuentro preparar a continuación;
  - **escenas preparadas:** una biblioteca de montajes que coloca de forma sistémica en el recorrido probable del jugador (mover un objeto visto, colocar una obra, dejar la cámara grabando, poner una voz en la CB). Cada montaje tiene una ruta física de preparación que el jugador puede llegar a presenciar;
  - comportamientos: `JuegoDelEspantapájaros`, `PersecuciónSinCaptura`, `FalsaDesaparición`, `Burla`, `Marcar`, `Coser` (cinemática dirigida), `Conducir`, `Retirarse` (herido o con viento) y `Taller`.
  - Se mueve por una red de navegación que incluye tejados y estructuras (salto y planeo corto con las alas).
- **Director de miedo:** dentro de la ficción, el director es él. Los respiros no los da el sistema: los da la criatura porque le conviene (se sienta a mirar, finge irse o vuelve al taller). Siempre tiene una trayectoria física y nunca se teletransporta.
- **La Siete (conducida por El Carroñero; es el mismo agente, que entra y sale de la cabina):** estados `Vigilar a oscuras`, `Seguir`, `Bloquear hacia Gilead`, `Empujar hacia los campos`, `Deslumbrar` (faros de golpe), `Esperar con el motor en marcha`, `Abandonar la cabina` (cuando el camión no basta) y `Recuperar el camión`.
  - Dentro de la cabina, su oído se reduce por el motor (§3.4.8).
  - El ritmo lo marcan la posición en la ruta y la dirección del jugador, no un número de golpes.
  - Nunca embiste de frente.
- **Compañeros (Nico, Inés):** seguir, esconderse, miedo, opinión e interacciones de apoyo físico (sujetar, levantar, empujar). Nunca se quedan atascados: si se pierden, se reubican fuera de cámara con un motivo dentro del mundo.

### 9.4 Audio
- Mezcla diegética según el estado físico (prototipo en `roadaudio.js`). La versión de Unreal usa MetaSounds con:
  - RPM y carga del motor;
  - superficie del firme;
  - deslizamiento de los neumáticos;
  - impactos con la energía de cada contacto;
  - filtrado según se esté dentro o fuera de la cabina.
- **El silencio es un recurso de diseño:** cuando el viento se detiene, el mundo baja de volumen.

### 9.5 Diálogo y localización
- Tabla única con las columnas `id | speaker | scene | trigger | es | en | delivery | notes`.
- Los disparadores son espaciales o de estado, no de reloj; la única excepción es la llegada del frente.
- Las réplicas reactivas se generan desde la física: impulso, deslizamiento y distancia a la criatura.
- **Accesibilidad:** subtítulos con nombre del hablante; indicación visual de los golpes y de su dirección; reducción de movimiento, que no altera la física.

### 9.6 Recursos y licencias
| Recurso | Licencia | Estado |
|---|---|---|
| El Carroñero (modelo, piel, rig) | propio, aprobado | conservar sin cambios |
| Música original | propia | conservar |
| PSX First Person Arms (Drillimpact) | CC0, confirmada | usable como referencia de rig |
| Farm Pickup Truck (Mint) | CC0 | en el repo |
| `hands.glb` | CC BY 4.0 | en el repo, con créditos |
| Texturas, cielos y vegetación (Poly Haven) | CC0 | en el repo (`assets/road/CREDITS.txt`) |
| Lada 1200 (CGTrader 2564269) | **sin confirmar** | **no se publica** hasta confirmarla |
| La Siete, estación de bombeo, capilla, desmotadora, elevador, pivotes | — | por crear, originales |
| Seis stills de referencia privados | privados | **nunca** en el repo |

---

## 10. Decisiones abiertas para Ignacio
1. ¿Te convence que la revelación de que la criatura conduce llegue al final del acto I (el salto desde la cabina), o prefieres alargar la duda hasta el acto II?
2. ¿Te convence la verdad sobre Tomás de §7, o prefieres dejar la puerta abierta cortando su última cinta?
3. ¿Reyes como traidora que puede redimirse, o completamente leal a la costumbre?
4. El nombre del condado y del pueblo: ¿te convencen Harrow y Gilead, o prefieres otros?
