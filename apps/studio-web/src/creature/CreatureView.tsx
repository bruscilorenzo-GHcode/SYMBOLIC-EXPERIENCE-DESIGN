import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CREATURE_ORGANISMS,
  CREATURE_PARAMETERS,
  CROSS_ONTOLOGY,
  creatureMapping,
  organismById,
  type CreatureParameterId,
  type CreatureParameters,
  type OrganismId,
} from '@aura-spec/creature'
import { useStudioStore } from '../state/store'
import { SystemBar } from '../system/SystemBar'
import { CreatureField } from './CreatureField'
import { CreatureAudition } from './creatureAudition'
import './creature.css'

const SPACE_LABELS: Record<string, { it: string; en: string }> = {
  stimulation: { it: 'Stimolazione', en: 'Stimulation' },
  immersion: { it: 'Immersione', en: 'Immersion' },
  luminosity: { it: 'Luminosità', en: 'Luminosity' },
  density: { it: 'Densità', en: 'Density' },
  aperture: { it: 'Apertura', en: 'Aperture' },
  breath: { it: 'Respiro', en: 'Breath' },
  glitch: { it: 'Glitch', en: 'Glitch' },
  growth: { it: 'Crescita', en: 'Growth' },
}

const SOUND_LABELS: Record<string, { it: string; en: string }> = {
  baseHz: { it: 'Fondamentale', en: 'Fundamental' },
  tuning: { it: 'Intonazione', en: 'Tuning' },
  drift: { it: 'Deriva', en: 'Drift' },
  voices: { it: 'Voci', en: 'Voices' },
  glitchRate: { it: 'Glitch/sec', en: 'Glitch/sec' },
  drums: { it: 'Percussione', en: 'Drums' },
  tempo: { it: 'Tempo', en: 'Tempo' },
  breath: { it: 'Respiro', en: 'Breath' },
}

const PARAMETER_LABELS: Record<CreatureParameterId, { it: string; en: string }> = Object.fromEntries(
  CREATURE_PARAMETERS.map((spec) => [spec.id, spec.label]),
) as Record<CreatureParameterId, { it: string; en: string }>

