import { MAP_CENTER, unlockDate } from '@/config'

/** [lng, lat] */
export type LngLat = [number, number]

/** Cómo se coloca un .glb en el mapa. */
export interface ModelSpec {
  /** Ruta al .glb, relativa a `public/` (p. ej. `models/casa.glb`) */
  url: string
  /** Factor uniforme sobre el tamaño del .glb (1 unidad = 1 metro) */
  scale: number
  /** Euler [x, y, z] en grados */
  rotation?: [number, number, number]
  /** Metros sobre el terreno */
  elevation?: number
}

/** Una parada del recorrido en cámara de un recuerdo (ver map/tour.ts y los TOUR_* de config.ts). */
export interface TourStop {
  /** Nombre que sale en pantalla mientras la cámara está allí */
  name: string
  /** [lng, lat] del sitio que se mira */
  coords: LngLat
  /** Lo que falte sale de los TOUR_* de config.ts */
  zoom?: number
  pitch?: number
  /** Rumbo al llegar (0 = mirando al norte); durante la pausa la cámara gira TOUR_ORBIT_DEG grados más */
  bearing?: number
}

/** Un recuerdo del calendario. Único sitio donde se edita el contenido de la web. */
export interface MonthEntry {
  /** 1..12 */
  id: number
  title: string
  /** Fecha de desbloqueo (ISO yyyy-mm-dd) */
  date: string
  coords: LngLat
  text: string
  photos: string[]
  model: ModelSpec
  /**
   * Cámara al abrir el recuerdo; lo que falte se calcula (zoom por la escala del modelo) o es el valor estándar.
   * `facing` pone la cámara de cara al frente del modelo (según su giro, aunque se cambie en el editor), con esos grados
   * de desvío para verlo en tres cuartos; `bearing` fija el rumbo a mano y manda sobre `facing`.
   */
  camera?: { zoom?: number; pitch?: number; bearing?: number; facing?: number }
  /**
   * Recorrido opcional: unos segundos después de abrir el recuerdo, la cámara visita estos sitios por orden mientras se lee el
   * texto (con un botón para saltarlo) y al acabar vuelve al modelo. La hoja tiene un botón para repetirlo.
   */
  tour?: TourStop[]
  /** Poema opcional: se enseña en la hoja, después del texto, con su título (los versos se separan con saltos de línea; una línea vacía separa estrofas). */
  poem?: { title: string; lines: string }
}

/**
 * Textos del aviso que sale al pulsar un recuerdo que todavía no se abre (LockedOverlay.vue). No enseña el título del
 * recuerdo: sería un spoiler. `{date}` se sustituye por el día en que se abre («1 de noviembre») y `{n}` por los días que faltan.
 * El aviso es una tarjeta estrecha en el móvil: el título cabe en una línea con unos 25 caracteres.
 */
export const LOCKED_TEXT = {
  title: 'Todavía no… pero ya viene',
  opens: 'Se abre el {date}',
  remaining: 'Faltan {n} días',
  /** Cuando se abre mañana cambian el título y el recuento (`opens` se mantiene). */
  titleTomorrow: 'Es mañana',
  remainingTomorrow: 'Solo falta una noche',
}

/** Desplaza el centro del mapa en metros aprox. (solo para los datos de ejemplo). */
function nearCenter(eastM: number, northM: number): LngLat {
  const [lng, lat] = MAP_CENTER
  const dLat = northM / 111_320
  const dLng = eastM / (111_320 * Math.cos((lat * Math.PI) / 180))
  return [lng + dLng, lat + dLat]
}

/**
 * PLACEHOLDER: texto de ejemplo con la forma de un recuerdo real (varios párrafos, uno largo, algún aparte), para ver
 * cómo se lee la hoja y cómo se desplaza al ampliarla. Los párrafos se separan con una línea en blanco; el primero
 * se muestra más grande, como entrada. Se sustituye por el de cada recuerdo.
 */
