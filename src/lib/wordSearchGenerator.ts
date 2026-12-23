export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type WordSearchDirection = 'E' | 'W' | 'S' | 'N' | 'SE' | 'SW' | 'NE' | 'NW'

export type WordSearchDifficulty = 'easy' | 'medium' | 'hard'

export const ALLOWED_GRID_SIZES = [8, 10, 12, 15, 18, 20] as const
export type AllowedGridSize = (typeof ALLOWED_GRID_SIZES)[number]

export const DEFAULT_GRID_SIZE: AllowedGridSize = 12
export const MIN_GRID_SIZE = 6
export const MAX_GRID_SIZE = 24
export const MIN_WORD_LENGTH = 2
export const MAX_WORDS = 40
export const DEFAULT_MAX_ATTEMPTS = 50
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export interface DirectionVector {
  dr: number
  dc: number
  arrow: string
}

export const DIRECTION_VECTORS: Record<WordSearchDirection, DirectionVector> = {
  E: { dr: 0, dc: 1, arrow: '→' },
  W: { dr: 0, dc: -1, arrow: '←' },
  S: { dr: 1, dc: 0, arrow: '↓' },
  N: { dr: -1, dc: 0, arrow: '↑' },
  SE: { dr: 1, dc: 1, arrow: '↘' },
  SW: { dr: 1, dc: -1, arrow: '↙' },
  NE: { dr: -1, dc: 1, arrow: '↗' },
  NW: { dr: -1, dc: -1, arrow: '↖' },
}

export const ALL_DIRECTIONS: readonly WordSearchDirection[] = [
  'E',
  'W',
  'S',
  'N',
  'SE',
  'SW',
  'NE',
  'NW',
]

export const DIFFICULTY_DIRECTIONS: Record<WordSearchDifficulty, readonly WordSearchDirection[]> = {
  easy: ['E', 'S'],
  medium: ['E', 'S', 'SE'],
  hard: ['E', 'W', 'S', 'N', 'SE', 'SW', 'NE', 'NW'],
}

export type InvalidWordReason = 'invalid_chars' | 'too_short' | 'too_long'

export interface InvalidWordEntry {
  raw: string
  reason: InvalidWordReason
}

export interface ParsedWordList {
  words: string[]
  emptyCount: number
  duplicates: string[]
  invalid: InvalidWordEntry[]
}

export interface GridCoordinate {
  row: number
  col: number
}

export interface PlacedWord {
  word: string
  startRow: number
  startCol: number
  endRow: number
  endCol: number
  direction: WordSearchDirection
  dr: number
  dc: number
  cells: GridCoordinate[]
}

export interface WordSearchPuzzle {
  title: string
  size: number
  difficulty: WordSearchDifficulty
  directions: WordSearchDirection[]
  grid: string[][]
  placements: PlacedWord[]
  words: string[]
  fillerCount: number
  overlapCount: number
  attemptsUsed: number
}

export type WordSearchErrorCode =
  | 'empty_list'
  | 'invalid_grid_size'
  | 'invalid_directions'
  | 'invalid_words'
  | 'word_too_long'
  | 'too_many_words'
  | 'placement_failed'

export interface WordSearchErrorDetail {
  count?: number
  min?: number
  max?: number
  gridSize?: number
  word?: string
  invalid?: InvalidWordEntry[]
  duplicates?: string[]
  attempts?: number
}

export interface GenerateWordSearchResult {
  ok: boolean
  puzzle?: WordSearchPuzzle
  error?: WordSearchErrorCode
  errorDetail?: WordSearchErrorDetail
}

export interface GenerateWordSearchOptions {
  gridSize?: number
  difficulty?: WordSearchDifficulty
  directions?: WordSearchDirection[]
  title?: string
  maxAttempts?: number
  rng?: () => number
}

export interface WordSearchPreset {
  id: string
  labels: Record<SupportedLocale, string>
  words: string[]
  defaultSize: AllowedGridSize
}

export const WORD_SEARCH_PRESETS: readonly WordSearchPreset[] = [
  {
    id: 'animals',
    labels: {
      'zh-CN': '动物',
      'en-US': 'Animals',
      'ja-JP': '動物',
    },
    defaultSize: 12,
    words: [
      'TIGER',
      'PANDA',
      'DOLPHIN',
      'EAGLE',
      'RABBIT',
      'GIRAFFE',
      'PENGUIN',
      'KOALA',
      'WOLF',
      'ZEBRA',
    ],
  },
  {
    id: 'tech',
    labels: {
      'zh-CN': '编程',
      'en-US': 'Coding',
      'ja-JP': 'プログラミング',
    },
    defaultSize: 12,
    words: [
      'ARRAY',
      'BINARY',
      'CACHE',
      'DEBUG',
      'FILTER',
      'KERNEL',
      'MODULE',
      'PARSER',
      'ROUTER',
      'SYNTAX',
      'TOKEN',
    ],
  },
  {
    id: 'space',
    labels: {
      'zh-CN': '太空',
      'en-US': 'Space',
      'ja-JP': '宇宙',
    },
    defaultSize: 12,
    words: [
      'COMET',
      'GALAXY',
      'METEOR',
      'NEBULA',
      'ORBIT',
      'PLANET',
      'PULSAR',
      'ROCKET',
      'SATURN',
      'STAR',
    ],
  },
  {
    id: 'fruits',
    labels: {
      'zh-CN': '水果',
      'en-US': 'Fruits',
      'ja-JP': '果物',
    },
    defaultSize: 10,
    words: ['APPLE', 'BANANA', 'CHERRY', 'GRAPE', 'LEMON', 'MANGO', 'ORANGE', 'PEACH', 'PEAR'],
  },
]