export function CreatureView() {
  const lang = useStudioStore((s) => s.lang)
  const [organismId, setOrganismId] = useState<OrganismId>('embryo')
  const [parameters, setParameters] = useState<CreatureParameters>(() => ({ ...organismById('embryo').parameters }))
  const [playing, setPlaying] = useState(false)
  const audition = useRef<CreatureAudition | null>(null)

  const organism = organismById(organismId)
  const mapping = useMemo(() => creatureMapping(parameters), [parameters])
  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const pick = (value: { it: string; en: string }): string => (lang === 'it' ? value.it : value.en)

  useEffect(() => () => audition.current?.stop(), [])

  useEffect(() => {
    if (playing) audition.current?.update(mapping.sound)
  }, [mapping, playing])

  const selectOrganism = (id: OrganismId): void => {
    setOrganismId(id)
    setParameters({ ...organismById(id).parameters })
  }

  const setParameter = (id: CreatureParameterId, value: number): void => {
    setParameters((current) => ({ ...current, [id]: value }))
  }

  const toggleAudio = async (): Promise<void> => {
    if (playing) {
      audition.current?.stop()
      setPlaying(false)
      return
    }
    try {
      const engine = audition.current ?? new CreatureAudition()
      audition.current = engine
      await engine.start(mapping.sound)
      setPlaying(true)
    } catch {
      setPlaying(false)
    }
  }

  const reset = (): void => {
    setParameters({ ...organism.parameters })
  }

  const pct = (value: number): string => `${Math.round(value * 100)}%`

  return (
    <div className="cr-shell" lang={lang}>
      <SystemBar place="creature" />
      <div className="cr-body">
        <aside className="cr-rail">
          <p className="cr-eyebrow">SED · {t('parametrica', 'parametrics')}</p>
          <h1>°Space as a living creature°</h1>
          <p className="cr-lede">
            {t(
              'Non uno spazio modulare a gradi di intensità, ma un organismo: la stimolazione, l’immersione e il suono seguono metabolismo, membrana, polso, tessuto, irritabilità, rigenerazione, simbiosi e crescita.',
              'Not a modular space with degrees of intensity, but an organism: stimulation, immersion and sound follow metabolism, membrane, pulse, tissue, irritability, regeneration, symbiosis and growth.',
            )}
          </p>
          <div className="cr-organisms" role="group" aria-label={t('Organismi', 'Organisms')}>
            {CREATURE_ORGANISMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={organismId === item.id ? 'is-active' : ''}
                aria-pressed={organismId === item.id}
                onClick={() => selectOrganism(item.id)}
              >
                {pick(item.name)}
              </button>
            ))}
          </div>
          <div className="cr-sliders">
            {CREATURE_PARAMETERS.map((spec) => (
              <label key={spec.id} className="cr-slider">
                <span>
                  <b>{pick(spec.label)}</b>
                  <em>{Math.round(parameters[spec.id] * 100)}</em>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={parameters[spec.id]}
                  onChange={(event) => setParameter(spec.id, Number(event.target.value))}
                />
                <small>
                  {pick(spec.low)} — {pick(spec.high)}
                </small>
              </label>
            ))}
          </div>
          <div className="cr-actions">
            <button type="button" className={`cr-listen${playing ? ' is-playing' : ''}`} onClick={() => void toggleAudio()} aria-pressed={playing}>
              <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
              {playing ? t('Silenzia', 'Silence') : t('Ascolta', 'Listen')}
            </button>
            <button type="button" className="cr-reset" onClick={reset}>
              {t('Ripristina l’organismo', 'Reset the organism')}
            </button>
          </div>
        </aside>

        <main className="cr-stage">
          <div className="cr-stage-head">
            <strong>{pick(organism.name)}</strong>
            <span>{pick(organism.motto)}</span>
          </div>
          <CreatureField
            mapping={mapping}
            playing={playing}
            label={t('Campo dell’organismo', 'Organism field')}
          />
          <p className="cr-stage-note">
            {t(
              'Il corpo respira: la membrana si apre, il tessuto si addensa, il glitch è un riflesso. Il suono non segue regole armoniche: intonazione microtonale, deriva continua, percussione minima tech-glitch e house.',
              'The body breathes: the membrane opens, the tissue thickens, glitch is a reflex. The sound follows no harmonic rules: microtonal tuning, continuous drift, minimal tech-glitch and house percussion.',
            )}
          </p>
        </main>

        <aside className="cr-readout" aria-label={t('Lettura parametrica', 'Parametric readout')}>
          <p className="cr-eyebrow">{t('Spazio', 'Space')}</p>
          <dl className="cr-grid">
            <div><dt>{pick(SPACE_LABELS.stimulation!)}</dt><dd>{pct(mapping.space.stimulation)}</dd></div>
            <div><dt>{pick(SPACE_LABELS.immersion!)}</dt><dd>{pct(mapping.space.immersion)}</dd></div>
            <div><dt>{pick(SPACE_LABELS.luminosity!)}</dt><dd>{pct(mapping.space.luminosity)}</dd></div>
            <div><dt>{pick(SPACE_LABELS.density!)}</dt><dd>{pct(mapping.space.density)}</dd></div>
            <div><dt>{pick(SPACE_LABELS.aperture!)}</dt><dd>{pct(mapping.space.aperture)}</dd></div>
            <div><dt>{pick(SPACE_LABELS.breath!)}</dt><dd>{mapping.space.breathSeconds.toFixed(1)} s</dd></div>
            <div><dt>{pick(SPACE_LABELS.glitch!)}</dt><dd>{pct(mapping.space.glitch)}</dd></div>
            <div><dt>{pick(SPACE_LABELS.growth!)}</dt><dd>{pct(mapping.space.growthRate)}</dd></div>
          </dl>

          <p className="cr-eyebrow">{t('Suono', 'Sound')}</p>
          <dl className="cr-grid">
            <div><dt>{pick(SOUND_LABELS.baseHz!)}</dt><dd>{mapping.sound.baseHz.toFixed(1)} Hz</dd></div>
            <div><dt>{pick(SOUND_LABELS.voices!)}</dt><dd>{mapping.sound.voiceCount}</dd></div>
            <div><dt>{pick(SOUND_LABELS.drift!)}</dt><dd>{mapping.sound.driftCentsPerSecond.toFixed(1)} ¢/s</dd></div>
            <div><dt>{pick(SOUND_LABELS.glitchRate!)}</dt><dd>{mapping.sound.glitchRate.toFixed(1)}/s</dd></div>
            <div><dt>{pick(SOUND_LABELS.drums!)}</dt><dd>{pct(mapping.sound.drumIntensity)}</dd></div>
            <div><dt>{pick(SOUND_LABELS.tempo!)}</dt><dd>{mapping.sound.tempoBpm} BPM</dd></div>
            <div><dt>{pick(SOUND_LABELS.breath!)}</dt><dd>{mapping.sound.breathSeconds.toFixed(1)} s</dd></div>
          </dl>

          <p className="cr-eyebrow">{pick(SOUND_LABELS.tuning!)} ({t('cents', 'cents')})</p>
          <ul className="cr-tuning">
            {mapping.sound.tuningCents.map((cents) => (
              <li key={cents}>{cents.toFixed(1)}¢</li>
            ))}
          </ul>

          <p className="cr-eyebrow">{t('Cross-ontologia', 'Cross-ontology')}</p>
          <table className="cr-table">
            <thead>
              <tr>
                <th>{t('Organismo', 'Organism')}</th>
                <th>{t('Spazio', 'Space')}</th>
                <th>{t('Suono', 'Sound')}</th>
              </tr>
            </thead>
            <tbody>
              {CROSS_ONTOLOGY.map((row) => (
                <tr key={row.organism}>
                  <td>{pick(PARAMETER_LABELS[row.organism])}</td>
                  <td>{pick(SPACE_LABELS[row.space]!)}</td>
                  <td>{pick(SOUND_LABELS[row.sound]!)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="cr-fine">
            {t(
              'Concept parametrico: nessun dato biologico reale viene misurato. Il System propone, la persona decide.',
              'Parametric concept: no real biological data is measured. The System proposes, the person decides.',
            )}
          </p>
        </aside>
      </div>
      <footer className="sys-credit">
        °Space as a living creature° — {t('concept e design DNA', 'concept and design DNA')} <strong>Lorenzo Brusci</strong> · SED
      </footer>
    </div>
  )
}
