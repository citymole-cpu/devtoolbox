// Pure frontend core logic for Virtual Piano.
// Zero external dependencies, zero network requests, zero persistence.

export const MIN_MIDI = 21 // A0
export const MAX_MIDI = 108 // C8
export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440

export const MIN_BASE_OCTAVE = 1
export const MAX_BASE_OCTAVE = 5
export const DEFAULT_BASE_OCTAVE = 3 // C3..C5 puts middle C (C4) right on 'Q'
export const DEFAULT_OCTAVE_COUNT = 2 // 2 octaves + top C = 25 keys

export const MIN_METRONOME_BPM = 40
export const MAX_METRONOME_BPM = 220
export const DEFAULT_METRONOME_BPM = 100

export const MIN_TEMPO_MULTIPLIER = 0.25
export const MAX_TEMPO_MULTIPLIER = 4

export const DEFAULT_MAX_RECORDED_EVENTS = 2000

export type TonePresetId = 'grand' | 'electric' | 'organ' | 'musicbox' | 'synth'
export type KeyLabelMode = 'note' | 'shortcut' | 'solfege' | 'none'
export type RecordedEventType = 'noteOn' | 'noteOff'
export type RecordingStatus = 'idle' | 'recording' | 'stopped'

export interface ToneHarmonic {
  ratio: number
  gain: number
  type: 'sine' | 'triangle' | 'sawtooth' | 'square'
  detuneCents?: number
}

export interface TonePresetConfig {
  id: TonePresetId
  harmonics: readonly ToneHarmonic[]
  attackSec: number
  decaySec: number
  sustainLevel: number
  releaseSec: number
  sustainReleaseSec: number
  filterCutoffHz: number
  filterDecayCutoffHz: number
  filterDecaySec: number
  masterGain: number
}

export const TONE_PRESETS: Record<TonePresetId, TonePresetConfig> = {
  grand: {
    id: 'grand',
    harmonics: [
      { ratio: 1, gain: 0.72, type: 'triangle' },
      { ratio: 2, gain: 0.24, type: 'sine' },
      { ratio: 3, gain: 0.08, type: 'sine' },
      { ratio: 4, gain: 0.03, type: 'sine' },
    ],
    attackSec: 0.008,
    decaySec: 1.4,
    sustainLevel: 0.14,
    releaseSec: 0.22,
    sustainReleaseSec: 1.9,
    filterCutoffHz: 3800,
    filterDecayCutoffHz: 950,
    filterDecaySec: 0.85,
    masterGain: 0.55,
  },
  electric: {
    id: 'electric',
    harmonics: [
      { ratio: 1, gain: 0.78, type: 'sine' },
      { ratio: 2, gain: 0.2, type: 'sine' },
      { ratio: 4, gain: 0.06, type: 'sine', detuneCents: 3 },
    ],
    attackSec: 0.006,
    decaySec: 1.1,
    sustainLevel: 0.25,
    releaseSec: 0.28,
    sustainReleaseSec: 1.6,
    filterCutoffHz: 3200,
    filterDecayCutoffHz: 1100,
    filterDecaySec: 0.65,
    masterGain: 0.52,
  },
  organ: {
    id: 'organ',
    harmonics: [
      { ratio: 1, gain: 0.5, type: 'sine' },
      { ratio: 2, gain: 0.28, type: 'sine' },
      { ratio: 3, gain: 0.16, type: 'sine' },
      { ratio: 4, gain: 0.09, type: 'sine' },
    ],
    attackSec: 0.015,
    decaySec: 0.1,
    sustainLevel: 0.82,
    releaseSec: 0.09,
    sustainReleaseSec: 0.45,
    filterCutoffHz: 4200,
    filterDecayCutoffHz: 3600,
    filterDecaySec: 0.2,
    masterGain: 0.42,
  },
  musicbox: {
    id: 'musicbox',
    harmonics: [
      { ratio: 1, gain: 0.72, type: 'sine' },
      { ratio: 3, gain: 0.14, type: 'sine' },
      { ratio: 6, gain: 0.04, type: 'sine', detuneCents: 2 },
    ],
    attackSec: 0.003,
    decaySec: 0.9,
    sustainLevel: 0.02,
    releaseSec: 0.35,
    sustainReleaseSec: 1.4,
    filterCutoffHz: 6000,
    filterDecayCutoffHz: 2800,
    filterDecaySec: 0.5,
    masterGain: 0.46,
  },
  synth: {
    id: 'synth',
    harmonics: [
      { ratio: 1, gain: 0.36, type: 'sawtooth', detuneCents: -5 },
      { ratio: 1, gain: 0.36, type: 'triangle', detuneCents: 5 },
      { ratio: 2, gain: 0.12, type: 'sine' },
    ],
    attackSec: 0.025,
    decaySec: 0.45,
    sustainLevel: 0.58,
    releaseSec: 0.32,
    sustainReleaseSec: 1.35,
    filterCutoffHz: 2600,
    filterDecayCutoffHz: 1150,
    filterDecaySec: 0.4,
    masterGain: 0.38,
  },
}

