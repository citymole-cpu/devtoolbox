// Pure frontend core logic for Note Frequency Calculator (音高频率计算器 / 音名周波数計算機).
// 12-tone equal temperament (12-TET): f = A4 * 2^((midi - 69) / 12)
// Wavelength uses speed of sound = 343 m/s (dry air at ~20°C).
// Zero external dependencies, zero network requests, zero persistence.

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 220
export const MAX_A4_HZ = 880
export const REFERENCE_A4_PRESETS: readonly number[] = [415, 432, 440, 442, 444] as const

export const MIN_MIDI = 0 // C-1 (~8.18 Hz at A4=440)
export const MAX_MIDI = 127 // G9 (~12543.85 Hz at A4=440)

export const PIANO_MIN_MIDI = 21 // A0 (27.5 Hz)
export const PIANO_MAX_MIDI = 108 // C8 (~4186.01 Hz)

export const AUDIBLE_MIN_HZ = 20
export const AUDIBLE_MAX_HZ = 20000

/** Minimum / maximum accepted frequency input (Hz) for conversion. */
export const MIN_FREQ_HZ = 8
export const MAX_FREQ_HZ = 20000

/** Speed of sound assumption in meters per second (dry air at ~20°C). */
export const SPEED_OF_SOUND_M_S = 343

export const MIN_OCTAVE = -1
export const MAX_OCTAVE = 9

export type AccidentalPreference = 'sharp' | 'flat'

export const NOTE_NAMES_SHARP: readonly string[] = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const

export const NOTE_NAMES_FLAT: readonly string[] = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
] as const

export const NOTE_DISPLAY_SHARP: readonly string[] = [
  'C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B',
] as const

export const NOTE_DISPLAY_FLAT: readonly string[] = [
  'C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B',
] as const

const NATURAL_SEMITONE_MAP: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

export interface NoteParts {
  midi: number
  pitchClass: number // 0..11
  octave: number // -1..9
  nameSharp: string // ASCII e.g. C#4
  nameFlat: string // ASCII e.g. Db4
  displaySharp: string // Unicode e.g. C♯4
  displayFlat: string // Unicode e.g. D♭4
  isAccidental: boolean
}

export interface NearestNoteResult extends NoteParts {
  exactMidi: number
  targetFrequencyHz: number
  /** Deviation from the nearest equal-temperament semitone in cents (-50, +50]. */
  cents: number
  inAudibleRange: boolean
  inPianoRange: boolean
  inMidiRange: boolean
}

export interface FrequencyAnalysis {
  frequencyHz: number
  a4Hz: number
  periodMs: number
  wavelengthM: number
  wavelengthCm: number
  nearestNote: NearestNoteResult
}

export interface ReferenceNoteRow extends NoteParts {
  frequencyHz: number
  wavelengthM: number
  periodMs: number
  isA4: boolean
  isMiddleC: boolean
}

export interface QuickPreset {
  id: string
  midi: number
  label: string
}

export const QUICK_NOTE_PRESETS: readonly QuickPreset[] = [
  { id: 'a0', midi: 21, label: 'A0' },
  { id: 'c3', midi: 48, label: 'C3' },
  { id: 'a3', midi: 57, label: 'A3' },
  { id: 'c4', midi: 60, label: 'C4' },
  { id: 'a4', midi: 69, label: 'A4' },
  { id: 'c5', midi: 72, label: 'C5' },
  { id: 'a5', midi: 81, label: 'A5' },
  { id: 'c8', midi: 108, label: 'C8' },
] as const

export function isValidA4(a4Hz: number): boolean {
  return Number.isFinite(a4Hz) && a4Hz >= MIN_A4_HZ && a4Hz <= MAX_A4_HZ
}

export function isValidMidiInteger(midi: number): boolean {
  return Number.isInteger(midi) && midi >= MIN_MIDI && midi <= MAX_MIDI
}

export function isValidFrequency(freqHz: number): boolean {
  return Number.isFinite(freqHz) && freqHz >= MIN_FREQ_HZ && freqHz <= MAX_FREQ_HZ
}

