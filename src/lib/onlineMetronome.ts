export const MIN_BPM = 30
export const MAX_BPM = 240
export const DEFAULT_BPM = 120
export const DEFAULT_TIME_SIGNATURE: TimeSignatureId = '4/4'
export const DEFAULT_SOUND_PROFILE: SoundProfileId = 'woodblock'

export const MIN_MS_PER_BEAT = 60000 / MAX_BPM // 250 ms
export const MAX_MS_PER_BEAT = 60000 / MIN_BPM // 2000 ms

export const TAP_MIN_INTERVAL_MS = 200
export const TAP_MAX_INTERVAL_MS = 2500
export const TAP_MAX_SAMPLES = 8
export const TAP_OUTLIER_RATIO = 0.5

export type BeatAccent = 'accent' | 'secondary' | 'normal' | 'mute'

export type TimeSignatureId =
  | '2/4'
  | '3/4'
  | '4/4'
  | '5/4'
  | '6/8'
  | '7/8'
  | '3/8'
  | '12/8'

export type SoundProfileId = 'woodblock' | 'click' | 'sine'

export type TempoMarkingId =
  | 'grave'
  | 'largo'
  | 'adagio'
  | 'andante'
  | 'moderato'
  | 'allegro'
  | 'presto'
  | 'prestissimo'

export type BpmErrorCode = 'empty' | 'not_a_number' | 'out_of_range'

export interface BpmValidationResult {
  ok: boolean
  value: number | null
  clamped: number | null
  wasClamped: boolean
  error: BpmErrorCode | null
}

export interface TempoMarking {
  id: TempoMarkingId
  label: string
  minBpm: number
  maxBpm: number
  presetBpm: number
  descZh: string
  descEn: string
  descJa: string
}

export interface TimeSignatureDefinition {
  id: TimeSignatureId
  beats: number
  beatUnit: number
  compound: boolean
  defaultPattern: readonly BeatAccent[]
  descZh: string
  descEn: string
  descJa: string
}

export interface QuickBpmPreset {
  bpm: number
  labelZh: string
  labelEn: string
  labelJa: string
}

export interface SoundProfileConfig {
  id: SoundProfileId
  oscillatorType: 'triangle' | 'square' | 'sine'
  frequencies: Record<Exclude<BeatAccent, 'mute'>, number>
  durationSeconds: Record<Exclude<BeatAccent, 'mute'>, number>
  gainScale: Record<Exclude<BeatAccent, 'mute'>, number>
}

export interface BeatToneConfig {
  oscillatorType: 'triangle' | 'square' | 'sine'
  frequency: number
  durationSeconds: number
  gain: number
}

export type TapTempoStatus =
  | 'empty'
  | 'need_more_taps'
  | 'ok'
  | 'reset'
  | 'too_fast'
  | 'invalid_input'

export interface TapTempoOptions {
  minIntervalMs?: number
  maxIntervalMs?: number
  maxSamples?: number
  outlierRatio?: number
}

export interface TapTempoResult {
  timestamps: number[]
  intervals: number[]
  filteredIntervals: number[]
  discardedCount: number
  averageIntervalMs: number | null
  rawBpm: number | null
  bpm: number | null
  wasClamped: boolean
  status: TapTempoStatus
}

/**
 * Classic Italian tempo markings covering the full 30–240 BPM range without gaps.
 * Includes Largo, Adagio, Andante, Moderato, Allegro, and Presto.
 */
