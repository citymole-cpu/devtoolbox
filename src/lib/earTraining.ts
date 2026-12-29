// Pure frontend core logic for Ear Training (练耳测试 / 聴音トレーニング).
// Zero external dependencies, zero network requests, zero persistence.

export type EarMode = 'note' | 'interval' | 'chord'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type AccidentalSpelling = 'sharp' | 'flat'
export type IntervalPlayback = 'ascending' | 'descending' | 'harmonic'
export type ChordPlayback = 'arpeggio' | 'block'
export type ChordQualityId = 'major' | 'minor' | 'diminished' | 'augmented'

export const MIDI_MIN = 21 // A0
export const MIDI_MAX = 108 // C8
export const DEFAULT_A4_HZ = 440
export const VALID_A4_MIN = 380
export const VALID_A4_MAX = 500

export const EAR_MODES: readonly EarMode[] = ['note', 'interval', 'chord'] as const
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'] as const
export const REFERENCE_A4_PRESETS: readonly number[] = [415, 432, 440, 442] as const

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
export const BLACK_KEY_PITCH_CLASSES = new Set<number>([1, 3, 6, 8, 10])

export interface IntervalDef {
  id: string
  semitones: number
  short: string
  nameZh: string
  nameEn: string
  nameJa: string
  hintZh: string
  hintEn: string
  hintJa: string
}

export const INTERVAL_DEFS: readonly IntervalDef[] = [
  { id: 'm2', semitones: 1, short: 'm2', nameZh: '小二度', nameEn: 'Minor 2nd', nameJa: '短2度', hintZh: '紧绷、半音相邻', hintEn: 'Tense half step', hintJa: '緊張感のある半音' },
  { id: 'M2', semitones: 2, short: 'M2', nameZh: '大二度', nameEn: 'Major 2nd', nameJa: '長2度', hintZh: '明亮全音步进', hintEn: 'Bright whole step', hintJa: '明るい全音ステップ' },
  { id: 'm3', semitones: 3, short: 'm3', nameZh: '小三度', nameEn: 'Minor 3rd', nameJa: '短3度', hintZh: '略带柔和忧郁', hintEn: 'Soft, melancholic', hintJa: '柔らかく切ない響き' },
  { id: 'M3', semitones: 4, short: 'M3', nameZh: '大三度', nameEn: 'Major 3rd', nameJa: '長3度', hintZh: '温暖明亮', hintEn: 'Warm and bright', hintJa: '温かく明るい響き' },
  { id: 'P4', semitones: 5, short: 'P4', nameZh: '纯四度', nameEn: 'Perfect 4th', nameJa: '完全4度', hintZh: '开阔、进行感强', hintEn: 'Open, expectant', hintJa: '開放的で進む感じ' },
  { id: 'TT', semitones: 6, short: 'TT', nameZh: '增四/减五（三全音）', nameEn: 'Tritone', nameJa: '増4度／減5度', hintZh: '强烈不协和、需解决', hintEn: 'Restless dissonance', hintJa: '強く不協和な響き' },
  { id: 'P5', semitones: 7, short: 'P5', nameZh: '纯五度', nameEn: 'Perfect 5th', nameJa: '完全5度', hintZh: '空灵稳固', hintEn: 'Stable and hollow', hintJa: '安定して澄んだ響き' },
  { id: 'm6', semitones: 8, short: 'm6', nameZh: '小六度', nameEn: 'Minor 6th', nameJa: '短6度', hintZh: '抒情微感伤', hintEn: 'Lyrical, bittersweet', hintJa: '叙情的でほろ苦い' },
  { id: 'M6', semitones: 9, short: 'M6', nameZh: '大六度', nameEn: 'Major 6th', nameJa: '長6度', hintZh: '开朗舒展', hintEn: 'Sweet and expansive', hintJa: '伸びやかで甘い響き' },
  { id: 'm7', semitones: 10, short: 'm7', nameZh: '小七度', nameEn: 'Minor 7th', nameJa: '短7度', hintZh: '略带爵士张力', hintEn: 'Bluesy tension', hintJa: 'ややブルージーな響き' },
  { id: 'M7', semitones: 11, short: 'M7', nameZh: '大七度', nameEn: 'Major 7th', nameJa: '長7度', hintZh: '尖锐梦幻、倾向八度', hintEn: 'Sharp, dreamy pull', hintJa: '鋭く幻想的な響き' },
  { id: 'P8', semitones: 12, short: 'P8', nameZh: '纯八度', nameEn: 'Octave', nameJa: '完全8度', hintZh: '高度融合、同名音', hintEn: 'Pure unison octave', hintJa: '完全に溶け合う同名音' },
] as const

