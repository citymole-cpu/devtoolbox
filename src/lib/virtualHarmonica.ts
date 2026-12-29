// Pure frontend core logic for Virtual Harmonica (10-hole Richter diatonic).
// Zero external dependencies, zero network requests, zero persistence.

export const HOLE_COUNT = 10
export const MIN_HOLE = 1
export const MAX_HOLE = HOLE_COUNT

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 400
export const MAX_A4_HZ = 480

export const MIN_VOLUME = 0
export const MAX_VOLUME = 1
export const DEFAULT_VOLUME = 0.72

export const MIN_BPM = 50
export const MAX_BPM = 180
export const DEFAULT_BPM = 96

export const MIN_BEND_SEMITONES = 0
export const MAX_BEND_SEMITONES = 3

export type BreathDirection = 'blow' | 'draw'

export type HarmonicaKeyId =
  | 'G'
  | 'Ab'
  | 'A'
  | 'Bb'
  | 'B'
  | 'C'
  | 'Db'
  | 'D'
  | 'Eb'
  | 'E'
  | 'F'
  | 'F#'

export type HarmonicaToneId = 'blues' | 'folk' | 'tremolo' | 'mellow'
export type HarmonicaLabelMode = 'note' | 'solfege' | 'jianpu' | 'key'
export type HarmonicaPlayMode = 'single' | 'chord'

export interface HarmonicaKeyDef {
  id: HarmonicaKeyId
  label: string
  /** Semitone offset relative to standard C harmonica (hole 1 blow = C4 / MIDI 60) */
  semitoneOffset: number
  /** 2nd position (cross harp) root pitch class */
  crossHarpKey: string
  preferFlats: boolean
}

export interface HarmonicaToneConfig {
  id: HarmonicaToneId
  /** Harmonic amplitudes relative to fundamental (indices represent 1st..6th harmonics) */
  harmonics: readonly number[]
  /** Breath noise gain (0..0.3) */
  breathNoiseGain: number
  /** Bandpass center frequency multiplier for breath noise */
  breathFilterHz: number
  /** Subtle detune in cents for second reed (creates tremolo beating when > 0) */
  reedDetuneCents: number
  /** Attack time in seconds */
  attackSec: number
  /** Release time in seconds */
  releaseSec: number
  /** Low-pass warmth filter frequency in Hz */
  warmthCutoffHz: number
  /** Vibrato depth in cents */
  vibratoCents: number
  /** Vibrato rate in Hz */
  vibratoHz: number
}

export interface BaseHoleDef {
  hole: number
  /** Standard C-harp blow MIDI note */
  blowMidi: number
  /** Standard C-harp draw MIDI note */
  drawMidi: number
  /** Keyboard key label for blow action */
  blowKeyLabel: string
  /** Keyboard event.code for blow action */
  blowKeyCode: string
  /** Keyboard key label for draw action */
  drawKeyLabel: string
  /** Keyboard event.code for draw action */
  drawKeyCode: string
}

export interface BendTarget {
  /** Number of semitones lowered from the natural reed note (1, 2, or 3) */
  semitones: number
  /** Notation suffix: ', '', ''' */
  symbol: string
  midi: number
  noteName: string
  pitchClass: string
  solfege: string
  frequencyHz: number
}

export interface HoleNoteInfo {
  hole: number
  breath: BreathDirection
  midi: number
  baseMidi: number
  bendSemitones: number
  noteName: string
  pitchClass: string
  octave: number
  solfege: string
  jianpu: string
  frequencyHz: number
  notation: string
  isBend: boolean
  maxBendSemitones: number
  availableBends: readonly BendTarget[]
  keyLabel: string
  keyCode: string
}

export interface HarmonicaHoleLayout {
  hole: number
  blow: HoleNoteInfo
  draw: HoleNoteInfo
}

export interface ChordAnalysis {
  breath: BreathDirection
  holes: readonly number[]
  notes: readonly HoleNoteInfo[]
  pitchClasses: readonly string[]
  isSingleNote: boolean
  intervalLabel: string | null
  chordName: string | null
  chordQuality: string | null
}

export interface HarmonicaMelodyStep {
  hole: number
  breath: BreathDirection
  bend?: number
  beats: number
  lyricHint?: string
}

