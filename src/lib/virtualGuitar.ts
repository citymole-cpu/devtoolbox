// Pure frontend core logic for Virtual Guitar.
// Zero external dependencies, zero network requests, zero persistence.

export const STRING_COUNT = 6
export const MIN_STRING_INDEX = 0
export const MAX_STRING_INDEX = STRING_COUNT - 1

export const MIN_FRET = 0
export const MAX_FRET = 15
export const DEFAULT_FRET_COUNT = 12

export const MIN_CAPO = 0
export const MAX_CAPO = 7
export const DEFAULT_CAPO = 0

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 400
export const MAX_A4_HZ = 480

export const MIN_VOLUME = 0
export const MAX_VOLUME = 1
export const DEFAULT_VOLUME = 0.72

export const MIN_STRUM_SPREAD_MS = 5
export const MAX_STRUM_SPREAD_MS = 220
export const DEFAULT_STRUM_SPREAD_MS = 28

export type GuitarToneId = 'acoustic' | 'nylon' | 'clean' | 'warm'
export type FretLabelMode = 'note' | 'solfege' | 'fret' | 'none'
export type StrumDirection = 'down' | 'up'
export type ChordCategory = 'major' | 'minor' | 'seventh'

export type FrettingState = readonly (number | null)[]

export type GuitarChordId =
  | 'C'
  | 'G'
  | 'D'
  | 'A'
  | 'E'
  | 'F'
  | 'Am'
  | 'Dm'
  | 'Em'
  | 'Fmaj7'
  | 'C7'
  | 'D7'
  | 'E7'
  | 'G7'
  | 'A7'
  | 'B7'

export interface GuitarStringDef {
  /** 0 = 6th string (low E2), 5 = 1st string (high E4) */
  index: number
  /** Traditional numbering: 6 (thickest) down to 1 (thinnest) */
  stringNumber: number
  name: string
  octave: number
  midi: number
  baseFreqHz: number
  gaugePx: number
  wound: boolean
  keyHint: string
  keyCode: string
}

export interface FretboardCell {
  stringIndex: number
  stringNumber: number
  fret: number
  midi: number
  effectiveMidi: number
  noteName: string
  pitchClass: string
  solfege: string
  frequencyHz: number
  isOpen: boolean
  isMarkerFret: boolean
  isDoubleMarkerFret: boolean
}

export interface GuitarChordDef {
  id: GuitarChordId
  name: string
  rootPitchClass: string
  category: ChordCategory
  /** 6 entries ordered low E (6th) -> high E (1st); null = muted (X), 0 = open (O) */
  frets: readonly (number | null)[]
  /** Suggested left-hand finger numbers (1=index..4=pinky), null = open/muted */
  fingers: readonly (number | null)[]
  barre?: {
    fret: number
    fromStringIndex: number
    toStringIndex: number
  }
  keyHint?: string
  keyCode?: string
}

export interface ChordNoteInfo {
  stringIndex: number
  stringNumber: number
  fret: number
  finger: number | null
  midi: number
  noteName: string
  pitchClass: string
  solfege: string
  frequencyHz: number
}

export interface GuitarToneConfig {
  id: GuitarToneId
  /** Karplus-Strong low-pass damping coefficient (0.985–0.999) */
  damping: number
  /** Initial pluck brightness (0–1, blends excitation noise vs smoothed pulse) */
  brightness: number
  /** Pick position factor along string (0.08–0.45) */
  pickPosition: number
  /** Body low-pass filter cutoff (Hz) */
  filterCutoffHz: number
  /** Subtle body resonance boost frequency (Hz) */
  bodyFreqHz: number
  /** Subtle body resonance boost gain (dB) */
  bodyGainDb: number
  /** Pluck duration (seconds) */
  durationSec: number
  /** Overall output gain multiplier */
  masterGain: number
}

export interface StrumOptions {
  direction?: StrumDirection
  startTimeMs?: number
  spreadMs?: number
  capo?: number
  a4Hz?: number
  velocity?: number
}

