import { useEffect, useMemo, useState } from 'react'
import { useStudioStore } from '../state/store'
import {
  CLIENT_INTAKE_STORAGE_KEY,
  SED_TEAM_CAPACITY,
  buildIntakeBriefText,
  cadenceLabel,
  cleanReferences,
  countWords,
  defaultClientIntake,
  doseTiming,
  planIntake,
  stageLabel,
  validateIntake,
  type ClientIntake,
  type IntakeCadence,
  type ProjectStage,
} from './model'
import './client-intake.css'

const STAGES: ProjectStage[] = ['idea', 'feasibility', 'design', 'construction', 'other']
const CADENCES: IntakeCadence[] = ['single', 'weekly', 'biweekly']

interface StoredIntake extends ClientIntake {
  referencesText: string
}

function loadStored(): StoredIntake {
  const base = defaultClientIntake()
  try {
    const raw = window.localStorage.getItem(CLIENT_INTAKE_STORAGE_KEY)
    if (!raw) return { ...base, referencesText: '' }
    const parsed = JSON.parse(raw) as Partial<ClientIntake> & { referencesText?: string }
    const references = parsed.references ?? []
    return {
      ...base,
      ...parsed,
      references,
      referencesText: parsed.referencesText ?? references.join('\n'),
    }
  } catch {
    return { ...base, referencesText: '' }
  }
}

/**
 * Dedicated client interaction: briefs arrive in doses that fit the team's
 * declared capacity to metabolise input. Everything is composed locally in
 * the browser; nothing is sent until the client sends it.
 */
