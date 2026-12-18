import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type {
  ConditionId,
  CreatureMapping,
  CreatureParameters,
  FractalDescriptor,
  HabitatImpact,
  LivingFunctionId,
  OrganismId,
  TouchRegionId,
} from '@aura-spec/creature'
import { touchRegionAt } from '@aura-spec/creature'
import { cellColorAt, type CellGrid } from './creatureMedia'

interface CreatureFieldProps {
  mapping: CreatureMapping
  playing: boolean
  label: string
  functionId: LivingFunctionId | null
  organismId: OrganismId
  conditionId: ConditionId | null
  impact: HabitatImpact
  parameters: CreatureParameters
  fractal?: FractalDescriptor
  /** Energy of the user's manual gesture: the fractal filaments only appear then. */
  manualEnergy?: number
  /** Active mouse/touch interferences by area of the creature. */
  touchSignals?: Array<{ region: TouchRegionId; level: number }>
  onTouchStart?: (region: TouchRegionId, pointerId: number) => void
  onTouchMove?: (region: TouchRegionId | null, pointerId: number) => void
  onTouchEnd?: (pointerId: number) => void
  /** Optional image/video sampled cells: the creature's cells are populated by it. */
  cellGrid?: CellGrid | null
}

const FN_HUE: Record<LivingFunctionId, number> = {
  sleeping: 210,
  eating: 35,
  reproduction: 320,
  social: 165,
}

const COND_SCALE: Record<ConditionId, number> = {
  crisis: 0.84,
  equilibrium: 1,
  overwhelming: 1.28,
  disruption: 1.02,
}

const FN_SCALE: Record<LivingFunctionId, number> = {
  sleeping: 0.68,
  eating: 1,
  reproduction: 1.06,
  social: 0.88,
}

const HABITAT_ANGLE: Record<string, number> = {
  nourishment: -Math.PI * 0.75,
  rest: -Math.PI * 0.25,
  care: Math.PI * 0.75,
  social: Math.PI * 0.25,
}

const FUNCTION_ZONE: Record<LivingFunctionId, string> = {
  eating: 'nourishment',
  sleeping: 'rest',
  reproduction: 'care',
  social: 'social',
}