export interface ScheduledPluck {
  id: number
  stringIndex: number
  stringNumber: number
  fret: number
  midi: number
  noteName: string
  frequencyHz: number
  timeMs: number
  velocity: number
  direction: StrumDirection
}

export interface DueStrumResult {
  due: ScheduledPluck[]
  nextCursor: number
}

export interface StrumScheduler {
  enqueue(fretting: FrettingState, options?: StrumOptions): ScheduledPluck[]
  drainDue(): ScheduledPluck[]
  pendingCount(): number
  clear(): void
  reset(): void
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const SOLFEGE_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'] as const

export const FRET_SINGLE_MARKERS = new Set([3, 5, 7, 9, 15])
export const FRET_DOUBLE_MARKERS = new Set([12])

/** Standard guitar tuning: E2 A2 D3 G3 B3 E4 */
export const STANDARD_TUNING: readonly GuitarStringDef[] = Object.freeze([
  { index: 0, stringNumber: 6, name: 'E', octave: 2, midi: 40, baseFreqHz: 82.4068892282175, gaugePx: 4.4, wound: true, keyHint: '1', keyCode: 'Digit1' },
  { index: 1, stringNumber: 5, name: 'A', octave: 2, midi: 45, baseFreqHz: 110, gaugePx: 3.6, wound: true, keyHint: '2', keyCode: 'Digit2' },
  { index: 2, stringNumber: 4, name: 'D', octave: 3, midi: 50, baseFreqHz: 146.8323839587038, gaugePx: 2.9, wound: true, keyHint: '3', keyCode: 'Digit3' },
  { index: 3, stringNumber: 3, name: 'G', octave: 3, midi: 55, baseFreqHz: 195.99771799087463, gaugePx: 2.2, wound: true, keyHint: '4', keyCode: 'Digit4' },
  { index: 4, stringNumber: 2, name: 'B', octave: 3, midi: 59, baseFreqHz: 246.94165062806206, gaugePx: 1.6, wound: false, keyHint: '5', keyCode: 'Digit5' },
  { index: 5, stringNumber: 1, name: 'E', octave: 4, midi: 64, baseFreqHz: 329.6275569128699, gaugePx: 1.2, wound: false, keyHint: '6', keyCode: 'Digit6' },
])

export const GUITAR_TONES: Record<GuitarToneId, GuitarToneConfig> = {
  acoustic: {
    id: 'acoustic',
    damping: 0.9962,
    brightness: 0.85,
    pickPosition: 0.16,
    filterCutoffHz: 5200,
    bodyFreqHz: 190,
    bodyGainDb: 3.5,
    durationSec: 2.6,
    masterGain: 0.72,
  },
  nylon: {
    id: 'nylon',
    damping: 0.9942,
    brightness: 0.42,
    pickPosition: 0.28,
    filterCutoffHz: 2600,
    bodyFreqHz: 165,
    bodyGainDb: 4.5,
    durationSec: 2.3,
    masterGain: 0.78,
  },
  clean: {
    id: 'clean',
    damping: 0.9972,
    brightness: 0.7,
    pickPosition: 0.22,
    filterCutoffHz: 4100,
    bodyFreqHz: 260,
    bodyGainDb: 2.2,
    durationSec: 3.1,
    masterGain: 0.68,
  },
  warm: {
    id: 'warm',
    damping: 0.995,
    brightness: 0.28,
    pickPosition: 0.35,
    filterCutoffHz: 1950,
    bodyFreqHz: 210,
    bodyGainDb: 3.8,
    durationSec: 2.5,
    masterGain: 0.8,
  },
}

export const GUITAR_CHORDS: readonly GuitarChordDef[] = Object.freeze([
  { id: 'C', name: 'C', rootPitchClass: 'C', category: 'major', frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null], keyHint: 'Q', keyCode: 'KeyQ' },
  { id: 'G', name: 'G', rootPitchClass: 'G', category: 'major', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3], keyHint: 'W', keyCode: 'KeyW' },
  { id: 'D', name: 'D', rootPitchClass: 'D', category: 'major', frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2], keyHint: 'E', keyCode: 'KeyE' },
  { id: 'A', name: 'A', rootPitchClass: 'A', category: 'major', frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null], keyHint: 'R', keyCode: 'KeyR' },
  { id: 'E', name: 'E', rootPitchClass: 'E', category: 'major', frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null], keyHint: 'T', keyCode: 'KeyT' },
  { id: 'F', name: 'F', rootPitchClass: 'F', category: 'major', frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1], barre: { fret: 1, fromStringIndex: 0, toStringIndex: 5 }, keyHint: 'Y', keyCode: 'KeyY' },
  { id: 'Am', name: 'Am', rootPitchClass: 'A', category: 'minor', frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null], keyHint: 'A', keyCode: 'KeyA' },
  { id: 'Dm', name: 'Dm', rootPitchClass: 'D', category: 'minor', frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1], keyHint: 'S', keyCode: 'KeyS' },
  { id: 'Em', name: 'Em', rootPitchClass: 'E', category: 'minor', frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null], keyHint: 'D', keyCode: 'KeyD' },
  { id: 'Fmaj7', name: 'Fmaj7', rootPitchClass: 'F', category: 'seventh', frets: [null, null, 3, 2, 1, 0], fingers: [null, null, 3, 2, 1, null], keyHint: 'F', keyCode: 'KeyF' },
  { id: 'G7', name: 'G7', rootPitchClass: 'G', category: 'seventh', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, null, null, null, 1], keyHint: 'G', keyCode: 'KeyG' },
  { id: 'D7', name: 'D7', rootPitchClass: 'D', category: 'seventh', frets: [null, null, 0, 2, 1, 2], fingers: [null, null, null, 2, 1, 3], keyHint: 'H', keyCode: 'KeyH' },
  { id: 'E7', name: 'E7', rootPitchClass: 'E', category: 'seventh', frets: [0, 2, 0, 1, 0, 0], fingers: [null, 2, null, 1, null, null], keyHint: 'J', keyCode: 'KeyJ' },
  { id: 'A7', name: 'A7', rootPitchClass: 'A', category: 'seventh', frets: [null, 0, 2, 0, 2, 0], fingers: [null, null, 2, null, 3, null], keyHint: 'K', keyCode: 'KeyK' },
  { id: 'C7', name: 'C7', rootPitchClass: 'C', category: 'seventh', frets: [null, 3, 2, 3, 1, 0], fingers: [null, 3, 2, 4, 1, null], keyHint: 'L', keyCode: 'KeyL' },
  { id: 'B7', name: 'B7', rootPitchClass: 'B', category: 'seventh', frets: [null, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, null, 4] },
])

