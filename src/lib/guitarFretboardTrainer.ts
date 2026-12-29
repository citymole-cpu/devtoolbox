// Pure frontend core logic for Guitar Fretboard Trainer (吉他指板音名训练 / ギター指板音名トレーニング).
// Zero external dependencies, zero network requests, zero persistence.

export const STRING_COUNT = 6
export const MIN_STRING_NUMBER = 1 // 1st string (high E4)
export const MAX_STRING_NUMBER = 6 // 6th string (low E2)

export const MIN_FRET = 0
export const MAX_FRET = 15
export const DEFAULT_MIN_FRET = 0
export const DEFAULT_MAX_FRET = 12

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 380
export const MAX_A4_HZ = 500
export const REFERENCE_A4_PRESETS: readonly number[] = [415, 432, 440, 442] as const

export const SINGLE_DOT_FRETS: readonly number[] = [3, 5, 7, 9, 15] as const
export const DOUBLE_DOT_FRETS: readonly number[] = [12] as const
export const ALL_MARKER_FRETS: readonly number[] = [3, 5, 7, 9, 12, 15] as const

export const MAX_HISTORY_ITEMS = 20

export type TrainerMode = 'identify' | 'locate'
export type AccidentalSpelling = 'sharp' | 'flat' | 'both'
export type NotePoolMode = 'natural' | 'chromatic'
export type LocateStringMode = 'any' | 'specific'

export interface GuitarStringSpec {
  /** Traditional string number: 6 (thickest low E2) down to 1 (thinnest high E4) */
  stringNumber: number
  /** Array index from top (high E = 0) or standard low-to-high (0 = 6th low E) */
  lowToHighIndex: number
  /** Open string name (ASCII) */
  openName: string
  /** Open string octave */
  openOctave: number
  /** Open string MIDI note number */
  openMidi: number
  /** Pitch class 0..11 */
  openPitchClass: number
  /** Visual thickness in pixels */
  gaugePx: number
  /** Whether string is typically wound on standard acoustic/electric sets */
  wound: boolean
}

/** Standard EADGBE tuning ordered from 6th string (low E2) to 1st string (high E4). */
export const STANDARD_TUNING: readonly GuitarStringSpec[] = [
  { stringNumber: 6, lowToHighIndex: 0, openName: 'E', openOctave: 2, openMidi: 40, openPitchClass: 4, gaugePx: 3.4, wound: true },
  { stringNumber: 5, lowToHighIndex: 1, openName: 'A', openOctave: 2, openMidi: 45, openPitchClass: 9, gaugePx: 2.8, wound: true },
  { stringNumber: 4, lowToHighIndex: 2, openName: 'D', openOctave: 3, openMidi: 50, openPitchClass: 2, gaugePx: 2.3, wound: true },
  { stringNumber: 3, lowToHighIndex: 3, openName: 'G', openOctave: 3, openMidi: 55, openPitchClass: 7, gaugePx: 1.9, wound: true },
  { stringNumber: 2, lowToHighIndex: 4, openName: 'B', openOctave: 3, openMidi: 59, openPitchClass: 11, gaugePx: 1.45, wound: false },
  { stringNumber: 1, lowToHighIndex: 5, openName: 'E', openOctave: 4, openMidi: 64, openPitchClass: 4, gaugePx: 1.1, wound: false },
] as const

/** Display order matching guitar tab / player looking down at fretboard: 1st string on top -> 6th string on bottom. */
export const STRINGS_HIGH_TO_LOW: readonly GuitarStringSpec[] = [...STANDARD_TUNING].reverse()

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

export const NATURAL_PITCH_CLASSES: readonly number[] = [0, 2, 4, 5, 7, 9, 11] as const
export const CHROMATIC_PITCH_CLASSES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const
export const ACCIDENTAL_PITCH_CLASSES: readonly number[] = [1, 3, 6, 8, 10] as const

const BASE_LETTER_TO_PC: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

