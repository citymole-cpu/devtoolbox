// Pure frontend core logic for Chord Progression Generator.
// Zero external dependencies, zero network requests, zero persistence.

export type KeyMode = 'major' | 'minor'
export type AccidentalMode = 'auto' | 'sharp' | 'flat'
export type ChordComplexity = 'template' | 'triad' | 'seventh'
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant'
export type VoicingMode = 'close' | 'smooth'
export type PlayStyle = 'block' | 'arpeggio'
export type SynthTone = 'piano' | 'pluck' | 'pad'
export type ProgressionStyle =
  | 'pop'
  | 'ballad'
  | 'jazz'
  | 'rock'
  | 'blues'
  | 'rnb'
  | 'classical'

export type ChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | '5'
  | 'maj7'
  | 'min7'
  | 'dom7'
  | 'm7b5'
  | 'dim7'
  | 'minMaj7'
  | 'aug7'
  | 'maj6'
  | 'min6'
  | 'add9'
  | 'maj9'
  | 'min9'
  | 'dom9'

export const A4_MIDI = 69
export const DEFAULT_A4_HZ = 440
export const DEFAULT_BASE_OCTAVE = 3
export const MIN_BPM = 50
export const MAX_BPM = 180
export const DEFAULT_BPM = 100

export const LETTERS: readonly string[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
export const LETTER_BASE_PC: readonly number[] = [0, 2, 4, 5, 7, 9, 11]

export const SHARP_NAMES: readonly string[] = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
]

export const FLAT_NAMES: readonly string[] = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
]

export interface KeyOption {
  readonly id: string // Canonical ASCII root, e.g. 'C', 'F#', 'Bb'
  readonly pitchClass: number
  readonly majorPrefersFlat: boolean
  readonly minorPrefersFlat: boolean
}

export const KEY_OPTIONS: readonly KeyOption[] = [
  { id: 'C', pitchClass: 0, majorPrefersFlat: false, minorPrefersFlat: true },
  { id: 'Db', pitchClass: 1, majorPrefersFlat: true, minorPrefersFlat: false },
  { id: 'C#', pitchClass: 1, majorPrefersFlat: false, minorPrefersFlat: false },
  { id: 'D', pitchClass: 2, majorPrefersFlat: false, minorPrefersFlat: true },
  { id: 'Eb', pitchClass: 3, majorPrefersFlat: true, minorPrefersFlat: true },
  { id: 'E', pitchClass: 4, majorPrefersFlat: false, minorPrefersFlat: false },
  { id: 'F', pitchClass: 5, majorPrefersFlat: true, minorPrefersFlat: true },
  { id: 'F#', pitchClass: 6, majorPrefersFlat: false, minorPrefersFlat: false },
  { id: 'Gb', pitchClass: 6, majorPrefersFlat: true, minorPrefersFlat: true },
  { id: 'G', pitchClass: 7, majorPrefersFlat: false, minorPrefersFlat: true },
  { id: 'Ab', pitchClass: 8, majorPrefersFlat: true, minorPrefersFlat: true },
  { id: 'A', pitchClass: 9, majorPrefersFlat: false, minorPrefersFlat: false },
  { id: 'Bb', pitchClass: 10, majorPrefersFlat: true, minorPrefersFlat: true },
  { id: 'B', pitchClass: 11, majorPrefersFlat: false, minorPrefersFlat: false },
]

// 12 chromatic root choices for compact UI grid (standard enharmonic picks)
export const CHROMATIC_KEY_CHOICES: readonly string[] = [
  'C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B',
]

export const MAJOR_SCALE_INTERVALS: readonly number[] = [0, 2, 4, 5, 7, 9, 11]
export const NATURAL_MINOR_SCALE_INTERVALS: readonly number[] = [0, 2, 3, 5, 7, 8, 10]

const MAJOR_DIATONIC_TRIADS: readonly ChordQuality[] = [
  'maj', 'min', 'min', 'maj', 'maj', 'min', 'dim',
]
const MAJOR_DIATONIC_SEVENTHS: readonly ChordQuality[] = [
  'maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'm7b5',
]

const MINOR_DIATONIC_TRIADS: readonly ChordQuality[] = [
  'min', 'dim', 'maj', 'min', 'min', 'maj', 'maj',
]
const MINOR_DIATONIC_SEVENTHS: readonly ChordQuality[] = [
  'min7', 'm7b5', 'maj7', 'min7', 'min7', 'maj7', 'dom7',
]

const MAJOR_FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic', 'subdominant', 'tonic', 'subdominant', 'dominant', 'tonic', 'dominant',
]
const MINOR_FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic', 'subdominant', 'tonic', 'subdominant', 'dominant', 'subdominant', 'dominant',
]

const ROMAN_BASE: readonly string[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

const QUALITY_INTERVALS: Record<ChordQuality, readonly number[]> = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  '5': [0, 7],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  minMaj7: [0, 3, 7, 11],
  aug7: [0, 4, 8, 10],
  maj6: [0, 4, 7, 9],
  min6: [0, 3, 7, 9],
  add9: [0, 4, 7, 14],
  maj9: [0, 4, 7, 11, 14],
  min9: [0, 3, 7, 10, 14],
  dom9: [0, 4, 7, 10, 14],
}

const QUALITY_SYMBOL: Record<ChordQuality, string> = {
  maj: '',
  min: 'm',
  dim: 'dim',
  aug: 'aug',
  sus2: 'sus2',
  sus4: 'sus4',
  '5': '5',
  maj7: 'maj7',
  min7: 'm7',
  dom7: '7',
  m7b5: 'm7b5',
  dim7: 'dim7',
  minMaj7: 'mMaj7',
  aug7: 'aug7',
  maj6: '6',
  min6: 'm6',
  add9: 'add9',
  maj9: 'maj9',
  min9: 'm9',
  dom9: '9',
}

const FLAT_MAJOR_ROOTS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'])
const FLAT_MINOR_ROOTS = new Set(['D', 'G', 'C', 'F', 'Bb', 'Eb', 'Ab'])

export interface ProgressionTemplate {
  readonly id: string
  readonly style: ProgressionStyle
  readonly mode: KeyMode
  readonly tokens: readonly string[]
  readonly labelZh: string
  readonly labelEn: string
  readonly labelJa: string
  readonly descZh: string
  readonly descEn: string
  readonly descJa: string
}

export const PROGRESSION_STYLES: readonly ProgressionStyle[] = [
  'pop',
  'ballad',
  'jazz',
  'rock',
  'blues',
  'rnb',
  'classical',
]