export function ClientIntakeSection() {
  const lang = useStudioStore((s) => s.lang)
  const setAppView = useStudioStore((s) => s.setAppView)
  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const [form, setForm] = useState<StoredIntake>(loadStored)
  const [copied, setCopied] = useState(false)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))

  useEffect(() => {
    try {
      window.localStorage.setItem(CLIENT_INTAKE_STORAGE_KEY, JSON.stringify(form))
    } catch {
      // Local-only draft; never block the composer.
    }
  }, [form])

  const input: ClientIntake = useMemo(
    () => ({
      name: form.name,
      email: form.email,
      organisation: form.organisation,
      site: form.site,
      stage: form.stage,
      cadence: form.cadence,
      message: form.message,
      references: cleanReferences([form.referencesText]),
      contextPrepared: form.contextPrepared,
    }),
    [form],
  )

  const plan = useMemo(() => planIntake(input, SED_TEAM_CAPACITY, lang), [input, lang])
  const issues = useMemo(() => validateIntake(input, lang), [input, lang])
  const briefText = useMemo(() => buildIntakeBriefText(input, plan, lang, today), [input, plan, lang, today])

  const update = <K extends keyof StoredIntake>(key: K, value: StoredIntake[K]): void => {
    setForm((current) => ({ ...current, [key]: value }))
    setCopied(false)
  }

  const copyBrief = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(briefText)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const downloadBrief = (): void => {
    const blob = new Blob([briefText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = t('sed-brief-cliente.txt', 'sed-client-brief.txt')
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1200)
  }

  const subject = t(
    `Brief SED · ${input.name.trim() || 'nuovo cliente'}`,
    `SED brief · ${input.name.trim() || 'new client'}`,
  )
  const mailto = `mailto:?${new URLSearchParams({ subject, body: briefText }).toString()}`
  const load = plan.totalUnits
  const loadPercent = Math.min(100, Math.round((load / (SED_TEAM_CAPACITY.slotUnits * Math.max(1, SED_TEAM_CAPACITY.maxSlots))) * 100))
  const firstPercent = plan.doses[0] ? Math.min(100, Math.round((plan.doses[0].units / SED_TEAM_CAPACITY.slotUnits) * 100)) : 0
  const cap = SED_TEAM_CAPACITY

  return (
    <section className="site-clients section-pad" id="clienti">
      <div className="site-clients-head">
        <p className="site-eyebrow">{t('Clienti · come arriva il brief', 'Clients · how a brief arrives')}</p>
        <h2>
          {t('Un brief alla volta,', 'One dose at a time,')}
          <br />
          <em>{t('la misura del team', 'the team’s measure')}</em>
        </h2>
        <p>
          {t(
            'Il team ha una capacità finita di metabolizzare materiali. Il tuo brief arriva in dosi: ogni dose sta nella capienza di uno slot, il resto aspetta il turno successivo. Niente viene riscritto, niente viene trattenuto: il piano si compone qui, nel tuo browser.',
            'The team has a finite capacity to metabolise material. Your brief arrives in doses: each dose fits one slot’s capacity, the rest waits for the next turn. Nothing is rewritten, nothing is held back: the plan is composed here, in your browser.',
          )}
        </p>
      </div>

      <div className="site-clients-grid">
        <aside className="ci-protocol">
          <div className="ci-protocol-block">
            <span className="ci-index">01</span>
            <div>
              <h3>{t('Una dose alla volta', 'One dose at a time')}</h3>
              <p>
                {t(
                  'Scrivi il brief come paragrafi separati da una riga vuota. Il compositore li raggruppa in dosi senza toccare le parole; i riferimenti hanno un costo dichiarato.',
                  'Write the brief as paragraphs separated by a blank line. The composer groups them into doses without touching the words; references have a declared cost.',
                )}
              </p>
            </div>
          </div>
          <div className="ci-protocol-block">
            <span className="ci-index">02</span>
            <div>
              <h3>{t('La capienza del team', 'The team capacity')}</h3>
              <dl className="ci-capacity">
                <div><dt>{t('Unità per slot', 'Units per slot')}</dt><dd>{cap.slotUnits}</dd></div>
                <div><dt>{t('1 parola', '1 word')}</dt><dd>1 {t('unità', 'unit')}</dd></div>
                <div><dt>{t('1 riferimento', '1 reference')}</dt><dd>{cap.referenceUnits} {t('unità', 'units')}</dd></div>
                <div><dt>{t('Riferimenti per slot', 'References per slot')}</dt><dd>{cap.referencesPerSlot}</dd></div>
                <div><dt>{t('Slot massimi per brief', 'Max slots per brief')}</dt><dd>{cap.maxSlots}</dd></div>
              </dl>
              <p className="ci-fine">
                {t(
                  'Capacità dichiarata del protocollo di ascolto, non una prenotazione: il team conferma ogni slot. Se il brief supera gli slot disponibili, il compositore propone una chiamata.',
                  'Declared capacity of the listening protocol, not a booking: the team confirms every slot. If the brief exceeds the available slots, the composer suggests a call.',
                )}
              </p>
            </div>
          </div>
          <div className="ci-protocol-block">
            <span className="ci-index">03</span>
            <div>
              <h3>{t('Porta il tuo Context', 'Bring your Context')}</h3>
              <p>
                {t(
                  'Puoi preparare il tuo set personale di tre file nella porta [4] del Context Workshop, il Playground di SED: solo le tue parole, niente invii.',
                  'You can prepare your personal set of three files in door [4] of the Context Workshop, the SED Playground: your words only, nothing sent.',
                )}
              </p>
              <button type="button" className="ci-link-btn" onClick={() => setAppView('playground')}>
                {t('Apri il Playground', 'Open the Playground')} ↗
              </button>
            </div>
          </div>
        </aside>

        <div className="ci-composer">
          <div className="ci-form-grid">
            <label>
              <span>{t('Nome', 'Name')}</span>
              <input value={form.name} onChange={(event) => update('name', event.target.value)} autoComplete="name" />
            </label>
            <label>
              <span>Email</span>
              <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} autoComplete="email" />
            </label>
            <label>
              <span>{t('Organizzazione', 'Organisation')}</span>
              <input value={form.organisation} onChange={(event) => update('organisation', event.target.value)} />
            </label>
            <label>
              <span>{t('Luogo / sito', 'Site')}</span>
              <input value={form.site} onChange={(event) => update('site', event.target.value)} />
            </label>
            <label>
              <span>{t('Fase del progetto', 'Project stage')}</span>
              <select value={form.stage} onChange={(event) => update('stage', event.target.value as ProjectStage)}>
                {STAGES.map((stage) => (
                  <option key={stage} value={stage}>{stageLabel(stage, lang)}</option>
                ))}
              </select>
            </label>
            <label>
              <span>{t('Ritmo delle dosi', 'Dose cadence')}</span>
              <select value={form.cadence} onChange={(event) => update('cadence', event.target.value as IntakeCadence)}>
                {CADENCES.map((cadence) => (
                  <option key={cadence} value={cadence}>{cadenceLabel(cadence, lang)}</option>
                ))}
              </select>
            </label>
            <label className="ci-span-2">
              <span>
                {t('Il brief', 'The brief')} · {countWords(form.message)} {t('parole', 'words')}
              </span>
              <textarea
                rows={7}
                value={form.message}
                onChange={(event) => update('message', event.target.value)}
                placeholder={t(
                  'Separa i paragrafi con una riga vuota. Racconta programma, luogo, desideri, vincoli: il testo resta esattamente come lo scrivi.',
                  'Separate paragraphs with a blank line. Tell the program, the place, desires, constraints: the text stays exactly as you write it.',
                )}
              />
            </label>
            <label className="ci-span-2">
              <span>{t('Riferimenti · uno per riga', 'References · one per line')}</span>
              <textarea
                rows={3}
                value={form.referencesText}
                onChange={(event) => update('referencesText', event.target.value)}
                placeholder={t(
                  'Link, nomi di documenti o disegni da vedere',
                  'Links, names of documents or drawings to review',
                )}
              />
            </label>
            <label className="ci-check ci-span-2">
              <input
                type="checkbox"
                checked={form.contextPrepared}
                onChange={(event) => update('contextPrepared', event.target.checked)}
              />
              <span>
                {t(
                  'Ho preparato il mio set di tre file nel Context Workshop (porta [4]) e lo porto con me.',
                  'I prepared my set of three files in the Context Workshop (door [4]) and I bring it along.',
                )}
              </span>
            </label>
          </div>

          <div className="ci-plan" aria-live="polite">
            <div className="ci-plan-head">
              <span className="site-eyebrow">{t('Piano delle dosi', 'Dose plan')}</span>
              <span className="ci-plan-total">
                {plan.totalUnits} {t('unità', 'units')} · {plan.slotsNeeded} {t('dosi', 'doses')}
              </span>
            </div>
            <div className="ci-meters">
              <div className="ci-meter">
                <span>{t('Prima dose', 'First dose')} · {plan.doses[0]?.units ?? 0}/{cap.slotUnits}</span>
                <div className="ci-meter-bar"><i style={{ width: `${firstPercent}%` }} /></div>
              </div>
              <div className="ci-meter">
                <span>{t('Carico totale sul protocollo', 'Total load on the protocol')} · {loadPercent}%</span>
                <div className="ci-meter-bar ci-meter-bar--total"><i style={{ width: `${loadPercent}%` }} /></div>
              </div>
            </div>

            {plan.doses.length > 0 ? (
              <ol className="ci-doses">
                {plan.doses.map((dose) => (
                  <li key={dose.index} className={dose.oversized ? 'is-oversized' : ''}>
                    <div className="ci-dose-top">
                      <strong>{t('Dose', 'Dose')} {dose.index}</strong>
                      <span>{dose.units}/{cap.slotUnits} {t('unità', 'units')}</span>
                    </div>
                    <small>
                      {dose.paragraphs.length} {t('paragrafi', 'paragraphs')} · {dose.references.length}/{cap.referencesPerSlot} {t('riferimenti', 'references')} · {doseTiming(dose, input.cadence, lang)}
                    </small>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ci-empty">
                {t('Scrivi il brief: le dosi compaiono qui man mano che il testo cresce.', 'Write the brief: doses appear here as the text grows.')}
              </p>
            )}

            {plan.warnings.length > 0 && (
              <ul className="ci-warnings">
                {plan.warnings.map((warning, index) => <li key={index}>{warning}</li>)}
              </ul>
            )}
          </div>

          <div className="ci-preview">
            <div className="ci-preview-head">
              <span className="site-eyebrow">{t('Brief pronto da inviare', 'Brief ready to send')}</span>
              <button
                type="button"
                className="ci-link-btn"
                onClick={() => {
                  setForm({ ...defaultClientIntake(), referencesText: '' })
                  setCopied(false)
                }}
              >
                {t('Azzera', 'Reset')}
              </button>
            </div>
            <pre className="ci-brief-pre">{briefText}</pre>
            {issues.length > 0 && (
              <ul className="ci-issues">
                {issues.map((issue, index) => <li key={index}>{issue}</li>)}
              </ul>
            )}
            <div className="ci-actions">
              <button type="button" className="site-button site-button--dark" onClick={() => void copyBrief()}>
                {copied ? t('Copiato ✓', 'Copied ✓') : t('Copia il brief', 'Copy the brief')}
              </button>
              <button type="button" className="ci-btn-outline" onClick={downloadBrief}>
                {t('Scarica .txt', 'Download .txt')}
              </button>
              <a className="ci-btn-outline" href={mailto}>
                {t('Apri bozza email', 'Open email draft')} ↗
              </a>
            </div>
            <p className="ci-fine">
              {t(
                'Nessun dato lascia il browser: la bozza resta in questo dispositivo. Il team conferma ogni slot; il brief è una proposta di ascolto, non un contratto.',
                'No data leaves the browser: the draft stays on this device. The team confirms every slot; the brief is a listening proposal, not a contract.',
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
