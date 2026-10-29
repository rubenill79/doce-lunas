import mapboxgl from 'mapbox-gl'
import type { Map as MapboxMap } from 'mapbox-gl'
import {
  MAP_BEARING,
  MAP_BOUNDS_PADDING_DEG,
  MAP_CENTER,
  MAP_MAX_PITCH,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_PITCH,
  MAP_ZOOM,
} from '@/config'

export const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12'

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
): MapboxMap {
  return new mapboxgl.Map({
    container,
    accessToken,
    style: SATELLITE_STYLE,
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
