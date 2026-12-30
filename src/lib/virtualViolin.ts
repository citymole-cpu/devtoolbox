// Pure frontend core logic for Virtual Violin (4-string standard violin).
// Standard tuning: G3–D4–A4–E5 (string 4 lowest -> string 1 highest).
// Zero external dependencies, zero network requests, zero persistence.

export const VIOLIN_STRING_COUNT = 4
export const MIN_STRING_NUMBER = 1
export const MAX_STRING_NUMBER = 4
export const MIN_STRING_INDEX = 0
export const MAX_STRING_INDEX = VIOLIN_STRING_COUNT - 1

export const MIN_STOP = 0
export const MAX_STOP = 12
export const DEFAULT_STOP_COUNT = 12

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 415
export const MAX_A4_HZ = 466
export const A4_PRESETS = [440, 442] as const

export const MIN_VOLUME = 0
export const MAX_VOLUME = 1
export const DEFAULT_VOLUME = 0.72

export const MIN_BPM = 48
export const MAX_BPM = 180
export const DEFAULT_BPM = 96

export const MIN_VIBRATO_RATE_HZ = 3.0
export const MAX_VIBRATO_RATE_HZ = 8.0
export const DEFAULT_VIBRATO_RATE_HZ = 5.5

export const MIN_VIBRATO_DEPTH_CENTS = 0
export const MAX_VIBRATO_DEPTH_CENTS = 35
export const DEFAULT_VIBRATO_DEPTH_CENTS = 16

export type AccidentalMode = 'sharp' | 'flat'
export type ViolinLabelMode = 'note' | 'pitchClass' | 'solfege' | 'finger' | 'none'
export type ViolinToneId = 'arco-warm' | 'arco-bright' | 'pizzicato'
export type ViolinMelodyId = 'twinkle' | 'ode-to-joy' | 'mary-lamb' | 'frere-jacques'

export interface ViolinStringDef {
  /** Internal index: 0 = 4th string (lowest G3), 3 = 1st string (highest E5) */
  index: number
  /** Standard violin string numbering: 4 (G3) down to 1 (E5) */
  stringNumber: number
  midi: number
  noteName: string
  pitchClass: string
  octave: number
  baseFreqHz: number
  gaugePx: number
  keyHint: string
  keyCode: string
}

export interface ViolinPositionCell {
  stringIndex: number
  stringNumber: number
  /** Semitones above open string (0 = open, 1..12 = stopped fingerboard positions) */
  stop: number
  midi: number
  noteName: string
  pitchClass: string
  solfege: string
  octave: number
  frequencyHz: number
  isOpen: boolean
  /** Classic 1st-position finger tape guide semitones (2, 4, 5, 7) and octave (12) */
  isTapeGuide: boolean
  isOctaveGuide: boolean
  /** Suggested left-hand finger in 1st position (0=open, 1–4=fingers, null=higher position) */
  fingerHint: number | null
  /** Violin position label ('open' | '1st' | '3rd+' | '5th+') */
  positionZone: 'open' | '1st' | '3rd+' | '5th+'
}

export interface ViolinToneConfig {
  id: ViolinToneId
  isBowed: boolean
  oscType: OscillatorType
  chorusOscType: OscillatorType
  chorusDetuneCents: number
  chorusGainRatio: number
  overtoneGainRatio: number
  filterCutoffHz: number
  filterPeakHz: number
  filterQ: number
  bodyResonanceHz: number
  bodyResonanceGainDb: number
  attackSec: number
  decaySec: number
  sustainLevel: number
  releaseSec: number
  defaultHoldSec: number
  masterGain: number
}

export interface ViolinMelodyStepSpec {
  /** Standard violin string number (4=G3 .. 1=E5) */
  stringNumber: number
  /** Semitones above open string (0..12) */
  stop: number
  /** Duration in quarter-note beats */
  beats: number
}

export interface ViolinMelodyDef {
  id: ViolinMelodyId
  keySignature: string
  recommendedBpm: number
  steps: readonly ViolinMelodyStepSpec[]
}

export interface ViolinMelodyNote extends ViolinPositionCell {
  stepIndex: number
  beats: number
  startBeat: number
}