export function isValidStringIndex(index: unknown): index is number {
  return typeof index === 'number' && Number.isInteger(index) && index >= MIN_STRING_INDEX && index <= MAX_STRING_INDEX
}

export function isValidFret(fret: unknown, maxFret: number = MAX_FRET): fret is number {
  const safeMax = Number.isInteger(maxFret) && maxFret >= MIN_FRET ? Math.min(maxFret, MAX_FRET) : MAX_FRET
  return typeof fret === 'number' && Number.isInteger(fret) && fret >= MIN_FRET && fret <= safeMax
}

export function clampCapo(capo: number): number {
  if (typeof capo !== 'number' || !Number.isFinite(capo)) return DEFAULT_CAPO
  return Math.max(MIN_CAPO, Math.min(MAX_CAPO, Math.round(capo)))
}

export function clampVolume(volume: number): number {
  if (typeof volume !== 'number' || !Number.isFinite(volume)) return DEFAULT_VOLUME
  return Math.max(MIN_VOLUME, Math.min(MAX_VOLUME, volume))
}

export function clampStrumSpreadMs(spreadMs: number): number {
  if (typeof spreadMs !== 'number' || !Number.isFinite(spreadMs)) return DEFAULT_STRUM_SPREAD_MS
  return Math.max(MIN_STRUM_SPREAD_MS, Math.min(MAX_STRUM_SPREAD_MS, Math.round(spreadMs)))
}