export type HarmonicaMelodyId =
  | 'c-major-scale'
  | 'ode-to-joy'
  | 'twinkle'
  | 'oh-susanna'
  | 'when-the-saints'

export interface HarmonicaMelodyDef {
  id: HarmonicaMelodyId
  defaultBpm: number
  steps: readonly HarmonicaMelodyStep[]
}

const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const
const SOLFEGE_SHARP = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'] as const
const SOLFEGE_FLAT = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'] as const
const JIANPU_RELATIVE = ['1', '#1', '2', '#2', '3', '4', '#4', '5', '#5', '6', '#6', '7'] as const

/** Standard low-to-high 10-hole Richter diatonic harmonica keys */
export const HARMONICA_KEYS: readonly HarmonicaKeyDef[] = [
  { id: 'G', label: 'G', semitoneOffset: -5, crossHarpKey: 'D', preferFlats: false },
  { id: 'Ab', label: 'Ab', semitoneOffset: -4, crossHarpKey: 'Eb', preferFlats: true },
  { id: 'A', label: 'A', semitoneOffset: -3, crossHarpKey: 'E', preferFlats: false },
  { id: 'Bb', label: 'Bb', semitoneOffset: -2, crossHarpKey: 'F', preferFlats: true },
  { id: 'B', label: 'B', semitoneOffset: -1, crossHarpKey: 'F#', preferFlats: false },
  { id: 'C', label: 'C', semitoneOffset: 0, crossHarpKey: 'G', preferFlats: false },
  { id: 'Db', label: 'Db', semitoneOffset: 1, crossHarpKey: 'Ab', preferFlats: true },
  { id: 'D', label: 'D', semitoneOffset: 2, crossHarpKey: 'A', preferFlats: false },
  { id: 'Eb', label: 'Eb', semitoneOffset: 3, crossHarpKey: 'Bb', preferFlats: true },
  { id: 'E', label: 'E', semitoneOffset: 4, crossHarpKey: 'B', preferFlats: false },
  { id: 'F', label: 'F', semitoneOffset: 5, crossHarpKey: 'C', preferFlats: true },
  { id: 'F#', label: 'F#', semitoneOffset: 6, crossHarpKey: 'C#', preferFlats: false },
] as const

/**
 * Standard C-major 10-hole Richter layout:
 * Blow: C4 E4 G4 | C5 E5 G5 | C6 E6 G6 C7
 * Draw: D4 G4 B4 | D5 F5 A5 | B5 D6 F6 A6
 */
export const BASE_RICHTER_HOLES: readonly BaseHoleDef[] = [
  { hole: 1, blowMidi: 60, drawMidi: 62, blowKeyLabel: '1', blowKeyCode: 'Digit1', drawKeyLabel: 'Q', drawKeyCode: 'KeyQ' },
  { hole: 2, blowMidi: 64, drawMidi: 67, blowKeyLabel: '2', blowKeyCode: 'Digit2', drawKeyLabel: 'W', drawKeyCode: 'KeyW' },
  { hole: 3, blowMidi: 67, drawMidi: 71, blowKeyLabel: '3', blowKeyCode: 'Digit3', drawKeyLabel: 'E', drawKeyCode: 'KeyE' },
  { hole: 4, blowMidi: 72, drawMidi: 74, blowKeyLabel: '4', blowKeyCode: 'Digit4', drawKeyLabel: 'R', drawKeyCode: 'KeyR' },
  { hole: 5, blowMidi: 76, drawMidi: 77, blowKeyLabel: '5', blowKeyCode: 'Digit5', drawKeyLabel: 'T', drawKeyCode: 'KeyT' },
  { hole: 6, blowMidi: 79, drawMidi: 81, blowKeyLabel: '6', blowKeyCode: 'Digit6', drawKeyLabel: 'Y', drawKeyCode: 'KeyY' },
  { hole: 7, blowMidi: 84, drawMidi: 83, blowKeyLabel: '7', blowKeyCode: 'Digit7', drawKeyLabel: 'U', drawKeyCode: 'KeyU' },
  { hole: 8, blowMidi: 88, drawMidi: 86, blowKeyLabel: '8', blowKeyCode: 'Digit8', drawKeyLabel: 'I', drawKeyCode: 'KeyI' },
  { hole: 9, blowMidi: 91, drawMidi: 89, blowKeyLabel: '9', blowKeyCode: 'Digit9', drawKeyLabel: 'O', drawKeyCode: 'KeyO' },
  { hole: 10, blowMidi: 96, drawMidi: 93, blowKeyLabel: '0', blowKeyCode: 'Digit0', drawKeyLabel: 'P', drawKeyCode: 'KeyP' },
] as const

