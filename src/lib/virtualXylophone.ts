// Pure frontend core logic for Virtual Xylophone.
// Zero external dependencies, zero network requests, zero persistence.

export const MIN_MIDI = 48 // C3
export const MAX_MIDI = 96 // C7
export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440

export const DEFAULT_BASE_OCTAVE = 5 // C5..C6 for 1-octave mode; C4..C6 for 2-octave mode
export const MIN_BASE_OCTAVE = 3
export const MAX_BASE_OCTAVE = 5

export const MIN_TEMPO_MULTIPLIER = 0.5
export const MAX_TEMPO_MULTIPLIER = 1.75
export const DEFAULT_TEMPO_MULTIPLIER = 1

export type XylophoneLayoutMode = 'diatonic-8' | 'diatonic-15' | 'chromatic-13' | 'chromatic-25'
export type XylophoneToneId = 'rosewood' | 'marimba' | 'glockenspiel' | 'toy'
export type XylophoneLabelMode = 'note' | 'solfege' | 'jianpu' | 'shortcut' | 'none'

export type MelodyId =
  | 'twinkle'
  | 'frere-jacques'
  | 'ode-to-joy'
  | 'london-bridge'
  | 'c-major-scale'

export interface ToneHarmonic {
  ratio: number
  gain: number
  type: 'sine' | 'triangle' | 'sawtooth' | 'square'
  decayScale: number
}

export interface XylophoneToneConfig {
  id: XylophoneToneId
  harmonics: readonly ToneHarmonic[]
  attackSec: number
  decaySec: number
  malletNoiseGain: number
  malletNoiseFreqHz: number
  malletNoiseQ: number
  malletNoiseDurSec: number
  filterCutoffHz: number
  masterGain: number
}

export interface XylophoneBarInfo {
  id: string
  midi: number
  noteName: string
  pitchClass: number
  octave: number
  frequency: number
  isSharp: boolean
  solfege: string
  jianpu: string
  colorHex: string
  colorDarkHex: string
  /** Relative bar length ratio in [0.46, 1.0] (lower pitches are longer). */
  lengthRatio: number
  /** Index within natural bars (used to position sharp bars between naturals). */
  naturalIndex: number
  /** Keyboard event.code bound to this bar, if any. */
  shortcutCode: string | null
  /** Human-readable keyboard label, if any. */
  shortcutLabel: string | null
}

export interface MelodyNote {
  midi: number
  /** Duration in beats (quarter note = 1). */
  beats: number
  /** Optional rest after the note in beats (default 0). */
  restBeats?: number
}

export interface PublicDomainMelody {
  id: MelodyId
  bpm: number
  timeSignature: string
  minLayout: XylophoneLayoutMode
  notes: readonly MelodyNote[]
}

export interface ScheduledMelodyEvent {
  index: number
  midi: number
  noteName: string
  startMs: number
  endMs: number
  durationMs: number
}

export interface MelodySchedule {
  melodyId: MelodyId
  tempoMultiplier: number
  events: readonly ScheduledMelodyEvent[]
  totalDurationMs: number
}

export interface PlaybackState {
  status: 'idle' | 'playing'
  melodyId: MelodyId | null
  tempoMultiplier: number
  loop: boolean
  startMs: number
  lastTickMs: number
  emittedUpToIndex: number
  completedCount: number
  activeEventIndex: number | null
}

export interface PlaybackTickResult {
  state: PlaybackState
  dueEvents: readonly ScheduledMelodyEvent[]
  completed: boolean
  looped: boolean
  valid: boolean
}

export interface FollowAlongState {
  status: 'idle' | 'active' | 'completed'
  melodyId: MelodyId | null
  currentIndex: number
  totalNotes: number
  correctCount: number
  mistakeCount: number
  streak: number
  maxStreak: number
  startedAtMs: number | null
  completedAtMs: number | null
  lastResult: 'correct' | 'wrong' | null
  lastPlayedMidi: number | null
}

