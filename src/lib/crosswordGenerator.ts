export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type CrosswordDirection = 'across' | 'down'

export type CrosswordDifficulty = 'easy' | 'medium' | 'hard'

export const ALLOWED_GRID_SIZES = [10, 12, 15, 18, 20] as const
export type AllowedGridSize = (typeof ALLOWED_GRID_SIZES)[number]

export const DEFAULT_GRID_SIZE: AllowedGridSize = 15
export const MIN_GRID_SIZE = 8
export const MAX_GRID_SIZE = 24
export const MIN_WORD_LENGTH = 2
export const MAX_WORDS = 40
export const MAX_CLUE_LENGTH = 200
export const DEFAULT_MAX_ATTEMPTS = 24
export const DEFAULT_TIME_BUDGET_MS = 200

export interface DifficultySpec {
  gridSize: AllowedGridSize
  maxAttempts: number
  timeBudgetMs: number
}

export const DIFFICULTY_SPECS: Record<CrosswordDifficulty, DifficultySpec> = {
  easy: { gridSize: 12, maxAttempts: 18, timeBudgetMs: 150 },
  medium: { gridSize: 15, maxAttempts: 24, timeBudgetMs: 200 },
  hard: { gridSize: 18, maxAttempts: 32, timeBudgetMs: 250 },
}

export const SUPPORTED_DIFFICULTIES: readonly CrosswordDifficulty[] = ['easy', 'medium', 'hard']

export interface CrosswordEntryInput {
  word: string
  clue: string
}

export type InvalidEntryReason =
  | 'missing_separator'
  | 'invalid_chars'
  | 'too_short'
  | 'too_long'
  | 'missing_clue'

export interface InvalidEntry {
  line: number
  raw: string
  reason: InvalidEntryReason
}

export interface ParsedCrosswordInput {
  entries: CrosswordEntryInput[]
  emptyCount: number
  duplicates: string[]
  invalid: InvalidEntry[]
}

export interface PlacedCrosswordEntry {
  number: number
  word: string
  clue: string
  direction: CrosswordDirection
  row: number
  col: number
  length: number
  intersections: number
}

export interface CrosswordCell {
  row: number
  col: number
  letter: string | null
  number: number | null
  acrossNumber: number | null
  downNumber: number | null
}

export interface CrosswordClue {
  number: number
  direction: CrosswordDirection
  clue: string
  length: number
  row: number
  col: number
  answer: string
}

export interface CrosswordPuzzle {
  title: string
  rows: number
  cols: number
  requestedSize: number
  grid: CrosswordCell[][]
  placed: PlacedCrosswordEntry[]
  unplaced: CrosswordEntryInput[]
  clues: {
    across: CrosswordClue[]
    down: CrosswordClue[]
  }
  intersectionCount: number
  connected: boolean
  attemptsUsed: number
}

export type CrosswordErrorCode =
  | 'empty_list'
  | 'invalid_grid_size'
  | 'no_valid_entries'
  | 'generation_failed'

export interface GenerateCrosswordOptions {
  title?: string
  gridSize?: number
  difficulty?: CrosswordDifficulty
  maxAttempts?: number
  timeBudgetMs?: number
  rng?: () => number
}

export interface GenerateCrosswordResult {
  ok: boolean
  puzzle?: CrosswordPuzzle
  error?: CrosswordErrorCode
  parsed?: ParsedCrosswordInput
}

export type CellCheckStatus = 'correct' | 'wrong' | 'empty'

export interface CrosswordCheckResult {
  totalCells: number
  filledCells: number
  correctCells: number
  wrongCells: number
  emptyCells: number
  isComplete: boolean
  isAllCorrect: boolean
  cellResults: Record<string, CellCheckStatus>
}

export interface CrosswordHint {
  row: number
  col: number
  letter: string
}

export interface CrosswordPreset {
  id: string
  label: Record<SupportedLocale, string>
  title: Record<SupportedLocale, string>
  input: Record<SupportedLocale, string>
}

