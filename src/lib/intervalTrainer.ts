// Pure frontend core logic for Interval Trainer (音程查询与训练).
// Zero external dependencies, zero network requests, zero persistence.

export type AccidentalPreference = 'sharp' | 'flat'
export type IntervalQuality = 'P' | 'M' | 'm' | 'A' | 'd' | 'AA' | 'dd'
export type IntervalDirection = 'ascending' | 'descending' | 'unison'
export type QuizDirectionMode = 'ascending' | 'descending' | 'harmonic' | 'mixed'
export type QuizQuestionDirection = 'ascending' | 'descending' | 'harmonic'
export type IntervalConsonance = 'perfect' | 'imperfect' | 'tritone' | 'dissonant'
export type PlayMode = 'melodic' | 'melodic-reverse' | 'harmonic' | 'both'
export type SynthTone = 'piano' | 'pluck' | 'pad'
export type QuizPresetId = 'beginner' | 'simple' | 'diatonic' | 'compound' | 'all'

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 415
export const MAX_A4_HZ = 466
export const MIN_MIDI = 0
export const MAX_MIDI = 127
export const PLAYABLE_MIN_MIDI = 36 // C2
export const PLAYABLE_MAX_MIDI = 96 // C7
export const DEFAULT_PIANO_START_MIDI = 48 // C3
export const DEFAULT_PIANO_END_MIDI = 84 // C6 (37 keys, covers up to P15)