export const TEMPO_MARKINGS: readonly TempoMarking[] = [
  {
    id: 'grave',
    label: 'Grave',
    minBpm: 30,
    maxBpm: 39,
    presetBpm: 36,
    descZh: '庄严、极慢',
    descEn: 'Slow and solemn',
    descJa: '荘重に、極めて遅く',
  },
  {
    id: 'largo',
    label: 'Largo',
    minBpm: 40,
    maxBpm: 65,
    presetBpm: 56,
    descZh: '广板、宽广缓慢',
    descEn: 'Broadly and slowly',
    descJa: '広く、ゆるやかに',
  },
  {
    id: 'adagio',
    label: 'Adagio',
    minBpm: 66,
    maxBpm: 75,
    presetBpm: 70,
    descZh: '柔板、从容舒缓',
    descEn: 'Slow and stately',
    descJa: 'ゆるやかに、静かに',
  },
  {
    id: 'andante',
    label: 'Andante',
    minBpm: 76,
    maxBpm: 107,
    presetBpm: 92,
    descZh: '行板、如步行般自然',
    descEn: 'At a walking pace',
    descJa: '歩くような速さで',
  },
  {
    id: 'moderato',
    label: 'Moderato',
    minBpm: 108,
    maxBpm: 119,
    presetBpm: 112,
    descZh: '中板、速度适中',
    descEn: 'Moderately',
    descJa: '中くらいの速さで',
  },
  {
    id: 'allegro',
    label: 'Allegro',
    minBpm: 120,
    maxBpm: 167,
    presetBpm: 132,
    descZh: '快板、轻快活泼',
    descEn: 'Fast, quick, and bright',
    descJa: '速く、活発に',
  },
  {
    id: 'presto',
    label: 'Presto',
    minBpm: 168,
    maxBpm: 199,
    presetBpm: 180,
    descZh: '急板、非常快速',
    descEn: 'Very fast',
    descJa: '急速に、非常に速く',
  },
  {
    id: 'prestissimo',
    label: 'Prestissimo',
    minBpm: 200,
    maxBpm: 240,
    presetBpm: 216,
    descZh: '最急板、竭尽全力之快',
    descEn: 'Extremely fast',
    descJa: '極めて急速に',
  },
] as const

export const TIME_SIGNATURES: readonly TimeSignatureDefinition[] = [
  {
    id: '2/4',
    beats: 2,
    beatUnit: 4,
    compound: false,
    defaultPattern: ['accent', 'normal'],
    descZh: '二拍子（进行曲）',
    descEn: 'Duple meter (march)',
    descJa: '2拍子（行進曲）',
  },
  {
    id: '3/4',
    beats: 3,
    beatUnit: 4,
    compound: false,
    defaultPattern: ['accent', 'normal', 'normal'],
    descZh: '三拍子（圆舞曲）',
    descEn: 'Triple meter (waltz)',
    descJa: '3拍子（ワルツ）',
  },
  {
    id: '4/4',
    beats: 4,
    beatUnit: 4,
    compound: false,
    defaultPattern: ['accent', 'normal', 'secondary', 'normal'],
    descZh: '四拍子（最常用）',
    descEn: 'Common time',
    descJa: '4拍子（標準）',
  },
  {
    id: '5/4',
    beats: 5,
    beatUnit: 4,
    compound: false,
    defaultPattern: ['accent', 'normal', 'normal', 'secondary', 'normal'],
    descZh: '五拍子（3+2 复合）',
    descEn: 'Quintuple (3+2)',
    descJa: '5拍子（3+2）',
  },
  {
    id: '6/8',
    beats: 6,
    beatUnit: 8,
    compound: true,
    defaultPattern: ['accent', 'normal', 'normal', 'secondary', 'normal', 'normal'],
    descZh: '六八拍（复二拍子）',
    descEn: 'Compound duple',
    descJa: '6/8拍子（複合2拍子）',
  },
  {
    id: '7/8',
    beats: 7,
    beatUnit: 8,
    compound: true,
    defaultPattern: ['accent', 'normal', 'normal', 'secondary', 'normal', 'secondary', 'normal'],
    descZh: '七八拍（3+2+2）',
    descEn: 'Asymmetric (3+2+2)',
    descJa: '7/8拍子（3+2+2）',
  },
  {
    id: '3/8',
    beats: 3,
    beatUnit: 8,
    compound: false,
    defaultPattern: ['accent', 'normal', 'normal'],
    descZh: '三八拍',
    descEn: 'Quick triple meter',
    descJa: '3/8拍子',
  },
  {
    id: '12/8',
    beats: 12,
    beatUnit: 8,
    compound: true,
    defaultPattern: [
      'accent', 'normal', 'normal',
      'secondary', 'normal', 'normal',
      'secondary', 'normal', 'normal',
      'secondary', 'normal', 'normal',
    ],
    descZh: '十二八拍（蓝调/慢摇）',
    descEn: 'Compound quadruple',
    descJa: '12/8拍子（複合4拍子）',
  },
] as const

