<script setup lang="ts">
import { defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import MapView from '@/components/MapView.vue'
import StationPrompt from '@/components/StationPrompt.vue'
import { useCalendarStore } from '@/stores/calendar'
import { useJourneyStore } from '@/stores/journey'
import { usePlacesStore } from '@/stores/places'

const calendar = useCalendarStore()
const journey = useJourneyStore()
const places = usePlacesStore()

// El editor solo existe en desarrollo: en el build esta rama se elimina y el panel no se incluye
const EditorPanel = import.meta.env.DEV ? defineAsyncComponent(() => import('@/components/EditorPanel.vue')) : null

// Al volver a la pestaña (p. ej. al abrirla en el móvil al día siguiente) se recalcula el día
function onVisibilityChange(): void {
  if (document.visibilityState === 'visible') calendar.refreshToday()
}
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onUnmounted(() => document.removeEventListener('visibilitychange', onVisibilityChange))
</script>

<template>
  <MapView @select="calendar.select" @select-station="journey.openStation" />
  <StationPrompt />
  <component :is="EditorPanel" v-if="EditorPanel && places.editing" />
  <!-- Aviso temporal: el panel real (MonthPanel) y el aviso de bloqueo (LockedOverlay) llegan en la fase 6 -->
  <div v-if="calendar.activeMonth" class="debug-chip" role="status">
    {{ calendar.activeMonth.title }} ·
    {{ calendar.isUnlocked(calendar.activeMonth.id) ? 'desbloqueado' : `bloqueado hasta ${calendar.activeMonth.date}` }}
  </div>
</template>

<style scoped>
.debug-chip {
  position: absolute;
  left: 50%;
  bottom: max(1rem, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  padding: 0.6rem 1rem;
  border-radius: 999px;
  background: rgb(11 16 32 / 0.85);
  backdrop-filter: blur(6px);
  font-size: 0.9rem;
  white-space: nowrap;
  pointer-events: none;
}
</style>
