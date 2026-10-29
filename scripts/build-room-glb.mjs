// Genera public/models/room.glb: una habitación abierta por delante (cama, escritorio con portátil, ventana,
// estantería, lámpara, planta…) para pegarla a la fachada de un edificio, como un corte al interior.
// Sin dependencias: escribe el glTF binario a mano (ver scripts/lib/glb.mjs).
//
// Uso:  node scripts/build-room-glb.mjs
//
// Se dibuja en METROS REALES (4 × 3,4 × 2,7 m) y se exporta a 1/5 (SCALE_FACTOR): los recuerdos se colocan
// a escala 5, que es el mínimo del editor, y así a escala 5 la habitación sale a tamaño real.
//
// Ejes del modelo: Y arriba, +X a la derecha viendo la habitación de frente, el frente abierto mira a +Z.
// Origen: centro de la pared del fondo, a ras del suelo (la cara exterior de esa pared es z = 0). Al
// colocarlo en el mapa, las coordenadas son las de la fachada y la habitación sobresale hacia fuera; con el
// giro 0 el frente mira al sur. La elevación del editor es la altura del suelo sobre el terreno.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Mesh, buildGlb, mat } from './lib/glb.mjs'

const OUT = fileURLToPath(new URL('../public/models/room.glb', import.meta.url))

const SCALE_FACTOR = 1 / 5

// --- Medidas de la caja (m) ---
const W = 4.0 // ancho: x ∈ [-2, 2]
const D = 3.4 // fondo: z ∈ [0, 3.4]
const H = 2.7 // altura libre
const T = 0.12 // grosor de las paredes
const X = W / 2 // pared derecha en +X, izquierda en -X
const IN = X - T // cara interior de las paredes laterales

/** Un material = una malla. Cada una dibuja en metros y se exporta con SCALE_FACTOR. */
const parts = {}
const part = (name, color, rough = 0.8, emissive) => {
  parts[name] = { mesh: new Mesh(SCALE_FACTOR), material: mat(name, color, rough, emissive) }
  return parts[name].mesh
}

const walls = part('paredes', [0.94, 0.86, 0.72])
const floor = part('suelo', [0.68, 0.48, 0.3], 0.7)
const ceiling = part('techo', [0.96, 0.96, 0.95])
const trim = part('marco', [0.96, 0.95, 0.92], 0.6)
const darkWood = part('madera-oscura', [0.48, 0.3, 0.18])
const lightWood = part('madera-clara', [0.78, 0.58, 0.36])
const mattress = part('colchon', [0.97, 0.96, 0.94])
const pillows = part('cojines', [0.6, 0.74, 0.92])
const blanket = part('manta', [0.86, 0.42, 0.34])
const chair = part('silla', [0.25, 0.45, 0.6])
const laptop = part('portatil', [0.16, 0.16, 0.18], 0.5)
const screen = part('pantalla', [0.6, 0.8, 1], 0.4, [0.5, 0.7, 1])
const lampLight = part('luz', [1, 0.85, 0.45], 0.4, [1, 0.72, 0.3])
const glass = part('cristal', [0.55, 0.75, 0.95], 0.2, [0.3, 0.5, 0.8])
const rug = part('alfombra', [0.9, 0.7, 0.5], 0.95)
const pot = part('maceta', [0.75, 0.4, 0.3])
const leaves = part('planta', [0.25, 0.6, 0.3])
const heart = part('corazon', [0.9, 0.2, 0.3], 0.5, [0.35, 0.05, 0.1])
const canvas = part('lienzo', [0.99, 0.97, 0.92])
const books = [
  part('libros-rojo', [0.78, 0.22, 0.2]),
  part('libros-azul', [0.2, 0.38, 0.7]),
  part('libros-mostaza', [0.88, 0.68, 0.2]),
]

// --- Cascarón: suelo y techo sobresalen 10 cm, paredes a los lados y al fondo, marco blanco en el frente ---
floor.box(-X - 0.1, X + 0.1, -0.16, 0, 0, D + 0.1)
ceiling.box(-X - 0.1, X + 0.1, H, H + 0.16, 0, D + 0.1)
walls.box(-X, X, 0, H, 0, T) // fondo (su cara exterior es la fachada del edificio)
walls.box(-X, -IN, 0, H, 0, D) // izquierda
walls.box(IN, X, 0, H, 0, D) // derecha
trim.box(-X - 0.1, X + 0.1, H - 0.08, H + 0.16, D, D + 0.1) // dintel
trim.box(-X - 0.1, X + 0.1, -0.16, 0.06, D, D + 0.1) // borde del suelo
trim.box(-X - 0.1, -IN + 0.06, 0, H, D, D + 0.1) // jamba izquierda
trim.box(IN - 0.06, X + 0.1, 0, H, D, D + 0.1) // jamba derecha