export interface FollowAlongHitResult {
  state: FollowAlongState
  result: 'correct' | 'wrong' | 'completed' | 'inactive' | 'invalid'
  expectedMidi: number | null
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const SOLFEGE_NAMES = [
  'Do',
  'Do#',
  'Re',
  'Re#',
  'Mi',
  'Fa',
  'Fa#',
  'Sol',
  'Sol#',
  'La',
  'La#',
  'Si',
] as const

const JIANPU_BASE = [
  '1',
  '#1',
  '2',
  '#2',
  '3',
  '4',
  '#4',
  '5',
  '#5',
  '6',
  '#6',
  '7',
] as const

const FLAT_TO_SHARP: Record<string, string> = {
  DB: 'C#',
  EB: 'D#',
  GB: 'F#',
  AB: 'G#',
  BB: 'A#',
}

const MAJOR_SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const

/** Classic rainbow palette indexed by C-major diatonic step (C=0..B=6). */
export const RAINBOW_BAR_COLORS: readonly { fill: string; dark: string }[] = [
  { fill: '#ef4444', dark: '#dc2626' }, // C - Red
  { fill: '#f97316', dark: '#ea580c' }, // D - Orange
  { fill: '#f59e0b', dark: '#d97706' }, // E - Amber/Yellow
  { fill: '#22c55e', dark: '#16a34a' }, // F - Green
  { fill: '#06b6d4', dark: '#0891b2' }, // G - Cyan
  { fill: '#3b82f6', dark: '#2563eb' }, // A - Blue
  { fill: '#8b5cf6', dark: '#7c3aed' }, // B - Violet
]

export const SHARP_BAR_COLOR = { fill: '#334155', dark: '#1e293b' }

/**
 * Keyboard bindings keyed by MIDI offset relative to C4 (60).
 * Lower octave C4..B4 uses bottom row (Z–M, sharps S/D/G/H/J).
 * Upper octave C5..C6 uses home/top row (Q–I, sharps 2/3/5/6/7).
 * Zero conflicts across all layout modes.
 */
const MIDI_OFFSET_SHORTCUTS: Readonly<Record<number, { code: string; label: string }>> = {
  // C4..B4
  0: { code: 'KeyZ', label: 'Z' },
  1: { code: 'KeyS', label: 'S' },
  2: { code: 'KeyX', label: 'X' },
  3: { code: 'KeyD', label: 'D' },
  4: { code: 'KeyC', label: 'C' },
  5: { code: 'KeyV', label: 'V' },
  6: { code: 'KeyG', label: 'G' },
  7: { code: 'KeyB', label: 'B' },
  8: { code: 'KeyH', label: 'H' },
  9: { code: 'KeyN', label: 'N' },
  10: { code: 'KeyJ', label: 'J' },
  11: { code: 'KeyM', label: 'M' },
  // C5..C6
  12: { code: 'KeyQ', label: 'Q' },
  13: { code: 'Digit2', label: '2' },
  14: { code: 'KeyW', label: 'W' },
  15: { code: 'Digit3', label: '3' },
  16: { code: 'KeyE', label: 'E' },
  17: { code: 'KeyR', label: 'R' },
  18: { code: 'Digit5', label: '5' },
  19: { code: 'KeyT', label: 'T' },
  20: { code: 'Digit6', label: '6' },
  21: { code: 'KeyY', label: 'Y' },
  22: { code: 'Digit7', label: '7' },
  23: { code: 'KeyU', label: 'U' },
  24: { code: 'KeyI', label: 'I' },
}

export const TONE_PRESETS: Record<XylophoneToneId, XylophoneToneConfig> = {
  rosewood: {
    id: 'rosewood',
    // Real concert xylophone bars emphasize fundamental and ~3x overtone (triple-tuned)
    harmonics: [
      { ratio: 1, gain: 0.78, type: 'sine', decayScale: 1.0 },
      { ratio: 3.0, gain: 0.28, type: 'sine', decayScale: 0.38 },
      { ratio: 6.0, gain: 0.08, type: 'triangle', decayScale: 0.16 },
    ],
    attackSec: 0.002,
    decaySec: 0.58,
    malletNoiseGain: 0.28,
    malletNoiseFreqHz: 2600,
    malletNoiseQ: 1.8,
    malletNoiseDurSec: 0.018,
    filterCutoffHz: 6200,
    masterGain: 0.62,
  },
  marimba: {
    id: 'marimba',
    // Marimba bars are warmer with a softer ~4x overtone
    harmonics: [
      { ratio: 1, gain: 0.86, type: 'sine', decayScale: 1.2 },
      { ratio: 4.0, gain: 0.16, type: 'sine', decayScale: 0.3 },
      { ratio: 2.0, gain: 0.08, type: 'triangle', decayScale: 0.45 },
    ],
    attackSec: 0.004,
    decaySec: 0.92,
    malletNoiseGain: 0.16,
    malletNoiseFreqHz: 1450,
    malletNoiseQ: 1.3,
    malletNoiseDurSec: 0.022,
    filterCutoffHz: 3400,
    masterGain: 0.64,
  },
  glockenspiel: {
    id: 'glockenspiel',
    // Metallic bell-like inharmonic partials
    harmonics: [
      { ratio: 1, gain: 0.68, type: 'sine', decayScale: 1.4 },
      { ratio: 2.756, gain: 0.22, type: 'sine', decayScale: 0.65 },
      { ratio: 5.404, gain: 0.08, type: 'sine', decayScale: 0.32 },
    ],
    attackSec: 0.0015,
    decaySec: 1.35,
    malletNoiseGain: 0.22,
    malletNoiseFreqHz: 4800,
    malletNoiseQ: 2.4,
    malletNoiseDurSec: 0.014,
    filterCutoffHz: 9500,
    masterGain: 0.48,
  },
  toy: {
    id: 'toy',
    // Bright cheerful rainbow toy xylophone
    harmonics: [
      { ratio: 1, gain: 0.72, type: 'triangle', decayScale: 0.9 },
      { ratio: 2.0, gain: 0.18, type: 'sine', decayScale: 0.42 },
      { ratio: 3.0, gain: 0.12, type: 'sine', decayScale: 0.28 },
    ],
    attackSec: 0.002,
    decaySec: 0.68,
    malletNoiseGain: 0.2,
    malletNoiseFreqHz: 3200,
    malletNoiseQ: 2.0,
    malletNoiseDurSec: 0.016,
    filterCutoffHz: 7200,
    masterGain: 0.52,
  },
}

export const LAYOUT_OPTIONS: readonly XylophoneLayoutMode[] = [
  'diatonic-8',
  'diatonic-15',
  'chromatic-13',
  'chromatic-25',
]

export const TONE_OPTIONS: readonly XylophoneToneId[] = [
  'rosewood',
  'marimba',
  'glockenspiel',
  'toy',
]

export const LABEL_OPTIONS: readonly XylophoneLabelMode[] = [
  'note',
  'solfege',
  'jianpu',
  'shortcut',
  'none',
]

/** Public-domain melodies only. All notes in C major for easy rainbow xylophone play. */
export const PUBLIC_DOMAIN_MELODIES: readonly PublicDomainMelody[] = [
  {
    id: 'twinkle',
    bpm: 108,
    timeSignature: '4/4',
    minLayout: 'diatonic-8',
    notes: [
      // Twinkle, twinkle, little star
      { midi: 72, beats: 1 }, // C5
      { midi: 72, beats: 1 }, // C5
      { midi: 79, beats: 1 }, // G5
      { midi: 79, beats: 1 }, // G5
      { midi: 81, beats: 1 }, // A5
      { midi: 81, beats: 1 }, // A5
      { midi: 79, beats: 2 }, // G5
      // How I wonder what you are
      { midi: 77, beats: 1 }, // F5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 1 }, // D5
      { midi: 74, beats: 1 }, // D5
      { midi: 72, beats: 2 }, // C5
      // Up above the world so high
      { midi: 79, beats: 1 }, // G5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 2 }, // D5
      // Like a diamond in the sky
      { midi: 79, beats: 1 }, // G5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 2 }, // D5
      // Twinkle, twinkle, little star
      { midi: 72, beats: 1 }, // C5
      { midi: 72, beats: 1 }, // C5
      { midi: 79, beats: 1 }, // G5
      { midi: 79, beats: 1 }, // G5
      { midi: 81, beats: 1 }, // A5
      { midi: 81, beats: 1 }, // A5
      { midi: 79, beats: 2 }, // G5
      // How I wonder what you are
      { midi: 77, beats: 1 }, // F5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 1 }, // D5
      { midi: 74, beats: 1 }, // D5
      { midi: 72, beats: 2 }, // C5
    ],
  },
  {
    id: 'frere-jacques',
    bpm: 116,
    timeSignature: '4/4',
    minLayout: 'diatonic-15',
    notes: [
      // Frère Jacques / 两只老虎
      { midi: 72, beats: 1 }, // C5
      { midi: 74, beats: 1 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 72, beats: 1 }, // C5
      { midi: 72, beats: 1 }, // C5
      { midi: 74, beats: 1 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 72, beats: 1 }, // C5
      // Dormez-vous?
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 2 }, // G5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 2 }, // G5
      // Sonnez les matines
      { midi: 79, beats: 0.5 }, // G5
      { midi: 81, beats: 0.5 }, // A5
      { midi: 79, beats: 0.5 }, // G5
      { midi: 77, beats: 0.5 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 72, beats: 1 }, // C5
      { midi: 79, beats: 0.5 }, // G5
      { midi: 81, beats: 0.5 }, // A5
      { midi: 79, beats: 0.5 }, // G5
      { midi: 77, beats: 0.5 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 72, beats: 1 }, // C5
      // Ding, dang, dong
      { midi: 72, beats: 1 }, // C5
      { midi: 67, beats: 1 }, // G4
      { midi: 72, beats: 2 }, // C5
      { midi: 72, beats: 1 }, // C5
      { midi: 67, beats: 1 }, // G4
      { midi: 72, beats: 2 }, // C5
    ],
  },
  {
    id: 'ode-to-joy',
    bpm: 120,
    timeSignature: '4/4',
    minLayout: 'diatonic-8',
    notes: [
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 1 }, // G5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 1 }, // D5
      { midi: 72, beats: 1 }, // C5
      { midi: 72, beats: 1 }, // C5
      { midi: 74, beats: 1 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1.5 }, // E5
      { midi: 74, beats: 0.5 }, // D5
      { midi: 74, beats: 2 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 1 }, // G5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 1 }, // D5
      { midi: 72, beats: 1 }, // C5
      { midi: 72, beats: 1 }, // C5
      { midi: 74, beats: 1 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 1.5 }, // D5
      { midi: 72, beats: 0.5 }, // C5
      { midi: 72, beats: 2 }, // C5
    ],
  },
  {
    id: 'london-bridge',
    bpm: 118,
    timeSignature: '4/4',
    minLayout: 'diatonic-8',
    notes: [
      { midi: 79, beats: 1.5 }, // G5
      { midi: 81, beats: 0.5 }, // A5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 2 }, // G5
      { midi: 74, beats: 1 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 2 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 2 }, // G5
      { midi: 79, beats: 1.5 }, // G5
      { midi: 81, beats: 0.5 }, // A5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 2 }, // G5
      { midi: 74, beats: 2 }, // D5
      { midi: 79, beats: 2 }, // G5
      { midi: 76, beats: 1 }, // E5
      { midi: 72, beats: 3 }, // C5
    ],
  },
  {
    id: 'c-major-scale',
    bpm: 112,
    timeSignature: '4/4',
    minLayout: 'diatonic-8',
    notes: [
      { midi: 72, beats: 1 }, // C5
      { midi: 74, beats: 1 }, // D5
      { midi: 76, beats: 1 }, // E5
      { midi: 77, beats: 1 }, // F5
      { midi: 79, beats: 1 }, // G5
      { midi: 81, beats: 1 }, // A5
      { midi: 83, beats: 1 }, // B5
      { midi: 84, beats: 1.5 }, // C6
      { midi: 83, beats: 1 }, // B5
      { midi: 81, beats: 1 }, // A5
      { midi: 79, beats: 1 }, // G5
      { midi: 77, beats: 1 }, // F5
      { midi: 76, beats: 1 }, // E5
      { midi: 74, beats: 1 }, // D5
      { midi: 72, beats: 2 }, // C5
    ],
  },
]

