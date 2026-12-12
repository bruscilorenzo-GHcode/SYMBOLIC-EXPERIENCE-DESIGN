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
  HABITAT_INTERIORS,
  HABITAT_LAYOUTS,
  HUMAN_FUNCTION_ZONES,
  STREET_CONTEXT,
  creatureComplexity,
  creaturePalette,
  streetProfile,
} from '@aura-spec/creature'
import './creature.css'

type HabitatPreset = 'outside' | 'inside' | 'focus'
type StreetPreset = 'human' | 'orbit' | 'traffic'
type Variant = 'habitat' | 'street'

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
  const [habitatPreset, setHabitatPreset] = useState<HabitatPreset>('outside')
  const [streetPreset, setStreetPreset] = useState<StreetPreset>('human')
  const cancelRig = useRef(false)
  const palette = useMemo(() => creaturePalette(space.parameters, space.mapping, space.functionId), [space.parameters, space.mapping, space.functionId])
  const complexity = useMemo(() => creatureComplexity(space.parameters, space.mapping), [space.parameters, space.mapping])
  const profile = useMemo(() => streetProfile(space.mapping, space.mobility), [space.mapping, space.mobility])
  const t = (it: string, en: string): string => (space.lang === 'it' ? it : en)
  const layout = HABITAT_LAYOUTS.find((item) => item.id === space.layoutId) ?? HABITAT_LAYOUTS[0]!
  const garden = GARDEN_REFERENCES.find((item) => item.id === space.gardenId) ?? GARDEN_REFERENCES[0]!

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

  const switchVariant = (next: Variant): void => {
    cancelRig.current = false
    setVariant(next)
  }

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
      <div className="hsp3d">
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
              functionId={space.functionId}
              conditionId={space.conditionId}
              gardenId={space.gardenId}
              palette={palette}
              complexity={complexity}
            />
          ) : (
            <StreetScene
              mapping={space.mapping}
              mobility={space.mobility}
              profile={profile}
              palette={palette}
              complexity={complexity}
              conditionId={space.conditionId}
            />
          )}
          <OrbitControls
            makeDefault
            enablePan
            enableDamping={false}
            minDistance={variant === 'street' ? 1.5 : 1.2}
            maxDistance={variant === 'street' ? 32 : 30}
            maxPolarAngle={Math.PI / 2.02}
            onStart={() => {
              cancelRig.current = true
            }}
          />
          <CameraRig
            target={
              variant === 'habitat'
                ? HABITAT_PRESETS[habitatPreset]
                : STREET_PRESETS[streetPreset]
            }
            cancel={cancelRig}
            presetKey={variant === 'habitat' ? habitatPreset : streetPreset}
          />
        </Canvas>

        <div className="hsp3d-hud">
          {variant === 'habitat' ? (
            <>
              <p className="hsp3d-title">HABITAT 3D // {layout.label.en.toUpperCase()}</p>
              <p className="hsp3d-sub">
                {garden.label.en} · {space.functionId.toUpperCase()} {space.conditionId ? `· ${space.conditionId.toUpperCase()}` : ''}
              </p>
              <ul className="hsp3d-bars">
                {HUMAN_FUNCTION_ZONES.map((zone, index) => (
                  <li key={zone.id}>
                    <span>{HABITAT_INTERIORS[zone.id].name.en}</span>
                    <i><b style={{ width: `${Math.round(space.impact.zones[zone.id] * 100)}%`, background: palette.rooms[index] }} /></i>
                    <em>{Math.round(space.impact.zones[zone.id] * 100)}</em>
                  </li>
                ))}
              </ul>
              <p className="hsp3d-small">
                {t('complessità', 'complexity')} {Math.round(complexity * 100)}% · {space.mapping.sound.tempoBpm} BPM
              </p>
            </>
          ) : (
            <>
              <p className="hsp3d-title">MG ROAD // {STREET_CONTEXT.city.en.toUpperCase()}</p>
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
            </>
          )}
        </div>

        <div className="hsp3d-variant" role="group" aria-label={t('Vista', 'View')}>
          <button type="button" className={variant === 'habitat' ? 'is-active' : ''} onClick={() => switchVariant('habitat')}>
            {t('Habitat', 'Habitat')}
          </button>
          <button type="button" className={variant === 'street' ? 'is-active' : ''} onClick={() => switchVariant('street')}>
            {t('Strada MG Road', 'MG Road street')}
          </button>
        </div>

        <div className="hsp3d-presets" role="group" aria-label={t('Viste', 'Views')}>
          {variant === 'habitat'
            ? (['outside', 'inside', 'focus'] as const).map((id) => (
                <button key={id} type="button" className={habitatPreset === id ? 'is-active' : ''} onClick={() => changeHabitatPreset(id)}>
                  {id === 'outside' ? t('Esterno', 'Outside') : id === 'inside' ? t('Dentro', 'Inside') : t('Focus', 'Focus')}
                </button>
              ))
            : (['human', 'orbit', 'traffic'] as const).map((id) => (
                <button key={id} type="button" className={streetPreset === id ? 'is-active' : ''} onClick={() => changeStreetPreset(id)}>
                  {id === 'human' ? t('Umano', 'Human') : id === 'orbit' ? t('Mappa', 'Map') : t('Traffico', 'Traffic')}
                </button>
              ))}
        </div>

        <p className="hsp3d-hint">
          {t(
            'Trascina per esplorare · il punto di vista resta dove lo lasci · colori e frenesia seguono la creatura · ESC per chiudere',
            'Drag to explore · the view stays where you leave it · colours and hecticness follow the creature · ESC to close',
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
  functionId,
  conditionId,
  gardenId,
  palette,
  complexity,
}: {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  impact: HabitatImpact
  functionId: LivingFunctionId
  conditionId: ConditionId | null
  gardenId: GardenId
  palette: CreaturePalette
  complexity: number
}) {
  const house = useRef<THREE.Group>(null)
  const shake = useRef(0)
  const pulse = useRef(0)
  const bpm = mapping.sound.tempoBpm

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

  return (
    <group ref={house}>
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
        <Room
          key={zone.id}
          zone={zone}
          index={index}
          vitality={impact.zones[zone.id]}
          pulse={pulse}
          active={zone.functionId === functionId}
          conditionId={conditionId}
          palette={palette}
          complexity={complexity}
        />
      ))}

      <Garden gardenId={gardenId} correlation={correlation.gardens[gardenId]} palette={palette} />
      <CreatureCore mapping={mapping} impact={impact} functionId={functionId} conditionId={conditionId} pulse={pulse} palette={palette} />
      <Modulor palette={palette} />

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

