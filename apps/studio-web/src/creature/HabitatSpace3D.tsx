import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type {
  CityMobilityMapping,
  ConditionId,
  CreatureMapping,
  CreatureParameters,
  CreaturePalette,
  GardenId,
  HabitatCorrelation,
  HabitatImpact,
  HumanFunctionZone,
  LayoutId,
  LivingFunctionId,
  OrganismId,
} from '@aura-spec/creature'
import {
  GARDEN_REFERENCES,
  HABITAT_LAYOUTS,
  HABITAT_ORGANS,
  HUMAN_FUNCTION_ZONES,
  creatureModules,
  ORGANISM_TEXTURES,
  STREET_CONTEXT,
  creatureComplexity,
  creaturePalette,
  habitatOrganForm,
  streetProfile,
  strokeClosure,
  type HabitatOrganForm,
} from '@aura-spec/creature'
import { bimSpecimenById, type BimPrimitive, type BimSpecimenId, type UploadedModel } from './creatureMedia'
import './creature.css'

type HabitatPreset = 'inhabit' | 'outside' | 'inside' | 'focus'
type StreetPreset = 'inhabit' | 'human' | 'orbit' | 'traffic'
type Variant = 'habitat' | 'street'

export interface HabitatWarp {
  holding: boolean
  targetX: number
  targetY: number
  targetEnergy: number
  energy: number
}

export interface StreetPointer {
  x: number
  y: number
  down: boolean
  active: boolean
}

export interface VertigoControl {
  yaw: number
  pitch: number
  roll: number
  targetYaw: number
  targetPitch: number
  targetRoll: number
  zoom: number
  dragging: boolean
  lastX: number
  lastY: number
}

interface SpaceProps {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  impact: HabitatImpact
  parameters: CreatureParameters
  mobility: CityMobilityMapping
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  organismId: OrganismId
  layoutId: LayoutId
  gardenId: GardenId
  playing: boolean
  lang: 'it' | 'en'
  initialVariant?: Variant
  disruptLevel?: number
  lastDisrupt?: { zone: HumanFunctionZone; id: number } | null
  onDisrupt?: (zone: HumanFunctionZone) => void
  onStreetDisrupt?: (label: string) => void
  onPatch?: (seed: number, closed: boolean) => void
  onLoopPatch?: (seed: number, closed: boolean) => void
  onProliferate?: () => void
  onClosedCoverage?: (fraction: number) => void
  onClearPatches?: () => void
  bimSpecimenId?: BimSpecimenId | null
  uploadedModel?: UploadedModel | null
}

const ROOM_POS: Record<HumanFunctionZone, [number, number]> = {
  nourishment: [-1.7, -1.7],
  rest: [1.7, -1.7],
  care: [-1.7, 1.7],
  social: [1.7, 1.7],
}

const ROOM_HUE_OFFSET = 0

