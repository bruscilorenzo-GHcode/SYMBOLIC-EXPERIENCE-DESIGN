import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type {
  ConditionId,
  CreatureMapping,
  CreatureParameters,
  GardenId,
  HabitatCorrelation,
  HabitatImpact,
  HumanFunctionZone,
  LayoutId,
  LivingFunctionId,
  OrganismId,
} from '@aura-spec/creature'
import { GARDEN_REFERENCES, HABITAT_LAYOUTS, HUMAN_FUNCTION_ZONES } from '@aura-spec/creature'
import './creature.css'

type Preset = 'outside' | 'inside' | 'focus'

interface SpaceProps {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  impact: HabitatImpact
  parameters: CreatureParameters
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  organismId: OrganismId
  layoutId: LayoutId
  gardenId: GardenId
  playing: boolean
  lang: 'it' | 'en'
}

const PALETTE = {
  floor: '#241a3d',
  platform: '#2f2450',
  rooms: ['#ff2d95', '#18e0ff', '#ffe14d', '#39ff88'] as const,
  garden: ['#39ff88', '#25c46a', '#7cff4d'] as const,
  roof: '#a64dff',
  windows: '#7dfcff',
  core: '#ff7a18',
  filament: '#ff6ad5',
  shard: '#b26bff',
}

const ZONES = HUMAN_FUNCTION_ZONES
const ROOM_POS: Record<HumanFunctionZone, [number, number]> = {
  nourishment: [-1.7, -1.7],
  rest: [1.7, -1.7],
  care: [-1.7, 1.7],
  social: [1.7, 1.7],
}

export function HabitatSpaceOverlay({ onClose, ...space }: SpaceProps & { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.classList.add('cr-space-open')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('cr-space-open')
    }
  }, [onClose])

  return (
    <div className="cr-space-overlay" role="dialog" aria-modal="true" aria-label="Habitat 3D">
      <HabitatSpace3D {...space} />
      <button type="button" className="cr-space-close" onClick={onClose}>
        ✕
      </button>
    </div>
  )
}

export function HabitatSpace3D({ mapping, correlation, impact, functionId, conditionId, layoutId, gardenId, playing, lang }: SpaceProps) {
  const [preset, setPreset] = useState<Preset>('outside')
  const cancelRig = useRef(false)
  const changePreset = (next: Preset): void => {
    cancelRig.current = false
    setPreset(next)
  }
  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const layout = HABITAT_LAYOUTS.find((item) => item.id === layoutId) ?? HABITAT_LAYOUTS[0]!
  const garden = GARDEN_REFERENCES.find((item) => item.id === gardenId) ?? GARDEN_REFERENCES[0]!
  const mobility = mapping.sound.stab > 0.45

  return (
    <div className="hsp3d">
      <Canvas
        dpr={0.6}
        gl={{ antialias: false }}
        camera={{ position: [9, 7, 11], fov: 68 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NoToneMapping
        }}
      >
        <color attach="background" args={['#120a2a']} />
        <fog attach="fog" args={['#120a2a', 16, 38]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[6, 12, 4]} intensity={1.1} color="#ffe6b8" />
        <pointLight position={[0, 4, 0]} intensity={1.6} color={playing ? PALETTE.core : '#7dfcff'} />
        <Space
          mapping={mapping}
          correlation={correlation}
          impact={impact}
          functionId={functionId}
          conditionId={conditionId}
          gardenId={gardenId}
        />
        <OrbitControls
          makeDefault
          enablePan
          enableDamping={false}
          minDistance={1.2}
          maxDistance={30}
          maxPolarAngle={Math.PI / 2.02}
          onStart={() => {
            cancelRig.current = true
          }}
        />
        <CameraRig preset={preset} cancel={cancelRig} />
      </Canvas>

      <div className="hsp3d-hud">
        <p className="hsp3d-title">HABITAT 3D // {layout.label.en.toUpperCase()}</p>
        <p className="hsp3d-sub">
          {garden.label.en} · {functionId.toUpperCase()} {conditionId ? `· ${conditionId.toUpperCase()}` : ''} {mobility ? '· MOBILITY' : '· DOMESTIC'}
        </p>
        <ul className="hsp3d-bars">
          {HUMAN_FUNCTION_ZONES.map((zone, index) => (
            <li key={zone.id}>
              <span>{zone.label.en}</span>
              <i><b style={{ width: `${Math.round(impact.zones[zone.id] * 100)}%`, background: PALETTE.rooms[index] }} /></i>
              <em>{Math.round(impact.zones[zone.id] * 100)}</em>
            </li>
          ))}
        </ul>
        <p className="hsp3d-small">
          {t('cluster', 'clusters')} {mapping.sound.clusterRate.toFixed(1)}/s · stab {Math.round(mapping.sound.stab * 100)}% · {mapping.sound.tempoBpm} BPM
        </p>
      </div>

      <div className="hsp3d-presets" role="group" aria-label={t('Viste', 'Views')}>
        {(['outside', 'inside', 'focus'] as const).map((id) => (
          <button key={id} type="button" className={preset === id ? 'is-active' : ''} onClick={() => changePreset(id)}>
            {id === 'outside' ? t('Esterno', 'Outside') : id === 'inside' ? t('Dentro', 'Inside') : t('Focus', 'Focus')}
          </button>
        ))}
      </div>

      <p className="hsp3d-hint">
        {t('Trascina per esplorare · rotella/pinch per zoom · il punto di vista resta dove lo lasci · ESC per chiudere', 'Drag to explore · wheel/pinch to zoom · the view stays where you leave it · ESC to close')}
      </p>
      <div className="hsp3d-scan" aria-hidden="true" />
    </div>
  )
}

