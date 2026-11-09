// PLACEHOLDER: todos los valores de este fichero son de ejemplo hasta que
// se aporten los reales (fecha de inicio, centro del mapa, paleta...).

/** Día 1 del calendario (ISO, hora local). El aniversario de la relación es el 10 de noviembre (el día 10 del calendario, el recuerdo de Sevilla). */
export const START_DATE = '2026-11-01'

/** [lng, lat]. PLACEHOLDER: centro aproximado de Algete (Madrid); falta el punto exacto. */
export const MAP_CENTER: [number, number] = [-3.4975, 40.5972]
export const MAP_ZOOM = 15.5
export const MAP_PITCH = 65
export const MAP_BEARING = -20

/**
 * El mapa no tiene límites de desplazamiento: se puede ir a cualquier sitio. El zoom mínimo deja ver la península
 * ibérica entera (~1.100 km de ancho) también en un móvil: con teselas de 512 px, a zoom 4 caben ~1.460 km en 390 px
 * (a zoom 5 solo ~730 km y se queda fuera Portugal o Cataluña).
 */
export const MAP_MIN_ZOOM = 4
/** La foto satélite de Mapbox llega al zoom 22; los modelos pequeños (el banco, la habitación) se ven bien de cerca. */
export const MAP_MAX_ZOOM = 22
export const MAP_MAX_PITCH = 80

export const TERRAIN_EXAGGERATION = 1.3

/**
 * Zoom máximo de las teselas del DEM, es decir, el detalle del relieve: con 14 son ~4 m por punto y con 9 ~115 m.
 * Con el detalle completo el DEM recoge trincheras, túneles y rampas de las ciudades, y la foto satélite se estira
 * sobre ellos: la plaza de Castilla de Madrid queda como un cráter y el suelo se ve irregular de cerca. Medido alrededor
 * de los recuerdos (±100 m, residuo respecto a un plano): en Madrid la ondulación baja de 1,6–8 m con el 14 y 1,5–3,5 m
 * con el 11 a 0,2–0,7 m con el 9. La sierra y las lomas de Algete se conservan (las pendientes reales
 * siguen ahí) y por debajo del zoom 9 el relieve es idéntico.
 */
export const TERRAIN_DEM_MAX_ZOOM = 9

/**
 * Edificios 3D de las ciudades (Madrid, Alcobendas, San Sebastián de los Reyes, Algete y Sevilla), visibles desde mucho
 * más lejos que los de Standard (que empiezan en el zoom 15 y no es ajustable; los datos de Mapbox no traen edificios
 * por debajo). Vienen de OpenStreetMap, horneados en teselas vectoriales con scripts/build-city-buildings.mjs: cuanto
 * más lejos, menos edificios (solo los grandes y los altos), y el mapa descarga solo las teselas que ve. Crecen del suelo
 * entre BUILDINGS_MIN_ZOOM y +BUILDINGS_RISE_ZOOMS, y se retiran en BUILDINGS_HANDOFF_ZOOM, cuando los de Standard ya
 * tienen su altura completa (la alcanzan en el 15,3).
 */
export const CITY_BUILDINGS_TILES = 'data/ciudad/{z}/{x}/{y}.pbf'
/** Zoom máximo de las teselas horneadas: por encima se reutilizan ampliadas (llevan todos los edificios medianos). */
export const CITY_BUILDINGS_MAX_ZOOM = 14
/**
 * Límites [oeste, sur, este, norte] de cada fuente: dentro de ellos existe TODA tesela (vacía si no hay edificios) y fuera
 * Mapbox no pide ninguna. Los imprime scripts/build-city-buildings.mjs al terminar: hay que copiarlos aquí.
 */
export const CITY_BUILDINGS_BOUNDS: Record<string, [number, number, number, number]> = {
  madrid: [-4.042968, 40.178874, -3.339845, 40.713955],
  sevilla: [-6.152343, 37.160318, -5.800782, 37.579412],
}
export const BUILDINGS_MIN_ZOOM = 10
export const BUILDINGS_RISE_ZOOMS = 0.6
export const BUILDINGS_HANDOFF_ZOOM = 15.4

/** Viaje en tren entre estaciones: duración total, y zoom/inclinación de la vista aérea del trayecto. */
export const JOURNEY_DURATION_S = 45
export const JOURNEY_ZOOM = 9.2
export const JOURNEY_PITCH = 50
/** Largo de TODO el tren (de un morro al otro) en pantalla (px CSS) durante el viaje, para que se vea igual desde cualquier zoom. */
export const TRAIN_SCREEN_PX = 220