export function HabitatSpaceOverlay({ onClose, ...space }: SpaceProps & { onClose: () => void }) {
  const [variant, setVariant] = useState<Variant>(space.initialVariant ?? 'habitat')
  const [habitatPreset, setHabitatPreset] = useState<HabitatPreset>('inhabit')
  const [streetPreset, setStreetPreset] = useState<StreetPreset>('inhabit')
  const [events, setEvents] = useState<string[]>([])
  const [patchMode, setPatchMode] = useState(false)
  const [plasmaMode, setPlasmaMode] = useState(false)
  const [lines, setLines] = useState<Array<{ id: number; points: Array<[number, number]>; closed: boolean; seed: number }>>([])
  const [drawing, setDrawing] = useState<Array<[number, number]> | null>(null)
  const drawingRef = useRef<Array<[number, number]>>([])
  const [streetPulse, setStreetPulse] = useState(0)
  const [insideZone, setInsideZone] = useState<HumanFunctionZone | null>(null)
  const [insideTick, setInsideTick] = useState(0)
  const [vertigo, setVertigo] = useState(0.65)
  const habitatWarp = useRef<HabitatWarp>({ holding: false, targetX: 0, targetY: 0, targetEnergy: 0, energy: 0 })
  const plasmaPointer = useRef<number | null>(null)
  const streetPointer = useRef<StreetPointer>({ x: 0.5, y: 0.5, down: false, active: false })
  const vertigoControl = useRef<VertigoControl>({
    yaw: 0,
    pitch: 0,
    roll: 0,
    targetYaw: 0,
    targetPitch: 0,
    targetRoll: 0,
    zoom: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
  })
  const insideRef = useRef<HumanFunctionZone | null>(null)
  insideRef.current = insideZone
  const exitInsideRef = useRef<() => void>(() => {})
  exitInsideRef.current = () => {
    setInsideZone(null)
    setInsideTick((value) => value + 1)
  }
  const [clones, setClones] = useState<Record<string, number>>({})
  const [abstractZones, setAbstractZones] = useState<Record<string, number>>({})
  const [coverage, setCoverage] = useState(0)
  const [extraCars, setExtraCars] = useState(0)
  const [loopOn, setLoopOn] = useState(false)
  const [gestureCount, setGestureCount] = useState(0)
  const [loopTick, setLoopTick] = useState(0)
  const [disruptTick, setDisruptTick] = useState(0)
  const patchCounter = useRef(0)
  const patchesRef = useRef<Array<{ points: Array<[number, number]>; closed: boolean }>>([])
  patchesRef.current = lines
  const gesturesRef = useRef<Array<{ kind: 'disrupt'; zone: HumanFunctionZone } | { kind: 'street'; label: string } | { kind: 'patch'; seed: number; closed: boolean }>>([])
  const loopIndex = useRef(0)
  const callbacks = useRef({ onDisrupt: space.onDisrupt, onStreetDisrupt: space.onStreetDisrupt, onLoopPatch: space.onLoopPatch })
  callbacks.current = { onDisrupt: space.onDisrupt, onStreetDisrupt: space.onStreetDisrupt, onLoopPatch: space.onLoopPatch }

  const recordGesture = (gesture: (typeof gesturesRef.current)[number]): void => {
    if (gesturesRef.current.length >= 24) gesturesRef.current.shift()
    gesturesRef.current.push(gesture)
    setGestureCount(gesturesRef.current.length)
  }
  const cancelRig = useRef(false)
  const palette = useMemo(() => creaturePalette(space.parameters, space.mapping, space.functionId), [space.parameters, space.mapping, space.functionId])
  const complexity = useMemo(() => creatureComplexity(space.parameters, space.mapping), [space.parameters, space.mapping])
  const profile = useMemo(() => streetProfile(space.mapping, space.mobility), [space.mapping, space.mobility])
  const t = (it: string, en: string): string => (space.lang === 'it' ? it : en)
  const beatSeconds = 60 / Math.max(40, space.mapping.sound.tempoBpm)
  const danceSpeed = 1 + space.mapping.sound.energy * 0.9 + space.mapping.sound.stab * 0.7
  const danceDuration = Math.max(0.28, (beatSeconds * 1.5) / danceSpeed)
  const layout = HABITAT_LAYOUTS.find((item) => item.id === space.layoutId) ?? HABITAT_LAYOUTS[0]!
  const garden = GARDEN_REFERENCES.find((item) => item.id === space.gardenId) ?? GARDEN_REFERENCES[0]!

  const closeRef = useRef(onClose)
  const clearPatchesRef = useRef(space.onClearPatches)
  closeRef.current = onClose
  clearPatchesRef.current = space.onClearPatches

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      if (insideRef.current) exitInsideRef.current()
      else closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('cr-space-open')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('cr-space-open')
      clearPatchesRef.current?.()
    }
  }, [])

  const handleDisrupt = (zone: HumanFunctionZone): void => {
    space.onDisrupt?.(zone)
    space.onProliferate?.()
    setClones((previous) => ({ ...previous, [zone]: Math.min(6, (previous[zone] ?? 0) + 1) }))
    setDisruptTick((value) => value + 1)
    recordGesture({ kind: 'disrupt', zone })
    setEvents((previous) => [`DISRUPT · ${HABITAT_ORGANS[zone].metaphor.en}`, ...previous].slice(0, 3))
  }

  const handleCollision = (target: 'organ' | 'vehicle' | 'human', zone?: HumanFunctionZone): void => {
    if (target === 'organ' && zone) {
      setAbstractZones((previous) => ({ ...previous, [zone]: (previous[zone] ?? 0) + 1 }))
      space.onDisrupt?.(zone)
      space.onProliferate?.()
      setEvents((previous) => [`COLLISION · ${HABITAT_ORGANS[zone].metaphor.en} → ${t('forma astratta', 'abstract form')}`, ...previous].slice(0, 3))
    } else if (target === 'vehicle') {
      space.onStreetDisrupt?.('collision')
      space.onProliferate?.()
      setEvents((previous) => [`COLLISION · MG Road → ${t('forma astratta', 'abstract form')}`, ...previous].slice(0, 3))
    } else {
      space.onStreetDisrupt?.('human')
      setEvents((previous) => [`BOARDING · ${t('l’umano sale a bordo', 'the human boards the moving form')}`, ...previous].slice(0, 3))
    }
  }

  const switchVariant = (next: Variant): void => {
    cancelRig.current = false
    setVariant(next)
    setLines([])
    setDrawing(null)
    drawingRef.current = []
    setPatchMode(false)
    setPlasmaMode(false)
    setInsideZone(null)
    plasmaPointer.current = null
    habitatWarp.current = { holding: false, targetX: 0, targetY: 0, targetEnergy: 0, energy: 0 }
    streetPointer.current = { x: 0.5, y: 0.5, down: false, active: false }
    setLoopOn(false)
    gesturesRef.current = []
    setGestureCount(0)
    loopIndex.current = 0
    space.onClearPatches?.()
  }

  const handleStreet = (label: string): void => {
    space.onStreetDisrupt?.(label)
    space.onProliferate?.()
    setExtraCars((value) => Math.min(12, value + 1))
    setStreetPulse((value) => value + 1)
    setDisruptTick((value) => value + 1)
    recordGesture({ kind: 'street', label })
    setEvents((previous) => [`DISRUPT · MG Road · ${label}`, ...previous].slice(0, 3))
  }

  const handleStreetFusion = (label: string): void => {
    space.onStreetDisrupt?.(label)
    space.onProliferate?.()
    setStreetPulse((value) => value + 1)
    setDisruptTick((value) => value + 1)
    setEvents((previous) => [`FUSION · MG Road · ${label}`, ...previous].slice(0, 3))
  }

  const handleHabitatMorph = (nx?: number, nz?: number): void => {
    const warp = habitatWarp.current
    warp.holding = false
    warp.targetX = nx ?? (Math.random() * 2 - 1) * 0.75
    warp.targetY = nz ?? (Math.random() * 2 - 1) * 0.75
    warp.targetEnergy = 1
    space.onProliferate?.()
    setDisruptTick((value) => value + 1)
    setEvents((previous) => [`SHAPE · ${t('habitat muta', 'habitat morphs')}`, ...previous].slice(0, 3))
  }

  const enterHabitat = (zone: HumanFunctionZone): void => {
    const control = vertigoControl.current
    control.yaw = 0
    control.pitch = 0
    control.roll = 0
    control.targetYaw = 0
    control.targetPitch = 0
    control.targetRoll = 0
    control.zoom = 1
    control.dragging = false
    setInsideZone(zone)
    setEvents((previous) => [`INSIDE · ${HABITAT_ORGANS[zone].metaphor.en}`, ...previous].slice(0, 3))
    space.onDisrupt?.(zone)
    space.onProliferate?.()
    setClones((previous) => ({ ...previous, [zone]: Math.min(6, (previous[zone] ?? 0) + 1) }))
    setDisruptTick((value) => value + 1)
    recordGesture({ kind: 'disrupt', zone })
  }

  const finishPatch = (): void => {
    const points = drawingRef.current
    drawingRef.current = []
    setDrawing(null)
    if (points.length < 3) return
    const closure = strokeClosure(points, 7)
    if (closure.length < 12) return
    const closed = closure.closed
    const stored: Array<[number, number]> = closed ? [...points, [points[0]![0], points[0]![1]]] : [...points]
    patchCounter.current += 1
    const id = patchCounter.current
    const seed = Date.now() + id
    setLines((previous) => [...previous, { id, points: stored, closed, seed }])
    setEvents((previous) => [
      `${closed ? 'RITMO' : 'SOLO'} ${String(id).padStart(2, '0')} · ${closed ? t('pattern ritmico', 'rhythmic pattern') : t('suono continuo', 'continuous tone')}`,
      ...previous,
    ].slice(0, 3))
    space.onPatch?.(seed, closed)
    recordGesture({ kind: 'patch', seed, closed })
    if (variant === 'habitat') {
      // A drawn shape reshapes the habitat: its centroid pulls the organs and
      // closed loops add a persistent twist to the rooms.
      let cx = 0
      let cy = 0
      for (const [x, y] of points) {
        cx += x
        cy += y
      }
      cx /= points.length
      cy /= points.length
      const warp = habitatWarp.current
      warp.holding = false
      warp.targetX = Math.max(-1, Math.min(1, ((cx - 50) / 50) * 1.4))
      warp.targetY = Math.max(-1, Math.min(1, ((cy - 50) / 50) * 1.4))
      warp.targetEnergy = closed ? 1 : 0.6
      space.onProliferate?.()
    } else {
      setStreetPulse((value) => value + 1)
    }
  }

  const clearLines = (): void => {
    setLines([])
    setDrawing(null)
    drawingRef.current = []
    habitatWarp.current = { holding: false, targetX: 0, targetY: 0, targetEnergy: 0, energy: 0 }
    setLoopOn(false)
    gesturesRef.current = []
    setGestureCount(0)
    loopIndex.current = 0
    space.onClearPatches?.()
  }

  // Closed surfaces coverage: >50% of the screen turns the music into HOUSE.
  useEffect(() => {
    const closed = lines.filter((patch) => patch.closed)
    let fraction = 0
    if (closed.length > 0) {
      const NX = 24
      const NY = 16
      let covered = 0
      for (let ix = 0; ix < NX; ix++) {
        for (let iy = 0; iy < NY; iy++) {
          const px = ((ix + 0.5) / NX) * 100
          const py = ((iy + 0.5) / NY) * 100
          let inside = false
          for (const patch of closed) {
            let hit = false
            const pts = patch.points
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [xi, yi] = pts[i]!
              const [xj, yj] = pts[j]!
              if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-6) + xi) hit = !hit
            }
            if (hit) {
              inside = true
              break
            }
          }
          if (inside) covered += 1
        }
      }
      fraction = covered / (NX * NY)
    }
    setCoverage(fraction)
    space.onClosedCoverage?.(fraction)
  }, [lines, space.onClosedCoverage])

  // Loop: replay the recorded gestures, one every two beats. Each replay is a
  // new random glitch (the disruption engine is always different), so the
  // interference evolves with the autonomous organism.
  useEffect(() => {
    if (!loopOn) return
    const interval = Math.max(380, (60000 / Math.max(50, space.mapping.sound.tempoBpm)) * 2)
    const timer = window.setInterval(() => {
      const list = gesturesRef.current
      if (list.length === 0) return
      if (Math.random() < 0.12) return
      const gesture = list[loopIndex.current % list.length]!
      loopIndex.current += 1
      setDisruptTick((value) => value + 1)
      if (gesture.kind === 'disrupt') {
        callbacks.current.onDisrupt?.(gesture.zone)
        setEvents((previous) => [`LOOP · ${HABITAT_ORGANS[gesture.zone].metaphor.en}`, ...previous].slice(0, 3))
      } else if (gesture.kind === 'street') {
        callbacks.current.onStreetDisrupt?.(gesture.label)
        setEvents((previous) => [`LOOP · MG Road · ${gesture.label}`, ...previous].slice(0, 3))
      } else {
        callbacks.current.onLoopPatch?.(gesture.seed, gesture.closed)
        setEvents((previous) => [`LOOP · ${gesture.closed ? 'RITMO' : 'PATCH'}`, ...previous].slice(0, 3))
      }
      setLoopTick((value) => value + 1)
    }, interval)
    return () => window.clearInterval(timer)
  }, [loopOn, space.mapping.sound.tempoBpm])

  const changeHabitatPreset = (next: HabitatPreset): void => {
    cancelRig.current = false
    setHabitatPreset(next)
  }

  const changeStreetPreset = (next: StreetPreset): void => {
    cancelRig.current = false
    setStreetPreset(next)
  }

  return (
    <div className="cr-space-overlay" role="dialog" aria-modal="true" aria-label="Habitat 3D">
      <div
        className="hsp3d"
        onPointerMove={(event) => {
          if (variant !== 'street' || patchMode) return
          if ((event.target as HTMLElement).tagName !== 'CANVAS') return
          const rect = event.currentTarget.getBoundingClientRect()
          streetPointer.current.x = (event.clientX - rect.left) / Math.max(1, rect.width)
          streetPointer.current.y = (event.clientY - rect.top) / Math.max(1, rect.height)
          streetPointer.current.active = true
        }}
        onPointerDown={(event) => {
          if (variant !== 'street' || patchMode) return
          if ((event.target as HTMLElement).tagName !== 'CANVAS') return
          streetPointer.current.down = true
          streetPointer.current.active = true
        }}
        onPointerUp={() => {
          streetPointer.current.down = false
        }}
        onPointerLeave={() => {
          streetPointer.current.down = false
          streetPointer.current.active = false
        }}
      >
        <Canvas dpr={0.6} gl={{ antialias: false }} camera={{ position: [9, 7, 11], fov: 68 }}>
          <color attach="background" args={[variant === 'street' ? '#0c0a1e' : '#120a2a']} />
          <fog attach={variant} args={[variant === 'street' ? '#0c0a1e' : '#120a2a', 16, 40]} />
          <ambientLight intensity={0.7} />
          <directionalLight position={[6, 12, 4]} intensity={1.1} color="#ffe6b8" />
          <pointLight position={[0, 4, 0]} intensity={1.6} color={space.playing ? palette.accents[0]! : palette.human} />
          {variant === 'habitat' ? (
            <HabitatScene
              mapping={space.mapping}
              correlation={space.correlation}
              impact={space.impact}
              parameters={space.parameters}
              organismId={space.organismId}
              functionId={space.functionId}
              conditionId={space.conditionId}
              gardenId={space.gardenId}
              palette={palette}
              complexity={complexity}
              disruptLevel={space.disruptLevel ?? 0}
              disruptTick={disruptTick}
              clones={clones}
              abstractZones={abstractZones}
              patchesRef={patchesRef}
              onCollide={handleCollision}
              onDisrupt={handleDisrupt}
              warpRef={habitatWarp}
              onMorph={handleHabitatMorph}
              insideZone={insideZone}
              onEnter={enterHabitat}
              bimSpecimenId={space.bimSpecimenId ?? null}
              uploadedModel={space.uploadedModel ?? null}
            />
          ) : (
            <StreetScene
              mapping={space.mapping}
              mobility={space.mobility}
              profile={profile}
              palette={palette}
              complexity={complexity}
              conditionId={space.conditionId}
              disruptTick={disruptTick}
              extraCars={extraCars}
              patchesRef={patchesRef}
              onCollide={handleCollision}
              onInterfere={handleStreet}
              streetPulse={streetPulse}
              pointerRef={streetPointer}
              onFusion={handleStreetFusion}
            />
          )}
          <OrbitControls
            makeDefault
            enabled={!patchMode && !insideZone}
            enablePan
            enableDamping={false}
            minDistance={variant === 'street' ? 1.5 : 1.2}
            maxDistance={variant === 'street' ? 32 : 30}
            maxPolarAngle={Math.PI / 2.02}
            onStart={() => {
              cancelRig.current = true
            }}
          />
          {insideZone && variant === 'habitat' ? (
            <VertigoRig zone={insideZone} vertigo={vertigo} control={vertigoControl} />
          ) : (
            <CameraRig
              target={
                variant === 'habitat'
                  ? HABITAT_PRESETS[habitatPreset]
                  : STREET_PRESETS[streetPreset]
              }
              cancel={cancelRig}
              presetKey={variant === 'habitat' ? `${habitatPreset}-${insideTick}` : streetPreset}
            />
          )}
        </Canvas>

        {insideZone ? (
          <div
            className="hsp3d-vertigo"
            onPointerDown={(event) => {
              const control = vertigoControl.current
              control.dragging = true
              control.lastX = event.clientX
              control.lastY = event.clientY
              try {
                event.currentTarget.setPointerCapture(event.pointerId)
              } catch {
                // ignore capture failures
              }
            }}
            onPointerMove={(event) => {
              const control = vertigoControl.current
              if (!control.dragging) return
              const dx = event.clientX - control.lastX
              const dy = event.clientY - control.lastY
              control.lastX = event.clientX
              control.lastY = event.clientY
              control.targetYaw += dx * 0.012
              control.targetPitch = Math.max(-1.4, Math.min(1.4, control.targetPitch + dy * 0.008))
              control.targetRoll = Math.max(-2.4, Math.min(2.4, control.targetRoll + dx * 0.004))
            }}
            onPointerUp={(event) => {
              vertigoControl.current.dragging = false
              try {
                event.currentTarget.releasePointerCapture(event.pointerId)
              } catch {
                // ignore
              }
            }}
            onPointerCancel={() => {
              vertigoControl.current.dragging = false
            }}
            onWheel={(event) => {
              const control = vertigoControl.current
              control.zoom = Math.max(0.5, Math.min(1.9, control.zoom - event.deltaY * 0.0012))
            }}
          />
        ) : null}

        <svg className={`hsp3d-lines${loopOn ? ' is-looping' : ''}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-tick={loopTick}>
          {lines.map((patch, index) => {
            const points = patch.points.map(([x, y]) => `${x},${y}`).join(' ')
            const color = palette.accents[index % palette.accents.length]!
            const mid = patch.points[Math.floor(patch.points.length / 2)]!
            const xs = patch.points.map(([x]) => x)
            const ys = patch.points.map(([, y]) => y)
            const minX = Math.min(...xs)
            const maxX = Math.max(...xs)
            const minY = Math.min(...ys)
            const maxY = Math.max(...ys)
            const cx = (minX + maxX) / 2
            const cy = (minY + maxY) / 2
            const dx = Math.max(0.8, (maxX - minX) * 0.22)
            const dy = Math.max(0.8, (maxY - minY) * 0.22)
            return (
              <g key={patch.id}>
                {patch.closed ? (
                  <>
                    <polygon points={points} fill="#020205" stroke={color} strokeWidth="0.55" opacity="0.94" />
                    <g transform={`translate(${cx} ${cy})`}>
                      <g
                        className="hsp3d-dancer"
                        style={{
                          animationDuration: `${danceDuration}s`,
                          ['--dx' as string]: `${dx}`,
                          ['--dy' as string]: `${dy}`,
                        }}
                      >
                        <DancerShape organismId={space.organismId} color={color} human={palette.human} />
                      </g>
                    </g>
                  </>
                ) : (
                  <polyline points={points} fill="none" stroke={color} strokeWidth="0.55" strokeDasharray="1.4 0.7" />
                )}
                <text
                  x={mid[0]}
                  y={mid[1]}
                  fill={color}
                  fontSize="1.6"
                  textAnchor="middle"
                  style={{ fontFamily: 'IBM Plex Mono, monospace', letterSpacing: '0.2px' }}
                >
                  {patch.closed ? `RITMO ${String(patch.id).padStart(2, '0')} · DANZA` : `SOLO ${String(patch.id).padStart(2, '0')}`}
                </text>
              </g>
            )
          })}
          {drawing ? (
            <polyline
              points={drawing.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none"
              stroke={palette.accents[0]}
              strokeWidth="0.55"
            />
          ) : null}
        </svg>
        {patchMode ? (
          <div
            className="hsp3d-draw"
            onPointerDown={(event) => {
              const rect = event.currentTarget.getBoundingClientRect()
              const x = ((event.clientX - rect.left) / rect.width) * 100
              const y = ((event.clientY - rect.top) / rect.height) * 100
              event.currentTarget.setPointerCapture(event.pointerId)
              drawingRef.current = [[x, y]]
              setDrawing([[x, y]])
            }}
            onPointerMove={(event) => {
              if (drawingRef.current.length === 0) return
              const rect = event.currentTarget.getBoundingClientRect()
              const x = ((event.clientX - rect.left) / rect.width) * 100
              const y = ((event.clientY - rect.top) / rect.height) * 100
              const points = drawingRef.current
              const lastPoint = points[points.length - 1]
              if (lastPoint && Math.hypot(lastPoint[0] - x, lastPoint[1] - y) < 0.8) return
              const next: Array<[number, number]> = [...points, [x, y]]
              drawingRef.current = next
              setDrawing(next)
            }}
            onPointerUp={finishPatch}
            onPointerCancel={() => {
              drawingRef.current = []
              setDrawing(null)
            }}
          />
        ) : plasmaMode && variant === 'habitat' ? (
          <div
            className="hsp3d-draw hsp3d-plasma"
            onPointerDown={(event) => {
              const rect = event.currentTarget.getBoundingClientRect()
              plasmaPointer.current = event.pointerId
              event.currentTarget.setPointerCapture(event.pointerId)
              const warp = habitatWarp.current
              warp.holding = true
              warp.targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2))
              warp.targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2))
              warp.targetEnergy = 1
            }}
            onPointerMove={(event) => {
              if (plasmaPointer.current !== event.pointerId) return
              const rect = event.currentTarget.getBoundingClientRect()
              const warp = habitatWarp.current
              warp.targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2))
              warp.targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2))
              warp.targetEnergy = 1
            }}
            onPointerUp={() => {
              plasmaPointer.current = null
              habitatWarp.current.holding = false
            }}
            onPointerCancel={() => {
              plasmaPointer.current = null
              habitatWarp.current.holding = false
            }}
          />
        ) : null}
        <div className={`hsp3d-hud${insideZone ? ' is-hidden' : ''}`}>
          {variant === 'habitat' ? (
            <>
              <p className="hsp3d-title">{habitatPreset === 'inhabit' ? "INSIDE THE CREATURE" : `HABITAT 3D // ${layout.label.en.toUpperCase()}`}</p>
              <p className="hsp3d-sub">
                {garden.label.en} · {space.functionId.toUpperCase()} {space.conditionId ? `· ${space.conditionId.toUpperCase()}` : ''}
              </p>
              <ul className="hsp3d-bars">
                {HUMAN_FUNCTION_ZONES.map((zone, index) => (
                  <li key={zone.id}>
                    <span title={HABITAT_ORGANS[zone.id].idea.en}>{HABITAT_ORGANS[zone.id].metaphor.en}</span>
                    <i><b style={{ width: `${Math.round(space.impact.zones[zone.id] * 100)}%`, background: palette.rooms[index] }} /></i>
                    <em>{Math.round(space.impact.zones[zone.id] * 100)}</em>
                  </li>
                ))}
              </ul>
              <p className="hsp3d-small">
                {t('complessità', 'complexity')} {Math.round(complexity * 100)}% · {space.mapping.sound.tempoBpm} BPM
              </p>
              <p className="hsp3d-small">
                {t('moduli', 'modules')}: {creatureModules(space.organismId).modules.map((item) => (space.lang === 'it' ? item.it : item.en)).join(' · ')}
              </p>
              <ul className="hsp3d-events">
                {events.length === 0 ? <li>{t('Clicca un organo: evento disruptive', 'Click an organ: disruptive event')}</li> : events.map((event, index) => <li key={`${event}-${index}`}>{event}</li>)}
              </ul>
              <p className="hsp3d-small" data-proliferation>
                {t('proliferazione', 'proliferation')} {Object.values(clones).reduce((sum, value) => sum + value, 0)}
              </p>
              <p className="hsp3d-small" data-house>
                {t('superfici chiuse', 'closed surfaces')} {Math.round(coverage * 100)}%{coverage > 0.5 ? ' · HOUSE MODE' : ''}
              </p>
            </>
          ) : (
            <>
              <p className="hsp3d-title">{streetPreset === 'inhabit' ? 'INHABIT THE STREET // ' : ''}MG ROAD // {STREET_CONTEXT.city.en.toUpperCase()}</p>
              <p className="hsp3d-sub">
                {t('umano nel traffico', 'human in traffic')} · {profile.vehicles} {t('veicoli', 'vehicles')} · {t('attesa', 'wait')} {profile.waitSeconds}s
              </p>
              <ul className="hsp3d-bars">
                <li><span>Bus</span><i><b style={{ width: `${(profile.buses / Math.max(1, profile.vehicles)) * 100}%`, background: palette.rooms[0] }} /></i><em>{profile.buses}</em></li>
                <li><span>Auto</span><i><b style={{ width: `${(profile.autos / Math.max(1, profile.vehicles)) * 100}%`, background: palette.rooms[1] }} /></i><em>{profile.autos}</em></li>
                <li><span>Cars</span><i><b style={{ width: `${(profile.cars / Math.max(1, profile.vehicles)) * 100}%`, background: palette.rooms[2] }} /></i><em>{profile.cars}</em></li>
                <li><span>Scooters</span><i><b style={{ width: `${(profile.scooters / Math.max(1, profile.vehicles)) * 100}%`, background: palette.rooms[3] }} /></i><em>{profile.scooters}</em></li>
              </ul>
              <p className="hsp3d-small">
                {t('angolo di attenzione', 'attention angle')} {profile.angleDeg}° · stab {Math.round(space.mapping.sound.stab * 100)}% · {space.mapping.sound.tempoBpm} BPM
              </p>
              <ul className="hsp3d-events">
                {events.length === 0 ? <li>{t('Clicca strada o veicoli: glitch disruptive', 'Click street or vehicles: disruptive glitch')}</li> : events.map((event, index) => <li key={`${event}-${index}`}>{event}</li>)}
              </ul>
              <p className="hsp3d-small" data-proliferation>
                {t('auto proliferate', 'proliferated cars')} +{extraCars}
              </p>
              <p className="hsp3d-small" data-house>
                {t('superfici chiuse', 'closed surfaces')} {Math.round(coverage * 100)}%{coverage > 0.5 ? ' · HOUSE MODE' : ''}
              </p>
            </>
          )}
        </div>

        {insideZone ? (
          <div className="hsp3d-hud hsp3d-inside-panel">
            <p className="hsp3d-title">INSIDE THE HABITAT // {HABITAT_ORGANS[insideZone].metaphor.en.toUpperCase()}</p>
            <p className="hsp3d-sub">
              {(() => {
                const label = HUMAN_FUNCTION_ZONES.find((zone) => zone.id === insideZone)?.label
                return label ? (space.lang === 'it' ? label.it : label.en) : insideZone
              })()}
              {' · '}{t('vertigine', 'vertigo')} {Math.round(vertigo * 100)}%
            </p>
            <label className="hsp3d-vertigo-slider">
              <span>{t('Vertigine', 'Vertigo')}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={vertigo}
                onChange={(event) => setVertigo(Number(event.target.value))}
              />
            </label>
            <div className="hsp3d-inside-actions">
              <button type="button" onClick={() => exitInsideRef.current()}>
                {t('← Esci dall’habitat', '← Exit habitat')}
              </button>
            </div>
            <p className="hsp3d-small">
              {t('Trascina: gira e inclina · rotella: zoom · Esc: esci', 'Drag: spin and tilt · wheel: zoom · Esc: exit')}
            </p>
            <ul className="hsp3d-events">
              {events.slice(0, 3).map((event, index) => <li key={`${event}-${index}`}>{event}</li>)}
            </ul>
          </div>
        ) : null}

        <div className={`hsp3d-variant${insideZone ? ' is-hidden' : ''}`} role="group" aria-label={t('Vista', 'View')}>
          <button type="button" className={variant === 'habitat' ? 'is-active' : ''} onClick={() => switchVariant('habitat')}>
            {t('Habitat', 'Habitat')}
          </button>
          <button type="button" className={variant === 'street' ? 'is-active' : ''} onClick={() => switchVariant('street')}>
            {t('Strada MG Road', 'MG Road street')}
          </button>
        </div>

        <div className={`hsp3d-patchbar${insideZone ? ' is-hidden' : ''}`} role="group" aria-label={t('Linee e glitch', 'Lines and glitch')}>
          <button
            type="button"
            className={patchMode ? 'is-active' : ''}
            onClick={() => {
              setPatchMode((value) => !value)
              setPlasmaMode(false)
            }}
          >
            {patchMode ? t('Traccia: ON', 'Draw: ON') : t('Traccia linee', 'Draw lines')}
          </button>
          {variant === 'habitat' ? (
            <>
              <button
                type="button"
                className={plasmaMode ? 'is-active' : ''}
                onClick={() => {
                  setPlasmaMode((value) => !value)
                  setPatchMode(false)
                }}
                title={t('Trascina per deformare l’habitat', 'Drag to reshape the habitat')}
              >
                {plasmaMode ? t('Plasma: ON', 'Plasma: ON') : 'Plasma'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const activeZone = HUMAN_FUNCTION_ZONES.find((zone) => zone.functionId === space.functionId)?.id ?? 'rest'
                  enterHabitat(activeZone)
                }}
                title={t('Entra nell’habitat (o doppio click su un organo)', 'Go inside the habitat (or double-click an organ)')}
              >
                {t('Entra', 'Go inside')}
              </button>
            </>
          ) : null}
          <button
            type="button"
            className={loopOn ? 'is-loop' : ''}
            onClick={() => {
              setLoopOn((value) => !value)
              loopIndex.current = 0
            }}
            title={t('Ripete i gesti registrati', 'Repeats the recorded gestures')}
          >
            {loopOn ? t('Loop: ON', 'Loop: ON') : t('Loop: OFF', 'Loop: OFF')} · {gestureCount}
          </button>
          <button type="button" onClick={clearLines}>
            {t('Pulisci', 'Clear')}
          </button>
        </div>

        <div className={`hsp3d-presets${insideZone ? ' is-hidden' : ''}`} role="group" aria-label={t('Viste', 'Views')}>
          {variant === 'habitat'
            ? (['inhabit', 'outside', 'inside', 'focus'] as const).map((id) => (
                <button key={id} type="button" className={habitatPreset === id ? 'is-active' : ''} onClick={() => changeHabitatPreset(id)}>
                  {id === 'inhabit' ? t('Abitare', 'Inhabit') : id === 'outside' ? t('Esterno', 'Outside') : id === 'inside' ? t('Dentro', 'Inside') : t('Focus', 'Focus')}
                </button>
              ))
            : (['inhabit', 'human', 'orbit', 'traffic'] as const).map((id) => (
                <button key={id} type="button" className={streetPreset === id ? 'is-active' : ''} onClick={() => changeStreetPreset(id)}>
                  {id === 'inhabit' ? t('Abitare', 'Inhabit') : id === 'human' ? t('Umano', 'Human') : id === 'orbit' ? t('Mappa', 'Map') : t('Traffico', 'Traffic')}
                </button>
              ))}
        </div>

        <div className="hsp3d-disrupt" style={{ opacity: (space.disruptLevel ?? 0) * 0.35 }} aria-hidden="true" />
        <p className="hsp3d-hint">
          {t(
            'Trascina per esplorare · clicca organi o strada per un glitch · Doppio click su un organo o “Entra”: dentro l’habitat · Traccia linee (cerchi chiusi = ritmo) · Habitat: Plasma per deformare · Strada: mouse e linee fondono i veicoli · ESC',
            'Drag to explore · click organs or street for a glitch · Double-click an organ or “Go inside” to enter a habitat · Draw lines (closed loops = rhythm) · Habitat: Plasma to reshape · Street: mouse and lines fuse vehicles · ESC',
          )}
        </p>
        <div className="hsp3d-scan" aria-hidden="true" />
      </div>
      <button type="button" className="cr-space-close" onClick={onClose}>✕</button>
    </div>
  )
}

