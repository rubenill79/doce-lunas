import type { LngLat, ModelSpec } from './months'

/** Una estación: al pulsar su objeto en el mapa aparece la opción de viajar. */
export interface StationEntry {
  /** Identificador estable (también es la clave en places.json) */
  id: string
  name: string
  coords: LngLat
  model: ModelSpec
}

// PLACEHOLDER: coordenadas aproximadas; se ajustan con el editor del mapa (?editar).
export const STATIONS: StationEntry[] = [
  {
    id: 'madrid-atocha',
    name: 'Madrid-Puerta de Atocha',
    coords: [-3.6892, 40.4065],
    model: { url: 'models/station.glb', scale: 120 },
  },
  {
    id: 'sevilla-santa-justa',
    name: 'Sevilla-Santa Justa',
    coords: [-5.9753, 37.3922],
    model: { url: 'models/station.glb', scale: 120 },
  },
]