export function isAudibleFrequency(freqHz: number): boolean {
  return Number.isFinite(freqHz) && freqHz >= AUDIBLE_MIN_HZ && freqHz <= AUDIBLE_MAX_HZ
}

/** Validate a user-supplied A4 reference string. Returns Hz or null if invalid. */
export function parseA4Input(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const value = Number(trimmed)
  if (!isValidA4(value)) return null
  return value
}

/** Validate a user-supplied frequency string. Returns Hz or null if invalid. */
export function parseFrequencyInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const value = Number(trimmed)
  if (!isValidFrequency(value)) return null
  return value
}

/** Validate a user-supplied MIDI note number string. Returns integer 0..127 or null. */
export function parseMidiInput(raw: string): number | null {
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const value = Number(trimmed)
  if (!isValidMidiInteger(value)) return null
  return value
}

/**
 * Convert an integer MIDI note number (0..127) to note metadata.
 * MIDI 0 = C-1, MIDI 60 = C4, MIDI 69 = A4, MIDI 127 = G9.
 */
export function midiToNoteParts(midi: number): NoteParts | null {
  if (!isValidMidiInteger(midi)) return null
  const pitchClass = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const isAccidental = NOTE_NAMES_SHARP[pitchClass].includes('#')
  return {
    midi,
    pitchClass,
    octave,
    nameSharp: `${NOTE_NAMES_SHARP[pitchClass]}${octave}`,
    nameFlat: `${NOTE_NAMES_FLAT[pitchClass]}${octave}`,
    displaySharp: `${NOTE_DISPLAY_SHARP[pitchClass]}${octave}`,
    displayFlat: `${NOTE_DISPLAY_FLAT[pitchClass]}${octave}`,
    isAccidental,
  }
}

export function formatNoteName(parts: NoteParts, pref: AccidentalPreference, unicode = true): string {
  if (pref === 'flat') return unicode ? parts.displayFlat : parts.nameFlat
  return unicode ? parts.displaySharp : parts.nameSharp
}

/**
 * Compute MIDI note number from pitch class (0..11) and octave (-1..9).
 * Returns null if the resulting MIDI note falls outside 0..127.
 */
export function pitchClassOctaveToMidi(pitchClass: number, octave: number): number | null {
  if (!Number.isInteger(pitchClass) || pitchClass < 0 || pitchClass > 11) return null
  if (!Number.isInteger(octave) || octave < MIN_OCTAVE || octave > MAX_OCTAVE) return null
  const midi = (octave + 1) * 12 + pitchClass
  return isValidMidiInteger(midi) ? midi : null
}

/**
 * Parse a scientific pitch notation string into a MIDI note number (0..127).
 * Accepts ASCII (`#`, `b`) and Unicode (`♯`, `♭`), optional whitespace, case-insensitive note letter.
 * Examples: "A4" -> 69, "c#4" -> 61, "Db4" -> 61, "C-1" -> 0, "G9" -> 127.
 * Rejects malformed strings (e.g. "H4", "C##4", "A10", "").
 */
export function noteNameToMidi(input: string): number | null {
  const cleaned = input.trim().replace(/\s+/g, '')
  const match = /^([A-Ga-g])([#b♯♭]?)(-?\d+)$/.exec(cleaned)
  if (!match) return null

  const letter = match[1].toUpperCase()
  const accidental = match[2]
  const octaveStr = match[3]
  const octave = Number(octaveStr)
  if (!Number.isInteger(octave)) return null

  let semitone = NATURAL_SEMITONE_MAP[letter]
  if (semitone === undefined) return null
  if (accidental === '#' || accidental === '♯') semitone += 1
  else if (accidental === 'b' || accidental === '♭') semitone -= 1

  // Support enharmonic octave edge cases such as Cb4 -> B3 (MIDI 59) and B#3 -> C4 (MIDI 60).
  const midi = (octave + 1) * 12 + semitone
  return isValidMidiInteger(midi) ? midi : null
}

/**
 * Convert a MIDI note number (integer or fractional within [0, 127]) to frequency in Hz.
 */
export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(midi) || midi < MIN_MIDI || midi > MAX_MIDI) return null
  if (!isValidA4(a4Hz)) return null
  return a4Hz * Math.pow(2, (midi - A4_MIDI) / 12)
}