export const QUICK_BPM_PRESETS: readonly QuickBpmPreset[] = [
  { bpm: 60, labelZh: '60 · Largo', labelEn: '60 · Largo', labelJa: '60 · Largo' },
  { bpm: 80, labelZh: '80 · Andante', labelEn: '80 · Andante', labelJa: '80 · Andante' },
  { bpm: 100, labelZh: '100 · Andante', labelEn: '100 · Andante', labelJa: '100 · Andante' },
  { bpm: 120, labelZh: '120 · Allegro', labelEn: '120 · Allegro', labelJa: '120 · Allegro' },
  { bpm: 140, labelZh: '140 · Allegro', labelEn: '140 · Allegro', labelJa: '140 · Allegro' },
  { bpm: 160, labelZh: '160 · Allegro', labelEn: '160 · Allegro', labelJa: '160 · Allegro' },
  { bpm: 180, labelZh: '180 · Presto', labelEn: '180 · Presto', labelJa: '180 · Presto' },
] as const

export const SOUND_PROFILES: Record<SoundProfileId, SoundProfileConfig> = {
  woodblock: {
    id: 'woodblock',
    oscillatorType: 'triangle',
    frequencies: {
      accent: 1320,
      secondary: 1046.5,
      normal: 880,
    },
    durationSeconds: {
      accent: 0.055,
      secondary: 0.048,
      normal: 0.042,
    },
    gainScale: {
      accent: 1.0,
      secondary: 0.72,
      normal: 0.52,
    },
  },
  click: {
    id: 'click',
    oscillatorType: 'square',
    frequencies: {
      accent: 1600,
      secondary: 1200,
      normal: 950,
    },
    durationSeconds: {
      accent: 0.032,
      secondary: 0.028,
      normal: 0.024,
    },
    gainScale: {
      accent: 0.5,
      secondary: 0.35,
      normal: 0.25,
    },
  },
  sine: {
    id: 'sine',
    oscillatorType: 'sine',
    frequencies: {
      accent: 1046.5,
      secondary: 880,
      normal: 659.25,
    },
    durationSeconds: {
      accent: 0.09,
      secondary: 0.075,
      normal: 0.065,
    },
    gainScale: {
      accent: 0.95,
      secondary: 0.68,
      normal: 0.48,
    },
  },
}

const ACCENT_CYCLE: readonly BeatAccent[] = ['accent', 'secondary', 'normal', 'mute']

export function isValidBpm(bpm: number): boolean {
  return typeof bpm === 'number' && Number.isFinite(bpm) && bpm >= MIN_BPM && bpm <= MAX_BPM
}

/**
 * Clamp a finite BPM value to the supported [30, 240] integer range.
 * Throws RangeError for NaN / Infinity / non-numeric input.
 */
export function clampBpm(bpm: number): number {
  if (typeof bpm !== 'number' || !Number.isFinite(bpm)) {
    throw new RangeError(`Invalid BPM: ${String(bpm)}`)
  }
  const rounded = Math.round(bpm)
  if (rounded < MIN_BPM) return MIN_BPM
  if (rounded > MAX_BPM) return MAX_BPM
  return rounded
}

export function validateBpm(bpm: number): BpmValidationResult {
  if (typeof bpm !== 'number' || !Number.isFinite(bpm)) {
    return {
      ok: false,
      value: null,
      clamped: null,
      wasClamped: false,
      error: 'not_a_number',
    }
  }
  const rounded = Math.round(bpm)
  if (rounded < MIN_BPM || rounded > MAX_BPM) {
    const clamped = clampBpm(rounded)
    return {
      ok: false,
      value: rounded,
      clamped,
      wasClamped: true,
      error: 'out_of_range',
    }
  }
  return {
    ok: true,
    value: rounded,
    clamped: rounded,
    wasClamped: false,
    error: null,
  }
}

export function parseBpmInput(raw: string): BpmValidationResult {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return {
      ok: false,
      value: null,
      clamped: null,
      wasClamped: false,
      error: 'empty',
    }
  }
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      value: null,
      clamped: null,
      wasClamped: false,
      error: 'not_a_number',
    }
  }
  return validateBpm(Number(trimmed))
}

export function stepBpm(currentBpm: number, delta: number): number {
  if (!Number.isFinite(currentBpm) || !Number.isFinite(delta)) {
    throw new RangeError('BPM and delta must be finite numbers')
  }
  return clampBpm(currentBpm + delta)
}

/**
 * Convert BPM (30–240) to milliseconds per beat (60 BPM -> 1000 ms, 120 BPM -> 500 ms).
 */
export function bpmToMsPerBeat(bpm: number): number {
  if (!isValidBpm(bpm)) {
    throw new RangeError(`BPM must be between ${MIN_BPM} and ${MAX_BPM}, got ${String(bpm)}`)
  }
  return 60000 / bpm
}

/**
 * Convert milliseconds per beat back to BPM.
 * Validates that msPerBeat is finite, positive, and within [250, 2000] ms.
 */