export function CreatureField({
  mapping,
  playing,
  label,
  functionId,
  organismId,
  conditionId,
  impact,
  parameters,
  fractal,
  manualEnergy,
  touchSignals,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  cellGrid,
}: CreatureFieldProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const refs = useRef({ mapping, playing, functionId, organismId, conditionId, impact, parameters, fractal, manualEnergy, touchSignals, cellGrid })
  refs.current = { mapping, playing, functionId, organismId, conditionId, impact, parameters, fractal, manualEnergy, touchSignals, cellGrid }
  const touchHandlers = useRef({ onTouchStart, onTouchMove, onTouchEnd })
  touchHandlers.current = { onTouchStart, onTouchMove, onTouchEnd }
  const activePointers = useRef(new Map<number, TouchRegionId | null>())

  const regionAtPointer = (clientX: number, clientY: number): TouchRegionId | null => {
    const element = canvas.current
    if (!element) return null
    const rect = element.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    const { mapping: m, functionId: fn, conditionId: cond } = refs.current
    const fnId = fn ?? 'social'
    const base = Math.min(rect.width, rect.height)
    const condScale = cond ? COND_SCALE[cond] : 1
    const R = base * (0.23 + m.space.density * 0.10) * FN_SCALE[fnId] * condScale * 0.9
    if (R <= 0) return null
    const dx = clientX - rect.left - rect.width / 2
    const dy = clientY - rect.top - rect.height / 2
    return touchRegionAt(Math.hypot(dx, dy) / R)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    const region = regionAtPointer(event.clientX, event.clientY)
    if (!region) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // pointer capture may be unavailable
    }
    activePointers.current.set(event.pointerId, region)
    touchHandlers.current.onTouchStart?.(region, event.pointerId)
    event.preventDefault()
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (!activePointers.current.has(event.pointerId)) return
    const region = regionAtPointer(event.clientX, event.clientY)
    if (region !== activePointers.current.get(event.pointerId)) {
      activePointers.current.set(event.pointerId, region)
      touchHandlers.current.onTouchMove?.(region, event.pointerId)
    }
  }

  const handlePointerEnd = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (!activePointers.current.has(event.pointerId)) return
    activePointers.current.delete(event.pointerId)
    touchHandlers.current.onTouchEnd?.(event.pointerId)
  }

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const ctx = element.getContext('2d')
    if (!ctx) return
    let frame = 0
    let time = 0

    const resize = (): void => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const rect = element.getBoundingClientRect()
      element.width = Math.max(1, Math.round(rect.width * dpr))
      element.height = Math.max(1, Math.round(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(element)

    const blob = (cx: number, cy: number, r: number, jag: number, phase: number, points = 90): void => {
      ctx.beginPath()
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2
        const wob =
          Math.sin(a * 3 + phase) * 0.05 +
          Math.sin(a * 5 - phase * 1.4) * jag +
          Math.sin(a * 11 + phase * 2.1) * jag * 0.5
        const rr = r * (1 + wob)
        const x = cx + Math.cos(a) * rr
        const y = cy + Math.sin(a) * rr
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
    }

    const drawFilaments = (c: Common, p: CreatureParameters): void => {
      const { cx, cy, R, t, hue, fn, cond, m } = c
      const count = 10 + Math.round(p.tissue * 10 + p.growth * 8 + p.symbiosis * 6)
      const speed = (m.sound.tempoBpm / 60) * (0.1 + p.metabolism * 0.2)
      const reach = R * (1.15 + p.growth * 1.5 + p.membrane * 0.5)
      const alphaBase = 0.14 + p.regeneration * 0.28 + m.space.luminosity * 0.18
      const dim = fn === 'sleeping' ? 0.55 : 1
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.sin(t * 0.25 + i * 1.3) * 0.25
        const bend = Math.sin(t * speed * 6 + i * 1.7) * R * 0.16 * (0.4 + p.irritability)
        const jitter = cond === 'crisis' ? Math.sin(t * 24 + i) * R * 0.02 : 0
        const x1 = cx + Math.cos(a) * R * 0.85 + jitter
        const y1 = cy + Math.sin(a) * R * 0.85 + jitter
        const x2 = cx + Math.cos(a) * reach * 0.7 + Math.cos(a + 1.2) * bend
        const y2 = cy + Math.sin(a) * reach * 0.7 + Math.sin(a + 1.2) * bend
        const x3 = cx + Math.cos(a + 0.12) * reach + jitter
        const y3 = cy + Math.sin(a + 0.12) * reach + jitter
        ctx.strokeStyle = `hsla(${hue + i * 5}, 72%, 62%, ${alphaBase * dim})`
        ctx.lineWidth = 0.7 + p.tissue * 1.8
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.quadraticCurveTo(x2, y2, x3, y3)
        ctx.stroke()
        // travelling energy beads along the filament
        for (let k = 0; k < 2; k++) {
          const u = (t * speed + i * 0.21 + k * 0.5) % 1
          const inv = 1 - u
          const bx = inv * inv * x1 + 2 * inv * u * x2 + u * u * x3
          const by = inv * inv * y1 + 2 * inv * u * y2 + u * u * y3
          ctx.shadowBlur = 10
          ctx.shadowColor = `hsla(${hue + 20}, 90%, 70%, 0.8)`
          ctx.fillStyle = `hsla(${hue + i * 6}, 90%, 72%, ${(0.35 + p.metabolism * 0.5) * dim})`
          ctx.beginPath()
          ctx.arc(bx, by, 1 + p.metabolism * 2.2, 0, Math.PI * 2)
          ctx.fill()
          ctx.shadowBlur = 0
        }
      }
      // mobility stabbing: short sparks along the filaments
      if (m.sound.stab > 0.45 && Math.random() < Math.min(0.5, m.sound.clusterRate * 0.02)) {
        const sparks = 3 + Math.round(m.sound.clusterSize * 0.6)
        for (let i = 0; i < sparks; i++) {
          const a = Math.random() * Math.PI * 2
          const r0 = R * 0.9
          const r1 = R * (1.2 + Math.random() * 0.9)
          ctx.strokeStyle = `hsla(${hue + Math.random() * 80}, 95%, 75%, ${0.5 + m.sound.stab * 0.4})`
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
          ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
          ctx.stroke()
        }
      }
      ctx.restore()
    }

    const drawCells = (c: Common, p: CreatureParameters, cells: CellGrid | null): void => {
      const { cx, cy, R, t, hue, fn, cond, m, breath } = c
      const count = cells ? 76 : 6 + Math.round(p.tissue * 16 + m.space.density * 10)
      const baseSize = cells
        ? R * (0.034 + p.metabolism * 0.012)
        : R * (0.032 + p.metabolism * 0.03 + p.regeneration * 0.025)
      const dim = fn === 'sleeping' ? 0.5 : 1
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + t * 0.12 + Math.sin(i * 2.7) * 0.3
        const rr = cells
          ? R * (0.14 + (((i * 13) % 19) / 19) * 0.94)
          : R * (0.15 + ((i * 11) % 10) / 20)
        const jitter = cond === 'crisis' ? Math.sin(t * 18 + i) * R * 0.015 : 0
        const x = cx + Math.cos(a) * rr + jitter
        const y = cy + Math.sin(a) * rr + jitter
        const pulse = 0.8 + breath * 0.4
        const size = baseSize * pulse * (cond === 'overwhelming' ? 1.18 : 1)
        if (cells) {
          const color = cellColorAt(cells, (x - cx) / (R * 1.16), (y - cy) / (R * 1.16))
          if (color) {
            const [r, g, b] = color
            const sampleGlow = ctx.createRadialGradient(x, y, 0, x, y, size * 2.6)
            sampleGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.95 * dim})`)
            sampleGlow.addColorStop(1, `rgba(${r >> 1}, ${g >> 1}, ${b >> 1}, 0)`)
            ctx.shadowBlur = 12
            ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.65)`
            ctx.fillStyle = sampleGlow
            ctx.beginPath()
            ctx.arc(x, y, size * 2.6, 0, Math.PI * 2)
            ctx.fill()
            ctx.shadowBlur = 0
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.96 * dim})`
            ctx.beginPath()
            ctx.arc(x, y, size, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = `rgba(255, 255, 255, ${0.28 * dim})`
            ctx.beginPath()
            ctx.arc(x - size * 0.28, y - size * 0.28, size * 0.26, 0, Math.PI * 2)
            ctx.fill()
            if (fn === 'reproduction') {
              const sep = size * (1.6 + Math.sin(t * 1.4 + i) * 0.6)
              ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.5 * dim})`
              ctx.beginPath()
              ctx.arc(cx + Math.cos(a + 0.4) * (rr + sep), cy + Math.sin(a + 0.4) * (rr + sep), size * 0.7, 0, Math.PI * 2)
              ctx.fill()
            }
            continue
          }
        }
        const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 2.4)
        glow.addColorStop(0, `hsla(${hue + i * 6}, 85%, 72%, ${0.9 * dim})`)
        glow.addColorStop(1, `hsla(${hue + 40}, 70%, 30%, 0)`)
        ctx.shadowBlur = 14
        ctx.shadowColor = `hsla(${hue + 10}, 90%, 65%, 0.7)`
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(x, y, size * 2.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.fillStyle = `hsla(${hue + i * 4}, 75%, 78%, ${0.85 * dim})`
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fill()
        // nucleus
        ctx.fillStyle = `hsla(${hue + 60}, 80%, 85%, ${0.6 * dim})`
        ctx.beginPath()
        ctx.arc(x + size * 0.15, y - size * 0.15, size * 0.35, 0, Math.PI * 2)
        ctx.fill()

        if (fn === 'reproduction') {
          const sep = size * (1.6 + Math.sin(t * 1.4 + i) * 0.6)
          const bx = cx + Math.cos(a + 0.4) * (rr + sep)
          const by = cy + Math.sin(a + 0.4) * (rr + sep)
          ctx.fillStyle = `hsla(${hue + i * 4}, 80%, 72%, 0.55)`
          ctx.beginPath()
          ctx.arc(bx, by, size * 0.72, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = `hsla(${hue}, 70%, 70%, 0.35)`
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(bx, by)
          ctx.stroke()
        }

        if (fn === 'social' && i < count - 1) {
          const na = ((i + 1) / count) * Math.PI * 2 + t * 0.12 + Math.sin((i + 1) * 2.7) * 0.3
          const nx = cx + Math.cos(na) * rr
          const ny = cy + Math.sin(na) * rr
          ctx.strokeStyle = `hsla(${hue + 20}, 70%, 70%, ${0.22 + p.symbiosis * 0.3})`
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(nx, ny)
          ctx.stroke()
        }
      }
    }

    const draw = (): void => {
      const rect = element.getBoundingClientRect()
      const W = rect.width
      const H = rect.height
      const { mapping: m, functionId: fn, organismId: org, conditionId: cond, impact: hp, playing: live, parameters: p, fractal: fr, manualEnergy, cellGrid } = refs.current
      const fnId = fn ?? 'social'
      const hue = (FN_HUE[fnId] + m.sound.baseHz) % 360
      const dark = fn === 'sleeping'
      const tSpeed = fn === 'sleeping' ? 0.22 : cond === 'crisis' ? 1.5 : cond === 'disruption' ? 1.25 : 0.9
      const t = time
      const cx = W / 2
      const cy = H / 2
      const breath = (Math.sin((t / Math.max(3, m.space.breathSeconds)) * Math.PI * 2) + 1) / 2
      const base = Math.min(W, H)
      const condScale = cond ? COND_SCALE[cond] : 1
      const R = base * (0.23 + m.space.density * 0.10) * FN_SCALE[fnId] * condScale * (0.88 + breath * 0.04)
      const jag = cond === 'crisis' ? 0.12 : cond === 'disruption' ? 0.08 : cond === 'overwhelming' ? 0.03 : 0.015

      // background
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75)
      bg.addColorStop(0, `hsla(${hue}, 55%, ${dark ? 5 : 8 + m.space.luminosity * 9}%, 1)`)
      bg.addColorStop(1, '#06080a')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      ctx.save()
      ctx.globalAlpha = dark ? 0.75 : 1

      const fractal = fr ?? { depth: 3, amplitude: 0.06, symmetry: 5, roughness: 0.4, phase: 0 }
      const manual = Math.max(0, Math.min(1, manualEnergy ?? 0))
      const common = { cx, cy, R, t, hue, fn: fnId, cond, m, hp, breath, jag: Math.min(0.25, jag + fractal.amplitude * 0.35 * manual) }

      // empathic heartbeat glow around the body
      const heart = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * (1.12 + breath * 0.06))
      heart.addColorStop(0, 'rgba(0,0,0,0)')
      heart.addColorStop(0.7, `hsla(${hue}, 80%, 60%, ${0.06 + m.space.luminosity * 0.1})`)
      heart.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = heart
      ctx.beginPath()
      ctx.arc(cx, cy, R * (1.2 + breath * 0.06), 0, Math.PI * 2)
      ctx.fill()

      // Mid/high fractal filaments appear only when the user draws or disrupts.
      if (manual > 0.02) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const branch = (bx: number, by: number, angle: number, len: number, depth: number, seed: number): void => {
        if (depth <= 0 || len < 2) return
        const ex = bx + Math.cos(angle) * len
        const ey = by + Math.sin(angle) * len
        ctx.strokeStyle = `hsla(${hue + depth * 14}, 78%, 66%, ${(0.05 + fractal.roughness * 0.12) * manual})`
        ctx.lineWidth = 0.6
        ctx.beginPath()
        ctx.moveTo(bx, by)
        ctx.lineTo(ex, ey)
        ctx.stroke()
        const spread = 0.32 + fractal.roughness * 0.5
        const wobble = Math.sin(t * 0.6 + seed * 0.7) * fractal.roughness * 0.25
        branch(ex, ey, angle + spread + wobble, len * (0.56 + fractal.roughness * 0.08), depth - 1, seed + 1)
        branch(ex, ey, angle - spread + wobble, len * 0.54, depth - 1, seed + 2)
      }
      for (let i = 0; i < fractal.symmetry; i++) {
        const angle = (i / fractal.symmetry) * Math.PI * 2 + fractal.phase * 2 + Math.sin(t * 0.25 + i) * 0.25
        branch(cx, cy, angle, R * (1.0 + fractal.amplitude) * (0.6 + manual * 0.6), fractal.depth, i * 11)
      }
      ctx.restore()
      }

      drawFilaments(common, p)

      if (org === 'embryo') drawEmbryo(ctx, common, blob)
      else if (org === 'mycelium') drawMycelium(ctx, common)
      else if (org === 'coral') drawCoral(ctx, common)
      else if (org === 'jellyfish') drawJellyfish(ctx, common, blob)
      else if (org === 'physarum') drawPhysarum(ctx, common)
      else if (org === 'flock') drawFlock(ctx, common)
      else if (org === 'river') drawRiver(ctx, common)
      else if (org === 'lichen') drawLichen(ctx, common)
      else drawBacterium(ctx, common)

      drawCells(common, p, cellGrid ?? null)

      // mouse / touch interference: show the area of the creature being held
      const signals = refs.current.touchSignals ?? []
      if (signals.length > 0) {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        for (const signal of signals) {
          const level = Math.max(0, Math.min(1, signal.level))
          if (level <= 0.01) continue
          const radius =
            signal.region === 'core'
              ? R * 0.32
              : signal.region === 'membrane'
                ? R * 0.76
                : signal.region === 'outgrowth'
                  ? R * 1.15
                  : R * 1.7
          const wobble = 1 + Math.sin(t * 9 + radius) * 0.035 * level
          ctx.strokeStyle = `hsla(${hue + (signal.region === 'core' ? 40 : signal.region === 'membrane' ? 20 : signal.region === 'outgrowth' ? 0 : -25)}, 95%, 72%, ${0.22 + level * 0.5})`
          ctx.lineWidth = 1.2 + level * 3
          ctx.beginPath()
          ctx.arc(cx, cy, radius * wobble, 0, Math.PI * 2)
          ctx.stroke()
          if (signal.region === 'core') {
            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.4)
            glow.addColorStop(0, `hsla(${hue + 40}, 95%, 75%, ${level * 0.35})`)
            glow.addColorStop(1, 'rgba(0,0,0,0)')
            ctx.fillStyle = glow
            ctx.beginPath()
            ctx.arc(cx, cy, R * 0.4, 0, Math.PI * 2)
            ctx.fill()
          }
        }
        ctx.restore()
      }

      // habitat: an arm reaches toward the room the function lives in
      const zone = FUNCTION_ZONE[fnId]
      const angle = HABITAT_ANGLE[zone] ?? 0
      const reach = 0.8 + (hp.zones[zone as keyof typeof hp.zones] ?? 0.5) * 1.2
      const startX = cx + Math.cos(angle) * R * 0.8
      const startY = cy + Math.sin(angle) * R * 0.8
      const endX = cx + Math.cos(angle) * R * reach
      const endY = cy + Math.sin(angle) * R * reach
      ctx.strokeStyle = `hsla(${hue}, 80%, 68%, 0.65)`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(startX, startY)
      ctx.quadraticCurveTo(
        cx + Math.cos(angle + 0.25) * R * (reach * 0.6),
        cy + Math.sin(angle + 0.25) * R * (reach * 0.6),
        endX,
        endY,
      )
      ctx.stroke()
      ctx.fillStyle = `hsla(${hue}, 85%, 70%, 0.9)`
      ctx.beginPath()
      ctx.arc(endX, endY, 3 + (hp.comfort ?? 0.5) * 4, 0, Math.PI * 2)
      ctx.fill()

      // function overlays
      if (fn === 'eating') {
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2 + t * 0.7
          const phase = (t * 0.35 + i * 0.17) % 1
          const rr = R * (2.4 - phase * 1.5)
          ctx.fillStyle = `hsla(${hue + 10}, 80%, 68%, ${0.75 * (1 - phase)})`
          ctx.beginPath()
          ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.4 + (1 - phase) * 1.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (fn === 'reproduction') {
        for (let i = 1; i <= 3; i++) {
          const a = t * 0.3 + i * 2.1
          const rr = R * (1.35 + i * 0.18) * (0.9 + breath * 0.15)
          const bx = cx + Math.cos(a) * rr
          const by = cy + Math.sin(a) * rr
          const size = R * (0.3 - i * 0.05) * (0.75 + breath * 0.25)
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, size)
          g.addColorStop(0, `hsla(${hue}, 85%, 70%, 0.95)`)
          g.addColorStop(1, `hsla(${hue + 40}, 70%, 25%, 0.05)`)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(bx, by, size, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = `hsla(${hue}, 70%, 70%, 0.5)`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(bx, by)
          ctx.stroke()
        }
      }

      if (fn === 'social') {
        for (let i = 0; i < 5; i++) {
          const a = t * 0.25 + (i / 5) * Math.PI * 2
          const rr = R * 1.7
          const bx = cx + Math.cos(a) * rr
          const by = cy + Math.sin(a) * rr
          ctx.strokeStyle = `hsla(${hue + i * 12}, 70%, 66%, 0.55)`
          ctx.beginPath()
          ctx.arc(bx, by, R * 0.16, 0, Math.PI * 2)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(bx, by)
          ctx.stroke()
        }
      }

      if (fn === 'sleeping') {
        ctx.fillStyle = 'rgba(4, 6, 8, 0.4)'
        ctx.fillRect(0, 0, W, H)
        for (let i = 0; i < 4; i++) {
          const yy = cy + R * 0.9 + i * 10 + ((t * 12) % 10)
          ctx.strokeStyle = `hsla(${hue}, 50%, 70%, ${0.16 - i * 0.03})`
          ctx.beginPath()
          ctx.arc(cx, cy, R * (1.05 + i * 0.09), Math.PI * 0.15, Math.PI * 0.85)
          ctx.stroke()
        }
      }

      // condition overlays
      if (cond === 'crisis') {
        for (let i = 0; i < 16; i++) {
          if (Math.random() < 0.4) {
            ctx.fillStyle = `hsla(${hue + Math.random() * 60}, 90%, 65%, ${0.2 + Math.random() * 0.4})`
            ctx.fillRect(Math.random() * W, Math.random() * H, 4 + Math.random() * 50, 1 + Math.random() * 3)
          }
        }
      }
      if (cond === 'disruption') {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 0.6
          const rr = R * (1.2 + (i % 3) * 0.22)
          const x = cx + Math.cos(a) * rr
          const y = cy + Math.sin(a) * rr
          ctx.strokeStyle = `hsla(${hue + i * 20}, 85%, 70%, 0.5)`
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + Math.cos(a + 0.5) * R * 0.35, y + Math.sin(a + 0.5) * R * 0.35)
          ctx.stroke()
        }
      }

      ctx.restore()

      if (live) {
        ctx.fillStyle = `hsla(${hue}, 90%, 70%, 0.9)`
        ctx.beginPath()
        ctx.arc(W - 22, 22, 4 + breath * 2, 0, Math.PI * 2)
        ctx.fill()
      }

      time += tSpeed * 0.016
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="cr-field">
      <canvas
        ref={canvas}
        aria-label={label}
        role="img"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      />
      <span className="cr-field-label">{label}</span>
    </div>
  )
}