function HabitatScene({
  mapping,
  correlation,
  impact,
  parameters,
  organismId,
  functionId,
  conditionId,
  gardenId,
  palette,
  complexity,
  disruptLevel,
  disruptTick,
  clones,
  abstractZones,
  patchesRef,
  onCollide,
  onDisrupt,
  warpRef,
  onMorph,
  insideZone,
  onEnter,
  bimSpecimenId,
  uploadedModel,
}: {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  impact: HabitatImpact
  parameters: CreatureParameters
  organismId: OrganismId
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  gardenId: GardenId
  palette: CreaturePalette
  complexity: number
  disruptLevel: number
  disruptTick: number
  clones: Record<string, number>
  abstractZones: Record<string, number>
  patchesRef: React.MutableRefObject<Array<{ points: Array<[number, number]>; closed: boolean }>>
  onCollide: (target: 'organ' | 'vehicle' | 'human', zone?: HumanFunctionZone) => void
  onDisrupt: (zone: HumanFunctionZone) => void
  warpRef: React.MutableRefObject<HabitatWarp>
  onMorph: (nx?: number, nz?: number) => void
  insideZone: HumanFunctionZone | null
  onEnter: (zone: HumanFunctionZone) => void
  bimSpecimenId: BimSpecimenId | null
  uploadedModel: UploadedModel | null
}) {
  const house = useRef<THREE.Group>(null)
  const chamberRefs = useRef<Array<THREE.Group | null>>([])
  const targetVec = useMemo(() => new THREE.Vector3(), [])
  const camera = useThree((state) => state.camera)
  const collideCooldown = useRef<Record<string, number>>({})
  const shake = useRef(0)
  const pulse = useRef(0)
  const bpm = mapping.sound.tempoBpm

  useFrame(() => {
    const patches = patchesRef.current
    if (patches.length === 0) return
    const now = performance.now()
    for (const zone of HUMAN_FUNCTION_ZONES) {
      const [x, z] = ROOM_POS[zone.id]
      const projected = new THREE.Vector3(x, 0.5, z).project(camera)
      const px = (projected.x * 0.5 + 0.5) * 100
      const py = (-projected.y * 0.5 + 0.5) * 100
      if (hitsPatches(px, py, patches) && (!collideCooldown.current[zone.id] || now - collideCooldown.current[zone.id] > 1500)) {
        collideCooldown.current[zone.id] = now
        onCollide('organ', zone.id)
      }
    }
  })

  useFrame((_, delta) => {
    pulse.current += delta * (bpm / 60)
    const p = (Math.sin(pulse.current * Math.PI * 2) + 1) / 2
    if (house.current) {
      const condScale = conditionId === 'overwhelming' ? 1.05 : conditionId === 'crisis' ? 0.985 : 1
      const target = condScale + p * 0.006
      house.current.scale.lerp(new THREE.Vector3(target, target, target), 0.06)
      if (conditionId === 'crisis') {
        shake.current += delta
        house.current.position.x = Math.sin(shake.current * 14) * 0.01
      } else {
        house.current.position.x *= 0.92
      }
    }
  })

  // Shape alteration: plasma drag, drawn shapes and a slow organic drift move,
  // rotate and scale the four organ chambers so the habitat is never static.
  useFrame((state, delta) => {
    const warp = warpRef.current
    if (!warp.holding) {
      warp.targetEnergy = Math.max(0, warp.targetEnergy - delta * 0.34)
      const relax = Math.max(0, 1 - delta * 0.3)
      warp.targetX *= relax
      warp.targetY *= relax
    }
    warp.energy += (warp.targetEnergy - warp.energy) * Math.min(1, delta * 4.5)
    const patches = patchesRef.current
    let cx = 0
    let cy = 0
    let weight = 0
    let twist = 0
    patches.forEach((patch, index) => {
      let sx = 0
      let sy = 0
      for (const [x, y] of patch.points) {
        sx += x
        sy += y
      }
      const count = Math.max(1, patch.points.length)
      const w = patch.closed ? 0.95 : 0.45
      cx += (((sx / count) - 50) / 50) * w
      cy += (((sy / count) - 50) / 50) * w
      weight += w
      if (patch.closed) twist += (index % 2 === 0 ? 1 : -1) * 0.5
    })
    const inv = weight > 0 ? 1 / weight : 0
    const pullX = cx * inv
    const pullZ = cy * inv
    const t = state.clock.elapsedTime
    chamberRefs.current.forEach((chamber, index) => {
      if (!chamber) return
      const zone = HUMAN_FUNCTION_ZONES[index]!
      const [baseX, baseZ] = ROOM_POS[zone.id]
      const vitality = impact.zones[zone.id]
      const driftX = Math.sin(t * (0.34 + index * 0.07) + index * 1.9) * (0.1 + warp.energy * 0.25)
      const driftZ = Math.cos(t * (0.29 + index * 0.06) + index * 1.3) * (0.1 + warp.energy * 0.25)
      const sign = index % 2 === 0 ? 1 : -1
      const tx = baseX + driftX + warp.targetX * (1.5 + warp.energy * 0.8) + pullX * 1.7 + twist * 0.2 * sign
      const tz = baseZ + driftZ + warp.targetY * (1.5 + warp.energy * 0.8) + pullZ * 1.7
      targetVec.set(tx, 0, tz)
      chamber.position.lerp(targetVec, Math.min(1, delta * 2.4))
      chamber.rotation.y += delta * (0.06 + warp.energy * 0.5 + weight * 0.18 + Math.abs(twist) * 0.25) * sign
      const scale = 1 + Math.sin(t * 0.7 + index * 1.4) * 0.045 + warp.energy * 0.14 + weight * 0.06 * (0.5 + vitality)
      chamber.scale.setScalar(scale)
    })
    if (house.current) {
      house.current.rotation.y = Math.sin(t * 0.12) * (0.012 + warp.energy * 0.05 + Math.min(0.05, patches.length * 0.012))
    }
  })

  return (
    <group ref={house}>
      <mesh
        position={[0, -0.72, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(event) => {
          event.stopPropagation()
          onMorph(
            Math.max(-1, Math.min(1, event.point.x / 3.5)),
            Math.max(-1, Math.min(1, event.point.z / 3.5)),
          )
        }}
      >
        <planeGeometry args={[24, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[7, 0.2, 7]} />
        <meshBasicMaterial color={palette.rooms[2]} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[6.2, 0.18, 6.2]} />
        <meshBasicMaterial color={palette.rooms[3]} />
      </mesh>
      {[-2.4, 2.4].map((x) =>
        [-2.4, 2.4].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, -0.55, z]}>
            <cylinderGeometry args={[0.12, 0.12, 1.1, 6]} />
            <meshBasicMaterial color={palette.accents[0]} />
          </mesh>
        )),
      )}

      {HUMAN_FUNCTION_ZONES.map((zone, index) => (
        <group
          key={zone.id}
          ref={(node) => {
            chamberRefs.current[index] = node
          }}
        >
          <OrganChamber
            zone={zone}
            index={index}
            vitality={impact.zones[zone.id]}
            pulse={pulse}
            active={zone.functionId === functionId}
            conditionId={conditionId}
            palette={palette}
            form={habitatOrganForm(zone.id, organismId, parameters, mapping)}
            disruptLevel={disruptLevel}
            disruptTick={disruptTick}
            clones={clones[zone.id] ?? 0}
            abstractLevel={abstractZones[zone.id] ?? 0}
            energy={mapping.sound.energy}
            onDisrupt={onDisrupt}
            onEnter={() => onEnter(zone.id)}
          />
        </group>
      ))}

      <CreatureInterior palette={palette} pulse={pulse} mapping={mapping} />
      <CreatureModuleKit organismId={organismId} palette={palette} pulse={pulse} energy={mapping.sound.energy} />
      <Garden gardenId={gardenId} correlation={correlation.gardens[gardenId]} palette={palette} />
      <CreatureCore mapping={mapping} impact={impact} functionId={functionId} conditionId={conditionId} pulse={pulse} palette={palette} />
      <Modulor palette={palette} />
      {insideZone ? <RoomInterior zone={insideZone} palette={palette} pulse={pulse} /> : null}
      {bimSpecimenId || uploadedModel ? (
        <SpecimenDisplay
          specimenId={bimSpecimenId}
          uploadedModel={uploadedModel}
          palette={palette}
          pulse={pulse}
          position={[0, 3.15, 0]}
          scale={0.95}
        />
      ) : null}
      {insideZone && (bimSpecimenId || uploadedModel) ? (
        <SpecimenDisplay
          specimenId={bimSpecimenId}
          uploadedModel={uploadedModel}
          palette={palette}
          pulse={pulse}
          position={[ROOM_POS[insideZone][0], 1.45, ROOM_POS[insideZone][1]]}
          scale={0.36}
        />
      ) : null}

      {conditionId === 'disruption'
        ? Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 2.1) * 4.2, 2.2 + Math.sin(i) * 1.2, Math.sin(i * 1.7) * 4.2]} rotation={[i, i * 0.7, 0]}>
              <tetrahedronGeometry args={[0.22, 0]} />
              <meshBasicMaterial color={palette.accents[2]} wireframe />
            </mesh>
          ))
        : null}
    </group>
  )
}

