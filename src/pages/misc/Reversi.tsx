import { useState, useEffect, useCallback, useMemo } from 'react'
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
  Eye,
  EyeOff,
  SkipForward,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_SIZE,
  COLUMN_LABELS,
  SUPPORTED_PLAYERS,
  applyMove,
  applyScore,
  canUndo,
  chooseAiMove,
  coordToIndex,
  createEmptyScores,
  createInitialState,
  formatCoord,
  getLegalMoves,
  getOtherPlayer,
  isAiTurn,
  undoMove,
  type Coord,
  type GameMode,
  type GameState,
  type Player,
  type ScoreBoard,
  type SupportedLocale,
} from '../../lib/reversi'

interface ReversiCopy {
  privacyBadge: string
  privacyNote: string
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
  discsLabel: (n: number) => string
  legalMovesBadge: (n: number) => string
  statusTurn: (label: string, colorName: string) => string
  statusAiThinking: (colorName: string) => string
  statusWin: (label: string, colorName: string, black: number, white: number) => string
  statusDraw: (black: number, white: number) => string
  passNotice: (passedLabel: string, passedColor: string, resumeLabel: string) => string
  passTag: string
  hintsOn: string
  hintsOff: string
  undoBtn: string
  restartBtn: string
  playAgainBtn: string
  movesCount: (n: number) => string
  lastMoveLabel: string
  noneLabel: string
  recentMovesTitle: string
  noMovesYet: string
  flippedBadge: (n: number) => string
  boardAria: string
  cellEmptyAria: (coord: string) => string
  cellLegalAria: (coord: string, flips: number) => string
  cellFilledAria: (coord: string, colorName: string) => string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, ReversiCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '棋局判定、翻子逻辑与 AI 完全在浏览器本地计算，零网络请求，比分与步数仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    modeLabel: '对战模式',
    modePvp: '双人对弈',
    modeAi: '对阵电脑',
    humanSideLabel: '你的棋子',
    sideBlack: '执黑（先手）',
    sideWhite: '执白（后手）',
    blackFirstHint: '黑棋先行，白棋后行',
    scoreTitle: '本页战绩统计',
    scoreResetBtn: '清零战绩',
    drawLabel: '平局',
    playerBlack: '黑方',
    playerWhite: '白方',
    youLabel: '你',
    aiLabel: '电脑',
    discsLabel: (n) => `${n} 子`,
    legalMovesBadge: (n) => `${n} 处可落`,
    statusTurn: (label, colorName) => `轮到 ${label}（${colorName}）落子`,
    statusAiThinking: (colorName) => `电脑（${colorName}）思考中…`,
    statusWin: (label, colorName, black, white) =>
      `终局！${label}（${colorName}）获胜（黑 ${black} : 白 ${white}）`,
    statusDraw: (black, white) => `终局！双方平局（黑 ${black} : 白 ${white}）`,
    passNotice: (passedLabel, passedColor, resumeLabel) =>
      `${passedLabel}（${passedColor}）无合法着法，已自动跳过回合，继续由 ${resumeLabel} 落子。`,
    passTag: '对手跳过',
    hintsOn: '隐藏提示',
    hintsOff: '落子提示',
    undoBtn: '悔棋',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesCount: (n) => `已走 ${n} 手`,
    lastMoveLabel: '上一手',
    noneLabel: '—',
    recentMovesTitle: '最近落子记录',
    noMovesYet: '尚未落子，黑棋先手（点击绿色圆点位置落子）',
    flippedBadge: (n) => `翻 ${n}`,
    boardAria: '8×8 黑白棋棋盘',
    cellEmptyAria: (coord) => `坐标 ${coord}，空位`,
    cellLegalAria: (coord, flips) => `坐标 ${coord}，可落子，将翻转 ${flips} 子`,
    cellFilledAria: (coord, colorName) => `坐标 ${coord}，${colorName}棋子`,
    howToTitle: '玩法与规则说明',
    howToItems: [
      '采用标准 8×8 黑白棋（Othello / Reversi）开局：黑棋先手，落子必须与己方另一枚棋子在横、竖、斜任意方向夹住至少一枚对方棋子，并将其全部翻转为己方颜色。',
      '若一方没有任何合法着法，则自动跳过该回合，由对方继续落子；当双方均无合法着法或棋盘填满时终局，棋子多的一方获胜，数量相同则为平局。',
      '对阵电脑模式采用纯前端策略 AI：综合评估落子翻子数与角/边权重（优先抢占四角、避免无故送角），支持随时悔棋与重新开始。',
      '可切换「落子提示」开关显示所有合法位置，悬停合法格可预览将被翻转的棋子位置与数量。',
      '零网络请求、零上传、零持久化（不写入 localStorage），所有战绩仅保存在当前页面内存中。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'All move validation, flipping logic, and AI run locally in your browser with zero network requests. Scores and move history stay in page memory only (no localStorage) and reset on refresh.',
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
    discsLabel: (n) => `${n} disc${n === 1 ? '' : 's'}`,
    legalMovesBadge: (n) => `${n} legal`,
    statusTurn: (label, colorName) => `${label} (${colorName}) to move`,
    statusAiThinking: (colorName) => `AI (${colorName}) is thinking…`,
    statusWin: (label, colorName, black, white) =>
      `Game Over! ${label} (${colorName}) wins (Black ${black} : White ${white})`,
    statusDraw: (black, white) => `Game Over! Draw (Black ${black} : White ${white})`,
    passNotice: (passedLabel, passedColor, resumeLabel) =>
      `${passedLabel} (${passedColor}) has no legal moves — turn skipped. ${resumeLabel} moves again.`,
    passTag: 'Pass',
    hintsOn: 'Hide Hints',
    hintsOff: 'Show Hints',
    undoBtn: 'Undo',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    movesCount: (n) => `${n} move${n === 1 ? '' : 's'}`,
    lastMoveLabel: 'Last move',
    noneLabel: '—',
    recentMovesTitle: 'Recent Moves',
    noMovesYet: 'No moves yet — Black moves first (click a highlighted square)',
    flippedBadge: (n) => `+${n}`,
    boardAria: '8×8 Reversi board',
    cellEmptyAria: (coord) => `${coord}, empty`,
    cellLegalAria: (coord, flips) => `${coord}, legal move, flips ${flips} disc${flips === 1 ? '' : 's'}`,
    cellFilledAria: (coord, colorName) => `${coord}, ${colorName} disc`,
    howToTitle: 'Rules & AI Notes',
    howToItems: [
      'Standard 8×8 Reversi (Othello) opening: Black moves first. Every move must sandwich at least one opponent disc horizontally, vertically, or diagonally and flip all sandwiched discs to your color.',
      'If a player has no legal moves, their turn is automatically skipped. When neither player can move (or the board is full), the game ends and the player with more discs wins (ties are draws).',
      'vs Computer uses a pure client-side heuristic AI that scores moves by flipped disc count plus corner/edge positional weights (prioritizing corners and avoiding risky C/X squares).',
      'Toggle move hints at any time to display legal squares, and hover a legal square to preview which discs will flip.',
      'Zero network requests, uploads, or localStorage persistence — all session scores live strictly in page memory.',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 送信・保存なし',
    privacyNote:
      '合法手判定・反転処理・AI はすべてブラウザ内でローカル計算され、通信・アップロード・localStorage 保存は一切行いません。戦績はページ内メモリのみに保持され、更新するとリセットされます。',
    modeLabel: '対戦モード',
    modePvp: '2 人対戦',
    modeAi: 'CPU 対戦',
    humanSideLabel: 'あなたの色',
    sideBlack: '黒（先手）',
    sideWhite: '白（後手）',
    blackFirstHint: '黒が先手、白が後手です',
    scoreTitle: 'このページの戦績',
    scoreResetBtn: '戦績リセット',
    drawLabel: '引分',
    playerBlack: '黒',
    playerWhite: '白',
    youLabel: 'あなた',
    aiLabel: 'CPU',
    discsLabel: (n) => `${n} 枚`,
    legalMovesBadge: (n) => `置ける場所 ${n}`,
    statusTurn: (label, colorName) => `${label}（${colorName}）の番です`,
    statusAiThinking: (colorName) => `CPU（${colorName}）が思考中…`,
    statusWin: (label, colorName, black, white) =>
      `終局！${label}（${colorName}）の勝利（黒 ${black} : 白 ${white}）`,
    statusDraw: (black, white) => `終局！引き分け（黒 ${black} : 白 ${white}）`,
    passNotice: (passedLabel, passedColor, resumeLabel) =>
      `${passedLabel}（${passedColor}）は置ける場所がないため自動パスしました。続けて ${resumeLabel} の番です。`,
    passTag: '相手パス',
    hintsOn: 'ヒント非表示',
    hintsOff: 'ヒント表示',
    undoBtn: '待った',
    restartBtn: 'やり直し',
    playAgainBtn: 'もう一度遊ぶ',
    movesCount: (n) => `${n} 手目`,
    lastMoveLabel: '直前の手',
    noneLabel: '—',
    recentMovesTitle: '直近の着手履歴',
    noMovesYet: 'まだ着手されていません（黒が先手です）',
    flippedBadge: (n) => `${n}枚反転`,
    boardAria: '8×8 リバーシ盤',
    cellEmptyAria: (coord) => `${coord}、空きマス`,
    cellLegalAria: (coord, flips) => `${coord}、着手可能（${flips}枚反転）`,
    cellFilledAria: (coord, colorName) => `${coord}、${colorName}の石`,
    howToTitle: 'ルールと AI の説明',
    howToItems: [
      '標準的な 8×8 リバーシ（オセロ）の初期配置で黒が先手です。縦・横・斜めのいずれかで相手の石を 1 枚以上挟めるマスにのみ置け、挟んだ石をすべて自分の色に裏返します。',
      '置ける場所がない場合は自動でパスとなり、相手の番が続きます。両者とも置ける場所がなくなる（または盤面が埋まる）と終局し、石の多い方が勝利（同数は引き分け）です。',
      'CPU 対戦は反転枚数と角・辺の位置重み（角を優先し危険なマスを避ける評価）を用いた軽量 AI です。',
      '「ヒント表示」で合法手を切り替えでき、合法マスにホバーすると裏返る石をプレビューできます。',
      '通信・アップロード・localStorage 保存なし。すべての戦績はこのページのメモリ内のみに記録されます。',
    ],
  },
}

const STAR_DOTS: readonly { cx: number; cy: number }[] = [
  { cx: 2, cy: 2 },
  { cx: 6, cy: 2 },
  { cx: 2, cy: 6 },
  { cx: 6, cy: 6 },
]

export default function Reversi() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[locale]

