import mapboxgl from 'mapbox-gl'
import type { Map as MapboxMap } from 'mapbox-gl'
import {
  MAP_BEARING,
  MAP_CENTER,
  MAP_MAX_PAN_DEG,
  MAP_MAX_PITCH,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_PITCH,
  MAP_ZOOM,
} from '@/config'

export const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12'

/** Crea el mapa satélite inclinado, con límites de cámara para que no se pierda. */
export function createMap(container: HTMLElement, accessToken: string): MapboxMap {
  const [lng, lat] = MAP_CENTER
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
    maxBounds: [
      [lng - MAP_MAX_PAN_DEG, lat - MAP_MAX_PAN_DEG],
      [lng + MAP_MAX_PAN_DEG, lat + MAP_MAX_PAN_DEG],
    ],
    // Los estilos clásicos podrían arrancar en globo en GL JS v3; aquí queremos plano
    projection: 'mercator',
    // Bordes más limpios en los modelos 3D
    antialias: true,
  })
}
