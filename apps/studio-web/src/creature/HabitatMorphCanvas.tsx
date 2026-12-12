import { useEffect, useRef } from 'react'
import type {
  CreatureMapping,
  CreaturePalette,
  CreatureParameters,
  GardenId,
  HabitatCorrelation,
  HabitatImpact,
  HumanFunctionZone,
  LayoutId,
  LivingFunctionId,
  OrganismId,
} from '@aura-spec/creature'
import { HABITAT_ORGANS, HUMAN_FUNCTION_ZONES, habitatOrganForm } from '@aura-spec/creature'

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
  parameters: CreatureParameters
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
      const { mapping: m, correlation: corr, layoutId, gardenId, functionId, impact, morph, playing: live, palette, complexity, organismId: org, parameters: params } = refs.current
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
        ctx.fillText(HABITAT_ORGANS[zone.id].metaphor.en.toUpperCase(), x + 8, y + 14)
        ctx.fillStyle = palette.accents[1]!
        ctx.font = '600 13px "IBM Plex Mono", monospace'
        ctx.fillText(`${Math.round(vitality * 100)}%`, x + 8, y + 28)
        if (active) {
          const pulse = (Math.sin(time * 2) + 1) / 2
          ctx.strokeStyle = `${palette.accents[0]}${Math.round(60 + pulse * 120).toString(16).padStart(2, '0')}`
          ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2)
        }
      }

      // abstract, generative organs: the idea of kitchen/bed/care/social mediated by the creature
      for (const [zoneIndex, zone] of HUMAN_FUNCTION_ZONES.entries()) {
        const [col, row] = ZONE_POS[zone.id]
        const gx = left + col * cellW + cellW / 2
        const gy = top + row * cellH + cellH / 2 + 6
        const gr = Math.min(cellW, cellH) * 0.26
        const form = habitatOrganForm(zone.id, org, params, m)
        const active = zone.functionId === functionId
        const baseColor = palette.rooms[zoneIndex % palette.rooms.length]!
        const accent = palette.accents[zoneIndex % palette.accents.length]!
        const breath = 0.85 + Math.sin(time / Math.max(3, form.breath) * Math.PI * 2) * 0.15
        ctx.save()
        ctx.translate(gx, gy)
        ctx.rotate(time * (0.05 + form.vigor * 0.08))
        ctx.globalAlpha = active ? 0.95 : 0.6 + t * 0.25
        if (form.organ === 'cocoon') {
          for (let layer = 0; layer < 3; layer++) {
            const rr = gr * (1 - layer * 0.2) * breath
            ctx.strokeStyle = layer === 0 ? accent : baseColor
            ctx.lineWidth = 1.2
            ctx.beginPath()
            ctx.ellipse(0, 0, rr, rr * (0.62 + form.aperture * 0.18), 0, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.fillStyle = `${accent}55`
          ctx.beginPath()
          ctx.arc(0, 0, gr * (0.16 + form.aperture * 0.12), 0, Math.PI * 2)
          ctx.fill()
        } else if (form.organ === 'filter') {
          for (let ring = 0; ring < 3; ring++) {
            ctx.strokeStyle = ring === 1 ? accent : baseColor
            ctx.lineWidth = 1.1
            ctx.beginPath()
            ctx.arc(0, ring * 3, gr * (0.9 - ring * 0.22), Math.PI * 1.1, Math.PI * 1.9)
            ctx.stroke()
          }
          for (let p = 0; p < Math.min(14, form.pores); p++) {
            const a = (p / Math.min(14, form.pores)) * Math.PI * 2
            ctx.fillStyle = accent
            ctx.beginPath()
            ctx.arc(Math.cos(a) * gr * 0.75, Math.sin(a) * gr * 0.5, 1.2, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (form.organ === 'bud') {
          ctx.strokeStyle = accent
          ctx.lineWidth = 1.1
          ctx.beginPath()
          ctx.arc(0, 0, gr * 0.42, 0, Math.PI * 2)
          ctx.stroke()
          const daughters = Math.min(6, form.units)
          for (let b = 0; b < daughters; b++) {
            const a = (b / daughters) * Math.PI * 2 + time * 0.2
            const rr = gr * (0.7 + form.aperture * 0.4)
            ctx.fillStyle = `${baseColor}aa`
            ctx.beginPath()
            ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.7, gr * 0.13, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = accent
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7)
            ctx.stroke()
          }
        } else {
          const nodes = Math.min(7, form.units)
          const pts: Array<[number, number]> = []
          for (let n = 0; n < nodes; n++) {
            const a = (n / nodes) * Math.PI * 2 + time * 0.08
            const rr = gr * (0.55 + ((n * 7) % 5) / 20)
            pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.7])
          }
          ctx.strokeStyle = `${accent}88`
          for (let n = 0; n < pts.length; n++) {
            const [x1, y1] = pts[n]!
            const [x2, y2] = pts[(n + 1) % pts.length]!
            ctx.beginPath()
            ctx.moveTo(x1, y1)
            ctx.lineTo(x2, y2)
            ctx.stroke()
          }
          for (const [px, py] of pts) {
            ctx.fillStyle = baseColor
            ctx.beginPath()
            ctx.arc(px, py, gr * 0.14, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.fillStyle = accent
          ctx.beginPath()
          ctx.arc(0, 0, gr * 0.12, 0, Math.PI * 2)
          ctx.fill()
        }
        // organism texture flourishes
        if (form.texture === 'filamentous' || form.texture === 'veinous') {
          ctx.strokeStyle = `${accent}66`
          for (let f = 0; f < Math.min(12, form.filaments); f++) {
            const a = (f / Math.min(12, form.filaments)) * Math.PI * 2 + Math.sin(time + f) * 0.2
            ctx.beginPath()
            ctx.moveTo(0, 0)
            ctx.lineTo(Math.cos(a) * gr * 1.15, Math.sin(a) * gr * 0.8)
            ctx.stroke()
          }
        } else if (form.texture === 'cellular' || form.texture === 'swarm') {
          for (let c = 0; c < 9; c++) {
            const a = (c / 9) * Math.PI * 2
            ctx.fillStyle = `${accent}aa`
            ctx.beginPath()
            ctx.arc(Math.cos(a) * gr * 0.95, Math.sin(a) * gr * 0.7, 1.6, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (form.texture === 'crust') {
          ctx.fillStyle = `${baseColor}66`
          for (let c = 0; c < 5; c++) {
            const a = (c / 5) * Math.PI * 2
            ctx.beginPath()
            ctx.ellipse(Math.cos(a) * gr * 0.7, Math.sin(a) * gr * 0.5, gr * 0.22, gr * 0.09, a, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (form.texture === 'capsular') {
          for (let c = 0; c < 3; c++) {
            const a = (c / 3) * Math.PI * 2
            ctx.fillStyle = `${baseColor}aa`
            ctx.beginPath()
            ctx.ellipse(Math.cos(a) * gr * 0.55, Math.sin(a) * gr * 0.4, gr * 0.22, gr * 0.09, a, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (form.texture === 'calcified' || form.texture === 'membranous') {
          ctx.strokeStyle = `${accent}88`
          ctx.beginPath()
          for (let s2 = 0; s2 < 6; s2++) {
            const a = (s2 / 6) * Math.PI * 2
            const px = Math.cos(a) * gr * 0.8
            const py = Math.sin(a) * gr * 0.6
            if (s2 === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.stroke()
        }
        ctx.restore()
      }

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
