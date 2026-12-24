import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
  Printer,
  Shuffle,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Lightbulb,
  Eraser,
  Trash2,
  Sparkles,
  Puzzle,
  Trophy,
  AlertTriangle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ALLOWED_GRID_SIZES,
  CROSSWORD_PRESETS,
  DEFAULT_GRID_SIZE,
  DIFFICULTY_SPECS,
  MAX_WORDS,
  MIN_WORD_LENGTH,
  SUPPORTED_DIFFICULTIES,
  cellKey,
  parseCrosswordInput,
  generateCrossword,
  checkCrosswordAnswers,
  getCrosswordHint,
  serializeCrosswordPuzzle,
  serializeCrosswordSolution,
  type SupportedLocale,
  type AllowedGridSize,
  type CrosswordDifficulty,
  type CrosswordDirection,
  type CrosswordErrorCode,
  type CrosswordPuzzle,
  type CrosswordCheckResult,
  type InvalidEntryReason,
} from '../../lib/crosswordGenerator'

interface CrosswordCopy {
  privacyBadge: string
  privacyNote: string
  settingsTitle: string
  titleLabel: string
  titlePlaceholder: string
  defaultPuzzleTitle: string
  difficultyLabel: string
  difficulties: Record<CrosswordDifficulty, { label: string; hint: string }>
  gridSizeLabel: string
  presetsLabel: string
  inputTitle: string
  inputPlaceholder: string
  inputHint: (maxSize: number) => string
  clearListBtn: string
  statsValid: (n: number) => string
  statsDupes: (n: number) => string
  statsInvalid: (n: number) => string
  statsPlaced: (placed: number, total: number) => string
  statsCrossings: (n: number) => string
  statsFilled: (filled: number, total: number) => string
  statsHints: (n: number) => string
  generateBtn: string
  checkBtn: string
  hintBtn: string
  showAnswerBtn: string
  hideAnswerBtn: string
  clearInputsBtn: string
  printBtn: string
  copyPuzzleBtn: string
  copySolutionBtn: string
  printHint: string
  printMeta: (rows: number, cols: number, words: number) => string
  acrossTitle: string
  downTitle: string
  directionLabel: (dir: CrosswordDirection) => string
  unplacedTitle: (count: number) => string
  unplacedNote: string
  invalidListTitle: (count: number) => string
  invalidLineLabel: (line: number) => string
  invalidReasons: Record<InvalidEntryReason, string>
  duplicateNote: (words: string[]) => string
  answerBanner: string
  keyboardHint: string
  gridAria: string
  cellAria: (r: number, c: number, num: number | null, val: string) => string
  statusSolved: (hints: number) => string
  statusCheckWrong: (wrong: number, empty: number) => string
  statusCheckOkSoFar: (empty: number) => string
  statusHintFilled: (r: number, c: number, ch: string) => string
  statusNoHint: string
  errorTitle: string
  errors: Record<CrosswordErrorCode, string>
  emptyTitle: string
  emptyDesc: string
  lineInputAria: string
  titleInputAria: string
}

