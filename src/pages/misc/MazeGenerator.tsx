import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
  Printer,
  Shuffle,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  RotateCcw,
  Clock,
  Route,
  Trophy,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_SPECS,
  MIN_MAZE_SIZE,
  MAX_MAZE_SIZE,
  SUPPORTED_DIFFICULTIES,
  SUPPORTED_ALGORITHMS,
  WALL_N,
  WALL_E,
  WALL_S,
  WALL_W,
  cellIndex,
  generateMaze,
  solveMaze,
  validateMaze,
  movePlayer,
  computeMazeStats,
  serializeMazeAscii,
  type SupportedLocale,
  type MazeDifficulty,
  type MazeAlgorithm,
  type MazeDirection,
  type MazeCellCoord,
  type MazeGrid,
} from '../../lib/mazeGenerator'

interface MazeCopy {
  privacyBadge: string
  privacyNote: string
  settingsTitle: string
  difficultyLabel: string
  difficulties: Record<MazeDifficulty, { label: string; hint: string }>
  algorithmLabel: string
  algorithms: Record<MazeAlgorithm, { label: string; hint: string }>
  rowsLabel: string
  colsLabel: string
  applySizeBtn: string
  sizeHint: string
  sizeError: string
  regenerateBtn: string
  resetPosBtn: string
  showSolutionBtn: string
  hideSolutionBtn: string
  printBtn: string
  printWithSolutionLabel: string
  copyPuzzleBtn: string
  copySolutionBtn: string
  printHint: string
  printTitle: string
  printMeta: (difficulty: string, rows: number, cols: number, withSol: boolean) => string
  statsSize: (rows: number, cols: number) => string
  statsSteps: (n: number) => string
  statsOptimal: (n: number) => string
  statsTime: (t: string) => string
  statsDeadEnds: (n: number) => string
  statsUnique: string
  winTitle: string
  winBody: (steps: number, optimal: number, time: string) => string
  winPerfectBadge: string
  playAgainBtn: string
  replayBtn: string
  keyboardHint: string
  mazeAria: (rows: number, cols: number) => string
  startLabel: string
  endLabel: string
  controlsLabel: string
  moveUp: string
  moveDown: string
  moveLeft: string
  moveRight: string
  genFailed: string
  trailToggleLabel: string
}

