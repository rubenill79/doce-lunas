// Utilidades comunes de los generadores de modelos (scripts/build-*-glb.mjs): escriben un glTF binario
// a mano, sin dependencias. Las piezas se dibujan con cajas y prismas; cada `Mesh` es un material.

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) }

export class Mesh {
  positions = []; normals = []; indices = []

  /** `k` multiplica todas las medidas: permite dibujar en metros reales y exportar a otra escala. */
  constructor(k = 1) { this.k = k }

  quad(a, b, c, d) {
    const n = norm(cross(sub(b, a), sub(c, a)))
    const base = this.positions.length / 3
    for (const p of [a, b, c, d]) { this.positions.push(p[0] * this.k, p[1] * this.k, p[2] * this.k); this.normals.push(...n) }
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

  /**
   * Caja que se gira alrededor del eje Z (se inclina hacia un lado, vista de frente). `turns` son pares
   * [[x, y], grados] que se aplican en orden: así una cabeza gira sobre el cuello y luego con todo el tronco.
   * Un giro positivo lleva la parte de arriba hacia -X.
   */
  tiltedBox(x0, x1, y0, y1, z0, z1, turns = []) {
    const turn = ([x, y, z], [[px, py], deg]) => {
      const a = (deg * Math.PI) / 180
      const dx = x - px
      const dy = y - py
      return [px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a), z]
    }
    const corners = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]
    this.solid(corners.map((corner) => turns.reduce(turn, corner)), [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]])
  }
}

export const mat = (name, color, rough, emissive) => ({
  name,
  pbrMetallicRoughness: { baseColorFactor: [...color, 1], metallicFactor: 0.1, roughnessFactor: rough },
  ...(emissive ? { emissiveFactor: emissive } : {}),
})

export function buildGlb(name, meshes, materials, generator = 'doce-recuerdos') {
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
    asset: { version: '2.0', generator }, scene: 0, scenes: [{ nodes: [0] }],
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
