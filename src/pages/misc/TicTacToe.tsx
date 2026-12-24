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
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  SUPPORTED_DIFFICULTIES,
  SUPPORTED_PLAYERS,
  applyMove,
  applyScore,
  chooseAiMove,
  createEmptyScores,
  createInitialState,
  getOtherPlayer,
  getWinningLineCoords,
  isAiTurn,
  type Difficulty,
  type GameMode,
  type GameState,
  type Player,
  type ScoreBoard,
  type SupportedLocale,
} from '../../lib/ticTacToe'

interface TicTacToeCopy {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modePvp: string
  modeAi: string
  difficultyLabel: string
  difficulties: Record<Difficulty, { label: string; hint: string }>
  firstPlayerLabel: string
  humanSideLabel: string
  playerXFirst: string
  playerOFirst: string
  playAs: (p: Player) => string
  scoreTitle: string
  scoreResetBtn: string
  drawLabel: string
  player1Label: string
  player2Label: string
  youLabel: string
  aiLabel: string
  statusTurn: (label: string, mark: Player) => string
  statusAiThinking: (mark: Player) => string
  statusWin: (label: string, mark: Player) => string
  statusDraw: string
  restartBtn: string
  playAgainBtn: string
  movesCount: (n: number) => string
  boardAria: string
  cellEmptyAria: (row: number, col: number) => string
  cellFilledAria: (row: number, col: number, mark: Player) => string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, TicTacToeCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '棋局判定与电脑 AI（Minimax）完全在浏览器本地计算，零网络请求，比分仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    modeLabel: '对战模式',
    modePvp: '双人对弈',
    modeAi: '对阵电脑',
    difficultyLabel: 'AI 难度',
    difficulties: {
      easy: { label: '简单', hint: '随机落子' },
      medium: { label: '中等', hint: '主动进攻与防守' },
      hard: { label: '困难', hint: 'Minimax 不败' },
    },
    firstPlayerLabel: '先手选择',
    humanSideLabel: '你的棋子',
    playerXFirst: 'X 先手',
    playerOFirst: 'O 先手',
    playAs: (p) => `执 ${p}`,
    scoreTitle: '本页比分统计',
    scoreResetBtn: '清零比分',
    drawLabel: '平局',
    player1Label: '玩家 X',
    player2Label: '玩家 O',
    youLabel: '你',
    aiLabel: '电脑',
    statusTurn: (label, mark) => `轮到 ${label}（${mark}）落子`,
    statusAiThinking: (mark) => `电脑（${mark}）思考中…`,
    statusWin: (label, mark) => `${label}（${mark}）获胜！`,
    statusDraw: '势均力敌，平局！',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesCount: (n) => `已走 ${n} 步`,
    boardAria: '3×3 井字棋棋盘',
    cellEmptyAria: (row, col) => `第 ${row} 行第 ${col} 列，空位`,
    cellFilledAria: (row, col, mark) => `第 ${row} 行第 ${col} 列，已落 ${mark}`,
    howToTitle: '玩法与 AI 说明',
    howToItems: [
      '双方轮流在 3×3 棋盘空位落子，率先在横、竖或斜向连成三子的一方获胜。',
      '双人对弈适合同屏切磋；对阵电脑可自由选择先手与执 X / O，切换设置将自动开新局。',
      'AI 难度说明：简单为随机落子；中等会抓制胜点并拦截对手威胁；困难使用 Minimax（含 α-β 剪枝）全局搜索，理论不可击败。',
      '所有对局与比分仅保存在当前页面内存中，刷新页面后归零，不产生任何网络请求或本地存储。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'All board logic and Minimax AI run locally in your browser with zero network requests. Scores live only in page memory (no localStorage) and reset on refresh.',
    modeLabel: 'Game Mode',
    modePvp: '2 Players',
    modeAi: 'vs Computer',
    difficultyLabel: 'AI Difficulty',
    difficulties: {
      easy: { label: 'Easy', hint: 'Random moves' },
      medium: { label: 'Medium', hint: 'Defensive & tactical' },
      hard: { label: 'Hard', hint: 'Unbeatable Minimax' },
    },
    firstPlayerLabel: 'First Move',
    humanSideLabel: 'Play As',
    playerXFirst: 'X Goes First',
    playerOFirst: 'O Goes First',
    playAs: (p) => `Play ${p}`,
    scoreTitle: 'Session Scoreboard',
    scoreResetBtn: 'Reset Scores',
    drawLabel: 'Draws',
    player1Label: 'Player X',
    player2Label: 'Player O',
    youLabel: 'You',
    aiLabel: 'AI',
    statusTurn: (label, mark) => `${label} (${mark}) to move`,
    statusAiThinking: (mark) => `AI (${mark}) is thinking…`,
    statusWin: (label, mark) => `${label} (${mark}) wins!`,
    statusDraw: "It's a draw!",
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    movesCount: (n) => `${n} move${n === 1 ? '' : 's'}`,
    boardAria: '3×3 Tic-Tac-Toe board',
    cellEmptyAria: (row, col) => `Row ${row}, column ${col}, empty`,
    cellFilledAria: (row, col, mark) => `Row ${row}, column ${col}, ${mark}`,
    howToTitle: 'How to Play & AI Notes',
    howToItems: [
      'Take turns placing X and O on the 3×3 grid. First player to align three marks horizontally, vertically, or diagonally wins.',
      'Play head-to-head in 2 Players mode or challenge the Computer AI with your choice of mark (X/O) and who moves first.',
      'AI tiers: Easy picks random empty squares; Medium takes wins and blocks immediate threats; Hard uses Minimax with alpha-beta pruning and cannot be beaten.',
      'Everything runs locally with zero uploads and zero persistence — scores are kept only in React state for this page visit.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 通信・保存なし',
    privacyNote:
      '勝敗判定と AI（ミニマックス法）はすべてブラウザ内で計算されます。通信や localStorage への保存は一切なく、スコアはページ再読み込みでリセットされます。',
    modeLabel: '対戦モード',
    modePvp: '2人対戦',
    modeAi: 'CPU対戦',
    difficultyLabel: 'AI 難易度',
    difficulties: {
      easy: { label: 'かんたん', hint: 'ランダム配置' },
      medium: { label: 'ふつう', hint: '攻守バランス' },
      hard: { label: 'むずかしい', hint: 'ミニマックス無敗' },
    },
    firstPlayerLabel: '先手',
    humanSideLabel: 'あなたの記号',
    playerXFirst: 'X が先手',
    playerOFirst: 'O が先手',
    playAs: (p) => `${p} を選ぶ`,
    scoreTitle: 'このページの戦績',
    scoreResetBtn: '戦績リセット',
    drawLabel: '引き分け',
    player1Label: 'プレイヤー X',
    player2Label: 'プレイヤー O',
    youLabel: 'あなた',
    aiLabel: 'CPU',
    statusTurn: (label, mark) => `${label}（${mark}）の番です`,
    statusAiThinking: (mark) => `CPU（${mark}）が思考中…`,
    statusWin: (label, mark) => `${label}（${mark}）の勝ち！`,
    statusDraw: '引き分け！',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一局',
    movesCount: (n) => `${n} 手目`,
    boardAria: '3×3 ○×ゲーム（三目並べ）盤面',
    cellEmptyAria: (row, col) => `${row} 行 ${col} 列、空きマス`,
    cellFilledAria: (row, col, mark) => `${row} 行 ${col} 列、${mark}`,
    howToTitle: '遊び方と AI について',
    howToItems: [
      '3×3 のマスに交互に X（×）と O（○）を置き、縦・横・斜めのいずれかに先に 3 つ並べた方が勝利です。',
      '2 人対戦と CPU 対戦を切り替え可能。CPU 対戦では先手・後手および使用記号を自由に選べます。',
      'AI 難易度：「かんたん」はランダム、「ふつう」はリーチを奪い相手の勝利をブロック、「むずかしい」は α-β 枝刈り付きミニマックス法で絶対に負けません。',
      '通信・アップロード・localStorage への保存は一切行わず、戦績は現在のページ内のみで保持されます。',
    ],
  },
}

const AI_THINK_DELAY_MS = 260

function MarkSvg({ mark, highlight }: { mark: Player; highlight: boolean }) {
  if (mark === 'X') {
    return (
      <svg
        viewBox="0 0 64 64"
        className={`w-12 h-12 sm:w-16 sm:h-16 transition-transform duration-200 ${
          highlight ? 'scale-105' : ''
        }`}
        aria-hidden="true"
      >
        <line
          x1="16"
          y1="16"
          x2="48"
          y2="48"
          stroke="currentColor"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <line
          x1="48"
          y1="16"
          x2="16"
          y2="48"
          stroke="currentColor"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className={`w-12 h-12 sm:w-16 sm:h-16 transition-transform duration-200 ${
        highlight ? 'scale-105' : ''
      }`}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="17"
        fill="none"
        stroke="currentColor"
        strokeWidth="7.5"
      />
    </svg>
  )
}

export default function TicTacToe() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[locale]

  const [session, setSession] = useState<{ game: GameState; scores: ScoreBoard }>(() => ({
    game: createInitialState(),
    scores: createEmptyScores(),
  }))
  const { game, scores } = session

  const aiActive = isAiTurn(game)
  const aiPlayer: Player = getOtherPlayer(game.humanPlayer)

  const getPlayerLabel = useCallback(
    (player: Player): string => {
      if (game.mode === 'ai') {
        return player === game.humanPlayer ? c.youLabel : c.aiLabel
      }
      return player === 'X' ? c.player1Label : c.player2Label
    },
    [game.mode, game.humanPlayer, c]
  )

  const commitMove = useCallback((index: number) => {
    setSession((prev) => {
      const result = applyMove(prev.game, index)
      if (!result.valid) return prev
      const nextScores =
        result.state.status !== 'playing'
          ? applyScore(prev.scores, result.state.status, result.state.winner)
          : prev.scores
      return { game: result.state, scores: nextScores }
    })
  }, [])

  // Let the AI make its move with a brief delay for visual clarity
  useEffect(() => {
    if (!aiActive) return

    const timer = window.setTimeout(() => {
      setSession((prev) => {
        if (!isAiTurn(prev.game)) return prev
        const move = chooseAiMove(prev.game.board, prev.game.currentPlayer, prev.game.difficulty)
        if (move === null) return prev
        const result = applyMove(prev.game, move)
        if (!result.valid) return prev
        const nextScores =
          result.state.status !== 'playing'
            ? applyScore(prev.scores, result.state.status, result.state.winner)
            : prev.scores
        return { game: result.state, scores: nextScores }
      })
    }, AI_THINK_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [aiActive, game.board, game.currentPlayer, game.difficulty])

  const handleCellClick = (index: number) => {
    if (game.status !== 'playing' || aiActive) return
    if (game.board[index] !== null) return
    commitMove(index)
  }

  const startNewRound = (
    overrides?: Partial<Pick<GameState, 'mode' | 'difficulty' | 'humanPlayer' | 'firstPlayer'>>,
    resetScores = false
  ) => {
    setSession((prev) => ({
      game: createInitialState({
        mode: overrides?.mode ?? prev.game.mode,
        difficulty: overrides?.difficulty ?? prev.game.difficulty,
        humanPlayer: overrides?.humanPlayer ?? prev.game.humanPlayer,
        firstPlayer: overrides?.firstPlayer ?? prev.game.firstPlayer,
      }),
      scores: resetScores ? createEmptyScores() : prev.scores,
    }))
  }

  const handleModeChange = (mode: GameMode) => {
    if (mode === game.mode) return
    startNewRound({ mode }, true)
  }

  const handleDifficultyChange = (difficulty: Difficulty) => {
    if (difficulty === game.difficulty) return
    startNewRound({ difficulty })
  }

  const handleFirstPlayerChange = (firstPlayer: Player) => {
    if (firstPlayer === game.firstPlayer) return
    startNewRound({ firstPlayer })
  }

  const handleHumanPlayerChange = (humanPlayer: Player) => {
    if (humanPlayer === game.humanPlayer) return
    startNewRound({ humanPlayer })
  }

  const handleResetScores = () => {
    startNewRound(undefined, true)
  }

  const winLineCoords = game.winningLine ? getWinningLineCoords(game.winningLine) : null
  const isWinningCell = (idx: number) =>
    game.winningLine !== null && game.winningLine.includes(idx)

  const xLabel = game.mode === 'ai' ? (game.humanPlayer === 'X' ? c.youLabel : c.aiLabel) : c.player1Label
  const oLabel = game.mode === 'ai' ? (game.humanPlayer === 'O' ? c.youLabel : c.aiLabel) : c.player2Label

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
        {/* Privacy Notice */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="leading-relaxed">
            <span className="font-semibold mr-2">{c.privacyBadge}</span>
            <span className="text-emerald-700/90 dark:text-emerald-300/90">{c.privacyNote}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
          {/* Main Game Area */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5">
            {/* Status Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  game.status === 'won'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    : game.status === 'draw'
                    ? 'bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
                    : game.currentPlayer === 'X'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}
              >
                {game.status === 'won' ? (
                  <>
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>{c.statusWin(getPlayerLabel(game.winner!), game.winner!)}</span>
                  </>
                ) : game.status === 'draw' ? (
                  <>
                    <Handshake className="w-4 h-4 shrink-0" />
                    <span>{c.statusDraw}</span>
                  </>
                ) : aiActive ? (
                  <>
                    <Cpu className="w-4 h-4 shrink-0 animate-pulse" />
                    <span>{c.statusAiThinking(aiPlayer)}</span>
                  </>
                ) : (
                  <span>{c.statusTurn(getPlayerLabel(game.currentPlayer), game.currentPlayer)}</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                  {c.movesCount(game.moveCount)}
                </span>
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

            {/* 3x3 Board */}
            <div className="relative w-full max-w-[360px] mx-auto aspect-square select-none">
              <div
                role="grid"
                aria-label={c.boardAria}
                className="grid grid-cols-3 grid-rows-3 gap-2.5 sm:gap-3 w-full h-full"
              >
                {game.board.map((cell, idx) => {
                  const row = Math.floor(idx / 3) + 1
                  const col = (idx % 3) + 1
                  const won = isWinningCell(idx)
                  const isLast = game.lastMove === idx
                  const disabled = game.status !== 'playing' || aiActive || cell !== null

                  return (
                    <button
                      key={idx}
                      type="button"
                      role="gridcell"
                      aria-label={
                        cell === null ? c.cellEmptyAria(row, col) : c.cellFilledAria(row, col, cell)
                      }
                      disabled={disabled}
                      onClick={() => handleCellClick(idx)}
                      className={`relative flex items-center justify-center rounded-2xl border-2 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                        won
                          ? cell === 'X'
                            ? 'bg-blue-100 dark:bg-blue-900/50 border-blue-500 dark:border-blue-400 shadow-md'
                            : 'bg-rose-100 dark:bg-rose-900/50 border-rose-500 dark:border-rose-400 shadow-md'
                          : cell !== null
                          ? 'bg-gray-50 dark:bg-gray-800/80 border-gray-200 dark:border-gray-700'
                          : disabled
                          ? 'bg-gray-50/70 dark:bg-gray-800/40 border-gray-200 dark:border-gray-800 cursor-default'
                          : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 hover:border-brand-400 dark:hover:border-brand-500 cursor-pointer active:scale-95'
                      } ${
                        cell === 'X'
                          ? 'text-blue-600 dark:text-blue-400'
                          : cell === 'O'
                          ? 'text-rose-500 dark:text-rose-400'
                          : ''
                      }`}
                    >
                      {cell !== null && <MarkSvg mark={cell} highlight={won} />}
                      {isLast && !won && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-400 dark:bg-amber-300"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Winning line strike-through overlay */}
              {winLineCoords && (
                <svg
                  viewBox="0 0 100 100"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  aria-hidden="true"
                >
                  <line
                    x1={winLineCoords.x1}
                    y1={winLineCoords.y1}
                    x2={winLineCoords.x2}
                    y2={winLineCoords.y2}
                    stroke={game.winner === 'X' ? '#2563eb' : '#e11d48'}
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    opacity="0.72"
                  />
                </svg>
              )}
            </div>
          </div>

          {/* Side Controls & Scoreboard */}
          <div className="flex flex-col gap-4">
            {/* Scoreboard */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {c.scoreTitle}
                </h2>
                <button
                  type="button"
                  onClick={handleResetScores}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{c.scoreResetBtn}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col items-center justify-center rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 py-2.5 px-1">
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400 truncate max-w-full">
                    X · {xLabel}
                  </span>
                  <span className="text-2xl font-bold text-blue-700 dark:text-blue-300 tabular-nums mt-0.5">
                    {scores.x}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl bg-gray-100/80 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 py-2.5 px-1">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {c.drawLabel}
                  </span>
                  <span className="text-2xl font-bold text-gray-800 dark:text-gray-100 tabular-nums mt-0.5">
                    {scores.draws}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/60 py-2.5 px-1">
                  <span className="text-xs font-medium text-rose-600 dark:text-rose-400 truncate max-w-full">
                    O · {oLabel}
                  </span>
                  <span className="text-2xl font-bold text-rose-700 dark:text-rose-300 tabular-nums mt-0.5">
                    {scores.o}
                  </span>
                </div>
              </div>
            </div>

            {/* Settings Card */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
              {/* Mode */}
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

              {/* Difficulty (AI mode) */}
              {game.mode === 'ai' && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {c.difficultyLabel}
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {SUPPORTED_DIFFICULTIES.map((d) => {
                      const active = game.difficulty === d
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleDifficultyChange(d)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm border transition-colors ${
                            active
                              ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-500 text-brand-700 dark:text-brand-300 font-semibold'
                              : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-300'
                          }`}
                        >
                          <span>{c.difficulties[d].label}</span>
                          <span className="text-xs font-normal opacity-75">
                            {c.difficulties[d].hint}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Human mark (AI mode) */}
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
                          className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                            active
                              ? p === 'X'
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-semibold'
                                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-700 dark:text-rose-300 font-semibold'
                              : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400'
                          }`}
                        >
                          {c.playAs(p)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* First Player */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {c.firstPlayerLabel}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleFirstPlayerChange('X')}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      game.firstPlayer === 'X'
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {c.playerXFirst}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFirstPlayerChange('O')}
                    className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                      game.firstPlayer === 'O'
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-700 dark:text-rose-300 font-semibold'
                        : 'bg-gray-50 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {c.playerOFirst}
                  </button>
                </div>
              </div>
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
