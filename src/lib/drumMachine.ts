// Pure frontend core logic for the online Drum Machine.
// Zero external dependencies, zero network requests, zero persistence.

export const STEP_COUNT = 16
export const STEPS_PER_BEAT = 4
export const BEATS_PER_BAR = STEP_COUNT / STEPS_PER_BEAT

export const MIN_BPM = 40
export const MAX_BPM = 240
export const DEFAULT_BPM = 116

export const MIN_SWING_PERCENT = 0
export const MAX_SWING_PERCENT = 100
export const DEFAULT_SWING_PERCENT = 0

export const MIN_VOLUME = 0
export const MAX_VOLUME = 1
export const DEFAULT_MASTER_VOLUME = 0.8

/** Step velocity: 0 = off, 1 = normal, 2 = accent */
export type StepVelocity = 0 | 1 | 2

export type DrumTrackId =
  | 'kick'
  | 'snare'
  | 'clap'
  | 'closed-hat'
  | 'open-hat'
  | 'rim'
  | 'tom-low'
  | 'tom-high'

export type DrumPresetId =
  | 'classic-rock'
  | 'funk-groove'
  | 'electronic-house'
  | 'breakbeat'
  | 'urban-boom'
  | 'bossa-pulse'

export interface DrumSynthParams {
  kind: 'kick' | 'snare' | 'clap' | 'hat' | 'rim' | 'tom'
  baseFreqHz: number
  endFreqHz?: number
  pitchDecaySec?: number
  decaySec: number
  noiseMix: number
  filterFreqHz?: number
  filterQ?: number
  filterType?: BiquadFilterType
  defaultGain: number
}

export interface DrumTrackDef {
  id: DrumTrackId
  keyHint: string
  keyCode: string
  colorClass: string
  padActiveClass: string
  defaultVolume: number
  labelZh: string
  labelEn: string
  labelJa: string
  synth: DrumSynthParams
}

export interface DrumTrackState {
  volume: number
  muted: boolean
  solo: boolean
}

export type DrumPattern = Record<DrumTrackId, readonly StepVelocity[]>
export type DrumMixerState = Record<DrumTrackId, DrumTrackState>

export interface DrumPreset {
  id: DrumPresetId
  bpm: number
  swingPercent: number
  nameZh: string
  nameEn: string
  nameJa: string
  descZh: string
  descEn: string
  descJa: string
  pattern: DrumPattern
}

export interface ScheduledStepEvent {
  absoluteStep: number
  stepIndex: number
  timeSec: number
  hits: Array<{
    trackId: DrumTrackId
    velocity: Exclude<StepVelocity, 0>
    gain: number
  }>
}

