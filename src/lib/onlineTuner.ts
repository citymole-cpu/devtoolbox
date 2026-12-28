/**
 * Pure-frontend core logic for the Online Tuner tool.
 *
 * Provides:
 * - Equal-temperament frequency <-> MIDI <-> note name / cents conversions
 * - Adjustable A4 reference calibration (safe clamped range)
 * - Autocorrelation pitch detection (with RMS gate, normalized difference
 *   peak picking, and parabolic interpolation) for real-time mic audio and
 *   deterministic synthetic waveform tests
 * - Instrument tuning presets (no third-party trademarks)
 * - Closest string matching and flat / in-tune / sharp status classification
 * - Gauge needle mapping, smoothing helpers, and safe input validation
 *
 * All functions are pure and never mutate caller-provided buffers or state.
 * Zero network requests, zero persistence.
 */

export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 415
export const MAX_A4_HZ = 466

export const DEFAULT_TOLERANCE_CENTS = 5
export const MIN_TOLERANCE_CENTS = 1
export const MAX_TOLERANCE_CENTS = 25

export const DEFAULT_MIN_FREQ_HZ = 27.5 // A0
export const DEFAULT_MAX_FREQ_HZ = 2093 // C7

export const DEFAULT_MIN_RMS = 0.01
export const DEFAULT_MIN_CLARITY = 0.72

export const MAX_GAUGE_CENTS = 50

export const NOTE_NAMES_SHARP = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const

export const NOTE_NAMES_FLAT = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
] as const

export const SOLFEGE_SHARP = [
  'Do', 'Di', 'Re', 'Ri', 'Mi', 'Fa', 'Fi', 'Sol', 'Si', 'La', 'Li', 'Ti',
] as const

export const SOLFEGE_FLAT = [
  'Do', 'Ra', 'Re', 'Me', 'Mi', 'Fa', 'Se', 'Sol', 'Le', 'La', 'Te', 'Ti',
] as const

export type AccidentalStyle = 'sharp' | 'flat'

export type TuningStatus = 'idle' | 'flat' | 'in_tune' | 'sharp'

export type TuningPresetId =
  | 'chromatic'
  | 'guitar-standard'
  | 'guitar-drop-d'
  | 'guitar-eb-standard'
  | 'ukulele-standard'
  | 'violin-standard'
  | 'bass-4-standard'
  | 'cello-standard'

export type InstrumentGroup = 'chromatic' | 'guitar' | 'ukulele' | 'violin' | 'bass' | 'cello'

export interface TuningStringDef {
  /** 1-indexed string number (high string is usually 1, low string is highest number). */
  stringNumber: number
  /** Canonical sharp note label with octave, e.g. 'E2'. */
  note: string
  /** MIDI note number (A4 = 69). */
  midi: number
}

export interface TuningPresetDef {
  id: TuningPresetId
  group: InstrumentGroup
  /** Empty for chromatic mode. Strings ordered from lowest pitch to highest pitch. */
  strings: readonly TuningStringDef[]
}

