import { useState, useEffect, useCallback } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Users,
  Cpu,
  Trophy,
  Handshake,
  Info,
  Trash2,
  Undo2,
  MapPin,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_SIZE,
  COLUMN_LABELS,
  STAR_POINTS,
  SUPPORTED_PLAYERS,
  applyMove,
  applyScore,
  canUndo,
  chooseAiMove,
  coordToIndex,
  createEmptyScores,
  createInitialState,
  formatCoord,
  getOtherPlayer,
  getWinningLineEndpoints,
  isAiTurn,
  undoMove,
  type Coord,
  type GameMode,
  type GameState,
  type Player,
  type ScoreBoard,
  type SupportedLocale,
} from '../../lib/gomoku'

interface GomokuCopy {
  privacyBadge: string
  privacyNote: string
  ruleBadge: string
  modeLabel: string
  modePvp: string
  modeAi: string
  humanSideLabel: string
  sideBlack: string
  sideWhite: string
  blackFirstHint: string
  scoreTitle: string
  scoreResetBtn: string
  drawLabel: string
  playerBlack: string
  playerWhite: string
  youLabel: string
  aiLabel: string
  statusTurn: (label: string, colorName: string) => string
  statusAiThinking: (colorName: string) => string
  statusWin: (label: string, colorName: string) => string
  statusDraw: string
  undoBtn: string
  restartBtn: string
  playAgainBtn: string
  movesCount: (n: number) => string
  lastMoveLabel: string
  hoverCoordLabel: string
  noneLabel: string
  recentMovesTitle: string
  noMovesYet: string
  boardAria: string
  cellEmptyAria: (coord: string) => string
  cellFilledAria: (coord: string, colorName: string) => string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, GomokuCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '棋局判定与 AI 完全在浏览器本地计算，零网络请求，比分与棋步仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    ruleBadge: '自由规则（无禁手）',
    modeLabel: '对战模式',
    modePvp: '双人对弈',
    modeAi: '对阵电脑',
    humanSideLabel: '你的棋子',
    sideBlack: '执黑（先手）',
    sideWhite: '执白（后手）',
    blackFirstHint: '黑棋先行，白棋后行',
    scoreTitle: '本页战绩统计',
    scoreResetBtn: '清零战绩',
    drawLabel: '和棋',
    playerBlack: '黑方',
    playerWhite: '白方',
    youLabel: '你',
    aiLabel: '电脑',
    statusTurn: (label, colorName) => `轮到 ${label}（${colorName}）落子`,
    statusAiThinking: (colorName) => `电脑（${colorName}）思考中…`,
    statusWin: (label, colorName) => `${label}（${colorName}）五连获胜！`,
    statusDraw: '棋盘已满，本局和棋！',
    undoBtn: '悔棋',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesCount: (n) => `已走 ${n} 手`,
    lastMoveLabel: '上一手',
    hoverCoordLabel: '当前悬停',
    noneLabel: '—',
    recentMovesTitle: '最近落子坐标',
    noMovesYet: '尚未落子，黑方先行（推荐天元 H8）',
    boardAria: '15×15 五子棋棋盘',
    cellEmptyAria: (coord) => `坐标 ${coord}，空位`,
    cellFilledAria: (coord, colorName) => `坐标 ${coord}，已落${colorName}`,
    howToTitle: '玩法与规则说明',
    howToItems: [
      '采用标准 15×15 棋盘与自由规则（无禁手）：黑方先手，双方轮流落子，率先在横、竖、斜任意方向连成五子或以上的一方获胜。',
      '棋盘占满（225 手）仍未分出胜负则判为和棋。获胜后连成五子（或以上）的棋子将被高亮标出。',
      '对阵电脑模式采用纯前端战术 AI：优先自己成五，其次拦截对方冲四/活四，并结合活三、双活三与中心权重择优落子。',
      '支持随时悔棋：双人模式回退 1 手，人机模式自动回退至你的上一回合（回退 2 手）。',
      '零网络请求、零上传、零持久化（不写入 localStorage），所有战绩仅保存在当前页面内存中。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'All board logic and AI run locally in your browser with zero network requests. Scores and move history live only in page memory (no localStorage) and reset on refresh.',
    ruleBadge: 'Free-Style (No Forbidden Moves)',
    modeLabel: 'Game Mode',
    modePvp: '2 Players',
    modeAi: 'vs Computer',
    humanSideLabel: 'Your Color',
    sideBlack: 'Black (First)',
    sideWhite: 'White (Second)',
    blackFirstHint: 'Black always moves first',
    scoreTitle: 'Session Scoreboard',
    scoreResetBtn: 'Reset Scores',
    drawLabel: 'Draws',
    playerBlack: 'Black',
    playerWhite: 'White',
    youLabel: 'You',
    aiLabel: 'AI',
    statusTurn: (label, colorName) => `${label} (${colorName}) to move`,
    statusAiThinking: (colorName) => `AI (${colorName}) is thinking…`,
    statusWin: (label, colorName) => `${label} (${colorName}) wins!`,
    statusDraw: 'Board is full — Draw!',
    undoBtn: 'Undo',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    movesCount: (n) => `${n} move${n === 1 ? '' : 's'}`,
    lastMoveLabel: 'Last move',
    hoverCoordLabel: 'Hover',
    noneLabel: '—',
    recentMovesTitle: 'Recent Move Coordinates',
    noMovesYet: 'No moves yet — Black starts (center H8 recommended)',
    boardAria: '15×15 Gomoku board',
    cellEmptyAria: (coord) => `${coord}, empty`,
    cellFilledAria: (coord, colorName) => `${coord}, ${colorName} stone`,
    howToTitle: 'Rules & AI Notes',
    howToItems: [
      'Standard 15×15 board using free-style rules (no forbidden moves / no renju restrictions): Black moves first, and the first player to align 5 or more stones horizontally, vertically, or diagonally wins.',
      'If all 225 intersections are filled without a winner, the game ends in a draw. Winning stones are highlighted on the board.',
      'The Computer AI runs purely locally: it prioritizes winning five-in-a-row immediately, blocking opponent fours/open threes, and scoring tactical forks and center proximity.',
      'Undo rolls back 1 move in 2-Player mode, or 2 moves (both AI and your move) in vs Computer mode.',
      'Zero network requests, zero uploads, and zero persistence — scores stay strictly in React memory for this visit.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 通信・保存なし',
    privacyNote:
      '勝敗判定と AI はすべてブラウザ内で計算されます。通信や localStorage への保存は一切なく、戦績や棋譜はページ再読み込みでリセットされます。',
    ruleBadge: '自由ルール（禁じ手なし）',
    modeLabel: '対戦モード',
    modePvp: '2人対戦',
    modeAi: 'CPU対戦',
    humanSideLabel: 'あなたの手番',
    sideBlack: '黒（先手）',
    sideWhite: '白（後手）',
    blackFirstHint: '常に黒が先手です',
    scoreTitle: 'このページの戦績',
    scoreResetBtn: '戦績リセット',
    drawLabel: '引き分け',
    playerBlack: '黒',
    playerWhite: '白',
    youLabel: 'あなた',
    aiLabel: 'CPU',
    statusTurn: (label, colorName) => `${label}（${colorName}）の番です`,
    statusAiThinking: (colorName) => `CPU（${colorName}）が思考中…`,
    statusWin: (label, colorName) => `${label}（${colorName}）の五連勝ち！`,
    statusDraw: '盤面が埋まり引き分けです',
    undoBtn: '待った',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一局',
    movesCount: (n) => `${n} 手目`,
    lastMoveLabel: '直前の手',
    hoverCoordLabel: 'カーソル位置',
    noneLabel: '—',
    recentMovesTitle: '直近の着手座標',
    noMovesYet: 'まだ着手されていません（黒先手・中央 H8 がおすすめ）',
    boardAria: '15×15 五目並べ盤面',
    cellEmptyAria: (coord) => `座標 ${coord}、空き`,
    cellFilledAria: (coord, colorName) => `座標 ${coord}、${colorName}石`,
    howToTitle: 'ルールと AI について',
    howToItems: [
      '標準の 15×15 盤面・自由ルール（禁じ手なし）です。黒が先手で交互に石を置き、縦・横・斜めのいずれかに先に 5 個以上並べた方が勝利します。',
      '盤面（225 手）が埋まっても勝敗がつかない場合は引き分けです。勝利した五連の石はハイライト表示されます。',
      'CPU 対戦 AI はローカルで動作し、自身の五連完成を最優先し、続いて相手の四・活三の阻止と中央寄りの評価で着手します。',
      '「待った」機能：2人対戦では 1 手、CPU 対戦では自分の直前の手まで（2 手）戻せます。',
      '通信・アップロード・localStorage への保存は一切行わず、戦績は現在のページ内のみで保持されます。',
    ],
  },
}

const AI_THINK_DELAY_MS = 220

export default function Gomoku() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[locale]

