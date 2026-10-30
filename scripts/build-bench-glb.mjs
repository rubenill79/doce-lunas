// Genera public/models/bench.glb: un banco de parque (listones de madera sobre bastidor de hierro verde) con una
// pareja sentada, low poly: ella con la cabeza apoyada en el hombro de la otra persona, que la rodea con el brazo.
// Sin dependencias: escribe el glTF binario a mano, igual que las otras maquetas del proyecto.
//
// Uso:  node scripts/build-bench-glb.mjs
//
// Unidades de modelo: ~1,1 de largo × 0,85 de alto (con las cabezas) × 0,46 de fondo, Y arriba, el asiento mira a +Z.
// Mide así a propósito: los recuerdos se colocan a escala ~5 (mínimo del editor), con lo que sale un
// banco de unos 6 m, de presencia parecida a la del placeholder que sustituye (1 × 1,35).
// Las figuras están a la escala de un banco real (1 unidad ≈ 1,6 m): sentadas miden ~0,84 unidades.
// El aspecto de cada persona (pelo, piel, ropa) está en LOOK, justo antes de dibujarlas.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Mesh, buildGlb, mat } from './lib/glb.mjs'

const OUT = fileURLToPath(new URL('../public/models/bench.glb', import.meta.url))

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

// --- La pareja ---
// Cada persona se dibuja con cajas: piernas y zapatillas fijas, y tronco, brazos y cabeza que giran (inclinación).
// `lean` inclina el tronco desde la cadera y `tilt` la cabeza desde el cuello, en grados hacia -X (hacia la persona de la izquierda).
// El aspecto sale de una foto de los dos; en ella no se ven el pantalón ni las zapatillas, así que esos colores son inventados.
const LOOK = {
  ojos: [0.1, 0.07, 0.07],
  pantalon: [0.17, 0.2, 0.3], // inventado
  zapatillas: [0.93, 0.92, 0.88], // inventado
  oro: [0.93, 0.74, 0.28],
  // A la izquierda viendo el banco de frente: pelo corto castaño oscuro, cejas marcadas, barba corta y camiseta blanca de punto
  izquierda: { piel: [0.88, 0.68, 0.54], pelo: [0.17, 0.11, 0.08], barba: [0.32, 0.23, 0.18], ropa: [0.93, 0.92, 0.89] },
  // A la derecha, la que apoya la cabeza: melena larga y lisa casi negra con raya en medio, piel morena,
  // top de crochet blanco roto con los hombros y los brazos al aire, colgante y pendiente dorados
  derecha: { piel: [0.76, 0.53, 0.38], pelo: [0.12, 0.09, 0.09], ropa: [0.9, 0.86, 0.8] },
}
const eyes = new Mesh()
const pants = new Mesh()
const shoes = new Mesh()
const gold = new Mesh()
const beard = new Mesh()
const skins = { izquierda: new Mesh(), derecha: new Mesh() }
const hairs = { izquierda: new Mesh(), derecha: new Mesh() }
const tops = { izquierda: new Mesh(), derecha: new Mesh() }

const SEAT = SEAT_Y[1] // cara superior del asiento
const KNEE = SEAT + 0.075 // parte alta de los muslos
const SEAT_FRONT = 0.24 // borde delantero del último listón del asiento: las piernas tienen que colgar por delante
const KNEE_Z = SEAT_FRONT + 0.075 // z de la rodilla

/**
 * Dibuja una persona sentada con el centro del cuerpo en x = cx.
 * `sleeves`: 'cortas' (manga corta, antebrazos al aire) o 'sin' (hombros y brazos al aire, como un top de tirantes).
 */