function normalizeA4Hz(a4Hz: number | undefined): number {
  if (typeof a4Hz !== 'number' || !Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  if (a4Hz < MIN_A4_HZ || a4Hz > MAX_A4_HZ) return DEFAULT_A4_HZ
  return a4Hz
}

export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi) || midi < 0 || midi > 127) return null
  const ref = normalizeA4Hz(a4Hz)
  return ref * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function midiToPitchClassName(midi: number): string | null {
  if (typeof midi !== 'number' || !Number.isInteger(midi) || midi < 0 || midi > 127) return null
  return NOTE_NAMES[((midi % 12) + 12) % 12]
}

export function midiToNoteName(midi: number): string | null {
  const pitch = midiToPitchClassName(midi)
  if (!pitch) return null
  const octave = Math.floor(midi / 12) - 1
  return `${pitch}${octave}`
}

export function midiToSolfege(midi: number): string | null {
  if (typeof midi !== 'number' || !Number.isInteger(midi) || midi < 0 || midi > 127) return null
  return SOLFEGE_NAMES[((midi % 12) + 12) % 12]
}

export function getFretMidi(stringIndex: number, fret: number, capo: number = DEFAULT_CAPO): number | null {
  if (!isValidStringIndex(stringIndex) || !isValidFret(fret)) return null
  const safeCapo = clampCapo(capo)
  return STANDARD_TUNING[stringIndex].midi + fret + safeCapo
}

export function getFretFrequency(
  stringIndex: number,
  fret: number,
  capo: number = DEFAULT_CAPO,
  a4Hz: number = DEFAULT_A4_HZ
): number | null {
  const midi = getFretMidi(stringIndex, fret, capo)
  if (midi === null) return null
  return midiToFrequency(midi, a4Hz)
}

export function formatFrequency(freqHz: number | null): string {
  if (typeof freqHz !== 'number' || !Number.isFinite(freqHz) || freqHz <= 0) return '—'
  return `${freqHz >= 100 ? freqHz.toFixed(1) : freqHz.toFixed(2)} Hz`
}

/**
 * Builds the 6-string fretboard layout matrix (stringIndex 0..5, fret 0..fretCount).
 * Note: `midi` reflects the sounding pitch including capo; `noteName` matches sounding pitch.
 */
export function buildFretboard(
  fretCount: number = DEFAULT_FRET_COUNT,
  capo: number = DEFAULT_CAPO,
  a4Hz: number = DEFAULT_A4_HZ
): FretboardCell[][] {
  const safeFretCount =
    typeof fretCount === 'number' && Number.isInteger(fretCount) && fretCount >= 1
      ? Math.min(fretCount, MAX_FRET)
      : DEFAULT_FRET_COUNT
  const safeCapo = clampCapo(capo)
  const refHz = normalizeA4Hz(a4Hz)

  return STANDARD_TUNING.map(str => {
    const cells: FretboardCell[] = []
    for (let fret = 0; fret <= safeFretCount; fret += 1) {
      const midi = str.midi + fret
      const effectiveMidi = midi + safeCapo
      const frequencyHz = midiToFrequency(effectiveMidi, refHz) ?? 0
      cells.push({
        stringIndex: str.index,
        stringNumber: str.stringNumber,
        fret,
        midi,
        effectiveMidi,
        noteName: midiToNoteName(effectiveMidi) ?? '',
        pitchClass: midiToPitchClassName(effectiveMidi) ?? '',
        solfege: midiToSolfege(effectiveMidi) ?? '',
        frequencyHz,
        isOpen: fret === 0,
        isMarkerFret: FRET_SINGLE_MARKERS.has(fret),
        isDoubleMarkerFret: FRET_DOUBLE_MARKERS.has(fret),
      })
    }
    return cells
  })
}

export function getChordById(id: string): GuitarChordDef | undefined {
  return GUITAR_CHORDS.find(c => c.id === id)
}

