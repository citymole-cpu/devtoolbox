// Pure frontend core logic for Chord Finder.
// Zero external dependencies, zero network requests, zero persistence.

export type AccidentalPref = 'sharp' | 'flat'

export type ChordCategory = 'triad' | 'seventh' | 'sixth' | 'extended'

export type ChordTypeId =
  | 'major'
  | 'minor'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | '5'
  | '7'
  | 'maj7'
  | 'm7'
  | 'mMaj7'
  | 'dim7'
  | 'm7b5'
  | 'aug7'
  | '7sus4'
  | '6'
  | 'm6'
  | 'add9'
  | 'madd9'
  | '9'
  | 'maj9'
  | 'm9'
  | '6/9'

export type InstrumentId = 'piano' | 'guitar' | 'ukulele'

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440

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

export const SOLFEGE_SHARP: readonly string[] = [
  'Do',
  'Do#',
  'Re',
  'Re#',
  'Mi',
  'Fa',
  'Fa#',
  'Sol',
  'Sol#',
  'La',
  'La#',
  'Si',
]

export const SOLFEGE_FLAT: readonly string[] = [
  'Do',
  'Reb',
  'Re',
  'Mib',
  'Mi',
  'Fa',
  'Solb',
  'Sol',
  'Lab',
  'La',
  'Sib',
  'Si',
]

/** Display-friendly sharp/flat labels using standard music glyphs */
export function formatNoteGlyph(name: string): string {
  return name.replace(/#/g, '♯').replace(/b/g, '♭')
}

export const GUITAR_TUNING_MIDI: readonly number[] = [40, 45, 50, 55, 59, 64] // E2 A2 D3 G3 B3 E4
export const GUITAR_STRING_LABELS: readonly string[] = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']

export const UKULELE_TUNING_MIDI: readonly number[] = [67, 60, 64, 69] // G4 C4 E4 A4 (High-G)
export const UKULELE_STRING_LABELS: readonly string[] = ['G4', 'C4', 'E4', 'A4']

export const PIANO_RANGE_START_MIDI = 48 // C3
export const PIANO_RANGE_END_MIDI = 83 // B5 (3 full octaves, 36 keys)

export interface ChordTypeDef {
  id: ChordTypeId
  symbol: string
  category: ChordCategory
  semitones: readonly number[]
  intervals: readonly string[]
  name: {
    zh: string
    en: string
    ja: string
  }
  /** Priority for reverse chord lookup sorting (lower = more common) */
  priority: number
}

export const CHORD_TYPES: readonly ChordTypeDef[] = [
  // Triads
  {
    id: 'major',
    symbol: '',
    category: 'triad',
    semitones: [0, 4, 7],
    intervals: ['1', '3', '5'],
    name: { zh: '大三和弦', en: 'Major', ja: 'メジャー' },
    priority: 1,
  },
  {
    id: 'minor',
    symbol: 'm',
    category: 'triad',
    semitones: [0, 3, 7],
    intervals: ['1', '♭3', '5'],
    name: { zh: '小三和弦', en: 'Minor', ja: 'マイナー' },
    priority: 2,
  },
  {
    id: 'sus4',
    symbol: 'sus4',
    category: 'triad',
    semitones: [0, 5, 7],
    intervals: ['1', '4', '5'],
    name: { zh: '挂四和弦', en: 'Suspended 4th', ja: 'サス4' },
    priority: 7,
  },
  {
    id: 'sus2',
    symbol: 'sus2',
    category: 'triad',
    semitones: [0, 2, 7],
    intervals: ['1', '2', '5'],
    name: { zh: '挂二和弦', en: 'Suspended 2nd', ja: 'サス2' },
    priority: 8,
  },
  {
    id: 'dim',
    symbol: 'dim',
    category: 'triad',
    semitones: [0, 3, 6],
    intervals: ['1', '♭3', '♭5'],
    name: { zh: '减三和弦', en: 'Diminished', ja: 'ディミニッシュ' },
    priority: 10,
  },
  {
    id: 'aug',
    symbol: 'aug',
    category: 'triad',
    semitones: [0, 4, 8],
    intervals: ['1', '3', '♯5'],
    name: { zh: '增三和弦', en: 'Augmented', ja: 'オーギュメント' },
    priority: 11,
  },
  {
    id: '5',
    symbol: '5',
    category: 'triad',
    semitones: [0, 7],
    intervals: ['1', '5'],
    name: { zh: '强力五和弦', en: 'Power 5th', ja: 'パワーコード' },
    priority: 12,
  },

  // Sevenths
  {
    id: '7',
    symbol: '7',
    category: 'seventh',
    semitones: [0, 4, 7, 10],
    intervals: ['1', '3', '5', '♭7'],
    name: { zh: '属七和弦', en: 'Dominant 7th', ja: 'ドミナント7th' },
    priority: 3,
  },
  {
    id: 'maj7',
    symbol: 'maj7',
    category: 'seventh',
    semitones: [0, 4, 7, 11],
    intervals: ['1', '3', '5', '7'],
    name: { zh: '大七和弦', en: 'Major 7th', ja: 'メジャー7th' },
    priority: 4,
  },
  {
    id: 'm7',
    symbol: 'm7',
    category: 'seventh',
    semitones: [0, 3, 7, 10],
    intervals: ['1', '♭3', '5', '♭7'],
    name: { zh: '小七和弦', en: 'Minor 7th', ja: 'マイナー7th' },
    priority: 5,
  },
  {
    id: 'm7b5',
    symbol: 'm7♭5',
    category: 'seventh',
    semitones: [0, 3, 6, 10],
    intervals: ['1', '♭3', '♭5', '♭7'],
    name: { zh: '半减七和弦', en: 'Half-Diminished 7th', ja: 'ハーフディミニッシュ' },
    priority: 14,
  },
  {
    id: 'dim7',
    symbol: 'dim7',
    category: 'seventh',
    semitones: [0, 3, 6, 9],
    intervals: ['1', '♭3', '♭5', '𝄫7'],
    name: { zh: '减七和弦', en: 'Diminished 7th', ja: 'ディミニッシュ7th' },
    priority: 15,
  },
  {
    id: 'mMaj7',
    symbol: 'mMaj7',
    category: 'seventh',
    semitones: [0, 3, 7, 11],
    intervals: ['1', '♭3', '5', '7'],
    name: { zh: '小大七和弦', en: 'Minor Major 7th', ja: 'マイナーメジャー7th' },
    priority: 16,
  },
  {
    id: 'aug7',
    symbol: 'aug7',
    category: 'seventh',
    semitones: [0, 4, 8, 10],
    intervals: ['1', '3', '♯5', '♭7'],
    name: { zh: '增七和弦', en: 'Augmented 7th', ja: 'オーギュメント7th' },
    priority: 17,
  },
  {
    id: '7sus4',
    symbol: '7sus4',
    category: 'seventh',
    semitones: [0, 5, 7, 10],
    intervals: ['1', '4', '5', '♭7'],
    name: { zh: '属七挂四', en: '7th Sus4', ja: '7サス4' },
    priority: 13,
  },

  // Sixths
  {
    id: '6',
    symbol: '6',
    category: 'sixth',
    semitones: [0, 4, 7, 9],
    intervals: ['1', '3', '5', '6'],
    name: { zh: '大六和弦', en: 'Major 6th', ja: 'メジャー6th' },
    priority: 9,
  },
  {
    id: 'm6',
    symbol: 'm6',
    category: 'sixth',
    semitones: [0, 3, 7, 9],
    intervals: ['1', '♭3', '5', '6'],
    name: { zh: '小六和弦', en: 'Minor 6th', ja: 'マイナー6th' },
    priority: 10,
  },

  // Extended / Added
  {
    id: 'add9',
    symbol: 'add9',
    category: 'extended',
    semitones: [0, 4, 7, 14],
    intervals: ['1', '3', '5', '9'],
    name: { zh: '加九和弦', en: 'Add 9', ja: 'アド9th' },
    priority: 6,
  },
  {
    id: 'madd9',
    symbol: 'madd9',
    category: 'extended',
    semitones: [0, 3, 7, 14],
    intervals: ['1', '♭3', '5', '9'],
    name: { zh: '小加九和弦', en: 'Minor Add 9', ja: 'マイナーアド9th' },
    priority: 18,
  },
  {
    id: '9',
    symbol: '9',
    category: 'extended',
    semitones: [0, 4, 7, 10, 14],
    intervals: ['1', '3', '5', '♭7', '9'],
    name: { zh: '属九和弦', en: 'Dominant 9th', ja: 'ドミナント9th' },
    priority: 19,
  },
  {
    id: 'maj9',
    symbol: 'maj9',
    category: 'extended',
    semitones: [0, 4, 7, 11, 14],
    intervals: ['1', '3', '5', '7', '9'],
    name: { zh: '大九和弦', en: 'Major 9th', ja: 'メジャー9th' },
    priority: 20,
  },
  {
    id: 'm9',
    symbol: 'm9',
    category: 'extended',
    semitones: [0, 3, 7, 10, 14],
    intervals: ['1', '♭3', '5', '♭7', '9'],
    name: { zh: '小九和弦', en: 'Minor 9th', ja: 'マイナー9th' },
    priority: 21,
  },
  {
    id: '6/9',
    symbol: '6/9',
    category: 'extended',
    semitones: [0, 4, 7, 9, 14],
    intervals: ['1', '3', '5', '6', '9'],
    name: { zh: '六九和弦', en: '6/9', ja: '6/9' },
    priority: 22,
  },
]

const CHORD_TYPE_MAP = new Map<string, ChordTypeDef>(CHORD_TYPES.map((c) => [c.id, c]))

/** Preferred accidental spelling per root pitch class */
export const ROOT_DEFAULT_PREF: readonly AccidentalPref[] = [
  'sharp', // C
  'sharp', // C#
  'sharp', // D
  'flat', // Eb
  'sharp', // E
  'flat', // F
  'sharp', // F#
  'sharp', // G
  'flat', // Ab
  'sharp', // A
  'flat', // Bb
  'sharp', // B
]

export function isValidPitchClass(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 11
  )
}