export const HARMONICA_TONES: Record<HarmonicaToneId, HarmonicaToneConfig> = {
  blues: {
    id: 'blues',
    harmonics: [1.0, 0.52, 0.42, 0.24, 0.16, 0.08],
    breathNoiseGain: 0.09,
    breathFilterHz: 2100,
    reedDetuneCents: 2.5,
    attackSec: 0.022,
    releaseSec: 0.11,
    warmthCutoffHz: 4200,
    vibratoCents: 5,
    vibratoHz: 5.2,
  },
  folk: {
    id: 'folk',
    harmonics: [1.0, 0.36, 0.28, 0.14, 0.07, 0.03],
    breathNoiseGain: 0.06,
    breathFilterHz: 1800,
    reedDetuneCents: 1.5,
    attackSec: 0.03,
    releaseSec: 0.13,
    warmthCutoffHz: 3400,
    vibratoCents: 3,
    vibratoHz: 4.5,
  },
  tremolo: {
    id: 'tremolo',
    harmonics: [1.0, 0.44, 0.35, 0.18, 0.1, 0.05],
    breathNoiseGain: 0.055,
    breathFilterHz: 2400,
    reedDetuneCents: 11,
    attackSec: 0.028,
    releaseSec: 0.14,
    warmthCutoffHz: 4600,
    vibratoCents: 4,
    vibratoHz: 4.8,
  },
  mellow: {
    id: 'mellow',
    harmonics: [1.0, 0.24, 0.14, 0.06, 0.02, 0.01],
    breathNoiseGain: 0.04,
    breathFilterHz: 1500,
    reedDetuneCents: 0.8,
    attackSec: 0.045,
    releaseSec: 0.18,
    warmthCutoffHz: 2200,
    vibratoCents: 2.5,
    vibratoHz: 4.0,
  },
}

/** Public-domain practice melodies written in standard Richter hole/breath notation */
export const HARMONICA_MELODIES: readonly HarmonicaMelodyDef[] = [
  {
    id: 'c-major-scale',
    defaultBpm: 92,
    steps: [
      { hole: 4, breath: 'blow', beats: 1, lyricHint: '1' },
      { hole: 4, breath: 'draw', beats: 1, lyricHint: '2' },
      { hole: 5, breath: 'blow', beats: 1, lyricHint: '3' },
      { hole: 5, breath: 'draw', beats: 1, lyricHint: '4' },
      { hole: 6, breath: 'blow', beats: 1, lyricHint: '5' },
      { hole: 6, breath: 'draw', beats: 1, lyricHint: '6' },
      { hole: 7, breath: 'draw', beats: 1, lyricHint: '7' },
      { hole: 7, breath: 'blow', beats: 2, lyricHint: '1̇' },
      { hole: 7, breath: 'draw', beats: 1, lyricHint: '7' },
      { hole: 6, breath: 'draw', beats: 1, lyricHint: '6' },
      { hole: 6, breath: 'blow', beats: 1, lyricHint: '5' },
      { hole: 5, breath: 'draw', beats: 1, lyricHint: '4' },
      { hole: 5, breath: 'blow', beats: 1, lyricHint: '3' },
      { hole: 4, breath: 'draw', beats: 1, lyricHint: '2' },
      { hole: 4, breath: 'blow', beats: 2, lyricHint: '1' },
    ],
  },
  {
    id: 'ode-to-joy',
    defaultBpm: 112,
    steps: [
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'draw', beats: 1 },
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'draw', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1.5 },
      { hole: 4, breath: 'draw', beats: 0.5 },
      { hole: 4, breath: 'draw', beats: 2 },
    ],
  },
  {
    id: 'twinkle',
    defaultBpm: 100,
    steps: [
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'blow', beats: 2 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'draw', beats: 1 },
      { hole: 4, breath: 'draw', beats: 1 },
      { hole: 4, breath: 'blow', beats: 2 },
    ],
  },
  {
    id: 'oh-susanna',
    defaultBpm: 116,
    steps: [
      { hole: 4, breath: 'blow', beats: 0.5 },
      { hole: 4, breath: 'draw', beats: 0.5 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 6, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'blow', beats: 1.5 },
      { hole: 4, breath: 'draw', beats: 0.5 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'draw', beats: 1 },
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 4, breath: 'draw', beats: 2 },
    ],
  },
  {
    id: 'when-the-saints',
    defaultBpm: 120,
    steps: [
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'blow', beats: 3 },
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'blow', beats: 3 },
      { hole: 4, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'blow', beats: 1 },
      { hole: 5, breath: 'draw', beats: 1 },
      { hole: 6, breath: 'blow', beats: 2 },
      { hole: 5, breath: 'blow', beats: 2 },
      { hole: 4, breath: 'blow', beats: 2 },
      { hole: 5, breath: 'blow', beats: 2 },
      { hole: 4, breath: 'draw', beats: 3 },
    ],
  },
] as const

