// Pure frontend core logic for Chord Identifier (Reverse Chord Finder).
// Zero external dependencies, zero network requests, zero persistence.

export type AccidentalPref = 'sharp' | 'flat'

export type ChordQualityCategory = 'triad' | 'seventh' | 'sixth' | 'extended' | 'altered'

export type MatchKind = 'exact' | 'omit5' | 'partial'

export interface ChordPatternDef {
  id: string
  symbol: string
  category: ChordQualityCategory
  /** Semitone offsets from root (may exceed 11 for 9th/11th/13th intervals) */
  semitones: readonly number[]
  /** Scale degree interval labels matching semitones 1:1 */
  intervals: readonly string[]
  name: {
    zh: string
    en: string
    ja: string
  }
  /** Lower number = more common chord quality (tie-breaker after matchKind & root position) */
  priority: number
  /** Whether omitting the perfect 5th (7 semitones) is standard practice */
  allowOmit5?: boolean
  /** Optional description for common usage */
  usage?: {
    zh: string
    en: string
    ja: string
  }
}

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440

export const PIANO_START_MIDI = 48 // C3
export const PIANO_END_MIDI = 83 // B5 (36 keys, 3 full octaves)

export const SHARP_NAMES: readonly string[] = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
]

export const FLAT_NAMES: readonly string[] = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
]

export const SOLFEGE_SHARP: readonly string[] = [
  'Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si',
]

export const SOLFEGE_FLAT: readonly string[] = [
  'Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si',
]

const BLACK_PCS = new Set([1, 3, 6, 8, 10])

const LETTER_BASE_PC: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

