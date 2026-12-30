// Pure frontend core logic for Virtual Bass (4-string electric bass).
// Standard tuning: E1–A1–D2–G2 (string 4 lowest -> string 1 highest).
// Zero external dependencies, zero network requests, zero persistence.

export const BASS_STRING_COUNT = 4
export const MIN_STRING_NUMBER = 1
export const MAX_STRING_NUMBER = 4
export const MIN_STRING_INDEX = 0
export const MAX_STRING_INDEX = BASS_STRING_COUNT - 1

export const MIN_FRET = 0
export const MAX_FRET = 15
export const DEFAULT_FRET_COUNT = 15

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 415
export const MAX_A4_HZ = 466

export const MIN_VOLUME = 0
export const MAX_VOLUME = 1
export const DEFAULT_VOLUME = 0.78

export const MIN_BPM = 50
export const MAX_BPM = 200
export const DEFAULT_BPM = 100

export type BassTuningId = 'standard' | 'drop-d' | 'half-step-down'
export type BassToneId = 'finger' | 'pick' | 'slap' | 'synth'
export type AccidentalMode = 'sharp' | 'flat'
export type BassLabelMode = 'note' | 'pitchClass' | 'solfege' | 'fret' | 'none'
export type BassPatternId =
  | 'root-pulse'
  | 'octave-jump'
  | 'root-fifth'
  | 'walking-line'
  | 'blues-12bar'
  | 'funk-syncopation'