export function getChordNotes(chordId: GuitarChordId, capo: number = DEFAULT_CAPO): ChordNoteInfo[] {
  const chord = getChordById(chordId)
  if (!chord) return []
  const safeCapo = clampCapo(capo)
  const notes: ChordNoteInfo[] = []
  for (let i = 0; i < STRING_COUNT; i += 1) {
    const fret = chord.frets[i]
    if (fret === null || !isValidFret(fret)) continue
    const midi = getFretMidi(i, fret, safeCapo)
    const freq = midi === null ? null : midiToFrequency(midi)
    if (midi === null || freq === null) continue
    notes.push({
      stringIndex: i,
      stringNumber: STANDARD_TUNING[i].stringNumber,
      fret,
      finger: chord.fingers[i] ?? null,
      midi,
      noteName: midiToNoteName(midi) ?? '',
      pitchClass: midiToPitchClassName(midi) ?? '',
      solfege: midiToSolfege(midi) ?? '',
      frequencyHz: freq,
    })
  }
  return notes
}

export function createOpenFretting(): (number | null)[] {
  return [0, 0, 0, 0, 0, 0]
}

export function normalizeFretting(fretting: FrettingState): (number | null)[] {
  const result = createOpenFretting()
  if (!Array.isArray(fretting)) return result
  for (let i = 0; i < STRING_COUNT; i += 1) {
    const v = fretting[i]
    if (v === null) {
      result[i] = null
    } else if (isValidFret(v)) {
      result[i] = v
    } else {
      result[i] = null
    }
  }
  return result
}

export function applyChordFretting(chordId: string): (number | null)[] | null {
  const chord = getChordById(chordId)
  if (!chord) return null
  return chord.frets.slice()
}

/**
 * Returns a new fretting array with the target string/fret updated.
 * Clicking the currently pressed fret releases it back to open (0).
 * Never mutates the original fretting array.
 */
export function toggleFretPosition(
  fretting: FrettingState,
  stringIndex: number,
  fret: number
): (number | null)[] {
  const next = normalizeFretting(fretting)
  if (!isValidStringIndex(stringIndex) || !isValidFret(fret)) {
    return next
  }
  if (fret === 0) {
    next[stringIndex] = next[stringIndex] === 0 ? null : 0
  } else {
    next[stringIndex] = next[stringIndex] === fret ? 0 : fret
  }
  return next
}

export function toggleStringMute(fretting: FrettingState, stringIndex: number): (number | null)[] {
  const next = normalizeFretting(fretting)
  if (!isValidStringIndex(stringIndex)) return next
  next[stringIndex] = next[stringIndex] === null ? 0 : null
  return next
}

export function detectChordName(fretting: FrettingState): GuitarChordId | null {
  if (!Array.isArray(fretting) || fretting.length !== STRING_COUNT) return null
  for (const chord of GUITAR_CHORDS) {
    let matches = true
    for (let i = 0; i < STRING_COUNT; i += 1) {
      if (fretting[i] !== chord.frets[i]) {
        matches = false
        break
      }
    }
    if (matches) return chord.id
  }
  return null
}

/**
 * Computes a deterministic strum schedule across playable strings.
 * Invalid/non-finite startTimeMs returns an empty schedule safely.
 * Never mutates input fretting.
 */
export function buildStrumSchedule(
  fretting: FrettingState,
  options: StrumOptions = {}
): ScheduledPluck[] {
  if (!Array.isArray(fretting)) return []
  const rawStart = options.startTimeMs === undefined ? 0 : options.startTimeMs
  if (typeof rawStart !== 'number' || !Number.isFinite(rawStart)) return []

  const direction: StrumDirection = options.direction === 'up' ? 'up' : 'down'
  const spreadMs = clampStrumSpreadMs(
    options.spreadMs === undefined ? DEFAULT_STRUM_SPREAD_MS : options.spreadMs
  )
  const capo = clampCapo(options.capo === undefined ? DEFAULT_CAPO : options.capo)
  const a4Hz = normalizeA4Hz(options.a4Hz)
  const velocity =
    typeof options.velocity === 'number' && Number.isFinite(options.velocity)
      ? Math.max(0.1, Math.min(1, options.velocity))
      : 0.9

  const indices = direction === 'up' ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5]
  const events: ScheduledPluck[] = []
  let seq = 0

  for (const idx of indices) {
    const fret = fretting[idx]
    if (fret === null || !isValidFret(fret)) continue
    const midi = getFretMidi(idx, fret, capo)
    const freq = midi === null ? null : midiToFrequency(midi, a4Hz)
    if (midi === null || freq === null) continue
    events.push({
      id: seq,
      stringIndex: idx,
      stringNumber: STANDARD_TUNING[idx].stringNumber,
      fret,
      midi,
      noteName: midiToNoteName(midi) ?? '',
      frequencyHz: freq,
      timeMs: rawStart + seq * spreadMs,
      velocity: Math.max(0.35, Math.min(1, velocity * (direction === 'down' ? 1 - seq * 0.035 : 0.88 + seq * 0.02))),
      direction,
    })
    seq += 1
  }

  return events
}

