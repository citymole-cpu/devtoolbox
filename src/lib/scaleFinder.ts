// Pure frontend core logic for Scale Finder.
// Zero external dependencies, zero network requests, zero persistence.

export type AccidentalPref = 'auto' | 'sharp' | 'flat'

export type ScaleCategory = 'diatonic' | 'minor' | 'mode' | 'pentatonic' | 'symmetric'

export type ScaleTypeId =
  | 'major'
  | 'natural-minor'
  | 'harmonic-minor'
  | 'melodic-minor'
  | 'major-pentatonic'
  | 'minor-pentatonic'
  | 'blues'
  | 'major-blues'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'locrian'
  | 'phrygian-dominant'
  | 'hungarian-minor'
  | 'whole-tone'
  | 'diminished-hw'
  | 'diminished-wh'
  | 'chromatic'

export type AuditionMode = 'ascending' | 'descending' | 'updown' | 'unison'

export type GuitarTuningId = 'standard' | 'drop-d' | 'half-down' | 'open-g' | 'dadgad'

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const MIN_A4_HZ = 415
export const MAX_A4_HZ = 466
export const DEFAULT_BASE_OCTAVE = 4
export const MIN_BASE_OCTAVE = 2
export const MAX_BASE_OCTAVE = 6
export const DEFAULT_FRETS = 12
export const MIN_FRETS = 5
export const MAX_FRETS = 22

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