export const TUNING_PRESETS: readonly TuningPresetDef[] = [
  {
    id: 'chromatic',
    group: 'chromatic',
    strings: [],
  },
  {
    id: 'guitar-standard',
    group: 'guitar',
    strings: [
      { stringNumber: 6, note: 'E2', midi: 40 },
      { stringNumber: 5, note: 'A2', midi: 45 },
      { stringNumber: 4, note: 'D3', midi: 50 },
      { stringNumber: 3, note: 'G3', midi: 55 },
      { stringNumber: 2, note: 'B3', midi: 59 },
      { stringNumber: 1, note: 'E4', midi: 64 },
    ],
  },
  {
    id: 'guitar-drop-d',
    group: 'guitar',
    strings: [
      { stringNumber: 6, note: 'D2', midi: 38 },
      { stringNumber: 5, note: 'A2', midi: 45 },
      { stringNumber: 4, note: 'D3', midi: 50 },
      { stringNumber: 3, note: 'G3', midi: 55 },
      { stringNumber: 2, note: 'B3', midi: 59 },
      { stringNumber: 1, note: 'E4', midi: 64 },
    ],
  },
  {
    id: 'guitar-eb-standard',
    group: 'guitar',
    strings: [
      { stringNumber: 6, note: 'D#2', midi: 39 },
      { stringNumber: 5, note: 'G#2', midi: 44 },
      { stringNumber: 4, note: 'C#3', midi: 49 },
      { stringNumber: 3, note: 'F#3', midi: 54 },
      { stringNumber: 2, note: 'A#3', midi: 58 },
      { stringNumber: 1, note: 'D#4', midi: 63 },
    ],
  },
  {
    id: 'ukulele-standard',
    group: 'ukulele',
    strings: [
      { stringNumber: 4, note: 'G4', midi: 67 },
      { stringNumber: 3, note: 'C4', midi: 60 },
      { stringNumber: 2, note: 'E4', midi: 64 },
      { stringNumber: 1, note: 'A4', midi: 69 },
    ],
  },
  {
    id: 'violin-standard',
    group: 'violin',
    strings: [
      { stringNumber: 4, note: 'G3', midi: 55 },
      { stringNumber: 3, note: 'D4', midi: 62 },
      { stringNumber: 2, note: 'A4', midi: 69 },
      { stringNumber: 1, note: 'E5', midi: 76 },
    ],
  },
  {
    id: 'bass-4-standard',
    group: 'bass',
    strings: [
      { stringNumber: 4, note: 'E1', midi: 28 },
      { stringNumber: 3, note: 'A1', midi: 33 },
      { stringNumber: 2, note: 'D2', midi: 38 },
      { stringNumber: 1, note: 'G2', midi: 43 },
    ],
  },
  {
    id: 'cello-standard',
    group: 'cello',
    strings: [
      { stringNumber: 4, note: 'C2', midi: 36 },
      { stringNumber: 3, note: 'G2', midi: 43 },
      { stringNumber: 2, note: 'D3', midi: 50 },
      { stringNumber: 1, note: 'A3', midi: 57 },
    ],
  },
] as const

export interface PitchDetectionOptions {
  minFreq?: number
  maxFreq?: number
  minRms?: number
  minClarity?: number
}

export interface PitchDetectionResult {
  /** Detected fundamental frequency in Hz, or null when unvoiced/invalid. */
  frequency: number | null
  /** Normalized clarity / confidence in [0, 1]. */
  clarity: number
  /** Root-mean-square signal amplitude in [0, ∞). */
  rms: number
}

export interface NoteConversionResult {
  midi: number
  exactMidi: number
  noteName: string
  pitchClass: string
  solfege: string
  octave: number
  targetFrequency: number
  cents: number
}

export interface TuningEvaluation {
  frequency: number
  targetMidi: number
  targetNote: string
  targetPitchClass: string
  targetSolfege: string
  targetOctave: number
  targetFrequency: number
  cents: number
  status: Exclude<TuningStatus, 'idle'>
  /** Matched preset string when tuning to an instrument preset, otherwise null. */
  stringNumber: number | null
}

/**
 * Clamp a reference A4 pitch to a safe finite range.
 */
export function clampA4Hz(a4Hz: number): number {
  if (!Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  return Math.min(MAX_A4_HZ, Math.max(MIN_A4_HZ, Math.round(a4Hz * 10) / 10))
}

/**
 * Clamp tuning tolerance in cents to a safe finite range.
 */
export function clampToleranceCents(tolerance: number): number {
  if (!Number.isFinite(tolerance)) return DEFAULT_TOLERANCE_CENTS
  return Math.min(MAX_TOLERANCE_CENTS, Math.max(MIN_TOLERANCE_CENTS, tolerance))
}

/**
 * Get a tuning preset definition by ID, defaulting to chromatic if unknown.
 */
export function getTuningPreset(id: TuningPresetId | string): TuningPresetDef {
  return TUNING_PRESETS.find(p => p.id === id) ?? TUNING_PRESETS[0]
}

/**
 * Convert a MIDI note number to frequency in Hz using equal temperament.
 * Returns null for non-finite or wildly out-of-range MIDI numbers.
 */
export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(midi) || midi < 0 || midi > 127) return null
  const safeA4 = clampA4Hz(a4Hz)
  return safeA4 * Math.pow(2, (midi - 69) / 12)
}

/**
 * Convert a frequency in Hz to fractional MIDI note number.
 * Returns null for non-finite or non-positive frequencies.
 */
export function frequencyToMidi(frequency: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null
  const safeA4 = clampA4Hz(a4Hz)
  return 69 + 12 * Math.log2(frequency / safeA4)
}

/**
 * Compute pitch deviation in cents from targetFrequency to frequency.
 * Positive values mean sharp (too high); negative values mean flat (too low).
 */
