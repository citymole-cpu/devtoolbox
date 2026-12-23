import { useState, useMemo, useCallback } from 'react'
import {
  Printer,
  Shuffle,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  RotateCcw,
  Trash2,
  Sparkles,
  Grid,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ALLOWED_GRID_SIZES,
  DEFAULT_GRID_SIZE,
  DIRECTION_VECTORS,
  MAX_WORDS,
  MIN_WORD_LENGTH,
  WORD_SEARCH_PRESETS,
  parseWordList,
  generateWordSearch,
  serializeWordSearch,
  serializeAnswerKey,
  type SupportedLocale,
  type AllowedGridSize,
  type WordSearchDifficulty,
  type WordSearchErrorCode,
  type WordSearchErrorDetail,
} from '../../lib/wordSearchGenerator'

interface WordSearchCopy {
  privacyBadge: string
  privacyNote: string
  settingsTitle: string
  titleLabel: string
  titlePlaceholder: string
  defaultPuzzleTitle: string
  gridSizeLabel: string
  difficultyLabel: string
  difficulties: Record<WordSearchDifficulty, { label: string; hint: string }>
  wordListTitle: string
  wordListPlaceholder: string
  wordListHint: (size: number) => string
  presetsLabel: string
  clearBtn: string
  statsValid: (n: number) => string
  statsDupes: (n: number) => string
  statsInvalid: (n: number) => string
  regenerateBtn: string
  resetBtn: string
  showAnswersBtn: string
  hideAnswersBtn: string
  printBtn: string
  copyPuzzleBtn: string
  copyAnswersBtn: string
  printHint: string
  wordBankTitle: (count: number) => string
  answerTableTitle: string
  answerColWord: string
  answerColStart: string
  answerColEnd: string
  answerColDir: string
  answerClickHint: string
  metaSummary: (size: number, words: number, overlaps: number) => string
  errorTitle: string
  errors: Record<WordSearchErrorCode, (detail?: WordSearchErrorDetail) => string>
  invalidReasonLabel: Record<'invalid_chars' | 'too_short' | 'too_long', string>
  emptyStateTitle: string
  emptyStateDesc: string
  wordListAria: string
  titleInputAria: string
}