export const CHORD_PATTERNS: readonly ChordPatternDef[] = [
  // Triads & Suspended & Power
  {
    id: 'major',
    symbol: '',
    category: 'triad',
    semitones: [0, 4, 7],
    intervals: ['1', '3', '5'],
    name: { zh: '大三和弦', en: 'Major Triad', ja: 'メジャートライアド' },
    priority: 1,
    usage: { zh: '明亮稳定，大小调最基础和弦', en: 'Bright and stable foundational triad', ja: '明るく安定した基本和音' },
  },
  {
    id: 'minor',
    symbol: 'm',
    category: 'triad',
    semitones: [0, 3, 7],
    intervals: ['1', '♭3', '5'],
    name: { zh: '小三和弦', en: 'Minor Triad', ja: 'マイナートライアド' },
    priority: 2,
    usage: { zh: '柔和忧郁，基础小和弦', en: 'Soft, melancholic minor triad', ja: '落ち着いた響きの基本短三和音' },
  },
  {
    id: 'sus4',
    symbol: 'sus4',
    category: 'triad',
    semitones: [0, 5, 7],
    intervals: ['1', '4', '5'],
    name: { zh: '挂四和弦', en: 'Suspended 4th', ja: 'サス4' },
    priority: 7,
    usage: { zh: '常解决到大三和弦，悬浮推进感', en: 'Open tension resolving to major', ja: 'メジャーへ解決しやすい浮遊感' },
  },
  {
    id: 'sus2',
    symbol: 'sus2',
    category: 'triad',
    semitones: [0, 2, 7],
    intervals: ['1', '2', '5'],
    name: { zh: '挂二和弦', en: 'Suspended 2nd', ja: 'サス2' },
    priority: 8,
    usage: { zh: '通透空灵，流行与民谣常用', en: 'Airy and open, common in pop/folk', ja: '透明感のある響き、ポップスで多用' },
  },
  {
    id: 'dim',
    symbol: 'dim',
    category: 'triad',
    semitones: [0, 3, 6],
    intervals: ['1', '♭3', '♭5'],
    name: { zh: '减三和弦', en: 'Diminished Triad', ja: 'ディミニッシュ' },
    priority: 10,
    usage: { zh: '紧张不协和，常作经过和弦', en: 'Tense passing chord', ja: '緊張感があり経過和音として多用' },
  },
  {
    id: 'aug',
    symbol: 'aug',
    category: 'triad',
    semitones: [0, 4, 8],
    intervals: ['1', '3', '♯5'],
    name: { zh: '增三和弦', en: 'Augmented Triad', ja: 'オーギュメント' },
    priority: 11,
    usage: { zh: '对称扩张感，常作上行连接', en: 'Symmetrical dreamy tension', ja: '対称的で広がる緊張感' },
  },
  {
    id: '5',
    symbol: '5',
    category: 'triad',
    semitones: [0, 7],
    intervals: ['1', '5'],
    name: { zh: '强力五和弦', en: 'Power Chord (5th)', ja: 'パワーコード' },
    priority: 12,
    usage: { zh: '无三音中性音响，摇滚失真吉他常用', en: 'Neutral dyad without 3rd, rock staple', ja: '3度を省いた力強い響き' },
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
    allowOmit5: true,
    usage: { zh: '强烈回归主和弦倾向，布鲁斯与爵士核心', en: 'Strong pull to tonic; blues/jazz core', ja: 'トニックへの強い解決感' },
  },
  {
    id: 'maj7',
    symbol: 'maj7',
    category: 'seventh',
    semitones: [0, 4, 7, 11],
    intervals: ['1', '3', '5', '7'],
    name: { zh: '大七和弦', en: 'Major 7th', ja: 'メジャー7th' },
    priority: 4,
    allowOmit5: true,
    usage: { zh: '温暖梦幻，流行抒情与爵士常用', en: 'Warm and dreamy, jazz/ballad favorite', ja: '温かく都会的な響き' },
  },
  {
    id: 'm7',
    symbol: 'm7',
    category: 'seventh',
    semitones: [0, 3, 7, 10],
    intervals: ['1', '♭3', '5', '♭7'],
    name: { zh: '小七和弦', en: 'Minor 7th', ja: 'マイナー7th' },
    priority: 5,
    allowOmit5: true,
    usage: { zh: '圆润柔和，II–V–I 进行核心', en: 'Smooth minor color, II–V–I staple', ja: '柔らかく洗練された響き' },
  },
  {
    id: '7sus4',
    symbol: '7sus4',
    category: 'seventh',
    semitones: [0, 5, 7, 10],
    intervals: ['1', '4', '5', '♭7'],
    name: { zh: '属七挂四和弦', en: 'Dominant 7th Sus4', ja: '7サス4' },
    priority: 13,
    allowOmit5: true,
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
    allowOmit5: true,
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
    id: 'maj7#5',
    symbol: 'maj7♯5',
    category: 'altered',
    semitones: [0, 4, 8, 11],
    intervals: ['1', '3', '♯5', '7'],
    name: { zh: '增大七和弦', en: 'Augmented Major 7th', ja: 'オーギュメントメジャー7th' },
    priority: 26,
  },
  {
    id: '7b5',
    symbol: '7♭5',
    category: 'altered',
    semitones: [0, 4, 6, 10],
    intervals: ['1', '3', '♭5', '♭7'],
    name: { zh: '属七降五和弦', en: 'Dominant 7th Flat 5', ja: '7♭5' },
    priority: 25,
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
    allowOmit5: true,
  },
  {
    id: 'm6',
    symbol: 'm6',
    category: 'sixth',
    semitones: [0, 3, 7, 9],
    intervals: ['1', '♭3', '5', '6'],
    name: { zh: '小六和弦', en: 'Minor 6th', ja: 'マイナー6th' },
    priority: 10,
    allowOmit5: true,
  },

  // Added & Extended (9th / 11th / 13th)
  {
    id: 'add9',
    symbol: 'add9',
    category: 'extended',
    semitones: [0, 4, 7, 14],
    intervals: ['1', '3', '5', '9'],
    name: { zh: '加九和弦', en: 'Major Add 9', ja: 'アド9th' },
    priority: 6,
    allowOmit5: true,
  },
  {
    id: 'madd9',
    symbol: 'madd9',
    category: 'extended',
    semitones: [0, 3, 7, 14],
    intervals: ['1', '♭3', '5', '9'],
    name: { zh: '小加九和弦', en: 'Minor Add 9', ja: 'マイナーアド9th' },
    priority: 18,
    allowOmit5: true,
  },
  {
    id: 'add11',
    symbol: 'add11',
    category: 'extended',
    semitones: [0, 4, 7, 17],
    intervals: ['1', '3', '5', '11'],
    name: { zh: '加十一和弦', en: 'Major Add 11', ja: 'アド11th' },
    priority: 24,
    allowOmit5: true,
  },
  {
    id: 'madd11',
    symbol: 'madd11',
    category: 'extended',
    semitones: [0, 3, 7, 17],
    intervals: ['1', '♭3', '5', '11'],
    name: { zh: '小加十一和弦', en: 'Minor Add 11', ja: 'マイナーアド11th' },
    priority: 24,
    allowOmit5: true,
  },
  {
    id: '9',
    symbol: '9',
    category: 'extended',
    semitones: [0, 4, 7, 10, 14],
    intervals: ['1', '3', '5', '♭7', '9'],
    name: { zh: '属九和弦', en: 'Dominant 9th', ja: 'ドミナント9th' },
    priority: 19,
    allowOmit5: true,
  },
  {
    id: 'maj9',
    symbol: 'maj9',
    category: 'extended',
    semitones: [0, 4, 7, 11, 14],
    intervals: ['1', '3', '5', '7', '9'],
    name: { zh: '大九和弦', en: 'Major 9th', ja: 'メジャー9th' },
    priority: 20,
    allowOmit5: true,
  },
  {
    id: 'm9',
    symbol: 'm9',
    category: 'extended',
    semitones: [0, 3, 7, 10, 14],
    intervals: ['1', '♭3', '5', '♭7', '9'],
    name: { zh: '小九和弦', en: 'Minor 9th', ja: 'マイナー9th' },
    priority: 21,
    allowOmit5: true,
  },
  {
    id: '6/9',
    symbol: '6/9',
    category: 'extended',
    semitones: [0, 4, 7, 9, 14],
    intervals: ['1', '3', '5', '6', '9'],
    name: { zh: '六九和弦', en: '6/9 Chord', ja: '6/9コード' },
    priority: 22,
    allowOmit5: true,
  },
  {
    id: 'm6/9',
    symbol: 'm6/9',
    category: 'extended',
    semitones: [0, 3, 7, 9, 14],
    intervals: ['1', '♭3', '5', '6', '9'],
    name: { zh: '小六九和弦', en: 'Minor 6/9', ja: 'マイナー6/9' },
    priority: 23,
    allowOmit5: true,
  },
  {
    id: '9sus4',
    symbol: '9sus4',
    category: 'extended',
    semitones: [0, 5, 7, 10, 14],
    intervals: ['1', '4', '5', '♭7', '9'],
    name: { zh: '属九挂四和弦', en: 'Dominant 9th Sus4', ja: '9サス4' },
    priority: 27,
    allowOmit5: true,
  },
  {
    id: '7b9',
    symbol: '7♭9',
    category: 'altered',
    semitones: [0, 4, 7, 10, 13],
    intervals: ['1', '3', '5', '♭7', '♭9'],
    name: { zh: '属七降九和弦', en: 'Dominant 7th Flat 9', ja: '7♭9' },
    priority: 28,
    allowOmit5: true,
  },
  {
    id: '7#9',
    symbol: '7♯9',
    category: 'altered',
    semitones: [0, 4, 7, 10, 15],
    intervals: ['1', '3', '5', '♭7', '♯9'],
    name: { zh: '属七升九和弦', en: 'Dominant 7th Sharp 9', ja: '7♯9' },
    priority: 29,
    allowOmit5: true,
  },
  {
    id: '11',
    symbol: '11',
    category: 'extended',
    semitones: [0, 4, 7, 10, 14, 17],
    intervals: ['1', '3', '5', '♭7', '9', '11'],
    name: { zh: '属十一和弦', en: 'Dominant 11th', ja: 'ドミナント11th' },
    priority: 30,
    allowOmit5: true,
  },
  {
    id: 'm11',
    symbol: 'm11',
    category: 'extended',
    semitones: [0, 3, 7, 10, 14, 17],
    intervals: ['1', '♭3', '5', '♭7', '9', '11'],
    name: { zh: '小十一和弦', en: 'Minor 11th', ja: 'マイナー11th' },
    priority: 31,
    allowOmit5: true,
  },
  {
    id: '13',
    symbol: '13',
    category: 'extended',
    semitones: [0, 4, 7, 10, 14, 21],
    intervals: ['1', '3', '5', '♭7', '9', '13'],
    name: { zh: '属十三和弦', en: 'Dominant 13th', ja: 'ドミナント13th' },
    priority: 32,
    allowOmit5: true,
  },
  {
    id: 'maj13',
    symbol: 'maj13',
    category: 'extended',
    semitones: [0, 4, 7, 11, 14, 21],
    intervals: ['1', '3', '5', '7', '9', '13'],
    name: { zh: '大十三和弦', en: 'Major 13th', ja: 'メジャー13th' },
    priority: 33,
    allowOmit5: true,
  },
  {
    id: 'm13',
    symbol: 'm13',
    category: 'extended',
    semitones: [0, 3, 7, 10, 14, 21],
    intervals: ['1', '♭3', '5', '♭7', '9', '13'],
    name: { zh: '小十三和弦', en: 'Minor 13th', ja: 'マイナー13th' },
    priority: 34,
    allowOmit5: true,
  },
]

