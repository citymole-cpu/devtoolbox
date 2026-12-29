// Pure frontend core logic for 17-key Virtual Kalimba (thumb piano).
// Zero external dependencies, zero network requests, zero persistence.

export const TINE_COUNT = 17
export const MIN_TINE_INDEX = 0
export const MAX_TINE_INDEX = TINE_COUNT - 1
export const CENTER_TINE_INDEX = 8

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 400
export const MAX_A4_HZ = 480

export const MIN_VOLUME = 0
export const MAX_VOLUME = 1
export const DEFAULT_VOLUME = 0.72

export const MIN_BPM = 40
export const MAX_BPM = 180
export const DEFAULT_BPM = 92

export type KalimbaKeyId =
  | 'C'
  | 'Db'
  | 'D'
  | 'Eb'
  | 'E'
  | 'F'
  | 'F#'
  | 'G'
  | 'Ab'
  | 'A'
  | 'Bb'
  | 'B'

export type KalimbaScaleId =
  | 'major'
  | 'natural-minor'
  | 'dorian'
  | 'lydian'
  | 'mixolydian'
  | 'phrygian'
  | 'pentatonic-major'

export type KalimbaToneId = 'classic' | 'crystal' | 'warm' | 'musicbox'

export type KalimbaLabelMode = 'note' | 'jianpu' | 'solfege' | 'key'

export type KalimbaMelodyId =
  | 'c-major-scale'
  | 'twinkle'
  | 'ode-to-joy'
  | 'frere-jacques'
  | 'jingle-bells'

export interface KalimbaKeyDef {
  id: KalimbaKeyId
  label: string
  /** Semitone offset relative to C4 (kept centered around C4 for rich resonance). */
  semitoneOffset: number
  /** Prefer flats when formatting note names. */
  useFlats: boolean
}

export interface KalimbaScaleDef {
  id: KalimbaScaleId
  /** Ascending semitone intervals within one octave (starts with 0). */
  intervals: readonly number[]
  /** Corresponding 1-based major-scale degree labels for jianpu display. */
  jianpuDegrees: readonly string[]
  /** Corresponding solfège names for each scale degree. */
  solfegeNames: readonly string[]
  /** Short interval formula notation (e.g. "W-W-H-W-W-W-H"). */
  formula: string
}

export interface KalimbaTine {
  /** Physical left-to-right index: 0 (far left D6) .. 8 (center C4) .. 16 (far right E6). */
  tineIndex: number
  /** Signed offset from center tine (negative = left, 0 = center, positive = right). */
  offsetFromCenter: number
  /** Ascending scale step index from the lowest center note (0..16). */
  stepIndex: number
  /** Zero-based position inside the scale's repeating interval array. */
  degreeInOctave: number
  /** Octave shift relative to the base root octave (0, 1, 2, ...). */
  octaveShift: number
  /** True for decorative painted/engraved guide tines for easier sight-reading. */
  isMarked: boolean
  /** Physical relative length factor (1.0 longest at center .. ~0.46 shortest at edges). */
  lengthFactor: number
  midi: number
  frequency: number
  noteName: string
  pitchClass: string
  octave: number
  /** Plain digit ('1'..'7') without combining diacritics. */
  jianpuDigit: string
  /** Number of dots above jianpu digit (0, 1, 2, ...). */
  jianpuDots: number
  /** Formatted jianpu string using apostrophes for high octaves (e.g. "1", "1'", "1''"). */
  jianpuText: string
  solfege: string
  /** Uppercase display label for PC keyboard shortcut. */
  keyLabel: string
  /** Lowercase normalized KeyboardEvent.key value. */
  keyCode: string
}

export interface KalimbaMelodyNote {
  /** Ascending scale step index (0..16) — resolves cleanly under any key or scale. */
  stepIndex: number
  /** Duration in beats (e.g., 1 = quarter, 0.5 = eighth, 2 = half). */
  beats: number
}

export interface KalimbaMelody {
  id: KalimbaMelodyId
  defaultBpm: number
  notes: readonly KalimbaMelodyNote[]
}

export interface MelodyStepCheckResult {
  valid: boolean
  matched: boolean
  expectedTineIndex: number | null
  expectedStepIndex: number | null
  nextStepIndex: number
  completed: boolean
}

