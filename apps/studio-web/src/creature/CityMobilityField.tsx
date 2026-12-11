import { useEffect, useRef } from 'react'
import type { CityMobilityMapping, CreatureMapping, LivingFunctionId } from '@aura-spec/creature'

interface CityMobilityFieldProps {
  mapping: CreatureMapping
  mobility: CityMobilityMapping
  functionId: LivingFunctionId | null
}

interface Car {
  path: number
  t: number
  speed: number
  shared: boolean
  pause: number
}

/**
 * The city use case: the creature as an optimised ecological function in
 * mobility. Lanes carry agents; sharing makes them cluster, resilience opens
 * alternative paths, glitch makes them wait at nodes.
 */
export function CityMobilityField({ mapping, mobility, functionId }: CityMobilityFieldProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const refs = useRef({ mapping, mobility, functionId })
  refs.current = { mapping, mobility, functionId }

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const context = element.getContext('2d')
    if (!context) return
    let frame = 0
    let time = 0
    const cars: Car[] = []

    const resize = (): void => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const rect = element.getBoundingClientRect()
      element.width = Math.max(1, Math.round(rect.width * dpr))
      element.height = Math.max(1, Math.round(rect.height * dpr))
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(element)

    const lanes = [
      { from: [0.08, 0.3], to: [0.92, 0.3] },
      { from: [0.08, 0.52], to: [0.92, 0.52] },
      { from: [0.08, 0.74], to: [0.92, 0.74] },
      { from: [0.3, 0.1], to: [0.3, 0.92] },
      { from: [0.6, 0.1], to: [0.6, 0.92] },
    ]

    const draw = (): void => {
      const rect = element.getBoundingClientRect()
      const width = rect.width
      const height = rect.height
      const { mapping: m, mobility: mo, functionId: fn } = refs.current
      const throughput = mo.throughput
      const sharing = mo.sharing
      const resilience = mo.resilience
      const wait = mo.waitSeconds

      context.fillStyle = '#07090b'
      context.fillRect(0, 0, width, height)

      // blocks
      context.fillStyle = 'rgba(233, 236, 239, 0.035)'
      for (let gx = 0; gx < 6; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          if ((gx + gy) % 3 === 0) continue
          context.fillRect((gx / 6) * width + 8, (gy / 4) * height + 6, width / 6 - 16, height / 4 - 12)
        }
      }

      // lanes
      context.lineWidth = 1
      for (const lane of lanes) {
        context.strokeStyle = 'rgba(169, 226, 214, 0.18)'
        context.beginPath()
        context.moveTo(lane.from[0]! * width, lane.from[1]! * height)
        context.lineTo(lane.to[0]! * width, lane.to[1]! * height)
        context.stroke()
      }

      // resilience: an alternative diagonal path appears when the tissue can repair
      if (resilience > 0.45) {
        context.strokeStyle = 'rgba(240, 185, 138, 0.35)'
        context.setLineDash([4, 4])
        context.beginPath()
        context.moveTo(0.1 * width, 0.86 * height)
        context.quadraticCurveTo(0.5 * width, 0.62 * height, 0.9 * width, 0.2 * height)
        context.stroke()
        context.setLineDash([])
      }

      // nodes
      for (const lane of lanes) {
        for (const point of [lane.from, lane.to]) {
          context.fillStyle = 'rgba(169, 226, 214, 0.4)'
          context.beginPath()
          context.arc(point[0]! * width, point[1]! * height, 2.2, 0, Math.PI * 2)
          context.fill()
        }
      }

      // agents
      const target = Math.round(8 + throughput * 40)
      while (cars.length < target) {
        const lane = Math.floor(Math.random() * lanes.length)
        cars.push({
          path: lane,
          t: Math.random(),
          speed: 0.0015 + throughput * 0.006 * (0.7 + Math.random() * 0.6),
          shared: Math.random() < sharing,
          pause: 0,
        })
      }
      if (cars.length > target) cars.length = target

      for (const car of cars) {
        // waiting at a node grows with wait time and glitch
        if (car.pause > 0) car.pause -= 1
        else if (Math.random() < (wait / 90) * 0.02) car.pause = 10 + wait
        if (car.pause <= 0) car.t = (car.t + car.speed) % 1
        const lane = lanes[car.path]!
        const x = (lane.from[0]! + (lane.to[0]! - lane.from[0]!) * car.t) * width
        const y = (lane.from[1]! + (lane.to[1]! - lane.from[1]!) * car.t) * height
        const hue = fn === 'sleeping' ? 210 : fn === 'eating' ? 35 : fn === 'reproduction' ? 300 : fn === 'social' ? 160 : 190
        const size = 2 + throughput * 3
        context.fillStyle = `hsla(${hue + (m.sound.baseHz % 40)}, 80%, 65%, ${0.5 + throughput * 0.4})`
        context.beginPath()
        context.arc(x, y, size, 0, Math.PI * 2)
        context.fill()
        if (car.shared) {
          context.strokeStyle = `hsla(${hue}, 80%, 70%, 0.6)`
          context.beginPath()
          context.arc(x, y, size + 4, 0, Math.PI * 2)
          context.stroke()
        }
      }

      context.fillStyle = 'rgba(233, 236, 239, 0.45)'
      context.font = '8px "IBM Plex Mono", monospace'
      context.fillText(
        `throughput ${Math.round(mo.throughput * 100)} · sharing ${Math.round(mo.sharing * 100)} · wait ${mo.waitSeconds}s`,
        8,
        height - 8,
      )
      time += 0.016
      void time
      frame = window.requestAnimationFrame(draw)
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
