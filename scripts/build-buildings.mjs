// Genera public/data/buildings.geojson: los edificios de OpenStreetMap alrededor de cada sitio ya
// colocado (© colaboradores de OpenStreetMap, licencia ODbL). La web los dibuja en 3D desde bastante
// más lejos de lo que lo hace Mapbox Standard (zoom 15), como una maqueta alrededor de cada sitio.
//
// Uso:  node scripts/build-buildings.mjs [--cache <carpeta>]
//   --cache  guarda/reutiliza la descarga de Overpass
//
// Los sitios salen de src/data/places.json (recuerdos y estaciones que ya has colocado con el
// editor): los que aún no están ahí son provisionales y se moverán, así que no se hornean.
// HAY QUE REPETIRLO cuando muevas un sitio o coloques uno nuevo.
//
// PRIVACIDAD: la descarga envía a Overpass (un servicio público) las coordenadas aproximadas de esos
// sitios, que son personales. Es lo único que sale del equipo; no se envía nada más.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PLACES = fileURLToPath(new URL('../src/data/places.json', import.meta.url))
const OUT = fileURLToPath(new URL('../public/data/buildings.geojson', import.meta.url))

/** Radio alrededor de cada sitio (m). Más radio = más edificios en la maqueta y más peso. */
const RADIUS_M = 700
/** Decimales de las coordenadas: 5 son ~1,1 m, de sobra para verlos desde lejos. */
const DECIMALS = 5
const METERS_PER_LEVEL = 3

const cacheArg = process.argv.indexOf('--cache')
const CACHE = cacheArg > -1 ? process.argv[cacheArg + 1] : null
if (CACHE) mkdirSync(CACHE, { recursive: true })

// Los servidores públicos de Overpass fallan a ratos (el 2026-10-29 solo respondía el de openstreetmap.fr)
const SERVERS = [
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

async function overpass(name, query) {
  const file = CACHE ? join(CACHE, `${name}.json`) : null
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  for (const url of SERVERS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          accept: 'application/json',
          'user-agent': 'doce-recuerdos-personal-project/0.1 (private gift app)',
        },
        signal: AbortSignal.timeout(90000),
      })
      if (!res.ok) {
        console.log(`  ${new URL(url).host}: HTTP ${res.status}, pruebo el siguiente`)
        continue
      }
      const text = await res.text()
      if (file) writeFileSync(file, text)
      return JSON.parse(text)
    } catch (error) {
      console.log(`  ${new URL(url).host}: ${error.name === 'TimeoutError' ? 'sin respuesta' : error.message}, pruebo el siguiente`)
    }
  }
  throw new Error(`Overpass no respondió para ${name}`)
}

// --- Sitios colocados ---
const places = JSON.parse(readFileSync(PLACES, 'utf8'))
const points = [...Object.values(places.months), ...Object.values(places.stations)]
  .map((p) => p.coords)
  .filter((c) => Array.isArray(c))
if (points.length === 0) throw new Error('No hay sitios colocados en places.json')

// --- Alturas ---
const parseMeters = (v) => {
  const m = /^\s*(-?\d+(?:[.,]\d+)?)/.exec(v ?? '')
  return m ? Number(m[1].replace(',', '.')) : null
}

/** Altura por defecto según el tipo de edificio, cuando OSM no dice la altura ni las plantas. */
const DEFAULT_HEIGHT = {
  house: 6, detached: 6, semidetached_house: 6, terrace: 6, bungalow: 4, farm: 6,
  garage: 3, garages: 3, carport: 3, shed: 3, hut: 3, kiosk: 3, roof: 4, service: 4,
  apartments: 15, residential: 12, dormitory: 12,
  commercial: 12, retail: 8, office: 15, hotel: 15, hospital: 15, university: 12, school: 10,
  church: 16, cathedral: 25, chapel: 8, industrial: 8, warehouse: 8, train_station: 12,
}