export interface ChordQualityDef {
  id: ChordQualityId
  offsets: readonly number[]
  symbolSuffix: string
  formula: string
  nameZh: string
  nameEn: string
  nameJa: string
  hintZh: string
  hintEn: string
  hintJa: string
}

export const CHORD_QUALITY_DEFS: readonly ChordQualityDef[] = [
  { id: 'major', offsets: [0, 4, 7], symbolSuffix: '', formula: '1 - 3 - 5', nameZh: '大三和弦', nameEn: 'Major Triad', nameJa: '長三和音（メジャー）', hintZh: '明亮、阳光、稳定', hintEn: 'Bright, stable', hintJa: '明るく安定した響き' },
  { id: 'minor', offsets: [0, 3, 7], symbolSuffix: 'm', formula: '1 - ♭3 - 5', nameZh: '小三和弦', nameEn: 'Minor Triad', nameJa: '短三和音（マイナー）', hintZh: '柔和、抒情、微暗', hintEn: 'Somber, lyrical', hintJa: '柔らかく哀愁ある響き' },
  { id: 'diminished', offsets: [0, 3, 6], symbolSuffix: 'dim', formula: '1 - ♭3 - ♭5', nameZh: '减三和弦', nameEn: 'Diminished Triad', nameJa: '減三和音（ディミニッシュ）', hintZh: '紧张收缩、悬疑', hintEn: 'Tense, dark', hintJa: '張り詰め不穏な響き' },
  { id: 'augmented', offsets: [0, 4, 8], symbolSuffix: 'aug', formula: '1 - 3 - ♯5', nameZh: '增三和弦', nameEn: 'Augmented Triad', nameJa: '増三和音（オーギュメント）', hintZh: '漂浮梦幻、向外扩张', hintEn: 'Dreamy, unstable', hintJa: '浮遊感があり広がる響き' },
] as const

export interface ModeDifficultyConfig {
  minMidi: number
  maxMidi: number
  points: number
  pitchClasses: readonly number[]
  intervalIds: readonly string[]
  chordQualities: readonly ChordQualityId[]
}

export const NOTE_DIFFICULTY_CONFIG: Record<Difficulty, Omit<ModeDifficultyConfig, 'intervalIds' | 'chordQualities'>> = {
  easy: { minMidi: 60, maxMidi: 71, points: 10, pitchClasses: NATURAL_PITCH_CLASSES }, // C4-B4 white keys
  medium: { minMidi: 60, maxMidi: 71, points: 20, pitchClasses: CHROMATIC_PITCH_CLASSES }, // C4-B4 all 12
  hard: { minMidi: 48, maxMidi: 83, points: 30, pitchClasses: CHROMATIC_PITCH_CLASSES }, // C3-B5 all 12
}

export const INTERVAL_DIFFICULTY_CONFIG: Record<Difficulty, Omit<ModeDifficultyConfig, 'pitchClasses' | 'chordQualities'>> = {
  easy: { minMidi: 60, maxMidi: 67, points: 10, intervalIds: ['m3', 'M3', 'P4', 'P5', 'P8'] },
  medium: { minMidi: 60, maxMidi: 69, points: 20, intervalIds: ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'm6', 'M6', 'P8'] },
  hard: { minMidi: 48, maxMidi: 72, points: 30, intervalIds: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'] },
}

export const CHORD_DIFFICULTY_CONFIG: Record<Difficulty, Omit<ModeDifficultyConfig, 'pitchClasses' | 'intervalIds'>> = {
  easy: { minMidi: 60, maxMidi: 67, points: 10, chordQualities: ['major', 'minor'] },
  medium: { minMidi: 57, maxMidi: 69, points: 20, chordQualities: ['major', 'minor', 'diminished'] },
  hard: { minMidi: 48, maxMidi: 72, points: 30, chordQualities: ['major', 'minor', 'diminished', 'augmented'] },
}

export function isValidMode(value: unknown): value is EarMode {
  return typeof value === 'string' && (EAR_MODES as readonly string[]).includes(value)
}

export function isValidDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value)
}

export function isValidA4(a4: unknown): a4 is number {
  return typeof a4 === 'number' && Number.isFinite(a4) && a4 >= VALID_A4_MIN && a4 <= VALID_A4_MAX
}