function OrganChamber({
  zone,
  index,
  vitality,
  pulse,
  active,
  conditionId,
  palette,
  form,
  disruptLevel,
  disruptTick,
  clones,
  abstractLevel,
  energy,
  onDisrupt,
  onEnter,
}: {
  zone: { id: HumanFunctionZone; label: { it: string; en: string }; functionId: LivingFunctionId }
  index: number
  vitality: number
  pulse: React.MutableRefObject<number>
  active: boolean
  conditionId: ConditionId | null
  palette: CreaturePalette
  form: HabitatOrganForm
  disruptLevel: number
  disruptTick: number
  clones: number
  abstractLevel: number
  energy: number
  onDisrupt: (zone: HumanFunctionZone) => void
  onEnter?: () => void
}) {
  const group = useRef<THREE.Group>(null)
  const organWrap = useRef<THREE.Group>(null)
  const clonesRef = useRef<THREE.Group>(null)
  const morphScale = useRef(1)
  const morphPhase = useRef<'idle' | 'shrink' | 'grow'>('idle')
  const [morph, setMorph] = useState(0)
  const [x, z] = ROOM_POS[zone.id]

  // Disruptive events morph the inhabiting metaphor: the organ changes its
  // organic texture with a shrink/grow gesture.
  useEffect(() => {
    if (disruptTick <= 0) return
    morphPhase.current = 'shrink'
    setMorph((value) => value + 1)
  }, [disruptTick])

  useFrame((_, delta) => {
    if (!organWrap.current) return
    if (morphPhase.current === 'shrink') {
      morphScale.current = Math.max(0.25, morphScale.current - delta * 4)
      if (morphScale.current <= 0.26) morphPhase.current = 'grow'
    } else if (morphPhase.current === 'grow') {
      morphScale.current = Math.min(1, morphScale.current + delta * 3)
      if (morphScale.current >= 1) morphPhase.current = 'idle'
    }
    organWrap.current.scale.setScalar(morphScale.current)
    organWrap.current.rotation.y += delta * (morphPhase.current === 'idle' ? 0 : 3)
    if (clonesRef.current) {
      const beat = Math.pow((Math.sin(pulse.current * Math.PI * 2) + 1) / 2, 3)
      clonesRef.current.rotation.y += delta * (0.4 + beat * 1.6 * (0.5 + energy))
      clonesRef.current.scale.setScalar(1 + beat * 0.2 * (0.4 + energy))
    }
  })

  const textures = Object.values(ORGANISM_TEXTURES)
  const morphForm: HabitatOrganForm =
    morph > 0 ? { ...form, texture: textures[(form.seed + morph) % textures.length]! } : form
  useFrame(() => {
    if (!group.current) return
    const breath = (Math.sin(pulse.current * Math.PI * 2 + index) + 1) / 2
    group.current.position.y = 0.32 + breath * 0.02
    group.current.scale.y = 0.94 + vitality * 0.08 + breath * 0.02
  })
  return (
    <group
      ref={group}
      position={[x, 0.32, z]}
      onClick={(event) => {
        event.stopPropagation()
        onDisrupt(zone.id)
      }}
      onDoubleClick={(event) => {
        event.stopPropagation()
        onEnter?.()
      }}
      onPointerOver={(event) => {
        event.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
        <circleGeometry args={[1.35, 28]} />
        <meshBasicMaterial color={palette.rooms[index % palette.rooms.length]} transparent opacity={active ? 0.3 : 0.14} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.29, 0]}>
        <ringGeometry args={[1.26 + vitality * 0.06, 1.32 + vitality * 0.06, 28]} />
        <meshBasicMaterial color={active ? palette.accents[0] : palette.accents[1]} transparent opacity={0.7} />
      </mesh>
      {abstractLevel > 0 ? (
        <AbstractOrgan level={abstractLevel} palette={palette} pulse={pulse} />
      ) : (
        <group ref={organWrap}>
          <OrganicOrgan form={morphForm} palette={palette} active={active} conditionId={conditionId} pulse={pulse} disruptLevel={disruptLevel} energy={energy} />
        </group>
      )}
      {clones > 0 ? (
        <group ref={clonesRef}>
          {Array.from({ length: clones }, (_, i) => {
            const angle = (i / Math.max(1, clones)) * Math.PI * 2 + 0.4
            const radius = 1.05 + (i % 3) * 0.18
            return (
              <mesh key={`clone-${i}`} position={[Math.cos(angle) * radius, 0.18 + (i % 2) * 0.08, Math.sin(angle) * radius]}>
                <icosahedronGeometry args={[0.1 + (i % 3) * 0.03, 0]} />
                <meshBasicMaterial color={palette.accents[i % palette.accents.length]} wireframe={i % 2 === 0} />
              </mesh>
            )
          })}
        </group>
      ) : null}
      {conditionId === 'crisis' && active ? (
        <mesh position={[0, 0.2, 0]}>
          <icosahedronGeometry args={[0.9, 1]} />
          <meshBasicMaterial color={palette.accents[0]} wireframe transparent opacity={0.35} />
        </mesh>
      ) : null}
    </group>
  )
}

function AbstractOrgan({
  level,
  palette,
  pulse,
}: {
  level: number
  palette: CreaturePalette
  pulse: React.MutableRefObject<number>
}) {
  const group = useRef<THREE.Group>(null)
  useFrame((state, delta) => {
    if (!group.current) return
    const beat = Math.pow((Math.sin(pulse.current * Math.PI * 2) + 1) / 2, 3)
    group.current.rotation.x += delta * (0.25 + level * 0.05)
    group.current.rotation.y += delta * (0.35 + beat * 0.8)
    group.current.scale.setScalar(0.75 + Math.min(0.45, level * 0.07) + beat * 0.12)
  })
  return (
    <group ref={group} position={[0, 0.15, 0]}>
      <mesh>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshBasicMaterial color={palette.accents[0]} wireframe />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.035, 4, 20]} />
        <meshBasicMaterial color={palette.human} transparent opacity={0.8} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.9, 0.02, 4, 18]} />
        <meshBasicMaterial color={palette.accents[1]} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