function heightOf(tags) {
  const h = parseMeters(tags.height)
  if (h !== null && h > 0) return Math.min(h, 400)
  const levels = Number(tags['building:levels'])
  if (Number.isFinite(levels) && levels > 0) return Math.min(levels * METERS_PER_LEVEL + 1, 400)
  return DEFAULT_HEIGHT[tags.building] ?? 9
}

function minHeightOf(tags) {
  const h = parseMeters(tags.min_height)
  if (h !== null && h > 0) return h
  const level = Number(tags['building:min_level'])
  return Number.isFinite(level) && level > 0 ? level * METERS_PER_LEVEL : 0
}

// --- Geometría ---
const round = (n) => Number(n.toFixed(DECIMALS))
const toCoords = (geometry) => geometry.map((p) => [round(p.lon), round(p.lat)])
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const isClosed = (r) => r.length >= 4 && same(r[0], r[r.length - 1])

/** Une tramos sueltos (los muros de un multipolígono suelen venir en varias vías) en anillos cerrados. */
function assembleRings(segments) {
  const pool = segments.map((s) => s.slice())
  const rings = []
  while (pool.length) {
    let ring = pool.pop()
    while (!isClosed(ring) && pool.length) {
      const end = ring[ring.length - 1]
      const i = pool.findIndex((s) => same(s[0], end) || same(s[s.length - 1], end))
      if (i < 0) break
      let next = pool.splice(i, 1)[0]
      if (!same(next[0], end)) next = next.reverse()
      ring = ring.concat(next.slice(1))
    }
    if (isClosed(ring)) rings.push(ring)
  }
  return rings
}

/** ¿Está el punto dentro del anillo? (rayo hacia la derecha) */
function inside(point, ring) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > point[1] !== yj > point[1] && point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi) result = !result
  }
  return result
}

function polygonsOf(element) {
  if (element.type === 'way') {
    const ring = toCoords(element.geometry ?? [])
    return isClosed(ring) ? [[ring]] : []
  }
  const members = (element.members ?? []).filter((m) => m.type === 'way' && m.geometry)
  const outers = assembleRings(members.filter((m) => m.role !== 'inner').map((m) => toCoords(m.geometry)))
  const inners = assembleRings(members.filter((m) => m.role === 'inner').map((m) => toCoords(m.geometry)))
  return outers.map((outer) => [outer, ...inners.filter((inner) => inside(inner[0], outer))])
}

// --- Descarga y conversión ---
// Vías con `building` y multipolígonos (edificios con patio). Las relaciones `type=building` no hacen
// falta: su contorno ya sale como vía. OJO: `out geom` a secas; con `tags` detrás se pierden los
// miembros de las relaciones y los edificios grandes con patio desaparecen.
const around = points
  .map(([lng, lat]) => `way["building"](around:${RADIUS_M},${lat},${lng});relation["building"]["type"="multipolygon"](around:${RADIUS_M},${lat},${lng});`)
  .join('')
console.log(`Sitios: ${points.length}. Se envían sus coordenadas a Overpass (radio ${RADIUS_M} m)…`)
const data = await overpass('edificios', `[out:json][timeout:170];(${around});out geom;`)

const features = []
const seen = new Set()
let omitted = 0
for (const el of data.elements) {
  const key = `${el.type}/${el.id}`
  const tags = el.tags ?? {}
  if (seen.has(key) || tags.building === 'no' || tags.location === 'underground') continue
  seen.add(key)
  const polygons = polygonsOf(el)
  if (polygons.length === 0) { omitted++; continue }
  const properties = { height: heightOf(tags) }
  const min = minHeightOf(tags)
  if (min > 0 && min < properties.height) properties.min_height = min
  for (const coordinates of polygons) features.push({ type: 'Feature', properties, geometry: { type: 'Polygon', coordinates } })
}

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, JSON.stringify({ type: 'FeatureCollection', features }))
const kb = Math.round(statSync(OUT).size / 1024)
console.log(`Edificios: ${features.length} (${omitted} sin geometría cerrada, omitidos). ${OUT} → ${kb} KB`)