export function isValidMidi(midi: number): boolean {
  return (
    typeof midi === 'number' &&
    Number.isFinite(midi) &&
    Number.isInteger(midi) &&
    midi >= MIN_MIDI &&
    midi <= MAX_MIDI
  )
}

export function clampVolume(volume: number): number {
  if (typeof volume !== 'number' || !Number.isFinite(volume)) return 0.7
  if (volume < 0) return 0
  if (volume > 1) return 1
  return volume
}

export function clampTempoMultiplier(tempo: number): number {
  if (typeof tempo !== 'number' || !Number.isFinite(tempo) || tempo <= 0) {
    return DEFAULT_TEMPO_MULTIPLIER
  }
  if (tempo < MIN_TEMPO_MULTIPLIER) return MIN_TEMPO_MULTIPLIER
  if (tempo > MAX_TEMPO_MULTIPLIER) return MAX_TEMPO_MULTIPLIER
  return Math.round(tempo * 100) / 100
}

/**
 * Equal-temperament pitch conversion (A4 = 440Hz by default).
 * Returns null for invalid or out-of-range MIDI or non-positive A4 reference.
 */
export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!isValidMidi(midi)) return null
  if (typeof a4Hz !== 'number' || !Number.isFinite(a4Hz) || a4Hz <= 0) return null
  return a4Hz * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function midiToNoteName(midi: number): string | null {
  if (!isValidMidi(midi)) return null
  const pitchClass = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return `${NOTE_NAMES[pitchClass]}${octave}`
}