function OrganicOrgan({
  form,
  palette,
  active,
  conditionId,
  pulse,
  disruptLevel,
  energy,
}: {
  form: HabitatOrganForm
  palette: CreaturePalette
  active: boolean
  conditionId: ConditionId | null
  pulse: React.MutableRefObject<number>
  disruptLevel: number
  energy: number
}) {
  const group = useRef<THREE.Group>(null)
  const rng = useMemo(() => mulberry32(form.seed), [form.seed])
  const points = useMemo(() => {
    const list: Array<{ angle: number; radius: number; y: number; size: number; scale: [number, number, number] }> = []
    for (let i = 0; i < Math.min(14, form.units); i++) {
      list.push({
        angle: rng() * Math.PI * 2,
        radius: 0.28 + rng() * 0.55,
        y: (rng() - 0.5) * 0.6,
        size: 0.07 + rng() * 0.13,
        scale: form.texture === 'capsular' ? [1.9, 0.6, 0.7] : form.texture === 'crust' ? [1.3, 0.35, 1.3] : [1, 1, 1],
      })
    }
    return list
  }, [form.seed, form.units, form.texture, rng])
  const links = useMemo(() => {
    if (form.organ !== 'colony' && !(form.texture === 'filamentous' || form.texture === 'veinous')) return null
    const positions = new Float32Array(Math.min(14, form.units) * 2 * 3)
    points.forEach((p, i) => {
      positions[i * 6] = 0
      positions[i * 6 + 1] = 0
      positions[i * 6 + 2] = 0
      positions[i * 6 + 3] = Math.cos(p.angle) * p.radius
      positions[i * 6 + 4] = p.y
      positions[i * 6 + 5] = Math.sin(p.angle) * p.radius
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geometry
  }, [points, form.organ, form.texture, form.units])

  useFrame((state, delta) => {
    if (!group.current) return
    const breath = (Math.sin(pulse.current * Math.PI * 2) + 1) / 2
    const beat = Math.pow(breath, 3)
    group.current.scale.setScalar(0.85 + form.vigor * 0.3 + breath * 0.06 + beat * 0.16 * (0.4 + energy) + disruptLevel * 0.12)
    group.current.position.x = Math.sin(state.clock.elapsedTime * 40) * 0.04 * disruptLevel
    group.current.position.z = Math.cos(state.clock.elapsedTime * 37) * 0.04 * disruptLevel
    group.current.rotation.y += delta * (0.08 + form.vigor * 0.22 + beat * 0.7 * (0.3 + energy) + (conditionId === 'disruption' ? 0.4 : 0) + disruptLevel * 1.2)
    group.current.children.forEach((child, i) => {
      if (child.name === 'daughter') {
        const angle = state.clock.elapsedTime * (0.25 + form.aperture) + i
        child.position.x = Math.cos(angle) * (0.55 + form.aperture * 0.5)
        child.position.z = Math.sin(angle) * (0.55 + form.aperture * 0.5)
      }
      if (child.name === 'pulse') {
        const scale = 1 + Math.sin(state.clock.elapsedTime * (1 + form.vigor * 2) + i) * 0.08 * form.vigor
        child.scale.set(scale, scale, scale)
      }
    })
  })

  const wire = form.texture === 'calcified' || form.texture === 'membranous'
  const opacity = form.texture === 'membranous' ? 0.35 : 0.85

  return (
    <group ref={group} position={[0, 0.15, 0]}>
      {form.organ === 'cocoon' ? (
        <>
          {[0, 1, 2].map((layer) => (
            <mesh key={layer} name={layer === 2 ? 'pulse' : undefined} scale={[1 - layer * 0.16, 0.72 - layer * 0.12, 1 - layer * 0.16]}>
              <sphereGeometry args={[0.62, 14, 10]} />
              <meshBasicMaterial
                color={palette.rooms[layer % palette.rooms.length]}
                wireframe={wire && layer === 0}
                transparent
                opacity={opacity - layer * 0.18}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.18 + form.aperture * 0.12, 10, 10]} />
            <meshBasicMaterial color={active ? palette.accents[0] : palette.accents[1]} />
          </mesh>
          {points.slice(0, 8).map((p, i) => (
            <mesh key={`ring-${i}`} position={[Math.cos(p.angle) * 0.58, p.y * 0.5, Math.sin(p.angle) * 0.58]} rotation={[p.angle, p.angle, 0]}>
              <torusGeometry args={[0.16 + form.aperture * 0.08, 0.012, 4, 10]} />
              <meshBasicMaterial color={palette.accents[i % palette.accents.length]} transparent opacity={0.6} />
            </mesh>
          ))}
        </>
      ) : form.organ === 'filter' ? (
        <>
          {[0.55, 0.4, 0.25].map((radius, layer) => (
            <mesh key={layer} position={[0, 0.3 - layer * 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[radius, 0.035 + layer * 0.01, 6, 24]} />
              <meshBasicMaterial color={palette.rooms[layer % palette.rooms.length]} wireframe={wire} transparent opacity={opacity} />
            </mesh>
          ))}
          {Array.from({ length: Math.min(18, form.pores) }, (_, i) => {
            const angle = (i / Math.min(18, form.pores)) * Math.PI * 2
            return (
              <mesh key={`pore-${i}`} position={[Math.cos(angle) * 0.5, 0.05 + (i % 3) * 0.08, Math.sin(angle) * 0.5]}>
                <sphereGeometry args={[0.035 + form.aperture * 0.03, 6, 6]} />
                <meshBasicMaterial color={palette.accents[i % palette.accents.length]} />
              </mesh>
            )
          })}
          {links ? (
            <lineSegments geometry={links}>
              <lineBasicMaterial color={palette.accents[2]} transparent opacity={0.5} />
            </lineSegments>
          ) : null}
          <mesh>
            <sphereGeometry args={[0.1 + form.vigor * 0.08, 8, 8]} />
            <meshBasicMaterial color={active ? palette.accents[0] : palette.accents[1]} />
          </mesh>
        </>
      ) : form.organ === 'bud' ? (
        <>
          <mesh name="pulse">
            <sphereGeometry args={[0.42, 12, 10]} />
            <meshBasicMaterial color={palette.rooms[0]} wireframe={wire} transparent opacity={opacity} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.12 + form.vigor * 0.08, 8, 8]} />
            <meshBasicMaterial color={palette.accents[0]} />
          </mesh>
          {points.slice(0, Math.min(7, form.units)).map((p, i) => (
            <group key={`bud-${i}`} name="daughter">
              <mesh scale={p.scale}>
                <sphereGeometry args={[p.size + 0.03, 8, 8]} />
                <meshBasicMaterial color={palette.accents[i % palette.accents.length]} transparent opacity={0.85} />
              </mesh>
            </group>
          ))}
          {links ? (
            <lineSegments geometry={links}>
              <lineBasicMaterial color={palette.accents[1]} transparent opacity={0.35} />
            </lineSegments>
          ) : null}
        </>
      ) : (
        <>
          {points.map((p, i) => (
            <mesh key={`unit-${i}`} position={[Math.cos(p.angle) * p.radius, p.y, Math.sin(p.angle) * p.radius]} scale={p.scale}>
              <sphereGeometry args={[p.size, 8, 8]} />
              <meshBasicMaterial color={palette.rooms[i % palette.rooms.length]} wireframe={form.texture === 'calcified'} transparent opacity={opacity} />
            </mesh>
          ))}
          {links ? (
            <lineSegments geometry={links}>
              <lineBasicMaterial color={palette.accents[1]} transparent opacity={0.45} />
            </lineSegments>
          ) : null}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.14 + form.aperture * 0.1, 8, 8]} />
            <meshBasicMaterial color={palette.accents[0]} />
          </mesh>
        </>
      )}
      {form.texture === 'cellular' || form.texture === 'swarm'
        ? points.slice(0, 10).map((p, i) => (
            <mesh key={`cell-${i}`} position={[Math.cos(p.angle) * (p.radius + 0.15), p.y + 0.2, Math.sin(p.angle) * (p.radius + 0.15)]}>
              <sphereGeometry args={[0.03 + form.vigor * 0.03, 6, 6]} />
              <meshBasicMaterial color={palette.accents[i % palette.accents.length]} />
            </mesh>
          ))
        : null}
    </group>
  )
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function CreatureInterior({
  palette,
  pulse,
  mapping,
}: {
  palette: CreaturePalette
  pulse: React.MutableRefObject<number>
  mapping: CreatureMapping
}) {
  const shell = useRef<THREE.Group>(null)
  const cells = useRef<THREE.Group>(null)
  const rings = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        radius: 3.4 + i * 0.75,
        rotation: [i * 0.7, i * 1.3, i * 0.4] as [number, number, number],
        opacity: 0.05 + (i % 3) * 0.015,
      })),
    [],
  )
  const blobs = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2
        const r = 5.2 + (i % 4) * 0.55
        return {
          position: [Math.cos(a) * r, 0.6 + ((i * 7) % 10) / 3, Math.sin(a) * r] as [number, number, number],
          size: 0.06 + (i % 5) * 0.025,
        }
      }),
    [],
  )

  useFrame((state, delta) => {
    const breath = (Math.sin(pulse.current * Math.PI * 2) + 1) / 2
    if (shell.current) {
      const beat = Math.pow(breath, 3)
      shell.current.scale.setScalar(1 + breath * 0.008 + beat * 0.012 * (0.5 + mapping.sound.energy))
      shell.current.rotation.y += delta * (0.01 + beat * 0.04)
    }
    if (cells.current) {
      cells.current.rotation.y += delta * (0.02 + mapping.space.density * 0.03)
      cells.current.children.forEach((child, i) => {
        child.position.y += Math.sin(state.clock.elapsedTime * 0.3 + i) * delta * 0.08
      })
    }
  })

  return (
    <group ref={shell}>
      {/* giant inner membrane of the creature: you are inside it */}
      <mesh scale={8.8} raycast={() => null}>
        <sphereGeometry args={[1, 40, 28]} />
        <meshBasicMaterial color={palette.rooms[1]} side={THREE.BackSide} transparent opacity={0.09} />
      </mesh>
      <mesh scale={8.4} raycast={() => null}>
        <sphereGeometry args={[1, 26, 18]} />
        <meshBasicMaterial color={palette.accents[1]} side={THREE.BackSide} wireframe transparent opacity={0.05} />
      </mesh>
      {/* organic veins / ribs */}
      {rings.map((ring, i) => (
        <mesh key={i} rotation={ring.rotation} raycast={() => null}>
          <torusGeometry args={[ring.radius, 0.02, 4, 48]} />
          <meshBasicMaterial color={i % 2 === 0 ? palette.accents[0] : palette.rooms[2]} transparent opacity={ring.opacity} />
        </mesh>
      ))}
      {/* inner cells floating around the visitor */}
      <group ref={cells}>
        {blobs.map((blob, i) => (
          <mesh key={i} position={blob.position} raycast={() => null}>
            <sphereGeometry args={[blob.size, 8, 8]} />
            <meshBasicMaterial color={palette.accents[i % palette.accents.length]} transparent opacity={0.5} />
          </mesh>
        ))}
      </group>
      <pointLight color={palette.accents[0]} intensity={0.8} distance={18} />
    </group>
  )
}

function CreatureModuleKit({
  organismId,
  palette,
  pulse,
  energy,
}: {
  organismId: OrganismId
  palette: CreaturePalette
  pulse: React.MutableRefObject<number>
  energy: number
}) {
  const group = useRef<THREE.Group>(null)
  const items = useMemo(
    () => Array.from({ length: 10 }, (_, i) => ({
      angle: (i / 10) * Math.PI * 2,
      radius: 3.4 + (i % 3) * 0.55,
      height: 1.2 + (i % 4) * 0.45,
      phase: i * 0.7,
    })),
    [],
  )
  useFrame((state, delta) => {
    if (!group.current) return
    const beat = Math.pow((Math.sin(pulse.current * Math.PI * 2) + 1) / 2, 3)
    group.current.rotation.y += delta * (0.12 + beat * 0.7 * (0.4 + energy))
    group.current.children.forEach((child, i) => {
      child.position.y += Math.sin(state.clock.elapsedTime * 0.8 + i) * delta * 0.15
      const target = 1 + beat * 0.18 * (0.4 + energy)
      child.scale.setScalar(target)
    })
  })
  return (
    <group ref={group}>
      {items.map((item, i) => {
        const x = Math.cos(item.angle) * item.radius
        const z = Math.sin(item.angle) * item.radius
        const color = palette.accents[i % palette.accents.length]
        const room = palette.rooms[i % palette.rooms.length]
        return (
          <group key={i} position={[x, item.height, z]}>
            {organismId === 'embryo' ? (
              <mesh><sphereGeometry args={[0.16, 8, 8]} /><meshBasicMaterial color={room} transparent opacity={0.8} /></mesh>
            ) : organismId === 'mycelium' || organismId === 'physarum' ? (
              <mesh rotation={[0.5, item.angle, 0.3]}><cylinderGeometry args={[0.02, 0.02, 1.4, 4]} /><meshBasicMaterial color={color} /></mesh>
            ) : organismId === 'coral' ? (
              <group><mesh position={[0, 0.2, 0]}><coneGeometry args={[0.16, 0.5, 5]} /><meshBasicMaterial color={room} /></mesh><mesh><cylinderGeometry args={[0.07, 0.09, 0.3, 5]} /><meshBasicMaterial color={color} /></mesh></group>
            ) : organismId === 'jellyfish' ? (
              <group><mesh><sphereGeometry args={[0.2, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color={room} transparent opacity={0.7} /></mesh><mesh position={[0, -0.35, 0]}><cylinderGeometry args={[0.015, 0.03, 0.7, 4]} /><meshBasicMaterial color={color} /></mesh></group>
            ) : organismId === 'flock' ? (
              <mesh rotation={[0.4, item.angle, 0]}><coneGeometry args={[0.1, 0.4, 3]} /><meshBasicMaterial color={color} /></mesh>
            ) : organismId === 'river' ? (
              <mesh rotation={[Math.PI / 2, 0, item.angle]}><torusGeometry args={[0.35, 0.03, 4, 12, Math.PI]} /><meshBasicMaterial color={room} /></mesh>
            ) : organismId === 'lichen' ? (
              <mesh scale={[1.5, 0.25, 1.5]}><sphereGeometry args={[0.2, 8, 6]} /><meshBasicMaterial color={room} wireframe /></mesh>
            ) : (
              <group rotation={[0, item.angle, 0]}><mesh><sphereGeometry args={[0.12, 8, 6]} /><meshBasicMaterial color={room} /></mesh><mesh position={[0, 0.28, 0]}><sphereGeometry args={[0.07, 6, 6]} /><meshBasicMaterial color={color} /></mesh></group>
            )}
          </group>
        )
      })}
    </group>
  )
}

function Garden({ gardenId, correlation, palette }: { gardenId: GardenId; correlation: number; palette: CreaturePalette }) {
  const count = 8 + Math.round(correlation * 10)
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + 0.3
        const r = 5.2 + ((i * 7) % 5) * 0.35
        const size = 0.5 + correlation * 0.9
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.06, 0.09, 0.6, 5]} />
              <meshBasicMaterial color={palette.accents[1]} />
            </mesh>
            <mesh position={[0, 0.6 + size * 0.4, 0]}>
              <coneGeometry args={[size * 0.45, size, gardenId === 'planetaire' ? 4 : 6]} />
              <meshBasicMaterial color={palette.rooms[i % palette.rooms.length]} wireframe={gardenId === 'tiers'} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function CreatureCore({
  mapping,
  impact,
  functionId,
  conditionId,
  pulse,
  palette,
}: {
  mapping: CreatureMapping
  impact: HabitatImpact
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  pulse: React.MutableRefObject<number>
  palette: CreaturePalette
}) {
  const core = useRef<THREE.Mesh>(null)
  const lines = useRef<THREE.LineSegments>(null)
  const geometry = useMemo(() => new THREE.BufferGeometry(), [])
  const positions = useMemo(() => new Float32Array(28 * 2 * 3), [])
  const color = conditionId === 'crisis' ? palette.accents[0] : conditionId === 'disruption' ? palette.accents[2] : palette.accents[0]

  useEffect(() => {
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  }, [geometry, positions])

  useFrame(() => {
    if (core.current) {
      const s = 0.5 + mapping.space.density * 0.35 + Math.sin(pulse.current * Math.PI * 2) * 0.06
      core.current.scale.setScalar(s)
      core.current.rotation.y += 0.01
    }
    const filaments = 28
    for (let i = 0; i < filaments; i++) {
      const a = (i / filaments) * Math.PI * 2 + pulse.current * 0.1
      const zone = HUMAN_FUNCTION_ZONES[i % 4]!
      const [rx, rz] = ROOM_POS[zone.id]
      const reach = 1.2 + impact.zones[zone.id] * 1.4
      const start = i * 6
      positions[start] = 0
      positions[start + 1] = 1.2
      positions[start + 2] = 0
      positions[start + 3] = rx * reach * 0.55 + Math.cos(a) * 0.25
      positions[start + 4] = 0.7 + Math.sin(pulse.current * 2 + i) * 0.25
      positions[start + 5] = rz * reach * 0.55 + Math.sin(a) * 0.25
    }
    if (lines.current) {
      const attr = lines.current.geometry.getAttribute('position') as THREE.BufferAttribute
      attr.needsUpdate = true
    }
  })

  return (
    <group position={[0, 0.5, 0]}>
      <mesh ref={core}>
        <icosahedronGeometry args={[0.55, 0]} />
        <meshBasicMaterial color={color} wireframe={functionId === 'sleeping'} />
      </mesh>
      <lineSegments ref={lines} geometry={geometry}>
        <lineBasicMaterial color={palette.accents[1]} transparent opacity={0.7} />
      </lineSegments>
    </group>
  )
}

function Modulor({ palette }: { palette: CreaturePalette }) {
  return (
    <group position={[3.4, 0.1, 3.4]} scale={0.55}>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.14, 6, 6]} />
        <meshBasicMaterial color={palette.human} />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.42, 0.7, 0.24]} />
        <meshBasicMaterial color={palette.human} wireframe />
      </mesh>
      <mesh position={[-0.2, 0.55, 0]}>
        <boxGeometry args={[0.16, 0.7, 0.16]} />
        <meshBasicMaterial color={palette.human} />
      </mesh>
      <mesh position={[0.2, 0.55, 0]}>
        <boxGeometry args={[0.16, 0.7, 0.16]} />
        <meshBasicMaterial color={palette.human} />
      </mesh>
    </group>
  )
}

/* ------------------------------ MG Road street ------------------------------ */

interface Vehicle {
  type: 'bus' | 'auto' | 'car' | 'scooter'
  lane: number
  offset: number
  z: number
  speed: number
}