export function isValidMidi(midi: unknown): midi is number {
  return typeof midi === 'number' && Number.isInteger(midi) && midi >= MIDI_MIN && midi <= MIDI_MAX
}

/**
 * 12-TET MIDI number to frequency in Hz (A4 = 440 Hz by default).
 * Returns null for non-finite, out-of-range MIDI or invalid reference A4.
 */
export function midiToFreq(midi: number, a4: number = DEFAULT_A4_HZ): number | null {
  if (typeof midi !== 'number' || !Number.isFinite(midi) || midi < MIDI_MIN || midi > MIDI_MAX) {
    return null
  }
  if (!isValidA4(a4)) return null
  return a4 * Math.pow(2, (midi - 69) / 12)
}

/**
 * Frequency in Hz to fractional MIDI note number under 12-TET.
 * Returns null for non-finite, non-positive frequency or invalid reference A4.
 */
export function freqToMidi(freq: number, a4: number = DEFAULT_A4_HZ): number | null {
  if (typeof freq !== 'number' || !Number.isFinite(freq) || freq <= 0) {
    return null
  }
  if (!isValidA4(a4)) return null
  const midi = 69 + 12 * Math.log2(freq / a4)
  if (!Number.isFinite(midi)) return null
  return midi
}

/**
 * MIDI note number to pitch class (0 = C, ..., 11 = B).
 */
export function midiToPitchClass(midi: number): number | null {
  if (!isValidMidi(midi)) return null
  return ((midi % 12) + 12) % 12
}

/**
 * Pitch class (0..11) to label (sharp or flat, optional unicode accidental).
 */
export function pitchClassToName(
  pitchClass: number,
  spelling: AccidentalSpelling = 'sharp',
  unicode: boolean = false,
): string | null {
  if (typeof pitchClass !== 'number' || !Number.isInteger(pitchClass) || pitchClass < 0 || pitchClass > 11) {
    return null
  }
  if (spelling === 'flat') {
    return unicode ? NOTE_DISPLAY_FLAT[pitchClass] : NOTE_NAMES_FLAT[pitchClass]
  }
  return unicode ? NOTE_DISPLAY_SHARP[pitchClass] : NOTE_NAMES_SHARP[pitchClass]
}

/**
 * MIDI note number to scientific pitch notation (e.g., 69 -> 'A4', 60 -> 'C4').
 */
export function midiToNoteName(
  midi: number,
  spelling: AccidentalSpelling = 'sharp',
  unicode: boolean = false,
): string | null {
  if (!isValidMidi(midi)) return null
  const pc = midiToPitchClass(midi)
  if (pc === null) return null
  const octave = Math.floor(midi / 12) - 1
  const name = pitchClassToName(pc, spelling, unicode)
  return name ? `${name}${octave}` : null
}

/**
 * Parse scientific pitch notation (e.g., 'A4', 'C#4', 'Db4', 'F♯3') to MIDI note number.
 */