const MAZE_I18N: Record<SupportedLocale, MazeCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '迷宫生成、唯一通路验证、求解与在线走迷宫全部在浏览器本地完成，零网络请求，进度与地图不会上传或保存，刷新页面即重置。',
    settingsTitle: '迷宫设置',
    difficultyLabel: '难度预设',
    difficulties: {
      easy: { label: '简单', hint: '11×11 · 分叉较多' },
      medium: { label: '中等', hint: '17×17 · 均衡难度' },
      hard: { label: '困难', hint: '25×25 · 较长通道' },
      expert: { label: '专家', hint: '35×35 · 蜿蜒迷局' },
    },
    algorithmLabel: '生成风格',
    algorithms: {
      backtracker: { label: '长通道 (DFS)', hint: '回溯深挖，少分叉多绕路' },
      'growing-tree': { label: '均衡 (Growing Tree)', hint: '长通道与分叉兼顾' },
      prim: { label: '高分叉 (Prim)', hint: '短死胡同多，路口密集' },
    },
    rowsLabel: '行数',
    colsLabel: '列数',
    applySizeBtn: '应用尺寸',
    sizeHint: `范围 ${MIN_MAZE_SIZE}–${MAX_MAZE_SIZE}（整数）`,
    sizeError: `请输入 ${MIN_MAZE_SIZE} 到 ${MAX_MAZE_SIZE} 之间的整数行数和列数。`,
    regenerateBtn: '重新生成',
    resetPosBtn: '回到起点',
    showSolutionBtn: '显示路径',
    hideSolutionBtn: '隐藏路径',
    printBtn: '打印迷宫',
    printWithSolutionLabel: '打印时包含答案路径',
    copyPuzzleBtn: '复制迷宫',
    copySolutionBtn: '复制答案',
    printHint: '打印预览仅输出纯净迷宫图形（默认不含轨迹和答案），适合 A4 纸张打印。',
    printTitle: '可打印迷宫挑战',
    printMeta: (difficulty, rows, cols, withSol) =>
      `难度：${difficulty} · 尺寸：${rows}×${cols} · 唯一通路${withSol ? ' · 含参考路径' : ''}`,
    statsSize: (r, c) => `${r}×${c}`,
    statsSteps: n => `步数 ${n}`,
    statsOptimal: n => `最短 ${n} 步`,
    statsTime: t => `用时 ${t}`,
    statsDeadEnds: n => `死胡同 ${n}`,
    statsUnique: '唯一通路已校验',
    winTitle: '恭喜走出迷宫！',
    winBody: (steps, optimal, time) => `共走 ${steps} 步（最短路径 ${optimal} 步），用时 ${time}。`,
    winPerfectBadge: '零绕路完美通关',
    playAgainBtn: '换一张迷宫',
    replayBtn: '重走本图',
    keyboardHint: '点击迷宫或直接按方向键 / WASD 移动，也可使用下方方向按钮（手机端友好）。',
    mazeAria: (r, c) => `${r} 行 ${c} 列迷宫，从左上角起点走到右下角终点`,
    startLabel: '起点',
    endLabel: '终点',
    controlsLabel: '方向控制按钮',
    moveUp: '向上移动',
    moveDown: '向下移动',
    moveLeft: '向左移动',
    moveRight: '向右移动',
    genFailed: '迷宫生成失败，请检查尺寸后重试。',
    trailToggleLabel: '显示足迹',
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote:
      'Maze generation, unique-path verification, solving, and gameplay run entirely in your browser with zero network requests, uploads, or saved state. Refreshing resets everything.',
    settingsTitle: 'Maze Settings',
    difficultyLabel: 'Difficulty Preset',
    difficulties: {
      easy: { label: 'Easy', hint: '11×11 · More branches' },
      medium: { label: 'Medium', hint: '17×17 · Balanced' },
      hard: { label: 'Hard', hint: '25×25 · Longer paths' },
      expert: { label: 'Expert', hint: '35×35 · Winding maze' },
    },
    algorithmLabel: 'Style',
    algorithms: {
      backtracker: { label: 'Long Corridors (DFS)', hint: 'Fewer branches, twisty runs' },
      'growing-tree': { label: 'Balanced (Growing Tree)', hint: 'Mix of runs and forks' },
      prim: { label: 'High Branching (Prim)', hint: 'Many short dead ends' },
    },
    rowsLabel: 'Rows',
    colsLabel: 'Cols',
    applySizeBtn: 'Apply Size',
    sizeHint: `Integer ${MIN_MAZE_SIZE}–${MAX_MAZE_SIZE}`,
    sizeError: `Please enter integer rows and columns between ${MIN_MAZE_SIZE} and ${MAX_MAZE_SIZE}.`,
    regenerateBtn: 'Regenerate',
    resetPosBtn: 'Restart',
    showSolutionBtn: 'Show Path',
    hideSolutionBtn: 'Hide Path',
    printBtn: 'Print Maze',
    printWithSolutionLabel: 'Include solution path when printing',
    copyPuzzleBtn: 'Copy Maze',
    copySolutionBtn: 'Copy Solution',
    printHint: 'Print view outputs only the clean maze (trail and solution excluded by default), optimized for A4 paper.',
    printTitle: 'Printable Maze Puzzle',
    printMeta: (difficulty, rows, cols, withSol) =>
      `Difficulty: ${difficulty} · Size: ${rows}×${cols} · Unique path${withSol ? ' · With solution' : ''}`,
    statsSize: (r, c) => `${r}×${c}`,
    statsSteps: n => `Steps: ${n}`,
    statsOptimal: n => `Optimal: ${n}`,
    statsTime: t => `Time: ${t}`,
    statsDeadEnds: n => `Dead ends: ${n}`,
    statsUnique: 'Unique path verified',
    winTitle: 'Maze Solved!',
    winBody: (steps, optimal, time) =>
      `Completed in ${steps} steps (optimal: ${optimal}) · Time: ${time}.`,
    winPerfectBadge: 'Optimal Run',
    playAgainBtn: 'New Maze',
    replayBtn: 'Replay',
    keyboardHint: 'Use Arrow keys or WASD to move, or tap the D-pad buttons below.',
    mazeAria: (r, c) => `${r} by ${c} maze from top-left start to bottom-right exit`,
    startLabel: 'Start',
    endLabel: 'Exit',
    controlsLabel: 'Direction controls',
    moveUp: 'Move up',
    moveDown: 'Move down',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    genFailed: 'Failed to generate maze. Check dimensions and try again.',
    trailToggleLabel: 'Show trail',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote:
      '迷路の生成・唯一経路の検証・解答計算・プレイはすべてブラウザ内で完結し、通信・アップロード・保存は一切行いません。再読み込みでリセットされます。',
    settingsTitle: '迷路設定',
    difficultyLabel: '難易度プリセット',
    difficulties: {
      easy: { label: '初級', hint: '11×11 · 分岐多め' },
      medium: { label: '中級', hint: '17×17 · バランス' },
      hard: { label: '上級', hint: '25×25 · 長い通路' },
      expert: { label: '達人', hint: '35×35 · 複雑な長路' },
    },
    algorithmLabel: '生成スタイル',
    algorithms: {
      backtracker: { label: '長通路 (DFS)', hint: '分岐少なめ・うねる通路' },
      'growing-tree': { label: 'バランス (Growing Tree)', hint: '通路と分岐を両立' },
      prim: { label: '高分岐 (Prim)', hint: '短い行き止まりが多い' },
    },
    rowsLabel: '行数',
    colsLabel: '列数',
    applySizeBtn: 'サイズ適用',
    sizeHint: `整数 ${MIN_MAZE_SIZE}〜${MAX_MAZE_SIZE}`,
    sizeError: `行数と列数は ${MIN_MAZE_SIZE}〜${MAX_MAZE_SIZE} の整数で入力してください。`,
    regenerateBtn: '再生成',
    resetPosBtn: 'スタートへ戻す',
    showSolutionBtn: '解答ルート表示',
    hideSolutionBtn: '解答ルート非表示',
    printBtn: '印刷',
    printWithSolutionLabel: '印刷時に解答ルートを含める',
    copyPuzzleBtn: '迷路をコピー',
    copySolutionBtn: '解答をコピー',
    printHint: '印刷プレビューでは迷路本体のみを出力します（デフォルトでは軌跡・解答を非表示）。',
    printTitle: '印刷用迷路パズル',
    printMeta: (difficulty, rows, cols, withSol) =>
      `難易度：${difficulty} · サイズ：${rows}×${cols} · 唯一経路${withSol ? ' · 解答付き' : ''}`,
    statsSize: (r, c) => `${r}×${c}`,
    statsSteps: n => `歩数 ${n}`,
    statsOptimal: n => `最短 ${n} 歩`,
    statsTime: t => `時間 ${t}`,
    statsDeadEnds: n => `行き止まり ${n}`,
    statsUnique: '唯一経路を確認済み',
    winTitle: 'ゴールおめでとうございます！',
    winBody: (steps, optimal, time) => `${steps} 歩でクリア（最短 ${optimal} 歩）・時間 ${time}。`,
    winPerfectBadge: '最短クリア',
    playAgainBtn: '新しい迷路',
    replayBtn: 'もう一度挑戦',
    keyboardHint: '矢印キーまたは WASD キーで移動できます。下の方向ボタンも利用できます。',
    mazeAria: (r, c) => `${r} 行 ${c} 列の迷路。左上から右下を目指します`,
    startLabel: '開始',
    endLabel: 'ゴール',
    controlsLabel: '方向操作ボタン',
    moveUp: '上に移動',
    moveDown: '下に移動',
    moveLeft: '左に移動',
    moveRight: '右に移動',
    genFailed: '迷路の生成に失敗しました。サイズを確認してください。',
    trailToggleLabel: '足跡を表示',
  },
}