export interface ViolinKeyMapping {
  code: string
  label: string
  stringNumber: number
  stop: number
}

/** Standard violin open-string MIDI numbers ordered 4th (G3) -> 1st (E5). */
export const VIOLIN_OPEN_MIDIS: readonly [number, number, number, number] = [55, 62, 69, 76]

const STRING_GAUGES_PX = [3.4, 2.7, 2.1, 1.5] as const
const STRING_KEY_HINTS = ['1', '2', '3', '4'] as const
const STRING_KEY_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4'] as const

const TAPE_GUIDE_STOPS = new Set([2, 4, 5, 7])
const OCTAVE_GUIDE_STOPS = new Set([12])

const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const
const SOLFEGE_SHARP = ['Do', 'Di', 'Re', 'Ri', 'Mi', 'Fa', 'Fi', 'Sol', 'Si', 'La', 'Li', 'Ti'] as const
const SOLFEGE_FLAT = ['Do', 'Ra', 'Re', 'Me', 'Mi', 'Fa', 'Se', 'Sol', 'Le', 'La', 'Te', 'Ti'] as const

const PITCH_CLASS_MAP: Readonly<Record<string, number>> = {
  C: 0,
  'C#': 1,
  DB: 1,
  D: 2,
  'D#': 3,
  EB: 3,
  E: 4,
  FB: 4,
  'E#': 5,
  F: 5,
  'F#': 6,
  GB: 6,
  G: 7,
  'G#': 8,
  AB: 8,
  A: 9,
  'A#': 10,
  BB: 10,
  B: 11,
  CB: 11,
  'B#': 0,
}

export const VIOLIN_TONES: Readonly<Record<ViolinToneId, ViolinToneConfig>> = {
  'arco-warm': {
    id: 'arco-warm',
    isBowed: true,
    oscType: 'sawtooth',
    chorusOscType: 'sawtooth',
    chorusDetuneCents: 4,
    chorusGainRatio: 0.35,
    overtoneGainRatio: 0.14,
    filterCutoffHz: 2300,
    filterPeakHz: 2600,
    filterQ: 0.9,
    bodyResonanceHz: 460,
    bodyResonanceGainDb: 3.5,
    attackSec: 0.095,
    decaySec: 0.14,
    sustainLevel: 0.78,
    releaseSec: 0.28,
    defaultHoldSec: 0.65,
    masterGain: 0.62,
  },
  'arco-bright': {
    id: 'arco-bright',
    isBowed: true,
    oscType: 'sawtooth',
    chorusOscType: 'sawtooth',
    chorusDetuneCents: 6,
    chorusGainRatio: 0.42,
    overtoneGainRatio: 0.2,
    filterCutoffHz: 3600,
    filterPeakHz: 4100,
    filterQ: 1.25,
    bodyResonanceHz: 1150,
    bodyResonanceGainDb: 3.0,
    attackSec: 0.065,
    decaySec: 0.12,
    sustainLevel: 0.8,
    releaseSec: 0.22,
    defaultHoldSec: 0.58,
    masterGain: 0.54,
  },
  pizzicato: {
    id: 'pizzicato',
    isBowed: false,
    oscType: 'sawtooth',
    chorusOscType: 'triangle',
    chorusDetuneCents: 2,
    chorusGainRatio: 0.5,
    overtoneGainRatio: 0.18,
    filterCutoffHz: 680,
    filterPeakHz: 3100,
    filterQ: 1.5,
    bodyResonanceHz: 520,
    bodyResonanceGainDb: 2.5,
    attackSec: 0.004,
    decaySec: 0.42,
    sustainLevel: 0.02,
    releaseSec: 0.24,
    defaultHoldSec: 0.48,
    masterGain: 0.78,
  },
}