interface Common {
  cx: number
  cy: number
  R: number
  t: number
  hue: number
  fn: LivingFunctionId
  cond: ConditionId | null
  m: CreatureMapping
  hp: HabitatImpact
  breath: number
  jag: number
}

type BlobFn = (cx: number, cy: number, r: number, jag: number, phase: number, points?: number) => void

function drawEmbryo(ctx: CanvasRenderingContext2D, c: Common, blob: BlobFn): void {
  const { cx, cy, R, t, hue, jag, m } = c
  blob(cx, cy, R, jag, t * 0.8)
  const g = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R)
  g.addColorStop(0, `hsla(${hue}, 70%, ${16 + m.space.luminosity * 26}%, 0.95)`)
  g.addColorStop(1, `hsla(${hue + 30}, 70%, 14%, 0.85)`)
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = `hsla(${hue}, 85%, 72%, ${0.5 + c.hp.comfort * 0.4})`
  ctx.lineWidth = 1.2 + c.jag * 12
  ctx.stroke()
  const cells = 8 + Math.round(c.m.space.density * 14)
  for (let i = 0; i < cells; i++) {
    const a = t * 0.4 + (i / cells) * Math.PI * 2
    const rr = R * (0.32 + (i % 3) * 0.12)
    ctx.fillStyle = `hsla(${hue + i * 9}, 80%, 70%, 0.5)`
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, R * (0.05 + (i % 4) * 0.015), 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawMycelium(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue, hp } = c
  const branches = 7 + Math.round(c.m.space.density * 12)
  const depth = 3
  const grow = 0.7 + c.m.space.growthRate * 0.8
  ctx.lineCap = 'round'
  const branch = (x: number, y: number, angle: number, length: number, level: number): void => {
    const ex = x + Math.cos(angle) * length
    const ey = y + Math.sin(angle) * length
    ctx.strokeStyle = `hsla(${hue + level * 18}, 75%, ${45 + level * 10}%, ${0.5 - level * 0.1})`
    ctx.lineWidth = Math.max(0.6, 3 - level)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo((x + ex) / 2 + Math.sin(t + level) * 8, (y + ey) / 2, ex, ey)
    ctx.stroke()
    if (level > 0) {
      branch(ex, ey, angle + 0.5, length * 0.62, level - 1)
      branch(ex, ey, angle - 0.55, length * 0.58, level - 1)
    }
  }
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + Math.sin(t * 0.2 + i) * 0.2
    branch(cx, cy, a, R * 1.3 * grow, depth)
  }
  ;(c.hp.comfort > 0.6 ? [0.3, 0.55, 0.8] : [0.4]).forEach((frac, i) => {
    ctx.fillStyle = `hsla(${hue + i * 20}, 85%, 72%, 0.5)`
    ctx.beginPath()
    ctx.arc(cx, cy, R * frac, 0, Math.PI * 2)
    ctx.fill()
  })
}