const SHARP_PITCH_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const FLAT_PITCH_CLASSES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

const NOTE_TO_SEMITONE: Record<string, number> = {
  C: 0,
  'B#': 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  F: 5,
  'E#': 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
}

/**
 * Standard 17-key kalimba ascending scale step order from left to right.
 * Center (index 8) is step 0 (C4 on a C-major kalimba).
 * Left side (indices 7..0): even steps 1, 3, 5, 7, 9, 11, 13, 15 (D4, F4, A4, C5, E5, G5, B5, D6).
 * Right side (indices 9..16): odd steps 2, 4, 6, 8, 10, 12, 14, 16 (E4, G4, B4, D5, F5, A5, C6, E6).
 */
export const KALIMBA_TINE_STEPS: readonly number[] = [
  15, 13, 11, 9, 7, 5, 3, 1, 0, 2, 4, 6, 8, 10, 12, 14, 16,
]

/**
 * Symmetrical QWERTY keyboard bindings mapped left-to-right to tine indices 0..16.
 */
export const KALIMBA_KEY_BINDINGS: readonly { code: string; label: string }[] = [
  { code: '1', label: '1' },
  { code: '2', label: '2' },
  { code: '3', label: '3' },
  { code: '4', label: '4' },
  { code: 'q', label: 'Q' },
  { code: 'w', label: 'W' },
  { code: 'e', label: 'E' },
  { code: 'r', label: 'R' },
  { code: 't', label: 'T' },
  { code: 'y', label: 'Y' },
  { code: 'u', label: 'U' },
  { code: 'i', label: 'I' },
  { code: 'o', label: 'O' },
  { code: '7', label: '7' },
  { code: '8', label: '8' },
  { code: '9', label: '9' },
  { code: '0', label: '0' },
]

export const KALIMBA_KEYS: readonly KalimbaKeyDef[] = [
  { id: 'G', label: 'G', semitoneOffset: -5, useFlats: false },
  { id: 'Ab', label: 'A♭', semitoneOffset: -4, useFlats: true },
  { id: 'A', label: 'A', semitoneOffset: -3, useFlats: false },
  { id: 'Bb', label: 'B♭', semitoneOffset: -2, useFlats: true },
  { id: 'B', label: 'B', semitoneOffset: -1, useFlats: false },
  { id: 'C', label: 'C', semitoneOffset: 0, useFlats: false },
  { id: 'Db', label: 'D♭', semitoneOffset: 1, useFlats: true },
  { id: 'D', label: 'D', semitoneOffset: 2, useFlats: false },
  { id: 'Eb', label: 'E♭', semitoneOffset: 3, useFlats: true },
  { id: 'E', label: 'E', semitoneOffset: 4, useFlats: false },
  { id: 'F', label: 'F', semitoneOffset: 5, useFlats: true },
  { id: 'F#', label: 'F♯', semitoneOffset: 6, useFlats: false },
]

export const KALIMBA_SCALES: readonly KalimbaScaleDef[] = [
  {
    id: 'major',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    jianpuDegrees: ['1', '2', '3', '4', '5', '6', '7'],
    solfegeNames: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'],
    formula: 'W-W-H-W-W-W-H',
  },
  {
    id: 'natural-minor',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    jianpuDegrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
    solfegeNames: ['Do', 'Re', 'Me', 'Fa', 'Sol', 'Le', 'Te'],
    formula: 'W-H-W-W-H-W-W',
  },
  {
    id: 'dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    jianpuDegrees: ['1', '2', '♭3', '4', '5', '6', '♭7'],
    solfegeNames: ['Do', 'Re', 'Me', 'Fa', 'Sol', 'La', 'Te'],
    formula: 'W-H-W-W-W-H-W',
  },
  {
    id: 'lydian',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    jianpuDegrees: ['1', '2', '3', '♯4', '5', '6', '7'],
    solfegeNames: ['Do', 'Re', 'Mi', 'Fi', 'Sol', 'La', 'Si'],
    formula: 'W-W-W-H-W-W-H',
  },
  {
    id: 'mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    jianpuDegrees: ['1', '2', '3', '4', '5', '6', '♭7'],
    solfegeNames: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Te'],
    formula: 'W-W-H-W-W-H-W',
  },
  {
    id: 'phrygian',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    jianpuDegrees: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'],
    solfegeNames: ['Do', 'Ra', 'Me', 'Fa', 'Sol', 'Le', 'Te'],
    formula: 'H-W-W-W-H-W-W',
  },
  {
    id: 'pentatonic-major',
    intervals: [0, 2, 4, 7, 9],
    jianpuDegrees: ['1', '2', '3', '5', '6'],
    solfegeNames: ['Do', 'Re', 'Mi', 'Sol', 'La'],
    formula: 'W-W-m3-W-m3',
  },
]

