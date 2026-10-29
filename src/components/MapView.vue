<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import type { Map as MapboxMap } from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { createMap } from '@/map/setupMap'
import { enableTerrain } from '@/map/terrain'
import { addMonthModels } from '@/map/models'
import { MONTHS } from '@/data/months'

const emit = defineEmits<{ select: [id: number] }>()

const token = import.meta.env.VITE_MAPBOX_TOKEN
const container = ref<HTMLDivElement | null>(null)
let map: MapboxMap | null = null

onMounted(() => {
  if (!token || !container.value) return
  const m = createMap(
    container.value,
    token,
    MONTHS.map((month) => month.coords),
  )
  map = m
  m.on('style.load', () => {
    enableTerrain(m)
    addMonthModels(m, MONTHS, (id) => emit('select', id))
  })
})

// map.remove() libera el contexto WebGL y todos los listeners del mapa
onUnmounted(() => {
  map?.remove()
  map = null
})
</script>

<template>
  <div v-if="!token" class="missing-token">
    <p>
      Falta <code>VITE_MAPBOX_TOKEN</code>.<br />
      Copia <code>.env.example</code> a <code>.env</code>, pega tu token público (<code>pk.…</code>) y reinicia
      <code>npm run dev</code>.
    </p>
  </div>
  <div v-else ref="container" class="map" />
</template>

<style scoped>
.map {
  position: absolute;
  inset: 0;
}

.missing-token {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  text-align: center;
  line-height: 1.6;
}

code {
  background: rgb(255 255 255 / 0.1);
  padding: 0.1em 0.4em;
  border-radius: 4px;
}
</style>