export const PROGRESSION_TEMPLATES: readonly ProgressionTemplate[] = [
  // Pop
  {
    id: 'axis-pop',
    style: 'pop',
    mode: 'major',
    tokens: ['I', 'V', 'vi', 'IV'],
    labelZh: '万能流行进行（1-5-6-4）',
    labelEn: 'Four-Chord Pop (I–V–vi–IV)',
    labelJa: '王道ポップス（I–V–vi–IV）',
    descZh: '现代流行最经典的四和弦循环，明亮耐听、易于上手。',
    descEn: 'The most versatile four-chord loop in modern pop music.',
    descJa: '現代ポップスで最も汎用性の高い明るい4コード循環。',
  },
  {
    id: 'sensitive-pop',
    style: 'pop',
    mode: 'major',
    tokens: ['vi', 'IV', 'I', 'V'],
    labelZh: '抒情循环（6-4-1-5）',
    labelEn: 'Minor-Start Pop (vi–IV–I–V)',
    labelJa: '切ない定番（vi–IV–I–V）',
    descZh: '从六级小和弦切入，兼具情感张力与明朗收束。',
    descEn: 'Starts on the relative minor for emotional pull with a bright lift.',
    descJa: '平行短調から始まる感情的で推進力のある循環進行。',
  },
  {
    id: 'fifties-doowop',
    style: 'pop',
    mode: 'major',
    tokens: ['I', 'vi', 'IV', 'V'],
    labelZh: '经典复古（1-6-4-5）',
    labelEn: 'Classic 1–6–4–5 Loop',
    labelJa: 'クラシック循環（I–vi–IV–V）',
    descZh: '复古轻快、段落感鲜明的经典四和弦骨架。',
    descEn: 'Upbeat vintage turnaround suited for catchy melodies.',
    descJa: '明るく親しみやすいメロディに合う定番ターンアラウンド。',
  },
  {
    id: 'royal-road',
    style: 'pop',
    mode: 'major',
    tokens: ['IV', 'V', 'iii', 'vi'],
    labelZh: '王道进行（4-5-3-6）',
    labelEn: 'Royal Road (IV–V–iii–vi)',
    labelJa: '王道進行（IV–V–iii–vi）',
    descZh: '华语与东亚流行乐高频副歌进行，推进感极强。',
    descEn: 'Beloved chorus progression with soaring forward motion.',
    descJa: 'J-POP やアジア圏のサビで多用される高揚感ある進行。',
  },
  {
    id: 'uplifting-pop',
    style: 'pop',
    mode: 'major',
    tokens: ['I', 'IV', 'vi', 'V'],
    labelZh: '阳光推进（1-4-6-5）',
    labelEn: 'Uplifting Pop (I–IV–vi–V)',
    labelJa: '爽やかポップス（I–IV–vi–V）',
    descZh: '轻快开阔，适合主歌到副歌的衔接。',
    descEn: 'Open and energetic progression for verses and choruses.',
    descJa: '開放感があり、Aメロからサビへの展開に最適。',
  },
  {
    id: 'minor-anthem',
    style: 'pop',
    mode: 'minor',
    tokens: ['i', 'VI', 'III', 'VII'],
    labelZh: '小调流行（i-VI-III-VII）',
    labelEn: 'Minor Pop Loop (i–VI–III–VII)',
    labelJa: 'マイナー定番（i–VI–III–VII）',
    descZh: '大气开阔的小调循环，常用于流行与电子编曲。',
    descEn: 'Sweeping natural minor loop common in pop and electronic tracks.',
    descJa: 'スケール感のある自然短調ループ。ポップスや電子音楽に好相性。',
  },
  // Ballad
  {
    id: 'canon',
    style: 'ballad',
    mode: 'major',
    tokens: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'],
    labelZh: '卡农进行（8小节）',
    labelEn: 'Canon Progression (8 Bars)',
    labelJa: 'カノン進行（8小節）',
    descZh: '低音阶梯下行的公版经典进行，适合抒情与叙事段落。',
    descEn: 'Timeless stepwise bass progression ideal for ballads and melodies.',
    descJa: '順次下降するベースラインが美しい、抒情曲向けの古典進行。',
  },
  {
    id: 'tender-ballad',
    style: 'ballad',
    mode: 'major',
    tokens: ['I', 'iii', 'IV', 'V'],
    labelZh: '温柔叙事（1-3-4-5）',
    labelEn: 'Warm Ballad (I–iii–IV–V)',
    labelJa: '温かいバラード（I–iii–IV–V）',
    descZh: '过渡柔和自然，适合安静的木吉他或钢琴伴奏。',
    descEn: 'Gentle step from tonic to mediant, fitting acoustic or piano backing.',
    descJa: '穏やかな響きでピアノやアコギ伴奏にぴったりの進行。',
  },
  {
    id: 'sad-ballad',
    style: 'ballad',
    mode: 'major',
    tokens: ['vi', 'V', 'IV', 'V'],
    labelZh: '伤感下行（6-5-4-5）',
    labelEn: 'Descending Ballad (vi–V–IV–V)',
    labelJa: '切ない下降（vi–V–IV–V）',
    descZh: '低音连贯回落并悬停在属和弦，留白感强。',
    descEn: 'Melancholic descent resolving back to the dominant lift.',
    descJa: '切なく下降し属和音で余韻を残す進行。',
  },
  {
    id: 'andalusian',
    style: 'ballad',
    mode: 'minor',
    tokens: ['i', 'VII', 'VI', 'V'],
    labelZh: '安达卢西亚下行（i-VII-VI-V）',
    labelEn: 'Andalusian Cadence (i–VII–VI–V)',
    labelJa: 'アンダルシア終止（i–VII–VI–V）',
    descZh: '经典的四级下行小调终止式，带有戏剧张力。',
    descEn: 'Classic four-chord minor descent with dramatic tension.',
    descJa: '劇的な緊張感を持つ伝統的な短調下降カデンツ。',
  },
  // Jazz
  {
    id: 'jazz-251',
    style: 'jazz',
    mode: 'major',
    tokens: ['ii7', 'V7', 'Imaj7'],
    labelZh: '爵士二五一（ii7-V7-Imaj7）',
    labelEn: 'Jazz ii–V–I (ii7–V7–Imaj7)',
    labelJa: 'ツーファイブワン（ii7–V7–Imaj7）',
    descZh: '爵士乐最核心的解决进行，流畅的五度下行动力。',
    descEn: 'The cornerstone cadence of jazz harmony with smooth circle-of-fifths pull.',
    descJa: 'ジャズ和声の中核をなす滑らかな五度下降カデンツ。',
  },
  {
    id: 'jazz-turnaround',
    style: 'jazz',
    mode: 'major',
    tokens: ['ii7', 'V7', 'Imaj7', 'vi7'],
    labelZh: '爵士二五一六',
    labelEn: 'Jazz Turnaround (ii7–V7–Imaj7–vi7)',
    labelJa: 'ジャズ循環（ii7–V7–Imaj7–vi7）',
    descZh: '在二五一后接六级小七，无缝回到循环起点。',
    descEn: 'Adds vi7 after the ii–V–I to loop effortlessly back to the top.',
    descJa: 'ii–V–I の後に vi7 を置き、自然に先頭へ戻る循環。',
  },
  {
    id: 'jazz-1625',
    style: 'jazz',
    mode: 'major',
    tokens: ['Imaj7', 'vi7', 'ii7', 'V7'],
    labelZh: '爵士一六二五',
    labelEn: 'Standard 1–6–2–5 (Imaj7–vi7–ii7–V7)',
    labelJa: '逆循環（Imaj7–vi7–ii7–V7）',
    descZh: '经典爵士标准曲的循环骨架，松弛而优雅。',
    descEn: 'Timeless swing turnaround anchoring countless jazz standards.',
    descJa: 'スタンダード曲の定番である軽快なターンアラウンド。',
  },
  {
    id: 'minor-251',
    style: 'jazz',
    mode: 'minor',
    tokens: ['iiø7', 'V7', 'i7'],
    labelZh: '小调二五一（iiø7-V7-i7）',
    labelEn: 'Minor ii–V–i (iiø7–V7–i7)',
    labelJa: 'マイナー ii–V–i（iiø7–V7–i7）',
    descZh: '半减七过渡到属七解决至小七，深邃迷人。',
    descEn: 'Half-diminished tension resolving through V7 into a rich minor tonic.',
    descJa: 'ハーフディミニッシュから V7 を経て小七へ解決する進行。',
  },
  // Rock
  {
    id: 'classic-rock',
    style: 'rock',
    mode: 'major',
    tokens: ['I', 'IV', 'V', 'I'],
    labelZh: '经典三和弦（1-4-5-1）',
    labelEn: 'Classic I–IV–V–I',
    labelJa: 'クラシック I–IV–V–I',
    descZh: '主、下属、属三正三和弦的直白力量。',
    descEn: 'Direct, punchy foundation built on the three primary triads.',
    descJa: 'トニック・サブドミナント・ドミナントの力強い基本進行。',
  },
  {
    id: 'mixolydian-rock',
    style: 'rock',
    mode: 'major',
    tokens: ['I', 'bVII', 'IV', 'I'],
    labelZh: '混合利底亚摇滚（I-bVII-IV-I）',
    labelEn: 'Mixolydian Rock (I–bVII–IV–I)',
    labelJa: 'ミクソリディアン（I–bVII–IV–I）',
    descZh: '借用降七级大和弦，营造粗糙自由的摇滚气质。',
    descEn: 'Borrowed bVII adds grit and anthem-like energy to guitar riffs.',
    descJa: '借用和音 bVII による豪快でロックらしい推進力。',
  },
  {
    id: 'alt-rock',
    style: 'rock',
    mode: 'major',
    tokens: ['I', 'V', 'bVII', 'IV'],
    labelZh: '驱动感摇滚（I-V-bVII-IV）',
    labelEn: 'Driving Rock (I–V–bVII–IV)',
    labelJa: 'ドライビングロック（I–V–bVII–IV）',
    descZh: '属和弦转借用降七级，节奏感和律动感突出。',
    descEn: 'Energetic shift from V to bVII for driving band arrangements.',
    descJa: 'V から bVII への転換が疾走感を生む進行。',
  },
  // Blues
  {
    id: 'blues-12bar',
    style: 'blues',
    mode: 'major',
    tokens: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
    labelZh: '12小节标准布鲁斯',
    labelEn: '12-Bar Blues',
    labelJa: '12小節ブルース',
    descZh: '全部采用属七和弦的经典 12 小节即兴结构。',
    descEn: 'Traditional 12-bar dominant seventh framework for jamming and soloing.',
    descJa: 'ドミナント7th を基調とした伝統的な12小節形式。',
  },
  {
    id: 'minor-blues-loop',
    style: 'blues',
    mode: 'minor',
    tokens: ['i7', 'iv7', 'i7', 'V7'],
    labelZh: '小调布鲁斯循环（i7-iv7-i7-V7）',
    labelEn: 'Minor Blues Loop (i7–iv7–i7–V7)',
    labelJa: 'マイナーブルース循環',
    descZh: '紧凑的四小节小调属七收束循环。',
    descEn: 'Compact four-bar minor blues groove ending on a tense V7.',
    descJa: '緊張感のある V7 で折り返す4小節のマイナーブルース。',
  },
  // R&B / Lo-Fi
  {
    id: 'lofi-chill',
    style: 'rnb',
    mode: 'major',
    tokens: ['IVmaj7', 'iii7', 'ii7', 'Imaj7'],
    labelZh: '松弛下行（IVmaj7-iii7-ii7-Imaj7）',
    labelEn: 'Chill Descending (IVmaj7–iii7–ii7–Imaj7)',
    labelJa: 'チル下降（IVmaj7–iii7–ii7–Imaj7）',
    descZh: '连续七和弦级进下行，适合氛围感与松弛节拍。',
    descEn: 'Smooth stepwise descent in seventh chords with relaxed warmth.',
    descJa: '滑らかに順次下降するセブンスコードの心地よい進行。',
  },
  {
    id: 'warm-extended',
    style: 'rnb',
    mode: 'major',
    tokens: ['ii9', 'V9', 'Imaj9', 'vi7'],
    labelZh: '温暖九和弦（ii9-V9-Imaj9-vi7）',
    labelEn: 'Warm Extended (ii9–V9–Imaj9–vi7)',
    labelJa: 'ウォーム・ナインス（ii9–V9–Imaj9–vi7）',
    descZh: '叠加九音色彩，柔和饱满、充满都市夜晚质感。',
    descEn: 'Rich ninth voicings creating silky, late-night harmonic color.',
    descJa: '9th の豊かな色彩が加わった滑らかで落ち着いた進行。',
  },
  // Classical
  {
    id: 'plagal-cadence',
    style: 'classical',
    mode: 'major',
    tokens: ['I', 'IV', 'I'],
    labelZh: '变格终止（I-IV-I）',
    labelEn: 'Plagal Cadence (I–IV–I)',
    labelJa: '変格終止（I–IV–I）',
    descZh: '庄重平和的下属到主解决，常见于古典与合唱收尾。',
    descEn: 'Calm, solemn resolution from subdominant back to tonic.',
    descJa: 'サブドミナントからトニックへ穏やかに収まる終止形。',
  },
  {
    id: 'harmonic-minor',
    style: 'classical',
    mode: 'minor',
    tokens: ['i', 'iv', 'V7', 'i'],
    labelZh: '和声小调终止（i-iv-V7-i）',
    labelEn: 'Harmonic Minor (i–iv–V7–i)',
    labelJa: '和声短音階終止（i–iv–V7–i）',
    descZh: '升高七音构成强力属七和弦，解决感鲜明。',
    descEn: 'Raised leading tone in V7 gives strong classical resolution to i.',
    descJa: '導音を含む V7 から i へ力強く解決する古典的進行。',
  },
  {
    id: 'circle-seq',
    style: 'classical',
    mode: 'major',
    tokens: ['vi7', 'ii7', 'V7', 'Imaj7'],
    labelZh: '五度下行序列（vi7-ii7-V7-Imaj7）',
    labelEn: 'Circle Sequence (vi7–ii7–V7–Imaj7)',
    labelJa: '五度圏シーケンス（vi7–ii7–V7–Imaj7）',
    descZh: '根音严格按纯五度下行推进，和声逻辑极强。',
    descEn: 'Root motion strictly descending in fifths for strong momentum.',
    descJa: 'ルートが完全五度ずつ下降する論理的で美しい進行。',
  },
]