export function frequencyDiffCents(frequency: number, targetFrequency: number): number | null {
  if (
    !Number.isFinite(frequency) ||
    !Number.isFinite(targetFrequency) ||
    frequency <= 0 ||
    targetFrequency <= 0
  ) {
    return null
  }
  return 1200 * Math.log2(frequency / targetFrequency)
}

/**
 * Format a MIDI note integer into pitch class, solfege, octave, and full name.
 */
export function midiToNoteInfo(
  midi: number,
  accidental: AccidentalStyle = 'sharp',
): { pitchClass: string; solfege: string; octave: number; noteName: string } | null {
  if (!Number.isFinite(midi) || midi < 0 || midi > 127) return null
  const rounded = Math.round(midi)
  const idx = ((rounded % 12) + 12) % 12
  const octave = Math.floor(rounded / 12) - 1
  const names = accidental === 'flat' ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP
  const solfegeList = accidental === 'flat' ? SOLFEGE_FLAT : SOLFEGE_SHARP
  const pitchClass = names[idx]
  const solfege = solfegeList[idx]
  return {
    pitchClass,
    solfege,
    octave,
    noteName: `${pitchClass}${octave}`,
  }
}

/**
 * Convert a detected frequency in Hz into its nearest chromatic note and cents offset.
 */
export function frequencyToNote(
  frequency: number,
  a4Hz: number = DEFAULT_A4_HZ,
  accidental: AccidentalStyle = 'sharp',
): NoteConversionResult | null {
  const exactMidi = frequencyToMidi(frequency, a4Hz)
  if (exactMidi === null) return null
  const midi = Math.round(exactMidi)
  if (midi < 0 || midi > 127) return null
  const info = midiToNoteInfo(midi, accidental)
  const targetFrequency = midiToFrequency(midi, a4Hz)
  if (!info || targetFrequency === null) return null
  const cents = frequencyDiffCents(frequency, targetFrequency)
  if (cents === null) return null
  return {
    midi,
    exactMidi,
    noteName: info.noteName,
    pitchClass: info.pitchClass,
    solfege: info.solfege,
    octave: info.octave,
    targetFrequency,
    cents,
  }
}

/**
 * Classify a cents offset into flat / in_tune / sharp using the given tolerance.
 */
export function classifyTuningStatus(
  cents: number,
  toleranceCents: number = DEFAULT_TOLERANCE_CENTS,
): TuningStatus {
  if (!Number.isFinite(cents)) return 'idle'
  const tol = clampToleranceCents(toleranceCents)
  if (Math.abs(cents) <= tol) return 'in_tune'
  return cents < 0 ? 'flat' : 'sharp'
}

/**
 * Find the closest string in a preset by pitch distance (in cents/semitones).
 * Returns null if the preset has no strings or the frequency is invalid.
 */
export function findClosestPresetString(
  frequency: number,
  preset: TuningPresetDef,
  a4Hz: number = DEFAULT_A4_HZ,
): { stringDef: TuningStringDef; targetFrequency: number; cents: number } | null {
  if (!Number.isFinite(frequency) || frequency <= 0 || preset.strings.length === 0) {
    return null
  }
  let best: { stringDef: TuningStringDef; targetFrequency: number; cents: number } | null = null
  let bestAbsCents = Infinity
  for (const stringDef of preset.strings) {
    const targetFrequency = midiToFrequency(stringDef.midi, a4Hz)
    if (targetFrequency === null) continue
    const cents = frequencyDiffCents(frequency, targetFrequency)
    if (cents === null) continue
    const absCents = Math.abs(cents)
    if (absCents < bestAbsCents) {
      bestAbsCents = absCents
      best = { stringDef, targetFrequency, cents }
    }
  }
  return best
}

/**
 * Evaluate a detected frequency against either chromatic mode, a preset's
 * closest string, or an explicitly locked string number.
 */