export function defaultCryptoRng(): number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    cryptoObj.getRandomValues(buf)
    return buf[0] / 0x100000000
  }
  return Math.random()
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
  }
}

function randomInt(maxExclusive: number, rng: () => number): number {
  if (maxExclusive <= 0) return 0
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.9999999999999999) : 0
  return Math.floor(clamped * maxExclusive)
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng)
    const tmp = items[i]
    items[i] = items[j]
    items[j] = tmp
  }
  return items
}

export function parseWordList(input: string | readonly string[], gridSize?: number): ParsedWordList {
  const rawTokens = Array.isArray(input)
    ? input.map(v => String(v ?? ''))
    : String(input ?? '').split(/[\r\n,;，；\t]+/)

  const words: string[] = []
  const seen = new Set<string>()
  const duplicates: string[] = []
  const invalid: InvalidWordEntry[] = []
  let emptyCount = 0

  for (const rawToken of rawTokens) {
    const trimmed = rawToken.trim()
    if (!trimmed) {
      emptyCount++
      continue
    }
    if (!/^[A-Za-z]+$/.test(trimmed)) {
      invalid.push({ raw: trimmed, reason: 'invalid_chars' })
      continue
    }
    const upper = trimmed.toUpperCase()
    if (upper.length < MIN_WORD_LENGTH) {
      invalid.push({ raw: trimmed, reason: 'too_short' })
      continue
    }
    if (gridSize !== undefined && upper.length > gridSize) {
      invalid.push({ raw: trimmed, reason: 'too_long' })
      continue
    }
    if (seen.has(upper)) {
      duplicates.push(upper)
      continue
    }
    seen.add(upper)
    words.push(upper)
  }

  return { words, emptyCount, duplicates, invalid }
}

interface CandidatePlacement {
  startRow: number
  startCol: number
  direction: WordSearchDirection
  overlaps: number
}

function findValidCandidates(
  grid: string[][],
  word: string,
  directions: readonly WordSearchDirection[]
): CandidatePlacement[] {
  const size = grid.length
  const len = word.length
  const candidates: CandidatePlacement[] = []

  for (const direction of directions) {
    const { dr, dc } = DIRECTION_VECTORS[direction]
    for (let row = 0; row < size; row++) {
      const endRow = row + dr * (len - 1)
      if (endRow < 0 || endRow >= size) continue

      for (let col = 0; col < size; col++) {
        const endCol = col + dc * (len - 1)
        if (endCol < 0 || endCol >= size) continue

        let fits = true
        let overlaps = 0
        for (let i = 0; i < len; i++) {
          const ch = grid[row + dr * i][col + dc * i]
          if (ch === '') continue
          if (ch === word[i]) {
            overlaps++
          } else {
            fits = false
            break
          }
        }

        if (fits) {
          candidates.push({ startRow: row, startCol: col, direction, overlaps })
        }
      }
    }
  }

  return candidates
}

function placeWord(
  grid: string[][],
  word: string,
  candidate: CandidatePlacement
): PlacedWord {
  const { dr, dc } = DIRECTION_VECTORS[candidate.direction]
  const cells: GridCoordinate[] = []

  for (let i = 0; i < word.length; i++) {
    const row = candidate.startRow + dr * i
    const col = candidate.startCol + dc * i
    grid[row][col] = word[i]
    cells.push({ row, col })
  }

  const last = cells[cells.length - 1]
  return {
    word,
    startRow: candidate.startRow,
    startCol: candidate.startCol,
    endRow: last.row,
    endCol: last.col,
    direction: candidate.direction,
    dr,
    dc,
    cells,
  }
}

export function readWordFromGrid(grid: readonly (readonly string[])[], placement: PlacedWord): string {
  const chars: string[] = []
  for (let i = 0; i < placement.word.length; i++) {
    const row = placement.startRow + placement.dr * i
    const col = placement.startCol + placement.dc * i
    chars.push(grid[row]?.[col] ?? '')
  }
  return chars.join('')
}

