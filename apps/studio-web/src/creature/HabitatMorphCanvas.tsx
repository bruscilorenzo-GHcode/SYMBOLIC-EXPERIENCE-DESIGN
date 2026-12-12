import { useEffect, useRef } from 'react'
import type {
  CreatureMapping,
  GardenId,
  HabitatCorrelation,
  LayoutId,
  LivingFunctionId,
  OrganismId,
} from '@aura-spec/creature'
import { HABITAT_LAYOUTS } from '@aura-spec/creature'

interface HabitatMorphCanvasProps {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  layoutId: LayoutId
  gardenId: GardenId
  organismId: OrganismId
  functionId: LivingFunctionId
  morph: number
  playing: boolean
}

const FN_HUE: Record<LivingFunctionId, number> = {
  sleeping: 210,
  eating: 35,
  reproduction: 320,
  social: 165,
}

const GARDEN_COLOR: Record<GardenId, string> = {
  mouvement: '#7fb26a',
  tiers: '#b1a86e',
  planetaire: '#6c8a76',
}

/**
 * The correlation window: the creature morphs into the Le Corbusier layout
 * while Gilles Clément's garden grows at its edges. The same parameters that
 * drive the organism drive the plan.
 */
export function HabitatMorphCanvas(props: HabitatMorphCanvasProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const refs = useRef(props)
  refs.current = props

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

    const draw = (): void => {
      const rect = element.getBoundingClientRect()
      const W = rect.width
      const H = rect.height
      const { mapping: m, correlation: corr, layoutId, gardenId, functionId, morph, playing: live } = refs.current
      const spec = HABITAT_LAYOUTS.find((layout) => layout.id === layoutId) ?? HABITAT_LAYOUTS[0]!
      const hue = (FN_HUE[functionId] + m.sound.baseHz) % 360
      const t = Math.min(1, Math.max(0, morph))
      const breath = (Math.sin(time / Math.max(3, m.space.breathSeconds) * Math.PI * 2) + 1) / 2
      const cx = W / 2
      const cy = H / 2
      const base = Math.min(W, H)
      const R = base * (0.17 + m.space.density * 0.06) * (0.9 + breath * 0.05)

      // background
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.8)
      bg.addColorStop(0, `hsla(${hue}, 40%, 9%, 1)`)
      bg.addColorStop(1, '#06080a')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // Modulor grid: always faint, stronger as the plan appears.
      const grid = spec.proportions.grid
      ctx.strokeStyle = `rgba(233, 236, 239, ${0.025 + t * 0.06})`
      ctx.lineWidth = 0.5
      for (let x = cx - W * 0.42; x <= cx + W * 0.42; x += grid * 18) {
        ctx.beginPath()
        ctx.moveTo(x, H * 0.12)
        ctx.lineTo(x, H * 0.88)
        ctx.stroke()
      }
      for (let y = cy - H * 0.36; y <= cy + H * 0.36; y += grid * 18) {
        ctx.beginPath()
        ctx.moveTo(W * 0.1, y)
        ctx.lineTo(W * 0.9, y)
        ctx.stroke()
      }

      // plan dimensions from Modulor proportions (unit = 2.26 m)
      const planW = Math.min(W * 0.62, base * (0.55 + spec.proportions.width * 0.08))
      const planH = Math.min(H * 0.62, planW * (spec.proportions.depth / spec.proportions.width))

      // the creature body, stretched toward the plan outline as t grows
      const bodyR = R * (1 - t * 0.25)
      ctx.beginPath()
      const points = 120
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2
        const jag = t > 0.5 ? 0.02 : 0.05
        const wob = Math.sin(a * 3 + time) * 0.05 + Math.sin(a * 5 - time * 1.3) * jag + Math.sin(a * 11 + time * 2) * jag * 0.5
        // polar-to-rectangle blend: the blob becomes the plan boundary
        const bx = Math.cos(a) * bodyR * (1 + wob)
        const by = Math.sin(a) * bodyR * (1 + wob)
        const rectX = Math.cos(a) * (planW / 2) / Math.max(0.35, Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) * 0.7)
        const rectY = Math.sin(a) * (planH / 2) / Math.max(0.35, Math.abs(Math.sin(a)) + Math.abs(Math.cos(a)) * 0.7)
        const x = cx + bx * (1 - t) + rectX * t
        const y = cy + by * (1 - t) + rectY * t
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      const body = ctx.createRadialGradient(cx, cy, bodyR * 0.1, cx, cy, Math.max(planW, planH) * 0.6)
      body.addColorStop(0, `hsla(${hue}, 70%, ${16 + m.space.luminosity * 22}%, ${0.9 - t * 0.25})`)
      body.addColorStop(1, `hsla(${hue + 40}, 60%, 14%, ${0.75 - t * 0.2})`)
      ctx.fillStyle = body
      ctx.fill()
      ctx.strokeStyle = `hsla(${hue}, 85%, 72%, ${0.55 + corr.morph * 0.25})`
      ctx.lineWidth = 1.2 + m.space.density * 1.4
      ctx.stroke()

      // plan partitions (Le Corbusier), revealed by morph
      ctx.save()
      ctx.globalAlpha = 0.25 + t * 0.75
      const left = cx - planW / 2
      const top = cy - planH / 2
      if (layoutId === 'unite') {
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.5)'
        ctx.lineWidth = 1.2
        for (let i = 1; i < 4; i++) {
          ctx.beginPath()
          ctx.moveTo(left + (planW / 4) * i, top)
          ctx.lineTo(left + (planW / 4) * i, top + planH)
          ctx.stroke()
        }
        for (let i = 1; i < 3; i++) {
          ctx.beginPath()
          ctx.moveTo(left, top + (planH / 3) * i)
          ctx.lineTo(left + planW, top + (planH / 3) * i)
          ctx.stroke()
        }
        // balcony band
        ctx.fillStyle = 'rgba(240, 185, 138, 0.25)'
        ctx.fillRect(left + planW * 0.05, top + planH * 0.78, planW * 0.9, planH * 0.14)
      } else if (layoutId === 'villa') {
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.5)'
        ctx.lineWidth = 1.2
        // pilotis grid
        for (let i = 1; i < 5; i++) {
          for (let j = 1; j < 4; j++) {
            ctx.beginPath()
            ctx.arc(left + (planW / 5) * i, top + (planH / 4) * j, 2.4, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
        // curved free partitions
        ctx.beginPath()
        ctx.arc(left + planW * 0.38, top + planH * 0.5, planW * 0.2, -Math.PI / 2, Math.PI / 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(left + planW * 0.62, top + planH * 0.45, planW * 0.14, Math.PI / 2, Math.PI * 1.5)
        ctx.stroke()
        // ribbon window
        ctx.fillStyle = 'rgba(127, 178, 201, 0.35)'
        ctx.fillRect(left + 6, top + 6, planW - 12, 4)
      } else if (layoutId === 'roof') {
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.45)'
        ctx.lineWidth = 1.2
        ctx.strokeRect(left + 4, top + 4, planW - 8, planH - 8)
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = 'rgba(127, 178, 106, 0.3)'
          ctx.fillRect(left + 10 + i * (planW / 6), top + 12, planW / 9, planH * 0.22)
          ctx.fillRect(left + 10 + i * (planW / 6), top + planH * 0.64, planW / 9, planH * 0.2)
        }
      } else {
        // Modulor: golden grid + human figure
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.4)'
        ctx.lineWidth = 0.8
        ctx.font = '8px "IBM Plex Mono", monospace'
        ctx.fillStyle = 'rgba(233, 236, 239, 0.45)'
        ctx.fillText('2.26 m', left + 6, top - 6)
        ctx.fillText('1.83 m', left + 6, top + planH + 12)
        const figX = cx
        const figH = planH * 0.82
        const figTop = cy - figH / 2
        ctx.strokeStyle = `hsla(${hue}, 60%, 72%, 0.6)`
        ctx.beginPath()
        ctx.arc(figX, figTop + figH * 0.09, planH * 0.045, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(figX, figTop + figH * 0.16)
        ctx.lineTo(figX, figTop + figH * 0.56)
        ctx.moveTo(figX - planW * 0.08, figTop + figH * 0.3)
        ctx.lineTo(figX + planW * 0.08, figTop + figH * 0.3)
        ctx.moveTo(figX, figTop + figH * 0.56)
        ctx.lineTo(figX - planW * 0.06, figTop + figH * 0.9)
        ctx.moveTo(figX, figTop + figH * 0.56)
        ctx.lineTo(figX + planW * 0.06, figTop + figH * 0.9)
        ctx.stroke()
      }
      ctx.restore()

      // Gilles Clément garden growing at the edges, scaled by its correlation
      const garden = corr.gardens[gardenId]
      ctx.save()
      ctx.globalAlpha = 0.3 + t * 0.7
      if (gardenId === 'mouvement') {
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2 + Math.sin(i * 1.7) * 0.4
          const rr = Math.max(planW, planH) * (0.52 + ((i * 7) % 10) / 20) * (0.85 + garden * 0.3)
          const x = cx + Math.cos(a) * rr
          const y = cy + Math.sin(a) * rr * 0.75
          ctx.fillStyle = `${GARDEN_COLOR.mouvement}${Math.round(40 + garden * 90).toString(16).padStart(2, '0')}`
          ctx.beginPath()
          ctx.arc(x, y, 2 + garden * 4 + (i % 3), 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (gardenId === 'tiers') {
        ctx.strokeStyle = `${GARDEN_COLOR.tiers}aa`
        ctx.lineWidth = 1
        for (let i = 0; i < 12; i++) {
          const x = left - 10 + (planW + 20) * (i / 11)
          ctx.beginPath()
          ctx.moveTo(x, top + planH + 4)
          ctx.lineTo(x + Math.sin(i) * 10, top + planH + 20 + garden * 20)
          ctx.stroke()
        }
        ctx.fillStyle = `${GARDEN_COLOR.tiers}66`
        ctx.fillRect(left - 14, top + planH + 8, planW + 28, 6 + garden * 10)
      } else {
        const dialR = Math.max(planW, planH) * (0.58 + garden * 0.12)
        for (let i = 0; i < 8; i++) {
          const a0 = (i / 8) * Math.PI * 2
          ctx.strokeStyle = `${GARDEN_COLOR.planetaire}88`
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(cx + Math.cos(a0) * dialR, cy + Math.sin(a0) * dialR * 0.8)
          ctx.stroke()
        }
        ctx.strokeStyle = `${GARDEN_COLOR.planetaire}bb`
        ctx.beginPath()
        ctx.ellipse(cx, cy, dialR, dialR * 0.8, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()

      // morph meter and labels
      ctx.fillStyle = 'rgba(233, 236, 239, 0.55)'
      ctx.font = '8px "IBM Plex Mono", monospace'
      ctx.fillText(`morph ${Math.round(t * 100)}% · ${spec.label.en} · ${layoutId === 'modulor' ? 'Modulor 1.83/2.26' : 'Le Corbusier'}`, W * 0.06, H - 10)
      ctx.fillStyle = GARDEN_COLOR[gardenId]
      ctx.fillText(`${gardenId} · ${Math.round(garden * 100)}%`, W * 0.06, 16)

      if (live) {
        ctx.fillStyle = `hsla(${hue}, 90%, 70%, 0.9)`
        ctx.beginPath()
        ctx.arc(W - 20, 18, 4, 0, Math.PI * 2)
        ctx.fill()
      }

      time += 0.016
      frame = window.requestAnimationFrame(draw)
    }
    frame = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="corr-canvas">
      <canvas ref={canvas} />
    </div>
  )
}