export interface ParsedRoman {
  readonly raw: string
  readonly normalized: string
  readonly accidental: -1 | 0 | 1 // b, none, #
  readonly degree: number // 1..7
  readonly isLower: boolean
  readonly quality: ChordQuality
  readonly explicitQuality: boolean
}

export interface ParsedChord {
  readonly raw: string
  readonly root: string // ASCII e.g. 'Bb', 'F#'
  readonly rootPitchClass: number
  readonly quality: ChordQuality
  readonly bassNote: string | null
  readonly bassPitchClass: number | null
}

export interface ScaleDegreeInfo {
  readonly degree: number // 1..7
  readonly noteName: string
  readonly displayName: string
  readonly pitchClass: number
  readonly romanTriad: string
  readonly romanSeventh: string
  readonly triadQuality: ChordQuality
  readonly seventhQuality: ChordQuality
  readonly harmonicFunction: HarmonicFunction
}

export interface ResolvedChord {
  readonly index: number
  readonly roman: string
  readonly displayRoman: string
  readonly symbol: string
  readonly displaySymbol: string
  readonly root: string
  readonly displayRoot: string
  readonly rootPitchClass: number
  readonly degree: number // 1..7
  readonly quality: ChordQuality
  readonly harmonicFunction: HarmonicFunction
  readonly notes: readonly string[]
  readonly displayNotes: readonly string[]
  readonly pitchClasses: readonly number[]
  readonly midiNotes: readonly number[]
}

