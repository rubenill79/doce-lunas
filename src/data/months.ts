import { MAP_CENTER, unlockDate } from '@/config'

/** Un hito del calendario. Único sitio donde se edita el contenido de la web. */
export interface MonthEntry {
  /** 1..12 */
  id: number
  title: string
  /** Fecha de desbloqueo (ISO yyyy-mm-dd) */
  date: string
  /** [lng, lat] */
  coords: [number, number]
  text: string
  photos: string[]
  model: {
    /** Ruta al .glb, relativa a `public/` (p. ej. `models/casa.glb`) */
    url: string
    /** Factor uniforme sobre el tamaño del .glb (1 unidad = 1 metro) */
    scale: number
    /** Euler [x, y, z] en grados */
    rotation?: [number, number, number]
    /** Metros sobre el terreno */
    elevation?: number
  }
  camera?: { zoom: number; pitch: number; bearing: number }
}

/** Desplaza el centro del mapa en metros aprox. (solo para los datos de ejemplo). */
function nearCenter(eastM: number, northM: number): [number, number] {
  const [lng, lat] = MAP_CENTER
  const dLat = northM / 111_320
  const dLng = eastM / (111_320 * Math.cos((lat * Math.PI) / 180))
  return [lng + dLng, lat + dLat]
}

// PLACEHOLDER: datos de ejemplo. Fase 4 los ampliará a los 12 hitos reales.
export const MONTHS: MonthEntry[] = [
  {
    id: 1,
    title: 'Mes 1 (placeholder)',
    date: unlockDate(1),
    coords: nearCenter(0, 0),
    text: 'Texto de ejemplo.',
    photos: [],
    model: { url: 'models/placeholder.glb', scale: 40 },
  },
  {
    id: 2,
    title: 'Mes 2 (placeholder)',
    date: unlockDate(2),
    coords: nearCenter(250, 120),
    text: 'Texto de ejemplo.',
    photos: [],
    // Rotado y elevado para comprobar rotación y elevación sobre el terreno
    model: { url: 'models/placeholder.glb', scale: 60, rotation: [0, 0, 45], elevation: 10 },
  },
  {
    id: 3,
    title: 'Mes 3 (placeholder)',
    date: unlockDate(3),
    coords: nearCenter(-300, -180),
    text: 'Texto de ejemplo.',
    photos: [],
    model: { url: 'models/placeholder.glb', scale: 90, rotation: [0, 0, -30] },
  },
]