function drawCoral(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue } = c
  const polyps = 18 + Math.round(c.m.space.density * 22)
  for (let i = 0; i < polyps; i++) {
    const a = (i / polyps) * Math.PI * 2 + Math.sin(t * 0.3 + i) * 0.15
    const rr = R * (0.85 + ((i * 13) % 10) / 32)
    const x = cx + Math.cos(a) * rr
    const y = cy + Math.sin(a) * rr
    ctx.fillStyle = `hsla(${hue + (i % 5) * 14}, 70%, ${38 + (i % 3) * 10}%, 0.85)`
    ctx.beginPath()
    ctx.arc(x, y, R * (0.09 + (i % 4) * 0.02), 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = `hsla(${hue}, 60%, 65%, 0.35)`
    ctx.beginPath()
    ctx.arc(x, y, R * 0.15, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = `hsla(${hue}, 45%, 26%, 0.9)`
  ctx.beginPath()
  ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2)
  ctx.fill()
}

function drawJellyfish(ctx: CanvasRenderingContext2D, c: Common, blob: BlobFn): void {
  const { cx, cy, R, t, hue, breath } = c
  const bellR = R * (0.85 + breath * 0.08)
  ctx.beginPath()
  ctx.ellipse(cx, cy, bellR, bellR * 0.66, 0, Math.PI, Math.PI * 2)
  ctx.closePath()
  ctx.fillStyle = `hsla(${hue}, 70%, 55%, 0.55)`
  ctx.fill()
  ctx.strokeStyle = `hsla(${hue}, 85%, 75%, 0.8)`
  ctx.lineWidth = 1.4
  ctx.stroke()
  blob(cx, cy, bellR * 0.9, c.jag * 0.6, t * 0.6)
  ctx.strokeStyle = `hsla(${hue}, 70%, 65%, 0.25)`
  ctx.stroke()
  const tentacles = 9 + Math.round(c.m.space.density * 9)
  for (let i = 0; i < tentacles; i++) {
    const a = Math.PI + (i / tentacles) * Math.PI
    const x0 = cx + Math.cos(a) * bellR * 0.8
    const length = R * (0.7 + c.m.space.growthRate * 0.9) * (0.8 + breath * 0.2)
    ctx.strokeStyle = `hsla(${hue + 20}, 70%, 66%, 0.4)`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x0, cy)
    for (let s = 1; s <= 4; s++) {
      const yy = cy + (length / 4) * s
      const xx = x0 + Math.sin(t * 1.2 + i + s) * R * 0.08 * s
      ctx.lineTo(xx, yy)
    }
    ctx.stroke()
  }
}

