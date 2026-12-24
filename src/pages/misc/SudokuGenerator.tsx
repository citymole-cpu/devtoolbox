import { useState, useMemo, useCallback, useEffect } from 'react'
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
  RotateCcw,
  Clock,
  Pause,
  Play,
  Grid3x3,
  Trophy,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_SPECS,
  GRID_SIZE,
  SUPPORTED_DIFFICULTIES,
  cellKey,
  cloneBoard,
  validateBoard,
  generateSudoku,
  checkUserBoard,
  getHint,
  serializeBoard,
  type SupportedLocale,
  type SudokuDifficulty,
  type SudokuCell,
  type SudokuBoard,
  type SudokuPuzzle,
} from '../../lib/sudokuGenerator'

interface SudokuCopy {
  privacyBadge: string
  privacyNote: string
  settingsTitle: string
  difficultyLabel: string
  difficulties: Record<SudokuDifficulty, { label: string; hint: string }>
  timerLabel: string
  timerStart: string
  timerPause: string
  timerReset: string
  regenerateBtn: string
  checkBtn: string
  hintBtn: string
  showAnswerBtn: string
  hideAnswerBtn: string
  clearInputsBtn: string
  printBtn: string
  copyPuzzleBtn: string
  copySolutionBtn: string
  printHint: string
  printTitle: string
  printMeta: (difficulty: string, clues: number) => string
  statsClues: (n: number) => string
  statsFilled: (filled: number, total: number) => string
  statsConflicts: (n: number) => string
  statsUnique: string
  statsHints: (n: number) => string
  eraseLabel: string
  keyboardHint: string
  boardAria: string
  cellAria: (r: number, c: number, val: number, isGiven: boolean) => string
  answerBanner: string
  statusSolved: (time: string, hints: number, showTimer: boolean) => string
  statusConflicts: (n: number) => string
  statusWrong: (n: number) => string
  statusAllCorrectSoFar: (remaining: number) => string
  statusHintFilled: (r: number, c: number, val: number) => string
  statusNoHint: string
  statusGenFailed: string
  numpadLabel: string
}

