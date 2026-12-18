import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CONDITIONS,
  CONDITION_SEQUENCE,
  CREATURE_ORGANISMS,
  CREATURE_PARAMETERS,
  CROSS_ONTOLOGY,
  FUNCTION_TEMPO_RANGES,
  GARDEN_REFERENCES,
  HABITAT_LAYOUTS,
  HABITAT_ORGANS,
  LIVING_FUNCTIONS,
  applyCondition,
  applyDataInputs,
  applyDisruption,
  applyTouchDisruptions,
  conditionById,
  conditionEdm,
  creatureComplexity,
  creaturePalette,
  dataSnapshot,
  GEO_AREAS,
  TRAFFIC_AREAS,
  WEATHER_CITIES,
  evolutionAt,
  evolutionVariation,
  evolvedSoundMapping,
  applyLivingFunction,
  cityMobility,
  creatureMapping,
  edmObjectives,
  EDM_HINTS,
  EDM_TARGETS,
  habitatCorrelation,
  habitatImpact,
  HUMAN_FUNCTION_ZONES,
  livingFunctionById,
  organismById,
  touchIntensity,
  touchResidual,
  TOUCH_REGIONS,
  weakestObjective,
  type CreatureParameterId,
  type CreatureParameters,
  type ConditionId,
  type DataSelection,
  type GeoAreaId,
  type HumanFunctionZone,
  type TrafficAreaId,
  type WeatherCityId,
  type LivingFunctionId,
  type OrganismId,
  type TouchRegionId,
} from '@aura-spec/creature'
import { useStudioStore } from '../state/store'
import { SystemBar } from '../system/SystemBar'
import { CreatureField } from './CreatureField'
import { CreatureAudition } from './creatureAudition'
import { CityMobilityField } from './CityMobilityField'
import { MIX_BANDS, gainToDb, rollMixGains } from './mixBalance'
import { encodeMp3 } from './mp3Encoder'
import { BIM_LIBRARY, sampleSourceToGrid, type BimSpecimenId, type CellGrid, type UploadedModel } from './creatureMedia'
import {
  MAESTRO_AUTHORS,
  artworksByAuthor,
  buildMaestroSeed,
  maestroEntryById,
  parseMidiToSeed,
  type MidiSeedReference,
} from './midiSeed'
import { exportMicrotonalMidi } from './midiFileExport'
import { HabitatOverlay } from './HabitatOverlay'
import { HabitatMorphCanvas } from './HabitatMorphCanvas'
import { HabitatSpaceOverlay } from './HabitatSpace3D'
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

const OBJECTIVE_LABELS: Record<string, { it: string; en: string }> = {
  groove: { it: 'Groove', en: 'Groove' },
  energy: { it: 'Energia', en: 'Energy' },
  tension: { it: 'Tensione', en: 'Tension' },
  variation: { it: 'Variazione', en: 'Variation' },
  danceability: { it: 'Danzabilità', en: 'Danceability' },
}

const PARAMETER_LABELS: Record<CreatureParameterId, { it: string; en: string }> = Object.fromEntries(
  CREATURE_PARAMETERS.map((spec) => [spec.id, spec.label]),
) as Record<CreatureParameterId, { it: string; en: string }>

interface VideoFormat {
  mime: string
  ext: 'mp4' | 'webm'
  label: string
}

function pickVideoFormat(): VideoFormat {
  const candidates: Array<[string, 'mp4' | 'webm', string]> = [
    ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'mp4', 'MP4'],
    ['video/mp4;codecs=avc1,mp4a.40.2', 'mp4', 'MP4'],
    ['video/mp4;codecs=h264,aac', 'mp4', 'MP4'],
    ['video/mp4', 'mp4', 'MP4'],
    ['video/webm;codecs=vp9,opus', 'webm', 'WebM'],
    ['video/webm;codecs=vp8,opus', 'webm', 'WebM'],
    ['video/webm', 'webm', 'WebM'],
  ]
  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const [mime, ext, label] of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return { mime, ext, label }
    }
  }
  return { mime: '', ext: 'webm', label: 'WebM' }
}