function Room({
  zone,
  index,
  vitality,
  pulse,
  active,
  conditionId,
  palette,
  complexity,
}: {
  zone: { id: HumanFunctionZone; label: { it: string; en: string }; functionId: LivingFunctionId }
  index: number
  vitality: number
  pulse: React.MutableRefObject<number>
  active: boolean
  conditionId: ConditionId | null
  palette: CreaturePalette
  complexity: number
}) {
  const group = useRef<THREE.Group>(null)
  const [x, z] = ROOM_POS[zone.id]
  const color = palette.rooms[(index + ROOM_HUE_OFFSET) % palette.rooms.length]!
  const interior = HABITAT_INTERIORS[zone.id]
  const wallH = 0.85
  const wall = 0.05

  useFrame(() => {
    if (!group.current) return
    const breath = (Math.sin(pulse.current * Math.PI * 2 + index) + 1) / 2
    const bob = Math.sin(pulse.current * Math.PI * 2 * (0.5 + complexity) + index) * 0.015 * complexity
    group.current.position.y = 0.1 + bob
    group.current.scale.y = 1 + breath * 0.02 + vitality * 0.03
  })

  return (
    <group ref={group} position={[x, 0.1, z]} rotation={[0, Math.PI / 4, 0]}>
      {/* floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.3, 2.3]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.5 : 0.28} />
      </mesh>
      {/* low walls, open top */}
      {[
        [0, wallH / 2, -1.15, 2.3, wallH, wall],
        [0, wallH / 2, 1.15, 2.3, wallH, wall],
        [-1.15, wallH / 2, 0, wall, wallH, 2.3],
        [1.15, wallH / 2, 0, wall, wallH, 2.3],
      ].map(([wx, wy, wz, sx, sy, sz], i) => (
        <mesh key={i} position={[wx as number, wy as number, wz as number]}>
          <boxGeometry args={[sx as number, sy as number, sz as number]} />
          <meshBasicMaterial color={active ? palette.accents[0] : color} />
        </mesh>
      ))}
      {/* ribbon window on the outer wall */}
      <mesh position={[0, 0.55, 1.16]}>
        <boxGeometry args={[1.7, 0.14, 0.03]} />
        <meshBasicMaterial color={palette.accents[1]} />
      </mesh>
      <Furniture zone={zone.id} palette={palette} complexity={complexity} active={active} />
      {conditionId === 'crisis' && active ? (
        <mesh position={[0, wallH / 2, 0]} scale={1.02}>
          <boxGeometry args={[2.3, wallH, 2.3]} />
          <meshBasicMaterial color={color} wireframe transparent opacity={0.5} />
        </mesh>
      ) : null}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5 + vitality * 0.45, 0.55 + vitality * 0.45, 20]} />
        <meshBasicMaterial color={active ? palette.accents[2] : color} transparent opacity={0.5} />
      </mesh>
    </group>
  )
}

