import { Box3, CanvasTexture, Group, Mesh, SRGBColorSpace, Texture, Vector3 } from 'three'
import type { Material, Object3D } from 'three'

// Utilidades de la escena 3D del panel de cada mes (TresJS). Las de aquí no dependen de Vue.

/**
 * Centra el modelo en el origen y lo escala para que su lado mayor mida `size`. Los .glb de cada
 * mes vendrán con tamaños y orígenes distintos; así todos se ven igual de grandes en el panel.
 * Devuelve el grupo contenedor y el alto resultante (para colocar el anillo del suelo).
 */
export function fitModel(model: Object3D, size: number): { group: Group; height: number } {
  const box = new Box3().setFromObject(model)
  const extent = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const factor = size / Math.max(extent.x, extent.y, extent.z, 1e-6)
  model.position.sub(center)
  const group = new Group()
  group.add(model)
  group.scale.setScalar(factor)
  return { group, height: extent.y * factor }
}

/** Punto de luz suave (degradado radial blanco → transparente) para las partículas: sin esto salen cuadradas. */
export function createGlowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.45)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 64)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Libera la memoria de GPU de un objeto y de todo lo que cuelga de él (geometrías, materiales y texturas). */
export function disposeObject(root: Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      for (const value of Object.values(material as unknown as Record<string, unknown>)) {
        if (value instanceof Texture) value.dispose()
      }
      material.dispose()
    }
  })
}