function drawPhysarum(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue, hp } = c
  const nodes = 14 + Math.round(c.m.space.density * 16)
  const positions: Array<[number, number]> = []
  for (let i = 0; i < nodes; i++) {
    const a = (i / nodes) * Math.PI * 2 + Math.sin(i * 3.1) * 0.6
    const rr = R * (0.5 + ((i * 7) % 10) / 14)
    positions.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr])
  }
  ctx.lineWidth = 1
  for (let i = 0; i < positions.length; i++) {
    const [x1, y1] = positions[i]!
    for (let j = i + 1; j < positions.length; j++) {
      const [x2, y2] = positions[j]!
      const d = Math.hypot(x2 - x1, y2 - y1)
      if (d > R * 0.55) continue
      ctx.strokeStyle = `hsla(${hue}, 70%, 60%, ${0.25 * (1 - d / (R * 0.55))})`
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.stroke()
    }
  }
  positions.forEach(([x, y], i) => {
    const pulse = (Math.sin(t * 2 + i * 0.7) + 1) / 2
    ctx.fillStyle = `hsla(${hue + i * 6}, 85%, 70%, ${0.4 + pulse * 0.5})`
    ctx.beginPath()
    ctx.arc(x, y, 1.5 + pulse * 2 + (hp.comfort > 0.6 ? 1 : 0), 0, Math.PI * 2)
    ctx.fill()
  })
}

