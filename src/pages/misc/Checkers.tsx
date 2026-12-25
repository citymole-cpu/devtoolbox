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
  Crown,
  Flame,
  AlertTriangle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_SIZE,
  COLUMN_LABELS,
  QUIET_HALF_MOVE_LIMIT,
  SUPPORTED_PLAYERS,
  applyMove,
  applyScore,
  canUndo,
  chooseAiMove,
  coordToIndex,
  coordsEqual,
  createEmptyScores,
  createInitialState,
  formatCoord,
  getLegalMoves,
  getMoveHistoryRecords,
  hasMandatoryCapture,
  isAiTurn,
  isDarkSquare,
  undoMove,
  type Coord,
  type GameMode,
  type GameState,
  type LegalMove,
  type Player,
  type ScoreBoard,
  type SupportedLocale,
} from '../../lib/checkers'

interface CheckersCopy {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modePvp: string
  modeAi: string
  humanSideLabel: string
  sideBlack: string
  sideRed: string
  blackFirstHint: string
  scoreTitle: string
  scoreResetBtn: string
  drawLabel: string
  playerBlack: string
  playerRed: string
  colorBlack: string
  colorRed: string
  kingShort: string
  kingsCount: (n: number) => string
  youLabel: string
  aiLabel: string
  statusTurn: (label: string, colorName: string) => string
  statusAiThinking: (colorName: string) => string
  statusWin: (label: string, colorName: string, blackCount: number, redCount: number) => string
  statusDrawQuiet: (moves: number) => string
  mandatoryCaptureNotice: (count: number) => string
  multiJumpNotice: (coord: string) => string
  selectPieceHint: string
  hintsOn: string
  hintsOff: string
  undoBtn: string
  restartBtn: string
  playAgainBtn: string
  movesCount: (n: number) => string
  lastMoveLabel: string
  noneLabel: string
  legalMovesBadge: (n: number) => string
  recentMovesTitle: string
  noMovesYet: string
  promotedTag: string
  continuedJumpTag: string
  boardAria: string
  cellAriaEmpty: (coord: string) => string
  cellAriaPiece: (coord: string, colorName: string, isKing: boolean) => string
  cellAriaLegalMove: (coord: string, isCapture: boolean) => string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, CheckersCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '棋局规则判定、强制吃子/连跳与战术 AI 完全在浏览器本地计算，零网络请求，比分与棋步仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    modeLabel: '对战模式',
    modePvp: '双人对弈',
    modeAi: '对阵电脑',
    humanSideLabel: '你的棋子',
    sideBlack: '执黑（先手）',
    sideRed: '执红（后手）',
    blackFirstHint: '黑方先行（底部向上），红方后行（顶部向下）',
    scoreTitle: '本页战绩统计',
    scoreResetBtn: '清零战绩',
    drawLabel: '平局',
    playerBlack: '黑方',
    playerRed: '红方',
    colorBlack: '黑棋',
    colorRed: '红棋',
    kingShort: '王',
    kingsCount: (n) => `${n} 王`,
    youLabel: '你',
    aiLabel: '电脑',
    statusTurn: (label, colorName) => `轮到 ${label}（${colorName}）走子`,
    statusAiThinking: (colorName) => `电脑（${colorName}）思考中…`,
    statusWin: (label, colorName, b, r) =>
      `终局！${label}（${colorName}）获胜！（${b} : ${r}）`,
    statusDrawQuiet: (moves) => `终局！连续 ${moves} 回合无吃子或普通子移动，判定平局！`,
    mandatoryCaptureNotice: (count) => `强制吃子：当前有 ${count} 种吃子着法，必须吃子！`,
    multiJumpNotice: (coord) => `连跳继续：请使用 ${coord} 位置的棋子继续跳吃！`,
    selectPieceHint: '点击一枚高亮棋子查看合法落点',
    hintsOn: '提示：开',
    hintsOff: '提示：关',
    undoBtn: '悔棋',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesCount: (n) => `已走 ${n} 步`,
    lastMoveLabel: '上一步',
    noneLabel: '—',
    legalMovesBadge: (n) => `${n} 步可走`,
    recentMovesTitle: '最近走子记录',
    noMovesYet: '尚未走子，黑方先行',
    promotedTag: '升王',
    continuedJumpTag: '连跳',
    boardAria: '8×8 国际跳棋棋盘',
    cellAriaEmpty: (coord) => `${coord} 空深格`,
    cellAriaPiece: (coord, colorName, isKing) =>
      `${coord} ${colorName}${isKing ? '王棋' : '普通棋'}`,
    cellAriaLegalMove: (coord, isCapture) =>
      `${coord} ${isCapture ? '可吃子落点' : '可移动落点'}`,
    howToTitle: '玩法与规则说明（经典美式国际跳棋）',
    howToItems: [
      '8×8 棋盘仅使用深色方格；黑方（底部 3 行，12 子）先手向上斜走，红方（顶部 3 行，12 子）向下斜走。',
      '普通棋子只能沿斜前方移动 1 格；斜前方紧邻敌方棋子且其后一格为空时，可跳过并吃掉敌子。',
      '强制吃子与连跳：若当前存在可吃子着法，必须执行吃子；跳吃后若该棋子仍可继续跳吃（且未在本次落点刚升王），必须继续连跳。',
      '升王规则：黑棋抵达第 8 行（顶部）、红棋抵达第 1 行（底部）即加冕为王棋（👑），可向四个斜向移动与跳吃；按经典美式规则，升王当步立即结束回合。',
      '胜负判定：吃光对方全部棋子，或令对方无任何合法着法者获胜；若连续 40 回合（80 步）无吃子且无普通子移动则判为平局。',
      '对阵电脑模式内置 Alpha-Beta 搜索 AI，会优先吃子、连跳、升王并评估位置与机动性。',
    ],
  },
  'en-US': {
    privacyBadge: 'Local Only · No Upload · No Persistence',
    privacyNote:
      'All game rules, forced captures, multi-jumps, and tactical AI run entirely in your browser with zero network requests. Scores and move history stay in memory only (no localStorage) and reset on refresh.',
    modeLabel: 'Mode',
    modePvp: '2 Players',
    modeAi: 'vs AI',
    humanSideLabel: 'Your Color',
    sideBlack: 'Black (First)',
    sideRed: 'Red (Second)',
    blackFirstHint: 'Black moves first (upward), Red moves second (downward)',
    scoreTitle: 'Session Scoreboard',
    scoreResetBtn: 'Reset Scores',
    drawLabel: 'Draws',
    playerBlack: 'Black',
    playerRed: 'Red',
    colorBlack: 'Black',
    colorRed: 'Red',
    kingShort: 'K',
    kingsCount: (n) => `${n} K`,
    youLabel: 'You',
    aiLabel: 'AI',
    statusTurn: (label, colorName) => `${label} (${colorName}) to move`,
    statusAiThinking: (colorName) => `AI (${colorName}) is thinking…`,
    statusWin: (label, colorName, b, r) =>
      `Game Over! ${label} (${colorName}) wins! (${b} : ${r})`,
    statusDrawQuiet: (moves) =>
      `Draw! No capture or regular-piece move in ${moves} full moves.`,
    mandatoryCaptureNotice: (count) =>
      `Mandatory capture: ${count} jump move${count > 1 ? 's' : ''} available — you must capture.`,
    multiJumpNotice: (coord) => `Multi-jump! Continue jumping with the piece on ${coord}.`,
    selectPieceHint: 'Select a highlighted piece to view legal destinations',
    hintsOn: 'Hints: On',
    hintsOff: 'Hints: Off',
    undoBtn: 'Undo',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    movesCount: (n) => `${n} step${n === 1 ? '' : 's'}`,
    lastMoveLabel: 'Last move',
    noneLabel: '—',
    legalMovesBadge: (n) => `${n} legal`,
    recentMovesTitle: 'Recent Moves',
    noMovesYet: 'No moves yet — Black starts',
    promotedTag: 'Kinged',
    continuedJumpTag: 'Chain',
    boardAria: '8×8 Checkers board',
    cellAriaEmpty: (coord) => `${coord} empty dark square`,
    cellAriaPiece: (coord, colorName, isKing) =>
      `${coord} ${colorName} ${isKing ? 'king' : 'piece'}`,
    cellAriaLegalMove: (coord, isCapture) =>
      `${coord} ${isCapture ? 'capture destination' : 'legal move destination'}`,
    howToTitle: 'Rules & How to Play (American Checkers)',
    howToItems: [
      'Played only on dark squares of an 8×8 board. Black (bottom 3 rows, 12 pieces) moves first upward; Red (top 3 rows, 12 pieces) moves downward.',
      'Regular pieces move 1 square diagonally forward. To capture, jump diagonally forward over an adjacent opponent piece into the empty square beyond.',
      'Forced capture & multi-jump: if any capture is available, you must take it. If the same piece can capture again after jumping (and was not just crowned), you must continue the chain jump.',
      'Crowning (King): reaching the far row crowns a piece as a King (👑) able to move and jump diagonally in all 4 directions. Per standard American Checkers rules, crowning ends the turn immediately.',
      'Win & draw: capture all opponent pieces or leave them with no legal moves to win. A draw is declared after 40 quiet full moves (80 steps) with no capture or regular-piece move.',
      'The AI opponent uses Alpha-Beta search prioritizing captures, multi-jumps, crowning, piece advancement, and mobility.',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・送信なし・保存なし',
    privacyNote:
      'ルール判定、強制取り・連続ジャンプ、AI 思考はすべてブラウザ内で完結し、通信は一切行いません。スコアと棋譜はページ内メモリのみに保持され（localStorage 未使用）、再読み込みで初期化されます。',
    modeLabel: '対戦モード',
    modePvp: '2 人対戦',
    modeAi: 'CPU 対戦',
    humanSideLabel: 'あなたの手番',
    sideBlack: '黒（先手）',
    sideRed: '赤（後手）',
    blackFirstHint: '黒が先手（下から上へ）、赤が後手（上から下へ）',
    scoreTitle: 'このページの戦績',
    scoreResetBtn: '戦績リセット',
    drawLabel: '引分',
    playerBlack: '黒',
    playerRed: '赤',
    colorBlack: '黒コマ',
    colorRed: '赤コマ',
    kingShort: '王',
    kingsCount: (n) => `王 ${n}`,
    youLabel: 'あなた',
    aiLabel: 'CPU',
    statusTurn: (label, colorName) => `${label}（${colorName}）の手番`,
    statusAiThinking: (colorName) => `CPU（${colorName}）が思考中…`,
    statusWin: (label, colorName, b, r) =>
      `終局！${label}（${colorName}）の勝利！（${b} : ${r}）`,
    statusDrawQuiet: (moves) => `引分！${moves} 手連続で取り・通常コマ移動がありません。`,
    mandatoryCaptureNotice: (count) => `強制取り：${count} 通りの取り手があります。必ず取ってください。`,
    multiJumpNotice: (coord) => `連続ジャンプ：${coord} のコマで続けて飛び越えてください！`,
    selectPieceHint: '強調されたコマをクリックして移動先を確認',
    hintsOn: 'ヒント：ON',
    hintsOff: 'ヒント：OFF',
    undoBtn: '待った',
    restartBtn: 'やり直し',
    playAgainBtn: 'もう一局',
    movesCount: (n) => `${n} 手`,
    lastMoveLabel: '直前の手',
    noneLabel: '—',
    legalMovesBadge: (n) => `合法手 ${n}`,
    recentMovesTitle: '直近の着手履歴',
    noMovesYet: 'まだ手がありません（黒先手）',
    promotedTag: '昇格',
    continuedJumpTag: '連続',
    boardAria: '8×8 チェッカー盤',
    cellAriaEmpty: (coord) => `${coord} 空の黒マス`,
    cellAriaPiece: (coord, colorName, isKing) =>
      `${coord} ${colorName}${isKing ? '（キング）' : ''}`,
    cellAriaLegalMove: (coord, isCapture) =>
      `${coord} ${isCapture ? '取り移動先' : '移動可能マス'}`,
    howToTitle: 'ルールと遊び方（アメリカン・チェッカー）',
    howToItems: [
      '8×8 盤の濃いマスだけを使います。黒（下 3 段・12 コマ）が先手で上方向、赤（上 3 段・12 コマ）が後手で下方向へ斜めに進みます。',
      '通常コマは斜め前 1 マスに移動でき、相手のコマを斜めに飛び越えて後ろの空きマスに着地すると取ることができます。',
      '強制取り・連続ジャンプ：取れる手がある場合は必ず取らなければなりません。ジャンプ後に同じコマでさらに取れる場合（ただし昇格直後を除く）、連続ジャンプを続けます。',
      'キング昇格：敵陣の最奥段に達するとキング（👑）となり、前後左右 4 方向に斜め移動・ジャンプできます。標準ルールに従い、昇格した時点で手番は終了します。',
      '勝敗判定：相手のコマをすべて取るか、相手に合法手がなくなれば勝利。40 往復（80 ステップ）連続で取り・通常コマの移動がない場合は引き分けです。',
      'CPU は Alpha-Beta 探索で取り・連続ジャンプ・キング昇格・位置評価を考慮して着手します。',
    ],
  },
}

