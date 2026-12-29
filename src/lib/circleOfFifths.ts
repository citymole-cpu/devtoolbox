// Pure frontend core logic for Circle of Fifths.
// Zero external dependencies, zero network requests, zero persistence.

export type KeyMode = 'major' | 'minor'
export type CircleDirection = 'fifths' | 'fourths'
export type AccidentalKind = 'none' | 'sharp' | 'flat'
export type ChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'maj7'
  | 'min7'
  | 'dom7'
  | 'm7b5'
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant'
export type SynthTone = 'piano' | 'pluck' | 'pad'

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 415
export const MAX_A4_HZ = 466
export const DEFAULT_BASE_OCTAVE = 4
export const MIN_BASE_OCTAVE = 2
export const MAX_BASE_OCTAVE = 6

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

export const LETTERS: readonly string[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const LETTER_BASE_PC: readonly number[] = [0, 2, 4, 5, 7, 9, 11]

// Standard circle-of-fifths order of sharps and flats.
export const SHARP_ORDER: readonly string[] = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#']
export const FLAT_ORDER: readonly string[] = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb']

// Staff diatonic step offset from the bottom line (0 = bottom line, +1 = next space, ... +8 = top line).
// Treble clef: E4 (0) .. F5 (8). Bass clef: G2 (0) .. A3 (8).
export const TREBLE_SHARP_STEPS: readonly number[] = [8, 5, 9, 6, 3, 7, 4]
export const TREBLE_FLAT_STEPS: readonly number[] = [4, 7, 3, 6, 2, 5, 1]
export const BASS_SHARP_STEPS: readonly number[] = [6, 3, 7, 4, 1, 5, 2]
export const BASS_FLAT_STEPS: readonly number[] = [2, 5, 1, 4, 0, 3, -1]

const SOLFEGE_BY_LETTER: Record<string, string> = {
  C: 'Do',
  D: 'Re',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si',
}

const MAJOR_INTERVALS: readonly number[] = [0, 2, 4, 5, 7, 9, 11]
const NATURAL_MINOR_INTERVALS: readonly number[] = [0, 2, 3, 5, 7, 8, 10]

const MAJOR_MOVABLE_SOLFEGE: readonly string[] = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
const MINOR_MOVABLE_SOLFEGE: readonly string[] = ['La', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol']

const MAJOR_DEGREE_LABELS: readonly string[] = ['1', '2', '3', '4', '5', '6', '7']
const MINOR_DEGREE_LABELS: readonly string[] = ['1', '2', 'b3', '4', '5', 'b6', 'b7']

const MAJOR_INTERVAL_NAMES: readonly string[] = ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'M7']
const MINOR_INTERVAL_NAMES: readonly string[] = ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'm7']

export interface KeySpec {
  readonly id: string
  readonly name: string // ASCII key name, e.g. 'F#', 'Bb'
  readonly mode: KeyMode
  readonly position: number // 0..11 clockwise from C/Am
  readonly pitchClass: number // 0..11
  readonly accidentalCount: number // 0..7
  readonly accidentalKind: AccidentalKind
  readonly signedAccidentals: number // +N sharps, -N flats, 0 none
  readonly enharmonicId: string | null
  readonly isPrimaryEnharmonic: boolean
}