export function evaluateTuning(
  frequency: number,
  preset: TuningPresetDef,
  options: {
    a4Hz?: number
    toleranceCents?: number
    accidental?: AccidentalStyle
    lockedStringNumber?: number | null
  } = {},
): TuningEvaluation | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null
  const a4Hz = clampA4Hz(options.a4Hz ?? DEFAULT_A4_HZ)
  const toleranceCents = clampToleranceCents(options.toleranceCents ?? DEFAULT_TOLERANCE_CENTS)
  const accidental = options.accidental ?? 'sharp'

  if (preset.strings.length > 0) {
    let target: { stringDef: TuningStringDef; targetFrequency: number; cents: number } | null = null
    if (options.lockedStringNumber !== null && options.lockedStringNumber !== undefined) {
      const locked = preset.strings.find(s => s.stringNumber === options.lockedStringNumber)
      if (locked) {
        const tf = midiToFrequency(locked.midi, a4Hz)
        const c = tf !== null ? frequencyDiffCents(frequency, tf) : null
        if (tf !== null && c !== null) {
          target = { stringDef: locked, targetFrequency: tf, cents: c }
        }
      }
    }
    if (!target) {
      target = findClosestPresetString(frequency, preset, a4Hz)
    }
    if (!target) return null
    const info = midiToNoteInfo(target.stringDef.midi, accidental)
    if (!info) return null
    const status = classifyTuningStatus(target.cents, toleranceCents)
    if (status === 'idle') return null
    return {
      frequency,
      targetMidi: target.stringDef.midi,
      targetNote: info.noteName,
      targetPitchClass: info.pitchClass,
      targetSolfege: info.solfege,
      targetOctave: info.octave,
      targetFrequency: target.targetFrequency,
      cents: target.cents,
      status,
      stringNumber: target.stringDef.stringNumber,
    }
  }

  const note = frequencyToNote(frequency, a4Hz, accidental)
  if (!note) return null
  const status = classifyTuningStatus(note.cents, toleranceCents)
  if (status === 'idle') return null
  return {
    frequency,
    targetMidi: note.midi,
    targetNote: note.noteName,
    targetPitchClass: note.pitchClass,
    targetSolfege: note.solfege,
    targetOctave: note.octave,
    targetFrequency: note.targetFrequency,
    cents: note.cents,
    status,
    stringNumber: null,
  }
}

/**
 * Compute normalized gauge needle angle in degrees for a cents offset.
 * Maps [-maxCents, +maxCents] to [-maxAngleDeg, +maxAngleDeg].
 */
export function centsToGaugeAngle(
  cents: number | null,
  maxCents: number = MAX_GAUGE_CENTS,
  maxAngleDeg: number = 55,
): number {
  if (cents === null || !Number.isFinite(cents)) return 0
  const safeMaxCents = Number.isFinite(maxCents) && maxCents > 0 ? maxCents : MAX_GAUGE_CENTS
  const safeMaxAngle = Number.isFinite(maxAngleDeg) && maxAngleDeg > 0 ? maxAngleDeg : 55
  const clamped = Math.max(-safeMaxCents, Math.min(safeMaxCents, cents))
  return (clamped / safeMaxCents) * safeMaxAngle
}

/**
 * Compute RMS amplitude safely without mutating the input array.
 * Returns 0 if buffer is empty or contains non-finite values.
 */
export function computeRms(samples: ArrayLike<number> | null | undefined): number {
  if (!samples || typeof samples.length !== 'number' || samples.length <= 0) return 0
  let sumSq = 0
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i]
    if (!Number.isFinite(v)) return 0
    sumSq += v * v
  }
  return Math.sqrt(sumSq / samples.length)
}

/**
 * Convert RMS amplitude to decibels relative to full scale (dBFS).
 */
export function rmsToDb(rms: number): number {
  if (!Number.isFinite(rms) || rms <= 1e-6) return -120
  return Math.max(-120, Math.min(0, 20 * Math.log10(rms)))
}

/**
 * Autocorrelation pitch detector using normalized autocorrelation (NSDF-style)
 * with first-peak-above-threshold selection to avoid octave errors and
 * parabolic interpolation for sub-sample frequency precision.
 *
 * Pure and safe on all invalid inputs:
 * - empty / too-short buffer -> { frequency: null, clarity: 0, rms: 0 }
 * - all-zero or quiet buffer -> { frequency: null, clarity: 0, rms }
 * - NaN / Infinity in samples -> { frequency: null, clarity: 0, rms: 0 }
 * - non-finite / non-positive sampleRate -> { frequency: null, clarity: 0, rms: 0 }
 */
