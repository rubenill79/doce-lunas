import type { Map as MapboxMap } from 'mapbox-gl'
import type { MonthEntry } from '@/data/months'

// Modelos 3D sobre el mapa con la capa `model` nativa (mapbox-gl >= 3.x):
// una fuente GeoJSON con un punto por mes + una capa `model` cuyas propiedades
// (modelo, escala, rotación, traslación) salen de las `properties` de cada punto.
//
// Limitación conocida (style spec): con fuentes GeoJSON, `model-opacity` solo
// admite expresiones de zoom, no por feature. Para distinguir meses bloqueados
// de desbloqueados habrá que usar dos capas con `filter` (o `model-color`).
// Tampoco hay animaciones glTF: cualquier movimiento se hace cambiando propiedades.

const SOURCE_ID = 'months'
export const MODELS_LAYER_ID = 'months-models'

/** Clave con la que se registra cada .glb en el estilo (un mismo .glb se carga una sola vez). */
function modelKey(url: string): string {
  return `model:${url}`
}

/** Los .glb viven en `public/`; Mapbox los pide desde un worker, así que mejor URL absoluta. */
function absoluteUrl(url: string): string {
  return new URL(`${import.meta.env.BASE_URL}${url}`, window.location.href).href
}

/** Propiedades de cada punto; la capa `model` las lee con `['get', ...]`. */
interface MonthProperties {
  id: number
  model: string
  scale: [number, number, number]
  rotation: [number, number, number]
  translation: [number, number, number]
}

function toFeature(m: MonthEntry): GeoJSON.Feature<GeoJSON.Point, MonthProperties> {
  const s = m.model.scale
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: m.coords },
    properties: {
      id: m.id,
      model: modelKey(m.model.url),
      scale: [s, s, s],
      // Euler en grados
      rotation: m.model.rotation ?? [0, 0, 0],
      // [este, norte, altura] en metros respecto al punto; la altura se suma al
      // terreno porque `model-elevation-reference` es "ground" por defecto
      translation: [0, 0, m.model.elevation ?? 0],
    },
  }
}

/**
 * Registra los .glb y pinta un modelo por mes. Llamar tras `style.load`.
 * `onSelect` recibe el `id` del mes al hacer clic/tap en su modelo.
 */
export function addMonthModels(
  map: MapboxMap,
  months: MonthEntry[],
  onSelect: (id: number) => void,
): void {
  for (const m of months) {
    const key = modelKey(m.model.url)
    if (!map.hasModel(key)) map.addModel(key, absoluteUrl(m.model.url))
  }

  map.addSource(SOURCE_ID, {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: months.map(toFeature) },
  })

  map.addLayer({
    id: MODELS_LAYER_ID,
    type: 'model',
    source: SOURCE_ID,
    layout: { 'model-id': ['get', 'model'] },
    paint: {
      'model-scale': ['get', 'scale'],
      'model-rotation': ['get', 'rotation'],
      'model-translation': ['get', 'translation'],
      // Que el modelo no quede plano con la luz del estilo
      'model-emissive-strength': 0.4,
    },
  })

  map.on('click', MODELS_LAYER_ID, (e) => {
    const id: unknown = e.features?.[0]?.properties?.id
    if (typeof id === 'number') onSelect(id)
  })
  map.on('mouseenter', MODELS_LAYER_ID, () => {
    map.getCanvas().style.cursor = 'pointer'
  })
  map.on('mouseleave', MODELS_LAYER_ID, () => {
    map.getCanvas().style.cursor = ''
  })
}