export interface ResolveOptions {
  readonly accidentalMode?: AccidentalMode
  readonly complexity?: ChordComplexity
  readonly baseOctave?: number
  readonly voicing?: VoicingMode
}

export function normalizeUnicodeMusic(input: string): string {
  return input
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/[–—−]/g, '-')
    .replace(/ø/g, 'm7b5')
    .replace(/°/g, 'dim')
    .replace(/Δ/g, 'maj')
}

export function toDisplayAccidentals(text: string): string {
  // Replace accidental '#' and 'b' only when following a note letter or Roman numeral/chord quality context.
  return text
    .replace(/([A-G])#/g, '$1♯')
    .replace(/([A-G])b/g, '$1♭')
    .replace(/(^|[\s\-|/])#(?=[ivIV])/g, '$1♯')
    .replace(/(^|[\s\-|/])b(?=[ivIV])/g, '$1♭')
    .replace(/m7b5/g, 'm7♭5')
}

export function mod12(n: number): number {
  return ((n % 12) + 12) % 12
}

export function parseKeyRoot(raw: unknown): { name: string; pitchClass: number } | null {
  if (typeof raw !== 'string') return null
  const normalized = normalizeUnicodeMusic(raw)
  const m = /^([A-Ga-g])([#b]?)$/.exec(normalized)
  if (!m) return null
  const letter = m[1].toUpperCase()
  const acc = m[2]
  const letterIdx = LETTERS.indexOf(letter)
  if (letterIdx < 0) return null
  const pc = mod12(LETTER_BASE_PC[letterIdx] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0))
  return { name: `${letter}${acc}`, pitchClass: pc }
}

export function isValidMode(mode: unknown): mode is KeyMode {
  return mode === 'major' || mode === 'minor'
}

export function keyPrefersFlat(keyRoot: string, mode: KeyMode): boolean {
  const parsed = parseKeyRoot(keyRoot)
  if (!parsed) return false
  if (mode === 'major') return FLAT_MAJOR_ROOTS.has(parsed.name)
  return FLAT_MINOR_ROOTS.has(parsed.name)
}

export function spellPitchClass(
  pitchClass: number,
  prefersFlat: boolean,
  accidentalMode: AccidentalMode = 'auto'
): string {
  const pc = mod12(pitchClass)
  if (accidentalMode === 'sharp') return SHARP_NAMES[pc]
  if (accidentalMode === 'flat') return FLAT_NAMES[pc]
  return prefersFlat ? FLAT_NAMES[pc] : SHARP_NAMES[pc]
}

function spellByLetterAndTargetPc(letter: string, targetPc: number): string {
  const idx = LETTERS.indexOf(letter)
  const base = LETTER_BASE_PC[idx]
  let diff = mod12(targetPc - base)
  if (diff > 6) diff -= 12
  if (diff === 0) return letter
  if (diff === 1) return `${letter}#`
  if (diff === 2) return `${letter}##`
  if (diff === -1) return `${letter}b`
  if (diff === -2) return `${letter}bb`
  return SHARP_NAMES[mod12(targetPc)]
}

/**
 * Returns the 7 properly spelled scale note names for a given major or natural minor key.
 * Returns null if keyRoot or mode is invalid.
 */
export function buildScaleNotes(
  keyRoot: string,
  mode: KeyMode,
  accidentalMode: AccidentalMode = 'auto'
): readonly { letter: string; noteName: string; displayName: string; pitchClass: number }[] | null {
  const parsed = parseKeyRoot(keyRoot)
  if (!parsed || !isValidMode(mode)) return null

  const rootLetter = parsed.name[0]
  const rootLetterIdx = LETTERS.indexOf(rootLetter)
  const intervals = mode === 'major' ? MAJOR_SCALE_INTERVALS : NATURAL_MINOR_SCALE_INTERVALS
  const prefersFlat = keyPrefersFlat(parsed.name, mode)

  return intervals.map((semi, i) => {
    const pc = mod12(parsed.pitchClass + semi)
    const letter = LETTERS[(rootLetterIdx + i) % 7]
    const noteName =
      accidentalMode === 'auto'
        ? spellByLetterAndTargetPc(letter, pc)
        : spellPitchClass(pc, prefersFlat, accidentalMode)
    return {
      letter,
      noteName,
      displayName: toDisplayAccidentals(noteName),
      pitchClass: pc,
    }
  })
}

export function getDiatonicChordPalette(
  keyRoot: string,
  mode: KeyMode,
  accidentalMode: AccidentalMode = 'auto'
): readonly ScaleDegreeInfo[] | null {
  const scale = buildScaleNotes(keyRoot, mode, accidentalMode)
  if (!scale) return null

  const triadQualities = mode === 'major' ? MAJOR_DIATONIC_TRIADS : MINOR_DIATONIC_TRIADS
  const seventhQualities = mode === 'major' ? MAJOR_DIATONIC_SEVENTHS : MINOR_DIATONIC_SEVENTHS
  const functions = mode === 'major' ? MAJOR_FUNCTIONS : MINOR_FUNCTIONS

  return scale.map((s, idx) => {
    const tq = triadQualities[idx]
    const sq = seventhQualities[idx]
    const baseUpper = ROMAN_BASE[idx]
    const baseLower = baseUpper.toLowerCase()
    const romanTriad =
      tq === 'maj'
        ? baseUpper
        : tq === 'min'
        ? baseLower
        : tq === 'dim'
        ? `${baseLower}°`
        : `${baseUpper}+`
    const romanSeventh =
      sq === 'maj7'
        ? `${baseUpper}maj7`
        : sq === 'dom7'
        ? `${baseUpper}7`
        : sq === 'min7'
        ? `${baseLower}7`
        : sq === 'm7b5'
        ? `${baseLower}ø7`
        : `${baseLower}°7`

    return {
      degree: idx + 1,
      noteName: s.noteName,
      displayName: s.displayName,
      pitchClass: s.pitchClass,
      romanTriad,
      romanSeventh,
      triadQuality: tq,
      seventhQuality: sq,
      harmonicFunction: functions[idx],
    }
  })
}

function qualityToTriad(quality: ChordQuality): ChordQuality {
  switch (quality) {
    case 'maj7':
    case 'dom7':
    case 'maj6':
    case 'add9':
    case 'maj9':
    case 'dom9':
      return 'maj'
    case 'min7':
    case 'minMaj7':
    case 'min6':
    case 'min9':
      return 'min'
    case 'm7b5':
    case 'dim7':
      return 'dim'
    case 'aug7':
      return 'aug'
    default:
      return quality
  }
}

function qualityToSeventh(quality: ChordQuality, degree: number, mode: KeyMode): ChordQuality {
  switch (quality) {
    case 'maj': {
      // Respect diatonic seventh function: V in both modes is dom7; IV in major is maj7; I is maj7
      if (degree === 5) return 'dom7'
      if (mode === 'minor' && degree === 7) return 'dom7'
      return 'maj7'
    }
    case 'min':
      return 'min7'
    case 'dim':
      return 'm7b5'
    case 'aug':
      return 'aug7'
    default:
      return quality
  }
}

const ROMAN_TOKEN_MAP: readonly { readonly roman: string; readonly degree: number }[] = [
  { roman: 'VII', degree: 7 },
  { roman: 'III', degree: 3 },
  { roman: 'VI', degree: 6 },
  { roman: 'IV', degree: 4 },
  { roman: 'II', degree: 2 },
  { roman: 'V', degree: 5 },
  { roman: 'I', degree: 1 },
]

function parseSuffixToQuality(rawSuffix: string, isLower: boolean): { quality: ChordQuality; explicit: boolean } | null {
  const s = rawSuffix.trim()
  if (s === '') {
    return { quality: isLower ? 'min' : 'maj', explicit: false }
  }
  const lower = s.toLowerCase()
  switch (s) {
    case 'mMaj7':
    case 'minMaj7':
      return { quality: 'minMaj7', explicit: true }
    case 'M7':
      return { quality: 'maj7', explicit: true }
    case 'M9':
      return { quality: 'maj9', explicit: true }
    default:
      break
  }
  switch (lower) {
    case 'maj7':
      return { quality: 'maj7', explicit: true }
    case 'maj9':
      return { quality: 'maj9', explicit: true }
    case 'maj6':
    case '6':
      return { quality: isLower ? 'min6' : 'maj6', explicit: true }
    case 'm6':
    case 'min6':
      return { quality: 'min6', explicit: true }
    case 'm7b5':
    case 'halfdim':
      return { quality: 'm7b5', explicit: true }
    case 'm7b57':
      return { quality: 'm7b5', explicit: true }
    case 'dim7':
    case 'o7':
      return { quality: 'dim7', explicit: true }
    case 'dim':
    case 'o':
      return { quality: 'dim', explicit: true }
    case 'aug7':
    case '+7':
      return { quality: 'aug7', explicit: true }
    case 'aug':
    case '+':
      return { quality: 'aug', explicit: true }
    case 'sus2':
      return { quality: 'sus2', explicit: true }
    case 'sus4':
    case 'sus':
      return { quality: 'sus4', explicit: true }
    case 'add9':
      return { quality: 'add9', explicit: true }
    case 'm9':
    case 'min9':
      return { quality: 'min9', explicit: true }
    case '9':
      return { quality: isLower ? 'min9' : 'dom9', explicit: true }
    case 'm7':
    case 'min7':
      return { quality: 'min7', explicit: true }
    case 'dom7':
      return { quality: 'dom7', explicit: true }
    case '7':
      return { quality: isLower ? 'min7' : 'dom7', explicit: true }
    case 'm':
    case 'min':
      return { quality: 'min', explicit: true }
    case 'maj':
      return { quality: 'maj', explicit: true }
    case '5':
      return { quality: '5', explicit: true }
    default:
      return null
  }
}

export function parseRomanNumeral(raw: unknown): ParsedRoman | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  // Preserve original symbols to detect 'ø' accurately before normalization
  const preNorm = trimmed
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/ø7?/g, 'm7b5')
    .replace(/°/g, 'dim')
    .replace(/Δ/g, 'maj')

  let accidental: -1 | 0 | 1 = 0
  let rest = preNorm
  if (rest.startsWith('b')) {
    accidental = -1
    rest = rest.slice(1)
  } else if (rest.startsWith('#')) {
    accidental = 1
    rest = rest.slice(1)
  }

  let matchedRoman: string | null = null
  let degree = 0
  let isLower = false
  for (const entry of ROMAN_TOKEN_MAP) {
    if (rest.startsWith(entry.roman)) {
      matchedRoman = entry.roman
      degree = entry.degree
      isLower = false
      break
    }
    const lowerRoman = entry.roman.toLowerCase()
    if (rest.startsWith(lowerRoman)) {
      matchedRoman = lowerRoman
      degree = entry.degree
      isLower = true
      break
    }
  }

  if (!matchedRoman || degree < 1 || degree > 7) return null

  const suffix = rest.slice(matchedRoman.length)
  // Guard against e.g. 'VIII' parsed as 'V' + 'III'
  const parsedSuffix = parseSuffixToQuality(suffix, isLower)
  if (!parsedSuffix) return null

  const accPrefix = accidental === -1 ? 'b' : accidental === 1 ? '#' : ''
  const canonicalSuffix = qualityToRomanSuffix(parsedSuffix.quality, isLower, parsedSuffix.explicit)
  return {
    raw: trimmed,
    normalized: `${accPrefix}${matchedRoman}${canonicalSuffix}`,
    accidental,
    degree,
    isLower,
    quality: parsedSuffix.quality,
    explicitQuality: parsedSuffix.explicit,
  }
}

function qualityToRomanSuffix(quality: ChordQuality, isLower: boolean, explicit: boolean): string {
  switch (quality) {
    case 'maj':
    case 'min':
      return ''
    case 'dim':
      return '°'
    case 'aug':
      return '+'
    case 'sus2':
      return 'sus2'
    case 'sus4':
      return 'sus4'
    case '5':
      return '5'
    case 'maj7':
      return 'maj7'
    case 'min7':
      return '7'
    case 'dom7':
      return '7'
    case 'm7b5':
      return 'ø7'
    case 'dim7':
      return '°7'
    case 'minMaj7':
      return 'mMaj7'
    case 'aug7':
      return '+7'
    case 'maj6':
    case 'min6':
      return '6'
    case 'add9':
      return 'add9'
    case 'maj9':
      return 'maj9'
    case 'min9':
    case 'dom9':
      return '9'
    default:
      return explicit ? (isLower ? 'm' : '') : ''
  }
}

export function parseChordName(raw: unknown): ParsedChord | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  const preNorm = trimmed
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/ø7?/g, 'm7b5')
    .replace(/°/g, 'dim')
    .replace(/Δ/g, 'maj')

  // Split optional slash bass note
  const slashIdx = preNorm.indexOf('/')
  const chordPart = slashIdx >= 0 ? preNorm.slice(0, slashIdx).trim() : preNorm
  const bassPart = slashIdx >= 0 ? preNorm.slice(slashIdx + 1).trim() : ''

  const rootMatch = /^([A-G])([#b]?)(.*)$/.exec(chordPart)
  if (!rootMatch) return null

  const rootLetter = rootMatch[1]
  const rootAcc = rootMatch[2]
  const rawQuality = rootMatch[3].trim()

  const letterIdx = LETTERS.indexOf(rootLetter)
  if (letterIdx < 0) return null
  const rootPitchClass = mod12(
    LETTER_BASE_PC[letterIdx] + (rootAcc === '#' ? 1 : rootAcc === 'b' ? -1 : 0)
  )

  const quality = parseChordQualitySuffix(rawQuality)
  if (!quality) return null

  let bassNote: string | null = null
  let bassPitchClass: number | null = null
  if (bassPart) {
    const parsedBass = parseKeyRoot(bassPart)
    if (!parsedBass) return null
    bassNote = parsedBass.name
    bassPitchClass = parsedBass.pitchClass
  }

  return {
    raw: trimmed,
    root: `${rootLetter}${rootAcc}`,
    rootPitchClass,
    quality,
    bassNote,
    bassPitchClass,
  }
}

function parseChordQualitySuffix(raw: string): ChordQuality | null {
  const s = raw.trim()
  if (s === '' || s === 'maj' || s === 'M') return 'maj'
  if (s === '-' || s === 'm' || s === 'min') return 'min'
  if (s === 'M7' || s === 'maj7') return 'maj7'
  if (s === 'M9' || s === 'maj9') return 'maj9'
  if (s === '-7' || s === 'm7' || s === 'min7') return 'min7'
  if (s === '-9' || s === 'm9' || s === 'min9') return 'min9'
  if (s === 'mMaj7' || s === 'minMaj7' || s === '-maj7') return 'minMaj7'
  if (s === 'm6' || s === 'min6' || s === '-6') return 'min6'
  if (s === '6' || s === 'maj6') return 'maj6'
  if (s === '7' || s === 'dom7') return 'dom7'
  if (s === '9' || s === 'dom9') return 'dom9'
  if (s === 'm7b5' || s === 'min7b5' || s === 'm7-5' || s === 'halfdim') return 'm7b5'
  if (s === 'dim7' || s === 'o7') return 'dim7'
  if (s === 'dim' || s === 'o') return 'dim'
  if (s === 'aug7' || s === '+7') return 'aug7'
  if (s === 'aug' || s === '+') return 'aug'
  if (s === 'sus2') return 'sus2'
  if (s === 'sus4' || s === 'sus') return 'sus4'
  if (s === 'add9') return 'add9'
  if (s === '5') return '5'
  return null
}

export function getChordIntervals(quality: ChordQuality): readonly number[] {
  return QUALITY_INTERVALS[quality]
}

export function formatChordSymbol(root: string, quality: ChordQuality): string {
  return `${root}${QUALITY_SYMBOL[quality]}`
}

export function midiToFreq(midi: number, a4Hz: number = DEFAULT_A4_HZ): number {
  const safeA4 = Number.isFinite(a4Hz) && a4Hz > 0 ? a4Hz : DEFAULT_A4_HZ
  return safeA4 * Math.pow(2, (midi - A4_MIDI) / 12)
}

export function buildChordMidiVoicing(
  rootPitchClass: number,
  quality: ChordQuality,
  baseOctave: number = DEFAULT_BASE_OCTAVE,
  previousMidi: readonly number[] | null = null,
  voicing: VoicingMode = 'close'
): readonly number[] {
  const pc = mod12(rootPitchClass)
  const clampedOctave = Math.max(2, Math.min(5, Math.floor(baseOctave)))
  const baseMidi = (clampedOctave + 1) * 12 + pc
  const intervals = getChordIntervals(quality)

  if (voicing === 'close' || !previousMidi || previousMidi.length === 0) {
    return intervals.map(iv => baseMidi + iv)
  }

  // Smooth voice leading: keep bass grounded one octave below, invert upper voices near previous average
  const bass = baseMidi - (baseMidi > (clampedOctave + 1) * 12 + 6 ? 12 : 0)
  const prevUpper = previousMidi.length > 1 ? previousMidi.slice(1) : previousMidi
  const prevAvg = prevUpper.reduce((sum, m) => sum + m, 0) / prevUpper.length

  const upperRaw = intervals.map(iv => {
    const tonePc = mod12(pc + iv)
    // Choose octave closest to prevAvg while staying above bass
    let best = baseMidi + iv
    let bestDist = Math.abs(best - prevAvg)
    for (let oct = clampedOctave; oct <= clampedOctave + 3; oct++) {
      const candidate = (oct + 1) * 12 + tonePc
      if (candidate <= bass) continue
      const dist = Math.abs(candidate - prevAvg)
      if (dist < bestDist) {
        best = candidate
        bestDist = dist
      }
    }
    return best
  })

  const sortedUpper = [...new Set(upperRaw)].sort((a, b) => a - b)
  return [bass - 12 >= 36 ? bass - 12 : bass, ...sortedUpper]
}

export function romanToChord(
  romanToken: unknown,
  keyRoot: string,
  mode: KeyMode,
  options: ResolveOptions = {},
  index: number = 0,
  previousMidi: readonly number[] | null = null
): ResolvedChord | null {
  const parsedKey = parseKeyRoot(keyRoot)
  if (!parsedKey || !isValidMode(mode)) return null

  const parsedRoman = parseRomanNumeral(romanToken)
  if (!parsedRoman) return null

  const accidentalMode: AccidentalMode = options.accidentalMode ?? 'auto'
  const complexity: ChordComplexity = options.complexity ?? 'template'
  const baseOctave = options.baseOctave ?? DEFAULT_BASE_OCTAVE
  const voicing: VoicingMode = options.voicing ?? 'close'

  const scaleIntervals = mode === 'major' ? MAJOR_SCALE_INTERVALS : NATURAL_MINOR_SCALE_INTERVALS
  const functions = mode === 'major' ? MAJOR_FUNCTIONS : MINOR_FUNCTIONS
  const prefersFlat = keyPrefersFlat(parsedKey.name, mode)

  const degreeIdx = parsedRoman.degree - 1
  const rootPc = mod12(parsedKey.pitchClass + scaleIntervals[degreeIdx] + parsedRoman.accidental)

  // Determine chord root spelling
  let rootName: string
  if (accidentalMode === 'sharp') {
    rootName = SHARP_NAMES[rootPc]
  } else if (accidentalMode === 'flat') {
    rootName = FLAT_NAMES[rootPc]
  } else if (parsedRoman.accidental === 0) {
    const scale = buildScaleNotes(parsedKey.name, mode, 'auto')!
    rootName = scale[degreeIdx].noteName
  } else {
    rootName = spellPitchClass(rootPc, parsedRoman.accidental === -1 ? true : parsedRoman.accidental === 1 ? false : prefersFlat, 'auto')
  }

  let quality = parsedRoman.quality
  if (complexity === 'triad') {
    quality = qualityToTriad(quality)
  } else if (complexity === 'seventh') {
    quality = qualityToSeventh(quality, parsedRoman.degree, mode)
  }

  const symbol = formatChordSymbol(rootName, quality)
  const intervals = getChordIntervals(quality)
  const notePrefersFlat =
    accidentalMode === 'flat'
      ? true
      : accidentalMode === 'sharp'
      ? false
      : rootName.includes('b')
      ? true
      : rootName.includes('#')
      ? false
      : prefersFlat

  const notes = intervals.map(iv =>
    spellPitchClass(mod12(rootPc + iv), notePrefersFlat, accidentalMode)
  )
  const pitchClasses = intervals.map(iv => mod12(rootPc + iv))
  const midiNotes = buildChordMidiVoicing(rootPc, quality, baseOctave, previousMidi, voicing)

  const baseRoman = parsedRoman.isLower
    ? ROMAN_BASE[degreeIdx].toLowerCase()
    : ROMAN_BASE[degreeIdx]
  const accPrefix =
    parsedRoman.accidental === -1 ? 'b' : parsedRoman.accidental === 1 ? '#' : ''
  const romanStr = `${accPrefix}${baseRoman}${qualityToRomanSuffix(
    quality,
    parsedRoman.isLower,
    complexity !== 'triad'
  )}`

  return {
    index,
    roman: romanStr,
    displayRoman: toDisplayAccidentals(romanStr),
    symbol,
    displaySymbol: toDisplayAccidentals(symbol),
    root: rootName,
    displayRoot: toDisplayAccidentals(rootName),
    rootPitchClass: rootPc,
    degree: parsedRoman.degree,
    quality,
    harmonicFunction: functions[degreeIdx],
    notes,
    displayNotes: notes.map(toDisplayAccidentals),
    pitchClasses,
    midiNotes,
  }
}

export function chordToRoman(
  chordName: unknown,
  keyRoot: string,
  mode: KeyMode
): string | null {
  const parsedKey = parseKeyRoot(keyRoot)
  if (!parsedKey || !isValidMode(mode)) return null

  const parsedChord = parseChordName(chordName)
  if (!parsedChord) return null

  const scaleIntervals = mode === 'major' ? MAJOR_SCALE_INTERVALS : NATURAL_MINOR_SCALE_INTERVALS
  const rel = mod12(parsedChord.rootPitchClass - parsedKey.pitchClass)

  let degreeIdx = scaleIntervals.indexOf(rel)
  let accidental: -1 | 0 | 1 = 0
  if (degreeIdx < 0) {
    // Prefer flat spelling for common borrowed chords (bII, bIII, bVI, bVII) and sharp for #IV
    if (rel === 6) {
      degreeIdx = 3 // #IV
      accidental = 1
    } else {
      // Find degree one semitone higher -> b(degree)
      const upIdx = scaleIntervals.indexOf(mod12(rel + 1))
      if (upIdx >= 0) {
        degreeIdx = upIdx
        accidental = -1
      } else {
        const downIdx = scaleIntervals.indexOf(mod12(rel - 1))
        if (downIdx < 0) return null
        degreeIdx = downIdx
        accidental = 1
      }
    }
  }

  const isLower =
    parsedChord.quality === 'min' ||
    parsedChord.quality === 'dim' ||
    parsedChord.quality === 'min7' ||
    parsedChord.quality === 'm7b5' ||
    parsedChord.quality === 'dim7' ||
    parsedChord.quality === 'minMaj7' ||
    parsedChord.quality === 'min6' ||
    parsedChord.quality === 'min9'

  const baseRoman = isLower
    ? ROMAN_BASE[degreeIdx].toLowerCase()
    : ROMAN_BASE[degreeIdx]
  const accPrefix = accidental === -1 ? 'b' : accidental === 1 ? '#' : ''
  const suffix = qualityToRomanSuffix(parsedChord.quality, isLower, true)
  return `${accPrefix}${baseRoman}${suffix}`
}

export function resolveProgression(
  tokens: readonly string[],
  keyRoot: string,
  mode: KeyMode,
  options: ResolveOptions = {}
): readonly ResolvedChord[] {
  if (!Array.isArray(tokens) || tokens.length === 0) return []
  const result: ResolvedChord[] = []
  let prevMidi: readonly number[] | null = null
  for (let i = 0; i < tokens.length; i++) {
    const chord = romanToChord(tokens[i], keyRoot, mode, options, result.length, prevMidi)
    if (chord) {
      result.push(chord)
      prevMidi = chord.midiNotes
    }
  }
  return result
}

export function tokenizeProgressionInput(raw: string): readonly string[] {
  if (typeof raw !== 'string') return []
  return raw
    .trim()
    .split(/[\s,|–—−>→]+|\s*-\s*/)
    .map(s => s.trim())
    .filter(Boolean)
}

export function convertRomansTextToChords(
  rawInput: string,
  keyRoot: string,
  mode: KeyMode,
  options: ResolveOptions = {}
): { readonly chords: readonly ResolvedChord[]; readonly invalid: readonly string[] } {
  const tokens = tokenizeProgressionInput(rawInput)
  const chords: ResolvedChord[] = []
  const invalid: string[] = []
  let prevMidi: readonly number[] | null = null

  for (const tok of tokens) {
    const resolved = romanToChord(tok, keyRoot, mode, options, chords.length, prevMidi)
    if (resolved) {
      chords.push(resolved)
      prevMidi = resolved.midiNotes
    } else {
      invalid.push(tok)
    }
  }
  return { chords, invalid }
}

export function convertChordsTextToRomans(
  rawInput: string,
  keyRoot: string,
  mode: KeyMode
): { readonly romans: readonly { readonly chord: string; readonly roman: string }[]; readonly invalid: readonly string[] } {
  const tokens = tokenizeProgressionInput(rawInput)
  const romans: { chord: string; roman: string }[] = []
  const invalid: string[] = []

  for (const tok of tokens) {
    const roman = chordToRoman(tok, keyRoot, mode)
    if (roman) {
      romans.push({ chord: tok, roman })
    } else {
      invalid.push(tok)
    }
  }
  return { romans, invalid }
}

export function formatProgressionText(
  chords: readonly ResolvedChord[],
  kind: 'chords' | 'romans' | 'both' = 'chords',
  useUnicodeGlyphs: boolean = true,
  separator: string = ' - '
): string {
  if (chords.length === 0) return ''
  const chordLine = chords
    .map(c => (useUnicodeGlyphs ? c.displaySymbol : c.symbol))
    .join(separator)
  const romanLine = chords
    .map(c => (useUnicodeGlyphs ? c.displayRoman : c.roman))
    .join(separator)
  if (kind === 'romans') return romanLine
  if (kind === 'both') return `${romanLine}\n${chordLine}`
  return chordLine
}

// Musically sensible transition tables (indices 0..6 for degrees 1..7)
const MAJOR_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  I: ['IV', 'V', 'vi', 'ii', 'iii', 'bVII'],
  ii: ['V', 'IV', 'vii°'],
  iii: ['vi', 'IV', 'ii'],
  IV: ['V', 'I', 'ii', 'vi', 'iii'],
  V: ['I', 'vi', 'IV'],
  vi: ['IV', 'ii', 'V', 'iii', 'I'],
  'vii°': ['I', 'iii', 'vi'],
  bVII: ['IV', 'I', 'V'],
}