/** Public-domain violin practice melodies (no copyrighted works). */
export const VIOLIN_MELODIES: readonly ViolinMelodyDef[] = [
  {
    id: 'twinkle',
    keySignature: 'A Major',
    recommendedBpm: 92,
    steps: [
      // Twinkle, twinkle, little star
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 1, stop: 2, beats: 1 }, // F#5
      { stringNumber: 1, stop: 2, beats: 1 }, // F#5
      { stringNumber: 1, stop: 0, beats: 2 }, // E5
      // How I wonder what you are
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 2, beats: 1 }, // B4
      { stringNumber: 2, stop: 2, beats: 1 }, // B4
      { stringNumber: 2, stop: 0, beats: 2 }, // A4
      // Up above the world so high
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 2, beats: 2 }, // B4
      // Like a diamond in the sky
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 2, beats: 2 }, // B4
      // Twinkle, twinkle, little star
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 1, stop: 0, beats: 1 }, // E5
      { stringNumber: 1, stop: 2, beats: 1 }, // F#5
      { stringNumber: 1, stop: 2, beats: 1 }, // F#5
      { stringNumber: 1, stop: 0, beats: 2 }, // E5
      // How I wonder what you are
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 5, beats: 1 }, // D5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 4, beats: 1 }, // C#5
      { stringNumber: 2, stop: 2, beats: 1 }, // B4
      { stringNumber: 2, stop: 2, beats: 1 }, // B4
      { stringNumber: 2, stop: 0, beats: 2 }, // A4
    ],
  },
  {
    id: 'ode-to-joy',
    keySignature: 'D Major',
    recommendedBpm: 108,
    steps: [
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 5, beats: 1 }, // G4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 3, stop: 5, beats: 1 }, // G4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1.5 }, // F#4
      { stringNumber: 3, stop: 2, beats: 0.5 }, // E4
      { stringNumber: 3, stop: 2, beats: 2 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 5, beats: 1 }, // G4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 3, stop: 5, beats: 1 }, // G4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1.5 }, // E4
      { stringNumber: 3, stop: 0, beats: 0.5 }, // D4
      { stringNumber: 3, stop: 0, beats: 2 }, // D4
    ],
  },
  {
    id: 'mary-lamb',
    keySignature: 'D Major',
    recommendedBpm: 100,
    steps: [
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 2 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 2, beats: 2 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 2, stop: 0, beats: 1 }, // A4
      { stringNumber: 2, stop: 0, beats: 2 }, // A4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 0, beats: 3 }, // D4
    ],
  },
  {
    id: 'frere-jacques',
    keySignature: 'D Major',
    recommendedBpm: 104,
    steps: [
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 2, beats: 1 }, // E4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 5, beats: 1 }, // G4
      { stringNumber: 2, stop: 0, beats: 2 }, // A4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 5, beats: 1 }, // G4
      { stringNumber: 2, stop: 0, beats: 2 }, // A4
      { stringNumber: 2, stop: 0, beats: 0.5 }, // A4
      { stringNumber: 2, stop: 2, beats: 0.5 }, // B4
      { stringNumber: 2, stop: 0, beats: 0.5 }, // A4
      { stringNumber: 3, stop: 5, beats: 0.5 }, // G4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 2, stop: 0, beats: 0.5 }, // A4
      { stringNumber: 2, stop: 2, beats: 0.5 }, // B4
      { stringNumber: 2, stop: 0, beats: 0.5 }, // A4
      { stringNumber: 3, stop: 5, beats: 0.5 }, // G4
      { stringNumber: 3, stop: 4, beats: 1 }, // F#4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 4, stop: 2, beats: 1 }, // A3
      { stringNumber: 3, stop: 0, beats: 2 }, // D4
      { stringNumber: 3, stop: 0, beats: 1 }, // D4
      { stringNumber: 4, stop: 2, beats: 1 }, // A3
      { stringNumber: 3, stop: 0, beats: 2 }, // D4
    ],
  },
]

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOLUME
  return Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, value))
}

export function clampA4Hz(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_A4_HZ
  return Math.max(MIN_A4_HZ, Math.min(MAX_A4_HZ, value))
}

export function clampBpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BPM
  return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(value)))
}

export function clampVibratoRateHz(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VIBRATO_RATE_HZ
  return Math.max(MIN_VIBRATO_RATE_HZ, Math.min(MAX_VIBRATO_RATE_HZ, value))
}

export function clampVibratoDepthCents(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VIBRATO_DEPTH_CENTS
  return Math.max(MIN_VIBRATO_DEPTH_CENTS, Math.min(MAX_VIBRATO_DEPTH_CENTS, value))
}