export const INTERVAL_NAMES: ReadonlyArray<{
  semitones: number
  short: string
  zh: string
  en: string
  ja: string
}> = [
  { semitones: 0, short: 'P1', zh: '纯一度（同音）', en: 'Unison', ja: '完全1度' },
  { semitones: 1, short: 'm2', zh: '小二度', en: 'Minor 2nd', ja: '短2度' },
  { semitones: 2, short: 'M2', zh: '大二度', en: 'Major 2nd', ja: '長2度' },
  { semitones: 3, short: 'm3', zh: '小三度', en: 'Minor 3rd', ja: '短3度' },
  { semitones: 4, short: 'M3', zh: '大三度', en: 'Major 3rd', ja: '長3度' },
  { semitones: 5, short: 'P4', zh: '纯四度', en: 'Perfect 4th', ja: '完全4度' },
  { semitones: 6, short: 'TT', zh: '三全音（增四/减五）', en: 'Tritone', ja: 'トライトーン（増4/減5）' },
  { semitones: 7, short: 'P5', zh: '纯五度', en: 'Perfect 5th', ja: '完全5度' },
  { semitones: 8, short: 'm6', zh: '小六度', en: 'Minor 6th', ja: '短6度' },
  { semitones: 9, short: 'M6', zh: '大六度', en: 'Major 6th', ja: '長6度' },
  { semitones: 10, short: 'm7', zh: '小七度', en: 'Minor 7th', ja: '短7度' },
  { semitones: 11, short: 'M7', zh: '大七度', en: 'Major 7th', ja: '長7度' },
]