export const DRUM_TRACKS: readonly DrumTrackDef[] = [
  {
    id: 'kick',
    keyHint: '1',
    keyCode: 'Digit1',
    colorClass: 'bg-rose-500',
    padActiveClass: 'ring-rose-400 bg-rose-500/20 border-rose-500',
    defaultVolume: 0.92,
    labelZh: '底鼓',
    labelEn: 'Kick',
    labelJa: 'キック',
    synth: {
      kind: 'kick',
      baseFreqHz: 155,
      endFreqHz: 42,
      pitchDecaySec: 0.085,
      decaySec: 0.34,
      noiseMix: 0.08,
      defaultGain: 1.0,
    },
  },
  {
    id: 'snare',
    keyHint: '2',
    keyCode: 'Digit2',
    colorClass: 'bg-amber-500',
    padActiveClass: 'ring-amber-400 bg-amber-500/20 border-amber-500',
    defaultVolume: 0.85,
    labelZh: '军鼓',
    labelEn: 'Snare',
    labelJa: 'スネア',
    synth: {
      kind: 'snare',
      baseFreqHz: 190,
      endFreqHz: 110,
      pitchDecaySec: 0.045,
      decaySec: 0.19,
      noiseMix: 0.72,
      filterFreqHz: 1800,
      filterQ: 0.9,
      filterType: 'bandpass',
      defaultGain: 0.85,
    },
  },
  {
    id: 'clap',
    keyHint: '3',
    keyCode: 'Digit3',
    colorClass: 'bg-orange-500',
    padActiveClass: 'ring-orange-400 bg-orange-500/20 border-orange-500',
    defaultVolume: 0.76,
    labelZh: '拍手',
    labelEn: 'Clap',
    labelJa: 'クラップ',
    synth: {
      kind: 'clap',
      baseFreqHz: 1200,
      decaySec: 0.22,
      noiseMix: 1.0,
      filterFreqHz: 1500,
      filterQ: 1.2,
      filterType: 'bandpass',
      defaultGain: 0.72,
    },
  },
  {
    id: 'closed-hat',
    keyHint: '4',
    keyCode: 'Digit4',
    colorClass: 'bg-sky-500',
    padActiveClass: 'ring-sky-400 bg-sky-500/20 border-sky-500',
    defaultVolume: 0.65,
    labelZh: '闭镲',
    labelEn: 'Closed Hat',
    labelJa: 'クローズHH',
    synth: {
      kind: 'hat',
      baseFreqHz: 8000,
      decaySec: 0.065,
      noiseMix: 1.0,
      filterFreqHz: 7500,
      filterQ: 1.0,
      filterType: 'highpass',
      defaultGain: 0.55,
    },
  },
  {
    id: 'open-hat',
    keyHint: '5',
    keyCode: 'Digit5',
    colorClass: 'bg-cyan-500',
    padActiveClass: 'ring-cyan-400 bg-cyan-500/20 border-cyan-500',
    defaultVolume: 0.6,
    labelZh: '开镲',
    labelEn: 'Open Hat',
    labelJa: 'オープンHH',
    synth: {
      kind: 'hat',
      baseFreqHz: 7200,
      decaySec: 0.3,
      noiseMix: 1.0,
      filterFreqHz: 6800,
      filterQ: 0.85,
      filterType: 'highpass',
      defaultGain: 0.52,
    },
  },
  {
    id: 'rim',
    keyHint: '6',
    keyCode: 'Digit6',
    colorClass: 'bg-emerald-500',
    padActiveClass: 'ring-emerald-400 bg-emerald-500/20 border-emerald-500',
    defaultVolume: 0.7,
    labelZh: '鼓边',
    labelEn: 'Rimshot',
    labelJa: 'リムショット',
    synth: {
      kind: 'rim',
      baseFreqHz: 860,
      endFreqHz: 420,
      pitchDecaySec: 0.015,
      decaySec: 0.065,
      noiseMix: 0.3,
      filterFreqHz: 2400,
      filterQ: 2.0,
      filterType: 'bandpass',
      defaultGain: 0.62,
    },
  },
  {
    id: 'tom-low',
    keyHint: '7',
    keyCode: 'Digit7',
    colorClass: 'bg-violet-500',
    padActiveClass: 'ring-violet-400 bg-violet-500/20 border-violet-500',
    defaultVolume: 0.78,
    labelZh: '低桶鼓',
    labelEn: 'Low Tom',
    labelJa: 'ロータム',
    synth: {
      kind: 'tom',
      baseFreqHz: 145,
      endFreqHz: 72,
      pitchDecaySec: 0.12,
      decaySec: 0.28,
      noiseMix: 0.12,
      defaultGain: 0.78,
    },
  },
  {
    id: 'tom-high',
    keyHint: '8',
    keyCode: 'Digit8',
    colorClass: 'bg-fuchsia-500',
    padActiveClass: 'ring-fuchsia-400 bg-fuchsia-500/20 border-fuchsia-500',
    defaultVolume: 0.74,
    labelZh: '高桶鼓',
    labelEn: 'High Tom',
    labelJa: 'ハイタム',
    synth: {
      kind: 'tom',
      baseFreqHz: 245,
      endFreqHz: 122,
      pitchDecaySec: 0.1,
      decaySec: 0.22,
      noiseMix: 0.14,
      defaultGain: 0.72,
    },
  },
] as const

export const DRUM_TRACK_IDS: readonly DrumTrackId[] = DRUM_TRACKS.map(t => t.id)

const TRACK_MAP: ReadonlyMap<DrumTrackId, DrumTrackDef> = new Map(
  DRUM_TRACKS.map(t => [t.id, t])
)