const KEY_MAP = new Map<string, HarmonicaKeyDef>(HARMONICA_KEYS.map(k => [k.id, k]))

function mod12(n: number): number {
  return ((n % 12) + 12) % 12
}

export function isValidHole(hole: unknown): hole is number {
  return typeof hole === 'number' && Number.isInteger(hole) && hole >= MIN_HOLE && hole <= MAX_HOLE
}

export function isValidBreath(breath: unknown): breath is BreathDirection {
  return breath === 'blow' || breath === 'draw'
}

export function isValidKeyId(keyId: unknown): keyId is HarmonicaKeyId {
  return typeof keyId === 'string' && KEY_MAP.has(keyId)
}

export function getKeyDef(keyId: string): HarmonicaKeyDef | null {
  return KEY_MAP.get(keyId) ?? null
}

export function clampA4Hz(a4Hz: number): number {
  if (!Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  return Math.min(MAX_A4_HZ, Math.max(MIN_A4_HZ, a4Hz))
}

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return DEFAULT_VOLUME
  return Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, volume))
}

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return DEFAULT_BPM
  return Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, bpm)))
}

export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number {
  if (!Number.isFinite(midi)) return Number.NaN
  const ref = clampA4Hz(a4Hz)
  return ref * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function frequencyToMidi(frequencyHz: number, a4Hz: number = DEFAULT_A4_HZ): number {
  if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) return Number.NaN
  const ref = clampA4Hz(a4Hz)
  return A4_MIDI + 12 * Math.log2(frequencyHz / ref)
}

export function formatFrequency(frequencyHz: number): string {
  if (!Number.isFinite(frequencyHz) || frequencyHz <= 0) return '—'
  return frequencyHz >= 1000 ? `${frequencyHz.toFixed(1)} Hz` : `${frequencyHz.toFixed(2)} Hz`
}

export function midiToPitchClass(midi: number, preferFlats = false): string {
  if (!Number.isFinite(midi)) return ''
  const idx = mod12(Math.round(midi))
  return preferFlats ? NOTE_NAMES_FLAT[idx] : NOTE_NAMES_SHARP[idx]
}

export function midiToNoteName(midi: number, preferFlats = false): string {
  if (!Number.isFinite(midi)) return ''
  const rounded = Math.round(midi)
  const octave = Math.floor(rounded / 12) - 1
  return `${midiToPitchClass(rounded, preferFlats)}${octave}`
}

export function midiToSolfege(midi: number, keyOffset = 0, preferFlats = false): string {
  if (!Number.isFinite(midi)) return ''
  const refOffset = Number.isFinite(keyOffset) ? Math.round(keyOffset) : 0
  const idx = mod12(Math.round(midi) - refOffset)
  return preferFlats ? SOLFEGE_FLAT[idx] : SOLFEGE_SHARP[idx]
}

export function midiToJianpu(midi: number, keyOffset = 0): string {
  if (!Number.isFinite(midi)) return ''
  const refOffset = Number.isFinite(keyOffset) ? Math.round(keyOffset) : 0
  const rel = Math.round(midi) - (60 + refOffset)
  const octaveShift = Math.floor(rel / 12)
  const degree = JIANPU_RELATIVE[mod12(rel)]
  if (octaveShift === 0) return degree
  if (octaveShift > 0) return `${degree}${'˙'.repeat(Math.min(octaveShift, 2))}`
  return `${degree}${','.repeat(Math.min(-octaveShift, 2))}`
}