export function CreatureView() {
  const lang = useStudioStore((s) => s.lang)
  const [organismId, setOrganismId] = useState<OrganismId>('embryo')
  const [parameters, setParameters] = useState<CreatureParameters>(() => ({ ...organismById('embryo').parameters }))
  const [playing, setPlaying] = useState(false)
  const [functionId, setFunctionId] = useState<LivingFunctionId>('eating')
  const [functionIntensity, setFunctionIntensity] = useState(1)
  const [autoCycle, setAutoCycle] = useState(false)
  const [edm, setEdm] = useState(0.6)
  const [panel, setPanel] = useState<'habitat' | 'city'>('habitat')
  const [evolving, setEvolving] = useState(false)
  const [segmentSeconds, setSegmentSeconds] = useState(30)
  const [elapsed, setElapsed] = useState(0)
  const [spaceOpen, setSpaceOpen] = useState(false)
  const [evoT, setEvoT] = useState(0)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [closedCoverage, setClosedCoverage] = useState(0)
  const [dataSelection, setDataSelection] = useState<DataSelection>({
    weatherCity: 'florence',
    trafficArea: 'centro',
    geoArea: 'europe',
  })
  const [dataOn, setDataOn] = useState(true)
  const [mix, setMix] = useState<{ low: number; mid: number; high: number }>(() => {
    const defaults = { ...MIX_BANDS.defaultGains }
    try {
      const raw = window.localStorage.getItem('creature.mix.v2')
      if (raw) {
        const data = JSON.parse(raw) as Partial<{ low: number; mid: number; high: number }>
        const valid = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 2
        if (valid(data.low) && valid(data.mid) && valid(data.high)) {
          return { low: data.low, mid: data.mid, high: data.high }
        }
      }
    } catch {
      // fall through to defaults
    }
    return defaults
  })
  const [disruptLevel, setDisruptLevel] = useState(0)
  const [lastDisrupt, setLastDisrupt] = useState<{ zone: HumanFunctionZone; id: number } | null>(null)
  const [touchSignals, setTouchSignals] = useState<Array<{ region: TouchRegionId; level: number }>>([])
  const [recordMode, setRecordMode] = useState<'flac' | 'av'>('flac')
  const [recordInfo, setRecordInfo] = useState<string | null>(null)
  const [recordError, setRecordError] = useState<string | null>(null)
  const [recordFiles, setRecordFiles] = useState<Array<{ label: string; filename: string; blob: Blob }>>([])
  const [cellGrid, setCellGrid] = useState<CellGrid | null>(null)
  const [cellPreview, setCellPreview] = useState<{ url: string; kind: 'image' | 'video'; name: string } | null>(null)
  const [mediaNotice, setMediaNotice] = useState<string | null>(null)
  const [uploadedModel, setUploadedModel] = useState<UploadedModel | null>(null)
  const [bimSpecimenId, setBimSpecimenId] = useState<BimSpecimenId | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [clipRecording, setClipRecording] = useState(false)
  const [clipSeconds, setClipSeconds] = useState(0)
  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const modelInputRef = useRef<HTMLInputElement | null>(null)
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null)
  const cameraStreamRef = useRef<MediaStream | null>(null)
  const cameraRecorderRef = useRef<MediaRecorder | null>(null)
  const cameraChunksRef = useRef<Blob[]>([])
  const cameraClipTimerRef = useRef<number | null>(null)
  const cellUrlRef = useRef<string | null>(null)
  const mediaVideoRef = useRef<HTMLVideoElement | null>(null)
  const [midiSeed, setMidiSeed] = useState<MidiSeedReference | null>(null)
  const [midiAuthor, setMidiAuthor] = useState(MAESTRO_AUTHORS[0] ?? '')
  const [midiArtworkId, setMidiArtworkId] = useState(() => artworksByAuthor(MAESTRO_AUTHORS[0] ?? '')[0]?.id ?? '')
  const [midiNotice, setMidiNotice] = useState<string | null>(null)
  const [midiGlissando, setMidiGlissando] = useState(true)
  const midiInputRef = useRef<HTMLInputElement | null>(null)
  const videoFormat = useMemo(() => pickVideoFormat(), [])
  const audition = useRef<CreatureAudition | null>(null)
  const recordRef = useRef<{ mode: 'flac' | 'av'; video: MediaRecorder | null; videoExt: 'mp4' | 'webm'; videoLabel: string; chunksVideo: Blob[]; timer: number; stopTimeout: number; startedAt: number } | null>(null)
  const touchRef = useRef(new Map<number, { id: number; region: TouchRegionId; startAt: number; releasedAt: number | null; holdSeconds: number; peakLevel: number; lastBurstAt: number }>())
  const touchSeq = useRef(0)
  const spaceOpenRef = useRef(false)
  spaceOpenRef.current = spaceOpen

  const organism = organismById(organismId)
  const morphed = useMemo(
    () => applyLivingFunction(parameters, functionId, functionIntensity),
    [parameters, functionId, functionIntensity],
  )
  const evolution = useMemo(() => evolutionAt(elapsed, segmentSeconds), [elapsed, segmentSeconds])
  const condition = conditionById(evolution.condition)
  const conditioned = useMemo(
    () => (evolving ? applyCondition(morphed, evolution.condition, evolution.phase, 1) : morphed),
    [evolving, morphed, evolution.condition, evolution.phase],
  )
  const edmTendency = evolving ? conditionEdm(evolution.condition, evolution.phase) : edm
  const scenario = panel === 'city' ? 'mobility' : 'habitat'
  const touchDisruptions = useMemo(
    () => touchSignals.map((signal) => ({ region: signal.region, intensity: signal.level })),
    [touchSignals],
  )
  const performing = useMemo(
    () => applyTouchDisruptions(applyDisruption(conditioned, disruptLevel), touchDisruptions),
    [conditioned, disruptLevel, touchDisruptions],
  )
  const snapshot = useMemo(() => dataSnapshot(dataSelection, evoT), [dataSelection, evoT])
  const effective = useMemo(
    () => (dataOn ? applyDataInputs(performing, snapshot) : performing),
    [performing, dataOn, snapshot],
  )
  const mapping = useMemo(
    () => creatureMapping(effective, { edmTendency, functionId, scenario, organismId }),
    [effective, edmTendency, functionId, scenario, organismId],
  )
  const mobility = useMemo(() => cityMobility(mapping, functionId), [mapping, functionId])
  const impact = useMemo(() => habitatImpact(effective, mapping), [effective, mapping])
  const correlation = useMemo(() => habitatCorrelation(conditioned, mapping, impact), [conditioned, mapping, impact])
  const bestLayout = useMemo(
    () => HABITAT_LAYOUTS.reduce((best, item) => (correlation.layouts[item.id] > correlation.layouts[best.id] ? item : best), HABITAT_LAYOUTS[0]!),
    [correlation],
  )
  const bestGarden = useMemo(
    () => GARDEN_REFERENCES.reduce((best, item) => (correlation.gardens[item.id] > correlation.gardens[best.id] ? item : best), GARDEN_REFERENCES[0]!),
    [correlation],
  )
  const palette = useMemo(() => creaturePalette(effective, mapping, functionId), [effective, mapping, functionId])
  const complexity = useMemo(() => creatureComplexity(effective, mapping), [effective, mapping])
  const evolutionSeed = useMemo(() => CREATURE_ORGANISMS.findIndex((item) => item.id === organismId) * 7919, [organismId])
  const variation = useMemo(() => evolutionVariation(mapping, evoT, evolutionSeed), [mapping, evoT, evolutionSeed])
  const evolved = useMemo(() => evolvedSoundMapping(mapping, variation), [mapping, variation])
  const objectives = useMemo(() => edmObjectives(mapping), [mapping])
  const weakest = weakestObjective(objectives)
  const livingFunction = livingFunctionById(functionId)
  const t = (it: string, en: string): string => (lang === 'it' ? it : en)
  const pick = (value: { it: string; en: string }): string => (lang === 'it' ? value.it : value.en)

  useEffect(() => () => {
    const rec = recordRef.current
    if (rec) {
      window.clearInterval(rec.timer)
      window.clearTimeout(rec.stopTimeout)
      try {
        rec.video?.stop()
      } catch {
        // already stopped
      }
      audition.current?.cancelPcmCapture()
      recordRef.current = null
    }
    audition.current?.stop()
  }, [])

  useEffect(() => () => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
    if (cameraClipTimerRef.current !== null) {
      window.clearInterval(cameraClipTimerRef.current)
      cameraClipTimerRef.current = null
    }
    const recorder = cameraRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        // already stopped
      }
    }
    cameraRecorderRef.current = null
    if (cellUrlRef.current) {
      URL.revokeObjectURL(cellUrlRef.current)
      cellUrlRef.current = null
    }
  }, [])

  // Attach the camera stream once the preview video element is mounted.
  useEffect(() => {
    const video = cameraVideoRef.current
    const stream = cameraStreamRef.current
    if (!cameraOpen || !cameraReady || !video || !stream) return
    if (video.srcObject !== stream) video.srcObject = stream
    void video.play().catch(() => {})
  }, [cameraOpen, cameraReady])

  // A captured clip loops in the preview and keeps populating the cells.
  useEffect(() => {
    if (!cellPreview || cellPreview.kind !== 'video') return
    const sample = (): void => {
      const video = mediaVideoRef.current
      if (!video || video.readyState < 2) return
      const grid = sampleSourceToGrid(video, video.videoWidth || 320, video.videoHeight || 180, 8)
      if (grid) setCellGrid(grid)
    }
    sample()
    const timer = window.setInterval(sample, 140)
    return () => window.clearInterval(timer)
  }, [cellPreview])

  const setPreviewFromUrl = (url: string, kind: 'image' | 'video', name: string): void => {
    if (cellUrlRef.current && cellUrlRef.current !== url) URL.revokeObjectURL(cellUrlRef.current)
    cellUrlRef.current = url
    setCellPreview({ url, kind, name })
  }

  const loadImageFile = (file: File): void => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const grid = sampleSourceToGrid(image, image.naturalWidth, image.naturalHeight, 8)
      setCellGrid(grid)
      setPreviewFromUrl(url, 'image', file.name)
      setMediaNotice(grid ? null : t('Immagine non leggibile per le cellule.', 'Image could not be read for the cells.'))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      setMediaNotice(t('Immagine non valida.', 'Invalid image.'))
    }
    image.src = url
  }

  const loadModelFile = async (file: File): Promise<void> => {
    const name = file.name.toLowerCase()
    try {
      if (file.size > 60 * 1024 * 1024) {
        setMediaNotice(t('Modello troppo grande (max 60 MB).', 'Model too large (max 60 MB).'))
        return
      }
      if (name.endsWith('.obj')) {
        setUploadedModel({ name: file.name, format: 'obj', data: await file.text() })
      } else if (name.endsWith('.glb')) {
        setUploadedModel({ name: file.name, format: 'glb', data: await file.arrayBuffer() })
      } else if (name.endsWith('.gltf')) {
        setUploadedModel({ name: file.name, format: 'gltf', data: await file.text() })
      } else {
        setMediaNotice(t('Formato 3D supportato: .glb, .gltf, .obj', 'Supported 3D formats: .glb, .gltf, .obj'))
        return
      }
      setBimSpecimenId(null)
      setMediaNotice(t('Modello 3D caricato: aprilo nella vista 3D Habitat.', '3D model loaded: open it in the 3D Habitat view.'))
    } catch {
      setMediaNotice(t('Impossibile leggere il modello 3D.', 'Could not read the 3D model.'))
    }
  }

  const openCamera = async (): Promise<void> => {
    setCameraError(null)
    setCameraOpen(true)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
      cameraStreamRef.current = stream
      setCameraReady(true)
    } catch {
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
      cameraStreamRef.current = null
      setCameraReady(false)
      setCameraOpen(false)
      setCameraError(t('Fotocamera non disponibile o permesso negato.', 'Camera unavailable or permission denied.'))
      setMediaNotice(t('Fotocamera non disponibile o permesso negato.', 'Camera unavailable or permission denied.'))
    }
  }

  const stopCamera = (): void => {
    if (cameraClipTimerRef.current !== null) {
      window.clearInterval(cameraClipTimerRef.current)
      cameraClipTimerRef.current = null
    }
    const recorder = cameraRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop()
      } catch {
        // already stopped
      }
    }
    cameraRecorderRef.current = null
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
    if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null
    setCameraReady(false)
    setCameraOpen(false)
    setClipRecording(false)
    setClipSeconds(0)
  }

  const takePhoto = (): void => {
    const video = cameraVideoRef.current
    if (!video || video.readyState < 2) return
    const width = video.videoWidth || 640
    const height = video.videoHeight || 360
    const grid = sampleSourceToGrid(video, width, height, 8)
    if (grid) setCellGrid(grid)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(video, 0, 0, width, height)
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      setPreviewFromUrl(url, 'image', `camera-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.jpg`)
      setMediaNotice(null)
    }, 'image/jpeg', 0.92)
  }

  const startClip = (): void => {
    const stream = cameraStreamRef.current
    if (!stream || clipRecording) return
    let recorder: MediaRecorder
    try {
      recorder = videoFormat.mime
        ? new MediaRecorder(stream, { mimeType: videoFormat.mime, videoBitsPerSecond: 4_000_000 })
        : new MediaRecorder(stream)
    } catch {
      try {
        recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
      } catch {
        recorder = new MediaRecorder(stream)
      }
    }
    cameraChunksRef.current = []
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) cameraChunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      if (cameraClipTimerRef.current !== null) {
        window.clearInterval(cameraClipTimerRef.current)
        cameraClipTimerRef.current = null
      }
      const mime = recorder.mimeType || (videoFormat.ext === 'mp4' ? 'video/mp4' : 'video/webm')
      const blob = new Blob(cameraChunksRef.current, { type: mime })
      cameraChunksRef.current = []
      cameraRecorderRef.current = null
      setClipRecording(false)
      setClipSeconds(0)
      if (blob.size === 0) return
      const url = URL.createObjectURL(blob)
      const ext = mime.includes('mp4') ? 'mp4' : 'webm'
      setPreviewFromUrl(url, 'video', `camera-clip-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.${ext}`)
      setMediaNotice(null)
    }
    cameraRecorderRef.current = recorder
    recorder.start()
    setClipRecording(true)
    setClipSeconds(0)
    const startedAt = Date.now()
    cameraClipTimerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000
      setClipSeconds(Math.min(3, elapsed))
      if (elapsed >= 3 && recorder.state !== 'inactive') recorder.stop()
    }, 80)
  }

  const stopClip = (): void => {
    const recorder = cameraRecorderRef.current
    if (recorder && recorder.state !== 'inactive') recorder.stop()
  }

  const clearCellMedia = (): void => {
    if (cellUrlRef.current) {
      URL.revokeObjectURL(cellUrlRef.current)
      cellUrlRef.current = null
    }
    setCellPreview(null)
    setCellGrid(null)
    setMediaNotice(null)
  }

  // Endless generation: the fractal form and the microtonal spectrum mutate
  // together, so the session never repeats.
  useEffect(() => {
    const timer = window.setInterval(() => setEvoT((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // A disruptive gesture decays over ~2 s; repeated clicks layer.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setDisruptLevel((value) => (value > 0 ? Math.max(0, value - 0.05) : 0))
    }, 120)
    return () => window.clearInterval(timer)
  }, [])

  // Mouse/touch interference: intensity grows while held; after release the
  // residual lasts in proportion to how long the touch lasted.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const signals = touchRef.current
      if (signals.size === 0) {
        setTouchSignals((previous) => (previous.length === 0 ? previous : []))
        return
      }
      const now = performance.now()
      const next: Array<{ region: TouchRegionId; level: number }> = []
      for (const [pointerId, signal] of signals) {
        let level: number
        if (signal.releasedAt === null) {
          const held = (now - signal.startAt) / 1000
          signal.holdSeconds = held
          level = touchIntensity(held)
          signal.peakLevel = level
          if (now - signal.lastBurstAt > 520) {
            signal.lastBurstAt = now
            audition.current?.disrupt(Math.min(0.85, 0.35 + level * 0.45), signal.region)
          }
        } else {
          level = touchResidual(signal.holdSeconds, (now - signal.releasedAt) / 1000)
          if (level <= 0.002) {
            signals.delete(pointerId)
            continue
          }
        }
        next.push({ region: signal.region, level })
      }
      setTouchSignals(next)
    }, 70)
    return () => window.clearInterval(timer)
  }, [])

  const startTouch = (region: TouchRegionId, pointerId: number): void => {
    const now = performance.now()
    // Interfering with the creature rolls the spectral mixer dice; inside the
    // habitats (spaceOpen) the mixer stays stable.
    setMix(rollMixGains())
    touchSeq.current += 1
    touchRef.current.set(pointerId, {
      id: touchSeq.current,
      region,
      startAt: now,
      releasedAt: null,
      holdSeconds: 0,
      peakLevel: touchIntensity(0),
      lastBurstAt: now - 400,
    })
    audition.current?.disrupt(0.5, region)
  }

  const moveTouch = (region: TouchRegionId | null, pointerId: number): void => {
    const signal = touchRef.current.get(pointerId)
    if (!signal) return
    if (region) {
      signal.region = region
    } else {
      releaseTouch(pointerId)
    }
  }

  const releaseTouch = (pointerId: number): void => {
    const signal = touchRef.current.get(pointerId)
    if (!signal || signal.releasedAt !== null) return
    const now = performance.now()
    signal.holdSeconds = (now - signal.startAt) / 1000
    signal.peakLevel = touchIntensity(signal.holdSeconds)
    signal.releasedAt = now
  }

  const patternStyle = {
    growth: effective.growth,
    tissue: effective.tissue,
    irritability: effective.irritability,
    pulse: effective.pulse,
    metabolism: effective.metabolism,
    symbiosis: effective.symbiosis,
  }

  const downloadBlob = (blob: Blob, filename: string): void => {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 3000)
  }

  const startRecording = async (): Promise<void> => {
    if (!audition.current || !playing) {
      try {
        const engine = audition.current ?? new CreatureAudition()
        audition.current = engine
        await engine.start(evolved)
        engine.setMix(mix)
        engine.setAutoVolume(evolving || autoCycle)
        void engine.setHouseMode(closedCoverage > 0.5)
        setPlaying(true)
      } catch {
        return
      }
    }
    const engine = audition.current
    if (!engine) return
    setRecordError(null)
    setRecordInfo(null)
    setRecordFiles([])
    const capture = await engine.startPcmCapture()
    if (!capture) {
      setRecordError(t('Cattura audio non disponibile: riavvia l’ascolto e riprova.', 'Audio capture unavailable: restart listening and try again.'))
      return
    }
    const format = videoFormat
    const chunksVideo: Blob[] = []
    let video: MediaRecorder | null = null
    if (recordMode === 'av') {
      const stream = engine.getStream()
      const canvas = document.querySelector('.cr-field canvas') as HTMLCanvasElement | null
      if (canvas) {
        const canvasStream = canvas.captureStream(30)
        const combined = new MediaStream([...canvasStream.getVideoTracks(), ...(stream?.getAudioTracks() ?? [])])
        try {
          video = format.mime
            ? new MediaRecorder(combined, { mimeType: format.mime, videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 192_000 })
            : new MediaRecorder(combined)
        } catch {
          try {
            video = new MediaRecorder(combined, { mimeType: 'video/webm' })
          } catch {
            video = new MediaRecorder(combined)
          }
        }
        video.ondataavailable = (event) => {
          if (event.data.size > 0) chunksVideo.push(event.data)
        }
      }
    }
    video?.start(1000)
    const startedAt = Date.now()
    const timer = window.setInterval(() => setRecordSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000)
    const stopTimeout = window.setTimeout(() => void stopRecording(), 300000)
    recordRef.current = {
      mode: recordMode,
      video,
      videoExt: format.ext,
      videoLabel: format.label,
      chunksVideo,
      timer,
      stopTimeout,
      startedAt,
    }
    setRecordSeconds(0)
    setRecording(true)
  }

  const stopRecording = async (): Promise<void> => {
    const rec = recordRef.current
    if (!rec) return
    recordRef.current = null
    setRecording(false)
    window.clearInterval(rec.timer)
    window.clearTimeout(rec.stopTimeout)
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    const files: Array<{ label: string; filename: string; blob: Blob }> = []
    const info: string[] = []

    const waitStop = (recorder: MediaRecorder): Promise<void> =>
      new Promise((resolve) => {
        recorder.onstop = () => resolve()
        try {
          recorder.stop()
        } catch {
          resolve()
        }
      })
    if (rec.video) await waitStop(rec.video)
    if (rec.chunksVideo.length > 0) {
      const mime = rec.videoExt === 'mp4' ? 'video/mp4' : 'video/webm'
      const blob = new Blob(rec.chunksVideo, { type: mime })
      const filename = `creature-video-${stamp}.${rec.videoExt}`
      files.push({ label: `${rec.videoLabel} · ${(blob.size / 1048576).toFixed(1)} MB`, filename, blob })
      info.push(`${rec.videoLabel} · ${(blob.size / 1048576).toFixed(1)} MB`)
    }

    const pcm = await audition.current?.stopPcmCapture()
    if (pcm) {
      try {
        const encoded = encodeMp3(pcm, 320)
        const blob = new Blob([encoded.bytes.buffer as ArrayBuffer], { type: 'audio/mpeg' })
        const filename = `creature-audio-${stamp}.mp3`
        files.push({
          label: `MP3 ${encoded.kbps} kbps · ${(blob.size / 1048576).toFixed(1)} MB`,
          filename,
          blob,
        })
        info.push(
          t(
            `MP3 ${encoded.kbps} kbps · ${encoded.sampleRate} Hz · ${encoded.channels === 2 ? 'stereo' : 'mono'} · ${(blob.size / 1048576).toFixed(1)} MB · ${(encoded.frames / encoded.sampleRate).toFixed(1)} s`,
            `MP3 ${encoded.kbps} kbps · ${encoded.sampleRate} Hz · ${encoded.channels === 2 ? 'stereo' : 'mono'} · ${(blob.size / 1048576).toFixed(1)} MB · ${(encoded.frames / encoded.sampleRate).toFixed(1)} s`,
          ),
        )
      } catch (error) {
        setRecordError(error instanceof Error ? error.message : String(error))
      }
    } else if (rec.mode === 'flac') {
      setRecordError(t('Nessun campione audio catturato.', 'No audio samples captured.'))
    }

    setRecordFiles(files)
    if (info.length > 0) setRecordInfo(info.join(' · '))
    // One automatic download (the primary file) avoids browser multi-download
    // blocking; every other file is one button away.
    if (files[0]) downloadBlob(files[0].blob, files[0].filename)
  }

  const triggerDisrupt = (zone: HumanFunctionZone): void => {
    const level = 0.6 + Math.random() * 0.4
    setDisruptLevel(level)
    setLastDisrupt({ zone, id: Date.now() })
    audition.current?.disrupt(level)
  }

  const triggerStreetDisrupt = (_label: string): void => {
    const level = 0.5 + Math.random() * 0.5
    setDisruptLevel(level)
    setLastDisrupt({ zone: 'social', id: Date.now() })
    audition.current?.disrupt(level)
  }

  const startPatch = async (seed: number, closed = false): Promise<void> => {
    if (!audition.current || !playing) {
      try {
        const engine = audition.current ?? new CreatureAudition()
        audition.current = engine
        await engine.start(evolved)
        engine.setMix(mix)
        engine.setAutoVolume(evolving || autoCycle)
        void engine.setHouseMode(closedCoverage > 0.5)
        setPlaying(true)
      } catch {
        return
      }
    }
    if (closed) audition.current?.startPattern(seed, seed, patternStyle)
    else audition.current?.startPatch(seed)
  }

  const clearPatches = (): void => {
    audition.current?.stopAllPatches()
  }

  const loopPatch = (seed: number, closed = false): void => {
    if (closed) {
      audition.current?.restartPattern(seed, patternStyle)
      return
    }
    audition.current?.stopPatch(seed)
    void startPatch(seed, false)
  }

  const proliferate = (): void => {
    audition.current?.spawn()
  }

  const closeSpace = (): void => {
    clearPatches()
    setClosedCoverage(0)
    void audition.current?.setHouseMode(false)
    setSpaceOpen(false)
  }

  // The app shell locks body scrolling; this window is taller than the
  // viewport (creature stage + habitat band), so allow the page to scroll.
  useEffect(() => {
    document.body.classList.add('cr-scroll')
    return () => document.body.classList.remove('cr-scroll')
  }, [])

  useEffect(() => {
    if (playing) audition.current?.update(evolved)
  }, [evolved, playing])

  useEffect(() => {
    audition.current?.setMix(mix)
    try {
      window.localStorage.setItem('creature.mix.v2', JSON.stringify(mix))
    } catch {
      // local only
    }
  }, [mix])

  useEffect(() => {
    audition.current?.setAutoVolume(evolving || autoCycle)
  }, [evolving, autoCycle])

  useEffect(() => {
    audition.current?.setMidiSeed(midiSeed)
  }, [midiSeed, playing])

  const selectMidiAuthor = (author: string): void => {
    setMidiAuthor(author)
    setMidiArtworkId(artworksByAuthor(author)[0]?.id ?? '')
  }

  const loadMaestroArtwork = (): void => {
    if (!midiArtworkId) return
    try {
      setMidiSeed(buildMaestroSeed(midiArtworkId))
      setMidiNotice(null)
    } catch {
      setMidiNotice(t('Brano non disponibile.', 'Artwork unavailable.'))
    }
  }

  const loadMidiFile = async (file: File): Promise<void> => {
    try {
      const seed = parseMidiToSeed(await file.arrayBuffer(), file.name)
      setMidiSeed(seed)
      setMidiNotice(null)
    } catch {
      setMidiNotice(t('File MIDI non valido o senza note.', 'Invalid MIDI file or no notes.'))
    }
  }

  const clearMidiSeed = (): void => {
    setMidiSeed(null)
    setMidiNotice(null)
  }

  const downloadSeedMidi = (): void => {
    if (!midiSeed) return
    try {
      const bytes = exportMicrotonalMidi({
        seed: midiSeed,
        tuningCents: mapping.sound.tuningCents,
        glissando: midiGlissando,
      })
      downloadBlob(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' }),
        `creature-microtonal-${midiSeed.id}.mid`,
      )
      setMidiNotice(t('MIDI microtonale scaricato.', 'Microtonal MIDI downloaded.'))
    } catch {
      setMidiNotice(t('Export MIDI non riuscito.', 'MIDI export failed.'))
    }
  }

  const previousFunction = useRef(functionId)
  useEffect(() => {
    if (previousFunction.current !== functionId) {
      previousFunction.current = functionId
      audition.current?.functionTransition()
    }
  }, [functionId])

  const houseMode = closedCoverage > 0.5
  useEffect(() => {
    if (playing) void audition.current?.setHouseMode(houseMode)
  }, [houseMode, playing])

  // Smooth morph whenever the living function changes.
  useEffect(() => {
    setFunctionIntensity(0)
    const timer = window.setInterval(() => {
      setFunctionIntensity((value) => {
        if (value >= 1) {
          window.clearInterval(timer)
          return 1
        }
        return Math.min(1, value + 0.05)
      })
    }, 70)
    return () => window.clearInterval(timer)
  }, [functionId])

  // Habitat morphing follows the tempo: the plan breathes with the soundscape.
  const [morphPhase, setMorphPhase] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setMorphPhase((value) => value + (mapping.sound.tempoBpm / 60) * 0.05)
    }, 120)
    return () => window.clearInterval(timer)
  }, [mapping.sound.tempoBpm])
  const habitatMorph = (Math.sin(morphPhase) + 1) / 2

  // Automatic evolution: the four metaphorical conditions unfold over time.
  useEffect(() => {
    if (!evolving) return
    const timer = window.setInterval(() => setElapsed((value) => value + 0.5), 500)
    return () => window.clearInterval(timer)
  }, [evolving])

  // Automatic cycle through the four living functions: each turn also rolls
  // the dice on the spectral mixer, unless the habitat overlay is open (there
  // the mixer settings stay stable).
  useEffect(() => {
    if (!autoCycle) return
    const timer = window.setInterval(() => {
      setFunctionId((current) => {
        const order = LIVING_FUNCTIONS.map((fn) => fn.id)
        const index = order.indexOf(current)
        return order[(index + 1) % order.length]!
      })
      if (!spaceOpenRef.current) setMix(rollMixGains())
    }, 12000)
    return () => window.clearInterval(timer)
  }, [autoCycle])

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
      await engine.start(evolved)
      engine.setMix(mix)
      engine.setAutoVolume(evolving || autoCycle)
      void engine.setHouseMode(closedCoverage > 0.5)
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
          <div className="cr-functions">
            <p className="cr-eyebrow">{t('Funzioni vitali', 'Living functions')}</p>
            <div className="cr-function-chips" role="group" aria-label={t('Funzioni vitali', 'Living functions')}>
              {LIVING_FUNCTIONS.map((fn) => (
                <button
                  key={fn.id}
                  type="button"
                  className={functionId === fn.id ? 'is-active' : ''}
                  aria-pressed={functionId === fn.id}
                  onClick={() => setFunctionId(fn.id)}
                  title={`${pick(fn.summary)} · ${FUNCTION_TEMPO_RANGES[fn.id][0]}–${FUNCTION_TEMPO_RANGES[fn.id][1]} BPM`}
                >
                  {pick(fn.label)}
                </button>
              ))}
            </div>
            <label className="cr-auto">
              <input
                type="checkbox"
                checked={autoCycle}
                onChange={(event) => {
                  const next = event.target.checked
                  setAutoCycle(next)
                  if (next && !spaceOpenRef.current) setMix(rollMixGains())
                }}
              />
              {t('Ciclo automatico (12 s) · dadi sul mix', 'Automatic cycle (12 s) · mixer dice')}
            </label>
            <p className="cr-morph">
              {t('Morphing', 'Morphing')}: <b>{pick(livingFunction.label)}</b> · {Math.round(functionIntensity * 100)}%
            </p>
          </div>
          <div className="cr-evolution">
            <p className="cr-eyebrow">{t('Evoluzione automatica', 'Automatic evolution')}</p>
            <label className="cr-auto">
              <input type="checkbox" checked={evolving} onChange={(event) => setEvolving(event.target.checked)} />
              {t('Condizioni metaforiche', 'Metaphorical conditions')}
            </label>
            <div className="cr-segment" role="group" aria-label={t('Durata condizione', 'Condition length')}>
              {[20, 30, 45].map((seconds) => (
                <button key={seconds} type="button" className={segmentSeconds === seconds ? 'is-active' : ''} onClick={() => setSegmentSeconds(seconds)}>
                  {seconds}s
                </button>
              ))}
            </div>
            <ol className="cr-conditions">
              {CONDITIONS.map((item, index) => {
                const active = evolving && evolution.index === index
                const passed = evolving && evolution.index > index
                const progress = active ? evolution.phase : passed ? 1 : 0
                return (
                  <li key={item.id} className={`cr-condition${active ? ' is-active' : ''}`} style={{ ['--cond' as string]: item.color }}>
                    <button type="button" onClick={() => setElapsed(index * segmentSeconds)}>
                      <span>{pick(item.label)}</span>
                      <i><b style={{ width: `${Math.round(progress * 100)}%` }} /></i>
                    </button>
                  </li>
                )
              })}
            </ol>
            <p className="cr-condition-now" style={{ color: condition.color }}>
              {pick(condition.motto)} <em>{Math.round(evolution.phase * 100)}%</em>
            </p>
            <p className="cr-hint">{pick(condition.summary)}</p>
          </div>
          <div className="cr-data">
            <p className="cr-eyebrow">{t('DATA · input ambientali', 'DATA · environmental input')}</p>
            <label className="cr-data-row">
              <span>{t('Meteo · città', 'Weather · city')}</span>
              <select
                value={dataSelection.weatherCity}
                onChange={(event) => setDataSelection((previous) => ({ ...previous, weatherCity: event.target.value as WeatherCityId }))}
              >
                {WEATHER_CITIES.map((city) => (
                  <option key={city.id} value={city.id}>{pick(city.label)}</option>
                ))}
              </select>
            </label>
            <p className="cr-data-read">
              {pick(snapshot.weather.city.condition)} · {snapshot.weather.tempC.toFixed(1)}°C · {Math.round(snapshot.weather.humidity * 100)}% · {snapshot.weather.windKmh} km/h
            </p>
            <label className="cr-data-row">
              <span>{t('Traffico · Firenze', 'Traffic · Florence')}</span>
              <select
                value={dataSelection.trafficArea}
                onChange={(event) => setDataSelection((previous) => ({ ...previous, trafficArea: event.target.value as TrafficAreaId }))}
              >
                {TRAFFIC_AREAS.map((area) => (
                  <option key={area.id} value={area.id}>{pick(area.label)}</option>
                ))}
              </select>
            </label>
            <p className="cr-data-read">
              {pick(snapshot.traffic.area.label)} · {t('intensità', 'intensity')} {Math.round(snapshot.traffic.intensity * 100)}% · {t('attesa', 'wait')} {snapshot.traffic.waitSeconds}s · {snapshot.traffic.speedKmh} km/h
            </p>
            <label className="cr-data-row">
              <span>{t('Clima socio-politico', 'Socio-political climate')}</span>
              <select
                value={dataSelection.geoArea}
                onChange={(event) => setDataSelection((previous) => ({ ...previous, geoArea: event.target.value as GeoAreaId }))}
              >
                {GEO_AREAS.map((area) => (
                  <option key={area.id} value={area.id}>{pick(area.label)}</option>
                ))}
              </select>
            </label>
            <p className="cr-data-read">
              {pick(snapshot.climate.area.label)} · {t('tensione', 'tension')} {Math.round(snapshot.climate.tension * 100)}% · {t('solidarietà', 'solidarity')} {Math.round(snapshot.climate.solidarity * 100)}% · {t('stabilità', 'stability')} {Math.round(snapshot.climate.stability * 100)}%
            </p>
            <label className="cr-auto">
              <input type="checkbox" checked={dataOn} onChange={(event) => setDataOn(event.target.checked)} />
              {t('Applica i dati alla creatura', 'Apply data to the creature')}
            </label>
            <p className="cr-data-note">
              {t('Dati simulati deterministici con variazione lenta; pronti per API reali.', 'Deterministic simulated data with slow variation; ready for real APIs.')}
            </p>
          </div>
          <label className="cr-edm">
            <span>
              <b>{t('Tendenza EDM-IDM', 'EDM-IDM tendency')}</b>
              <em>{Math.round(edm * 100)}</em>
            </span>
            <input type="range" min={0} max={1} step={0.01} value={edm} onChange={(event) => setEdm(Number(event.target.value))} />
            <small>{t('misura, non tono: struttura ritmica, energia, sidechain', 'measure, not key: rhythmic structure, energy, sidechain')}</small>
          </label>
          <div className="cr-mixpanel">
            <p className="cr-eyebrow">{t('Mix spettrale · 0 = muto', 'Spectral mix · 0 = mute')}</p>
            {(['low', 'mid', 'high'] as const).map((band) => {
              const gain = mix[band]
              const db = gainToDb(gain)
              return (
                <label key={band} className="cr-mix">
                  <span>
                    <b>{band === 'low' ? 'LOW' : band === 'mid' ? 'MID' : 'HIGH'}</b>
                    <em>{gain <= 0 ? t('MUTO', 'MUTE') : `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`}</em>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.01}
                    value={gain}
                    onChange={(event) => setMix((current) => ({ ...current, [band]: Number(event.target.value) }))}
                  />
                </label>
              )
            })}
            <button type="button" className="cr-mixreset" onClick={() => setMix({ ...MIX_BANDS.defaultGains })}>
              {t('Ripristina mix bilanciato', 'Reset balanced mix')}
            </button>
          </div>
          <p className="cr-eyebrow">{t('Parametri effettivi · organismo + funzione + condizione', 'Effective parameters · organism + function + condition')}</p>
          <div className="cr-sliders">
            {CREATURE_PARAMETERS.map((spec) => (
              <label key={spec.id} className="cr-slider">
                <span>
                  <b>{pick(spec.label)}</b>
                  <em>{Math.round(conditioned[spec.id] * 100)}</em>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={conditioned[spec.id]}
                  onChange={(event) => setParameter(spec.id, Number(event.target.value))}
                />
                <small>
                  {pick(spec.low)} — {pick(spec.high)}
                </small>
              </label>
            ))}
          </div>
          <div className="cr-midi-panel">
            <p className="cr-eyebrow">{t('Seme MIDI · pattern generativo', 'MIDI seed · generative pattern')}</p>
            <div className="cr-midi-grid">
              <label className="cr-media-select">
                <span>{t('MAESTRO · autore', 'MAESTRO · author')}</span>
                <select value={midiAuthor} onChange={(event) => selectMidiAuthor(event.target.value)}>
                  {MAESTRO_AUTHORS.map((author) => (
                    <option key={author} value={author}>{author}</option>
                  ))}
                </select>
              </label>
              <label className="cr-media-select">
                <span>{t('Opera', 'Artwork')}</span>
                <select value={midiArtworkId} onChange={(event) => setMidiArtworkId(event.target.value)}>
                  {artworksByAuthor(midiAuthor).map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.artwork}</option>
                  ))}
                </select>
              </label>
            </div>
            {(() => {
              const entry = maestroEntryById(midiArtworkId)
              return entry ? (
                <p className="cr-media-note">
                  {lang === 'it' ? entry.note.it : entry.note.en} · {entry.year} · {entry.tempoBpm} BPM
                </p>
              ) : null
            })()}
            <div className="cr-midi-actions">
              <button type="button" className="cr-media-btn" onClick={loadMaestroArtwork}>
                {t('Usa come seme', 'Use as seed')}
              </button>
              <button type="button" className="cr-media-btn" onClick={() => midiInputRef.current?.click()}>
                {t('Carica MIDI', 'Load MIDI')}
              </button>
              {midiSeed ? (
                <button type="button" className="cr-media-btn" onClick={clearMidiSeed}>
                  {t('Rimuovi seme', 'Remove seed')}
                </button>
              ) : null}
            </div>
            <input
              ref={midiInputRef}
              type="file"
              accept=".mid,.midi,audio/midi,audio/x-midi"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void loadMidiFile(file)
                event.currentTarget.value = ''
              }}
            />
            {midiSeed ? (
              <div className="cr-midi-seed">
                <p className="cr-midi-title">
                  <b>{midiSeed.artwork}</b>
                  {midiSeed.year ? ` · ${midiSeed.year}` : ''}
                </p>
                <p className="cr-media-note">
                  {midiSeed.author} · {t('sorgente', 'source')} {midiSeed.source === 'maestro' ? 'MAESTRO' : 'MIDI'} · {midiSeed.notes.length} {t('note', 'notes')} · {t('polifonia max', 'max polyphony')} {midiSeed.polyphony.max}
                </p>
                <div className="cr-midi-stats">
                  <span>{midiSeed.tempoBpm} BPM</span>
                  <span>{midiSeed.duration.toFixed(1)} s</span>
                  <span>{t('densità', 'density')} {midiSeed.density.toFixed(1)}/s</span>
                  <span>{t('polifonia media', 'mean polyphony')} {midiSeed.polyphony.mean.toFixed(2)}</span>
                </div>
                <div className="cr-midi-poly" aria-label={t('Distribuzione polifonica', 'Polyphonic distribution')}>
                  {midiSeed.polyphony.histogram.map((bin) => (
                    <div key={bin.voices} className="cr-midi-poly-row">
                      <span>{bin.voices}v</span>
                      <i><b style={{ width: `${Math.round(bin.share * 100)}%` }} /></i>
                      <em>{Math.round(bin.share * 100)}%</em>
                    </div>
                  ))}
                </div>
                <p className="cr-media-note">
                  {t(
                    'La generazione segue ritmo, contorno e distribuzione polifonica del seme; l’accordatura è microtonale secondo i cent della creatura.',
                    'Generation follows the seed’s rhythm, contour and polyphonic distribution; tuning is microtonal according to the creature’s cents.',
                  )}
                </p>
                <div className="cr-midi-export">
                  <label className="cr-check">
                    <input
                      type="checkbox"
                      checked={midiGlissando}
                      onChange={(event) => setMidiGlissando(event.target.checked)}
                    />
                    <span>{t('Glissando in attacco (bending 35 cent)', 'Attack glissando (35-cent bending)')}</span>
                  </label>
                  <button type="button" className="cr-download" onClick={downloadSeedMidi}>
                    ⬇ {t('MIDI microtonale (.mid)', 'Microtonal MIDI (.mid)')}
                  </button>
                  <p className="cr-media-note">
                    {t(
                      'Include RPN bend range ±2 semitoni, pitch bend per i cent di ogni nota (risoluzione ~0.024 cent), glissando opzionale; i canali sono allocati per preservare la polifonia.',
                      'Includes RPN bend range ±2 semitones, pitch bend for each note’s cents (~0.024 cent resolution), optional glissando; channels are allocated to preserve polyphony.',
                    )}
                  </p>
                </div>
              </div>
            ) : null}
            {midiNotice ? <p className="cr-media-note">{midiNotice}</p> : null}
          </div>
          <div className="cr-media-panel">
            <p className="cr-eyebrow">{t('Campo visivo · immagine, 3D, BIM, camera', 'Visual field · image, 3D, BIM, camera')}</p>
            <div className="cr-media-buttons">
              <button type="button" className="cr-media-btn" onClick={() => imageInputRef.current?.click()}>
                {t('Immagine 2D', '2D image')}
              </button>
              <button type="button" className="cr-media-btn" onClick={() => modelInputRef.current?.click()}>
                {t('Modello 3D', '3D model')}
              </button>
              <button
                type="button"
                className={`cr-media-btn${cameraOpen ? ' is-active' : ''}`}
                onClick={() => (cameraOpen ? stopCamera() : void openCamera())}
              >
                {cameraOpen ? t('Chiudi camera', 'Close camera') : t('Camera', 'Camera')}
              </button>
            </div>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) loadImageFile(file)
                event.currentTarget.value = ''
              }}
            />
            <input
              ref={modelInputRef}
              type="file"
              accept=".glb,.gltf,.obj,model/gltf-binary,model/gltf+json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void loadModelFile(file)
                event.currentTarget.value = ''
              }}
            />
            <label className="cr-media-select">
              <span>{t('Libreria BIM', 'BIM library')}</span>
              <select
                value={bimSpecimenId ?? ''}
                onChange={(event) => {
                  const id = (event.target.value || null) as BimSpecimenId | null
                  setBimSpecimenId(id)
                  if (id) setUploadedModel(null)
                  setMediaNotice(null)
                }}
              >
                <option value="">{t('— nessuno —', '— none —')}</option>
                {BIM_LIBRARY.map((spec) => (
                  <option key={spec.id} value={spec.id}>{pick(spec.label)}</option>
                ))}
              </select>
            </label>
            {bimSpecimenId ? (
              <p className="cr-media-note">
                {pick(BIM_LIBRARY.find((spec) => spec.id === bimSpecimenId)?.summary ?? { it: '', en: '' })}
                {' · '}{t('visibile nella vista 3D Habitat', 'visible in the 3D Habitat view')}
              </p>
            ) : null}
            {uploadedModel ? (
              <p className="cr-media-note">
                {t('3D', '3D')}: {uploadedModel.name} · {t('visibile nella vista 3D Habitat', 'visible in the 3D Habitat view')}{' '}
                <button type="button" className="cr-media-remove" onClick={() => setUploadedModel(null)}>✕</button>
              </p>
            ) : null}
            {cameraOpen ? (
              <div className="cr-camera">
                <video ref={cameraVideoRef} className="cr-camera-video" muted playsInline autoPlay />
                {cameraError ? <p className="cr-record-error">{cameraError}</p> : null}
                <div className="cr-camera-actions">
                  <button type="button" className="cr-media-btn" onClick={takePhoto} disabled={!cameraReady || clipRecording}>
                    {t('Scatta foto', 'Take photo')}
                  </button>
                  {clipRecording ? (
                    <button type="button" className="cr-media-btn is-active" onClick={stopClip}>
                      {t(`■ Stop · ${clipSeconds.toFixed(1)}s`, `■ Stop · ${clipSeconds.toFixed(1)}s`)}
                    </button>
                  ) : (
                    <button type="button" className="cr-media-btn" onClick={startClip} disabled={!cameraReady}>
                      {t('● Clip 3s', '● 3s clip')}
                    </button>
                  )}
                </div>
                <p className="cr-media-note">
                  {t('Il video si ferma da solo a 3 secondi. Foto e clip popolano le cellule.', 'Video stops by itself at 3 seconds. Photo and clip populate the cells.')}
                </p>
              </div>
            ) : null}
            {cellPreview ? (
              <div className="cr-media-preview">
                {cellPreview.kind === 'image' ? (
                  <img src={cellPreview.url} alt={cellPreview.name} />
                ) : (
                  <video
                    ref={mediaVideoRef}
                    src={cellPreview.url}
                    muted
                    loop
                    playsInline
                    autoPlay
                    onLoadedData={(event) => void event.currentTarget.play().catch(() => {})}
                  />
                )}
                <div className="cr-media-preview-meta">
                  <small>{cellPreview.name}</small>
                  <a className="cr-media-download" href={cellPreview.url} download={cellPreview.name} title={t('Scarica', 'Download')}>⬇</a>
                  <button
                    type="button"
                    className="cr-media-remove"
                    onClick={clearCellMedia}
                    title={t('Rimuovi immagine', 'Remove image')}
                  >
                    ✕
                  </button>
                </div>
                <p className="cr-media-note">
                  {t('Cellule popolate dall’immagine', 'Cells populated by the image')}
                  {cellGrid ? ` · ${cellGrid.size}×${cellGrid.size}` : ''}
                </p>
              </div>
            ) : null}
            {mediaNotice ? <p className="cr-media-note">{mediaNotice}</p> : null}
          </div>
          <div className="cr-actions">
            <button type="button" className={`cr-listen${playing ? ' is-playing' : ''}`} onClick={() => void toggleAudio()} aria-pressed={playing}>
              <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
              {playing ? t('Silenzia', 'Silence') : t('Ascolta', 'Listen')}
            </button>
            <div className="cr-record-row">
              <select
                className="cr-record-mode"
                value={recordMode}
                disabled={recording}
                onChange={(event) => setRecordMode(event.target.value as 'flac' | 'av')}
                aria-label={t('Formato di registrazione', 'Recording format')}
              >
                <option value="flac">{t('Solo audio · MP3 320 kbps', 'Audio only · MP3 320 kbps')}</option>
                <option value="av">{t(`Audio + video · ${videoFormat.label} (+ MP3)`, `Audio + video · ${videoFormat.label} (+ MP3)`)}</option>
              </select>
              <button
                type="button"
                className={`cr-record${recording ? ' is-recording' : ''}`}
                onClick={() => (recording ? void stopRecording() : void startRecording())}
              >
                {recording
                  ? t(`■ Ferma e scarica · ${recordSeconds}s`, `■ Stop and download · ${recordSeconds}s`)
                  : recordMode === 'flac'
                    ? t('● Registra audio (MP3 320 kbps)', '● Record audio (MP3 320 kbps)')
                    : t(`● Registra sessione (${videoFormat.label} + MP3)`, `● Record session (${videoFormat.label} + MP3)`)}
              </button>
            </div>
            {recordInfo ? <p className="cr-record-info">{recordInfo}</p> : null}
            {recordError ? <p className="cr-record-error">{recordError}</p> : null}
            {recordFiles.length > 0 ? (
              <div className="cr-record-files">
                {recordFiles.map((file) => (
                  <button
                    key={file.filename}
                    type="button"
                    className="cr-download"
                    onClick={() => downloadBlob(file.blob, file.filename)}
                  >
                    ⬇ {file.label}
                  </button>
                ))}
              </div>
            ) : null}
            <button type="button" className="cr-reset" onClick={reset}>
              {t('Ripristina l’organismo', 'Reset the organism')}
            </button>
          </div>
        </aside>

        <main className="cr-stage">
          <div className="cr-stage-head">
            <strong>{pick(organism.name)}</strong>
            <span>{pick(organism.motto)}</span>
            {evolving ? (
              <em className="cr-condition-badge" style={{ borderColor: condition.color, color: condition.color }}>
                {pick(condition.label)} · {Math.round(evolution.phase * 100)}%
              </em>
            ) : null}
          </div>
          <CreatureField
            mapping={mapping}
            playing={playing}
            functionId={functionId}
            organismId={organismId}
            conditionId={evolving ? evolution.condition : null}
            impact={impact}
            parameters={effective}
            fractal={variation.fractal}
            manualEnergy={Math.max(disruptLevel, touchSignals.reduce((max, signal) => Math.max(max, signal.level), 0))}
            touchSignals={touchSignals}
            cellGrid={cellGrid}
            onTouchStart={startTouch}
            onTouchMove={moveTouch}
            onTouchEnd={releaseTouch}
            label={t('Campo dell’organismo', 'Organism field')}
          />
          <div className="cr-touch-legend">
            <span className="cr-eyebrow">{t('Tocca la creatura · aree e parametri', 'Touch the creature · areas and parameters')}</span>
            <div className="cr-touch-grid">
              {TOUCH_REGIONS.map((spec) => {
                const active = touchSignals
                  .filter((signal) => signal.region === spec.id)
                  .reduce((max, signal) => Math.max(max, signal.level), 0)
                return (
                  <div key={spec.id} className={`cr-touch-item${active > 0.01 ? ' is-active' : ''}`}>
                    <strong>{pick(spec.label)}</strong>
                    <span>{pick(spec.summary)}</span>
                    <em style={{ width: `${Math.round(active * 100)}%` }} />
                  </div>
                )
              })}
            </div>
            <p className="cr-hint">
              {t(
                'Tieni premuto su centro, confine, propaggini o campo: l’interferenza cresce con la durata e, al rilascio, persiste in proporzione alla durata.',
                'Hold the core, boundary, outgrowths or field: the interference grows with duration and, on release, persists in proportion to how long it lasted.',
              )}
            </p>
          </div>
          <p className="cr-form">
            {t('Forma', 'Form')}: <b>{pick(organism.name)}</b> × {pick(livingFunction.label)}
            {evolving ? <> × <b style={{ color: condition.color }}>{pick(condition.label)}</b></> : null}
            {' · '}{t('habitat', 'habitat')} {Math.round(impact.comfort * 100)}%
          </p>
          <p className="cr-stage-note">
            {t(
              'Il corpo respira: la membrana si apre, il tessuto si addensa, il glitch è un riflesso. La funzione vitale domina il tempo (dormire 40–60, nutrirsi 70–80, riprodursi 90–110, alleanze 110–130) con accenti microtonali e droni stabili; nessuna regola armonica.',
              'The body breathes: the membrane opens, the tissue thickens, glitch is a reflex. The living function dominates tempo (sleeping 40–60, eating 70–80, reproduction 90–110, social 110–130) with microtonal accents and stable drones; no harmonic rules.',
            )}
          </p>
        </main>

        <aside className="cr-readout" aria-label={t('Lettura parametrica', 'Parametric readout')}>
          <p className="cr-eyebrow">{t('Condizione', 'Condition')}</p>
          <p className="cr-function-now">
            <b style={{ color: condition.color }}>{pick(condition.label)}</b> · {t('EDM', 'EDM')} {Math.round(edmTendency * 100)}% · {Math.round(evolution.phase * 100)}%
          </p>
          <p className="cr-function-now">
            <b>{pick(livingFunction.label)}</b> · {FUNCTION_TEMPO_RANGES[functionId][0]}–{FUNCTION_TEMPO_RANGES[functionId][1]} BPM
          </p>
          <p className="cr-eyebrow">{t('Funzione in corso', 'Current function')}</p>
          <p className="cr-function-now">
            <b>{pick(livingFunction.label)}</b> — {pick(livingFunction.verb)} · {Math.round(functionIntensity * 100)}%
          </p>
          <p className="cr-eyebrow">{t('Scenario sonoro', 'Sound scenario')}</p>
          <p className="cr-function-now">
            <b>{scenario === 'mobility' ? t('Mobilità', 'Mobility') : t('Habitat / paesaggio', 'Habitat / landscape')}</b>
            {' · '}
            {t('cluster', 'clusters')} {mapping.sound.clusterRate.toFixed(1)}/s × {mapping.sound.clusterSize}
            {' · '}
            {t('stab', 'stab')} {pct(mapping.sound.stab)}
          </p>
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
            <div><dt>{pick(SOUND_LABELS.baseHz!)}</dt><dd>{evolved.baseHz.toFixed(1)} Hz</dd></div>
            <div><dt>Timbre</dt><dd>{evolved.timbre}</dd></div>
            <div><dt>{t('Intervallo', 'Range')}</dt><dd>{Math.round(evolved.pitchMinHz)}–{Math.round(evolved.pitchMaxHz)} Hz</dd></div>
            <div><dt>{t('Rumore', 'Noise')}</dt><dd>{pct(evolved.noiseMix)}</dd></div>
            <div><dt>{pick(SOUND_LABELS.voices!)}</dt><dd>{mapping.sound.voiceCount}</dd></div>
            <div><dt>{pick(SOUND_LABELS.drift!)}</dt><dd>{mapping.sound.driftCentsPerSecond.toFixed(1)} ¢/s</dd></div>
            <div><dt>{pick(SOUND_LABELS.glitchRate!)}</dt><dd>{mapping.sound.glitchRate.toFixed(1)}/s</dd></div>
            <div><dt>{pick(SOUND_LABELS.drums!)}</dt><dd>{pct(mapping.sound.drumIntensity)}</dd></div>
            <div><dt>{pick(SOUND_LABELS.tempo!)}</dt><dd>{mapping.sound.tempoBpm} BPM</dd></div>
            <div><dt>{t('Cassa', 'Kick')}</dt><dd>{mapping.sound.fourOnFloor ? '4/4' : '1·3'}</dd></div>
            <div><dt>{t('Basso in levare', 'Offbeat bass')}</dt><dd>{pct(mapping.sound.offbeatBass)}</dd></div>
            <div><dt>{t('Hat', 'Hats')}</dt><dd>{pct(mapping.sound.hatDensity)}</dd></div>
            <div><dt>Clap</dt><dd>{pct(mapping.sound.clap)}</dd></div>
            <div><dt>{t('Energia', 'Energy')}</dt><dd>{pct(mapping.sound.energy)}</dd></div>
            <div><dt>{t('Variazione', 'Variation')}</dt><dd>{pct(mapping.sound.variation)}</dd></div>
            <div><dt>Sidechain</dt><dd>{pct(mapping.sound.sidechain)}</dd></div>
            <div><dt>{t('Accenti', 'Accents')}</dt><dd>{pct(mapping.sound.accentRate)}</dd></div>
            <div><dt>{t('Droni stabili', 'Stable drones')}</dt><dd>{pct(mapping.sound.droneStability)}</dd></div>
            <div><dt>{t('Cluster', 'Clusters')}</dt><dd>{mapping.sound.clusterRate.toFixed(1)}/s · {mapping.sound.clusterSize}</dd></div>
            <div><dt>Stab</dt><dd>{pct(mapping.sound.stab)}</dd></div>
            <div><dt>{pick(SOUND_LABELS.breath!)}</dt><dd>{mapping.sound.breathSeconds.toFixed(1)} s</dd></div>
          </dl>

          <p className="cr-eyebrow">{t('Generazione ∞', 'Endless generation')}</p>
          <p className="cr-function-now">
            {t('spettro', 'spectrum')} {pct(evolved.spectral)} · {t('frattale', 'fractal')} ×{variation.fractal.depth} · {t('simmetria', 'symmetry')} {variation.fractal.symmetry}
          </p>
          <p className="cr-eyebrow">{pick(SOUND_LABELS.tuning!)} ({t('cents', 'cents')})</p>
          <ul className="cr-tuning">
            {evolved.tuningCents.map((cents) => (
              <li key={cents}>{cents.toFixed(1)}¢</li>
            ))}
          </ul>

          <p className="cr-eyebrow">{t('Obiettivi EDM (dataficazione)', 'EDM objectives (datafication)')}</p>
          <ul className="cr-objectives">
            {(Object.keys(EDM_TARGETS) as Array<keyof typeof EDM_TARGETS>).map((id) => (
              <li key={id}>
                <span>{t(OBJECTIVE_LABELS[id].it, OBJECTIVE_LABELS[id].en)}</span>
                <i>
                  <b style={{ width: `${Math.round(objectives[id] * 100)}%` }} />
                  <em style={{ left: `${Math.round(EDM_TARGETS[id] * 100)}%` }} />
                </i>
                <b>{Math.round(objectives[id] * 100)}%</b>
              </li>
            ))}
          </ul>
          <p className="cr-hint">{t(EDM_HINTS[weakest].it, EDM_HINTS[weakest].en)}</p>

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
      <section className="cr-ambit" aria-label={t('Habitat come ambito della vitalità abitativa', 'Habitat as the field of habitat vitality')}>
        <div className="cr-ambit-head">
          <div className="cr-tabs" role="group" aria-label={t('Visualizzazione', 'Visualization')}>
            <button type="button" aria-pressed={panel === 'habitat'} className={panel === 'habitat' ? 'is-active' : ''} onClick={() => setPanel('habitat')}>
              {t('Habitat / ambito', 'Habitat / field')}
            </button>
            <button type="button" aria-pressed={panel === 'city'} className={panel === 'city' ? 'is-active' : ''} onClick={() => setPanel('city')}>
              {t('Città / mobilità', 'City / mobility')}
            </button>
          </div>
          <span>
            {panel === 'habitat'
              ? `${pick(bestLayout.label)} × ${pick(bestGarden.label)} · ${t('morphing', 'morphing')} ${Math.round(habitatMorph * 100)}%`
              : `${pick(organism.cityRole)} · ${t('cluster', 'clusters')} ${mapping.sound.clusterRate.toFixed(1)}/s × ${mapping.sound.clusterSize} · ${t('stab', 'stab')} ${pct(mapping.sound.stab)}`}
          </span>
          <button type="button" className="cr-ambit-3d" onClick={() => setSpaceOpen(true)}>3D ⛶</button>
        </div>
        <div className="cr-ambit-body">
          {panel === 'habitat' ? (
            <>
              <div className="cr-ambit-visual" onDoubleClick={() => setSpaceOpen(true)} title={t('Doppio click: vista 3D', 'Double-click: 3D view')}>
                <HabitatMorphCanvas
                  mapping={mapping}
                  correlation={correlation}
                  layoutId={bestLayout.id}
                  gardenId={bestGarden.id}
                  organismId={organismId}
                  functionId={functionId}
                  impact={impact}
                  morph={habitatMorph}
                  playing={playing}
                  palette={palette}
                  complexity={complexity}
                  parameters={effective}
                />
                <span className="cr-ambit-dbl">{t('Doppio click: vista 3D dello spazio abitabile', 'Double-click: 3D view of the habitable space')}</span>
              </div>
              <aside className="cr-ambit-side">
                <ul className="cr-ambit-zones">
                  {HUMAN_FUNCTION_ZONES.map((zone) => (
                    <li key={zone.id} className={zone.functionId === functionId ? 'is-active' : ''}>
                      <span>{pick(HABITAT_ORGANS[zone.id].metaphor)}</span>
                      <b>{pct(impact.zones[zone.id])}</b>
                    </li>
                  ))}
                </ul>
                <p className="cr-ambit-ref"><strong>{pick(bestLayout.author)}</strong> — {pick(bestLayout.reference)}</p>
                <p className="cr-ambit-ref"><strong>{pick(bestGarden.author)}</strong> — {pick(bestGarden.summary)}</p>
              </aside>
            </>
          ) : (
            <>
              <div
                className="cr-ambit-city"
                onDoubleClick={() => setSpaceOpen(true)}
                title={t('Doppio click: vista 3D della strada', 'Double-click: 3D street view')}
              >
                <CityMobilityField mapping={mapping} mobility={mobility} functionId={functionId} palette={palette} complexity={complexity} />
                <span className="cr-ambit-dbl">{t('Doppio click: MG Road, umano nel traffico', 'Double-click: MG Road, human in traffic')}</span>
              </div>
              <aside className="cr-ambit-side">
                <ul className="cr-ambit-zones">
                  <li><span>{t('Portata', 'Throughput')}</span><b>{pct(mobility.throughput)}</b></li>
                  <li><span>{t('Condivisione', 'Sharing')}</span><b>{pct(mobility.sharing)}</b></li>
                  <li><span>{t('Resilienza', 'Resilience')}</span><b>{pct(mobility.resilience)}</b></li>
                  <li><span>{t('Attesa', 'Wait')}</span><b>{mobility.waitSeconds}s</b></li>
                  <li><span>{t('Energia/viaggio', 'Energy/trip')}</span><b>{pct(mobility.energyPerTrip)}</b></li>
                  <li><span>{t('Copertura', 'Coverage')}</span><b>{pct(mobility.coverage)}</b></li>
                </ul>
                <p className="cr-ambit-ref">{pick(organism.cityRole)}</p>
              </aside>
            </>
          )}
        </div>
      </section>
      {spaceOpen ? (
        <HabitatSpaceOverlay
          mapping={mapping}
          correlation={correlation}
          impact={impact}
          parameters={effective}
          functionId={functionId}
          conditionId={evolving ? evolution.condition : null}
          organismId={organismId}
          layoutId={bestLayout.id}
          gardenId={bestGarden.id}
          mobility={mobility}
          playing={playing}
          lang={lang}
          initialVariant={panel === 'city' ? 'street' : 'habitat'}
          disruptLevel={disruptLevel}
          bimSpecimenId={bimSpecimenId}
          uploadedModel={uploadedModel}
          lastDisrupt={lastDisrupt}
          onDisrupt={triggerDisrupt}
          onStreetDisrupt={triggerStreetDisrupt}
          onPatch={(seed, closed) => void startPatch(seed, closed)}
          onLoopPatch={(seed, closed) => loopPatch(seed, closed)}
          onProliferate={proliferate}
          onClosedCoverage={setClosedCoverage}
          onClearPatches={clearPatches}
          onClose={closeSpace}
        />
      ) : null}
      <footer className="sys-credit">
        °Space as a living creature° — {t('concept e design DNA', 'concept and design DNA')} <strong>Lorenzo Brusci</strong> · SED
      </footer>
    </div>
  )
}