export interface FretNoteInfo {
  stringNumber: number
  lowToHighIndex: number
  fret: number
  midi: number
  pitchClass: number
  octave: number
  /** ASCII sharp name without octave (e.g., "C#") */
  noteSharp: string
  /** ASCII flat name without octave (e.g., "Db") */
  noteFlat: string
  /** Unicode sharp name without octave (e.g., "C♯") */
  displaySharp: string
  /** Unicode flat name without octave (e.g., "D♭") */
  displayFlat: string
  /** Enharmonic display (e.g., "C♯/D♭" for accidentals, "C" for naturals) */
  enharmonicDisplay: string
  /** Formatted pitch-class label according to chosen spelling */
  label: string
  /** Formatted pitch name with octave according to chosen spelling (e.g., "A3" or "C♯4/D♭4") */
  fullLabel: string
  /** Frequency in Hz under 12-TET with chosen A4 reference */
  frequencyHz: number
  isOpen: boolean
  isAccidental: boolean
}

export interface FretboardRange {
  minFret: number
  maxFret: number
  /** Traditional string numbers (1–6) */
  strings: number[]
}

export type RangeValidationError =
  | 'INVALID_FRET'
  | 'FRET_OUT_OF_RANGE'
  | 'MIN_GREATER_THAN_MAX'
  | 'EMPTY_STRINGS'
  | 'INVALID_STRING'

export interface RangeValidationResult {
  valid: boolean
  error: RangeValidationError | null
  normalized: FretboardRange
}

export interface FretPosition {
  stringNumber: number
  fret: number
  midi: number
  pitchClass: number
}

export interface TrainerConfig {
  mode: TrainerMode
  spelling: AccidentalSpelling
  notePool: NotePoolMode
  locateStringMode: LocateStringMode
  range: FretboardRange
  a4Hz: number
}

export interface TrainerQuestion {
  id: number
  mode: TrainerMode
  targetPitchClass: number
  /** Always present in 'identify' mode; present in 'locate' mode only when locateStringMode === 'specific' */
  targetString: number | null
  /** Always present in 'identify' mode; null in 'locate' mode */
  targetFret: number | null
  /** Representative MIDI note for Web Audio playback */
  referenceMidi: number
  /** Unique key used to avoid immediate back-to-back duplicates */
  dedupeKey: string
  /** All valid fretboard positions matching the question in the active range */
  validPositions: FretPosition[]
}

export interface TrainerHistoryItem {
  questionId: number
  mode: TrainerMode
  targetPitchClass: number
  targetString: number | null
  targetFret: number | null
  referenceMidi: number
  isCorrect: boolean
  /** Selected pitch class in 'identify' mode, or pitch class of clicked cell in 'locate' mode */
  selectedPitchClass: number
  /** Clicked position in 'locate' mode */
  selectedString: number | null
  selectedFret: number | null
}

export interface TrainerLastResult {
  questionId: number
  isCorrect: boolean
  selectedPitchClass: number
  selectedString: number | null
  selectedFret: number | null
}

export interface TrainerState {
  total: number
  correct: number
  streak: number
  bestStreak: number
  accuracy: number
  lastResult: TrainerLastResult | null
  history: TrainerHistoryItem[]
}

export function normalizePitchClass(value: number): number {
  if (!Number.isFinite(value)) return NaN
  const intVal = Math.round(value)
  return ((intVal % 12) + 12) % 12
}

export function isValidStringNumber(stringNumber: number): boolean {
  return (
    typeof stringNumber === 'number' &&
    Number.isInteger(stringNumber) &&
    stringNumber >= MIN_STRING_NUMBER &&
    stringNumber <= MAX_STRING_NUMBER
  )
}

export function isValidFret(fret: number): boolean {
  return (
    typeof fret === 'number' &&
    Number.isInteger(fret) &&
    fret >= MIN_FRET &&
    fret <= MAX_FRET
  )
}