const SUDOKU_I18N: Record<SupportedLocale, SudokuCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '数独生成、唯一解校验与冲突检测全部在浏览器本地完成，零网络请求，进度与题目不会上传或保存，刷新页面即重置。',
    settingsTitle: '题目设置',
    difficultyLabel: '难度级别',
    difficulties: {
      easy: {
        label: '简单',
        hint: `${DIFFICULTY_SPECS.easy.minClues}–${DIFFICULTY_SPECS.easy.maxClues} 个给定数`,
      },
      medium: {
        label: '中等',
        hint: `${DIFFICULTY_SPECS.medium.minClues}–${DIFFICULTY_SPECS.medium.maxClues} 个给定数`,
      },
      hard: {
        label: '困难',
        hint: `${DIFFICULTY_SPECS.hard.minClues}–${DIFFICULTY_SPECS.hard.maxClues} 个给定数`,
      },
    },
    timerLabel: '计时器',
    timerStart: '开始',
    timerPause: '暂停',
    timerReset: '归零',
    regenerateBtn: '重新生成',
    checkBtn: '检查',
    hintBtn: '提示',
    showAnswerBtn: '显示答案',
    hideAnswerBtn: '隐藏答案',
    clearInputsBtn: '清空填数',
    printBtn: '打印题目',
    copyPuzzleBtn: '复制题目',
    copySolutionBtn: '复制答案',
    printHint: '打印预览仅输出原始给定数字与空白格（不包含你的填数或答案），适合直接打印纸上作答。',
    printTitle: '经典数独挑战',
    printMeta: (difficulty, clues) => `难度：${difficulty} · 给定数：${clues} / 81 · 唯一解`,
    statsClues: n => `给定 ${n}`,
    statsFilled: (filled, total) => `已填 ${filled}/${total}`,
    statsConflicts: n => `冲突 ${n}`,
    statsUnique: '已验证唯一解',
    statsHints: n => `提示 ${n}`,
    eraseLabel: '擦除',
    keyboardHint: '提示：点击格子后可按键盘 1–9 填入数字，Backspace/Delete 清空，方向键移动。',
    boardAria: '9×9 数独棋盘',
    cellAria: (r, c, val, isGiven) =>
      `第 ${r + 1} 行第 ${c + 1} 列，${val === 0 ? '空白' : val}${isGiven ? '（题目给定，不可修改）' : ''}`,
    answerBanner: '当前正在预览完整答案（隐藏后保留你的作答进度）。',
    statusSolved: (time, hints, showTimer) =>
      `恭喜完成！全部 81 格填写正确${showTimer ? `，用时 ${time}` : ''}${hints > 0 ? `，使用提示 ${hints} 次` : ''}。`,
    statusConflicts: n => `检测到 ${n} 处行/列/宫冲突，已用红色高亮标出。`,
    statusWrong: n => `当前有 ${n} 个格子与唯一解不一致，已高亮标出。`,
    statusAllCorrectSoFar: remaining => `目前所填数字全部正确！还剩 ${remaining} 格待完成。`,
    statusHintFilled: (r, c, val) => `已在第 ${r + 1} 行第 ${c + 1} 列填入提示数字 ${val}。`,
    statusNoHint: '所有空格均已正确填入，无需提示。',
    statusGenFailed: '生成失败，请重试。',
    numpadLabel: '数字键盘',
  },
  'en-US': {
    privacyBadge: 'Client-Side Only · Zero Uploads or Storage',
    privacyNote:
      'Puzzle generation, uniqueness verification, and conflict detection all run locally in your browser with zero network requests. Nothing is uploaded or saved.',
    settingsTitle: 'Puzzle Settings',
    difficultyLabel: 'Difficulty',
    difficulties: {
      easy: {
        label: 'Easy',
        hint: `${DIFFICULTY_SPECS.easy.minClues}–${DIFFICULTY_SPECS.easy.maxClues} clues`,
      },
      medium: {
        label: 'Medium',
        hint: `${DIFFICULTY_SPECS.medium.minClues}–${DIFFICULTY_SPECS.medium.maxClues} clues`,
      },
      hard: {
        label: 'Hard',
        hint: `${DIFFICULTY_SPECS.hard.minClues}–${DIFFICULTY_SPECS.hard.maxClues} clues`,
      },
    },
    timerLabel: 'Timer',
    timerStart: 'Start',
    timerPause: 'Pause',
    timerReset: 'Reset',
    regenerateBtn: 'Regenerate',
    checkBtn: 'Check',
    hintBtn: 'Hint',
    showAnswerBtn: 'Show Answer',
    hideAnswerBtn: 'Hide Answer',
    clearInputsBtn: 'Clear Entries',
    printBtn: 'Print Puzzle',
    copyPuzzleBtn: 'Copy Puzzle',
    copySolutionBtn: 'Copy Solution',
    printHint:
      'Print view outputs only the original givens and blank cells (excluding your entries and the solution), ready for paper.',
    printTitle: 'Classic Sudoku Puzzle',
    printMeta: (difficulty, clues) => `Difficulty: ${difficulty} · Clues: ${clues} / 81 · Unique Solution`,
    statsClues: n => `${n} clues`,
    statsFilled: (filled, total) => `${filled}/${total} filled`,
    statsConflicts: n => `${n} conflicts`,
    statsUnique: 'Unique solution verified',
    statsHints: n => `${n} hints`,
    eraseLabel: 'Erase',
    keyboardHint: 'Tip: Click a cell and use keys 1–9 to fill, Backspace/Delete to clear, and arrow keys to move.',
    boardAria: '9x9 Sudoku board',
    cellAria: (r, c, val, isGiven) =>
      `Row ${r + 1} column ${c + 1}, ${val === 0 ? 'empty' : val}${isGiven ? ' (given, read-only)' : ''}`,
    answerBanner: 'Previewing the complete solution (your entries will be kept when hidden).',
    statusSolved: (time, hints, showTimer) =>
      `Congratulations! All 81 cells are correct${showTimer ? ` in ${time}` : ''}${hints > 0 ? ` with ${hints} hint(s)` : ''}.`,
    statusConflicts: n => `${n} row/column/box conflict(s) detected and highlighted in red.`,
    statusWrong: n => `${n} cell(s) do not match the unique solution and are highlighted.`,
    statusAllCorrectSoFar: remaining => `Everything filled so far is correct! ${remaining} cell(s) left.`,
    statusHintFilled: (r, c, val) => `Hint filled: ${val} at row ${r + 1}, column ${c + 1}.`,
    statusNoHint: 'All cells are already correctly filled.',
    statusGenFailed: 'Failed to generate a puzzle. Please try again.',
    numpadLabel: 'Number Pad',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote:
      '数独の生成・唯一解の検証・重複チェックはすべてブラウザ内でローカル処理されます。外部通信や保存は一切行わず、再読み込みでリセットされます。',
    settingsTitle: 'パズル設定',
    difficultyLabel: '難易度',
    difficulties: {
      easy: {
        label: '簡単',
        hint: `ヒント数字 ${DIFFICULTY_SPECS.easy.minClues}–${DIFFICULTY_SPECS.easy.maxClues} 個`,
      },
      medium: {
        label: '普通',
        hint: `ヒント数字 ${DIFFICULTY_SPECS.medium.minClues}–${DIFFICULTY_SPECS.medium.maxClues} 個`,
      },
      hard: {
        label: '難しい',
        hint: `ヒント数字 ${DIFFICULTY_SPECS.hard.minClues}–${DIFFICULTY_SPECS.hard.maxClues} 個`,
      },
    },
    timerLabel: 'タイマー',
    timerStart: '開始',
    timerPause: '一時停止',
    timerReset: 'リセット',
    regenerateBtn: '再生成',
    checkBtn: 'チェック',
    hintBtn: 'ヒント',
    showAnswerBtn: '答えを表示',
    hideAnswerBtn: '答えを隠す',
    clearInputsBtn: '入力を消去',
    printBtn: '問題を印刷',
    copyPuzzleBtn: '問題をコピー',
    copySolutionBtn: '解答をコピー',
    printHint: '印刷時は元の問題数字と空欄のみを出力します（入力内容や解答は印刷されません）。',
    printTitle: 'クラシック数独パズル',
    printMeta: (difficulty, clues) => `難易度：${difficulty} · 初期数字：${clues} / 81 · 唯一解`,
    statsClues: n => `初期 ${n}`,
    statsFilled: (filled, total) => `入力 ${filled}/${total}`,
    statsConflicts: n => `重複 ${n}`,
    statsUnique: '唯一解を確認済み',
    statsHints: n => `ヒント ${n}`,
    eraseLabel: '消去',
    keyboardHint: 'ヒント：マスを選択し、1〜9 キーで入力、Backspace/Delete で消去、矢印キーで移動できます。',
    boardAria: '9×9 数独盤面',
    cellAria: (r, c, val, isGiven) =>
      `${r + 1} 行 ${c + 1} 列、${val === 0 ? '空欄' : val}${isGiven ? '（問題数字、変更不可）' : ''}`,
    answerBanner: '解答をプレビュー表示中です（非表示にすると入力内容に戻ります）。',
    statusSolved: (time, hints, showTimer) =>
      `クリアおめでとうございます！全 81 マス正解です${showTimer ? `（時間 ${time}）` : ''}${hints > 0 ? `（ヒント ${hints} 回）` : ''}。`,
    statusConflicts: n => `行・列・ブロックの重複が ${n} 箇所あります（赤色で強調表示）。`,
    statusWrong: n => `唯一解と一致しないマスが ${n} 箇所あります。`,
    statusAllCorrectSoFar: remaining => `ここまでの入力はすべて正解です！残り ${remaining} マス。`,
    statusHintFilled: (r, c, val) => `${r + 1} 行 ${c + 1} 列にヒント「${val}」を入力しました。`,
    statusNoHint: 'すべてのマスが正しく入力されています。',
    statusGenFailed: '生成に失敗しました。もう一度お試しください。',
    numpadLabel: '数字パッド',
  },
}