function Space({
  mapping,
  correlation,
  impact,
  functionId,
  conditionId,
  gardenId,
}: {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  impact: HabitatImpact
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  gardenId: GardenId
}) {
  const house = useRef<THREE.Group>(null)
  const shake = useRef(0)
  const bpm = mapping.sound.tempoBpm
  const pulse = useRef(0)

  useFrame((state, delta) => {
    pulse.current += delta * (bpm / 60)
    const p = (Math.sin(pulse.current * Math.PI * 2) + 1) / 2
    if (house.current) {
      const condScale = conditionId === 'overwhelming' ? 1.05 : conditionId === 'crisis' ? 0.985 : 1
      const target = condScale + p * 0.006
      house.current.scale.lerp(new THREE.Vector3(target, target, target), 0.06)
      // A very small lateral sway in crisis only: never a real shake.
      if (conditionId === 'crisis') {
        shake.current += delta
        house.current.position.x = Math.sin(shake.current * 14) * 0.01
      } else {
        house.current.position.x *= 0.92
      }
    }
  })

  return (
    <group ref={house}>
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[7, 0.2, 7]} />
        <meshBasicMaterial color={PALETTE.floor} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[6.2, 0.18, 6.2]} />
        <meshBasicMaterial color={PALETTE.platform} />
      </mesh>
      {[-2.4, 2.4].map((x) =>
        [-2.4, 2.4].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, -0.55, z]}>
            <cylinderGeometry args={[0.12, 0.12, 1.1, 6]} />
            <meshBasicMaterial color="#7dfcff" />
          </mesh>
        )),
      )}

      {ZONES.map((zone, index) => (
        <Room
          key={zone.id}
          zone={zone}
          index={index}
          vitality={impact.zones[zone.id]}
          pulse={pulse}
          active={zone.functionId === functionId}
          conditionId={conditionId}
        />
      ))}

      <Garden gardenId={gardenId} correlation={correlation.gardens[gardenId]} />
      <CreatureCore mapping={mapping} impact={impact} functionId={functionId} conditionId={conditionId} pulse={pulse} />
      <Modulor />

      {conditionId === 'disruption'
        ? Array.from({ length: 7 }, (_, i) => (
            <mesh
              key={i}
              position={[Math.cos(i * 2.1) * 4.2, 2.2 + Math.sin(i) * 1.2, Math.sin(i * 1.7) * 4.2]}
              rotation={[i, i * 0.7, 0]}
            >
              <tetrahedronGeometry args={[0.22, 0]} />
              <meshBasicMaterial color={PALETTE.shard} wireframe />
            </mesh>
          ))
        : null}
    </group>
  )
}

function Room({
  zone,
  index,
  vitality,
  pulse,
  active,
  conditionId,
}: {
  zone: { id: HumanFunctionZone; label: { it: string; en: string }; functionId: LivingFunctionId }
  index: number
  vitality: number
  pulse: React.MutableRefObject<number>
  active: boolean
  conditionId: ConditionId | null
}) {
  const group = useRef<THREE.Group>(null)
  const [x, z] = ROOM_POS[zone.id]
  const color = PALETTE.rooms[index] ?? '#ff2d95'
  const base = 1.1
  useFrame((_, delta) => {
    if (!group.current) return
    const breath = (Math.sin(pulse.current * Math.PI * 2 + index) + 1) / 2
    const target = base + vitality * 1.8 + breath * 0.06
    group.current.scale.y = THREE.MathUtils.lerp(group.current.scale.y, target, 1 - Math.exp(-delta * 4))
  })
  return (
    <group position={[x, 0.1, z]} rotation={[0, Math.PI / 4, 0]}>
      <group ref={group}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[2.3, 1, 2.3]} />
          <meshBasicMaterial color={color} transparent opacity={active ? 0.95 : 0.6} />
        </mesh>
        <mesh position={[0, 0.5, 0]} scale={1.005}>
          <boxGeometry args={[2.3, 1, 2.3]} />
          <meshBasicMaterial color={active ? '#ffffff' : '#120a2a'} wireframe />
        </mesh>
        {/* ribbon window */}
        <mesh position={[0, 0.62, 1.16]}>
          <boxGeometry args={[1.8, 0.16, 0.03]} />
          <meshBasicMaterial color={PALETTE.windows} />
        </mesh>
        {conditionId === 'crisis' && active ? (
          <mesh position={[0, 0.5, 0]} scale={1.02}>
            <boxGeometry args={[2.3, 1, 2.3]} />
            <meshBasicMaterial color="#ff2d95" wireframe transparent opacity={0.6} />
          </mesh>
        ) : null}
      </group>
    </group>
  )
}