function Furniture({
  zone,
  palette,
  complexity,
  active,
}: {
  zone: HumanFunctionZone
  palette: CreaturePalette
  complexity: number
  active: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  const interior = HABITAT_INTERIORS[zone]
  const [a0] = palette.accents
  const [c0, c1, c2] = palette.rooms
  useFrame((state) => {
    if (!ref.current) return
    if (zone === 'rest') {
      ref.current.rotation.y = Math.sin(state.clock.elapsedTime * (0.2 + complexity)) * 0.01 * complexity
    }
    if (zone === 'care') {
      ref.current.children.forEach((child, i) => {
        if (child.name === 'mobile') child.rotation.y = state.clock.elapsedTime * (0.4 + complexity * 1.6)
        if (child.name === 'lamp') (child as THREE.Mesh).scale.setScalar(1 + Math.sin(state.clock.elapsedTime * (2 + complexity * 6)) * 0.04 * complexity)
      })
    }
    if (zone === 'social') {
      ref.current.children.forEach((child, i) => {
        if (child.name === 'pendant') child.rotation.z = Math.sin(state.clock.elapsedTime * (0.6 + complexity)) * 0.05 * (0.3 + complexity)
      })
    }
  })
  const extraStools = Math.round(complexity * 2)

  return (
    <group ref={ref} position={[0, 0.02, 0]}>
      {zone === 'nourishment' ? (
        <>
          <mesh position={[-0.55, 0.35, -0.75]}>
            <boxGeometry args={[1, 0.6, 0.35]} />
            <meshBasicMaterial color={a0} />
          </mesh>
          <mesh position={[-0.55, 0.68, -0.75]}>
            <boxGeometry args={[0.9, 0.04, 0.3]} />
            <meshBasicMaterial color={c2} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[-0.8 + (i % 2) * 0.4, 0.72, -0.85 + Math.floor(i / 2) * 0.2]}>
              <cylinderGeometry args={[0.07, 0.07, 0.02, 8]} />
              <meshBasicMaterial color="#1a1a1a" />
            </mesh>
          ))}
          <mesh position={[0.35, 0.28, 0.1]}>
            <boxGeometry args={[0.8, 0.45, 0.55]} />
            <meshBasicMaterial color={c1} />
          </mesh>
          {Array.from({ length: 2 + extraStools }, (_, i) => {
            const a = (i / (2 + extraStools)) * Math.PI * 2
            return (
              <mesh key={`stool-${i}`} position={[0.35 + Math.cos(a) * 0.65, 0.2, 0.1 + Math.sin(a) * 0.5]}>
                <cylinderGeometry args={[0.12, 0.12, 0.38, 6]} />
                <meshBasicMaterial color={a0} />
              </mesh>
            )
          })}
          <mesh position={[0.95, 0.55, -0.85]}>
            <boxGeometry args={[0.5, 1.1, 0.5]} />
            <meshBasicMaterial color={c2} wireframe />
          </mesh>
        </>
      ) : zone === 'rest' ? (
        <>
          <mesh name="bed" position={[0, 0.22, 0.05]}>
            <boxGeometry args={[1.25, 0.3, 1.05]} />
            <meshBasicMaterial color={c0} />
          </mesh>
          <mesh position={[0, 0.4, -0.1]}>
            <boxGeometry args={[1.1, 0.09, 0.5]} />
            <meshBasicMaterial color={a0} />
          </mesh>
          <mesh position={[0.45, 0.47, -0.28]}>
            <boxGeometry args={[0.3, 0.1, 0.2]} />
            <meshBasicMaterial color="#f4f0e6" />
          </mesh>
          <mesh position={[-0.8, 0.18, -0.55]}>
            <boxGeometry args={[0.3, 0.35, 0.3]} />
            <meshBasicMaterial color={c2} />
          </mesh>
          <mesh name="lamp" position={[-0.8, 0.45, -0.55]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshBasicMaterial color={a0} />
          </mesh>
          <mesh position={[0.85, 0.55, -0.8]}>
            <boxGeometry args={[0.35, 1.1, 0.55]} />
            <meshBasicMaterial color={c1} wireframe />
          </mesh>
          <mesh position={[0, 0.02, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.5, 0.8]} />
            <meshBasicMaterial color={a0} transparent opacity={0.4} />
          </mesh>
        </>
      ) : zone === 'care' ? (
        <>
          <mesh position={[-0.1, 0.28, -0.1]}>
            <boxGeometry args={[0.95, 0.35, 0.55]} />
            <meshBasicMaterial color={c0} />
          </mesh>
          <mesh position={[-0.1, 0.4, -0.1]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.28, 0.28, 0.7, 12, 1, true, 0, Math.PI]} />
            <meshBasicMaterial color={a0} transparent opacity={0.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh name="mobile" position={[-0.1, 0.9, -0.1]}>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} position={[Math.cos((i / 4) * Math.PI * 2) * 0.2, -0.1, Math.sin((i / 4) * Math.PI * 2) * 0.2]}>
                <sphereGeometry args={[0.04, 6, 6]} />
                <meshBasicMaterial color={palette.accents[i % palette.accents.length]} />
              </mesh>
            ))}
          </mesh>
          <mesh position={[0.8, 0.3, 0.6]} rotation={[0, -0.5, 0]}>
            <boxGeometry args={[0.55, 0.5, 0.55]} />
            <meshBasicMaterial color={c1} />
          </mesh>
          <mesh position={[0.8, 0.55, 0.45]} rotation={[-0.3, -0.5, 0]}>
            <boxGeometry args={[0.55, 0.45, 0.12]} />
            <meshBasicMaterial color={c1} />
          </mesh>
          <mesh position={[0, 0.02, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.6, 0.9]} />
            <meshBasicMaterial color={a0} transparent opacity={0.35} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.25, -0.65]}>
            <boxGeometry args={[1.4, 0.4, 0.55]} />
            <meshBasicMaterial color={c0} />
          </mesh>
          <mesh position={[0, 0.55, -0.85]}>
            <boxGeometry args={[1.4, 0.5, 0.15]} />
            <meshBasicMaterial color={c0} />
          </mesh>
          <mesh position={[0, 0.25, 0.1]}>
            <cylinderGeometry args={[0.28, 0.32, 0.32, 12]} />
            <meshBasicMaterial color={a0} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 0.55, 0.18, 0.1 + Math.sin(a) * 0.45]}>
                <cylinderGeometry args={[0.12, 0.12, 0.35, 6]} />
                <meshBasicMaterial color={c2} />
              </mesh>
            )
          })}
          <mesh position={[0.9, 0.6, -0.85]}>
            <boxGeometry args={[0.4, 1.2, 0.6]} />
            <meshBasicMaterial color={c1} />
          </mesh>
          <mesh name="pendant" position={[0, 1.1, 0.1]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshBasicMaterial color={a0} />
          </mesh>
          <mesh position={[0, 0.02, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.7, 1.3]} />
            <meshBasicMaterial color={a0} transparent opacity={0.3} />
          </mesh>
        </>
      )}
      {!active ? null : (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.0, 1.04, 24]} />
          <meshBasicMaterial color={palette.accents[2]} />
        </mesh>
      )}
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
}: {
  mapping: CreatureMapping
  mobility: CityMobilityMapping
  profile: ReturnType<typeof streetProfile>
  palette: CreaturePalette
  complexity: number
  conditionId: ConditionId | null
}) {
  const roadRef = useRef<THREE.Group>(null)
  const human = useRef<THREE.Group>(null)
  const vehicles = useMemo<Vehicle[]>(() => {
    const list: Vehicle[] = []
    const types: Vehicle['type'][] = ['bus', 'auto', 'car', 'scooter']
    for (let i = 0; i < profile.vehicles; i++) {
      const type = types[i % 4]!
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
    if (human.current) {
      human.current.rotation.y = Math.sin(t * (0.2 + complexity * 0.4)) * 0.5
    }
  })

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[22, 42]} />
        <meshBasicMaterial color="#15132b" />
      </mesh>
      {/* road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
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
          <group key={i} position={[side + (i % 2 === 0 ? -0.6 : 0.6), 0, z]}>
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
          <Vehicle key={i} type={vehicle.type} palette={palette} conditionId={conditionId} />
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

function laneX(lane: number): number {
  return [-2.2, -0.7, 0.7, 2.2][lane] ?? 0
}

function Vehicle({ type, palette, conditionId }: { type: Vehicle['type']; palette: CreaturePalette; conditionId: ConditionId | null }) {
  const color = type === 'bus' ? palette.accents[0] : type === 'auto' ? palette.rooms[1] : type === 'car' ? palette.rooms[0] : palette.rooms[3]
  return (
    <group>
      {type === 'bus' ? (
        <>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[1.1, 0.8, 3.4]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.5, 1.71]}>
            <planeGeometry args={[0.8, 0.35]} />
            <meshBasicMaterial color={palette.human} />
          </mesh>
        </>
      ) : type === 'auto' ? (
        <>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.7, 0.6, 1.2]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[0.72, 0.3, 1.22]} />
            <meshBasicMaterial color={palette.accents[1]} wireframe />
          </mesh>
        </>
      ) : type === 'car' ? (
        <>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[0.8, 0.45, 1.7]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.6, -0.1]}>
            <boxGeometry args={[0.7, 0.35, 0.8]} />
            <meshBasicMaterial color={palette.accents[2]} wireframe />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[0.25, 0.25, 1.1]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={[0, 0.58, 0]}>
            <sphereGeometry args={[0.12, 6, 6]} />
            <meshBasicMaterial color={palette.human} />
          </mesh>
        </>
      )}
      {conditionId === 'crisis' ? (
        <mesh position={[0, 0.7, 0]}>
          <sphereGeometry args={[0.06, 6, 6]} />
          <meshBasicMaterial color={palette.accents[0]} />
        </mesh>
      ) : null}
    </group>
  )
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

const HABITAT_PRESETS: Record<HabitatPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  outside: { position: [9, 7, 11], target: [0, 1, 0] },
  inside: { position: [0.2, 1.7, 2.2], target: [0, 1.1, 0] },
  focus: { position: [2.7, 1.5, -2.4], target: [0, 1, 0] },
}

const STREET_PRESETS: Record<StreetPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  human: { position: [0.0, 1.6, 5.4], target: [0, 1.1, 0] },
  orbit: { position: [10, 9, 13], target: [0, 0, 0] },
  traffic: { position: [2.4, 1.2, 2.6], target: [0, 1, 0] },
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
