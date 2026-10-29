<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { useLoop } from '@tresjs/core'
import { useGLTF } from '@tresjs/cientos'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  RingGeometry,
} from 'three'
import type { Group } from 'three'
import { createGlowTexture, disposeObject, fitModel } from '@/scene/sceneUtils'

// Contenido de la escena del panel: el modelo del mes grande y girando, luces cálidas con un
// contraluz azul (la noche del fondo) y partículas de luz que suben despacio. Va aparte de
// MonthScene porque `useLoop` solo funciona dentro del lienzo de TresJS.

const props = defineProps<{
  /** Ruta del .glb relativa a `public/` */
  modelUrl: string
  /** Giro extra (rad) que el usuario añade arrastrando */
  yaw: number
  /** Pausa el giro automático mientras el usuario arrastra */
  paused: boolean
}>()
const emit = defineEmits<{ loaded: [] }>()

/** Lado mayor del modelo en unidades de la escena (la cámara está pensada para este tamaño). */
const MODEL_SIZE = 1.9
/** Velocidad del giro automático (rad/s): una vuelta cada ~20 s. */
const SPIN_SPEED = 0.32

const PARTICLES = 56
const PARTICLE_BOTTOM = -1.4
const PARTICLE_TOP = 1.8

// Quien prefiere menos movimiento ve la escena quieta (el modelo y las partículas no se animan)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const { state } = useGLTF(`${import.meta.env.BASE_URL}${props.modelUrl}`)
const model = shallowRef<Group | null>(null)
const spinner = shallowRef<Group | null>(null)

// Anillo de luz en el suelo, bajo el modelo: da sensación de escenario
const ring = new Mesh(
  new RingGeometry(1.35, 1.4, 72),
  new MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity: 0.5, side: DoubleSide, blending: AdditiveBlending, depthWrite: false }),
)
ring.rotation.x = -Math.PI / 2
ring.position.y = -1.3

watch(
  state,
  (gltf) => {
    if (!gltf || model.value) return
    const fitted = fitModel(gltf.scene, MODEL_SIZE)
    model.value = fitted.group
    ring.position.y = -fitted.height / 2 - 0.05
    emit('loaded')
  },
  { immediate: true },
)

// Partículas: cada una sube a su ritmo, oscila un poco y vuelve abajo al llegar arriba
const positions = new Float32Array(PARTICLES * 3)
const seeds = Array.from({ length: PARTICLES }, () => ({
  angle: Math.random() * Math.PI * 2,
  radius: 0.9 + Math.random() * 1.5,
  speed: 0.08 + Math.random() * 0.16,
  phase: Math.random() * Math.PI * 2,
  y: PARTICLE_BOTTOM + Math.random() * (PARTICLE_TOP - PARTICLE_BOTTOM),
}))

function placeParticles(elapsed: number): void {
  seeds.forEach((s, i) => {
    positions[i * 3] = Math.cos(s.angle) * s.radius + Math.sin(elapsed * 0.6 + s.phase) * 0.06
    positions[i * 3 + 1] = s.y
    positions[i * 3 + 2] = Math.sin(s.angle) * s.radius
  })
}
placeParticles(0)

const particleGeometry = new BufferGeometry()
particleGeometry.setAttribute('position', new BufferAttribute(positions, 3))
const particleMaterial = new PointsMaterial({
  map: createGlowTexture(),
  color: '#ffd36b',
  size: 0.28,
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  blending: AdditiveBlending,
})
const particles = new Points(particleGeometry, particleMaterial)
// Las posiciones cambian cada fotograma: la esfera de recorte calculada al principio dejaría de valer
particles.frustumCulled = false

let angle = 0
const { onBeforeRender } = useLoop()
onBeforeRender(({ delta, elapsed }) => {
  if (reducedMotion) return
  if (!props.paused) angle += delta * SPIN_SPEED
  if (spinner.value) {
    spinner.value.rotation.y = angle + props.yaw
    spinner.value.position.y = Math.sin(elapsed * 0.9) * 0.05 // flota suavemente
  }
  for (const s of seeds) {
    s.y += s.speed * delta
    if (s.y > PARTICLE_TOP) s.y = PARTICLE_BOTTOM
    s.angle += delta * 0.1
  }
  placeParticles(elapsed)
  particleGeometry.attributes.position!.needsUpdate = true
})

// Con reducedMotion el bucle no mueve nada, pero el arrastre del usuario debe seguir girando el modelo
watch(
  () => props.yaw,
  (yaw) => {
    if (reducedMotion && spinner.value) spinner.value.rotation.y = yaw
  },
)

// CLAUDE.md: liberar recursos al desmontar. El lienzo libera su renderer; esto es lo que creamos nosotros.
onBeforeUnmount(() => {
  if (model.value) disposeObject(model.value)
  disposeObject(ring)
  ring.geometry.dispose()
  ;(ring.material as MeshBasicMaterial).dispose()
  particleGeometry.dispose()
  particleMaterial.map?.dispose()
  particleMaterial.dispose()
})
</script>

<template>
  <TresAmbientLight color="#ffe9c4" :intensity="0.9" />
  <TresDirectionalLight :position="[3, 4, 2.5]" color="#fff1d6" :intensity="2.4" />
  <!-- Contraluz azul: recorta el modelo contra el fondo de noche -->
  <TresDirectionalLight :position="[-3.5, 1.5, -3]" color="#7fa8ff" :intensity="1.5" />

  <TresGroup ref="spinner">
    <primitive v-if="model" :object="model" />
  </TresGroup>
  <primitive :object="ring" />
  <primitive :object="particles" />
</template>