const CW_I18N: Record<SupportedLocale, CrosswordCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '词表解析、交叉排版、编号生成与答案校验全部在浏览器本地完成，零网络请求，内容不会上传或保存，刷新页面即清空。',
    settingsTitle: '词表与排版设置',
    titleLabel: '谜题标题（可选）',
    titlePlaceholder: '例如：周末英语填字挑战',
    defaultPuzzleTitle: '填字游戏谜题',
    difficultyLabel: '布局规模',
    difficulties: {
      easy: { label: '紧凑', hint: '默认 12×12 上限' },
      medium: { label: '标准', hint: '默认 15×15 上限' },
      hard: { label: '宽松', hint: '默认 18×18 上限' },
    },
    gridSizeLabel: '网格上限',
    presetsLabel: '快速示例',
    inputTitle: '单词与提示词表（每行一条）',
    inputPlaceholder: '格式：WORD: 提示内容\n支持分隔符 :  ：  |  Tab  ;  ,  - ',
    inputHint: maxSize =>
      `单词仅支持英文字母（A-Z），长度 ${MIN_WORD_LENGTH}–${maxSize}，最多排入 ${MAX_WORDS} 词，自动大写并去重。`,
    clearListBtn: '清空词表',
    statsValid: n => `有效 ${n} 词`,
    statsDupes: n => `重复 ${n}`,
    statsInvalid: n => `无效 ${n}`,
    statsPlaced: (placed, total) => `已排入 ${placed}/${total}`,
    statsCrossings: n => `交叉点 ${n}`,
    statsFilled: (filled, total) => `已填 ${filled}/${total}`,
    statsHints: n => `提示 ${n}`,
    generateBtn: '重新生成',
    checkBtn: '检查答案',
    hintBtn: '提示一格',
    showAnswerBtn: '显示答案',
    hideAnswerBtn: '隐藏答案',
    clearInputsBtn: '清空填字',
    printBtn: '打印题目',
    copyPuzzleBtn: '复制题目',
    copySolutionBtn: '复制答案',
    printHint: '打印预览仅输出空白编号网格与横/竖线索（自动隐藏你的填字与答案），适合纸上作答。',
    printMeta: (rows, cols, words) => `${rows} × ${cols} 网格 · 共 ${words} 词`,
    acrossTitle: '横向（Across）',
    downTitle: '纵向（Down）',
    directionLabel: dir => (dir === 'across' ? '横向' : '纵向'),
    unplacedTitle: count => `未能排入的单词（${count}）`,
    unplacedNote: '以下单词在当前网格上限下无法与已有单词合法交叉，可尝试增大网格上限、更换词表或重新生成：',
    invalidListTitle: count => `已忽略的无效行（${count}）`,
    invalidLineLabel: line => `第 ${line} 行`,
    invalidReasons: {
      missing_separator: '缺少分隔符（请用 : | Tab , 等分隔单词与提示）',
      invalid_chars: '单词含非英文字母字符',
      too_short: `单词过短（至少 ${MIN_WORD_LENGTH} 个字母）`,
      too_long: '单词超出当前网格上限长度',
      missing_clue: '缺少提示内容',
    },
    duplicateNote: words => `已自动去重：${words.join('、')}`,
    answerBanner: '当前正在预览标准答案（不会覆盖你已填写的字母）。',
    keyboardHint: '点击格子输入 A–Z；再次点击交叉格或按 Space 切换横/竖方向；方向键移动，Backspace 删除。',
    gridAria: '填字游戏网格',
    cellAria: (r, c, num, val) =>
      `第 ${r + 1} 行第 ${c + 1} 列${num ? `，编号 ${num}` : ''}，${val ? `已填 ${val}` : '空白'}`,
    statusSolved: hints => `恭喜全部答对！（使用提示 ${hints} 次）`,
    statusCheckWrong: (wrong, empty) => `发现 ${wrong} 格填写有误，仍有 ${empty} 格未填写。`,
    statusCheckOkSoFar: empty => `已填写部分全部正确，还有 ${empty} 格待填写。`,
    statusHintFilled: (r, c, ch) => `已在第 ${r + 1} 行第 ${c + 1} 列填入提示字母「${ch}」。`,
    statusNoHint: '所有格子均已填写正确！',
    errorTitle: '暂时无法生成填字网格',
    errors: {
      empty_list: '请先输入至少两条“单词: 提示”词条。',
      invalid_grid_size: '网格尺寸无效，请选择 8–24 之间的整数。',
      no_valid_entries: '当前输入中没有有效词条，请检查格式与单词字符。',
      generation_failed: '排版失败，请调整词表或增大网格上限后重试。',
    },
    emptyTitle: '准备就绪',
    emptyDesc: '在上方输入“单词: 提示”或点击快速示例，即可生成可交互、可打印的交叉填字游戏。',
    lineInputAria: '单词与提示词表输入框',
    titleInputAria: '谜题标题输入框',
  },
  'en-US': {
    privacyBadge: 'Client-side only · No upload or storage',
    privacyNote:
      'Parsing, crossing layout, clue numbering, and answer checking all run locally in your browser with zero network requests. Nothing is uploaded or saved.',
    settingsTitle: 'Word List & Layout Settings',
    titleLabel: 'Puzzle Title (optional)',
    titlePlaceholder: 'e.g. Weekend Vocabulary Crossword',
    defaultPuzzleTitle: 'Crossword Puzzle',
    difficultyLabel: 'Layout Size',
    difficulties: {
      easy: { label: 'Compact', hint: 'Default 12×12 cap' },
      medium: { label: 'Standard', hint: 'Default 15×15 cap' },
      hard: { label: 'Spacious', hint: 'Default 18×18 cap' },
    },
    gridSizeLabel: 'Max Grid Size',
    presetsLabel: 'Quick Presets',
    inputTitle: 'Words & Clues (one per line)',
    inputPlaceholder: 'Format: WORD: Clue text\nSupported separators: :  |  Tab  ;  ,  - ',
    inputHint: maxSize =>
      `A–Z letters only, length ${MIN_WORD_LENGTH}–${maxSize}, up to ${MAX_WORDS} words placed. Auto-uppercased & deduplicated.`,
    clearListBtn: 'Clear List',
    statsValid: n => `${n} valid`,
    statsDupes: n => `${n} dupes`,
    statsInvalid: n => `${n} invalid`,
    statsPlaced: (placed, total) => `Placed ${placed}/${total}`,
    statsCrossings: n => `${n} crossings`,
    statsFilled: (filled, total) => `Filled ${filled}/${total}`,
    statsHints: n => `Hints ${n}`,
    generateBtn: 'Regenerate',
    checkBtn: 'Check',
    hintBtn: 'Hint',
    showAnswerBtn: 'Show Answers',
    hideAnswerBtn: 'Hide Answers',
    clearInputsBtn: 'Clear Inputs',
    printBtn: 'Print Puzzle',
    copyPuzzleBtn: 'Copy Puzzle',
    copySolutionBtn: 'Copy Answers',
    printHint: 'Print view outputs only the blank numbered grid and Across/Down clues (user inputs and answers are hidden).',
    printMeta: (rows, cols, words) => `${rows} × ${cols} grid · ${words} words`,
    acrossTitle: 'Across',
    downTitle: 'Down',
    directionLabel: dir => (dir === 'across' ? 'Across' : 'Down'),
    unplacedTitle: count => `Unplaced words (${count})`,
    unplacedNote: 'These words could not legally intersect within the current grid cap. Try a larger grid size or regenerate:',
    invalidListTitle: count => `Ignored invalid lines (${count})`,
    invalidLineLabel: line => `Line ${line}`,
    invalidReasons: {
      missing_separator: 'Missing separator (use :, |, Tab, comma, etc.)',
      invalid_chars: 'Word contains non-A–Z characters',
      too_short: `Word too short (min ${MIN_WORD_LENGTH} letters)`,
      too_long: 'Word exceeds current max grid size',
      missing_clue: 'Missing clue text',
    },
    duplicateNote: words => `Deduplicated: ${words.join(', ')}`,
    answerBanner: 'Showing answer key preview (your typed letters are preserved).',
    keyboardHint: 'Click a cell and type A–Z. Click an intersection again or press Space to toggle direction. Arrows move; Backspace deletes.',
    gridAria: 'Crossword puzzle grid',
    cellAria: (r, c, num, val) =>
      `Row ${r + 1}, Column ${c + 1}${num ? `, clue ${num}` : ''}, ${val ? `filled ${val}` : 'empty'}`,
    statusSolved: hints => `All answers correct! (Hints used: ${hints})`,
    statusCheckWrong: (wrong, empty) => `${wrong} wrong cell(s), ${empty} empty cell(s) remaining.`,
    statusCheckOkSoFar: empty => `Everything filled so far is correct — ${empty} cell(s) left.`,
    statusHintFilled: (r, c, ch) => `Filled hint "${ch}" at row ${r + 1}, column ${c + 1}.`,
    statusNoHint: 'All cells are already filled correctly!',
    errorTitle: 'Unable to generate crossword',
    errors: {
      empty_list: 'Please enter at least one "WORD: clue" line.',
      invalid_grid_size: 'Grid size must be an integer between 8 and 24.',
      no_valid_entries: 'No valid entries found. Check separators and A–Z letters.',
      generation_failed: 'Could not place words into the grid. Try a larger size.',
    },
    emptyTitle: 'Ready to generate',
    emptyDesc: 'Enter "WORD: clue" lines above or pick a quick preset to create an interactive, printable crossword.',
    lineInputAria: 'Words and clues input',
    titleInputAria: 'Puzzle title input',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote:
      'リスト解析、交差配置、番号付与、答え合わせはすべてブラウザ内で実行され、外部通信・アップロード・保存は一切行いません。',
    settingsTitle: '単語リストと配置設定',
    titleLabel: 'パズルタイトル（任意）',
    titlePlaceholder: '例：週末英単語クロスワード',
    defaultPuzzleTitle: 'クロスワードパズル',
    difficultyLabel: '配置サイズ',
    difficulties: {
      easy: { label: 'コンパクト', hint: '初期値 12×12 上限' },
      medium: { label: '標準', hint: '初期値 15×15 上限' },
      hard: { label: 'ゆったり', hint: '初期値 18×18 上限' },
    },
    gridSizeLabel: 'グリッド上限',
    presetsLabel: 'サンプル',
    inputTitle: '単語とヒント（1行に1件）',
    inputPlaceholder: '形式: WORD: ヒント文\n区切り記号: :  ：  |  Tab  ;  ,  - ',
    inputHint: maxSize =>
      `英字 A–Z のみ、長さ ${MIN_WORD_LENGTH}–${maxSize}、最大 ${MAX_WORDS} 語配置。自動で大文字化・重複除去されます。`,
    clearListBtn: 'リスト消去',
    statsValid: n => `有効 ${n} 語`,
    statsDupes: n => `重複 ${n}`,
    statsInvalid: n => `無効 ${n}`,
    statsPlaced: (placed, total) => `配置 ${placed}/${total}`,
    statsCrossings: n => `交差 ${n}`,
    statsFilled: (filled, total) => `入力 ${filled}/${total}`,
    statsHints: n => `ヒント ${n}`,
    generateBtn: '再生成',
    checkBtn: '答え合わせ',
    hintBtn: 'ヒント',
    showAnswerBtn: '答えを表示',
    hideAnswerBtn: '答えを隠す',
    clearInputsBtn: '入力クリア',
    printBtn: '印刷する',
    copyPuzzleBtn: '問題をコピー',
    copySolutionBtn: '解答をコピー',
    printHint: '印刷時は番号付き空白マスとタテ・ヨコのカギのみを出力します（入力や解答は非表示）。',
    printMeta: (rows, cols, words) => `${rows} × ${cols} グリッド · 全 ${words} 語`,
    acrossTitle: 'ヨコのカギ（Across）',
    downTitle: 'タテのカギ（Down）',
    directionLabel: dir => (dir === 'across' ? 'ヨコ' : 'タテ'),
    unplacedTitle: count => `配置できなかった単語（${count}）`,
    unplacedNote: '現在のグリッド上限では正しく交差できませんでした。上限を大きくするか再生成をお試しください：',
    invalidListTitle: count => `無視された無効な行（${count}）`,
    invalidLineLabel: line => `${line} 行目`,
    invalidReasons: {
      missing_separator: '区切り記号がありません（: | Tab , などを使用）',
      invalid_chars: '英字以外の文字が含まれています',
      too_short: `単語が短すぎます（${MIN_WORD_LENGTH} 文字以上）`,
      too_long: 'グリッド上限の長さを超えています',
      missing_clue: 'ヒントが入力されていません',
    },
    duplicateNote: words => `重複を自動除外：${words.join('、')}`,
    answerBanner: '解答プレビューを表示中です（入力済みの文字は保持されます）。',
    keyboardHint: 'マスをクリックして A–Z を入力。交差マスの再クリックまたは Space で方向切替。矢印キーで移動、Backspace で削除。',
    gridAria: 'クロスワードパズル盤面',
    cellAria: (r, c, num, val) =>
      `${r + 1} 行 ${c + 1} 列${num ? `、番号 ${num}` : ''}、${val ? `入力 ${val}` : '空欄'}`,
    statusSolved: hints => `全問正解です！（ヒント使用 ${hints} 回）`,
    statusCheckWrong: (wrong, empty) => `誤り ${wrong} マス、未入力 ${empty} マスあります。`,
    statusCheckOkSoFar: empty => `入力済みのマスはすべて正解です。残り ${empty} マス。`,
    statusHintFilled: (r, c, ch) => `${r + 1} 行 ${c + 1} 列にヒント「${ch}」を入力しました。`,
    statusNoHint: 'すべてのマスが正しく入力されています。',
    errorTitle: 'クロスワードを生成できません',
    errors: {
      empty_list: '「WORD: ヒント」形式で 1 件以上入力してください。',
      invalid_grid_size: 'グリッドサイズは 8〜24 の整数にしてください。',
      no_valid_entries: '有効な単語が見つかりませんでした。形式をご確認ください。',
      generation_failed: '配置に失敗しました。サイズを大きくして再試行してください。',
    },
    emptyTitle: '生成準備完了',
    emptyDesc: '上に「WORD: ヒント」を入力するかサンプルを選ぶと、印刷可能なクロスワードを作成できます。',
    lineInputAria: '単語とヒント入力欄',
    titleInputAria: 'パズルタイトル入力欄',
  },
}

