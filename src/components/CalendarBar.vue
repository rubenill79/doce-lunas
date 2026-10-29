<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useCalendarStore } from '@/stores/calendar'
import { useNavigationStore } from '@/stores/navigation'
import { usePlacesStore } from '@/stores/places'

const calendar = useCalendarStore()
const navigation = useNavigationStore()
const places = usePlacesStore()

const strip = ref<HTMLElement | null>(null)

// La barra se desplaza sola para que la luna abierta quede a la vista
watch(
  () => calendar.activeId,
  async (id) => {
    if (id === null) return
    await nextTick()
    strip.value
      ?.querySelector<HTMLElement>(`[data-month="${id}"]`)
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  },
)
</script>

<template>
  <nav class="bar" aria-label="Calendario de lunas" data-testid="calendar-bar">
    <button type="button" class="overview" aria-label="Vista general" data-testid="overview" @click="navigation.goToOverview()">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      </svg>
    </button>
    <ol ref="strip" class="moons">
      <li v-for="month in places.months" :key="month.id">
        <button
          type="button"
          class="moon"
          :class="{ unlocked: calendar.isUnlocked(month.id), active: calendar.activeId === month.id }"
          :data-month="month.id"
          :aria-label="`Luna ${month.id}${calendar.isUnlocked(month.id) ? '' : ' (bloqueada)'}`"
          @click="navigation.goToMonth(month.id)"
        >
          {{ month.id }}
        </button>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: min(26rem, 100%);
  padding: 0.4rem 0.5rem;
  border-radius: 999px;
  background: rgb(11 16 32 / 0.94); /* sin backdrop-filter: desenfocar un mapa WebGL que se redibuja es caro en móviles flojos */
  box-shadow: 0 6px 28px rgb(0 0 0 / 0.45);
}

button {
  flex: none;
  border: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.overview {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.1);
}

/* Las lunas se desplazan en horizontal; los bordes se difuminan para que se note que hay más */
.moons {
  display: flex;
  flex: 1;
  gap: 0.4rem;
  margin: 0;
  /* El margen vertical evita que el overflow recorte el aro de la luna activa */
  padding: 0.25rem 0.5rem;
  list-style: none;
  overflow-x: auto;
  scrollbar-width: none;
  mask-image: linear-gradient(to right, transparent, #000 0.6rem, #000 calc(100% - 0.6rem), transparent);
}

.moons::-webkit-scrollbar {
  display: none;
}

.moon {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border: 1px solid rgb(244 241 234 / 0.35);
  border-radius: 50%;
  background: transparent;
  color: rgb(244 241 234 / 0.6);
  font-weight: 700;
  transition: background 0.2s ease;
}

.moon.unlocked {
  border-color: #ffd36b;
  background: #ffd36b;
  color: #1a1405;
}

.moon.active {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
</style>
