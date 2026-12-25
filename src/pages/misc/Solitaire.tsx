import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  RotateCcw,
  Undo2,
  Lightbulb,
  Sparkles,
  Trophy,
  ShieldCheck,
  Clock,
  Footprints,
  RefreshCw,
  Layers,
  Info,
  ArrowUpRight,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  FOUNDATION_COUNT,
  TABLEAU_COUNT,
  autoMoveToFoundation,
  canAutoComplete,
  canExecuteMove,
  canUndo,
  createInitialState,
  drawFromStock,
  findFoundationTargetForSource,
  findHint,
  formatCard,
  formatDuration,
  formatRank,
  getProgressCount,
  getSuitColor,
  getSuitSymbol,
  isSameSource,
  isValidTableauRun,
  moveCard,
  stepAutoComplete,
  undoMove,
  type Card,
  type DrawMode,
  type GameState,
  type HintMove,
  type SourceRef,
  type TargetRef,
} from '../../lib/solitaire'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface SessionStats {
  wins: number
  bestMoves: number | null
  bestSeconds: number | null
}

interface SolitaireCopy {
  privacyBadge: string
  privacyNote: string
  drawModeLabel: string
  draw1Label: string
  draw3Label: string
  undoBtn: string
  hintBtn: string
  autoCompleteBtn: string
  sendToFoundationBtn: string
  newGameBtn: string
  playAgainBtn: string
  movesLabel: string
  timeLabel: string
  progressLabel: string
  recyclesLabel: string
  sessionTitle: string
  sessionResetBtn: string
  winsLabel: string
  bestMovesLabel: string
  bestTimeLabel: string
  noneLabel: string
  stockLabel: string
  wasteLabel: string
  foundationLabel: string
  emptyLabel: string
  winTitle: string
  winSummary: (moves: number, time: string, recycles: number) => string
  statusReady: string
  statusSelected: (cardText: string) => string
  statusHintDraw: string
  statusHintMove: (cardText: string, dest: string) => string
  statusNoHint: string
  destFoundation: (index: number) => string
  destColumn: (index: number) => string
  rulesTitle: string
  rulesItems: string[]
  shortcutsHint: string
  cardFaceDown: string
}