export const CROSSWORD_PRESETS: readonly CrosswordPreset[] = [
  {
    id: 'coding',
    label: {
      'zh-CN': '编程基础',
      'en-US': 'Coding Basics',
      'ja-JP': 'プログラミング',
    },
    title: {
      'zh-CN': '编程与网络基础填字',
      'en-US': 'Coding & Web Basics',
      'ja-JP': 'プログラミング基礎クロスワード',
    },
    input: {
      'zh-CN': [
        'ALGORITHM: 解决问题的有序步骤集合',
        'BROWSER: 用于访问网页的客户端软件',
        'COMPILER: 将源代码翻译为机器码的程序',
        'DEBUG: 排查并修复代码错误的过程',
        'FUNCTION: 可复用的代码块',
        'GITHUB: 常用的代码托管与协作平台',
        'JSON: 轻量级数据交换格式',
        'OBJECT: 由属性和方法组成的数据结构',
        'PYTHON: 以简洁语法著称的编程语言',
        'SERVER: 向客户端提供资源的计算机',
        'SYNTAX: 编程语言的书写规则',
        'VARIABLE: 用于存储数据的命名容器',
      ].join('\n'),
      'en-US': [
        'ALGORITHM: Ordered steps to solve a problem',
        'BROWSER: App used to view web pages',
        'COMPILER: Program that translates source code',
        'DEBUG: Process of finding and fixing bugs',
        'FUNCTION: Reusable block of code',
        'GITHUB: Popular code hosting platform',
        'JSON: Lightweight data interchange format',
        'OBJECT: Data structure with properties',
        'PYTHON: Language known for clean syntax',
        'SERVER: Computer serving client requests',
        'SYNTAX: Grammar rules of a language',
        'VARIABLE: Named container storing a value',
      ].join('\n'),
      'ja-JP': [
        'ALGORITHM: 問題を解く手順の集まり',
        'BROWSER: ウェブページを閲覧するソフト',
        'COMPILER: ソースコードを変換するプログラム',
        'DEBUG: バグを見つけて修正する作業',
        'FUNCTION: 再利用できるコードのまとまり',
        'GITHUB: 代表的なコード管理プラットフォーム',
        'JSON: 軽量なデータ交換フォーマット',
        'OBJECT: プロパティを持つデータ構造',
        'PYTHON: 簡潔な文法で人気の言語',
        'SERVER: リクエストに応答するコンピュータ',
        'SYNTAX: プログラミング言語の文法規則',
        'VARIABLE: 値を保持する名前付きの入れ物',
      ].join('\n'),
    },
  },
  {
    id: 'animals',
    label: {
      'zh-CN': '自然动物',
      'en-US': 'Animals',
      'ja-JP': '動物ワールド',
    },
    title: {
      'zh-CN': '趣味动物填字游戏',
      'en-US': 'Fun Animals Crossword',
      'ja-JP': '動物クロスワード',
    },
    input: {
      'zh-CN': [
        'TIGER: 橙黑条纹的大型猫科动物',
        'PANDA: 爱吃竹子的黑白国宝',
        'EAGLE: 视力敏锐的空中猛禽',
        'DOLPHIN: 聪明的海洋哺乳动物',
        'GIRAFFE: 拥有超长脖子的草原动物',
        'PENGUIN: 不会飞但擅长游泳的南极鸟类',
        'RABBIT: 长耳朵爱吃胡萝卜的小动物',
        'TURTLE: 背着坚硬壳的慢行爬行动物',
        'ZEBRA: 全身黑白条纹的非洲马科动物',
        'KOALA: 住在桉树上的澳洲萌宠',
      ].join('\n'),
      'en-US': [
        'TIGER: Striped big cat of Asia',
        'PANDA: Bamboo-eating black and white bear',
        'EAGLE: Sharp-eyed bird of prey',
        'DOLPHIN: Intelligent marine mammal',
        'GIRAFFE: Tallest land animal with a long neck',
        'PENGUIN: Flightless swimming bird',
        'RABBIT: Long-eared mammal that hops',
        'TURTLE: Slow reptile with a hard shell',
        'ZEBRA: Horse relative with black-and-white stripes',
        'KOALA: Tree-dwelling marsupial from Australia',
      ].join('\n'),
      'ja-JP': [
        'TIGER: 縞模様の大型ネコ科の動物',
        'PANDA: 竹を食べる白黒の動物',
        'EAGLE: 視力の鋭い大型の猛禽類',
        'DOLPHIN: 賢い海の哺乳類',
        'GIRAFFE: 首がとても長い草食動物',
        'PENGUIN: 飛べないが泳ぎが得意な鳥',
        'RABBIT: 長い耳で跳ねる小動物',
        'TURTLE: 甲羅を持つ爬虫類',
        'ZEBRA: 白黒の縞があるアフリカの動物',
        'KOALA: ユーカリの木に暮らす有袋類',
      ].join('\n'),
    },
  },
  {
    id: 'daily',
    label: {
      'zh-CN': '日常生活',
      'en-US': 'Daily Life',
      'ja-JP': '日常生活',
    },
    title: {
      'zh-CN': '日常生活词汇填字',
      'en-US': 'Everyday Words Crossword',
      'ja-JP': '日常生活クロスワード',
    },
    input: {
      'zh-CN': [
        'COFFEE: 提神醒脑的深色热饮',
        'KITCHEN: 家里做饭的地方',
        'WINDOW: 透光通风的墙上开口',
        'GARDEN: 种植花草树木的院子',
        'LIBRARY: 可以借阅大量书籍的场所',
        'CLOCK: 显示时间的手表或挂件',
        'BRIDGE: 连接河岸两端的建筑',
        'MARKET: 购买蔬菜水果的市场',
        'BICYCLE: 靠脚蹬前进的两轮代步车',
        'UMBRELLA: 下雨天用来遮雨的工具',
      ].join('\n'),
      'en-US': [
        'COFFEE: Dark morning drink with caffeine',
        'KITCHEN: Room where meals are cooked',
        'WINDOW: Glass opening in a wall for light',
        'GARDEN: Outdoor space for growing plants',
        'LIBRARY: Quiet place to borrow books',
        'CLOCK: Device used to tell time',
        'BRIDGE: Structure built to cross a river',
        'MARKET: Place to buy fresh produce',
        'BICYCLE: Two-wheeled pedal vehicle',
        'UMBRELLA: Folding shield against rain',
      ].join('\n'),
      'ja-JP': [
        'COFFEE: 朝によく飲む黒い飲み物',
        'KITCHEN: 料理をする部屋',
        'WINDOW: 光や風を取り込む壁の開口部',
        'GARDEN: 花や木を育てる屋外スペース',
        'LIBRARY: 本を借りられる静かな施設',
        'CLOCK: 時刻を確認する道具',
        'BRIDGE: 川の両岸を結ぶ構造物',
        'MARKET: 新鮮な食材を買う場所',
        'BICYCLE: ペダルをこいで走る二輪車',
        'UMBRELLA: 雨を防ぐときに差す道具',
      ].join('\n'),
    },
  },
]