/**
 * Convert a note name (e.g. "A4", "C#4", "Db4") directly to frequency in Hz.
 */
export function noteNameToFrequency(noteName: string, a4Hz: number = DEFAULT_A4_HZ): number | null {
  const midi = noteNameToMidi(noteName)
  if (midi === null) return null
  return midiToFrequency(midi, a4Hz)
}

/**
 * Convert a positive finite frequency (Hz) to exact (fractional) MIDI note number.
 */
export function frequencyToExactMidi(freqHz: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!isValidFrequency(freqHz) || !isValidA4(a4Hz)) return null
  return A4_MIDI + 12 * Math.log2(freqHz / a4Hz)
}

/**
 * Compute sound wavelength in meters using SPEED_OF_SOUND_M_S (343 m/s, ~20°C dry air).
 */
export function frequencyToWavelength(
  freqHz: number,
  speedOfSoundMs: number = SPEED_OF_SOUND_M_S
): number | null {
  if (!Number.isFinite(freqHz) || freqHz <= 0) return null
  if (!Number.isFinite(speedOfSoundMs) || speedOfSoundMs <= 0) return null
  return speedOfSoundMs / freqHz
}

/**
 * Compute wave period in milliseconds.
 */
export function frequencyToPeriodMs(freqHz: number): number | null {
  if (!Number.isFinite(freqHz) || freqHz <= 0) return null
  return 1000 / freqHz
}

/**
 * Compute cents deviation from a reference frequency: 1200 * log2(freq / ref).
 */
export function frequencyCentsDiff(freqHz: number, refFreqHz: number): number | null {
  if (!Number.isFinite(freqHz) || freqHz <= 0) return null
  if (!Number.isFinite(refFreqHz) || refFreqHz <= 0) return null
  return 1200 * Math.log2(freqHz / refFreqHz)
}

/**
 * Find the nearest equal-temperament note and cents deviation for any valid frequency (Hz).
 * Out-of-MIDI-range frequencies (e.g. > G9 ~12544 Hz) are still analyzed by clamping the
 * displayed MIDI note only when reporting note parts, OR returning the unclamped note math
 * with `inMidiRange: false`.
 */
export function frequencyToNearestNote(
  freqHz: number,
  a4Hz: number = DEFAULT_A4_HZ
): NearestNoteResult | null {
  const exactMidi = frequencyToExactMidi(freqHz, a4Hz)
  if (exactMidi === null) return null

  const rawRoundedMidi = Math.round(exactMidi)
  const inMidiRange = isValidMidiInteger(rawRoundedMidi)
  const targetFrequencyHz = a4Hz * Math.pow(2, (rawRoundedMidi - A4_MIDI) / 12)
  const centsRaw = (exactMidi - rawRoundedMidi) * 100
  const cents = Math.abs(centsRaw) < 1e-9 ? 0 : centsRaw

  const pitchClass = ((rawRoundedMidi % 12) + 12) % 12
  const octave = Math.floor(rawRoundedMidi / 12) - 1
  const isAccidental = NOTE_NAMES_SHARP[pitchClass].includes('#')

  return {
    midi: rawRoundedMidi,
    pitchClass,
    octave,
    nameSharp: `${NOTE_NAMES_SHARP[pitchClass]}${octave}`,
    nameFlat: `${NOTE_NAMES_FLAT[pitchClass]}${octave}`,
    displaySharp: `${NOTE_DISPLAY_SHARP[pitchClass]}${octave}`,
    displayFlat: `${NOTE_DISPLAY_FLAT[pitchClass]}${octave}`,
    isAccidental,
    exactMidi,
    targetFrequencyHz,
    cents,
    inAudibleRange: isAudibleFrequency(freqHz),
    inPianoRange: rawRoundedMidi >= PIANO_MIN_MIDI && rawRoundedMidi <= PIANO_MAX_MIDI,
    inMidiRange,
  }
}