const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const SOLFEGE_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'] as const
const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

const NOTE_NAME_TO_OFFSET: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

// Physical keyboard layout mapped to semitone offsets from baseMidi (default C3 = 48).
// Lower octave (C3..B3): Z S X D C V G B H N J M
// Upper octave (C4..C5): Q 2 W 3 E R 5 T 6 Y 7 U I
// Extended 3rd octave (C#5..C6 when octaveCount === 3): 9 O 0 P
export interface KeyBindingEntry {
  offset: number
  code: string
  label: string
}

export const KEYBOARD_BINDINGS: readonly KeyBindingEntry[] = [
  { offset: 0, code: 'KeyZ', label: 'Z' },
  { offset: 1, code: 'KeyS', label: 'S' },
  { offset: 2, code: 'KeyX', label: 'X' },
  { offset: 3, code: 'KeyD', label: 'D' },
  { offset: 4, code: 'KeyC', label: 'C' },
  { offset: 5, code: 'KeyV', label: 'V' },
  { offset: 6, code: 'KeyG', label: 'G' },
  { offset: 7, code: 'KeyB', label: 'B' },
  { offset: 8, code: 'KeyH', label: 'H' },
  { offset: 9, code: 'KeyN', label: 'N' },
  { offset: 10, code: 'KeyJ', label: 'J' },
  { offset: 11, code: 'KeyM', label: 'M' },
  { offset: 12, code: 'KeyQ', label: 'Q' },
  { offset: 13, code: 'Digit2', label: '2' },
  { offset: 14, code: 'KeyW', label: 'W' },
  { offset: 15, code: 'Digit3', label: '3' },
  { offset: 16, code: 'KeyE', label: 'E' },
  { offset: 17, code: 'KeyR', label: 'R' },
  { offset: 18, code: 'Digit5', label: '5' },
  { offset: 19, code: 'KeyT', label: 'T' },
  { offset: 20, code: 'Digit6', label: '6' },
  { offset: 21, code: 'KeyY', label: 'Y' },
  { offset: 22, code: 'Digit7', label: '7' },
  { offset: 23, code: 'KeyU', label: 'U' },
  { offset: 24, code: 'KeyI', label: 'I' },
  { offset: 25, code: 'Digit9', label: '9' },
  { offset: 26, code: 'KeyO', label: 'O' },
  { offset: 27, code: 'Digit0', label: '0' },
  { offset: 28, code: 'KeyP', label: 'P' },
  { offset: 29, code: 'BracketLeft', label: '[' },
]

export interface PianoKeyInfo {
  midi: number
  noteName: string
  octave: number
  pitchClass: number
  solfege: string
  isBlack: boolean
  frequencyHz: number
  whiteIndex: number // For black keys, index of the white key immediately to its left
  keyCode: string | null
  keyLabel: string | null
}

export function isValidMidi(midi: number): boolean {
  return Number.isInteger(midi) && midi >= MIN_MIDI && midi <= MAX_MIDI
}

export function isBlackKey(midi: number): boolean {
  if (!isValidMidi(midi)) return false
  return BLACK_PITCH_CLASSES.has(((midi % 12) + 12) % 12)
}

