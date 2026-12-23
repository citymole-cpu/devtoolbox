export const BINGO_GRID_SIZE = 5
export const BINGO_CENTER_ROW = 2
export const BINGO_CENTER_COL = 2
export const BINGO_TOTAL_CELLS = BINGO_GRID_SIZE * BINGO_GRID_SIZE
export const BINGO_CELLS_WITH_FREE = BINGO_TOTAL_CELLS - 1

export const BINGO_COLUMNS = ['B', 'I', 'N', 'G', 'O'] as const
export type BingoColumnLetter = (typeof BINGO_COLUMNS)[number]

export interface BingoRange {
  readonly letter: BingoColumnLetter
  readonly min: number
  readonly max: number
}

export const BINGO_COLUMN_RANGES: readonly BingoRange[] = [
  { letter: 'B', min: 1, max: 15 },
  { letter: 'I', min: 16, max: 30 },
  { letter: 'N', min: 31, max: 45 },
  { letter: 'G', min: 46, max: 60 },
  { letter: 'O', min: 61, max: 75 },
]

export const ALLOWED_CARD_COUNTS = [1, 2, 4, 6] as const
export type AllowedCardCount = (typeof ALLOWED_CARD_COUNTS)[number]
export const MIN_CARD_COUNT = 1
export const MAX_CARD_COUNT = 20
export const MAX_CUSTOM_ITEMS = 500
export const MAX_DUPLICATE_RETRY_ATTEMPTS = 50

export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'
export type BingoMode = 'numbers' | 'custom'

export type BingoErrorCode =
  | 'invalid_card_count'
  | 'empty_items'
  | 'too_few_items'
  | 'too_many_items'

export interface BingoCell {
  row: number
  col: number
  column: BingoColumnLetter
  value: string
  isFree: boolean
}

export interface BingoCard {
  index: number
  code: string
  mode: BingoMode
  columns: readonly BingoColumnLetter[]
  freeCenter: boolean
  freeLabel: string
  title: string
  grid: BingoCell[][]
  signature: string
}

export interface ParseCustomItemsOptions {
  deduplicate?: boolean
  freeCenter?: boolean
  maxItems?: number
}

export interface ParseCustomItemsResult {
  ok: boolean
  items: string[]
  rawCount: number
  removedEmpty: number
  removedDuplicates: number
  duplicateItems: string[]
  requiredCount: number
  maxItems: number
  error: BingoErrorCode | null
}

export interface GenerateBingoCardsOptions {
  mode: BingoMode
  cardCount: number
  freeCenter?: boolean
  freeLabel?: string
  title?: string
  customItems?: readonly string[]
  deduplicateCustom?: boolean
  rng?: () => number
}

export interface GenerateBingoCardsResult {
  ok: boolean
  error: BingoErrorCode | null
  errorDetail?: {
    actual?: number
    required?: number
    min?: number
    max?: number
  }
  cards: BingoCard[]
  allUnique: boolean
  mode: BingoMode
  freeCenter: boolean
  cardCount: number
}

export interface BingoPreset {
  id: string
  label: Record<SupportedLocale, string>
  items: Record<SupportedLocale, string[]>
}