// 15 theoretical major keys (12 positions + 3 enharmonic equivalents: Cb, Gb, C#).
const MAJOR_KEY_SPECS: readonly KeySpec[] = [
  { id: 'C-maj', name: 'C', mode: 'major', position: 0, pitchClass: 0, accidentalCount: 0, accidentalKind: 'none', signedAccidentals: 0, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'G-maj', name: 'G', mode: 'major', position: 1, pitchClass: 7, accidentalCount: 1, accidentalKind: 'sharp', signedAccidentals: 1, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'D-maj', name: 'D', mode: 'major', position: 2, pitchClass: 2, accidentalCount: 2, accidentalKind: 'sharp', signedAccidentals: 2, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'A-maj', name: 'A', mode: 'major', position: 3, pitchClass: 9, accidentalCount: 3, accidentalKind: 'sharp', signedAccidentals: 3, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'E-maj', name: 'E', mode: 'major', position: 4, pitchClass: 4, accidentalCount: 4, accidentalKind: 'sharp', signedAccidentals: 4, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'B-maj', name: 'B', mode: 'major', position: 5, pitchClass: 11, accidentalCount: 5, accidentalKind: 'sharp', signedAccidentals: 5, enharmonicId: 'Cb-maj', isPrimaryEnharmonic: true },
  { id: 'Cb-maj', name: 'Cb', mode: 'major', position: 5, pitchClass: 11, accidentalCount: 7, accidentalKind: 'flat', signedAccidentals: -7, enharmonicId: 'B-maj', isPrimaryEnharmonic: false },
  { id: 'F#-maj', name: 'F#', mode: 'major', position: 6, pitchClass: 6, accidentalCount: 6, accidentalKind: 'sharp', signedAccidentals: 6, enharmonicId: 'Gb-maj', isPrimaryEnharmonic: true },
  { id: 'Gb-maj', name: 'Gb', mode: 'major', position: 6, pitchClass: 6, accidentalCount: 6, accidentalKind: 'flat', signedAccidentals: -6, enharmonicId: 'F#-maj', isPrimaryEnharmonic: false },
  { id: 'Db-maj', name: 'Db', mode: 'major', position: 7, pitchClass: 1, accidentalCount: 5, accidentalKind: 'flat', signedAccidentals: -5, enharmonicId: 'C#-maj', isPrimaryEnharmonic: true },
  { id: 'C#-maj', name: 'C#', mode: 'major', position: 7, pitchClass: 1, accidentalCount: 7, accidentalKind: 'sharp', signedAccidentals: 7, enharmonicId: 'Db-maj', isPrimaryEnharmonic: false },
  { id: 'Ab-maj', name: 'Ab', mode: 'major', position: 8, pitchClass: 8, accidentalCount: 4, accidentalKind: 'flat', signedAccidentals: -4, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'Eb-maj', name: 'Eb', mode: 'major', position: 9, pitchClass: 3, accidentalCount: 3, accidentalKind: 'flat', signedAccidentals: -3, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'Bb-maj', name: 'Bb', mode: 'major', position: 10, pitchClass: 10, accidentalCount: 2, accidentalKind: 'flat', signedAccidentals: -2, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'F-maj', name: 'F', mode: 'major', position: 11, pitchClass: 5, accidentalCount: 1, accidentalKind: 'flat', signedAccidentals: -1, enharmonicId: null, isPrimaryEnharmonic: true },
]

// 15 theoretical natural minor keys (12 positions + 3 enharmonic equivalents: Abm, Ebm, A#m).
const MINOR_KEY_SPECS: readonly KeySpec[] = [
  { id: 'A-min', name: 'A', mode: 'minor', position: 0, pitchClass: 9, accidentalCount: 0, accidentalKind: 'none', signedAccidentals: 0, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'E-min', name: 'E', mode: 'minor', position: 1, pitchClass: 4, accidentalCount: 1, accidentalKind: 'sharp', signedAccidentals: 1, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'B-min', name: 'B', mode: 'minor', position: 2, pitchClass: 11, accidentalCount: 2, accidentalKind: 'sharp', signedAccidentals: 2, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'F#-min', name: 'F#', mode: 'minor', position: 3, pitchClass: 6, accidentalCount: 3, accidentalKind: 'sharp', signedAccidentals: 3, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'C#-min', name: 'C#', mode: 'minor', position: 4, pitchClass: 1, accidentalCount: 4, accidentalKind: 'sharp', signedAccidentals: 4, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'G#-min', name: 'G#', mode: 'minor', position: 5, pitchClass: 8, accidentalCount: 5, accidentalKind: 'sharp', signedAccidentals: 5, enharmonicId: 'Ab-min', isPrimaryEnharmonic: true },
  { id: 'Ab-min', name: 'Ab', mode: 'minor', position: 5, pitchClass: 8, accidentalCount: 7, accidentalKind: 'flat', signedAccidentals: -7, enharmonicId: 'G#-min', isPrimaryEnharmonic: false },
  { id: 'D#-min', name: 'D#', mode: 'minor', position: 6, pitchClass: 3, accidentalCount: 6, accidentalKind: 'sharp', signedAccidentals: 6, enharmonicId: 'Eb-min', isPrimaryEnharmonic: true },
  { id: 'Eb-min', name: 'Eb', mode: 'minor', position: 6, pitchClass: 3, accidentalCount: 6, accidentalKind: 'flat', signedAccidentals: -6, enharmonicId: 'D#-min', isPrimaryEnharmonic: false },
  { id: 'Bb-min', name: 'Bb', mode: 'minor', position: 7, pitchClass: 10, accidentalCount: 5, accidentalKind: 'flat', signedAccidentals: -5, enharmonicId: 'A#-min', isPrimaryEnharmonic: true },
  { id: 'A#-min', name: 'A#', mode: 'minor', position: 7, pitchClass: 10, accidentalCount: 7, accidentalKind: 'sharp', signedAccidentals: 7, enharmonicId: 'Bb-min', isPrimaryEnharmonic: false },
  { id: 'F-min', name: 'F', mode: 'minor', position: 8, pitchClass: 5, accidentalCount: 4, accidentalKind: 'flat', signedAccidentals: -4, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'C-min', name: 'C', mode: 'minor', position: 9, pitchClass: 0, accidentalCount: 3, accidentalKind: 'flat', signedAccidentals: -3, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'G-min', name: 'G', mode: 'minor', position: 10, pitchClass: 7, accidentalCount: 2, accidentalKind: 'flat', signedAccidentals: -2, enharmonicId: null, isPrimaryEnharmonic: true },
  { id: 'D-min', name: 'D', mode: 'minor', position: 11, pitchClass: 2, accidentalCount: 1, accidentalKind: 'flat', signedAccidentals: -1, enharmonicId: null, isPrimaryEnharmonic: true },
]

