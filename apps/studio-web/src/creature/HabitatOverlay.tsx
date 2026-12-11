import { useEffect, useRef } from 'react'
import type {
  CreatureMapping,
  CreatureParameters,
  HabitatImpact,
  HumanFunctionZone,
  LivingFunctionId,
} from '@aura-spec/creature'
import { HUMAN_FUNCTION_ZONES } from '@aura-spec/creature'

interface HabitatOverlayProps {
  parameters: CreatureParameters
  mapping: CreatureMapping
  impact: HabitatImpact
  functionId: LivingFunctionId | null
  lang: 'it' | 'en'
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
 * The creature over the habitat layout: four rooms for the basic human
 * functions (nourishment, rest, care/reproduction, social alliance) with the
 * creature's influence field pressing on each of them.
 */
export function HabitatOverlay({ parameters, mapping, impact, functionId, lang }: HabitatOverlayProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const refs = useRef({ parameters, mapping, impact, functionId, lang })
  refs.current = { parameters, mapping, impact, functionId, lang }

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
      const { mapping: m, impact: hp, functionId: fn, lang: language } = refs.current
      const pad = 14
      const gap = 10
      const cellW = (width - pad * 2 - gap) / 2
      const cellH = (height - pad * 2 - gap - 18) / 2

      context.fillStyle = '#08090b'
      context.fillRect(0, 0, width, height)

      // plan frame
      context.strokeStyle = 'rgba(233, 236, 239, 0.18)'
      context.lineWidth = 1
      context.strokeRect(pad, pad, width - pad * 2, height - pad * 2 - 18)

      const activeZone = HUMAN_FUNCTION_ZONES.find((zone) => zone.functionId === fn)?.id ?? null

      for (const zone of HUMAN_FUNCTION_ZONES) {
        const [col, row] = ZONE_POS[zone.id]
        const x = pad + col * (cellW + gap)
        const y = pad + row * (cellH + gap)
        const value = hp.zones[zone.id]
        const active = activeZone === zone.id
        context.fillStyle = `${ZONE_COLOR[zone.id]}${Math.round(20 + value * 45).toString(16).padStart(2, '0')}`
        context.fillRect(x, y, cellW, cellH)
        context.strokeStyle = active ? ZONE_COLOR[zone.id] : 'rgba(233, 236, 239, 0.16)'
        context.lineWidth = active ? 2 : 1
        context.strokeRect(x, y, cellW, cellH)
        context.fillStyle = 'rgba(233, 236, 239, 0.82)'
        context.font = '9px "IBM Plex Mono", monospace'
        context.fillText(zone.label[language].toUpperCase(), x + 8, y + 16)
        context.fillStyle = ZONE_COLOR[zone.id]
        context.font = '600 13px "IBM Plex Mono", monospace'
        context.fillText(`${Math.round(value * 100)}%`, x + 8, y + 34)
        context.fillStyle = 'rgba(233, 236, 239, 0.42)'
        context.font = '7.5px "IBM Plex Mono", monospace'
        context.fillText(zone.summary[language].slice(0, 34), x + 8, y + cellH - 8)
      }

      // influence field from the creature over the plan
      const cx = width / 2
      const cy = (height - 18) / 2
      const radius = Math.min(width, height) * (0.18 + hp.comfort * 0.35)
      const breath = (Math.sin(time / Math.max(3, m.space.breathSeconds) * Math.PI * 2) + 1) / 2
      const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, radius * (1 + breath * 0.06))
      const hue = fn === 'sleeping' ? 210 : fn === 'eating' ? 35 : fn === 'reproduction' ? 320 : fn === 'social' ? 165 : 190
      gradient.addColorStop(0, `hsla(${hue}, 80%, 65%, 0.34)`)
      gradient.addColorStop(1, `hsla(${hue}, 80%, 55%, 0)`)
      context.fillStyle = gradient
      context.beginPath()
      context.arc(cx, cy, radius * (1 + breath * 0.06), 0, Math.PI * 2)
      context.fill()

      context.strokeStyle = `hsla(${hue}, 85%, 70%, 0.8)`
      context.lineWidth = 1.5
      context.beginPath()
      context.arc(cx, cy, radius * (0.32 + breath * 0.04), 0, Math.PI * 2)
      context.stroke()

      context.fillStyle = 'rgba(233, 236, 239, 0.6)'
      context.font = '8px "IBM Plex Mono", monospace'
      context.fillText(
        `${language === 'it' ? 'comfort' : 'comfort'} ${Math.round(hp.comfort * 100)} · ${language === 'it' ? 'privacy' : 'privacy'} ${Math.round(hp.privacy * 100)} · ${language === 'it' ? 'sharing' : 'sharing'} ${Math.round(hp.sharing * 100)} · ${language === 'it' ? 'energia' : 'energy'} ${Math.round(hp.energy * 100)}`,
        pad,
        height - 5,
      )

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
    <div className="cr-habitat-field">
      <canvas ref={canvas} />
    </div>
  )
}
