import { defineStore } from 'pinia'
import type { LngLat } from '@/data/months'
import { flyToMonth, flyToOverview, flyToPoint, releasePadding } from '@/map/flyTo'
import { mapRef } from '@/map/mapInstance'
import { useCalendarStore } from '@/stores/calendar'
import { useJourneyStore } from '@/stores/journey'
import { usePlacesStore } from '@/stores/places'

/**
 * Orquesta los movimientos del usuario por el calendario: ir a un mes (con su vuelo, o pasando
 * por la estación si está lejos), volver a la vista general y cerrar el recuerdo.
 * Los componentes solo llaman a estas acciones; no tocan la cámara ni los otros stores.
 */
export const useNavigationStore = defineStore('navigation', () => {
  const calendar = useCalendarStore()
  const journey = useJourneyStore()
  const places = usePlacesStore()

  /** Cada movimiento nuevo invalida al anterior: si se pulsa otro mes a mitad de vuelo, el primero no abre nada al acabar. */
  let latest = 0

  async function goToMonth(id: number): Promise<void> {
    const map = mapRef.value
    const month = places.months.find((m) => m.id === id)
    if (!map || !month || journey.status === 'travelling') return

    const mine = ++latest
    journey.closeStation()

    // Un mes bloqueado no mueve la cámara: solo se enseña el aviso con su fecha
    if (!calendar.isUnlocked(id)) {
      calendar.select(id)
      return
    }
    calendar.clearSelection()

    // Si está al otro lado de un viaje, se va a la estación de este lado y se ofrece el tren
    const station = journey.stationToReach(month.coords, map.getCenter().toArray() as LngLat)
    if (station) {
      if ((await flyToPoint(map, station.coords)) === 'arrived' && mine === latest) journey.openStation(station.id)
      return
    }

    if ((await flyToMonth(map, month)) === 'arrived' && mine === latest) calendar.select(id)
  }

  /** Cierra el recuerdo (o el aviso de bloqueo) y devuelve el centro del mapa a la pantalla. */
  function closeMonth(): void {
    calendar.clearSelection()
    if (mapRef.value) releasePadding(mapRef.value)
  }

  function goToOverview(): void {
    const map = mapRef.value
    if (!map || journey.status === 'travelling') return
    latest++ // invalida cualquier vuelo anterior que aún esté en marcha
    calendar.clearSelection()
    journey.closeStation()
    void flyToOverview(map, [...places.months.map((m) => m.coords), ...places.stations.map((s) => s.coords)])
  }

  return { goToMonth, closeMonth, goToOverview }
})