const COPY: Record<SupportedLocale, SolitaireCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote: '全部洗牌、规则判定与本页战绩均仅在当前浏览器内存中运行，不发出网络请求，也不写入 localStorage。',
    drawModeLabel: '抽牌',
    draw1Label: '翻 1 张',
    draw3Label: '翻 3 张',
    undoBtn: '撤销',
    hintBtn: '提示',
    autoCompleteBtn: '自动收牌',
    sendToFoundationBtn: '上基础堆',
    newGameBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesLabel: '步数',
    timeLabel: '用时',
    progressLabel: '基础堆',
    recyclesLabel: '回收',
    sessionTitle: '本页战绩（仅内存）',
    sessionResetBtn: '清零',
    winsLabel: '胜局',
    bestMovesLabel: '最少步数',
    bestTimeLabel: '最快用时',
    noneLabel: '—',
    stockLabel: '抽牌堆',
    wasteLabel: '废牌堆',
    foundationLabel: '基础堆',
    emptyLabel: '空',
    winTitle: '恭喜通关！',
    winSummary: (moves, time, recycles) => `共使用 ${moves} 步、用时 ${time}（抽牌堆回收 ${recycles} 次）完成全部四组接龙。`,
    statusReady: '点击选中明牌，再点击目标列或基础堆移动；双击可自动尝试上基础堆。',
    statusSelected: cardText => `已选中 ${cardText}，请点击高亮目标位置移动，或再次点击取消选择。`,
    statusHintDraw: '提示：当前没有更优的桌面移动，可以点击抽牌堆翻牌或回收。',
    statusHintMove: (cardText, dest) => `提示：可将 ${cardText} 移动到 ${dest}。`,
    statusNoHint: '提示：暂无可用提示，请尝试撤销或重新开始。',
    destFoundation: i => `基础堆 ${i + 1}`,
    destColumn: i => `第 ${i + 1} 列`,
    rulesTitle: '游戏规则与操作提示',
    rulesItems: [
      '基础堆（右上 4 堆）：每堆同花色从 A → 2 → … → K 递增集齐，全部 52 张归位即胜利。',
      '桌面 7 列：牌面须红黑交替、点数递减叠放（例如红 7 放在黑 8 上）；空列只能放置 K 或以 K 开头的合法牌列。',
      '抽牌堆（左上）：点击按“翻 1 张”或“翻 3 张”模式翻到废牌堆；抽空后可再次点击回收重抽。',
      '便捷操作：单击选牌再点目标移动；双击废牌或列顶单牌（或点“上基础堆”按钮）自动归入基础堆；所有牌翻开且抽牌/废牌为空时可用“自动收牌”。',
    ],
    shortcutsHint: '快捷键：D/空格 抽牌 · H 提示 · Z 撤销 · R 重开 · Esc 取消选择',
    cardFaceDown: '暗牌',
  },
  'en-US': {
    privacyBadge: 'Client-only · No uploads · No persistence',
    privacyNote: 'All shuffling, rule checks, and session stats stay strictly in browser memory — zero network requests and zero localStorage.',
    drawModeLabel: 'Draw',
    draw1Label: 'Draw 1',
    draw3Label: 'Draw 3',
    undoBtn: 'Undo',
    hintBtn: 'Hint',
    autoCompleteBtn: 'Auto Complete',
    sendToFoundationBtn: 'To Foundation',
    newGameBtn: 'New Game',
    playAgainBtn: 'Play Again',
    movesLabel: 'Moves',
    timeLabel: 'Time',
    progressLabel: 'Foundations',
    recyclesLabel: 'Recycles',
    sessionTitle: 'Session Stats (in memory)',
    sessionResetBtn: 'Reset',
    winsLabel: 'Wins',
    bestMovesLabel: 'Best Moves',
    bestTimeLabel: 'Best Time',
    noneLabel: '—',
    stockLabel: 'Stock',
    wasteLabel: 'Waste',
    foundationLabel: 'Foundation',
    emptyLabel: 'Empty',
    winTitle: 'You Won!',
    winSummary: (moves, time, recycles) => `Cleared all 52 cards in ${moves} moves and ${time} (${recycles} stock recycles).`,
    statusReady: 'Click a face-up card to select it, then click a highlighted pile to move. Double-click to send to a foundation.',
    statusSelected: cardText => `Selected ${cardText}. Click a highlighted target pile to move, or click again to cancel.`,
    statusHintDraw: 'Hint: Click the stock pile to draw new cards or recycle the waste pile.',
    statusHintMove: (cardText, dest) => `Hint: Move ${cardText} to ${dest}.`,
    statusNoHint: 'Hint: No moves available. Try undoing or starting a new game.',
    destFoundation: i => `Foundation ${i + 1}`,
    destColumn: i => `Column ${i + 1}`,
    rulesTitle: 'Rules & Controls',
    rulesItems: [
      'Foundations (top right): Build 4 piles by suit in ascending order from A → 2 → … → K to win.',
      'Tableau (7 columns): Stack face-up cards in alternating colors and descending rank (e.g., red 7 on black 8). Only a King (or run starting with a King) can fill an empty column.',
      'Stock (top left): Click to draw 1 or 3 cards into the waste pile. When empty, click again to recycle the waste pile back into the stock.',
      'Quick actions: Click to select and move, double-click (or use "To Foundation") to send a single card straight up, and use "Auto Complete" once every card is revealed and the stock/waste are empty.',
    ],
    shortcutsHint: 'Shortcuts: D / Space Draw · H Hint · Z Undo · R New Game · Esc Clear selection',
    cardFaceDown: 'Face-down card',
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 送信なし · 保存なし',
    privacyNote: 'シャッフル・ルール判定・戦績はすべてブラウザ内のメモリのみで動作します。通信や localStorage への保存は行いません。',
    drawModeLabel: 'めくり枚数',
    draw1Label: '1枚めくり',
    draw3Label: '3枚めくり',
    undoBtn: '元に戻す',
    hintBtn: 'ヒント',
    autoCompleteBtn: '自動回収',
    sendToFoundationBtn: '組札へ',
    newGameBtn: '新しいゲーム',
    playAgainBtn: 'もう一度遊ぶ',
    movesLabel: '手数',
    timeLabel: 'タイム',
    progressLabel: '組札',
    recyclesLabel: '山札一周',
    sessionTitle: 'このページの戦績（メモリのみ）',
    sessionResetBtn: 'リセット',
    winsLabel: '勝利',
    bestMovesLabel: '最小手数',
    bestTimeLabel: '最速タイム',
    noneLabel: '—',
    stockLabel: '山札',
    wasteLabel: '捨て札',
    foundationLabel: '組札',
    emptyLabel: '空',
    winTitle: 'クリアおめでとう！',
    winSummary: (moves, time, recycles) => `${moves} 手・タイム ${time}（山札リサイクル ${recycles} 回）で全 52 枚を完成させました。`,
    statusReady: '表向きのカードをクリックして選択し、移動先をクリック。ダブルクリックで組札へ自動移動します。',
    statusSelected: cardText => `${cardText} を選択中。ハイライトされた移動先をクリックするか、再クリックで解除します。`,
    statusHintDraw: 'ヒント：山札をクリックしてカードをめくるか、捨て札を戻してください。',
    statusHintMove: (cardText, dest) => `ヒント：${cardText} を ${dest} に移動できます。`,
    statusNoHint: 'ヒント：有効な手が見つかりません。元に戻すか新しいゲームをお試しください。',
    destFoundation: i => `組札 ${i + 1}`,
    destColumn: i => `列 ${i + 1}`,
    rulesTitle: 'ルールと操作方法',
    rulesItems: [
      '組札（右上 4 つ）：同じマークごとに A → 2 → … → K の昇順で 52 枚すべて並べるとクリアです。',
      '場札（7 列）：赤と黒を交互に、数字が 1 つ小さくなる順に重ねます。空列には K（または K から始まる列）のみ置けます。',
      '山札（左上）：クリックして 1 枚または 3 枚めくり、空になったら再クリックで捨て札を山札に戻します。',
      '便利操作：クリックで選択→移動、ダブルクリック（または「組札へ」ボタン）で組札へ即移動。すべて表向きで山札・捨て札が空になると「自動回収」が使えます。',
    ],
    shortcutsHint: 'ショートカット：D / Space めくる · H ヒント · Z 元に戻す · R やり直し · Esc 選択解除',
    cardFaceDown: '裏向きのカード',
  },
}