const MAZE_PRINT_CSS = `
@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body:has(#maze-print-area) header,
  body:has(#maze-print-area) aside,
  body:has(#maze-print-area) nav,
  body:has(#maze-print-area) footer,
  body:has(#maze-print-area) .maze-no-print {
    display: none !important;
  }
  body:has(#maze-print-area) main,
  body:has(#maze-print-area) main > div,
  body:has(#maze-print-area) main > div > div {
    display: block !important;
    width: 100% !important;
    max-width: none !important;
    padding: 0 !important;
    margin: 0 !important;
    border: none !important;
    background: #ffffff !important;
    box-shadow: none !important;
  }
  body:has(#maze-print-area) main > div > div > :not(.flex-1) {
    display: none !important;
  }
  #maze-print-area {
    display: block !important;
    border: none !important;
    box-shadow: none !important;
    background: #ffffff !important;
    color: #111827 !important;
    padding: 0 !important;
    margin: 0 auto !important;
    width: 100% !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .maze-print-only {
    display: block !important;
  }
  .maze-print-svg-wrap {
    width: 100% !important;
    max-width: 175mm !important;
    margin: 6mm auto 0 !important;
    padding: 0 !important;
    border: none !important;
    background: #ffffff !important;
  }
  .maze-print-svg {
    width: 100% !important;
    height: auto !important;
    max-height: 235mm !important;
    display: block !important;
    margin: 0 auto !important;
  }
  .maze-print-wall {
    stroke: #000000 !important;
  }
  .maze-print-bg {
    fill: #ffffff !important;
  }
  .maze-print-hide-solution .maze-solution-layer {
    display: none !important;
  }
  .maze-player-layer,
  .maze-trail-layer {
    display: none !important;
  }
}
`

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Builds a single SVG path string for all walls in the maze so even 51x51 mazes
 * render as one lightweight vector path with crisp print output.
 * Leaves visual entrance/exit gaps on the left of start and right of end.
 */