export function generateWordSearch(
  input: string | readonly string[],
  options: GenerateWordSearchOptions = {}
): GenerateWordSearchResult {
  const gridSize = options.gridSize ?? DEFAULT_GRID_SIZE
  if (!Number.isInteger(gridSize) || gridSize < MIN_GRID_SIZE || gridSize > MAX_GRID_SIZE) {
    return {
      ok: false,
      error: 'invalid_grid_size',
      errorDetail: { gridSize, min: MIN_GRID_SIZE, max: MAX_GRID_SIZE },
    }
  }

  const difficulty: WordSearchDifficulty = options.difficulty ?? 'medium'
  const rawDirections = options.directions ?? DIFFICULTY_DIRECTIONS[difficulty]
  const validDirections = Array.from(
    new Set(rawDirections.filter((d): d is WordSearchDirection => d in DIRECTION_VECTORS))
  )
  if (validDirections.length === 0) {
    return { ok: false, error: 'invalid_directions' }
  }

  const parsed = parseWordList(input, gridSize)
  const nonLengthInvalid = parsed.invalid.filter(item => item.reason !== 'too_long')
  if (nonLengthInvalid.length > 0) {
    return {
      ok: false,
      error: 'invalid_words',
      errorDetail: {
        invalid: parsed.invalid,
        word: nonLengthInvalid[0].raw,
        count: nonLengthInvalid.length,
      },
    }
  }

  const tooLongInvalid = parsed.invalid.filter(item => item.reason === 'too_long')
  if (tooLongInvalid.length > 0) {
    return {
      ok: false,
      error: 'word_too_long',
      errorDetail: {
        invalid: parsed.invalid,
        word: tooLongInvalid[0].raw,
        count: tooLongInvalid.length,
        gridSize,
      },
    }
  }

  if (parsed.words.length === 0) {
    return { ok: false, error: 'empty_list' }
  }

  if (parsed.words.length > MAX_WORDS) {
    return {
      ok: false,
      error: 'too_many_words',
      errorDetail: { count: parsed.words.length, max: MAX_WORDS },
    }
  }

  const rng = options.rng ?? defaultCryptoRng
  const maxAttempts = Math.max(1, Math.floor(options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS))
  const words = parsed.words
  const originalOrder = new Map<string, number>()
  words.forEach((w, idx) => originalOrder.set(w, idx))

  let lastFailedWord = words[0]

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const grid: string[][] = Array.from({ length: gridSize }, () => Array(gridSize).fill(''))
    const placed: PlacedWord[] = []
    let overlapCount = 0

    // Shuffle first so equal-length words vary their order, then sort longest-first.
    const sortedWords = shuffleInPlace([...words], rng).sort((a, b) => b.length - a.length)
    let failed = false

    for (const word of sortedWords) {
      const candidates = findValidCandidates(grid, word, validDirections)
      if (candidates.length === 0) {
        lastFailedWord = word
        failed = true
        break
      }

      const overlapping = candidates.filter(c => c.overlaps > 0)
      const useOverlap = overlapping.length > 0 && rng() < 0.7
      const pool = useOverlap ? overlapping : candidates
      const chosen = pool[randomInt(pool.length, rng)]
      overlapCount += chosen.overlaps
      placed.push(placeWord(grid, word, chosen))
    }

    if (failed) continue

    let fillerCount = 0
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        if (grid[r][c] === '') {
          grid[r][c] = ALPHABET[randomInt(ALPHABET.length, rng)]
          fillerCount++
        }
      }
    }

    placed.sort((a, b) => (originalOrder.get(a.word) ?? 0) - (originalOrder.get(b.word) ?? 0))

    return {
      ok: true,
      puzzle: {
        title: (options.title ?? '').trim(),
        size: gridSize,
        difficulty,
        directions: validDirections,
        grid,
        placements: placed,
        words: [...words],
        fillerCount,
        overlapCount,
        attemptsUsed: attempt,
      },
    }
  }

  return {
    ok: false,
    error: 'placement_failed',
    errorDetail: {
      word: lastFailedWord,
      attempts: maxAttempts,
      gridSize,
      count: words.length,
    },
  }
}

export function serializeAnswerKey(puzzle: WordSearchPuzzle): string {
  const lines = puzzle.placements.map(p => {
    const arrow = DIRECTION_VECTORS[p.direction].arrow
    return `${p.word}: (${p.startRow + 1},${p.startCol + 1}) -> (${p.endRow + 1},${p.endCol + 1}) [${p.direction} ${arrow}]`
  })
  return lines.join('\n')
}

export function serializeWordSearch(
  puzzle: WordSearchPuzzle,
  options: { includeAnswers?: boolean } = {}
): string {
  const header = puzzle.title || `WORD SEARCH (${puzzle.size}x${puzzle.size})`
  const gridLines = puzzle.grid.map(row => row.join(' '))
  const wordLine = puzzle.words.join(', ')

  const sections = [header, '', ...gridLines, '', `WORDS (${puzzle.words.length}):`, wordLine]
  if (options.includeAnswers) {
    sections.push('', 'ANSWER KEY (1-indexed row,col):', serializeAnswerKey(puzzle))
  }
  return sections.join('\n')
}