export const KALIMBA_TONES: readonly KalimbaToneId[] = ['classic', 'crystal', 'warm', 'musicbox']

export const KALIMBA_MELODIES: readonly KalimbaMelody[] = [
  {
    id: 'c-major-scale',
    defaultBpm: 96,
    notes: [
      { stepIndex: 0, beats: 1 },
      { stepIndex: 1, beats: 1 },
      { stepIndex: 2, beats: 1 },
      { stepIndex: 3, beats: 1 },
      { stepIndex: 4, beats: 1 },
      { stepIndex: 5, beats: 1 },
      { stepIndex: 6, beats: 1 },
      { stepIndex: 7, beats: 2 },
      { stepIndex: 7, beats: 1 },
      { stepIndex: 6, beats: 1 },
      { stepIndex: 5, beats: 1 },
      { stepIndex: 4, beats: 1 },
      { stepIndex: 3, beats: 1 },
      { stepIndex: 2, beats: 1 },
      { stepIndex: 1, beats: 1 },
      { stepIndex: 0, beats: 2 },
    ],
  },
  {
    id: 'twinkle',
    defaultBpm: 96,
    notes: [
      { stepIndex: 0, beats: 1 }, { stepIndex: 0, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 4, beats: 1 },
      { stepIndex: 5, beats: 1 }, { stepIndex: 5, beats: 1 }, { stepIndex: 4, beats: 2 },
      { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 },
      { stepIndex: 1, beats: 1 }, { stepIndex: 1, beats: 1 }, { stepIndex: 0, beats: 2 },
      { stepIndex: 4, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 1, beats: 2 },
      { stepIndex: 4, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 1, beats: 2 },
      { stepIndex: 0, beats: 1 }, { stepIndex: 0, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 4, beats: 1 },
      { stepIndex: 5, beats: 1 }, { stepIndex: 5, beats: 1 }, { stepIndex: 4, beats: 2 },
      { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 },
      { stepIndex: 1, beats: 1 }, { stepIndex: 1, beats: 1 }, { stepIndex: 0, beats: 2 },
    ],
  },
  {
    id: 'ode-to-joy',
    defaultBpm: 108,
    notes: [
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 4, beats: 1 },
      { stepIndex: 4, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 1, beats: 1 },
      { stepIndex: 0, beats: 1 }, { stepIndex: 0, beats: 1 }, { stepIndex: 1, beats: 1 }, { stepIndex: 2, beats: 1 },
      { stepIndex: 2, beats: 1.5 }, { stepIndex: 1, beats: 0.5 }, { stepIndex: 1, beats: 2 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 4, beats: 1 },
      { stepIndex: 4, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 1, beats: 1 },
      { stepIndex: 0, beats: 1 }, { stepIndex: 0, beats: 1 }, { stepIndex: 1, beats: 1 }, { stepIndex: 2, beats: 1 },
      { stepIndex: 1, beats: 1.5 }, { stepIndex: 0, beats: 0.5 }, { stepIndex: 0, beats: 2 },
    ],
  },
  {
    id: 'frere-jacques',
    defaultBpm: 104,
    notes: [
      // Shifted up 1 octave (starting on step 7 = C5) so the low "5" (G4 = step 4) fits on 17-key kalimba
      { stepIndex: 7, beats: 1 }, { stepIndex: 8, beats: 1 }, { stepIndex: 9, beats: 1 }, { stepIndex: 7, beats: 1 },
      { stepIndex: 7, beats: 1 }, { stepIndex: 8, beats: 1 }, { stepIndex: 9, beats: 1 }, { stepIndex: 7, beats: 1 },
      { stepIndex: 9, beats: 1 }, { stepIndex: 10, beats: 1 }, { stepIndex: 11, beats: 2 },
      { stepIndex: 9, beats: 1 }, { stepIndex: 10, beats: 1 }, { stepIndex: 11, beats: 2 },
      { stepIndex: 11, beats: 0.5 }, { stepIndex: 12, beats: 0.5 }, { stepIndex: 11, beats: 0.5 }, { stepIndex: 10, beats: 0.5 },
      { stepIndex: 9, beats: 1 }, { stepIndex: 7, beats: 1 },
      { stepIndex: 11, beats: 0.5 }, { stepIndex: 12, beats: 0.5 }, { stepIndex: 11, beats: 0.5 }, { stepIndex: 10, beats: 0.5 },
      { stepIndex: 9, beats: 1 }, { stepIndex: 7, beats: 1 },
      { stepIndex: 7, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 7, beats: 2 },
      { stepIndex: 7, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 7, beats: 2 },
    ],
  },
  {
    id: 'jingle-bells',
    defaultBpm: 116,
    notes: [
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 2 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 2 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 0, beats: 1.5 }, { stepIndex: 1, beats: 0.5 },
      { stepIndex: 2, beats: 4 },
      { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1.5 }, { stepIndex: 3, beats: 0.5 },
      { stepIndex: 3, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 0.5 }, { stepIndex: 2, beats: 0.5 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 1, beats: 1 }, { stepIndex: 1, beats: 1 }, { stepIndex: 2, beats: 1 },
      { stepIndex: 1, beats: 2 }, { stepIndex: 4, beats: 2 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 2 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 2 },
      { stepIndex: 2, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 0, beats: 1.5 }, { stepIndex: 1, beats: 0.5 },
      { stepIndex: 2, beats: 4 },
      { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 3, beats: 1.5 }, { stepIndex: 3, beats: 0.5 },
      { stepIndex: 3, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 1 }, { stepIndex: 2, beats: 0.5 }, { stepIndex: 2, beats: 0.5 },
      { stepIndex: 4, beats: 1 }, { stepIndex: 4, beats: 1 }, { stepIndex: 3, beats: 1 }, { stepIndex: 1, beats: 1 },
      { stepIndex: 0, beats: 4 },
    ],
  },
]