const MINOR_TRANSITIONS: Readonly<Record<string, readonly string[]>> = {
  i: ['iv', 'VI', 'VII', 'III', 'v', 'V'],
  'ii°': ['V', 'v', 'VII'],
  III: ['VI', 'iv', 'VII', 'ii°'],
  iv: ['V', 'v', 'VII', 'i', 'VI'],
  v: ['VI', 'iv', 'i'],
  V: ['i', 'VI'],
  VI: ['VII', 'iv', 'III', 'ii°', 'V'],
  VII: ['i', 'III', 'VI', 'iv'],
}

function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  const r = rng()
  const idx = Math.floor(Math.max(0, Math.min(0.999999, Number.isFinite(r) ? r : 0)) * arr.length)
  return arr[idx]
}

/**
 * Generates a musically coherent chord progression as Roman numeral tokens.
 * Supports injectable RNG for deterministic unit testing.
 */
export function generateRandomProgression(
  mode: KeyMode,
  length: 4 | 8 = 4,
  complexity: ChordComplexity = 'triad',
  rng: () => number = Math.random
): readonly string[] {
  const safeMode: KeyMode = isValidMode(mode) ? mode : 'major'
  const safeLen = length === 8 ? 8 : 4
  const transitions = safeMode === 'major' ? MAJOR_TRANSITIONS : MINOR_TRANSITIONS
  const starters = safeMode === 'major' ? ['I', 'I', 'vi', 'IV'] : ['i', 'i', 'VI', 'iv']
  const cadences = safeMode === 'major' ? ['IV', 'V', 'ii'] : ['VI', 'VII', 'V', 'iv']

  const tokens: string[] = []
  let current = pickRandom(starters, rng)
  tokens.push(current)

  for (let i = 1; i < safeLen; i++) {
    if (i === safeLen - 1) {
      // Favor a strong turnaround ending
      const pool = transitions[current] ?? starters
      const preferred = pool.filter(t => cadences.includes(t))
      current = preferred.length > 0 ? pickRandom(preferred, rng) : pickRandom(cadences, rng)
    } else {
      const pool = transitions[current] ?? starters
      let next = pickRandom(pool, rng)
      if (next === current && pool.length > 1) {
        const alt = pool.filter(t => t !== current)
        next = pickRandom(alt, rng)
      }
      current = next
    }
    tokens.push(current)
  }

  if (complexity === 'seventh') {
    return tokens.map(tok => {
      const parsed = parseRomanNumeral(tok)
      if (!parsed) return tok
      const q = qualityToSeventh(parsed.quality, parsed.degree, safeMode)
      const acc = parsed.accidental === -1 ? 'b' : parsed.accidental === 1 ? '#' : ''
      const base = parsed.isLower ? ROMAN_BASE[parsed.degree - 1].toLowerCase() : ROMAN_BASE[parsed.degree - 1]
      return `${acc}${base}${qualityToRomanSuffix(q, parsed.isLower, true)}`
    })
  }

  return tokens
}

export function getTemplatesByStyle(
  style: ProgressionStyle | 'all',
  modeFilter: KeyMode | 'all' = 'all'
): readonly ProgressionTemplate[] {
  return PROGRESSION_TEMPLATES.filter(t => {
    if (style !== 'all' && t.style !== style) return false
    if (modeFilter !== 'all' && t.mode !== modeFilter) return false
    return true
  })
}

export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return DEFAULT_BPM
  return Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(bpm)))
}
