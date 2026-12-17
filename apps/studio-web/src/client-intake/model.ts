export type IntakeLang = 'it' | 'en'
export type IntakeCadence = 'single' | 'weekly' | 'biweekly'
export type ProjectStage = 'idea' | 'feasibility' | 'design' | 'construction' | 'other'

/**
 * Working capacity of the SED team per intake slot. This is a declared
 * protocol capacity, not a live booking calendar: the team confirms every
 * slot. Calibrate these numbers with the team; they are shown transparently
 * to the client in the composer.
 *
 * 1 word = 1 unit; every listed reference/link/document costs referenceUnits.
 */
export interface TeamCapacity {
  slotUnits: number
  referenceUnits: number
  referencesPerSlot: number
  maxSlots: number
}

export const SED_TEAM_CAPACITY: TeamCapacity = {
  slotUnits: 600,
  referenceUnits: 40,
  referencesPerSlot: 3,
  maxSlots: 4,
}

export const CLIENT_INTAKE_STORAGE_KEY = 'sed.client.intake.v1'

export interface ClientIntake {
  name: string
  email: string
  organisation: string
  site: string
  stage: ProjectStage
  cadence: IntakeCadence
  message: string
  references: string[]
  contextPrepared: boolean
}

export interface IntakeDose {
  index: number
  paragraphs: string[]
  references: string[]
  words: number
  units: number
  limit: number
  oversized: boolean
}

export interface IntakePlan {
  doses: IntakeDose[]
  totalUnits: number
  totalWords: number
  totalReferences: number
  fitsOneSlot: boolean
  slotsNeeded: number
  overflowsTeamCapacity: boolean
  oversizedParagraphs: number
  warnings: string[]
  capacity: TeamCapacity
}

export function defaultClientIntake(): ClientIntake {
  return {
    name: '',
    email: '',
    organisation: '',
    site: '',
    stage: 'idea',
    cadence: 'single',
    message: '',
    references: [],
    contextPrepared: false,
  }
}

export function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

/** Split into paragraphs on blank lines; the client's words are never altered. */
export function splitParagraphs(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim()
  if (!normalized) return []
  return normalized
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
}

export function cleanReferences(references: string[]): string[] {
  return references.flatMap((entry) => entry.split('\n')).map((entry) => entry.trim()).filter(Boolean)
}

function emptyDose(index: number, limit: number): IntakeDose {
  return { index, paragraphs: [], references: [], words: 0, units: 0, limit, oversized: false }
}

export function planIntake(
  input: ClientIntake,
  capacity: TeamCapacity = SED_TEAM_CAPACITY,
  lang: IntakeLang = 'it',
): IntakePlan {
  const paragraphs = splitParagraphs(input.message)
  const references = cleanReferences(input.references)
  const doses: IntakeDose[] = []
  let current: IntakeDose | null = null

  const ensureDose = (): IntakeDose => {
    if (!current) {
      current = emptyDose(doses.length + 1, capacity.slotUnits)
      doses.push(current)
    }
    return current
  }

  for (const paragraph of paragraphs) {
    const words = countWords(paragraph)
    const active = current as IntakeDose | null
    if (active && active.paragraphs.length > 0 && active.units + words > capacity.slotUnits) {
      current = null
    }
    const dose = ensureDose()
    dose.paragraphs.push(paragraph)
    dose.words += words
    dose.units += words
    if (words > capacity.slotUnits) dose.oversized = true
  }

  for (const reference of references) {
    let target = doses.find(
      (dose) =>
        dose.references.length < capacity.referencesPerSlot &&
        dose.units + capacity.referenceUnits <= capacity.slotUnits,
    )
    if (!target) {
      current = null
      target = ensureDose()
    }
    target.references.push(reference)
    target.units += capacity.referenceUnits
  }

  const oversizedParagraphs = paragraphs.filter((paragraph) => countWords(paragraph) > capacity.slotUnits).length
  const totalUnits = doses.reduce((sum, dose) => sum + dose.units, 0)
  const totalWords = doses.reduce((sum, dose) => sum + dose.words, 0)
  const fitsOneSlot =
    doses.length === 0 ||
    (doses.length === 1 && !doses[0]!.oversized && doses[0]!.units <= capacity.slotUnits)
  const overflowsTeamCapacity = doses.length > capacity.maxSlots
  const warnings: string[] = []

  if (oversizedParagraphs > 0) {
    warnings.push(
      lang === 'it'
        ? `${oversizedParagraphs} paragrafo${oversizedParagraphs === 1 ? '' : 'i'} supera la capienza di uno slot (${capacity.slotUnits} unità): dividilo o riassumilo tu — non tagliamo le tue parole.`
        : `${oversizedParagraphs} paragraph${oversizedParagraphs === 1 ? '' : 's'} exceed${oversizedParagraphs === 1 ? 's' : ''} one slot's capacity (${capacity.slotUnits} units): split or summarise it yourself — we never cut your words.`,
    )
  }
  if (overflowsTeamCapacity) {
    warnings.push(
      lang === 'it'
        ? `Il brief richiede ${doses.length} slot, oltre la capienza di ${capacity.maxSlots}: proponiamo una chiamata prima di inviare.`
        : `The brief needs ${doses.length} slots, beyond the capacity of ${capacity.maxSlots}: we suggest a call before sending.`,
    )
  }
  if (doses.length > 1 && !overflowsTeamCapacity) {
    warnings.push(
      lang === 'it'
        ? `Il brief è diviso in ${doses.length} dosi: ognuna sta nella capienza del team.`
        : `The brief is split into ${doses.length} doses: each one fits the team's capacity.`,
    )
  }

  return {
    doses,
    totalUnits,
    totalWords,
    totalReferences: references.length,
    fitsOneSlot,
    slotsNeeded: doses.length,
    overflowsTeamCapacity,
    oversizedParagraphs,
    warnings,
    capacity,
  }
}