export function isValidStringIndex(stringIndex: number): boolean {
  return Number.isInteger(stringIndex) && stringIndex >= MIN_STRING_INDEX && stringIndex <= MAX_STRING_INDEX
}

export function isValidStringNumber(stringNumber: number): boolean {
  return Number.isInteger(stringNumber) && stringNumber >= MIN_STRING_NUMBER && stringNumber <= MAX_STRING_NUMBER
}

export function isValidStop(stop: number): boolean {
  return Number.isInteger(stop) && stop >= MIN_STOP && stop <= MAX_STOP
}

/** Convert violin string number (4=lowest G3 .. 1=highest E5) to internal index (0..3). */
export function stringNumberToIndex(stringNumber: number): number | null {
  if (!isValidStringNumber(stringNumber)) return null
  return VIOLIN_STRING_COUNT - stringNumber
}

/** Convert internal index (0=lowest G3 .. 3=highest E5) to violin string number (4..1). */
export function stringIndexToNumber(stringIndex: number): number | null {
  if (!isValidStringIndex(stringIndex)) return null
  return VIOLIN_STRING_COUNT - stringIndex
}

export function getFirstPositionFinger(stop: number): number | null {
  if (!isValidStop(stop)) return null
  if (stop === 0) return 0
  if (stop === 1 || stop === 2) return 1
  if (stop === 3 || stop === 4) return 2
  if (stop === 5 || stop === 6) return 3
  if (stop === 7) return 4
  return null
}

export function getPositionZone(stop: number): 'open' | '1st' | '3rd+' | '5th+' | null {
  if (!isValidStop(stop)) return null
  if (stop === 0) return 'open'
  if (stop <= 7) return '1st'
  if (stop <= 10) return '3rd+'
  return '5th+'
}

export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(midi) || midi < 0 || midi > 127) return null
  const ref = clampA4Hz(a4Hz)
  return ref * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function midiToPitchClass(midi: number, accidental: AccidentalMode = 'sharp'): string | null {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) return null
  const pc = ((midi % 12) + 12) % 12
  return accidental === 'flat' ? NOTE_NAMES_FLAT[pc] : NOTE_NAMES_SHARP[pc]
}

export function midiToNoteName(midi: number, accidental: AccidentalMode = 'sharp'): string | null {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) return null
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const name = accidental === 'flat' ? NOTE_NAMES_FLAT[pc] : NOTE_NAMES_SHARP[pc]
  return `${name}${octave}`
}

export function midiToSolfege(midi: number, accidental: AccidentalMode = 'sharp'): string | null {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) return null
  const pc = ((midi % 12) + 12) % 12
  return accidental === 'flat' ? SOLFEGE_FLAT[pc] : SOLFEGE_SHARP[pc]
}