export default function Checkers() {
  const { language } = useI18n()
  const safeLocale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const c = COPY[safeLocale]

  const [game, setGame] = useState<GameState>(() =>
    createInitialState({ mode: 'ai', humanPlayer: 'black' })
  )
  const [scores, setScores] = useState<ScoreBoard>(() => createEmptyScores())
  const [selected, setSelected] = useState<Coord | null>(null)
  const [showHints, setShowHints] = useState(true)

  const legalMoves = useMemo(() => getLegalMoves(game), [game])
  const mandatoryCapture = useMemo(() => hasMandatoryCapture(game), [game])
  const aiActive = isAiTurn(game)

  // Keep selection synced automatically when a multi-jump forces a specific piece.
  useEffect(() => {
    if (game.status !== 'playing' || aiActive) {
      setSelected(null)
      return
    }
    if (game.mustContinueFrom) {
      setSelected(game.mustContinueFrom)
      return
    }
    if (selected) {
      const stillMovable = legalMoves.some((m) => coordsEqual(m.from, selected))
      if (!stillMovable) setSelected(null)
    }
  }, [game.status, game.mustContinueFrom, game.currentPlayer, aiActive, legalMoves, selected])

  const recordOutcome = useCallback((prev: GameState, next: GameState) => {
    if (prev.status === 'playing' && next.status !== 'playing') {
      setScores((s) => applyScore(s, next.winner, next.status))
    }
  }, [])

  // Execute AI move with a short delay for natural pacing.
  useEffect(() => {
    if (!aiActive) return
    const timer = window.setTimeout(() => {
      const move = chooseAiMove(game, Math.random, 4)
      if (!move) return
      const res = applyMove(game, move.from, move.to)
      if (res.valid) {
        recordOutcome(game, res.state)
        setGame(res.state)
      }
    }, 360)
    return () => window.clearTimeout(timer)
  }, [aiActive, game, recordOutcome])

  const movableFromSet = useMemo(() => {
    const set = new Set<number>()
    if (aiActive || game.status !== 'playing') return set
    for (const m of legalMoves) {
      set.add(coordToIndex(m.from.row, m.from.col))
    }
    return set
  }, [legalMoves, aiActive, game.status])

  const selectedMovesMap = useMemo(() => {
    const map = new Map<number, LegalMove>()
    if (!selected || aiActive || game.status !== 'playing') return map
    for (const m of legalMoves) {
      if (coordsEqual(m.from, selected)) {
        map.set(coordToIndex(m.to.row, m.to.col), m)
      }
    }
    return map
  }, [selected, legalMoves, aiActive, game.status])

  const handleSquareClick = useCallback(
    (row: number, col: number) => {
      if (aiActive || game.status !== 'playing') return
      if (!isDarkSquare(row, col)) return

      const idx = coordToIndex(row, col)
      const destMove = selectedMovesMap.get(idx)
      if (selected && destMove) {
        const res = applyMove(game, selected, { row, col })
        if (res.valid) {
          recordOutcome(game, res.state)
          setGame(res.state)
          setSelected(res.state.mustContinueFrom)
        }
        return
      }

      if (movableFromSet.has(idx)) {
        if (selected && coordsEqual(selected, { row, col }) && !game.mustContinueFrom) {
          setSelected(null)
        } else {
          setSelected({ row, col })
        }
        return
      }

      if (!game.mustContinueFrom) {
        setSelected(null)
      }
    },
    [aiActive, game, selected, selectedMovesMap, movableFromSet, recordOutcome]
  )

  const handleRestart = useCallback(() => {
    setSelected(null)
    setGame(createInitialState({ mode: game.mode, humanPlayer: game.humanPlayer }))
  }, [game.mode, game.humanPlayer])

  const handleModeChange = useCallback(
    (mode: GameMode) => {
      if (mode === game.mode) return
      setSelected(null)
      setGame(createInitialState({ mode, humanPlayer: game.humanPlayer }))
    },
    [game.mode, game.humanPlayer]
  )

  const handleHumanSideChange = useCallback(
    (humanPlayer: Player) => {
      if (humanPlayer === game.humanPlayer) return
      setSelected(null)
      setGame(createInitialState({ mode: game.mode, humanPlayer }))
    },
    [game.mode, game.humanPlayer]
  )

  const handleUndo = useCallback(() => {
    const res = undoMove(game)
    if (res.valid) {
      setGame(res.state)
      setSelected(res.state.mustContinueFrom)
    }
  }, [game])

  const getParticipantLabel = (player: Player, mode: GameMode, humanPlayer: Player): string => {
    if (mode === 'pvp') return player === 'black' ? c.playerBlack : c.playerRed
    return player === humanPlayer ? c.youLabel : c.aiLabel
  }

  const getColorName = (player: Player): string =>
    player === 'black' ? c.colorBlack : c.colorRed

  const activeLabel = getParticipantLabel(game.currentPlayer, game.mode, game.humanPlayer)
  const activeColorName = getColorName(game.currentPlayer)
  const winnerLabel = game.winner
    ? getParticipantLabel(game.winner, game.mode, game.humanPlayer)
    : ''
  const winnerColorName = game.winner ? getColorName(game.winner) : ''

  const totalPieces = game.counts.blackTotal + game.counts.redTotal
  const blackPct = totalPieces > 0 ? Math.round((game.counts.blackTotal / totalPieces) * 100) : 50
  const redPct = 100 - blackPct

  const recentMoves = useMemo(() => {
    return getMoveHistoryRecords(game).slice(-12).reverse()
  }, [game])

  const lastMoveText = game.lastMove
    ? `${formatCoord(game.lastMove.from)}${game.lastMove.capture ? '×' : '→'}${formatCoord(game.lastMove.to)}`
    : c.noneLabel

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" />
            {c.privacyBadge}
          </span>
          <span className="text-xs text-emerald-800/90 dark:text-emerald-200/85 leading-relaxed">
            {c.privacyNote}
          </span>
        </div>

        {/* Settings & Scoreboard Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {c.modeLabel}
                </span>
                <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 border border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => handleModeChange('ai')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      game.mode === 'ai'
                        ? 'bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    {c.modeAi}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange('pvp')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      game.mode === 'pvp'
                        ? 'bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {c.modePvp}
                  </button>
                </div>
              </div>

              {game.mode === 'ai' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {c.humanSideLabel}
                  </span>
                  <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 border border-gray-200 dark:border-gray-700">
                    {SUPPORTED_PLAYERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleHumanSideChange(p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          game.humanPlayer === p
                            ? 'bg-white dark:bg-gray-700 text-brand-600 dark:text-brand-300 shadow-sm'
                            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-full border ${
                            p === 'black'
                              ? 'bg-neutral-900 border-neutral-600'
                              : 'bg-red-600 border-red-400'
                          }`}
                        />
                        {p === 'black' ? c.sideBlack : c.sideRed}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{c.blackFirstHint}</p>
          </div>

          {/* Session Scoreboard */}
          <div className="card p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {c.scoreTitle}
              </span>
              <button
                type="button"
                onClick={() => setScores(createEmptyScores())}
                className="inline-flex items-center gap-1 text-[11px] text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                {c.scoreResetBtn}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.playerBlack}</div>
                <div className="text-lg font-mono font-bold tabular-nums text-gray-900 dark:text-white">
                  {scores.black}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.drawLabel}</div>
                <div className="text-lg font-mono font-bold tabular-nums text-gray-900 dark:text-white">
                  {scores.draws}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{c.playerRed}</div>
                <div className="text-lg font-mono font-bold tabular-nums text-gray-900 dark:text-white">
                  {scores.red}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Game Area */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-start">
          <div className="card p-4 sm:p-5 space-y-4">
            {/* Status & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {game.status === 'won' && game.winner ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-sm font-semibold">
                    <Trophy className="w-4 h-4 shrink-0" />
                    <span>
                      {c.statusWin(
                        winnerLabel,
                        winnerColorName,
                        game.counts.blackTotal,
                        game.counts.redTotal
                      )}
                    </span>
                  </span>
                ) : game.status === 'draw' ? (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-700 text-sky-800 dark:text-sky-200 text-sm font-semibold">
                    <Handshake className="w-4 h-4 shrink-0" />
                    <span>{c.statusDrawQuiet(Math.floor(QUIET_HALF_MOVE_LIMIT / 2))}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100 text-sm font-medium">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                        game.currentPlayer === 'black'
                          ? 'bg-neutral-900 border-neutral-500'
                          : 'bg-red-600 border-red-400'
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

            {/* Mandatory Capture / Multi-Jump Notice */}
            {game.status === 'playing' && !aiActive && game.mustContinueFrom && (
              <div
                role="status"
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-200 text-xs sm:text-sm font-medium"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>{c.multiJumpNotice(formatCoord(game.mustContinueFrom))}</span>
              </div>
            )}
            {game.status === 'playing' &&
              !aiActive &&
              !game.mustContinueFrom &&
              mandatoryCapture && (
                <div
                  role="status"
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200 text-xs sm:text-sm"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{c.mandatoryCaptureNotice(legalMoves.length)}</span>
                </div>
              )}

            {/* Live Piece Counts Bar */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm font-medium gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-neutral-700 to-neutral-950 border border-neutral-500 shadow-sm shrink-0" />
                  <span className="text-gray-800 dark:text-gray-100">
                    {getParticipantLabel('black', game.mode, game.humanPlayer)} ({c.playerBlack})
                  </span>
                  <span className="font-mono font-bold text-base tabular-nums text-gray-900 dark:text-white">
                    {game.counts.blackTotal}
                  </span>
                  {game.counts.blackKings > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[11px] font-medium">
                      <Crown className="w-3 h-3" />
                      {c.kingsCount(game.counts.blackKings)}
                    </span>
                  )}
                  {game.status === 'playing' && game.currentPlayer === 'black' && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      {c.legalMovesBadge(legalMoves.length)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {game.status === 'playing' && game.currentPlayer === 'red' && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      {c.legalMovesBadge(legalMoves.length)}
                    </span>
                  )}
                  {game.counts.redKings > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[11px] font-medium">
                      <Crown className="w-3 h-3" />
                      {c.kingsCount(game.counts.redKings)}
                    </span>
                  )}
                  <span className="font-mono font-bold text-base tabular-nums text-gray-900 dark:text-white">
                    {game.counts.redTotal}
                  </span>
                  <span className="text-gray-800 dark:text-gray-100">
                    {getParticipantLabel('red', game.mode, game.humanPlayer)} ({c.playerRed})
                  </span>
                  <span className="w-4 h-4 rounded-full bg-gradient-to-br from-red-500 to-red-800 border border-red-400 shadow-sm shrink-0" />
                </div>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden flex bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600">
                <div
                  className="bg-neutral-900 transition-all duration-300"
                  style={{ width: `${blackPct}%` }}
                />
                <div
                  className="bg-red-600 transition-all duration-300"
                  style={{ width: `${redPct}%` }}
                />
              </div>
            </div>

            {/* 8x8 Checkers Board */}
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
                      {BOARD_SIZE - r}
                    </div>
                  ))}
                </div>

                {/* Wood-Framed Board */}
                <div
                  role="grid"
                  aria-label={c.boardAria}
                  className="relative aspect-square rounded-xl p-1.5 sm:p-2 bg-amber-950 shadow-lg border-2 border-amber-900"
                >
                  <div className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-md overflow-hidden">
                    {Array.from({ length: BOARD_SIZE }, (_, row) =>
                      Array.from({ length: BOARD_SIZE }, (_, col) => {
                        const dark = isDarkSquare(row, col)
                        const idx = coordToIndex(row, col)
                        const piece = game.board[idx]
                        const coord: Coord = { row, col }
                        const coordLabel = formatCoord(coord)

                        const isSelected = coordsEqual(selected, coord)
                        const isMovable = movableFromSet.has(idx)
                        const destMove = selectedMovesMap.get(idx)
                        const isLastFrom = coordsEqual(game.lastMove?.from, coord)
                        const isLastTo = coordsEqual(game.lastMove?.to, coord)
                        const isLastCaptured = coordsEqual(game.lastCaptured, coord)
                        const isClickable =
                          dark && !aiActive && game.status === 'playing' && (isMovable || !!destMove)

                        let squareAria = coordLabel
                        if (destMove) {
                          squareAria = c.cellAriaLegalMove(coordLabel, !!destMove.capture)
                        } else if (piece) {
                          squareAria = c.cellAriaPiece(
                            coordLabel,
                            getColorName(piece.player),
                            piece.king
                          )
                        } else if (dark) {
                          squareAria = c.cellAriaEmpty(coordLabel)
                        }

                        const baseBg = dark
                          ? 'bg-amber-800 dark:bg-amber-900/95'
                          : 'bg-amber-100 dark:bg-amber-200/85'

                        return (
                          <button
                            key={idx}
                            type="button"
                            role="gridcell"
                            disabled={!dark}
                            aria-label={squareAria}
                            onClick={() => handleSquareClick(row, col)}
                            className={`relative w-full h-full flex items-center justify-center transition-colors ${baseBg} ${
                              isClickable ? 'cursor-pointer' : 'cursor-default'
                            } ${
                              isSelected
                                ? 'ring-inset ring-4 ring-sky-400 bg-amber-700'
                                : destMove && showHints
                                  ? destMove.capture
                                    ? 'ring-inset ring-2 ring-rose-300/90'
                                    : 'ring-inset ring-2 ring-emerald-300/80'
                                  : isLastTo
                                    ? 'ring-inset ring-2 ring-amber-300/90'
                                    : ''
                            }`}
                          >
                            {/* Origin marker of last move */}
                            {isLastFrom && !piece && !destMove && (
                              <span className="w-2.5 h-2.5 rounded-full border-2 border-amber-300/70" />
                            )}

                            {/* Subtle mark where a piece was just captured */}
                            {isLastCaptured && !piece && !destMove && (
                              <span
                                aria-hidden="true"
                                className="absolute text-rose-300/70 font-bold text-xs pointer-events-none"
                              >
                                ×
                              </span>
                            )}

                            {/* Legal destination hint dot/ring */}
                            {destMove && showHints && (
                              <span
                                className={`rounded-full transition-transform ${
                                  destMove.capture
                                    ? 'w-2/5 h-2/5 bg-rose-400/85 ring-2 ring-white/80 animate-pulse'
                                    : 'w-1/3 h-1/3 bg-emerald-400/85 ring-2 ring-white/70'
                                }`}
                              />
                            )}

                            {/* Checker piece */}
                            {piece && (
                              <span
                                className={`relative w-[78%] h-[78%] rounded-full flex items-center justify-center transition-transform duration-150 shadow-[0_4px_6px_rgba(0,0,0,0.45),inset_0_2px_3px_rgba(255,255,255,0.28)] ${
                                  piece.player === 'black'
                                    ? 'bg-gradient-to-br from-neutral-600 via-neutral-800 to-neutral-950 border-2 border-neutral-500/80'
                                    : 'bg-gradient-to-br from-red-400 via-red-600 to-red-900 border-2 border-red-300/80'
                                } ${
                                  isSelected
                                    ? 'scale-110 ring-2 ring-sky-300'
                                    : showHints && isMovable && !aiActive && game.status === 'playing'
                                      ? mandatoryCapture
                                        ? 'ring-2 ring-rose-300 hover:scale-105'
                                        : 'ring-2 ring-emerald-300/80 hover:scale-105'
                                      : ''
                                }`}
                              >
                                {/* Inner ridge */}
                                <span
                                  className={`w-[70%] h-[70%] rounded-full border flex items-center justify-center ${
                                    piece.player === 'black'
                                      ? 'border-neutral-500/45'
                                      : 'border-red-300/45'
                                  }`}
                                >
                                  {piece.king && (
                                    <Crown
                                      className="w-[68%] h-[68%] text-amber-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]"
                                      aria-hidden="true"
                                    />
                                  )}
                                </span>
                              </span>
                            )}
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400 pt-1">
              <span>{c.selectPieceHint}</span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span>{c.movesCount(game.moveCount)}</span>
                <span>
                  {c.lastMoveLabel}: <strong className="text-gray-700 dark:text-gray-200">{lastMoveText}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Move History & Rules */}
          <div className="space-y-4">
            <div className="card p-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                {c.recentMovesTitle}
              </h3>
              {recentMoves.length === 0 ? (
                <p className="text-xs text-gray-400 dark:text-gray-500">{c.noMovesYet}</p>
              ) : (
                <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {recentMoves.map((rec, i) => {
                    const stepNumber = game.moveCount - i
                    return (
                      <li
                        key={`${stepNumber}-${rec.from.row}-${rec.to.row}`}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700/70 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] text-gray-400 w-5 text-right tabular-nums">
                            {stepNumber}.
                          </span>
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              rec.player === 'black'
                                ? 'bg-neutral-900 border border-neutral-500'
                                : 'bg-red-600 border border-red-400'
                            }`}
                          />
                          <span className="font-mono font-medium text-gray-800 dark:text-gray-100 truncate">
                            {formatCoord(rec.from)}
                            {rec.capture ? '×' : '→'}
                            {formatCoord(rec.to)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {rec.promotes && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 text-[10px] font-medium">
                              {c.promotedTag}
                            </span>
                          )}
                          {rec.continuedJump && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-200 text-[10px] font-medium">
                              {c.continuedJumpTag}
                            </span>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className="card p-4 space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
                <Info className="w-3.5 h-3.5 text-brand-500" />
                {c.howToTitle}
              </h3>
              <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed list-disc pl-4">
                {c.howToItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