  const [session, setSession] = useState<{ game: GameState; scores: ScoreBoard }>(() => ({
    game: createInitialState(),
    scores: createEmptyScores(),
  }))
  const [hoverCoord, setHoverCoord] = useState<Coord | null>(null)

  const { game, scores } = session
  const aiActive = isAiTurn(game)
  const aiPlayer: Player = getOtherPlayer(game.humanPlayer)
  const undoAvailable = canUndo(game) && !aiActive

  const colorName = useCallback(
    (p: Player) => (p === 'black' ? c.playerBlack : c.playerWhite),
    [c.playerBlack, c.playerWhite]
  )

  const getPlayerLabel = useCallback(
    (p: Player) => {
      if (game.mode === 'ai') {
        return p === game.humanPlayer ? c.youLabel : c.aiLabel
      }
      return colorName(p)
    },
    [game.mode, game.humanPlayer, c.youLabel, c.aiLabel, colorName]
  )

  const commitMove = useCallback((row: number, col: number) => {
    setSession((prev) => {
      const result = applyMove(prev.game, row, col)
      if (!result.valid) return prev
      const nextScores =
        result.state.status !== 'playing'
          ? applyScore(prev.scores, result.state.status, result.state.winner)
          : prev.scores
      return { game: result.state, scores: nextScores }
    })
  }, [])

