<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import MapView from '@/components/MapView.vue'
import { useCalendarStore } from '@/stores/calendar'

const calendar = useCalendarStore()

// Al volver a la pestaña (p. ej. al abrirla en el móvil al día siguiente) se recalcula el día
function onVisibilityChange(): void {
  if (document.visibilityState === 'visible') calendar.refreshToday()
}
onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
onUnmounted(() => document.removeEventListener('visibilitychange', onVisibilityChange))
</script>

<template>
  <MapView @select="calendar.select" />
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