const STEP_TO_TINE_INDEX: Map<number, number> = new Map(
  KALIMBA_TINE_STEPS.map((step, tineIndex) => [step, tineIndex]),
)

export function isValidTineIndex(tineIndex: unknown): tineIndex is number {
  return (
    typeof tineIndex === 'number' &&
    Number.isInteger(tineIndex) &&
    tineIndex >= MIN_TINE_INDEX &&
    tineIndex <= MAX_TINE_INDEX
  )
}

export function isValidStepIndex(stepIndex: unknown): stepIndex is number {
  return (
    typeof stepIndex === 'number' &&
    Number.isInteger(stepIndex) &&
    stepIndex >= 0 &&
    stepIndex < TINE_COUNT
  )
}

export function clampVolume(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_VOLUME
  return Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, value))
}

export function clampBpm(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_BPM
  return Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, value)))
}

export function clampA4Hz(value: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_A4_HZ
  return Math.min(MAX_A4_HZ, Math.max(MIN_A4_HZ, value))
}

export function getKeyDef(keyId: unknown): KalimbaKeyDef | null {
  if (typeof keyId !== 'string') return null
  return KALIMBA_KEYS.find((k) => k.id === keyId) ?? null
}

export function getScaleDef(scaleId: unknown): KalimbaScaleDef | null {
  if (typeof scaleId !== 'string') return null
  return KALIMBA_SCALES.find((s) => s.id === scaleId) ?? null
}

export function getMelodyById(melodyId: unknown): KalimbaMelody | null {
  if (typeof melodyId !== 'string') return null
  return KALIMBA_MELODIES.find((m) => m.id === melodyId) ?? null
}