const WS_I18N: Record<SupportedLocale, WordSearchCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '单词搜索谜题的解析、排词与填充全部在浏览器本地完成，零网络请求，词表与谜题不会上传或保存，刷新页面即清空。',
    settingsTitle: '谜题设置',
    titleLabel: '谜题标题（可选）',
    titlePlaceholder: '例如：周末动物单词挑战',
    defaultPuzzleTitle: '单词搜索谜题',
    gridSizeLabel: '网格尺寸',
    difficultyLabel: '难度（藏词方向）',
    difficulties: {
      easy: { label: '简单', hint: '→ ↓（横、竖正向）' },
      medium: { label: '中等', hint: '→ ↓ ↘（含正斜向）' },
      hard: { label: '困难', hint: '8 方向（横/竖/斜 + 反向）' },
    },
    wordListTitle: '待藏单词列表（每行一个，或用逗号/分号/Tab 分隔）',
    wordListPlaceholder: '例如：\nTIGER\nPANDA\nDOLPHIN\nEAGLE',
    wordListHint: size =>
      `仅支持英文字母（A-Z），长度 ${MIN_WORD_LENGTH}–${size}，最多 ${MAX_WORDS} 个，自动转大写并去重。`,
    presetsLabel: '快速示例',
    clearBtn: '清空词表',
    statsValid: n => `有效 ${n} 词`,
    statsDupes: n => `已去重 ${n}`,
    statsInvalid: n => `异常 ${n}`,
    regenerateBtn: '重新生成',
    resetBtn: '重置',
    showAnswersBtn: '显示答案',
    hideAnswersBtn: '隐藏答案',
    printBtn: '打印谜题',
    copyPuzzleBtn: '复制谜题',
    copyAnswersBtn: '复制答案坐标',
    printHint: '打印预览会自动隐藏侧栏、操作区与答案高亮，仅输出纯净谜题网格与待找词表。',
    wordBankTitle: count => `待找单词（${count}）`,
    answerTableTitle: '答案坐标对照（行,列 从 1 开始）',
    answerColWord: '单词',
    answerColStart: '起点',
    answerColEnd: '终点',
    answerColDir: '方向',
    answerClickHint: '显示答案后点击词表中的单词可单独高亮。',
    metaSummary: (size, words, overlaps) =>
      `${size}×${size} 网格 · ${words} 个单词 · ${overlaps} 处交叉复用`,
    errorTitle: '无法生成谜题',
    errors: {
      empty_list: () => '请输入至少 1 个有效英文单词。',
      invalid_grid_size: d => `网格尺寸须为 ${d?.min ?? 6}–${d?.max ?? 24} 之间的整数。`,
      invalid_directions: () => '方向集合无效，请重新选择难度。',
      invalid_words: d =>
        `检测到含非法字符或过短的条目（如 “${d?.word ?? ''}”），仅允许纯英文字母且长度至少为 ${MIN_WORD_LENGTH}。`,
      word_too_long: d =>
        `单词 “${d?.word ?? ''}” 长度超过当前网格尺寸（${d?.gridSize ?? ''}），请缩短单词或增大网格。`,
      too_many_words: d => `单词数量（${d?.count ?? 0}）超过上限 ${d?.max ?? MAX_WORDS} 个。`,
      placement_failed: d =>
        `已尝试 ${d?.attempts ?? 50} 次仍无法放下单词 “${d?.word ?? ''}”，请增大网格尺寸或减少单词数量。`,
    },
    invalidReasonLabel: {
      invalid_chars: '含非字母字符',
      too_short: `少于 ${MIN_WORD_LENGTH} 个字母`,
      too_long: '超出网格长度',
    },
    emptyStateTitle: '等待有效词表',
    emptyStateDesc: '在上方输入英文单词或点击快速示例，即可生成可打印的字母谜题。',
    wordListAria: '单词搜索词表输入框',
    titleInputAria: '谜题标题输入框',
  },
  'en-US': {
    privacyBadge: 'Client-Side Only · Zero Uploads or Storage',
    privacyNote:
      'Word parsing, placement, and letter filling all run locally in your browser with zero network requests. Nothing is uploaded or saved.',
    settingsTitle: 'Puzzle Settings',
    titleLabel: 'Puzzle Title (optional)',
    titlePlaceholder: 'e.g. Weekend Animal Word Search',
    defaultPuzzleTitle: 'WORD SEARCH',
    gridSizeLabel: 'Grid Size',
    difficultyLabel: 'Difficulty (Directions)',
    difficulties: {
      easy: { label: 'Easy', hint: '→ ↓ (Horizontal & vertical)' },
      medium: { label: 'Medium', hint: '→ ↓ ↘ (Adds diagonal)' },
      hard: { label: 'Hard', hint: 'All 8 directions (incl. reverse)' },
    },
    wordListTitle: 'Word List (one per line, or separated by comma / semicolon / tab)',
    wordListPlaceholder: 'e.g.\nTIGER\nPANDA\nDOLPHIN\nEAGLE',
    wordListHint: size =>
      `Letters A–Z only, length ${MIN_WORD_LENGTH}–${size}, max ${MAX_WORDS} words. Automatically uppercased & deduplicated.`,
    presetsLabel: 'Presets',
    clearBtn: 'Clear',
    statsValid: n => `${n} valid`,
    statsDupes: n => `${n} dupes removed`,
    statsInvalid: n => `${n} invalid`,
    regenerateBtn: 'Regenerate',
    resetBtn: 'Reset',
    showAnswersBtn: 'Show Answers',
    hideAnswersBtn: 'Hide Answers',
    printBtn: 'Print Puzzle',
    copyPuzzleBtn: 'Copy Puzzle',
    copyAnswersBtn: 'Copy Answer Key',
    printHint:
      'Print view automatically hides the sidebar, controls, and answer highlights, outputting only the clean grid and word list.',
    wordBankTitle: count => `Word List (${count})`,
    answerTableTitle: 'Answer Key Coordinates (1-indexed row,col)',
    answerColWord: 'Word',
    answerColStart: 'Start',
    answerColEnd: 'End',
    answerColDir: 'Dir',
    answerClickHint: 'When answers are shown, click a word to spotlight it.',
    metaSummary: (size, words, overlaps) =>
      `${size}×${size} grid · ${words} words · ${overlaps} overlaps`,
    errorTitle: 'Could not generate puzzle',
    errors: {
      empty_list: () => 'Please enter at least 1 valid English word.',
      invalid_grid_size: d => `Grid size must be an integer between ${d?.min ?? 6} and ${d?.max ?? 24}.`,
      invalid_directions: () => 'Invalid direction set. Please pick a difficulty.',
      invalid_words: d =>
        `Invalid characters or too-short entry detected (e.g. "${d?.word ?? ''}"). Use A–Z letters only, min length ${MIN_WORD_LENGTH}.`,
      word_too_long: d =>
        `Word "${d?.word ?? ''}" is longer than the grid size (${d?.gridSize ?? ''}). Shorten it or choose a larger grid.`,
      too_many_words: d => `Word count (${d?.count ?? 0}) exceeds the limit of ${d?.max ?? MAX_WORDS}.`,
      placement_failed: d =>
        `Could not place "${d?.word ?? ''}" after ${d?.attempts ?? 50} attempts. Try a larger grid or fewer words.`,
    },
    invalidReasonLabel: {
      invalid_chars: 'non-letter chars',
      too_short: `shorter than ${MIN_WORD_LENGTH}`,
      too_long: 'exceeds grid size',
    },
    emptyStateTitle: 'Waiting for a valid word list',
    emptyStateDesc: 'Enter English words above or pick a preset to generate a printable puzzle.',
    wordListAria: 'Word search word list input',
    titleInputAria: 'Puzzle title input',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote:
      '単語解析・配置・埋め文字生成はすべてブラウザ内でローカル処理されます。外部通信や保存は行わず、再読み込みで消去されます。',
    settingsTitle: 'パズル設定',
    titleLabel: 'パズルタイトル（任意）',
    titlePlaceholder: '例：動物ワードサーチ',
    defaultPuzzleTitle: 'ワードサーチパズル',
    gridSizeLabel: 'グリッドサイズ',
    difficultyLabel: '難易度（配置方向）',
    difficulties: {
      easy: { label: '簡単', hint: '→ ↓（横・縦 正方向）' },
      medium: { label: '普通', hint: '→ ↓ ↘（斜めを追加）' },
      hard: { label: '難しい', hint: '全 8 方向（逆方向あり）' },
    },
    wordListTitle: '単語リスト（1行に1語、またはカンマ・セミコロン・タブ区切り）',
    wordListPlaceholder: '例：\nTIGER\nPANDA\nDOLPHIN\nEAGLE',
    wordListHint: size =>
      `英字 A–Z のみ、${MIN_WORD_LENGTH}〜${size} 文字、最大 ${MAX_WORDS} 語。自動で全大文字化・重複除外します。`,
    presetsLabel: 'サンプル',
    clearBtn: 'クリア',
    statsValid: n => `有効 ${n} 語`,
    statsDupes: n => `重複除外 ${n}`,
    statsInvalid: n => `不正 ${n}`,
    regenerateBtn: '再生成',
    resetBtn: 'リセット',
    showAnswersBtn: '答えを表示',
    hideAnswersBtn: '答えを隠す',
    printBtn: 'パズルを印刷',
    copyPuzzleBtn: 'パズルをコピー',
    copyAnswersBtn: '解答座標をコピー',
    printHint:
      '印刷時はサイドバー・操作パネル・答えハイライトを自動で非表示にし、パズルと単語リストのみ印刷します。',
    wordBankTitle: count => `探す単語（${count}）`,
    answerTableTitle: '解答座標（行,列 は 1 始まり）',
    answerColWord: '単語',
    answerColStart: '開始',
    answerColEnd: '終了',
    answerColDir: '方向',
    answerClickHint: '答え表示中に単語をクリックすると強調表示されます。',
    metaSummary: (size, words, overlaps) =>
      `${size}×${size} グリッド · ${words} 語 · 交差 ${overlaps} 箇所`,
    errorTitle: 'パズルを生成できません',
    errors: {
      empty_list: () => '有効な英単語を 1 つ以上入力してください。',
      invalid_grid_size: d => `グリッドサイズは ${d?.min ?? 6}〜${d?.max ?? 24} の整数を指定してください。`,
      invalid_directions: () => '方向設定が無効です。難易度を選び直してください。',
      invalid_words: d =>
        `英字以外または短すぎる項目があります（例：「${d?.word ?? ''}」）。A–Z のみ・${MIN_WORD_LENGTH} 文字以上で入力してください。`,
      word_too_long: d =>
        `単語「${d?.word ?? ''}」がグリッドサイズ（${d?.gridSize ?? ''}）を超えています。単語を短くするかグリッドを大きくしてください。`,
      too_many_words: d => `単語数（${d?.count ?? 0}）が上限 ${d?.max ?? MAX_WORDS} を超えています。`,
      placement_failed: d =>
        `${d?.attempts ?? 50} 回試行しても「${d?.word ?? ''}」を配置できませんでした。グリッドを大きくするか語数を減らしてください。`,
    },
    invalidReasonLabel: {
      invalid_chars: '英字以外を含む',
      too_short: `${MIN_WORD_LENGTH} 文字未満`,
      too_long: 'グリッド長超過',
    },
    emptyStateTitle: '有効な単語リスト待ち',
    emptyStateDesc: '上に英単語を入力するか、サンプルを選んで印刷用パズルを生成してください。',
    wordListAria: 'ワードサーチ単語入力欄',
    titleInputAria: 'パズルタイトル入力欄',
  },
}