export const BINGO_PRESETS: readonly BingoPreset[] = [
  {
    id: 'icebreaker',
    label: {
      'zh-CN': '团队破冰（28词）',
      'en-US': 'Team Icebreaker (28)',
      'ja-JP': 'アイスブレイク（28語）',
    },
    items: {
      'zh-CN': [
        '养过猫或狗', '会弹一种乐器', '早起型选手', '爱喝黑咖啡',
        '去过三个以上国家', '喜欢爬山徒步', '今年读完5本书', '会做拿手好菜',
        '爱看科幻电影', '骑车上班', '写过开源代码', '左撇子',
        '喜欢桌游狼人杀', '收集手办或邮票', '怕高或怕虫', '经常熬夜',
        '会游泳', '跑过半马或全马', '喜欢辣味火锅', '学过第二外语',
        '爱打篮球或羽毛球', '家里种绿植', '看过极光或海边日出', '用机械键盘',
        '喜欢听播客', '会画画或摄影', '爱吃甜品', '周末喜欢宅家',
      ],
      'en-US': [
        'Has a pet', 'Plays an instrument', 'Morning person', 'Drinks black coffee',
        'Visited 3+ countries', 'Loves hiking', 'Read 5+ books this year', 'Great home cook',
        'Sci-fi movie fan', 'Bikes to work', 'Contributed to open source', 'Left-handed',
        'Loves board games', 'Collects something', 'Afraid of heights', 'Night owl',
        'Knows how to swim', 'Ran a 5K or marathon', 'Loves spicy food', 'Speaks 2+ languages',
        'Plays a team sport', 'Has houseplants', 'Watched sunrise at sea', 'Uses mechanical keyboard',
        'Listens to podcasts', 'Into photography', 'Has a sweet tooth', 'Homebody on weekends',
      ],
      'ja-JP': [
        'ペットを飼っている', '楽器が弾ける', '朝型タイプ', 'ブラックコーヒー派',
        '3か国以上訪問', '登山が好き', '今年5冊以上読んだ', '料理が得意',
        'SF映画が好き', '自転車通勤', 'OSSに貢献した', '左利き',
        'ボードゲーム好き', 'コレクションがある', '高所が苦手', '夜型タイプ',
        '泳げる', 'マラソン完走経験', '辛い料理が好き', '外国語を話せる',
        '球技が得意', '観葉植物を育てている', '海で朝日を見た', 'メカニカルキーボード派',
        'ポッドキャストを聴く', '写真が趣味', 'スイーツが好き', '休日はインドア派',
      ],
    },
  },
  {
    id: 'meeting',
    label: {
      'zh-CN': '远程会议（26词）',
      'en-US': 'Remote Meeting (26)',
      'ja-JP': 'リモート会議（26語）',
    },
    items: {
      'zh-CN': [
        '你好像静音了', '能看到我屏幕吗', '声音有点卡顿', '稍等我共享窗口',
        '这个问题线下对齐', '刚才谁掉线了', '我们再等两分钟', '我这边先说两句',
        '大家还有补充吗', '回头我发个文档', '同步一下最新进度', '这个需要排期评估',
        '背景传来猫叫', '听得到吗测试一下', '先记到待办里', '有回声请闭麦',
        '按时结束不可能', '画面突然冻住了', '我发在聊天框了', '切一下下一页',
        '今天议程挺满', '先看核心指标', '谁负责跟进一下', '下次站会再确认',
        '喝口水继续', '谢谢大家辛苦了',
      ],
      'en-US': [
        "You're on mute", 'Can you see my screen?', 'Audio is breaking up', 'Let me share my window',
        "Let's take this offline", 'Someone dropped off', 'Wait two more minutes', 'Quick update from me',
        'Any other thoughts?', "I'll send a follow-up doc", 'Quick status sync', 'Needs scoping first',
        'Pet cameo on camera', 'Mic check 1-2-3', 'Adding to action items', 'Echo on the line',
        'Running over time', 'Video froze', 'Dropped link in chat', 'Next slide please',
        'Packed agenda today', 'Check the key metric', 'Who owns this item?', 'Revisit next standup',
        'Quick coffee sip', 'Thanks everyone!',
      ],
      'ja-JP': [
        'ミュートになっています', '画面見えていますか', '音声が途切れています', '画面を共有します',
        '別スレッドで相談', '誰か落ちました', 'あと2分待ちましょう', '私から一点共有',
        '他にご意見ありますか', '後で資料を送ります', '最新状況を同期', '見積もりが必要です',
        '背景からペットの声', '聞こえますかテスト', 'TODOにメモします', 'ハウリングしています',
        '時間オーバーしそう', '映像が固まりました', 'チャットに貼りました', '次のスライドへ',
        '今日は議題が多い', '主要指標を確認', '担当者を決めましょう', '次回朝会で確認',
        'ちょっと一息', 'お疲れ様でした',
      ],
    },
  },
  {
    id: 'travel',
    label: {
      'zh-CN': '旅行打卡（26词）',
      'en-US': 'Travel Bingo (26)',
      'ja-JP': '旅ビンゴ（26語）',
    },
    items: {
      'zh-CN': [
        '拍一张日落', '尝一道本地小吃', '寄一张明信片', '坐一次公共交通',
        '和当地人聊一句', '买一份冰箱贴', '早起逛菜市场', '走一条不知名小巷',
        '喝一杯本地咖啡', '找到最佳观景台', '记录今天步数', '逛一家独立书店',
        '拍一处老建筑', '吃一顿排队餐厅', '看一次夜景灯光', '在公园发呆十分钟',
        '拍一张车窗风景', '发现隐藏小店', '买一束路边小花', '盖一个纪念章',
        '听一场街头演奏', '尝一种没吃过的水果', '拍一张剪影照', '找一座老桥打卡',
        '写三行旅行日记', '买点伴手礼带回',
      ],
      'en-US': [
        'Snap a sunset photo', 'Try local street food', 'Send a postcard', 'Ride public transit',
        'Chat with a local', 'Buy a fridge magnet', 'Visit morning market', 'Wander a side alley',
        'Sip local coffee', 'Find a scenic viewpoint', 'Log daily step count', 'Browse a local bookshop',
        'Photo old architecture', 'Wait in line for food', 'See city night lights', 'Relax in a park',
        'Window seat photo', 'Discover a hidden gem', 'Spot street flowers', 'Collect a stamp',
        'Watch a street musician', 'Try an unfamiliar fruit', 'Take a silhouette shot', 'Cross an old bridge',
        'Write 3 journal lines', 'Pick up a souvenir',
      ],
      'ja-JP': [
        '夕日の写真を撮る', 'ご当地グルメを食べる', 'ポストカードを送る', '公共交通に乗る',
        '地元の人と話す', 'マグネットを買う', '朝市を歩く', '路地裏を散歩する',
        '地元カフェで一杯', '絶景スポット発見', '今日の歩数を記録', '本屋さんに立ち寄る',
        '歴史ある建物を撮る', '行列の店に並ぶ', '夜景を眺める', '公園でのんびりする',
        '車窓の景色を撮る', '隠れた名店を発見', '道端の花を撮る', '記念スタンプを押す',
        '路上ライブを聴く', '初めての果物を試す', 'シルエット写真を撮る', '古い橋を渡る',
        '旅日記を3行書く', 'お土産を選ぶ',
      ],
    },
  },
]