export const ALL_KEY_SPECS: readonly KeySpec[] = [...MAJOR_KEY_SPECS, ...MINOR_KEY_SPECS]

const KEY_SPEC_BY_ID: ReadonlyMap<string, KeySpec> = new Map(
  ALL_KEY_SPECS.map((k) => [k.id, k])
)

export interface CirclePositionNode {
  readonly position: number // 0..11
  readonly major: KeySpec
  readonly minor: KeySpec
  readonly majorEnharmonic: KeySpec | null
  readonly minorEnharmonic: KeySpec | null
}

export interface ScaleNoteInfo {
  readonly degree: number // 1..7
  readonly degreeLabel: string
  readonly intervalName: string
  readonly semitones: number
  readonly noteName: string // ASCII, e.g. 'E#', 'Cb'
  readonly displayName: string // Unicode glyph, e.g. 'E♯', 'C♭'
  readonly pitchClass: number // 0..11
  readonly midi: number
  readonly freq: number
  readonly fixedSolfege: string
  readonly movableSolfege: string
}

export interface DiatonicChordInfo {
  readonly degree: number // 1..7
  readonly roman: string
  readonly root: string
  readonly rootDisplay: string
  readonly rootPitchClass: number
  readonly quality: ChordQuality
  readonly symbol: string
  readonly displaySymbol: string
  readonly harmonicFunction: HarmonicFunction
  readonly notes: readonly string[]
  readonly displayNotes: readonly string[]
  readonly pitchClasses: readonly number[]
  readonly midiNotes: readonly number[]
}

export interface ChordProgressionInfo {
  readonly id: string
  readonly nameKey: string
  readonly degrees: readonly number[] // 1-indexed degrees
  readonly romans: readonly string[]
  readonly chords: readonly DiatonicChordInfo[]
}

export interface KeySignatureDetail {
  readonly count: number
  readonly kind: AccidentalKind
  readonly signed: number
  readonly accidentals: readonly string[]
  readonly displayAccidentals: readonly string[]
  readonly trebleSteps: readonly number[]
  readonly bassSteps: readonly number[]
}

export interface KeyNeighborIds {
  readonly relativeId: string
  readonly parallelId: string | null
  readonly subdominantId: string // IV (major) or iv (minor)
  readonly dominantId: string // V (major) or v (minor)
  readonly subdominantRelativeId: string
  readonly dominantRelativeId: string
  readonly neighborPositions: readonly number[]
}

export interface KeyDetails {
  readonly spec: KeySpec
  readonly displayName: string // e.g. 'C', 'F♯', 'Am', 'B♭m'
  readonly shortLabel: string // e.g. 'C', 'F♯', 'Am'
  readonly enharmonic: KeySpec | null
  readonly signature: KeySignatureDetail
  readonly scale: readonly ScaleNoteInfo[]
  readonly octaveNote: ScaleNoteInfo
  readonly triads: readonly DiatonicChordInfo[]
  readonly sevenths: readonly DiatonicChordInfo[]
  readonly progressions: readonly ChordProgressionInfo[]
  readonly neighbors: KeyNeighborIds
}

export interface PianoKeyInfo {
  readonly midi: number
  readonly pitchClass: number
  readonly isBlack: boolean
  readonly noteName: string
  readonly displayName: string
  readonly octave: number
  readonly freq: number
  readonly whiteIndex: number // 0..whiteCount-1 for white keys; left white key index for black keys
}

