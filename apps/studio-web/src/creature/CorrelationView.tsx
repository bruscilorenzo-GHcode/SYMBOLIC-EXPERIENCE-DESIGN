import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CREATURE_ORGANISMS,
  GARDEN_REFERENCES,
  HABITAT_LAYOUTS,
  LIVING_FUNCTIONS,
  applyLivingFunction,
  creatureMapping,
  habitatCorrelation,
  habitatImpact,
  organismById,
  type GardenId,
  type LayoutId,
  type LivingFunctionId,
  type OrganismId,
} from '@aura-spec/creature'
import { useStudioStore } from '../state/store'
import { SystemBar } from '../system/SystemBar'
import { HabitatMorphCanvas } from './HabitatMorphCanvas'
import './correlation.css'

export function CorrelationView() {
  const lang = useStudioStore((s) => s.lang)
  const [organismId, setOrganismId] = useState<OrganismId>('embryo')
  const [functionId, setFunctionId] = useState<LivingFunctionId>('eating')
  const [layoutId, setLayoutId] = useState<LayoutId>('unite')
  const [gardenId, setGardenId] = useState<GardenId>('mouvement')
  const [auto, setAuto] = useState(true)
  const [morph, setMorph] = useState(0.5)
  const elapsed = useRef(0)

  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const pick = (value: { it: string; en: string }): string => (lang === 'it' ? value.it : value.en)

  const organism = organismById(organismId)
  const morphed = useMemo(() => applyLivingFunction(organism.parameters, functionId, 1), [organism, functionId])
  const mapping = useMemo(() => creatureMapping(morphed, { functionId, edmTendency: 0.6 }), [morphed, functionId])
  const impact = useMemo(() => habitatImpact(morphed, mapping), [morphed, mapping])
  const correlation = useMemo(() => habitatCorrelation(morphed, mapping, impact), [morphed, mapping, impact])
  const layout = HABITAT_LAYOUTS.find((item) => item.id === layoutId) ?? HABITAT_LAYOUTS[0]!
  const garden = GARDEN_REFERENCES.find((item) => item.id === gardenId) ?? GARDEN_REFERENCES[0]!

  useEffect(() => {
    if (!auto) return
    const timer = window.setInterval(() => {
      elapsed.current += 0.12
      setMorph((Math.sin(elapsed.current) + 1) / 2)
    }, 60)
    return () => window.clearInterval(timer)
  }, [auto])

  const pct = (value: number): string => `${Math.round(value * 100)}%`

  return (
    <div className="corr-shell" lang={lang}>
      <SystemBar place="correlation" />
      <div className="corr-body">
        <aside className="corr-rail">
          <p className="corr-eyebrow">SED · {t('finestra di correlazione', 'correlation window')}</p>
          <h1>°Habitat correlation°</h1>
          <p className="corr-lede">
            {t(
              'La creatura e lo spazio umano si cercano: da un lato l’organismo, dall’altro i layout di Le Corbusier e il giardino di Gilles Clément. Il morphing rende visibile la condizione spaziale che il corpo può abitare.',
              'The creature and the human space seek each other: on one side the organism, on the other Le Corbusier’s layouts and Gilles Clément’s garden. The morphing makes visible the spatial condition the body can inhabit.',
            )}
          </p>
          <p className="corr-eyebrow">{t('Organismo', 'Organism')}</p>
          <div className="corr-chips">
            {CREATURE_ORGANISMS.map((item) => (
              <button key={item.id} type="button" className={organismId === item.id ? 'is-active' : ''} onClick={() => setOrganismId(item.id)}>
                {pick(item.name)}
              </button>
            ))}
          </div>
          <p className="corr-eyebrow">{t('Funzione vitale', 'Living function')}</p>
          <div className="corr-chips corr-chips--fn">
            {LIVING_FUNCTIONS.map((item) => (
              <button key={item.id} type="button" className={functionId === item.id ? 'is-active' : ''} onClick={() => setFunctionId(item.id)}>
                {pick(item.label)}
              </button>
            ))}
          </div>
          <p className="corr-eyebrow">{t('Layout architettonico', 'Architectural layout')} · Le Corbusier</p>
          <div className="corr-list">
            {HABITAT_LAYOUTS.map((item) => (
              <button key={item.id} type="button" className={layoutId === item.id ? 'is-active' : ''} onClick={() => setLayoutId(item.id)}>
                <strong>{pick(item.label)}</strong>
                <small>{pick(item.reference)}</small>
                <b>{pct(correlation.layouts[item.id])}</b>
              </button>
            ))}
          </div>
          <p className="corr-eyebrow">{t('Giardino', 'Garden')} · Gilles Clément</p>
          <div className="corr-list">
            {GARDEN_REFERENCES.map((item) => (
              <button key={item.id} type="button" className={gardenId === item.id ? 'is-active' : ''} onClick={() => setGardenId(item.id)}>
                <strong>{pick(item.label)}</strong>
                <small>{pick(item.summary)}</small>
                <b>{pct(correlation.gardens[item.id])}</b>
              </button>
            ))}
          </div>
          <label className="corr-auto">
            <input type="checkbox" checked={auto} onChange={(event) => setAuto(event.target.checked)} />
            {t('Morphing automatico', 'Automatic morphing')}
          </label>
          <label className="corr-slider">
            <span>{t('Morphing creatura ↔ spazio', 'Creature ↔ space morphing')}</span>
            <input type="range" min={0} max={1} step={0.01} value={morph} disabled={auto} onChange={(event) => setMorph(Number(event.target.value))} />
          </label>
        </aside>

        <main className="corr-stage">
          <div className="corr-stage-head">
            <strong>{pick(organism.name)} × {pick(layout.label)}</strong>
            <span>{pick(layout.summary)} · {pick(garden.label)}</span>
          </div>
          <HabitatMorphCanvas
            mapping={mapping}
            correlation={correlation}
            layoutId={layoutId}
            gardenId={gardenId}
            organismId={organismId}
            functionId={functionId}
            morph={morph}
            playing
          />
          <p className="corr-note">
            {t(
              'Riferimenti visivi: Le Corbusier — Modulor (1,83 / 2,26 m, sezione aurea), Unité d’Habitation, Cinque punti (pilotis, pianta libera, facciata libera, finestra a nastro, tetto-giardino). Gilles Clément — giardino in movimento, terzo paesaggio, giardino planetario. Il giardino cresce ai margini del layout.',
              'Visual references: Le Corbusier — Modulor (1.83 / 2.26 m, golden section), Unité d’Habitation, Five Points (pilotis, free plan, free façade, ribbon windows, roof garden). Gilles Clément — garden in movement, third landscape, planetary garden. The garden grows at the edges of the layout.',
            )}
          </p>
        </main>

        <aside className="corr-readout">
          <p className="corr-eyebrow">{t('Correlazione', 'Correlation')}</p>
          <p className="corr-morph"><strong>{pct(morph)}</strong> {t('morphing creatura ↔ spazio', 'creature ↔ space morphing')}</p>
          <ul className="corr-bars">
            {HABITAT_LAYOUTS.map((item) => (
              <li key={item.id} className={layoutId === item.id ? 'is-active' : ''}>
                <span>{pick(item.label)}</span>
                <i><b style={{ width: pct(correlation.layouts[item.id]) }} /></i>
                <em>{pct(correlation.layouts[item.id])}</em>
              </li>
            ))}
            {GARDEN_REFERENCES.map((item) => (
              <li key={item.id} className={gardenId === item.id ? 'is-active' : ''}>
                <span>{pick(item.label)}</span>
                <i><b style={{ width: pct(correlation.gardens[item.id]) }} /></i>
                <em>{pct(correlation.gardens[item.id])}</em>
              </li>
            ))}
          </ul>
          <p className="corr-eyebrow">{t('Riferimento attivo', 'Active reference')}</p>
          <p className="corr-ref">
            <strong>{pick(layout.author)}</strong> — {pick(layout.reference)}
          </p>
          <p className="corr-ref">
            <strong>{pick(garden.author)}</strong> — {pick(garden.summary)}
          </p>
          <p className="corr-eyebrow">{t('Habitat', 'Habitat')}</p>
          <ul className="corr-hab">
            <li><span>{t('Comfort', 'Comfort')}</span><b>{pct(impact.comfort)}</b></li>
            <li><span>{t('Privacy', 'Privacy')}</span><b>{pct(impact.privacy)}</b></li>
            <li><span>{t('Condivisione', 'Sharing')}</span><b>{pct(impact.sharing)}</b></li>
            <li><span>{t('Energia', 'Energy')}</span><b>{pct(impact.energy)}</b></li>
          </ul>
          <p className="corr-fine">
            {t(
              'Finestra separata dalla creatura: nessun dato reale, solo correlazioni parametriche reversibili.',
              'Window separate from the creature: no real data, only reversible parametric correlations.',
            )}
          </p>
        </aside>
      </div>
      <footer className="sys-credit">
        °Habitat correlation° — {t('concept e design DNA', 'concept and design DNA')} <strong>Lorenzo Brusci</strong> · SED
      </footer>
    </div>
  )
}