const SEPARATORS: readonly (string | RegExp)[] = [
  '\t',
  '|',
  ':',
  '：',
  ';',
  '；',
  /\s+[-–—]\s+/,
  ',',
  '，',
]

export function cellKey(row: number, col: number): string {
  return `${row},${col}`
}

export function defaultRng(): number {
  const g = globalThis as { crypto?: { getRandomValues?: (arr: Uint32Array) => Uint32Array } }
  if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1)
    g.crypto.getRandomValues(buf)
    return buf[0] / 4294967296
  }
  return Math.random()
}

function splitEntryLine(line: string): [string, string] | null {
  for (const sep of SEPARATORS) {
    if (typeof sep === 'string') {
      const idx = line.indexOf(sep)
      if (idx !== -1) {
        return [line.slice(0, idx), line.slice(idx + sep.length)]
      }
    } else {
      const match = sep.exec(line)
      if (match && match.index !== undefined) {
        return [line.slice(0, match.index), line.slice(match.index + match[0].length)]
      }
    }
  }
  return null
}

/**
 * 解析“单词 + 分隔符 + 提示”格式词表：
 * 支持 Tab、|、:、：、;、；、 - 、—、,、， 等分隔符，
 * 自动大写、去重，并报告非法字符、长度越界、缺分隔符或缺提示的行。
 */
export function parseCrosswordInput(
  rawText: string,
  maxWordLength: number = MAX_GRID_SIZE,
): ParsedCrosswordInput {
  const safeLimit =
    typeof maxWordLength === 'number' && Number.isFinite(maxWordLength) && maxWordLength >= MIN_WORD_LENGTH
      ? Math.floor(maxWordLength)
      : MAX_GRID_SIZE

  if (typeof rawText !== 'string') {
    return { entries: [], emptyCount: 0, duplicates: [], invalid: [] }
  }

  const lines = rawText.split(/\r?\n/)
  const entries: CrosswordEntryInput[] = []
  const seen = new Set<string>()
  const duplicates: string[] = []
  const invalid: InvalidEntry[] = []
  let emptyCount = 0

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()
    if (!trimmed) {
      emptyCount++
      continue
    }

    const parts = splitEntryLine(trimmed)
    if (!parts) {
      invalid.push({ line: i + 1, raw: trimmed, reason: 'missing_separator' })
      continue
    }

    const rawWord = parts[0].trim()
    const rawClue = parts[1].trim()
    const normalizedWord = rawWord.toUpperCase()

    if (!normalizedWord || !/^[A-Z]+$/.test(normalizedWord)) {
      invalid.push({ line: i + 1, raw: trimmed, reason: 'invalid_chars' })
      continue
    }

    if (normalizedWord.length < MIN_WORD_LENGTH) {
      invalid.push({ line: i + 1, raw: trimmed, reason: 'too_short' })
      continue
    }

    if (normalizedWord.length > safeLimit) {
      invalid.push({ line: i + 1, raw: trimmed, reason: 'too_long' })
      continue
    }

    if (!rawClue) {
      invalid.push({ line: i + 1, raw: trimmed, reason: 'missing_clue' })
      continue
    }

    if (seen.has(normalizedWord)) {
      duplicates.push(normalizedWord)
      continue
    }

    seen.add(normalizedWord)
    entries.push({
      word: normalizedWord,
      clue: rawClue.length > MAX_CLUE_LENGTH ? rawClue.slice(0, MAX_CLUE_LENGTH) : rawClue,
    })
  }

  return { entries, emptyCount, duplicates, invalid }
}

interface InternalPlacedWord {
  word: string
  clue: string
  direction: CrosswordDirection
  row: number
  col: number
  length: number
  intersections: number
}

interface InternalBoardState {
  size: number
  letters: (string | null)[][]
  acrossMask: boolean[][]
  downMask: boolean[][]
  placed: InternalPlacedWord[]
  minRow: number
  maxRow: number
  minCol: number
  maxCol: number
}

function createBoardState(size: number): InternalBoardState {
  const letters: (string | null)[][] = []
  const acrossMask: boolean[][] = []
  const downMask: boolean[][] = []
  for (let r = 0; r < size; r++) {
    letters.push(new Array<string | null>(size).fill(null))
    acrossMask.push(new Array<boolean>(size).fill(false))
    downMask.push(new Array<boolean>(size).fill(false))
  }
  return {
    size,
    letters,
    acrossMask,
    downMask,
    placed: [],
    minRow: size,
    maxRow: -1,
    minCol: size,
    maxCol: -1,
  }
}

