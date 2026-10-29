import mapboxgl from 'mapbox-gl'
import type { Map as MapboxMap, MapMouseEvent, Marker } from 'mapbox-gl'
import type { LngLat } from '@/data/months'

// Lógica del mapa para el editor de posiciones (solo desarrollo): un marcador que se coloca
// tocando el mapa y se puede arrastrar. El panel (EditorPanel.vue) solo decide qué elemento se edita.

export interface PlaceEditor {
  /** Elemento que se está colocando (o null para ocultar el marcador). */
  setTarget(coords: LngLat | null): void
  destroy(): void
}

function createMarkerElement(): HTMLElement {
  const el = document.createElement('div')
  // Estilos en línea: es una pieza de desarrollo, no merece su propia hoja de estilos
  Object.assign(el.style, {
    width: '26px',
    height: '26px',
    borderRadius: '50%',
    border: '3px solid #fff',
    background: 'rgb(255 90 120 / 0.55)',
    boxShadow: '0 0 0 2px rgb(11 16 32 / 0.8), 0 0 14px rgb(255 90 120 / 0.9)',
    cursor: 'grab',
  })
  return el
}

/** `onMove` se llama al tocar el mapa y mientras se arrastra el marcador. */
export function createPlaceEditor(map: MapboxMap, onMove: (coords: LngLat) => void): PlaceEditor {
  let marker: Marker | null = null
  let hasTarget = false

  const emit = (lngLat: { lng: number; lat: number }): void => onMove([lngLat.lng, lngLat.lat])

  const onClick = (e: MapMouseEvent): void => {
    if (!hasTarget) return
    marker?.setLngLat(e.lngLat)
    emit(e.lngLat)
  }
  map.on('click', onClick)

  return {
    setTarget(coords) {
      hasTarget = coords !== null
      if (!coords) {
        marker?.remove()
        marker = null
        return
      }
      if (!marker) {
        marker = new mapboxgl.Marker({ element: createMarkerElement(), draggable: true })
        marker.on('drag', () => marker && emit(marker.getLngLat()))
        marker.setLngLat(coords).addTo(map)
      } else {
        marker.setLngLat(coords)
      }
    },
    destroy() {
      map.off('click', onClick)
      marker?.remove()
      marker = null
    },
  }
}