export function noteNameToMidi(noteName: string): number | null {
  if (typeof noteName !== 'string') return null
  const trimmed = noteName.trim()
  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(trimmed)
  if (!match) return null
  let symbol = match[1].toUpperCase() + (match[2] === 'b' ? 'B' : match[2])
  if (symbol in FLAT_TO_SHARP) {
    symbol = FLAT_TO_SHARP[symbol]
  }
  const pitchClass = (NOTE_NAMES as readonly string[]).indexOf(symbol)
  if (pitchClass < 0) return null
  const octave = Number.parseInt(match[3], 10)
  if (!Number.isInteger(octave)) return null
  const midi = (octave + 1) * 12 + pitchClass
  return isValidMidi(midi) ? midi : null
}

export function midiToSolfege(midi: number): string | null {
  if (!isValidMidi(midi)) return null
  const pitchClass = ((midi % 12) + 12) % 12
  return SOLFEGE_NAMES[pitchClass]
}

export function midiToJianpu(midi: number, baseMidi: number = 72): string | null {
  if (!isValidMidi(midi) || !isValidMidi(baseMidi)) return null
  const pitchClass = ((midi % 12) + 12) % 12
  const octaveDiff = Math.floor(midi / 12) - Math.floor(baseMidi / 12)
  const base = JIANPU_BASE[pitchClass]
  if (octaveDiff === 0) return base
  if (octaveDiff === 1) return `${base}\u0307` // dot above
  if (octaveDiff > 1) return `${base}⁺${octaveDiff}`
  if (octaveDiff === -1) return `${base}\u0323` // dot below
  return `${base}₋${Math.abs(octaveDiff)}`
}