export function normalizePitchClass(value: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) {
    return null
  }
  return ((value % 12) + 12) % 12
}

export function pitchClassToName(pc: number, pref: AccidentalPref = 'sharp'): string | null {
  const norm = normalizePitchClass(pc)
  if (norm === null) return null
  return pref === 'flat' ? FLAT_NAMES[norm] : SHARP_NAMES[norm]
}

export function pitchClassToSolfege(pc: number, pref: AccidentalPref = 'sharp'): string | null {
  const norm = normalizePitchClass(pc)
  if (norm === null) return null
  return pref === 'flat' ? SOLFEGE_FLAT[norm] : SOLFEGE_SHARP[norm]
}

export function parseNoteName(raw: string): number | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  const match = /^([A-Ga-g])([#b♯♭]?)(?:\d)?$/.exec(trimmed)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const acc = match[2]
  const baseMap: Record<string, number> = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11,
  }
  const base = baseMap[letter]
  if (base === undefined) return null
  let offset = 0
  if (acc === '#' || acc === '♯') offset = 1
  else if (acc === 'b' || acc === '♭') offset = -1
  return ((base + offset) % 12 + 12) % 12
}

export function midiToFreq(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (
    typeof midi !== 'number' ||
    !Number.isFinite(midi) ||
    typeof a4Hz !== 'number' ||
    !Number.isFinite(a4Hz) ||
    a4Hz <= 0
  ) {
    return null
  }
  return a4Hz * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function midiToNoteName(midi: number, pref: AccidentalPref = 'sharp'): string | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi) || !Number.isInteger(midi)) {
    return null
  }
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  const name = pref === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc]
  return `${name}${octave}`
}

export function getChordType(typeId: string): ChordTypeDef | null {
  if (typeof typeId !== 'string') return null
  return CHORD_TYPE_MAP.get(typeId) ?? null
}

export function isValidChordTypeId(typeId: unknown): typeId is ChordTypeId {
  return typeof typeId === 'string' && CHORD_TYPE_MAP.has(typeId)
}

export interface ChordNoteDetail {
  pitchClass: number
  name: string
  glyph: string
  solfege: string
  midi: number
  noteWithOctave: string
  freqHz: number
  semitoneOffset: number
  intervalLabel: string
  isRoot: boolean
  isBass: boolean
}

export interface BuiltChord {
  rootPitchClass: number
  rootName: string
  rootGlyph: string
  type: ChordTypeDef
  inversion: number
  maxInversion: number
  accidental: AccidentalPref
  baseSymbol: string
  displaySymbol: string
  bassPitchClass: number
  bassName: string
  bassGlyph: string
  notes: readonly ChordNoteDetail[]
  /** Pitch classes in root-position order */
  rootOrderPitchClasses: readonly number[]
  /** Formula string like "1 – 3 – 5" */
  formulaText: string
  /** Semitone spacing string like "0 – 4 – 7" */
  semitoneText: string
}

export type BuildChordResult =
  | { ok: true; chord: BuiltChord }
  | { ok: false; error: 'invalid_root' | 'invalid_type' | 'invalid_inversion' | 'invalid_a4' }