export const LETTERS: readonly string[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const LETTER_BASE_PC: readonly number[] = [0, 2, 4, 5, 7, 9, 11]

export const SHARP_NAMES: readonly string[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
]

export const FLAT_NAMES: readonly string[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'Gb',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
]

const SOLFEGE_BY_LETTER: Readonly<Record<string, string>> = {
  C: 'Do',
  D: 'Re',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si',
}

const MAJOR_SCALE_SEMITONES: readonly number[] = [0, 2, 4, 5, 7, 9, 11]
const PERFECT_DEGREES = new Set([1, 4, 5])

export interface ParsedNoteName {
  readonly letter: string
  readonly letterIndex: number
  readonly accidental: string // normalized ASCII: '', '#', '##', 'b', 'bb'
  readonly accidentalOffset: number
  readonly octave: number | null
  readonly pitchClass: number // 0..11
  readonly midi: number | null // null when octave omitted or out of MIDI bounds
}

export interface NoteInfo {
  readonly midi: number
  readonly pitchClass: number
  readonly octave: number
  readonly letter: string
  readonly accidental: string
  readonly name: string // ASCII, e.g. 'C#4'
  readonly pitchName: string // ASCII without octave, e.g. 'C#'
  readonly displayName: string // Unicode glyph with octave, e.g. 'C♯4'
  readonly displayPitchName: string // Unicode glyph without octave, e.g. 'C♯'
  readonly solfege: string
  readonly freq: number
  readonly isBlack: boolean
}

export interface IntervalTableEntry {
  readonly id: string
  readonly semitones: number
  readonly degree: number // 1..15
  readonly simpleSemitones: number // 0..12
  readonly simpleDegree: number // 1..8
  readonly quality: IntervalQuality
  readonly shortName: string // e.g. 'M3', 'A4/d5', 'P5'
  readonly primarySymbol: string // e.g. 'M3', 'A4', 'P5'
  readonly altSymbol: string | null // e.g. 'd5' for tritone
  readonly isCompound: boolean
  readonly inversionSemitones: number // 0..12
  readonly inversionDegree: number // 1..8
  readonly inversionQuality: IntervalQuality
  readonly inversionShortName: string // e.g. 'm6'
  readonly equalRatio: number // 2^(semitones/12)
  readonly justRatio: string // e.g. '5:4'
  readonly cents: number
  readonly consonance: IntervalConsonance
}

export interface IntervalResult {
  readonly lowMidi: number
  readonly highMidi: number
  readonly lowNote: NoteInfo
  readonly highNote: NoteInfo
  readonly signedSemitones: number // noteB - noteA
  readonly semitones: number // |noteB - noteA|
  readonly direction: IntervalDirection
  readonly octaves: number
  readonly degree: number // 1-based diatonic degree (e.g. C-E = 3, C4-E5 = 10)
  readonly simpleDegree: number // 1..8
  readonly simpleSemitones: number // 0..12
  readonly quality: IntervalQuality
  readonly shortName: string // e.g. 'M3', 'P4', 'A4', 'd5', 'P8', 'M9'
  readonly altShortName: string | null // e.g. 'd5' for MIDI tritone
  readonly isCompound: boolean
  readonly isTritone: boolean
  readonly inversion: {
    readonly semitones: number
    readonly degree: number
    readonly quality: IntervalQuality
    readonly shortName: string
  }
  readonly equalRatio: number
  readonly justRatio: string | null
  readonly cents: number
  readonly consonance: IntervalConsonance
  readonly tableEntry: IntervalTableEntry | null
  readonly simpleEntry: IntervalTableEntry
}

export interface PianoKeyInfo {
  readonly midi: number
  readonly pitchClass: number
  readonly isBlack: boolean
  readonly noteName: string
  readonly displayName: string
  readonly pitchName: string
  readonly displayPitchName: string
  readonly octave: number
  readonly solfege: string
  readonly freq: number
  readonly whiteIndex: number
}

export interface AuditionEvent {
  readonly midi: number
  readonly freq: number
  readonly startOffsetSec: number
  readonly durationSec: number
  readonly slot: 'a' | 'b' | 'both'
}

export interface QuizPreset {
  readonly id: QuizPresetId
  readonly semitones: readonly number[]
}

export interface QuizConfig {
  readonly pool: readonly number[]
  readonly directionMode: QuizDirectionMode
  readonly optionCount: number
  readonly fixedRootMidi?: number | null
  readonly rootMinMidi?: number
  readonly rootMaxMidi?: number
}

export interface QuizQuestion {
  readonly id: number
  readonly rootMidi: number
  readonly targetMidi: number
  readonly semitones: number
  readonly direction: QuizQuestionDirection
  readonly interval: IntervalTableEntry
  readonly options: readonly IntervalTableEntry[]
}

export interface QuizGradeResult {
  readonly correct: boolean
  readonly selectedSemitones: number | null
  readonly expectedSemitones: number
  readonly interval: IntervalTableEntry
}

export interface QuizScoreState {
  readonly total: number
  readonly correct: number
  readonly streak: number
  readonly bestStreak: number
}

// ---------- Table Data ----------

interface RawIntervalSpec {
  readonly semitones: number
  readonly degree: number
  readonly quality: IntervalQuality
  readonly primarySymbol: string
  readonly altSymbol: string | null
  readonly justRatio: string
  readonly consonance: IntervalConsonance
}

const RAW_INTERVAL_SPECS: readonly RawIntervalSpec[] = [
  { semitones: 0, degree: 1, quality: 'P', primarySymbol: 'P1', altSymbol: null, justRatio: '1:1', consonance: 'perfect' },
  { semitones: 1, degree: 2, quality: 'm', primarySymbol: 'm2', altSymbol: null, justRatio: '16:15', consonance: 'dissonant' },
  { semitones: 2, degree: 2, quality: 'M', primarySymbol: 'M2', altSymbol: null, justRatio: '9:8', consonance: 'dissonant' },
  { semitones: 3, degree: 3, quality: 'm', primarySymbol: 'm3', altSymbol: null, justRatio: '6:5', consonance: 'imperfect' },
  { semitones: 4, degree: 3, quality: 'M', primarySymbol: 'M3', altSymbol: null, justRatio: '5:4', consonance: 'imperfect' },
  { semitones: 5, degree: 4, quality: 'P', primarySymbol: 'P4', altSymbol: null, justRatio: '4:3', consonance: 'perfect' },
  { semitones: 6, degree: 4, quality: 'A', primarySymbol: 'A4', altSymbol: 'd5', justRatio: '45:32', consonance: 'tritone' },
  { semitones: 7, degree: 5, quality: 'P', primarySymbol: 'P5', altSymbol: null, justRatio: '3:2', consonance: 'perfect' },
  { semitones: 8, degree: 6, quality: 'm', primarySymbol: 'm6', altSymbol: null, justRatio: '8:5', consonance: 'imperfect' },
  { semitones: 9, degree: 6, quality: 'M', primarySymbol: 'M6', altSymbol: null, justRatio: '5:3', consonance: 'imperfect' },
  { semitones: 10, degree: 7, quality: 'm', primarySymbol: 'm7', altSymbol: null, justRatio: '16:9', consonance: 'dissonant' },
  { semitones: 11, degree: 7, quality: 'M', primarySymbol: 'M7', altSymbol: null, justRatio: '15:8', consonance: 'dissonant' },
  { semitones: 12, degree: 8, quality: 'P', primarySymbol: 'P8', altSymbol: null, justRatio: '2:1', consonance: 'perfect' },
  // Compound intervals (m9..P15)
  { semitones: 13, degree: 9, quality: 'm', primarySymbol: 'm9', altSymbol: null, justRatio: '32:15', consonance: 'dissonant' },
  { semitones: 14, degree: 9, quality: 'M', primarySymbol: 'M9', altSymbol: null, justRatio: '9:4', consonance: 'dissonant' },
  { semitones: 15, degree: 10, quality: 'm', primarySymbol: 'm10', altSymbol: null, justRatio: '12:5', consonance: 'imperfect' },
  { semitones: 16, degree: 10, quality: 'M', primarySymbol: 'M10', altSymbol: null, justRatio: '5:2', consonance: 'imperfect' },
  { semitones: 17, degree: 11, quality: 'P', primarySymbol: 'P11', altSymbol: null, justRatio: '8:3', consonance: 'perfect' },
  { semitones: 18, degree: 11, quality: 'A', primarySymbol: 'A11', altSymbol: 'd12', justRatio: '45:16', consonance: 'tritone' },
  { semitones: 19, degree: 12, quality: 'P', primarySymbol: 'P12', altSymbol: null, justRatio: '3:1', consonance: 'perfect' },
  { semitones: 20, degree: 13, quality: 'm', primarySymbol: 'm13', altSymbol: null, justRatio: '16:5', consonance: 'imperfect' },
  { semitones: 21, degree: 13, quality: 'M', primarySymbol: 'M13', altSymbol: null, justRatio: '10:3', consonance: 'imperfect' },
  { semitones: 22, degree: 14, quality: 'm', primarySymbol: 'm14', altSymbol: null, justRatio: '32:9', consonance: 'dissonant' },
  { semitones: 23, degree: 14, quality: 'M', primarySymbol: 'M14', altSymbol: null, justRatio: '15:4', consonance: 'dissonant' },
  { semitones: 24, degree: 15, quality: 'P', primarySymbol: 'P15', altSymbol: null, justRatio: '4:1', consonance: 'perfect' },
]

function invertQuality(quality: IntervalQuality): IntervalQuality {
  switch (quality) {
    case 'P':
      return 'P'
    case 'M':
      return 'm'
    case 'm':
      return 'M'
    case 'A':
      return 'd'
    case 'd':
      return 'A'
    case 'AA':
      return 'dd'
    case 'dd':
      return 'AA'
  }
}

export const INTERVAL_TABLE: readonly IntervalTableEntry[] = RAW_INTERVAL_SPECS.map((raw) => {
  const isCompound = raw.semitones > 12
  const simpleSemitones = raw.semitones === 0 ? 0 : raw.semitones % 12 === 0 ? 12 : raw.semitones % 12
  const simpleDegree = raw.degree === 1 ? 1 : ((raw.degree - 1) % 7 === 0 ? 8 : ((raw.degree - 1) % 7) + 1)
  const inversionSemitones = 12 - simpleSemitones
  const inversionDegree = 9 - simpleDegree
  const inversionQuality = invertQuality(raw.quality)
  const inversionShortName =
    raw.semitones === 6 || raw.semitones === 18
      ? 'd5/A4'
      : `${inversionQuality}${inversionDegree}`

  return {
    id: raw.primarySymbol,
    semitones: raw.semitones,
    degree: raw.degree,
    simpleSemitones,
    simpleDegree,
    quality: raw.quality,
    shortName: raw.altSymbol ? `${raw.primarySymbol}/${raw.altSymbol}` : raw.primarySymbol,
    primarySymbol: raw.primarySymbol,
    altSymbol: raw.altSymbol,
    isCompound,
    inversionSemitones,
    inversionDegree,
    inversionQuality,
    inversionShortName,
    equalRatio: Math.pow(2, raw.semitones / 12),
    justRatio: raw.justRatio,
    cents: raw.semitones * 100,
    consonance: raw.consonance,
  }
})

export const SIMPLE_INTERVALS: readonly IntervalTableEntry[] = INTERVAL_TABLE.filter((e) => !e.isCompound)
export const COMPOUND_INTERVALS: readonly IntervalTableEntry[] = INTERVAL_TABLE.filter((e) => e.isCompound)

const INTERVAL_BY_SEMITONES: ReadonlyMap<number, IntervalTableEntry> = new Map(
  INTERVAL_TABLE.map((entry) => [entry.semitones, entry])
)

export const QUIZ_PRESETS: readonly QuizPreset[] = [
  { id: 'beginner', semitones: [2, 3, 4, 5, 7, 12] },
  { id: 'simple', semitones: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { id: 'diatonic', semitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { id: 'compound', semitones: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] },
  { id: 'all', semitones: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] },
]

export function getIntervalBySemitones(semitones: number): IntervalTableEntry | null {
  if (!Number.isInteger(semitones)) return null
  return INTERVAL_BY_SEMITONES.get(semitones) ?? null
}

// ---------- Basic Validation & Conversion ----------

export function isValidA4Hz(a4Hz: number): boolean {
  return Number.isFinite(a4Hz) && a4Hz >= MIN_A4_HZ && a4Hz <= MAX_A4_HZ
}

export function clampA4Hz(a4Hz: number): number {
  if (!Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  return Math.max(MIN_A4_HZ, Math.min(MAX_A4_HZ, Math.round(a4Hz * 10) / 10))
}

export function isValidMidi(midi: number): boolean {
  return Number.isInteger(midi) && midi >= MIN_MIDI && midi <= MAX_MIDI
}

export function midiToFreq(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(midi) || midi < MIN_MIDI || midi > MAX_MIDI) return null
  if (!isValidA4Hz(a4Hz)) return null
  return a4Hz * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function freqToMidi(freq: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(freq) || freq <= 0) return null
  if (!isValidA4Hz(a4Hz)) return null
  return A4_MIDI + 12 * Math.log2(freq / a4Hz)
}

export function formatNoteGlyph(name: string): string {
  if (typeof name !== 'string') return ''
  return name
    .replace(/##/g, '𝄪')
    .replace(/bb/g, '𝄫')
    .replace(/#/g, '♯')
    .replace(/b/g, '♭')
}

export function formatRatio(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return '—'
  if (Math.abs(ratio - Math.round(ratio)) < 1e-6) {
    return `${Math.round(ratio)}:1`
  }
  return `${ratio.toFixed(4)}:1`
}

export function getSolfege(letter: string): string {
  if (typeof letter !== 'string' || letter.length === 0) return ''
  return SOLFEGE_BY_LETTER[letter[0].toUpperCase()] ?? ''
}

export function isBlackPitchClass(pitchClass: number): boolean {
  const pc = ((pitchClass % 12) + 12) % 12
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10
}

export function parseNoteName(input: string): ParsedNoteName | null {
  if (typeof input !== 'string') return null
  const match = input.match(/^\s*([A-Ga-g])(#{1,2}|♯{1,2}|b{1,2}|♭{1,2}|𝄪|𝄫)?(-?\d+)?\s*$/)
  if (!match) return null

  const letter = match[1].toUpperCase()
  const letterIndex = LETTERS.indexOf(letter)
  if (letterIndex < 0) return null

  const rawAcc = match[2] ?? ''
  const accidental = rawAcc
    .replace(/𝄪/g, '##')
    .replace(/𝄫/g, 'bb')
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')

  let accidentalOffset = 0
  if (accidental === '#') accidentalOffset = 1
  else if (accidental === '##') accidentalOffset = 2
  else if (accidental === 'b') accidentalOffset = -1
  else if (accidental === 'bb') accidentalOffset = -2
  else if (accidental !== '') return null

  const basePc = LETTER_BASE_PC[letterIndex]
  const pitchClass = ((basePc + accidentalOffset) % 12 + 12) % 12

  let octave: number | null = null
  let midi: number | null = null
  if (match[3] !== undefined) {
    const parsedOctave = Number(match[3])
    if (!Number.isInteger(parsedOctave) || parsedOctave < -1 || parsedOctave > 9) return null
    octave = parsedOctave
    const computedMidi = (octave + 1) * 12 + basePc + accidentalOffset
    if (computedMidi < MIN_MIDI || computedMidi > MAX_MIDI) return null
    midi = computedMidi
  }

  return {
    letter,
    letterIndex,
    accidental,
    accidentalOffset,
    octave,
    pitchClass,
    midi,
  }
}

export function noteNameToMidi(input: string, defaultOctave: number = 4): number | null {
  const parsed = parseNoteName(input)
  if (!parsed) return null
  if (parsed.midi !== null) return parsed.midi
  if (!Number.isInteger(defaultOctave) || defaultOctave < -1 || defaultOctave > 9) return null
  const computed = (defaultOctave + 1) * 12 + LETTER_BASE_PC[parsed.letterIndex] + parsed.accidentalOffset
  return isValidMidi(computed) ? computed : null
}

export function midiToNoteInfo(
  midi: number,
  preference: AccidentalPreference = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): NoteInfo | null {
  if (!isValidMidi(midi)) return null
  const freq = midiToFreq(midi, a4Hz)
  if (freq === null) return null

  const pitchClass = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const names = preference === 'flat' ? FLAT_NAMES : SHARP_NAMES
  const pitchName = names[pitchClass]
  const letter = pitchName[0]
  const accidental = pitchName.slice(1)
  const name = `${pitchName}${octave}`
  const displayPitchName = formatNoteGlyph(pitchName)
  const displayName = `${displayPitchName}${octave}`

  return {
    midi,
    pitchClass,
    octave,
    letter,
    accidental,
    name,
    pitchName,
    displayName,
    displayPitchName,
    solfege: getSolfege(letter),
    freq,
    isBlack: isBlackPitchClass(pitchClass),
  }
}

function noteInfoFromParsed(parsed: ParsedNoteName, a4Hz: number): NoteInfo | null {
  if (parsed.midi === null || parsed.octave === null) return null
  const freq = midiToFreq(parsed.midi, a4Hz)
  if (freq === null) return null

  const pitchName = `${parsed.letter}${parsed.accidental}`
  const name = `${pitchName}${parsed.octave}`
  const displayPitchName = formatNoteGlyph(pitchName)
  const displayName = `${displayPitchName}${parsed.octave}`

  return {
    midi: parsed.midi,
    pitchClass: parsed.pitchClass,
    octave: parsed.octave,
    letter: parsed.letter,
    accidental: parsed.accidental,
    name,
    pitchName,
    displayName,
    displayPitchName,
    solfege: getSolfege(parsed.letter),
    freq,
    isBlack: isBlackPitchClass(parsed.pitchClass),
  }
}

// ---------- Interval Calculation ----------

function qualityFromDelta(simpleDegree: number, delta: number): IntervalQuality | null {
  if (PERFECT_DEGREES.has(simpleDegree)) {
    if (delta === 0) return 'P'
    if (delta === 1) return 'A'
    if (delta === 2) return 'AA'
    if (delta === -1) return 'd'
    if (delta === -2) return 'dd'
    return null
  }
  if (delta === 0) return 'M'
  if (delta === -1) return 'm'
  if (delta === -2) return 'd'
  if (delta === -3) return 'dd'
  if (delta === 1) return 'A'
  if (delta === 2) return 'AA'
  return null
}

function consonanceForSimple(semitonesMod: number): IntervalConsonance {
  if (semitonesMod === 0 || semitonesMod === 5 || semitonesMod === 7) return 'perfect'
  if (semitonesMod === 3 || semitonesMod === 4 || semitonesMod === 8 || semitonesMod === 9) return 'imperfect'
  if (semitonesMod === 6) return 'tritone'
  return 'dissonant'
}

export function calculateIntervalFromMidi(
  midiA: number,
  midiB: number,
  preference: AccidentalPreference = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): IntervalResult | null {
  if (!isValidMidi(midiA) || !isValidMidi(midiB) || !isValidA4Hz(a4Hz)) return null
  const noteA = midiToNoteInfo(midiA, preference, a4Hz)
  const noteB = midiToNoteInfo(midiB, preference, a4Hz)
  if (!noteA || !noteB) return null

  const signedSemitones = midiB - midiA
  const semitones = Math.abs(signedSemitones)
  const direction: IntervalDirection =
    signedSemitones > 0 ? 'ascending' : signedSemitones < 0 ? 'descending' : 'unison'
  const lowNote = signedSemitones >= 0 ? noteA : noteB
  const highNote = signedSemitones >= 0 ? noteB : noteA

  const tableEntry = getIntervalBySemitones(semitones)
  const simpleSemitones = semitones === 0 ? 0 : semitones % 12 === 0 ? 12 : semitones % 12
  const simpleEntry = getIntervalBySemitones(simpleSemitones)!
  const octaves = Math.floor(semitones / 12)
  const isCompound = semitones > 12

  const degree = tableEntry
    ? tableEntry.degree
    : simpleEntry.simpleDegree + (semitones === 0 ? 0 : (simpleSemitones === 12 ? octaves - 1 : octaves) * 7)
  const simpleDegree = tableEntry ? tableEntry.simpleDegree : simpleEntry.simpleDegree
  const quality = tableEntry ? tableEntry.quality : simpleEntry.quality
  const primarySymbol = tableEntry ? tableEntry.primarySymbol : `${quality}${degree}`
  const altShortName = tableEntry
    ? tableEntry.altSymbol
    : simpleSemitones === 6
      ? `d${degree + 1}`
      : null
  const shortName = altShortName ? `${primarySymbol}/${altShortName}` : primarySymbol

  const inversionSemitones = 12 - simpleSemitones
  const inversionDegree = 9 - simpleDegree
  const inversionQuality = invertQuality(quality)
  const inversionShortName =
    simpleSemitones === 6 ? 'd5/A4' : `${inversionQuality}${inversionDegree}`

  return {
    lowMidi: lowNote.midi,
    highMidi: highNote.midi,
    lowNote,
    highNote,
    signedSemitones,
    semitones,
    direction,
    octaves,
    degree,
    simpleDegree,
    simpleSemitones,
    quality,
    shortName,
    altShortName,
    isCompound,
    isTritone: simpleSemitones === 6,
    inversion: {
      semitones: inversionSemitones,
      degree: inversionDegree,
      quality: inversionQuality,
      shortName: inversionShortName,
    },
    equalRatio: Math.pow(2, semitones / 12),
    justRatio: tableEntry ? tableEntry.justRatio : null,
    cents: semitones * 100,
    consonance: consonanceForSimple(semitones % 12),
    tableEntry,
    simpleEntry,
  }
}

export function calculateIntervalFromNoteNames(
  nameA: string,
  nameB: string,
  a4Hz: number = DEFAULT_A4_HZ
): IntervalResult | null {
  if (!isValidA4Hz(a4Hz)) return null
  const parsedA = parseNoteName(nameA)
  const parsedB = parseNoteName(nameB)
  if (!parsedA || !parsedB || parsedA.octave === null || parsedB.octave === null) return null
  if (parsedA.midi === null || parsedB.midi === null) return null

  const noteA = noteInfoFromParsed(parsedA, a4Hz)
  const noteB = noteInfoFromParsed(parsedB, a4Hz)
  if (!noteA || !noteB) return null

  const signedSemitones = parsedB.midi - parsedA.midi
  const semitones = Math.abs(signedSemitones)
  const direction: IntervalDirection =
    signedSemitones > 0 ? 'ascending' : signedSemitones < 0 ? 'descending' : 'unison'

  const lowParsed = signedSemitones >= 0 ? parsedA : parsedB
  const highParsed = signedSemitones >= 0 ? parsedB : parsedA
  const lowNote = signedSemitones >= 0 ? noteA : noteB
  const highNote = signedSemitones >= 0 ? noteB : noteA

  const diatonicDiff =
    (highParsed.octave! * 7 + highParsed.letterIndex) - (lowParsed.octave! * 7 + lowParsed.letterIndex)
  if (diatonicDiff < 0) {
    // Enharmonic cross-letter inversion edge case (e.g. C#4 vs Db4); fall back to MIDI view.
    return calculateIntervalFromMidi(parsedA.midi, parsedB.midi, 'sharp', a4Hz)
  }

  const degree = diatonicDiff + 1
  const octaves = Math.floor(diatonicDiff / 7)
  const isExactOctaveMultiple = diatonicDiff > 0 && diatonicDiff % 7 === 0
  const simpleDegree = isExactOctaveMultiple ? 8 : (diatonicDiff % 7) + 1
  const octaveOffset = isExactOctaveMultiple ? octaves - 1 : octaves
  const simpleSemitones = semitones - octaveOffset * 12

  const expectedBase = simpleDegree === 8 ? 12 : MAJOR_SCALE_SEMITONES[simpleDegree - 1]
  const delta = simpleSemitones - expectedBase
  const baseQualityDegree = simpleDegree === 8 ? 1 : simpleDegree
  const quality = qualityFromDelta(baseQualityDegree, delta)
  if (!quality) {
    return calculateIntervalFromMidi(parsedA.midi, parsedB.midi, 'sharp', a4Hz)
  }

  const shortName = `${quality}${degree}`
  const inversionDegree = 9 - simpleDegree
  const inversionQuality = invertQuality(quality)
  const inversionSemitones = 12 - (semitones % 12 === 0 && semitones > 0 ? 12 : semitones % 12)
  const tableEntry = getIntervalBySemitones(semitones)
  const simpleMod = semitones === 0 ? 0 : semitones % 12 === 0 ? 12 : semitones % 12
  const simpleEntry = getIntervalBySemitones(simpleMod)!

  return {
    lowMidi: lowNote.midi,
    highMidi: highNote.midi,
    lowNote,
    highNote,
    signedSemitones,
    semitones,
    direction,
    octaves: Math.floor(semitones / 12),
    degree,
    simpleDegree,
    simpleSemitones,
    quality,
    shortName,
    altShortName: null,
    isCompound: degree > 8,
    isTritone: semitones % 12 === 6,
    inversion: {
      semitones: inversionSemitones,
      degree: inversionDegree,
      quality: inversionQuality,
      shortName: `${inversionQuality}${inversionDegree}`,
    },
    equalRatio: Math.pow(2, semitones / 12),
    justRatio: tableEntry ? tableEntry.justRatio : null,
    cents: semitones * 100,
    consonance: consonanceForSimple(semitones % 12),
    tableEntry,
    simpleEntry,
  }
}

// ---------- Target Note Generation ----------

export function transposeBySemitones(
  baseMidi: number,
  semitones: number,
  direction: 'ascending' | 'descending',
  options?: {
    preference?: AccidentalPreference
    a4Hz?: number
    minMidi?: number
    maxMidi?: number
  }
): NoteInfo | null {
  if (!isValidMidi(baseMidi)) return null
  if (!Number.isInteger(semitones) || semitones < 0 || semitones > 127) return null
  if (direction !== 'ascending' && direction !== 'descending') return null

  const minMidi = options?.minMidi ?? MIN_MIDI
  const maxMidi = options?.maxMidi ?? MAX_MIDI
  const preference = options?.preference ?? 'sharp'
  const a4Hz = options?.a4Hz ?? DEFAULT_A4_HZ

  const targetMidi = direction === 'ascending' ? baseMidi + semitones : baseMidi - semitones
  if (!isValidMidi(targetMidi) || targetMidi < minMidi || targetMidi > maxMidi) return null

  return midiToNoteInfo(targetMidi, preference, a4Hz)
}

// ---------- Piano Keyboard & Audition ----------

export function buildPianoKeys(
  startMidi: number = DEFAULT_PIANO_START_MIDI,
  endMidi: number = DEFAULT_PIANO_END_MIDI,
  preference: AccidentalPreference = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ
): PianoKeyInfo[] {
  if (!isValidMidi(startMidi) || !isValidMidi(endMidi) || startMidi > endMidi) return []
  if (!isValidA4Hz(a4Hz)) return []

  const keys: PianoKeyInfo[] = []
  let whiteCount = 0
  for (let midi = startMidi; midi <= endMidi; midi++) {
    const info = midiToNoteInfo(midi, preference, a4Hz)
    if (!info) continue
    const whiteIndex = info.isBlack ? Math.max(0, whiteCount - 1) : whiteCount
    keys.push({
      midi,
      pitchClass: info.pitchClass,
      isBlack: info.isBlack,
      noteName: info.name,
      displayName: info.displayName,
      pitchName: info.pitchName,
      displayPitchName: info.displayPitchName,
      octave: info.octave,
      solfege: info.solfege,
      freq: info.freq,
      whiteIndex,
    })
    if (!info.isBlack) whiteCount++
  }
  return keys
}

export function buildIntervalSchedule(
  midiA: number,
  midiB: number,
  mode: PlayMode,
  a4Hz: number = DEFAULT_A4_HZ
): AuditionEvent[] {
  const freqA = midiToFreq(midiA, a4Hz)
  const freqB = midiToFreq(midiB, a4Hz)
  if (freqA === null || freqB === null) return []

  if (mode === 'harmonic') {
    return [
      { midi: midiA, freq: freqA, startOffsetSec: 0, durationSec: 1.25, slot: 'both' },
      { midi: midiB, freq: freqB, startOffsetSec: 0, durationSec: 1.25, slot: 'both' },
    ]
  }
  if (mode === 'melodic-reverse') {
    return [
      { midi: midiB, freq: freqB, startOffsetSec: 0, durationSec: 0.65, slot: 'b' },
      { midi: midiA, freq: freqA, startOffsetSec: 0.62, durationSec: 0.85, slot: 'a' },
    ]
  }
  if (mode === 'both') {
    return [
      { midi: midiA, freq: freqA, startOffsetSec: 0, durationSec: 0.58, slot: 'a' },
      { midi: midiB, freq: freqB, startOffsetSec: 0.56, durationSec: 0.62, slot: 'b' },
      { midi: midiA, freq: freqA, startOffsetSec: 1.28, durationSec: 1.15, slot: 'both' },
      { midi: midiB, freq: freqB, startOffsetSec: 1.28, durationSec: 1.15, slot: 'both' },
    ]
  }
  return [
    { midi: midiA, freq: freqA, startOffsetSec: 0, durationSec: 0.65, slot: 'a' },
    { midi: midiB, freq: freqB, startOffsetSec: 0.62, durationSec: 0.85, slot: 'b' },
  ]
}

// ---------- Quiz Generation & Scoring ----------

export function createSeededRng(seed: number): () => number {
  let state = Number.isFinite(seed) ? seed >>> 0 : 0x12345678
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomInt(rng: () => number, min: number, max: number): number {
  const safeMin = Math.ceil(min)
  const safeMax = Math.floor(max)
  if (safeMax <= safeMin) return safeMin
  const u = Math.max(0, Math.min(0.999999999999, rng()))
  return safeMin + Math.floor(u * (safeMax - safeMin + 1))
}

function shuffleImmutable<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i)
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
}

export function createEmptyQuizScore(): QuizScoreState {
  return { total: 0, correct: 0, streak: 0, bestStreak: 0 }
}

export function updateQuizScore(state: QuizScoreState, isCorrect: boolean): QuizScoreState {
  const safeTotal = Number.isInteger(state?.total) && state.total >= 0 ? state.total : 0
  const safeCorrect = Number.isInteger(state?.correct) && state.correct >= 0 ? state.correct : 0
  const safeStreak = Number.isInteger(state?.streak) && state.streak >= 0 ? state.streak : 0
  const safeBest = Number.isInteger(state?.bestStreak) && state.bestStreak >= 0 ? state.bestStreak : 0

  if (isCorrect) {
    const nextStreak = safeStreak + 1
    return {
      total: safeTotal + 1,
      correct: safeCorrect + 1,
      streak: nextStreak,
      bestStreak: Math.max(safeBest, nextStreak),
    }
  }
  return {
    total: safeTotal + 1,
    correct: safeCorrect,
    streak: 0,
    bestStreak: safeBest,
  }
}

export function generateQuizQuestion(
  config: QuizConfig,
  questionId: number = 1,
  rng: () => number = Math.random
): QuizQuestion | null {
  if (!config || !Array.isArray(config.pool)) return null

  const seen = new Set<number>()
  const validPool: IntervalTableEntry[] = []
  for (const s of config.pool) {
    if (!Number.isInteger(s) || seen.has(s)) continue
    const entry = getIntervalBySemitones(s)
    if (entry) {
      seen.add(s)
      validPool.push(entry)
    }
  }
  if (validPool.length < 2) return null

  const rootMin = config.rootMinMidi !== undefined && isValidMidi(config.rootMinMidi) ? config.rootMinMidi : DEFAULT_PIANO_START_MIDI
  const rootMax = config.rootMaxMidi !== undefined && isValidMidi(config.rootMaxMidi) ? config.rootMaxMidi : 72 // C5
  const clampedMin = Math.min(rootMin, rootMax)
  const clampedMax = Math.max(rootMin, rootMax)

  const interval = validPool[randomInt(rng, 0, validPool.length - 1)]

  let direction: QuizQuestionDirection
  if (config.directionMode === 'mixed') {
    const dirs: QuizQuestionDirection[] = ['ascending', 'descending', 'harmonic']
    direction = dirs[randomInt(rng, 0, dirs.length - 1)]
  } else {
    direction = config.directionMode
  }

  let rootMidi: number
  let targetMidi: number

  if (config.fixedRootMidi !== undefined && config.fixedRootMidi !== null && isValidMidi(config.fixedRootMidi)) {
    rootMidi = config.fixedRootMidi
    if (direction === 'descending') {
      targetMidi = rootMidi - interval.semitones
      if (targetMidi < PLAYABLE_MIN_MIDI) {
        direction = 'ascending'
        targetMidi = rootMidi + interval.semitones
      }
    } else {
      targetMidi = rootMidi + interval.semitones
      if (targetMidi > PLAYABLE_MAX_MIDI) {
        direction = 'descending'
        targetMidi = rootMidi - interval.semitones
      }
    }
    if (!isValidMidi(targetMidi) || targetMidi < PLAYABLE_MIN_MIDI || targetMidi > PLAYABLE_MAX_MIDI) {
      return null
    }
  } else {
    const minRoot =
      direction === 'descending'
        ? Math.max(clampedMin, PLAYABLE_MIN_MIDI + interval.semitones)
        : Math.max(clampedMin, PLAYABLE_MIN_MIDI)
    const maxRoot =
      direction === 'descending'
        ? Math.min(clampedMax, PLAYABLE_MAX_MIDI)
        : Math.min(clampedMax, PLAYABLE_MAX_MIDI - interval.semitones)

    if (minRoot > maxRoot) {
      // Fallback to wider playable bounds if configured root window is too tight for compound intervals.
      const fallbackMin = direction === 'descending' ? PLAYABLE_MIN_MIDI + interval.semitones : PLAYABLE_MIN_MIDI
      const fallbackMax = direction === 'descending' ? PLAYABLE_MAX_MIDI : PLAYABLE_MAX_MIDI - interval.semitones
      if (fallbackMin > fallbackMax) return null
      rootMidi = randomInt(rng, fallbackMin, fallbackMax)
    } else {
      rootMidi = randomInt(rng, minRoot, maxRoot)
    }
    targetMidi = direction === 'descending' ? rootMidi - interval.semitones : rootMidi + interval.semitones
  }

  const desiredCount =
    Number.isInteger(config.optionCount) && config.optionCount >= 2
      ? Math.min(config.optionCount, validPool.length)
      : Math.min(4, validPool.length)

  const distractors = shuffleImmutable(
    validPool.filter((entry) => entry.semitones !== interval.semitones),
    rng
  ).slice(0, desiredCount - 1)

  const options = shuffleImmutable([interval, ...distractors], rng)

  return {
    id: questionId,
    rootMidi,
    targetMidi,
    semitones: interval.semitones,
    direction,
    interval,
    options,
  }
}

export function gradeQuizAnswer(
  question: QuizQuestion | null | undefined,
  selectedSemitones: number
): QuizGradeResult | null {
  if (!question || !question.interval) return null
  if (!Number.isInteger(selectedSemitones)) {
    return {
      correct: false,
      selectedSemitones: null,
      expectedSemitones: question.semitones,
      interval: question.interval,
    }
  }
  return {
    correct: selectedSemitones === question.semitones,
    selectedSemitones,
    expectedSemitones: question.semitones,
    interval: question.interval,
  }
}