export function midiToFrequency(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(midi) || !Number.isInteger(midi) || midi < MIN_MIDI || midi > MAX_MIDI) {
    return null
  }
  if (!Number.isFinite(a4Hz) || a4Hz <= 0) {
    return null
  }
  return a4Hz * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function frequencyToMidi(hz: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (!Number.isFinite(hz) || hz <= 0 || !Number.isFinite(a4Hz) || a4Hz <= 0) {
    return null
  }
  const midi = Math.round(A4_MIDI + 12 * Math.log2(hz / a4Hz))
  if (midi < MIN_MIDI || midi > MAX_MIDI) return null
  return midi
}

export function midiToNoteName(midi: number): string | null {
  if (!isValidMidi(midi)) return null
  const pitchClass = midi % 12
  const octave = Math.floor(midi / 12) - 1
  return `${NOTE_NAMES_SHARP[pitchClass]}${octave}`
}

export function midiToSolfege(midi: number): string | null {
  if (!isValidMidi(midi)) return null
  return SOLFEGE_NAMES[midi % 12]
}

export function noteNameToMidi(input: string): number | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  const match = /^([A-Ga-g])([#bB]?)(-?\d)$/.exec(trimmed)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const accidental = match[2]
  const octave = Number.parseInt(match[3], 10)
  if (!Number.isInteger(octave)) return null
  const baseOffset = NOTE_NAME_TO_OFFSET[letter]
  if (baseOffset === undefined) return null
  let offset = baseOffset
  if (accidental === '#') offset += 1
  else if (accidental === 'b' || accidental === 'B') offset -= 1
  const midi = (octave + 1) * 12 + offset
  return isValidMidi(midi) ? midi : null
}

export function formatFrequency(hz: number | null, decimals: number = 2): string {
  if (hz === null || !Number.isFinite(hz) || hz <= 0) return '—'
  const places = Number.isInteger(decimals) ? Math.max(0, Math.min(4, decimals)) : 2
  return `${hz.toFixed(places)} Hz`
}

export function clampBaseOctave(octave: number): number {
  if (!Number.isFinite(octave)) return DEFAULT_BASE_OCTAVE
  return Math.max(MIN_BASE_OCTAVE, Math.min(MAX_BASE_OCTAVE, Math.round(octave)))
}

export function clampOctaveCount(count: number): number {
  if (!Number.isFinite(count)) return DEFAULT_OCTAVE_COUNT
  return Math.max(1, Math.min(3, Math.round(count)))
}

export function getBaseMidi(baseOctave: number): number {
  const oct = clampBaseOctave(baseOctave)
  // C of octave = (octave + 1) * 12
  return (oct + 1) * 12
}

export function buildPianoKeys(
  baseOctave: number = DEFAULT_BASE_OCTAVE,
  octaveCount: number = DEFAULT_OCTAVE_COUNT,
  includeTopC: boolean = true
): PianoKeyInfo[] {
  const safeBaseOctave = clampBaseOctave(baseOctave)
  const safeOctaveCount = clampOctaveCount(octaveCount)
  const startMidi = getBaseMidi(safeBaseOctave)
  const totalSemitones = safeOctaveCount * 12 + (includeTopC ? 1 : 0)
  const endMidi = Math.min(MAX_MIDI, startMidi + totalSemitones - 1)

  const bindingByOffset = new Map<number, KeyBindingEntry>()
  for (const entry of KEYBOARD_BINDINGS) {
    bindingByOffset.set(entry.offset, entry)
  }

  const keys: PianoKeyInfo[] = []
  let whiteCount = 0

  for (let midi = startMidi; midi <= endMidi; midi += 1) {
    const pitchClass = midi % 12
    const octave = Math.floor(midi / 12) - 1
    const black = BLACK_PITCH_CLASSES.has(pitchClass)
    const offset = midi - startMidi
    const binding = bindingByOffset.get(offset)
    const frequencyHz = midiToFrequency(midi) ?? DEFAULT_A4_HZ

    if (black) {
      keys.push({
        midi,
        noteName: `${NOTE_NAMES_SHARP[pitchClass]}${octave}`,
        octave,
        pitchClass,
        solfege: SOLFEGE_NAMES[pitchClass],
        isBlack: true,
        frequencyHz,
        whiteIndex: Math.max(0, whiteCount - 1),
        keyCode: binding?.code ?? null,
        keyLabel: binding?.label ?? null,
      })
    } else {
      keys.push({
        midi,
        noteName: `${NOTE_NAMES_SHARP[pitchClass]}${octave}`,
        octave,
        pitchClass,
        solfege: SOLFEGE_NAMES[pitchClass],
        isBlack: false,
        frequencyHz,
        whiteIndex: whiteCount,
        keyCode: binding?.code ?? null,
        keyLabel: binding?.label ?? null,
      })
      whiteCount += 1
    }
  }

  return keys
}

export function buildKeyboardCodeMap(keys: readonly PianoKeyInfo[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const key of keys) {
    if (key.keyCode && isValidMidi(key.midi)) {
      map.set(key.keyCode, key.midi)
    }
  }
  return map
}

export function mapKeyCodeToMidi(
  code: string,
  baseOctave: number = DEFAULT_BASE_OCTAVE,
  octaveCount: number = DEFAULT_OCTAVE_COUNT
): number | null {
  if (typeof code !== 'string' || !code) return null
  const startMidi = getBaseMidi(baseOctave)
  const maxOffset = clampOctaveCount(octaveCount) * 12 // include top C
  for (const entry of KEYBOARD_BINDINGS) {
    if (entry.code === code) {
      if (entry.offset > maxOffset) return null
      const midi = startMidi + entry.offset
      return isValidMidi(midi) ? midi : null
    }
  }
  return null
}

// ============================================================
// Recording state machine (pure functions, injectable clock)
// ============================================================

export interface RecordedNoteEvent {
  id: number
  type: RecordedEventType
  midi: number
  timeMs: number
  velocity: number
}

export interface RecordingState {
  status: RecordingStatus
  startedAt: number | null
  nextId: number
  events: readonly RecordedNoteEvent[]
  maxEvents: number
}

export function clampVelocity(velocity: number): number {
  if (!Number.isFinite(velocity)) return 0.8
  return Math.max(0.05, Math.min(1, velocity))
}

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0.75
  return Math.max(0, Math.min(1, volume))
}