function buildWallsSvgPath(maze: MazeGrid, cellSize: number): string {
  const { rows, cols, walls, start, end } = maze
  const parts: string[] = []

  for (let r = 0; r < rows; r++) {
    const y0 = r * cellSize
    const y1 = y0 + cellSize
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellSize
      const x1 = x0 + cellSize
      const mask = walls[cellIndex(cols, r, c)]

      // Draw top outer border walls.
      if (r === 0 && (mask & WALL_N) !== 0) {
        parts.push(`M${x0},${y0}H${x1}`)
      }
      // Draw left outer border walls (skip visual gap for start cell at col 0).
      if (c === 0 && (mask & WALL_W) !== 0 && !(r === start.row && c === start.col)) {
        parts.push(`M${x0},${y0}V${y1}`)
      }
      // Draw right wall (skip visual gap for end cell at last col).
      if ((mask & WALL_E) !== 0 && !(r === end.row && c === end.col)) {
        parts.push(`M${x1},${y0}V${y1}`)
      }
      // Draw bottom wall.
      if ((mask & WALL_S) !== 0) {
        parts.push(`M${x0},${y1}H${x1}`)
      }
    }
  }

  return parts.join('')
}

function buildPolylinePoints(coords: MazeCellCoord[], cellSize: number): string {
  const half = cellSize / 2
  return coords.map(pt => `${pt.col * cellSize + half},${pt.row * cellSize + half}`).join(' ')
}

function createMaze(
  difficulty: MazeDifficulty,
  rows: number,
  cols: number,
  algorithm: MazeAlgorithm
): MazeGrid | null {
  const spec = DIFFICULTY_SPECS[difficulty]
  const res = generateMaze({
    difficulty,
    rows,
    cols,
    algorithm,
    branchProbability: algorithm === 'growing-tree' ? spec.branchProbability : undefined,
  })
  return res.ok && res.maze ? res.maze : null
}