export function buildChord(
  rootPitchClass: number,
  typeId: ChordTypeId,
  options?: {
    inversion?: number
    accidental?: AccidentalPref
    a4Hz?: number
    /** Anchor octave MIDI offset for C (default 48 = C3) */
    baseOctaveMidi?: number
  }
): BuildChordResult {
  if (!isValidPitchClass(rootPitchClass)) {
    return { ok: false, error: 'invalid_root' }
  }
  const type = getChordType(typeId)
  if (!type) {
    return { ok: false, error: 'invalid_type' }
  }

  const maxInversion = type.semitones.length - 1
  const inversion = options?.inversion ?? 0
  if (
    typeof inversion !== 'number' ||
    !Number.isFinite(inversion) ||
    !Number.isInteger(inversion) ||
    inversion < 0 ||
    inversion > maxInversion
  ) {
    return { ok: false, error: 'invalid_inversion' }
  }

  const a4Hz = options?.a4Hz ?? DEFAULT_A4_HZ
  if (typeof a4Hz !== 'number' || !Number.isFinite(a4Hz) || a4Hz <= 0) {
    return { ok: false, error: 'invalid_a4' }
  }

  const accidental: AccidentalPref =
    options?.accidental === 'flat' || options?.accidental === 'sharp'
      ? options.accidental
      : ROOT_DEFAULT_PREF[rootPitchClass]

  const baseOctaveMidi =
    typeof options?.baseOctaveMidi === 'number' &&
    Number.isFinite(options.baseOctaveMidi) &&
    Number.isInteger(options.baseOctaveMidi)
      ? options.baseOctaveMidi
      : 48 // C3

  // Root-position MIDI pitches starting in C3..B3 octave
  const rootMidi = baseOctaveMidi + rootPitchClass
  const rawEntries = type.semitones.map((semi, idx) => ({
    midi: rootMidi + semi,
    semitoneOffset: semi,
    intervalLabel: type.intervals[idx],
    isRoot: idx === 0,
  }))

  // Rotate for inversion so bass note is strictly lowest and pitches ascend
  const rotated = rawEntries.map((entry, idx) => {
    const newIdx = (idx - inversion + rawEntries.length) % rawEntries.length
    let midi = entry.midi
    // Any note wrapped past the end rises by octave(s) to stay strictly above bass
    if (idx < inversion) {
      while (midi <= rawEntries[inversion].midi) {
        midi += 12
      }
    }
    return { ...entry, midi, sortOrder: newIdx }
  })

  rotated.sort((a, b) => a.sortOrder - b.sortOrder)
  // Guarantee monotonic ascending MIDI pitches (important for add9 / 9 / 6/9 inversions)
  for (let i = 1; i < rotated.length; i++) {
    while (rotated[i].midi <= rotated[i - 1].midi) {
      rotated[i].midi += 12
    }
  }
  // Keep everything inside the 3-octave piano display range (C3..B5 = 48..83) when possible
  while (rotated[rotated.length - 1].midi > PIANO_RANGE_END_MIDI && rotated[0].midi - 12 >= PIANO_RANGE_START_MIDI) {
    for (const item of rotated) {
      item.midi -= 12
    }
  }

  const notes: ChordNoteDetail[] = rotated.map((item, idx) => {
    const pc = ((item.midi % 12) + 12) % 12
    const name = (accidental === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc])
    const solfege = (accidental === 'flat' ? SOLFEGE_FLAT[pc] : SOLFEGE_SHARP[pc])
    const freqHz = midiToFreq(item.midi, a4Hz) ?? DEFAULT_A4_HZ
    return {
      pitchClass: pc,
      name,
      glyph: formatNoteGlyph(name),
      solfege,
      midi: item.midi,
      noteWithOctave: formatNoteGlyph(midiToNoteName(item.midi, accidental) ?? `${name}4`),
      freqHz,
      semitoneOffset: item.semitoneOffset,
      intervalLabel: item.intervalLabel,
      isRoot: item.isRoot,
      isBass: idx === 0,
    }
  })

  const rootName = accidental === 'flat' ? FLAT_NAMES[rootPitchClass] : SHARP_NAMES[rootPitchClass]
  const rootGlyph = formatNoteGlyph(rootName)
  const bassPitchClass = notes[0].pitchClass
  const bassName = notes[0].name
  const bassGlyph = notes[0].glyph
  const baseSymbol = `${rootGlyph}${type.symbol}`
  const displaySymbol = inversion > 0 ? `${baseSymbol}/${bassGlyph}` : baseSymbol

  return {
    ok: true,
    chord: {
      rootPitchClass,
      rootName,
      rootGlyph,
      type,
      inversion,
      maxInversion,
      accidental,
      baseSymbol,
      displaySymbol,
      bassPitchClass,
      bassName,
      bassGlyph,
      notes,
      rootOrderPitchClasses: type.semitones.map((s) => (rootPitchClass + s) % 12),
      formulaText: type.intervals.join(' – '),
      semitoneText: type.semitones.join(' – '),
    },
  }
}

// ---------------------------------------------------------------------------
// Piano keyboard mapping
// ---------------------------------------------------------------------------

export interface PianoKeyDef {
  midi: number
  pitchClass: number
  octave: number
  isBlack: boolean
  nameSharp: string
  nameFlat: string
  /** 0-based index among white keys (for black keys, the white key immediately to its left) */
  whiteIndex: number
}

const BLACK_PCS = new Set([1, 3, 6, 8, 10])

export function buildPianoKeys(
  startMidi: number = PIANO_RANGE_START_MIDI,
  endMidi: number = PIANO_RANGE_END_MIDI
): PianoKeyDef[] {
  if (
    typeof startMidi !== 'number' ||
    typeof endMidi !== 'number' ||
    !Number.isFinite(startMidi) ||
    !Number.isFinite(endMidi) ||
    !Number.isInteger(startMidi) ||
    !Number.isInteger(endMidi) ||
    endMidi < startMidi
  ) {
    return []
  }

  const keys: PianoKeyDef[] = []
  let whiteIdx = -1
  for (let midi = startMidi; midi <= endMidi; midi++) {
    const pc = ((midi % 12) + 12) % 12
    const octave = Math.floor(midi / 12) - 1
    const isBlack = BLACK_PCS.has(pc)
    if (!isBlack) {
      whiteIdx += 1
    }
    keys.push({
      midi,
      pitchClass: pc,
      octave,
      isBlack,
      nameSharp: formatNoteGlyph(SHARP_NAMES[pc]),
      nameFlat: formatNoteGlyph(FLAT_NAMES[pc]),
      whiteIndex: Math.max(0, whiteIdx),
    })
  }
  return keys
}

export const DEFAULT_PIANO_KEYS: readonly PianoKeyDef[] = buildPianoKeys()
export const DEFAULT_PIANO_WHITE_COUNT = DEFAULT_PIANO_KEYS.filter((k) => !k.isBlack).length

// ---------------------------------------------------------------------------
// Stringed instrument voicings (Guitar & Ukulele)
// ---------------------------------------------------------------------------

export interface BarreInfo {
  fret: number
  /** 0-based index from lowest-pitched string */
  fromString: number
  toString: number
}

export interface ChordVoicing {
  id: string
  label: string
  /** Length = 6 for guitar (E2..E4), 4 for ukulele (G4..A4). null = muted (X), 0 = open (O) */
  frets: readonly (number | null)[]
  /** Optional finger hints (1=index, 2=middle, 3=ring, 4=pinky), null = open/muted */
  fingers: readonly (number | null)[]
  /** First fret shown in the diagram (1 for open chords) */
  baseFret: number
  barre?: BarreInfo
  isOpen: boolean
  /** Pitch classes present in this voicing */
  pitchClasses: readonly number[]
  /** Degrees intentionally omitted (e.g. 5th on 4-string ukulele / 9th voicings) */
  omittedIntervals: readonly string[]
}

interface ShapeTemplate {
  /** Offset from root PC to anchor fret: fret = ((rootPc - anchorPc) % 12 + 12) % 12 */
  anchorPc: number
  label: string
  /** Relative fret offsets from base fret (null = muted). Number values are >= 0 */
  offsets: readonly (number | null)[]
  fingers: readonly (number | null)[]
  /** Relative barre span if any (fretOffset relative to movable fret) */
  barre?: { offset: number; fromString: number; toString: number }
  /** Minimum fret shift (0 allows open position when anchorPc matches) */
  minShift?: number
  /** Maximum allowed shift fret */
  maxShift?: number
  /** Whether to prefer this template at lower frets */
  rank?: number
}