export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi) || midi < 0 || midi > 127) {
    return null
  }
  const refHz = clampA4Hz(a4Hz)
  return refHz * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function frequencyToMidi(frequency: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (typeof frequency !== 'number' || !Number.isFinite(frequency) || frequency <= 0) {
    return null
  }
  const refHz = clampA4Hz(a4Hz)
  const midi = A4_MIDI + 12 * Math.log2(frequency / refHz)
  if (!Number.isFinite(midi)) return null
  return midi
}

export function formatFrequency(freq: number): string {
  if (typeof freq !== 'number' || !Number.isFinite(freq) || freq <= 0) return '—'
  return `${freq.toFixed(freq >= 1000 ? 1 : 2)} Hz`
}

export function midiToNoteName(midi: number, useFlats: boolean = false): string | null {
  if (typeof midi !== 'number' || !Number.isInteger(midi) || midi < 0 || midi > 127) {
    return null
  }
  const table = useFlats ? FLAT_PITCH_CLASSES : SHARP_PITCH_CLASSES
  const pitchClass = table[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${pitchClass}${octave}`
}

export function noteNameToMidi(noteName: unknown): number | null {
  if (typeof noteName !== 'string') return null
  const trimmed = noteName.trim().replace(/♯/g, '#').replace(/♭/g, 'b')
  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(trimmed)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const accidental = match[2]
  const octave = Number.parseInt(match[3], 10)
  const semitone = NOTE_TO_SEMITONE[`${letter}${accidental}`]
  if (semitone === undefined || !Number.isInteger(octave)) return null
  const midi = (octave + 1) * 12 + semitone
  if (midi < 0 || midi > 127) return null
  return midi
}

export function getTineIndexForStep(stepIndex: number): number | null {
  if (!isValidStepIndex(stepIndex)) return null
  return STEP_TO_TINE_INDEX.get(stepIndex) ?? null
}

export function getStepForTineIndex(tineIndex: number): number | null {
  if (!isValidTineIndex(tineIndex)) return null
  return KALIMBA_TINE_STEPS[tineIndex]
}

export function buildKalimbaLayout(
  keyId: KalimbaKeyId = 'C',
  scaleId: KalimbaScaleId = 'major',
  a4Hz: number = DEFAULT_A4_HZ,
): KalimbaTine[] {
  const keyDef = getKeyDef(keyId)
  const scaleDef = getScaleDef(scaleId)
  if (!keyDef || !scaleDef) return []

  const refHz = clampA4Hz(a4Hz)
  const rootMidi = 60 + keyDef.semitoneOffset // C4 = 60 baseline
  const scaleLen = scaleDef.intervals.length
  const pitchTable = keyDef.useFlats ? FLAT_PITCH_CLASSES : SHARP_PITCH_CLASSES

  return KALIMBA_TINE_STEPS.map((stepIndex, tineIndex) => {
    const offsetFromCenter = tineIndex - CENTER_TINE_INDEX
    const absOffset = Math.abs(offsetFromCenter)
    const octaveShift = Math.floor(stepIndex / scaleLen)
    const degreeInOctave = stepIndex % scaleLen
    const midi = rootMidi + octaveShift * 12 + scaleDef.intervals[degreeInOctave]
    const frequency = refHz * Math.pow(2, (midi - A4_MIDI) / 12)
    const pitchClass = pitchTable[((midi % 12) + 12) % 12]
    const octave = Math.floor(midi / 12) - 1
    const noteName = `${pitchClass}${octave}`
    const jianpuDigit = scaleDef.jianpuDegrees[degreeInOctave]
    const jianpuDots = octaveShift
    const jianpuText = `${jianpuDigit}${"'".repeat(jianpuDots)}`
    const solfege = scaleDef.solfegeNames[degreeInOctave]
    // Mark symmetrical guide tines (2, 5, 8 tines from center: F4/E5/D6 and G4/F5/E6 in C major)
    const isMarked = absOffset > 0 && absOffset % 3 === 2
    // Longest tine at center (1.0), shortest at far edges (0.48)
    const lengthFactor = Number((1 - (absOffset / CENTER_TINE_INDEX) * 0.52).toFixed(4))
    const binding = KALIMBA_KEY_BINDINGS[tineIndex]

    return {
      tineIndex,
      offsetFromCenter,
      stepIndex,
      degreeInOctave,
      octaveShift,
      isMarked,
      lengthFactor,
      midi,
      frequency,
      noteName,
      pitchClass,
      octave,
      jianpuDigit,
      jianpuDots,
      jianpuText,
      solfege,
      keyLabel: binding.label,
      keyCode: binding.code,
    }
  })
}

export function getTineNote(
  tineIndex: number,
  keyId: KalimbaKeyId = 'C',
  scaleId: KalimbaScaleId = 'major',
  a4Hz: number = DEFAULT_A4_HZ,
): KalimbaTine | null {
  if (!isValidTineIndex(tineIndex)) return null
  const layout = buildKalimbaLayout(keyId, scaleId, a4Hz)
  return layout[tineIndex] ?? null
}

export function buildKeyboardBindingMap(): Record<string, number> {
  const map: Record<string, number> = {}
  KALIMBA_KEY_BINDINGS.forEach((binding, tineIndex) => {
    map[binding.code] = tineIndex
  })
  return map
}

/**
 * Generates an ascending list of scale notes across one octave (root .. octave).
 */
export function getScaleNotes(
  keyId: KalimbaKeyId = 'C',
  scaleId: KalimbaScaleId = 'major',
): string[] {
  const keyDef = getKeyDef(keyId)
  const scaleDef = getScaleDef(scaleId)
  if (!keyDef || !scaleDef) return []
  const rootMidi = 60 + keyDef.semitoneOffset
  const table = keyDef.useFlats ? FLAT_PITCH_CLASSES : SHARP_PITCH_CLASSES
  return scaleDef.intervals.map((semitones) => {
    const midi = rootMidi + semitones
    return table[((midi % 12) + 12) % 12]
  })
}

export function transposeKey(keyId: KalimbaKeyId, deltaSemitones: number): KalimbaKeyId {
  if (typeof deltaSemitones !== 'number' || !Number.isFinite(deltaSemitones)) return keyId
  const idx = KALIMBA_KEYS.findIndex((k) => k.id === keyId)
  if (idx === -1) return keyId
  const len = KALIMBA_KEYS.length
  const nextIdx = (((idx + Math.round(deltaSemitones)) % len) + len) % len
  return KALIMBA_KEYS[nextIdx].id
}

export function checkMelodyStep(
  melodyId: unknown,
  stepIndex: number,
  playedTineIndex: number,
): MelodyStepCheckResult {
  const melody = getMelodyById(melodyId)
  if (
    !melody ||
    typeof stepIndex !== 'number' ||
    !Number.isInteger(stepIndex) ||
    stepIndex < 0 ||
    stepIndex >= melody.notes.length ||
    !isValidTineIndex(playedTineIndex)
  ) {
    return {
      valid: false,
      matched: false,
      expectedTineIndex: null,
      expectedStepIndex: null,
      nextStepIndex: 0,
      completed: false,
    }
  }

  const expectedNote = melody.notes[stepIndex]
  const expectedTineIndex = getTineIndexForStep(expectedNote.stepIndex)
  if (expectedTineIndex === null) {
    return {
      valid: false,
      matched: false,
      expectedTineIndex: null,
      expectedStepIndex: null,
      nextStepIndex: stepIndex,
      completed: false,
    }
  }

  const matched = playedTineIndex === expectedTineIndex
  if (!matched) {
    return {
      valid: true,
      matched: false,
      expectedTineIndex,
      expectedStepIndex: expectedNote.stepIndex,
      nextStepIndex: stepIndex,
      completed: false,
    }
  }

  const next = stepIndex + 1
  const completed = next >= melody.notes.length
  return {
    valid: true,
    matched: true,
    expectedTineIndex,
    expectedStepIndex: expectedNote.stepIndex,
    nextStepIndex: completed ? 0 : next,
    completed,
  }
}

export function getMelodyDurationSeconds(melodyId: unknown, bpm: number = DEFAULT_BPM): number {
  const melody = getMelodyById(melodyId)
  if (!melody) return 0
  const safeBpm = clampBpm(bpm)
  const totalBeats = melody.notes.reduce((sum, n) => sum + n.beats, 0)
  return (totalBeats * 60) / safeBpm
}
