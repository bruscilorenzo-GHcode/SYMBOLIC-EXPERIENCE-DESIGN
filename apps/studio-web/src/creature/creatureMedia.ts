export interface CellGrid {
  size: number
  /** RGB triples, row-major from top-left. */
  colors: Uint8ClampedArray
}

export interface Bilingual {
  it: string
  en: string
}

export type BimShape = 'box' | 'cylinder' | 'cone' | 'torus' | 'sphere' | 'icosahedron'

export interface BimPrimitive {
  shape: BimShape
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
  tone?: 'accent' | 'room' | 'human'
  wireframe?: boolean
  args?: number[]
}

export type BimSpecimenId = 'modulor' | 'pilotis' | 'cabanon' | 'unite' | 'vault'

export interface BimSpecimen {
  id: BimSpecimenId
  label: Bilingual
  summary: Bilingual
  primitives: BimPrimitive[]
}

export interface UploadedModel {
  name: string
  format: 'glb' | 'gltf' | 'obj'
  data: ArrayBuffer | string
}

/**
 * Local parametric BIM library: architectural specimens rendered in wireframe
 * in the 3D habitat. No network, no external assets.
 */
export const BIM_LIBRARY: BimSpecimen[] = [
  {
    id: 'modulor',
    label: { it: 'Modulor', en: 'Modulor' },
    summary: { it: 'La griglia delle misure umane: lastre e montanti.', en: 'The grid of human measures: slabs and uprights.' },
    primitives: [
      { shape: 'box', position: [0, -0.9, 0], scale: [1.8, 0.08, 1.2], tone: 'room' },
      { shape: 'box', position: [0, -0.3, 0], scale: [1.2, 0.06, 0.9], tone: 'accent', wireframe: true },
      { shape: 'box', position: [0, 0.3, 0], scale: [0.8, 0.06, 0.6], tone: 'room' },
      { shape: 'box', position: [0, 0.8, 0], scale: [0.4, 0.06, 0.4], tone: 'accent' },
      { shape: 'cylinder', position: [-0.8, -0.45, 0.5], scale: [0.05, 0.9, 0.05], tone: 'human' },
      { shape: 'cylinder', position: [0.8, -0.45, 0.5], scale: [0.05, 0.9, 0.05], tone: 'human' },
      { shape: 'box', position: [0.2, 0.05, 0.55], scale: [0.12, 0.5, 0.12], tone: 'human' },
    ],
  },
  {
    id: 'pilotis',
    label: { it: 'Pilotis', en: 'Pilotis' },
    summary: { it: 'La casa sollevata su colonne: ombra e respiro.', en: 'The house lifted on columns: shade and breath.' },
    primitives: [
      { shape: 'box', position: [0, 0.5, 0], scale: [1.9, 0.14, 1.3], tone: 'room' },
      { shape: 'box', position: [0, 0.95, 0], scale: [1.1, 0.6, 0.85], tone: 'accent', wireframe: true },
      { shape: 'cylinder', position: [-0.75, -0.2, -0.45], scale: [0.06, 1, 0.06], tone: 'human' },
      { shape: 'cylinder', position: [0.75, -0.2, -0.45], scale: [0.06, 1, 0.06], tone: 'human' },
      { shape: 'cylinder', position: [-0.75, -0.2, 0.45], scale: [0.06, 1, 0.06], tone: 'human' },
      { shape: 'cylinder', position: [0.75, -0.2, 0.45], scale: [0.06, 1, 0.06], tone: 'human' },
      { shape: 'cone', position: [0, 1.45, 0], scale: [0.6, 0.45, 0.6], tone: 'accent' },
    ],
  },
  {
    id: 'cabanon',
    label: { it: 'Cabanon', en: 'Cabanon' },
    summary: { it: 'Il rifugio minimo: cubo, tetto, panca.', en: 'The minimal shelter: cube, roof, bench.' },
    primitives: [
      { shape: 'box', position: [0, -0.1, 0], scale: [1.3, 1.1, 1.1], tone: 'room', wireframe: true },
      { shape: 'box', position: [0, 0.48, 0], scale: [1.42, 0.08, 1.22], tone: 'accent' },
      { shape: 'box', position: [0, -0.4, 0.3], scale: [0.8, 0.2, 0.3], tone: 'human' },
      { shape: 'box', position: [-0.55, -0.05, 0], scale: [0.06, 0.65, 0.9], tone: 'accent' },
      { shape: 'box', position: [0.55, -0.05, 0], scale: [0.06, 0.65, 0.9], tone: 'human' },
    ],
  },
  {
    id: 'unite',
    label: { it: 'Unité', en: 'Unité' },
    summary: { it: 'Il blocco collettivo: logge, celle, sole.', en: 'The collective block: loggias, cells, sun.' },
    primitives: [
      { shape: 'box', position: [0, 0, 0], scale: [1.9, 1.5, 0.6], tone: 'room' },
      { shape: 'box', position: [0, 0.2, 0.42], scale: [1.5, 0.08, 0.24], tone: 'accent' },
      { shape: 'box', position: [-0.55, 0.52, 0.35], scale: [0.5, 0.32, 0.12], tone: 'human', wireframe: true },
      { shape: 'box', position: [0.5, 0.52, 0.35], scale: [0.5, 0.32, 0.12], tone: 'human', wireframe: true },
      { shape: 'box', position: [-0.55, -0.35, 0.35], scale: [0.5, 0.32, 0.12], tone: 'accent' },
      { shape: 'box', position: [0.5, -0.35, 0.35], scale: [0.5, 0.32, 0.12], tone: 'accent' },
    ],
  },
  {
    id: 'vault',
    label: { it: 'Volta miceliale', en: 'Mycelial vault' },
    summary: { it: 'Una volta che cresce: archi e filamenti.', en: 'A vault that grows: arches and filaments.' },
    primitives: [
      { shape: 'torus', position: [0, 0.2, 0], rotation: [Math.PI / 2, 0, 0], scale: [1.2, 1.2, 1.2], tone: 'accent', wireframe: true },
      { shape: 'torus', position: [0, 0.2, 0.35], rotation: [Math.PI / 2, 0, 0], scale: [0.9, 0.9, 0.9], tone: 'room' },
      { shape: 'torus', position: [0, 0.2, -0.35], rotation: [Math.PI / 2, 0, 0], scale: [0.9, 0.9, 0.9], tone: 'room' },
      { shape: 'cylinder', position: [-0.95, -0.7, 0], scale: [0.05, 1.4, 0.05], tone: 'human' },
      { shape: 'cylinder', position: [0.95, -0.7, 0], scale: [0.05, 1.4, 0.05], tone: 'human' },
    ],
  },
]