export function getDueStrumEvents(
  schedule: readonly ScheduledPluck[],
  cursor: number,
  nowMs: number
): DueStrumResult {
  const safeCursor =
    typeof cursor === 'number' && Number.isInteger(cursor) && cursor >= 0 ? cursor : 0
  if (!Array.isArray(schedule) || schedule.length === 0 || !Number.isFinite(nowMs)) {
    return { due: [], nextCursor: safeCursor }
  }
  const due: ScheduledPluck[] = []
  let next = Math.min(safeCursor, schedule.length)
  while (next < schedule.length) {
    const ev = schedule[next]
    if (!ev || !Number.isFinite(ev.timeMs)) {
      next += 1
      continue
    }
    if (ev.timeMs <= nowMs) {
      due.push(ev)
      next += 1
    } else {
      break
    }
  }
  return { due, nextCursor: next }
}

/**
 * Pure strum scheduler with injectable clock (ms) for deterministic testing.
 */
export function createStrumScheduler(clock: () => number = () => Date.now()): StrumScheduler {
  let queue: ScheduledPluck[] = []
  let nextId = 1

  const safeNow = (): number => {
    const value = clock()
    return typeof value === 'number' && Number.isFinite(value) ? value : Number.NaN
  }

  return {
    enqueue(fretting: FrettingState, options: StrumOptions = {}): ScheduledPluck[] {
      const now = safeNow()
      const startTimeMs = options.startTimeMs === undefined ? now : options.startTimeMs
      if (!Number.isFinite(startTimeMs)) return []
      const built = buildStrumSchedule(fretting, { ...options, startTimeMs }).map(ev => ({
        ...ev,
        id: nextId++,
      }))
      if (built.length > 0) {
        queue = queue.concat(built).sort((a, b) => a.timeMs - b.timeMs || a.id - b.id)
      }
      return built
    },
    drainDue(): ScheduledPluck[] {
      const now = safeNow()
      if (!Number.isFinite(now) || queue.length === 0) return []
      const due: ScheduledPluck[] = []
      const remaining: ScheduledPluck[] = []
      for (const ev of queue) {
        if (ev.timeMs <= now) {
          due.push(ev)
        } else {
          remaining.push(ev)
        }
      }
      queue = remaining
      return due
    },
    pendingCount(): number {
      return queue.length
    },
    clear(): void {
      queue = []
    },
    reset(): void {
      queue = []
      nextId = 1
    },
  }
}

export interface KeyboardBinding {
  stringMap: Record<string, number>
  chordMap: Record<string, GuitarChordId>
}

export function buildKeyboardBinding(): KeyboardBinding {
  const stringMap: Record<string, number> = {}
  for (const s of STANDARD_TUNING) {
    stringMap[s.keyCode] = s.index
  }
  const chordMap: Record<string, GuitarChordId> = {}
  for (const c of GUITAR_CHORDS) {
    if (c.keyCode) {
      chordMap[c.keyCode] = c.id
    }
  }
  return { stringMap, chordMap }
}

/**
 * Generates a realistic plucked-string mono PCM waveform using the
 * Karplus-Strong algorithm with deterministic excitation & pick-comb filtering.
 * Pure function suitable for Web Audio AudioBuffer creation and Node unit tests.
 */