export function getTrackDef(trackId: string): DrumTrackDef | null {
  return TRACK_MAP.get(trackId as DrumTrackId) ?? null
}

export function getTrackByKeyCode(code: string): DrumTrackDef | null {
  if (typeof code !== 'string') return null
  return DRUM_TRACKS.find(t => t.keyCode === code) ?? null
}

export function isValidTrackId(value: unknown): value is DrumTrackId {
  return typeof value === 'string' && TRACK_MAP.has(value as DrumTrackId)
}

export function isValidStepIndex(stepIndex: unknown): stepIndex is number {
  return (
    typeof stepIndex === 'number' &&
    Number.isInteger(stepIndex) &&
    stepIndex >= 0 &&
    stepIndex < STEP_COUNT
  )
}

export function normalizeVelocity(value: unknown): StepVelocity {
  if (value === 2 || value === 1 || value === 0) return value
  if (typeof value === 'boolean') return value ? 1 : 0
  return 0
}

export function clampBpm(bpm: number): number {
  if (typeof bpm !== 'number' || !Number.isFinite(bpm)) return DEFAULT_BPM
  const rounded = Math.round(bpm)
  if (rounded < MIN_BPM) return MIN_BPM
  if (rounded > MAX_BPM) return MAX_BPM
  return rounded
}

export function clampSwingPercent(swingPercent: number): number {
  if (typeof swingPercent !== 'number' || !Number.isFinite(swingPercent)) {
    return DEFAULT_SWING_PERCENT
  }
  const rounded = Math.round(swingPercent)
  if (rounded < MIN_SWING_PERCENT) return MIN_SWING_PERCENT
  if (rounded > MAX_SWING_PERCENT) return MAX_SWING_PERCENT
  return rounded
}

export function clampVolume(volume: number, fallback = DEFAULT_MASTER_VOLUME): number {
  if (typeof volume !== 'number' || !Number.isFinite(volume)) return fallback
  if (volume < MIN_VOLUME) return MIN_VOLUME
  if (volume > MAX_VOLUME) return MAX_VOLUME
  return volume
}

/**
 * Duration of one 16th-note step in milliseconds.
 * Known values: 60 BPM -> 250 ms, 120 BPM -> 125 ms, 150 BPM -> 100 ms.
 * Returns null if bpm is non-finite or <= 0.
 */
export function bpmToStepDurationMs(bpm: number): number | null {
  if (typeof bpm !== 'number' || !Number.isFinite(bpm) || bpm <= 0) return null
  return 60000 / bpm / STEPS_PER_BEAT
}

/**
 * Duration of one 16th-note step in seconds using clamped BPM [40, 240].
 * Known values: 60 BPM -> 0.25 s, 120 BPM -> 0.125 s.
 */
export function bpmToStepDurationSeconds(bpm: number): number {
  const safeBpm = clampBpm(bpm)
  return 60 / safeBpm / STEPS_PER_BEAT
}

/**
 * Swing offset in seconds for a given step index.
 * - Even steps (0, 2, 4, ..., 14): 0 s (stays locked to the beat grid).
 * - Odd steps (1, 3, 5, ..., 15): delayed linearly up to 1/3 of a step at 100% swing,
 *   producing an exact 2:1 triplet groove without drifting the bar length.
 */
export function getSwingOffsetSeconds(
  stepIndex: number,
  bpm: number,
  swingPercent: number
): number {
  if (typeof stepIndex !== 'number' || !Number.isFinite(stepIndex)) return 0
  const normalizedStep = ((Math.floor(stepIndex) % STEP_COUNT) + STEP_COUNT) % STEP_COUNT
  if (normalizedStep % 2 === 0) return 0
  const stepSec = bpmToStepDurationSeconds(bpm)
  const swing = clampSwingPercent(swingPercent) / 100
  return (stepSec / 3) * swing
}

/**
 * Drift-free step timestamp anchored directly to `anchorTimeSec`.
 * Always computed as `anchor + absoluteStep * stepDuration + swingOffset`
 * instead of accumulating deltas.
 * Returns null if `anchorTimeSec` or `absoluteStep` is invalid.
 */
