import mapboxgl from 'mapbox-gl'
import type {
  FillExtrusionLayerSpecification,
  GeoJSONSourceSpecification,
  Map as MapboxMap,
  StyleSpecification,
} from 'mapbox-gl'
import {
  BUILDINGS_DATA_URL,
  BUILDINGS_HANDOFF_ZOOM,
  BUILDINGS_MIN_ZOOM,
  BUILDINGS_RISE_ZOOMS,
  MAP_BEARING,
  MAP_BOUNDS_PADDING_DEG,
  MAP_CENTER,
  MAP_MAX_PITCH,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_PITCH,
  MAP_ZOOM,
  STYLE_PARAM,
} from '@/config'

export const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12'

/**
 * TEMPORAL mientras se decide el aspecto del mapa: `?estilo=` permite compararlos en el móvil.
 *  - actual:   satélite con calles (el de siempre).
 *  - noche:    Mapbox Standard de noche: ciudad 3D iluminada; los modelos reciben su misma luz.
 *  - satelite: Standard Satellite con luz de ocaso: foto satélite, sin edificios 3D.
 *  - mixto:    Standard de noche con la foto satélite como suelo a todos los zooms; de cerca
 *              (desde el zoom 15) los edificios 3D de Standard se levantan sobre la foto.
 *              Es el estilo por defecto.
 *  - ocaso:    como mixto pero con luz de ocaso: los edificios salen marrones en vez de casi
 *              negros y la foto se ve mejor entre ellos.
 * Los estilos Standard se cargan como `import` dentro de un estilo vacío (Standard Satellite no
 * carga como estilo raíz) y el preajuste de luz va en la configuración del import.
 */
export type MapStyleName = 'actual' | 'noche' | 'satelite' | 'mixto' | 'ocaso'

function standardBasemap(url: string, lightPreset: string): StyleSpecification {
  return { version: 8, imports: [{ id: 'basemap', url, config: { lightPreset } }], sources: {}, layers: [] }
}

/**
 * Standard con la foto satélite en su slot `bottom`: por encima de suelo y agua, por debajo de
 * calles, edificios y etiquetas. Se ve a todos los zooms, también de cerca (no se funde). Con
 * `emissive-strength` 0.5, como la capa de Standard Satellite, la foto recibe la luz del
 * preajuste y no desentona con la ciudad.
 */
function standardOverSatellite(lightPreset: string): StyleSpecification {
  const base = standardBasemap('mapbox://styles/mapbox/standard', lightPreset)
  const buildings = buildingModels()
  return {
    ...base,
    sources: {
      'satelite-lejos': { type: 'raster', url: 'mapbox://mapbox.satellite', tileSize: 256 },
      'edificios-maqueta': buildings.source,
    },
    layers: [
      {
        id: 'satelite-lejos',
        type: 'raster',
        source: 'satelite-lejos',
        slot: 'bottom',
        paint: { 'raster-emissive-strength': 0.5 },
      },
      buildings.layer,
    ],
  }
}

/**
 * Maquetas de edificios de OpenStreetMap alrededor de cada sitio colocado (ver BUILDINGS_* en
 * config.ts). Mismo color y mismo slot `middle` que la capa `3d-building` de Standard, para recibir
 * su luz y que el relevo al acercarse no se note; y crecen del suelo igual que ella.
 */
function buildingModels(): { source: GeoJSONSourceSpecification; layer: FillExtrusionLayerSpecification } {
  return {
    source: {
      type: 'geojson',
      // Mapbox lo pide desde un worker: mejor URL absoluta
      data: new URL(`${import.meta.env.BASE_URL}${BUILDINGS_DATA_URL}`, window.location.href).href,
      attribution: '© colaboradores de OpenStreetMap',
    },
    layer: {
      id: 'edificios-maqueta',
      type: 'fill-extrusion',
      source: 'edificios-maqueta',
      slot: 'middle',
      minzoom: BUILDINGS_MIN_ZOOM,
      maxzoom: BUILDINGS_HANDOFF_ZOOM,
      paint: {
        // Standard: hsl(h - 10, s + 10, l) sobre su `colorBuildings` por defecto, hsl(40, 43%, 93%)
        'fill-extrusion-color': 'hsl(30, 53%, 93%)',
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
        'fill-extrusion-ambient-occlusion-intensity': 0.15,
        'fill-extrusion-vertical-scale': [
          'interpolate',
          ['linear'],
          ['zoom'],
          BUILDINGS_MIN_ZOOM,
          0,
          BUILDINGS_MIN_ZOOM + BUILDINGS_RISE_ZOOMS,
          1,
        ],
      },
    },
  }
}

const STYLES: Record<MapStyleName, string | StyleSpecification> = {
  actual: SATELLITE_STYLE,
  noche: standardBasemap('mapbox://styles/mapbox/standard', 'night'),
  satelite: standardBasemap('mapbox://styles/mapbox/standard-satellite', 'dusk'),
  mixto: standardOverSatellite('night'),
  ocaso: standardOverSatellite('dusk'),
}

/** Estilo pedido en la URL. Fuera de desarrollo siempre es el mixto: el parámetro no llega al build. */
export function styleFromUrl(): MapStyleName {
  if (!import.meta.env.DEV) return 'mixto'
  const name = new URLSearchParams(window.location.search).get(STYLE_PARAM)
  return name === 'actual' || name === 'noche' || name === 'satelite' || name === 'ocaso' ? name : 'mixto'
}

/** Caja [[oeste, sur], [este, norte]] que contiene todos los puntos más un margen. */
function boundsAround(points: [number, number][], padDeg: number): [[number, number], [number, number]] {
  const lngs = points.map(([lng]) => lng)
  const lats = points.map(([, lat]) => lat)
  return [
    [Math.min(...lngs) - padDeg, Math.min(...lats) - padDeg],
    [Math.max(...lngs) + padDeg, Math.max(...lats) + padDeg],
  ]
}

/**
 * Crea el mapa satélite inclinado. `points` son las coordenadas de todos los hitos:
 * el desplazamiento se limita a la caja que los contiene, para que no se pierda.
 */
export function createMap(
  container: HTMLElement,
  accessToken: string,
  points: [number, number][],
  style: MapStyleName = 'mixto',
): MapboxMap {
  return new mapboxgl.Map({
    container,
    accessToken,
    style: STYLES[style],
    center: MAP_CENTER,
    zoom: MAP_ZOOM,
    pitch: MAP_PITCH,
    bearing: MAP_BEARING,
    minZoom: MAP_MIN_ZOOM,
    maxZoom: MAP_MAX_ZOOM,
    maxPitch: MAP_MAX_PITCH,
    maxBounds: boundsAround(points, MAP_BOUNDS_PADDING_DEG),
    // Los estilos clásicos podrían arrancar en globo en GL JS v3; aquí queremos plano
    projection: 'mercator',
    // Bordes más limpios en los modelos 3D
    antialias: true,
  })
}
