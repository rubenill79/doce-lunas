<script setup lang="ts">
import { ref } from 'vue'
import { TresCanvas } from '@tresjs/core'
import MonthSceneContent from '@/components/MonthSceneContent.vue'

// Escena 3D del panel de un mes (TresJS): solo vive aquí, dentro de la hoja; nunca encima del mapa.
// Se monta al abrir el recuerdo y se desmonta al cerrarlo, así no hay un segundo contexto WebGL
// abierto mientras se navega por el mapa.

defineProps<{
  /** Ruta del .glb del mes, relativa a `public/` */
  modelUrl: string
}>()

/** Giro que añade el usuario al arrastrar (rad por píxel) */
const DRAG_SENSITIVITY = 0.012

const ready = ref(false)
const yaw = ref(0)
const dragging = ref(false)
let lastX = 0

function onPointerDown(event: PointerEvent): void {
  dragging.value = true
  lastX = event.clientX
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging.value) return
  yaw.value += (event.clientX - lastX) * DRAG_SENSITIVITY
  lastX = event.clientX
}

function onPointerUp(): void {
  dragging.value = false
}
</script>

<template>
  <div
    class="scene"
    :class="{ ready }"
    data-testid="month-scene"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <!-- dpr limitado a 2: en pantallas de 3x, dibujar a 3x no se nota aquí y cuesta mucho -->
    <TresCanvas alpha :clear-alpha="0" :dpr="[1, 2]" :fps-limit="60">
      <TresPerspectiveCamera :position="[0, 1, 5.2]" :fov="38" :look-at="[0, 0, 0]" />
      <MonthSceneContent :model-url="modelUrl" :yaw="yaw" :paused="dragging" @loaded="ready = true" />
    </TresCanvas>
  </div>
</template>

<style scoped>
.scene {
  position: relative;
  flex: none;
  height: clamp(170px, 27dvh, 270px);
  /* Los arrastres horizontales giran el modelo; los verticales se dejan al navegador (no bloquean la hoja) */
  touch-action: pan-y;
  cursor: grab;
  opacity: 0;
  transition: opacity 0.6s ease;
  /* Resplandor cálido tras el modelo */
  /* closest-side: el resplandor llega a cero antes de tocar los bordes del lienzo (si no, se ve un rectángulo) */
  background: radial-gradient(closest-side at 50% 55%, rgb(255 211 107 / 0.16), transparent);
}

.scene.ready {
  opacity: 1;
}

.scene :deep(canvas) {
  display: block;
}
</style>