export function getStepTimeSeconds(
  anchorTimeSec: number,
  absoluteStep: number,
  bpm: number,
  swingPercent: number
): number | null {
  if (
    typeof anchorTimeSec !== 'number' ||
    !Number.isFinite(anchorTimeSec) ||
    typeof absoluteStep !== 'number' ||
    !Number.isInteger(absoluteStep) ||
    absoluteStep < 0
  ) {
    return null
  }
  const stepSec = bpmToStepDurationSeconds(bpm)
  const offsetSec = getSwingOffsetSeconds(absoluteStep, bpm, swingPercent)
  return anchorTimeSec + absoluteStep * stepSec + offsetSec
}

/**
 * Compute a new anchor timestamp so changing BPM mid-playback keeps the current
 * playback position continuous without jumping or stopping.
 */
export function reanchorForBpmChange(
  nowSec: number,
  anchorTimeSec: number,
  oldBpm: number,
  newBpm: number
): number {
  if (
    typeof nowSec !== 'number' ||
    !Number.isFinite(nowSec) ||
    typeof anchorTimeSec !== 'number' ||
    !Number.isFinite(anchorTimeSec)
  ) {
    return Number.isFinite(nowSec) ? nowSec : 0
  }
  const oldStepSec = bpmToStepDurationSeconds(oldBpm)
  const newStepSec = bpmToStepDurationSeconds(newBpm)
  const elapsedSteps = Math.max(0, (nowSec - anchorTimeSec) / oldStepSec)
  return nowSec - elapsedSteps * newStepSec
}

export function wrapStepIndex(step: number): number {
  if (typeof step !== 'number' || !Number.isFinite(step)) return 0
  return ((Math.floor(step) % STEP_COUNT) + STEP_COUNT) % STEP_COUNT
}

export function createEmptyTrackSteps(): StepVelocity[] {
  return Array.from({ length: STEP_COUNT }, () => 0 as StepVelocity)
}

export function createEmptyPattern(): DrumPattern {
  const pattern = {} as Record<DrumTrackId, StepVelocity[]>
  for (const trackId of DRUM_TRACK_IDS) {
    pattern[trackId] = createEmptyTrackSteps()
  }
  return pattern
}

export function clonePattern(pattern: DrumPattern): DrumPattern {
  const copy = {} as Record<DrumTrackId, StepVelocity[]>
  for (const trackId of DRUM_TRACK_IDS) {
    const row = Array.isArray(pattern?.[trackId]) ? pattern[trackId] : []
    copy[trackId] = Array.from({ length: STEP_COUNT }, (_, idx) =>
      normalizeVelocity(row[idx])
    )
  }
  return copy
}

export function createDefaultMixer(): DrumMixerState {
  const mixer = {} as DrumMixerState
  for (const track of DRUM_TRACKS) {
    mixer[track.id] = {
      volume: track.defaultVolume,
      muted: false,
      solo: false,
    }
  }
  return mixer
}

export function cloneMixer(mixer: DrumMixerState): DrumMixerState {
  const copy = {} as DrumMixerState
  for (const track of DRUM_TRACKS) {
    const entry = mixer?.[track.id]
    copy[track.id] = {
      volume: clampVolume(entry?.volume ?? track.defaultVolume, track.defaultVolume),
      muted: Boolean(entry?.muted),
      solo: Boolean(entry?.solo),
    }
  }
  return copy
}

/**
 * Helper to turn compact notation into a 16-step array:
 * '.' = 0 (off), 'x' = 1 (normal), 'X' = 2 (accent)
 */
function parseStepString(str: string): readonly StepVelocity[] {
  const cleaned = str.replace(/\s+/g, '')
  return Array.from({ length: STEP_COUNT }, (_, idx) => {
    const ch = cleaned[idx]
    if (ch === 'X') return 2
    if (ch === 'x') return 1
    return 0
  })
}

