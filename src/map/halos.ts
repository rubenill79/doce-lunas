import mapboxgl from 'mapbox-gl'
import type { Map as MapboxMap, Marker } from 'mapbox-gl'
import { HALO_MAX_ZOOM } from '@/config'
import type { LngLat } from '@/data/months'
import './halos.css'

// Desde lejos los modelos del mapa no se ven (están en metros reales), así que a zoom bajo cada
// mes se representa con un halo: un marcador HTML con el número del mes que pulsa si está
// desbloqueado. Son marcadores HTML y no una capa del mapa a propósito: la animación es CSS (la
// resuelve el compositor) y no obliga al mapa, que ya va justo con el terreno, a redibujarse en
// cada fotograma.

export interface HaloItem {
  /** Número del mes (1..12) */
  id: number
  coords: LngLat
  unlocked: boolean
}

export interface Halos {
  update(items: HaloItem[]): void
  /** Resalta el halo del mes abierto (o ninguno). */
  setActive(id: number | null): void
  destroy(): void
}

interface Entry {
  marker: Marker
  button: HTMLButtonElement
  coords: LngLat
}

export function createHalos(map: MapboxMap, onSelect: (id: number) => void): Halos {
  const entries = new Map<number, Entry>()
  let visible = map.getZoom() < HALO_MAX_ZOOM

  function createEntry(item: HaloItem): Entry {
    // El contenedor lo posiciona Mapbox con su propio `transform`; el botón va dentro para poder animarlo
    const anchor = document.createElement('div')
    anchor.className = 'halo-anchor'
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'halo'
    button.setAttribute('aria-label', `Recuerdo ${item.id}`)
    const ring = document.createElement('span')
    ring.className = 'halo__ring'
    const core = document.createElement('span')
    core.className = 'halo__core'
    core.textContent = String(item.id)
    button.append(ring, core)
    // stopPropagation: que el clic no llegue además al manejador de clics del mapa
    button.addEventListener('click', (event) => {
      event.stopPropagation()
      onSelect(item.id)
    })
    anchor.append(button)
    const marker = new mapboxgl.Marker({ element: anchor, anchor: 'center' }).setLngLat(item.coords).addTo(map)
    return { marker, button, coords: item.coords }
  }

  function sync(): void {
    for (const { button } of entries.values()) button.classList.toggle('halo--hidden', !visible)
  }

  // Solo se toca el DOM al cruzar el umbral de zoom, no en cada fotograma del zoom
  function onZoom(): void {
    const next = map.getZoom() < HALO_MAX_ZOOM
    if (next === visible) return
    visible = next
    sync()
  }
  map.on('zoom', onZoom)

  return {
    update(items) {
      const ids = new Set(items.map((i) => i.id))
      for (const [id, entry] of entries) {
        if (ids.has(id)) continue
        entry.marker.remove()
        entries.delete(id)
      }
      for (const item of items) {
        let entry = entries.get(item.id)
        if (!entry) {
          entry = createEntry(item)
          entries.set(item.id, entry)
        } else if (entry.coords[0] !== item.coords[0] || entry.coords[1] !== item.coords[1]) {
          entry.marker.setLngLat(item.coords)
          entry.coords = item.coords
        }
        entry.button.classList.toggle('halo--unlocked', item.unlocked)
        entry.button.classList.toggle('halo--locked', !item.unlocked)
      }
      sync()
    },
    setActive(id) {
      for (const [entryId, { button }] of entries) button.classList.toggle('halo--active', entryId === id)
    },
    destroy() {
      map.off('zoom', onZoom)
      for (const { marker } of entries.values()) marker.remove()
      entries.clear()
    },
  }
}