function canPlaceWord(
  board: InternalBoardState,
  word: string,
  row: number,
  col: number,
  direction: CrosswordDirection,
): number {
  const len = word.length
  const size = board.size
  const dr = direction === 'down' ? 1 : 0
  const dc = direction === 'across' ? 1 : 0
  const endRow = row + (len - 1) * dr
  const endCol = col + (len - 1) * dc

  if (row < 0 || col < 0 || endRow >= size || endCol >= size) {
    return -1
  }

  // 起点前一格与终点后一格必须为空，防止两词首尾相连拼成非法词
  const beforeRow = row - dr
  const beforeCol = col - dc
  if (beforeRow >= 0 && beforeCol >= 0 && board.letters[beforeRow][beforeCol] !== null) {
    return -1
  }
  const afterRow = endRow + dr
  const afterCol = endCol + dc
  if (afterRow < size && afterCol < size && board.letters[afterRow][afterCol] !== null) {
    return -1
  }

  const sameMask = direction === 'across' ? board.acrossMask : board.downMask
  let intersections = 0

  for (let i = 0; i < len; i++) {
    const r = row + i * dr
    const c = col + i * dc
    const existing = board.letters[r][c]
    const ch = word[i]

    if (existing !== null) {
      if (existing !== ch) return -1
      // 不允许同方向重叠
      if (sameMask[r][c]) return -1
      intersections++
    } else {
      // 空格的垂直相邻格必须为空，防止产生意外并排双字母词
      const p1r = r + dc
      const p1c = c + dr
      if (p1r >= 0 && p1r < size && p1c >= 0 && p1c < size && board.letters[p1r][p1c] !== null) {
        return -1
      }
      const p2r = r - dc
      const p2c = c - dr
      if (p2r >= 0 && p2r < size && p2c >= 0 && p2c < size && board.letters[p2r][p2c] !== null) {
        return -1
      }
    }
  }

  return intersections
}