const ANSWER_HIGHLIGHT_CLASSES = [
  'bg-amber-200/80 text-amber-950 border-amber-400 dark:bg-amber-500/35 dark:text-amber-100 dark:border-amber-500/60',
  'bg-emerald-200/80 text-emerald-950 border-emerald-400 dark:bg-emerald-500/35 dark:text-emerald-100 dark:border-emerald-500/60',
  'bg-sky-200/80 text-sky-950 border-sky-400 dark:bg-sky-500/35 dark:text-sky-100 dark:border-sky-500/60',
  'bg-rose-200/80 text-rose-950 border-rose-400 dark:bg-rose-500/35 dark:text-rose-100 dark:border-rose-500/60',
  'bg-violet-200/80 text-violet-950 border-violet-400 dark:bg-violet-500/35 dark:text-violet-100 dark:border-violet-500/60',
  'bg-teal-200/80 text-teal-950 border-teal-400 dark:bg-teal-500/35 dark:text-teal-100 dark:border-teal-500/60',
  'bg-orange-200/80 text-orange-950 border-orange-400 dark:bg-orange-500/35 dark:text-orange-100 dark:border-orange-500/60',
  'bg-pink-200/80 text-pink-950 border-pink-400 dark:bg-pink-500/35 dark:text-pink-100 dark:border-pink-500/60',
  'bg-indigo-200/80 text-indigo-950 border-indigo-400 dark:bg-indigo-500/35 dark:text-indigo-100 dark:border-indigo-500/60',
  'bg-lime-200/80 text-lime-950 border-lime-400 dark:bg-lime-500/35 dark:text-lime-100 dark:border-lime-500/60',
]