function exampleText(id: number): string {
  return [
    `Aquí irá la historia del recuerdo ${id}: qué día era, dónde estabais y por qué se quedó grabado. Empieza por lo pequeño, por lo que solo vosotros notasteis: el olor del sitio, la canción que sonaba de fondo, la luz de esa hora en concreto.`,
    'Los mejores recuerdos casi nunca son los planeados. Son un banco al sol, una conversación que se alargó una hora más de la cuenta, un «nos quedamos un rato más» que acabó siendo toda la tarde. Escríbelo como lo contarías en voz baja, mirando a la otra persona, sin prisa y sin buscar la frase perfecta.',
    'Si hubo algo que os hizo reír, ponlo tal cual lo dijisteis. Si hubo un silencio bonito, también cuenta. Las fotos irán debajo del texto, y el modelo de arriba es el sitio exacto donde pasó todo, colocado en el mapa en el mismo lugar donde ocurrió.',
    'Y al final, una línea para cerrar: lo que sentías entonces y lo que sientes ahora, un año después de empezar.',
    '(Texto de ejemplo: se cambia en src/data/months.ts.)',
  ].join('\n\n')
}

/** Atajo para los datos de ejemplo: usan el .glb placeholder salvo que `model.url` diga otro. */
function placeholder(
  id: number,
  coords: LngLat,
  model: Partial<ModelSpec> = {},
  label = '',
): MonthEntry {
  return {
    id,
    title: `Recuerdo ${id}${label} (placeholder)`,
    date: unlockDate(id),
    coords,
    text: exampleText(id),
    photos: [],
    model: { url: 'models/placeholder.glb', scale: 60, ...model },
  }
}