function applyPlacement(
  board: InternalBoardState,
  entry: CrosswordEntryInput,
  row: number,
  col: number,
  direction: CrosswordDirection,
  intersections: number,
): void {
  const len = entry.word.length
  const dr = direction === 'down' ? 1 : 0
  const dc = direction === 'across' ? 1 : 0
  const sameMask = direction === 'across' ? board.acrossMask : board.downMask

  for (let i = 0; i < len; i++) {
    const r = row + i * dr
    const c = col + i * dc
    board.letters[r][c] = entry.word[i]
    sameMask[r][c] = true
    if (r < board.minRow) board.minRow = r
    if (r > board.maxRow) board.maxRow = r
    if (c < board.minCol) board.minCol = c
    if (c > board.maxCol) board.maxCol = c
  }

  board.placed.push({
    word: entry.word,
    clue: entry.clue,
    direction,
    row,
    col,
    length: len,
    intersections,
  })
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = items.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function countCrossingCells(board: InternalBoardState): number {
  let count = 0
  for (let r = board.minRow; r <= board.maxRow; r++) {
    for (let c = board.minCol; c <= board.maxCol; c++) {
      if (board.acrossMask[r][c] && board.downMask[r][c]) {
        count++
      }
    }
  }
  return count
}

function runSingleAttempt(
  entries: CrosswordEntryInput[],
  size: number,
  rng: () => number,
): { board: InternalBoardState; unplaced: CrosswordEntryInput[]; crossings: number; area: number } {
  const board = createBoardState(size)
  if (entries.length === 0) {
    return { board, unplaced: [], crossings: 0, area: 0 }
  }

  // 按长度降序（同长度随机打乱），长词优先形成主干
  const ordered = shuffleWithRng(entries, rng).sort((a, b) => b.word.length - a.word.length)

  // 放置第一个主干词于网格中央
  const first = ordered[0]
  const firstDir: CrosswordDirection = rng() < 0.7 ? 'across' : 'down'
  const firstRow =
    firstDir === 'across' ? Math.floor(size / 2) : Math.max(0, Math.floor((size - first.word.length) / 2))
  const firstCol =
    firstDir === 'across' ? Math.max(0, Math.floor((size - first.word.length) / 2)) : Math.floor(size / 2)

  if (canPlaceWord(board, first.word, firstRow, firstCol, firstDir) === 0) {
    applyPlacement(board, first, firstRow, firstCol, firstDir, 0)
  } else {
    return { board, unplaced: ordered.slice(), crossings: 0, area: 0 }
  }

  let remaining = ordered.slice(1)
  const centerR = (size - 1) / 2
  const centerC = (size - 1) / 2

  // 多轮扫描：新放入的词可能为之前暂未排下的词创造交叉点
  let madeProgress = true
  while (madeProgress && remaining.length > 0) {
    madeProgress = false
    const stillUnplaced: CrosswordEntryInput[] = []

    for (const entry of remaining) {
      let bestScore = -Infinity
      let bestPos: { row: number; col: number; direction: CrosswordDirection; intersections: number } | null = null
      const curArea = (board.maxRow - board.minRow + 1) * (board.maxCol - board.minCol + 1)

      for (const existing of board.placed) {
        const candDir: CrosswordDirection = existing.direction === 'across' ? 'down' : 'across'
        const eDr = existing.direction === 'down' ? 1 : 0
        const eDc = existing.direction === 'across' ? 1 : 0
        const cDr = candDir === 'down' ? 1 : 0
        const cDc = candDir === 'across' ? 1 : 0

        for (let ei = 0; ei < existing.length; ei++) {
          const er = existing.row + ei * eDr
          const ec = existing.col + ei * eDc
          const ch = existing.word[ei]

          for (let ci = 0; ci < entry.word.length; ci++) {
            if (entry.word[ci] !== ch) continue

            const startRow = er - ci * cDr
            const startCol = ec - ci * cDc
            const intersections = canPlaceWord(board, entry.word, startRow, startCol, candDir)
            if (intersections < 1) continue

            const endRow = startRow + (entry.word.length - 1) * cDr
            const endCol = startCol + (entry.word.length - 1) * cDc
            const newMinR = Math.min(board.minRow, startRow)
            const newMaxR = Math.max(board.maxRow, endRow)
            const newMinC = Math.min(board.minCol, startCol)
            const newMaxC = Math.max(board.maxCol, endCol)
            const newArea = (newMaxR - newMinR + 1) * (newMaxC - newMinC + 1)
            const areaDelta = newArea - curArea

            const midR = (startRow + endRow) / 2
            const midC = (startCol + endCol) / 2
            const centerDist = Math.abs(midR - centerR) + Math.abs(midC - centerC)

            const score = intersections * 120 - areaDelta * 4 - centerDist * 0.8 + rng() * 6
            if (score > bestScore) {
              bestScore = score
              bestPos = { row: startRow, col: startCol, direction: candDir, intersections }
            }
          }
        }
      }

      if (bestPos) {
        applyPlacement(board, entry, bestPos.row, bestPos.col, bestPos.direction, bestPos.intersections)
        madeProgress = true
      } else {
        stillUnplaced.push(entry)
      }
    }

    remaining = stillUnplaced
  }

  const crossings = countCrossingCells(board)
  const height = board.maxRow >= board.minRow ? board.maxRow - board.minRow + 1 : 0
  const width = board.maxCol >= board.minCol ? board.maxCol - board.minCol + 1 : 0
  const area = height * width

  return { board, unplaced: remaining, crossings, area }
}

/**
 * 校验所有已放置单词是否通过交叉格构成单一连通图。
 */
export function isCrosswordConnected(placed: PlacedCrosswordEntry[]): boolean {
  if (placed.length <= 1) return true

  const cellOwners = new Map<string, number[]>()
  for (let idx = 0; idx < placed.length; idx++) {
    const w = placed[idx]
    const dr = w.direction === 'down' ? 1 : 0
    const dc = w.direction === 'across' ? 1 : 0
    for (let i = 0; i < w.length; i++) {
      const k = cellKey(w.row + i * dr, w.col + i * dc)
      const list = cellOwners.get(k)
      if (list) {
        list.push(idx)
      } else {
        cellOwners.set(k, [idx])
      }
    }
  }

  const visited = new Set<number>([0])
  const queue: number[] = [0]
  while (queue.length > 0) {
    const current = queue.shift() as number
    const w = placed[current]
    const dr = w.direction === 'down' ? 1 : 0
    const dc = w.direction === 'across' ? 1 : 0
    for (let i = 0; i < w.length; i++) {
      const k = cellKey(w.row + i * dr, w.col + i * dc)
      const owners = cellOwners.get(k)
      if (!owners) continue
      for (const next of owners) {
        if (!visited.has(next)) {
          visited.add(next)
          queue.push(next)
        }
      }
    }
  }

  return visited.size === placed.length
}

function finalizePuzzle(
  board: InternalBoardState,
  originalOrder: CrosswordEntryInput[],
  requestedSize: number,
  title: string,
  attemptsUsed: number,
): CrosswordPuzzle {
  const rows = board.maxRow - board.minRow + 1
  const cols = board.maxCol - board.minCol + 1
  const rowOffset = board.minRow
  const colOffset = board.minCol

  const grid: CrosswordCell[][] = []
  for (let r = 0; r < rows; r++) {
    const rowCells: CrosswordCell[] = []
    for (let c = 0; c < cols; c++) {
      rowCells.push({
        row: r,
        col: c,
        letter: board.letters[r + rowOffset][c + colOffset],
        number: null,
        acrossNumber: null,
        downNumber: null,
      })
    }
    grid.push(rowCells)
  }

  const shiftedWords = board.placed.map(w => ({
    ...w,
    row: w.row - rowOffset,
    col: w.col - colOffset,
  }))

  const acrossStartMap = new Map<string, InternalPlacedWord>()
  const downStartMap = new Map<string, InternalPlacedWord>()
  for (const w of shiftedWords) {
    const k = cellKey(w.row, w.col)
    if (w.direction === 'across') {
      acrossStartMap.set(k, w)
    } else {
      downStartMap.set(k, w)
    }
  }

  const placed: PlacedCrosswordEntry[] = []
  const acrossClues: CrosswordClue[] = []
  const downClues: CrosswordClue[] = []
  let nextNum = 1

  // 标准填字编号：从上到下、从左到右扫描起点格
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = cellKey(r, c)
      const aWord = acrossStartMap.get(k)
      const dWord = downStartMap.get(k)
      if (!aWord && !dWord) continue

      const num = nextNum++
      grid[r][c].number = num

      if (aWord) {
        for (let i = 0; i < aWord.length; i++) {
          grid[r][c + i].acrossNumber = num
        }
        placed.push({
          number: num,
          word: aWord.word,
          clue: aWord.clue,
          direction: 'across',
          row: aWord.row,
          col: aWord.col,
          length: aWord.length,
          intersections: aWord.intersections,
        })
        acrossClues.push({
          number: num,
          direction: 'across',
          clue: aWord.clue,
          length: aWord.length,
          row: aWord.row,
          col: aWord.col,
          answer: aWord.word,
        })
      }

      if (dWord) {
        for (let i = 0; i < dWord.length; i++) {
          grid[r + i][c].downNumber = num
        }
        placed.push({
          number: num,
          word: dWord.word,
          clue: dWord.clue,
          direction: 'down',
          row: dWord.row,
          col: dWord.col,
          length: dWord.length,
          intersections: dWord.intersections,
        })
        downClues.push({
          number: num,
          direction: 'down',
          clue: dWord.clue,
          length: dWord.length,
          row: dWord.row,
          col: dWord.col,
          answer: dWord.word,
        })
      }
    }
  }

  let intersectionCount = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c]
      if (cell.acrossNumber !== null && cell.downNumber !== null) {
        intersectionCount++
      }
    }
  }

  const placedSet = new Set(placed.map(w => w.word))
  const unplaced = originalOrder.filter(entry => !placedSet.has(entry.word))

  return {
    title,
    rows,
    cols,
    requestedSize,
    grid,
    placed,
    unplaced,
    clues: {
      across: acrossClues,
      down: downClues,
    },
    intersectionCount,
    connected: isCrosswordConnected(placed),
    attemptsUsed,
  }
}