  // AI move scheduling with short visual delay
  useEffect(() => {
    if (!aiActive) return

    const timer = window.setTimeout(() => {
      setSession((prev) => {
        if (!isAiTurn(prev.game)) return prev
        const move = chooseAiMove(prev.game.board, prev.game.currentPlayer)
        if (!move) return prev
        const result = applyMove(prev.game, move.row, move.col)
        if (!result.valid) return prev
        const nextScores =
          result.state.status !== 'playing'
            ? applyScore(prev.scores, result.state.status, result.state.winner)
            : prev.scores
        return { game: result.state, scores: nextScores }
      })
    }, AI_THINK_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [aiActive, game.board, game.currentPlayer])

  const handleCellClick = (row: number, col: number) => {
    if (game.status !== 'playing' || aiActive) return
    if (game.board[coordToIndex(row, col)] !== null) return
    commitMove(row, col)
  }

  const handleUndo = () => {
    if (!undoAvailable) return
    setSession((prev) => {
      const result = undoMove(prev.game)
      if (!result.valid) return prev
      return { ...prev, game: result.state }
    })
  }

  const startNewRound = (
    overrides?: Partial<Pick<GameState, 'mode' | 'humanPlayer'>>,
    resetScores = false
  ) => {
    setHoverCoord(null)
    setSession((prev) => ({
      game: createInitialState({
        mode: overrides?.mode ?? prev.game.mode,
        humanPlayer: overrides?.humanPlayer ?? prev.game.humanPlayer,
      }),
      scores: resetScores ? createEmptyScores() : prev.scores,
    }))
  }

  const handleModeChange = (mode: GameMode) => {
    if (mode === game.mode) return
    startNewRound({ mode }, true)
  }

  const handleHumanPlayerChange = (humanPlayer: Player) => {
    if (humanPlayer === game.humanPlayer) return
    startNewRound({ humanPlayer })
  }

  const winningSet = new Set<number>(
    game.winningLine ? game.winningLine.map((pt) => coordToIndex(pt.row, pt.col)) : []
  )
  const winLineEndpoints = game.winningLine ? getWinningLineEndpoints(game.winningLine) : null

  const blackLabel =
    game.mode === 'ai'
      ? game.humanPlayer === 'black'
        ? c.youLabel
        : c.aiLabel
      : c.playerBlack
  const whiteLabel =
    game.mode === 'ai'
      ? game.humanPlayer === 'white'
        ? c.youLabel
        : c.aiLabel
      : c.playerWhite

  const recentMoves = game.history.slice(-10).reverse()
  const lastMoveText = game.lastMove ? formatCoord(game.lastMove) : c.noneLabel
  const hoverText = hoverCoord ? formatCoord(hoverCoord) : c.noneLabel

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-5xl mx-auto w-full">
        {/* Privacy & Free-Style Rule Notice */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="leading-relaxed">
            <span className="font-semibold mr-2">{c.privacyBadge}</span>
            <span className="inline-flex items-center px-2 py-0.5 mr-2 rounded-md text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
              {c.ruleBadge}
            </span>
            <span className="text-emerald-700/90 dark:text-emerald-300/90">{c.privacyNote}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
          {/* Main Board Card */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col gap-4">
            {/* Status & Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  game.status === 'won'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    : game.status === 'draw'
                    ? 'bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                    : 'bg-stone-50 dark:bg-gray-800/80 border-stone-200 dark:border-gray-700 text-stone-800 dark:text-gray-100'
                }`}
              >
                {game.status === 'won' ? (
                  <>
                    <Trophy className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>
                      {c.statusWin(getPlayerLabel(game.winner!), colorName(game.winner!))}
                    </span>
                  </>
                ) : game.status === 'draw' ? (
                  <>
                    <Handshake className="w-4 h-4 shrink-0" />
                    <span>{c.statusDraw}</span>
                  </>
                ) : aiActive ? (
                  <>
                    <Cpu className="w-4 h-4 shrink-0 animate-pulse text-brand-600 dark:text-brand-400" />
                    <span>{c.statusAiThinking(colorName(aiPlayer))}</span>
                  </>
                ) : (
                  <>
                    <span
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 rounded-full shrink-0 border ${
                        game.currentPlayer === 'black'
                          ? 'bg-neutral-900 border-neutral-700'
                          : 'bg-neutral-50 border-neutral-400'
                      }`}
                    />
                    <span>
                      {c.statusTurn(
                        getPlayerLabel(game.currentPlayer),
                        colorName(game.currentPlayer)
                      )}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!undoAvailable}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>{c.undoBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewRound()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors shadow-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{game.status === 'playing' ? c.restartBtn : c.playAgainBtn}</span>
                </button>
              </div>
            </div>

            {/* Coordinate Hint Strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-400 px-1">
              <span className="inline-flex items-center gap-1 font-medium text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800">
                {c.movesCount(game.moveCount)}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>{c.lastMoveLabel}:</span>
                <strong className="font-mono text-gray-900 dark:text-gray-100">
                  {lastMoveText}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span>{c.hoverCoordLabel}:</span>
                <strong className="font-mono text-gray-900 dark:text-gray-100 min-w-[2.2rem]">
                  {hoverText}
                </strong>
              </span>
            </div>

            {/* 15×15 Wood Gomoku Board */}
            <div className="w-full max-w-[580px] mx-auto select-none">
              <div
                className="rounded-xl p-2.5 sm:p-4 shadow-inner border border-amber-900/25 dark:border-amber-700/40"
                style={{
                  background:
                    'linear-gradient(145deg, #e7c68c 0%, #d9ae67 52%, #cfa055 100%)',
                }}
              >
                {/* Top Column Labels (A–O) */}
                <div className="grid grid-cols-[1.25rem_1fr] sm:grid-cols-[1.5rem_1fr] items-center mb-0.5">
                  <div />
                  <div
                    className="grid text-[10px] sm:text-xs font-mono font-semibold text-amber-950/75 text-center"
                    style={{ gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))` }}
                    aria-hidden="true"
                  >
                    {COLUMN_LABELS.map((col) => (
                      <span key={col}>{col}</span>
                    ))}
                  </div>
                </div>

                {/* Row Labels + Interactive Grid */}
                <div className="grid grid-cols-[1.25rem_1fr] sm:grid-cols-[1.5rem_1fr] items-stretch">
                  <div
                    className="grid text-[10px] sm:text-xs font-mono font-semibold text-amber-950/75 pr-1 text-right items-center"
                    style={{ gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))` }}
                    aria-hidden="true"
                  >
                    {Array.from({ length: BOARD_SIZE }, (_, r) => (
                      <span key={r} className="leading-none">
                        {r + 1}
                      </span>
                    ))}
                  </div>

                  {/* Board Canvas Area */}
                  <div
                    className="relative w-full aspect-square"
                    onMouseLeave={() => setHoverCoord(null)}
                  >
                    {/* SVG Grid Lines & Star Points */}
                    <svg
                      viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
                      className="pointer-events-none absolute inset-0 w-full h-full"
                      aria-hidden="true"
                    >
                      {Array.from({ length: BOARD_SIZE }, (_, i) => {
                        const pos = i + 0.5
                        const isEdge = i === 0 || i === BOARD_SIZE - 1
                        return (
                          <g key={i}>
                            <line
                              x1={0.5}
                              y1={pos}
                              x2={BOARD_SIZE - 0.5}
                              y2={pos}
                              stroke="#5c3d15"
                              strokeWidth={isEdge ? 0.065 : 0.04}
                              strokeOpacity={isEdge ? 0.9 : 0.72}
                            />
                            <line
                              x1={pos}
                              y1={0.5}
                              x2={pos}
                              y2={BOARD_SIZE - 0.5}
                              stroke="#5c3d15"
                              strokeWidth={isEdge ? 0.065 : 0.04}
                              strokeOpacity={isEdge ? 0.9 : 0.72}
                            />
                          </g>
                        )
                      })}

                      {/* Star points (hoshi) */}
                      {STAR_POINTS.map((pt) => (
                        <circle
                          key={`${pt.row}-${pt.col}`}
                          cx={pt.col + 0.5}
                          cy={pt.row + 0.5}
                          r={0.13}
                          fill="#4b300f"
                        />
                      ))}
                    </svg>

                    {/* Clickable Intersection Grid */}
                    <div
                      role="grid"
                      aria-label={c.boardAria}
                      className="absolute inset-0 grid"
                      style={{
                        gridTemplateColumns: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${BOARD_SIZE}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: BOARD_SIZE }, (_, row) =>
                        Array.from({ length: BOARD_SIZE }, (_, col) => {
                          const idx = coordToIndex(row, col)
                          const cell = game.board[idx]
                          const coordLabel = formatCoord({ row, col })
                          const isLast =
                            game.lastMove !== null &&
                            game.lastMove.row === row &&
                            game.lastMove.col === col
                          const isWinning = winningSet.has(idx)
                          const isHovered =
                            hoverCoord !== null &&
                            hoverCoord.row === row &&
                            hoverCoord.col === col
                          const canPlace = game.status === 'playing' && !aiActive && cell === null

                          return (
                            <button
                              key={idx}
                              type="button"
                              role="gridcell"
                              aria-label={
                                cell === null
                                  ? c.cellEmptyAria(coordLabel)
                                  : c.cellFilledAria(coordLabel, colorName(cell))
                              }
                              onClick={() => handleCellClick(row, col)}
                              onMouseEnter={() => setHoverCoord({ row, col })}
                              onFocus={() => setHoverCoord({ row, col })}
                              disabled={!canPlace && cell === null}
                              className={`relative flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-900 rounded-full ${
                                canPlace ? 'cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              {/* Hover preview stone */}
                              {canPlace && isHovered && (
                                <span
                                  aria-hidden="true"
                                  className="block rounded-full transition-opacity"
                                  style={{
                                    width: '78%',
                                    height: '78%',
                                    background:
                                      game.currentPlayer === 'black'
                                        ? 'rgba(20, 20, 20, 0.35)'
                                        : 'rgba(255, 255, 255, 0.55)',
                                    border:
                                      game.currentPlayer === 'white'
                                        ? '1px solid rgba(0,0,0,0.22)'
                                        : 'none',
                                  }}
                                />
                              )}

                              {/* Placed Stone */}
                              {cell !== null && (
                                <span
                                  aria-hidden="true"
                                  className={`relative flex items-center justify-center rounded-full ${
                                    isWinning ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-amber-700/40' : ''
                                  }`}
                                  style={{
                                    width: '86%',
                                    height: '86%',
                                    background:
                                      cell === 'black'
                                        ? 'radial-gradient(circle at 32% 30%, #525252 0%, #171717 55%, #000000 100%)'
                                        : 'radial-gradient(circle at 32% 28%, #ffffff 0%, #f1f0ec 58%, #c9c6be 100%)',
                                    boxShadow:
                                      cell === 'black'
                                        ? '0 2px 3px rgba(0,0,0,0.45)'
                                        : '0 2px 3px rgba(0,0,0,0.3), inset 0 0 0 1px rgba(0,0,0,0.14)',
                                  }}
                                >
                                  {isLast && (
                                    <span
                                      className="block rounded-full"
                                      style={{
                                        width: '28%',
                                        height: '28%',
                                        backgroundColor: isWinning
                                          ? '#f59e0b'
                                          : cell === 'black'
                                          ? '#fbbf24'
                                          : '#dc2626',
                                      }}
                                    />
                                  )}
                                </span>
                              )}
                            </button>
                          )
                        })
                      )}
                    </div>

                    {/* Winning Line Overlay */}
                    {winLineEndpoints && (
                      <svg
                        viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
                        className="pointer-events-none absolute inset-0 w-full h-full"
                        aria-hidden="true"
                      >
                        <line
                          x1={winLineEndpoints.x1}
                          y1={winLineEndpoints.y1}
                          x2={winLineEndpoints.x2}
                          y2={winLineEndpoints.y2}
                          stroke="#f59e0b"
                          strokeWidth={0.14}
                          strokeLinecap="round"
                          strokeOpacity={0.92}
                        />
                      </svg>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Side Panel: Scoreboard, Controls, Recent Coordinates */}
          <div className="flex flex-col gap-4">
            {/* Scoreboard */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {c.scoreTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => startNewRound(undefined, true)}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{c.scoreResetBtn}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col items-center justify-center rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-neutral-300/70 dark:border-neutral-700 py-2.5 px-1">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 truncate max-w-full">
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-900 border border-neutral-600 shrink-0" />
                    <span className="truncate">{blackLabel}</span>
                  </span>
                  <span className="text-2xl font-bold text-neutral-900 dark:text-white tabular-nums mt-0.5">
                    {scores.black}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 py-2.5 px-1">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {c.drawLabel}
                  </span>
                  <span className="text-2xl font-bold text-gray-800 dark:text-gray-100 tabular-nums mt-0.5">
                    {scores.draws}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 py-2.5 px-1">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 dark:text-amber-200 truncate max-w-full">
                    <span className="w-2.5 h-2.5 rounded-full bg-white border border-neutral-400 shrink-0" />
                    <span className="truncate">{whiteLabel}</span>
                  </span>
                  <span className="text-2xl font-bold text-amber-950 dark:text-amber-100 tabular-nums mt-0.5">
                    {scores.white}
                  </span>
                </div>
              </div>
            </div>

            {/* Settings */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
              {/* Mode Switch */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {c.modeLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleModeChange('pvp')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      game.mode === 'pvp'
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>{c.modePvp}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange('ai')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      game.mode === 'ai'
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    <Cpu className="w-4 h-4" />
                    <span>{c.modeAi}</span>
                  </button>
                </div>
              </div>

              {/* Human Color (AI Mode) */}
              {game.mode === 'ai' && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {c.humanSideLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {SUPPORTED_PLAYERS.map((p) => {
                      const active = game.humanPlayer === p
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => handleHumanPlayerChange(p)}
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-900 dark:text-amber-200 font-semibold'
                              : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400'
                          }`}
                        >
                          <span
                            className={`w-3 h-3 rounded-full border shrink-0 ${
                              p === 'black'
                                ? 'bg-neutral-900 border-neutral-700'
                                : 'bg-white border-neutral-400'
                            }`}
                          />
                          <span>{p === 'black' ? c.sideBlack : c.sideWhite}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {c.blackFirstHint} · {c.ruleBadge}
              </p>
            </div>

            {/* Recent Move Coordinates */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-2.5">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                {c.recentMovesTitle}
              </h2>
              {recentMoves.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">{c.noMovesYet}</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {recentMoves.map((rec, i) => {
                    const moveNum = game.history.length - i
                    return (
                      <span
                        key={moveNum}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-mono border ${
                          i === 0
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-semibold'
                            : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full border shrink-0 ${
                            rec.player === 'black'
                              ? 'bg-neutral-900 border-neutral-600'
                              : 'bg-white border-neutral-400'
                          }`}
                        />
                        <span>#{moveNum}</span>
                        <span>{formatCoord(rec)}</span>
                      </span>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* How to Play */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100 mb-3">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{c.howToTitle}</span>
          </h2>
          <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-400 list-disc pl-5">
            {c.howToItems.map((item, i) => (
              <li key={i} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