export const DRUM_PRESETS: readonly DrumPreset[] = [
  {
    id: 'classic-rock',
    bpm: 116,
    swingPercent: 0,
    nameZh: '经典摇滚',
    nameEn: 'Classic Rock',
    nameJa: 'クラシックロック',
    descZh: '稳重底鼓与 2/4 拍军鼓反拍，适合通用伴奏',
    descEn: 'Steady kick and crisp 2 & 4 backbeat groove',
    descJa: '定番の 2・4 拍バックビート構成',
    pattern: {
      kick: parseStepString('X... .... X.x. ....'),
      snare: parseStepString('.... X... .... X...'),
      clap: parseStepString('.... .... .... ....'),
      'closed-hat': parseStepString('X.x. x.x. X.x. x.x.'),
      'open-hat': parseStepString('.... .... .... ..x.'),
      rim: parseStepString('.... .... .... ....'),
      'tom-low': parseStepString('.... .... .... ....'),
      'tom-high': parseStepString('.... .... .... ...x'),
    },
  },
  {
    id: 'funk-groove',
    bpm: 108,
    swingPercent: 35,
    nameZh: '放克律动',
    nameEn: 'Funk Groove',
    nameJa: 'ファンクグルーヴ',
    descZh: '切分底鼓与十六分音符轻摇摆踩镲',
    descEn: 'Syncopated kick and swinging 16th hi-hats',
    descJa: 'シンコペーションと軽快なスイング',
    pattern: {
      kick: parseStepString('X..x ..x. ..X. .x..'),
      snare: parseStepString('.... X..x .x.. X..x'),
      clap: parseStepString('.... x... .... x...'),
      'closed-hat': parseStepString('x.xx x.xx x.xx x.x.'),
      'open-hat': parseStepString('..x. .... ..x. ...x'),
      rim: parseStepString('...x .... .x.. ....'),
      'tom-low': parseStepString('.... .... .... ....'),
      'tom-high': parseStepString('.... ...x .... ....'),
    },
  },
  {
    id: 'electronic-house',
    bpm: 124,
    swingPercent: 12,
    nameZh: '电子四拍',
    nameEn: 'Electronic House',
    nameJa: 'エレクトロ4つ打ち',
    descZh: '四拍底鼓脉冲与反拍开镲推动舞感',
    descEn: 'Four-on-the-floor kick with off-beat open hats',
    descJa: '4つ打ちキックと裏拍オープンハイハット',
    pattern: {
      kick: parseStepString('X... X... X... X...'),
      snare: parseStepString('.... .... .... ....'),
      clap: parseStepString('.... X... .... X...'),
      'closed-hat': parseStepString('x..x x..x x..x x..x'),
      'open-hat': parseStepString('..X. ..X. ..X. ..X.'),
      rim: parseStepString('.x.. ...x ..x. ....'),
      'tom-low': parseStepString('.... .... .... ...x'),
      'tom-high': parseStepString('.... .... ...x ....'),
    },
  },
  {
    id: 'breakbeat',
    bpm: 130,
    swingPercent: 18,
    nameZh: '碎拍电子',
    nameEn: 'Breakbeat',
    nameJa: 'ブレイクビーツ',
    descZh: '跳跃碎拍与密集幽灵军鼓',
    descEn: 'Broken beat syncopation with ghost snares',
    descJa: '跳ねるブレイクとゴーストスネア',
    pattern: {
      kick: parseStepString('X.x. ..x. ..X. ....'),
      snare: parseStepString('.... X..x .x.. X..x'),
      clap: parseStepString('.... x... .... x...'),
      'closed-hat': parseStepString('x.x. x.x. x.x. x.x.'),
      'open-hat': parseStepString('.... .... .... ..X.'),
      rim: parseStepString('...x .... .... ....'),
      'tom-low': parseStepString('.... .... ...x ....'),
      'tom-high': parseStepString('.... .... .... ...x'),
    },
  },
  {
    id: 'urban-boom',
    bpm: 92,
    swingPercent: 45,
    nameZh: '慢速摇摆',
    nameEn: 'Laid-Back Groove',
    nameJa: 'レイドバックビート',
    descZh: '重摇摆低速律动，突出拍手与鼓点弹性',
    descEn: 'Slow swung pocket with heavy kick and snare',
    descJa: '重めのスイングが効いたスロービート',
    pattern: {
      kick: parseStepString('X... ..x. X.x. ...x'),
      snare: parseStepString('.... X... .... X...'),
      clap: parseStepString('.... x... .... X...'),
      'closed-hat': parseStepString('x.x. x.x. x.x. x.x.'),
      'open-hat': parseStepString('.... .... ...x ....'),
      rim: parseStepString('..x. .... .... .x..'),
      'tom-low': parseStepString('.... .... .... ....'),
      'tom-high': parseStepString('.... .... .... ....'),
    },
  },
  {
    id: 'bossa-pulse',
    bpm: 118,
    swingPercent: 0,
    nameZh: '波萨律动',
    nameEn: 'Bossa Pulse',
    nameJa: 'ボサノヴァ風',
    descZh: '轻快鼓边切分与柔和摇曳底鼓',
    descEn: 'Light syncopated rimshot over gentle bass pulse',
    descJa: '軽快なリムショットと穏やかなキック',
    pattern: {
      kick: parseStepString('X..x x..x X..x x..x'),
      snare: parseStepString('.... .... .... ....'),
      clap: parseStepString('.... .... .... ....'),
      'closed-hat': parseStepString('x.x. x.x. x.x. x.x.'),
      'open-hat': parseStepString('.... .... .... ..x.'),
      rim: parseStepString('X..X ..X. ..X. .X..'),
      'tom-low': parseStepString('.... .... .... ...x'),
      'tom-high': parseStepString('.... ..x. .... ....'),
    },
  },
] as const