export function validateIntake(input: ClientIntake, lang: IntakeLang = 'it'): string[] {
  const issues: string[] = []
  if (!input.name.trim()) issues.push(lang === 'it' ? 'Serve il tuo nome.' : 'Your name is required.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    issues.push(lang === 'it' ? 'Serve un’email valida.' : 'A valid email is required.')
  }
  if (countWords(input.message) === 0 && cleanReferences(input.references).length === 0) {
    issues.push(lang === 'it' ? 'Scrivi il brief o indica almeno un riferimento.' : 'Write the brief or list at least one reference.')
  }
  return issues
}

export function stageLabel(stage: ProjectStage, lang: IntakeLang = 'it'): string {
  const labels: Record<ProjectStage, { it: string; en: string }> = {
    idea: { it: 'Idea / esplorazione', en: 'Idea / exploration' },
    feasibility: { it: 'Fattibilità / studio', en: 'Feasibility / study' },
    design: { it: 'Progettazione', en: 'Design' },
    construction: { it: 'Cantiere / realizzazione', en: 'Construction / delivery' },
    other: { it: 'Altro', en: 'Other' },
  }
  return labels[stage][lang]
}

export function cadenceLabel(cadence: IntakeCadence, lang: IntakeLang = 'it'): string {
  const labels: Record<IntakeCadence, { it: string; en: string }> = {
    single: { it: 'Un invio alla volta', en: 'One delivery at a time' },
    weekly: { it: 'Una dose a settimana', en: 'One dose per week' },
    biweekly: { it: 'Una dose ogni due settimane', en: 'One dose every two weeks' },
  }
  return labels[cadence][lang]
}

export function doseTiming(dose: IntakeDose, cadence: IntakeCadence, lang: IntakeLang = 'it'): string {
  if (dose.index <= 1) {
    return lang === 'it' ? 'invio ora · il team conferma lo slot' : 'send now · the team confirms the slot'
  }
  if (cadence === 'single') {
    return lang === 'it' ? 'dopo la conferma del team' : 'after the team confirms'
  }
  const weeks = cadence === 'weekly' ? dose.index - 1 : (dose.index - 1) * 2
  const unitIt = weeks === 1 ? 'settimana' : 'settimane'
  const unitEn = weeks === 1 ? 'week' : 'weeks'
  return lang === 'it' ? `+${weeks} ${unitIt} (proposta)` : `+${weeks} ${unitEn} (proposal)`
}