// --- Cama: cabecero contra la pared izquierda, larga a lo largo del fondo ---
darkWood.box(-IN, -IN + 0.08, 0, 1.0, 0.15, 1.65) // cabecero
darkWood.box(-IN + 0.08, 0.1, 0.05, 0.32, 0.18, 1.62) // somier
mattress.box(-IN + 0.1, 0.08, 0.32, 0.5, 0.2, 1.6)
pillows.box(-1.7, -1.25, 0.5, 0.62, 0.28, 0.85)
pillows.box(-1.7, -1.25, 0.5, 0.62, 0.95, 1.52)
blanket.box(-1.1, 0.1, 0.5, 0.56, 0.18, 1.62)

// --- Cuadro con un corazón de píxeles sobre la cama ---
darkWood.box(-1.45, -0.55, 1.35, 1.95, T, T + 0.04)
canvas.box(-1.4, -0.6, 1.4, 1.9, T + 0.04, T + 0.055)
{
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']
  const px = 0.07
  const x0 = -1.0 - (7 * px) / 2
  const y1 = 1.65 + (6 * px) / 2
  rows.forEach((row, r) => {
    for (const run of row.matchAll(/X+/g)) {
      heart.box(x0 + run.index * px, x0 + (run.index + run[0].length) * px, y1 - (r + 1) * px, y1 - r * px, T + 0.055, T + 0.075)
    }
  })
}

// --- Ventana en la pared del fondo, junto al escritorio ---
trim.box(0.35, 1.45, 0.95, 2.15, T, T + 0.05)
glass.box(0.43, 1.37, 1.03, 2.07, T + 0.05, T + 0.07)
trim.box(0.87, 0.93, 1.03, 2.07, T + 0.07, T + 0.1)
trim.box(0.43, 1.37, 1.52, 1.58, T + 0.07, T + 0.1)

// --- Escritorio con portátil y flexo, y una silla ---
lightWood.box(0.4, 1.8, 0.72, 0.76, T + 0.03, 0.75)
for (const [x, z] of [[0.45, 0.2], [1.7, 0.2], [0.45, 0.68], [1.7, 0.68]]) lightWood.box(x, x + 0.05, 0, 0.72, z, z + 0.05)
laptop.box(0.8, 1.3, 0.76, 0.78, 0.4, 0.7)
screen.box(0.8, 1.3, 0.78, 1.05, 0.38, 0.4)
lampLight.box(1.48, 1.67, 1.1, 1.18, 0.2, 0.5)
laptop.box(1.5, 1.65, 0.76, 0.79, 0.25, 0.4) // base del flexo
laptop.box(1.56, 1.59, 0.79, 1.1, 0.31, 0.34) // brazo
chair.box(0.85, 1.35, 0.44, 0.49, 1.0, 1.5)
chair.box(0.85, 1.35, 0.49, 0.95, 1.46, 1.5)
for (const [x, z] of [[0.87, 1.02], [1.28, 1.02], [0.87, 1.43], [1.28, 1.43]]) chair.box(x, x + 0.05, 0, 0.44, z, z + 0.05)

// --- Estantería con libros contra la pared derecha ---
const SH = { x0: 1.55, x1: IN, z0: 1.75, z1: 2.65, h: 1.9 }
lightWood.box(SH.x1 - 0.04, SH.x1, 0, SH.h, SH.z0, SH.z1) // trasera
lightWood.box(SH.x0, SH.x1, 0, SH.h, SH.z0, SH.z0 + 0.04) // lados
lightWood.box(SH.x0, SH.x1, 0, SH.h, SH.z1 - 0.04, SH.z1)
for (const y of [0, 0.6, 1.2, SH.h - 0.04]) lightWood.box(SH.x0, SH.x1, y, y + 0.04, SH.z0, SH.z1)
for (const [shelfY, count] of [[0.04, 5], [0.64, 6], [1.24, 4]]) {
  for (let i = 0; i < count; i++) {
    const z = SH.z0 + 0.06 + i * 0.15
    books[(i + Math.round(shelfY * 10)) % 3].box(SH.x0 + 0.04, SH.x1 - 0.05, shelfY, shelfY + 0.28 + (i % 3) * 0.05, z, z + 0.11)
  }
}

// --- Lámpara de pie, planta y alfombra ---
lampLight.box(-1.84, -1.62, 1.4, 1.7, 2.11, 2.33)
darkWood.box(-1.75, -1.71, 0, 1.4, 2.2, 2.24)
darkWood.box(-1.82, -1.64, 0, 0.03, 2.13, 2.31)
pot.box(-1.4, -1.1, 0, 0.3, 2.8, 3.1)
leaves.box(-1.45, -1.05, 0.3, 0.55, 2.75, 3.15)
leaves.box(-1.38, -1.12, 0.55, 0.85, 2.82, 3.08)
rug.box(-0.9, 1.1, 0, 0.012, 1.7, 3.1)

const used = Object.values(parts).filter((p) => p.mesh.indices.length > 0)
const glb = buildGlb('habitacion', used.map((p) => p.mesh), used.map((p) => p.material), 'doce-recuerdos build-room-glb')
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, glb)
console.log(`room.glb ${glb.length} bytes, ${used.length} materiales → ${OUT}`)