  const [game, setGame] = useState<GameState>(() =>
    createInitialState({ mode: 'ai', humanPlayer: 'black' })
  )
  const [scores, setScores] = useState<ScoreBoard>(() => createEmptyScores())
  const [showHints, setShowHints] = useState(true)
  const [hoveredCell, setHoveredCell] = useState<Coord | null>(null)

  const aiActive = isAiTurn(game)

  const legalMoves = useMemo(
    () => (game.status === 'playing' ? getLegalMoves(game.board, game.currentPlayer) : []),
    [game.board, game.currentPlayer, game.status]
  )

  const legalMoveMap = useMemo(() => {
    const map = new Map<number, Coord[]>()
    for (const move of legalMoves) {
      map.set(coordToIndex(move.row, move.col), move.flips)
    }
    return map
  }, [legalMoves])

  const previewFlipSet = useMemo(() => {
    const set = new Set<number>()
    if (!hoveredCell || aiActive || game.status !== 'playing') return set
    const flips = legalMoveMap.get(coordToIndex(hoveredCell.row, hoveredCell.col))
    if (!flips) return set
    for (const f of flips) set.add(coordToIndex(f.row, f.col))
    return set
  }, [hoveredCell, aiActive, game.status, legalMoveMap])

  const lastFlippedSet = useMemo(() => {
    const set = new Set<number>()
    for (const f of game.lastFlipped) set.add(coordToIndex(f.row, f.col))
    return set
  }, [game.lastFlipped])