/**
 * Recorrido en cámara por los sitios de un recuerdo (map/tour.ts; por ahora solo el de Sevilla, ver `tour` en data/months.ts). Arranca
 * TOUR_START_DELAY_MS después de abrir el recuerdo, para que se vea el modelo y salgan los fuegos. Cada parada es un vuelo (de TOUR_FLY_MIN_MS
 * a TOUR_FLY_MAX_MS, según la distancia) y una pausa de TOUR_DWELL_MS en la que la cámara gira despacio TOUR_ORBIT_DEG grados. Zoom e
 * inclinación son los de una parada que no diga otros.
 */
export const TOUR_START_DELAY_MS = 5500
export const TOUR_FLY_MIN_MS = 3500
export const TOUR_FLY_MAX_MS = 7000
export const TOUR_DWELL_MS = 4500
export const TOUR_ORBIT_DEG = 30
export const TOUR_ZOOM = 17.2
export const TOUR_PITCH = 60

/** Cámara al abrir un recuerdo. La hoja inferior tapa parte del mapa: se reserva ese alto para que el modelo quede visible. */
export const MONTH_FOCUS_ZOOM = 16.9
/** Escala del modelo para la que vale MONTH_FOCUS_ZOOM: con otra escala el zoom se ajusta solo, y el modelo ocupa siempre un tamaño parecido en pantalla. */
export const MONTH_FOCUS_REF_SCALE = 60
export const MONTH_FOCUS_PITCH = 62
export const SHEET_PEEK_RATIO = 0.46

/**
 * Estaciones: no llevan modelo, se toca el edificio de verdad (ver map/stationClicks.ts). Radio por defecto, en metros,
 * de la zona que cuenta como tocarla (se ajusta por estación con el editor); zoom mínimo para poder tocarla; y radio
 * mínimo en pantalla (px CSS) para que un dedo acierte aunque la zona sea pequeña a ese zoom.
 */
export const STATION_CLICK_RADIUS_M = 180
export const STATION_CLICK_MIN_ZOOM = 14
export const STATION_TOUCH_RADIUS_PX = 22

/** Un hito a más de estos km del centro se considera «lejos»: se llega por la estación y el tren, y queda fuera de la vista general. */
export const FAR_KM = 100

/**
 * Vista general: inclinación. Y los halos con el número de cada recuerdo (map/halos.ts): se ven hasta casi el zoom máximo
 * (MAP_MAX_ZOOM) y, con el editor abierto, solo hasta HALO_EDITING_MAX_ZOOM. De cerca flotan HALO_FLOAT_MARGIN_M metros por
 * encima del punto más alto de su modelo.
 */
export const OVERVIEW_PITCH = 45
export const HALO_MAX_ZOOM = 21.7
export const HALO_EDITING_MAX_ZOOM = 14
export const HALO_FLOAT_MARGIN_M = 2

/** Query param que activa el modo preview (ver los 12 recuerdos sin esperar). Poco obvio a propósito. */
export const PREVIEW_PARAM = 'recuerdo'

/** Query param del editor de posiciones. Solo funciona con `npm run dev`; no existe en el build. */
export const EDITOR_PARAM = 'editar'

/** TEMPORAL: query param para comparar estilos de mapa (ver map/setupMap.ts). Solo con `npm run dev`. */
export const STYLE_PARAM = 'estilo'

/** Fecha de desbloqueo (ISO yyyy-mm-dd) del recuerdo `id` (1..12): START_DATE + (id - 1) días. */
export function unlockDate(id: number): string {
  const [y, m, d] = START_DATE.split('-').map(Number) as [number, number, number]
  // Date.UTC evita desfases por zona horaria / horario de verano
  const date = new Date(Date.UTC(y, m - 1, d + id - 1))
  return date.toISOString().slice(0, 10)
}

/**
 * Día de hoy en ISO yyyy-mm-dd según la hora LOCAL del dispositivo (no UTC: a las 00:30 en
 * España el día ya es el siguiente aunque en UTC sea el anterior). Al ser ISO, se compara
 * con `<=` como texto.
 */
export function todayISO(now: Date = new Date()): string {
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${mm}-${dd}`
}