export function noteNameToMidi(noteName: string): number | null {
  if (typeof noteName !== 'string') return null
  const trimmed = noteName.trim()
  const match = trimmed.match(/^([A-Ga-g])([#b♯♭]?)(-?\d)$/)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const accidental = match[2]
  const octave = Number(match[3])
  const baseMap: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  let pc = baseMap[letter]
  if (pc === undefined) return null
  if (accidental === '#' || accidental === '♯') pc += 1
  else if (accidental === 'b' || accidental === '♭') pc -= 1
  const midi = (octave + 1) * 12 + pc
  return isValidMidi(midi) ? midi : null
}

/**
 * Deterministic Mulberry32 PRNG for reproducible tests and quizzes.
 */
export function createSeededRng(seed: number): () => number {
  let s = Number.isFinite(seed) ? Math.floor(seed) >>> 0 : 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function safeRand(rng: () => number): number | null {
  const val = rng()
  if (typeof val !== 'number' || !Number.isFinite(val)) return null
  // Clamp into [0, 1)
  return Math.max(0, Math.min(0.999999999999, val))
}

function pickFrom<T>(items: readonly T[], rng: () => number): T | null {
  if (!items.length) return null
  const r = safeRand(rng)
  if (r === null) return null
  const idx = Math.floor(r * items.length)
  return items[idx] ?? items[0]
}

export interface EarOption {
  id: string
  labelZh: string
  labelEn: string
  labelJa: string
  subLabel?: string
}

export interface EarQuestion {
  id: string
  mode: EarMode
  difficulty: Difficulty
  midis: number[]
  frequencies: number[]
  rootMidi: number
  rootName: string
  answerId: string
  options: EarOption[]
  points: number
  intervalDirection?: IntervalPlayback
  chordPlayback?: ChordPlayback
  intervalDef?: IntervalDef
  chordDef?: ChordQualityDef
}

export interface GenerateQuestionParams {
  rng?: () => number
  spelling?: AccidentalSpelling
  intervalDirection?: IntervalPlayback
  chordPlayback?: ChordPlayback
  referenceA4?: number
  avoidAnswerId?: string
  questionSeq?: number
}

export function getIntervalDef(id: string): IntervalDef | undefined {
  return INTERVAL_DEFS.find(d => d.id === id)
}

export function getChordDef(id: string): ChordQualityDef | undefined {
  return CHORD_QUALITY_DEFS.find(d => d.id === id)
}

function buildNoteOptions(pitchClasses: readonly number[], spelling: AccidentalSpelling): EarOption[] {
  return pitchClasses.map(pc => {
    const ascii = pitchClassToName(pc, spelling, false) ?? 'C'
    const display = pitchClassToName(pc, spelling, true) ?? 'C'
    return {
      id: String(pc),
      labelZh: display,
      labelEn: display,
      labelJa: display,
      subLabel: ascii !== display ? ascii : undefined,
    }
  })
}

function buildIntervalOptions(intervalIds: readonly string[]): EarOption[] {
  return intervalIds
    .map(id => getIntervalDef(id))
    .filter((d): d is IntervalDef => Boolean(d))
    .map(d => ({
      id: d.id,
      labelZh: d.nameZh,
      labelEn: d.nameEn,
      labelJa: d.nameJa,
      subLabel: `${d.short} · ${d.semitones}`,
    }))
}

function buildChordOptions(qualities: readonly ChordQualityId[]): EarOption[] {
  return qualities
    .map(id => getChordDef(id))
    .filter((d): d is ChordQualityDef => Boolean(d))
    .map(d => ({
      id: d.id,
      labelZh: d.nameZh,
      labelEn: d.nameEn,
      labelJa: d.nameJa,
      subLabel: d.formula,
    }))
}

/**
 * Generate a single Ear Training question.
 * Returns null safely if mode, difficulty, reference A4, or RNG output is invalid.
 */
export function generateQuestion(
  mode: EarMode,
  difficulty: Difficulty,
  params: GenerateQuestionParams = {},
): EarQuestion | null {
  if (!isValidMode(mode) || !isValidDifficulty(difficulty)) return null
  const rng = typeof params.rng === 'function' ? params.rng : Math.random
  const spelling: AccidentalSpelling = params.spelling === 'flat' ? 'flat' : 'sharp'
  const a4 = params.referenceA4 ?? DEFAULT_A4_HZ
  if (!isValidA4(a4)) return null

  const seq = typeof params.questionSeq === 'number' && Number.isFinite(params.questionSeq) ? params.questionSeq : 0
  const idPrefix = `${mode}-${difficulty}-${seq}`

  if (mode === 'note') {
    const cfg = NOTE_DIFFICULTY_CONFIG[difficulty]
    const candidates: number[] = []
    for (let m = cfg.minMidi; m <= cfg.maxMidi; m++) {
      const pc = midiToPitchClass(m)
      if (pc !== null && cfg.pitchClasses.includes(pc)) {
        candidates.push(m)
      }
    }
    const filtered = params.avoidAnswerId
      ? candidates.filter(m => String(midiToPitchClass(m)) !== params.avoidAnswerId)
      : candidates
    const midi = pickFrom(filtered.length ? filtered : candidates, rng)
    if (midi === null) return null
    const freq = midiToFreq(midi, a4)
    const pc = midiToPitchClass(midi)
    const name = midiToNoteName(midi, spelling, true)
    if (freq === null || pc === null || name === null) return null
    return {
      id: `${idPrefix}-${midi}`,
      mode,
      difficulty,
      midis: [midi],
      frequencies: [freq],
      rootMidi: midi,
      rootName: name,
      answerId: String(pc),
      options: buildNoteOptions(cfg.pitchClasses, spelling),
      points: cfg.points,
    }
  }

  if (mode === 'interval') {
    const cfg = INTERVAL_DIFFICULTY_CONFIG[difficulty]
    const direction: IntervalPlayback =
      params.intervalDirection === 'descending' || params.intervalDirection === 'harmonic'
        ? params.intervalDirection
        : 'ascending'
    const pool = params.avoidAnswerId
      ? cfg.intervalIds.filter(id => id !== params.avoidAnswerId)
      : cfg.intervalIds
    const chosenId = pickFrom(pool.length ? pool : cfg.intervalIds, rng)
    if (!chosenId) return null
    const def = getIntervalDef(chosenId)
    if (!def) return null

    // Pick a root MIDI such that both notes stay inside [MIDI_MIN, MIDI_MAX]
    const roots: number[] = []
    for (let m = cfg.minMidi; m <= cfg.maxMidi; m++) {
      const second = m + def.semitones
      if (isValidMidi(m) && isValidMidi(second)) {
        roots.push(m)
      }
    }
    const rootMidi = pickFrom(roots, rng)
    if (rootMidi === null) return null
    const upperMidi = rootMidi + def.semitones
    const midis = direction === 'descending' ? [upperMidi, rootMidi] : [rootMidi, upperMidi]
    const f0 = midiToFreq(midis[0], a4)
    const f1 = midiToFreq(midis[1], a4)
    const rootName = midiToNoteName(rootMidi, spelling, true)
    if (f0 === null || f1 === null || rootName === null) return null

    return {
      id: `${idPrefix}-${rootMidi}-${def.id}`,
      mode,
      difficulty,
      midis,
      frequencies: [f0, f1],
      rootMidi,
      rootName,
      answerId: def.id,
      options: buildIntervalOptions(cfg.intervalIds),
      points: cfg.points,
      intervalDirection: direction,
      intervalDef: def,
    }
  }

  // Chord mode
  const cfg = CHORD_DIFFICULTY_CONFIG[difficulty]
  const chordPlayback: ChordPlayback = params.chordPlayback === 'block' ? 'block' : 'arpeggio'
  const pool = params.avoidAnswerId
    ? cfg.chordQualities.filter(q => q !== params.avoidAnswerId)
    : cfg.chordQualities
  const chosenQuality = pickFrom(pool.length ? pool : cfg.chordQualities, rng)
  if (!chosenQuality) return null
  const def = getChordDef(chosenQuality)
  if (!def) return null

  const roots: number[] = []
  const maxOffset = Math.max(...def.offsets)
  for (let m = cfg.minMidi; m <= cfg.maxMidi; m++) {
    if (isValidMidi(m) && isValidMidi(m + maxOffset)) {
      roots.push(m)
    }
  }
  const rootMidi = pickFrom(roots, rng)
  if (rootMidi === null) return null
  const midis = def.offsets.map(off => rootMidi + off)
  const frequencies: number[] = []
  for (const m of midis) {
    const f = midiToFreq(m, a4)
    if (f === null) return null
    frequencies.push(f)
  }
  const rootName = midiToNoteName(rootMidi, spelling, true)
  if (rootName === null) return null

  return {
    id: `${idPrefix}-${rootMidi}-${def.id}`,
    mode,
    difficulty,
    midis,
    frequencies,
    rootMidi,
    rootName,
    answerId: def.id,
    options: buildChordOptions(cfg.chordQualities),
    points: cfg.points,
    chordPlayback,
    chordDef: def,
  }
}

export interface QuizHistoryItem {
  questionId: string
  mode: EarMode
  difficulty: Difficulty
  midis: number[]
  answerId: string
  selectedAnswerId: string
  isCorrect: boolean
  pointsEarned: number
  intervalDirection?: IntervalPlayback
  chordPlayback?: ChordPlayback
}

export interface QuizState {
  score: number
  answered: number
  correct: number
  streak: number
  bestStreak: number
  accuracy: number // 0..100 rounded to 1 decimal place
  currentQuestion: EarQuestion | null
  selectedAnswerId: string | null
  lastResult: 'correct' | 'wrong' | null
  lastPointsEarned: number
  history: QuizHistoryItem[]
}

export const MAX_HISTORY_ITEMS = 20

export function createInitialQuizState(): QuizState {
  return {
    score: 0,
    answered: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    accuracy: 0,
    currentQuestion: null,
    selectedAnswerId: null,
    lastResult: null,
    lastPointsEarned: 0,
    history: [],
  }
}

export function isValidQuestion(q: unknown): q is EarQuestion {
  if (!q || typeof q !== 'object') return false
  const cand = q as EarQuestion
  if (!isValidMode(cand.mode) || !isValidDifficulty(cand.difficulty)) return false
  if (!Array.isArray(cand.midis) || cand.midis.length === 0 || !cand.midis.every(isValidMidi)) return false
  if (!Array.isArray(cand.frequencies) || cand.frequencies.length !== cand.midis.length) return false
  if (!cand.frequencies.every(f => typeof f === 'number' && Number.isFinite(f) && f > 0)) return false
  if (!Array.isArray(cand.options) || cand.options.length === 0) return false
  return cand.options.some(o => o && o.id === cand.answerId)
}

export function isValidOptionId(question: EarQuestion | null, answerId: unknown): answerId is string {
  if (!question || typeof answerId !== 'string' || !answerId.length) return false
  return question.options.some(opt => opt.id === answerId)
}

/**
 * Load a new active question into the quiz state without altering score stats.
 * Returns original state unchanged if question is invalid.
 */
export function setCurrentQuestion(state: QuizState, question: EarQuestion | null): QuizState {
  if (!isValidQuestion(question)) return state
  return {
    ...state,
    currentQuestion: question,
    selectedAnswerId: null,
    lastResult: null,
    lastPointsEarned: 0,
  }
}

/**
 * Pure state transition for submitting an answer.
 * Invalid/out-of-range answers, missing question, or duplicate submission return `state` unchanged.
 */
export function submitAnswer(state: QuizState, answerId: string): QuizState {
  const question = state.currentQuestion
  if (!question) return state
  if (state.selectedAnswerId !== null) return state // already answered
  if (!isValidOptionId(question, answerId)) return state // out-of-range or invalid answer

  const isCorrect = answerId === question.answerId
  const nextAnswered = state.answered + 1
  const nextCorrect = isCorrect ? state.correct + 1 : state.correct
  const nextStreak = isCorrect ? state.streak + 1 : 0
  const nextBestStreak = Math.max(state.bestStreak, nextStreak)
  const streakBonus = isCorrect ? Math.min(state.streak * 5, 25) : 0
  const pointsEarned = isCorrect ? question.points + streakBonus : 0
  const nextScore = state.score + pointsEarned
  const nextAccuracy = Math.round((nextCorrect / nextAnswered) * 1000) / 10

  const historyEntry: QuizHistoryItem = {
    questionId: question.id,
    mode: question.mode,
    difficulty: question.difficulty,
    midis: [...question.midis],
    answerId: question.answerId,
    selectedAnswerId: answerId,
    isCorrect,
    pointsEarned,
    intervalDirection: question.intervalDirection,
    chordPlayback: question.chordPlayback,
  }

  return {
    ...state,
    score: nextScore,
    answered: nextAnswered,
    correct: nextCorrect,
    streak: nextStreak,
    bestStreak: nextBestStreak,
    accuracy: nextAccuracy,
    selectedAnswerId: answerId,
    lastResult: isCorrect ? 'correct' : 'wrong',
    lastPointsEarned: pointsEarned,
    history: [historyEntry, ...state.history].slice(0, MAX_HISTORY_ITEMS),
  }
}

export function resetQuizState(): QuizState {
  return createInitialQuizState()
}

export interface PianoKeyInfo {
  midi: number
  pitchClass: number
  isBlack: boolean
  nameSharp: string
  nameFlat: string
  whiteIndex: number // 0-based index of white key (for black keys, the white key immediately to its left)
}

/**
 * Build keyboard layout metadata for a MIDI range (inclusive).
 */
export function buildKeyboardKeys(startMidi: number = 48, endMidi: number = 72): PianoKeyInfo[] {
  if (!isValidMidi(startMidi) || !isValidMidi(endMidi) || startMidi > endMidi) {
    return []
  }
  const keys: PianoKeyInfo[] = []
  let whiteIndex = -1
  for (let midi = startMidi; midi <= endMidi; midi++) {
    const pc = midiToPitchClass(midi)
    if (pc === null) continue
    const isBlack = BLACK_KEY_PITCH_CLASSES.has(pc)
    if (!isBlack) whiteIndex += 1
    keys.push({
      midi,
      pitchClass: pc,
      isBlack,
      nameSharp: midiToNoteName(midi, 'sharp', true) ?? '',
      nameFlat: midiToNoteName(midi, 'flat', true) ?? '',
      whiteIndex: Math.max(0, whiteIndex),
    })
  }
  return keys
}