export function formatFrequency(hz: number | null): string {
  if (hz === null || typeof hz !== 'number' || !Number.isFinite(hz) || hz <= 0) return '—'
  return `${hz >= 1000 ? hz.toFixed(1) : hz.toFixed(1)} Hz`
}

export function isSharpMidi(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10
}

function getDiatonicStepIndex(pitchClass: number): number {
  switch (pitchClass) {
    case 0:
      return 0
    case 2:
      return 1
    case 4:
      return 2
    case 5:
      return 3
    case 7:
      return 4
    case 9:
      return 5
    case 11:
      return 6
    default:
      return -1
  }
}

export function getLayoutRange(mode: XylophoneLayoutMode): {
  startMidi: number
  endMidi: number
  chromatic: boolean
  octaves: number
} {
  switch (mode) {
    case 'diatonic-8':
      return { startMidi: 72, endMidi: 84, chromatic: false, octaves: 1 } // C5..C6
    case 'diatonic-15':
      return { startMidi: 60, endMidi: 84, chromatic: false, octaves: 2 } // C4..C6
    case 'chromatic-13':
      return { startMidi: 72, endMidi: 84, chromatic: true, octaves: 1 } // C5..C6
    case 'chromatic-25':
      return { startMidi: 60, endMidi: 84, chromatic: true, octaves: 2 } // C4..C6
  }
}

/**
 * Builds ordered xylophone bars for the given layout mode.
 * Returns an empty array for invalid layout modes.
 */