/**
 * 生成交叉填字谜题：
 * 优先选择放置词数最多、交叉点最多且布局最紧凑的方案，并确保连通性与排不下单词的明确报告。
 */
export function generateCrossword(
  rawInput: string | CrosswordEntryInput[],
  options: GenerateCrosswordOptions = {},
): GenerateCrosswordResult {
  const difficulty: CrosswordDifficulty =
    options.difficulty && options.difficulty in DIFFICULTY_SPECS ? options.difficulty : 'medium'
  const spec = DIFFICULTY_SPECS[difficulty]
  const requestedSize =
    options.gridSize !== undefined ? options.gridSize : spec.gridSize

  if (
    typeof requestedSize !== 'number' ||
    !Number.isInteger(requestedSize) ||
    requestedSize < MIN_GRID_SIZE ||
    requestedSize > MAX_GRID_SIZE
  ) {
    return { ok: false, error: 'invalid_grid_size' }
  }

  let parsed: ParsedCrosswordInput
  if (typeof rawInput === 'string') {
    if (!rawInput.trim()) {
      return {
        ok: false,
        error: 'empty_list',
        parsed: { entries: [], emptyCount: 0, duplicates: [], invalid: [] },
      }
    }
    parsed = parseCrosswordInput(rawInput, requestedSize)
  } else if (Array.isArray(rawInput)) {
    const entries: CrosswordEntryInput[] = []
    const invalid: InvalidEntry[] = []
    const duplicates: string[] = []
    const seen = new Set<string>()
    for (let i = 0; i < rawInput.length; i++) {
      const item = rawInput[i]
      if (!item || typeof item.word !== 'string' || typeof item.clue !== 'string') {
        invalid.push({ line: i + 1, raw: String(item ?? ''), reason: 'invalid_chars' })
        continue
      }
      const word = item.word.trim().toUpperCase()
      const clue = item.clue.trim()
      if (!word || !/^[A-Z]+$/.test(word)) {
        invalid.push({ line: i + 1, raw: `${item.word}: ${item.clue}`, reason: 'invalid_chars' })
        continue
      }
      if (word.length < MIN_WORD_LENGTH) {
        invalid.push({ line: i + 1, raw: `${word}: ${clue}`, reason: 'too_short' })
        continue
      }
      if (word.length > requestedSize) {
        invalid.push({ line: i + 1, raw: `${word}: ${clue}`, reason: 'too_long' })
        continue
      }
      if (!clue) {
        invalid.push({ line: i + 1, raw: `${word}:`, reason: 'missing_clue' })
        continue
      }
      if (seen.has(word)) {
        duplicates.push(word)
        continue
      }
      seen.add(word)
      entries.push({
        word,
        clue: clue.length > MAX_CLUE_LENGTH ? clue.slice(0, MAX_CLUE_LENGTH) : clue,
      })
    }
    parsed = { entries, emptyCount: 0, duplicates, invalid }
  } else {
    return { ok: false, error: 'empty_list' }
  }

  if (parsed.entries.length === 0) {
    return { ok: false, error: 'no_valid_entries', parsed }
  }

  // 超出上限的词保留在 unplaced 报告中，不静默丢弃
  const activeEntries = parsed.entries.slice(0, MAX_WORDS)
  const rng = typeof options.rng === 'function' ? options.rng : defaultRng
  const maxAttempts =
    typeof options.maxAttempts === 'number' && Number.isInteger(options.maxAttempts) && options.maxAttempts >= 1
      ? Math.min(options.maxAttempts, 200)
      : spec.maxAttempts
  const timeBudgetMs =
    typeof options.timeBudgetMs === 'number' && Number.isFinite(options.timeBudgetMs) && options.timeBudgetMs > 0
      ? Math.min(options.timeBudgetMs, 2000)
      : spec.timeBudgetMs

  const startTime = Date.now()
  let best: ReturnType<typeof runSingleAttempt> | null = null
  let attemptsUsed = 0

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const candidate = runSingleAttempt(activeEntries, requestedSize, rng)
    attemptsUsed = attempt

    if (!best) {
      best = candidate
    } else {
      const placedDiff = candidate.board.placed.length - best.board.placed.length
      if (placedDiff > 0) {
        best = candidate
      } else if (placedDiff === 0) {
        const crossDiff = candidate.crossings - best.crossings
        if (crossDiff > 0 || (crossDiff === 0 && candidate.area < best.area)) {
          best = candidate
        }
      }
    }

    // 所有词已排下且交叉丰富时提前结束，节省耗时
    if (
      best.board.placed.length === activeEntries.length &&
      best.crossings >= Math.max(activeEntries.length - 1, 1) &&
      attempt >= 6
    ) {
      break
    }

    if (Date.now() - startTime >= timeBudgetMs && attempt >= 1) {
      break
    }
  }

  if (!best || best.board.placed.length === 0) {
    return { ok: false, error: 'generation_failed', parsed }
  }

  const title = typeof options.title === 'string' && options.title.trim() ? options.title.trim() : 'Crossword Puzzle'
  const puzzle = finalizePuzzle(best.board, parsed.entries, requestedSize, title, attemptsUsed)
  return { ok: true, puzzle, parsed }
}

