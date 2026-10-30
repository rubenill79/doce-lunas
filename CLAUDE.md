# Doce Recuerdos

Web de regalo de aniversario (1 año de relación): calendario de 12 "meses" que se desbloquean en 12 días, sobre un mapa satélite 3D de nuestra zona con **modelos 3D colocados en el mapa**. Es un proyecto personal y privado: prima el efecto "wow" y el cuidado del detalle.

El plan completo (requisitos, modelo de datos, fases, riesgos) está en `PLAN.md`. Léelo antes de empezar y sigue sus fases en orden.

## Stack

- Vue 3 + Vite + TypeScript (Composition API, `<script setup>`)
- mapbox-gl v3 usado directamente (sin wrappers de Vue)
- **Modelos 3D en el mapa: capa `model` nativa de Mapbox GL JS v3** (`.glb`). No usar Three.js ni TresJS sobre el mapa.
- **TresJS** (`@tresjs/core`, `@tresjs/cientos`) **solo dentro del panel de cada mes** (`MonthScene.vue`), nunca superpuesto al mapa.
- Pinia para el estado
- Despliegue en Vercel

No añadas dependencias fuera de este stack sin preguntarme.

## Antes de usar la capa `model`

Es una función relativamente nueva. **Verifica en la documentación oficial de la versión instalada** qué soporta (carga de `.glb`, escala/rotación, animaciones, clic, comportamiento con terreno) antes de construir sobre ella. Si no cubre lo necesario, avísame y propón el plan B de `PLAN.md` (sección 6) en lugar de cambiar de enfoque por tu cuenta.

## Comandos

```bash
npm install
npm run dev        # servidor de desarrollo
npm run build      # build de producción (incluye type-check)
npm run preview    # previsualizar el build
```

## Estructura

```
src/components/  MapView.vue, MonthPanel.vue, MonthScene.vue, CalendarBar.vue, LockedOverlay.vue
src/map/         setupMap.ts, terrain.ts, models.ts, flyTo.ts
src/stores/      calendar.ts (Pinia)
src/data/        months.ts  (los 12 hitos: único sitio donde se edita el contenido)
src/config.ts    fecha de inicio, centro del mapa, zoom, modo preview
scripts/         generadores: build-*-glb.mjs (modelos 3D a mano) y build-city-buildings.mjs (edificios de las ciudades)
public/data/ciudad/  teselas vectoriales gzip de los edificios de Madrid, Alcobendas, Sanse, Algete y Sevilla (generadas, no se editan)
```

Los edificios 3D de las ciudades salen de OpenStreetMap (ODbL, se acredita en la fuente del mapa). Para regenerarlos:
`node scripts/build-city-buildings.mjs --cache <carpeta>` (20-30 min la primera vez) y copiar a `CITY_BUILDINGS_BOUNDS`
de `src/config.ts` los límites que imprime. El detalle por zoom (cuántos edificios entran en cada nivel) está en la
tabla `LOD` del script: es lo que hay que ajustar si el móvil va justo. Las teselas van ya comprimidas con gzip y se
sirven con `Content-Encoding: gzip` (`vercel.json` en producción, `vite-plugins/city-tiles.ts` en dev y en preview).

## Convenciones

- TypeScript estricto, sin `any`. Tipar el modelo `MonthEntry` y reutilizarlo.
- Componentes pequeños, un archivo por componente. Lógica del mapa y de los modelos en `src/map/`, no dentro de los `.vue`.
- Comentar lo poco obvio: colocación de modelos (coordenadas, escala, rotación, elevación).
- Contenido (textos, fotos, coordenadas, modelos) solo en `src/data/months.ts`, nunca hardcodeado en componentes.
- Liberar recursos en `onUnmounted` (`map.remove()`, listeners, escena de TresJS).

## Reglas importantes

- **Móvil primero**: se abrirá desde el teléfono. Probar siempre gestos táctiles, rendimiento y responsive.
- **Secretos**: el token va en `VITE_MAPBOX_TOKEN` (`.env`, ignorado por git). Solo se commitea `.env.example`. Nunca escribir el token en el código ni en commits.
- **Privacidad**: el repo es privado y el contenido es personal. No subir fotos ni textos reales a servicios externos.
- Modelos `.glb` ligeros y comprimidos (Draco/meshopt) y fotos optimizadas: son 12 modelos, vigilar el peso y los polígonos.
- Modo preview (query param) para ver los 12 meses sin esperar a las fechas; no debe ser obvio para el usuario final.

## Forma de trabajar

- Empieza por las fases 1–3 de `PLAN.md` (setup, mapa satélite con terreno 3D, prueba de la capa `model` con un `.glb` de ejemplo) y **enséñame el resultado funcionando antes de seguir**.
- Antes de cambios grandes o decisiones de diseño (paleta, animaciones, estructura), propón la opción y espera confirmación.
- Commits pequeños y en español, con mensaje descriptivo.
- Si algo del plan no cuadra o hay una alternativa claramente mejor, dímelo en vez de improvisar.

## Pendiente de que aporte yo

Coordenadas del centro y de los 12 hitos, fecha de inicio, fotos y textos de cada mes, paleta/estilo visual, modelos `.glb` por mes y el token de Mapbox. Mientras no estén, usa datos de ejemplo claramente marcados como placeholder.