const WORD_SEARCH_PRINT_CSS = `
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
  body:has(#word-search-print-area) .h-screen,
  body:has(#word-search-print-area) .overflow-hidden {
    height: auto !important;
    overflow: visible !important;
    display: block !important;
  }
  body:has(#word-search-print-area) aside,
  body:has(#word-search-print-area) header,
  body:has(#word-search-print-area) footer,
  body:has(#word-search-print-area) nav,
  body:has(#word-search-print-area) .ws-no-print {
    display: none !important;
  }
  body:has(#word-search-print-area) main {
    padding: 0 !important;
    margin: 0 !important;
  }
  body:has(#word-search-print-area) main > div {
    max-width: none !important;
    margin: 0 !important;
  }
  body:has(#word-search-print-area) main > div > div > :not(.flex-1) {
    display: none !important;
  }
  #word-search-print-area {
    display: block !important;
    border: none !important;
    box-shadow: none !important;
    background: #ffffff !important;
    color: #111827 !important;
    padding: 0 !important;
    margin: 0 auto !important;
    max-width: 180mm !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .ws-print-grid {
    border: 2px solid #111827 !important;
    background: #ffffff !important;
    max-width: 155mm !important;
    margin: 0 auto !important;
  }
  .ws-print-cell {
    background: #ffffff !important;
    color: #111827 !important;
    border-color: #d1d5db !important;
    box-shadow: none !important;
    outline: none !important;
    font-weight: 700 !important;
  }
  .ws-print-wordbank {
    border-top: 1px solid #9ca3af !important;
    margin-top: 8mm !important;
    padding-top: 4mm !important;
    background: #ffffff !important;
    color: #111827 !important;
  }
  .ws-print-word {
    background: #ffffff !important;
    border-color: #9ca3af !important;
    color: #111827 !important;
  }
}
`