export function formatBendSymbol(semitones: number): string {
  if (!Number.isInteger(semitones) || semitones <= 0) return ''
  return "'".repeat(Math.min(semitones, MAX_BEND_SEMITONES))
}

export function formatHoleNotation(hole: number, breath: BreathDirection, bendSemitones = 0): string {
  if (!isValidHole(hole) || !isValidBreath(breath)) return ''
  const prefix = breath === 'blow' ? '+' : '-'
  const bend = Number.isInteger(bendSemitones) && bendSemitones > 0 ? formatBendSymbol(bendSemitones) : ''
  return `${prefix}${hole}${bend}`
}

/**
 * Pure music-theory Richter bend calculation.
 * A reed can bend downward strictly between the higher reed and the lower reed of the same hole.
 * - Draw bends occur on holes 1–6 (where drawMidi > blowMidi)
 * - Blow bends occur on holes 7–10 (where blowMidi > drawMidi)
 * Only full chromatic semitone targets strictly between both pitches are returned.
 */
export function getMaxBendSemitones(hole: number, breath: BreathDirection): number {
  if (!isValidHole(hole) || !isValidBreath(breath)) return 0
  const def = BASE_RICHTER_HOLES[hole - 1]
  const activeMidi = breath === 'blow' ? def.blowMidi : def.drawMidi
  const otherMidi = breath === 'blow' ? def.drawMidi : def.blowMidi
  const gap = activeMidi - otherMidi
  if (gap < 2) return 0
  return Math.min(MAX_BEND_SEMITONES, gap - 1)
}

export function getAvailableBends(
  hole: number,
  breath: BreathDirection,
  keyId: HarmonicaKeyId = 'C',
  a4Hz: number = DEFAULT_A4_HZ,
): BendTarget[] {
  const key = getKeyDef(keyId)
  if (!key || !isValidHole(hole) || !isValidBreath(breath)) return []
  const maxBend = getMaxBendSemitones(hole, breath)
  if (maxBend <= 0) return []
  const def = BASE_RICHTER_HOLES[hole - 1]
  const baseMidi = (breath === 'blow' ? def.blowMidi : def.drawMidi) + key.semitoneOffset
  const targets: BendTarget[] = []
  for (let s = 1; s <= maxBend; s++) {
    const midi = baseMidi - s
    targets.push({
      semitones: s,
      symbol: formatBendSymbol(s),
      midi,
      noteName: midiToNoteName(midi, true),
      pitchClass: midiToPitchClass(midi, true),
      solfege: midiToSolfege(midi, key.semitoneOffset, true),
      frequencyHz: midiToFrequency(midi, a4Hz),
    })
  }
  return targets
}

/**
 * Returns the pitch info for a hole + breath + optional chromatic bend depth.
 * Invalid inputs return null safely without throwing or mutating state.
 */
export function getHoleNote(
  hole: number,
  breath: BreathDirection,
  keyId: string = 'C',
  bendSemitones = 0,
  a4Hz: number = DEFAULT_A4_HZ,
): HoleNoteInfo | null {
  if (!isValidHole(hole) || !isValidBreath(breath)) return null
  const key = getKeyDef(keyId)
  if (!key) return null
  if (!Number.isFinite(bendSemitones)) return null

  const def = BASE_RICHTER_HOLES[hole - 1]
  const baseMidi = (breath === 'blow' ? def.blowMidi : def.drawMidi) + key.semitoneOffset
  const maxBend = getMaxBendSemitones(hole, breath)
  const clampedBend = Math.max(0, Math.min(maxBend, Math.round(bendSemitones)))
  const midi = baseMidi - clampedBend
  const useFlats = clampedBend > 0 ? true : key.preferFlats

  return {
    hole,
    breath,
    midi,
    baseMidi,
    bendSemitones: clampedBend,
    noteName: midiToNoteName(midi, useFlats),
    pitchClass: midiToPitchClass(midi, useFlats),
    octave: Math.floor(midi / 12) - 1,
    solfege: midiToSolfege(midi, key.semitoneOffset, useFlats),
    jianpu: midiToJianpu(midi, key.semitoneOffset),
    frequencyHz: midiToFrequency(midi, a4Hz),
    notation: formatHoleNotation(hole, breath, clampedBend),
    isBend: clampedBend > 0,
    maxBendSemitones: maxBend,
    availableBends: getAvailableBends(hole, breath, key.id, a4Hz),
    keyLabel: breath === 'blow' ? def.blowKeyLabel : def.drawKeyLabel,
    keyCode: breath === 'blow' ? def.blowKeyCode : def.drawKeyCode,
  }
}