  const getColorName = useCallback(
    (player: Player) => (player === 'black' ? c.playerBlack : c.playerWhite),
    [c.playerBlack, c.playerWhite]
  )

  const getParticipantLabel = useCallback(
    (player: Player, mode: GameMode, humanPlayer: Player) => {
      if (mode === 'pvp') return player === 'black' ? c.playerBlack : c.playerWhite
      return player === humanPlayer ? c.youLabel : c.aiLabel
    },
    [c.playerBlack, c.playerWhite, c.youLabel, c.aiLabel]
  )

  const commitMove = useCallback((row: number, col: number) => {
    setGame((prev) => {
      if (prev.status !== 'playing') return prev
      const res = applyMove(prev, row, col)
      if (!res.valid) return prev
      if (res.state.status !== 'playing') {
        setScores((s) => applyScore(s, res.state))
      }
      return res.state
    })
    setHoveredCell(null)
  }, [])

  // Trigger simple AI move with a short delay so board updates remain readable
  useEffect(() => {
    if (!aiActive) return
    const timer = window.setTimeout(() => {
      const move = chooseAiMove(game)
      if (move) {
        commitMove(move.row, move.col)
      }
    }, 320)
    return () => window.clearTimeout(timer)
  }, [aiActive, game, commitMove])

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (game.status !== 'playing' || aiActive) return
      if (!legalMoveMap.has(coordToIndex(row, col))) return
      commitMove(row, col)
    },
    [game.status, aiActive, legalMoveMap, commitMove]
  )

  const handleRestart = useCallback(() => {
    setGame((prev) =>
      createInitialState({ mode: prev.mode, humanPlayer: prev.humanPlayer })
    )
    setHoveredCell(null)
  }, [])

  const handleModeChange = useCallback((mode: GameMode) => {
    setGame((prev) => {
      if (prev.mode === mode) return prev
      return createInitialState({ mode, humanPlayer: prev.humanPlayer })
    })
    setHoveredCell(null)
  }, [])

  const handleHumanPlayerChange = useCallback((player: Player) => {
    setGame((prev) => {
      if (prev.humanPlayer === player && prev.mode === 'ai') return prev
      return createInitialState({ mode: 'ai', humanPlayer: player })
    })
    setHoveredCell(null)
  }, [])

  const handleUndo = useCallback(() => {
    setGame((prev) => {
      if (!canUndo(prev)) return prev
      const res = undoMove(prev)
      return res.valid ? res.state : prev
    })
    setHoveredCell(null)
  }, [])

  const handleResetScores = useCallback(() => {
    setScores(createEmptyScores())
  }, [])

  const totalDiscs = game.counts.black + game.counts.white
  const blackPct = totalDiscs > 0 ? Math.round((game.counts.black / totalDiscs) * 100) : 50
  const whitePct = 100 - blackPct

  const recentMoves = game.history.slice(-10).reverse()
  const activeColorName = getColorName(game.currentPlayer)
  const activeLabel = getParticipantLabel(game.currentPlayer, game.mode, game.humanPlayer)

  const passedPlayer = game.lastPassedPlayer
  const passedColorName = passedPlayer ? getColorName(passedPlayer) : ''
  const passedLabel = passedPlayer
    ? getParticipantLabel(passedPlayer, game.mode, game.humanPlayer)
    : ''

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy Banner */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="leading-relaxed">
            <span className="font-semibold">{c.privacyBadge}：</span>
            <span>{c.privacyNote}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Board Card */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
            {/* Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {game.status === 'won' && game.winner ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-sm font-semibold">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>
                      {c.statusWin(
                        getParticipantLabel(game.winner, game.mode, game.humanPlayer),
                        getColorName(game.winner),
                        game.counts.black,
                        game.counts.white
                      )}
                    </span>
                  </span>
                ) : game.status === 'draw' ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 text-sm font-semibold">
                    <Handshake className="w-4 h-4 shrink-0" />
                    <span>{c.statusDraw(game.counts.black, game.counts.white)}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 text-sm font-medium">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                        game.currentPlayer === 'black'
                          ? 'bg-neutral-900 border-neutral-600'
                          : 'bg-white border-neutral-400'
                      }`}
                    />
                    <span>
                      {aiActive
                        ? c.statusAiThinking(activeColorName)
                        : c.statusTurn(activeLabel, activeColorName)}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowHints((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    showHints
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-400'
                  }`}
                >
                  {showHints ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showHints ? c.hintsOn : c.hintsOff}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo(game)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>{c.undoBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{game.status === 'playing' ? c.restartBtn : c.playAgainBtn}</span>
                </button>
              </div>
            </div>

            {/* Auto-Pass Turn Notice */}
            {passedPlayer && game.status === 'playing' && (
              <div
                role="status"
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200 text-xs sm:text-sm"
              >
                <SkipForward className="w-4 h-4 shrink-0" />
                <span>{c.passNotice(passedLabel, passedColorName, activeLabel)}</span>
              </div>
            )}

            {/* Live Disc Counts Bar */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-neutral-700 to-neutral-950 border border-neutral-600 shadow-sm shrink-0" />
                  <span className="text-gray-800 dark:text-gray-100">
                    {getParticipantLabel('black', game.mode, game.humanPlayer)} ({c.playerBlack})
                  </span>
                  <span className="font-mono font-bold text-base tabular-nums text-gray-900 dark:text-white">
                    {game.counts.black}
                  </span>
                  {game.status === 'playing' && game.currentPlayer === 'black' && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      {c.legalMovesBadge(legalMoves.length)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {game.status === 'playing' && game.currentPlayer === 'white' && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      {c.legalMovesBadge(legalMoves.length)}
                    </span>
                  )}
                  <span className="font-mono font-bold text-base tabular-nums text-gray-900 dark:text-white">
                    {game.counts.white}
                  </span>
                  <span className="text-gray-800 dark:text-gray-100">
                    {getParticipantLabel('white', game.mode, game.humanPlayer)} ({c.playerWhite})
                  </span>
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-white to-neutral-200 border border-neutral-400 shadow-sm shrink-0" />
                </div>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden flex bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600">
                <div
                  className="bg-neutral-900 dark:bg-neutral-950 transition-all duration-300"
                  style={{ width: `${blackPct}%` }}
                />
                <div
                  className="bg-white dark:bg-neutral-200 transition-all duration-300"
                  style={{ width: `${whitePct}%` }}
                />
              </div>
            </div>

            {/* 8x8 Felt Board */}
            <div className="w-full max-w-[520px] mx-auto select-none">
              {/* Column Labels */}
              <div className="grid grid-cols-[20px_repeat(8,minmax(0,1fr))] mb-1">
                <div />
                {COLUMN_LABELS.map((col) => (
                  <div
                    key={col}
                    className="text-center text-[11px] font-mono font-semibold text-gray-500 dark:text-gray-400"
                  >
                    {col}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-[20px_minmax(0,1fr)] items-stretch">
                {/* Row Labels */}
                <div className="grid grid-rows-8 pr-1">
                  {Array.from({ length: BOARD_SIZE }, (_, r) => (
                    <div
                      key={r}
                      className="flex items-center justify-center text-[11px] font-mono font-semibold text-gray-500 dark:text-gray-400"
                    >
                      {r + 1}
                    </div>
                  ))}
                </div>

                {/* Board Surface */}
                <div
                  role="grid"
                  aria-label={c.boardAria}
                  className="relative aspect-square rounded-xl p-1.5 bg-emerald-950 shadow-inner border-2 border-emerald-900"
                >
                  <div className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-md overflow-hidden gap-px bg-emerald-950/70">
                    {Array.from({ length: BOARD_SIZE }, (_, row) =>
                      Array.from({ length: BOARD_SIZE }, (_, col) => {
                        const idx = coordToIndex(row, col)
                        const cell = game.board[idx]
                        const flips = legalMoveMap.get(idx)
                        const isLegal = !aiActive && game.status === 'playing' && !!flips
                        const isLastMove =
                          game.lastMove?.row === row && game.lastMove?.col === col
                        const isLastFlipped = lastFlippedSet.has(idx)
                        const isPreviewFlip = previewFlipSet.has(idx)
                        const isHovered =
                          hoveredCell?.row === row && hoveredCell?.col === col
                        const coordLabel = formatCoord({ row, col })

                        const ariaLabel = cell
                          ? c.cellFilledAria(coordLabel, getColorName(cell))
                          : isLegal && flips
                          ? c.cellLegalAria(coordLabel, flips.length)
                          : c.cellEmptyAria(coordLabel)

                        return (
                          <button
                            key={idx}
                            type="button"
                            role="gridcell"
                            aria-label={ariaLabel}
                            onClick={() => handleCellClick(row, col)}
                            onMouseEnter={() => {
                              if (isLegal) setHoveredCell({ row, col })
                            }}
                            onMouseLeave={() => {
                              setHoveredCell((prev) =>
                                prev && prev.row === row && prev.col === col ? null : prev
                              )
                            }}
                            disabled={!isLegal}
                            className={`relative flex items-center justify-center w-full h-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:z-10 ${
                              isHovered && isLegal
                                ? 'bg-emerald-600'
                                : isLastMove
                                ? 'bg-emerald-700'
                                : 'bg-emerald-700/95 hover:bg-emerald-700'
                            } ${isLegal ? 'cursor-pointer' : 'cursor-default'}`}
                          >
                            {/* Disc */}
                            {cell && (
                              <span
                                className={`relative w-[80%] h-[80%] rounded-full shadow-md transition-all duration-200 ${
                                  cell === 'black'
                                    ? 'bg-gradient-to-br from-neutral-600 via-neutral-900 to-black border border-neutral-700'
                                    : 'bg-gradient-to-br from-white via-neutral-100 to-neutral-300 border border-neutral-300'
                                } ${
                                  isPreviewFlip
                                    ? 'ring-2 ring-amber-300 scale-95'
                                    : isLastFlipped
                                    ? 'ring-2 ring-amber-400/70'
                                    : ''
                                }`}
                              >
                                {isLastMove && (
                                  <span
                                    className={`absolute inset-0 m-auto w-2.5 h-2.5 rounded-full ${
                                      cell === 'black' ? 'bg-amber-400' : 'bg-red-500'
                                    }`}
                                  />
                                )}
                              </span>
                            )}

                            {/* Legal Move Hint */}
                            {!cell && isLegal && (showHints || isHovered) && flips && (
                              <span
                                className={`flex items-center justify-center rounded-full transition-all ${
                                  isHovered
                                    ? `w-[70%] h-[70%] border-2 text-[10px] sm:text-xs font-bold font-mono ${
                                        game.currentPlayer === 'black'
                                          ? 'bg-neutral-900/55 border-neutral-900/80 text-white'
                                          : 'bg-white/65 border-white text-neutral-900'
                                      }`
                                    : 'w-3 h-3 sm:w-3.5 sm:h-3.5 bg-emerald-200/55 border border-emerald-100/70'
                                }`}
                              >
                                {isHovered ? flips.length : null}
                              </span>
                            )}
                          </button>
                        )
                      })
                    )}

                    {/* Four subtle Othello intersection dots */}
                    {STAR_DOTS.map((dot) => (
                      <span
                        key={`${dot.cx}-${dot.cy}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute w-1.5 h-1.5 rounded-full bg-emerald-950/75 -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${(dot.cx / BOARD_SIZE) * 100}%`,
                          top: `${(dot.cy / BOARD_SIZE) * 100}%`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Meta */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-800">
              <span>{c.movesCount(game.moveCount)}</span>
              <span>
                {c.lastMoveLabel}:{' '}
                <strong className="font-mono text-gray-700 dark:text-gray-200">
                  {game.lastMove ? formatCoord(game.lastMove) : c.noneLabel}
                </strong>
              </span>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-4">
            {/* Session Scoreboard */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  {c.scoreTitle}
                </h2>
                <button
                  type="button"
                  onClick={handleResetScores}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{c.scoreResetBtn}</span>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700/70 px-2.5 py-2 text-center">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-neutral-900 border border-neutral-600" />
                    <span>{c.playerBlack}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-white">
                    {scores.black}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700/70 px-2.5 py-2 text-center">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {c.drawLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-white">
                    {scores.draws}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700/70 px-2.5 py-2 text-center">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-white border border-neutral-400" />
                    <span>{c.playerWhite}</span>
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-white">
                    {scores.white}
                  </div>
                </div>
              </div>
            </div>

            {/* Settings Card */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4 shadow-sm flex flex-col gap-4">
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
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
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
                {c.blackFirstHint}
              </p>
            </div>

            {/* Recent Moves */}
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
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-semibold'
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
                        <span className="text-[10px] opacity-75">
                          ({c.flippedBadge(rec.flipped.length)})
                        </span>
                        {rec.opponentPassed && (
                          <span className="ml-0.5 px-1 rounded bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200 text-[10px] font-sans">
                            {c.passTag}
                          </span>
                        )}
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