export function bimSpecimenById(id: BimSpecimenId | null | undefined): BimSpecimen | null {
  if (!id) return null
  return BIM_LIBRARY.find((specimen) => specimen.id === id) ?? null
}

/** Sample any image/video/canvas into a square grid of RGB colors. */
export function sampleSourceToGrid(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  size = 8,
): CellGrid | null {
  if (typeof document === 'undefined') return null
  const width = Math.max(1, Math.round(sourceWidth))
  const height = Math.max(1, Math.round(sourceHeight))
  const side = Math.min(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  try {
    context.drawImage(source, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size)
    const data = context.getImageData(0, 0, size, size).data
    const colors = new Uint8ClampedArray(size * size * 3)
    for (let i = 0; i < size * size; i++) {
      colors[i * 3] = data[i * 4] ?? 0
      colors[i * 3 + 1] = data[i * 4 + 1] ?? 0
      colors[i * 3 + 2] = data[i * 4 + 2] ?? 0
    }
    return { size, colors }
  } catch {
    return null
  }
}

/** Sample a cell grid at normalised coordinates in [-1, 1]. */
export function cellColorAt(grid: CellGrid, nx: number, ny: number): [number, number, number] | null {
  if (grid.size <= 0 || grid.colors.length < grid.size * grid.size * 3) return null
  const x = Math.max(0, Math.min(grid.size - 1, Math.floor((Math.max(-1, Math.min(1, nx)) * 0.5 + 0.5) * grid.size)))
  const y = Math.max(0, Math.min(grid.size - 1, Math.floor((Math.max(-1, Math.min(1, ny)) * 0.5 + 0.5) * grid.size)))
  const index = (y * grid.size + x) * 3
  return [grid.colors[index] ?? 0, grid.colors[index + 1] ?? 0, grid.colors[index + 2] ?? 0]
}