export function detectPitchAutocorrelation(
  samples: ArrayLike<number> | null | undefined,
  sampleRate: number,
  options: PitchDetectionOptions = {},
): PitchDetectionResult {
  const empty: PitchDetectionResult = { frequency: null, clarity: 0, rms: 0 }
  if (
    !samples ||
    typeof samples.length !== 'number' ||
    samples.length < 32 ||
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0
  ) {
    return empty
  }

  const n = samples.length
  const minFreq = Number.isFinite(options.minFreq) && (options.minFreq ?? 0) > 0
    ? (options.minFreq as number)
    : DEFAULT_MIN_FREQ_HZ
  const maxFreq = Number.isFinite(options.maxFreq) && (options.maxFreq ?? 0) > minFreq
    ? (options.maxFreq as number)
    : DEFAULT_MAX_FREQ_HZ
  const minRms = Number.isFinite(options.minRms) && (options.minRms ?? -1) >= 0
    ? (options.minRms as number)
    : DEFAULT_MIN_RMS
  const minClarity = Number.isFinite(options.minClarity) && (options.minClarity ?? 0) > 0
    ? Math.min(0.99, options.minClarity as number)
    : DEFAULT_MIN_CLARITY

  // Copy & check finite values + compute mean to remove DC offset without mutating input.
  let sum = 0
  for (let i = 0; i < n; i++) {
    const v = samples[i]
    if (!Number.isFinite(v)) return empty
    sum += v
  }
  const mean = sum / n

  const centered = new Float64Array(n)
  let sumSq = 0
  for (let i = 0; i < n; i++) {
    const v = samples[i] - mean
    centered[i] = v
    sumSq += v * v
  }

  const rms = Math.sqrt(sumSq / n)
  if (rms < minRms || sumSq === 0) {
    return { frequency: null, clarity: 0, rms }
  }

  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq))
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(sampleRate / minFreq))
  if (maxLag <= minLag + 2) {
    return { frequency: null, clarity: 0, rms }
  }

  // Normalized Square Difference Function (NSDF) in [-1, 1]:
  // r(tau) = 2 * sum(x[i] * x[i + tau]) / (sum(x[i]^2) + sum(x[i + tau]^2))
  // Window length = n - maxLag keeps energy comparison balanced across lags.
  const windowSize = n - maxLag
  const nsdf = new Float64Array(maxLag + 2)
  for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
    if (lag < 0 || lag >= n - 1) continue
    let acf = 0
    let energy = 0
    const limit = Math.min(windowSize, n - lag)
    for (let i = 0; i < limit; i++) {
      const a = centered[i]
      const b = centered[i + lag]
      acf += a * b
      energy += a * a + b * b
    }
    nsdf[lag] = energy > 0 ? (2 * acf) / energy : 0
  }

  // Collect positive local maxima (one peak per positive lobe after zero crossing).
  const peaks: Array<{ lag: number; value: number }> = []
  let inPositive = false
  let bestLagInLobe = minLag
  let bestValInLobe = -Infinity

  // Start after leaving the initial tau=0 positive lobe by finding first negative/dip.
  let searchStart = minLag
  let passedDip = nsdf[minLag] <= 0
  if (!passedDip) {
    for (let lag = minLag; lag <= maxLag; lag++) {
      if (nsdf[lag] <= 0) {
        searchStart = lag
        passedDip = true
        break
      }
      if (lag > minLag && nsdf[lag] > nsdf[lag - 1] && nsdf[lag - 1] < 0.5) {
        searchStart = lag - 1
        passedDip = true
        break
      }
    }
  }

  if (!passedDip) {
    return { frequency: null, clarity: 0, rms }
  }

  for (let lag = searchStart; lag <= maxLag; lag++) {
    const val = nsdf[lag]
    if (val > 0) {
      if (!inPositive) {
        inPositive = true
        bestLagInLobe = lag
        bestValInLobe = val
      } else if (val > bestValInLobe) {
        bestLagInLobe = lag
        bestValInLobe = val
      }
    } else if (inPositive) {
      peaks.push({ lag: bestLagInLobe, value: bestValInLobe })
      inPositive = false
    }
  }
  if (inPositive) {
    peaks.push({ lag: bestLagInLobe, value: bestValInLobe })
  }

  if (peaks.length === 0) {
    return { frequency: null, clarity: 0, rms }
  }

  let globalMax = -Infinity
  for (const p of peaks) {
    if (p.value > globalMax) globalMax = p.value
  }

  if (globalMax < minClarity) {
    return { frequency: null, clarity: Math.max(0, Math.min(1, globalMax)), rms }
  }

  // Pick the earliest peak whose value is at least 90% of the global maximum.
  // This prevents selecting sub-harmonics (2T, 3T) which can have slightly
  // identical correlation to the fundamental period T.
  const threshold = globalMax * 0.9
  const chosen = peaks.find(p => p.value >= threshold) ?? peaks[0]
  const lag = chosen.lag

  // Parabolic interpolation around the chosen peak for sub-sample precision.
  const left = nsdf[lag - 1]
  const center = nsdf[lag]
  const right = nsdf[lag + 1]
  const denom = 2 * (2 * center - left - right)
  let refinedLag = lag
  if (Math.abs(denom) > 1e-12) {
    const shift = (right - left) / denom
    if (Number.isFinite(shift) && Math.abs(shift) <= 1) {
      refinedLag = lag + shift
    }
  }

  const frequency = sampleRate / refinedLag
  if (!Number.isFinite(frequency) || frequency < minFreq || frequency > maxFreq) {
    return { frequency: null, clarity: Math.max(0, Math.min(1, globalMax)), rms }
  }

  return {
    frequency,
    clarity: Math.max(0, Math.min(1, chosen.value)),
    rms,
  }
}