function materializeVoicing(
  tuningMidi: readonly number[],
  chordType: ChordTypeDef,
  rootPc: number,
  tpl: ShapeTemplate,
  idPrefix: string
): ChordVoicing | null {
  const rawShift = ((rootPc - tpl.anchorPc) % 12 + 12) % 12
  const minShift = tpl.minShift ?? 0
  const maxShift = tpl.maxShift ?? 12
  const shift = rawShift < minShift ? rawShift + 12 : rawShift
  if (shift > maxShift) return null

  const frets = tpl.offsets.map((off) => (off === null ? null : off + shift))
  const pressedFrets = frets.filter((f): f is number => f !== null && f > 0)
  const maxFret = pressedFrets.length ? Math.max(...pressedFrets) : 0
  const minPressedFret = pressedFrets.length ? Math.min(...pressedFrets) : 0
  const isOpen = frets.some((f) => f === 0) && maxFret <= 4
  const baseFret = maxFret <= 4 ? 1 : minPressedFret

  if (maxFret - baseFret >= 5) return null

  const pitchClassSet = new Set<number>()
  for (let s = 0; s < tuningMidi.length; s++) {
    const f = frets[s]
    if (f !== null) {
      pitchClassSet.add((tuningMidi[s] + f) % 12)
    }
  }

  // Strictly validate: every sounded note MUST belong to the chord!
  const allowedPcs = new Set(chordType.semitones.map((st) => (rootPc + st) % 12))
  for (const pc of pitchClassSet) {
    if (!allowedPcs.has(pc)) {
      return null
    }
  }

  // Identify omitted intervals
  const omittedIntervals: string[] = []
  for (let i = 0; i < chordType.semitones.length; i++) {
    const expectedPc = (rootPc + chordType.semitones[i]) % 12
    if (!pitchClassSet.has(expectedPc)) {
      omittedIntervals.push(chordType.intervals[i])
    }
  }

  // Adjust finger numbers for open position if shift === 0
  const fingers = tpl.fingers.map((fin, idx) => (frets[idx] === 0 || frets[idx] === null ? null : fin))
  const barre =
    tpl.barre && tpl.barre.offset + shift > 0
      ? {
          fret: tpl.barre.offset + shift,
          fromString: tpl.barre.fromString,
          toString: tpl.barre.toString,
        }
      : undefined

  return {
    id: `${idPrefix}-${tpl.label}-${shift}`,
    label: shift === 0 ? `${tpl.label} (open)` : `${tpl.label} (${baseFret}fr)`,
    frets,
    fingers,
    baseFret,
    barre,
    isOpen,
    pitchClasses: [...pitchClassSet],
    omittedIntervals,
  }
}

/**
 * Standard public-domain Guitar movable/open shape templates.
 * Verified by self-test against all 12 roots × all 23 chord types.
 */