export function sanitizeA4Hz(a4Hz: number): number {
  if (typeof a4Hz !== 'number' || !Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  if (a4Hz < MIN_A4_HZ || a4Hz > MAX_A4_HZ) return DEFAULT_A4_HZ
  return Math.round(a4Hz * 100) / 100
}

export function getStringSpec(stringNumber: number): GuitarStringSpec | null {
  if (!isValidStringNumber(stringNumber)) return null
  return STANDARD_TUNING.find(s => s.stringNumber === stringNumber) ?? null
}

export function midiToFreq(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi)) return null
  const safeA4 = sanitizeA4Hz(a4Hz)
  return safeA4 * Math.pow(2, (midi - A4_MIDI) / 12)
}

/**
 * Formats a pitch class (0..11) according to accidental spelling.
 * When `unicode` is false, outputs ASCII `#` / `b`.
 */
export function formatPitchClass(
  pitchClass: number,
  spelling: AccidentalSpelling = 'sharp',
  unicode: boolean = true,
): string {
  const pc = normalizePitchClass(pitchClass)
  if (!Number.isInteger(pc)) return ''
  const sharpList = unicode ? NOTE_DISPLAY_SHARP : NOTE_NAMES_SHARP
  const flatList = unicode ? NOTE_DISPLAY_FLAT : NOTE_NAMES_FLAT
  const sharp = sharpList[pc]
  const flat = flatList[pc]
  if (sharp === flat) return sharp
  if (spelling === 'flat') return flat
  if (spelling === 'both') return `${sharp}/${flat}`
  return sharp
}

/**
 * Parses a note name (without required octave) into a pitch class (0..11).
 * Supports ASCII `#`/`b`, Unicode `♯`/`♭`, double accidentals (`##`, `bb`, `𝄪`, `𝄫`),
 * and enharmonics like `E#` -> F (5), `Fb` -> E (4), `B#` -> C (0), `Cb` -> B (11).
 * Returns `null` for invalid inputs.
 */