export function generatePluckedStringSamples(
  sampleRate: number,
  frequencyHz: number,
  durationSec: number,
  tone: Pick<GuitarToneConfig, 'damping' | 'brightness' | 'pickPosition'>,
  seed: number = 1337
): Float32Array {
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate < 8000 ||
    sampleRate > 192000 ||
    !Number.isFinite(frequencyHz) ||
    frequencyHz < 20 ||
    frequencyHz > 4000 ||
    !Number.isFinite(durationSec) ||
    durationSec <= 0
  ) {
    return new Float32Array(0)
  }

  const clampedDuration = Math.min(durationSec, 5)
  const totalSamples = Math.max(1, Math.floor(sampleRate * clampedDuration))
  const output = new Float32Array(totalSamples)

  const idealPeriod = sampleRate / frequencyHz
  // avg uses ring[idx] (delay N) and ring[idx+1] (delay N-1) => delay N - 0.5;
  // blending 0.08 * lastOut (delay N+1) shifts total loop delay to N - 0.38.
  // So N + frac must equal idealPeriod + 0.38 for exact tuning.
  const targetDelay = idealPeriod + 0.38
  let period = Math.max(2, Math.floor(targetDelay))
  let frac = targetDelay - period
  if (frac < 0.1 && period > 2) {
    period -= 1
    frac += 1
  }
  const allpassC = (1 - frac) / (1 + frac)
  const ring = new Float32Array(period)

  // Deterministic LCG PRNG so output is reproducible and side-effect free
  let state = (Math.floor(Math.abs(seed)) || 1337) >>> 0
  const nextRand = (): number => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 0x100000000
  }

  const brightness = Number.isFinite(tone.brightness) ? Math.max(0.05, Math.min(1, tone.brightness)) : 0.7
  const damping = Number.isFinite(tone.damping) ? Math.max(0.95, Math.min(0.9992, tone.damping)) : 0.996
  const pickPos = Number.isFinite(tone.pickPosition) ? Math.max(0.06, Math.min(0.45, tone.pickPosition)) : 0.18

  // Build noise burst and smooth according to brightness
  const raw = new Float32Array(period)
  for (let i = 0; i < period; i += 1) {
    raw[i] = nextRand() * 2 - 1
  }

  const smoothAlpha = 1 - brightness * 0.88
  let prev = 0
  const pickOffset = Math.max(1, Math.floor(period * pickPos))
  for (let i = 0; i < period; i += 1) {
    const smoothed = raw[i] * (1 - smoothAlpha) + prev * smoothAlpha
    prev = smoothed
    // Pick-position comb shaping adds authentic woody harmonic hollow
    const combIndex = (i - pickOffset + period) % period
    ring[i] = (smoothed - raw[combIndex] * 0.35) * 0.82
  }

  // Normalize excitation peak
  let peak = 0
  for (let i = 0; i < period; i += 1) {
    const a = Math.abs(ring[i])
    if (a > peak) peak = a
  }
  if (peak > 0.0001) {
    const scale = 0.92 / peak
    for (let i = 0; i < period; i += 1) ring[i] *= scale
  }

  // Slight pitch-dependent damping so low strings ring longer than high strings
  const effectiveDamping = Math.min(0.999, damping - Math.max(0, (frequencyHz - 220) / 14000))
  const fadeStart = Math.floor(totalSamples * 0.86)
  const fadeLen = Math.max(1, totalSamples - fadeStart)

  let idx = 0
  let lastOut = ring[period - 1]
  let apPrevX = 0
  let apPrevY = 0
  for (let i = 0; i < totalSamples; i += 1) {
    const cur = ring[idx]
    const nextIdx = (idx + 1) % period
    const avg = 0.5 * (cur + ring[nextIdx]) * effectiveDamping
    // Tiny one-pole softening to eliminate digital fizz
    const filtered = avg * 0.92 + lastOut * 0.08
    lastOut = cur
    // First-order allpass for sub-cent tuning without high-frequency damping
    const apOut = allpassC * filtered + apPrevX - allpassC * apPrevY
    apPrevX = filtered
    apPrevY = apOut
    ring[idx] = apOut
    idx = nextIdx

    let sample = cur
    if (i >= fadeStart) {
      sample *= 1 - (i - fadeStart) / fadeLen
    }
    output[i] = sample
  }

  return output
}