export interface BassStringDef {
  /** Internal index: 0 = 4th string (lowest E1), 3 = 1st string (highest G2) */
  index: number
  /** Standard bass string numbering: 4 (E1) down to 1 (G2) */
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

export interface BassFretCell {
  stringIndex: number
  stringNumber: number
  fret: number
  midi: number
  noteName: string
  pitchClass: string
  solfege: string
  octave: number
  frequencyHz: number
  isOpen: boolean
  isMarkerFret: boolean
  isDoubleMarkerFret: boolean
}

export interface BassPositionMatch {
  stringIndex: number
  stringNumber: number
  fret: number
  midi: number
  noteName: string
  pitchClass: string
  solfege: string
  frequencyHz: number
}

export interface BassToneConfig {
  id: BassToneId
  oscType: OscillatorType
  subOscType: OscillatorType
  subGainRatio: number
  harmonicRatio: number
  harmonicGainRatio: number
  filterBaseHz: number
  filterPeakHz: number
  filterQ: number
  filterDecaySec: number
  attackSec: number
  decaySec: number
  sustainLevel: number
  releaseSec: number
  noteDurationSec: number
  masterGain: number
}

export interface BassPatternStep {
  /** Zero-based 8th-note grid step index */
  step: number
  /** Beat duration in quarter notes (e.g. 0.5 = eighth, 1 = quarter) */
  durationBeats: number
  stringNumber: number
  stringIndex: number
  fret: number
  midi: number
  noteName: string
  pitchClass: string
  frequencyHz: number
  accent: boolean
  /** Human-readable degree label such as R, 3, 5, b7, 8 */
  degree: string
}

export interface BassPatternDef {
  id: BassPatternId
  totalSteps: number
  stepsPerBeat: number
  recommendedBpm: number
}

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

const MARKER_FRETS = new Set([3, 5, 7, 9, 12, 15])
const DOUBLE_MARKER_FRETS = new Set([12])

export const BASS_TUNING_MIDIS: Readonly<Record<BassTuningId, readonly [number, number, number, number]>> = {
  // Ordered 4th string (lowest) -> 1st string (highest)
  standard: [28, 33, 38, 43], // E1, A1, D2, G2
  'drop-d': [26, 33, 38, 43], // D1, A1, D2, G2
  'half-step-down': [27, 32, 37, 42], // Eb1, Ab1, Db2, Gb2
}

const STRING_GAUGES_PX = [4.6, 3.6, 2.7, 2.0] as const
const STRING_KEY_HINTS = ['1', '2', '3', '4'] as const
const STRING_KEY_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4'] as const

export const BASS_TONES: Readonly<Record<BassToneId, BassToneConfig>> = {
  finger: {
    id: 'finger',
    oscType: 'triangle',
    subOscType: 'sine',
    subGainRatio: 0.75,
    harmonicRatio: 2,
    harmonicGainRatio: 0.22,
    filterBaseHz: 240,
    filterPeakHz: 950,
    filterQ: 1.1,
    filterDecaySec: 0.22,
    attackSec: 0.008,
    decaySec: 0.42,
    sustainLevel: 0.34,
    releaseSec: 0.35,
    noteDurationSec: 0.85,
    masterGain: 0.9,
  },
  pick: {
    id: 'pick',
    oscType: 'sawtooth',
    subOscType: 'triangle',
    subGainRatio: 0.6,
    harmonicRatio: 2,
    harmonicGainRatio: 0.16,
    filterBaseHz: 320,
    filterPeakHz: 2100,
    filterQ: 1.8,
    filterDecaySec: 0.16,
    attackSec: 0.003,
    decaySec: 0.32,
    sustainLevel: 0.28,
    releaseSec: 0.24,
    noteDurationSec: 0.7,
    masterGain: 0.72,
  },
  slap: {
    id: 'slap',
    oscType: 'sawtooth',
    subOscType: 'sine',
    subGainRatio: 0.8,
    harmonicRatio: 3,
    harmonicGainRatio: 0.28,
    filterBaseHz: 280,
    filterPeakHz: 3200,
    filterQ: 2.6,
    filterDecaySec: 0.09,
    attackSec: 0.002,
    decaySec: 0.2,
    sustainLevel: 0.18,
    releaseSec: 0.18,
    noteDurationSec: 0.48,
    masterGain: 0.72,
  },
  synth: {
    id: 'synth',
    oscType: 'sawtooth',
    subOscType: 'square',
    subGainRatio: 0.48,
    harmonicRatio: 0.5,
    harmonicGainRatio: 0.38,
    filterBaseHz: 180,
    filterPeakHz: 1650,
    filterQ: 3.4,
    filterDecaySec: 0.28,
    attackSec: 0.01,
    decaySec: 0.36,
    sustainLevel: 0.42,
    releaseSec: 0.28,
    noteDurationSec: 0.82,
    masterGain: 0.64,
  },
}

export const BASS_PATTERNS: readonly BassPatternDef[] = [
  { id: 'root-pulse', totalSteps: 16, stepsPerBeat: 2, recommendedBpm: 96 },
  { id: 'octave-jump', totalSteps: 16, stepsPerBeat: 2, recommendedBpm: 112 },
  { id: 'root-fifth', totalSteps: 16, stepsPerBeat: 2, recommendedBpm: 100 },
  { id: 'walking-line', totalSteps: 16, stepsPerBeat: 2, recommendedBpm: 120 },
  { id: 'blues-12bar', totalSteps: 96, stepsPerBeat: 2, recommendedBpm: 110 },
  { id: 'funk-syncopation', totalSteps: 16, stepsPerBeat: 2, recommendedBpm: 104 },
]

export const PATTERN_ROOT_OPTIONS = [
  'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B', 'C', 'Db', 'D', 'Eb',
] as const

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

export function isValidStringIndex(stringIndex: number): boolean {
  return Number.isInteger(stringIndex) && stringIndex >= MIN_STRING_INDEX && stringIndex <= MAX_STRING_INDEX
}

export function isValidStringNumber(stringNumber: number): boolean {
  return Number.isInteger(stringNumber) && stringNumber >= MIN_STRING_NUMBER && stringNumber <= MAX_STRING_NUMBER
}

export function isValidFret(fret: number): boolean {
  return Number.isInteger(fret) && fret >= MIN_FRET && fret <= MAX_FRET
}

/** Convert standard bass string number (4=lowest E1 .. 1=highest G2) to internal index (0..3). */
export function stringNumberToIndex(stringNumber: number): number | null {
  if (!isValidStringNumber(stringNumber)) return null
  return BASS_STRING_COUNT - stringNumber
}

/** Convert internal string index (0=lowest E1 .. 3=highest G2) to standard string number (4..1). */
export function stringIndexToNumber(stringIndex: number): number | null {
  if (!isValidStringIndex(stringIndex)) return null
  return BASS_STRING_COUNT - stringIndex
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
  return freqHz >= 100 ? `${freqHz.toFixed(1)} Hz` : `${freqHz.toFixed(2)} Hz`
}

/**
 * Parse a scientific note name (e.g. "E1", "A1", "G3", "F#2", "Gb2", "c♯2", "b♭1") to MIDI.
 * Returns null for invalid input or out-of-range MIDI (0–127).
 */
export function noteNameToMidi(input: string): number | null {
  if (typeof input !== 'string') return null
  const normalized = input
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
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
  const normalized = input
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
  const match = /^([A-Ga-g])([#b]?)$/.exec(normalized)
  if (!match) return null
  const key = `${match[1].toUpperCase()}${match[2].toUpperCase()}`
  const pc = PITCH_CLASS_MAP[key]
  return pc === undefined ? null : pc
}

export function getBassTuningStrings(
  tuning: BassTuningId = 'standard',
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): BassStringDef[] {
  const midis = BASS_TUNING_MIDIS[tuning] ?? BASS_TUNING_MIDIS.standard
  return midis.map((midi, index) => {
    const stringNumber = BASS_STRING_COUNT - index
    const pitchClass = midiToPitchClass(midi, accidental) ?? 'E'
    const noteName = midiToNoteName(midi, accidental) ?? 'E1'
    const octave = Math.floor(midi / 12) - 1
    const baseFreqHz = midiToFrequency(midi, a4Hz) ?? 41.2034
    return {
      index,
      stringNumber,
      midi,
      noteName,
      pitchClass,
      octave,
      baseFreqHz,
      gaugePx: STRING_GAUGES_PX[index],
      keyHint: STRING_KEY_HINTS[index],
      keyCode: STRING_KEY_CODES[index],
    }
  })
}

export function getBassFretMidi(
  stringNumber: number,
  fret: number,
  tuning: BassTuningId = 'standard'
): number | null {
  const stringIndex = stringNumberToIndex(stringNumber)
  if (stringIndex === null || !isValidFret(fret)) return null
  const midis = BASS_TUNING_MIDIS[tuning] ?? BASS_TUNING_MIDIS.standard
  return midis[stringIndex] + fret
}

export function getBassFretFrequency(
  stringNumber: number,
  fret: number,
  tuning: BassTuningId = 'standard',
  a4Hz: number = DEFAULT_A4_HZ
): number | null {
  const midi = getBassFretMidi(stringNumber, fret, tuning)
  if (midi === null) return null
  return midiToFrequency(midi, a4Hz)
}

export function getBassPositionInfo(
  stringNumber: number,
  fret: number,
  tuning: BassTuningId = 'standard',
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): BassFretCell | null {
  const stringIndex = stringNumberToIndex(stringNumber)
  if (stringIndex === null || !isValidFret(fret)) return null
  const midis = BASS_TUNING_MIDIS[tuning] ?? BASS_TUNING_MIDIS.standard
  const midi = midis[stringIndex] + fret
  const frequencyHz = midiToFrequency(midi, a4Hz)
  const noteName = midiToNoteName(midi, accidental)
  const pitchClass = midiToPitchClass(midi, accidental)
  const solfege = midiToSolfege(midi, accidental)
  if (frequencyHz === null || !noteName || !pitchClass || !solfege) return null
  return {
    stringIndex,
    stringNumber,
    fret,
    midi,
    noteName,
    pitchClass,
    solfege,
    octave: Math.floor(midi / 12) - 1,
    frequencyHz,
    isOpen: fret === 0,
    isMarkerFret: MARKER_FRETS.has(fret),
    isDoubleMarkerFret: DOUBLE_MARKER_FRETS.has(fret),
  }
}

/** Build full 4 x (fretCount + 1) matrix ordered by stringIndex 0..3 (4th string E1 .. 1st string G2). */
export function buildBassFretboard(
  fretCount: number = DEFAULT_FRET_COUNT,
  tuning: BassTuningId = 'standard',
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): BassFretCell[][] {
  const safeFrets = Number.isInteger(fretCount) ? Math.max(12, Math.min(MAX_FRET, fretCount)) : DEFAULT_FRET_COUNT
  const rows: BassFretCell[][] = []
  for (let stringIndex = 0; stringIndex < BASS_STRING_COUNT; stringIndex += 1) {
    const stringNumber = BASS_STRING_COUNT - stringIndex
    const row: BassFretCell[] = []
    for (let fret = 0; fret <= safeFrets; fret += 1) {
      const cell = getBassPositionInfo(stringNumber, fret, tuning, accidental, a4Hz)
      if (cell) row.push(cell)
    }
    rows.push(row)
  }
  return rows
}

/**
 * Find all fretboard positions matching a scientific note name (e.g. "A1", "G3")
 * or a pitch class (e.g. "A", "F#", "Gb"). Returns [] on invalid input.
 */
export function findPositionsByNote(
  query: string,
  tuning: BassTuningId = 'standard',
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ,
  fretCount: number = MAX_FRET
): BassPositionMatch[] {
  if (typeof query !== 'string' || !query.trim()) return []
  const targetMidi = noteNameToMidi(query)
  const targetPc = targetMidi === null ? parsePitchClass(query) : null
  if (targetMidi === null && targetPc === null) return []

  const safeFrets = Number.isInteger(fretCount) ? Math.max(MIN_FRET, Math.min(MAX_FRET, fretCount)) : MAX_FRET
  const matches: BassPositionMatch[] = []
  for (let stringNumber = MAX_STRING_NUMBER; stringNumber >= MIN_STRING_NUMBER; stringNumber -= 1) {
    for (let fret = MIN_FRET; fret <= safeFrets; fret += 1) {
      const cell = getBassPositionInfo(stringNumber, fret, tuning, accidental, a4Hz)
      if (!cell) continue
      const isMatch = targetMidi !== null ? cell.midi === targetMidi : cell.midi % 12 === targetPc
      if (isMatch) {
        matches.push({
          stringIndex: cell.stringIndex,
          stringNumber: cell.stringNumber,
          fret: cell.fret,
          midi: cell.midi,
          noteName: cell.noteName,
          pitchClass: cell.pitchClass,
          solfege: cell.solfege,
          frequencyHz: cell.frequencyHz,
        })
      }
    }
  }
  return matches
}

/** Find the lowest-fret ergonomic position for a target MIDI note on the bass. */
export function findBestPositionForMidi(
  targetMidi: number,
  tuning: BassTuningId = 'standard',
  preferredMaxFret: number = 12
): { stringNumber: number; stringIndex: number; fret: number; midi: number } | null {
  if (!Number.isInteger(targetMidi)) return null
  const midis = BASS_TUNING_MIDIS[tuning] ?? BASS_TUNING_MIDIS.standard
  let best: { stringNumber: number; stringIndex: number; fret: number; midi: number; score: number } | null = null

  for (let stringIndex = 0; stringIndex < BASS_STRING_COUNT; stringIndex += 1) {
    const fret = targetMidi - midis[stringIndex]
    if (!isValidFret(fret)) continue
    const stringNumber = BASS_STRING_COUNT - stringIndex
    // Prefer lower frets and avoid stretching above preferredMaxFret if possible
    const penalty = fret > preferredMaxFret ? 20 : 0
    const score = fret + penalty + (stringIndex === 3 && fret === 0 ? 0.1 : 0)
    if (!best || score < best.score) {
      best = { stringNumber, stringIndex, fret, midi: targetMidi, score }
    }
  }
  if (!best) return null
  return {
    stringNumber: best.stringNumber,
    stringIndex: best.stringIndex,
    fret: best.fret,
    midi: best.midi,
  }
}

/**
 * Resolve the root MIDI in the bass register (lowest playable octave for the given tuning).
 */
function resolveBassRootMidi(rootInput: string, tuning: BassTuningId): number | null {
  const pc = parsePitchClass(rootInput)
  if (pc === null) return null
  const lowestOpen = (BASS_TUNING_MIDIS[tuning] ?? BASS_TUNING_MIDIS.standard)[0]
  let midi = lowestOpen + ((pc - (lowestOpen % 12) + 12) % 12)
  // Keep walking/octave patterns comfortably inside playable fretboard range
  if (midi > lowestOpen + 11) midi -= 12
  return midi
}

interface RawPatternEvent {
  step: number
  durationBeats: number
  semitones: number
  accent: boolean
  degree: string
}

function getRawPatternEvents(patternId: BassPatternId): RawPatternEvent[] {
  switch (patternId) {
    case 'root-pulse':
      return [
        // I - I - IV - V root pulse across 2 bars (16 eighth steps)
        { step: 0, durationBeats: 0.9, semitones: 0, accent: true, degree: 'R' },
        { step: 2, durationBeats: 0.9, semitones: 0, accent: false, degree: 'R' },
        { step: 4, durationBeats: 0.9, semitones: 0, accent: true, degree: 'R' },
        { step: 6, durationBeats: 0.9, semitones: 0, accent: false, degree: 'R' },
        { step: 8, durationBeats: 0.9, semitones: 5, accent: true, degree: 'IV' },
        { step: 10, durationBeats: 0.9, semitones: 5, accent: false, degree: 'IV' },
        { step: 12, durationBeats: 0.9, semitones: 7, accent: true, degree: 'V' },
        { step: 14, durationBeats: 0.9, semitones: 7, accent: false, degree: 'V' },
      ]
    case 'octave-jump':
      return [
        // Classic disco/rock octave jump pattern
        { step: 0, durationBeats: 0.45, semitones: 0, accent: true, degree: 'R' },
        { step: 1, durationBeats: 0.45, semitones: 12, accent: false, degree: '8' },
        { step: 2, durationBeats: 0.45, semitones: 0, accent: true, degree: 'R' },
        { step: 3, durationBeats: 0.45, semitones: 12, accent: false, degree: '8' },
        { step: 4, durationBeats: 0.45, semitones: 0, accent: true, degree: 'R' },
        { step: 5, durationBeats: 0.45, semitones: 12, accent: false, degree: '8' },
        { step: 6, durationBeats: 0.45, semitones: 0, accent: true, degree: 'R' },
        { step: 7, durationBeats: 0.45, semitones: 12, accent: false, degree: '8' },
        { step: 8, durationBeats: 0.45, semitones: 5, accent: true, degree: 'IV' },
        { step: 9, durationBeats: 0.45, semitones: 17, accent: false, degree: 'IV+8' },
        { step: 10, durationBeats: 0.45, semitones: 5, accent: true, degree: 'IV' },
        { step: 11, durationBeats: 0.45, semitones: 17, accent: false, degree: 'IV+8' },
        { step: 12, durationBeats: 0.45, semitones: 7, accent: true, degree: 'V' },
        { step: 13, durationBeats: 0.45, semitones: 19, accent: false, degree: 'V+8' },
        { step: 14, durationBeats: 0.45, semitones: 7, accent: true, degree: 'V' },
        { step: 15, durationBeats: 0.45, semitones: 19, accent: false, degree: 'V+8' },
      ]
    case 'root-fifth':
      return [
        { step: 0, durationBeats: 0.9, semitones: 0, accent: true, degree: 'R' },
        { step: 2, durationBeats: 0.9, semitones: 7, accent: false, degree: '5' },
        { step: 4, durationBeats: 0.9, semitones: 0, accent: true, degree: 'R' },
        { step: 6, durationBeats: 0.9, semitones: 7, accent: false, degree: '5' },
        { step: 8, durationBeats: 0.9, semitones: 5, accent: true, degree: 'IV' },
        { step: 10, durationBeats: 0.9, semitones: 12, accent: false, degree: '8' },
        { step: 12, durationBeats: 0.9, semitones: 7, accent: true, degree: 'V' },
        { step: 14, durationBeats: 0.9, semitones: 14, accent: false, degree: '9' },
      ]
    case 'walking-line':
      return [
        // Generic major-to-dominant walking line
        { step: 0, durationBeats: 0.9, semitones: 0, accent: true, degree: 'R' },
        { step: 2, durationBeats: 0.9, semitones: 4, accent: false, degree: '3' },
        { step: 4, durationBeats: 0.9, semitones: 7, accent: false, degree: '5' },
        { step: 6, durationBeats: 0.9, semitones: 6, accent: false, degree: 'b5' },
        { step: 8, durationBeats: 0.9, semitones: 5, accent: true, degree: 'IV' },
        { step: 10, durationBeats: 0.9, semitones: 9, accent: false, degree: '6' },
        { step: 12, durationBeats: 0.9, semitones: 7, accent: true, degree: 'V' },
        { step: 14, durationBeats: 0.9, semitones: 11, accent: false, degree: '7' },
      ]
    case 'blues-12bar': {
      // Classic 12-bar blues formula (public-domain harmonic progression):
      // I I I I | IV IV I I | V IV I V
      const bars: Array<{ rootOffset: number; label: string }> = [
        { rootOffset: 0, label: 'I' },
        { rootOffset: 0, label: 'I' },
        { rootOffset: 0, label: 'I' },
        { rootOffset: 0, label: 'I' },
        { rootOffset: 5, label: 'IV' },
        { rootOffset: 5, label: 'IV' },
        { rootOffset: 0, label: 'I' },
        { rootOffset: 0, label: 'I' },
        { rootOffset: 7, label: 'V' },
        { rootOffset: 5, label: 'IV' },
        { rootOffset: 0, label: 'I' },
        { rootOffset: 7, label: 'V' },
      ]
      const out: RawPatternEvent[] = []
      bars.forEach((bar, barIdx) => {
        const baseStep = barIdx * 8
        const r = bar.rootOffset
        out.push(
          { step: baseStep + 0, durationBeats: 0.9, semitones: r, accent: true, degree: `${bar.label} R` },
          { step: baseStep + 2, durationBeats: 0.9, semitones: r + 4, accent: false, degree: '3' },
          { step: baseStep + 4, durationBeats: 0.9, semitones: r + 7, accent: false, degree: '5' },
          { step: baseStep + 6, durationBeats: 0.9, semitones: r + 10, accent: false, degree: 'b7' }
        )
      })
      return out
    }
    case 'funk-syncopation':
      return [
        { step: 0, durationBeats: 0.45, semitones: 0, accent: true, degree: 'R' },
        { step: 2, durationBeats: 0.45, semitones: 12, accent: false, degree: '8' },
        { step: 3, durationBeats: 0.45, semitones: 10, accent: true, degree: 'b7' },
        { step: 6, durationBeats: 0.45, semitones: 0, accent: false, degree: 'R' },
        { step: 8, durationBeats: 0.45, semitones: 0, accent: true, degree: 'R' },
        { step: 10, durationBeats: 0.45, semitones: 3, accent: false, degree: 'b3' },
        { step: 11, durationBeats: 0.45, semitones: 5, accent: true, degree: '4' },
        { step: 13, durationBeats: 0.45, semitones: 7, accent: false, degree: '5' },
        { step: 15, durationBeats: 0.45, semitones: 10, accent: true, degree: 'b7' },
      ]
    default:
      return []
  }
}

/**
 * Generate a playable bassline pattern mapped onto valid fretboard positions.
 * Returns [] if root note or patternId is invalid.
 */
export function generateBassPattern(
  patternId: BassPatternId,
  rootNote: string,
  tuning: BassTuningId = 'standard',
  accidental: AccidentalMode = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): BassPatternStep[] {
  const def = BASS_PATTERNS.find(p => p.id === patternId)
  if (!def) return []
  const rootMidi = resolveBassRootMidi(rootNote, tuning)
  if (rootMidi === null) return []

  const maxPlayableMidi = (BASS_TUNING_MIDIS[tuning] ?? BASS_TUNING_MIDIS.standard)[3] + MAX_FRET
  const raw = getRawPatternEvents(patternId)
  const steps: BassPatternStep[] = []

  for (const ev of raw) {
    let midi = rootMidi + ev.semitones
    while (midi > maxPlayableMidi) midi -= 12
    const pos = findBestPositionForMidi(midi, tuning, 12)
    if (!pos) continue
    const frequencyHz = midiToFrequency(pos.midi, a4Hz)
    const noteName = midiToNoteName(pos.midi, accidental)
    const pitchClass = midiToPitchClass(pos.midi, accidental)
    if (frequencyHz === null || !noteName || !pitchClass) continue
    steps.push({
      step: ev.step,
      durationBeats: ev.durationBeats,
      stringNumber: pos.stringNumber,
      stringIndex: pos.stringIndex,
      fret: pos.fret,
      midi: pos.midi,
      noteName,
      pitchClass,
      frequencyHz,
      accent: ev.accent,
      degree: ev.degree,
    })
  }
  return steps
}

export interface BassKeyMapEntry {
  code: string
  keyLabel: string
  stringNumber: number
  fret: number
}

/**
 * Direct laptop keyboard map for instant riff playing on standard tuning.
 * Bottom row plays E string (4th), home row plays A string (3rd),
 * top letter row plays D/G strings, digits 1–4 pluck current active fret on strings 4–1.
 */
export function buildBassKeyboardMap(): BassKeyMapEntry[] {
  return [
    // 4th string (E1) frets 0..6
    { code: 'KeyZ', keyLabel: 'Z', stringNumber: 4, fret: 0 },
    { code: 'KeyX', keyLabel: 'X', stringNumber: 4, fret: 1 },
    { code: 'KeyC', keyLabel: 'C', stringNumber: 4, fret: 2 },
    { code: 'KeyV', keyLabel: 'V', stringNumber: 4, fret: 3 },
    { code: 'KeyB', keyLabel: 'B', stringNumber: 4, fret: 4 },
    { code: 'KeyN', keyLabel: 'N', stringNumber: 4, fret: 5 },
    { code: 'KeyM', keyLabel: 'M', stringNumber: 4, fret: 6 },
    // 3rd string (A1) frets 0..6
    { code: 'KeyA', keyLabel: 'A', stringNumber: 3, fret: 0 },
    { code: 'KeyS', keyLabel: 'S', stringNumber: 3, fret: 1 },
    { code: 'KeyD', keyLabel: 'D', stringNumber: 3, fret: 2 },
    { code: 'KeyF', keyLabel: 'F', stringNumber: 3, fret: 3 },
    { code: 'KeyG', keyLabel: 'G', stringNumber: 3, fret: 4 },
    { code: 'KeyH', keyLabel: 'H', stringNumber: 3, fret: 5 },
    { code: 'KeyJ', keyLabel: 'J', stringNumber: 3, fret: 6 },
    // 2nd string (D2) frets 0..5
    { code: 'KeyQ', keyLabel: 'Q', stringNumber: 2, fret: 0 },
    { code: 'KeyW', keyLabel: 'W', stringNumber: 2, fret: 2 },
    { code: 'KeyE', keyLabel: 'E', stringNumber: 2, fret: 3 },
    { code: 'KeyR', keyLabel: 'R', stringNumber: 2, fret: 5 },
    // 1st string (G2) frets 0..5
    { code: 'KeyT', keyLabel: 'T', stringNumber: 1, fret: 0 },
    { code: 'KeyY', keyLabel: 'Y', stringNumber: 1, fret: 2 },
    { code: 'KeyU', keyLabel: 'U', stringNumber: 1, fret: 4 },
    { code: 'KeyI', keyLabel: 'I', stringNumber: 1, fret: 5 },
  ]
}