export function parseNoteToPitchClass(input: string): number | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null
  const m = trimmed.match(/^([A-Ga-g])([#b♯♭𝄪𝄫]{0,2})(?:-?\d+)?$/)
  if (!m) return null
  const base = BASE_LETTER_TO_PC[m[1].toUpperCase()]
  if (base === undefined) return null
  let offset = 0
  for (const ch of m[2]) {
    if (ch === '#' || ch === '♯') offset += 1
    else if (ch === 'b' || ch === '♭') offset -= 1
    else if (ch === '𝄪') offset += 2
    else if (ch === '𝄫') offset -= 2
  }
  return ((base + offset) % 12 + 12) % 12
}

/** Checks whether two note spellings represent the same pitch class (enharmonic equivalence). */
export function isEnharmonicEqual(a: string, b: string): boolean {
  const pcA = parseNoteToPitchClass(a)
  const pcB = parseNoteToPitchClass(b)
  if (pcA === null || pcB === null) return false
  return pcA === pcB
}

/**
 * Computes full note info for a given string number (1–6) and fret (0–15).
 * Returns `null` if stringNumber or fret is invalid/out of bounds.
 */
export function getFretNote(
  stringNumber: number,
  fret: number,
  spelling: AccidentalSpelling = 'sharp',
  a4Hz: number = DEFAULT_A4_HZ,
): FretNoteInfo | null {
  const spec = getStringSpec(stringNumber)
  if (!spec || !isValidFret(fret)) return null

  const midi = spec.openMidi + fret
  const pitchClass = midi % 12
  const octave = Math.floor(midi / 12) - 1
  const noteSharp = NOTE_NAMES_SHARP[pitchClass]
  const noteFlat = NOTE_NAMES_FLAT[pitchClass]
  const displaySharp = NOTE_DISPLAY_SHARP[pitchClass]
  const displayFlat = NOTE_DISPLAY_FLAT[pitchClass]
  const isAccidental = noteSharp !== noteFlat
  const enharmonicDisplay = isAccidental ? `${displaySharp}/${displayFlat}` : displaySharp
  const label = formatPitchClass(pitchClass, spelling, true)
  const fullLabel = isAccidental && spelling === 'both'
    ? `${displaySharp}${octave}/${displayFlat}${octave}`
    : `${label}${octave}`
  const frequencyHz = midiToFreq(midi, a4Hz) ?? DEFAULT_A4_HZ

  return {
    stringNumber: spec.stringNumber,
    lowToHighIndex: spec.lowToHighIndex,
    fret,
    midi,
    pitchClass,
    octave,
    noteSharp,
    noteFlat,
    displaySharp,
    displayFlat,
    enharmonicDisplay,
    label,
    fullLabel,
    frequencyHz,
    isOpen: fret === 0,
    isAccidental,
  }
}

/**
 * Strictly validates a fretboard practice range.
 * Also returns a safe fallback `normalized` range so UI stays functional.
 */
export function validateFretboardRange(range: Partial<FretboardRange> | null | undefined): RangeValidationResult {
  const fallback: FretboardRange = {
    minFret: DEFAULT_MIN_FRET,
    maxFret: DEFAULT_MAX_FRET,
    strings: [6, 5, 4, 3, 2, 1],
  }

  if (!range || typeof range !== 'object') {
    return { valid: false, error: 'INVALID_FRET', normalized: fallback }
  }

  const { minFret, maxFret, strings } = range

  if (
    typeof minFret !== 'number' ||
    typeof maxFret !== 'number' ||
    !Number.isFinite(minFret) ||
    !Number.isFinite(maxFret) ||
    !Number.isInteger(minFret) ||
    !Number.isInteger(maxFret)
  ) {
    return { valid: false, error: 'INVALID_FRET', normalized: fallback }
  }

  if (minFret < MIN_FRET || minFret > MAX_FRET || maxFret < MIN_FRET || maxFret > MAX_FRET) {
    const safeMin = Math.max(MIN_FRET, Math.min(MAX_FRET, minFret))
    const safeMax = Math.max(MIN_FRET, Math.min(MAX_FRET, maxFret))
    const safeStrings = Array.isArray(strings)
      ? Array.from(new Set(strings.filter(isValidStringNumber))).sort((a, b) => b - a)
      : fallback.strings
    return {
      valid: false,
      error: 'FRET_OUT_OF_RANGE',
      normalized: {
        minFret: Math.min(safeMin, safeMax),
        maxFret: Math.max(safeMin, safeMax),
        strings: safeStrings.length > 0 ? safeStrings : fallback.strings,
      },
    }
  }

  if (minFret > maxFret) {
    const safeStrings = Array.isArray(strings)
      ? Array.from(new Set(strings.filter(isValidStringNumber))).sort((a, b) => b - a)
      : fallback.strings
    return {
      valid: false,
      error: 'MIN_GREATER_THAN_MAX',
      normalized: {
        minFret: maxFret,
        maxFret: minFret,
        strings: safeStrings.length > 0 ? safeStrings : fallback.strings,
      },
    }
  }

  if (!Array.isArray(strings) || strings.length === 0) {
    return {
      valid: false,
      error: 'EMPTY_STRINGS',
      normalized: { minFret, maxFret, strings: fallback.strings },
    }
  }

  const invalidStringFound = strings.some(s => !isValidStringNumber(s))
  const uniqueStrings = Array.from(new Set(strings.filter(isValidStringNumber))).sort((a, b) => b - a)

  if (invalidStringFound) {
    return {
      valid: false,
      error: 'INVALID_STRING',
      normalized: {
        minFret,
        maxFret,
        strings: uniqueStrings.length > 0 ? uniqueStrings : fallback.strings,
      },
    }
  }

  return {
    valid: true,
    error: null,
    normalized: {
      minFret,
      maxFret,
      strings: uniqueStrings,
    },
  }
}

export function getAllowedPitchClasses(notePool: NotePoolMode): readonly number[] {
  return notePool === 'natural' ? NATURAL_PITCH_CLASSES : CHROMATIC_PITCH_CLASSES
}

/** Finds all fretboard positions matching a pitch class inside the given range. */
export function findPositionsForPitchClass(
  pitchClass: number,
  range: FretboardRange,
  specificString: number | null = null,
): FretPosition[] {
  const pc = normalizePitchClass(pitchClass)
  if (!Number.isInteger(pc)) return []
  const validated = validateFretboardRange(range).normalized
  const stringList =
    specificString !== null
      ? validated.strings.filter(s => s === specificString)
      : validated.strings

  const positions: FretPosition[] = []
  for (const s of stringList) {
    const spec = getStringSpec(s)
    if (!spec) continue
    for (let fret = validated.minFret; fret <= validated.maxFret; fret++) {
      const midi = spec.openMidi + fret
      if (midi % 12 === pc) {
        positions.push({ stringNumber: s, fret, midi, pitchClass: pc })
      }
    }
  }
  return positions
}

/** Lists all valid candidate cells in range matching the chosen note pool. */
export function getCandidateCells(range: FretboardRange, notePool: NotePoolMode): FretPosition[] {
  const validated = validateFretboardRange(range).normalized
  const allowed = new Set(getAllowedPitchClasses(notePool))
  const cells: FretPosition[] = []
  for (const s of validated.strings) {
    const spec = getStringSpec(s)
    if (!spec) continue
    for (let fret = validated.minFret; fret <= validated.maxFret; fret++) {
      const midi = spec.openMidi + fret
      const pc = midi % 12
      if (allowed.has(pc)) {
        cells.push({ stringNumber: s, fret, midi, pitchClass: pc })
      }
    }
  }
  return cells
}

function pickRandomIndex(length: number, rng: () => number): number {
  if (length <= 1) return 0
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999999, raw)) : 0
  return Math.floor(clamped * length)
}