function Garden({ gardenId, correlation }: { gardenId: GardenId; correlation: number }) {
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
              <meshBasicMaterial color="#a86b3c" />
            </mesh>
            <mesh position={[0, 0.6 + size * 0.4, 0]}>
              <coneGeometry args={[size * 0.45, size, gardenId === 'planetaire' ? 4 : 6]} />
              <meshBasicMaterial color={PALETTE.garden[i % PALETTE.garden.length]} wireframe={gardenId === 'tiers'} />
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
}: {
  mapping: CreatureMapping
  impact: HabitatImpact
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  pulse: React.MutableRefObject<number>
}) {
  const core = useRef<THREE.Mesh>(null)
  const lines = useRef<THREE.LineSegments>(null)
  const geometry = useMemo(() => new THREE.BufferGeometry(), [])
  const positions = useMemo(() => new Float32Array(28 * 2 * 3), [])
  const color = conditionId === 'crisis' ? '#ff2d95' : conditionId === 'disruption' ? PALETTE.shard : PALETTE.core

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
      const zone = ZONES[i % 4]!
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
        <lineBasicMaterial color={PALETTE.filament} transparent opacity={0.7} />
      </lineSegments>
    </group>
  )
}

function Modulor() {
  return (
    <group position={[3.4, 0.1, 3.4]} scale={0.55}>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.14, 6, 6]} />
        <meshBasicMaterial color="#ffe14d" />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.42, 0.7, 0.24]} />
        <meshBasicMaterial color="#ffe14d" wireframe />
      </mesh>
      <mesh position={[-0.2, 0.55, 0]}>
        <boxGeometry args={[0.16, 0.7, 0.16]} />
        <meshBasicMaterial color="#ffe14d" />
      </mesh>
      <mesh position={[0.2, 0.55, 0]}>
        <boxGeometry args={[0.16, 0.7, 0.16]} />
        <meshBasicMaterial color="#ffe14d" />
      </mesh>
    </group>
  )
}

const PRESETS: Record<Preset, { position: [number, number, number]; target: [number, number, number] }> = {
  outside: { position: [9, 7, 11], target: [0, 1, 0] },
  inside: { position: [0.2, 1.7, 2.2], target: [0, 1.1, 0] },
  focus: { position: [2.7, 1.5, -2.4], target: [0, 1, 0] },
}

function CameraRig({ preset, cancel }: { preset: Preset; cancel: React.MutableRefObject<boolean> }) {
  const camera = useThree((state) => state.camera)
  const controls = useThree((state) => state.controls) as
    | { target: THREE.Vector3; update: () => void }
    | null
  const goalPosition = useMemo(() => new THREE.Vector3(...PRESETS[preset].position), [preset])
  const goalTarget = useMemo(() => new THREE.Vector3(...PRESETS[preset].target), [preset])
  const flying = useRef(true)
  const lastWrite = useRef(0)

  // A preset flies into place once; after that the camera belongs to the user.
  useEffect(() => {
    flying.current = true
  }, [preset])

  useFrame((state, delta) => {
    if (state.clock.elapsedTime - lastWrite.current > 0.4) {
      lastWrite.current = state.clock.elapsedTime
      document.documentElement.dataset.hsp3dCam = `${camera.position.x.toFixed(2)},${camera.position.y.toFixed(2)},${camera.position.z.toFixed(2)}`
    }
    if (!flying.current || cancel.current) return
    const alpha = 1 - Math.exp(-delta / 0.35)
    camera.position.lerp(goalPosition, alpha)
    if (controls) {
      controls.target.lerp(goalTarget, alpha)
      controls.update()
      if (camera.position.distanceTo(goalPosition) < 0.08 && controls.target.distanceTo(goalTarget) < 0.08) {
        flying.current = false
      }
    } else if (camera.position.distanceTo(goalPosition) < 0.08) {
      flying.current = false
    }
  })
  return null
}
