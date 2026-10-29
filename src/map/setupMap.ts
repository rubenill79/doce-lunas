import mapboxgl from 'mapbox-gl'
import type { Map as MapboxMap, StyleSpecification } from 'mapbox-gl'
import {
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
 * Los estilos Standard se cargan como `import` dentro de un estilo vacío (Standard Satellite no
 * carga como estilo raíz) y el preajuste de luz va en la configuración del import.
 */
export type MapStyleName = 'actual' | 'noche' | 'satelite'

function standardBasemap(url: string, lightPreset: string): StyleSpecification {
  return { version: 8, imports: [{ id: 'basemap', url, config: { lightPreset } }], sources: {}, layers: [] }
}

const STYLES: Record<MapStyleName, string | StyleSpecification> = {
  actual: SATELLITE_STYLE,
  noche: standardBasemap('mapbox://styles/mapbox/standard', 'night'),
  satelite: standardBasemap('mapbox://styles/mapbox/standard-satellite', 'dusk'),
}

/** Estilo pedido en la URL. Fuera de desarrollo siempre es el actual: el parámetro no llega al build. */
export function styleFromUrl(): MapStyleName {
  if (!import.meta.env.DEV) return 'actual'
  const name = new URLSearchParams(window.location.search).get(STYLE_PARAM)
  return name === 'noche' || name === 'satelite' ? name : 'actual'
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
  style: MapStyleName = 'actual',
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