export function msPerBeatToBpm(msPerBeat: number): number {
  if (
    typeof msPerBeat !== 'number' ||
    !Number.isFinite(msPerBeat) ||
    msPerBeat <= 0 ||
    msPerBeat < MIN_MS_PER_BEAT - 1e-9 ||
    msPerBeat > MAX_MS_PER_BEAT + 1e-9
  ) {
    throw new RangeError(
      `msPerBeat must be between ${MIN_MS_PER_BEAT} and ${MAX_MS_PER_BEAT}, got ${String(msPerBeat)}`
    )
  }
  return 60000 / msPerBeat
}

export function getTempoMarking(bpm: number): TempoMarking | null {
  if (!isValidBpm(bpm)) return null
  const rounded = Math.round(bpm)
  return TEMPO_MARKINGS.find(m => rounded >= m.minBpm && rounded <= m.maxBpm) ?? null
}

export function getTimeSignature(id: string): TimeSignatureDefinition | null {
  return TIME_SIGNATURES.find(ts => ts.id === id) ?? null
}

export function getDefaultAccentPattern(id: TimeSignatureId): BeatAccent[] {
  const def = getTimeSignature(id)
  if (!def) {
    throw new RangeError(`Unsupported time signature: ${String(id)}`)
  }
  return [...def.defaultPattern]
}

export function cycleBeatAccent(current: BeatAccent): BeatAccent {
  const idx = ACCENT_CYCLE.indexOf(current)
  if (idx === -1) return 'normal'
  return ACCENT_CYCLE[(idx + 1) % ACCENT_CYCLE.length]
}

export function getBeatToneConfig(
  profileId: SoundProfileId,
  accent: BeatAccent
): BeatToneConfig | null {
  if (accent === 'mute') return null
  const profile = SOUND_PROFILES[profileId] ?? SOUND_PROFILES[DEFAULT_SOUND_PROFILE]
  return {
    oscillatorType: profile.oscillatorType,
    frequency: profile.frequencies[accent],
    durationSeconds: profile.durationSeconds[accent],
    gain: profile.gainScale[accent],
  }
}

export function getNextBeatIndex(currentBeat: number, beatsPerMeasure: number): number {
  if (!Number.isInteger(beatsPerMeasure) || beatsPerMeasure <= 0) {
    throw new RangeError(`beatsPerMeasure must be a positive integer, got ${String(beatsPerMeasure)}`)
  }
  if (!Number.isInteger(currentBeat) || currentBeat < 0) return 0
  return (currentBeat + 1) % beatsPerMeasure
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2
  }
  return sorted[mid]
}

/**
 * Compute Tap Tempo BPM from a sequence of tap timestamps (in milliseconds).
 * - Empty input -> status 'empty'
 * - Non-finite or decreasing timestamps -> status 'invalid_input'
 * - Long pause (> maxIntervalMs) -> resets sequence from after the pause
 * - Very short bounce interval (< minIntervalMs) -> ignored / flagged 'too_fast'
 * - When >= 3 intervals are available, outliers deviating > outlierRatio from median are filtered out.
 */
