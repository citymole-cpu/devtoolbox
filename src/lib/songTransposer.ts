/**
 * Pure client-side song chord transposer core module.
 * - Zero external dependencies, zero network requests, zero persistence.
 * - Supports chord symbol parsing (root, accidentals, qualities, extensions, slash bass).
 * - Supports both inline bracket notation (`[C]lyrics [F#m7]`) and chord-over-lyric lines.
 * - Supports key detection, accidental spelling preference, capo chart math, and Web Audio MIDI voicing.
 * - Safely handles invalid/unparseable chords (kept verbatim) and non-finite transpose amounts.
 */

export type AccidentalPreference = 'auto' | 'sharp' | 'flat'
export type NoteSpelling = 'sharp' | 'flat'
export type KeyMode = 'major' | 'minor'
export type SynthTone = 'piano' | 'pluck' | 'pad'

export interface ParsedChord {
  readonly raw: string
  readonly rootLetter: string
  readonly rootAccidental: string
  readonly rootPitchClass: number
  readonly quality: string
  readonly bassLetter: string | null
  readonly bassAccidental: string | null
  readonly bassPitchClass: number | null
  readonly wrapperPrefix: string
  readonly wrapperSuffix: string
}

export interface KeySignature {
  readonly pitchClass: number
  readonly name: string
  readonly mode: KeyMode
  readonly spelling: NoteSpelling
}

export interface KeyDetectionCandidate {
  readonly key: KeySignature
  readonly score: number
  readonly confidence: number
}

export interface TransposeOptions {
  readonly semitones: number
  readonly spelling?: AccidentalPreference
  readonly targetKey?: string | null
  readonly sourceKey?: string | null
  readonly useUnicodeAccidentals?: boolean
  readonly preserveAlignment?: boolean
}

export interface TransposedChordMapping {
  readonly original: string
  readonly transposed: string
  readonly rootPitchClass: number
  readonly targetRootPitchClass: number
  readonly count: number
}

export interface TransposeLineToken {
  readonly text: string
  readonly isChord: boolean
  readonly original?: string
}

export interface TransposeLine {
  readonly kind: 'bracket' | 'chord-line' | 'lyric' | 'empty'
  readonly raw: string
  readonly output: string
  readonly tokens: readonly TransposeLineToken[]
  readonly chordCount: number
}

export interface TransposeResult {
  readonly ok: boolean
  readonly error?: 'non-finite-semitones' | 'invalid-input'
  readonly input: string
  readonly output: string
  readonly semitones: number
  readonly resolvedSpelling: NoteSpelling
  readonly lines: readonly TransposeLine[]
  readonly chordCount: number
  readonly skippedBracketCount: number
  readonly uniqueChords: readonly TransposedChordMapping[]
  readonly detectedSourceKey: KeyDetectionCandidate | null
  readonly inferredTargetKey: KeySignature | null
}

export interface CapoRow {
  readonly capoFret: number
  readonly soundingKey: KeySignature
  readonly shapeKey: KeySignature
  readonly semitoneShiftForShapes: number
  readonly friendly: boolean
  readonly sampleProgression: readonly string[]
}

export interface SampleSong {
  readonly id: string
  readonly title: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  readonly description: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  readonly defaultKey: string
  readonly format: 'chord-over-lyric' | 'bracket' | 'chords-only'
  readonly text: string
}

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

const LETTER_TO_PC: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

export const MAJOR_KEY_OPTIONS: readonly KeySignature[] = [
  { pitchClass: 0, name: 'C', mode: 'major', spelling: 'sharp' },
  { pitchClass: 1, name: 'Db', mode: 'major', spelling: 'flat' },
  { pitchClass: 1, name: 'C#', mode: 'major', spelling: 'sharp' },
  { pitchClass: 2, name: 'D', mode: 'major', spelling: 'sharp' },
  { pitchClass: 3, name: 'Eb', mode: 'major', spelling: 'flat' },
  { pitchClass: 4, name: 'E', mode: 'major', spelling: 'sharp' },
  { pitchClass: 5, name: 'F', mode: 'major', spelling: 'flat' },
  { pitchClass: 6, name: 'F#', mode: 'major', spelling: 'sharp' },
  { pitchClass: 6, name: 'Gb', mode: 'major', spelling: 'flat' },
  { pitchClass: 7, name: 'G', mode: 'major', spelling: 'sharp' },
  { pitchClass: 8, name: 'Ab', mode: 'major', spelling: 'flat' },
  { pitchClass: 9, name: 'A', mode: 'major', spelling: 'sharp' },
  { pitchClass: 10, name: 'Bb', mode: 'major', spelling: 'flat' },
  { pitchClass: 11, name: 'B', mode: 'major', spelling: 'sharp' },
]

