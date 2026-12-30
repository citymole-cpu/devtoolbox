/**
 * Pure frontend core module for Speaker & Headphone Test.
 * Zero external dependencies, zero network requests, zero persistence.
 */

export type StereoChannel = 'left' | 'right' | 'both'

export type ToneWaveform = 'sine' | 'triangle'

export type SweepDirection = 'up' | 'down'

export type FrequencyBandKey =
  | 'sub-bass'
  | 'bass'
  | 'low-mid'
  | 'midrange'
  | 'upper-mid'
  | 'presence'
  | 'brilliance'

export interface FrequencyBandInfo {
  key: FrequencyBandKey
  minHz: number
  maxHz: number
  centerHz: number
}

export interface ChannelGains {
  left: number
  right: number
  master: number
  pan: number
  isMuted: boolean
  isHighVolumeWarning: boolean
}

export interface TestToneStep {
  id: string
  channel: StereoChannel
  frequencyHz: number
  durationMs: number
  gapMs: number
  startOffsetMs: number
  endOffsetMs: number
  band: FrequencyBandKey
  waveform: ToneWaveform
  gains: {
    left: number
    right: number
  }
}

export interface SweepConfig {
  startHz: number
  endHz: number
  durationSec: number
  direction: SweepDirection
  channel: StereoChannel
  waveform: ToneWaveform
}

export interface SweepPoint {
  progress: number
  timeSec: number
  frequencyHz: number
  band: FrequencyBandKey
}

export interface FrequencyPreset {
  hz: number
  label: string
  band: FrequencyBandKey
}

export const MIN_FREQUENCY_HZ = 20
export const MAX_FREQUENCY_HZ = 20_000
export const DEFAULT_TEST_FREQUENCY_HZ = 440

export const MIN_GAIN = 0
export const MAX_GAIN = 1
export const DEFAULT_VOLUME = 0.35
export const SAFE_VOLUME_WARNING_THRESHOLD = 0.7

export const MIN_SWEEP_DURATION_SEC = 2
export const MAX_SWEEP_DURATION_SEC = 30
export const DEFAULT_SWEEP_DURATION_SEC = 10

export const MIN_BALANCE = -1
export const MAX_BALANCE = 1

export const FREQUENCY_BANDS: ReadonlyArray<FrequencyBandInfo> = [
  { key: 'sub-bass', minHz: 20, maxHz: 60, centerHz: 40 },
  { key: 'bass', minHz: 60, maxHz: 250, centerHz: 120 },
  { key: 'low-mid', minHz: 250, maxHz: 500, centerHz: 350 },
  { key: 'midrange', minHz: 500, maxHz: 2000, centerHz: 1000 },
  { key: 'upper-mid', minHz: 2000, maxHz: 4000, centerHz: 3000 },
  { key: 'presence', minHz: 4000, maxHz: 6000, centerHz: 5000 },
  { key: 'brilliance', minHz: 6000, maxHz: 20_000, centerHz: 12_000 },
]

export const FREQUENCY_PRESETS: ReadonlyArray<FrequencyPreset> = [
  { hz: 20, label: '20 Hz', band: 'sub-bass' },
  { hz: 40, label: '40 Hz', band: 'sub-bass' },
  { hz: 60, label: '60 Hz', band: 'bass' },
  { hz: 100, label: '100 Hz', band: 'bass' },
  { hz: 200, label: '200 Hz', band: 'bass' },
  { hz: 350, label: '350 Hz', band: 'low-mid' },
  { hz: 500, label: '500 Hz', band: 'midrange' },
  { hz: 1000, label: '1 kHz', band: 'midrange' },
  { hz: 2000, label: '2 kHz', band: 'upper-mid' },
  { hz: 4000, label: '4 kHz', band: 'presence' },
  { hz: 8000, label: '8 kHz', band: 'brilliance' },
  { hz: 12000, label: '12 kHz', band: 'brilliance' },
  { hz: 16000, label: '16 kHz', band: 'brilliance' },
  { hz: 20000, label: '20 kHz', band: 'brilliance' },
]

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  if (num < min) return min
  if (num > max) return max
  return num
}

export function clampFrequency(value: unknown, fallback: number = DEFAULT_TEST_FREQUENCY_HZ): number {
  const safeFallback =
    typeof fallback === 'number' && Number.isFinite(fallback)
      ? Math.min(MAX_FREQUENCY_HZ, Math.max(MIN_FREQUENCY_HZ, fallback))
      : DEFAULT_TEST_FREQUENCY_HZ
  return clampNumber(value, MIN_FREQUENCY_HZ, MAX_FREQUENCY_HZ, safeFallback)
}