const FOUNDATION_PLACEHOLDER_SUITS = ['♠', '♥', '♦', '♣'] as const

function getCardLabel(card: Card, copy: SolitaireCopy): string {
  return card.faceUp ? formatCard(card) : copy.cardFaceDown
}

function getSourceTopCard(state: GameState, source: SourceRef): Card | null {
  if (source.zone === 'waste') {
    return state.waste[state.waste.length - 1] ?? null
  }
  if (source.zone === 'foundation') {
    const pile = state.foundations[source.index]
    return pile?.[pile.length - 1] ?? null
  }
  const col = state.tableau[source.index]
  return col?.[source.cardIndex] ?? null
}

function CardFace({
  card,
  selected,
  hinted,
  compact,
  onClick,
  onDoubleClick,
  ariaLabel,
  className = '',
  style,
}: {
  card: Card
  selected?: boolean
  hinted?: boolean
  compact?: boolean
  onClick?: (e: React.MouseEvent) => void
  onDoubleClick?: (e: React.MouseEvent) => void
  ariaLabel: string
  className?: string
  style?: React.CSSProperties
}) {
  if (!card.faceUp) {
    return (
      <div
        aria-label={ariaLabel}
        style={style}
        className={`rounded-md sm:rounded-lg border border-indigo-200/70 dark:border-indigo-300/40 shadow-sm select-none overflow-hidden bg-gradient-to-br from-indigo-600 via-blue-700 to-indigo-800 ${className}`}
      >
        <div className="w-full h-full p-1">
          <div
            className="w-full h-full rounded-[4px] border border-white/25 opacity-90"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, transparent 2px, transparent 7px)',
            }}
          />
        </div>
      </div>
    )
  }

  const isRed = getSuitColor(card.suit) === 'red'
  const rankText = formatRank(card.rank)
  const suitSymbol = getSuitSymbol(card.suit)
  const colorClass = isRed ? 'text-rose-600' : 'text-slate-900'
  const ringClass = selected
    ? 'ring-2 ring-amber-400 shadow-lg -translate-y-0.5 z-30'
    : hinted
      ? 'ring-2 ring-cyan-300 shadow-md'
      : 'shadow-sm hover:shadow-md'

  return (
    <button
      type="button"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      aria-label={ariaLabel}
      aria-pressed={selected}
      style={style}
      className={`text-left rounded-md sm:rounded-lg border border-slate-300/90 bg-white select-none transition-all duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${colorClass} ${ringClass} ${className}`}
    >
      {/* Top corner header — always visible even in stacked tableau runs */}
      <div className={`flex items-center justify-between px-1 sm:px-1.5 pt-0.5 leading-none font-bold ${compact ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'}`}>
        <span className="tracking-tight">{rankText}</span>
        <span className="text-[11px] sm:text-xs">{suitSymbol}</span>
      </div>

      {/* Center pip */}
      <div className="flex items-center justify-center flex-1 pointer-events-none h-[58%]">
        <span className={card.rank >= 11 ? 'text-lg sm:text-2xl font-serif font-bold opacity-90' : 'text-xl sm:text-3xl leading-none opacity-90'}>
          {card.rank >= 11 ? `${rankText}${suitSymbol}` : suitSymbol}
        </span>
      </div>

      {/* Bottom rotated corner */}
      <div className="hidden sm:flex items-center justify-between px-1.5 pb-0.5 leading-none font-bold text-[10px] rotate-180 opacity-75">
        <span>{rankText}</span>
        <span>{suitSymbol}</span>
      </div>
    </button>
  )
}