export default function MazeGenerator() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = MAZE_I18N[locale]

  const [difficulty, setDifficulty] = useState<MazeDifficulty>('medium')
  const [algorithm, setAlgorithm] = useState<MazeAlgorithm>(DIFFICULTY_SPECS.medium.algorithm)
  const [rowsInput, setRowsInput] = useState<string>(String(DIFFICULTY_SPECS.medium.rows))
  const [colsInput, setColsInput] = useState<string>(String(DIFFICULTY_SPECS.medium.cols))
  const [sizeError, setSizeError] = useState<string | null>(null)

  const [maze, setMaze] = useState<MazeGrid | null>(() =>
    createMaze(
      'medium',
      DIFFICULTY_SPECS.medium.rows,
      DIFFICULTY_SPECS.medium.cols,
      DIFFICULTY_SPECS.medium.algorithm
    )
  )

  const [player, setPlayer] = useState<MazeCellCoord>({ row: 0, col: 0 })
  const [trail, setTrail] = useState<MazeCellCoord[]>([{ row: 0, col: 0 }])
  const [steps, setSteps] = useState<number>(0)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [isSolved, setIsSolved] = useState<boolean>(false)
  const [showSolution, setShowSolution] = useState<boolean>(false)
  const [showTrail, setShowTrail] = useState<boolean>(true)
  const [printWithSolution, setPrintWithSolution] = useState<boolean>(false)

  const mazeFocusRef = useRef<HTMLDivElement | null>(null)

  const solution = useMemo(() => (maze ? solveMaze(maze).path : []), [maze])
  const validation = useMemo(() => (maze ? validateMaze(maze) : null), [maze])
  const stats = useMemo(
    () => (maze ? computeMazeStats(maze, solution) : null),
    [maze, solution]
  )

  // Timer tick
  useEffect(() => {
    if (!timerRunning || isSolved) return
    const id = window.setInterval(() => {
      setElapsedSeconds(prev => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, isSolved])

  const resetPlayerState = useCallback((targetMaze: MazeGrid | null) => {
    const startPt = targetMaze ? { ...targetMaze.start } : { row: 0, col: 0 }
    setPlayer(startPt)
    setTrail([startPt])
    setSteps(0)
    setElapsedSeconds(0)
    setTimerRunning(false)
    setIsSolved(false)
  }, [])

  const regenerateWith = useCallback(
    (diff: MazeDifficulty, rows: number, cols: number, algo: MazeAlgorithm) => {
      const nextMaze = createMaze(diff, rows, cols, algo)
      setMaze(nextMaze)
      setShowSolution(false)
      resetPlayerState(nextMaze)
      setSizeError(null)
    },
    [resetPlayerState]
  )

  const handleDifficultyChange = useCallback(
    (nextDiff: MazeDifficulty) => {
      const spec = DIFFICULTY_SPECS[nextDiff]
      setDifficulty(nextDiff)
      setAlgorithm(spec.algorithm)
      setRowsInput(String(spec.rows))
      setColsInput(String(spec.cols))
      regenerateWith(nextDiff, spec.rows, spec.cols, spec.algorithm)
    },
    [regenerateWith]
  )

  const handleAlgorithmChange = useCallback(
    (nextAlgo: MazeAlgorithm) => {
      setAlgorithm(nextAlgo)
      const r = maze ? maze.rows : DIFFICULTY_SPECS[difficulty].rows
      const c = maze ? maze.cols : DIFFICULTY_SPECS[difficulty].cols
      regenerateWith(difficulty, r, c, nextAlgo)
    },
    [difficulty, maze, regenerateWith]
  )

  const parseSizeInputs = useCallback((): { rows: number; cols: number } | null => {
    const r = Number(rowsInput.trim())
    const c = Number(colsInput.trim())
    if (
      !Number.isInteger(r) ||
      !Number.isInteger(c) ||
      r < MIN_MAZE_SIZE ||
      r > MAX_MAZE_SIZE ||
      c < MIN_MAZE_SIZE ||
      c > MAX_MAZE_SIZE
    ) {
      return null
    }
    return { rows: r, cols: c }
  }, [rowsInput, colsInput])

  const handleApplySize = useCallback(() => {
    const parsed = parseSizeInputs()
    if (!parsed) {
      setSizeError(copy.sizeError)
      return
    }
    regenerateWith(difficulty, parsed.rows, parsed.cols, algorithm)
  }, [parseSizeInputs, copy.sizeError, regenerateWith, difficulty, algorithm])

  const handleRegenerate = useCallback(() => {
    const parsed = parseSizeInputs()
    if (!parsed) {
      setSizeError(copy.sizeError)
      return
    }
    regenerateWith(difficulty, parsed.rows, parsed.cols, algorithm)
  }, [parseSizeInputs, copy.sizeError, regenerateWith, difficulty, algorithm])

  const handleMove = useCallback(
    (direction: MazeDirection) => {
      if (!maze || isSolved) return
      const res = movePlayer(maze, player, direction)
      if (!res.moved) return

      if (!timerRunning) {
        setTimerRunning(true)
      }
      setPlayer(res.coord)
      setSteps(prev => prev + 1)
      setTrail(prev => {
        // Trim backtrack visually if stepping right back onto previous cell.
        if (prev.length >= 2) {
          const prevCell = prev[prev.length - 2]
          if (prevCell.row === res.coord.row && prevCell.col === res.coord.col) {
            return prev.slice(0, -1)
          }
        }
        return [...prev, res.coord]
      })

      if (res.coord.row === maze.end.row && res.coord.col === maze.end.col) {
        setIsSolved(true)
        setTimerRunning(false)
      }
    },
    [maze, isSolved, player, timerRunning]
  )

  // Global keyboard handler (ignored when typing inside inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      let dir: MazeDirection | null = null
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          dir = 'N'
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          dir = 'S'
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          dir = 'W'
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          dir = 'E'
          break
        default:
          break
      }

      if (dir) {
        e.preventDefault()
        handleMove(dir)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleMove])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const cellSize = 24
  const pad = 16
  const wallsPath = useMemo(
    () => (maze ? buildWallsSvgPath(maze, cellSize) : ''),
    [maze]
  )
  const solutionPoints = useMemo(
    () => (solution.length > 1 ? buildPolylinePoints(solution, cellSize) : ''),
    [solution]
  )
  const trailPoints = useMemo(
    () => (trail.length > 1 ? buildPolylinePoints(trail, cellSize) : ''),
    [trail]
  )

  const puzzleAscii = useMemo(() => (maze ? serializeMazeAscii(maze) : ''), [maze])
  const solutionAscii = useMemo(
    () => (maze ? serializeMazeAscii(maze, { solution }) : ''),
    [maze, solution]
  )

  const svgWidth = maze ? maze.cols * cellSize + pad * 2 : 0
  const svgHeight = maze ? maze.rows * cellSize + pad * 2 : 0
  const optimalSteps = solution.length > 0 ? solution.length - 1 : 0
  const strokeWidth = maze && Math.max(maze.rows, maze.cols) >= 30 ? 2 : 2.6

  return (
    <ToolPage>
      <style>{MAZE_PRINT_CSS}</style>

      <div className="space-y-6">
        {/* Privacy Notice */}
        <div className="maze-no-print flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-0.5">
            <div className="font-semibold">{copy.privacyBadge}</div>
            <p className="text-xs leading-relaxed opacity-90">{copy.privacyNote}</p>
          </div>
        </div>

        {/* Settings Card */}
        <section className="maze-no-print card space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <Route className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              {copy.settingsTitle}
            </h2>
            {validation?.isPerfect && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {copy.statsUnique}
              </span>
            )}
          </div>

          {/* Difficulty Presets */}
          <div className="space-y-2">
            <div className="label mb-0">{copy.difficultyLabel}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SUPPORTED_DIFFICULTIES.map(d => {
                const active = difficulty === d
                const spec = DIFFICULTY_SPECS[d]
                const isCustomSize = maze && (maze.rows !== spec.rows || maze.cols !== spec.cols)
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDifficultyChange(d)}
                    className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                      active && !isCustomSize
                        ? 'border-brand-500 bg-brand-50 text-brand-800 dark:border-brand-500/80 dark:bg-brand-950/50 dark:text-brand-200'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-brand-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <span className="text-sm font-semibold">{copy.difficulties[d].label}</span>
                    <span className="text-[11px] opacity-75">{copy.difficulties[d].hint}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Custom Size & Algorithm */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="label mb-0">{copy.algorithmLabel}</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SUPPORTED_ALGORITHMS.map(algo => {
                  const active = algorithm === algo
                  return (
                    <button
                      key={algo}
                      type="button"
                      onClick={() => handleAlgorithmChange(algo)}
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-50 text-brand-800 dark:border-brand-500/80 dark:bg-brand-950/50 dark:text-brand-200'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-brand-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                      }`}
                    >
                      <div className="text-xs font-semibold">{copy.algorithms[algo].label}</div>
                      <div className="text-[10px] leading-snug opacity-75">
                        {copy.algorithms[algo].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="label mb-0">{copy.rowsLabel} / {copy.colsLabel}</span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">{copy.sizeHint}</span>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <label className="w-24">
                  <span className="mb-1 block text-[11px] text-gray-500 dark:text-gray-400">
                    {copy.rowsLabel}
                  </span>
                  <input
                    type="number"
                    min={MIN_MAZE_SIZE}
                    max={MAX_MAZE_SIZE}
                    step={1}
                    value={rowsInput}
                    onChange={e => {
                      setRowsInput(e.target.value)
                      if (sizeError) setSizeError(null)
                    }}
                    className="input-field py-1.5 font-mono"
                  />
                </label>
                <span className="pb-2 text-sm text-gray-400">×</span>
                <label className="w-24">
                  <span className="mb-1 block text-[11px] text-gray-500 dark:text-gray-400">
                    {copy.colsLabel}
                  </span>
                  <input
                    type="number"
                    min={MIN_MAZE_SIZE}
                    max={MAX_MAZE_SIZE}
                    step={1}
                    value={colsInput}
                    onChange={e => {
                      setColsInput(e.target.value)
                      if (sizeError) setSizeError(null)
                    }}
                    className="input-field py-1.5 font-mono"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleApplySize}
                  className="btn-secondary py-1.5 text-xs"
                >
                  {copy.applySizeBtn}
                </button>
              </div>
              {sizeError && (
                <p className="error-text mt-1 text-xs">
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{sizeError}</span>
                </p>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
            <button type="button" onClick={handleRegenerate} className="btn-primary btn-sm">
              <Shuffle className="h-3.5 w-3.5" />
              {copy.regenerateBtn}
            </button>
            <button
              type="button"
              onClick={() => resetPlayerState(maze)}
              disabled={!maze}
              className="btn-secondary btn-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.resetPosBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowSolution(s => !s)}
              disabled={!maze}
              className="btn-secondary btn-sm"
            >
              {showSolution ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  {copy.hideSolutionBtn}
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  {copy.showSolutionBtn}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!maze}
              className="btn-secondary btn-sm"
            >
              <Printer className="h-3.5 w-3.5" />
              {copy.printBtn}
            </button>
            <CopyButton text={puzzleAscii} label={copy.copyPuzzleBtn} />
            <CopyButton text={solutionAscii} label={copy.copySolutionBtn} />
          </div>

          {/* Print & Trail options */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showTrail}
                  onChange={e => setShowTrail(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{copy.trailToggleLabel}</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={printWithSolution}
                  onChange={e => setPrintWithSolution(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{copy.printWithSolutionLabel}</span>
              </label>
            </div>
            <span className="text-[11px]">{copy.printHint}</span>
          </div>
        </section>

        {/* Error fallback */}
        {!maze && (
          <div className="card border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {copy.genFailed}
          </div>
        )}

        {/* Play & Print Area */}
        {maze && (
          <section
            id="maze-print-area"
            className={`card space-y-4 p-4 sm:p-6 ${
              printWithSolution ? '' : 'maze-print-hide-solution'
            }`}
          >
            {/* Print-only header */}
            <div className="maze-print-only hidden text-center">
              <h1 className="text-2xl font-bold text-gray-900">{copy.printTitle}</h1>
              <p className="mt-1 text-sm text-gray-600">
                {copy.printMeta(
                  copy.difficulties[difficulty].label,
                  maze.rows,
                  maze.cols,
                  printWithSolution
                )}
              </p>
            </div>

            {/* Stats Bar */}
            <div className="maze-no-print flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge bg-gray-100 font-mono text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                  {copy.statsSize(maze.rows, maze.cols)}
                </span>
                <span className="badge bg-brand-100 font-mono text-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
                  {copy.statsSteps(steps)}
                </span>
                <span className="badge bg-gray-100 font-mono text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                  <Clock className="mr-1 h-3 w-3" />
                  {copy.statsTime(formatTime(elapsedSeconds))}
                </span>
                {stats && (
                  <span className="badge bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {copy.statsDeadEnds(stats.deadEndCount)}
                  </span>
                )}
                {(showSolution || isSolved) && (
                  <span className="badge bg-amber-100 font-mono text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    {copy.statsOptimal(optimalSteps)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                  {copy.startLabel}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                  {copy.endLabel}
                </span>
              </div>
            </div>

            {/* Win Banner */}
            {isSolved && (
              <div className="maze-no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                <div className="flex items-center gap-3">
                  <Trophy className="h-6 w-6 flex-shrink-0 text-amber-500" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      <span>{copy.winTitle}</span>
                      {steps === optimalSteps && (
                        <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                          {copy.winPerfectBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-90">
                      {copy.winBody(steps, optimalSteps, formatTime(elapsedSeconds))}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => resetPlayerState(maze)}
                    className="btn-secondary btn-sm"
                  >
                    {copy.replayBtn}
                  </button>
                  <button type="button" onClick={handleRegenerate} className="btn-primary btn-sm">
                    {copy.playAgainBtn}
                  </button>
                </div>
              </div>
            )}

            {/* SVG Maze Canvas */}
            <div
              ref={mazeFocusRef}
              tabIndex={0}
              role="application"
              aria-label={copy.mazeAria(maze.rows, maze.cols)}
              onClick={() => mazeFocusRef.current?.focus()}
              className="maze-print-svg-wrap mx-auto flex justify-center overflow-x-auto rounded-lg border border-gray-200 bg-white p-2 focus:outline-none focus:ring-2 focus:ring-brand-500/50 dark:border-gray-700 dark:bg-gray-950"
            >
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="maze-print-svg h-auto w-full max-w-[760px]"
                shapeRendering="crispEdges"
              >
                <rect
                  x={0}
                  y={0}
                  width={svgWidth}
                  height={svgHeight}
                  className="maze-print-bg fill-white dark:fill-gray-950"
                />

                <g transform={`translate(${pad}, ${pad})`}>
                  {/* Start & End markers */}
                  <rect
                    x={maze.start.col * cellSize + 2}
                    y={maze.start.row * cellSize + 2}
                    width={cellSize - 4}
                    height={cellSize - 4}
                    rx={4}
                    className="fill-emerald-100 dark:fill-emerald-900/60"
                  />
                  <rect
                    x={maze.end.col * cellSize + 2}
                    y={maze.end.row * cellSize + 2}
                    width={cellSize - 4}
                    height={cellSize - 4}
                    rx={4}
                    className="fill-rose-100 dark:fill-rose-900/60"
                  />

                  {/* Subtle S / E letters */}
                  <text
                    x={maze.start.col * cellSize + cellSize / 2}
                    y={maze.start.row * cellSize + cellSize / 2 + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    className="fill-emerald-700 dark:fill-emerald-300"
                  >
                    S
                  </text>
                  <text
                    x={maze.end.col * cellSize + cellSize / 2}
                    y={maze.end.row * cellSize + cellSize / 2 + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    className="fill-rose-700 dark:fill-rose-300"
                  >
                    E
                  </text>

                  {/* Solution path (hidden in print unless checkbox is enabled) */}
                  {(showSolution || printWithSolution) && solutionPoints && (
                    <polyline
                      points={solutionPoints}
                      fill="none"
                      strokeWidth={Math.max(2.5, cellSize * 0.22)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`maze-solution-layer stroke-amber-500/90 ${
                        showSolution ? '' : 'hidden print:inline'
                      }`}
                    />
                  )}

                  {/* Player trail */}
                  {showTrail && trailPoints && (
                    <polyline
                      points={trailPoints}
                      fill="none"
                      strokeWidth={Math.max(2, cellSize * 0.18)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="maze-trail-layer stroke-brand-500/50"
                    />
                  )}

                  {/* Player token */}
                  <circle
                    cx={player.col * cellSize + cellSize / 2}
                    cy={player.row * cellSize + cellSize / 2}
                    r={cellSize * 0.28}
                    className="maze-player-layer fill-brand-600 stroke-white dark:fill-brand-400 dark:stroke-gray-950"
                    strokeWidth={2}
                  />

                  {/* Crisp single-path walls */}
                  <path
                    d={wallsPath}
                    fill="none"
                    strokeWidth={strokeWidth}
                    strokeLinecap="square"
                    className="maze-print-wall stroke-gray-900 dark:stroke-gray-100"
                  />
                </g>
              </svg>
            </div>

            {/* On-screen D-pad controls */}
            <div className="maze-no-print flex flex-col items-center gap-2 pt-1">
              <div
                aria-label={copy.controlsLabel}
                className="grid grid-cols-3 gap-1.5"
              >
                <div />
                <button
                  type="button"
                  aria-label={copy.moveUp}
                  disabled={isSolved}
                  onClick={() => handleMove('N')}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
                <div />
                <button
                  type="button"
                  aria-label={copy.moveLeft}
                  disabled={isSolved}
                  onClick={() => handleMove('W')}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label={copy.moveDown}
                  disabled={isSolved}
                  onClick={() => handleMove('S')}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                >
                  <ArrowDown className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label={copy.moveRight}
                  disabled={isSolved}
                  onClick={() => handleMove('E')}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700 active:scale-95 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                >
                  <ArrowRight className="h-5 w-5" />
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