const DEFAULT_FREE_LABEL = 'FREE'

/**
 * Cryptographically strong RNG returning numbers in [0, 1).
 * Falls back to Math.random only when Web Crypto is unavailable.
 */
export function createCryptoRng(): () => number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buffer = new Uint32Array(1)
    return () => {
      cryptoObj.getRandomValues(buffer)
      return buffer[0] / 0x100000000
    }
  }
  return () => Math.random()
}

function clampRngValue(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 1 - Number.EPSILON
  return value
}

/**
 * Unbiased Fisher-Yates shuffle returning a new array without mutating the input.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  rng: () => number = createCryptoRng()
): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const r = clampRngValue(rng())
    const j = Math.floor(r * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

/**
 * Draw `count` unique integers uniformly from inclusive range [min, max].
 */
export function sampleUniqueRange(
  min: number,
  max: number,
  count: number,
  rng: () => number = createCryptoRng()
): number[] {
  const poolSize = max - min + 1
  if (count < 0 || !Number.isInteger(count) || count > poolSize) {
    throw new Error(`Cannot sample ${count} unique integers from [${min}, ${max}]`)
  }
  const pool: number[] = []
  for (let n = min; n <= max; n += 1) {
    pool.push(n)
  }
  return fisherYatesShuffle(pool, rng).slice(0, count)
}

/**
 * Parse custom bingo entries separated by newlines, commas (EN/ZH), semicolons (EN/ZH), or tabs.
 * Preserves spaces inside phrases (e.g., "Drinks black coffee").
 */