export function clampGain(value: unknown, fallback: number = DEFAULT_VOLUME): number {
  const safeFallback =
    typeof fallback === 'number' && Number.isFinite(fallback)
      ? Math.min(MAX_GAIN, Math.max(MIN_GAIN, fallback))
      : DEFAULT_VOLUME
  return clampNumber(value, MIN_GAIN, MAX_GAIN, safeFallback)
}

export function clampBalance(value: unknown, fallback: number = 0): number {
  const safeFallback =
    typeof fallback === 'number' && Number.isFinite(fallback)
      ? Math.min(MAX_BALANCE, Math.max(MIN_BALANCE, fallback))
      : 0
  return clampNumber(value, MIN_BALANCE, MAX_BALANCE, safeFallback)
}

export function clampSweepDuration(value: unknown, fallback: number = DEFAULT_SWEEP_DURATION_SEC): number {
  const safeFallback =
    typeof fallback === 'number' && Number.isFinite(fallback)
      ? Math.min(MAX_SWEEP_DURATION_SEC, Math.max(MIN_SWEEP_DURATION_SEC, fallback))
      : DEFAULT_SWEEP_DURATION_SEC
  return clampNumber(value, MIN_SWEEP_DURATION_SEC, MAX_SWEEP_DURATION_SEC, safeFallback)
}

/**
 * Classifies an audible frequency into a standard audio band.
 */
export function getFrequencyBand(freqHz: unknown): FrequencyBandInfo {
  const hz = clampFrequency(freqHz)
  for (const band of FREQUENCY_BANDS) {
    if (hz < band.maxHz) return band
  }
  return FREQUENCY_BANDS[FREQUENCY_BANDS.length - 1]
}

/**
 * Computes left/right linear channel gains and pan value for a given channel mode,
 * master volume (0..1), optional mute flag, and stereo balance (-1 left .. +1 right).
 *
 * For 'left' mode: strictly isolates left channel (right = 0).
 * For 'right' mode: strictly isolates right channel (left = 0).
 * For 'both' mode: applies balance attenuation cleanly so center (0) yields equal L/R.
 */
export function calculateChannelGains(
  channel: StereoChannel,
  volume: unknown,
  options?: { muted?: boolean; balance?: unknown }
): ChannelGains {
  const isMuted = Boolean(options?.muted)
  const master = clampGain(volume, DEFAULT_VOLUME)
  const balance = clampBalance(options?.balance, 0)
  const isHighVolumeWarning = !isMuted && master >= SAFE_VOLUME_WARNING_THRESHOLD

  const effectiveMaster = isMuted ? 0 : master

  if (channel === 'left') {
    return {
      left: roundTo(effectiveMaster, 6),
      right: 0,
      master: roundTo(master, 6),
      pan: -1,
      isMuted,
      isHighVolumeWarning,
    }
  }

  if (channel === 'right') {
    return {
      left: 0,
      right: roundTo(effectiveMaster, 6),
      master: roundTo(master, 6),
      pan: 1,
      isMuted,
      isHighVolumeWarning,
    }
  }

  // Balance law: at 0 both channels get full master; moving right attenuates left and vice versa.
  const leftFactor = balance <= 0 ? 1 : 1 - balance
  const rightFactor = balance >= 0 ? 1 : 1 + balance

  return {
    left: roundTo(effectiveMaster * leftFactor, 6),
    right: roundTo(effectiveMaster * rightFactor, 6),
    master: roundTo(master, 6),
    pan: roundTo(balance, 6),
    isMuted,
    isHighVolumeWarning,
  }
}

/**
 * Converts a linear amplitude gain (0..1+) to decibels relative to full scale (dBFS).
 * Returns -Infinity for zero or invalid non-positive gain.
 */
export function gainToDb(gain: unknown): number {
  const g = typeof gain === 'number' ? gain : Number(gain)
  if (!Number.isFinite(g) || g <= 0) return -Infinity
  return roundTo(20 * Math.log10(g), 2)
}

/**
 * Converts a normalized linear slider value (0..1) to a logarithmic frequency (20..20000 Hz).
 */
