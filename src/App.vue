<script setup lang="ts">
import { computed, ref } from 'vue'
import MapView from '@/components/MapView.vue'
import { MONTHS } from '@/data/months'

// Fases 1-3: solo se confirma que el clic en un modelo funciona.
// El panel real (MonthPanel) llega en la fase 6.
const selectedId = ref<number | null>(null)
const selected = computed(() => MONTHS.find((m) => m.id === selectedId.value) ?? null)
</script>

<template>
  <MapView @select="selectedId = $event" />
  <div v-if="selected" class="debug-chip" role="status">Clic en: {{ selected.title }}</div>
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
  pointer-events: none;
}
</style>