function sit(who, { cx, torso, head, lean, tilt, longHair, eyesClosed, armsAround, sleeves, hasBeard, brow, jewelry }) {
  const hair = hairs[who]
  const top = tops[who]
  const skin = skins[who]
  const hip = [[cx, SEAT + 0.005], lean]
  const shoulderY = SEAT + 0.005 + torso
  const neck = [[cx, shoulderY], tilt] // la cabeza gira sobre su base del cuello y luego se inclina con el tronco
  const upper = [hip]
  const crown = [neck, hip]
  const chinY = shoulderY + 0.03
  const headTop = chinY + head
  const half = head / 2

  // Piernas: muslos sobre el asiento hasta pasar su borde delantero (z = 0,24), pantorrillas colgando por delante de él y zapatillas
  for (const [x0, x1] of [[cx - 0.095, cx - 0.005], [cx + 0.005, cx + 0.095]]) {
    pants.box(x0, x1, SEAT, KNEE, -0.03, KNEE_Z)
    pants.box(x0, x1, 0.04, KNEE, SEAT_FRONT + 0.015, KNEE_Z)
    shoes.box(x0 - 0.005, x1 + 0.005, 0, 0.04, SEAT_FRONT, KNEE_Z + 0.105)
  }

  // Tronco con la ropa. El top de tirantes deja los hombros al aire: arriba se estrecha y los lados son piel
  if (sleeves === 'sin') {
    top.tiltedBox(cx - 0.1, cx + 0.1, SEAT + 0.005, shoulderY - 0.08, -0.1, 0.04, upper)
    top.tiltedBox(cx - 0.06, cx + 0.06, shoulderY - 0.08, shoulderY, -0.1, 0.04, upper)
    for (const side of [-1, 1]) skin.tiltedBox(side < 0 ? cx - 0.1 : cx + 0.06, side < 0 ? cx - 0.06 : cx + 0.1, shoulderY - 0.08, shoulderY, -0.1, 0.04, upper)
  } else {
    top.tiltedBox(cx - 0.1, cx + 0.1, SEAT + 0.005, shoulderY, -0.1, 0.04, upper)
  }
  // Brazos: el de fuera cuelga y la mano descansa en el regazo
  const armTop = shoulderY - 0.02
  const sleeveEnd = sleeves === 'cortas' ? armTop - 0.09 : armTop
  for (const side of [-1, 1]) {
    if (armsAround && side === 1) continue // este brazo rodea a la otra persona por detrás
    const [outer0, outer1] = side < 0 ? [cx - 0.145, cx - 0.1] : [cx + 0.1, cx + 0.145]
    // El antebrazo arranca en el codo (abajo del brazo, a su misma profundidad) y sale hacia delante por el costado del tronco,
    // un poco metido en él: así la mano que asoma por delante se ve unida al brazo. Si el antebrazo empezara dentro del
    // tronco, quedaría tapado y la mano parecería flotar sola delante de la barriga.
    const [fore0, fore1] = side < 0 ? [cx - 0.13, cx - 0.07] : [cx + 0.07, cx + 0.13]
    skin.tiltedBox(outer0, outer1, KNEE, sleeveEnd, -0.075, -0.005, upper) // brazo, hasta el codo
    if (sleeveEnd < armTop) top.tiltedBox(outer0 - 0.004, outer1 + 0.004, sleeveEnd, armTop, -0.079, -0.001, upper) // manga corta
    skin.tiltedBox(fore0, fore1, KNEE, KNEE + 0.05, -0.075, 0.075, upper) // antebrazo
    skin.tiltedBox(fore0 + 0.005, fore1 - 0.005, KNEE, KNEE + 0.04, 0.075, 0.13, upper) // mano, apoyada en el muslo
  }

  // Cuello y cabeza (ojos abiertos, o cerrados como dos rayas) con las cejas, del color del pelo
  skin.tiltedBox(cx - 0.03, cx + 0.03, shoulderY - 0.01, shoulderY + 0.035, -0.055, 0.005, crown)
  skin.tiltedBox(cx - half, cx + half, chinY, headTop, -0.08, 0.06, crown)
  const eyeY = headTop - head * 0.42
  const eyeH = eyesClosed ? 0.006 : 0.018
  const browY = eyeY + eyeH + 0.004
  for (const side of [-1, 1]) {
    eyes.tiltedBox(cx + side * 0.032 - 0.01, cx + side * 0.032 + 0.01, eyeY, eyeY + eyeH, 0.06, 0.066, crown)
    hair.tiltedBox(cx + side * 0.032 - 0.017, cx + side * 0.032 + 0.017, browY, browY + brow, 0.06, 0.068, crown)
  }

  // Barba corta: mandíbula y barbilla, y las patillas que suben por las mejillas
  if (hasBeard) {
    beard.tiltedBox(cx - half - 0.003, cx + half + 0.003, chinY - 0.002, chinY + head * 0.3, -0.02, 0.066, crown)
    for (const side of [-1, 1]) {
      const [x0, x1] = side < 0 ? [cx - half - 0.003, cx - half + 0.026] : [cx + half - 0.026, cx + half + 0.003]
      beard.tiltedBox(x0, x1, chinY, eyeY - 0.012, -0.02, 0.064, crown)
    }
  }

  // Pelo. Corto: casquete que sube en copete y cubre la frente hasta cerca de las cejas. Largo: raya en medio (dos cortinas
  // con la frente al aire), nuca y melena por los lados, y dos mechones por delante, sobre el pecho
  const cap = longHair ? 0.03 : 0.02
  hair.tiltedBox(cx - half - 0.007, cx + half + 0.007, headTop - cap, headTop + 0.025, -0.087, longHair ? 0.05 : 0.07, crown)
  hair.tiltedBox(cx - half - 0.007, cx + half + 0.007, shoulderY + (longHair ? -0.06 : 0.06), headTop, -0.1, -0.07, crown)
  if (longHair) {
    hair.tiltedBox(cx - half, cx - 0.018, headTop - 0.04, headTop, 0.058, 0.07, crown)
    hair.tiltedBox(cx + 0.018, cx + half, headTop - 0.04, headTop, 0.058, 0.07, crown)
    for (const side of [-1, 1]) hair.tiltedBox(cx + side * 0.06 - 0.015, cx + side * 0.06 + 0.015, shoulderY - 0.13, shoulderY + 0.005, 0.04, 0.052, upper)
  }
  for (const side of [-1, 1]) {
    const [x0, x1] = side < 0 ? [cx - half - 0.012, cx - half] : [cx + half, cx + half + 0.012]
    hair.tiltedBox(x0, x1, longHair ? shoulderY - 0.03 : headTop - 0.07, headTop, -0.09, longHair ? 0.03 : 0.0, crown)
  }

  // Oro: colgante (cadena y chapa) sobre el pecho y un pendiente de aro junto a la mejilla de fuera, por delante del pelo
  if (jewelry) {
    gold.tiltedBox(cx - 0.005, cx + 0.005, shoulderY - 0.07, shoulderY - 0.01, 0.04, 0.046, upper)
    gold.tiltedBox(cx - 0.012, cx + 0.012, shoulderY - 0.1, shoulderY - 0.065, 0.04, 0.048, upper)
    gold.tiltedBox(cx + half - 0.004, cx + half + 0.012, eyeY - 0.045, eyeY - 0.012, 0.03, 0.042, crown)
  }
}