export function sliderToFrequency(
  sliderValue: unknown,
  minHz: number = MIN_FREQUENCY_HZ,
  maxHz: number = MAX_FREQUENCY_HZ
): number {
  const safeMin = clampFrequency(minHz, MIN_FREQUENCY_HZ)
  const safeMax = clampFrequency(maxHz, MAX_FREQUENCY_HZ)
  const low = Math.min(safeMin, safeMax)
  const high = Math.max(safeMin, safeMax)
  const t = clampNumber(sliderValue, 0, 1, 0.5)
  if (low === high) return low
  return roundTo(low * Math.pow(high / low, t), 2)
}

/**
 * Converts a frequency (20..20000 Hz) to a normalized logarithmic slider position (0..1).
 */
export function frequencyToSlider(
  freqHz: unknown,
  minHz: number = MIN_FREQUENCY_HZ,
  maxHz: number = MAX_FREQUENCY_HZ
): number {
  const safeMin = clampFrequency(minHz, MIN_FREQUENCY_HZ)
  const safeMax = clampFrequency(maxHz, MAX_FREQUENCY_HZ)
  const low = Math.min(safeMin, safeMax)
  const high = Math.max(safeMin, safeMax)
  if (low === high) return 0
  const hz = clampNumber(freqHz, low, high, low)
  return roundTo(Math.log(hz / low) / Math.log(high / low), 6)
}

/**
 * Normalizes logarithmic sweep parameters, ensuring valid endpoints and duration.
 */
export function normalizeSweepConfig(input: Partial<SweepConfig> = {}): SweepConfig {
  const direction: SweepDirection = input.direction === 'down' ? 'down' : 'up'
  const channel: StereoChannel =
    input.channel === 'left' || input.channel === 'right' || input.channel === 'both'
      ? input.channel
      : 'both'
  const waveform: ToneWaveform = input.waveform === 'triangle' ? 'triangle' : 'sine'

  const rawA = clampFrequency(input.startHz, MIN_FREQUENCY_HZ)
  const rawB = clampFrequency(input.endHz, MAX_FREQUENCY_HZ)
  const low = Math.min(rawA, rawB)
  const high = Math.max(rawA, rawB)

  const startHz = direction === 'down' ? high : low
  const endHz = direction === 'down' ? low : high
  const durationSec = clampSweepDuration(input.durationSec, DEFAULT_SWEEP_DURATION_SEC)

  return {
    startHz,
    endHz,
    durationSec,
    direction,
    channel,
    waveform,
  }
}

/**
 * Calculates the instantaneous frequency at normalized progress (0..1)
 * along a logarithmic frequency sweep.
 */
export function getSweepFrequencyAtProgress(
  startHz: unknown,
  endHz: unknown,
  progress: unknown
): number {
  const f0 = clampFrequency(startHz, MIN_FREQUENCY_HZ)
  const f1 = clampFrequency(endHz, MAX_FREQUENCY_HZ)
  const t = clampNumber(progress, 0, 1, 0)
  if (t === 0) return f0
  if (t === 1) return f1
  if (f0 === f1) return f0
  return roundTo(f0 * Math.pow(f1 / f0, t), 2)
}

/**
 * Calculates the instantaneous frequency at elapsed time (seconds) along a sweep config.
 */
export function getSweepFrequencyAtTime(config: SweepConfig, elapsedSec: unknown): number {
  const duration = clampSweepDuration(config.durationSec, DEFAULT_SWEEP_DURATION_SEC)
  const t = clampNumber(elapsedSec, 0, duration, 0)
  return getSweepFrequencyAtProgress(config.startHz, config.endHz, t / duration)
}

/**
 * Generates evenly spaced logarithmic sweep curve points for UI plotting or diagnostics.
 */
export function buildLogSweepPoints(
  configInput: Partial<SweepConfig> = {},
  steps: number = 40
): SweepPoint[] {
  const config = normalizeSweepConfig(configInput)
  const safeSteps = Math.max(2, Math.min(500, Math.round(clampNumber(steps, 2, 500, 40))))
  const points: SweepPoint[] = []

  for (let i = 0; i <= safeSteps; i += 1) {
    const progress = i / safeSteps
    const frequencyHz = getSweepFrequencyAtProgress(config.startHz, config.endHz, progress)
    points.push({
      progress: roundTo(progress, 6),
      timeSec: roundTo(progress * config.durationSec, 3),
      frequencyHz,
      band: getFrequencyBand(frequencyHz).key,
    })
  }

  return points
}

/**
 * Builds the standard Left → Right → Both stereo channel check sequence.
 */