export function clampTempoMultiplier(multiplier: number): number {
  if (!Number.isFinite(multiplier) || multiplier <= 0) return 1
  return Math.max(MIN_TEMPO_MULTIPLIER, Math.min(MAX_TEMPO_MULTIPLIER, multiplier))
}

export function createRecordingState(maxEvents: number = DEFAULT_MAX_RECORDED_EVENTS): RecordingState {
  const safeMax =
    Number.isInteger(maxEvents) && maxEvents > 0
      ? Math.min(10000, maxEvents)
      : DEFAULT_MAX_RECORDED_EVENTS
  return {
    status: 'idle',
    startedAt: null,
    nextId: 1,
    events: [],
    maxEvents: safeMax,
  }
}

export function startRecording(state: RecordingState, nowMs: number): RecordingState {
  if (!Number.isFinite(nowMs) || nowMs < 0) return state
  return {
    ...state,
    status: 'recording',
    startedAt: nowMs,
    nextId: 1,
    events: [],
  }
}

export function recordNoteEvent(
  state: RecordingState,
  input: { type: RecordedEventType; midi: number; nowMs: number; velocity?: number }
): RecordingState {
  if (state.status !== 'recording' || state.startedAt === null) return state
  if (state.events.length >= state.maxEvents) return state
  if (input.type !== 'noteOn' && input.type !== 'noteOff') return state
  if (!isValidMidi(input.midi)) return state
  if (!Number.isFinite(input.nowMs) || input.nowMs < state.startedAt) return state

  const event: RecordedNoteEvent = {
    id: state.nextId,
    type: input.type,
    midi: input.midi,
    timeMs: Math.round((input.nowMs - state.startedAt) * 100) / 100,
    velocity: input.velocity === undefined ? 0.85 : clampVelocity(input.velocity),
  }

  return {
    ...state,
    nextId: state.nextId + 1,
    events: [...state.events, event],
  }
}