export function calculateTapTempo(
  timestamps: readonly number[],
  options: TapTempoOptions = {}
): TapTempoResult {
  const minIntervalMs = options.minIntervalMs ?? TAP_MIN_INTERVAL_MS
  const maxIntervalMs = options.maxIntervalMs ?? TAP_MAX_INTERVAL_MS
  const maxSamples = options.maxSamples ?? TAP_MAX_SAMPLES
  const outlierRatio = options.outlierRatio ?? TAP_OUTLIER_RATIO

  if (!Array.isArray(timestamps) || timestamps.length === 0) {
    return {
      timestamps: [],
      intervals: [],
      filteredIntervals: [],
      discardedCount: 0,
      averageIntervalMs: null,
      rawBpm: null,
      bpm: null,
      wasClamped: false,
      status: 'empty',
    }
  }

  for (const ts of timestamps) {
    if (typeof ts !== 'number' || !Number.isFinite(ts) || ts < 0) {
      return {
        timestamps: [],
        intervals: [],
        filteredIntervals: [],
        discardedCount: 0,
        averageIntervalMs: null,
        rawBpm: null,
        bpm: null,
        wasClamped: false,
        status: 'invalid_input',
      }
    }
  }

  for (let i = 1; i < timestamps.length; i++) {
    if (timestamps[i] < timestamps[i - 1]) {
      return {
        timestamps: [],
        intervals: [],
        filteredIntervals: [],
        discardedCount: 0,
        averageIntervalMs: null,
        rawBpm: null,
        bpm: null,
        wasClamped: false,
        status: 'invalid_input',
      }
    }
  }

  // Keep only the contiguous tail without a reset pause
  let startIdx = 0
  let didReset = false
  for (let i = 1; i < timestamps.length; i++) {
    if (timestamps[i] - timestamps[i - 1] > maxIntervalMs) {
      startIdx = i
      didReset = true
    }
  }

  let activeTaps = timestamps.slice(startIdx)
  if (activeTaps.length > maxSamples) {
    activeTaps = activeTaps.slice(activeTaps.length - maxSamples)
  }

  if (activeTaps.length < 2) {
    return {
      timestamps: activeTaps,
      intervals: [],
      filteredIntervals: [],
      discardedCount: 0,
      averageIntervalMs: null,
      rawBpm: null,
      bpm: null,
      wasClamped: false,
      status: didReset ? 'reset' : 'need_more_taps',
    }
  }

  const allIntervals: number[] = []
  let tooFastCount = 0
  for (let i = 1; i < activeTaps.length; i++) {
    const delta = activeTaps[i] - activeTaps[i - 1]
    if (delta < minIntervalMs) {
      tooFastCount++
      continue
    }
    allIntervals.push(delta)
  }

  if (allIntervals.length === 0) {
    return {
      timestamps: activeTaps,
      intervals: [],
      filteredIntervals: [],
      discardedCount: tooFastCount,
      averageIntervalMs: null,
      rawBpm: null,
      bpm: null,
      wasClamped: false,
      status: 'too_fast',
    }
  }

  let filteredIntervals = [...allIntervals]
  let outlierDiscarded = 0

  if (allIntervals.length >= 3) {
    const med = median(allIntervals)
    const minKeep = med * (1 - outlierRatio)
    const maxKeep = med * (1 + outlierRatio)
    const kept = allIntervals.filter(d => d >= minKeep && d <= maxKeep)
    if (kept.length > 0) {
      outlierDiscarded = allIntervals.length - kept.length
      filteredIntervals = kept
    }
  }

  const sum = filteredIntervals.reduce((acc, v) => acc + v, 0)
  const averageIntervalMs = sum / filteredIntervals.length
  const rawBpm = 60000 / averageIntervalMs
  const roundedRaw = Math.round(rawBpm)
  const clamped = clampBpm(rawBpm)
  const wasClamped = roundedRaw < MIN_BPM || roundedRaw > MAX_BPM

  return {
    timestamps: activeTaps,
    intervals: allIntervals,
    filteredIntervals,
    discardedCount: tooFastCount + outlierDiscarded,
    averageIntervalMs,
    rawBpm,
    bpm: clamped,
    wasClamped,
    status: didReset ? 'reset' : 'ok',
  }
}

/**
 * Record a new tap timestamp onto an existing history and return the updated result.
 */
export function recordTap(
  existingTimestamps: readonly number[],
  nowMs: number,
  options: TapTempoOptions = {}
): TapTempoResult {
  const minIntervalMs = options.minIntervalMs ?? TAP_MIN_INTERVAL_MS
  const maxIntervalMs = options.maxIntervalMs ?? TAP_MAX_INTERVAL_MS
  const maxSamples = options.maxSamples ?? TAP_MAX_SAMPLES

  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) {
    return {
      timestamps: [...existingTimestamps],
      intervals: [],
      filteredIntervals: [],
      discardedCount: 0,
      averageIntervalMs: null,
      rawBpm: null,
      bpm: null,
      wasClamped: false,
      status: 'invalid_input',
    }
  }

  if (existingTimestamps.length === 0) {
    return calculateTapTempo([nowMs], options)
  }

  const last = existingTimestamps[existingTimestamps.length - 1]
  if (typeof last !== 'number' || !Number.isFinite(last) || nowMs < last) {
    return calculateTapTempo([nowMs], options)
  }

  const gap = nowMs - last
  if (gap > maxIntervalMs) {
    const res = calculateTapTempo([nowMs], options)
    return { ...res, status: 'reset' }
  }

  if (gap < minIntervalMs) {
    const prev = calculateTapTempo(existingTimestamps, options)
    return { ...prev, status: 'too_fast' }
  }

  const nextTaps = [...existingTimestamps, nowMs].slice(-maxSamples)
  return calculateTapTempo(nextTaps, options)
}