/**
 * Generates a new quiz question respecting mode, range, and note pool.
 * Accepts an injectable `rng` for deterministic testing.
 */
export function generateQuestion(
  id: number,
  config: Pick<TrainerConfig, 'mode' | 'notePool' | 'locateStringMode' | 'range'>,
  previousDedupeKey: string | null = null,
  rng: () => number = Math.random,
): TrainerQuestion | null {
  const safeRange = validateFretboardRange(config.range).normalized
  const candidates = getCandidateCells(safeRange, config.notePool)
  if (candidates.length === 0) return null

  if (config.mode === 'identify') {
    const pool =
      candidates.length > 1 && previousDedupeKey
        ? candidates.filter(c => `id:${c.stringNumber}:${c.fret}` !== previousDedupeKey)
        : candidates
    const finalPool = pool.length > 0 ? pool : candidates
    const picked = finalPool[pickRandomIndex(finalPool.length, rng)]
    return {
      id,
      mode: 'identify',
      targetPitchClass: picked.pitchClass,
      targetString: picked.stringNumber,
      targetFret: picked.fret,
      referenceMidi: picked.midi,
      dedupeKey: `id:${picked.stringNumber}:${picked.fret}`,
      validPositions: [picked],
    }
  }

  // 'locate' mode: group valid options by (pitchClass) or (stringNumber, pitchClass)
  if (config.locateStringMode === 'specific') {
    const groups = new Map<string, FretPosition[]>()
    for (const c of candidates) {
      const key = `loc:${c.stringNumber}:${c.pitchClass}`
      const arr = groups.get(key)
      if (arr) arr.push(c)
      else groups.set(key, [c])
    }
    const keys = Array.from(groups.keys())
    const pool = keys.length > 1 && previousDedupeKey ? keys.filter(k => k !== previousDedupeKey) : keys
    const finalPool = pool.length > 0 ? pool : keys
    const chosenKey = finalPool[pickRandomIndex(finalPool.length, rng)]
    const positions = groups.get(chosenKey)!
    const sample = positions[0]
    return {
      id,
      mode: 'locate',
      targetPitchClass: sample.pitchClass,
      targetString: sample.stringNumber,
      targetFret: null,
      referenceMidi: sample.midi,
      dedupeKey: chosenKey,
      validPositions: positions,
    }
  }

  // 'locate' mode, any string in range
  const groups = new Map<string, FretPosition[]>()
  for (const c of candidates) {
    const key = `loc:any:${c.pitchClass}`
    const arr = groups.get(key)
    if (arr) arr.push(c)
    else groups.set(key, [c])
  }
  const keys = Array.from(groups.keys())
  const pool = keys.length > 1 && previousDedupeKey ? keys.filter(k => k !== previousDedupeKey) : keys
  const finalPool = pool.length > 0 ? pool : keys
  const chosenKey = finalPool[pickRandomIndex(finalPool.length, rng)]
  const positions = groups.get(chosenKey)!
  const midSample = positions[Math.floor(positions.length / 2)]
  return {
    id,
    mode: 'locate',
    targetPitchClass: midSample.pitchClass,
    targetString: null,
    targetFret: null,
    referenceMidi: midSample.midi,
    dedupeKey: chosenKey,
    validPositions: positions,
  }
}