/**
 * 校验用户填写的字母网格与标准答案。
 */
export function checkCrosswordAnswers(
  puzzle: CrosswordPuzzle,
  userGrid: Record<string, string>,
): CrosswordCheckResult {
  const safeUserGrid = userGrid && typeof userGrid === 'object' ? userGrid : {}
  const cellResults: Record<string, CellCheckStatus> = {}
  let totalCells = 0
  let filledCells = 0
  let correctCells = 0
  let wrongCells = 0
  let emptyCells = 0

  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      const expected = puzzle.grid[r][c].letter
      if (expected === null) continue
      totalCells++
      const k = cellKey(r, c)
      const raw = typeof safeUserGrid[k] === 'string' ? safeUserGrid[k].trim().toUpperCase() : ''
      if (!raw) {
        emptyCells++
        cellResults[k] = 'empty'
      } else {
        filledCells++
        if (raw === expected) {
          correctCells++
          cellResults[k] = 'correct'
        } else {
          wrongCells++
          cellResults[k] = 'wrong'
        }
      }
    }
  }

  return {
    totalCells,
    filledCells,
    correctCells,
    wrongCells,
    emptyCells,
    isComplete: totalCells > 0 && emptyCells === 0,
    isAllCorrect: totalCells > 0 && correctCells === totalCells && wrongCells === 0,
    cellResults,
  }
}

/**
 * 返回一个可填充的提示格（优先使用当前选中且为空或填错的格子）。
 */
export function getCrosswordHint(
  puzzle: CrosswordPuzzle,
  userGrid: Record<string, string>,
  preferredCell?: { row: number; col: number } | null,
): CrosswordHint | null {
  const safeUserGrid = userGrid && typeof userGrid === 'object' ? userGrid : {}
  if (preferredCell) {
    const { row, col } = preferredCell
    if (row >= 0 && row < puzzle.rows && col >= 0 && col < puzzle.cols) {
      const expected = puzzle.grid[row][col].letter
      if (expected !== null) {
        const cur = (safeUserGrid[cellKey(row, col)] || '').trim().toUpperCase()
        if (cur !== expected) {
          return { row, col, letter: expected }
        }
      }
    }
  }

  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      const expected = puzzle.grid[r][c].letter
      if (expected === null) continue
      const cur = (safeUserGrid[cellKey(r, c)] || '').trim().toUpperCase()
      if (cur !== expected) {
        return { row: r, col: c, letter: expected }
      }
    }
  }

  return null
}

/**
 * 序列化题目文本（空白网格 + 横竖线索，适合纯文本分享或复制）。
 */
export function serializeCrosswordPuzzle(
  puzzle: CrosswordPuzzle,
  labels?: { across?: string; down?: string },
): string {
  const acrossLabel = labels?.across || 'Across'
  const downLabel = labels?.down || 'Down'
  const lines: string[] = []
  lines.push(puzzle.title)
  lines.push(`${puzzle.rows}x${puzzle.cols} · ${puzzle.placed.length} words`)
  lines.push('')
  for (let r = 0; r < puzzle.rows; r++) {
    const rowTokens: string[] = []
    for (let c = 0; c < puzzle.cols; c++) {
      const cell = puzzle.grid[r][c]
      rowTokens.push(cell.letter === null ? '■' : '_')
    }
    lines.push(rowTokens.join(' '))
  }
  lines.push('')
  lines.push(`${acrossLabel}:`)
  for (const clue of puzzle.clues.across) {
    lines.push(`  ${clue.number}. ${clue.clue} (${clue.length})`)
  }
  lines.push('')
  lines.push(`${downLabel}:`)
  for (const clue of puzzle.clues.down) {
    lines.push(`  ${clue.number}. ${clue.clue} (${clue.length})`)
  }
  return lines.join('\n')
}