function drawFlock(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue, hp } = c
  const count = 60 + Math.round(c.m.space.stimulation * 120)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    const rr = R * (0.9 + Math.sin(i * 1.7 + t * 1.2) * 0.35)
    const wobble = Math.sin(t * 2 + i * 0.9) * R * 0.15
    const x = cx + Math.cos(a) * rr + Math.cos(t + i) * wobble * 0.4
    const y = cy + Math.sin(a) * rr * 0.65 + Math.sin(t * 1.3 + i) * wobble * 0.4
    ctx.fillStyle = `hsla(${hue + (i % 7) * 8}, 80%, 72%, ${0.5 + hp.sharing * 0.4})`
    ctx.fillRect(x, y, 1.6 + (i % 3) * 0.8, 1.6 + (i % 3) * 0.8)
  }
  ctx.strokeStyle = `hsla(${hue}, 70%, 70%, 0.25)`
  ctx.beginPath()
  ctx.ellipse(cx, cy, R * 1.25, R * 0.7, 0, 0, Math.PI * 2)
  ctx.stroke()
}

function drawRiver(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue, m } = c
  const ribbons = 4 + Math.round(m.space.density * 5)
  for (let i = 0; i < ribbons; i++) {
    const offset = (i - ribbons / 2) * R * 0.18
    ctx.strokeStyle = `hsla(${hue + i * 12}, 75%, ${55 + i * 4}%, 0.5)`
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (let x = -1.4; x <= 1.4; x += 0.08) {
      const px = cx + x * R
      const py = cy + offset + Math.sin(x * 2.2 + t * 1.4 + i) * R * 0.18
      if (x === -1.4) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }
}