export function buildXylophoneBars(
  mode: XylophoneLayoutMode,
  a4Hz: number = DEFAULT_A4_HZ
): XylophoneBarInfo[] {
  if (!LAYOUT_OPTIONS.includes(mode)) return []
  const { startMidi, endMidi, chromatic } = getLayoutRange(mode)
  const bars: XylophoneBarInfo[] = []
  let naturalCounter = 0

  for (let midi = startMidi; midi <= endMidi; midi += 1) {
    const sharp = isSharpMidi(midi)
    if (!chromatic && sharp) continue

    const freq = midiToFrequency(midi, a4Hz)
    const noteName = midiToNoteName(midi)
    const solfege = midiToSolfege(midi)
    const jianpu = midiToJianpu(midi, 72)
    if (freq === null || noteName === null || solfege === null || jianpu === null) continue

    const pitchClass = ((midi % 12) + 12) % 12
    const octave = Math.floor(midi / 12) - 1
    const step = getDiatonicStepIndex(pitchClass)
    const palette = sharp ? SHARP_BAR_COLOR : RAINBOW_BAR_COLORS[Math.max(0, step)]
    const norm = endMidi > startMidi ? (midi - startMidi) / (endMidi - startMidi) : 0
    // Low notes are long (1.0), high notes taper down to 0.50 like a real wooden xylophone
    const lengthRatio = Math.round((1 - norm * 0.48) * 1000) / 1000

    const offsetFromC4 = midi - 60
    const shortcut = MIDI_OFFSET_SHORTCUTS[offsetFromC4] ?? null

    const naturalIndex = sharp ? Math.max(0, naturalCounter - 1) : naturalCounter
    if (!sharp) {
      naturalCounter += 1
    }

    bars.push({
      id: `bar-${midi}`,
      midi,
      noteName,
      pitchClass,
      octave,
      frequency: freq,
      isSharp: sharp,
      solfege,
      jianpu,
      colorHex: palette.fill,
      colorDarkHex: palette.dark,
      lengthRatio,
      naturalIndex,
      shortcutCode: shortcut ? shortcut.code : null,
      shortcutLabel: shortcut ? shortcut.label : null,
    })
  }

  return bars
}

export function buildKeyboardCodeMap(bars: readonly XylophoneBarInfo[]): Map<string, XylophoneBarInfo> {
  const map = new Map<string, XylophoneBarInfo>()
  for (const bar of bars) {
    if (bar.shortcutCode) {
      map.set(bar.shortcutCode, bar)
    }
  }
  return map
}

export function getMelodyById(id: string | null | undefined): PublicDomainMelody | null {
  if (typeof id !== 'string') return null
  return PUBLIC_DOMAIN_MELODIES.find((m) => m.id === id) ?? null
}

/**
 * Checks whether all notes of a melody are playable on the given layout bars.
 */
export function isMelodyPlayableOnLayout(
  melody: PublicDomainMelody | null,
  mode: XylophoneLayoutMode
): boolean {
  if (!melody || !LAYOUT_OPTIONS.includes(mode)) return false
  const bars = buildXylophoneBars(mode)
  const midiSet = new Set(bars.map((b) => b.midi))
  return melody.notes.every((n) => isValidMidi(n.midi) && midiSet.has(n.midi))
}

/**
 * Suggests the best layout mode that includes all notes of the given melody.
 * Preserves the current layout when it already covers all notes.
 */
export function resolveLayoutForMelody(
  melody: PublicDomainMelody,
  currentMode: XylophoneLayoutMode
): XylophoneLayoutMode {
  if (isMelodyPlayableOnLayout(melody, currentMode)) return currentMode
  return melody.minLayout
}

/**
 * Builds an absolute millisecond schedule for a melody at the given tempo multiplier.
 * Returns null if the melody is invalid, contains illegal notes/beats, or tempo is non-finite/<= 0.
 */
export function buildMelodySchedule(
  melody: PublicDomainMelody | null,
  tempoMultiplier: number = DEFAULT_TEMPO_MULTIPLIER
): MelodySchedule | null {
  if (!melody || !Array.isArray(melody.notes) || melody.notes.length === 0) return null
  if (typeof melody.bpm !== 'number' || !Number.isFinite(melody.bpm) || melody.bpm <= 0) {
    return null
  }
  if (
    typeof tempoMultiplier !== 'number' ||
    !Number.isFinite(tempoMultiplier) ||
    tempoMultiplier <= 0
  ) {
    return null
  }

  const effectiveBpm = melody.bpm * tempoMultiplier
  const beatMs = 60000 / effectiveBpm
  const events: ScheduledMelodyEvent[] = []
  let cursorMs = 0

  for (let i = 0; i < melody.notes.length; i += 1) {
    const note = melody.notes[i]
    if (!note || !isValidMidi(note.midi)) return null
    if (typeof note.beats !== 'number' || !Number.isFinite(note.beats) || note.beats <= 0) {
      return null
    }
    const rest = note.restBeats ?? 0
    if (typeof rest !== 'number' || !Number.isFinite(rest) || rest < 0) return null

    const noteName = midiToNoteName(note.midi)
    if (!noteName) return null

    const durationMs = note.beats * beatMs
    const startMs = cursorMs
    const endMs = startMs + durationMs
    events.push({
      index: i,
      midi: note.midi,
      noteName,
      startMs,
      endMs,
      durationMs,
    })
    cursorMs = endMs + rest * beatMs
  }

  return {
    melodyId: melody.id,
    tempoMultiplier,
    events,
    totalDurationMs: cursorMs,
  }
}

