# Doce Recuerdos — Plan del proyecto

> Nombre provisional: **Doce Recuerdos** (slug: `doce-recuerdos`). Cambiar si se elige otro.

## 1. Contexto

Regalo de aniversario (1 año de relación) para mi pareja. Es una web tipo **calendario de adviento, pero de 12 meses repartidos en 12 días**: cada día se desbloquea un "mes" de la relación. El eje visual es un **mapa satélite en 3D de la zona donde vivimos**, con **modelos 3D colocados sobre el mapa**. Cada mes es un punto del mapa con su recuerdo.

Es un proyecto personal y creativo: prima el efecto "wow" y el cariño por el detalle sobre la sobriedad técnica. Quiero evitar el stack básico (HTML/JS plano) y usar algo moderno.

## 2. Stack decidido

- **Vue 3 + Vite + TypeScript** (Composition API, `<script setup>`)
- **mapbox-gl v3** usado directamente (sin wrappers de Vue)
- **Modelos 3D en el mapa: capa `model` nativa de Mapbox GL JS v3** (carga `.glb` por coordenadas; se integra con el terreno, la luz y la oclusión). Sin Three.js en el mapa.
- **TresJS** (`@tresjs/core` + `@tresjs/cientos`) **solo dentro del panel de cada mes**, para una escena 3D con el modelo grande girando, luces y partículas. TresJS NO se superpone al mapa (evita sincronizar cámaras).
- **Pinia** para el estado (día desbloqueado, mes activo, estado de cámara)
- **Despliegue en Vercel**
- Opcional: **GSAP** para animaciones de UI y transiciones

## 3. Requisitos funcionales

1. **Mapa satélite 3D**
   - Estilo `mapbox://styles/mapbox/satellite-streets-v12`
   - Terreno real con fuente `mapbox-terrain-dem-v1` + `map.setTerrain({ exaggeration: ~1.3 })`
   - Capa `sky` para horizonte/atmósfera
   - Cámara inclinada (`pitch` 60–75°), controles limitados para que no se pierda
2. **12 hitos (uno por mes)**
   - Cada hito = coordenadas + título + texto/recuerdo + foto(s) + modelo 3D
   - Definidos en un único fichero de datos (`src/data/months.ts`) fácil de editar
3. **Modelos 3D en el mapa**
   - Un `.glb` por mes, colocado en sus coordenadas con la capa `model` (escala, rotación, elevación sobre el terreno)
   - Meses bloqueados: modelo apagado, atenuado o como silueta; desbloqueados: color completo y animación suave
   - Efecto de "desbloqueo" al abrir un día (aparición, escala, destello)
   - Clic/tap en un modelo abre su mes
4. **Mecánica de calendario**
   - Día 1 a 12 (fecha de inicio configurable en `src/config.ts`)
   - Los días futuros aparecen bloqueados; el día actual y los pasados son abribles
   - Modo "preview/admin" (query param o tecla oculta) para ver todo sin esperar a las fechas
5. **Interacción**
   - Al pulsar un hito, `map.flyTo` a su ubicación con cámara cinemática
   - Panel/modal con el recuerdo: texto, fotos y **escena TresJS** con el modelo del mes
   - Vista general con los 12 puntos y botón para volver a ella
6. **Pantalla final (día 12 / aniversario)**: sorpresa o mensaje especial

## 4. Requisitos no funcionales

- Debe funcionar bien en **móvil** (se abrirá desde el teléfono): rendimiento, gestos táctiles, UI responsive
- Carga rápida: modelos `.glb` ligeros y comprimidos (Draco/meshopt), imágenes optimizadas. Con 12 modelos en el mapa, cuidar polígonos y texturas.
- El **token de Mapbox** va en variable de entorno (`VITE_MAPBOX_TOKEN`), restringido por URL en el panel de Mapbox
- Opcional: protección sencilla de acceso (contraseña o enlace no listado) ya que es contenido privado

