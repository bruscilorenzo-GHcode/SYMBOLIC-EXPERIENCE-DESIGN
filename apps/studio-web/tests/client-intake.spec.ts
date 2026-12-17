import { describe, expect, it } from 'vitest'
import {
  SED_TEAM_CAPACITY,
  buildIntakeBriefText,
  cadenceLabel,
  cleanReferences,
  countWords,
  defaultClientIntake,
  doseTiming,
  planIntake,
  splitParagraphs,
  stageLabel,
  validateIntake,
  type ClientIntake,
} from '../src/client-intake/model'

const words = (n: number, prefix = 'parola'): string =>
  Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(' ')

const intake = (overrides: Partial<ClientIntake> = {}): ClientIntake => ({
  ...defaultClientIntake(),
  name: 'Giulia Bianchi',
  email: 'giulia@example.com',
  organisation: 'Studio Bianchi',
  site: 'Roma, Trastevere',
  stage: 'feasibility',
  cadence: 'weekly',
  message: 'Programma del giardino sonoro: corte interna, ombra e acqua.',
  references: ['https://example.com/tavola-01.pdf'],
  ...overrides,
})

describe('SED client intake — capacity and doses', () => {
  it('counts words and splits paragraphs without altering the words', () => {
    expect(countWords('  uno due\n\ntre  ')).toBe(3)
    const text = 'Primo paragrafo con città e percepibilità.\n\nSecondo paragrafo.\n\n\nTerzo.'
    expect(splitParagraphs(text)).toEqual([
      'Primo paragrafo con città e percepibilità.',
      'Secondo paragrafo.',
      'Terzo.',
    ])
    expect(cleanReferences([' uno\n due ', '   ', 'tre'])).toEqual(['uno', 'due', 'tre'])
  })

  it('fits a short brief in one dose with declared reference cost', () => {
    const plan = planIntake(intake(), SED_TEAM_CAPACITY, 'it')
    expect(plan.slotsNeeded).toBe(1)
    expect(plan.fitsOneSlot).toBe(true)
    expect(plan.overflowsTeamCapacity).toBe(false)
    expect(plan.totalUnits).toBe(plan.totalWords + SED_TEAM_CAPACITY.referenceUnits)
    expect(plan.doses[0]!.references).toEqual(['https://example.com/tavola-01.pdf'])
    expect(plan.doses[0]!.units).toBeLessThanOrEqual(SED_TEAM_CAPACITY.slotUnits)
  })

  it('splits a long brief across doses, keeping every paragraph intact and ordered', () => {
    const paragraphs = [words(250, 'a'), words(250, 'b'), words(250, 'c')]
    const input = intake({ message: paragraphs.join('\n\n'), references: [] })
    const plan = planIntake(input, SED_TEAM_CAPACITY, 'it')
    expect(plan.slotsNeeded).toBe(2)
    expect(plan.fitsOneSlot).toBe(false)
    expect(plan.doses.map((dose) => dose.paragraphs.length)).toEqual([2, 1])
    expect(plan.doses.flatMap((dose) => dose.paragraphs)).toEqual(paragraphs)
    for (const dose of plan.doses) {
      expect(dose.units).toBeLessThanOrEqual(SED_TEAM_CAPACITY.slotUnits)
    }
    expect(plan.warnings.some((warning) => warning.includes('2 dosi'))).toBe(true)
  })

  it('respects the reference cap and spreads excess references into a new dose', () => {
    const input = intake({
      message: '',
      references: ['ref-1', 'ref-2', 'ref-3', 'ref-4'],
    })
    const plan = planIntake(input, SED_TEAM_CAPACITY, 'it')
    expect(plan.slotsNeeded).toBe(2)
    expect(plan.doses[0]!.references).toHaveLength(SED_TEAM_CAPACITY.referencesPerSlot)
    expect(plan.doses[1]!.references).toEqual(['ref-4'])
    expect(plan.totalUnits).toBe(4 * SED_TEAM_CAPACITY.referenceUnits)
  })

  it('flags an oversized paragraph without cutting it', () => {
    const big = words(650, 'lunga')
    const plan = planIntake(intake({ message: big, references: [] }), SED_TEAM_CAPACITY, 'it')
    expect(plan.oversizedParagraphs).toBe(1)
    expect(plan.doses).toHaveLength(1)
    expect(plan.doses[0]!.oversized).toBe(true)
    expect(plan.doses[0]!.paragraphs).toEqual([big])
    expect(plan.warnings.some((warning) => warning.includes('600'))).toBe(true)
  })

  it('warns and proposes a call when the brief exceeds the team capacity', () => {
    const message = Array.from({ length: 5 }, (_, i) => words(550, `p${i}`)).join('\n\n')
    const plan = planIntake(intake({ message, references: [] }), SED_TEAM_CAPACITY, 'en')
    expect(plan.slotsNeeded).toBe(5)
    expect(plan.overflowsTeamCapacity).toBe(true)
    expect(plan.warnings.some((warning) => warning.includes('call'))).toBe(true)
  })

  it('is deterministic', () => {
    const input = intake()
    expect(planIntake(input, SED_TEAM_CAPACITY, 'it')).toEqual(planIntake(input, SED_TEAM_CAPACITY, 'it'))
  })
})

describe('SED client intake — brief text and validation', () => {
  it('builds a brief with capacity header, verbatim words, glossary diacritics and context note', () => {
    const input = intake({
      message: 'Città, percezione, qualità.\n\nSecondo paragrafo.',
      contextPrepared: true,
    })
    const plan = planIntake(input, SED_TEAM_CAPACITY, 'it')
    const text = buildIntakeBriefText(input, plan, 'it', '2026-12-17')
    expect(text).toContain('2026-12-17')
    expect(text).toContain('Giulia Bianchi')
    expect(text).toContain('600 unità per slot')
    expect(text).toContain('Città, percezione, qualità.')
    expect(text).toContain('Secondo paragrafo.')
    expect(text).toContain('DOSE 1/1')
    expect(text).toContain('porta [4]')
    expect(text).toContain('nessun dato è stato inviato')
  })

  it('validates required contact fields', () => {
    expect(validateIntake(intake(), 'it')).toEqual([])
    const empty = validateIntake({ ...defaultClientIntake(), email: 'non-valida' }, 'it')
    expect(empty).toHaveLength(3)
    expect(validateIntake({ ...defaultClientIntake(), name: 'A', email: 'a@b.co' }, 'en')[0]).toMatch(/brief|reference/)
  })

  it('localises stages, cadences and dose timings', () => {
    expect(stageLabel('feasibility', 'en')).toBe('Feasibility / study')
    expect(cadenceLabel('biweekly', 'it')).toContain('due settimane')
    const plan = planIntake(intake({ message: `${words(400)}\n\n${words(400)}`, references: [] }), SED_TEAM_CAPACITY, 'it')
    expect(doseTiming(plan.doses[0]!, 'weekly', 'it')).toContain('invio ora')
    expect(doseTiming(plan.doses[1]!, 'weekly', 'it')).toContain('+1 settimana')
    expect(doseTiming(plan.doses[1]!, 'biweekly', 'en')).toContain('+2 weeks')
  })
})