// PLACEHOLDER: ubicaciones de ejemplo. Los reales los aportas tú; ya se sabe que
// uno va en Sevilla (~417 km de Algete) y el resto por la zona de Madrid.
// Los primeros están cerca del centro para poder probarlos sin salir de la vista inicial.
export const MONTHS: MonthEntry[] = [
  // Recuerdos 1, 2 y 7: un banco con la pareja sentada (scripts/build-bench-glb.mjs). Mide ~1,1 de largo, así que a escala 5
  // (la de places.json) son unos 6 m. Va pegado al suelo: sin elevación. La cámara los mira de frente (`facing`): con el
  // rumbo estándar, según como esté girado cada banco, se ven de espaldas y el respaldo tapa a la pareja.
  // Con la posición de places.json, a la inclinación habitual (62°) un edificio de delante tapa el banco del 1
  {
    ...placeholder(1, nearCenter(0, 0), { url: 'models/bench.glb', scale: 5 }),
    // Recuerdo 1: el banco donde quedasteis por primera vez. El primer párrafo se muestra más grande y es el que se ve con la hoja
    // a media altura: tiene que valer solo. Los párrafos se separan con una línea en blanco.
    title: 'Donde empezó todo',
    text: [
      'Aquí fue donde quedamos por primera vez. Hace un año, en este mismo banco, y los dos tan tímidos que cuesta creerlo viéndonos ahora.',
      'Hasta que me diste un beso. Un solo beso, y me enamoró. No hizo falta nada más.',
      'Ha pasado un año desde aquel día y no se parece a nada de lo que imaginé entonces: un año de irnos conociendo, de reírnos, de días normales que contigo dejan de serlo y de ir perdiendo poco a poco la vergüenza.',
      'Estos diez recuerdos son un paseo por ese año. Empiezo por este banco porque es donde empezó todo, y cada día se abrirá uno nuevo.',
      'Gracias por aquel beso, y por todo lo que vino después.',
    ].join('\n\n'),
    camera: { pitch: 45, facing: 30 },
  },
  {
    ...placeholder(2, nearCenter(250, 120), { url: 'models/bench.glb', scale: 5 }),
    // Recuerdo 2: otro banco. Los primeros «te quiero» y «te amo» NO se dijeron exactamente en ese banco, pero estar allí hizo
    // que llegaran (así lo contó el usuario). Lo que sí pasó allí: las cosas más hondas y el primer llanto.
    title: 'Donde nos abrimos',
    text: [
      'No fue exactamente aquí donde nos dijimos por primera vez «te quiero» y «te amo», pero estar aquí hizo que llegaran.',
      'Aquí nos abrimos de verdad: nos contamos cosas profundas de cada uno, de las que no se cuentan a cualquiera, y por primera vez lloramos juntos.',
      'Si el primer banco fue el de los nervios, este fue el de la confianza. Aquí dejamos de enseñarnos solo lo mejor de nosotros y empezamos a enseñarnos todo, y descubrí que contigo no hace falta esconder nada.',
      'Hay palabras que cuestan decir en voz alta hasta que las dices con la persona adecuada. Las nuestras llegaron, y siguen siendo ciertas.',
      'Gracias por escucharme, por llorar conmigo y por quererme tal como soy.',
    ].join('\n\n'),
    camera: { facing: 30 },
  },
  // Recuerdo 3, la habitación del usuario: una habitación abierta pegada a la fachada de un bloque, hecha a partir de una foto
  // de la real (scripts/build-room-glb.mjs). Está dibujada a 1/5, así que a escala 5 mide lo real (3 × 4 × 2,5 m, a ojo). Su origen
  // es el centro de la pared del fondo: las coordenadas son las de la fachada, la elevación es la altura del suelo y el giro 0
  // la abre al sur. La cámara la mira de frente (`facing`, como los bancos): con el rumbo estándar se vería la pared cerrada.
  {
    ...placeholder(3, nearCenter(-300, -180), { url: 'models/room.glb', scale: 5 }),
    // Zoom más cerca que el que sale por la escala (20,5): el interior lleva muchos detalles pequeños (monitores, silla, cama).
    // Con 21,4 la habitación se corta por arriba (la hoja tapa la parte baja de la pantalla).
    camera: { zoom: 21, facing: 10 },
    // Recuerdo 3: la habitación del usuario, un lugar muy especial para ella: donde se siente cómoda y en paz, y donde han
    // hablado, reído, bailado, escuchado y dormido, entre otras muchas cosas. «Escuchado» queda sin complemento a propósito:
    // no se sabe si es música o escucharse el uno al otro.
    title: 'Donde estás en paz',
    text: [
      'Esta es mi habitación, pero se ha convertido en tu sitio: el lugar donde te sientes cómoda y en paz.',
      'Aquí hemos hablado, reído, bailado, escuchado y dormido, y mil cosas más que no caben en una lista.',
      'Me encanta verte tan a gusto aquí, tan tranquila. Es como si el mundo se quedara fuera por un rato y solo existiéramos los dos.',
      'Hay recuerdos que son un día concreto y otros que son un sitio entero. Este es de los segundos: no es un solo momento, son todos los ratos pequeños de este año que han pasado entre estas paredes.',
      'Gracias por llenar este cuarto de tanto. Aquí siempre tendrás tu sitio.',
    ].join('\n\n'),
  },
  // Recuerdos 4, 9 y 12: una parada de autobús (scripts/build-busstop-glb.mjs). Marquesina con banco y poste, dibujada a 1/5:
  // a escala 5 mide lo real (5,2 m de ancho con el poste, 2,3 de fondo y 3,1 de alto). Su origen es el centro de la marquesina, en el
  // suelo; el frente abierto mira al sur con giro 0 y el poste queda a la derecha viéndola de frente. La pareja está sentada en el
  // banco, al fondo y con los cristales opacos: la cámara la mira de frente (`facing`, como en los bancos) o no se vería a nadie.
  {
    ...placeholder(4, nearCenter(600, -350), { url: 'models/busstop.glb', scale: 5 }),
    // Recuerdo 4: una de las paradas donde el usuario esperaba el bus de vuelta al ir a verla. ELLA trabajaba (en un McDonald's) y
    // estudiaba entonces; ya se graduó y dejó ese trabajo (el usuario lo aclaró: yo había supuesto que era él). No se sabe si iba a
    // verla al propio McDonald's o solo a verla: el texto no lo dice.
    title: 'La parada de vuelta',
    text: [
      'Esta es una de las paradas en las que esperaba el autobús de vuelta cuando iba a verte.',
      'Eran los tiempos en los que trabajabas en el McDonald’s y estudiabas a la vez, con poco tiempo para casi todo. Aun así, siempre encontrábamos la manera de vernos.',
      'Esperar aquí era el final de cada visita, y ya estaba pensando en la próxima vez que te vería.',
      'Ya te graduaste y dejaste aquel trabajo, y estoy muy orgulloso de que lo hayas conseguido.',
      'Trabajar y estudiar a la vez no es fácil, y tú lo hiciste hasta el final. Enhorabuena, de verdad.',
      'Gracias por hacerme un hueco en aquellos días tan llenos.',
    ].join('\n\n'),
    camera: { facing: 30 },
  },
  // Recuerdo 5, el Museo del Prado: el marcador está en el Monumento a Velázquez, delante de la fachada oeste, y Mapbox Standard ya
  // dibuja el edificio real con todo detalle, así que el modelo no es el museo sino lo que uno se lleva de él: «El beso», un cuadro
  // de píxeles de los dos besándose (scripts/build-painting-glb.mjs; idea del usuario). Dibujado a 1/5: a escala 5 mide lo
  // dibujado (lienzo de 4,8 × 3,6 m a propósito: un cuadro de tamaño real no se vería en el mapa). Su cara mira a +Z (al sur con giro 0);
  // con giro 90 mira al oeste, hacia el Paseo del Prado, y el museo queda detrás: es el giro por defecto, que places.json puede cambiar.
  {
    ...placeholder(5, nearCenter(-700, 400), { url: 'models/painting.glb', scale: 5, rotation: [0, 0, 90] }),
    // Recuerdo 5, lo que contó el usuario: un día muy especial; comieron en un asador argentino y pasaron toda la tarde en el Prado.
    // La entrada: ella no pagó por ser estudiante y al usuario le tocó comprar el pack con un libro para que saliera a cuenta. El
    // usuario le iba explicando lo que recordaba de historia del arte (sorprendentemente bastante) y fue muy bonito. El susto: se
    // quedó un buen rato mirando un cuadro, ella se fue y no la encontraba; estaba en una zona de descanso, algo mareada de tanta
    // gente. Al final los echaron del museo «como si fueran delincuentes» porque cerraba. Lo cuenta todo entre risas. No dijo qué
    // cuadros vieron ni cómo reaccionó ella, y el texto no lo inventa. Son de Claude: la última frase (une el cuadro del modelo con
    // el día), «solo tú, yo y unos cuantos siglos de arte» y «no me habría ido a ningún otro sitio».
    title: 'Una tarde en el Prado',
    text: [
      'Fue un día muy especial: comimos en un asador argentino y pasamos toda la tarde en el Museo del Prado.',
      'La entrada ya tuvo su gracia: tú no pagaste por ser estudiante y a mí me tocó comprar el pack que incluía un libro para que la entrada saliera a cuenta. Acabé con libro y todo.',
      'Yo te iba explicando lo que recordaba de historia del arte y, para mi sorpresa, recordaba bastante más de lo que esperaba. Ir de sala en sala contándote lo que sabía fue muy bonito.',
      'Lo mejor no fue lo que sabía ni lo que vimos, aunque fuera el Prado: fue poder compartirlo contigo. Una tarde entera mirando cuadros, hablando de ellos y dejando que pasara el tiempo, solo tú, yo y unos cuantos siglos de arte. Fue de esas tardes en las que no me habría ido a ningún otro sitio.',
      'Eso sí, hubo un momento de pánico: me quedé mirando un cuadro un buen rato y, cuando me giré, ya no estabas. Me asusté mucho y te busqué sin éxito, hasta que te encontré en una zona de descanso, un poco mareada de tanta gente. Ahora me hace gracia, pero en ese momento no; menos mal que solo fue un mareo.',
      'Y el final fue de comedia: como el museo cerraba, nos echaron como si fuéramos delincuentes. Todavía me río al acordarme.',
      'Entre todos los cuadros del Prado, el que me llevo de ese día es este, el nuestro. Gracias por esa tarde, susto incluido.',
    ].join('\n\n'),
    // Sin `zoom` fijo a propósito: el usuario ajusta la escala en el editor (la pasó de 5 a 28) y el zoom sale solo de ella, así el
    // cuadro entra entero con cualquier escala. `facing` lo mira de frente con un ligero tres cuartos.
    camera: { facing: 8 },
  },
  // A partir de aquí, fuera de la vista inicial: zona de Madrid (varios km)
  // El usuario cambió el orden de los días: el 6 y el 8 se intercambiaron, y el 7 y el 12 también (4 nov 2026), y luego el 7 y el 9
  // (6 nov 2026). Cada recuerdo se llevó consigo su sitio de places.json, así que aquí solo se han permutado las coordenadas de ejemplo
  // y el modelo, que places.json sobrescribe.
  {
    ...placeholder(6, nearCenter(-6500, -3000), { url: 'models/cinema.glb', scale: 5 }),
    // Recuerdo 6 (era el 8 antes de cambiar el orden), lo que contó el usuario: el 10 de febrero, el día de sus tres meses. Él
    // trabajaba y ella estudiaba; ella se vino a un sitio cerca de su trabajo, se escaquearon para comer y él se fue de tarde libre
    // con ella a ver «Avatar: Fuego y ceniza» (título en España; en Latinoamérica es «Fuego y Cenizas»), en 3D; le regaló unas flores. No dijo qué comieron, qué tal la peli ni cómo reaccionó ella al
    // ramo, y el texto no lo inventa. Matiz que añadió el usuario: tuvo que volver un momento al trabajo para atender una llamada
    // antes de irse. También le regaló unas rosas de Lego, pero ese regalo fue el 14 de febrero, San Valentín, no el día de los tres
    // meses (el usuario pidió que se mencionara). Son de Claude: «que no era un día cualquiera», el cierre y el «sin planearlo».
    // Modelo: una sala de cine vista desde la pantalla (scripts/build-cinema-glb.mjs): tres filas de butacas rojas, la pareja en la
    // butaca doble de la primera con gafas de 3D y ella con un ramo de rosas de Lego. A escala 5 mide ~6,8 m de ancho. Mira a +Z:
    // la cámara la ve de frente (`facing`), con el mismo rumbo que el resto de modelos con la pareja.
    title: 'Tres meses y una tarde libre',
    camera: { facing: 30 },
    text: [
      'El 10 de febrero hicimos tres meses, y lo celebramos con una tarde que no estaba en ningún plan.',
      'Yo trabajaba y tú estudiabas, pero te viniste a un sitio cerca de mi trabajo y nos escaqueamos para comer juntos. Una comida robada a un día de diario, con las ganas de verte de siempre.',
      'Y en vez de volver al trabajo, me fui de tarde libre contigo. Bueno, tuve que volver un momento para atender una llamada, pero luego sí, me fui. Nos fuimos a ver «Avatar: Fuego y ceniza», y además en 3D: los dos con las gafas puestas, en la oscuridad del cine, con una pantalla enorme delante y tú al lado.',
      'Te regalé unas flores, porque no era un día cualquiera: eran nuestros tres meses. Las rosas de Lego vinieron unos días después, el 14, por San Valentín, pero también van en este recuerdo.',
      'Me acuerdo de ese día como de una pequeña travesura que salió perfecta: sin planearlo, nos regalamos una tarde para nosotros dos. Tres meses, una peli y unas flores.',
    ].join('\n\n'),
  },
  {
    ...placeholder(7, nearCenter(9000, -6000), { url: 'models/bench.glb', scale: 5 }),
    // Recuerdo 7 (era el 9 antes de cambiar el orden), lo que contó el usuario: un banco al que siempre han ido a hablar las cosas
    // importantes: cuando no entendían algo y el otro estaba molesto, cuando tenían algo importante que discutir o que contar, y cuando
    // estaban asustados, porque amar así hace sentir cosas que nunca imaginaron y eso asusta. Después añadió que allí también han
    // llorado, se han abrazado y se han secado las lágrimas un montón de veces, y que en estos bancos (así, en plural) han pasado
    // muchas tardes riendo, merendando, viendo el atardecer, jugando al Dual (confirmó que se escribe así) y jugando al baloncesto en
    // las canchas de al lado, no solo en los momentos difíciles; y que es «un lugar muy completo» (de ahí que el texto estructure el
    // recuerdo como un sitio donde cabe todo). No dijo qué banco es ni qué se dijeron allí, y el texto no lo inventa. Son de Claude:
    // «hasta entendernos», «juntos pesaba menos», la reflexión de que aquí ha cabido todo y el agradecimiento final.
    title: 'El banco de las cosas importantes',
    text: [
      'Este es el banco al que siempre hemos venido a hablar de las cosas importantes.',
      'Cuando había algo del otro que no entendíamos y uno de los dos estaba molesto, veníamos aquí. Cuando teníamos algo importante que discutir o que contar, también. Nos sentábamos a hablarlo, cara a cara, hasta entendernos.',
      'Y a veces veníamos porque teníamos miedo. Cuando amas así sientes cosas que nunca imaginaste, y eso asusta. Aquí pudimos decirlo en voz alta, y juntos pesaba menos.',
      'Aquí también hemos llorado. Nos hemos abrazado y nos hemos secado las lágrimas un montón de veces.',
      'Pero no todo han sido momentos difíciles. En estos bancos también hemos pasado muchas tardes riendo, merendando, jugando al Dual y viendo el atardecer. Y en las canchas de al lado hemos jugado al baloncesto.',
      'Por eso este sitio es tan nuestro: aquí ha cabido todo, lo difícil y lo bonito, y sabemos sentarnos juntos a las dos cosas.',
      'Gracias por sentarte conmigo aquí, tanto para llorar como para reír.',
    ].join('\n\n'),
    camera: { facing: 30 },
  },
  {
    ...placeholder(8, nearCenter(4000, 2500), { url: 'models/photographer.glb', scale: 5 }),
    // Recuerdo 8 (era el 6 antes de cambiar el orden), lo que contó el usuario: un día que quedaron para ir al Retiro. Primero fueron
    // al centro comercial La Vaguada, donde «me regaló unos legos» (así lo escribió: se ha entendido que se los regaló ELLA a él; SIN
    // confirmar) y comieron allí. Por la tarde, en el Retiro, se hicieron un montón de fotos, y cerca del Palacio de Cristal les
    // hicieron «la típica foto que te hacen sin saberlo» mientras se daban un beso, y luego te la imprimen para ver tu reacción. No
    // dijo si compraron la foto ni cómo reaccionaron, y el texto no lo inventa. Son de Claude: el título, «ese beso que nos pillaron sin
    // darnos cuenta» y el aparte de que le hace gracia que un desconocido captara justo ese momento.
    // Modelo (opción 2 de las tres que se propusieron, elegida por el usuario; luego pidió que fueran de pie y que no hubiera nada más que
    // la cámara): scripts/build-photographer-glb.mjs. La pareja de pie, abrazada y besándose (de perfil: él a la izquierda, ella a la derecha,
    // los dos igual de altos: el usuario dijo que ella es igual de alta que él) y, delante a la izquierda, la cámara del fotógrafo en un trípode. Sin suelo ni más objetos. Dibujado en metros y a 3/5: a
    // escala 5 sale 3 veces mayor que lo real (como los bancos): él mide ~5,4 m. Se ve de perfil desde +Z.
    title: 'La foto que no vimos venir',
    text: [
      'Aquel día quedamos para ir al Retiro, y nos hicieron una foto que no vimos venir.',
      'Antes pasamos por el centro comercial La Vaguada. Allí me regalaste unos Legos y comimos.',
      'Por la tarde estuvimos en el Retiro, haciéndonos un montón de fotos. Pero hubo una foto que no nos hicimos nosotros.',
      'Cerca del Palacio de Cristal nos hicieron la típica foto que te hacen sin que lo sepas, justo mientras nos dábamos un beso, y luego te la imprimen para ver cómo reaccionas.',
      'Me hace gracia que un desconocido captara justo ese momento: un beso en medio de un día de Legos, comida y fotos.',
      'Gracias por ese día, por todas las fotos y por ese beso que nos pillaron sin darnos cuenta.',
    ].join('\n\n'),
  },
  {
    ...placeholder(9, nearCenter(-17000, -19000), { url: 'models/hotel-room.glb', scale: 5 }),
    // Recuerdo 9 (era el 7 antes de cambiar el orden), lo que contó el usuario: es el hotel que cogieron para dormir allí por San Valentín
    // (puso él el pin en el hotel). Comieron en el McDonald's unos nuggets que les sentaron fatal y se tiraron muchos pedos; pasaron toda
    // la tarde en la habitación, se ducharon y se fueron a cenar; a él le dio la alergia y encontraron una farmacia 24 h de milagro;
    // cenaron superbién en un VIPS y volvieron de noche al hotel a dormir. Por la mañana se confiaron con el check-out y llegaron 3
    // minutos antes de la hora. Se dieron muchos besitos y se regalaron muchas cositas (no dijo cuándo ni qué). No dijo si fue la noche
    // del 14. Son de Claude: el título, «Romanticismo puro» (la broma), «nuestro primer San Valentín» (seguro: el texto del 6 dice que
    // hicieron tres meses el 10 de febrero), «Entonces me dio la alergia» (el orden «nos duchamos, salimos a cenar, me dio la alergia»
    // es suyo; el «entonces» no) y el cierre («nada salió como en las películas…»).
    // Modelo (opción «habitación de hotel abierta», elegida por el usuario): scripts/build-hotel-glb.mjs. Una habitación sin techo y abierta
    // por delante (como el 3, pero sin techo para que la cámara inclinada vea la cama), con la cama de matrimonio, la pareja dormida y
    // abrazada, mesillas con lámpara, una ventana de noche y un corazón luminoso sobre el cabecero (el corazón y la rosa son de Claude, para
    // San Valentín). Mide 3,4 × 3,2 m a escala 5; el frente abierto mira a +Z y la cámara lo ve de frente (`facing`), como el 3.
    title: 'La noche de San Valentín',
    camera: { zoom: 21.7, pitch: 45, facing: 10 },
    text: [
      'Este es el hotel que cogimos para dormir juntos por San Valentín. Era nuestro primer San Valentín.',
      'Empezamos comiendo en el McDonald’s, y los nuggets nos sentaron fatal. Nos tiramos muchos pedos. Romanticismo puro.',
      'Luego nos pasamos la tarde entera en la habitación, nos duchamos y nos fuimos a cenar.',
      'Entonces me dio la alergia, y encontramos una farmacia 24 horas de milagro.',
      'Y al final cenamos superbién en un VIPS, y volvimos de noche al hotel a dormir.',
      'Por la mañana nos confiamos con el check-out y llegamos a falta de solo tres minutos.',
      'Y entre una cosa y otra, muchos besitos y muchas cositas que nos regalamos.',
      'Nada salió como en las películas, y aun así no lo cambiaría por nada. Gracias por una noche tan nuestra.',
    ].join('\n\n'),
  },
  // El de Sevilla es el 10 (activa el viaje en tren, ver journeys.ts). El pin (places.json) está en el apartamento donde se quedaron varios días.
  // Modelo (opción «el portal con las maletas y los billetes de tren», elegida por el usuario): scripts/build-portal-glb.mjs. Una fachada
  // sevillana inventada (no es la del apartamento real) con la pareja delante, de frente, recién llegada, con sus dos maletas y ella levantando
  // los billetes. Dibujado en metros y a 2/5: a escala 5 sale el doble de grande que lo real (la pareja mide 3,6 m). La fachada mira a +Z.
  // Lo único que contó el usuario del viaje (texto aún sin escribir): en el tren vieron una serie y películas.
  {
    ...placeholder(10, [-5.9926, 37.3861], { url: 'models/portal.glb', scale: 5 }, ' · Sevilla'),
    // Título: lo dio el usuario («me lo ha dado mi novia»), tal cual
    title: 'El principio de una vida juntos',
    camera: { zoom: 20, pitch: 50, facing: 20 },
    // Texto, lo que contó el usuario: fueron varios días; en el tren vieron una serie y películas; el viaje fue «el principio de una vida
    // juntos»: planificar, convivir, ponerse de acuerdo, aprender a decirse cómo quieren hacer las cosas, tener responsabilidades, pero también
    // todo lo bonito (comer, cenar, pasear, disfrutar, conocer, curiosear, hablar, mirarse y ver al amor de su vida). El 10 de noviembre hacen
    // el año (es el día en que se abre este recuerdo). Son de Claude la redacción, el cierre y el poema (nada de lo que dicen son hechos nuevos).
    text: [
      'Fueron varios días en Sevilla, y para mí fueron mucho más que un viaje: fueron el principio de una vida juntos.',
      'Hubo que planificarlo todo, ponernos de acuerdo, aprender a decirnos cómo queremos hacer las cosas y a escuchar cómo las quieres tú. Convivir, repartirnos las responsabilidades, entendernos.',
      'En el tren vimos una serie y películas, y desde el apartamento nos pusimos a recorrer Sevilla.',
      'Y entre una cosa y otra, todo lo bonito de un viaje: comer, cenar, pasear, disfrutar, conocer sitios, curiosear, hablar y hablar.',
      'Y en medio de todo eso, mirarte y ver al amor de mi vida.',
      'Este 10 de noviembre hacemos un año. Y si esto es solo el principio, no puedo esperar a lo que viene.',
    ].join('\n\n'),
    poem: {
      title: '10 de noviembre · Un año juntos',
      lines: [
        'Antes del viaje, un plan;',
        'y en el plan, tú y yo aprendiendo',
        'a ponernos de acuerdo,',
        'a decir «así lo quiero»',
        'y a escuchar cómo lo quieres tú.',
        '',
        'Una casa prestada, las llaves,',
        'las horas, las pequeñas responsabilidades',
        'que también son una forma de querernos.',
        '',
        'Y luego todo lo demás:',
        'la mesa puesta, las calles que se alargan,',
        'la curiosidad en los ojos',
        'y una conversación que nunca se acaba.',
        '',
        'En el tren, una serie y unas películas,',
        'y tú al lado, que ya era el mejor destino.',
        '',
        'Y entre monumento y monumento',
        'levanto la vista, te miro',
        'y ahí está, sin ruido ni aviso:',
        'el amor de mi vida.',
        '',
        'Hoy hacemos un año.',
        'Y si esto es solo el principio,',
        'que sea el más largo del mundo.',
      ].join('\n'),
    },
    // Recorrido en cámara por lo más turístico de Sevilla (idea del usuario: «un tour por las zonas más turísticas que visitamos mientras se ve
    // el mensaje»; luego pidió «mete más monumentos»). Los más típicos, en un orden que no hace saltos largos; el usuario pidió quitar la plaza
    // de toros (no la pudieron visitar), cambiar Triana por el puente de las Delicias y añadir el centro comercial Torre Sevilla. El resto sigue
    // SIN CONFIRMAR si lo visitaron. Coordenadas aproximadas; el rumbo es hacia donde mira la cámara. Ver map/tour.ts y los TOUR_* de config.ts.
    tour: [
      { name: 'Las Setas', coords: [-5.9916, 37.3933], zoom: 17.4, bearing: 180 },
      { name: 'Catedral y Giralda', coords: [-5.993, 37.386], zoom: 17.5, bearing: 60 },
      { name: 'Barrio de Santa Cruz', coords: [-5.9886, 37.3862], zoom: 17.8, bearing: 120 },
      { name: 'Real Alcázar', coords: [-5.9905, 37.3836], zoom: 17.5, bearing: 200 },
      { name: 'Universidad (antigua Fábrica de Tabacos)', coords: [-5.9893, 37.3799], zoom: 17.5, bearing: 330 },
      // Hacia el este (Nervión): los jardines y el estadio (coordenadas de OpenStreetMap), antes de volver a la plaza de España
      { name: 'Jardines de la Buhaira', coords: [-5.9801, 37.3827], zoom: 17.5, bearing: 250 },
      // Desde el sur y alejado: a zoom 17,6 solo cabía el césped; a 16,6 se ve el estadio entero con su entorno
      { name: 'Estadio del Sevilla', coords: [-5.9706, 37.3841], zoom: 16.6, bearing: 0 },
      { name: 'Plaza de España', coords: [-5.9869, 37.3772], zoom: 17.2, bearing: 300 },
      { name: 'Parque de María Luisa', coords: [-5.9872, 37.3728], zoom: 17.2, bearing: 90 },
      // El puente levadizo del sur, sobre el río (coordenadas de OpenStreetMap). Mirando al este (casi a lo largo del puente, que va de este a
      // oeste) cruza en diagonal con el puente del tren al lado; desde el sur (rumbo 20) solo se veía una raya sobre el agua
      { name: 'Puente de las Delicias', coords: [-5.993, 37.3676], zoom: 17.8, bearing: 80 },
      { name: 'Torre del Oro', coords: [-5.9965, 37.3824], zoom: 18, bearing: 330 },
      // Mirando al sur: el centro comercial entero (sus dos alas curvas) y la torre de oficinas detrás; más cerca la torre quedaba fuera
      { name: 'Centro comercial Torre Sevilla', coords: [-6.0095, 37.3921], zoom: 16.8, bearing: 180 },
    ],
  },
]