export function stopRecording(state: RecordingState, nowMs?: number): RecordingState {
  if (state.status !== 'recording') return state
  if (nowMs !== undefined && !Number.isFinite(nowMs)) return state

  const closedEvents: RecordedNoteEvent[] = [...state.events]
  const activeMidis = new Set<number>()
  for (const ev of closedEvents) {
    if (ev.type === 'noteOn') activeMidis.add(ev.midi)
    else activeMidis.delete(ev.midi)
  }

  const endTime =
    nowMs !== undefined && state.startedAt !== null && nowMs >= state.startedAt
      ? Math.round((nowMs - state.startedAt) * 100) / 100
      : closedEvents.length > 0
        ? closedEvents[closedEvents.length - 1].timeMs + 250
        : 0

  let nextId = state.nextId
  for (const midi of activeMidis) {
    if (closedEvents.length >= state.maxEvents) break
    closedEvents.push({
      id: nextId,
      type: 'noteOff',
      midi,
      timeMs: endTime,
      velocity: 0,
    })
    nextId += 1
  }

  return {
    ...state,
    status: 'stopped',
    startedAt: null,
    nextId,
    events: closedEvents,
  }
}

export function clearRecording(state: RecordingState): RecordingState {
  return {
    status: 'idle',
    startedAt: null,
    nextId: 1,
    events: [],
    maxEvents: state.maxEvents,
  }
}

// ============================================================
// Playback scheduler (pure functions, injectable clock)
// ============================================================

export interface ScheduledPlaybackEvent extends RecordedNoteEvent {
  scheduledMs: number
}

export function getRecordingDurationMs(events: readonly RecordedNoteEvent[]): number {
  let maxTime = 0
  for (const ev of events) {
    if (isValidMidi(ev.midi) && Number.isFinite(ev.timeMs) && ev.timeMs > maxTime) {
      maxTime = ev.timeMs
    }
  }
  return maxTime
}

export function countRecordedNotes(events: readonly RecordedNoteEvent[]): number {
  let count = 0
  for (const ev of events) {
    if (ev.type === 'noteOn' && isValidMidi(ev.midi) && Number.isFinite(ev.timeMs) && ev.timeMs >= 0) {
      count += 1
    }
  }
  return count
}

export function buildPlaybackSchedule(
  events: readonly RecordedNoteEvent[],
  tempoMultiplier: number = 1
): ScheduledPlaybackEvent[] {
  const safeTempo = clampTempoMultiplier(tempoMultiplier)
  const valid = events
    .map((ev, index) => ({ ev, index }))
    .filter(
      ({ ev }) =>
        (ev.type === 'noteOn' || ev.type === 'noteOff') &&
        isValidMidi(ev.midi) &&
        Number.isFinite(ev.timeMs) &&
        ev.timeMs >= 0
    )

  if (valid.length === 0) return []

  valid.sort((a, b) => {
    if (a.ev.timeMs !== b.ev.timeMs) return a.ev.timeMs - b.ev.timeMs
    // Release before re-triggering at identical timestamps
    if (a.ev.type !== b.ev.type) return a.ev.type === 'noteOff' ? -1 : 1
    return a.index - b.index
  })

  const origin = valid[0].ev.timeMs
  return valid.map(({ ev }) => ({
    ...ev,
    scheduledMs: Math.round(((ev.timeMs - origin) / safeTempo) * 100) / 100,
  }))
}

export interface DueEventsResult {
  dueEvents: ScheduledPlaybackEvent[]
  nextCursor: number
  done: boolean
}

export function getDuePlaybackEvents(
  schedule: readonly ScheduledPlaybackEvent[],
  elapsedMs: number,
  cursor: number = 0
): DueEventsResult {
  if (schedule.length === 0) {
    return { dueEvents: [], nextCursor: 0, done: true }
  }
  const safeCursor =
    Number.isInteger(cursor) && cursor >= 0 ? Math.min(cursor, schedule.length) : 0
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    return { dueEvents: [], nextCursor: safeCursor, done: safeCursor >= schedule.length }
  }

  const dueEvents: ScheduledPlaybackEvent[] = []
  let nextCursor = safeCursor
  while (nextCursor < schedule.length && schedule[nextCursor].scheduledMs <= elapsedMs) {
    dueEvents.push(schedule[nextCursor])
    nextCursor += 1
  }

  return {
    dueEvents,
    nextCursor,
    done: nextCursor >= schedule.length,
  }
}