export function getPresetById(presetId: string): DrumPreset | null {
  return DRUM_PRESETS.find(p => p.id === presetId) ?? null
}

/**
 * Toggle or cycle a single step cell without mutating the original pattern.
 * Invalid trackId or out-of-range stepIndex safely returns a clean copy unchanged.
 */
export function setStepVelocity(
  pattern: DrumPattern,
  trackId: string,
  stepIndex: number,
  velocity: StepVelocity
): DrumPattern {
  const next = clonePattern(pattern)
  if (!isValidTrackId(trackId) || !isValidStepIndex(stepIndex)) {
    return next
  }
  const nextRow = [...next[trackId]]
  nextRow[stepIndex] = normalizeVelocity(velocity)
  next[trackId] = nextRow
  return next
}

export function toggleStep(
  pattern: DrumPattern,
  trackId: string,
  stepIndex: number,
  accentMode = false
): DrumPattern {
  const next = clonePattern(pattern)
  if (!isValidTrackId(trackId) || !isValidStepIndex(stepIndex)) {
    return next
  }
  const current = next[trackId][stepIndex]
  let updated: StepVelocity
  if (accentMode) {
    updated = current === 2 ? 0 : 2
  } else {
    updated = current === 0 ? 1 : 0
  }
  const nextRow = [...next[trackId]]
  nextRow[stepIndex] = updated
  next[trackId] = nextRow
  return next
}

export function cycleStepVelocity(
  pattern: DrumPattern,
  trackId: string,
  stepIndex: number
): DrumPattern {
  const next = clonePattern(pattern)
  if (!isValidTrackId(trackId) || !isValidStepIndex(stepIndex)) {
    return next
  }
  const current = next[trackId][stepIndex]
  const updated: StepVelocity = current === 0 ? 1 : current === 1 ? 2 : 0
  const nextRow = [...next[trackId]]
  nextRow[stepIndex] = updated
  next[trackId] = nextRow
  return next
}

export function clearTrackSteps(pattern: DrumPattern, trackId: string): DrumPattern {
  const next = clonePattern(pattern)
  if (!isValidTrackId(trackId)) return next
  next[trackId] = createEmptyTrackSteps()
  return next
}

export function setTrackVolume(
  mixer: DrumMixerState,
  trackId: string,
  volume: number
): DrumMixerState {
  const next = cloneMixer(mixer)
  if (!isValidTrackId(trackId)) return next
  const def = TRACK_MAP.get(trackId)!
  next[trackId] = {
    ...next[trackId],
    volume: clampVolume(volume, def.defaultVolume),
  }
  return next
}

export function toggleTrackMute(mixer: DrumMixerState, trackId: string): DrumMixerState {
  const next = cloneMixer(mixer)
  if (!isValidTrackId(trackId)) return next
  next[trackId] = {
    ...next[trackId],
    muted: !next[trackId].muted,
  }
  return next
}