export function createInitialTrainerState(): TrainerState {
  return {
    total: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    accuracy: 0,
    lastResult: null,
    history: [],
  }
}

export function resetTrainerState(): TrainerState {
  return createInitialTrainerState()
}

function appendHistoryAndStats(
  state: TrainerState,
  item: TrainerHistoryItem,
): TrainerState {
  const total = state.total + 1
  const correct = state.correct + (item.isCorrect ? 1 : 0)
  const streak = item.isCorrect ? state.streak + 1 : 0
  const bestStreak = Math.max(state.bestStreak, streak)
  const accuracy = total > 0 ? Math.round((correct / total) * 1000) / 10 : 0
  const history = [item, ...state.history].slice(0, MAX_HISTORY_ITEMS)

  return {
    total,
    correct,
    streak,
    bestStreak,
    accuracy,
    lastResult: {
      questionId: item.questionId,
      isCorrect: item.isCorrect,
      selectedPitchClass: item.selectedPitchClass,
      selectedString: item.selectedString,
      selectedFret: item.selectedFret,
    },
    history,
  }
}

/** Submits an answer for 'identify' mode (accepts pitch class number or note name string). */
export function submitIdentifyAnswer(
  state: TrainerState,
  question: TrainerQuestion,
  answer: number | string,
): TrainerState | null {
  if (question.mode !== 'identify') return null
  if (state.lastResult?.questionId === question.id) return state

  const selectedPc =
    typeof answer === 'string' ? parseNoteToPitchClass(answer) : normalizePitchClass(answer)
  if (selectedPc === null || !Number.isInteger(selectedPc)) return null

  const isCorrect = selectedPc === question.targetPitchClass
  return appendHistoryAndStats(state, {
    questionId: question.id,
    mode: 'identify',
    targetPitchClass: question.targetPitchClass,
    targetString: question.targetString,
    targetFret: question.targetFret,
    referenceMidi: question.referenceMidi,
    isCorrect,
    selectedPitchClass: selectedPc,
    selectedString: null,
    selectedFret: null,
  })
}

/** Submits a clicked fretboard position for 'locate' mode. */
export function submitLocateAnswer(
  state: TrainerState,
  question: TrainerQuestion,
  stringNumber: number,
  fret: number,
  range: FretboardRange,
): TrainerState | null {
  if (question.mode !== 'locate') return null
  if (state.lastResult?.questionId === question.id) return state
  if (!isValidStringNumber(stringNumber) || !isValidFret(fret)) return null

  const validated = validateFretboardRange(range).normalized
  if (fret < validated.minFret || fret > validated.maxFret) return null
  if (!validated.strings.includes(stringNumber)) return null

  const note = getFretNote(stringNumber, fret)
  if (!note) return null

  const stringMatch = question.targetString === null || question.targetString === stringNumber
  const isCorrect = stringMatch && note.pitchClass === question.targetPitchClass

  return appendHistoryAndStats(state, {
    questionId: question.id,
    mode: 'locate',
    targetPitchClass: question.targetPitchClass,
    targetString: question.targetString,
    targetFret: question.targetFret,
    referenceMidi: question.referenceMidi,
    isCorrect,
    selectedPitchClass: note.pitchClass,
    selectedString: stringNumber,
    selectedFret: fret,
  })
}