export function buildIntakeBriefText(
  input: ClientIntake,
  plan: IntakePlan,
  lang: IntakeLang = 'it',
  date = new Date().toISOString().slice(0, 10),
): string {
  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const cap = plan.capacity
  const lines: string[] = []
  lines.push('SED · SYMBOLIC EXPERIENCE DESIGN')
  lines.push(t('Brief del cliente · composto in dosi secondo la capacità del team', 'Client brief · composed in doses according to the team capacity'))
  lines.push('')
  lines.push(`${t('Data', 'Date')}: ${date}`)
  lines.push(`${t('Nome', 'Name')}: ${input.name.trim() || '—'}`)
  lines.push(`Email: ${input.email.trim() || '—'}`)
  if (input.organisation.trim()) lines.push(`${t('Organizzazione', 'Organisation')}: ${input.organisation.trim()}`)
  lines.push(`${t('Luogo / sito', 'Site')}: ${input.site.trim() || '—'}`)
  lines.push(`${t('Fase', 'Stage')}: ${stageLabel(input.stage, lang)}`)
  lines.push(`${t('Ritmo proposto', 'Proposed cadence')}: ${cadenceLabel(input.cadence, lang)}`)
  if (input.contextPrepared) {
    lines.push(
      t(
        'Context: il cliente ha preparato il proprio set di tre file nel Context Workshop (porta [4]) e lo porta con sé.',
        'Context: the client prepared their personal set of three files in the Context Workshop (door [4]) and brings it along.',
      ),
    )
  }
  lines.push('')
  lines.push(t('— CAPACITÀ DEL TEAM —', '— TEAM CAPACITY —'))
  lines.push(
    t(
      `${cap.slotUnits} unità per slot · 1 parola = 1 unità · 1 riferimento = ${cap.referenceUnits} unità · max ${cap.referencesPerSlot} riferimenti per slot · max ${cap.maxSlots} slot per brief`,
      `${cap.slotUnits} units per slot · 1 word = 1 unit · 1 reference = ${cap.referenceUnits} units · max ${cap.referencesPerSlot} references per slot · max ${cap.maxSlots} slots per brief`,
    ),
  )
  lines.push(
    t(
      `Totale: ${plan.totalUnits} unità · ${plan.totalWords} parole · ${plan.totalReferences} riferimenti · ${plan.slotsNeeded} ${plan.slotsNeeded === 1 ? 'dose' : 'dosi'}`,
      `Total: ${plan.totalUnits} units · ${plan.totalWords} words · ${plan.totalReferences} references · ${plan.slotsNeeded} dose${plan.slotsNeeded === 1 ? '' : 's'}`,
    ),
  )
  lines.push(
    t(
      'La capacità è il protocollo dichiarato del team, non una prenotazione: il team conferma ogni slot.',
      'Capacity is the team’s declared protocol, not a booking: the team confirms every slot.',
    ),
  )
  lines.push('')

  for (const dose of plan.doses) {
    lines.push(
      t(
        `— DOSE ${dose.index}/${plan.slotsNeeded} · ${dose.units}/${cap.slotUnits} unità · ${dose.references.length}/${cap.referencesPerSlot} riferimenti —`,
        `— DOSE ${dose.index}/${plan.slotsNeeded} · ${dose.units}/${cap.slotUnits} units · ${dose.references.length}/${cap.referencesPerSlot} references —`,
      ),
    )
    lines.push(doseTiming(dose, input.cadence, lang))
    if (dose.oversized) {
      lines.push(
        t(
          'ATTENZIONE: questa dose supera la capienza di uno slot. Il testo resta intatto: il cliente decide come dividerlo.',
          'WARNING: this dose exceeds one slot’s capacity. The text stays intact: the client decides how to split it.',
        ),
      )
    }
    lines.push('')
    dose.paragraphs.forEach((paragraph, index) => {
      if (index > 0) lines.push('')
      lines.push(paragraph)
    })
    if (dose.references.length > 0) {
      if (dose.paragraphs.length > 0) lines.push('')
      lines.push(t('Riferimenti:', 'References:'))
      for (const reference of dose.references) {
        lines.push(`- ${reference}`)
      }
    }
    lines.push('')
  }

  if (plan.doses.length === 0) {
    lines.push(t('(nessun contenuto ancora)', '(no content yet)'))
    lines.push('')
  }

  if (plan.warnings.length > 0) {
    lines.push(t('— AVVISI —', '— WARNINGS —'))
    for (const warning of plan.warnings) lines.push(`- ${warning}`)
    lines.push('')
  }

  lines.push(
    t(
      'Composto in locale nel browser: nessun dato è stato inviato finché non lo invii tu. Le tue parole non vengono riscritte.',
      'Composed locally in the browser: nothing has been sent until you send it. Your words are never rewritten.',
    ),
  )
  return lines.join('\n')
}