// ============================================================
// Built-in Public Domain Short Melodies (no copyrighted material)
// ============================================================

export interface MelodyNoteStep {
  midi: number | null // null represents a rest
  beats: number
  velocity?: number
}

export type DemoMelodyId = 'twinkle' | 'ode-to-joy' | 'frere-jacques' | 'c-major-scale'

export interface DemoMelody {
  id: DemoMelodyId
  bpm: number
  steps: readonly MelodyNoteStep[]
}

export const DEMO_MELODIES: readonly DemoMelody[] = [
  {
    // Traditional 18th-century French melody "Ah! vous dirai-je, Maman" (Public Domain)
    id: 'twinkle',
    bpm: 112,
    steps: [
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 65, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 67, beats: 1 }, { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 65, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 65, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },
  {
    // Ludwig van Beethoven, Symphony No. 9 theme (1824, Public Domain)
    id: 'ode-to-joy',
    bpm: 118,
    steps: [
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 64, beats: 1.5 }, { midi: 62, beats: 0.5 }, { midi: 62, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1.5 }, { midi: 60, beats: 0.5 }, { midi: 60, beats: 2 },
    ],
  },
  {
    // Traditional French round "Frère Jacques" (Public Domain)
    id: 'frere-jacques',
    bpm: 120,
    steps: [
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 67, beats: 0.5 }, { midi: 69, beats: 0.5 }, { midi: 67, beats: 0.5 }, { midi: 65, beats: 0.5 },
      { midi: 64, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 67, beats: 0.5 }, { midi: 69, beats: 0.5 }, { midi: 67, beats: 0.5 }, { midi: 65, beats: 0.5 },
      { midi: 64, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 55, beats: 1 }, { midi: 60, beats: 2 },
      { midi: 60, beats: 1 }, { midi: 55, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },
  {
    // Pure musical practice exercise: C major scale + triad arpeggio
    id: 'c-major-scale',
    bpm: 126,
    steps: [
      { midi: 60, beats: 0.5 }, { midi: 62, beats: 0.5 }, { midi: 64, beats: 0.5 }, { midi: 65, beats: 0.5 },
      { midi: 67, beats: 0.5 }, { midi: 69, beats: 0.5 }, { midi: 71, beats: 0.5 }, { midi: 72, beats: 1 },
      { midi: 71, beats: 0.5 }, { midi: 69, beats: 0.5 }, { midi: 67, beats: 0.5 }, { midi: 65, beats: 0.5 },
      { midi: 64, beats: 0.5 }, { midi: 62, beats: 0.5 }, { midi: 60, beats: 1 },
      { midi: 60, beats: 0.5 }, { midi: 64, beats: 0.5 }, { midi: 67, beats: 0.5 }, { midi: 72, beats: 1 },
      { midi: 67, beats: 0.5 }, { midi: 64, beats: 0.5 }, { midi: 60, beats: 1.5 },
    ],
  },
]

export function buildMelodyEvents(melody: DemoMelody): RecordedNoteEvent[] {
  const safeBpm = clampMetronomeBpm(melody.bpm)
  const msPerBeat = 60000 / safeBpm
  const events: RecordedNoteEvent[] = []
  let cursorMs = 0
  let id = 1

  for (const step of melody.steps) {
    if (!Number.isFinite(step.beats) || step.beats <= 0) continue
    const durationMs = step.beats * msPerBeat
    if (step.midi !== null && isValidMidi(step.midi)) {
      const releaseMs = Math.max(durationMs * 0.86, durationMs - 45)
      events.push({
        id: id++,
        type: 'noteOn',
        midi: step.midi,
        timeMs: Math.round(cursorMs * 100) / 100,
        velocity: step.velocity === undefined ? 0.82 : clampVelocity(step.velocity),
      })
      events.push({
        id: id++,
        type: 'noteOff',
        midi: step.midi,
        timeMs: Math.round((cursorMs + releaseMs) * 100) / 100,
        velocity: 0,
      })
    }
    cursorMs += durationMs
  }

  return events
}

// ============================================================
// Metronome beat calculation (pure functions, injectable clock)
// ============================================================

export interface MetronomeState {
  running: boolean
  bpm: number
  beatsPerBar: number
  currentBeat: number // 0-indexed within bar; -1 before first tick
  lastTickMs: number | null
  totalBeats: number
}

export interface MetronomeTickResult {
  state: MetronomeState
  ticked: boolean
  beatIndex: number
  isAccent: boolean
}

export function clampMetronomeBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return DEFAULT_METRONOME_BPM
  return Math.max(MIN_METRONOME_BPM, Math.min(MAX_METRONOME_BPM, Math.round(bpm)))
}