/**
 * Push a new detected frequency into a small smoothing buffer (immutably)
 * and return the median frequency to reject isolated outlier frames.
 */
export function updatePitchHistory(
  history: readonly number[],
  nextFreq: number,
  maxSize: number = 5,
): { history: number[]; smoothedFrequency: number | null } {
  const safeMax = Number.isFinite(maxSize) && maxSize >= 1 ? Math.floor(maxSize) : 5
  if (!Number.isFinite(nextFreq) || nextFreq <= 0) {
    return { history: history.slice(), smoothedFrequency: null }
  }
  const next = history.slice(-(safeMax - 1))
  next.push(nextFreq)

  // Reset history if pitch jumps more than ~2 semitones so switching strings feels instant.
  if (next.length >= 2) {
    const prev = next[next.length - 2]
    const jumpCents = Math.abs(frequencyDiffCents(nextFreq, prev) ?? 0)
    if (jumpCents > 180) {
      return { history: [nextFreq], smoothedFrequency: nextFreq }
    }
  }

  const sorted = next.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2

  return { history: next, smoothedFrequency: median }
}

/**
 * Generate a deterministic sine wave buffer (useful for unit tests & diagnostics).
 */
export function generateSineWave(
  frequency: number,
  sampleRate: number,
  sampleCount: number,
  amplitude: number = 0.5,
): Float32Array {
  if (
    !Number.isFinite(frequency) ||
    frequency <= 0 ||
    !Number.isFinite(sampleRate) ||
    sampleRate <= 0 ||
    !Number.isFinite(sampleCount) ||
    sampleCount <= 0
  ) {
    return new Float32Array(0)
  }
  const len = Math.floor(sampleCount)
  const amp = Number.isFinite(amplitude) ? amplitude : 0.5
  const buf = new Float32Array(len)
  const angular = (2 * Math.PI * frequency) / sampleRate
  for (let i = 0; i < len; i++) {
    buf[i] = amp * Math.sin(angular * i)
  }
  return buf
}

/**
 * Format frequency in Hz for display.
 */
export function formatFrequency(freq: number | null, decimals: number = 1): string {
  if (freq === null || !Number.isFinite(freq) || freq <= 0) return '--'
  return freq.toFixed(Math.max(0, Math.min(3, Math.floor(decimals))))
}

/**
 * Format cents offset with explicit sign for display.
 */
export function formatCents(cents: number | null, decimals: number = 1): string {
  if (cents === null || !Number.isFinite(cents)) return '--'
  const rounded = Number(cents.toFixed(Math.max(0, Math.min(2, Math.floor(decimals)))))
  if (Object.is(rounded, -0) || rounded === 0) return '0.0'
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(Math.max(0, Math.min(2, Math.floor(decimals))))}`
}

/**
 * Map a MIDI note number safely to a human-readable string label for presets.
 */
export function formatPresetStringNote(
  stringDef: TuningStringDef,
  accidental: AccidentalStyle = 'sharp',
): { noteName: string; pitchClass: string; solfege: string; octave: number } {
  const info = midiToNoteInfo(stringDef.midi, accidental)
  if (!info) {
    return { noteName: stringDef.note, pitchClass: stringDef.note, solfege: '', octave: 0 }
  }
  return info
}