const DEFAULT_PRESET = WORD_SEARCH_PRESETS[0]
const DEFAULT_WORDS_TEXT = DEFAULT_PRESET.words.join('\n')

export default function WordSearchGenerator() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = WS_I18N[locale]

  const [rawWords, setRawWords] = useState<string>(DEFAULT_WORDS_TEXT)
  const [title, setTitle] = useState<string>('')
  const [gridSize, setGridSize] = useState<AllowedGridSize>(DEFAULT_GRID_SIZE)
  const [difficulty, setDifficulty] = useState<WordSearchDifficulty>('medium')
  const [regenKey, setRegenKey] = useState<number>(0)
  const [showAnswers, setShowAnswers] = useState<boolean>(false)
  const [selectedWord, setSelectedWord] = useState<string | null>(null)

  const parsedPreview = useMemo(() => parseWordList(rawWords, gridSize), [rawWords, gridSize])

  const result = useMemo(() => {
    void regenKey
    return generateWordSearch(rawWords, {
      gridSize,
      difficulty,
      title,
    })
  }, [rawWords, gridSize, difficulty, title, regenKey])

  const cellHighlights = useMemo(() => {
    const map = new Map<string, { wordIndices: number[]; words: string[] }>()
    if (!result.ok) return map
    result.puzzle.placements.forEach((p, idx) => {
      for (const cell of p.cells) {
        const key = `${cell.row}:${cell.col}`
        const existing = map.get(key)
        if (existing) {
          existing.wordIndices.push(idx)
          existing.words.push(p.word)
        } else {
          map.set(key, { wordIndices: [idx], words: [p.word] })
        }
      }
    })
    return map
  }, [result])

  const handleRegenerate = useCallback(() => {
    setRegenKey(k => k + 1)
    setSelectedWord(null)
  }, [])

  const handleReset = useCallback(() => {
    setRawWords(DEFAULT_WORDS_TEXT)
    setTitle('')
    setGridSize(DEFAULT_GRID_SIZE)
    setDifficulty('medium')
    setShowAnswers(false)
    setSelectedWord(null)
    setRegenKey(k => k + 1)
  }, [])

  const handlePreset = useCallback((presetId: string) => {
    const preset = WORD_SEARCH_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    setRawWords(preset.words.join('\n'))
    setGridSize(preset.defaultSize)
    setSelectedWord(null)
    setRegenKey(k => k + 1)
  }, [])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const puzzleText = useMemo(
    () => (result.ok ? serializeWordSearch(result.puzzle, { includeAnswers: false }) : ''),
    [result]
  )
  const answerKeyText = useMemo(
    () => (result.ok ? serializeAnswerKey(result.puzzle) : ''),
    [result]
  )

  const cellFontClass =
    gridSize >= 18
      ? 'text-[10px] sm:text-xs'
      : gridSize >= 15
        ? 'text-xs sm:text-sm'
        : 'text-sm sm:text-base'

  return (
    <ToolPage>
      <style>{WORD_SEARCH_PRINT_CSS}</style>

      <div className="space-y-6">
        {/* Privacy Notice */}
        <div className="ws-no-print flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-0.5">
            <div className="font-semibold">{copy.privacyBadge}</div>
            <p className="text-xs leading-relaxed opacity-90">{copy.privacyNote}</p>
          </div>
        </div>

        {/* Settings Card */}
        <section className="ws-no-print card space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <Grid className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              {copy.settingsTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{copy.presetsLabel}:</span>
              {WORD_SEARCH_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePreset(preset.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:border-brand-400 hover:text-brand-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-brand-600 dark:hover:text-brand-300"
                >
                  <Sparkles className="h-3 w-3" />
                  {preset.labels[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                {copy.titleLabel}
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={copy.titlePlaceholder}
                aria-label={copy.titleInputAria}
                maxLength={60}
                className="input w-full"
              />
            </div>

            {/* Grid Size */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                {copy.gridSizeLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALLOWED_GRID_SIZES.map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setGridSize(size)
                      setSelectedWord(null)
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                      gridSize === size
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                    }`}
                  >
                    {size}×{size}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                {copy.difficultyLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['easy', 'medium', 'hard'] as const).map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setDifficulty(level)
                      setSelectedWord(null)
                    }}
                    title={copy.difficulties[level].hint}
                    className={`rounded-lg border px-2 py-1.5 text-center text-xs font-semibold transition-colors ${
                      difficulty === level
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                    }`}
                  >
                    {copy.difficulties[level].label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {copy.difficulties[difficulty].hint}
              </p>
            </div>
          </div>

          {/* Word list input */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {copy.wordListTitle}
              </label>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {copy.statsValid(parsedPreview.words.length)}
                </span>
                {parsedPreview.duplicates.length > 0 && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    {copy.statsDupes(parsedPreview.duplicates.length)}
                  </span>
                )}
                {parsedPreview.invalid.length > 0 && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    {copy.statsInvalid(parsedPreview.invalid.length)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRawWords('')
                    setSelectedWord(null)
                  }}
                  className="inline-flex items-center gap-1 text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy.clearBtn}
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={rawWords}
              onChange={e => {
                setRawWords(e.target.value)
                setSelectedWord(null)
              }}
              placeholder={copy.wordListPlaceholder}
              aria-label={copy.wordListAria}
              className="textarea w-full font-mono text-sm"
            />
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              {copy.wordListHint(gridSize)}
            </p>

            {parsedPreview.invalid.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {parsedPreview.invalid.slice(0, 12).map((entry, idx) => (
                  <span
                    key={`${entry.raw}-${idx}`}
                    className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <span className="font-mono font-semibold">{entry.raw}</span> ·{' '}
                    {copy.invalidReasonLabel[entry.reason]}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
            <button
              type="button"
              onClick={handleRegenerate}
              className="btn-primary inline-flex items-center gap-1.5"
            >
              <Shuffle className="h-4 w-4" />
              {copy.regenerateBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAnswers(v => !v)
                setSelectedWord(null)
              }}
              disabled={!result.ok}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {showAnswers ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showAnswers ? copy.hideAnswersBtn : copy.showAnswersBtn}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!result.ok}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              {copy.printBtn}
            </button>
            {result.ok && (
              <>
                <CopyButton text={puzzleText} label={copy.copyPuzzleBtn} />
                <CopyButton text={answerKeyText} label={copy.copyAnswersBtn} />
              </>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary ml-auto inline-flex items-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.resetBtn}
            </button>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">{copy.printHint}</p>
        </section>

        {/* Error Banner */}
        {!result.ok && result.error && (
          <div className="ws-no-print card flex items-start gap-3 border-rose-200 bg-rose-50/70 p-4 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/30 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="space-y-1">
              <div className="text-sm font-semibold">{copy.errorTitle}</div>
              <p className="text-xs leading-relaxed">
                {copy.errors[result.error](result.errorDetail)}
              </p>
            </div>
          </div>
        )}

        {/* Printable Puzzle Sheet */}
        {result.ok ? (
          <>
            <section
              id="word-search-print-area"
              className="card space-y-5 border-2 border-gray-800 bg-white p-5 dark:border-gray-700 dark:bg-gray-900 sm:p-7"
            >
              {/* Puzzle Header */}
              <div className="text-center">
                <h2 className="text-xl font-extrabold tracking-wide text-gray-900 dark:text-gray-100 sm:text-2xl">
                  {result.puzzle.title || copy.defaultPuzzleTitle}
                </h2>
                <p className="ws-no-print mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {copy.metaSummary(
                    result.puzzle.size,
                    result.puzzle.words.length,
                    result.puzzle.overlapCount
                  )}
                  {showAnswers ? ` · ${copy.answerClickHint}` : ''}
                </p>
              </div>

              {/* Letter Grid */}
              <div className="overflow-x-auto pb-1">
                <div
                  className="ws-print-grid mx-auto grid w-full max-w-2xl border-2 border-gray-800 bg-white dark:border-gray-500 dark:bg-gray-950"
                  style={{
                    gridTemplateColumns: `repeat(${result.puzzle.size}, minmax(0, 1fr))`,
                  }}
                >
                  {result.puzzle.grid.flatMap((row, r) =>
                    row.map((letter, c) => {
                      const info = cellHighlights.get(`${r}:${c}`)
                      const isAnswerCell = showAnswers && !!info
                      const isSpotlight =
                        showAnswers && !!selectedWord && !!info?.words.includes(selectedWord)
                      const isDimmed = showAnswers && !!selectedWord && !isSpotlight
                      const colorClass = isAnswerCell
                        ? ANSWER_HIGHLIGHT_CLASSES[
                            (selectedWord && isSpotlight
                              ? result.puzzle.placements.findIndex(p => p.word === selectedWord)
                              : info!.wordIndices[0]) % ANSWER_HIGHLIGHT_CLASSES.length
                          ]
                        : 'border-gray-200 bg-white text-gray-900 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100'

                      return (
                        <div
                          key={`${r}-${c}`}
                          className={`ws-print-cell flex aspect-square select-none items-center justify-center border font-mono font-bold transition-colors ${cellFontClass} ${colorClass} ${
                            isSpotlight ? 'z-10 ring-2 ring-inset ring-gray-900 dark:ring-white' : ''
                          } ${isDimmed ? 'opacity-35' : ''}`}
                        >
                          {letter}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Word Bank */}
              <div className="ws-print-wordbank border-t border-gray-200 pt-4 dark:border-gray-800">
                <h3 className="mb-3 text-center text-sm font-bold tracking-wide text-gray-800 dark:text-gray-200">
                  {copy.wordBankTitle(result.puzzle.words.length)}
                </h3>
                <div className="flex flex-wrap justify-center gap-2">
                  {result.puzzle.placements.map((p, idx) => {
                    const colorBadge = showAnswers
                      ? ANSWER_HIGHLIGHT_CLASSES[idx % ANSWER_HIGHLIGHT_CLASSES.length]
                      : 'border-gray-300 bg-gray-50 text-gray-800 dark:border-gray-700 dark:bg-gray-800/70 dark:text-gray-100'
                    const isSelected = showAnswers && selectedWord === p.word

                    return (
                      <button
                        key={p.word}
                        type="button"
                        onClick={() => {
                          if (!showAnswers) return
                          setSelectedWord(prev => (prev === p.word ? null : p.word))
                        }}
                        className={`ws-print-word rounded-md border px-3 py-1 font-mono text-sm font-semibold tracking-wider transition-all ${colorBadge} ${
                          showAnswers ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
                        } ${isSelected ? 'ring-2 ring-gray-900 dark:ring-white' : ''}`}
                      >
                        {p.word}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>

            {/* Answer Key Table (screen-only, shown when answers enabled) */}
            {showAnswers && (
              <section className="ws-no-print card overflow-hidden">
                <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3 dark:border-gray-800">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {copy.answerTableTitle}
                  </h3>
                  <CopyButton text={answerKeyText} label={copy.copyAnswersBtn} />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-600 dark:bg-gray-900/60 dark:text-gray-400">
                      <tr>
                        <th className="px-4 py-2 font-semibold">{copy.answerColWord}</th>
                        <th className="px-4 py-2 font-semibold">{copy.answerColStart}</th>
                        <th className="px-4 py-2 font-semibold">{copy.answerColEnd}</th>
                        <th className="px-4 py-2 font-semibold">{copy.answerColDir}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                      {result.puzzle.placements.map((p, idx) => (
                        <tr
                          key={p.word}
                          onClick={() => setSelectedWord(prev => (prev === p.word ? null : p.word))}
                          className={`cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                            selectedWord === p.word ? 'bg-brand-50/70 dark:bg-brand-950/30' : ''
                          }`}
                        >
                          <td className="px-4 py-2 font-mono font-bold text-gray-900 dark:text-gray-100">
                            <span
                              className={`inline-block rounded border px-1.5 py-0.5 ${
                                ANSWER_HIGHLIGHT_CLASSES[idx % ANSWER_HIGHLIGHT_CLASSES.length]
                              }`}
                            >
                              {p.word}
                            </span>
                          </td>
                          <td className="px-4 py-2 font-mono tabular-nums text-gray-700 dark:text-gray-300">
                            ({p.startRow + 1}, {p.startCol + 1})
                          </td>
                          <td className="px-4 py-2 font-mono tabular-nums text-gray-700 dark:text-gray-300">
                            ({p.endRow + 1}, {p.endCol + 1})
                          </td>
                          <td className="px-4 py-2 font-mono text-gray-700 dark:text-gray-300">
                            {p.direction} {DIRECTION_VECTORS[p.direction].arrow}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="ws-no-print card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
            <AlertCircle className="h-8 w-8 text-gray-400" />
            <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {copy.emptyStateTitle}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.emptyStateDesc}</p>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
