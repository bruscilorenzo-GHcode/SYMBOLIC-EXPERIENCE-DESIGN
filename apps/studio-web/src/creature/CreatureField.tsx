import { useEffect, useRef } from 'react'
import type { CreatureMapping, LivingFunctionId } from '@aura-spec/creature'

interface CreatureFieldProps {
  mapping: CreatureMapping
  playing: boolean
  label: string
  functionId: LivingFunctionId | null
}

/**
 * A live organism field: a breathing membrane with tendrils, particles and
 * glitch flashes. It visualises the same parameters that drive the space and
 * the microtonal sound.
 */
export function CreatureField({ mapping, playing, label, functionId }: CreatureFieldProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const mappingRef = useRef(mapping)
  const playingRef = useRef(playing)
  const functionRef = useRef(functionId)
  mappingRef.current = mapping
  playingRef.current = playing
  functionRef.current = functionId

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const context = element.getContext('2d')
    if (!context) return
    let frame = 0
    let time = 0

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

    const draw = (): void => {
      const rect = element.getBoundingClientRect()
      const width = rect.width
      const height = rect.height
      const cx = width / 2
      const cy = height / 2
      const m = mappingRef.current
      const space = m.space
      const mode = functionRef.current
      const breath = (Math.sin((time / Math.max(4, space.breathSeconds)) * Math.PI * 2) + 1) / 2
      const baseRadius = Math.min(width, height) * (0.2 + space.density * 0.1 + breath * 0.02)

      const bg = context.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.7)
      bg.addColorStop(0, `hsla(${200 + space.luminosity * 60}, 60%, ${8 + space.luminosity * 10}%, 1)`)
      bg.addColorStop(1, '#07090b')
      context.fillStyle = bg
      context.fillRect(0, 0, width, height)

      // tendrils: tissue + growth
      const tendrils = 6 + Math.round(space.density * 18)
      context.lineWidth = 1
      for (let index = 0; index < tendrils; index++) {
        const angle = (index / tendrils) * Math.PI * 2 + time * 0.04
        const length = baseRadius * (0.6 + space.growthRate * 1.4) * (0.8 + Math.sin(time * 0.7 + index) * 0.2)
        const control = baseRadius * 0.5
        const x1 = cx + Math.cos(angle) * baseRadius * 0.9
        const y1 = cy + Math.sin(angle) * baseRadius * 0.9
        const x2 = cx + Math.cos(angle + 0.25) * control
        const y2 = cy + Math.sin(angle + 0.25) * control
        const x3 = cx + Math.cos(angle) * length
        const y3 = cy + Math.sin(angle) * length
        context.strokeStyle = `hsla(${160 + space.luminosity * 80}, ${40 + space.growthRate * 40}%, ${28 + space.aperture * 22}%, ${0.25 + space.growthRate * 0.4})`
        context.beginPath()
        context.moveTo(x1, y1)
        context.quadraticCurveTo(x2, y2, x3, y3)
        context.stroke()
      }

      // membrane
      const points = 96
      context.beginPath()
      for (let index = 0; index <= points; index++) {
        const angle = (index / points) * Math.PI * 2
        const wobble =
          Math.sin(angle * 3 + time * 0.10) * baseRadius * 0.05 * (0.4 + space.density) +
          Math.sin(angle * 5 - time * 0.16) * baseRadius * 0.03 * space.aperture
        const radius = baseRadius + wobble
        const x = cx + Math.cos(angle) * radius
        const y = cy + Math.sin(angle) * radius
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
      context.closePath()
      const body = context.createRadialGradient(cx, cy, baseRadius * 0.15, cx, cy, baseRadius)
      body.addColorStop(0, `hsla(${40 + space.luminosity * 30}, ${55 + space.stimulation * 35}%, ${18 + space.luminosity * 22}%, 0.95)`)
      body.addColorStop(1, `hsla(${190 + space.immersion * 90}, 70%, ${10 + space.aperture * 16}%, 0.85)`)
      context.fillStyle = body
      context.fill()
      context.lineWidth = 1 + space.aperture * 2
      context.setLineDash(space.aperture > 0.55 ? [3, 4] : [])
      context.strokeStyle = `hsla(${150 + space.luminosity * 90}, 80%, 70%, ${0.4 + space.aperture * 0.5})`
      context.stroke()
      context.setLineDash([])

      // nucleus and incoming particles (stimulation)
      context.fillStyle = `hsla(${30 + space.luminosity * 40}, 85%, 70%, ${0.5 + breath * 0.4})`
      context.beginPath()
      context.arc(cx, cy, baseRadius * (0.12 + breath * 0.03), 0, Math.PI * 2)
      context.fill()

      const particles = Math.round(space.stimulation * 90)
      for (let index = 0; index < particles; index++) {
        const angle = (index / particles) * Math.PI * 2 + time * (0.2 + space.stimulation * 0.5)
        const inward = mode === 'eating'
        const radius = baseRadius * (1.2 + ((index * 37) % 100) / 100 * 1.8) * (inward ? (1 - ((time * 0.35 + index * 0.13) % 0.7)) : 1)
        const x = cx + Math.cos(angle) * radius
        const y = cy + Math.sin(angle) * radius
        context.fillStyle = `hsla(${180 + (index * 17) % 120}, 80%, 70%, ${0.15 + space.stimulation * 0.4})`
        context.beginPath()
        context.arc(x, y, 0.8 + space.stimulation * 1.6, 0, Math.PI * 2)
        context.fill()
      }

      // glitch: hard flickers when the tissue is irritable
      if (space.glitch > 0.2 && Math.random() < space.glitch * 0.12) {
        const count = 1 + Math.round(space.glitch * 5)
        for (let index = 0; index < count; index++) {
          const w = 4 + Math.random() * 60
          const h = 1 + Math.random() * 4
          const x = Math.random() * width
          const y = Math.random() * height
          context.fillStyle = `hsla(${Math.random() * 360}, 90%, 65%, ${0.25 + Math.random() * 0.4})`
          context.fillRect(x, y, w, h)
        }
      }

      if (mode === 'sleeping') {
        context.fillStyle = 'rgba(5, 6, 8, 0.34)'
        context.fillRect(0, 0, width, height)
      }
      if (mode === 'reproduction') {
        for (let index = 1; index <= 2; index++) {
          const angle = time * 0.25 + index * 2.1
          const radius = baseRadius * (1.5 + index * 0.22) * (0.8 + breath * 0.2)
          const bx = cx + Math.cos(angle) * radius
          const by = cy + Math.sin(angle) * radius
          const size = baseRadius * (0.22 - index * 0.03)
          const bud = context.createRadialGradient(bx, by, 0, bx, by, size)
          bud.addColorStop(0, `hsla(${40 + space.luminosity * 30}, 80%, 65%, 0.9)`)
          bud.addColorStop(1, `hsla(${190 + space.immersion * 90}, 70%, 20%, 0.1)`)
          context.fillStyle = bud
          context.beginPath()
          context.arc(bx, by, size, 0, Math.PI * 2)
          context.fill()
        }
      }
      if (mode === 'social') {
        for (let index = 0; index < 3; index++) {
          const angle = time * 0.2 + (index / 3) * Math.PI * 2
          const radius = baseRadius * 1.55
          const bx = cx + Math.cos(angle) * radius
          const by = cy + Math.sin(angle) * radius
          context.strokeStyle = `hsla(${150 + index * 40}, 70%, 65%, 0.5)`
          context.lineWidth = 1
          context.beginPath()
          context.arc(bx, by, baseRadius * 0.18, 0, Math.PI * 2)
          context.stroke()
        }
      }
      if (playingRef.current) {
        context.fillStyle = `hsla(${40 + space.luminosity * 40}, 90%, 70%, 0.9)`
        context.beginPath()
        context.arc(width - 22, 22, 4 + breath * 2, 0, Math.PI * 2)
        context.fill()
      }

      time += mode === 'sleeping' ? 0.005 : mode === 'eating' ? 0.022 : 0.016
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
      <canvas ref={canvas} aria-label={label} role="img" />
      <span className="cr-field-label">{label}</span>
    </div>
  )
}