export function generateChannelSequence(options?: {
  volume?: unknown
  muted?: boolean
  balance?: unknown
  frequencyHz?: unknown
  leftFrequencyHz?: unknown
  rightFrequencyHz?: unknown
  bothFrequencyHz?: unknown
  toneDurationMs?: unknown
  gapMs?: unknown
  waveform?: ToneWaveform
}): TestToneStep[] {
  const toneDurationMs = Math.round(clampNumber(options?.toneDurationMs, 200, 5000, 1200))
  const gapMs = Math.round(clampNumber(options?.gapMs, 0, 2000, 250))
  const waveform: ToneWaveform = options?.waveform === 'triangle' ? 'triangle' : 'sine'
  const baseFreq = clampFrequency(options?.frequencyHz, 440)

  const plan: Array<{ id: string; channel: StereoChannel; freq: number }> = [
    {
      id: 'seq-left',
      channel: 'left',
      freq: clampFrequency(options?.leftFrequencyHz ?? baseFreq, baseFreq),
    },
    {
      id: 'seq-right',
      channel: 'right',
      freq: clampFrequency(options?.rightFrequencyHz ?? 554.37, 554.37),
    },
    {
      id: 'seq-both',
      channel: 'both',
      freq: clampFrequency(options?.bothFrequencyHz ?? 659.25, 659.25),
    },
  ]

  let cursor = 0
  return plan.map((item, index) => {
    const gains = calculateChannelGains(item.channel, options?.volume ?? DEFAULT_VOLUME, {
      muted: options?.muted,
      balance: options?.balance,
    })
    const startOffsetMs = cursor
    const endOffsetMs = startOffsetMs + toneDurationMs
    cursor = endOffsetMs + (index < plan.length - 1 ? gapMs : 0)

    return {
      id: item.id,
      channel: item.channel,
      frequencyHz: roundTo(item.freq, 2),
      durationMs: toneDurationMs,
      gapMs: index < plan.length - 1 ? gapMs : 0,
      startOffsetMs,
      endOffsetMs,
      band: getFrequencyBand(item.freq).key,
      waveform,
      gains: {
        left: gains.left,
        right: gains.right,
      },
    }
  })
}

/**
 * Generates a full multi-band frequency check sequence (bass -> mid -> treble)
 * across the audible spectrum.
 */
export function generateBandCheckSequence(options?: {
  channel?: StereoChannel
  volume?: unknown
  muted?: boolean
  balance?: unknown
  toneDurationMs?: unknown
  gapMs?: unknown
  waveform?: ToneWaveform
}): TestToneStep[] {
  const channel: StereoChannel =
    options?.channel === 'left' || options?.channel === 'right' || options?.channel === 'both'
      ? options.channel
      : 'both'
  const toneDurationMs = Math.round(clampNumber(options?.toneDurationMs, 200, 5000, 900))
  const gapMs = Math.round(clampNumber(options?.gapMs, 0, 2000, 200))
  const waveform: ToneWaveform = options?.waveform === 'triangle' ? 'triangle' : 'sine'
  const gains = calculateChannelGains(channel, options?.volume ?? DEFAULT_VOLUME, {
    muted: options?.muted,
    balance: options?.balance,
  })

  let cursor = 0
  return FREQUENCY_BANDS.map((band, index) => {
    const startOffsetMs = cursor
    const endOffsetMs = startOffsetMs + toneDurationMs
    cursor = endOffsetMs + (index < FREQUENCY_BANDS.length - 1 ? gapMs : 0)

    return {
      id: `band-${band.key}`,
      channel,
      frequencyHz: band.centerHz,
      durationMs: toneDurationMs,
      gapMs: index < FREQUENCY_BANDS.length - 1 ? gapMs : 0,
      startOffsetMs,
      endOffsetMs,
      band: band.key,
      waveform,
      gains: {
        left: gains.left,
        right: gains.right,
      },
    }
  })
}

export function formatFrequency(freqHz: unknown): string {
  const hz = clampFrequency(freqHz)
  if (hz >= 1000) {
    const khz = hz / 1000
    const formatted = khz >= 10 ? khz.toFixed(1) : khz.toFixed(2)
    return `${formatted.replace(/\.?0+$/, '')} kHz`
  }
  const rounded = hz < 100 ? roundTo(hz, 1) : Math.round(hz)
  return `${rounded} Hz`
}

export function isWebAudioSupported(): boolean {
  if (typeof window === 'undefined') return false
  const win = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return Boolean(win.AudioContext || win.webkitAudioContext)
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals)
  return Math.round(value * factor) / factor
}
