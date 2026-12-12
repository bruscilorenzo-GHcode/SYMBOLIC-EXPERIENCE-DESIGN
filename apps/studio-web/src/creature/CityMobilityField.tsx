import { useEffect, useRef } from 'react'
import type {
  CityMobilityMapping,
  CreatureMapping,
  CreaturePalette,
  LivingFunctionId,
} from '@aura-spec/creature'
import { STREET_CONTEXT } from '@aura-spec/creature'

interface CityMobilityFieldProps {
  mapping: CreatureMapping
  mobility: CityMobilityMapping
  functionId: LivingFunctionId
  palette: CreaturePalette
  complexity: number
}

interface Car {
  lane: number
  t: number
  speed: number
  type: 'bus' | 'auto' | 'car' | 'scooter'
  stop: number
}

/**
 * MG Road, Bengaluru — seen as a street map with the human in the middle of
 * the traffic. Colours follow the creature; density, speed and traffic
 * stuttering follow its complexity and mobility metrics.
 */
export function CityMobilityField({ mapping, mobility, functionId, palette, complexity }: CityMobilityFieldProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const refs = useRef({ mapping, mobility, functionId, palette, complexity })
  refs.current = { mapping, mobility, functionId, palette, complexity }

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const ctx = element.getContext('2d')
    if (!ctx) return
    let frame = 0
    let time = 0
    const cars: Car[] = []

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

    // road axis: bottom-left → top-right (MG Road)
    const A = { x: 0.08, y: 0.92 }
    const B = { x: 0.92, y: 0.1 }
    const point = (t: number, offset: number): [number, number] => {
      const x = A.x + (B.x - A.x) * t
      const y = A.y + (B.y - A.y) * t
      const dx = B.x - A.x
      const dy = B.y - A.y
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len
      const ny = dx / len
      return [x + nx * offset, y + ny * offset]
    }

    const draw = (): void => {
      const rect = element.getBoundingClientRect()
      const W = rect.width
      const H = rect.height
      const { mapping: m, mobility: mo, palette: pal, complexity: cx } = refs.current

      ctx.fillStyle = '#0b0a18'
      ctx.fillRect(0, 0, W, H)

      // city blocks (subtle)
      ctx.fillStyle = 'rgba(233, 236, 239, 0.03)'
      for (let gx = 0; gx < 7; gx++) {
        for (let gy = 0; gy < 5; gy++) {
          if ((gx + gy) % 3 === 0) continue
          ctx.fillRect((gx / 7) * W + 6, (gy / 5) * H + 6, W / 7 - 12, H / 5 - 12)
        }
      }

      // road surface
      ctx.strokeStyle = '#26223f'
      ctx.lineWidth = Math.max(18, W * 0.055)
      ctx.beginPath()
      ctx.moveTo(A.x * W, A.y * H)
      ctx.lineTo(B.x * W, B.y * H)
      ctx.stroke()

      // lane markings
      ctx.strokeStyle = `${pal.accents[1]}aa`
      ctx.lineWidth = 1
      for (const off of [-0.035, 0.035]) {
        ctx.beginPath()
        for (let i = 0; i <= 40; i++) {
          const [x, y] = point(i / 40, off)
          if (i === 0) ctx.moveTo(x * W, y * H)
          else ctx.lineTo(x * W, y * H)
        }
        ctx.stroke()
      }
      // metro line
      ctx.strokeStyle = `${pal.accents[0]}88`
      ctx.setLineDash([6, 5])
      ctx.lineWidth = 1.4
      ctx.beginPath()
      const offs: Array<[number, number]> = [point(0, 0.12), point(1, 0.12)]
      ctx.moveTo(offs[0]![0] * W, offs[0]![1] * H)
      ctx.lineTo(offs[1]![0] * W, offs[1]![1] * H)
      ctx.stroke()
      ctx.setLineDash([])

      // junctions
      const junctions = [
        { t: 0.18, label: STREET_CONTEXT.landmarks[1]!.en },
        { t: 0.52, label: STREET_CONTEXT.landmarks[0]!.en },
        { t: 0.84, label: STREET_CONTEXT.landmarks[2]!.en },
      ]
      for (const junction of junctions) {
        const [x, y] = point(junction.t, 0)
        ctx.fillStyle = '#1d1a33'
        ctx.strokeStyle = `${pal.rooms[3]}cc`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(x * W, y * H, Math.max(9, W * 0.016), 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = 'rgba(233, 236, 239, 0.7)'
        ctx.font = '7px "IBM Plex Mono", monospace'
        ctx.fillText(junction.label, x * W + 10, y * H - 8)
      }

      // MG Road label
      ctx.fillStyle = pal.accents[1]!
      ctx.font = '700 9px "IBM Plex Mono", monospace'
      ctx.save()
      ctx.translate(W * 0.62, H * 0.45)
      ctx.rotate(-Math.atan2(B.y - A.y, B.x - A.x))
      ctx.fillText('MG ROAD · BENGALURU', 0, -14)
      ctx.restore()
      ctx.fillStyle = 'rgba(233, 236, 239, 0.45)'
      ctx.font = '7px "IBM Plex Mono", monospace'
      ctx.fillText(`${STREET_CONTEXT.city.en} · ${teLabel(mo)}`, 8, 14)

      // vehicles
      const target = Math.round(8 + mo.throughput * 26 + cx * 14)
      while (cars.length < target) {
        const type: Car['type'] = ['bus', 'auto', 'car', 'scooter'][Math.floor(Math.random() * 4)] as Car['type']
        cars.push({
          lane: type === 'bus' ? -0.07 : type === 'auto' ? -0.025 : type === 'car' ? 0.025 : 0.07,
          t: Math.random(),
          speed: (0.001 + mo.throughput * 0.004) * (0.6 + Math.random() * 0.8) * (0.6 + cx),
          type,
          stop: 0,
        })
      }
      if (cars.length > target) cars.length = target

      for (const car of cars) {
        if (car.stop > 0) car.stop -= 1
        else if (Math.random() < (mo.waitSeconds / 90) * 0.015) car.stop = 8 + Math.round(mo.waitSeconds / 6)
        if (car.stop <= 0) car.t = (car.t + car.speed) % 1
        const [x, y] = point(car.t, car.lane)
        const px = x * W
        const py = y * H
        const color = car.type === 'bus' ? pal.rooms[0] : car.type === 'auto' ? pal.rooms[1] : car.type === 'car' ? pal.rooms[2] : pal.accents[2]
        ctx.fillStyle = color!
        if (car.type === 'bus') {
          ctx.fillRect(px - 5, py - 3, 10, 6)
          ctx.fillStyle = pal.human
          for (let i = 0; i < 3; i++) ctx.fillRect(px - 4 + i * 3, py - 1.5, 1.4, 1.4)
        } else if (car.type === 'car') {
          ctx.fillRect(px - 3.5, py - 2, 7, 4)
        } else if (car.type === 'auto') {
          ctx.beginPath()
          ctx.moveTo(px - 3, py + 2)
          ctx.lineTo(px + 3, py + 2)
          ctx.lineTo(px, py - 3)
          ctx.closePath()
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(px, py, 1.8, 0, Math.PI * 2)
          ctx.fill()
        }
        if (m.sound.stab > 0.5 && Math.random() < m.sound.clusterRate * 0.01) {
          ctx.strokeStyle = pal.accents[0]!
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(px - 6, py)
          ctx.lineTo(px + 6, py)
          ctx.stroke()
        }
      }

      // the human in the middle of the traffic
      const [hx, hy] = point(0.45, 0)
      const angle = Math.atan2(B.y - A.y, B.x - A.x) - (55 + m.sound.stab * 35) * Math.PI / 360
      const spread = ((55 + m.sound.stab * 35) * Math.PI) / 180
      const hxW = hx * W
      const hyH = hy * H
      ctx.fillStyle = `${pal.human.replace('hsl', 'hsla').replace(')', `, 0.18)`)}`
      ctx.beginPath()
      ctx.moveTo(hxW, hyH)
      ctx.arc(hxW, hyH, Math.min(W, H) * 0.16, angle, angle + spread)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = pal.human
      ctx.beginPath()
      ctx.arc(hxW, hyH, 4 + cx * 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = pal.human
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(hxW, hyH)
      ctx.lineTo(hxW + Math.cos(angle + spread / 2) * 16, hyH + Math.sin(angle + spread / 2) * 16)
      ctx.stroke()
      ctx.fillStyle = 'rgba(233, 236, 239, 0.75)'
      ctx.font = '7px "IBM Plex Mono", monospace'
      ctx.fillText('HUMAN IN TRAFFIC', hxW + 8, hyH + 12)

      // pedestrians on the sidewalks
      const peds = Math.min(20, Math.round(6 + mo.coverage * 16))
      for (let i = 0; i < peds; i++) {
        const t = (i / peds + time * 0.01) % 1
        const off = i % 2 === 0 ? 0.11 : -0.11
        const [x, y] = point(t, off)
        ctx.fillStyle = `${pal.human}aa`
        ctx.beginPath()
        ctx.arc(x * W, y * H, 1.4, 0, Math.PI * 2)
        ctx.fill()
      }

      // resilience: alternate route
      if (mo.resilience > 0.45) {
        ctx.strokeStyle = `${pal.accents[2]}88`
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.moveTo(A.x * W, A.y * H)
        ctx.quadraticCurveTo(W * 0.32, H * 0.2, B.x * W, B.y * H)
        ctx.stroke()
        ctx.setLineDash([])
      }

      ctx.fillStyle = 'rgba(233, 236, 239, 0.55)'
      ctx.font = '8px "IBM Plex Mono", monospace'
      ctx.fillText(
        `throughput ${Math.round(mo.throughput * 100)} · sharing ${Math.round(mo.sharing * 100)} · wait ${mo.waitSeconds}s · complexity ${Math.round(cx * 100)}%`,
        8,
        H - 8,
      )

      time += 0.016
      frame = window.requestAnimationFrame(draw)
    }

    function teLabel(mo: CityMobilityMapping): string {
      return mo.throughput > 0.6 ? 'peak hour' : mo.waitSeconds > 40 ? 'slow traffic' : 'flowing'
    }

    frame = window.requestAnimationFrame(draw)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="cr-city-field">
      <canvas ref={canvas} />
    </div>
  )
}