function StreetScene({
  mapping,
  mobility,
  profile,
  palette,
  complexity,
  conditionId,
  disruptTick,
  extraCars,
  patchesRef,
  onCollide,
  onInterfere,
  streetPulse,
  pointerRef,
  onFusion,
}: {
  mapping: CreatureMapping
  mobility: CityMobilityMapping
  profile: ReturnType<typeof streetProfile>
  palette: CreaturePalette
  complexity: number
  conditionId: ConditionId | null
  disruptTick: number
  extraCars: number
  patchesRef: React.MutableRefObject<Array<{ points: Array<[number, number]>; closed: boolean }>>
  onCollide: (target: 'organ' | 'vehicle' | 'human', zone?: HumanFunctionZone) => void
  onInterfere: (label: string) => void
  streetPulse: number
  pointerRef: React.MutableRefObject<StreetPointer>
  onFusion: (label: string) => void
}) {
  const roadRef = useRef<THREE.Group>(null)
  const camera = useThree((state) => state.camera)
  const [types, setTypes] = useState<Vehicle['type'][]>([])
  const [abstractVehicles, setAbstractVehicles] = useState<Set<number>>(new Set())
  const boardedRef = useRef<number | null>(null)
  const collideCooldown = useRef<Record<number, number>>({})
  const human = useRef<THREE.Group>(null)
  const VEHICLE_TYPES: Vehicle['type'][] = ['bus', 'auto', 'car', 'scooter']
  const baseVehicles = useMemo<Vehicle[]>(() => {
    const list: Vehicle[] = []
    for (let i = 0; i < profile.vehicles; i++) {
      const type = VEHICLE_TYPES[i % 4]!
      list.push({
        type,
        lane: type === 'bus' ? 0 : type === 'auto' ? 1 : type === 'car' ? 2 : 3,
        offset: Math.random() * 30 - 15,
        z: Math.random() * 30 - 15,
        speed: 0.6 + Math.random() * 0.7,
      })
    }
    return list
  }, [profile.vehicles])
  const [vehicles, setVehicles] = useState<Vehicle[]>(baseVehicles)
  const fusedRef = useRef<number[]>([])
  const [fusedView, setFusedView] = useState<number[]>([])
  const fusionCooldown = useRef(0)
  const pulseApplied = useRef(0)
  const pointerWorld = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    setVehicles(baseVehicles)
    fusedRef.current = []
    setFusedView([])
    fusionCooldown.current = 0
    pulseApplied.current = 0
  }, [baseVehicles])

  // Extra cars are appended without resetting the existing fused vehicles.
  useEffect(() => {
    setVehicles((previous) => {
      const target = profile.vehicles + extraCars
      if (previous.length >= target) return previous
      const next = [...previous]
      for (let i = previous.length; i < target; i++) {
        const type = VEHICLE_TYPES[i % 4]!
        next.push({
          type,
          lane: type === 'bus' ? 0 : type === 'auto' ? 1 : type === 'car' ? 2 : 3,
          offset: Math.random() * 30 - 15,
          z: Math.random() * 30 - 15,
          speed: 0.6 + Math.random() * 0.7,
        })
      }
      return next
    })
  }, [profile.vehicles, extraCars])

  // Disruptive events make the vehicles morph into one another.
  useEffect(() => {
    if (disruptTick <= 0) return
    setTypes(vehicles.map(() => (['bus', 'auto', 'car', 'scooter'][Math.floor(Math.random() * 4)] as Vehicle['type'])))
  }, [disruptTick, vehicles])

  const fuseVehicles = (hostIndex: number, absorbIndex: number | null, reason: string): void => {
    if (hostIndex < 0 || hostIndex >= vehicles.length) return
    const next = [...fusedRef.current]
    while (next.length < vehicles.length) next.push(0)
    let add = 1
    if (absorbIndex !== null && absorbIndex !== hostIndex && absorbIndex >= 0 && absorbIndex < vehicles.length) {
      add += next[absorbIndex] ?? 0
      next[absorbIndex] = 0
      const absorbed = vehicles[absorbIndex]!
      absorbed.z += 14
      if (absorbed.z > 16) absorbed.z -= 32
    }
    next[hostIndex] = Math.min(6, (next[hostIndex] ?? 0) + add)
    fusedRef.current = next
    setFusedView(next)
    setTypes((previous) => {
      const list = previous.length === vehicles.length ? [...previous] : vehicles.map((v) => v.type)
      const current = list[hostIndex] ?? vehicles[hostIndex]!.type
      list[hostIndex] = VEHICLE_TYPES[(VEHICLE_TYPES.indexOf(current) + 1) % VEHICLE_TYPES.length]!
      return list
    })
    onFusion(reason)
  }

  // Mouse clicks / pulses fuse vehicles near the pointer or at the pulse target.
  useEffect(() => {
    if (streetPulse <= pulseApplied.current || vehicles.length === 0) return
    pulseApplied.current = streetPulse
    const now = performance.now()
    if (now - fusionCooldown.current < 250) return
    fusionCooldown.current = now
    const target = streetPulse % vehicles.length
    let nearest = -1
    let nearestDistance = 6
    vehicles.forEach((vehicle, index) => {
      if (index === target) return
      const distance = Math.hypot(laneX(vehicle.lane) - laneX(vehicles[target]!.lane), vehicle.z - vehicles[target]!.z)
      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = index
      }
    })
    fuseVehicles(target, nearest, 'pulse')
  }, [streetPulse, vehicles])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const speed = (0.6 + complexity * 1.2) * (profile.speed + 0.2)
    if (roadRef.current) {
      roadRef.current.children.forEach((child, index) => {
        const vehicle = vehicles[index]
        if (!vehicle) return
        vehicle.z += delta * speed * vehicle.speed * (vehicle.lane % 2 === 0 ? 1 : -1)
        if (vehicle.z > 16) vehicle.z = -16
        if (vehicle.z < -16) vehicle.z = 16
        const weave = Math.sin(t * (0.8 + complexity * 2) + index) * 0.12 * complexity
        child.position.set(laneX(vehicle.lane) + weave, 0, vehicle.z)
      })
    }
    if (human.current && boardedRef.current === null) {
      human.current.rotation.y = Math.sin(t * (0.2 + complexity * 0.4)) * 0.5
    }

    // Mouse force field: vehicles are pulled toward the pointer; holding the
    // mouse near them fuses them into larger, more intricate compounds.
    const pointer = pointerRef.current
    if (pointer.active) {
      pointerWorld.set(pointer.x * 2 - 1, -(pointer.y * 2 - 1), 0.5).unproject(camera)
      pointerWorld.sub(camera.position).normalize()
      const tHit = -camera.position.y / (pointerWorld.y || -1e-6)
      pointerWorld.multiplyScalar(tHit).add(camera.position)
      const now = performance.now()
      vehicles.forEach((vehicle, index) => {
        const vx = laneX(vehicle.lane)
        const dx = pointerWorld.x - vx
        const dz = pointerWorld.z - vehicle.z
        const dist = Math.hypot(dx, dz)
        if (dist > 8) return
        const pull = (1 - dist / 8) * (pointer.down ? 2.2 : 0.55) * delta * (0.5 + complexity)
        vehicle.z += dz * pull
        if (pointer.down && dist < 2.6 && now - fusionCooldown.current > 650) {
          fusionCooldown.current = now
          let nearest = -1
          let nearestDistance = 6
          vehicles.forEach((other, j) => {
            if (j === index) return
            const otherDist = Math.hypot(laneX(other.lane) - vx, other.z - vehicle.z)
            if (otherDist < nearestDistance) {
              nearestDistance = otherDist
              nearest = j
            }
          })
          fuseVehicles(index, nearest >= 0 ? nearest : null, 'mouse')
        }
      })
    }

    // Collisions with the drawn lines / closed surfaces → fused compound forms.
    const patches = patchesRef.current
    if (patches.length > 0) {
      const now = performance.now()
      vehicles.forEach((vehicle, index) => {
        if (collideCooldown.current[index] && now - collideCooldown.current[index] < 1400) return
        const wx = laneX(vehicle.lane)
        const projected = new THREE.Vector3(wx, 0.5, vehicle.z).project(camera)
        const px = (projected.x * 0.5 + 0.5) * 100
        const py = (-projected.y * 0.5 + 0.5) * 100
        if (!hitsPatches(px, py, patches)) return
        collideCooldown.current[index] = now
        let nearest = -1
        let nearestDistance = 5.5
        vehicles.forEach((other, j) => {
          if (j === index) return
          const otherDist = Math.hypot(laneX(other.lane) - wx, other.z - vehicle.z)
          if (otherDist < nearestDistance) {
            nearestDistance = otherDist
            nearest = j
          }
        })
        fuseVehicles(index, nearest >= 0 ? nearest : null, 'line')
        setAbstractVehicles((previous) => {
          const next = new Set(previous)
          if (next.has(index)) next.delete(index)
          else next.add(index)
          return next
        })
        onCollide('vehicle')
      })
    }

    // The human in the street boards the first moving form that passes by.
    if (boardedRef.current === null) {
      const hit = vehicles.findIndex(
        (vehicle) => Math.abs(vehicle.z) < 1.4 && Math.abs(laneX(vehicle.lane)) < 3,
      )
      if (hit >= 0) {
        boardedRef.current = hit
        onCollide('human')
      }
    }
    if (boardedRef.current !== null && human.current) {
      const vehicle = vehicles[boardedRef.current]
      const laneXValue = vehicle ? laneX(vehicle.lane) : 0
      const targetZ = vehicle ? vehicle.z : 0
      human.current.position.lerp(new THREE.Vector3(laneXValue, 0.5, targetZ), 0.2)
      human.current.rotation.y = vehicle && vehicle.lane % 2 === 0 ? 0 : Math.PI
    }
  })

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        onClick={(event) => {
          event.stopPropagation()
          onInterfere('street')
        }}
      >
        <planeGeometry args={[22, 42]} />
        <meshBasicMaterial color="#15132b" />
      </mesh>
      {/* road */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        onClick={(event) => {
          event.stopPropagation()
          onInterfere('MG Road')
        }}
      >
        <planeGeometry args={[6.4, 40]} />
        <meshBasicMaterial color="#26223f" />
      </mesh>
      {[-2.2, -0.7, 0.7, 2.2].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, 0]}>
          <planeGeometry args={[0.08, 40]} />
          <meshBasicMaterial color={palette.accents[1]} transparent opacity={0.7} />
        </mesh>
      ))}
      {/* sidewalks */}
      {[-4.2, 4.2].map((x) => (
        <mesh key={x} position={[x, 0.06, 0]}>
          <boxGeometry args={[1.8, 0.12, 40]} />
          <meshBasicMaterial color={palette.rooms[3]} />
        </mesh>
      ))}
      {/* buildings */}
      {Array.from({ length: 14 }, (_, i) => {
        const side = i % 2 === 0 ? -6.4 : 6.4
        const z = -16 + (i / 14) * 32 + 1
        const h = 1.5 + ((i * 7) % 5) * 0.7
        return (
          <group
            key={i}
            position={[side + (i % 2 === 0 ? -0.6 : 0.6), 0, z]}
            onClick={(event) => {
              event.stopPropagation()
              onInterfere('building')
            }}
          >
            <mesh position={[0, h / 2, 0]}>
              <boxGeometry args={[2.2, h, 2.2]} />
              <meshBasicMaterial color={palette.rooms[i % palette.rooms.length]} wireframe={i % 3 === 0} transparent opacity={0.85} />
            </mesh>
            <mesh position={[side < 0 ? 1.11 : -1.11, h * 0.55, 0]}>
              <planeGeometry args={[1.6, 0.5]} />
              <meshBasicMaterial color={palette.accents[i % palette.accents.length]} />
            </mesh>
          </group>
        )
      })}
      {/* metro pillars and beam */}
      {[-12, -6, 0, 6, 12].map((z) => (
        <mesh key={`p-${z}`} position={[3.2, 2.2, z]}>
          <cylinderGeometry args={[0.12, 0.14, 4.4, 6]} />
          <meshBasicMaterial color={palette.accents[1]} />
        </mesh>
      ))}
      <mesh position={[3.2, 4.4, 0]}>
        <boxGeometry args={[0.5, 0.18, 36]} />
        <meshBasicMaterial color={palette.accents[0]} />
      </mesh>
      {/* vehicles */}
      <group ref={roadRef}>
        {vehicles.map((vehicle, i) => (
          <group
            key={i}
            onClick={(event) => {
              event.stopPropagation()
              onInterfere(vehicle.type)
            }}
          >
            <Vehicle
              type={types[i] ?? vehicle.type}
              abstract={abstractVehicles.has(i)}
              fused={fusedView[i] ?? 0}
              palette={palette}
              conditionId={conditionId}
            />
          </group>
        ))}
      </group>
      <group ref={human} position={[0, 0, 0]}>
        <HumanFigure palette={palette} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[3.4, 3, -Math.PI / 2 - ((profile.angleDeg * Math.PI) / 360), (profile.angleDeg * Math.PI) / 180]} />
          <meshBasicMaterial color={palette.human} transparent opacity={0.16} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* pedestrians */}
      {Array.from({ length: Math.min(18, profile.pedestrians) }, (_, i) => {
        const side = i % 2 === 0 ? -4.2 : 4.2
        return (
          <mesh key={`ped-${i}`} position={[side + ((i * 3) % 10) * 0.12 - 0.6, 0.5, -14 + ((i * 3.3) % 28)]}>
            <cylinderGeometry args={[0.06, 0.08, 0.5, 5]} />
            <meshBasicMaterial color={palette.human} />
          </mesh>
        )
      })}
      <StreetStrata palette={palette} complexity={complexity} />
      {/* signage */}
      <mesh position={[4.9, 2.2, 6]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.4, 0.5]} />
        <meshBasicMaterial color={palette.accents[2]} />
      </mesh>
      <mesh position={[-4.9, 2.6, -4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.2, 0.5]} />
        <meshBasicMaterial color={palette.accents[0]} />
      </mesh>
    </group>
  )
}