function drawLichen(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue } = c
  const patches = 22 + Math.round(c.m.space.density * 20)
  for (let i = 0; i < patches; i++) {
    const a = (i / patches) * Math.PI * 2 + Math.sin(i * 2.7) * 0.5
    const rr = R * (0.55 + ((i * 11) % 10) / 16)
    const x = cx + Math.cos(a) * rr
    const y = cy + Math.sin(a) * rr
    ctx.fillStyle = `hsla(${hue + (i % 4) * 10}, 45%, ${26 + (i % 3) * 8}%, 0.85)`
    ctx.beginPath()
    ctx.arc(x, y, R * (0.06 + ((i * 3) % 5) * 0.015), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = `hsla(${hue}, 55%, 60%, 0.35)`
  ctx.beginPath()
  ctx.arc(cx, cy, R * (0.9 + Math.sin(t * 0.15) * 0.02), 0, Math.PI * 2)
  ctx.stroke()
}

function drawBacterium(ctx: CanvasRenderingContext2D, c: Common): void {
  const { cx, cy, R, t, hue } = c
  const bodies = 2 + Math.round(c.m.space.density * 4)
  for (let i = 0; i < bodies; i++) {
    const a = (i / bodies) * Math.PI * 2 + t * 0.15
    const rr = R * (0.4 + i * 0.18)
    const x = cx + Math.cos(a) * rr
    const y = cy + Math.sin(a) * rr
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a + t * 0.1)
    ctx.fillStyle = `hsla(${hue + i * 12}, 75%, 65%, 0.75)`
    ctx.beginPath()
    ctx.ellipse(0, 0, R * 0.28, R * 0.13, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = `hsla(${hue + i * 12}, 80%, 75%, 0.5)`
    ctx.beginPath()
    ctx.moveTo(-R * 0.3, 0)
    ctx.lineTo(-R * 0.55, Math.sin(t * 3 + i) * R * 0.1)
    ctx.stroke()
    ctx.restore()
  }
}