const SUDOKU_PRINT_CSS = `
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
  body:has(#sudoku-print-area) .h-screen,
  body:has(#sudoku-print-area) .overflow-hidden {
    height: auto !important;
    overflow: visible !important;
    display: block !important;
  }
  body:has(#sudoku-print-area) aside,
  body:has(#sudoku-print-area) header,
  body:has(#sudoku-print-area) footer,
  body:has(#sudoku-print-area) nav,
  body:has(#sudoku-print-area) .sudoku-no-print {
    display: none !important;
  }
  body:has(#sudoku-print-area) main {
    padding: 0 !important;
    margin: 0 !important;
  }
  body:has(#sudoku-print-area) main > div {
    max-width: none !important;
    margin: 0 !important;
  }
  body:has(#sudoku-print-area) main > div > div > :not(.flex-1) {
    display: none !important;
  }
  #sudoku-print-area {
    display: block !important;
    border: none !important;
    box-shadow: none !important;
    background: #ffffff !important;
    color: #111827 !important;
    padding: 0 !important;
    margin: 0 auto !important;
    max-width: 170mm !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .sudoku-print-only {
    display: block !important;
  }
  .sudoku-print-board {
    border: 2.5px solid #111827 !important;
    background: #ffffff !important;
    width: 144mm !important;
    max-width: 144mm !important;
    margin: 6mm auto 0 !important;
  }
  .sudoku-print-cell {
    background: #ffffff !important;
    color: #111827 !important;
    box-shadow: none !important;
    outline: none !important;
    font-size: 18pt !important;
    font-weight: 700 !important;
  }
  .sudoku-print-cell .sudoku-user-digit {
    display: none !important;
  }
}
`

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