/**
 * 序列化答案文本（完整字母网格 + 答案列表）。
 */
export function serializeCrosswordSolution(
  puzzle: CrosswordPuzzle,
  labels?: { across?: string; down?: string },
): string {
  const acrossLabel = labels?.across || 'Across'
  const downLabel = labels?.down || 'Down'
  const lines: string[] = []
  lines.push(`${puzzle.title} — Answer Key`)
  lines.push('')
  for (let r = 0; r < puzzle.rows; r++) {
    const rowTokens: string[] = []
    for (let c = 0; c < puzzle.cols; c++) {
      const cell = puzzle.grid[r][c]
      rowTokens.push(cell.letter === null ? '■' : cell.letter)
    }
    lines.push(rowTokens.join(' '))
  }
  lines.push('')
  lines.push(`${acrossLabel}:`)
  for (const clue of puzzle.clues.across) {
    lines.push(`  ${clue.number}. ${clue.answer} — ${clue.clue}`)
  }
  lines.push('')
  lines.push(`${downLabel}:`)
  for (const clue of puzzle.clues.down) {
    lines.push(`  ${clue.number}. ${clue.answer} — ${clue.clue}`)
  }
  return lines.join('\n')
}

/**
 * 校验生成的填字网格是否满足全部结构不变量（用于自测与可靠性保证）。
 */
export function verifyPuzzleInvariants(puzzle: CrosswordPuzzle): { valid: boolean; issues: string[] } {
  const issues: string[] = []
  if (puzzle.rows <= 0 || puzzle.cols <= 0) {
    issues.push('invalid_dimensions')
    return { valid: false, issues }
  }
  if (!isCrosswordConnected(puzzle.placed)) {
    issues.push('not_connected')
  }

  for (const w of puzzle.placed) {
    const dr = w.direction === 'down' ? 1 : 0
    const dc = w.direction === 'across' ? 1 : 0
    for (let i = 0; i < w.length; i++) {
      const r = w.row + i * dr
      const c = w.col + i * dc
      if (r < 0 || r >= puzzle.rows || c < 0 || c >= puzzle.cols) {
        issues.push(`out_of_bounds:${w.word}`)
        break
      }
      if (puzzle.grid[r][c].letter !== w.word[i]) {
        issues.push(`letter_mismatch:${w.word}@${r},${c}`)
      }
    }
    const beforeR = w.row - dr
    const beforeC = w.col - dc
    if (
      beforeR >= 0 &&
      beforeR < puzzle.rows &&
      beforeC >= 0 &&
      beforeC < puzzle.cols &&
      puzzle.grid[beforeR][beforeC].letter !== null
    ) {
      issues.push(`adjacent_before:${w.word}`)
    }
    const afterR = w.row + w.length * dr
    const afterC = w.col + w.length * dc
    if (
      afterR >= 0 &&
      afterR < puzzle.rows &&
      afterC >= 0 &&
      afterC < puzzle.cols &&
      puzzle.grid[afterR][afterC].letter !== null
    ) {
      issues.push(`adjacent_after:${w.word}`)
    }
  }

  // 校验每条横/竖线索编号顺序严格递增
  for (let i = 1; i < puzzle.clues.across.length; i++) {
    if (puzzle.clues.across[i].number <= puzzle.clues.across[i - 1].number) {
      issues.push('across_number_order')
    }
  }
  for (let i = 1; i < puzzle.clues.down.length; i++) {
    if (puzzle.clues.down[i].number <= puzzle.clues.down[i - 1].number) {
      issues.push('down_number_order')
    }
  }

  // 校验没有非法孤立的连续 2 字母非单词序列
  for (let r = 0; r < puzzle.rows; r++) {
    let runLen = 0
    for (let c = 0; c <= puzzle.cols; c++) {
      const hasLetter = c < puzzle.cols && puzzle.grid[r][c].letter !== null
      if (hasLetter) {
        runLen++
      } else {
        if (runLen >= 2) {
          const startC = c - runLen
          const matchesAcross = puzzle.placed.some(
            w => w.direction === 'across' && w.row === r && w.col === startC && w.length === runLen,
          )
          if (!matchesAcross) {
            issues.push(`unintended_across_run:${r},${startC},len=${runLen}`)
          }
        }
        runLen = 0
      }
    }
  }

  for (let c = 0; c < puzzle.cols; c++) {
    let runLen = 0
    for (let r = 0; r <= puzzle.rows; r++) {
      const hasLetter = r < puzzle.rows && puzzle.grid[r][c].letter !== null
      if (hasLetter) {
        runLen++
      } else {
        if (runLen >= 2) {
          const startR = r - runLen
          const matchesDown = puzzle.placed.some(
            w => w.direction === 'down' && w.row === startR && w.col === c && w.length === runLen,
          )
          if (!matchesDown) {
            issues.push(`unintended_down_run:${startR},${c},len=${runLen}`)
          }
        }
        runLen = 0
      }
    }
  }

  return { valid: issues.length === 0, issues }
}