/**
 * Full frequency analysis helper returning period, wavelength (343 m/s), and nearest note info.
 */
export function analyzeFrequency(
  freqHz: number,
  a4Hz: number = DEFAULT_A4_HZ
): FrequencyAnalysis | null {
  const nearestNote = frequencyToNearestNote(freqHz, a4Hz)
  const periodMs = frequencyToPeriodMs(freqHz)
  const wavelengthM = frequencyToWavelength(freqHz)
  if (!nearestNote || periodMs === null || wavelengthM === null) return null

  return {
    frequencyHz: freqHz,
    a4Hz,
    periodMs,
    wavelengthM,
    wavelengthCm: wavelengthM * 100,
    nearestNote,
  }
}

/**
 * Build a reference table for a single octave (12 semitones, clamped to MIDI 0..127).
 */
export function buildOctaveTable(octave: number, a4Hz: number = DEFAULT_A4_HZ): ReferenceNoteRow[] {
  if (!Number.isInteger(octave) || octave < MIN_OCTAVE || octave > MAX_OCTAVE) return []
  if (!isValidA4(a4Hz)) return []
  const rows: ReferenceNoteRow[] = []
  for (let pc = 0; pc < 12; pc++) {
    const midi = (octave + 1) * 12 + pc
    if (!isValidMidiInteger(midi)) continue
    const parts = midiToNoteParts(midi)
    const freq = midiToFrequency(midi, a4Hz)
    const wavelengthM = freq !== null ? frequencyToWavelength(freq) : null
    const periodMs = freq !== null ? frequencyToPeriodMs(freq) : null
    if (!parts || freq === null || wavelengthM === null || periodMs === null) continue
    rows.push({
      ...parts,
      frequencyHz: freq,
      wavelengthM,
      periodMs,
      isA4: midi === A4_MIDI,
      isMiddleC: midi === 60,
    })
  }
  return rows
}

/**
 * Build the standard 88-key piano reference table (A0 / MIDI 21 through C8 / MIDI 108).
 */
export function buildPianoTable(a4Hz: number = DEFAULT_A4_HZ): ReferenceNoteRow[] {
  if (!isValidA4(a4Hz)) return []
  const rows: ReferenceNoteRow[] = []
  for (let midi = PIANO_MIN_MIDI; midi <= PIANO_MAX_MIDI; midi++) {
    const parts = midiToNoteParts(midi)
    const freq = midiToFrequency(midi, a4Hz)
    const wavelengthM = freq !== null ? frequencyToWavelength(freq) : null
    const periodMs = freq !== null ? frequencyToPeriodMs(freq) : null
    if (!parts || freq === null || wavelengthM === null || periodMs === null) continue
    rows.push({
      ...parts,
      frequencyHz: freq,
      wavelengthM,
      periodMs,
      isA4: midi === A4_MIDI,
      isMiddleC: midi === 60,
    })
  }
  return rows
}

export function formatFrequency(freqHz: number): string {
  if (!Number.isFinite(freqHz)) return '—'
  if (freqHz >= 1000) return freqHz.toFixed(2)
  if (freqHz >= 100) return freqHz.toFixed(2)
  return freqHz.toFixed(3)
}

export function formatWavelength(meters: number): { value: string; unit: 'm' | 'cm' | 'mm' } {
  if (!Number.isFinite(meters) || meters <= 0) return { value: '—', unit: 'm' }
  if (meters >= 1) return { value: meters.toFixed(3), unit: 'm' }
  if (meters >= 0.01) return { value: (meters * 100).toFixed(2), unit: 'cm' }
  return { value: (meters * 1000).toFixed(2), unit: 'mm' }
}

export function formatCents(cents: number): string {
  if (!Number.isFinite(cents)) return '—'
  const rounded = Math.round(cents * 10) / 10
  if (Math.abs(rounded) < 0.05) return '0.0¢'
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(1)}¢`
}