function StreetStrata({ palette, complexity }: { palette: CreaturePalette; complexity: number }) {
  const group = useRef<THREE.Group>(null)
  const entities = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        layer: i % 3,
        offset: (i / 18) * 36 - 18,
        height: [0.6, 2.4, 4.1][i % 3]!,
        speed: 0.35 + (i % 5) * 0.18,
        size: 0.22 + (i % 4) * 0.12,
        shape: i % 4,
        phase: Math.random() * Math.PI * 2,
        side: i % 2 === 0 ? 1 : -1,
      })),
    [],
  )
  useFrame((state, delta) => {
    if (!group.current) return
    const t = state.clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const entity = entities[i]
      if (!entity) return
      entity.offset += delta * entity.speed * (0.5 + complexity * 1.5) * entity.side
      if (entity.offset > 18) entity.offset = -18
      if (entity.offset < -18) entity.offset = 18
      child.position.set(entity.side * (1.8 + (entity.layer % 2) * 1.3), entity.height + Math.sin(t * 0.4 + entity.phase) * 0.18, entity.offset)
      const morph = 0.82 + Math.sin(t * 0.25 + entity.phase) * 0.18
      child.scale.setScalar(entity.size * morph)
      child.rotation.y += delta * (0.15 + entity.layer * 0.1)
      child.rotation.z = Math.sin(t * 0.2 + entity.phase) * 0.3
    })
  })
  return (
    <group ref={group}>
      {entities.map((entity, i) => (
        <mesh key={i} raycast={() => null}>
          {entity.shape === 0 ? (
            <icosahedronGeometry args={[1, 1]} />
          ) : entity.shape === 1 ? (
            <torusGeometry args={[0.75, 0.28, 6, 14]} />
          ) : entity.shape === 2 ? (
            <sphereGeometry args={[1, 10, 8]} />
          ) : (
            <coneGeometry args={[0.7, 1.4, 7]} />
          )}
          <meshBasicMaterial
            color={palette.rooms[(i + entity.layer) % palette.rooms.length]}
            wireframe={entity.layer === 2}
            transparent
            opacity={entity.layer === 2 ? 0.55 : 0.8}
          />
        </mesh>
      ))}
    </group>
  )
}

function laneX(lane: number): number {
  return [-2.2, -0.7, 0.7, 2.2][lane] ?? 0
}

function Vehicle({
  type,
  abstract = false,
  fused = 0,
  palette,
  conditionId,
}: {
  type: Vehicle['type']
  abstract?: boolean
  fused?: number
  palette: CreaturePalette
  conditionId: ConditionId | null
}) {
  const [displayed, setDisplayed] = useState<Vehicle['type']>(type)
  const [phase, setPhase] = useState<'idle' | 'shrink' | 'grow'>('idle')
  const group = useRef<THREE.Group>(null)
  const satellites = useRef<THREE.Group>(null)
  const scale = useRef(1)
  const target = useRef(type)

  useEffect(() => {
    target.current = type
    if (type !== displayed) setPhase('shrink')
  }, [type, displayed])

  useFrame((state, delta) => {
    if (phase === 'shrink') {
      scale.current = Math.max(0.18, scale.current - delta * 5)
      if (scale.current <= 0.2) {
        setDisplayed(target.current)
        setPhase('grow')
      }
    } else if (phase === 'grow') {
      scale.current = Math.min(1, scale.current + delta * 3)
      if (scale.current >= 1) setPhase('idle')
    }
    if (group.current) {
      const compound = 1 + Math.min(5, fused) * 0.11
      group.current.scale.setScalar(scale.current * compound)
      group.current.rotation.y += delta * (phase === 'idle' ? 0.15 + fused * 0.08 : 3.5)
      group.current.position.y = Math.sin(state.clock.elapsedTime * 2 + scale.current * 4) * 0.03 * (conditionId === 'crisis' ? 3 : 1)
    }
    if (satellites.current) {
      satellites.current.rotation.y += delta * (0.5 + fused * 0.35)
      satellites.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.7) * 0.25
    }
  })

  const color = displayed === 'bus' ? palette.accents[0] : displayed === 'auto' ? palette.rooms[1] : displayed === 'car' ? palette.rooms[0] : palette.rooms[3]
  const glow = palette.human

  return (
    <group ref={group}>
      {abstract ? (
        <group>
          <mesh rotation={[0.4, 0.3, 0]}>
            <icosahedronGeometry args={[0.55, 1]} />
            <meshBasicMaterial color={glow} wireframe />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.68, 0.035, 4, 18]} />
            <meshBasicMaterial color={alternateColor(color, palette)} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.22, 8, 6]} />
            <meshBasicMaterial color={color} transparent opacity={0.7} />
          </mesh>
        </group>
      ) : displayed === 'bus' ? (
        <group>
          <mesh scale={[1.25, 0.55, 2.6]}>
            <sphereGeometry args={[0.5, 10, 8]} />
            <meshBasicMaterial color={color} wireframe={false} />
          </mesh>
          <mesh position={[0, 0.36, 0]} scale={[0.9, 0.35, 1.9]}>
            <sphereGeometry args={[0.5, 8, 6]} />
            <meshBasicMaterial color={glow} wireframe />
          </mesh>
          {[-0.9, 0.9].map((x) =>
            [-1.4, 1.4].map((z) => (
              <mesh key={`${x}-${z}`} position={[x, -0.25, z]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.22, 0.06, 5, 10]} />
                <meshBasicMaterial color={palette.accents[1]} />
              </mesh>
            )),
          )}
          <mesh position={[0, 0.55, 0.5]}>
            <sphereGeometry args={[0.16, 6, 6]} />
            <meshBasicMaterial color={glow} />
          </mesh>
        </group>
      ) : displayed === 'auto' ? (
        <group>
          <mesh scale={[0.8, 1, 1.3]}>
            <icosahedronGeometry args={[0.55, 1]} />
            <meshBasicMaterial color={color} wireframe={false} />
          </mesh>
          <mesh position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 6]}>
            <coneGeometry args={[0.3, 0.5, 5]} />
            <meshBasicMaterial color={palette.accents[1]} />
          </mesh>
          <mesh position={[0, 0.1, 0.75]}>
            <sphereGeometry args={[0.13, 6, 6]} />
            <meshBasicMaterial color={glow} />
          </mesh>
          <mesh position={[0, -0.42, 0]} scale={[1.1, 0.2, 1.6]}>
            <sphereGeometry args={[0.4, 8, 6]} />
            <meshBasicMaterial color={palette.accents[2]} wireframe />
          </mesh>
        </group>
      ) : displayed === 'car' ? (
        <group>
          <mesh scale={[1, 0.5, 1.8]}>
            <sphereGeometry args={[0.5, 12, 8]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.3, 0]} scale={[0.7, 0.3, 1.1]}>
            <sphereGeometry args={[0.5, 8, 6]} />
            <meshBasicMaterial color={palette.accents[2]} wireframe />
          </mesh>
          {[-0.45, 0.45].map((x) => (
            <mesh key={x} position={[x, 0.55, -0.7]} rotation={[0, 0, x > 0 ? -0.4 : 0.4]}>
              <coneGeometry args={[0.08, 0.5, 4]} />
              <meshBasicMaterial color={palette.accents[0]} />
            </mesh>
          ))}
          <mesh position={[0, 0.15, 0.85]}>
            <sphereGeometry args={[0.1, 6, 6]} />
            <meshBasicMaterial color={glow} />
          </mesh>
        </group>
      ) : (
        <group>
          <mesh scale={[0.3, 0.25, 1.1]}>
            <sphereGeometry args={[0.5, 8, 6]} />
            <meshBasicMaterial color={color} wireframe />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <sphereGeometry args={[0.16, 6, 6]} />
            <meshBasicMaterial color={glow} />
          </mesh>
          <mesh position={[0, 0.35, 0]} rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 0.5, 5]} />
            <meshBasicMaterial color={palette.accents[0]} />
          </mesh>
          <mesh position={[0, 0.1, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.04, 5, 10]} />
            <meshBasicMaterial color={palette.accents[1]} />
          </mesh>
        </group>
      )}
      {fused > 0 ? (
        <group ref={satellites}>
          {Array.from({ length: Math.min(5, fused) }, (_, i) => {
            const angle = (i / Math.min(5, fused)) * Math.PI * 2
            const radius = 0.9 + (i % 2) * 0.3
            const satColor = [palette.accents[0], palette.accents[1], palette.accents[2], palette.rooms[0], palette.rooms[1]][i % 5]!
            return (
              <group
                key={`sat-${i}`}
                position={[Math.cos(angle) * radius, 0.14 + Math.sin(angle * 2) * 0.22, Math.sin(angle) * radius]}
                rotation={[angle * 0.5, angle, 0]}
              >
                {i % 3 === 0 ? (
                  <mesh>
                    <icosahedronGeometry args={[0.28, 0]} />
                    <meshBasicMaterial color={satColor} wireframe />
                  </mesh>
                ) : i % 3 === 1 ? (
                  <mesh>
                    <coneGeometry args={[0.22, 0.46, 5]} />
                    <meshBasicMaterial color={satColor} />
                  </mesh>
                ) : (
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.26, 0.05, 5, 10]} />
                    <meshBasicMaterial color={satColor} />
                  </mesh>
                )}
              </group>
            )
          })}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.98, 0.025, 4, 22]} />
            <meshBasicMaterial color={palette.human} transparent opacity={0.72} />
          </mesh>
          <mesh rotation={[0, Math.PI / 3, Math.PI / 2]}>
            <torusGeometry args={[1.18, 0.02, 4, 22]} />
            <meshBasicMaterial color={palette.accents[2]} transparent opacity={0.55} />
          </mesh>
        </group>
      ) : null}
      {conditionId === 'crisis' ? (
        <mesh position={[0, 0.7, 0]}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshBasicMaterial color={palette.accents[0]} />
        </mesh>
      ) : null}
    </group>
  )
}

function alternateColor(color: string, palette: CreaturePalette): string {
  return palette.accents.find((accent) => accent !== color) ?? palette.accents[0] ?? color
}

function HumanFigure({ palette }: { palette: CreaturePalette }) {
  return (
    <group scale={0.85}>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.16, 7, 7]} />
        <meshBasicMaterial color={palette.human} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[0.42, 0.8, 0.24]} />
        <meshBasicMaterial color={palette.human} wireframe />
      </mesh>
      <mesh position={[-0.15, 0.4, 0]}>
        <boxGeometry args={[0.14, 0.7, 0.14]} />
        <meshBasicMaterial color={palette.human} />
      </mesh>
      <mesh position={[0.15, 0.4, 0]}>
        <boxGeometry args={[0.14, 0.7, 0.14]} />
        <meshBasicMaterial color={palette.human} />
      </mesh>
    </group>
  )
}

function DancerShape({ organismId, color, human }: { organismId: OrganismId; color: string; human: string }) {
  const part = { className: 'part' } as const
  switch (organismId) {
    case 'embryo':
      return (
        <g>
          <circle {...part} r="2.2" cx="0" cy="0" fill={human} opacity="0.9" />
          <circle {...part} r="1.4" cx="-2.6" cy="-1.4" fill={color} opacity="0.85" />
          <circle {...part} r="1.2" cx="2.4" cy="-2" fill={color} opacity="0.8" />
          <circle {...part} r="1.1" cx="2.8" cy="1.8" fill={human} opacity="0.75" />
          <circle {...part} r="1.3" cx="-2" cy="2.4" fill={color} opacity="0.8" />
        </g>
      )
    case 'mycelium':
    case 'physarum':
      return (
        <g stroke={color} strokeWidth="0.45" fill="none">
          <line {...part} x1="0" y1="0" x2="-4" y2="-3" />
          <line {...part} x1="0" y1="0" x2="4" y2="-2.6" />
          <line {...part} x1="0" y1="0" x2="-3" y2="3.4" />
          <line {...part} x1="0" y1="0" x2="3.6" y2="3" />
          <path {...part} d="M-4 -3 L-5.4 -4.6 M4 -2.6 L5.6 -3.6 M-3 3.4 L-4.4 5 M3.6 3 L5 4.4" />
          <circle {...part} r="1" cx="0" cy="0" fill={human} stroke="none" />
        </g>
      )
    case 'coral':
      return (
        <g fill={color}>
          <ellipse {...part} rx="3.6" ry="1.2" cy="3.4" fill={human} opacity="0.7" />
          <circle {...part} r="1.2" cx="-2.2" cy="0.6" />
          <circle {...part} r="1.5" cx="-0.4" cy="-0.6" fill={human} />
          <circle {...part} r="1.1" cx="2" cy="0.8" />
          <circle {...part} r="0.9" cx="3" cy="-1.8" />
        </g>
      )
    case 'jellyfish':
      return (
        <g>
          <path {...part} d="M-3 0 Q0 -4 3 0 Z" fill={human} opacity="0.9" />
          <path {...part} d="M-2.2 0 Q-2.8 2.4 -1.8 4.4 M-0.6 0 Q-0.2 2.6 -1 5 M1 0 Q1.2 2.4 0.4 4.6 M2.2 0 Q2.8 2.2 2 4" stroke={color} strokeWidth="0.4" fill="none" />
        </g>
      )
    case 'flock':
      return (
        <g fill={human}>
          <polygon {...part} points="0,-3 1.2,-0.6 -1.2,-0.6" />
          <polygon {...part} points="-4,0 -2.8,2.2 -5,2.2" fill={color} />
          <polygon {...part} points="4,-1 5.2,1.2 3,1.2" fill={color} />
          <polygon {...part} points="0,1.4 1.2,3.8 -1.2,3.8" />
        </g>
      )
    case 'river':
      return (
        <g stroke={color} strokeWidth="0.7" fill="none">
          <path {...part} d="M-5 -2 C-2 -4 2 0 5 -2" stroke={human} />
          <path {...part} d="M-5 0.8 C-2 -1.2 2 2.8 5 0.8" />
          <path {...part} d="M-5 3.6 C-2 1.6 2 5.4 5 3.4" />
        </g>
      )
    case 'lichen':
      return (
        <g>
          <ellipse {...part} rx="2.4" ry="1.5" cx="-1.6" cy="-0.8" fill={color} opacity="0.85" />
          <ellipse {...part} rx="1.8" ry="2.1" cx="1.8" cy="0.6" fill={human} opacity="0.75" />
          <ellipse {...part} rx="1.3" ry="0.9" cx="0" cy="3" fill={color} opacity="0.7" />
          <ellipse {...part} rx="1" ry="1.4" cx="-3.6" cy="2.2" fill={human} opacity="0.6" />
        </g>
      )
    default:
      return (
        <g>
          <g {...part}>
            <rect x="-3.4" y="-1.4" width="5.4" height="2.6" rx="1.3" fill={human} opacity="0.9" />
            <path d="M-3.4 0 Q-5.4 -1.4 -5.8 -0.2 M-3.4 0 Q-5 1.4 -5.8 0.8" stroke={color} strokeWidth="0.4" fill="none" />
          </g>
          <g {...part}>
            <rect x="0.8" y="1.4" width="4.4" height="2.2" rx="1.1" fill={color} opacity="0.85" />
            <path d="M5.2 2.5 Q6.8 1.2 7.4 2.2" stroke={human} strokeWidth="0.4" fill="none" />
          </g>
        </g>
      )
  }
}