const him = { cx: -0.14, torso: 0.33, head: 0.15, lean: 0, tilt: 0, longHair: false, eyesClosed: false, armsAround: true, sleeves: 'cortas', hasBeard: true, brow: 0.012, jewelry: false }
const her = { cx: 0.11, torso: 0.31, head: 0.14, lean: 5, tilt: 24, longHair: true, eyesClosed: true, armsAround: false, sleeves: 'sin', hasBeard: false, brow: 0.007, jewelry: true }
sit('izquierda', him)
sit('derecha', her)
// El brazo de la persona de la izquierda pasa por detrás de ella (entre su espalda y el respaldo): manga, antebrazo, y la mano le cae sobre el hombro de fuera
const hugY = SEAT + 0.005 + him.torso - 0.1
const hugSleeveEnd = him.cx + 0.12
tops.izquierda.box(him.cx + 0.03, hugSleeveEnd, hugY, hugY + 0.055, -0.148, -0.105)
skins.izquierda.box(hugSleeveEnd, her.cx + 0.1, hugY + 0.004, hugY + 0.051, -0.146, -0.107)
skins.izquierda.box(her.cx + 0.1, her.cx + 0.165, hugY, hugY + 0.055, -0.14, -0.045)

const meshes = [
  wood, iron, skins.izquierda, skins.derecha, eyes, pants, shoes,
  hairs.izquierda, hairs.derecha, tops.izquierda, tops.derecha, beard, gold,
]
const materials = [
  mat('madera', [0.62, 0.4, 0.22], 0.8),
  mat('hierro', [0.1, 0.28, 0.2], 0.55),
  mat('piel-izquierda', LOOK.izquierda.piel, 0.75),
  mat('piel-derecha', LOOK.derecha.piel, 0.75),
  mat('ojos', LOOK.ojos, 0.6),
  mat('pantalon', LOOK.pantalon, 0.85),
  mat('zapatillas', LOOK.zapatillas, 0.7),
  mat('pelo-izquierda', LOOK.izquierda.pelo, 0.9),
  mat('pelo-derecha', LOOK.derecha.pelo, 0.9),
  mat('ropa-izquierda', LOOK.izquierda.ropa, 0.85),
  mat('ropa-derecha', LOOK.derecha.ropa, 0.85),
  mat('barba', LOOK.izquierda.barba, 0.95),
  mat('oro', LOOK.oro, 0.35),
]

const glb = buildGlb('banco-pareja', meshes, materials, 'doce-recuerdos build-bench-glb')
mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, glb)
const triangles = meshes.reduce((sum, m) => sum + m.indices.length / 3, 0)
console.log(`bench.glb ${glb.length} bytes, ${triangles} triángulos → ${OUT}`)