export const MINOR_KEY_OPTIONS: readonly KeySignature[] = [
  { pitchClass: 9, name: 'Am', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 10, name: 'Bbm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 11, name: 'Bm', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 0, name: 'Cm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 1, name: 'C#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 2, name: 'Dm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 3, name: 'Ebm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 3, name: 'D#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 4, name: 'Em', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 5, name: 'Fm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 6, name: 'F#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 7, name: 'Gm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 8, name: 'G#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 8, name: 'Abm', mode: 'minor', spelling: 'flat' },
]

export const ALL_KEY_OPTIONS: readonly KeySignature[] = [
  ...MAJOR_KEY_OPTIONS,
  ...MINOR_KEY_OPTIONS,
]

// Open-chord friendly guitar keys (major & minor)
const FRIENDLY_MAJOR_PCS = new Set([0, 2, 4, 7, 9]) // C, D, E, G, A
const FRIENDLY_MINOR_PCS = new Set([2, 4, 9, 11]) // Dm, Em, Am, Bm

// Canonical pitch-class -> default spelling for 12 keys
const DEFAULT_MAJOR_KEYS: readonly KeySignature[] = [
  { pitchClass: 0, name: 'C', mode: 'major', spelling: 'sharp' },
  { pitchClass: 1, name: 'Db', mode: 'major', spelling: 'flat' },
  { pitchClass: 2, name: 'D', mode: 'major', spelling: 'sharp' },
  { pitchClass: 3, name: 'Eb', mode: 'major', spelling: 'flat' },
  { pitchClass: 4, name: 'E', mode: 'major', spelling: 'sharp' },
  { pitchClass: 5, name: 'F', mode: 'major', spelling: 'flat' },
  { pitchClass: 6, name: 'F#', mode: 'major', spelling: 'sharp' },
  { pitchClass: 7, name: 'G', mode: 'major', spelling: 'sharp' },
  { pitchClass: 8, name: 'Ab', mode: 'major', spelling: 'flat' },
  { pitchClass: 9, name: 'A', mode: 'major', spelling: 'sharp' },
  { pitchClass: 10, name: 'Bb', mode: 'major', spelling: 'flat' },
  { pitchClass: 11, name: 'B', mode: 'major', spelling: 'sharp' },
]

const DEFAULT_MINOR_KEYS: readonly KeySignature[] = [
  { pitchClass: 0, name: 'Cm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 1, name: 'C#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 2, name: 'Dm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 3, name: 'Ebm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 4, name: 'Em', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 5, name: 'Fm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 6, name: 'F#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 7, name: 'Gm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 8, name: 'G#m', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 9, name: 'Am', mode: 'minor', spelling: 'sharp' },
  { pitchClass: 10, name: 'Bbm', mode: 'minor', spelling: 'flat' },
  { pitchClass: 11, name: 'Bm', mode: 'minor', spelling: 'sharp' },
]

const MAJOR_SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const
const MINOR_SCALE_OFFSETS = [0, 2, 3, 5, 7, 8, 10] as const

const SECTION_LABEL_RE =
  /^(?:intro|verse|pre[- ]?chorus|post[- ]?chorus|chorus|bridge|outro|solo|interlude|refrain|coda|tag|hook|ending|turnaround|vamp|instrumental|前奏|主歌|导歌|副歌|桥段|间奏|尾奏|イントロ|Aメロ|Bメロ|サビ|ブリッジ|間奏|アウトロ)\s*\d*\s*[:：]\s*/i

const BAR_MARKER_RE =
  /^(?:\|+|:\||\|:|\/+|%|\\|-+|–+|—+|\*+|•+|·+|N\.?C\.?|n\.?c\.?|x\d+|\(x?\d+\)|\(\d+x\)|\d+x|tacet|rest)$/i

// Strict chord suffix grammar to prevent English words (e.g., "Am", "At", "Do", "Be", "In")
// from falsely matching inside lyric lines. Note: 'A', 'Am', 'Em' can still match in chord-only lines.
const CHORD_QUALITY_RE =
  /^(?:(?:maj|min|m|M|Δ|△|dim|°|o|ø|aug|\+|-)?(?:(?:13|11|9|7|6\/9|69|6|5|4|2)?)(?:(?:sus[24]?|add(?:2|4|6|9|11|13)|no[35]|omit[35]|alt|maj[79]|M[79]|Δ[79]?|△[79]?|dim[7]?|aug|[(]?(?:[#b♯♭](?:5|9|11|13)|add(?:2|4|9|11)|sus[24]?|no[35]|omit[35])[)]?))*)$/

const CHORD_CORE_RE =
  /^([A-G])([#b♯♭x𝄪𝄫]{0,2})([^\s]*?)(?:\/([A-G])([#b♯♭x𝄪𝄫]{0,2}))?$/

const ACCIDENTAL_OFFSET: Readonly<Record<string, number>> = {
  '': 0,
  '#': 1,
  '♯': 1,
  'b': -1,
  '♭': -1,
  '##': 2,
  '♯♯': 2,
  'x': 2,
  '𝄪': 2,
  'bb': -2,
  '♭♭': -2,
  '𝄫': -2,
}

export function normalizeMod12(value: number): number {
  return ((value % 12) + 12) % 12
}

export function formatAccidentalGlyph(note: string, useUnicode: boolean): string {
  if (useUnicode) {
    return note.replace(/#/g, '♯').replace(/b/g, '♭')
  }
  return note.replace(/♯/g, '#').replace(/♭/g, 'b')
}

export function pitchClassToName(
  pitchClass: number,
  spelling: NoteSpelling = 'sharp',
  useUnicode = false,
): string {
  const pc = normalizeMod12(Math.round(pitchClass))
  const name = spelling === 'flat' ? FLAT_NAMES[pc] : SHARP_NAMES[pc]
  return formatAccidentalGlyph(name, useUnicode)
}

export function parseNoteNameToPitchClass(note: string): number | null {
  if (typeof note !== 'string') return null
  const trimmed = note.trim()
  const match = /^([A-G])([#b♯♭x𝄪𝄫]{0,2})$/.exec(trimmed)
  if (!match) return null
  const base = LETTER_TO_PC[match[1]]
  const offset = ACCIDENTAL_OFFSET[match[2]]
  if (base === undefined || offset === undefined) return null
  return normalizeMod12(base + offset)
}

export function parseKeySignature(input: string | null | undefined): KeySignature | null {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed) return null
  const match = /^([A-G])([#b♯♭]{0,2})(m|min|minor|maj|major)?$/i.exec(trimmed)
  if (!match) return null
  const letter = match[1].toUpperCase()
  const acc = match[2]
  const modeToken = (match[3] || '').toLowerCase()
  const mode: KeyMode = modeToken === 'm' || modeToken === 'min' || modeToken === 'minor' ? 'minor' : 'major'
  const base = LETTER_TO_PC[letter]
  const offset = ACCIDENTAL_OFFSET[acc]
  if (base === undefined || offset === undefined) return null
  const pc = normalizeMod12(base + offset)
  const asciiAcc = acc.replace(/♯/g, '#').replace(/♭/g, 'b')
  const canonicalName = `${letter}${asciiAcc}${mode === 'minor' ? 'm' : ''}`
  const existing = ALL_KEY_OPTIONS.find(k => k.name === canonicalName)
  if (existing) return existing
  const spelling: NoteSpelling = asciiAcc.includes('b')
    ? 'flat'
    : asciiAcc.includes('#')
      ? 'sharp'
      : mode === 'minor'
        ? DEFAULT_MINOR_KEYS[pc].spelling
        : DEFAULT_MAJOR_KEYS[pc].spelling
  return { pitchClass: pc, name: canonicalName, mode, spelling }
}

/**
 * Parse a single chord token (optionally wrapped in parentheses or followed by comma/semicolon).
 * Returns null if the token is not a valid chord symbol.
 */
export function parseChordSymbol(token: string): ParsedChord | null {
  if (typeof token !== 'string') return null
  if (!token || token.length > 32) return null

  let working = token
  let wrapperPrefix = ''
  let wrapperSuffix = ''

  if (working.startsWith('(') && working.endsWith(')') && working.length > 2) {
    wrapperPrefix = '('
    wrapperSuffix = ')'
    working = working.slice(1, -1)
  } else {
    // Strip trailing punctuation often found in chord charts (e.g. "C,", "G;")
    const trail = /[,;:.!]+$/.exec(working)
    if (trail) {
      wrapperSuffix = trail[0]
      working = working.slice(0, -trail[0].length)
    }
  }

  if (!working || working.length > 24) return null
  // Reject lowercase roots explicitly (e.g., "am", "c", "fine")
  if (!/^[A-G]/.test(working)) return null

  // Reject pure "N.C." etc.
  if (/^N\.?C\.?$/i.test(working)) return null

  const match = CHORD_CORE_RE.exec(working)
  if (!match) return null

  const rootLetter = match[1]
  const rootAccidental = match[2]
  const quality = match[3] || ''
  const bassLetter = match[4] || null
  const bassAccidental = match[5] ?? null

  const rootBase = LETTER_TO_PC[rootLetter]
  const rootOff = ACCIDENTAL_OFFSET[rootAccidental]
  if (rootBase === undefined || rootOff === undefined) return null

  // Validate quality suffix strictly
  if (quality && !isValidChordSuffix(quality)) {
    return null
  }

  let bassPitchClass: number | null = null
  if (bassLetter !== null) {
    const bBase = LETTER_TO_PC[bassLetter]
    const bOff = ACCIDENTAL_OFFSET[bassAccidental || '']
    if (bBase === undefined || bOff === undefined) return null
    bassPitchClass = normalizeMod12(bBase + bOff)
  }

  return {
    raw: token,
    rootLetter,
    rootAccidental,
    rootPitchClass: normalizeMod12(rootBase + rootOff),
    quality,
    bassLetter,
    bassAccidental,
    bassPitchClass,
    wrapperPrefix,
    wrapperSuffix,
  }
}

const SUFFIX_VALIDATOR_RE =
  /^(?:(?:maj|min|m|M|Δ|△|dim|°|o|ø|aug|\+|-)?(?:(?:6\/9|69|13|11|9|7|6|5|4|2)?)(?:(?:sus[24]?|add(?:2|4|6|9|11|13)|no[35]|omit[35]|alt|maj[79]|M[79]|Δ[79]?|△[79]?|dim7?|aug|[(]?[#b♯♭](?:5|9|11|13)[)]?|[(]add(?:2|4|9|11)[)]|[(]sus[24]?[)]|[(]no[35][)]|[(]omit[35][)]|\/(?:6|9|11|13))*))$/

function isValidChordSuffix(suffix: string): boolean {
  if (!suffix) return true
  if (suffix.length > 16) return false
  if (suffix.endsWith('/') || suffix.startsWith('/')) return false
  if (!CHORD_QUALITY_RE.test(suffix) && !SUFFIX_VALIDATOR_RE.test(suffix)) return false
  return SUFFIX_VALIDATOR_RE.test(suffix)
}

function getSpellingForSemitoneShift(
  preference: AccidentalPreference,
  targetKey: KeySignature | null,
  sourceKey: KeySignature | null,
  rawChords: readonly ParsedChord[],
): NoteSpelling {
  if (preference === 'sharp' || preference === 'flat') return preference
  if (targetKey) return targetKey.spelling
  if (sourceKey) return sourceKey.spelling
  // Infer from existing chords if they predominantly use flats
  let flatCount = 0
  let sharpCount = 0
  for (const ch of rawChords) {
    if (ch.rootAccidental.includes('b') || ch.rootAccidental.includes('♭')) flatCount++
    if (ch.rootAccidental.includes('#') || ch.rootAccidental.includes('♯')) sharpCount++
    if (ch.bassAccidental && (ch.bassAccidental.includes('b') || ch.bassAccidental.includes('♭'))) flatCount++
    if (ch.bassAccidental && (ch.bassAccidental.includes('#') || ch.bassAccidental.includes('♯'))) sharpCount++
  }
  if (flatCount > sharpCount) return 'flat'
  return 'sharp'
}

export function transposeParsedChord(
  chord: ParsedChord,
  semitones: number,
  spelling: NoteSpelling,
  useUnicodeAccidentals = false,
): string {
  const shift = normalizeMod12(Math.round(semitones))
  const newRootPc = normalizeMod12(chord.rootPitchClass + shift)
  const rootName = pitchClassToName(newRootPc, spelling, useUnicodeAccidentals)
  const qualityText = useUnicodeAccidentals
    ? chord.quality.replace(/#/g, '♯').replace(/b/g, '♭')
    : chord.quality.replace(/♯/g, '#').replace(/♭/g, 'b')

  let bassPart = ''
  if (chord.bassPitchClass !== null) {
    const newBassPc = normalizeMod12(chord.bassPitchClass + shift)
    bassPart = `/${pitchClassToName(newBassPc, spelling, useUnicodeAccidentals)}`
  }

  return `${chord.wrapperPrefix}${rootName}${qualityText}${bassPart}${chord.wrapperSuffix}`
}

export function transposeChordSymbol(
  symbol: string,
  semitones: number,
  options?: { spelling?: AccidentalPreference; useUnicodeAccidentals?: boolean },
): string | null {
  if (!Number.isFinite(semitones)) return null
  const parsed = parseChordSymbol(symbol)
  if (!parsed) return null
  const pref = options?.spelling ?? 'auto'
  const spelling: NoteSpelling =
    pref === 'auto'
      ? parsed.rootAccidental.includes('b') || parsed.rootAccidental.includes('♭')
        ? 'flat'
        : 'sharp'
      : pref
  return transposeParsedChord(parsed, semitones, spelling, options?.useUnicodeAccidentals ?? false)
}

function classifyQualityKind(quality: string): 'major' | 'minor' | 'dim' | 'aug' {
  const q = quality.trim()
  if (/^(?:dim|°|o|ø|m7b5|min7b5|m7♭5|-7b5)/i.test(q)) return 'dim'
  if (/^(?:aug|\+)/i.test(q)) return 'aug'
  if (/^(?:m(?!aj)|min|-)/.test(q)) return 'minor'
  return 'major'
}

export function detectKeysFromChords(chords: readonly ParsedChord[]): readonly KeyDetectionCandidate[] {
  if (chords.length === 0) return []

  const first = chords[0]
  const last = chords[chords.length - 1]
  const candidates: KeyDetectionCandidate[] = []

  const evaluateKey = (key: KeySignature) => {
    const offsets: readonly number[] = key.mode === 'major' ? MAJOR_SCALE_OFFSETS : MINOR_SCALE_OFFSETS
    const expectedKinds: readonly ('major' | 'minor' | 'dim')[] =
      key.mode === 'major'
        ? ['major', 'minor', 'minor', 'major', 'major', 'minor', 'dim']
        : ['minor', 'dim', 'major', 'minor', 'minor', 'major', 'major']

    let score = 0
    for (const ch of chords) {
      const degreePc = normalizeMod12(ch.rootPitchClass - key.pitchClass)
      const degIdx = offsets.indexOf(degreePc)
      const kind = classifyQualityKind(ch.quality)
      if (degIdx !== -1) {
        score += 2
        if (expectedKinds[degIdx] === kind) {
          score += 2
        } else if (key.mode === 'minor' && degIdx === 4 && kind === 'major') {
          // Harmonic minor dominant V chord (e.g., E/E7 in Am)
          score += 2.2
        } else if (degIdx === 0 && kind === expectedKinds[0]) {
          score += 1
        }
        // Tonic / subdominant / dominant weight
        if (degIdx === 0 || degIdx === 3 || degIdx === 4) score += 0.5
      } else {
        score -= 1.2
      }
    }

    // Bonus for starting or ending on tonic
    if (first && first.rootPitchClass === key.pitchClass && classifyQualityKind(first.quality) === key.mode) {
      score += 2.2
    }
    if (last && last.rootPitchClass === key.pitchClass && classifyQualityKind(last.quality) === key.mode) {
      score += 2.8
    }

    candidates.push({ key, score, confidence: 0 })
  }

  for (const k of DEFAULT_MAJOR_KEYS) evaluateKey(k)
  for (const k of DEFAULT_MINOR_KEYS) evaluateKey(k)

  candidates.sort((a, b) => b.score - a.score)
  const topScore = candidates[0]?.score ?? 0
  const maxPossible = chords.length * 4.5 + 5
  return candidates.slice(0, 5).map(c => ({
    ...c,
    confidence: Math.max(0, Math.min(1, topScore <= 0 ? 0 : c.score / Math.max(maxPossible, topScore))),
  }))
}

function isChordLine(line: string): { isChord: boolean; labelPrefix: string; body: string } {
  const trimmed = line.trim()
  if (!trimmed) return { isChord: false, labelPrefix: '', body: line }

  let labelPrefix = ''
  let body = line
  const labelMatch = SECTION_LABEL_RE.exec(line.trimStart())
  if (labelMatch) {
    const leadingSpaces = line.length - line.trimStart().length
    const cut = leadingSpaces + labelMatch[0].length
    labelPrefix = line.slice(0, cut)
    body = line.slice(cut)
  }

  const rawTokens = body.trim().split(/\s+/).filter(Boolean)
  if (rawTokens.length === 0) return { isChord: false, labelPrefix, body }

  let chordCount = 0
  for (const tok of rawTokens) {
    if (BAR_MARKER_RE.test(tok)) continue
    if (parseChordSymbol(tok)) {
      chordCount++
      continue
    }
    // Any unrecognized non-marker token marks this as a lyric line
    return { isChord: false, labelPrefix: '', body: line }
  }

  if (chordCount === 0) return { isChord: false, labelPrefix: '', body: line }

  // Extra guard: a single standalone "A" on a line could be an English lyric or chord;
  // allow single chords cleanly when uppercase with length <= 1 only if the whole line has no trailing lowercase text (already guaranteed).
  return { isChord: true, labelPrefix, body }
}

/**
 * Scan raw input text to collect all parseable chords (from both bracket and chord-over-lyric lines)
 * without transposing.
 */
export function extractChordsFromText(text: string): readonly ParsedChord[] {
  if (typeof text !== 'string' || !text) return []
  const result: ParsedChord[] = []
  const lines = text.split(/\r?\n/)
  for (const line of lines) {
    if (!line.trim()) continue
    if (/\[[^\]]+\]/.test(line)) {
      const bracketRe = /\[([^\]]+)\]/g
      let m: RegExpExecArray | null
      while ((m = bracketRe.exec(line)) !== null) {
        const inner = m[1].trim()
        const parsed = parseChordSymbol(inner)
        if (parsed) result.push(parsed)
      }
      continue
    }
    const info = isChordLine(line)
    if (info.isChord) {
      const parts = info.body.split(/(\s+)/)
      for (const p of parts) {
        if (!p || /^\s+$/.test(p) || BAR_MARKER_RE.test(p)) continue
        const parsed = parseChordSymbol(p)
        if (parsed) result.push(parsed)
      }
    }
  }
  return result
}

export function transposeSongText(text: string, options: TransposeOptions): TransposeResult {
  const safeInput = typeof text === 'string' ? text : ''
  const semitones = options?.semitones
  if (typeof text !== 'string') {
    return {
      ok: false,
      error: 'invalid-input',
      input: '',
      output: '',
      semitones: 0,
      resolvedSpelling: 'sharp',
      lines: [],
      chordCount: 0,
      skippedBracketCount: 0,
      uniqueChords: [],
      detectedSourceKey: null,
      inferredTargetKey: null,
    }
  }
  if (!Number.isFinite(semitones)) {
    return {
      ok: false,
      error: 'non-finite-semitones',
      input: safeInput,
      output: safeInput,
      semitones: 0,
      resolvedSpelling: 'sharp',
      lines: [],
      chordCount: 0,
      skippedBracketCount: 0,
      uniqueChords: [],
      detectedSourceKey: null,
      inferredTargetKey: null,
    }
  }

  const normalizedShift = Math.round(semitones)
  const useUnicode = Boolean(options.useUnicodeAccidentals)
  const preserveAlignment = options.preserveAlignment ?? true
  const rawChords = extractChordsFromText(safeInput)
  const detectedCandidates = detectKeysFromChords(rawChords)
  const detectedSourceKey = detectedCandidates[0] ?? null
  const explicitSourceKey = parseKeySignature(options.sourceKey)
  const explicitTargetKey = parseKeySignature(options.targetKey)

  const effectiveSourceKey = explicitSourceKey ?? detectedSourceKey?.key ?? null
  const inferredTargetKey: KeySignature | null = explicitTargetKey
    ? explicitTargetKey
    : effectiveSourceKey
      ? getKeyForPitchClass(
          normalizeMod12(effectiveSourceKey.pitchClass + normalizedShift),
          effectiveSourceKey.mode,
          options.spelling ?? 'auto',
        )
      : null

  const resolvedSpelling: NoteSpelling =
    options.spelling && options.spelling !== 'auto'
      ? options.spelling
      : normalizedShift === 0 && !explicitTargetKey
        ? getSpellingForSemitoneShift('auto', null, null, rawChords)
        : getSpellingForSemitoneShift('auto', inferredTargetKey, effectiveSourceKey, rawChords)

  const rawLines = safeInput.split(/\r?\n/)
  const outLines: TransposeLine[] = []
  const uniqueMap = new Map<string, TransposedChordMapping>()
  let totalChords = 0
  let skippedBracketCount = 0

  const recordMapping = (original: string, transposed: string, rootPc: number, targetPc: number) => {
    const existing = uniqueMap.get(original)
    if (existing) {
      uniqueMap.set(original, { ...existing, count: existing.count + 1 })
    } else {
      uniqueMap.set(original, {
        original,
        transposed,
        rootPitchClass: rootPc,
        targetRootPitchClass: targetPc,
        count: 1,
      })
    }
  }

  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      outLines.push({
        kind: 'empty',
        raw: rawLine,
        output: rawLine,
        tokens: [{ text: rawLine, isChord: false }],
        chordCount: 0,
      })
      continue
    }

    // Format 1: Inline bracket notation `[C]Twinkle [F]twinkle`
    if (/\[[^\]]+\]/.test(rawLine)) {
      const tokens: TransposeLineToken[] = []
      const bracketRe = /\[([^\]]+)\]/g
      let lastIndex = 0
      let lineChords = 0
      let m: RegExpExecArray | null

      while ((m = bracketRe.exec(rawLine)) !== null) {
        if (m.index > lastIndex) {
          tokens.push({ text: rawLine.slice(lastIndex, m.index), isChord: false })
        }
        const inner = m[1]
        const trimmedInner = inner.trim()
        const parsed = parseChordSymbol(trimmedInner)
        if (parsed) {
          const leading = inner.slice(0, inner.indexOf(trimmedInner))
          const trailing = inner.slice(inner.indexOf(trimmedInner) + trimmedInner.length)
          const transposed =
            normalizedShift === 0 && (!options.spelling || options.spelling === 'auto') && !explicitTargetKey
              ? useUnicode
                ? formatAccidentalGlyph(trimmedInner, true)
                : trimmedInner
              : transposeParsedChord(parsed, normalizedShift, resolvedSpelling, useUnicode)
          const targetPc = normalizeMod12(parsed.rootPitchClass + normalizedShift)
          tokens.push({ text: `[${leading}${transposed}${trailing}]`, isChord: true, original: trimmedInner })
          recordMapping(trimmedInner, transposed, parsed.rootPitchClass, targetPc)
          lineChords++
          totalChords++
        } else {
          tokens.push({ text: m[0], isChord: false })
          skippedBracketCount++
        }
        lastIndex = m.index + m[0].length
      }

      if (lastIndex < rawLine.length) {
        tokens.push({ text: rawLine.slice(lastIndex), isChord: false })
      }

      outLines.push({
        kind: lineChords > 0 ? 'bracket' : 'lyric',
        raw: rawLine,
        output: tokens.map(t => t.text).join(''),
        tokens,
        chordCount: lineChords,
      })
      continue
    }

    // Format 2: Chord-over-lyric line
    const info = isChordLine(rawLine)
    if (info.isChord) {
      const tokens: TransposeLineToken[] = []
      if (info.labelPrefix) {
        tokens.push({ text: info.labelPrefix, isChord: false })
      }
      const parts = info.body.split(/(\s+)/)
      let lineChords = 0
      let pendingDelta = 0

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i]
        if (!part) continue

        if (/^\s+$/.test(part)) {
          if (preserveAlignment && pendingDelta !== 0 && i < parts.length - 1) {
            const adjustedLen = Math.max(1, part.length - pendingDelta)
            tokens.push({ text: ' '.repeat(adjustedLen), isChord: false })
            pendingDelta = 0
          } else {
            tokens.push({ text: part, isChord: false })
          }
          continue
        }

        if (BAR_MARKER_RE.test(part)) {
          tokens.push({ text: part, isChord: false })
          continue
        }

        const parsed = parseChordSymbol(part)
        if (parsed) {
          const transposed =
            normalizedShift === 0 && (!options.spelling || options.spelling === 'auto') && !explicitTargetKey
              ? useUnicode
                ? formatAccidentalGlyph(part, true)
                : part
              : transposeParsedChord(parsed, normalizedShift, resolvedSpelling, useUnicode)
          const targetPc = normalizeMod12(parsed.rootPitchClass + normalizedShift)
          tokens.push({ text: transposed, isChord: true, original: part })
          recordMapping(part, transposed, parsed.rootPitchClass, targetPc)
          pendingDelta += transposed.length - part.length
          lineChords++
          totalChords++
        } else {
          tokens.push({ text: part, isChord: false })
        }
      }

      outLines.push({
        kind: 'chord-line',
        raw: rawLine,
        output: tokens.map(t => t.text).join(''),
        tokens,
        chordCount: lineChords,
      })
      continue
    }

    // Plain lyric line — keep untouched
    outLines.push({
      kind: 'lyric',
      raw: rawLine,
      output: rawLine,
      tokens: [{ text: rawLine, isChord: false }],
      chordCount: 0,
    })
  }

  return {
    ok: true,
    input: safeInput,
    output: outLines.map(l => l.output).join('\n'),
    semitones: normalizedShift,
    resolvedSpelling,
    lines: outLines,
    chordCount: totalChords,
    skippedBracketCount,
    uniqueChords: Array.from(uniqueMap.values()),
    detectedSourceKey,
    inferredTargetKey,
  }
}

export function getKeyForPitchClass(
  pitchClass: number,
  mode: KeyMode,
  preference: AccidentalPreference = 'auto',
): KeySignature {
  const pc = normalizeMod12(Math.round(pitchClass))
  if (preference === 'flat') {
    const name = `${FLAT_NAMES[pc]}${mode === 'minor' ? 'm' : ''}`
    return { pitchClass: pc, name, mode, spelling: 'flat' }
  }
  if (preference === 'sharp') {
    const name = `${SHARP_NAMES[pc]}${mode === 'minor' ? 'm' : ''}`
    return { pitchClass: pc, name, mode, spelling: 'sharp' }
  }
  return mode === 'minor' ? DEFAULT_MINOR_KEYS[pc] : DEFAULT_MAJOR_KEYS[pc]
}

export function computeSemitoneDiff(fromKeyName: string, toKeyName: string): number | null {
  const from = parseKeySignature(fromKeyName)
  const to = parseKeySignature(toKeyName)
  if (!from || !to) return null
  const raw = normalizeMod12(to.pitchClass - from.pitchClass)
  return raw > 6 ? raw - 12 : raw
}

export function computeCapoShapeKey(
  soundingKeyInput: string,
  capoFret: number,
  spelling: AccidentalPreference = 'auto',
): KeySignature | null {
  const sounding = parseKeySignature(soundingKeyInput)
  if (!sounding || !Number.isFinite(capoFret)) return null
  const fret = Math.round(capoFret)
  if (fret < 0 || fret > 11) return null
  const shapePc = normalizeMod12(sounding.pitchClass - fret)
  return getKeyForPitchClass(shapePc, sounding.mode, spelling)
}

export function computeSoundingKeyFromCapo(
  shapeKeyInput: string,
  capoFret: number,
  spelling: AccidentalPreference = 'auto',
): KeySignature | null {
  const shape = parseKeySignature(shapeKeyInput)
  if (!shape || !Number.isFinite(capoFret)) return null
  const fret = Math.round(capoFret)
  if (fret < 0 || fret > 11) return null
  const soundingPc = normalizeMod12(shape.pitchClass + fret)
  return getKeyForPitchClass(soundingPc, shape.mode, spelling)
}

function buildDiatonicPreview(key: KeySignature, useUnicode = false): readonly string[] {
  const offsets = key.mode === 'major' ? MAJOR_SCALE_OFFSETS : MINOR_SCALE_OFFSETS
  const indices = key.mode === 'major' ? [0, 3, 4, 5] : [0, 3, 4, 5]
  const suffixes = key.mode === 'major' ? ['', '', '', 'm'] : ['m', 'm', 'm', '']
  return indices.map((degIdx, i) => {
    const pc = normalizeMod12(key.pitchClass + offsets[degIdx])
    return `${pitchClassToName(pc, key.spelling, useUnicode)}${suffixes[i]}`
  })
}

export function buildCapoChart(
  soundingKeyInput: string,
  spelling: AccidentalPreference = 'auto',
  useUnicode = false,
): readonly CapoRow[] {
  const sounding = parseKeySignature(soundingKeyInput)
  if (!sounding) return []
  const rows: CapoRow[] = []
  for (let fret = 0; fret <= 11; fret++) {
    const shapePc = normalizeMod12(sounding.pitchClass - fret)
    const shapeKey = getKeyForPitchClass(shapePc, sounding.mode, spelling)
    const friendly =
      sounding.mode === 'major'
        ? FRIENDLY_MAJOR_PCS.has(shapeKey.pitchClass)
        : FRIENDLY_MINOR_PCS.has(shapeKey.pitchClass)
    rows.push({
      capoFret: fret,
      soundingKey: sounding,
      shapeKey,
      semitoneShiftForShapes: fret === 0 ? 0 : -fret,
      friendly,
      sampleProgression: buildDiatonicPreview(shapeKey, useUnicode),
    })
  }
  return rows
}

/**
 * Convert a parsed chord (or chord symbol string) into MIDI note numbers for Web Audio audition.
 */
export function chordToMidiNotes(chordOrSymbol: ParsedChord | string, rootOctave = 4): readonly number[] {
  const parsed = typeof chordOrSymbol === 'string' ? parseChordSymbol(chordOrSymbol) : chordOrSymbol
  if (!parsed || !Number.isFinite(rootOctave)) return []
  const clampedOctave = Math.max(2, Math.min(5, Math.round(rootOctave)))
  const rootMidi = (clampedOctave + 1) * 12 + parsed.rootPitchClass
  const q = parsed.quality

  let intervals: number[]
  if (/^(?:dim7|°7|o7)/i.test(q)) {
    intervals = [0, 3, 6, 9]
  } else if (/^(?:ø|m7b5|min7b5|m7♭5|-7b5)/i.test(q)) {
    intervals = [0, 3, 6, 10]
  } else if (/^(?:dim|°|o)/i.test(q)) {
    intervals = [0, 3, 6]
  } else if (/^(?:aug|\+)/i.test(q)) {
    intervals = [0, 4, 8]
  } else if (/^sus2/i.test(q)) {
    intervals = [0, 2, 7]
  } else if (/^sus4|^sus$/i.test(q)) {
    intervals = [0, 5, 7]
  } else if (/^5$/.test(q)) {
    intervals = [0, 7]
  } else if (/^(?:m(?!aj)|min|-)/.test(q)) {
    intervals = [0, 3, 7]
    if (/maj7|Δ|△/i.test(q) || /M7/.test(q)) intervals.push(11)
    else if (/9/.test(q)) intervals.push(10, 14)
    else if (/7/.test(q)) intervals.push(10)
    else if (/6/.test(q)) intervals.push(9)
  } else {
    intervals = [0, 4, 7]
    if (/maj9|Δ9|△9/i.test(q) || /M9/.test(q)) intervals.push(11, 14)
    else if (/maj7|Δ|△/i.test(q) || /M7/.test(q)) intervals.push(11)
    else if (/9/.test(q) && !/add9/i.test(q) && !/6\/9|69/.test(q)) intervals.push(10, 14)
    else if (/13/.test(q)) intervals.push(10, 14, 21)
    else if (/11/.test(q)) intervals.push(10, 14, 17)
    else if (/7/.test(q)) intervals.push(10)
    else if (/6\/9|69/.test(q)) intervals.push(9, 14)
    else if (/6/.test(q)) intervals.push(9)
  }

  if (/add9/i.test(q) && !intervals.includes(14)) intervals.push(14)
  if (/add2/i.test(q) && !intervals.includes(2)) intervals.push(2)
  if (/add4/i.test(q) && !intervals.includes(5)) intervals.push(5)
  if (/add11/i.test(q) && !intervals.includes(17)) intervals.push(17)
  if (/sus4/i.test(q) && !intervals.includes(5)) {
    intervals = intervals.filter(v => v !== 3 && v !== 4)
    intervals.push(5)
  }
  if (/sus2/i.test(q) && !intervals.includes(2)) {
    intervals = intervals.filter(v => v !== 3 && v !== 4)
    intervals.push(2)
  }
  if (/[#♯]5/.test(q)) {
    intervals = intervals.map(v => (v === 7 ? 8 : v))
  } else if (/[b♭]5/.test(q)) {
    intervals = intervals.map(v => (v === 7 ? 6 : v))
  }

  const notes = new Set<number>()
  if (parsed.bassPitchClass !== null) {
    // Place slash bass note below the root
    let bassMidi = clampedOctave * 12 + parsed.bassPitchClass
    if (bassMidi >= rootMidi) bassMidi -= 12
    notes.add(bassMidi)
  } else {
    notes.add(rootMidi - 12)
  }
  for (const off of intervals) {
    notes.add(rootMidi + off)
  }

  return Array.from(notes).sort((a, b) => a - b)
}

export function midiToFreq(midi: number, a4Hz = 440): number {
  if (!Number.isFinite(midi) || !Number.isFinite(a4Hz) || a4Hz <= 0) return 0
  return a4Hz * Math.pow(2, (midi - 69) / 12)
}

// Public-domain / traditional songs only (zero copyrighted lyrics)
export const SAMPLE_SONGS: readonly SampleSong[] = [
  {
    id: 'twinkle',
    title: {
      'zh-CN': '小星星（公版 · 行上和弦）',
      'en-US': 'Twinkle, Twinkle (PD · Over-lyric)',
      'ja-JP': 'きらきら星（公有 · 歌詞上コード）',
    },
    description: {
      'zh-CN': '经典 C 大调儿歌，演示行首和弦行对齐移调',
      'en-US': 'Classic C major folk tune demonstrating chord-over-lyric alignment',
      'ja-JP': '定番のハ長調の童謡（歌詞上コードの配置を維持して移調）',
    },
    defaultKey: 'C',
    format: 'chord-over-lyric',
    text: [
      'Verse:',
      'C            F      C',
      'Twinkle, twinkle, little star',
      'F     C      G7     C',
      'How I wonder what you are',
      'C     F       C      G',
      'Up above the world so high',
      'C      F      C      G',
      'Like a diamond in the sky',
      'C            F      C',
      'Twinkle, twinkle, little star',
      'F     C      G7     C',
      'How I wonder what you are',
    ].join('\n'),
  },
  {
    id: 'auld-lang-syne',
    title: {
      'zh-CN': '友谊地久天长（公版 · 方括号和弦）',
      'en-US': 'Auld Lang Syne (PD · Bracket)',
      'ja-JP': '蛍の光（公有 · ブラケット形式）',
    },
    description: {
      'zh-CN': '传统苏格兰民歌，F 大调 [F] 方括号行内和弦记法',
      'en-US': 'Traditional Scottish song in F major using inline [F] bracket chords',
      'ja-JP': 'スコットランド民謡（へ長調・[F] ブラケット記法）',
    },
    defaultKey: 'F',
    format: 'bracket',
    text: [
      '[Verse]',
      'Should [F]auld acquaintance [C]be forgot',
      'And [Dm]never brought to [Bb]mind?',
      'Should [F]auld acquaintance [C]be forgot',
      'And [Dm]auld [Bb]lang [C]syne? [F]',
      '',
      '[Chorus]',
      'For [F]auld lang [C]syne, my dear',
      'For [Dm]auld lang [Bb]syne',
      'We’ll [F]take a cup o’ [C]kindness yet',
      'For [Dm]auld [Bb]lang [C]syne [F]',
    ].join('\n'),
  },
  {
    id: 'amazing-grace',
    title: {
      'zh-CN': '奇异恩典（公版 · 含斜杠和弦）',
      'en-US': 'Amazing Grace (PD · Slash chords)',
      'ja-JP': 'アメイジング・グレイス（公有 · オンコード）',
    },
    description: {
      'zh-CN': 'G 大调公版赞美诗，包含 G/B 与 D7 等常用和弦',
      'en-US': 'Public-domain hymn in G major featuring slash chords like G/B',
      'ja-JP': 'ト長調の賛美歌（G/B などの分数コード付き）',
    },
    defaultKey: 'G',
    format: 'chord-over-lyric',
    text: [
      'Verse:',
      'G            G/B     C      G',
      'Amazing grace, how sweet the sound',
      'G            Em     D7',
      'That saved a wretch like me',
      'G            G/B    C       G',
      'I once was lost, but now am found',
      'Em           D7     G',
      'Was blind, but now I see',
    ].join('\n'),
  },
  {
    id: 'pop-progression',
    title: {
      'zh-CN': '常用和弦进行练习谱',
      'en-US': 'Classic Progression Chart',
      'ja-JP': '定番コード進行シート',
    },
    description: {
      'zh-CN': '纯和弦小节谱（含七和弦、挂留与斜杠低音）',
      'en-US': 'Chord-only chart with sevenths, sus4, and slash bass chords',
      'ja-JP': 'セブンス・sus4・オンコード入りのコード譜',
    },
    defaultKey: 'C',
    format: 'chords-only',
    text: [
      'Intro: | C | G/B | Am7 | Fadd9 |',
      'Verse: | C | Em7 | Fmaj7 | G7sus4 G7 |',
      'Chorus: | F | G | Em7 | Am7 | Dm7 | G7 | C | C |',
    ].join('\n'),
  },
]
