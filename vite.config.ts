import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { placesPlugin } from './vite-plugins/places'

export default defineConfig({
  plugins: [vue(), placesPlugin()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Permite abrir el dev server desde el móvil en la misma red wifi
  server: { host: true },
})