const CROSSWORD_PRINT_CSS = `
@media print {
  @page {
    size: auto;
    margin: 12mm;
  }
  html, body, #root, main {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
    background: #ffffff !important;
    color: #111827 !important;
  }
  body:has(#crossword-print-area) .h-screen,
  body:has(#crossword-print-area) .overflow-hidden {
    height: auto !important;
    overflow: visible !important;
    display: block !important;
  }
  body:has(#crossword-print-area) aside,
  body:has(#crossword-print-area) header,
  body:has(#crossword-print-area) footer,
  body:has(#crossword-print-area) nav,
  body:has(#crossword-print-area) .crossword-no-print {
    display: none !important;
  }
  body:has(#crossword-print-area) main {
    padding: 0 !important;
    margin: 0 !important;
  }
  body:has(#crossword-print-area) main > div {
    max-width: none !important;
    margin: 0 !important;
  }
  body:has(#crossword-print-area) main > div > div > :not(.flex-1) {
    display: none !important;
  }
  #crossword-print-area {
    display: block !important;
    border: none !important;
    box-shadow: none !important;
    background: #ffffff !important;
    color: #111827 !important;
    padding: 0 !important;
    margin: 0 auto !important;
  }
  .crossword-print-only {
    display: block !important;
  }
  .crossword-print-grid-wrap {
    margin: 0 auto 14px auto !important;
    overflow: visible !important;
  }
  .crossword-print-table {
    border-collapse: collapse !important;
    margin: 0 auto !important;
  }
  .crossword-print-cell-block {
    background: #111827 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .crossword-print-cell-open {
    background: #ffffff !important;
    border: 1px solid #111827 !important;
    color: #111827 !important;
  }
  .crossword-print-clues {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 16px !important;
    color: #111827 !important;
  }
  .crossword-print-clue-item {
    color: #111827 !important;
    background: transparent !important;
    border: none !important;
    padding: 2px 0 !important;
    font-size: 11px !important;
    line-height: 1.45 !important;
  }
  .crossword-cell-letter-screen {
    display: none !important;
  }
}
`