export function formatNoteGlyph(name: string): string {
  return name.replace(/#/g, '♯').replace(/b/g, '♭')
}

export function isValidPitchClass(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 11
  )
}

export function normalizePitchClass(pc: number): number | null {
  if (typeof pc !== 'number' || !Number.isFinite(pc) || !Number.isInteger(pc)) {
    return null
  }
  return ((pc % 12) + 12) % 12
}

export function pitchClassToName(pc: number, pref: AccidentalPref = 'sharp'): string | null {
  const norm = normalizePitchClass(pc)
  if (norm === null) return null
  return pref === 'flat' ? FLAT_NAMES[norm] : SHARP_NAMES[norm]
}

export function pitchClassToGlyph(pc: number, pref: AccidentalPref = 'sharp'): string | null {
  const name = pitchClassToName(pc, pref)
  return name === null ? null : formatNoteGlyph(name)
}

export function pitchClassToSolfege(pc: number, pref: AccidentalPref = 'sharp'): string | null {
  const norm = normalizePitchClass(pc)
  if (norm === null) return null
  return pref === 'flat' ? SOLFEGE_FLAT[norm] : SOLFEGE_SHARP[norm]
}

export function midiToPitchClass(midi: number): number | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi) || !Number.isInteger(midi) || midi < 0 || midi > 127) {
    return null
  }
  return midi % 12
}