export function buildHarmonicaLayout(
  keyId: string = 'C',
  a4Hz: number = DEFAULT_A4_HZ,
): HarmonicaHoleLayout[] {
  const key = getKeyDef(keyId) ?? getKeyDef('C')!
  const result: HarmonicaHoleLayout[] = []
  for (let hole = MIN_HOLE; hole <= MAX_HOLE; hole++) {
    const blow = getHoleNote(hole, 'blow', key.id, 0, a4Hz)
    const draw = getHoleNote(hole, 'draw', key.id, 0, a4Hz)
    if (blow && draw) {
      result.push({ hole, blow, draw })
    }
  }
  return result
}

/**
 * Given a target hole and play mode ('single' or 'chord'), returns the valid hole list
 * without mutating anything. In 'chord' mode, selects up to 3 adjacent holes centered/anchored cleanly.
 */
export function resolveActiveHoles(hole: number, playMode: HarmonicaPlayMode): number[] {
  if (!isValidHole(hole)) return []
  if (playMode === 'single') return [hole]
  // 3-hole chord block: keep within [1..10]
  if (hole <= 1) return [1, 2, 3]
  if (hole >= MAX_HOLE) return [MAX_HOLE - 2, MAX_HOLE - 1, MAX_HOLE]
  return [hole - 1, hole, hole + 1]
}

const CHORD_PATTERNS: readonly { intervals: readonly number[]; suffix: string; quality: string }[] = [
  { intervals: [0, 4, 7], suffix: '', quality: 'major' },
  { intervals: [0, 3, 7], suffix: 'm', quality: 'minor' },
  { intervals: [0, 3, 6], suffix: 'dim', quality: 'diminished' },
  { intervals: [0, 4, 8], suffix: 'aug', quality: 'augmented' },
  { intervals: [0, 2, 7], suffix: 'sus2', quality: 'sus2' },
  { intervals: [0, 5, 7], suffix: 'sus4', quality: 'sus4' },
  { intervals: [0, 4, 7, 10], suffix: '7', quality: 'dominant7' },
  { intervals: [0, 4, 7, 11], suffix: 'maj7', quality: 'major7' },
  { intervals: [0, 3, 7, 10], suffix: 'm7', quality: 'minor7' },
  { intervals: [0, 3, 6, 9], suffix: 'dim7', quality: 'diminished7' },
  { intervals: [0, 3, 6, 10], suffix: 'm7b5', quality: 'half-diminished7' },
  { intervals: [0, 4, 7, 9], suffix: '6', quality: 'major6' },
  { intervals: [0, 3, 7, 9], suffix: 'm6', quality: 'minor6' },
]

const INTERVAL_NAMES: Record<number, string> = {
  0: 'P1',
  1: 'm2',
  2: 'M2',
  3: 'm3',
  4: 'M3',
  5: 'P4',
  6: 'TT',
  7: 'P5',
  8: 'm6',
  9: 'M6',
  10: 'm7',
  11: 'M7',
}

