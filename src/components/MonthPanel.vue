<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { SHEET_PEEK_RATIO } from '@/config'
import type { MonthEntry } from '@/data/months'
import { formatDay } from '@/format'
import { useCalendarStore } from '@/stores/calendar'
import { useNavigationStore } from '@/stores/navigation'

// Hoja inferior con el recuerdo del mes. Tiene tres posiciones: cerrada, a media altura (el mapa
// sigue visible encima, con el modelo del mes) y ampliada. Se arrastra desde la cabecera.
// Entre la cabecera y el texto va la escena TresJS del modelo (MonthScene).

type SheetState = 'closed' | 'peek' | 'full'

/** Alto de la hoja, en % del alto de pantalla. A media altura asoma SHEET_PEEK_RATIO (el mismo hueco que reserva la cámara). */
const SHEET_HEIGHT_VH = 88
const peekOffset = `${SHEET_HEIGHT_VH - SHEET_PEEK_RATIO * 100}dvh`
/** Recorrido mínimo (px) para que un arrastre cuente como gesto y no como un toque. */
const DRAG_THRESHOLD = 70
const TAP_THRESHOLD = 6

// Three.js y TresJS pesan mucho y solo hacen falta al abrir un recuerdo: se cargan aparte para no
// retrasar el mapa, y se precargan con calma poco después de arrancar (no al abrir, que se notaría).
const loadScene = () => import('@/components/MonthScene.vue')
const MonthScene = defineAsyncComponent(loadScene)
const PRELOAD_DELAY_MS = 4000

const calendar = useCalendarStore()
const navigation = useNavigationStore()

/** Mes que se muestra. Se conserva mientras la hoja baja para cerrarse, para que no se vacíe a mitad de animación. */
const shown = ref<MonthEntry | null>(null)
const state = ref<SheetState>('closed')
const dragging = ref(false)
const dragY = ref(0)

/**
 * La escena (un segundo contexto WebGL) solo existe con la hoja abierta. Al cerrar se espera a que
 * acabe la animación de bajada para desmontarla: así no desaparece de golpe mientras se desliza.
 */
const sceneMounted = ref(false)
let unmountTimer = 0

const paragraphs = computed(() => shown.value?.text.split(/\n{2,}/) ?? [])

watch(
  () => calendar.activeMonth,
  (month) => {
    if (month && calendar.isUnlocked(month.id)) {
      shown.value = month
      // Un fotograma después, para que la transición parta de la posición cerrada
      requestAnimationFrame(() => {
        if (calendar.activeId === month.id) state.value = 'peek'
      })
    } else {
      state.value = 'closed'
    }
  },
  { immediate: true },
)

watch(state, (current) => {
  window.clearTimeout(unmountTimer)
  if (current !== 'closed') sceneMounted.value = true
  else unmountTimer = window.setTimeout(() => (sceneMounted.value = false), 500)
})

const transform = computed(() => {
  const dy = dragY.value
  if (state.value === 'closed') return 'translateY(105%)'
  // max(0px, …): no se puede arrastrar más arriba de la posición ampliada
  if (state.value === 'peek') return `translateY(max(0px, calc(${peekOffset} + ${dy}px)))`
  return `translateY(max(0px, ${dy}px))`
})

let startY = 0

function onPointerDown(event: PointerEvent): void {
  dragging.value = true
  startY = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (dragging.value) dragY.value = event.clientY - startY
}

function onPointerUp(): void {
  if (!dragging.value) return
  dragging.value = false
  const dy = dragY.value
  dragY.value = 0
  if (Math.abs(dy) < TAP_THRESHOLD) {
    // Un toque en la cabecera alterna entre media altura y ampliada
    state.value = state.value === 'peek' ? 'full' : 'peek'
  } else if (dy > DRAG_THRESHOLD) {
    if (state.value === 'full') state.value = 'peek'
    else navigation.closeMonth()
  } else if (dy < -DRAG_THRESHOLD && state.value === 'peek') {
    state.value = 'full'
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && state.value !== 'closed') navigation.closeMonth()
}
let preloadTimer = 0
onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  preloadTimer = window.setTimeout(() => void loadScene(), PRELOAD_DELAY_MS)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  window.clearTimeout(preloadTimer)
  window.clearTimeout(unmountTimer)
})
</script>

<template>
  <aside
    class="sheet"
    :class="{ closed: state === 'closed', dragging }"
    :style="{ height: `${SHEET_HEIGHT_VH}dvh`, transform }"
    role="dialog"
    :aria-label="shown?.title"
    :aria-hidden="state === 'closed'"
    data-testid="month-panel"
    :data-state="state"
  >
    <header
      class="grab"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <span class="handle" aria-hidden="true" />
      <template v-if="shown">
        <small>Recuerdo {{ shown.id }} · {{ formatDay(shown.date) }}</small>
        <h2>{{ shown.title }}</h2>
      </template>
      <button type="button" class="close" aria-label="Cerrar" @pointerdown.stop @click="navigation.closeMonth()">×</button>
    </header>

    <MonthScene v-if="sceneMounted && shown" :key="shown.id" :model-url="shown.model.url" />

    <div v-if="shown" class="body" :class="{ scrollable: state === 'full' }">
      <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
      <div v-if="shown.photos.length" class="photos">
        <img v-for="src in shown.photos" :key="src" :src="src" alt="" loading="lazy" decoding="async" />
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sheet {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  border-radius: 22px 22px 0 0;
  /* Sólida: con algo de transparencia se leían las etiquetas del mapa a través del panel */
  background: #0b1020;
  box-shadow: 0 -8px 36px rgb(0 0 0 / 0.5);
  transition:
    transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1),
    visibility 0s;
}

/* Cerrada: fuera de pantalla y fuera del orden de tabulación, tras acabar la animación */
.sheet.closed {
  visibility: hidden;
  transition:
    transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1),
    visibility 0s 0.45s;
}

/* Mientras se arrastra, la hoja sigue al dedo sin animación */
.sheet.dragging {
  transition: none;
}

.grab {
  position: relative;
  flex: none;
  padding: 0.9rem 3.4rem 0.8rem 1.2rem;
  touch-action: none; /* el arrastre es de la hoja, no del navegador */
  cursor: grab;
  user-select: none;
}

.handle {
  display: block;
  width: 2.6rem;
  height: 4px;
  margin: 0 auto 0.8rem;
  border-radius: 2px;
  background: rgb(244 241 234 / 0.35);
}

small {
  opacity: 0.65;
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

h2 {
  margin: 0.15rem 0 0;
  font-size: 1.3rem;
}

.close {
  position: absolute;
  top: 0.9rem;
  right: 0.9rem;
  width: 2.2rem;
  height: 2.2rem;
  border: 0;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.1);
  color: inherit;
  font: inherit;
  font-size: 1.4rem;
  line-height: 1;
  cursor: pointer;
}

.body {
  flex: 1;
  min-height: 0;
  padding: 0 1.2rem max(1.4rem, env(safe-area-inset-bottom));
  overflow: hidden;
  line-height: 1.6;
}

/* Solo ampliada se desplaza el contenido: así el scroll no compite con el gesto de bajar la hoja */
.body.scrollable {
  overflow-y: auto;
  overscroll-behavior: contain;
}

.body p {
  margin: 0 0 0.9rem;
}

.photos {
  display: grid;
  gap: 0.6rem;
}

.photos img {
  width: 100%;
  border-radius: 12px;
}
</style>