interface StatusBanner {
  kind: 'success' | 'warning' | 'info' | 'error'
  message: string
}

export default function CrosswordGenerator() {
  const { language } = useI18n()
  const safeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = CW_I18N[safeLocale]

  const defaultPreset = CROSSWORD_PRESETS[0]
  const [title, setTitle] = useState<string>(defaultPreset.title[safeLocale])
  const [difficulty, setDifficulty] = useState<CrosswordDifficulty>('medium')
  const [gridSize, setGridSize] = useState<AllowedGridSize>(DEFAULT_GRID_SIZE)
  const [rawInput, setRawInput] = useState<string>(defaultPreset.input[safeLocale])
  const [puzzle, setPuzzle] = useState<CrosswordPuzzle | null>(() => {
    const res = generateCrossword(defaultPreset.input[safeLocale], {
      title: defaultPreset.title[safeLocale],
      difficulty: 'medium',
      gridSize: DEFAULT_GRID_SIZE,
    })
    return res.ok && res.puzzle ? res.puzzle : null
  })
  const [errorCode, setErrorCode] = useState<CrosswordErrorCode | null>(null)
  const [userGrid, setUserGrid] = useState<Record<string, string>>({})
  const [checkResult, setCheckResult] = useState<CrosswordCheckResult | null>(null)
  const [showAnswers, setShowAnswers] = useState<boolean>(false)
  const [hintCount, setHintCount] = useState<number>(0)
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null)
  const [activeDirection, setActiveDirection] = useState<CrosswordDirection>('across')
  const [status, setStatus] = useState<StatusBanner | null>(null)
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  // 动态注入打印样式
  useEffect(() => {
    const styleId = 'crossword-generator-print-style'
    if (document.getElementById(styleId)) return
    const styleEl = document.createElement('style')
    styleEl.id = styleId
    styleEl.textContent = CROSSWORD_PRINT_CSS
    document.head.appendChild(styleEl)
    return () => {
      styleEl.remove()
    }
  }, [])

  const parsedPreview = useMemo(
    () => parseCrosswordInput(rawInput, gridSize),
    [rawInput, gridSize],
  )

  const focusCell = useCallback((row: number, col: number) => {
    const btn = cellRefs.current[cellKey(row, col)]
    if (btn) btn.focus()
  }, [])

  const runGenerate = useCallback(
    (
      nextInput: string,
      nextTitle: string,
      nextDifficulty: CrosswordDifficulty,
      nextSize: AllowedGridSize,
    ) => {
      const effectiveTitle = nextTitle.trim() || copy.defaultPuzzleTitle
      const res = generateCrossword(nextInput, {
        title: effectiveTitle,
        difficulty: nextDifficulty,
        gridSize: nextSize,
      })
      if (!res.ok || !res.puzzle) {
        setPuzzle(null)
        setErrorCode(res.error || 'generation_failed')
        setUserGrid({})
        setCheckResult(null)
        setShowAnswers(false)
        setHintCount(0)
        setSelectedCell(null)
        setStatus(null)
        return
      }
      setPuzzle(res.puzzle)
      setErrorCode(null)
      setUserGrid({})
      setCheckResult(null)
      setShowAnswers(false)
      setHintCount(0)
      setStatus(null)
      // 默认选中第一个横向词（否则第一个纵向词）起点
      const firstClue = res.puzzle.clues.across[0] || res.puzzle.clues.down[0]
      if (firstClue) {
        setSelectedCell({ row: firstClue.row, col: firstClue.col })
        setActiveDirection(firstClue.direction)
      } else {
        setSelectedCell(null)
      }
    },
    [copy.defaultPuzzleTitle],
  )

  const handleDifficultyChange = useCallback(
    (next: CrosswordDifficulty) => {
      setDifficulty(next)
      const nextSize = DIFFICULTY_SPECS[next].gridSize
      setGridSize(nextSize)
      runGenerate(rawInput, title, next, nextSize)
    },
    [rawInput, title, runGenerate],
  )

  const handleGridSizeChange = useCallback(
    (nextSize: AllowedGridSize) => {
      setGridSize(nextSize)
      runGenerate(rawInput, title, difficulty, nextSize)
    },
    [rawInput, title, difficulty, runGenerate],
  )

  const handlePresetClick = useCallback(
    (presetId: string) => {
      const preset = CROSSWORD_PRESETS.find(p => p.id === presetId)
      if (!preset) return
      const nextTitle = preset.title[safeLocale]
      const nextInput = preset.input[safeLocale]
      setTitle(nextTitle)
      setRawInput(nextInput)
      runGenerate(nextInput, nextTitle, difficulty, gridSize)
    },
    [safeLocale, difficulty, gridSize, runGenerate],
  )

  const handleClearList = useCallback(() => {
    setRawInput('')
    setPuzzle(null)
    setErrorCode(null)
    setUserGrid({})
    setCheckResult(null)
    setShowAnswers(false)
    setHintCount(0)
    setSelectedCell(null)
    setStatus(null)
  }, [])

  const handleClearInputs = useCallback(() => {
    setUserGrid({})
    setCheckResult(null)
    setShowAnswers(false)
    setHintCount(0)
    setStatus(null)
  }, [])

  const activeClueNumber = useMemo(() => {
    if (!puzzle || !selectedCell) return null
    const cell = puzzle.grid[selectedCell.row]?.[selectedCell.col]
    if (!cell || cell.letter === null) return null
    return activeDirection === 'across' ? cell.acrossNumber : cell.downNumber
  }, [puzzle, selectedCell, activeDirection])

  const progress = useMemo(() => {
    if (!puzzle) return { filled: 0, total: 0 }
    let total = 0
    let filled = 0
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.grid[r][c].letter === null) continue
        total++
        if ((userGrid[cellKey(r, c)] || '').trim()) filled++
      }
    }
    return { filled, total }
  }, [puzzle, userGrid])

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (!puzzle) return
      const cell = puzzle.grid[row]?.[col]
      if (!cell || cell.letter === null) return

      if (selectedCell && selectedCell.row === row && selectedCell.col === col) {
        // 同格再次点击：若同时属于横竖词则切换方向
        if (cell.acrossNumber !== null && cell.downNumber !== null) {
          setActiveDirection(prev => (prev === 'across' ? 'down' : 'across'))
        }
      } else {
        setSelectedCell({ row, col })
        // 尽量保持当前方向；若该格仅属于另一方向则自动切换
        if (activeDirection === 'across' && cell.acrossNumber === null && cell.downNumber !== null) {
          setActiveDirection('down')
        } else if (activeDirection === 'down' && cell.downNumber === null && cell.acrossNumber !== null) {
          setActiveDirection('across')
        }
      }
    },
    [puzzle, selectedCell, activeDirection],
  )

  const handleClueClick = useCallback(
    (row: number, col: number, direction: CrosswordDirection) => {
      setSelectedCell({ row, col })
      setActiveDirection(direction)
      focusCell(row, col)
    },
    [focusCell],
  )

  const moveStep = useCallback(
    (row: number, col: number, dr: number, dc: number) => {
      if (!puzzle) return
      let r = row + dr
      let c = col + dc
      while (r >= 0 && r < puzzle.rows && c >= 0 && c < puzzle.cols) {
        if (puzzle.grid[r][c].letter !== null) {
          setSelectedCell({ row: r, col: c })
          focusCell(r, c)
          return
        }
        r += dr
        c += dc
      }
    },
    [puzzle, focusCell],
  )

  const handleCellKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, row: number, col: number) => {
      if (!puzzle) return
      const cell = puzzle.grid[row]?.[col]
      if (!cell || cell.letter === null) return
      const key = e.key

      if (key === ' ') {
        e.preventDefault()
        if (cell.acrossNumber !== null && cell.downNumber !== null) {
          setActiveDirection(prev => (prev === 'across' ? 'down' : 'across'))
        }
        return
      }

      if (key === 'ArrowRight') {
        e.preventDefault()
        setActiveDirection('across')
        moveStep(row, col, 0, 1)
        return
      }
      if (key === 'ArrowLeft') {
        e.preventDefault()
        setActiveDirection('across')
        moveStep(row, col, 0, -1)
        return
      }
      if (key === 'ArrowDown') {
        e.preventDefault()
        setActiveDirection('down')
        moveStep(row, col, 1, 0)
        return
      }
      if (key === 'ArrowUp') {
        e.preventDefault()
        setActiveDirection('down')
        moveStep(row, col, -1, 0)
        return
      }

      if (key === 'Backspace' || key === 'Delete') {
        e.preventDefault()
        const k = cellKey(row, col)
        const hadValue = Boolean((userGrid[k] || '').trim())
        setUserGrid(prev => {
          const next = { ...prev }
          delete next[k]
          return next
        })
        if (checkResult) {
          setCheckResult(prev => {
            if (!prev) return null
            const nextMap = { ...prev.cellResults }
            nextMap[k] = 'empty'
            return { ...prev, cellResults: nextMap }
          })
        }
        if (key === 'Backspace' && !hadValue) {
          const dr = activeDirection === 'down' ? -1 : 0
          const dc = activeDirection === 'across' ? -1 : 0
          const nr = row + dr
          const nc = col + dc
          if (nr >= 0 && nc >= 0 && puzzle.grid[nr]?.[nc]?.letter !== null) {
            setSelectedCell({ row: nr, col: nc })
            focusCell(nr, nc)
          }
        }
        return
      }

      if (/^[a-zA-Z]$/.test(key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        const ch = key.toUpperCase()
        const k = cellKey(row, col)
        const nextGrid = { ...userGrid, [k]: ch }
        setUserGrid(nextGrid)
        if (checkResult) {
          setCheckResult(prev => {
            if (!prev) return null
            const nextMap = { ...prev.cellResults }
            nextMap[k] = 'empty'
            return { ...prev, cellResults: nextMap }
          })
        }

        // 自动前进到当前单词下一格
        const dr = activeDirection === 'down' ? 1 : 0
        const dc = activeDirection === 'across' ? 1 : 0
        const nr = row + dr
        const nc = col + dc
        if (
          nr < puzzle.rows &&
          nc < puzzle.cols &&
          puzzle.grid[nr]?.[nc]?.letter !== null
        ) {
          setSelectedCell({ row: nr, col: nc })
          focusCell(nr, nc)
        }
      }
    },
    [puzzle, userGrid, checkResult, activeDirection, moveStep, focusCell],
  )

  const handleCheck = useCallback(() => {
    if (!puzzle) return
    const result = checkCrosswordAnswers(puzzle, userGrid)
    setCheckResult(result)
    if (result.isAllCorrect) {
      setStatus({ kind: 'success', message: copy.statusSolved(hintCount) })
    } else if (result.wrongCells > 0) {
      setStatus({
        kind: 'warning',
        message: copy.statusCheckWrong(result.wrongCells, result.emptyCells),
      })
    } else {
      setStatus({
        kind: 'info',
        message: copy.statusCheckOkSoFar(result.emptyCells),
      })
    }
  }, [puzzle, userGrid, hintCount, copy])

  const handleHint = useCallback(() => {
    if (!puzzle) return
    const hint = getCrosswordHint(puzzle, userGrid, selectedCell)
    if (!hint) {
      setStatus({ kind: 'success', message: copy.statusNoHint })
      return
    }
    const k = cellKey(hint.row, hint.col)
    const nextGrid = { ...userGrid, [k]: hint.letter }
    setUserGrid(nextGrid)
    const nextHints = hintCount + 1
    setHintCount(nextHints)
    setSelectedCell({ row: hint.row, col: hint.col })
    focusCell(hint.row, hint.col)
    const res = checkCrosswordAnswers(puzzle, nextGrid)
    setCheckResult(null)
    if (res.isAllCorrect) {
      setStatus({ kind: 'success', message: copy.statusSolved(nextHints) })
    } else {
      setStatus({
        kind: 'info',
        message: copy.statusHintFilled(hint.row, hint.col, hint.letter),
      })
    }
  }, [puzzle, userGrid, selectedCell, hintCount, focusCell, copy])

  const copyPuzzleText = useMemo(() => {
    if (!puzzle) return ''
    return serializeCrosswordPuzzle(puzzle, {
      across: copy.acrossTitle,
      down: copy.downTitle,
    })
  }, [puzzle, copy.acrossTitle, copy.downTitle])

  const copySolutionText = useMemo(() => {
    if (!puzzle) return ''
    return serializeCrosswordSolution(puzzle, {
      across: copy.acrossTitle,
      down: copy.downTitle,
    })
  }, [puzzle, copy.acrossTitle, copy.downTitle])

  const cellPixelSize = useMemo(() => {
    if (!puzzle) return 38
    const maxDim = Math.max(puzzle.rows, puzzle.cols)
    if (maxDim <= 10) return 42
    if (maxDim <= 13) return 38
    if (maxDim <= 16) return 34
    return 30
  }, [puzzle])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* 隐私声明 */}
        <div className="crossword-no-print rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
            <span className="font-semibold mr-2">{copy.privacyBadge}</span>
            <span className="text-emerald-800/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
          </div>
        </div>

        {/* 设置与词表卡片 */}
        <section className="crossword-no-print rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Puzzle className="w-4 h-4 text-indigo-500" />
              {copy.settingsTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{copy.presetsLabel}:</span>
              {CROSSWORD_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <Sparkles className="w-3 h-3 text-indigo-500" />
                  {preset.label[safeLocale]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="crossword-title-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-300"
              >
                {copy.titleLabel}
              </label>
              <input
                id="crossword-title-input"
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={copy.titlePlaceholder}
                aria-label={copy.titleInputAria}
                maxLength={80}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-gray-600 dark:text-gray-300">
                {copy.difficultyLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {SUPPORTED_DIFFICULTIES.map(level => {
                  const active = difficulty === level
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => handleDifficultyChange(level)}
                      title={copy.difficulties[level].hint}
                      className={`px-2 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                          : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400'
                      }`}
                    >
                      {copy.difficulties[level].label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-gray-600 dark:text-gray-300">
                {copy.gridSizeLabel}
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                {ALLOWED_GRID_SIZES.map(size => {
                  const active = gridSize === size
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => handleGridSizeChange(size)}
                      className={`py-2 rounded-lg text-xs font-mono font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                          : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-indigo-400'
                      }`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="crossword-entries-input"
                className="text-xs font-medium text-gray-600 dark:text-gray-300"
              >
                {copy.inputTitle}
              </label>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium">
                  {copy.statsValid(parsedPreview.entries.length)}
                </span>
                {parsedPreview.duplicates.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-medium">
                    {copy.statsDupes(parsedPreview.duplicates.length)}
                  </span>
                )}
                {parsedPreview.invalid.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-medium">
                    {copy.statsInvalid(parsedPreview.invalid.length)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleClearList}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs text-gray-500 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {copy.clearListBtn}
                </button>
              </div>
            </div>

            <textarea
              id="crossword-entries-input"
              value={rawInput}
              onChange={e => setRawInput(e.target.value)}
              placeholder={copy.inputPlaceholder}
              aria-label={copy.lineInputAria}
              rows={7}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950 px-3.5 py-2.5 text-sm font-mono text-gray-900 dark:text-gray-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.inputHint(gridSize)}</p>

            {parsedPreview.duplicates.length > 0 && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                {copy.duplicateNote(parsedPreview.duplicates)}
              </p>
            )}

            {parsedPreview.invalid.length > 0 && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/30 p-3 text-xs text-rose-800 dark:text-rose-200 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {copy.invalidListTitle(parsedPreview.invalid.length)}
                </div>
                <ul className="space-y-0.5 pl-4 list-disc max-h-28 overflow-y-auto">
                  {parsedPreview.invalid.slice(0, 12).map((item, idx) => (
                    <li key={`${item.line}-${idx}`}>
                      <span className="font-mono font-medium">{copy.invalidLineLabel(item.line)}</span>:{' '}
                      <span className="font-mono opacity-80">{item.raw}</span> — {copy.invalidReasons[item.reason]}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 操作按钮条 */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => runGenerate(rawInput, title, difficulty, gridSize)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
            >
              <Shuffle className="w-4 h-4" />
              {copy.generateBtn}
            </button>

            <button
              type="button"
              onClick={handleCheck}
              disabled={!puzzle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 disabled:opacity-40 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              {copy.checkBtn}
            </button>

            <button
              type="button"
              onClick={handleHint}
              disabled={!puzzle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 disabled:opacity-40 transition-colors"
            >
              <Lightbulb className="w-4 h-4" />
              {copy.hintBtn}
            </button>

            <button
              type="button"
              onClick={() => setShowAnswers(prev => !prev)}
              disabled={!puzzle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 transition-colors"
            >
              {showAnswers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showAnswers ? copy.hideAnswerBtn : copy.showAnswerBtn}
            </button>

            <button
              type="button"
              onClick={handleClearInputs}
              disabled={!puzzle || progress.filled === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 transition-colors"
            >
              <Eraser className="w-4 h-4" />
              {copy.clearInputsBtn}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={!puzzle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 transition-colors"
            >
              <Printer className="w-4 h-4" />
              {copy.printBtn}
            </button>

            {puzzle && (
              <>
                <CopyButton text={copyPuzzleText} label={copy.copyPuzzleBtn} />
                <CopyButton text={copySolutionText} label={copy.copySolutionBtn} />
              </>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{copy.printHint}</p>
        </section>

        {/* 错误提示 */}
        {errorCode && (
          <div className="crossword-no-print rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="text-sm text-rose-900 dark:text-rose-200">
              <p className="font-semibold">{copy.errorTitle}</p>
              <p className="mt-0.5 opacity-90">{copy.errors[errorCode]}</p>
            </div>
          </div>
        )}

        {/* 排不下的单词警告 */}
        {puzzle && puzzle.unplaced.length > 0 && (
          <div className="crossword-no-print rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              {copy.unplacedTitle(puzzle.unplaced.length)}
            </div>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90">{copy.unplacedNote}</p>
            <div className="flex flex-wrap gap-2">
              {puzzle.unplaced.map(entry => (
                <span
                  key={entry.word}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-gray-900/80 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200"
                  title={entry.clue}
                >
                  <span className="font-mono font-semibold">{entry.word}</span>
                  <span className="opacity-70 max-w-[180px] truncate">{entry.clue}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 状态提示条 */}
        {status && (
          <div
            className={`crossword-no-print rounded-xl border px-4 py-3 flex items-center gap-2.5 text-sm font-medium ${
              status.kind === 'success'
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                : status.kind === 'warning'
                  ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                  : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
            }`}
          >
            {status.kind === 'success' ? (
              <Trophy className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {/* 答案预览提示 */}
        {puzzle && showAnswers && (
          <div className="crossword-no-print rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-2.5 text-xs sm:text-sm text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
            <Eye className="w-4 h-4 shrink-0" />
            <span>{copy.answerBanner}</span>
          </div>
        )}

        {/* 空状态 */}
        {!puzzle && !errorCode && (
          <div className="crossword-no-print rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 p-12 text-center space-y-2">
            <Puzzle className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto" />
            <h3 className="text-base font-semibold text-gray-700 dark:text-gray-200">{copy.emptyTitle}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">{copy.emptyDesc}</p>
          </div>
        )}

        {/* 核心填字网格与线索区（支持纯净打印） */}
        {puzzle && (
          <section
            id="crossword-print-area"
            className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-6 shadow-sm space-y-6"
          >
            {/* 仅打印时出现的标题栏 */}
            <div className="hidden crossword-print-only text-center border-b border-gray-300 pb-3 mb-4">
              <h1 className="text-xl font-bold text-gray-900">{puzzle.title}</h1>
              <p className="text-xs text-gray-600 mt-1">
                {copy.printMeta(puzzle.rows, puzzle.cols, puzzle.placed.length)}
              </p>
            </div>

            {/* 屏幕端统计信息 */}
            <div className="crossword-no-print flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{puzzle.title}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{copy.keyboardHint}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-mono">
                  {puzzle.rows}×{puzzle.cols}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium">
                  {copy.statsPlaced(puzzle.placed.length, puzzle.placed.length + puzzle.unplaced.length)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium">
                  {copy.statsCrossings(puzzle.intersectionCount)}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium">
                  {copy.statsFilled(progress.filled, progress.total)}
                </span>
                {hintCount > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-medium">
                    {copy.statsHints(hintCount)}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* 填字网格 */}
              <div className="xl:col-span-7 overflow-x-auto crossword-print-grid-wrap">
                <table
                  role="grid"
                  aria-label={copy.gridAria}
                  className="crossword-print-table border-collapse mx-auto select-none"
                >
                  <tbody>
                    {puzzle.grid.map((rowCells, r) => (
                      <tr key={r}>
                        {rowCells.map((cell, c) => {
                          if (cell.letter === null) {
                            return (
                              <td
                                key={c}
                                className="crossword-print-cell-block bg-gray-900 dark:bg-gray-950 border border-gray-800 dark:border-gray-900"
                                style={{ width: cellPixelSize, height: cellPixelSize }}
                              />
                            )
                          }

                          const k = cellKey(r, c)
                          const isSelected =
                            selectedCell !== null && selectedCell.row === r && selectedCell.col === c
                          const inActiveWord =
                            activeClueNumber !== null &&
                            ((activeDirection === 'across' && cell.acrossNumber === activeClueNumber) ||
                              (activeDirection === 'down' && cell.downNumber === activeClueNumber))
                          const userVal = (userGrid[k] || '').trim().toUpperCase()
                          const displayChar = showAnswers ? cell.letter : userVal
                          const isPreviewOnly = showAnswers && userVal !== cell.letter
                          const cellStatus = checkResult?.cellResults[k]

                          let bgClass = 'bg-white dark:bg-gray-100 text-gray-900'
                          if (isSelected) {
                            bgClass = 'bg-indigo-200 dark:bg-indigo-300 text-gray-950 ring-2 ring-inset ring-indigo-600'
                          } else if (cellStatus === 'wrong' && !showAnswers) {
                            bgClass = 'bg-rose-100 dark:bg-rose-200 text-rose-900'
                          } else if (cellStatus === 'correct' && !showAnswers) {
                            bgClass = 'bg-emerald-100 dark:bg-emerald-200 text-emerald-900'
                          } else if (inActiveWord) {
                            bgClass = 'bg-indigo-50 dark:bg-indigo-100 text-gray-950'
                          }

                          return (
                            <td
                              key={c}
                              className="crossword-print-cell-open p-0 border border-gray-700 dark:border-gray-600 relative"
                              style={{ width: cellPixelSize, height: cellPixelSize }}
                            >
                              <button
                                ref={el => {
                                  cellRefs.current[k] = el
                                }}
                                type="button"
                                onClick={() => handleCellClick(r, c)}
                                onKeyDown={e => handleCellKeyDown(e, r, c)}
                                aria-label={copy.cellAria(r, c, cell.number, userVal)}
                                className={`w-full h-full flex items-center justify-center relative focus:outline-none transition-colors ${bgClass}`}
                              >
                                {cell.number !== null && (
                                  <span className="absolute top-0.5 left-1 text-[9px] leading-none font-semibold text-gray-600 pointer-events-none">
                                    {cell.number}
                                  </span>
                                )}
                                <span
                                  className={`crossword-cell-letter-screen font-mono font-bold text-sm sm:text-base leading-none ${
                                    isPreviewOnly ? 'text-indigo-700 opacity-85' : ''
                                  }`}
                                >
                                  {displayChar}
                                </span>
                              </button>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* 横竖线索栏 */}
              <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-5 crossword-print-clues">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-1.5">
                    <span>{copy.acrossTitle}</span>
                    <span className="text-xs font-normal text-gray-500">{puzzle.clues.across.length}</span>
                  </h3>
                  <ul className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
                    {puzzle.clues.across.map(clue => {
                      const isActive =
                        activeDirection === 'across' && activeClueNumber === clue.number
                      return (
                        <li key={`across-${clue.number}`}>
                          <button
                            type="button"
                            onClick={() => handleClueClick(clue.row, clue.col, 'across')}
                            className={`crossword-print-clue-item w-full text-left px-2.5 py-1.5 rounded-lg text-xs sm:text-sm transition-colors border ${
                              isActive
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200 font-medium'
                                : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <span className="font-mono font-bold mr-1.5">{clue.number}.</span>
                            <span>{clue.clue}</span>
                            <span className="ml-1.5 text-[11px] opacity-60 font-mono">
                              ({clue.length})
                            </span>
                            {showAnswers && (
                              <span className="crossword-no-print ml-1.5 text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                                [{clue.answer}]
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-1.5">
                    <span>{copy.downTitle}</span>
                    <span className="text-xs font-normal text-gray-500">{puzzle.clues.down.length}</span>
                  </h3>
                  <ul className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
                    {puzzle.clues.down.map(clue => {
                      const isActive =
                        activeDirection === 'down' && activeClueNumber === clue.number
                      return (
                        <li key={`down-${clue.number}`}>
                          <button
                            type="button"
                            onClick={() => handleClueClick(clue.row, clue.col, 'down')}
                            className={`crossword-print-clue-item w-full text-left px-2.5 py-1.5 rounded-lg text-xs sm:text-sm transition-colors border ${
                              isActive
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200 font-medium'
                                : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            <span className="font-mono font-bold mr-1.5">{clue.number}.</span>
                            <span>{clue.clue}</span>
                            <span className="ml-1.5 text-[11px] opacity-60 font-mono">
                              ({clue.length})
                            </span>
                            {showAnswers && (
                              <span className="crossword-no-print ml-1.5 text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                                [{clue.answer}]
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </ToolPage>
  )
}