const HABITAT_PRESETS: Record<HabitatPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  inhabit: { position: [1.4, 1.8, 3.4], target: [0, 1.2, 0] },
  outside: { position: [9, 7, 11], target: [0, 1, 0] },
  inside: { position: [0.2, 1.7, 2.2], target: [0, 1.1, 0] },
  focus: { position: [2.7, 1.5, -2.4], target: [0, 1, 0] },
}

const STREET_PRESETS: Record<StreetPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  inhabit: { position: [0.3, 1.55, 3.2], target: [0, 1.4, -3] },
  human: { position: [0.0, 1.6, 5.4], target: [0, 1.1, 0] },
  orbit: { position: [10, 9, 13], target: [0, 0, 0] },
  traffic: { position: [2.4, 1.2, 2.6], target: [0, 1, 0] },
}

function normalizeModel(object: THREE.Object3D): void {
  const box = new THREE.Box3().setFromObject(object)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const maxDimension = Math.max(size.x, size.y, size.z, 0.001)
  const factor = 2.3 / maxDimension
  object.scale.multiplyScalar(factor)
  object.position.copy(center.multiplyScalar(-factor))
}

function BimPrimitiveMesh({
  primitive,
  palette,
  index,
}: {
  primitive: BimPrimitive
  palette: CreaturePalette
  index: number
}) {
  const color =
    primitive.tone === 'human'
      ? palette.human
      : primitive.tone === 'accent'
        ? palette.accents[index % palette.accents.length]
        : palette.rooms[index % palette.rooms.length]
  const wireframe = primitive.wireframe ?? false
  const [sx, sy, sz] = primitive.scale ?? [1, 1, 1]
  const scale: [number, number, number] = [sx, sy, sz]
  const material = <meshBasicMaterial color={color} wireframe={wireframe} transparent opacity={0.88} />
  if (primitive.shape === 'box') {
    return (
      <mesh position={primitive.position} rotation={primitive.rotation} scale={scale}>
        <boxGeometry args={[1, 1, 1]} />
        {material}
      </mesh>
    )
  }
  if (primitive.shape === 'cylinder') {
    return (
      <mesh position={primitive.position} rotation={primitive.rotation} scale={scale}>
        <cylinderGeometry args={[1, 1, 1, 10]} />
        {material}
      </mesh>
    )
  }
  if (primitive.shape === 'cone') {
    return (
      <mesh position={primitive.position} rotation={primitive.rotation} scale={scale}>
        <coneGeometry args={[1, 1, 8]} />
        {material}
      </mesh>
    )
  }
  if (primitive.shape === 'torus') {
    return (
      <mesh position={primitive.position} rotation={primitive.rotation} scale={scale}>
        <torusGeometry args={[1, 0.1, 8, 28]} />
        {material}
      </mesh>
    )
  }
  if (primitive.shape === 'sphere') {
    return (
      <mesh position={primitive.position} rotation={primitive.rotation} scale={scale}>
        <sphereGeometry args={[1, 10, 8]} />
        {material}
      </mesh>
    )
  }
  return (
    <mesh position={primitive.position} rotation={primitive.rotation} scale={scale}>
      <icosahedronGeometry args={[1, 0]} />
      {material}
    </mesh>
  )
}

function SpecimenDisplay({
  specimenId,
  uploadedModel,
  palette,
  pulse,
  position,
  scale,
}: {
  specimenId: BimSpecimenId | null
  uploadedModel: UploadedModel | null
  palette: CreaturePalette
  pulse: React.MutableRefObject<number>
  position: [number, number, number]
  scale: number
}) {
  const group = useRef<THREE.Group>(null)
  const [model, setModel] = useState<THREE.Object3D | null>(null)
  const specimen = bimSpecimenById(specimenId)

  useEffect(() => {
    let cancelled = false
    setModel(null)
    if (!uploadedModel) return () => { cancelled = true }
    const load = async (): Promise<void> => {
      try {
        if (uploadedModel.format === 'obj') {
          const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js')
          const parsed = new OBJLoader().parse(uploadedModel.data as string)
          normalizeModel(parsed)
          if (!cancelled) setModel(parsed)
        } else {
          const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
          const loader = new GLTFLoader()
          await new Promise<void>((resolve, reject) => {
            loader.parse(
              uploadedModel.data as ArrayBuffer | string,
              '',
              (gltf) => {
                normalizeModel(gltf.scene)
                if (!cancelled) setModel(gltf.scene)
                resolve()
              },
              (error) => reject(error),
            )
          })
        }
      } catch {
        if (!cancelled) setModel(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [uploadedModel])

  useFrame((state, delta) => {
    if (!group.current) return
    const beat = Math.pow((Math.sin(pulse.current * Math.PI * 2) + 1) / 2, 3)
    group.current.rotation.y += delta * (0.38 + beat * 0.55)
    group.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.8) * 0.1
    group.current.scale.setScalar(scale * (1 + beat * 0.05))
  })

  if (!specimen && !uploadedModel) return null
  return (
    <group ref={group} position={position}>
      {model ? <primitive object={model} /> : null}
      {specimen && !model
        ? specimen.primitives.map((primitive, index) => (
            <BimPrimitiveMesh key={`${specimen.id}-${index}`} primitive={primitive} palette={palette} index={index} />
          ))
        : null}
      {uploadedModel && !model ? (
        <mesh>
          <icosahedronGeometry args={[0.45, 1]} />
          <meshBasicMaterial color={palette.accents[0]} wireframe />
        </mesh>
      ) : null}
    </group>
  )
}

function RoomInterior({
  zone,
  palette,
  pulse,
}: {
  zone: HumanFunctionZone
  palette: CreaturePalette
  pulse: React.MutableRefObject<number>
}) {
  const group = useRef<THREE.Group>(null)
  const zoneIndex = HUMAN_FUNCTION_ZONES.findIndex((item) => item.id === zone)
  const [x, z] = ROOM_POS[zone]
  const motes = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = (i / 34) * Math.PI * 2 + (i % 5) * 0.4
        const r = 0.55 + ((i * 7) % 11) * 0.14
        return {
          angle: a,
          radius: r,
          height: -0.35 + ((i * 5) % 9) * 0.16,
          size: 0.025 + (i % 4) * 0.012,
          phase: i * 0.7,
        }
      }),
    [],
  )
  useFrame((state, delta) => {
    if (!group.current) return
    const beat = (Math.sin(pulse.current * Math.PI * 2) + 1) / 2
    group.current.rotation.y += delta * (0.2 + beat * 0.5)
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.2
    group.current.children.forEach((child, index) => {
      if (index > 3) child.position.y += Math.sin(state.clock.elapsedTime * 0.9 + index) * delta * 0.08
    })
  })
  return (
    <group position={[x, 0.72, z]}>
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[2.2, 20, 14]} />
          <meshBasicMaterial color={palette.rooms[Math.max(0, zoneIndex) % palette.rooms.length]} wireframe transparent opacity={0.2} />
        </mesh>
        {[0.85, 1.3, 1.75].map((radius, i) => (
          <mesh key={radius} rotation={[i * 0.7, i * 0.5, i * 0.4]}>
            <torusGeometry args={[radius, 0.022, 5, 40]} />
            <meshBasicMaterial color={palette.accents[i % palette.accents.length]} transparent opacity={0.55} />
          </mesh>
        ))}
        {motes.map((mote, i) => (
          <mesh
            key={i}
            position={[
              Math.cos(mote.angle + mote.phase) * mote.radius,
              mote.height,
              Math.sin(mote.angle + mote.phase) * mote.radius,
            ]}
          >
            <sphereGeometry args={[mote.size, 6, 5]} />
            <meshBasicMaterial color={i % 2 === 0 ? palette.accents[i % palette.accents.length] : palette.human} transparent opacity={0.75} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function VertigoRig({
  zone,
  vertigo,
  control,
}: {
  zone: HumanFunctionZone
  vertigo: number
  control: React.MutableRefObject<VertigoControl>
}) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera
  const [rx, rz] = ROOM_POS[zone]
  const center = useMemo(() => new THREE.Vector3(rx, 0.72, rz), [rx, rz])
  const start = useRef<{ position: THREE.Vector3; quaternion: THREE.Quaternion; fov: number; time: number } | null>(null)
  const targetPos = useMemo(() => new THREE.Vector3(), [])
  const targetQuat = useMemo(() => new THREE.Quaternion(), [])
  const rollQuat = useMemo(() => new THREE.Quaternion(), [])
  const lookMatrix = useMemo(() => new THREE.Matrix4(), [])
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const zAxis = useMemo(() => new THREE.Vector3(0, 0, 1), [])

  useFrame((state, delta) => {
    if (!start.current) {
      start.current = {
        position: camera.position.clone(),
        quaternion: camera.quaternion.clone(),
        fov: camera.fov,
        time: state.clock.elapsedTime,
      }
    }
    const c = control.current
    const smooth = Math.min(1, delta * 5)
    c.yaw += (c.targetYaw - c.yaw) * smooth
    c.pitch += (c.targetPitch - c.pitch) * smooth
    c.roll += (c.targetRoll - c.roll) * Math.min(1, delta * 4)
    const elapsed = state.clock.elapsedTime - start.current.time
    const progress = Math.min(1, elapsed / 1.6)
    const ease = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
    const time = state.clock.elapsedTime
    const autoSpin = (0.22 + vertigo * 0.75) * (c.dragging ? 1.5 : 1)
    const angle = c.targetYaw + time * autoSpin
    const radius = Math.max(0.45, 1.05 + (c.zoom - 1) * 0.85)
    const height = Math.max(
      0.16,
      0.72 + Math.sin(time * 0.9) * 0.3 * (0.3 + vertigo) + c.pitch * 0.5 + Math.sin(time * 2.1) * 0.04 * vertigo,
    )
    targetPos.set(center.x + Math.cos(angle) * radius, height, center.z + Math.sin(angle) * radius)
    lookMatrix.lookAt(targetPos, center, up)
    targetQuat.setFromRotationMatrix(lookMatrix)
    const spiral = progress < 1 ? Math.sin(progress * Math.PI * 2) * 1.05 * (1 - progress * 0.35) : 0
    const roll = c.roll + Math.sin(time * 1.17) * (0.16 + vertigo * 0.42) + spiral
    rollQuat.setFromAxisAngle(zAxis, roll)
    targetQuat.multiply(rollQuat)
    const insideFov = 88 + vertigo * 16 + Math.sin(time * 0.7) * 3 * vertigo
    if (progress < 1 && start.current) {
      camera.position.lerpVectors(start.current.position, targetPos, ease)
      camera.quaternion.slerpQuaternions(start.current.quaternion, targetQuat, ease)
      camera.fov = THREE.MathUtils.lerp(start.current.fov, insideFov, ease)
    } else {
      camera.position.lerp(targetPos, Math.min(1, delta * 6))
      camera.quaternion.slerp(targetQuat, Math.min(1, delta * 6))
      camera.fov += (insideFov - camera.fov) * Math.min(1, delta * 4)
    }
    camera.updateProjectionMatrix()
  })
  return null
}

function CameraRig({
  target,
  cancel,
  presetKey,
}: {
  target: { position: [number, number, number]; target: [number, number, number] }
  cancel: React.MutableRefObject<boolean>
  presetKey: string
}) {
  const camera = useThree((state) => state.camera)
  const controls = useThree((state) => state.controls) as
    | { target: THREE.Vector3; update: () => void }
    | null
  const goalPosition = useMemo(() => new THREE.Vector3(...target.position), [target])
  const goalTarget = useMemo(() => new THREE.Vector3(...target.target), [target])
  const flying = useRef(true)
  const lastWrite = useRef(0)

  useEffect(() => {
    flying.current = true
  }, [presetKey])

  useFrame((state, delta) => {
    if (state.clock.elapsedTime - lastWrite.current > 0.4) {
      lastWrite.current = state.clock.elapsedTime
      document.documentElement.dataset.hsp3dCam = `${camera.position.x.toFixed(2)},${camera.position.y.toFixed(2)},${camera.position.z.toFixed(2)}`
    }
    if (!flying.current || cancel.current) return
    const alpha = 1 - Math.exp(-delta / 0.35)
    camera.position.lerp(goalPosition, alpha)
    const perspective = camera as THREE.PerspectiveCamera
    if (typeof perspective.fov === 'number' && Math.abs(perspective.fov - 68) > 0.01) {
      perspective.fov += (68 - perspective.fov) * alpha
      perspective.updateProjectionMatrix()
    }
    if (controls) {
      controls.target.lerp(goalTarget, alpha)
      controls.update()
      if (camera.position.distanceTo(goalPosition) < 0.08 && controls.target.distanceTo(goalTarget) < 0.08) flying.current = false
    } else if (camera.position.distanceTo(goalPosition) < 0.08) {
      flying.current = false
    }
  })
  return null
}

function pointInPolygon(x: number, y: number, points: Array<[number, number]>): boolean {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!
    const [xj, yj] = points[j]!
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-6) + xi) inside = !inside
  }
  return inside
}

function nearPolyline(x: number, y: number, points: Array<[number, number]>, threshold: number): boolean {
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1]!
    const [x2, y2] = points[i]!
    const dx = x2 - x1
    const dy = y2 - y1
    const len2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2))
    const cx = x1 + t * dx
    const cy = y1 + t * dy
    if (Math.hypot(x - cx, y - cy) <= threshold) return true
  }
  return false
}

function hitsPatches(
  px: number,
  py: number,
  patches: Array<{ points: Array<[number, number]>; closed: boolean }>,
): boolean {
  for (const patch of patches) {
    if (patch.closed) {
      if (pointInPolygon(px, py, patch.points)) return true
      if (nearPolyline(px, py, patch.points, 1.6)) return true
    } else if (nearPolyline(px, py, patch.points, 1.8)) {
      return true
    }
  }
  return false
}