export function parseCustomItems(
  rawText: string,
  options: ParseCustomItemsOptions = {}
): ParseCustomItemsResult {
  const deduplicate = options.deduplicate ?? true
  const freeCenter = options.freeCenter ?? true
  const maxItems = options.maxItems ?? MAX_CUSTOM_ITEMS
  const requiredCount = freeCenter ? BINGO_CELLS_WITH_FREE : BINGO_TOTAL_CELLS

  const tokens = rawText.split(/[\r\n,，;；\t]+/)
  const seen = new Set<string>()
  const duplicateSet = new Set<string>()
  const items: string[] = []
  let rawCount = 0
  let removedEmpty = 0
  let removedDuplicates = 0

  for (const token of tokens) {
    const trimmed = token.trim()
    if (!trimmed) {
      if (rawText.trim().length > 0) {
        removedEmpty += 1
      }
      continue
    }
    rawCount += 1
    if (deduplicate) {
      if (seen.has(trimmed)) {
        removedDuplicates += 1
        duplicateSet.add(trimmed)
        continue
      }
      seen.add(trimmed)
    }
    items.push(trimmed)
  }

  let error: BingoErrorCode | null = null
  if (items.length === 0) {
    error = 'empty_items'
  } else if (items.length < requiredCount) {
    error = 'too_few_items'
  } else if (items.length > maxItems) {
    error = 'too_many_items'
  }

  return {
    ok: error === null,
    items,
    rawCount,
    removedEmpty,
    removedDuplicates,
    duplicateItems: Array.from(duplicateSet),
    requiredCount,
    maxItems,
    error,
  }
}

/**
 * Serialize a bingo card grid into a deterministic canonical string (rows separated by "|", cells by "\t").
 * Used for duplicate detection between cards in a batch.
 */
export function serializeBingoCardSignature(grid: readonly (readonly BingoCell[])[]): string {
  return grid
    .map(row => row.map(cell => (cell.isFree ? '__FREE__' : cell.value)).join('\t'))
    .join('|')
}

/**
 * Serialize a single bingo card into a readable tab-separated text block.
 */
export function serializeBingoCard(
  card: BingoCard,
  options: { includeHeader?: boolean; separator?: string } = {}
): string {
  const includeHeader = options.includeHeader ?? true
  const separator = options.separator ?? '\t'
  const lines: string[] = []

  if (includeHeader) {
    const heading = card.title ? `${card.title} (#${card.code})` : `Card #${card.code}`
    lines.push(heading)
    lines.push(card.columns.join(separator))
  }

  for (const row of card.grid) {
    lines.push(row.map(cell => cell.value).join(separator))
  }

  return lines.join('\n')
}

/**
 * Format multiple bingo cards into copyable plain text.
 */
export function formatBingoCardsForCopy(
  cards: readonly BingoCard[],
  options: { separator?: string } = {}
): string {
  if (cards.length === 0) return ''
  return cards.map(card => serializeBingoCard(card, options)).join('\n\n')
}

function buildNumberGrid(
  freeCenter: boolean,
  freeLabel: string,
  rng: () => number
): BingoCell[][] {
  const columnsValues: string[][] = BINGO_COLUMN_RANGES.map((range, colIndex) => {
    const isCenterCol = colIndex === BINGO_CENTER_COL
    const drawCount = freeCenter && isCenterCol ? BINGO_GRID_SIZE - 1 : BINGO_GRID_SIZE
    const nums = sampleUniqueRange(range.min, range.max, drawCount, rng).map(String)
    if (freeCenter && isCenterCol) {
      nums.splice(BINGO_CENTER_ROW, 0, freeLabel)
    }
    return nums
  })

  const grid: BingoCell[][] = []
  for (let row = 0; row < BINGO_GRID_SIZE; row += 1) {
    const cells: BingoCell[] = []
    for (let col = 0; col < BINGO_GRID_SIZE; col += 1) {
      const isFree = freeCenter && row === BINGO_CENTER_ROW && col === BINGO_CENTER_COL
      cells.push({
        row,
        col,
        column: BINGO_COLUMNS[col],
        value: columnsValues[col][row],
        isFree,
      })
    }
    grid.push(cells)
  }
  return grid
}

function buildCustomGrid(
  items: readonly string[],
  freeCenter: boolean,
  freeLabel: string,
  rng: () => number
): BingoCell[][] {
  const needed = freeCenter ? BINGO_CELLS_WITH_FREE : BINGO_TOTAL_CELLS
  const picked = fisherYatesShuffle(items, rng).slice(0, needed)
  let cursor = 0

  const grid: BingoCell[][] = []
  for (let row = 0; row < BINGO_GRID_SIZE; row += 1) {
    const cells: BingoCell[] = []
    for (let col = 0; col < BINGO_GRID_SIZE; col += 1) {
      const isFree = freeCenter && row === BINGO_CENTER_ROW && col === BINGO_CENTER_COL
      if (isFree) {
        cells.push({
          row,
          col,
          column: BINGO_COLUMNS[col],
          value: freeLabel,
          isFree: true,
        })
      } else {
        cells.push({
          row,
          col,
          column: BINGO_COLUMNS[col],
          value: picked[cursor],
          isFree: false,
        })
        cursor += 1
      }
    }
    grid.push(cells)
  }
  return grid
}