export function midiToNoteName(midi: number, pref: AccidentalPref = 'sharp'): string | null {
  const pc = midiToPitchClass(midi)
  if (pc === null) return null
  const octave = Math.floor(midi / 12) - 1
  return `${pref === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc]}${octave}`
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

export interface ParsedNote {
  raw: string
  pitchClass: number
  octave: number | null
  midi: number | null
  accidentalHint: AccidentalPref | null
}

/**
 * Strictly parse a single note name with optional single accidental and optional octave (0..8).
 * Accepts ASCII #/b and Unicode ♯/♭. Rejects invalid tokens like "H", "C##", "C9", "123", "".
 */
export function parseNoteName(raw: unknown): ParsedNote | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  const match = /^([A-Ga-g])([#b♯♭]?)([0-8]?)$/.exec(trimmed)
  if (!match) return null

  const letter = match[1].toUpperCase()
  const base = LETTER_BASE_PC[letter]
  if (base === undefined) return null

  const acc = match[2]
  let offset = 0
  let accidentalHint: AccidentalPref | null = null
  if (acc === '#' || acc === '♯') {
    offset = 1
    accidentalHint = 'sharp'
  } else if (acc === 'b' || acc === '♭') {
    offset = -1
    accidentalHint = 'flat'
  }

  const pitchClass = ((base + offset) % 12 + 12) % 12
  const octave = match[3] === '' ? null : Number(match[3])
  let midi: number | null = null
  if (octave !== null) {
    midi = (octave + 1) * 12 + base + offset
    if (midi < 0 || midi > 127) return null
  }

  return { raw: trimmed, pitchClass, octave, midi, accidentalHint }
}

/**
 * Parse a user-entered note list string such as "C E G", "C, Eb, G", "E-G-C", "F#4/A4/C#5".
 */
export function parseNoteListText(text: string): {
  tokens: string[]
  valid: ParsedNote[]
  invalid: string[]
} {
  if (typeof text !== 'string') {
    return { tokens: [], valid: [], invalid: [] }
  }
  const tokens = text
    .split(/[\s,，、;；\-–—/|]+/)
    .map((t) => t.trim())
    .filter(Boolean)

  const valid: ParsedNote[] = []
  const invalid: string[] = []
  for (const token of tokens) {
    const parsed = parseNoteName(token)
    if (parsed) {
      valid.push(parsed)
    } else {
      invalid.push(token)
    }
  }
  return { tokens, valid, invalid }
}

export interface PianoKeyDef {
  midi: number
  pitchClass: number
  octave: number
  isBlack: boolean
  nameSharp: string
  nameFlat: string
  whiteIndex: number
}

export function buildPianoKeys(
  startMidi: number = PIANO_START_MIDI,
  endMidi: number = PIANO_END_MIDI
): PianoKeyDef[] {
  if (
    !Number.isInteger(startMidi) ||
    !Number.isInteger(endMidi) ||
    startMidi < 0 ||
    endMidi > 127 ||
    endMidi < startMidi
  ) {
    return []
  }
  const keys: PianoKeyDef[] = []
  let whiteIdx = -1
  for (let midi = startMidi; midi <= endMidi; midi++) {
    const pc = midi % 12
    const octave = Math.floor(midi / 12) - 1
    const isBlack = BLACK_PCS.has(pc)
    if (!isBlack) whiteIdx += 1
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

export interface CandidateChordNote {
  pitchClass: number
  name: string
  glyph: string
  solfege: string
  interval: string
  semitoneOffset: number
  isRoot: boolean
  isBass: boolean
  isPresent: boolean
}

export interface ChordCandidate {
  id: string
  rootPitchClass: number
  rootName: string
  rootGlyph: string
  pattern: ChordPatternDef
  baseSymbol: string
  displaySymbol: string
  bassPitchClass: number | null
  bassName: string | null
  bassGlyph: string | null
  /** 0 = root position, 1 = 1st inversion, 2 = 2nd inversion, ..., -1 = non-chord-tone slash bass */
  inversion: number
  isRootPosition: boolean
  isSlashBass: boolean
  matchKind: MatchKind
  missingIntervals: readonly string[]
  chordPitchClasses: readonly number[]
  notes: readonly CandidateChordNote[]
  formulaText: string
  semitoneText: string
  score: number
}

export interface DyadIntervalInfo {
  fromPitchClass: number
  toPitchClass: number
  semitones: number
  short: string
  zh: string
  en: string
  ja: string
}

export type IdentifyChordsResult =
  | {
      ok: true
      status: 'matched' | 'no_match' | 'too_few_notes'
      accidental: AccidentalPref
      inputPitchClasses: readonly number[]
      duplicateCount: number
      bassPitchClass: number | null
      candidates: readonly ChordCandidate[]
      dyadInterval: DyadIntervalInfo | null
    }
  | {
      ok: false
      error: 'invalid_input' | 'invalid_note' | 'invalid_bass'
      invalidInputs: readonly string[]
      candidates: readonly ChordCandidate[]
    }

export interface IdentifyOptions {
  accidental?: AccidentalPref
  /** Override bass pitch class; when omitted, inferred from lowest MIDI or first input note */
  bassPitchClass?: number | null
  /** Whether to include omit5 and single-missing partial matches (default true) */
  includePartial?: boolean
  /** Max candidates returned (default 20, capped at 50) */
  maxResults?: number
}

/**
 * Core reverse chord identifier from pitch classes (0..11).
 * Handles duplicates, optional bass/inversion, enharmonic spelling, and root-position-first ranking.
 */
export function identifyChordsFromPitchClasses(
  rawPitchClasses: unknown,
  options?: IdentifyOptions
): IdentifyChordsResult {
  if (!Array.isArray(rawPitchClasses)) {
    return { ok: false, error: 'invalid_input', invalidInputs: [String(rawPitchClasses)], candidates: [] }
  }

  const invalidInputs: string[] = []
  const uniquePcs: number[] = []
  const seen = new Set<number>()
  let duplicateCount = 0

  for (const item of rawPitchClasses) {
    if (!isValidPitchClass(item)) {
      invalidInputs.push(String(item))
      continue
    }
    if (seen.has(item)) {
      duplicateCount += 1
    } else {
      seen.add(item)
      uniquePcs.push(item)
    }
  }

  if (invalidInputs.length > 0) {
    return { ok: false, error: 'invalid_note', invalidInputs, candidates: [] }
  }

  const accidental: AccidentalPref = options?.accidental === 'flat' ? 'flat' : 'sharp'

  const rawBass = options?.bassPitchClass
  let bassPitchClass: number | null
  if (rawBass === undefined) {
    bassPitchClass = uniquePcs.length > 0 ? uniquePcs[0] : null
  } else if (rawBass === null) {
    bassPitchClass = null
  } else if (!isValidPitchClass(rawBass)) {
    return { ok: false, error: 'invalid_bass', invalidInputs: [String(rawBass)], candidates: [] }
  } else {
    bassPitchClass = rawBass
  }

  if (uniquePcs.length < 2) {
    return {
      ok: true,
      status: 'too_few_notes',
      accidental,
      inputPitchClasses: uniquePcs,
      duplicateCount,
      bassPitchClass,
      candidates: [],
      dyadInterval: null,
    }
  }

  // Dyad interval info for 2-note selections
  let dyadInterval: DyadIntervalInfo | null = null
  if (uniquePcs.length === 2) {
    const fromPc = bassPitchClass !== null && seen.has(bassPitchClass) ? bassPitchClass : uniquePcs[0]
    const toPc = uniquePcs.find((p) => p !== fromPc) ?? uniquePcs[1]
    const diff = ((toPc - fromPc) % 12 + 12) % 12
    const info = INTERVAL_NAMES[diff]
    if (info) {
      dyadInterval = {
        fromPitchClass: fromPc,
        toPitchClass: toPc,
        semitones: diff,
        short: info.short,
        zh: info.zh,
        en: info.en,
        ja: info.ja,
      }
    }
  }

  const includePartial = options?.includePartial !== false
  const maxResults =
    typeof options?.maxResults === 'number' &&
    Number.isFinite(options.maxResults) &&
    Number.isInteger(options.maxResults) &&
    options.maxResults > 0
      ? Math.min(options.maxResults, 50)
      : 20

  const candidates: ChordCandidate[] = []

  for (let root = 0; root < 12; root++) {
    for (const pattern of CHORD_PATTERNS) {
      const chordPcs = pattern.semitones.map((st) => (root + st) % 12)
      const chordPcSet = new Set(chordPcs)

      // Every selected input pitch class must belong to the candidate chord
      let allIncluded = true
      for (const pc of uniquePcs) {
        if (!chordPcSet.has(pc)) {
          allIncluded = false
          break
        }
      }
      if (!allIncluded) continue

      const missingIntervals: string[] = []
      let nonFifthMissing = false
      for (let i = 0; i < pattern.semitones.length; i++) {
        const pc = chordPcs[i]
        if (!seen.has(pc)) {
          missingIntervals.push(pattern.intervals[i])
          if (pattern.intervals[i] !== '5') {
            nonFifthMissing = true
          }
        }
      }

      let matchKind: MatchKind
      if (missingIntervals.length === 0) {
        matchKind = 'exact'
      } else if (
        includePartial &&
        !nonFifthMissing &&
        missingIntervals.length === 1 &&
        pattern.allowOmit5 &&
        uniquePcs.length >= 3
      ) {
        matchKind = 'omit5'
      } else if (includePartial && missingIntervals.length === 1 && uniquePcs.length >= 3) {
        matchKind = 'partial'
      } else {
        continue
      }

      const rootName = accidental === 'flat' ? FLAT_NAMES[root] : SHARP_NAMES[root]
      const rootGlyph = formatNoteGlyph(rootName)
      const baseSymbol = `${rootGlyph}${pattern.symbol}`

      let inversion = 0
      let isRootPosition = true
      let isSlashBass = false
      let bassName: string | null = null
      let bassGlyph: string | null = null
      let displaySymbol = baseSymbol

      if (bassPitchClass !== null) {
        bassName = accidental === 'flat' ? FLAT_NAMES[bassPitchClass] : SHARP_NAMES[bassPitchClass]
        bassGlyph = formatNoteGlyph(bassName)
        if (bassPitchClass !== root) {
          isRootPosition = false
          isSlashBass = true
          const invIdx = chordPcs.indexOf(bassPitchClass)
          inversion = invIdx > 0 ? invIdx : -1
          displaySymbol = `${baseSymbol}/${bassGlyph}`
        }
      }

      const notes: CandidateChordNote[] = pattern.semitones.map((semi, idx) => {
        const pc = chordPcs[idx]
        const name = accidental === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc]
        return {
          pitchClass: pc,
          name,
          glyph: formatNoteGlyph(name),
          solfege: accidental === 'flat' ? SOLFEGE_FLAT[pc] : SOLFEGE_SHARP[pc],
          interval: pattern.intervals[idx],
          semitoneOffset: semi,
          isRoot: idx === 0,
          isBass: bassPitchClass !== null && pc === bassPitchClass,
          isPresent: seen.has(pc),
        }
      })

      // Scoring: lower is better.
      // 1) exact (0) < omit5 (200) < partial (400)
      // 2) root position (0) < inversion (50 + inversion * 2) < non-chord slash bass (100)
      // 3) chord type commonness priority (1..34)
      // 4) chord size difference penalty
      const kindPenalty = matchKind === 'exact' ? 0 : matchKind === 'omit5' ? 200 : 400
      const positionPenalty = isRootPosition ? 0 : inversion > 0 ? 50 + inversion * 2 : 100
      const sizePenalty = Math.abs(chordPcs.length - uniquePcs.length) * 10
      const score = kindPenalty + positionPenalty + sizePenalty + pattern.priority

      candidates.push({
        id: `${root}-${pattern.id}-${bassPitchClass ?? 'auto'}-${matchKind}`,
        rootPitchClass: root,
        rootName,
        rootGlyph,
        pattern,
        baseSymbol,
        displaySymbol,
        bassPitchClass,
        bassName,
        bassGlyph,
        inversion,
        isRootPosition,
        isSlashBass,
        matchKind,
        missingIntervals,
        chordPitchClasses: chordPcs,
        notes,
        formulaText: pattern.intervals.join(' – '),
        semitoneText: pattern.semitones.join(' – '),
        score,
      })
    }
  }

  candidates.sort((a, b) => a.score - b.score || a.rootPitchClass - b.rootPitchClass)

  return {
    ok: true,
    status: candidates.length > 0 ? 'matched' : 'no_match',
    accidental,
    inputPitchClasses: uniquePcs,
    duplicateCount,
    bassPitchClass,
    candidates: candidates.slice(0, maxResults),
    dyadInterval,
  }
}

/**
 * Identify chords from an array of note name strings (e.g., ['C', 'E', 'G'], ['E3', 'G3', 'C4']).
 * Bass note defaults to the lowest note with octave (if octaves provided) or the first note.
 */
export function identifyChordsFromNotes(
  rawNotes: unknown,
  options?: IdentifyOptions
): IdentifyChordsResult {
  if (!Array.isArray(rawNotes)) {
    return { ok: false, error: 'invalid_input', invalidInputs: [String(rawNotes)], candidates: [] }
  }

  const parsedList: ParsedNote[] = []
  const invalidInputs: string[] = []
  let hasOctave = false
  let sawFlat = false
  let sawSharp = false

  for (const raw of rawNotes) {
    const parsed = parseNoteName(raw)
    if (!parsed) {
      invalidInputs.push(String(raw))
      continue
    }
    if (parsed.midi !== null) hasOctave = true
    if (parsed.accidentalHint === 'flat') sawFlat = true
    if (parsed.accidentalHint === 'sharp') sawSharp = true
    parsedList.push(parsed)
  }

  if (invalidInputs.length > 0) {
    return { ok: false, error: 'invalid_note', invalidInputs, candidates: [] }
  }

  // Infer accidental spelling from input if caller did not explicitly specify one
  const accidental: AccidentalPref =
    options?.accidental ?? (sawFlat && !sawSharp ? 'flat' : 'sharp')

  let inferredBass: number | null | undefined = options?.bassPitchClass
  if (inferredBass === undefined && parsedList.length > 0) {
    if (hasOctave) {
      const withMidi = parsedList.filter((n) => n.midi !== null)
      withMidi.sort((a, b) => (a.midi as number) - (b.midi as number))
      inferredBass = withMidi[0].pitchClass
    } else {
      inferredBass = parsedList[0].pitchClass
    }
  }

  return identifyChordsFromPitchClasses(
    parsedList.map((n) => n.pitchClass),
    {
      ...options,
      accidental,
      bassPitchClass: inferredBass,
    }
  )
}

/**
 * Identify chords from an array of MIDI note numbers (0..127).
 * Bass note defaults to the lowest MIDI note.
 */
export function identifyChordsFromMidis(
  rawMidis: unknown,
  options?: IdentifyOptions
): IdentifyChordsResult {
  if (!Array.isArray(rawMidis)) {
    return { ok: false, error: 'invalid_input', invalidInputs: [String(rawMidis)], candidates: [] }
  }

  const invalidInputs: string[] = []
  const validMidis: number[] = []
  for (const item of rawMidis) {
    const pc = typeof item === 'number' ? midiToPitchClass(item) : null
    if (pc === null) {
      invalidInputs.push(String(item))
    } else {
      validMidis.push(item as number)
    }
  }
  if (invalidInputs.length > 0) {
    return { ok: false, error: 'invalid_note', invalidInputs, candidates: [] }
  }

  const sorted = [...validMidis].sort((a, b) => a - b)
  const inferredBass = options?.bassPitchClass !== undefined
    ? options.bassPitchClass
    : sorted.length > 0
      ? sorted[0] % 12
      : null

  return identifyChordsFromPitchClasses(
    sorted.map((m) => m % 12),
    {
      ...options,
      bassPitchClass: inferredBass,
    }
  )
}

/**
 * Build ascending MIDI voicing for auditioning a candidate chord inside C3..B5.
 */
export function buildCandidateVoicingMidis(
  candidate: ChordCandidate,
  baseOctaveMidi: number = 48
): number[] {
  const rootMidi = baseOctaveMidi + candidate.rootPitchClass
  const raw = candidate.pattern.semitones.map((semi, idx) => ({
    midi: rootMidi + semi,
    pc: (candidate.rootPitchClass + semi) % 12,
    idx,
  }))

  let midis: number[]
  if (candidate.inversion > 0 && candidate.inversion < raw.length) {
    const inv = candidate.inversion
    const rotated = raw.map((item, idx) => {
      let m = item.midi
      if (idx < inv) {
        while (m <= raw[inv].midi) m += 12
      }
      return { midi: m, order: (idx - inv + raw.length) % raw.length }
    })
    rotated.sort((a, b) => a.order - b.order)
    midis = rotated.map((r) => r.midi)
  } else if (candidate.isSlashBass && candidate.bassPitchClass !== null) {
    const bassMidi = baseOctaveMidi + candidate.bassPitchClass
    const upper = raw.map((r) => {
      let m = r.midi
      while (m <= bassMidi) m += 12
      return m
    })
    midis = [bassMidi, ...upper]
  } else {
    midis = raw.map((r) => r.midi)
  }

  // Ensure monotonic ascending order
  for (let i = 1; i < midis.length; i++) {
    while (midis[i] <= midis[i - 1]) midis[i] += 12
  }
  // Keep inside piano range when possible
  while (midis.length > 0 && midis[midis.length - 1] > PIANO_END_MIDI && midis[0] - 12 >= PIANO_START_MIDI) {
    midis = midis.map((m) => m - 12)
  }
  return midis
}

export function buildAuditionSchedule(
  midiNotes: readonly number[],
  mode: 'block' | 'arpeggio',
  stepMs: number = 135
): Array<{ midi: number; delayMs: number }> {
  if (!Array.isArray(midiNotes) || midiNotes.length === 0) return []
  const valid = midiNotes.filter((m) => typeof m === 'number' && Number.isInteger(m) && m >= 0 && m <= 127)
  const safeStep = Number.isFinite(stepMs) && stepMs >= 0 ? Math.min(stepMs, 1000) : 135
  return valid.map((midi, idx) => ({
    midi,
    delayMs: mode === 'arpeggio' ? idx * safeStep : 0,
  }))
}

export interface ChordPreset {
  id: string
  label: string
  midis: readonly number[]
}

export const CHORD_PRESETS: readonly ChordPreset[] = [
  { id: 'C', label: 'C', midis: [60, 64, 67] },
  { id: 'Cm', label: 'Cm', midis: [60, 63, 67] },
  { id: 'C7', label: 'C7', midis: [60, 64, 67, 70] },
  { id: 'Cmaj7', label: 'Cmaj7', midis: [60, 64, 67, 71] },
  { id: 'C/E', label: 'C/E', midis: [52, 55, 60] },
  { id: 'G/B', label: 'G/B', midis: [59, 62, 67] },
  { id: 'Am7', label: 'Am7', midis: [57, 60, 64, 67] },
  { id: 'Dm9', label: 'Dm9', midis: [50, 53, 57, 60, 64] },
  { id: 'F#m7b5', label: 'F♯m7♭5', midis: [54, 57, 60, 64] },
  { id: 'Csus4', label: 'Csus4', midis: [60, 65, 67] },
  { id: 'Cdim7', label: 'Cdim7', midis: [60, 63, 66, 69] },
  { id: 'Caug', label: 'Caug', midis: [60, 64, 68] },
]
