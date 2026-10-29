// Genera public/models/bench.glb: un banco de parque (listones de madera sobre bastidor de hierro verde).
// Sin dependencias: escribe el glTF binario a mano, igual que las otras maquetas del proyecto.
//
// Uso:  node scripts/build-bench-glb.mjs
//
// Unidades de modelo: ~1,1 de largo × 0,6 de alto × 0,46 de fondo, Y arriba, el asiento mira a +Z.
// Mide así a propósito: los recuerdos se colocan a escala ~5 (mínimo del editor), con lo que sale un
// banco de unos 6 m, de presencia parecida a la del placeholder que sustituye (1 × 1,35).

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = fileURLToPath(new URL('../public/models/bench.glb', import.meta.url))

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) }

class Mesh {
  positions = []; normals = []; indices = []

  quad(a, b, c, d) {
    const n = norm(cross(sub(b, a), sub(c, a)))
    const base = this.positions.length / 3
    for (const p of [a, b, c, d]) { this.positions.push(...p); this.normals.push(...n) }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  /** Sólido convexo de caras cuadriláteras: da la vuelta a las que quedan mirando hacia dentro. */
  solid(points, faces) {
    const centroid = points.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / points.length)
    for (const face of faces) {
      const [a, b, c, d] = face.map((i) => points[i])
      const center = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]
      const outward = dot(cross(sub(b, a), sub(c, a)), sub(center, centroid)) > 0
      this.quad(...(outward ? [a, b, c, d] : [d, c, b, a]))
    }
  }

  /** Perfil de cuatro puntos [y, z] extruido a lo largo de X (permite piezas inclinadas). */
  extrude(x0, x1, profile) {
    const points = [...profile.map(([y, z]) => [x0, y, z]), ...profile.map(([y, z]) => [x1, y, z])]
    this.solid(points, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
  }

  box(x0, x1, y0, y1, z0, z1) {
    this.extrude(x0, x1, [[y0, z0], [y1, z0], [y1, z1], [y0, z1]])
  }
}

const mat = (name, color, rough) => ({
  name,
  pbrMetallicRoughness: { baseColorFactor: [...color, 1], metallicFactor: 0.1, roughnessFactor: rough },
})

function buildGlb(name, meshes, materials) {
  const chunks = []; const bufferViews = []; const accessors = []; let offset = 0
  const push = (buf, target) => {
    const padded = Buffer.alloc(Math.ceil(buf.length / 4) * 4); buf.copy(padded)
    bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, target })
    chunks.push(padded); offset += padded.length
    return bufferViews.length - 1
  }
  const primitives = meshes.map((m, i) => {
    const count = m.positions.length / 3
    const min = [Infinity, Infinity, Infinity]; const max = [-Infinity, -Infinity, -Infinity]
    for (let k = 0; k < m.positions.length; k += 3) for (let j = 0; j < 3; j++) {
      min[j] = Math.min(min[j], m.positions[k + j]); max[j] = Math.max(max[j], m.positions[k + j])
    }
    const aPos = accessors.push({ bufferView: push(Buffer.from(new Float32Array(m.positions).buffer), 34962), componentType: 5126, count, type: 'VEC3', min, max }) - 1
    const aNor = accessors.push({ bufferView: push(Buffer.from(new Float32Array(m.normals).buffer), 34962), componentType: 5126, count, type: 'VEC3' }) - 1
    const aIdx = accessors.push({ bufferView: push(Buffer.from(new Uint16Array(m.indices).buffer), 34963), componentType: 5123, count: m.indices.length, type: 'SCALAR' }) - 1
    return { attributes: { POSITION: aPos, NORMAL: aNor }, indices: aIdx, material: i, mode: 4 }
  })
  const gltf = {
    asset: { version: '2.0', generator: 'doce-lunas build-bench-glb' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0 }], meshes: [{ name, primitives }], materials,
    buffers: [{ byteLength: offset }], bufferViews, accessors,
  }
  const bin = Buffer.concat(chunks)
  let json = Buffer.from(JSON.stringify(gltf), 'utf8')
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)])
  const total = 12 + 8 + json.length + 8 + bin.length
  const header = Buffer.alloc(12); header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4); header.writeUInt32LE(total, 8)
  const jh = Buffer.alloc(8); jh.writeUInt32LE(json.length, 0); jh.writeUInt32LE(0x4e4f534a, 4)
  const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, jh, json, bh, bin])
}

// --- Medidas ---
const HALF = 0.56 // medio largo del asiento
const FRAME = [0.5, 0.56] // grosor en X del bastidor de cada extremo (±)
const SEAT_Y = [0.27, 0.295]
const ARM_Y = [0.43, 0.46]
/** Z del frente del respaldo a la altura y: se inclina hacia atrás al subir. */
const rake = (y) => -0.12 - 0.22 * (y - 0.3)

const wood = new Mesh()
// Asiento: tres listones de 0,10 de fondo con 0,03 de hueco
for (const [z0, z1] of [[-0.12, -0.02], [0.01, 0.11], [0.14, 0.24]]) wood.box(-HALF, HALF, SEAT_Y[0], SEAT_Y[1], z0, z1)
// Respaldo: tres listones inclinados, atornillados por delante de los montantes
for (const [y0, y1] of [[0.34, 0.405], [0.435, 0.5], [0.53, 0.595]]) {
  wood.extrude(-HALF, HALF, [[y0, rake(y0)], [y1, rake(y1)], [y1, rake(y1) + 0.02], [y0, rake(y0) + 0.02]])
}

const iron = new Mesh()
for (const side of [-1, 1]) {
  const [x0, x1] = side < 0 ? [-FRAME[1], -FRAME[0]] : FRAME
  iron.box(x0, x1, 0, 0.45, 0.17, 0.21) // pata delantera, sube hasta el reposabrazos
  iron.box(x0, x1, 0, SEAT_Y[0], -0.16, -0.12) // pata trasera
  iron.box(x0, x1, 0.24, SEAT_Y[0], -0.16, 0.21) // larguero bajo el asiento
  iron.extrude(x0, x1, [[SEAT_Y[0], rake(SEAT_Y[0]) - 0.04], [0.6, rake(0.6) - 0.04], [0.6, rake(0.6)], [SEAT_Y[0], rake(SEAT_Y[0])]]) // montante del respaldo
  iron.box(x0, x1, ARM_Y[0], ARM_Y[1], -0.19, 0.21) // reposabrazos
}

const glb = buildGlb('banco', [wood, iron], [mat('madera', [0.62, 0.4, 0.22], 0.8), mat('hierro', [0.1, 0.28, 0.2], 0.55)])
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, glb)
console.log(`bench.glb ${glb.length} bytes → ${OUT}`)