## 5. Estructura propuesta

```
doce-recuerdos/
├─ src/
│  ├─ components/   MapView.vue, MonthPanel.vue, MonthScene.vue (TresCanvas),
│  │                CalendarBar.vue, LockedOverlay.vue
│  ├─ map/          setupMap.ts, terrain.ts, models.ts (capa model), flyTo.ts
│  ├─ stores/       calendar.ts (Pinia)
│  ├─ data/         months.ts
│  ├─ config.ts     fecha inicio, centro del mapa, zoom, modo preview
│  └─ assets/       models/*.glb, photos/
├─ public/
├─ .env.example     VITE_MAPBOX_TOKEN=
├─ CLAUDE.md
└─ PLAN.md
```

## 5.1 Modelo de datos (borrador)

```ts
interface MonthEntry {
  id: number            // 1..12
  title: string
  date: string          // fecha de desbloqueo ISO
  coords: [number, number]  // [lng, lat]
  text: string
  photos: string[]
  model: {
    url: string                       // .glb
    scale: number
    rotation?: [number, number, number]
    elevation?: number
  }
  camera?: { zoom: number; pitch: number; bearing: number }
}
```

## 6. Riesgo principal y plan B

La **capa `model` de Mapbox GL JS v3 es relativamente nueva**. Antes de construir nada sobre ella (fase 3), **verifica en la documentación oficial de la versión instalada** qué soporta: carga de `.glb`, escala/rotación, animaciones, interacción por clic y comportamiento con terreno.

Si no cubre lo que necesitamos, plan B por orden:
1. Combinar con `fill-extrusion` para formas propias (corazón, torre, pilar de luz) y marcadores HTML animados con Vue.
2. Custom layer con Three.js integrado en el contexto WebGL de Mapbox (o Threebox), aceptando más matemática de coordenadas.

Avisarme antes de cambiar de enfoque.

## 7. Fases de implementación

1. **Setup**: Vite + Vue 3 + TS + Pinia, `.env.example`, config básica
2. **Mapa base**: satélite + terreno 3D + sky + cámara inclinada, centrado en nuestra zona
3. **Prueba de la capa `model`**: verificar la API en la doc, cargar un `.glb` de ejemplo anclado a unas coordenadas, comprobar terreno, escala, clic y rendimiento en móvil
4. **Datos + modelos**: `months.ts` con 12 hitos de ejemplo, un modelo por hito
5. **Calendario + estado**: lógica de bloqueo por fecha, modo preview, Pinia
6. **UX**: `flyTo` cinemático, panel de recuerdo, vista general, transiciones
7. **Escena TresJS** en el panel de cada mes (`MonthScene.vue`)
8. **Pulido móvil + rendimiento**
9. **Contenido real**: textos, fotos, modelos definitivos (lo aporto yo)
10. **Deploy en Vercel** + restricción del token + acceso privado
11. **Pantalla final** del día 12

## 8. Cosas que aporto yo / pendientes de decidir

- Coordenadas del centro del mapa y de cada uno de los 12 hitos
- Fecha de inicio exacta del calendario (el aniversario es el día 12)
- Fotos y textos de cada mes
- Estilo visual/paleta (¿romántico, cálido, nocturno?)
- Qué modelo 3D va en cada mes (ideas: casa, corazón, lugar especial de cada mes) y de dónde salen los `.glb` (descargados con licencia libre, p. ej. Sketchfab/Poly Pizza, o creados por mí)
- Token de Mapbox (crear cuenta gratuita)

## 9. Instrucciones para Claude Code

- Empieza por las fases 1–3 y enséñame el mapa con un modelo 3D funcionando antes de seguir
- Usa Composition API y TypeScript estricto; código simple y comentado donde haya matemática de coordenadas
- No metas dependencias que no estén en este plan sin preguntarme
- Prioriza que funcione en móvil