export function formatNoteDisplay(note: string): string {
  return note.replace(/#/g, '♯').replace(/b(?=\d|$)/g, '♭')
}

export function formatFrequency(freqHz: number | null | undefined): string {
  if (typeof freqHz !== 'number' || !Number.isFinite(freqHz) || freqHz <= 0) return '--'
  return freqHz >= 1000 ? `${freqHz.toFixed(1)} Hz` : `${freqHz.toFixed(2)} Hz`
}

/**
 * Parse a scientific note name (e.g. "G3", "D4", "A4", "E5", "C5", "F#4", "Bb4") to MIDI.
 * Returns null for invalid input or out-of-range MIDI (0–127).
 */
export function noteNameToMidi(input: string): number | null {
  if (typeof input !== 'string') return null
  const normalized = input.trim().replace(/♯/g, '#').replace(/♭/g, 'b')
  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(normalized)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const acc = match[2].toUpperCase()
  const octave = Number(match[3])
  const pc = PITCH_CLASS_MAP[`${letter}${acc}`]
  if (pc === undefined || !Number.isInteger(octave)) return null
  const midi = (octave + 1) * 12 + pc
  if (midi < 0 || midi > 127) return null
  return midi
}

/** Parse a pitch class without octave (e.g. "C", "F#", "Gb", "e♭") to 0–11. */
export function parsePitchClass(input: string): number | null {
  if (typeof input !== 'string') return null
  const normalized = input.trim().replace(/♯/g, '#').replace(/♭/g, 'b')
  const match = /^([A-Ga-g])([#b]?)$/.exec(normalized)
  if (!match) return null
  const key = `${match[1].toUpperCase()}${match[2].toUpperCase()}`
  const pc = PITCH_CLASS_MAP[key]
  return pc === undefined ? null : pc
}

export function getViolinOpenStrings(
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): ViolinStringDef[] {
  return VIOLIN_OPEN_MIDIS.map((midi, index) => {
    const stringNumber = VIOLIN_STRING_COUNT - index
    return {
      index,
      stringNumber,
      midi,
      noteName: midiToNoteName(midi, accidental) ?? 'G3',
      pitchClass: midiToPitchClass(midi, accidental) ?? 'G',
      octave: Math.floor(midi / 12) - 1,
      baseFreqHz: midiToFrequency(midi, a4Hz) ?? 196,
      gaugePx: STRING_GAUGES_PX[index],
      keyHint: STRING_KEY_HINTS[index],
      keyCode: STRING_KEY_CODES[index],
    }
  })
}

export function getViolinPositionMidi(stringNumber: number, stop: number): number | null {
  const stringIndex = stringNumberToIndex(stringNumber)
  if (stringIndex === null || !isValidStop(stop)) return null
  return VIOLIN_OPEN_MIDIS[stringIndex] + stop
}

export function getViolinPositionFrequency(
  stringNumber: number,
  stop: number,
  a4Hz: number = DEFAULT_A4_HZ
): number | null {
  const midi = getViolinPositionMidi(stringNumber, stop)
  if (midi === null) return null
  return midiToFrequency(midi, a4Hz)
}

export function getViolinPositionInfo(
  stringNumber: number,
  stop: number,
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): ViolinPositionCell | null {
  const stringIndex = stringNumberToIndex(stringNumber)
  if (stringIndex === null || !isValidStop(stop)) return null
  const midi = VIOLIN_OPEN_MIDIS[stringIndex] + stop
  const frequencyHz = midiToFrequency(midi, a4Hz)
  const noteName = midiToNoteName(midi, accidental)
  const pitchClass = midiToPitchClass(midi, accidental)
  const solfege = midiToSolfege(midi, accidental)
  const positionZone = getPositionZone(stop)
  if (frequencyHz === null || !noteName || !pitchClass || !solfege || !positionZone) return null
  return {
    stringIndex,
    stringNumber,
    stop,
    midi,
    noteName,
    pitchClass,
    solfege,
    octave: Math.floor(midi / 12) - 1,
    frequencyHz,
    isOpen: stop === 0,
    isTapeGuide: TAPE_GUIDE_STOPS.has(stop),
    isOctaveGuide: OCTAVE_GUIDE_STOPS.has(stop),
    fingerHint: getFirstPositionFinger(stop),
    positionZone,
  }
}

/** Build 4 x (stopCount + 1) matrix ordered by stringIndex 0..3 (4th G3 .. 1st E5). */
export function buildViolinFingerboard(
  stopCount: number = DEFAULT_STOP_COUNT,
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): ViolinPositionCell[][] {
  const safeStops = Number.isInteger(stopCount) ? Math.max(7, Math.min(MAX_STOP, stopCount)) : DEFAULT_STOP_COUNT
  const rows: ViolinPositionCell[][] = []
  for (let stringIndex = 0; stringIndex < VIOLIN_STRING_COUNT; stringIndex += 1) {
    const stringNumber = VIOLIN_STRING_COUNT - stringIndex
    const row: ViolinPositionCell[] = []
    for (let stop = 0; stop <= safeStops; stop += 1) {
      const cell = getViolinPositionInfo(stringNumber, stop, accidental, a4Hz)
      if (cell) row.push(cell)
    }
    rows.push(row)
  }
  return rows
}

/**
 * Find all fingerboard positions matching a scientific note name (e.g. "C5", "A4", "F#4")
 * or a pitch class (e.g. "C", "A", "Bb"). Returns [] on invalid input.
 */
export function findViolinPositionsByNote(
  query: string,
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ,
  stopCount: number = MAX_STOP
): ViolinPositionCell[] {
  if (typeof query !== 'string' || !query.trim()) return []
  const targetMidi = noteNameToMidi(query)
  const targetPc = targetMidi === null ? parsePitchClass(query) : null
  if (targetMidi === null && targetPc === null) return []

  const safeStops = Number.isInteger(stopCount) ? Math.max(MIN_STOP, Math.min(MAX_STOP, stopCount)) : MAX_STOP
  const matches: ViolinPositionCell[] = []
  for (let stringNumber = MAX_STRING_NUMBER; stringNumber >= MIN_STRING_NUMBER; stringNumber -= 1) {
    for (let stop = MIN_STOP; stop <= safeStops; stop += 1) {
      const cell = getViolinPositionInfo(stringNumber, stop, accidental, a4Hz)
      if (!cell) continue
      const isMatch = targetMidi !== null ? cell.midi === targetMidi : cell.midi % 12 === targetPc
      if (isMatch) matches.push(cell)
    }
  }
  return matches
}

/** Resolve a public-domain melody definition into concrete fingerboard notes with timing. */
export function resolveViolinMelody(
  melodyId: ViolinMelodyId,
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): ViolinMelodyNote[] {
  const def = VIOLIN_MELODIES.find(m => m.id === melodyId)
  if (!def) return []
  const result: ViolinMelodyNote[] = []
  let startBeat = 0
  def.steps.forEach((step, idx) => {
    const info = getViolinPositionInfo(step.stringNumber, step.stop, accidental, a4Hz)
    if (!info || !Number.isFinite(step.beats) || step.beats <= 0) return
    result.push({
      ...info,
      stepIndex: idx,
      beats: step.beats,
      startBeat,
    })
    startBeat += step.beats
  })
  return result
}

/** Keyboard shortcuts mapped across all four strings for quick playing. */
export function buildViolinKeyboardMap(): ViolinKeyMapping[] {
  return [
    // G string (4th)
    { code: 'KeyZ', label: 'Z', stringNumber: 4, stop: 0 },
    { code: 'KeyX', label: 'X', stringNumber: 4, stop: 2 },
    { code: 'KeyC', label: 'C', stringNumber: 4, stop: 3 },
    { code: 'KeyV', label: 'V', stringNumber: 4, stop: 4 },
    { code: 'KeyB', label: 'B', stringNumber: 4, stop: 5 },
    { code: 'KeyN', label: 'N', stringNumber: 4, stop: 7 },
    // D string (3rd)
    { code: 'KeyA', label: 'A', stringNumber: 3, stop: 0 },
    { code: 'KeyS', label: 'S', stringNumber: 3, stop: 2 },
    { code: 'KeyD', label: 'D', stringNumber: 3, stop: 3 },
    { code: 'KeyF', label: 'F', stringNumber: 3, stop: 4 },
    { code: 'KeyG', label: 'G', stringNumber: 3, stop: 5 },
    { code: 'KeyH', label: 'H', stringNumber: 3, stop: 7 },
    // A string (2nd)
    { code: 'KeyQ', label: 'Q', stringNumber: 2, stop: 0 },
    { code: 'KeyW', label: 'W', stringNumber: 2, stop: 2 },
    { code: 'KeyE', label: 'E', stringNumber: 2, stop: 3 },
    { code: 'KeyR', label: 'R', stringNumber: 2, stop: 4 },
    { code: 'KeyT', label: 'T', stringNumber: 2, stop: 5 },
    { code: 'KeyY', label: 'Y', stringNumber: 2, stop: 7 },
    // E string (1st)
    { code: 'KeyU', label: 'U', stringNumber: 1, stop: 0 },
    { code: 'KeyI', label: 'I', stringNumber: 1, stop: 2 },
    { code: 'KeyO', label: 'O', stringNumber: 1, stop: 3 },
    { code: 'KeyP', label: 'P', stringNumber: 1, stop: 4 },
    { code: 'BracketLeft', label: '[', stringNumber: 1, stop: 5 },
    { code: 'BracketRight', label: ']', stringNumber: 1, stop: 7 },
  ]
}