export function createPlaybackState(): PlaybackState {
  return {
    status: 'idle',
    melodyId: null,
    tempoMultiplier: DEFAULT_TEMPO_MULTIPLIER,
    loop: false,
    startMs: 0,
    lastTickMs: 0,
    emittedUpToIndex: -1,
    completedCount: 0,
    activeEventIndex: null,
  }
}

/**
 * Starts melody playback using an injectable clock timestamp `nowMs`.
 * Returns the original state unchanged on invalid input.
 */
export function startPlayback(
  state: PlaybackState,
  melodyId: MelodyId,
  nowMs: number,
  tempoMultiplier: number = DEFAULT_TEMPO_MULTIPLIER,
  loop: boolean = false
): PlaybackState {
  if (!Number.isFinite(nowMs) || nowMs < 0) return state
  const melody = getMelodyById(melodyId)
  if (!melody) return state
  if (
    typeof tempoMultiplier !== 'number' ||
    !Number.isFinite(tempoMultiplier) ||
    tempoMultiplier <= 0
  ) {
    return state
  }

  const clampedTempo = clampTempoMultiplier(tempoMultiplier)
  return {
    status: 'playing',
    melodyId,
    tempoMultiplier: clampedTempo,
    loop: Boolean(loop),
    startMs: nowMs,
    lastTickMs: nowMs,
    emittedUpToIndex: -1,
    completedCount: 0,
    activeEventIndex: null,
  }
}

export function stopPlayback(state: PlaybackState): PlaybackState {
  return {
    ...state,
    status: 'idle',
    activeEventIndex: null,
    emittedUpToIndex: -1,
  }
}

/**
 * Advances playback state cleanly using an injectable clock timestamp `nowMs`.
 * Never mutates the input state. Handles non-finite or backwards clock values safely.
 */
export function tickPlayback(state: PlaybackState, nowMs: number): PlaybackTickResult {
  if (state.status !== 'playing' || !state.melodyId) {
    return { state, dueEvents: [], completed: false, looped: false, valid: true }
  }
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) {
    return { state, dueEvents: [], completed: false, looped: false, valid: false }
  }
  if (nowMs < state.lastTickMs) {
    return { state, dueEvents: [], completed: false, looped: false, valid: false }
  }

  const melody = getMelodyById(state.melodyId)
  const schedule = buildMelodySchedule(melody, state.tempoMultiplier)
  if (!schedule || schedule.events.length === 0) {
    return {
      state: stopPlayback(state),
      dueEvents: [],
      completed: false,
      looped: false,
      valid: false,
    }
  }

  const elapsedMs = nowMs - state.startMs
  const dueEvents: ScheduledMelodyEvent[] = []
  let nextEmitted = state.emittedUpToIndex
  let activeIndex = state.activeEventIndex

  for (let i = state.emittedUpToIndex + 1; i < schedule.events.length; i += 1) {
    const ev = schedule.events[i]
    if (elapsedMs >= ev.startMs) {
      dueEvents.push(ev)
      nextEmitted = i
      activeIndex = i
    } else {
      break
    }
  }

  if (elapsedMs >= schedule.totalDurationMs) {
    if (state.loop) {
      const nextStartMs = nowMs - (elapsedMs % schedule.totalDurationMs)
      const firstEv = schedule.events[0]
      return {
        state: {
          ...state,
          startMs: nextStartMs,
          lastTickMs: nowMs,
          emittedUpToIndex: 0,
          completedCount: state.completedCount + 1,
          activeEventIndex: 0,
        },
        dueEvents: [...dueEvents, firstEv],
        completed: false,
        looped: true,
        valid: true,
      }
    }

    return {
      state: {
        ...state,
        status: 'idle',
        lastTickMs: nowMs,
        emittedUpToIndex: schedule.events.length - 1,
        completedCount: state.completedCount + 1,
        activeEventIndex: null,
      },
      dueEvents,
      completed: true,
      looped: false,
      valid: true,
    }
  }

  return {
    state: {
      ...state,
      lastTickMs: nowMs,
      emittedUpToIndex: nextEmitted,
      activeEventIndex: activeIndex,
    },
    dueEvents,
    completed: false,
    looped: false,
    valid: true,
  }
}