function makeCardCode(index: number): string {
  return String(index + 1).padStart(2, '0')
}

function makeErrorResult(
  error: BingoErrorCode,
  mode: BingoMode,
  freeCenter: boolean,
  cardCount: number,
  errorDetail?: GenerateBingoCardsResult['errorDetail']
): GenerateBingoCardsResult {
  return {
    ok: false,
    error,
    errorDetail,
    cards: [],
    allUnique: true,
    mode,
    freeCenter,
    cardCount,
  }
}

/**
 * Generate a batch of 5×5 bingo cards in either classic number (1–75) or custom word mode.
 * Attempts to ensure every card in the batch has a distinct signature.
 */
export function generateBingoCards(
  options: GenerateBingoCardsOptions
): GenerateBingoCardsResult {
  const mode = options.mode
  const freeCenter = options.freeCenter ?? true
  const freeLabel = options.freeLabel?.trim() || DEFAULT_FREE_LABEL
  const title = options.title?.trim() ?? ''
  const rng = options.rng ?? createCryptoRng()
  const rawCount = options.cardCount

  if (
    !Number.isInteger(rawCount) ||
    rawCount < MIN_CARD_COUNT ||
    rawCount > MAX_CARD_COUNT
  ) {
    return makeErrorResult('invalid_card_count', mode, freeCenter, rawCount, {
      actual: rawCount,
      min: MIN_CARD_COUNT,
      max: MAX_CARD_COUNT,
    })
  }

  let preparedCustomItems: string[] = []
  if (mode === 'custom') {
    const requiredCount = freeCenter ? BINGO_CELLS_WITH_FREE : BINGO_TOTAL_CELLS
    const rawItems = options.customItems ?? []
    const deduplicate = options.deduplicateCustom ?? true
    const seen = new Set<string>()
    for (const entry of rawItems) {
      const trimmed = String(entry).trim()
      if (!trimmed) continue
      if (deduplicate) {
        if (seen.has(trimmed)) continue
        seen.add(trimmed)
      }
      preparedCustomItems.push(trimmed)
    }

    if (preparedCustomItems.length === 0) {
      return makeErrorResult('empty_items', mode, freeCenter, rawCount, {
        actual: 0,
        required: requiredCount,
      })
    }
    if (preparedCustomItems.length < requiredCount) {
      return makeErrorResult('too_few_items', mode, freeCenter, rawCount, {
        actual: preparedCustomItems.length,
        required: requiredCount,
      })
    }
    if (preparedCustomItems.length > MAX_CUSTOM_ITEMS) {
      return makeErrorResult('too_many_items', mode, freeCenter, rawCount, {
        actual: preparedCustomItems.length,
        max: MAX_CUSTOM_ITEMS,
      })
    }
  }

  const cards: BingoCard[] = []
  const seenSignatures = new Set<string>()
  let allUnique = true

  for (let i = 0; i < rawCount; i += 1) {
    let grid: BingoCell[][] = []
    let signature = ''
    let isUnique = false

    for (let attempt = 0; attempt < MAX_DUPLICATE_RETRY_ATTEMPTS; attempt += 1) {
      grid =
        mode === 'numbers'
          ? buildNumberGrid(freeCenter, freeLabel, rng)
          : buildCustomGrid(preparedCustomItems, freeCenter, freeLabel, rng)
      signature = serializeBingoCardSignature(grid)
      if (!seenSignatures.has(signature)) {
        isUnique = true
        break
      }
    }

    if (!isUnique) {
      allUnique = false
    }
    seenSignatures.add(signature)

    cards.push({
      index: i,
      code: makeCardCode(i),
      mode,
      columns: BINGO_COLUMNS,
      freeCenter,
      freeLabel,
      title,
      grid,
      signature,
    })
  }

  return {
    ok: true,
    error: null,
    cards,
    allUnique,
    mode,
    freeCenter,
    cardCount: rawCount,
  }
}