export const LETTER_NAMES: readonly string[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const LETTER_BASE_PC: readonly number[] = [0, 2, 4, 5, 7, 9, 11]

const SOLFEGE_SHARP: readonly string[] = [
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

const SOLFEGE_FLAT: readonly string[] = [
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

const MOVABLE_SOLFEGE_BY_DEGREE: Record<string, string> = {
  '1': 'Do',
  'b2': 'Ra',
  '2': 'Re',
  '#2': 'Ri',
  'b3': 'Me',
  '3': 'Mi',
  '4': 'Fa',
  '#4': 'Fi',
  'b5': 'Se',
  '5': 'Sol',
  '#5': 'Si',
  'b6': 'Le',
  '6': 'La',
  'bb7': 'La',
  'b7': 'Te',
  '7': 'Ti',
}

const SEMITONE_INTERVAL_LABEL: readonly string[] = [
  'P1',
  'm2',
  'M2',
  'm3',
  'M3',
  'P4',
  'TT',
  'P5',
  'm6',
  'M6',
  'm7',
  'M7',
]

export interface ScaleTypeDef {
  id: ScaleTypeId
  category: ScaleCategory
  /** Ascending semitone offsets from root within one octave, always starting at 0. */
  intervals: readonly number[]
  /** Scale degree formula labels aligned with intervals (e.g. '1', 'b3', '#4'). */
  degrees: readonly string[]
  /** Human-readable interval labels aligned with intervals (e.g. 'P1', 'M2', 'm3'). */
  intervalLabels: readonly string[]
  /** Optional 0-based diatonic letter offsets for 7-note scales (enables smart spelling). */
  letterSteps?: readonly number[]
  /** Step pattern formula (e.g. 'W-W-H-W-W-W-H'). */
  stepFormula: string
  /** Relative major/minor offset in semitones if exact diatonic relative exists. */
  relativeScale?: {
    id: ScaleTypeId
    rootOffset: number
  }
  /** Ranking priority for reverse lookup (lower = more common). */
  rank: number
  /** Prefer flat spelling by default when root is C/F/etc. under auto mode. */
  preferFlatOnNeutral?: boolean
  nameZh: string
  nameEn: string
  nameJa: string
  moodZh: string
  moodEn: string
  moodJa: string
}

export const SCALE_TYPES: readonly ScaleTypeDef[] = [
  {
    id: 'major',
    category: 'diatonic',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degrees: ['1', '2', '3', '4', '5', '6', '7'],
    intervalLabels: ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'M7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-W-H-W-W-W-H',
    relativeScale: { id: 'natural-minor', rootOffset: 9 },
    rank: 1,
    nameZh: '大调音阶（伊奥尼亚）',
    nameEn: 'Major (Ionian)',
    nameJa: 'メジャースケール（イオニアン）',
    moodZh: '明亮、开阔、积极',
    moodEn: 'Bright, open, uplifting',
    moodJa: '明るく開放的で前向き',
  },
  {
    id: 'natural-minor',
    category: 'minor',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
    intervalLabels: ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'm7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-H-W-W-H-W-W',
    relativeScale: { id: 'major', rootOffset: 3 },
    rank: 2,
    preferFlatOnNeutral: true,
    nameZh: '自然小调（艾奥利亚）',
    nameEn: 'Natural Minor (Aeolian)',
    nameJa: 'ナチュラルマイナー（エオリアン）',
    moodZh: '抒情、柔和、略带忧郁',
    moodEn: 'Lyrical, mellow, melancholic',
    moodJa: '叙情的で柔らかく切ない',
  },
  {
    id: 'harmonic-minor',
    category: 'minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'],
    intervalLabels: ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'M7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-H-W-W-H-WH-H',
    rank: 4,
    preferFlatOnNeutral: true,
    nameZh: '和声小调',
    nameEn: 'Harmonic Minor',
    nameJa: 'ハーモニックマイナー',
    moodZh: '戏剧感、古典、异域张力',
    moodEn: 'Dramatic, classical, exotic tension',
    moodJa: '劇的でクラシカル、異国的な緊張感',
  },
  {
    id: 'melodic-minor',
    category: 'minor',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degrees: ['1', '2', 'b3', '4', '5', '6', '7'],
    intervalLabels: ['P1', 'M2', 'm3', 'P4', 'P5', 'M6', 'M7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-H-W-W-W-W-H',
    rank: 6,
    preferFlatOnNeutral: true,
    nameZh: '旋律小调（上行）',
    nameEn: 'Melodic Minor (Ascending)',
    nameJa: 'メロディックマイナー（上行）',
    moodZh: '爵士、顺滑、优雅微妙',
    moodEn: 'Jazzy, smooth, sophisticated',
    moodJa: 'ジャジーで滑らか、洗練された響き',
  },
  {
    id: 'major-pentatonic',
    category: 'pentatonic',
    intervals: [0, 2, 4, 7, 9],
    degrees: ['1', '2', '3', '5', '6'],
    intervalLabels: ['P1', 'M2', 'M3', 'P5', 'M6'],
    stepFormula: 'W-W-m3-W-m3',
    relativeScale: { id: 'minor-pentatonic', rootOffset: 9 },
    rank: 3,
    nameZh: '五声大调',
    nameEn: 'Major Pentatonic',
    nameJa: 'メジャーペンタトニック',
    moodZh: '质朴、民谣、轻快协和',
    moodEn: 'Warm, folk-like, cheerful',
    moodJa: '素朴で親しみやすく軽やか',
  },
  {
    id: 'minor-pentatonic',
    category: 'pentatonic',
    intervals: [0, 3, 5, 7, 10],
    degrees: ['1', 'b3', '4', '5', 'b7'],
    intervalLabels: ['P1', 'm3', 'P4', 'P5', 'm7'],
    stepFormula: 'm3-W-W-m3-W',
    relativeScale: { id: 'major-pentatonic', rootOffset: 3 },
    rank: 3,
    preferFlatOnNeutral: true,
    nameZh: '五声小调',
    nameEn: 'Minor Pentatonic',
    nameJa: 'マイナーペンタトニック',
    moodZh: '摇滚、布鲁斯即兴常用',
    moodEn: 'Essential for rock and blues improvisation',
    moodJa: 'ロックやブルースの即興の定番',
  },
  {
    id: 'blues',
    category: 'pentatonic',
    intervals: [0, 3, 5, 6, 7, 10],
    degrees: ['1', 'b3', '4', 'b5', '5', 'b7'],
    intervalLabels: ['P1', 'm3', 'P4', 'd5', 'P5', 'm7'],
    stepFormula: 'm3-W-H-H-m3-W',
    rank: 5,
    preferFlatOnNeutral: true,
    nameZh: '布鲁斯音阶（小调）',
    nameEn: 'Blues (Minor)',
    nameJa: 'ブルーススケール（マイナー）',
    moodZh: '蓝调韵味、粗粝、富有表现力',
    moodEn: 'Soulful, gritty, expressive',
    moodJa: 'ブルージーで表情豊か',
  },
  {
    id: 'major-blues',
    category: 'pentatonic',
    intervals: [0, 2, 3, 4, 7, 9],
    degrees: ['1', '2', 'b3', '3', '5', '6'],
    intervalLabels: ['P1', 'M2', 'm3', 'M3', 'P5', 'M6'],
    stepFormula: 'W-H-H-m3-W-m3',
    rank: 9,
    nameZh: '大调布鲁斯音阶',
    nameEn: 'Major Blues',
    nameJa: 'メジャーブルース',
    moodZh: '乡村、摇摆、轻快蓝调',
    moodEn: 'Country, swing, upbeat blues',
    moodJa: 'カントリーやスウィング風の軽快なブルース',
  },
  {
    id: 'dorian',
    category: 'mode',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'],
    intervalLabels: ['P1', 'M2', 'm3', 'P4', 'P5', 'M6', 'm7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-H-W-W-W-H-W',
    rank: 7,
    preferFlatOnNeutral: true,
    nameZh: '多利亚调式',
    nameEn: 'Dorian',
    nameJa: 'ドリアン',
    moodZh: '微忧但有希望、放克与爵士',
    moodEn: 'Cool minor, soulful, jazz & funk',
    moodJa: 'クールで洒落たマイナー、ファンク／ジャズ向け',
  },
  {
    id: 'phrygian',
    category: 'mode',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
    intervalLabels: ['P1', 'm2', 'm3', 'P4', 'P5', 'm6', 'm7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'H-W-W-W-H-W-W',
    rank: 8,
    preferFlatOnNeutral: true,
    nameZh: '弗里几亚调式',
    nameEn: 'Phrygian',
    nameJa: 'フリジアン',
    moodZh: '西班牙、深沉、紧张神秘',
    moodEn: 'Dark, Spanish-tinged, mysterious',
    moodJa: '暗くスペイン風で神秘的',
  },
  {
    id: 'lydian',
    category: 'mode',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degrees: ['1', '2', '3', '#4', '5', '6', '7'],
    intervalLabels: ['P1', 'M2', 'M3', 'A4', 'P5', 'M6', 'M7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-W-W-H-W-W-H',
    rank: 8,
    nameZh: '利底亚调式',
    nameEn: 'Lydian',
    nameJa: 'リディアン',
    moodZh: '梦幻、飘逸、电影感',
    moodEn: 'Dreamy, airy, cinematic',
    moodJa: '幻想的で浮遊感のある映画的な響き',
  },
  {
    id: 'mixolydian',
    category: 'mode',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degrees: ['1', '2', '3', '4', '5', '6', 'b7'],
    intervalLabels: ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'm7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-W-H-W-W-H-W',
    rank: 7,
    nameZh: '混合利底亚调式',
    nameEn: 'Mixolydian',
    nameJa: 'ミクソリディアン',
    moodZh: '温暖松弛、摇滚与蓝调属和弦',
    moodEn: 'Warm, relaxed, rock & dominant grooves',
    moodJa: '温かく開放的、ロックやドミナント向け',
  },
  {
    id: 'locrian',
    category: 'mode',
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
    intervalLabels: ['P1', 'm2', 'm3', 'P4', 'd5', 'm6', 'm7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'H-W-W-H-W-W-W',
    rank: 11,
    preferFlatOnNeutral: true,
    nameZh: '洛克里亚调式',
    nameEn: 'Locrian',
    nameJa: 'ロクリアン',
    moodZh: '不稳定、阴暗、半减张力',
    moodEn: 'Unstable, shadowy, half-diminished tension',
    moodJa: '不安定で陰鬱、ハーフディミニッシュの響き',
  },
  {
    id: 'phrygian-dominant',
    category: 'mode',
    intervals: [0, 1, 4, 5, 7, 8, 10],
    degrees: ['1', 'b2', '3', '4', '5', 'b6', 'b7'],
    intervalLabels: ['P1', 'm2', 'M3', 'P4', 'P5', 'm6', 'm7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'H-WH-H-W-H-W-W',
    rank: 10,
    preferFlatOnNeutral: true,
    nameZh: '弗里几亚属调式',
    nameEn: 'Phrygian Dominant',
    nameJa: 'フリジアンドミナント',
    moodZh: '弗拉门戈、中东与强烈导向感',
    moodEn: 'Flamenco, Middle Eastern, fierce pull',
    moodJa: 'フラメンコや中東風の強い推進力',
  },
  {
    id: 'hungarian-minor',
    category: 'minor',
    intervals: [0, 2, 3, 6, 7, 8, 11],
    degrees: ['1', '2', 'b3', '#4', '5', 'b6', '7'],
    intervalLabels: ['P1', 'M2', 'm3', 'A4', 'P5', 'm6', 'M7'],
    letterSteps: [0, 1, 2, 3, 4, 5, 6],
    stepFormula: 'W-H-WH-H-H-WH-H',
    rank: 12,
    nameZh: '匈牙利小调',
    nameEn: 'Hungarian Minor',
    nameJa: 'ハンガリアンマイナー',
    moodZh: '浓烈、哥特、双增二度色彩',
    moodEn: 'Intense, gothic, double augmented-second color',
    moodJa: '濃厚でゴシック、二つの増二度を持つ色彩',
  },
  {
    id: 'whole-tone',
    category: 'symmetric',
    intervals: [0, 2, 4, 6, 8, 10],
    degrees: ['1', '2', '3', '#4', '#5', 'b7'],
    intervalLabels: ['P1', 'M2', 'M3', 'A4', 'A5', 'm7'],
    stepFormula: 'W-W-W-W-W-W',
    rank: 13,
    nameZh: '全音音阶',
    nameEn: 'Whole Tone',
    nameJa: 'ホールトーン',
    moodZh: '印象派、漂浮、无调性中心',
    moodEn: 'Impressionistic, floating, ambiguous center',
    moodJa: '印象派的で浮遊感があり調性感が曖昧',
  },
  {
    id: 'diminished-hw',
    category: 'symmetric',
    intervals: [0, 1, 3, 4, 6, 7, 9, 10],
    degrees: ['1', 'b2', 'b3', '3', '#4', '5', '6', 'b7'],
    intervalLabels: ['P1', 'm2', 'm3', 'M3', 'A4', 'P5', 'M6', 'm7'],
    stepFormula: 'H-W-H-W-H-W-H-W',
    rank: 14,
    nameZh: '半全减音阶',
    nameEn: 'Diminished (Half-Whole)',
    nameJa: 'ディミニッシュ（半全）',
    moodZh: '属七变化张力、对称爵士语汇',
    moodEn: 'Altered dominant tension, symmetrical jazz',
    moodJa: 'ドミナント7th上の緊張感と対称的な響き',
  },
  {
    id: 'diminished-wh',
    category: 'symmetric',
    intervals: [0, 2, 3, 5, 6, 8, 9, 11],
    degrees: ['1', '2', 'b3', '4', 'b5', 'b6', 'bb7', '7'],
    intervalLabels: ['P1', 'M2', 'm3', 'P4', 'd5', 'm6', 'd7', 'M7'],
    stepFormula: 'W-H-W-H-W-H-W-H',
    rank: 15,
    nameZh: '全半减音阶',
    nameEn: 'Diminished (Whole-Half)',
    nameJa: 'ディミニッシュ（全半）',
    moodZh: '减七和弦配色、悬疑对称',
    moodEn: 'Diminished seventh color, suspenseful',
    moodJa: 'ディミニッシュ7th向けのサスペンス調',
  },
  {
    id: 'chromatic',
    category: 'symmetric',
    intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    degrees: ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'],
    intervalLabels: [...SEMITONE_INTERVAL_LABEL],
    stepFormula: 'H×12',
    rank: 20,
    nameZh: '半音阶',
    nameEn: 'Chromatic',
    nameJa: 'クロマチック（半音階）',
    moodZh: '全部十二音、经过音与润色',
    moodEn: 'All 12 pitches, passing tones & color',
    moodJa: '全12音、経過音や装飾に活用',
  },
]

const SCALE_TYPE_MAP = new Map<string, ScaleTypeDef>(SCALE_TYPES.map((s) => [s.id, s]))

export interface GuitarTuningDef {
  id: GuitarTuningId
  /** Low string (6th) to high string (1st) MIDI numbers. */
  midi: readonly number[]
  labels: readonly string[]
  nameZh: string
  nameEn: string
  nameJa: string
}

export const GUITAR_TUNINGS: readonly GuitarTuningDef[] = [
  {
    id: 'standard',
    midi: [40, 45, 50, 55, 59, 64],
    labels: ['E', 'A', 'D', 'G', 'B', 'E'],
    nameZh: '标准 (EADGBE)',
    nameEn: 'Standard (EADGBE)',
    nameJa: 'スタンダード (EADGBE)',
  },
  {
    id: 'drop-d',
    midi: [38, 45, 50, 55, 59, 64],
    labels: ['D', 'A', 'D', 'G', 'B', 'E'],
    nameZh: 'Drop D (DADGBE)',
    nameEn: 'Drop D (DADGBE)',
    nameJa: 'ドロップD (DADGBE)',
  },
  {
    id: 'half-down',
    midi: [39, 44, 49, 54, 58, 63],
    labels: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'Eb'],
    nameZh: '降半音 (Eb 标准)',
    nameEn: 'Half-Step Down (Eb)',
    nameJa: '半音下げ (Eb)',
  },
  {
    id: 'open-g',
    midi: [38, 43, 50, 55, 59, 62],
    labels: ['D', 'G', 'D', 'G', 'B', 'D'],
    nameZh: '开放 G (DGDGBD)',
    nameEn: 'Open G (DGDGBD)',
    nameJa: 'オープンG (DGDGBD)',
  },
  {
    id: 'dadgad',
    midi: [38, 45, 50, 55, 57, 62],
    labels: ['D', 'A', 'D', 'G', 'A', 'D'],
    nameZh: 'DADGAD',
    nameEn: 'DADGAD',
    nameJa: 'DADGAD',
  },
]

const GUITAR_TUNING_MAP = new Map<string, GuitarTuningDef>(GUITAR_TUNINGS.map((t) => [t.id, t]))

export const BLACK_KEY_PCS = new Set([1, 3, 6, 8, 10])

export const DEFAULT_PIANO_WHITE_COUNT = 15 // C..C spanning 2 full octaves (25 keys)

/** Display-friendly sharp/flat labels using standard music glyphs. */
export function formatNoteGlyph(name: string): string {
  if (typeof name !== 'string') return ''
  return name.replace(/bb/g, '𝄫').replace(/##/g, '𝄪').replace(/#/g, '♯').replace(/b/g, '♭')
}

/** Normalize an integer pitch class into 0..11; returns null for non-finite values. */
export function normalizePitchClass(pc: number): number | null {
  if (typeof pc !== 'number' || !Number.isFinite(pc) || !Number.isInteger(pc)) {
    return null
  }
  return ((pc % 12) + 12) % 12
}

/** Parse a note name (e.g. 'C', 'F#', 'Db', 'Bb', 'C♯', 'E♭') into pitch class 0..11. */
export function parseNoteName(input: string): { pitchClass: number; letterIndex: number; accidental: number } | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  const match = trimmed.match(/^([A-Ga-g])([#♯b♭x𝄪𝄫]{0,2})$/)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const letterIndex = LETTER_NAMES.indexOf(letter)
  if (letterIndex < 0) return null

  const accStr = match[2]
  let accidental = 0
  if (accStr === '#' || accStr === '♯') accidental = 1
  else if (accStr === '##' || accStr === '♯♯' || accStr === 'x' || accStr === '𝄪') accidental = 2
  else if (accStr === 'b' || accStr === '♭') accidental = -1
  else if (accStr === 'bb' || accStr === '♭♭' || accStr === '𝄫') accidental = -2
  else if (accStr !== '') return null

  const pitchClass = ((LETTER_BASE_PC[letterIndex] + accidental) % 12 + 12) % 12
  return { pitchClass, letterIndex, accidental }
}

/** Validate A4 tuning frequency; falls back to 440 Hz if out of range or non-finite. */
export function sanitizeA4Hz(a4Hz?: number): number {
  if (typeof a4Hz !== 'number' || !Number.isFinite(a4Hz)) return DEFAULT_A4_HZ
  if (a4Hz < MIN_A4_HZ || a4Hz > MAX_A4_HZ) return DEFAULT_A4_HZ
  return a4Hz
}

/** Validate base octave; falls back to 4 if invalid. */
export function sanitizeBaseOctave(octave?: number): number {
  if (typeof octave !== 'number' || !Number.isFinite(octave) || !Number.isInteger(octave)) {
    return DEFAULT_BASE_OCTAVE
  }
  return Math.max(MIN_BASE_OCTAVE, Math.min(MAX_BASE_OCTAVE, octave))
}

/** Validate fret count; falls back to 12 if invalid. */
export function sanitizeFrets(frets?: number): number {
  if (typeof frets !== 'number' || !Number.isFinite(frets) || !Number.isInteger(frets)) {
    return DEFAULT_FRETS
  }
  return Math.max(MIN_FRETS, Math.min(MAX_FRETS, frets))
}

/** Convert pitch class (0..11) to sharp or flat note name. */
export function pitchClassToName(pc: number, pref: 'sharp' | 'flat' = 'sharp'): string {
  const norm = normalizePitchClass(pc)
  if (norm === null) return ''
  return pref === 'flat' ? FLAT_NAMES[norm] : SHARP_NAMES[norm]
}

/** Convert pitch class (0..11) to fixed-Do solfege label. */
export function pitchClassToSolfege(pc: number, pref: 'sharp' | 'flat' = 'sharp'): string {
  const norm = normalizePitchClass(pc)
  if (norm === null) return ''
  return pref === 'flat' ? SOLFEGE_FLAT[norm] : SOLFEGE_SHARP[norm]
}

/** Convert MIDI note number to frequency in Hz using 12-TET. Returns null for invalid MIDI. */
export function midiToFreq(midi: number, a4Hz: number = DEFAULT_A4_HZ): number | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi)) return null
  if (midi < 0 || midi > 127) return null
  const ref = sanitizeA4Hz(a4Hz)
  return ref * Math.pow(2, (midi - A4_MIDI) / 12)
}

/** Convert MIDI note number to note name with octave (e.g. 60 -> 'C4'). */
export function midiToNoteName(midi: number, pref: 'sharp' | 'flat' = 'sharp'): string {
  if (typeof midi !== 'number' || !Number.isFinite(midi) || !Number.isInteger(midi)) return ''
  const pc = ((midi % 12) + 12) % 12
  const octave = Math.floor(midi / 12) - 1
  return `${pitchClassToName(pc, pref)}${octave}`
}

/** Lookup a scale definition by ID; returns null if unknown or invalid. */
export function getScaleType(scaleId: string): ScaleTypeDef | null {
  if (typeof scaleId !== 'string') return null
  return SCALE_TYPE_MAP.get(scaleId) ?? null
}

/** Lookup a guitar tuning definition by ID; falls back to standard if not requested strictly. */
export function getGuitarTuning(tuningId: string): GuitarTuningDef | null {
  if (typeof tuningId !== 'string') return null
  return GUITAR_TUNING_MAP.get(tuningId) ?? null
}

/** Pick a preferred flat/sharp mode for a root pitch class and scale type. */
export function resolveAccidentalPref(
  rootPc: number,
  scale: ScaleTypeDef,
  pref: AccidentalPref = 'auto',
): 'sharp' | 'flat' {
  if (pref === 'sharp' || pref === 'flat') return pref
  // Well-known flat-side roots
  const norm = ((rootPc % 12) + 12) % 12
  if (norm === 5 || norm === 10 || norm === 3 || norm === 8 || norm === 1) {
    // C# minor is sharp-side; Db major / F / Bb / Eb / Ab are flat-side
    if (scale.category === 'minor' && norm === 1) return 'sharp'
    return 'flat'
  }
  if (norm === 6) return 'sharp' // F# by default on sharp/auto unless explicit flat
  if (scale.id === 'blues' && norm !== 11 && norm !== 6 && norm !== 1) return 'flat'
  if (scale.preferFlatOnNeutral && (norm === 0 || norm === 2 || norm === 7)) {
    return 'flat'
  }
  return 'sharp'
}

/** Format an accidental offset (-2..+2) to ASCII suffix. */
function accidentalSuffix(diff: number): string {
  if (diff === 0) return ''
  if (diff === 1) return '#'
  if (diff === 2) return '##'
  if (diff === -1) return 'b'
  if (diff === -2) return 'bb'
  return ''
}

/**
 * Compute note names for a scale using proper diatonic letter spelling when possible
 * (e.g. F major -> Bb not A#, G harmonic minor -> Eb and F#).
 * Falls back cleanly to sharp/flat names for non-7-note scales or if double accidentals occur.
 */
function spellScaleNames(
  rootPc: number,
  scale: ScaleTypeDef,
  pref: AccidentalPref,
): { names: string[]; effectivePref: 'sharp' | 'flat'; rootName: string } {
  const effectivePref = resolveAccidentalPref(rootPc, scale, pref)

  if (pref === 'auto' && scale.letterSteps && scale.letterSteps.length === scale.intervals.length) {
    // Choose root letter spelling matching effectivePref
    const rootCandidate = effectivePref === 'flat' ? FLAT_NAMES[rootPc] : SHARP_NAMES[rootPc]
    const parsedRoot = parseNoteName(rootCandidate)
    if (parsedRoot) {
      const spelled: string[] = []
      let valid = true
      for (let i = 0; i < scale.intervals.length; i++) {
        const targetPc = (rootPc + scale.intervals[i]) % 12
        const letterIdx = (parsedRoot.letterIndex + scale.letterSteps[i]) % 7
        const basePc = LETTER_BASE_PC[letterIdx]
        let diff = (targetPc - basePc + 12) % 12
        if (diff > 6) diff -= 12
        // Avoid double sharps/flats in display unless strictly unavoidable; fallback to simpler enharmonic
        if (Math.abs(diff) > 1) {
          valid = false
          break
        }
        spelled.push(`${LETTER_NAMES[letterIdx]}${accidentalSuffix(diff)}`)
      }
      if (valid) {
        return { names: spelled, effectivePref, rootName: spelled[0] }
      }
    }
  }

  const names = scale.intervals.map((semi) => {
    const pc = (rootPc + semi) % 12
    return effectivePref === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc]
  })
  return { names, effectivePref, rootName: names[0] }
}

/** Compute solfège label aligned with a spelled note name (fixed-Do). */
function spelledNameToSolfege(name: string): string {
  const parsed = parseNoteName(name)
  if (!parsed) return ''
  const baseSolfege = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'][parsed.letterIndex]
  return `${baseSolfege}${accidentalSuffix(parsed.accidental)}`
}

export interface ScaleNote {
  /** 0-based index within the scale. */
  index: number
  /** Semitone offset from root (0..11). */
  semitone: number
  /** Pitch class (0..11, C=0). */
  pitchClass: number
  /** Note name without octave (e.g. 'C', 'F#', 'Bb'). */
  name: string
  /** Display name with music accidental glyphs (♯, ♭). */
  displayName: string
  /** Scale degree label (e.g. '1', 'b3', '#4', '7'). */
  degree: string
  /** Jianpu degree number label (identical to degree, formatted with glyphs). */
  jianpu: string
  /** Interval label from root (e.g. 'P1', 'M3', 'P5'). */
  intervalLabel: string
  /** Fixed-Do solfège (e.g. 'Do', 'Re', 'Mib', 'Fa#'). */
  fixedSolfege: string
  /** Movable-Do solfège based on degree (e.g. 'Do', 'Me', 'Sol', 'Te'). */
  movableSolfege: string
  /** MIDI note number at the chosen base octave. */
  midi: number
  /** Octave number at the chosen base octave. */
  octave: number
  /** Frequency in Hz at the chosen base octave & A4 reference. */
  frequency: number
}

export interface DiatonicChord {
  degreeIndex: number
  roman: string
  rootName: string
  rootPc: number
  symbol: string
  quality: 'maj' | 'min' | 'dim' | 'aug' | 'other'
  notes: string[]
  midiNotes: number[]
  seventhSymbol: string
  seventhMidiNotes: number[]
}

export interface ScaleResult {
  rootPc: number
  rootName: string
  rootDisplayName: string
  scale: ScaleTypeDef
  accidentalPref: AccidentalPref
  effectivePref: 'sharp' | 'flat'
  baseOctave: number
  a4Hz: number
  notes: ScaleNote[]
  pitchClassSet: number[]
  /** Octave-closing note MIDI (root + 12). */
  octaveClosingMidi: number
  octaveClosingFreq: number
  relative: {
    rootPc: number
    rootName: string
    rootDisplayName: string
    scaleId: ScaleTypeId
    nameZh: string
    nameEn: string
    nameJa: string
  } | null
  diatonicChords: DiatonicChord[]
}

function classifyTriadQuality(i3: number, i5: number): { quality: DiatonicChord['quality']; suffix: string } {
  if (i3 === 4 && i5 === 7) return { quality: 'maj', suffix: '' }
  if (i3 === 3 && i5 === 7) return { quality: 'min', suffix: 'm' }
  if (i3 === 3 && i5 === 6) return { quality: 'dim', suffix: '°' }
  if (i3 === 4 && i5 === 8) return { quality: 'aug', suffix: '+' }
  return { quality: 'other', suffix: '' }
}

function classifySeventhSuffix(i3: number, i5: number, i7: number): string {
  if (i3 === 4 && i5 === 7 && i7 === 11) return 'maj7'
  if (i3 === 4 && i5 === 7 && i7 === 10) return '7'
  if (i3 === 3 && i5 === 7 && i7 === 10) return 'm7'
  if (i3 === 3 && i5 === 7 && i7 === 11) return 'm(maj7)'
  if (i3 === 3 && i5 === 6 && i7 === 10) return 'm7♭5'
  if (i3 === 3 && i5 === 6 && i7 === 9) return '°7'
  if (i3 === 4 && i5 === 8 && i7 === 11) return 'maj7♯5'
  if (i3 === 4 && i5 === 8 && i7 === 10) return '7♯5'
  return ''
}

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
const ROMAN_LOWER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii']

function buildDiatonicChords(notes: ScaleNote[], scale: ScaleTypeDef): DiatonicChord[] {
  if (scale.intervals.length !== 7) return []
  const chords: DiatonicChord[] = []
  const n = notes.length

  for (let i = 0; i < n; i++) {
    const n1 = notes[i]
    const n3 = notes[(i + 2) % n]
    const n5 = notes[(i + 4) % n]
    const n7 = notes[(i + 6) % n]

    const i3 = (n3.pitchClass - n1.pitchClass + 12) % 12
    const i5 = (n5.pitchClass - n1.pitchClass + 12) % 12
    const i7 = (n7.pitchClass - n1.pitchClass + 12) % 12

    const { quality, suffix } = classifyTriadQuality(i3, i5)
    const seventhSuffix = classifySeventhSuffix(i3, i5, i7)

    // Prefix accidental from degree label if any (e.g. 'b3' -> 'b')
    const degPrefixMatch = n1.degree.match(/^([b#]+)/)
    const degPrefix = degPrefixMatch ? formatNoteGlyph(degPrefixMatch[1]) : ''

    let roman = ''
    if (quality === 'maj') roman = `${degPrefix}${ROMAN_UPPER[i]}`
    else if (quality === 'min') roman = `${degPrefix}${ROMAN_LOWER[i]}`
    else if (quality === 'dim') roman = `${degPrefix}${ROMAN_LOWER[i]}°`
    else if (quality === 'aug') roman = `${degPrefix}${ROMAN_UPPER[i]}+`
    else roman = `${degPrefix}${ROMAN_UPPER[i]}`

    const baseMidi = n1.midi
    const midiNotes = [baseMidi, baseMidi + i3, baseMidi + i5]
    const seventhMidiNotes = [baseMidi, baseMidi + i3, baseMidi + i5, baseMidi + i7]

    chords.push({
      degreeIndex: i,
      roman,
      rootName: n1.displayName,
      rootPc: n1.pitchClass,
      symbol: `${n1.displayName}${suffix}`,
      quality,
      notes: [n1.displayName, n3.displayName, n5.displayName],
      midiNotes,
      seventhSymbol: seventhSuffix ? `${n1.displayName}${seventhSuffix}` : `${n1.displayName}${suffix}`,
      seventhMidiNotes,
    })
  }

  return chords
}

export interface BuildScaleOptions {
  accidentalPref?: AccidentalPref
  baseOctave?: number
  a4Hz?: number
}

/**
 * Build full scale data from a root pitch class (0..11) or note name string and a scale ID.
 * Returns null safely on invalid root or unknown scale ID without throwing.
 */
export function buildScale(
  root: number | string,
  scaleId: string,
  options: BuildScaleOptions = {},
): ScaleResult | null {
  let rootPc: number | null = null
  if (typeof root === 'number') {
    rootPc = normalizePitchClass(root)
  } else if (typeof root === 'string') {
    const parsed = parseNoteName(root)
    rootPc = parsed ? parsed.pitchClass : null
  }
  if (rootPc === null) return null

  const scale = getScaleType(scaleId)
  if (!scale) return null

  const accidentalPref: AccidentalPref =
    options.accidentalPref === 'sharp' || options.accidentalPref === 'flat' || options.accidentalPref === 'auto'
      ? options.accidentalPref
      : 'auto'
  const baseOctave = sanitizeBaseOctave(options.baseOctave)
  const a4Hz = sanitizeA4Hz(options.a4Hz)

  const { names, effectivePref, rootName } = spellScaleNames(rootPc, scale, accidentalPref)
  const rootMidi = (baseOctave + 1) * 12 + rootPc

  const notes: ScaleNote[] = scale.intervals.map((semitone, index) => {
    const pc = (rootPc + semitone) % 12
    const name = names[index]
    const degree = scale.degrees[index] ?? String(index + 1)
    const midi = rootMidi + semitone
    const octave = Math.floor(midi / 12) - 1
    const frequency = midiToFreq(midi, a4Hz) ?? DEFAULT_A4_HZ
    return {
      index,
      semitone,
      pitchClass: pc,
      name,
      displayName: formatNoteGlyph(name),
      degree,
      jianpu: formatNoteGlyph(degree),
      intervalLabel: scale.intervalLabels[index] ?? SEMITONE_INTERVAL_LABEL[semitone % 12],
      fixedSolfege: spelledNameToSolfege(name) || pitchClassToSolfege(pc, effectivePref),
      movableSolfege: MOVABLE_SOLFEGE_BY_DEGREE[degree] ?? degree,
      midi,
      octave,
      frequency,
    }
  })

  let relative: ScaleResult['relative'] = null
  if (scale.relativeScale) {
    const relDef = getScaleType(scale.relativeScale.id)
    if (relDef) {
      const relRootPc = (rootPc + scale.relativeScale.rootOffset) % 12
      const relSpell = spellScaleNames(relRootPc, relDef, accidentalPref)
      relative = {
        rootPc: relRootPc,
        rootName: relSpell.rootName,
        rootDisplayName: formatNoteGlyph(relSpell.rootName),
        scaleId: relDef.id,
        nameZh: relDef.nameZh,
        nameEn: relDef.nameEn,
        nameJa: relDef.nameJa,
      }
    }
  }

  const octaveClosingMidi = rootMidi + 12
  const octaveClosingFreq = midiToFreq(octaveClosingMidi, a4Hz) ?? DEFAULT_A4_HZ

  return {
    rootPc,
    rootName,
    rootDisplayName: formatNoteGlyph(rootName),
    scale,
    accidentalPref,
    effectivePref,
    baseOctave,
    a4Hz,
    notes,
    pitchClassSet: notes.map((n) => n.pitchClass),
    octaveClosingMidi,
    octaveClosingFreq,
    relative,
    diatonicChords: buildDiatonicChords(notes, scale),
  }
}

export interface PianoKey {
  midi: number
  pitchClass: number
  octave: number
  noteName: string
  displayName: string
  isBlack: boolean
  /** Left position index among white keys (0-based; black keys sit between whiteIndex and whiteIndex+1). */
  whiteIndex: number
  isInScale: boolean
  isRoot: boolean
  degree: string | null
  intervalLabel: string | null
  fixedSolfege: string | null
  movableSolfege: string | null
  frequency: number
}

/**
 * Build an ordered piano key layout spanning `whiteCount` white keys starting from `startMidi` (default C3 = 48).
 * Safely handles invalid inputs by returning an empty array or clamped parameters.
 */
export function buildPianoKeys(
  scaleResult: ScaleResult | null,
  startMidi: number = 48,
  whiteCount: number = DEFAULT_PIANO_WHITE_COUNT,
): PianoKey[] {
  if (!Number.isFinite(startMidi) || !Number.isInteger(startMidi)) return []
  if (!Number.isFinite(whiteCount) || !Number.isInteger(whiteCount) || whiteCount <= 0) return []

  const clampedStart = Math.max(24, Math.min(96, startMidi))
  const clampedWhites = Math.max(7, Math.min(36, whiteCount))
  const noteByPc = new Map<number, ScaleNote>()
  const effectivePref: 'sharp' | 'flat' = scaleResult ? scaleResult.effectivePref : 'sharp'
  const a4Hz = scaleResult ? scaleResult.a4Hz : DEFAULT_A4_HZ

  if (scaleResult) {
    for (const n of scaleResult.notes) {
      noteByPc.set(n.pitchClass, n)
    }
  }

  const keys: PianoKey[] = []
  let midi = clampedStart
  let whiteIdx = 0

  while (whiteIdx < clampedWhites && midi <= 108) {
    const pc = ((midi % 12) + 12) % 12
    const isBlack = BLACK_KEY_PCS.has(pc)
    const matched = noteByPc.get(pc) ?? null
    const octave = Math.floor(midi / 12) - 1
    const baseName = matched ? matched.name : pitchClassToName(pc, effectivePref)
    keys.push({
      midi,
      pitchClass: pc,
      octave,
      noteName: `${baseName}${octave}`,
      displayName: formatNoteGlyph(baseName),
      isBlack,
      whiteIndex: isBlack ? whiteIdx - 1 : whiteIdx,
      isInScale: matched !== null,
      isRoot: scaleResult !== null && pc === scaleResult.rootPc,
      degree: matched ? matched.degree : null,
      intervalLabel: matched ? matched.intervalLabel : null,
      fixedSolfege: matched ? matched.fixedSolfege : null,
      movableSolfege: matched ? matched.movableSolfege : null,
      frequency: midiToFreq(midi, a4Hz) ?? DEFAULT_A4_HZ,
    })
    if (!isBlack) whiteIdx += 1
    midi += 1
  }

  return keys
}

export interface FretboardPosition {
  /** 0 = lowest pitch string (6th string), 5 = highest pitch string (1st string). */
  stringIndex: number
  /** Musical string number (6 = low E, 1 = high E). */
  stringNumber: number
  fret: number
  midi: number
  pitchClass: number
  noteName: string
  displayName: string
  isInScale: boolean
  isRoot: boolean
  degree: string | null
  intervalLabel: string | null
  fixedSolfege: string | null
  movableSolfege: string | null
  frequency: number
}

export interface GuitarFretboard {
  tuning: GuitarTuningDef
  fretCount: number
  /** Rows ordered high-string (index 0 in display = 1st string) down to low-string (6th string). */
  rows: FretboardPosition[][]
}

/**
 * Generate guitar fretboard positions for the given scale, tuning, and fret count.
 * Rows are ordered visually like standard tab/fretboard diagrams: high E on top, low E on bottom.
 */
export function buildGuitarFretboard(
  scaleResult: ScaleResult | null,
  tuningId: GuitarTuningId | string = 'standard',
  fretCount: number = DEFAULT_FRETS,
): GuitarFretboard {
  const tuning = getGuitarTuning(tuningId) ?? GUITAR_TUNINGS[0]
  const safeFrets = sanitizeFrets(fretCount)
  const noteByPc = new Map<number, ScaleNote>()
  const effectivePref: 'sharp' | 'flat' = scaleResult ? scaleResult.effectivePref : 'sharp'
  const a4Hz = scaleResult ? scaleResult.a4Hz : DEFAULT_A4_HZ

  if (scaleResult) {
    for (const n of scaleResult.notes) {
      noteByPc.set(n.pitchClass, n)
    }
  }

  const rows: FretboardPosition[][] = []
  // Display top-to-bottom: high string (last index in tuning.midi) down to low string (0)
  for (let s = tuning.midi.length - 1; s >= 0; s--) {
    const openMidi = tuning.midi[s]
    const stringNumber = tuning.midi.length - s
    const row: FretboardPosition[] = []
    for (let fret = 0; fret <= safeFrets; fret++) {
      const midi = openMidi + fret
      const pc = ((midi % 12) + 12) % 12
      const matched = noteByPc.get(pc) ?? null
      const octave = Math.floor(midi / 12) - 1
      const baseName = matched ? matched.name : pitchClassToName(pc, effectivePref)
      row.push({
        stringIndex: s,
        stringNumber,
        fret,
        midi,
        pitchClass: pc,
        noteName: `${baseName}${octave}`,
        displayName: formatNoteGlyph(baseName),
        isInScale: matched !== null,
        isRoot: scaleResult !== null && pc === scaleResult.rootPc,
        degree: matched ? matched.degree : null,
        intervalLabel: matched ? matched.intervalLabel : null,
        fixedSolfege: matched ? matched.fixedSolfege : null,
        movableSolfege: matched ? matched.movableSolfege : null,
        frequency: midiToFreq(midi, a4Hz) ?? DEFAULT_A4_HZ,
      })
    }
    rows.push(row)
  }

  return { tuning, fretCount: safeFrets, rows }
}

export interface ReverseScaleMatch {
  rootPc: number
  rootName: string
  rootDisplayName: string
  scale: ScaleTypeDef
  matchType: 'exact' | 'contains'
  extraNotesCount: number
  notes: string[]
  displayNotes: string[]
  isRootMatched: boolean
}

export interface ReverseLookupOptions {
  exactOnly?: boolean
  rootFilter?: number | null
  accidentalPref?: AccidentalPref
  includeChromatic?: boolean
}

/**
 * Reverse lookup scales containing the provided pitch classes.
 * Accepts numbers (0..11) or note name strings. Does not mutate the input array.
 * Returns empty array if fewer than 2 valid distinct pitch classes are given.
 */
export function reverseLookupScales(
  selectedNotes: readonly (number | string)[],
  options: ReverseLookupOptions = {},
): ReverseScaleMatch[] {
  if (!Array.isArray(selectedNotes)) return []

  const selectedSet = new Set<number>()
  let firstValidPc: number | null = null
  for (const item of selectedNotes) {
    let pc: number | null = null
    if (typeof item === 'number') {
      pc = normalizePitchClass(item)
    } else if (typeof item === 'string') {
      const parsed = parseNoteName(item)
      pc = parsed ? parsed.pitchClass : null
    }
    if (pc !== null) {
      if (firstValidPc === null) firstValidPc = pc
      selectedSet.add(pc)
    }
  }

  if (selectedSet.size < 2) return []

  const exactOnly = Boolean(options.exactOnly)
  const includeChromatic = Boolean(options.includeChromatic)
  const rootFilterRaw = options.rootFilter
  const rootFilter =
    typeof rootFilterRaw === 'number' ? normalizePitchClass(rootFilterRaw) : null
  const accidentalPref: AccidentalPref =
    options.accidentalPref === 'sharp' || options.accidentalPref === 'flat' || options.accidentalPref === 'auto'
      ? options.accidentalPref
      : 'auto'

  const matches: ReverseScaleMatch[] = []

  for (let rootPc = 0; rootPc < 12; rootPc++) {
    if (rootFilter !== null && rootPc !== rootFilter) continue

    for (const scale of SCALE_TYPES) {
      if (scale.id === 'chromatic' && !includeChromatic) continue
      if (exactOnly && scale.intervals.length !== selectedSet.size) continue
      if (scale.intervals.length < selectedSet.size) continue

      const scalePcSet = new Set<number>(scale.intervals.map((i) => (rootPc + i) % 12))
      let containsAll = true
      for (const pc of selectedSet) {
        if (!scalePcSet.has(pc)) {
          containsAll = false
          break
        }
      }
      if (!containsAll) continue

      const extraNotesCount = scale.intervals.length - selectedSet.size
      const matchType: 'exact' | 'contains' = extraNotesCount === 0 ? 'exact' : 'contains'
      const { names, rootName } = spellScaleNames(rootPc, scale, accidentalPref)

      matches.push({
        rootPc,
        rootName,
        rootDisplayName: formatNoteGlyph(rootName),
        scale,
        matchType,
        extraNotesCount,
        notes: names,
        displayNotes: names.map(formatNoteGlyph),
        isRootMatched: firstValidPc !== null && rootPc === firstValidPc,
      })
    }
  }

  matches.sort((a, b) => {
    // 1. Exact matches first
    if (a.matchType !== b.matchType) return a.matchType === 'exact' ? -1 : 1
    // 2. Fewer extra notes first
    if (a.extraNotesCount !== b.extraNotesCount) return a.extraNotesCount - b.extraNotesCount
    // 3. Common scales first
    if (a.scale.rank !== b.scale.rank) return a.scale.rank - b.scale.rank
    // 4. Matching first selected note as root
    if (a.isRootMatched !== b.isRootMatched) return a.isRootMatched ? -1 : 1
    // 5. Ascending root pitch class
    return a.rootPc - b.rootPc
  })

  return matches
}

export interface AuditionEvent {
  midi: number
  frequency: number
  pitchClass: number
  displayName: string
  startSec: number
  durationSec: number
}

/**
 * Build a timed playback schedule for auditioning a scale.
 * Modes: ascending (includes closing octave), descending, updown, or unison.
 */
export function buildScaleAuditionSchedule(
  scaleResult: ScaleResult | null,
  mode: AuditionMode = 'ascending',
  stepSec: number = 0.28,
): AuditionEvent[] {
  if (!scaleResult || scaleResult.notes.length === 0) return []
  const safeStep = Number.isFinite(stepSec) && stepSec > 0.05 && stepSec <= 2 ? stepSec : 0.28

  const ascNotes = [
    ...scaleResult.notes.map((n) => ({
      midi: n.midi,
      frequency: n.frequency,
      pitchClass: n.pitchClass,
      displayName: n.displayName,
    })),
    {
      midi: scaleResult.octaveClosingMidi,
      frequency: scaleResult.octaveClosingFreq,
      pitchClass: scaleResult.rootPc,
      displayName: scaleResult.rootDisplayName,
    },
  ]

  if (mode === 'unison') {
    // Avoid extreme crowding on chromatic scale
    const maxUnison = Math.min(scaleResult.notes.length, 8)
    return scaleResult.notes.slice(0, maxUnison).map((n) => ({
      midi: n.midi,
      frequency: n.frequency,
      pitchClass: n.pitchClass,
      displayName: n.displayName,
      startSec: 0,
      durationSec: 1.4,
    }))
  }

  let sequence = ascNotes
  if (mode === 'descending') {
    sequence = [...ascNotes].reverse()
  } else if (mode === 'updown') {
    sequence = [...ascNotes, ...ascNotes.slice(0, -1).reverse()]
  }

  return sequence.map((item, idx) => ({
    ...item,
    startSec: Number((idx * safeStep).toFixed(4)),
    durationSec: Number((safeStep * (idx === sequence.length - 1 ? 1.8 : 1.15)).toFixed(4)),
  }))
}