export function toggleTrackSolo(mixer: DrumMixerState, trackId: string): DrumMixerState {
  const next = cloneMixer(mixer)
  if (!isValidTrackId(trackId)) return next
  next[trackId] = {
    ...next[trackId],
    solo: !next[trackId].solo,
  }
  return next
}

export function isTrackAudible(mixer: DrumMixerState, trackId: DrumTrackId): boolean {
  const entry = mixer?.[trackId]
  if (!entry || entry.muted) return false
  const hasAnySolo = DRUM_TRACK_IDS.some(id => Boolean(mixer?.[id]?.solo))
  if (hasAnySolo) return Boolean(entry.solo)
  return true
}

export function countActiveSteps(pattern: DrumPattern): number {
  let count = 0
  for (const trackId of DRUM_TRACK_IDS) {
    const row = pattern?.[trackId]
    if (!Array.isArray(row)) continue
    for (let i = 0; i < STEP_COUNT; i++) {
      if (normalizeVelocity(row[i]) > 0) count++
    }
  }
  return count
}

export function countTrackActiveSteps(pattern: DrumPattern, trackId: DrumTrackId): number {
  const row = pattern?.[trackId]
  if (!Array.isArray(row)) return 0
  let count = 0
  for (let i = 0; i < STEP_COUNT; i++) {
    if (normalizeVelocity(row[i]) > 0) count++
  }
  return count
}

/**
 * Pure lookahead scheduler helper.
 * Computes all step events whose anchor-relative timestamps fall within `[windowStartSec, windowEndSec)`.
 * Safe against non-finite times, reversed windows, invalid BPM, and frozen inputs.
 */
export function scheduleStepsInWindow(
  pattern: DrumPattern,
  mixer: DrumMixerState,
  anchorTimeSec: number,
  bpm: number,
  swingPercent: number,
  windowStartSec: number,
  windowEndSec: number,
  masterVolume = DEFAULT_MASTER_VOLUME,
  muted = false
): ScheduledStepEvent[] {
  if (
    typeof anchorTimeSec !== 'number' ||
    !Number.isFinite(anchorTimeSec) ||
    typeof windowStartSec !== 'number' ||
    !Number.isFinite(windowStartSec) ||
    typeof windowEndSec !== 'number' ||
    !Number.isFinite(windowEndSec) ||
    windowEndSec <= windowStartSec
  ) {
    return []
  }

  const safeBpm = clampBpm(bpm)
  const safeSwing = clampSwingPercent(swingPercent)
  const safeMaster = muted ? 0 : clampVolume(masterVolume, DEFAULT_MASTER_VOLUME)
  const stepSec = bpmToStepDurationSeconds(safeBpm)

  // Estimate absolute step range generously to cover any swing offset
  const minStep = Math.max(0, Math.floor((windowStartSec - anchorTimeSec) / stepSec) - 2)
  const maxStep = Math.ceil((windowEndSec - anchorTimeSec) / stepSec) + 2
  if (maxStep < minStep) return []

  const events: ScheduledStepEvent[] = []
  for (let absStep = minStep; absStep <= maxStep; absStep++) {
    const timeSec = getStepTimeSeconds(anchorTimeSec, absStep, safeBpm, safeSwing)
    if (timeSec === null || timeSec < windowStartSec || timeSec >= windowEndSec) {
      continue
    }
    const stepIndex = absStep % STEP_COUNT
    const hits: ScheduledStepEvent['hits'] = []

    if (safeMaster > 0) {
      for (const track of DRUM_TRACKS) {
        if (!isTrackAudible(mixer, track.id)) continue
        const row = pattern?.[track.id]
        const velocity = normalizeVelocity(Array.isArray(row) ? row[stepIndex] : 0)
        if (velocity === 0) continue
        const trackVol = clampVolume(mixer?.[track.id]?.volume ?? track.defaultVolume, track.defaultVolume)
        const velocityScale = velocity === 2 ? 1.0 : 0.72
        const gain = track.synth.defaultGain * trackVol * velocityScale * safeMaster
        if (gain > 0) {
          hits.push({ trackId: track.id, velocity, gain })
        }
      }
    }

    events.push({
      absoluteStep: absStep,
      stepIndex,
      timeSec,
      hits,
    })
  }

  return events
}