export function createFollowAlongState(): FollowAlongState {
  return {
    status: 'idle',
    melodyId: null,
    currentIndex: 0,
    totalNotes: 0,
    correctCount: 0,
    mistakeCount: 0,
    streak: 0,
    maxStreak: 0,
    startedAtMs: null,
    completedAtMs: null,
    lastResult: null,
    lastPlayedMidi: null,
  }
}

/**
 * Starts a follow-along practice session for a melody.
 * Returns original state unchanged if melodyId is invalid or nowMs is non-finite.
 */
export function startFollowAlong(
  state: FollowAlongState,
  melodyId: MelodyId,
  nowMs: number
): FollowAlongState {
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) return state
  const melody = getMelodyById(melodyId)
  if (!melody || melody.notes.length === 0) return state

  return {
    status: 'active',
    melodyId,
    currentIndex: 0,
    totalNotes: melody.notes.length,
    correctCount: 0,
    mistakeCount: 0,
    streak: 0,
    maxStreak: 0,
    startedAtMs: nowMs,
    completedAtMs: null,
    lastResult: null,
    lastPlayedMidi: null,
  }
}

export function stopFollowAlong(): FollowAlongState {
  return createFollowAlongState()
}

export function getExpectedFollowNote(state: FollowAlongState): {
  index: number
  midi: number
  noteName: string
  solfege: string
  jianpu: string
  beats: number
} | null {
  if (state.status !== 'active' || !state.melodyId) return null
  const melody = getMelodyById(state.melodyId)
  if (!melody) return null
  const note = melody.notes[state.currentIndex]
  if (!note) return null
  const noteName = midiToNoteName(note.midi)
  const solfege = midiToSolfege(note.midi)
  const jianpu = midiToJianpu(note.midi, 72)
  if (!noteName || !solfege || !jianpu) return null
  return {
    index: state.currentIndex,
    midi: note.midi,
    noteName,
    solfege,
    jianpu,
    beats: note.beats,
  }
}

/**
 * Evaluates a user-played note against the current expected follow-along note.
 * Never mutates input state; safely ignores invalid MIDI or non-finite timestamps.
 */
export function evaluateFollowAlongHit(
  state: FollowAlongState,
  playedMidi: number,
  nowMs: number
): FollowAlongHitResult {
  if (state.status !== 'active' || !state.melodyId) {
    return { state, result: 'inactive', expectedMidi: null }
  }
  if (!isValidMidi(playedMidi)) {
    return { state, result: 'invalid', expectedMidi: getExpectedFollowNote(state)?.midi ?? null }
  }
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) {
    return { state, result: 'invalid', expectedMidi: getExpectedFollowNote(state)?.midi ?? null }
  }
  const melody = getMelodyById(state.melodyId)
  const expected = melody?.notes[state.currentIndex]
  if (!melody || !expected) {
    return { state, result: 'inactive', expectedMidi: null }
  }

  if (playedMidi === expected.midi) {
    const nextIndex = state.currentIndex + 1
    const nextStreak = state.streak + 1
    const nextMaxStreak = Math.max(state.maxStreak, nextStreak)
    const completed = nextIndex >= melody.notes.length
    return {
      state: {
        ...state,
        status: completed ? 'completed' : 'active',
        currentIndex: nextIndex,
        correctCount: state.correctCount + 1,
        streak: nextStreak,
        maxStreak: nextMaxStreak,
        completedAtMs: completed ? nowMs : null,
        lastResult: 'correct',
        lastPlayedMidi: playedMidi,
      },
      result: completed ? 'completed' : 'correct',
      expectedMidi: expected.midi,
    }
  }

  return {
    state: {
      ...state,
      mistakeCount: state.mistakeCount + 1,
      streak: 0,
      lastResult: 'wrong',
      lastPlayedMidi: playedMidi,
    },
    result: 'wrong',
    expectedMidi: expected.midi,
  }
}

export function getFollowAlongAccuracy(state: FollowAlongState): number {
  const attempts = state.correctCount + state.mistakeCount
  if (attempts <= 0) return 100
  return Math.round((state.correctCount / attempts) * 100)
}

export function getBarDisplayLabel(
  bar: XylophoneBarInfo,
  mode: XylophoneLabelMode
): string {
  switch (mode) {
    case 'note':
      return bar.noteName
    case 'solfege':
      return bar.solfege
    case 'jianpu':
      return bar.jianpu
    case 'shortcut':
      return bar.shortcutLabel ?? ''
    case 'none':
      return ''
  }
}

export function getMajorScaleOffsets(): readonly number[] {
  return MAJOR_SCALE_OFFSETS
}
