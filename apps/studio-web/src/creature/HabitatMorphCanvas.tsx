import { useEffect, useRef } from 'react'
import type {
  CreatureMapping,
  CreaturePalette,
  GardenId,
  HabitatCorrelation,
  HabitatImpact,
  HumanFunctionZone,
  LayoutId,
  LivingFunctionId,
  OrganismId,
} from '@aura-spec/creature'
import { HUMAN_FUNCTION_ZONES } from '@aura-spec/creature'

interface HabitatMorphCanvasProps {
  mapping: CreatureMapping
  correlation: HabitatCorrelation
  layoutId: LayoutId
  gardenId: GardenId
  organismId: OrganismId
  functionId: LivingFunctionId
  impact: HabitatImpact
  morph: number
  playing: boolean
  palette: CreaturePalette
  complexity: number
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

const ZONE_COLOR: Record<HumanFunctionZone, string> = {
  nourishment: '#f0b98a',
  rest: '#7fb2c9',
  care: '#e8a59c',
  social: '#a9e2d6',
}

const ZONE_POS: Record<HumanFunctionZone, [number, number]> = {
  nourishment: [0, 0],
  rest: [1, 0],
  care: [0, 1],
  social: [1, 1],
}

/**
 * The habitat as a field of vitality inside the creature: the four traditional
 * human dimensions (nourishment, rest, care, social alliance) live within the
 * organism's membrane, crossed by Le Corbusier's plan and Gilles Clément's
 * garden. The creature is the ambit; the habitat is its interior.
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
      const { mapping: m, correlation: corr, layoutId, gardenId, functionId, impact, morph, playing: live, palette, complexity } = refs.current
      const hue = (FN_HUE[functionId] + m.sound.baseHz) % 360
      const t = Math.min(1, Math.max(0, morph))
      const breath = (Math.sin(time / Math.max(3, m.space.breathSeconds) * Math.PI * 2) + 1) / 2
      const cx = W / 2
      const cy = H / 2
      const base = Math.min(W, H)
      const R = base * (0.41 + m.space.density * 0.06) * (0.97 + breath * 0.03)
      const planW = R * 1.34
      const planH = R * 1.04

      // background
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.8)
      bg.addColorStop(0, `hsla(${hue}, 45%, 10%, 1)`)
      bg.addColorStop(1, '#06080a')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      // landscape: sky band and terrain contours around the ambit
      const sky = ctx.createLinearGradient(0, 0, 0, H * 0.45)
      sky.addColorStop(0, `hsla(${190 + m.space.luminosity * 40}, 35%, 16%, 0.5)`)
      sky.addColorStop(1, 'rgba(6, 8, 10, 0)')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H * 0.45)
      for (let i = 1; i <= 4; i++) {
        ctx.strokeStyle = `rgba(127, 178, 106, ${0.05 + i * 0.02})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.ellipse(cx, cy + H * 0.03, R * (1.15 + i * 0.12), R * (0.9 + i * 0.1), 0, 0, Math.PI * 2)
        ctx.stroke()
      }

      // the creature membrane: the ambit that contains the habitat
      ctx.beginPath()
      const points = 140
      for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2
        const wob = Math.sin(a * 3 + time) * 0.035 + Math.sin(a * 5 - time * 1.2) * 0.025 + Math.sin(a * 9 + time * 1.7) * 0.012
        const rr = R * (1 + wob)
        const x = cx + Math.cos(a) * rr
        const y = cy + Math.sin(a) * rr
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      const body = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R)
      body.addColorStop(0, `hsla(${hue}, 62%, ${13 + m.space.luminosity * 14}%, 0.98)`)
      body.addColorStop(1, `hsla(${hue + 30}, 55%, 10%, 0.9)`)
      ctx.fillStyle = body
      ctx.fill()
      ctx.strokeStyle = `hsla(${hue}, 85%, 72%, ${0.5 + corr.morph * 0.3})`
      ctx.lineWidth = 1.4 + m.space.density * 1.6
      ctx.stroke()

      // the four traditional dimensions inside the creature
      const left = cx - planW / 2
      const top = cy - planH / 2
      const cellW = planW / 2
      const cellH = planH / 2
      for (const [zoneIndex, zone] of HUMAN_FUNCTION_ZONES.entries()) {
        const roomColor = palette.rooms[zoneIndex % palette.rooms.length]!
        const [col, row] = ZONE_POS[zone.id]
        const x = left + col * cellW
        const y = top + row * cellH
        const vitality = impact.zones[zone.id]
        const active = zone.functionId === functionId
        const visible = 0.18 + t * 0.82
        ctx.fillStyle = roomColor
        ctx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6)
        ctx.strokeStyle = active ? palette.accents[0]! : `rgba(233, 236, 239, ${0.08 + t * 0.14})`
        ctx.lineWidth = active ? 2 : 0.8
        ctx.strokeRect(x + 3, y + 3, cellW - 6, cellH - 6)
        ctx.fillStyle = `rgba(233, 236, 239, ${0.35 + t * 0.5})`
        ctx.font = '8.5px "IBM Plex Mono", monospace'
        ctx.fillText(zone.label.en.toUpperCase(), x + 8, y + 14)
        ctx.fillStyle = palette.accents[1]!
        ctx.font = '600 13px "IBM Plex Mono", monospace'
        ctx.fillText(`${Math.round(vitality * 100)}%`, x + 8, y + 28)
        if (active) {
          const pulse = (Math.sin(time * 2) + 1) / 2
          ctx.strokeStyle = `${palette.accents[0]}${Math.round(60 + pulse * 120).toString(16).padStart(2, '0')}`
          ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2)
        }
      }

      // house walls with door openings and furniture, so the rooms read as a dwelling
      ctx.save()
      ctx.lineWidth = 2
      for (const [zoneIndex, zone] of HUMAN_FUNCTION_ZONES.entries()) {
        const roomColor = palette.rooms[zoneIndex % palette.rooms.length]!
        const [col, row] = ZONE_POS[zone.id]
        const x = left + col * cellW + 6
        const y = top + row * cellH + 6
        const w = cellW - 12
        const h = cellH - 12
        const door = Math.min(26, w * 0.3)
        ctx.strokeStyle = `rgba(233, 236, 239, ${0.25 + t * 0.35})`
        const seg = (x1: number, y1: number, x2: number, y2: number): void => {
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        }
        // top and bottom walls, with a door on the inner vertical side
        seg(x, y, x + w / 2 - door / 2, y)
        seg(x + w / 2 + door / 2, y, x + w, y)
        seg(x, y + h, x + w, y + h)
        seg(x, y, x, y + h)
        seg(x + w, y, x + w, y + h)
        // door leaf + arc
        const dx = x + w / 2
        ctx.beginPath()
        ctx.arc(dx, y, door / 2, 0, Math.PI)
        ctx.stroke()
        // furniture
        const fx = x + w / 2
        const fy = y + h * 0.62
        ctx.strokeStyle = zone.functionId === functionId ? palette.accents[1]! : `rgba(233, 236, 239, ${0.16 + t * 0.2})`
        if (zone.id === 'nourishment') {
          ctx.beginPath()
          ctx.arc(fx, fy, Math.min(14, w * 0.12), 0, Math.PI * 2)
          ctx.stroke()
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2
            ctx.beginPath()
            ctx.arc(fx + Math.cos(a) * w * 0.18, fy + Math.sin(a) * w * 0.18, 2, 0, Math.PI * 2)
            ctx.stroke()
          }
        } else if (zone.id === 'rest') {
          ctx.strokeRect(fx - w * 0.18, fy - h * 0.12, w * 0.36, h * 0.24)
          ctx.beginPath()
          ctx.moveTo(fx - w * 0.18, fy - h * 0.04)
          ctx.lineTo(fx + w * 0.18, fy - h * 0.04)
          ctx.stroke()
        } else if (zone.id === 'care') {
          ctx.beginPath()
          ctx.arc(fx, fy, Math.min(12, w * 0.1), Math.PI, Math.PI * 2)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(fx, fy - Math.min(12, w * 0.1) * 0.4, 3, 0, Math.PI * 2)
          ctx.stroke()
        } else {
          ctx.beginPath()
          ctx.arc(fx, fy, Math.min(13, w * 0.11), 0, Math.PI * 2)
          ctx.stroke()
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2
            ctx.beginPath()
            ctx.arc(fx + Math.cos(a) * w * 0.2, fy + Math.sin(a) * w * 0.2, 1.8, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
      }
      ctx.restore()

      // Le Corbusier plan features, revealed by the morph inside the body
      ctx.save()
      ctx.globalAlpha = 0.2 + t * 0.8
      if (layoutId === 'unite') {
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.55)'
        ctx.lineWidth = 1
        for (let i = 1; i < 4; i++) {
          ctx.beginPath()
          ctx.moveTo(left + (planW / 4) * i, top)
          ctx.lineTo(left + (planW / 4) * i, top + planH)
          ctx.stroke()
        }
        ctx.fillStyle = 'rgba(240, 185, 138, 0.3)'
        ctx.fillRect(left + planW * 0.04, cy + planH * 0.32, planW * 0.92, planH * 0.1)
      } else if (layoutId === 'villa') {
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.55)'
        for (let i = 1; i < 5; i++) {
          for (let j = 1; j < 4; j++) {
            ctx.beginPath()
            ctx.arc(left + (planW / 5) * i, top + (planH / 4) * j, 2, 0, Math.PI * 2)
            ctx.stroke()
          }
        }
        ctx.beginPath()
        ctx.arc(left + planW * 0.38, cy, planW * 0.18, -Math.PI / 2, Math.PI / 2)
        ctx.stroke()
        ctx.fillStyle = 'rgba(127, 178, 201, 0.4)'
        ctx.fillRect(left + 8, top + 8, planW - 16, 4)
      } else if (layoutId === 'roof') {
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.5)'
        ctx.strokeRect(left + 8, top + 8, planW - 16, planH - 16)
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = 'rgba(127, 178, 106, 0.35)'
          ctx.fillRect(left + 14 + i * (planW / 5), top + planH * 0.72, planW / 8, planH * 0.16)
        }
      } else {
        // Modulor: human scale inside the ambit
        const figX = cx
        const figH = planH * 0.62
        const figTop = cy - figH / 2
        ctx.strokeStyle = `hsla(${hue}, 60%, 72%, 0.7)`
        ctx.beginPath()
        ctx.arc(figX, figTop + figH * 0.09, planH * 0.035, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(figX, figTop + figH * 0.16)
        ctx.lineTo(figX, figTop + figH * 0.56)
        ctx.moveTo(figX - planW * 0.06, figTop + figH * 0.3)
        ctx.lineTo(figX + planW * 0.06, figTop + figH * 0.3)
        ctx.moveTo(figX, figTop + figH * 0.56)
        ctx.lineTo(figX - planW * 0.05, figTop + figH * 0.88)
        ctx.moveTo(figX, figTop + figH * 0.56)
        ctx.lineTo(figX + planW * 0.05, figTop + figH * 0.88)
        ctx.stroke()
        ctx.fillStyle = 'rgba(233, 236, 239, 0.55)'
        ctx.font = '7px "IBM Plex Mono", monospace'
        ctx.fillText('2.26 m', left - 2, top - 4)
        ctx.fillText('1.83 m', left - 2, top + planH + 10)
      }
      ctx.restore()

      // vitality flowing from the creature into the traditional dimensions
      for (let i = 0; i < 60 + Math.round(complexity * 90); i++) {
        const zone = HUMAN_FUNCTION_ZONES[i % HUMAN_FUNCTION_ZONES.length]!
        const [col, row] = ZONE_POS[zone.id]
        const tx = left + col * cellW + cellW / 2
        const ty = top + row * cellH + cellH / 2
        const phase = (time * 0.25 + i * 0.11) % 1
        const x = cx + (tx - cx) * phase
        const y = cy + (ty - cy) * phase
        ctx.fillStyle = `${palette.accents[i % palette.accents.length]}${Math.round(40 + (1 - phase) * 150).toString(16).padStart(2, '0')}`
        ctx.beginPath()
        ctx.arc(x, y, 0.8 + (1 - phase) * 1.2, 0, Math.PI * 2)
        ctx.fill()
      }

      // Gilles Clément garden at the edge of the ambit
      const garden = corr.gardens[gardenId]
      if (gardenId === 'mouvement') {
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2 + Math.sin(i * 1.7) * 0.5
          const rr = R * (0.86 + ((i * 7) % 10) / 60) * (0.9 + garden * 0.15)
          const x = cx + Math.cos(a) * rr
          const y = cy + Math.sin(a) * rr
          ctx.fillStyle = `${GARDEN_COLOR.mouvement}${Math.round(50 + garden * 120).toString(16).padStart(2, '0')}`
          ctx.beginPath()
          ctx.arc(x, y, 1.6 + garden * 3, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (gardenId === 'tiers') {
        ctx.strokeStyle = `${GARDEN_COLOR.tiers}aa`
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2
          ctx.beginPath()
          ctx.moveTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94)
          ctx.lineTo(cx + Math.cos(a) * R * (1.02 + garden * 0.08), cy + Math.sin(a) * R * (1.02 + garden * 0.08))
          ctx.stroke()
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const a0 = (i / 8) * Math.PI * 2
          ctx.strokeStyle = `${GARDEN_COLOR.planetaire}77`
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(cx + Math.cos(a0) * R * 1.02, cy + Math.sin(a0) * R * 1.02)
          ctx.stroke()
        }
        ctx.strokeStyle = `${GARDEN_COLOR.planetaire}bb`
        ctx.beginPath()
        ctx.arc(cx, cy, R * 0.95, 0, Math.PI * 2)
        ctx.stroke()
      }

      // landscape around the ambit: trees, beds and a path (Clément)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + Math.sin(i * 2.3) * 0.3
        const rr = R * (1.14 + ((i * 5) % 7) / 60)
        const tx = cx + Math.cos(a) * rr
        const ty = cy + Math.sin(a) * rr * 0.85
        const size = 4 + (i % 3) * 2 + garden * 3
        ctx.strokeStyle = 'rgba(233, 236, 239, 0.25)'
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(tx, ty + size * 0.9)
        ctx.stroke()
        ctx.fillStyle = `${GARDEN_COLOR[gardenId]}${Math.round(50 + garden * 130).toString(16).padStart(2, '0')}`
        ctx.beginPath()
        ctx.arc(tx, ty, size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = 'rgba(233, 236, 239, 0.14)'
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.ellipse(cx, cy + H * 0.02, R * 1.12, R * 0.9, 0, Math.PI * 0.15, Math.PI * 1.4)
      ctx.stroke()
      ctx.setLineDash([])

      // labels
      ctx.fillStyle = 'rgba(233, 236, 239, 0.5)'
      ctx.font = '8.5px "IBM Plex Mono", monospace'
      ctx.fillText(`ambito ${Math.round(corr.morph * 100)}% · ${layoutId} × ${gardenId}`, 8, H - 8)
      ctx.fillStyle = GARDEN_COLOR[gardenId]
      ctx.fillText(`Clément · ${gardenId} ${Math.round(garden * 100)}%`, 8, 14)

      if (live) {
        ctx.fillStyle = `hsla(${hue}, 90%, 70%, 0.9)`
        ctx.beginPath()
        ctx.arc(W - 18, 16, 4, 0, Math.PI * 2)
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
    <div className="cr-ambit-canvas">
      <canvas ref={canvas} />
    </div>
  )
}