export interface AuditionEvent {
  readonly midi: number
  readonly freq: number
  readonly startOffsetSec: number
  readonly durationSec: number
  readonly stepIndex: number
}

// ---------- Basic Music Math ----------

export function normalizePitchClass(pc: number): number | null {
  if (!Number.isFinite(pc)) return null
  const rounded = Math.round(pc)
  if (Math.abs(rounded - pc) > 1e-9) return null
  return ((rounded % 12) + 12) % 12
}

export function normalizeCirclePosition(pos: number): number | null {
  if (!Number.isFinite(pos)) return null
  const rounded = Math.round(pos)
  if (Math.abs(rounded - pos) > 1e-9) return null
  return ((rounded % 12) + 12) % 12
}

export function clampA4Hz(a4Hz: number): number {
  if (!Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  return Math.min(MAX_A4_HZ, Math.max(MIN_A4_HZ, a4Hz))
}

export function clampOctave(octave: number): number {
  if (!Number.isFinite(octave)) return DEFAULT_BASE_OCTAVE
  return Math.min(MAX_BASE_OCTAVE, Math.max(MIN_BASE_OCTAVE, Math.round(octave)))
}

export function midiToFreq(midi: number, a4Hz: number = DEFAULT_A4_HZ): number {
  if (!Number.isFinite(midi)) return Number.NaN
  const safeA4 = clampA4Hz(a4Hz)
  return safeA4 * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function formatNoteGlyph(note: string): string {
  if (typeof note !== 'string') return ''
  return note
    .replace(/bb/g, '𝄫')
    .replace(/##/g, '𝄪')
    .replace(/#/g, '♯')
    .replace(/([A-G])b/g, '$1♭')
}

export function formatChordDisplay(symbol: string): string {
  if (typeof symbol !== 'string') return ''
  const match = symbol.match(/^([A-G](?:##|bb|#|b)?)(.*)$/)
  if (!match) return symbol
  return `${formatNoteGlyph(match[1])}${match[2]}`
}

export function formatKeyDisplay(spec: KeySpec): string {
  const root = formatNoteGlyph(spec.name)
  return spec.mode === 'minor' ? `${root}m` : root
}

export function parseNoteName(input: string): {
  letter: string
  accidental: number
  pitchClass: number
} | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim().replace(/♯/g, '#').replace(/♭/g, 'b')
  const match = trimmed.match(/^([A-Ga-g])(#|b)?$/)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const idx = LETTERS.indexOf(letter)
  if (idx < 0) return null
  const accStr = match[2] ?? ''
  const accidental = accStr === '#' ? 1 : accStr === 'b' ? -1 : 0
  const pitchClass = (((LETTER_BASE_PC[idx] + accidental) % 12) + 12) % 12
  return { letter, accidental, pitchClass }
}

function accidentalSuffix(delta: number): string {
  if (delta === 0) return ''
  if (delta === 1) return '#'
  if (delta === 2) return '##'
  if (delta === -1) return 'b'
  if (delta === -2) return 'bb'
  return ''
}

function spellPitchWithLetter(letter: string, targetPitchClass: number): string {
  const idx = LETTERS.indexOf(letter)
  const basePc = LETTER_BASE_PC[idx]
  let delta = (((targetPitchClass - basePc) % 12) + 12) % 12
  if (delta > 6) delta -= 12
  return `${letter}${accidentalSuffix(delta)}`
}

function fixedSolfegeForNote(noteName: string): string {
  const letter = noteName.charAt(0).toUpperCase()
  const base = SOLFEGE_BY_LETTER[letter] ?? letter
  const suffix = noteName.slice(1).replace(/#/g, '♯').replace(/b/g, '♭')
  return `${base}${suffix}`
}

// ---------- Circle Ordering & Lookup ----------

export function getCirclePositions(direction: CircleDirection = 'fifths'): CirclePositionNode[] {
  const nodes: CirclePositionNode[] = []
  for (let i = 0; i < 12; i++) {
    const pos = direction === 'fourths' ? ((12 - i) % 12) : i
    const major = MAJOR_KEY_SPECS.find((k) => k.position === pos && k.isPrimaryEnharmonic)!
    const minor = MINOR_KEY_SPECS.find((k) => k.position === pos && k.isPrimaryEnharmonic)!
    const majorEnharmonic =
      MAJOR_KEY_SPECS.find((k) => k.position === pos && !k.isPrimaryEnharmonic) ?? null
    const minorEnharmonic =
      MINOR_KEY_SPECS.find((k) => k.position === pos && !k.isPrimaryEnharmonic) ?? null
    nodes.push({ position: pos, major, minor, majorEnharmonic, minorEnharmonic })
  }
  return nodes
}

export function getAllKeySpecs(mode?: KeyMode): KeySpec[] {
  if (mode === 'major') return [...MAJOR_KEY_SPECS]
  if (mode === 'minor') return [...MINOR_KEY_SPECS]
  return [...ALL_KEY_SPECS]
}

export function getKeySpecById(id: string): KeySpec | null {
  if (typeof id !== 'string') return null
  return KEY_SPEC_BY_ID.get(id.trim()) ?? null
}

/**
 * Resolve a user-supplied key name (e.g. "C", "F#", "Gb", "Am", "Bbm", "f# minor")
 * to its canonical KeySpec. Returns null for invalid input.
 */
export function findKeySpec(query: string, fallbackMode?: KeyMode): KeySpec | null {
  if (typeof query !== 'string') return null
  const normalized = query
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
  if (!normalized) return null

  const byId = KEY_SPEC_BY_ID.get(normalized)
  if (byId) return byId

  const match = normalized.match(/^([A-Ga-g])(#|b)?(?:\s*(m|min|minor|maj|major))?$/i)
  if (!match) return null

  const letter = match[1].toUpperCase()
  const acc = match[2] ?? ''
  const modeRaw = (match[3] ?? '').toLowerCase()
  const mode: KeyMode =
    modeRaw === 'm' || modeRaw === 'min' || modeRaw === 'minor'
      ? 'minor'
      : modeRaw === 'maj' || modeRaw === 'major'
        ? 'major'
        : fallbackMode ?? 'major'

  const candidateName = `${letter}${acc}`
  const pool = mode === 'major' ? MAJOR_KEY_SPECS : MINOR_KEY_SPECS
  return pool.find((k) => k.name === candidateName) ?? null
}

export function getRelativeKey(spec: KeySpec): KeySpec | null {
  if (!spec) return null
  const targetMode: KeyMode = spec.mode === 'major' ? 'minor' : 'major'
  const pool = targetMode === 'major' ? MAJOR_KEY_SPECS : MINOR_KEY_SPECS
  // Match by exact accidental signed count when possible so Gb <-> Ebm, F# <-> D#m, Cb <-> Abm, B <-> G#m.
  const exact = pool.find((k) => k.signedAccidentals === spec.signedAccidentals)
  if (exact) return exact
  return pool.find((k) => k.position === spec.position && k.isPrimaryEnharmonic) ?? null
}

export function getParallelKey(spec: KeySpec): KeySpec | null {
  if (!spec) return null
  const targetMode: KeyMode = spec.mode === 'major' ? 'minor' : 'major'
  const pool = targetMode === 'major' ? MAJOR_KEY_SPECS : MINOR_KEY_SPECS
  // Prefer same tonic name first (C -> Cm, F# -> F#m, Bb -> Bbm).
  const byName = pool.find((k) => k.name === spec.name)
  if (byName) return byName
  // Fallback to primary enharmonic of same pitch class (e.g. Cb major -> B minor, Db minor doesn't exist -> C#m).
  return pool.find((k) => k.pitchClass === spec.pitchClass && k.isPrimaryEnharmonic) ?? null
}

export function getKeySignature(spec: KeySpec): KeySignatureDetail {
  const count = spec.accidentalCount
  const kind = spec.accidentalKind
  const accidentals =
    kind === 'sharp'
      ? SHARP_ORDER.slice(0, count)
      : kind === 'flat'
        ? FLAT_ORDER.slice(0, count)
        : []
  const trebleSteps =
    kind === 'sharp'
      ? TREBLE_SHARP_STEPS.slice(0, count)
      : kind === 'flat'
        ? TREBLE_FLAT_STEPS.slice(0, count)
        : []
  const bassSteps =
    kind === 'sharp'
      ? BASS_SHARP_STEPS.slice(0, count)
      : kind === 'flat'
        ? BASS_FLAT_STEPS.slice(0, count)
        : []

  return {
    count,
    kind,
    signed: spec.signedAccidentals,
    accidentals,
    displayAccidentals: accidentals.map(formatNoteGlyph),
    trebleSteps,
    bassSteps,
  }
}

export function stepCircleKey(spec: KeySpec, deltaSteps: number): KeySpec | null {
  if (!spec || !Number.isFinite(deltaSteps)) return null
  const nextPos = normalizeCirclePosition(spec.position + deltaSteps)
  if (nextPos === null) return null
  const pool = spec.mode === 'major' ? MAJOR_KEY_SPECS : MINOR_KEY_SPECS
  return pool.find((k) => k.position === nextPos && k.isPrimaryEnharmonic) ?? null
}

// ---------- Scale & Diatonic Chords ----------

const MAJOR_TRIAD_QUALITIES: readonly ChordQuality[] = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim']
const MAJOR_TRIAD_ROMANS: readonly string[] = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
const MAJOR_SEVENTH_QUALITIES: readonly ChordQuality[] = ['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'm7b5']
const MAJOR_SEVENTH_ROMANS: readonly string[] = ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7']
const MAJOR_FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic',
  'subdominant',
  'tonic',
  'subdominant',
  'dominant',
  'tonic',
  'dominant',
]

const MINOR_TRIAD_QUALITIES: readonly ChordQuality[] = ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj']
const MINOR_TRIAD_ROMANS: readonly string[] = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']
const MINOR_SEVENTH_QUALITIES: readonly ChordQuality[] = ['min7', 'm7b5', 'maj7', 'min7', 'min7', 'maj7', 'dom7']
const MINOR_SEVENTH_ROMANS: readonly string[] = ['i7', 'iiø7', 'IIImaj7', 'iv7', 'v7', 'VImaj7', 'VII7']
const MINOR_FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic',
  'subdominant',
  'tonic',
  'subdominant',
  'dominant',
  'subdominant',
  'dominant',
]

function chordSuffix(quality: ChordQuality): string {
  switch (quality) {
    case 'maj':
      return ''
    case 'min':
      return 'm'
    case 'dim':
      return 'dim'
    case 'aug':
      return 'aug'
    case 'maj7':
      return 'maj7'
    case 'min7':
      return 'm7'
    case 'dom7':
      return '7'
    case 'm7b5':
      return 'm7b5'
  }
}

function buildDiatonicChords(
  scale: readonly ScaleNoteInfo[],
  mode: KeyMode,
  isSeventh: boolean
): DiatonicChordInfo[] {
  const qualities =
    mode === 'major'
      ? isSeventh
        ? MAJOR_SEVENTH_QUALITIES
        : MAJOR_TRIAD_QUALITIES
      : isSeventh
        ? MINOR_SEVENTH_QUALITIES
        : MINOR_TRIAD_QUALITIES
  const romans =
    mode === 'major'
      ? isSeventh
        ? MAJOR_SEVENTH_ROMANS
        : MAJOR_TRIAD_ROMANS
      : isSeventh
        ? MINOR_SEVENTH_ROMANS
        : MINOR_TRIAD_ROMANS
  const functions = mode === 'major' ? MAJOR_FUNCTIONS : MINOR_FUNCTIONS

  const chordStepOffsets = isSeventh ? [0, 2, 4, 6] : [0, 2, 4]

  return scale.map((rootNote, idx) => {
    const quality = qualities[idx]
    const symbol = `${rootNote.noteName}${chordSuffix(quality)}`
    const notes: string[] = []
    const pitchClasses: number[] = []
    const midiNotes: number[] = []

    for (const step of chordStepOffsets) {
      const targetIdx = idx + step
      const wrapped = targetIdx % 7
      const octaveBoost = Math.floor(targetIdx / 7)
      const n = scale[wrapped]
      notes.push(n.noteName)
      pitchClasses.push(n.pitchClass)
      midiNotes.push(n.midi + octaveBoost * 12)
    }

    return {
      degree: idx + 1,
      roman: romans[idx],
      root: rootNote.noteName,
      rootDisplay: rootNote.displayName,
      rootPitchClass: rootNote.pitchClass,
      quality,
      symbol,
      displaySymbol: formatChordDisplay(symbol),
      harmonicFunction: functions[idx],
      notes,
      displayNotes: notes.map(formatNoteGlyph),
      pitchClasses,
      midiNotes,
    }
  })
}

const MAJOR_PROGRESSIONS: readonly { id: string; nameKey: string; degrees: readonly number[] }[] = [
  { id: 'pop', nameKey: 'progPop', degrees: [1, 5, 6, 4] },
  { id: 'classic', nameKey: 'progClassic', degrees: [1, 4, 5, 1] },
  { id: 'jazz', nameKey: 'progJazz', degrees: [2, 5, 1] },
  { id: 'canon', nameKey: 'progCanon', degrees: [1, 5, 6, 3, 4, 1, 4, 5] },
]

const MINOR_PROGRESSIONS: readonly { id: string; nameKey: string; degrees: readonly number[] }[] = [
  { id: 'andalusian', nameKey: 'progEpic', degrees: [1, 6, 3, 7] },
  { id: 'minorClassic', nameKey: 'progMinorClassic', degrees: [1, 4, 5, 1] },
  { id: 'lament', nameKey: 'progLament', degrees: [1, 7, 6, 5] },
  { id: 'ballad', nameKey: 'progMinorBallad', degrees: [1, 4, 7, 3] },
]

export function getKeyDetails(
  keyIdOrSpec: string | KeySpec,
  baseOctave: number = DEFAULT_BASE_OCTAVE,
  a4Hz: number = DEFAULT_A4_HZ
): KeyDetails | null {
  const spec = typeof keyIdOrSpec === 'string' ? getKeySpecById(keyIdOrSpec) : keyIdOrSpec
  if (!spec || !KEY_SPEC_BY_ID.has(spec.id)) return null

  const safeOctave = clampOctave(baseOctave)
  const safeA4 = clampA4Hz(a4Hz)

  const intervals = spec.mode === 'major' ? MAJOR_INTERVALS : NATURAL_MINOR_INTERVALS
  const degreeLabels = spec.mode === 'major' ? MAJOR_DEGREE_LABELS : MINOR_DEGREE_LABELS
  const intervalNames = spec.mode === 'major' ? MAJOR_INTERVAL_NAMES : MINOR_INTERVAL_NAMES
  const movableList = spec.mode === 'major' ? MAJOR_MOVABLE_SOLFEGE : MINOR_MOVABLE_SOLFEGE

  const tonicLetter = spec.name.charAt(0).toUpperCase()
  const tonicLetterIdx = LETTERS.indexOf(tonicLetter)
  if (tonicLetterIdx < 0) return null

  // Compute root MIDI near safeOctave. For pitch classes >= 9 (A, Bb, B) in major/minor keep natural octave.
  const rootMidi = (safeOctave + 1) * 12 + spec.pitchClass

  const scale: ScaleNoteInfo[] = intervals.map((semi, i) => {
    const letter = LETTERS[(tonicLetterIdx + i) % 7]
    const pc = (spec.pitchClass + semi) % 12
    const noteName = spellPitchWithLetter(letter, pc)
    const midi = rootMidi + semi
    return {
      degree: i + 1,
      degreeLabel: degreeLabels[i],
      intervalName: intervalNames[i],
      semitones: semi,
      noteName,
      displayName: formatNoteGlyph(noteName),
      pitchClass: pc,
      midi,
      freq: midiToFreq(midi, safeA4),
      fixedSolfege: fixedSolfegeForNote(noteName),
      movableSolfege: movableList[i],
    }
  })

  const octaveMidi = rootMidi + 12
  const octaveNote: ScaleNoteInfo = {
    degree: 8,
    degreeLabel: '8',
    intervalName: 'P8',
    semitones: 12,
    noteName: scale[0].noteName,
    displayName: scale[0].displayName,
    pitchClass: scale[0].pitchClass,
    midi: octaveMidi,
    freq: midiToFreq(octaveMidi, safeA4),
    fixedSolfege: scale[0].fixedSolfege,
    movableSolfege: scale[0].movableSolfege,
  }

  const triads = buildDiatonicChords(scale, spec.mode, false)
  const sevenths = buildDiatonicChords(scale, spec.mode, true)

  const progTemplates = spec.mode === 'major' ? MAJOR_PROGRESSIONS : MINOR_PROGRESSIONS
  const progressions: ChordProgressionInfo[] = progTemplates.map((tpl) => {
    const chords = tpl.degrees.map((d) => triads[d - 1])
    return {
      id: tpl.id,
      nameKey: tpl.nameKey,
      degrees: tpl.degrees,
      romans: chords.map((c) => c.roman),
      chords,
    }
  })

  const relative = getRelativeKey(spec)!
  const parallel = getParallelKey(spec)
  const subdominant = stepCircleKey(spec, -1)!
  const dominant = stepCircleKey(spec, 1)!
  const subdominantRelative = getRelativeKey(subdominant)!
  const dominantRelative = getRelativeKey(dominant)!

  const neighbors: KeyNeighborIds = {
    relativeId: relative.id,
    parallelId: parallel ? parallel.id : null,
    subdominantId: subdominant.id,
    dominantId: dominant.id,
    subdominantRelativeId: subdominantRelative.id,
    dominantRelativeId: dominantRelative.id,
    neighborPositions: [
      normalizeCirclePosition(spec.position - 1)!,
      spec.position,
      normalizeCirclePosition(spec.position + 1)!,
    ],
  }

  return {
    spec,
    displayName: formatKeyDisplay(spec),
    shortLabel: formatKeyDisplay(spec),
    enharmonic: spec.enharmonicId ? getKeySpecById(spec.enharmonicId) : null,
    signature: getKeySignature(spec),
    scale,
    octaveNote,
    triads,
    sevenths,
    progressions,
    neighbors,
  }
}

// ---------- Piano Keyboard Helper ----------

const BLACK_PCS: ReadonlySet<number> = new Set([1, 3, 6, 8, 10])

export function buildPianoKeys(
  startOctave: number = DEFAULT_BASE_OCTAVE,
  octaveCount: number = 2,
  preferFlats: boolean = false,
  a4Hz: number = DEFAULT_A4_HZ
): PianoKeyInfo[] {
  const safeStart = clampOctave(startOctave)
  const safeCount = Number.isFinite(octaveCount) ? Math.min(3, Math.max(1, Math.round(octaveCount))) : 2
  const safeA4 = clampA4Hz(a4Hz)

  const startMidi = (safeStart + 1) * 12 // C of safeStart
  const endMidi = startMidi + safeCount * 12 // include top C
  const names = preferFlats ? FLAT_NAMES : SHARP_NAMES
  const keys: PianoKeyInfo[] = []
  let whiteIdx = -1

  for (let midi = startMidi; midi <= endMidi; midi++) {
    const pc = ((midi % 12) + 12) % 12
    const isBlack = BLACK_PCS.has(pc)
    if (!isBlack) whiteIdx++
    const noteName = names[pc]
    const octave = Math.floor(midi / 12) - 1
    keys.push({
      midi,
      pitchClass: pc,
      isBlack,
      noteName,
      displayName: formatNoteGlyph(noteName),
      octave,
      freq: midiToFreq(midi, safeA4),
      whiteIndex: Math.max(0, whiteIdx),
    })
  }

  return keys
}

// ---------- Audition Schedules ----------

export function buildScaleSchedule(
  details: KeyDetails,
  mode: 'ascending' | 'updown' = 'ascending',
  stepDurationSec: number = 0.28
): AuditionEvent[] {
  if (!details || !Number.isFinite(stepDurationSec) || stepDurationSec <= 0) return []
  const asc = [...details.scale, details.octaveNote]
  const notes =
    mode === 'updown' ? [...asc, ...asc.slice(0, -1).reverse()] : asc
  return notes.map((n, i) => ({
    midi: n.midi,
    freq: n.freq,
    startOffsetSec: i * stepDurationSec,
    durationSec: stepDurationSec * 1.15,
    stepIndex: i,
  }))
}

export function buildChordSchedule(
  midiNotes: readonly number[],
  a4Hz: number = DEFAULT_A4_HZ,
  arpeggiate: boolean = false,
  durationSec: number = 1.25
): AuditionEvent[] {
  if (!Array.isArray(midiNotes) || midiNotes.length === 0) return []
  const safeDur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 1.25
  const events: AuditionEvent[] = []
  midiNotes.forEach((midi, i) => {
    const freq = midiToFreq(midi, a4Hz)
    if (!Number.isFinite(freq)) return
    events.push({
      midi,
      freq,
      startOffsetSec: arpeggiate ? i * 0.14 : 0,
      durationSec: arpeggiate ? Math.max(0.45, safeDur - i * 0.08) : safeDur,
      stepIndex: i,
    })
  })
  return events
}

export function buildProgressionSchedule(
  progression: ChordProgressionInfo,
  a4Hz: number = DEFAULT_A4_HZ,
  chordDurationSec: number = 0.9
): AuditionEvent[] {
  if (!progression || !Array.isArray(progression.chords) || progression.chords.length === 0) {
    return []
  }
  const safeDur = Number.isFinite(chordDurationSec) && chordDurationSec > 0 ? chordDurationSec : 0.9
  const events: AuditionEvent[] = []
  progression.chords.forEach((chord, chordIdx) => {
    const baseOffset = chordIdx * safeDur
    for (const midi of chord.midiNotes) {
      const freq = midiToFreq(midi, a4Hz)
      if (!Number.isFinite(freq)) continue
      events.push({
        midi,
        freq,
        startOffsetSec: baseOffset,
        durationSec: safeDur * 0.92,
        stepIndex: chordIdx,
      })
    }
  })
  return events
}