export default function Solitaire() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [state, setState] = useState<GameState>(() => createInitialState({ drawMode: 1 }))
  const [selected, setSelected] = useState<SourceRef | null>(null)
  const [hint, setHint] = useState<HintMove | null>(null)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [autoCompleting, setAutoCompleting] = useState(false)
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    wins: 0,
    bestMoves: null,
    bestSeconds: null,
  })
  const recordedWinRef = useRef(false)

  // Timer ticks while playing and started
  useEffect(() => {
    if (state.status !== 'playing' || !state.started) return
    const id = window.setInterval(() => {
      setElapsedSec(prev => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [state.status, state.started])

  // Record in-memory session stats once per win
  useEffect(() => {
    if (state.status !== 'won') {
      recordedWinRef.current = false
      return
    }
    setAutoCompleting(false)
    setSelected(null)
    setHint(null)
    if (!recordedWinRef.current) {
      recordedWinRef.current = true
      setSessionStats(prev => ({
        wins: prev.wins + 1,
        bestMoves: prev.bestMoves === null ? state.moves : Math.min(prev.bestMoves, state.moves),
        bestSeconds: prev.bestSeconds === null ? elapsedSec : Math.min(prev.bestSeconds, elapsedSec),
      }))
    }
  }, [state.status, state.moves, elapsedSec])

  // Step-by-step animated auto-complete
  useEffect(() => {
    if (!autoCompleting) return
    if (state.status !== 'playing') {
      setAutoCompleting(false)
      return
    }
    const id = window.setTimeout(() => {
      setState(prev => {
        const next = stepAutoComplete(prev)
        if (next === prev) {
          setAutoCompleting(false)
        }
        return next
      })
    }, 90)
    return () => window.clearTimeout(id)
  }, [autoCompleting, state])

  const startNewGame = useCallback((mode?: DrawMode) => {
    const nextMode: DrawMode = mode ?? state.drawMode
    setState(createInitialState({ drawMode: nextMode }))
    setSelected(null)
    setHint(null)
    setElapsedSec(0)
    setAutoCompleting(false)
    recordedWinRef.current = false
  }, [state.drawMode])

  const handleDrawStock = useCallback(() => {
    if (state.status !== 'playing' || autoCompleting) return
    setSelected(null)
    setHint(null)
    setState(prev => drawFromStock(prev))
  }, [state.status, autoCompleting])

  const handleUndo = useCallback(() => {
    if (!canUndo(state) || autoCompleting) return
    setSelected(null)
    setHint(null)
    setState(prev => undoMove(prev))
  }, [state, autoCompleting])

  const handleShowHint = useCallback(() => {
    if (state.status !== 'playing' || autoCompleting) return
    const nextHint = findHint(state)
    setHint(nextHint)
    if (nextHint && nextHint.kind === 'move') {
      setSelected(nextHint.from)
    } else {
      setSelected(null)
    }
  }, [state, autoCompleting])

  const handleStartAutoComplete = useCallback(() => {
    if (!canAutoComplete(state)) return
    setSelected(null)
    setHint(null)
    setAutoCompleting(true)
  }, [state])

  const handleSendSelectedToFoundation = useCallback(() => {
    if (!selected || state.status !== 'playing' || autoCompleting) return
    const next = autoMoveToFoundation(state, selected)
    if (next !== state) {
      setState(next)
      setSelected(null)
      setHint(null)
    }
  }, [selected, state, autoCompleting])

  const handleResetSession = useCallback(() => {
    setSessionStats({ wins: 0, bestMoves: null, bestSeconds: null })
  }, [])

  const tryMove = useCallback((from: SourceRef, to: TargetRef): boolean => {
    const next = moveCard(state, from, to)
    if (next !== state) {
      setState(next)
      setSelected(null)
      setHint(null)
      return true
    }
    return false
  }, [state])

  const handleWasteClick = useCallback(() => {
    if (state.status !== 'playing' || autoCompleting) return
    if (state.waste.length === 0) return
    const src: SourceRef = { zone: 'waste' }
    if (isSameSource(selected, src)) {
      setSelected(null)
      return
    }
    setHint(null)
    setSelected(src)
  }, [state.status, state.waste.length, selected, autoCompleting])

  const handleWasteDoubleClick = useCallback(() => {
    if (state.status !== 'playing' || autoCompleting) return
    if (state.waste.length === 0) return
    const next = autoMoveToFoundation(state, { zone: 'waste' })
    if (next !== state) {
      setState(next)
      setSelected(null)
      setHint(null)
    }
  }, [state, autoCompleting])

  const handleFoundationClick = useCallback((index: number) => {
    if (state.status !== 'playing' || autoCompleting) return
    const target: TargetRef = { zone: 'foundation', index }
    if (selected) {
      if (isSameSource(selected, target)) {
        setSelected(null)
        return
      }
      if (tryMove(selected, target)) return
    }
    if (state.foundations[index].length > 0) {
      setHint(null)
      setSelected({ zone: 'foundation', index })
    } else {
      setSelected(null)
    }
  }, [state.status, state.foundations, selected, tryMove, autoCompleting])

  const handleTableauEmptyClick = useCallback((colIndex: number) => {
    if (state.status !== 'playing' || autoCompleting) return
    if (!selected) return
    if (!tryMove(selected, { zone: 'tableau', index: colIndex })) {
      setSelected(null)
    }
  }, [state.status, selected, tryMove, autoCompleting])

  const handleTableauCardClick = useCallback((colIndex: number, cardIndex: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (state.status !== 'playing' || autoCompleting) return
    const col = state.tableau[colIndex]
    const card = col[cardIndex]
    if (!card || !card.faceUp) return

    const target: TargetRef = { zone: 'tableau', index: colIndex }
    if (selected) {
      const clickedSrc: SourceRef = { zone: 'tableau', index: colIndex, cardIndex }
      if (isSameSource(selected, clickedSrc)) {
        setSelected(null)
        return
      }
      if (tryMove(selected, target)) return
    }

    if (isValidTableauRun(col, cardIndex)) {
      setHint(null)
      setSelected({ zone: 'tableau', index: colIndex, cardIndex })
    } else {
      setSelected(null)
    }
  }, [state.status, state.tableau, selected, tryMove, autoCompleting])

  const handleTableauCardDoubleClick = useCallback((colIndex: number, cardIndex: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (state.status !== 'playing' || autoCompleting) return
    const col = state.tableau[colIndex]
    if (cardIndex !== col.length - 1) return
    const next = autoMoveToFoundation(state, { zone: 'tableau', index: colIndex, cardIndex })
    if (next !== state) {
      setState(next)
      setSelected(null)
      setHint(null)
    }
  }, [state, autoCompleting])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const key = e.key.toLowerCase()
      if (key === 'escape') {
        setSelected(null)
        setHint(null)
      } else if (key === 'z') {
        e.preventDefault()
        handleUndo()
      } else if (key === 'h') {
        e.preventDefault()
        handleShowHint()
      } else if (key === 'd' || key === ' ') {
        e.preventDefault()
        handleDrawStock()
      } else if (key === 'r') {
        e.preventDefault()
        startNewGame()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleUndo, handleShowHint, handleDrawStock, startNewGame])

  const progress = useMemo(() => getProgressCount(state), [state])
  const autoCompleteReady = useMemo(() => canAutoComplete(state), [state])
  const selectedCanGoFoundation = useMemo(
    () => (selected ? findFoundationTargetForSource(state, selected) >= 0 : false),
    [state, selected]
  )

  const validFoundationTargets = useMemo(() => {
    const flags = new Array<boolean>(FOUNDATION_COUNT).fill(false)
    if (!selected) return flags
    for (let i = 0; i < FOUNDATION_COUNT; i++) {
      flags[i] = canExecuteMove(state, selected, { zone: 'foundation', index: i })
    }
    return flags
  }, [state, selected])

  const validTableauTargets = useMemo(() => {
    const flags = new Array<boolean>(TABLEAU_COUNT).fill(false)
    if (!selected) return flags
    for (let i = 0; i < TABLEAU_COUNT; i++) {
      flags[i] = canExecuteMove(state, selected, { zone: 'tableau', index: i })
    }
    return flags
  }, [state, selected])

  const statusText = useMemo(() => {
    if (state.status === 'won') {
      return copy.winSummary(state.moves, formatDuration(elapsedSec), state.recycles)
    }
    if (hint) {
      if (hint.kind === 'draw') return copy.statusHintDraw
      const card = getSourceTopCard(state, hint.from)
      const dest =
        hint.to.zone === 'foundation'
          ? copy.destFoundation(hint.to.index)
          : copy.destColumn(hint.to.index)
      return copy.statusHintMove(card ? formatCard(card) : '', dest)
    }
    if (selected) {
      const card = getSourceTopCard(state, selected)
      return copy.statusSelected(card ? formatCard(card) : '')
    }
    return copy.statusReady
  }, [state, hint, selected, elapsedSec, copy])

  const maxColumnHeightPx = useMemo(() => {
    let maxHeight = 140
    for (const col of state.tableau) {
      let y = 0
      for (let i = 0; i < col.length - 1; i++) {
        y += col[i].faceUp ? 28 : 14
      }
      const total = y + 116
      if (total > maxHeight) maxHeight = total
    }
    return Math.max(maxHeight, 260)
  }, [state.tableau])

  const isCardSelectedInTableau = (colIndex: number, cardIndex: number): boolean => {
    return (
      selected?.zone === 'tableau' &&
      selected.index === colIndex &&
      cardIndex >= selected.cardIndex
    )
  }

  const isCardHintedInTableau = (colIndex: number, cardIndex: number): boolean => {
    return (
      hint?.kind === 'move' &&
      hint.from.zone === 'tableau' &&
      hint.from.index === colIndex &&
      cardIndex >= hint.from.cardIndex
    )
  }

  const isHintTargetFoundation = (index: number) =>
    hint?.kind === 'move' && hint.to.zone === 'foundation' && hint.to.index === index

  const isHintTargetTableau = (index: number) =>
    hint?.kind === 'move' && hint.to.zone === 'tableau' && hint.to.index === index

  const wasteVisible = state.drawMode === 3 ? state.waste.slice(-3) : state.waste.slice(-1)

  return (
    <ToolPage>
      <div className="flex flex-col gap-4 w-full max-w-5xl mx-auto">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            {copy.privacyBadge}
          </span>
          <span className="text-gray-500 dark:text-gray-400">{copy.privacyNote}</span>
        </div>

        {/* Controls & Stats Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 sm:p-4 shadow-sm flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Draw mode toggle */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
                {copy.drawModeLabel}
              </span>
              {([1, 3] as DrawMode[]).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => startNewGame(mode)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    state.drawMode === mode
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {mode === 1 ? copy.draw1Label : copy.draw3Label}
                </button>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedCanGoFoundation && (
                <button
                  type="button"
                  onClick={handleSendSelectedToFoundation}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  {copy.sendToFoundationBtn}
                </button>
              )}
              {autoCompleteReady && (
                <button
                  type="button"
                  onClick={handleStartAutoComplete}
                  disabled={autoCompleting}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {copy.autoCompleteBtn}
                </button>
              )}
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo(state) || autoCompleting}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {copy.undoBtn}
              </button>
              <button
                type="button"
                onClick={handleShowHint}
                disabled={state.status !== 'playing' || autoCompleting}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {copy.hintBtn}
              </button>
              <button
                type="button"
                onClick={() => startNewGame()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:bg-gray-700 dark:hover:bg-gray-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.newGameBtn}
              </button>
            </div>
          </div>

          {/* Live stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/70">
              <Footprints className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.movesLabel}</div>
                <div className="text-sm font-semibold tabular-nums">{state.moves}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/70">
              <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.timeLabel}</div>
                <div className="text-sm font-semibold tabular-nums">{formatDuration(elapsedSec)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/70">
              <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.progressLabel}</div>
                <div className="text-sm font-semibold tabular-nums">{progress}/52</div>
              </div>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 dark:bg-gray-800/70">
              <RefreshCw className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.recyclesLabel}</div>
                <div className="text-sm font-semibold tabular-nums">{state.recycles}</div>
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            {statusText}
          </p>
        </div>

        {/* Felt Game Board */}
        <div className="rounded-2xl border-2 border-emerald-900/40 dark:border-emerald-700/40 bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 p-2.5 sm:p-4 md:p-5 shadow-inner overflow-x-auto">
          <div className="min-w-[340px] flex flex-col gap-4 sm:gap-5">
            {/* Win Banner */}
            {state.status === 'won' && (
              <div className="rounded-xl bg-amber-50/95 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-700 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-amber-950 dark:text-amber-100 shadow-lg">
                <div className="flex items-center gap-3">
                  <Trophy className="w-8 h-8 text-amber-500 flex-shrink-0" />
                  <div>
                    <h2 className="text-lg font-bold">{copy.winTitle}</h2>
                    <p className="text-sm opacity-90">
                      {copy.winSummary(state.moves, formatDuration(elapsedSec), state.recycles)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors flex-shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.playAgainBtn}
                </button>
              </div>
            )}

            {/* Top Row: Stock, Waste, Spacer, 4 Foundations */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 items-start">
              {/* Stock */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={handleDrawStock}
                  disabled={state.status !== 'playing' || (state.stock.length === 0 && state.waste.length === 0)}
                  aria-label={`${copy.stockLabel} (${state.stock.length})`}
                  className={`relative w-full max-w-[96px] aspect-[5/7] rounded-md sm:rounded-lg transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    hint?.kind === 'draw' ? 'ring-2 ring-cyan-300 shadow-lg' : ''
                  }`}
                >
                  {state.stock.length > 0 ? (
                    <div className="w-full h-full rounded-md sm:rounded-lg border border-indigo-200/80 shadow-md bg-gradient-to-br from-indigo-600 via-blue-700 to-indigo-800 p-1">
                      <div
                        className="w-full h-full rounded-[4px] border border-white/25 flex items-center justify-center"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(45deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, transparent 2px, transparent 7px)',
                        }}
                      >
                        <span className="px-1.5 py-0.5 rounded bg-black/35 text-white text-[10px] sm:text-xs font-bold tabular-nums">
                          {state.stock.length}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full rounded-md sm:rounded-lg border-2 border-dashed border-emerald-200/50 bg-emerald-950/30 flex items-center justify-center text-emerald-100/80 hover:bg-emerald-950/45 transition-colors">
                      <RefreshCw className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                  )}
                </button>
              </div>

              {/* Waste */}
              <div className="relative flex flex-col items-center">
                <div className="relative w-full max-w-[96px] aspect-[5/7] rounded-md sm:rounded-lg border-2 border-dashed border-emerald-200/30 bg-emerald-950/20">
                  {wasteVisible.map((card, i) => {
                    const isTop = i === wasteVisible.length - 1
                    const offsetPx = state.drawMode === 3 ? i * 12 : 0
                    return (
                      <div
                        key={card.id}
                        className="absolute inset-0"
                        style={{
                          transform: `translateX(${offsetPx}px)`,
                          zIndex: i + 1,
                        }}
                      >
                        <CardFace
                          card={card}
                          selected={isTop && selected?.zone === 'waste'}
                          hinted={isTop && hint?.kind === 'move' && hint.from.zone === 'waste'}
                          onClick={isTop ? handleWasteClick : undefined}
                          onDoubleClick={isTop ? handleWasteDoubleClick : undefined}
                          ariaLabel={`${copy.wasteLabel}: ${getCardLabel(card, copy)}`}
                          className={`w-full h-full flex flex-col justify-between ${isTop ? 'cursor-pointer' : 'opacity-90 pointer-events-none'}`}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Spacer */}
              <div aria-hidden="true" />

              {/* 4 Foundations */}
              {state.foundations.map((pile, i) => {
                const topCard = pile[pile.length - 1] ?? null
                const isValid = validFoundationTargets[i]
                const isHintDest = isHintTargetFoundation(i)
                return (
                  <div key={i} className="flex flex-col items-center">
                    <div
                      onClick={() => handleFoundationClick(i)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleFoundationClick(i)
                        }
                      }}
                      aria-label={`${copy.foundationLabel} ${i + 1}: ${topCard ? formatCard(topCard) : copy.emptyLabel}`}
                      className={`relative w-full max-w-[96px] aspect-[5/7] rounded-md sm:rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer ${
                        isValid
                          ? 'border-amber-300 bg-amber-300/20 shadow-[0_0_0_2px_rgba(252,211,77,0.45)]'
                          : isHintDest
                            ? 'border-cyan-300 bg-cyan-300/20'
                            : 'border-dashed border-emerald-200/45 bg-emerald-950/25 hover:border-emerald-100/70'
                      }`}
                    >
                      {topCard ? (
                        <CardFace
                          card={topCard}
                          selected={selected?.zone === 'foundation' && selected.index === i}
                          hinted={isHintDest}
                          onClick={e => {
                            e.stopPropagation()
                            handleFoundationClick(i)
                          }}
                          ariaLabel={`${copy.foundationLabel} ${i + 1}: ${formatCard(topCard)}`}
                          className="w-full h-full flex flex-col justify-between cursor-pointer"
                        />
                      ) : (
                        <span className="text-xl sm:text-2xl text-emerald-100/40 select-none font-serif">
                          {FOUNDATION_PLACEHOLDER_SUITS[i]}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Bottom Row: 7 Tableau Columns */}
            <div
              className="grid grid-cols-7 gap-1.5 sm:gap-2.5 items-start"
              style={{ minHeight: `${maxColumnHeightPx}px` }}
            >
              {state.tableau.map((col, colIndex) => {
                const isValid = validTableauTargets[colIndex]
                const isHintDest = isHintTargetTableau(colIndex)
                let topOffset = 0

                return (
                  <div
                    key={colIndex}
                    onClick={() => handleTableauEmptyClick(colIndex)}
                    className={`relative w-full max-w-[96px] mx-auto rounded-md sm:rounded-lg transition-all ${
                      col.length === 0
                        ? `aspect-[5/7] border-2 cursor-pointer flex items-center justify-center ${
                            isValid
                              ? 'border-amber-300 bg-amber-300/20 shadow-[0_0_0_2px_rgba(252,211,77,0.45)]'
                              : isHintDest
                                ? 'border-cyan-300 bg-cyan-300/20'
                                : 'border-dashed border-emerald-200/35 bg-emerald-950/20'
                          }`
                        : ''
                    }`}
                  >
                    {col.length === 0 ? (
                      <span className="text-xs sm:text-sm font-bold text-emerald-100/35 select-none">K</span>
                    ) : (
                      col.map((card, cardIndex) => {
                        const curTop = topOffset
                        topOffset += card.faceUp ? 28 : 14
                        const selectedHere = isCardSelectedInTableau(colIndex, cardIndex)
                        const hintedHere = isCardHintedInTableau(colIndex, cardIndex)
                        const isTopCard = cardIndex === col.length - 1
                        const targetRing =
                          isTopCard && isValid
                            ? 'ring-2 ring-amber-300 shadow-[0_0_0_2px_rgba(252,211,77,0.45)]'
                            : isTopCard && isHintDest
                              ? 'ring-2 ring-cyan-300 shadow-[0_0_0_2px_rgba(103,232,249,0.45)]'
                              : ''
                        return (
                          <div
                            key={card.id}
                            className={`absolute left-0 right-0 aspect-[5/7] rounded-md sm:rounded-lg ${targetRing}`}
                            style={{
                              top: `${curTop}px`,
                              zIndex: cardIndex + 1,
                            }}
                          >
                            <CardFace
                              card={card}
                              compact
                              selected={selectedHere}
                              hinted={hintedHere}
                              onClick={
                                card.faceUp
                                  ? e => handleTableauCardClick(colIndex, cardIndex, e)
                                  : undefined
                              }
                              onDoubleClick={
                                card.faceUp && cardIndex === col.length - 1
                                  ? e => handleTableauCardDoubleClick(colIndex, cardIndex, e)
                                  : undefined
                              }
                              ariaLabel={`${copy.destColumn(colIndex)}: ${getCardLabel(card, copy)}`}
                              className={`w-full h-full flex flex-col justify-between ${
                                card.faceUp ? 'cursor-pointer' : 'pointer-events-none'
                              }`}
                            />
                          </div>
                        )
                      })
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Session Stats Card (in-memory only) */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              {copy.sessionTitle}
            </span>
            <span className="text-xs text-gray-600 dark:text-gray-300">
              {copy.winsLabel}: <strong className="tabular-nums">{sessionStats.wins}</strong>
            </span>
            <span className="text-xs text-gray-600 dark:text-gray-300">
              {copy.bestMovesLabel}:{' '}
              <strong className="tabular-nums">
                {sessionStats.bestMoves === null ? copy.noneLabel : sessionStats.bestMoves}
              </strong>
            </span>
            <span className="text-xs text-gray-600 dark:text-gray-300">
              {copy.bestTimeLabel}:{' '}
              <strong className="tabular-nums">
                {sessionStats.bestSeconds === null
                  ? copy.noneLabel
                  : formatDuration(sessionStats.bestSeconds)}
              </strong>
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {copy.sessionResetBtn}
          </button>
        </div>

        {/* Rules & Shortcuts */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-4 flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {copy.rulesTitle}
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            {copy.rulesItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
            {copy.shortcutsHint}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