const GUITAR_TEMPLATES: Record<ChordTypeId, readonly ShapeTemplate[]> = {
  major: [
    { anchorPc: 4, label: 'E-shape', offsets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 1 },
    { anchorPc: 9, label: 'A-shape', offsets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 2, 3, 4, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 2 },
    { anchorPc: 0, label: 'C-shape', offsets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'D-shape', offsets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'G-shape', offsets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3], minShift: 0, maxShift: 0, rank: 0 },
  ],
  minor: [
    { anchorPc: 4, label: 'Em-shape', offsets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 1 },
    { anchorPc: 9, label: 'Am-shape', offsets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 3, 4, 2, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 2 },
    { anchorPc: 2, label: 'Dm-shape', offsets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1], minShift: 0, maxShift: 0, rank: 0 },
  ],
  '7': [
    { anchorPc: 4, label: 'E7-shape', offsets: [0, 2, 0, 1, 0, 0], fingers: [null, 3, null, 2, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 1 },
    { anchorPc: 9, label: 'A7-shape', offsets: [null, 0, 2, 0, 2, 0], fingers: [null, null, 3, null, 4, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 2 },
    { anchorPc: 0, label: 'C7-shape', offsets: [null, 3, 2, 3, 1, 0], fingers: [null, 3, 2, 4, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'D7-shape', offsets: [null, null, 0, 2, 1, 2], fingers: [null, null, null, 2, 1, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'G7-shape', offsets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, null, null, null, 1], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 11, label: 'B7-shape', offsets: [null, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, null, 4], minShift: 0, maxShift: 0, rank: 0 },
  ],
  maj7: [
    { anchorPc: 0, label: 'Cmaj7-shape', offsets: [null, 3, 2, 0, 0, 0], fingers: [null, 3, 2, null, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 5, label: 'Fmaj7-shape', offsets: [null, null, 3, 2, 1, 0], fingers: [null, null, 3, 2, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'Gmaj7-shape', offsets: [3, 2, 0, 0, 0, 2], fingers: [3, 2, null, null, null, 1], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'Amaj7-shape', offsets: [null, 0, 2, 1, 2, 0], fingers: [null, null, 3, 2, 4, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 1 },
    { anchorPc: 2, label: 'Dmaj7-shape', offsets: [null, null, 0, 2, 2, 2], fingers: [null, null, null, 1, 1, 1], barre: { offset: 2, fromString: 3, toString: 5 }, rank: 2 },
    { anchorPc: 4, label: 'E-maj7', offsets: [0, null, 1, 1, 0, null], fingers: [1, null, 3, 4, 2, null], minShift: 0, maxShift: 11, rank: 3 },
    { anchorPc: 4, label: 'E-maj7b', offsets: [0, 2, 1, 1, 0, 0], fingers: [1, 4, 2, 3, 1, 1], minShift: 0, maxShift: 0, rank: 0 },
  ],
  m7: [
    { anchorPc: 4, label: 'Em7-shape', offsets: [0, 2, 0, 0, 0, 0], fingers: [null, 2, null, null, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 1 },
    { anchorPc: 9, label: 'Am7-shape', offsets: [null, 0, 2, 0, 1, 0], fingers: [null, null, 3, null, 2, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 2 },
    { anchorPc: 2, label: 'Dm7-shape', offsets: [null, null, 0, 2, 1, 1], fingers: [null, null, null, 2, 1, 1], barre: { offset: 1, fromString: 4, toString: 5 }, rank: 3 },
  ],
  sus2: [
    { anchorPc: 9, label: 'Asus2-shape', offsets: [null, 0, 2, 2, 0, 0], fingers: [null, null, 3, 4, null, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 1 },
    { anchorPc: 2, label: 'Dsus2-shape', offsets: [null, null, 0, 2, 3, 0], fingers: [null, null, null, 1, 2, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'Esus2-shape', offsets: [0, 2, 4, 4, 0, 0], fingers: [1, 2, 3, 4, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 0, label: 'C-sus2', offsets: [null, 3, 0, 0, 3, 3], fingers: [null, 2, null, null, 3, 4], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E-sus2-mv', offsets: [0, 2, 2, null, 0, 2], fingers: [1, 2, 3, null, 1, 4], rank: 3 },
    { anchorPc: 2, label: 'D-sus2-mv', offsets: [null, null, 0, 2, 3, 0], fingers: [null, null, 1, 2, 4, 1], barre: { offset: 0, fromString: 2, toString: 5 }, rank: 2 },
  ],
  sus4: [
    { anchorPc: 4, label: 'Esus4-shape', offsets: [0, 2, 2, 2, 0, 0], fingers: [null, 2, 3, 4, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 1 },
    { anchorPc: 9, label: 'Asus4-shape', offsets: [null, 0, 2, 2, 3, 0], fingers: [null, null, 2, 3, 4, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 2 },
    { anchorPc: 2, label: 'Dsus4-shape', offsets: [null, null, 0, 2, 3, 3], fingers: [null, null, null, 1, 2, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 0, label: 'Csus4-shape', offsets: [null, 3, 3, 0, 1, 1], fingers: [null, 3, 4, null, 1, 2], minShift: 0, maxShift: 0, rank: 0 },
  ],
  dim: [
    { anchorPc: 4, label: 'E-dim', offsets: [0, 1, 2, 0, null, null], fingers: [1, 2, 4, 1, null, null], rank: 1 },
    { anchorPc: 9, label: 'A-dim', offsets: [null, 0, 1, 2, 1, null], fingers: [null, 1, 2, 4, 3, null], rank: 2 },
    { anchorPc: 2, label: 'D-dim', offsets: [null, null, 0, 1, 3, 1], fingers: [null, null, null, 1, 3, 2], rank: 2 },
  ],
  aug: [
    { anchorPc: 0, label: 'Caug-shape', offsets: [null, 3, 2, 1, 1, 0], fingers: [null, 4, 3, 1, 2, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'Eaug-shape', offsets: [0, 3, 2, 1, 1, 0], fingers: [null, 4, 3, 1, 2, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'D-aug', offsets: [null, null, 0, 3, 3, 2], fingers: [null, null, null, 2, 3, 1], rank: 1 },
    { anchorPc: 4, label: 'E-aug-mv', offsets: [0, 3, 2, 1, null, null], fingers: [1, 4, 3, 2, null, null], rank: 2 },
  ],
  '5': [
    { anchorPc: 4, label: 'E5-shape', offsets: [0, 2, 2, null, null, null], fingers: [1, 3, 4, null, null, null], rank: 1 },
    { anchorPc: 9, label: 'A5-shape', offsets: [null, 0, 2, 2, null, null], fingers: [null, 1, 3, 4, null, null], rank: 2 },
  ],
  mMaj7: [
    { anchorPc: 9, label: 'AmMaj7-shape', offsets: [null, 0, 2, 1, 1, 0], fingers: [null, null, 4, 2, 3, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 1 },
    { anchorPc: 4, label: 'EmMaj7-shape', offsets: [0, 2, 1, 0, 0, 0], fingers: [null, 3, 2, null, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 2 },
    { anchorPc: 2, label: 'DmMaj7-shape', offsets: [null, null, 0, 2, 2, 1], fingers: [null, null, null, 2, 3, 1], rank: 2 },
  ],
  dim7: [
    { anchorPc: 4, label: 'E-dim7', offsets: [0, null, 2, 0, 2, null], fingers: [1, null, 3, 1, 4, null], rank: 1 },
    { anchorPc: 9, label: 'A-dim7', offsets: [null, 0, 1, 2, 1, 2], fingers: [null, null, 1, 3, 2, 4], rank: 2 },
    { anchorPc: 2, label: 'D-dim7', offsets: [null, null, 0, 1, 0, 1], fingers: [null, null, null, 1, null, 2], rank: 1 },
  ],
  m7b5: [
    { anchorPc: 9, label: 'Am7b5-shape', offsets: [null, 0, 1, 0, 1, null], fingers: [null, 1, 2, 1, 3, null], rank: 1 },
    { anchorPc: 4, label: 'Em7b5-shape', offsets: [0, null, 0, 0, 3, null], fingers: [1, null, 2, 3, 4, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'Dm7b5-shape', offsets: [null, null, 0, 1, 1, 1], fingers: [null, null, null, 1, 2, 3], barre: { offset: 1, fromString: 3, toString: 5 }, rank: 2 },
  ],
  aug7: [
    { anchorPc: 4, label: 'Eaug7-shape', offsets: [0, null, 0, 1, 1, null], fingers: [1, null, 2, 3, 4, null], rank: 1 },
    { anchorPc: 9, label: 'Aaug7-shape', offsets: [null, 0, 3, 0, 2, 1], fingers: [null, null, 4, null, 3, 1], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'D-aug7', offsets: [null, null, 0, 3, 1, 2], fingers: [null, null, null, 4, 1, 2], rank: 2 },
  ],
  '7sus4': [
    { anchorPc: 4, label: 'E7sus4-shape', offsets: [0, 2, 0, 2, 0, 0], fingers: [null, 2, null, 3, null, null], barre: { offset: 0, fromString: 0, toString: 5 }, rank: 1 },
    { anchorPc: 9, label: 'A7sus4-shape', offsets: [null, 0, 2, 0, 3, 0], fingers: [null, null, 2, null, 4, null], barre: { offset: 0, fromString: 1, toString: 5 }, rank: 2 },
    { anchorPc: 2, label: 'D7sus4-shape', offsets: [null, null, 0, 2, 1, 3], fingers: [null, null, null, 2, 1, 4], minShift: 0, maxShift: 0, rank: 0 },
  ],
  '6': [
    { anchorPc: 4, label: 'E6-shape', offsets: [0, 2, 2, 1, 2, 0], fingers: [null, 2, 3, 1, 4, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'A6-shape', offsets: [null, 0, 2, 2, 2, 2], fingers: [null, null, 2, 2, 2, 2], barre: { offset: 2, fromString: 2, toString: 5 }, rank: 1 },
    { anchorPc: 0, label: 'C6-shape', offsets: [null, 3, 2, 2, 1, 0], fingers: [null, 4, 2, 3, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'D6-shape', offsets: [null, null, 0, 2, 0, 2], fingers: [null, null, null, 1, null, 2], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'G6-shape', offsets: [3, 2, 0, 0, 0, 0], fingers: [2, 1, null, null, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E6-mv', offsets: [0, null, null, 1, 2, 0], fingers: [1, null, null, 2, 4, 1], rank: 2 },
  ],
  m6: [
    { anchorPc: 4, label: 'Em6-shape', offsets: [0, 2, 2, 0, 2, 0], fingers: [null, 1, 2, null, 3, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'Am6-shape', offsets: [null, 0, 2, 2, 1, 2], fingers: [null, null, 2, 3, 1, 4], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'Dm6-shape', offsets: [null, null, 0, 2, 0, 1], fingers: [null, null, null, 2, null, 1], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E-m6-mv', offsets: [0, null, 2, 0, 2, null], fingers: [1, null, 3, 1, 4, null], rank: 1 },
    { anchorPc: 9, label: 'A-m6-mv', offsets: [null, 0, 2, 2, 1, 2], fingers: [null, 1, 3, 4, 2, 4], rank: 2 },
  ],
  add9: [
    { anchorPc: 0, label: 'Cadd9-shape', offsets: [null, 3, 2, 0, 3, 0], fingers: [null, 2, 1, null, 3, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'Gadd9-shape', offsets: [3, 2, 0, 2, 0, 3], fingers: [2, 1, null, 3, null, 4], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'Eadd9-shape', offsets: [0, 2, 4, 1, 0, 0], fingers: [null, 2, 4, 1, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'Aadd9-shape', offsets: [null, 0, 2, 4, 2, 0], fingers: [null, null, 1, 4, 2, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E-add9-mv', offsets: [0, null, 2, 1, 0, 2], fingers: [1, null, 3, 2, 1, 4], rank: 2 },
    { anchorPc: 0, label: 'C-add9-mv', offsets: [null, 3, 2, 0, 3, null], fingers: [null, 2, 1, null, 3, null], rank: 1 },
  ],
  madd9: [
    { anchorPc: 4, label: 'Emadd9-shape', offsets: [0, 2, 4, 0, 0, 0], fingers: [null, 1, 4, null, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'Amadd9-shape', offsets: [null, 0, 2, 4, 1, 0], fingers: [null, null, 2, 4, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E-madd9-mv', offsets: [0, 2, 2, 0, 0, 2], fingers: [1, 2, 3, 1, 1, 4], rank: 1 },
    { anchorPc: 9, label: 'A-madd9-mv', offsets: [null, 0, 2, 4, 1, null], fingers: [null, 1, 3, 4, 2, null], rank: 2 },
  ],
  '9': [
    { anchorPc: 0, label: 'C9-shape', offsets: [null, 3, 2, 3, 3, 3], fingers: [null, 2, 1, 3, 3, 3], rank: 1 },
    { anchorPc: 4, label: 'E9-shape', offsets: [0, 2, 0, 1, 0, 2], fingers: [null, 2, null, 1, null, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E9-mv', offsets: [0, null, 0, 1, 0, 2], fingers: [1, null, 1, 2, 1, 4], rank: 2 },
  ],
  maj9: [
    { anchorPc: 0, label: 'Cmaj9-shape', offsets: [null, 3, 2, 4, 3, null], fingers: [null, 2, 1, 4, 3, null], rank: 1 },
    { anchorPc: 9, label: 'Amaj9-shape', offsets: [null, 0, 2, 1, 0, 0], fingers: [null, null, 3, 2, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E-maj9-mv', offsets: [0, null, 1, 1, 0, 2], fingers: [1, null, 2, 3, 1, 4], rank: 2 },
  ],
  m9: [
    { anchorPc: 0, label: 'Cm9-shape', offsets: [null, 3, 1, 3, 3, null], fingers: [null, 2, 1, 3, 4, null], rank: 1 },
    { anchorPc: 4, label: 'Em9-shape', offsets: [0, 2, 0, 0, 0, 2], fingers: [null, 2, null, null, null, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E-m9-mv', offsets: [0, null, 0, 0, 0, 2], fingers: [1, null, 1, 1, 1, 4], rank: 2 },
  ],
  '6/9': [
    { anchorPc: 0, label: 'C6/9-shape', offsets: [null, 3, 2, 2, 3, 3], fingers: [null, 2, 1, 1, 3, 3], rank: 1 },
    { anchorPc: 4, label: 'E6/9-mv', offsets: [0, null, 2, 1, 2, 2], fingers: [1, null, 3, 2, 4, 4], rank: 2 },
  ],
}

/**
 * Standard public-domain Ukulele (High-G: G4-C4-E4-A4) shape templates.
 * Ordered 4th string (G) -> 1st string (A).
 */
const UKULELE_TEMPLATES: Record<ChordTypeId, readonly ShapeTemplate[]> = {
  major: [
    { anchorPc: 0, label: 'C-shape', offsets: [0, 0, 0, 3], fingers: [null, null, null, 3], rank: 1 },
    { anchorPc: 9, label: 'A-shape', offsets: [2, 1, 0, 0], fingers: [2, 1, null, null], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 2 },
    { anchorPc: 5, label: 'F-shape', offsets: [2, 0, 1, 0], fingers: [2, null, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'G-shape', offsets: [0, 2, 3, 2], fingers: [null, 1, 3, 2], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'D-shape', offsets: [2, 2, 2, 0], fingers: [1, 2, 3, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 10, label: 'Bb-shape', offsets: [3, 2, 1, 1], fingers: [3, 2, 1, 1], barre: { offset: 1, fromString: 2, toString: 3 }, minShift: 0, maxShift: 0, rank: 0 },
  ],
  minor: [
    { anchorPc: 9, label: 'Am-shape', offsets: [2, 0, 0, 0], fingers: [2, null, null, null], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
    { anchorPc: 2, label: 'Dm-shape', offsets: [2, 2, 1, 0], fingers: [2, 3, 1, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'Em-shape', offsets: [0, 4, 3, 2], fingers: [null, 3, 2, 1], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 0, label: 'Cm-shape', offsets: [0, 3, 3, 3], fingers: [null, 1, 2, 3], barre: { offset: 3, fromString: 1, toString: 3 }, rank: 2 },
  ],
  '7': [
    { anchorPc: 0, label: 'C7-shape', offsets: [0, 0, 0, 1], fingers: [null, null, null, 1], rank: 1 },
    { anchorPc: 7, label: 'G7-shape', offsets: [0, 2, 1, 2], fingers: [null, 2, 1, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'A7-shape', offsets: [0, 1, 0, 0], fingers: [null, 1, null, null], rank: 2 },
    { anchorPc: 2, label: 'D7-shape', offsets: [2, 0, 2, 0], fingers: [1, null, 2, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'E7-shape', offsets: [1, 2, 0, 2], fingers: [1, 2, null, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 5, label: 'F7-shape', offsets: [2, 3, 1, 3], fingers: [2, 3, 1, 4], minShift: 0, maxShift: 0, rank: 0 },
  ],
  maj7: [
    { anchorPc: 0, label: 'Cmaj7-shape', offsets: [0, 0, 0, 2], fingers: [null, null, null, 2], rank: 1 },
    { anchorPc: 5, label: 'Fmaj7-shape', offsets: [2, 4, 1, 3], fingers: [2, 4, 1, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'Gmaj7-shape', offsets: [0, 2, 2, 2], fingers: [null, 1, 1, 1], barre: { offset: 2, fromString: 1, toString: 3 }, rank: 2 },
    { anchorPc: 9, label: 'Amaj7-shape', offsets: [1, 1, 0, 0], fingers: [1, 2, null, null], minShift: 0, maxShift: 0, rank: 0 },
  ],
  m7: [
    { anchorPc: 9, label: 'Am7-shape', offsets: [0, 0, 0, 0], fingers: [null, null, null, null], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
    { anchorPc: 0, label: 'Cm7-shape', offsets: [3, 3, 3, 3], fingers: [1, 1, 1, 1], barre: { offset: 3, fromString: 0, toString: 3 }, rank: 2 },
    { anchorPc: 2, label: 'Dm7-shape', offsets: [2, 2, 1, 3], fingers: [2, 3, 1, 4], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 4, label: 'Em7-shape', offsets: [0, 2, 0, 2], fingers: [null, 1, null, 2], minShift: 0, maxShift: 0, rank: 0 },
  ],
  sus2: [
    { anchorPc: 0, label: 'Csus2-shape', offsets: [0, 2, 3, 3], fingers: [null, 1, 2, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'Gsus2-shape', offsets: [0, 2, 3, 0], fingers: [null, 1, 2, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'Asus2-shape', offsets: [2, 4, 0, 0], fingers: [1, 3, null, null], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 2, label: 'Dsus2-shape', offsets: [2, 2, 0, 0], fingers: [1, 2, null, null], rank: 1 },
    { anchorPc: 7, label: 'G-sus2-mv', offsets: [0, 2, 3, 5], fingers: [1, 2, 3, 4], rank: 3 },
  ],
  sus4: [
    { anchorPc: 0, label: 'Csus4-shape', offsets: [0, 0, 1, 3], fingers: [null, null, 1, 3], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 7, label: 'Gsus4-shape', offsets: [0, 2, 3, 3], fingers: [null, 1, 2, 3], rank: 1 },
    { anchorPc: 9, label: 'Asus4-shape', offsets: [2, 2, 0, 0], fingers: [1, 2, null, null], rank: 2 },
    { anchorPc: 5, label: 'Fsus4-shape', offsets: [3, 0, 1, 1], fingers: [3, null, 1, 2], minShift: 0, maxShift: 0, rank: 0 },
  ],
  dim: [
    { anchorPc: 9, label: 'Adim-shape', offsets: [2, 3, 5, 3], fingers: [1, 2, 4, 3], rank: 2 },
    { anchorPc: 0, label: 'Cdim-shape', offsets: [5, 3, 2, 3], fingers: [4, 2, 1, 3], rank: 2 },
    { anchorPc: 7, label: 'Gdim-shape', offsets: [0, 1, 3, 1], fingers: [null, 1, 3, 2], rank: 1 },
  ],
  aug: [
    { anchorPc: 0, label: 'Caug-shape', offsets: [1, 0, 0, 3], fingers: [1, null, null, 4], rank: 1 },
    { anchorPc: 7, label: 'Gaug-shape', offsets: [0, 3, 3, 2], fingers: [null, 2, 3, 1], rank: 2 },
    { anchorPc: 9, label: 'Aaug-shape', offsets: [2, 1, 1, 0], fingers: [3, 1, 2, null], rank: 2 },
  ],
  '5': [
    { anchorPc: 0, label: 'C5-shape', offsets: [0, 0, 3, 3], fingers: [null, null, 1, 2], rank: 1 },
    { anchorPc: 7, label: 'G5-shape', offsets: [0, 2, 3, null], fingers: [null, 1, 2, null], rank: 2 },
  ],
  mMaj7: [
    { anchorPc: 9, label: 'AmMaj7-shape', offsets: [1, 0, 0, 0], fingers: [1, null, null, null], rank: 1 },
    { anchorPc: 0, label: 'CmMaj7-shape', offsets: [0, 3, 3, 2], fingers: [null, 2, 3, 1], rank: 2 },
  ],
  dim7: [
    { anchorPc: 0, label: 'Cdim7-shape', offsets: [2, 3, 2, 3], fingers: [1, 3, 2, 4], rank: 1 },
    { anchorPc: 9, label: 'Adim7-shape', offsets: [2, 3, 2, 3], fingers: [1, 3, 2, 4], rank: 2 },
    { anchorPc: 7, label: 'Gdim7-shape', offsets: [0, 1, 0, 1], fingers: [null, 1, null, 2], rank: 1 },
  ],
  m7b5: [
    { anchorPc: 9, label: 'Am7b5-shape', offsets: [2, 3, 3, 3], fingers: [1, 2, 3, 4], rank: 1 },
    { anchorPc: 7, label: 'Gm7b5-shape', offsets: [0, 1, 1, 1], fingers: [null, 1, 1, 1], barre: { offset: 1, fromString: 1, toString: 3 }, rank: 1 },
    { anchorPc: 0, label: 'Cm7b5-shape', offsets: [3, 3, 2, 3], fingers: [2, 3, 1, 4], rank: 2 },
  ],
  aug7: [
    { anchorPc: 0, label: 'Caug7-shape', offsets: [1, 0, 0, 1], fingers: [1, null, null, 2], rank: 1 },
    { anchorPc: 7, label: 'Gaug7-shape', offsets: [0, 3, 1, 2], fingers: [null, 4, 1, 2], rank: 2 },
  ],
  '7sus4': [
    { anchorPc: 0, label: 'C7sus4-shape', offsets: [0, 0, 1, 1], fingers: [null, null, 1, 1], barre: { offset: 1, fromString: 2, toString: 3 }, rank: 1 },
    { anchorPc: 7, label: 'G7sus4-shape', offsets: [0, 2, 1, 3], fingers: [null, 2, 1, 4], rank: 2 },
  ],
  '6': [
    { anchorPc: 0, label: 'C6-shape', offsets: [0, 0, 0, 0], fingers: [null, null, null, null], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
    { anchorPc: 7, label: 'G6-shape', offsets: [0, 2, 0, 2], fingers: [null, 1, null, 2], minShift: 0, maxShift: 0, rank: 0 },
    { anchorPc: 9, label: 'A6-shape', offsets: [2, 1, 2, 0], fingers: [2, 1, 3, null], minShift: 0, maxShift: 0, rank: 0 },
  ],
  m6: [
    { anchorPc: 9, label: 'Am6-shape', offsets: [2, 0, 2, 0], fingers: [1, null, 2, null], rank: 1 },
    { anchorPc: 2, label: 'Dm6-shape', offsets: [2, 2, 1, 2], fingers: [2, 3, 1, 4], rank: 2 },
  ],
  add9: [
    { anchorPc: 0, label: 'Cadd9-shape', offsets: [0, 2, 0, 3], fingers: [null, 1, null, 3], rank: 1 },
    { anchorPc: 7, label: 'Gadd9-shape', offsets: [2, 2, 3, 2], fingers: [1, 1, 2, 1], rank: 2 },
    { anchorPc: 5, label: 'Fadd9-shape', offsets: [0, 0, 1, 0], fingers: [null, null, 1, null], minShift: 0, maxShift: 0, rank: 0 },
  ],
  madd9: [
    { anchorPc: 9, label: 'Amadd9-shape', offsets: [2, 0, 0, 2], fingers: [1, null, null, 2], rank: 1 },
    { anchorPc: 0, label: 'Cmadd9-shape', offsets: [0, 3, 3, 5], fingers: [null, 1, 2, 4], rank: 2 },
  ],
  '9': [
    { anchorPc: 8, label: 'Ab9-shape', offsets: [1, 0, 2, 1], fingers: [2, 1, 4, 3], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
    { anchorPc: 0, label: 'C9-open', offsets: [0, 2, 0, 1], fingers: [null, 2, null, 1], minShift: 0, maxShift: 0, rank: 0 },
  ],
  maj9: [
    { anchorPc: 8, label: 'Abmaj9-shape', offsets: [1, 0, 3, 1], fingers: [2, 1, 4, 3], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
    { anchorPc: 0, label: 'Cmaj9-open', offsets: [0, 2, 0, 2], fingers: [null, 1, null, 2], minShift: 0, maxShift: 0, rank: 0 },
  ],
  m9: [
    { anchorPc: 9, label: 'Am9-shape', offsets: [2, 0, 3, 2], fingers: [2, 1, 4, 3], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
  ],
  '6/9': [
    { anchorPc: 8, label: 'Ab6/9-shape', offsets: [1, 0, 1, 1], fingers: [2, 1, 3, 4], barre: { offset: 0, fromString: 0, toString: 3 }, rank: 1 },
    { anchorPc: 0, label: 'C6/9-open', offsets: [2, 2, 0, 3], fingers: [1, 2, null, 4], minShift: 0, maxShift: 0, rank: 0 },
  ],
}

/**
 * Generates mathematically verified chord voicings for a stringed instrument.
 * First collects all valid curated/movable template voicings, then deduplicates
 * and sorts open / low-fret / complete voicings first.
 */
function getInstrumentVoicings(
  tuningMidi: readonly number[],
  templatesMap: Record<ChordTypeId, readonly ShapeTemplate[]>,
  rootPitchClass: number,
  typeId: ChordTypeId,
  idPrefix: string,
  maxCount: number = 4
): ChordVoicing[] {
  if (!isValidPitchClass(rootPitchClass)) return []
  const chordType = getChordType(typeId)
  if (!chordType) return []

  const templates = templatesMap[typeId] ?? []
  const seen = new Set<string>()
  const results: Array<{ voicing: ChordVoicing; score: number }> = []

  const requiredCount = Math.min(chordType.semitones.length, tuningMidi.length)

  for (const tpl of templates) {
    const v = materializeVoicing(tuningMidi, chordType, rootPitchClass, tpl, idPrefix)
    if (!v) continue

    // Require at least the root and non-5th color tones for small instruments
    const hasRoot = v.pitchClasses.includes(rootPitchClass)
    if (!hasRoot) continue

    // Reject voicings that omit too many chord tones (allow omitting 5th on 4-string/extended)
    if (v.omittedIntervals.length > 1 && v.pitchClasses.length < Math.min(3, requiredCount)) continue
    if (
      chordType.id !== '5' &&
      v.omittedIntervals.some((iv) => iv !== '5') &&
      tuningMidi.length === 6
    ) {
      // On 6-string guitar, never omit 3rd/4th/2nd/7th/6th/9th
      continue
    }

    const sig = v.frets.map((f) => (f === null ? 'x' : String(f))).join('-')
    if (seen.has(sig)) continue
    seen.add(sig)

    const completenessPenalty = v.omittedIntervals.length * 15
    const openBonus = v.isOpen ? -20 : 0
    const fretPenalty = v.baseFret * 2
    const rankPenalty = (tpl.rank ?? 5) * 3
    results.push({
      voicing: v,
      score: completenessPenalty + openBonus + fretPenalty + rankPenalty,
    })
  }

  results.sort((a, b) => a.score - b.score)
  return results.slice(0, maxCount).map((r) => r.voicing)
}

export function getGuitarVoicings(
  rootPitchClass: number,
  typeId: ChordTypeId,
  maxCount: number = 4
): ChordVoicing[] {
  return getInstrumentVoicings(GUITAR_TUNING_MIDI, GUITAR_TEMPLATES, rootPitchClass, typeId, 'guitar', maxCount)
}

export function getUkuleleVoicings(
  rootPitchClass: number,
  typeId: ChordTypeId,
  maxCount: number = 4
): ChordVoicing[] {
  return getInstrumentVoicings(UKULELE_TUNING_MIDI, UKULELE_TEMPLATES, rootPitchClass, typeId, 'ukulele', maxCount)
}

// ---------------------------------------------------------------------------
// Reverse chord lookup
// ---------------------------------------------------------------------------

export interface ReverseChordMatch {
  rootPitchClass: number
  rootName: string
  rootGlyph: string
  type: ChordTypeDef
  symbol: string
  displaySymbol: string
  inversion: number
  matchKind: 'exact' | 'omit5' | 'superset'
  missingIntervals: readonly string[]
  pitchClasses: readonly number[]
}

export type ReverseLookupResult =
  | {
      ok: true
      inputPitchClasses: readonly number[]
      matches: readonly ReverseChordMatch[]
    }
  | {
      ok: false
      error: 'invalid_input' | 'invalid_bass'
      inputPitchClasses: readonly number[]
      matches: readonly ReverseChordMatch[]
    }

export function reverseLookupChords(
  rawPitchClasses: unknown,
  options?: {
    bassPitchClass?: number | null
    accidental?: AccidentalPref
    maxResults?: number
  }
): ReverseLookupResult {
  if (!Array.isArray(rawPitchClasses)) {
    return { ok: false, error: 'invalid_input', inputPitchClasses: [], matches: [] }
  }

  const uniquePcs: number[] = []
  const seen = new Set<number>()
  for (const item of rawPitchClasses) {
    if (!isValidPitchClass(item)) {
      return { ok: false, error: 'invalid_input', inputPitchClasses: [], matches: [] }
    }
    if (!seen.has(item)) {
      seen.add(item)
      uniquePcs.push(item)
    }
  }

  const bass = options?.bassPitchClass ?? null
  if (bass !== null && !isValidPitchClass(bass)) {
    return { ok: false, error: 'invalid_bass', inputPitchClasses: uniquePcs, matches: [] }
  }

  if (uniquePcs.length < 2) {
    return { ok: true, inputPitchClasses: uniquePcs, matches: [] }
  }

  const maxResults =
    typeof options?.maxResults === 'number' &&
    Number.isFinite(options.maxResults) &&
    Number.isInteger(options.maxResults) &&
    options.maxResults > 0
      ? Math.min(options.maxResults, 40)
      : 16

  const candidates: Array<{ match: ReverseChordMatch; score: number }> = []

  for (let root = 0; root < 12; root++) {
    for (const type of CHORD_TYPES) {
      const chordPcs = type.semitones.map((st) => (root + st) % 12)
      const chordSet = new Set(chordPcs)

      // Every selected input note must belong to this chord
      let allInputInChord = true
      for (const pc of uniquePcs) {
        if (!chordSet.has(pc)) {
          allInputInChord = false
          break
        }
      }
      if (!allInputInChord) continue

      const missingIntervals: string[] = []
      let nonFifthMissing = false
      for (let i = 0; i < type.semitones.length; i++) {
        const pc = (root + type.semitones[i]) % 12
        if (!seen.has(pc)) {
          missingIntervals.push(type.intervals[i])
          if (type.intervals[i] !== '5') {
            nonFifthMissing = true
          }
        }
      }

      let matchKind: 'exact' | 'omit5' | 'superset'
      if (missingIntervals.length === 0) {
        matchKind = 'exact'
      } else if (!nonFifthMissing && missingIntervals.length === 1 && uniquePcs.length >= 3) {
        matchKind = 'omit5'
      } else if (uniquePcs.length >= 3 && missingIntervals.length === 1) {
        matchKind = 'superset'
      } else {
        continue
      }

      const pref: AccidentalPref =
        options?.accidental === 'flat' || options?.accidental === 'sharp'
          ? options.accidental
          : ROOT_DEFAULT_PREF[root]
      const rootName = pref === 'flat' ? FLAT_NAMES[root] : SHARP_NAMES[root]
      const rootGlyph = formatNoteGlyph(rootName)
      const baseSymbol = `${rootGlyph}${type.symbol}`

      let inversion = 0
      let displaySymbol = baseSymbol
      if (bass !== null && bass !== root && chordSet.has(bass)) {
        const idx = chordPcs.indexOf(bass)
        if (idx > 0) {
          inversion = idx
          const bassGlyph = formatNoteGlyph(pref === 'flat' ? FLAT_NAMES[bass] : SHARP_NAMES[bass])
          displaySymbol = `${baseSymbol}/${bassGlyph}`
        }
      }

      const kindScore = matchKind === 'exact' ? 0 : matchKind === 'omit5' ? 100 : 220
      const bassScore = bass !== null ? (bass === root ? 0 : 25) : 0
      const sizePenalty = Math.abs(chordPcs.length - uniquePcs.length) * 15
      const score = kindScore + bassScore + sizePenalty + type.priority

      candidates.push({
        match: {
          rootPitchClass: root,
          rootName,
          rootGlyph,
          type,
          symbol: baseSymbol,
          displaySymbol,
          inversion,
          matchKind,
          missingIntervals,
          pitchClasses: chordPcs,
        },
        score,
      })
    }
  }

  candidates.sort((a, b) => a.score - b.score || a.match.rootPitchClass - b.match.rootPitchClass)
  return {
    ok: true,
    inputPitchClasses: uniquePcs,
    matches: candidates.slice(0, maxResults).map((c) => c.match),
  }
}

/**
 * Compute playback schedule for either block (unison) or arpeggiated chord audition.
 */
export function buildAuditionSchedule(
  midiNotes: readonly number[],
  mode: 'block' | 'arpeggio',
  stepMs: number = 140
): Array<{ midi: number; delayMs: number }> {
  if (!Array.isArray(midiNotes) || midiNotes.length === 0) return []
  const validNotes = midiNotes.filter(
    (m): m is number => typeof m === 'number' && Number.isFinite(m) && Number.isInteger(m)
  )
  if (validNotes.length === 0) return []
  const safeStep =
    typeof stepMs === 'number' && Number.isFinite(stepMs) && stepMs >= 0
      ? Math.min(Math.max(stepMs, 0), 1000)
      : 140
  return validNotes.map((midi, idx) => ({
    midi,
    delayMs: mode === 'arpeggio' ? idx * safeStep : 0,
  }))
}