function sameNumberArray(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

/**
 * Evaluates a single-hole or multi-hole blow/draw selection as a single note, dyad interval, or chord.
 * Pure function; never mutates the input array. Returns null if inputs are invalid.
 */
export function evaluateHarmonicaChord(
  holes: readonly number[],
  breath: BreathDirection,
  keyId: string = 'C',
  bendSemitones = 0,
  a4Hz: number = DEFAULT_A4_HZ,
): ChordAnalysis | null {
  if (!Array.isArray(holes) || !isValidBreath(breath)) return null
  const key = getKeyDef(keyId)
  if (!key) return null

  const uniqueValid = [...new Set(holes.filter(isValidHole))].sort((a, b) => a - b)
  if (uniqueValid.length === 0) return null

  const notes: HoleNoteInfo[] = []
  for (const h of uniqueValid) {
    const info = getHoleNote(h, breath, key.id, uniqueValid.length === 1 ? bendSemitones : 0, a4Hz)
    if (info) notes.push(info)
  }
  if (notes.length === 0) return null

  const uniquePcs = [...new Set(notes.map(n => mod12(n.midi)))].sort((a, b) => a - b)
  const pitchClasses = uniquePcs.map(pc => (key.preferFlats ? NOTE_NAMES_FLAT[pc] : NOTE_NAMES_SHARP[pc]))

  if (uniquePcs.length === 1) {
    return {
      breath,
      holes: uniqueValid,
      notes,
      pitchClasses,
      isSingleNote: true,
      intervalLabel: null,
      chordName: notes[0].noteName,
      chordQuality: 'single',
    }
  }

  if (uniquePcs.length === 2) {
    const sortedMidis = [...notes].map(n => n.midi).sort((a, b) => a - b)
    const span = mod12(sortedMidis[sortedMidis.length - 1] - sortedMidis[0])
    const intervalLabel = INTERVAL_NAMES[span] ?? `${span}st`
    return {
      breath,
      holes: uniqueValid,
      notes,
      pitchClasses,
      isSingleNote: false,
      intervalLabel,
      chordName: null,
      chordQuality: 'interval',
    }
  }

  // Try matching exact triad / seventh chord patterns across all rotations (inversions)
  for (const rootPc of uniquePcs) {
    const relative = uniquePcs.map(pc => mod12(pc - rootPc)).sort((a, b) => a - b)
    for (const pattern of CHORD_PATTERNS) {
      if (sameNumberArray(relative, pattern.intervals)) {
        const rootName = key.preferFlats ? NOTE_NAMES_FLAT[rootPc] : NOTE_NAMES_SHARP[rootPc]
        const bassPc = mod12(Math.min(...notes.map(n => n.midi)))
        const bassName = key.preferFlats ? NOTE_NAMES_FLAT[bassPc] : NOTE_NAMES_SHARP[bassPc]
        const baseName = `${rootName}${pattern.suffix}`
        const chordName = bassPc !== rootPc ? `${baseName}/${bassName}` : baseName
        return {
          breath,
          holes: uniqueValid,
          notes,
          pitchClasses,
          isSingleNote: false,
          intervalLabel: null,
          chordName,
          chordQuality: pattern.quality,
        }
      }
    }
  }

  // Check dominant 9th without root/5th or 4-note partial (e.g. C-harp draw 1-4 = D,G,B -> G major; 7-10 = B,D,F,A -> Bdim/G9)
  return {
    breath,
    holes: uniqueValid,
    notes,
    pitchClasses,
    isSingleNote: false,
    intervalLabel: `${uniquePcs.length} notes`,
    chordName: null,
    chordQuality: 'cluster',
  }
}

export function buildKeyboardBindingMap(): Map<string, { hole: number; breath: BreathDirection }> {
  const map = new Map<string, { hole: number; breath: BreathDirection }>()
  for (const h of BASE_RICHTER_HOLES) {
    map.set(h.blowKeyCode, { hole: h.hole, breath: 'blow' })
    map.set(h.drawKeyCode, { hole: h.hole, breath: 'draw' })
  }
  return map
}

export function getMelodyById(id: string): HarmonicaMelodyDef | null {
  return HARMONICA_MELODIES.find(m => m.id === id) ?? null
}

/**
 * Checks whether a played hole + breath (+ optional bend) matches a melody step.
 */
export function checkMelodyStep(
  step: HarmonicaMelodyStep | null | undefined,
  hole: number,
  breath: BreathDirection,
  bendSemitones = 0,
): boolean {
  if (!step || !isValidHole(hole) || !isValidBreath(breath)) return false
  const expectedBend = typeof step.bend === 'number' && Number.isFinite(step.bend) ? Math.max(0, Math.round(step.bend)) : 0
  const actualBend = Number.isFinite(bendSemitones) ? Math.max(0, Math.round(bendSemitones)) : 0
  return step.hole === hole && step.breath === breath && expectedBend === actualBend
}