type StatusBanner =
  | { tone: 'success' | 'error' | 'info' | 'warning'; text: string }
  | null

function createInitialPuzzle(difficulty: SudokuDifficulty): SudokuPuzzle | null {
  const res = generateSudoku({ difficulty })
  return res.ok && res.puzzle ? res.puzzle : null
}

export default function SudokuGenerator() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = SUDOKU_I18N[locale]

  const [difficulty, setDifficulty] = useState<SudokuDifficulty>('medium')
  const [puzzleData, setPuzzleData] = useState<SudokuPuzzle | null>(() =>
    createInitialPuzzle('medium')
  )
  const [userBoard, setUserBoard] = useState<SudokuBoard>(() =>
    puzzleData ? cloneBoard(puzzleData.puzzle) : Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0))
  )
  const [selectedCell, setSelectedCell] = useState<SudokuCell | null>(null)
  const [showAnswer, setShowAnswer] = useState<boolean>(false)
  const [wrongKeys, setWrongKeys] = useState<Set<string>>(() => new Set())
  const [hintKeys, setHintKeys] = useState<Set<string>>(() => new Set())
  const [hintsUsed, setHintsUsed] = useState<number>(0)
  const [isSolved, setIsSolved] = useState<boolean>(false)
  const [status, setStatus] = useState<StatusBanner>(null)

  // Optional timer (zero persistence)
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)

  useEffect(() => {
    if (!timerEnabled || !timerRunning || isSolved) return
    const id = window.setInterval(() => {
      setElapsedSeconds(s => s + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerEnabled, timerRunning, isSolved])

  const validation = useMemo(() => validateBoard(userBoard), [userBoard])

  const startNewPuzzle = useCallback(
    (nextDiff: SudokuDifficulty) => {
      const next = createInitialPuzzle(nextDiff)
      setDifficulty(nextDiff)
      setPuzzleData(next)
      if (next) {
        setUserBoard(cloneBoard(next.puzzle))
        setStatus(null)
      } else {
        setStatus({ tone: 'error', text: copy.statusGenFailed })
      }
      setSelectedCell(null)
      setShowAnswer(false)
      setWrongKeys(new Set())
      setHintKeys(new Set())
      setHintsUsed(0)
      setIsSolved(false)
      setElapsedSeconds(0)
      setTimerRunning(timerEnabled)
    },
    [copy.statusGenFailed, timerEnabled]
  )

  const handleToggleTimer = useCallback(() => {
    setTimerEnabled(prev => {
      const next = !prev
      setTimerRunning(next && !isSolved)
      if (!next) {
        setElapsedSeconds(0)
      }
      return next
    })
  }, [isSolved])

  const applyDigit = useCallback(
    (row: number, col: number, digit: number) => {
      if (!puzzleData || showAnswer || isSolved) return
      if (puzzleData.givens[row][col]) return
      setUserBoard(prev => {
        const next = cloneBoard(prev)
        next[row][col] = digit
        // Auto-check if completely filled with no conflicts
        const check = checkUserBoard(puzzleData.puzzle, next, puzzleData.solution)
        if (check.isSolved) {
          setIsSolved(true)
          setTimerRunning(false)
          setWrongKeys(new Set())
          setStatus({
            tone: 'success',
            text: copy.statusSolved(formatTime(elapsedSeconds), hintsUsed, timerEnabled),
          })
        }
        return next
      })
      const key = cellKey(row, col)
      setWrongKeys(prev => {
        if (!prev.has(key)) return prev
        const next = new Set(prev)
        next.delete(key)
        return next
      })
      setHintKeys(prev => {
        if (!prev.has(key)) return prev
        const next = new Set(prev)
        next.delete(key)
        return next
      })
      if (timerEnabled && !timerRunning && !isSolved) {
        setTimerRunning(true)
      }
    },
    [puzzleData, showAnswer, isSolved, copy, elapsedSeconds, hintsUsed, timerEnabled, timerRunning]
  )

  const handleBoardKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!selectedCell) return
      const { row, col } = selectedCell

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault()
        applyDigit(row, col, Number(e.key))
        return
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault()
        applyDigit(row, col, 0)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedCell({ row: (row + GRID_SIZE - 1) % GRID_SIZE, col })
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedCell({ row: (row + 1) % GRID_SIZE, col })
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setSelectedCell({ row, col: (col + GRID_SIZE - 1) % GRID_SIZE })
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setSelectedCell({ row, col: (col + 1) % GRID_SIZE })
      }
    },
    [selectedCell, applyDigit]
  )

  const handleCheck = useCallback(() => {
    if (!puzzleData) return
    const res = checkUserBoard(puzzleData.puzzle, userBoard, puzzleData.solution)
    setWrongKeys(res.wrongKeys)

    if (res.isSolved) {
      setIsSolved(true)
      setTimerRunning(false)
      setStatus({
        tone: 'success',
        text: copy.statusSolved(formatTime(elapsedSeconds), hintsUsed, timerEnabled),
      })
      return
    }
    if (res.validation.conflicts.length > 0) {
      setStatus({
        tone: 'error',
        text: copy.statusConflicts(res.validation.conflicts.length),
      })
      return
    }
    if (res.wrongKeys.size > 0) {
      setStatus({
        tone: 'warning',
        text: copy.statusWrong(res.wrongKeys.size),
      })
      return
    }
    setStatus({
      tone: 'info',
      text: copy.statusAllCorrectSoFar(res.validation.emptyCount),
    })
  }, [puzzleData, userBoard, copy, elapsedSeconds, hintsUsed, timerEnabled])

  const handleHint = useCallback(() => {
    if (!puzzleData || showAnswer) return
    const hint = getHint(puzzleData.puzzle, userBoard, puzzleData.solution, selectedCell)
    if (!hint) {
      setStatus({ tone: 'info', text: copy.statusNoHint })
      return
    }

    const nextHints = hintsUsed + 1
    const next = cloneBoard(userBoard)
    next[hint.row][hint.col] = hint.value
    setUserBoard(next)
    setSelectedCell({ row: hint.row, col: hint.col })
    setHintsUsed(nextHints)
    setHintKeys(prev => {
      const s = new Set(prev)
      s.add(cellKey(hint.row, hint.col))
      return s
    })
    setWrongKeys(prev => {
      const k = cellKey(hint.row, hint.col)
      if (!prev.has(k)) return prev
      const s = new Set(prev)
      s.delete(k)
      return s
    })

    const check = checkUserBoard(puzzleData.puzzle, next, puzzleData.solution)
    if (check.isSolved) {
      setIsSolved(true)
      setTimerRunning(false)
      setStatus({
        tone: 'success',
        text: copy.statusSolved(formatTime(elapsedSeconds), nextHints, timerEnabled),
      })
    } else {
      setStatus({
        tone: 'info',
        text: copy.statusHintFilled(hint.row, hint.col, hint.value),
      })
    }
  }, [puzzleData, showAnswer, userBoard, selectedCell, hintsUsed, copy, elapsedSeconds, timerEnabled])

  const handleClearEntries = useCallback(() => {
    if (!puzzleData) return
    setUserBoard(cloneBoard(puzzleData.puzzle))
    setWrongKeys(new Set())
    setHintKeys(new Set())
    setShowAnswer(false)
    setIsSolved(false)
    setStatus(null)
  }, [puzzleData])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const puzzleText = useMemo(
    () => (puzzleData ? serializeBoard(puzzleData.puzzle, 'grid') : ''),
    [puzzleData]
  )
  const solutionText = useMemo(
    () => (puzzleData ? serializeBoard(puzzleData.solution, 'grid') : ''),
    [puzzleData]
  )

  const selectedValue = useMemo(() => {
    if (!selectedCell || !puzzleData) return 0
    const board = showAnswer ? puzzleData.solution : userBoard
    return board[selectedCell.row][selectedCell.col]
  }, [selectedCell, puzzleData, showAnswer, userBoard])

  return (
    <ToolPage>
      <style>{SUDOKU_PRINT_CSS}</style>

      <div className="space-y-6">
        {/* Privacy Notice */}
        <div className="sudoku-no-print flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-0.5">
            <div className="font-semibold">{copy.privacyBadge}</div>
            <p className="text-xs leading-relaxed opacity-90">{copy.privacyNote}</p>
          </div>
        </div>

        {/* Settings & Controls Card */}
        <section className="sudoku-no-print card space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <Grid3x3 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              {copy.settingsTitle}
            </h2>

            {/* Optional Timer */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleTimer}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  timerEnabled
                    ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/70 dark:bg-brand-950/40 dark:text-brand-300'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{copy.timerLabel}</span>
                {timerEnabled && (
                  <span className="font-mono font-semibold tabular-nums">
                    {formatTime(elapsedSeconds)}
                  </span>
                )}
              </button>
              {timerEnabled && (
                <>
                  <button
                    type="button"
                    disabled={isSolved}
                    onClick={() => setTimerRunning(r => !r)}
                    className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:border-brand-400 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                  >
                    {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {timerRunning ? copy.timerPause : copy.timerStart}
                  </button>
                  <button
                    type="button"
                    onClick={() => setElapsedSeconds(0)}
                    className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
                  >
                    {copy.timerReset}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              {copy.difficultyLabel}
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              {SUPPORTED_DIFFICULTIES.map(level => {
                const active = difficulty === level
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => startNewPuzzle(level)}
                    className={`flex flex-col items-start rounded-xl border px-4 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                        : 'border-gray-200 bg-white text-gray-800 hover:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-brand-500'
                    }`}
                  >
                    <span className="text-sm font-semibold">{copy.difficulties[level].label}</span>
                    <span className={`text-[11px] ${active ? 'text-white/85' : 'text-gray-500 dark:text-gray-400'}`}>
                      {copy.difficulties[level].hint}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
            <button
              type="button"
              onClick={() => startNewPuzzle(difficulty)}
              className="btn-primary inline-flex items-center gap-1.5"
            >
              <Shuffle className="h-4 w-4" />
              {copy.regenerateBtn}
            </button>
            <button
              type="button"
              onClick={handleCheck}
              disabled={!puzzleData || showAnswer}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {copy.checkBtn}
            </button>
            <button
              type="button"
              onClick={handleHint}
              disabled={!puzzleData || showAnswer || isSolved}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Lightbulb className="h-4 w-4" />
              {copy.hintBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowAnswer(v => !v)}
              disabled={!puzzleData}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {showAnswer ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showAnswer ? copy.hideAnswerBtn : copy.showAnswerBtn}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!puzzleData}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Printer className="h-4 w-4" />
              {copy.printBtn}
            </button>
            {puzzleData && (
              <>
                <CopyButton text={puzzleText} label={copy.copyPuzzleBtn} />
                <CopyButton text={solutionText} label={copy.copySolutionBtn} />
              </>
            )}
            <button
              type="button"
              onClick={handleClearEntries}
              disabled={!puzzleData}
              className="btn-secondary ml-auto inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              {copy.clearInputsBtn}
            </button>
          </div>

          <p className="text-[11px] text-gray-500 dark:text-gray-400">{copy.printHint}</p>
        </section>

        {/* Status Banner */}
        {showAnswer && (
          <div className="sudoku-no-print flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            <Eye className="h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{copy.answerBanner}</span>
          </div>
        )}

        {status && (
          <div
            className={`sudoku-no-print flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
              status.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                : status.tone === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-200'
                  : status.tone === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200'
                    : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-200'
            }`}
          >
            {status.tone === 'success' ? (
              <Trophy className="h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : status.tone === 'error' ? (
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            ) : (
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 opacity-80" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        {/* Board Card */}
        {puzzleData && (
          <section
            id="sudoku-print-area"
            className="card space-y-5 bg-white p-5 dark:bg-gray-900 sm:p-7"
          >
            {/* Print-only header */}
            <div className="sudoku-print-only hidden text-center">
              <h2 className="text-2xl font-extrabold tracking-wide text-gray-900">
                {copy.printTitle}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {copy.printMeta(copy.difficulties[puzzleData.difficulty].label, puzzleData.clueCount)}
              </p>
            </div>

            {/* Screen stats bar */}
            <div className="sudoku-no-print flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {copy.statsClues(puzzleData.clueCount)}
              </span>
              <span className="rounded-full bg-brand-50 px-2.5 py-1 font-medium text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
                {copy.statsFilled(validation.filledCount, 81)}
              </span>
              {validation.conflicts.length > 0 && (
                <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {copy.statsConflicts(validation.conflicts.length)}
                </span>
              )}
              {hintsUsed > 0 && (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                  {copy.statsHints(hintsUsed)}
                </span>
              )}
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                {copy.statsUnique}
              </span>
            </div>

            {/* 9x9 Grid */}
            <div
              role="grid"
              aria-label={copy.boardAria}
              tabIndex={0}
              onKeyDown={handleBoardKeyDown}
              className="sudoku-print-board mx-auto grid w-full max-w-[468px] grid-cols-9 overflow-hidden rounded-lg border-2 border-gray-900 bg-white outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-gray-300 dark:bg-gray-950"
            >
              {Array.from({ length: GRID_SIZE }).map((_, r) =>
                Array.from({ length: GRID_SIZE }).map((__, c) => {
                  const key = cellKey(r, c)
                  const isGiven = puzzleData.givens[r][c]
                  const givenVal = puzzleData.puzzle[r][c]
                  const userVal = userBoard[r][c]
                  const displayVal = showAnswer ? puzzleData.solution[r][c] : userVal

                  const isSelected = selectedCell?.row === r && selectedCell?.col === c
                  const isPeer =
                    !!selectedCell &&
                    !isSelected &&
                    (selectedCell.row === r ||
                      selectedCell.col === c ||
                      (Math.floor(selectedCell.row / 3) === Math.floor(r / 3) &&
                        Math.floor(selectedCell.col / 3) === Math.floor(c / 3)))
                  const isSameValue =
                    selectedValue !== 0 && displayVal === selectedValue && !isSelected
                  const isConflict = !showAnswer && validation.conflictKeys.has(key)
                  const isWrong = !showAnswer && wrongKeys.has(key)
                  const isHint = !showAnswer && hintKeys.has(key)

                  const borderRight =
                    c === 8
                      ? ''
                      : (c + 1) % 3 === 0
                        ? 'border-r-2 border-r-gray-900 dark:border-r-gray-300'
                        : 'border-r border-r-gray-300 dark:border-r-gray-700'
                  const borderBottom =
                    r === 8
                      ? ''
                      : (r + 1) % 3 === 0
                        ? 'border-b-2 border-b-gray-900 dark:border-b-gray-300'
                        : 'border-b border-b-gray-300 dark:border-b-gray-700'

                  let bgClass = 'bg-white dark:bg-gray-950'
                  if (isConflict || isWrong) {
                    bgClass = 'bg-rose-100 dark:bg-rose-950/60'
                  } else if (isSelected) {
                    bgClass = 'bg-brand-200/80 dark:bg-brand-800/70'
                  } else if (isSameValue) {
                    bgClass = 'bg-brand-100/90 dark:bg-brand-900/50'
                  } else if (isPeer) {
                    bgClass = 'bg-gray-100/90 dark:bg-gray-800/60'
                  } else if (isGiven) {
                    bgClass = 'bg-gray-50 dark:bg-gray-900/80'
                  }

                  let textClass = 'text-brand-700 dark:text-brand-300'
                  if (isConflict || isWrong) {
                    textClass = 'text-rose-700 dark:text-rose-300'
                  } else if (isGiven) {
                    textClass = 'text-gray-950 dark:text-gray-50 font-bold'
                  } else if (isHint) {
                    textClass = 'text-emerald-700 dark:text-emerald-300 font-semibold'
                  } else if (showAnswer) {
                    textClass = 'text-amber-700 dark:text-amber-300 font-semibold'
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      role="gridcell"
                      aria-label={copy.cellAria(r, c, displayVal, isGiven)}
                      aria-selected={isSelected}
                      onClick={() => setSelectedCell({ row: r, col: c })}
                      className={`sudoku-print-cell relative flex aspect-square select-none items-center justify-center font-mono text-lg transition-colors sm:text-2xl ${borderRight} ${borderBottom} ${bgClass} ${textClass} ${
                        isSelected ? 'z-10 ring-2 ring-inset ring-brand-600 dark:ring-brand-400' : ''
                      }`}
                    >
                      {isGiven ? (
                        <span>{givenVal}</span>
                      ) : displayVal !== 0 ? (
                        <span className="sudoku-user-digit">{displayVal}</span>
                      ) : null}
                    </button>
                  )
                })
              )}
            </div>

            {/* Number Pad for touch/mouse */}
            <div className="sudoku-no-print mx-auto max-w-[468px] space-y-2">
              <div
                aria-label={copy.numpadLabel}
                className="grid grid-cols-5 gap-1.5 sm:grid-cols-10"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit => (
                  <button
                    key={digit}
                    type="button"
                    disabled={
                      !selectedCell ||
                      showAnswer ||
                      isSolved ||
                      puzzleData.givens[selectedCell.row][selectedCell.col]
                    }
                    onClick={() => {
                      if (!selectedCell) return
                      applyDigit(selectedCell.row, selectedCell.col, digit)
                    }}
                    className="flex h-10 items-center justify-center rounded-lg border border-gray-200 bg-white font-mono text-base font-semibold text-gray-800 transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:border-brand-500 dark:hover:bg-brand-950/50"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  title={copy.eraseLabel}
                  aria-label={copy.eraseLabel}
                  disabled={
                    !selectedCell ||
                    showAnswer ||
                    isSolved ||
                    puzzleData.givens[selectedCell.row][selectedCell.col]
                  }
                  onClick={() => {
                    if (!selectedCell) return
                    applyDigit(selectedCell.row, selectedCell.col, 0)
                  }}
                  className="flex h-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition-colors hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-rose-500 dark:hover:bg-rose-950/40"
                >
                  <Eraser className="h-4 w-4" />
                </button>
              </div>
              <p className="text-center text-[11px] text-gray-500 dark:text-gray-400">
                {copy.keyboardHint}
              </p>
            </div>
          </section>
        )}
      </div>
    </ToolPage>
  )
}