export function clampBeatsPerBar(beats: number): number {
  if (!Number.isFinite(beats)) return 4
  return Math.max(2, Math.min(12, Math.round(beats)))
}

export function getBeatIntervalMs(bpm: number): number {
  return 60000 / clampMetronomeBpm(bpm)
}

export function createMetronomeState(
  bpm: number = DEFAULT_METRONOME_BPM,
  beatsPerBar: number = 4
): MetronomeState {
  return {
    running: false,
    bpm: clampMetronomeBpm(bpm),
    beatsPerBar: clampBeatsPerBar(beatsPerBar),
    currentBeat: -1,
    lastTickMs: null,
    totalBeats: 0,
  }
}

export function setMetronomeBpm(state: MetronomeState, bpm: number): MetronomeState {
  return {
    ...state,
    bpm: clampMetronomeBpm(bpm),
  }
}

export function setMetronomeBeatsPerBar(state: MetronomeState, beatsPerBar: number): MetronomeState {
  const safeBeats = clampBeatsPerBar(beatsPerBar)
  return {
    ...state,
    beatsPerBar: safeBeats,
    currentBeat: state.currentBeat >= 0 ? state.currentBeat % safeBeats : -1,
  }
}

export function startMetronome(state: MetronomeState): MetronomeState {
  return {
    ...state,
    running: true,
    currentBeat: -1,
    lastTickMs: null,
    totalBeats: 0,
  }
}

export function stopMetronome(state: MetronomeState): MetronomeState {
  return {
    ...state,
    running: false,
    currentBeat: -1,
    lastTickMs: null,
  }
}

export function computeMetronomeTick(state: MetronomeState, nowMs: number): MetronomeTickResult {
  if (!state.running || !Number.isFinite(nowMs) || nowMs < 0) {
    return {
      state,
      ticked: false,
      beatIndex: state.currentBeat,
      isAccent: false,
    }
  }

  const intervalMs = getBeatIntervalMs(state.bpm)
  if (state.lastTickMs === null) {
    const nextState: MetronomeState = {
      ...state,
      currentBeat: 0,
      lastTickMs: nowMs,
      totalBeats: state.totalBeats + 1,
    }
    return {
      state: nextState,
      ticked: true,
      beatIndex: 0,
      isAccent: true,
    }
  }

  const elapsed = nowMs - state.lastTickMs
  if (elapsed < 0 || elapsed < intervalMs) {
    return {
      state,
      ticked: false,
      beatIndex: state.currentBeat,
      isAccent: false,
    }
  }

  const nextBeat = (state.currentBeat + 1) % state.beatsPerBar
  // Anchor to expected grid (prevent drift) unless far behind (> 2 beats)
  const nextTickMs =
    elapsed > intervalMs * 2 ? nowMs : state.lastTickMs + intervalMs

  const nextState: MetronomeState = {
    ...state,
    currentBeat: nextBeat,
    lastTickMs: nextTickMs,
    totalBeats: state.totalBeats + 1,
  }
  return {
    state: nextState,
    ticked: true,
    beatIndex: nextBeat,
    isAccent: nextBeat === 0,
  }
}
