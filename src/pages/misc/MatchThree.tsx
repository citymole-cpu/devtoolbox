import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  RotateCcw,
  Lightbulb,
  Shuffle,
  ShieldCheck,
  Trophy,
  Award,
  Sparkles,
  Shapes,
  Info,
  ChevronRight,
  Target,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  GEM_PALETTE,
  MODE_DEFINITIONS,
  areAdjacent,
  canSwapCreateMatch,
  createGame,
  findHint,
  isValidCell,
  manualShuffle,
  restartGame,
  setMode,
  swapGems,
  type CascadeStep,
  type CellCoord,
  type GemColor,
  type GemGrid,
  type MatchThreeModeId,
  type MatchThreeState,
  type SupportedLocale,
  type ValidMove,
} from '../../lib/matchThree'

interface MatchThreeCopy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  targetLabel: string
  movesLeftLabel: string
  bestScoreLabel: string
  cascadeLabel: string
  maxCascadeLabel: string
  clearedLabel: string
  winsLabel: string
  modeLabel: string
  modeNames: Record<MatchThreeModeId, string>
  modeMeta: (colors: number, moves: number, target: number) => string
  hintBtn: string
  shuffleBtn: string
  symbolsBtn: string
  restartBtn: string
  nextModeBtn: string
  playAgainBtn: string
  sessionResetBtn: string
  progressLabel: (score: number, target: number) => string
  statusReady: string
  statusMatched: (cleared: number, score: number, combo: number) => string
  statusInvalidSwap: string
  statusNoMatchHint: string
  statusAutoShuffled: string
  statusManualShuffled: string
  statusWon: string
  statusLost: string
  wonTitle: string
  wonDesc: (score: number, movesUsed: number, maxCascade: number) => string
  lostTitle: string
  lostDesc: (score: number, target: number, remaining: number) => string
  comboBadge: (combo: number, score: number) => string
  controlsTitle: string
  controls: Array<{ key: string; desc: string }>
  howToTitle: string
  howToItems: string[]
  boardAria: (rows: number, cols: number, score: number, moves: number) => string
  cellAria: (row: number, col: number, gemName: string) => string
}

const COPY: Record<SupportedLocale, MatchThreeCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote:
      '棋盘生成、三连检测、连锁下落与自动重洗全部在浏览器内存中运行，零网络请求、不写入 localStorage；本页最佳分与胜局仅暂存在当前页面，刷新即重置。',
    scoreLabel: '当前得分',
    targetLabel: '目标分数',
    movesLeftLabel: '剩余步数',
    bestScoreLabel: '本页最佳',
    cascadeLabel: '连锁数',
    maxCascadeLabel: '最高连锁',
    clearedLabel: '消除宝石',
    winsLabel: '本页通关',
    modeLabel: '难度模式',
    modeNames: {
      relaxed: '轻松 · 5色',
      classic: '经典 · 6色',
      challenge: '挑战 · 7色',
    },
    modeMeta: (colors, moves, target) => `${colors} 色 · ${moves} 步 · 目标 ${target}`,
    hintBtn: '提示',
    shuffleBtn: '重洗',
    symbolsBtn: '色盲符号',
    restartBtn: '重新开始',
    nextModeBtn: '挑战下一档',
    playAgainBtn: '再来一局',
    sessionResetBtn: '清零战绩',
    progressLabel: (score, target) => `目标进度 ${Math.min(100, Math.round((score / Math.max(1, target)) * 100))}%`,
    statusReady: '点击或拖拽交换相邻两颗宝石，凑齐 3 颗及以上同色宝石消除',
    statusMatched: (cleared, score, combo) =>
      combo > 1
        ? `连锁 ${combo}×！累计消除 ${cleared} 颗，+${score} 分`
        : `消除 ${cleared} 颗，+${score} 分`,
    statusInvalidSwap: '该交换无法形成三连，已自动回退（不消耗步数）',
    statusNoMatchHint: '当前棋盘暂无可走步，正在重洗…',
    statusAutoShuffled: '无可用步，已自动重洗棋盘！',
    statusManualShuffled: '已重洗棋盘，不消耗步数',
    statusWon: '达成目标分数，通关成功！',
    statusLost: '步数已用尽，未达成目标分数',
    wonTitle: '恭喜通关！',
    wonDesc: (score, movesUsed, maxCascade) =>
      `得分 ${score} · 用时 ${movesUsed} 步 · 最高 ${maxCascade}× 连锁`,
    lostTitle: '步数用尽',
    lostDesc: (score, target, remaining) =>
      `本局得分 ${score} / 目标 ${target}（差 ${remaining} 分）`,
    comboBadge: (combo, score) => (combo > 1 ? `${combo}× 连锁 +${score}` : `+${score}`),
    controlsTitle: '操作说明',
    controls: [
      { key: '点击', desc: '先选一颗宝石，再点相邻宝石完成交换' },
      { key: '拖拽 / 滑动', desc: '按住宝石向邻格滑动直接交换（支持触屏）' },
      { key: '方向键 / WASD', desc: '移动光标，Enter / 空格 选中并交换' },
      { key: 'H / S / R', desc: '提示可走步 / 重洗棋盘 / 重新开始' },
    ],
    howToTitle: '计分与规则',
    howToItems: [
      '交换上下或左右相邻的宝石，凑出横向或纵向 ≥3 颗同色即可消除；无效交换会自动回退且不扣步数。',
      '每消除 1 颗宝石基础 20 分；4 连额外 +20 分、5 连额外 +40 分（更长连消按每多 1 颗 +20 分叠加）。',
      '消除后上方宝石下落并从顶部补位，若自动触发新三连进入连锁：第 2/3/4… 步得分分别乘以 2× / 3× / 4×。',
      '当棋盘不存在任何可消除交换时，系统会自动无损重洗并确保至少有一步可走。',
    ],
    boardAria: (rows, cols, score, moves) => `三消宝石棋盘 ${rows}×${cols}，当前得分 ${score}，剩余 ${moves} 步`,
    cellAria: (row, col, gemName) => `第 ${row + 1} 行第 ${col + 1} 列，${gemName}`,
  },
  'en-US': {
    privacyBadge: 'Client-side · Zero Upload · No Persistence',
    privacyNote:
      'Board generation, match detection, cascade gravity, and deadlock reshuffling all run inside your browser memory with zero network requests and zero localStorage writes. Session stats reset on refresh.',
    scoreLabel: 'Score',
    targetLabel: 'Target',
    movesLeftLabel: 'Moves Left',
    bestScoreLabel: 'Session Best',
    cascadeLabel: 'Cascade',
    maxCascadeLabel: 'Max Cascade',
    clearedLabel: 'Gems Cleared',
    winsLabel: 'Wins',
    modeLabel: 'Difficulty',
    modeNames: {
      relaxed: 'Relaxed · 5 Colors',
      classic: 'Classic · 6 Colors',
      challenge: 'Challenge · 7 Colors',
    },
    modeMeta: (colors, moves, target) => `${colors} colors · ${moves} moves · Goal ${target}`,
    hintBtn: 'Hint',
    shuffleBtn: 'Shuffle',
    symbolsBtn: 'Symbols',
    restartBtn: 'Restart',
    nextModeBtn: 'Next Mode',
    playAgainBtn: 'Play Again',
    sessionResetBtn: 'Reset Stats',
    progressLabel: (score, target) => `Goal ${Math.min(100, Math.round((score / Math.max(1, target)) * 100))}%`,
    statusReady: 'Click or swipe to swap two adjacent gems and match 3 or more.',
    statusMatched: (cleared, score, combo) =>
      combo > 1
        ? `${combo}× Cascade! Cleared ${cleared} gems, +${score} pts`
        : `Cleared ${cleared} gems, +${score} pts`,
    statusInvalidSwap: 'No match formed — swap reverted with no move spent.',
    statusNoMatchHint: 'No valid moves left, reshuffling…',
    statusAutoShuffled: 'No moves available — board automatically reshuffled!',
    statusManualShuffled: 'Board reshuffled (no move spent).',
    statusWon: 'Target reached! Stage cleared.',
    statusLost: 'Out of moves before reaching target score.',
    wonTitle: 'Stage Cleared!',
    wonDesc: (score, movesUsed, maxCascade) =>
      `Score ${score} · ${movesUsed} moves used · Best ${maxCascade}× cascade`,
    lostTitle: 'Out of Moves',
    lostDesc: (score, target, remaining) =>
      `Score ${score} / Goal ${target} (${remaining} pts short)`,
    comboBadge: (combo, score) => (combo > 1 ? `${combo}× Cascade +${score}` : `+${score}`),
    controlsTitle: 'Controls',
    controls: [
      { key: 'Click / Tap', desc: 'Select a gem, then tap an adjacent gem to swap' },
      { key: 'Drag / Swipe', desc: 'Swipe a gem toward a neighbor (mouse & touch)' },
      { key: 'Arrows / WASD', desc: 'Move focus cursor, Enter / Space to select & swap' },
      { key: 'H / S / R', desc: 'Hint / Shuffle / Restart game' },
    ],
    howToTitle: 'Rules & Scoring',
    howToItems: [
      'Swap horizontally or vertically adjacent gems to form 3+ in a row. Swaps without a match revert automatically and cost 0 moves.',
      'Each cleared gem awards 20 base points; runs of 4 earn +20 bonus, runs of 5 earn +40 bonus (+20 per extra gem).',
      'Cleared gems trigger gravity drops and top refills. Subsequent automatic matches form cascades with 2×, 3×, 4×… multipliers.',
      'If zero valid moves remain on a live board, the grid automatically reshuffles with guaranteed playability.',
    ],
    boardAria: (rows, cols, score, moves) => `Match Three board ${rows} by ${cols}, score ${score}, ${moves} moves left`,
    cellAria: (row, col, gemName) => `Row ${row + 1}, Column ${col + 1}, ${gemName}`,
  },
  'ja-JP': {
    privacyBadge: '完全ローカル · 送信なし · 保存なし',
    privacyNote:
      '盤面生成・3つ揃え判定・連鎖落下・自動シャッフルはすべてブラウザ内のメモリで動作します。通信や localStorage への保存は一切行わず、記録はページ再読み込みでリセットされます。',
    scoreLabel: 'スコア',
    targetLabel: '目標スコア',
    movesLeftLabel: '残り手数',
    bestScoreLabel: 'ベスト',
    cascadeLabel: '連鎖',
    maxCascadeLabel: '最大連鎖',
    clearedLabel: '消去数',
    winsLabel: 'クリア数',
    modeLabel: '難易度',
    modeNames: {
      relaxed: 'かんたん · 5色',
      classic: 'クラシック · 6色',
      challenge: 'チャレンジ · 7色',
    },
    modeMeta: (colors, moves, target) => `${colors}色 · ${moves}手 · 目標 ${target}`,
    hintBtn: 'ヒント',
    shuffleBtn: 'シャッフル',
    symbolsBtn: '色覚補助記号',
    restartBtn: 'やり直す',
    nextModeBtn: '次の難易度へ',
    playAgainBtn: 'もう一度遊ぶ',
    sessionResetBtn: '戦績リセット',
    progressLabel: (score, target) => `目標達成率 ${Math.min(100, Math.round((score / Math.max(1, target)) * 100))}%`,
    statusReady: '隣り合う宝石をクリックまたはスワイプして入れ替え、3つ以上揃えましょう。',
    statusMatched: (cleared, score, combo) =>
      combo > 1
        ? `${combo}連鎖！ ${cleared}個消去、+${score}点`
        : `${cleared}個消去、+${score}点`,
    statusInvalidSwap: '揃わないため元に戻しました（手数は消費しません）',
    statusNoMatchHint: '動かせる手がありません。シャッフルします…',
    statusAutoShuffled: '手詰まりのため盤面を自動シャッフルしました！',
    statusManualShuffled: '盤面をシャッフルしました（手数消費なし）',
    statusWon: '目標スコア達成！クリアおめでとうございます。',
    statusLost: '手数が尽きました。目標スコアに届きませんでした。',
    wonTitle: 'ステージクリア！',
    wonDesc: (score, movesUsed, maxCascade) =>
      `スコア ${score} · 使用手数 ${movesUsed} · 最大 ${maxCascade}連鎖`,
    lostTitle: 'ゲームオーバー',
    lostDesc: (score, target, remaining) =>
      `スコア ${score} / 目標 ${target}（あと ${remaining}点）`,
    comboBadge: (combo, score) => (combo > 1 ? `${combo}連鎖 +${score}` : `+${score}`),
    controlsTitle: '操作方法',
    controls: [
      { key: 'クリック / タップ', desc: '宝石を1つ選び、隣の宝石を選んで入れ替え' },
      { key: 'ドラッグ / スワイプ', desc: '隣のマスへ直接スワイプして入れ替え' },
      { key: '矢印キー / WASD', desc: 'カーソル移動、Enter / Space で選択・入れ替え' },
      { key: 'H / S / R', desc: 'ヒント / シャッフル / やり直す' },
    ],
    howToTitle: 'ルールとスコア',
    howToItems: [
      '上下左右に隣り合う宝石を入れ替えて同色3つ以上を揃えると消去されます。揃わない操作は手数を消費せず元に戻ります。',
      '基本は1個あたり20点。4個消しで+20点、5個消しで+40点（以後1個ごとに+20点）のボーナスが加算されます。',
      '消去後は上の宝石が落ちて新しく補充され、自動で揃うと2倍・3倍・4倍…の連鎖ボーナスが発生します。',
      '動かせる組み合わせが無くなると自動でシャッフルされ、必ず1手以上ある状態に整えます。',
    ],
    boardAria: (rows, cols, score, moves) => `マッチ3盤面 ${rows}×${cols}、スコア ${score}、残り ${moves}手`,
    cellAria: (row, col, gemName) => `${row + 1}行 ${col + 1}列、${gemName}`,
  },
}

const MODE_ORDER: MatchThreeModeId[] = ['relaxed', 'classic', 'challenge']

function GemGlyph({
  color,
  showSymbol,
}: {
  color: GemColor
  showSymbol: boolean
}) {
  const entry = GEM_PALETTE[color]
  const gradId = `gem-grad-${color}`

  const renderShape = () => {
    switch (entry.symbol) {
      case 'diamond':
        return (
          <polygon
            points="50,10 86,50 50,90 14,50"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        )
      case 'circle':
        return (
          <circle
            cx="50"
            cy="50"
            r="36"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="4"
          />
        )
      case 'triangle':
        return (
          <polygon
            points="50,12 88,82 12,82"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        )
      case 'square':
        return (
          <rect
            x="16"
            y="16"
            width="68"
            height="68"
            rx="16"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="4"
          />
        )
      case 'hexagon':
        return (
          <polygon
            points="50,10 84,29 84,71 50,90 16,71 16,29"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        )
      case 'star':
        return (
          <polygon
            points="50,10 61,35 88,37 68,56 74,84 50,69 26,84 32,56 12,37 39,35"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )
      case 'plus':
        return (
          <path
            d="M36 14 H64 V36 H86 V64 H64 V86 H36 V64 H14 V36 H36 Z"
            fill={`url(#${gradId})`}
            stroke={entry.stroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        )
    }
  }

  return (
    <svg viewBox="0 0 100 100" className="w-[82%] h-[82%] drop-shadow-sm select-none pointer-events-none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="20%" y1="10%" x2="80%" y2="95%">
          <stop offset="0%" stopColor={entry.highlight} />
          <stop offset="38%" stopColor={entry.fill} />
          <stop offset="100%" stopColor={entry.deep} />
        </linearGradient>
      </defs>
      {renderShape()}
      {/* Top specular facet */}
      <ellipse cx="42" cy="33" rx="14" ry="8" fill="rgba(255,255,255,0.42)" transform="rotate(-22 42 33)" />
      {showSymbol && (
        <text
          x="50"
          y="58"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="30"
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          stroke="rgba(0,0,0,0.45)"
          strokeWidth="3"
          paintOrder="stroke"
        >
          {color + 1}
        </text>
      )}
    </svg>
  )
}

function cellKey(row: number, col: number): string {
  return `${row},${col}`
}

export default function MatchThree() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<MatchThreeState>(() => createGame('classic'))
  const [displayGrid, setDisplayGrid] = useState<GemGrid>(() => game.grid)
  const [selected, setSelected] = useState<CellCoord | null>(null)
  const [cursor, setCursor] = useState<CellCoord>({ row: 0, col: 0 })
  const [hintMove, setHintMove] = useState<ValidMove | null>(null)
  const [showSymbols, setShowSymbols] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const [matchedKeys, setMatchedKeys] = useState<Set<string>>(() => new Set())
  const [shakeKeys, setShakeKeys] = useState<Set<string>>(() => new Set())
  const [spawnedKeys, setSpawnedKeys] = useState<Set<string>>(() => new Set())
  const [activeComboBanner, setActiveComboBanner] = useState<{ combo: number; score: number } | null>(null)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [sessionStats, setSessionStats] = useState({ bestScore: 0, wins: 0 })

  const timersRef = useRef<number[]>([])
  const dragStartRef = useRef<{ cell: CellCoord; x: number; y: number } | null>(null)

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  // Keep displayGrid synchronized whenever a game resets / switches mode outside animation.
  const applyInstantState = useCallback(
    (next: MatchThreeState, message: string) => {
      clearTimers()
      setIsAnimating(false)
      setMatchedKeys(new Set())
      setShakeKeys(new Set())
      setSpawnedKeys(new Set())
      setActiveComboBanner(null)
      setSelected(null)
      setHintMove(null)
      setGame(next)
      setDisplayGrid(next.grid)
      setStatusMessage(message)
    },
    [clearTimers]
  )

  const playCascadeAnimation = useCallback(
    (nextState: MatchThreeState, steps: CascadeStep[], shuffled: boolean) => {
      clearTimers()
      setIsAnimating(true)
      setSelected(null)
      setHintMove(null)

      let elapsed = 0
      const MATCH_MS = 230
      const REFILL_MS = 220

      steps.forEach((step, idx) => {
        // Highlight matched cells & show combo banner
        const t1 = window.setTimeout(() => {
          setMatchedKeys(new Set(step.matched.map(c => cellKey(c.row, c.col))))
          setSpawnedKeys(new Set())
          setActiveComboBanner({ combo: step.combo, score: step.scoreGained })
        }, elapsed)
        timersRef.current.push(t1)

        elapsed += MATCH_MS

        // Drop & refill onto next frame
        const t2 = window.setTimeout(() => {
          setMatchedKeys(new Set())
          setDisplayGrid(step.gridAfterRefill)
          setSpawnedKeys(new Set(step.spawned.map(s => cellKey(s.row, s.col))))
        }, elapsed)
        timersRef.current.push(t2)

        elapsed += REFILL_MS

        if (idx === steps.length - 1) {
          const tEnd = window.setTimeout(() => {
            setSpawnedKeys(new Set())
            setActiveComboBanner(null)
            setGame(nextState)
            setDisplayGrid(nextState.grid)
            setIsAnimating(false)
            setSessionStats(prev => ({
              bestScore: Math.max(prev.bestScore, nextState.score),
              wins: nextState.status === 'won' ? prev.wins + 1 : prev.wins,
            }))
            if (nextState.status === 'won') {
              setStatusMessage(copy.statusWon)
            } else if (nextState.status === 'lost') {
              setStatusMessage(copy.statusLost)
            } else if (shuffled) {
              setStatusMessage(copy.statusAutoShuffled)
            } else if (nextState.lastEvent) {
              setStatusMessage(
                copy.statusMatched(
                  nextState.lastEvent.totalCleared,
                  nextState.lastEvent.totalScore,
                  nextState.lastEvent.maxCombo
                )
              )
            }
          }, elapsed)
          timersRef.current.push(tEnd)
        }
      })
    },
    [clearTimers, copy]
  )

  const handleSwapAttempt = useCallback(
    (from: CellCoord, to: CellCoord) => {
      if (isAnimating || game.status !== 'playing') return
      if (!isValidCell(game.grid, from) || !isValidCell(game.grid, to)) return
      if (!areAdjacent(from, to)) return

      if (!canSwapCreateMatch(game.grid, from, to)) {
        // Shake both cells smoothly and keep state untouched
        clearTimers()
        setSelected(null)
        setShakeKeys(new Set([cellKey(from.row, from.col), cellKey(to.row, to.col)]))
        setStatusMessage(copy.statusInvalidSwap)
        const tid = window.setTimeout(() => {
          setShakeKeys(new Set())
        }, 320)
        timersRef.current.push(tid)
        return
      }

      const nextState = swapGems(game, from, to)
      if (!nextState.lastEvent || nextState.lastEvent.steps.length === 0) return

      // Optimistically swap the visual frame before first highlight
      const swappedPreview = game.grid.map(r => r.slice())
      const temp = swappedPreview[from.row][from.col]
      swappedPreview[from.row][from.col] = swappedPreview[to.row][to.col]
      swappedPreview[to.row][to.col] = temp
      setDisplayGrid(swappedPreview)

      playCascadeAnimation(nextState, nextState.lastEvent.steps, nextState.lastEvent.shuffled)
    },
    [clearTimers, copy.statusInvalidSwap, game, isAnimating, playCascadeAnimation]
  )

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (isAnimating || game.status !== 'playing') return
      setCursor({ row, col })
      const clicked = { row, col }
      if (!selected) {
        setSelected(clicked)
        return
      }
      if (selected.row === row && selected.col === col) {
        setSelected(null)
        return
      }
      if (areAdjacent(selected, clicked)) {
        handleSwapAttempt(selected, clicked)
      } else {
        setSelected(clicked)
      }
    },
    [game.status, handleSwapAttempt, isAnimating, selected]
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, row: number, col: number) => {
      if (isAnimating || game.status !== 'playing') return
      dragStartRef.current = { cell: { row, col }, x: e.clientX, y: e.clientY }
    },
    [game.status, isAnimating]
  )

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      const start = dragStartRef.current
      dragStartRef.current = null
      if (!start || isAnimating || game.status !== 'playing') return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      const threshold = 18
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return

      let target: CellCoord
      if (Math.abs(dx) > Math.abs(dy)) {
        target = { row: start.cell.row, col: start.cell.col + (dx > 0 ? 1 : -1) }
      } else {
        target = { row: start.cell.row + (dy > 0 ? 1 : -1), col: start.cell.col }
      }
      if (isValidCell(game.grid, target)) {
        setCursor(target)
        handleSwapAttempt(start.cell, target)
      }
    },
    [game.grid, game.status, handleSwapAttempt, isAnimating]
  )

  const handleHint = useCallback(() => {
    if (isAnimating || game.status !== 'playing') return
    const move = findHint(game.grid)
    if (move) {
      setHintMove(move)
      setSelected(null)
      return
    }
    const shuffled = manualShuffle(game)
    applyInstantState(shuffled, copy.statusNoMatchHint)
  }, [applyInstantState, copy.statusNoMatchHint, game, isAnimating])

  const handleManualShuffle = useCallback(() => {
    if (isAnimating || game.status !== 'playing') return
    const next = manualShuffle(game)
    applyInstantState(next, copy.statusManualShuffled)
  }, [applyInstantState, copy.statusManualShuffled, game, isAnimating])

  const handleRestart = useCallback(() => {
    applyInstantState(restartGame(game), '')
  }, [applyInstantState, game])

  const handleSwitchMode = useCallback(
    (mode: MatchThreeModeId) => {
      applyInstantState(setMode(mode), '')
    },
    [applyInstantState]
  )

  const handleNextMode = useCallback(() => {
    const idx = MODE_ORDER.indexOf(game.mode)
    const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length]
    applyInstantState(setMode(next), '')
  }, [applyInstantState, game.mode])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      const key = e.key.toLowerCase()
      if (key === 'h') {
        e.preventDefault()
        handleHint()
        return
      }
      if (key === 's') {
        e.preventDefault()
        handleManualShuffle()
        return
      }
      if (key === 'r') {
        e.preventDefault()
        handleRestart()
        return
      }
      if (isAnimating || game.status !== 'playing') return

      let dr = 0
      let dc = 0
      if (key === 'arrowup' || key === 'w') dr = -1
      else if (key === 'arrowdown') dr = 1
      else if (key === 'arrowleft' || key === 'a') dc = -1
      else if (key === 'arrowright' || key === 'd') dc = 1
      else if (key === 'enter' || key === ' ') {
        e.preventDefault()
        handleCellClick(cursor.row, cursor.col)
        return
      } else {
        return
      }

      e.preventDefault()
      const nextCursor = {
        row: Math.max(0, Math.min(game.rows - 1, cursor.row + dr)),
        col: Math.max(0, Math.min(game.cols - 1, cursor.col + dc)),
      }
      if (selected && areAdjacent(selected, nextCursor)) {
        setCursor(nextCursor)
        handleSwapAttempt(selected, nextCursor)
      } else {
        setCursor(nextCursor)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    cursor,
    game.cols,
    game.rows,
    game.status,
    handleCellClick,
    handleHint,
    handleManualShuffle,
    handleRestart,
    handleSwapAttempt,
    isAnimating,
    selected,
  ])

  const hintSet = useMemo(() => {
    const s = new Set<string>()
    if (hintMove) {
      s.add(cellKey(hintMove.from.row, hintMove.from.col))
      s.add(cellKey(hintMove.to.row, hintMove.to.col))
    }
    return s
  }, [hintMove])

  const progressPct = Math.min(100, Math.round((game.score / Math.max(1, game.targetScore)) * 100))

  return (
    <ToolPage>
      <style>{`
        @keyframes mt-pop {
          0% { transform: scale(1); opacity: 1; }
          45% { transform: scale(1.22); opacity: 0.9; filter: brightness(1.35); }
          100% { transform: scale(0.25); opacity: 0; }
        }
        @keyframes mt-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          50% { transform: translateX(5px); }
          75% { transform: translateX(-4px); }
        }
        @keyframes mt-drop-in {
          0% { transform: translateY(-28%) scale(0.82); opacity: 0.65; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        .mt-animate-pop { animation: mt-pop 230ms ease-out forwards; }
        .mt-animate-shake { animation: mt-shake 280ms ease-in-out; }
        .mt-animate-drop { animation: mt-drop-in 210ms cubic-bezier(0.22, 1, 0.36, 1); }
      `}</style>

      <div className="space-y-5">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="font-semibold">{copy.privacyBadge}</span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Mode selector & action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              {copy.modeLabel}
            </span>
            {MODE_DEFINITIONS.map(def => {
              const active = game.mode === def.id
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => handleSwitchMode(def.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                  title={copy.modeMeta(def.colorCount, def.moves, def.targetScore)}
                >
                  {copy.modeNames[def.id]}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleHint}
              disabled={isAnimating || game.status !== 'playing'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-medium hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {copy.hintBtn}
            </button>
            <button
              type="button"
              onClick={handleManualShuffle}
              disabled={isAnimating || game.status !== 'playing'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {copy.shuffleBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowSymbols(v => !v)}
              aria-pressed={showSymbols}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                showSymbols
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <Shapes className="w-3.5 h-3.5" />
              {copy.symbolsBtn}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {copy.restartBtn}
            </button>
          </div>
        </div>

        {/* Main layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
          {/* Board Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm flex flex-col items-center gap-4">
            {/* Top target bar */}
            <div className="w-full max-w-[520px] space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300">
                <span className="inline-flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-brand-500" />
                  {copy.progressLabel(game.score, game.targetScore)}
                </span>
                <span className="tabular-nums">
                  {game.score} / {game.targetScore}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Interactive grid wrapper */}
            <div className="relative w-full max-w-[520px] aspect-square">
              <div
                role="grid"
                aria-label={copy.boardAria(game.rows, game.cols, game.score, game.movesLeft)}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => { dragStartRef.current = null }}
                onPointerLeave={() => { dragStartRef.current = null }}
                className="grid w-full h-full gap-1 sm:gap-1.5 p-2 sm:p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 select-none touch-none"
                style={{
                  gridTemplateColumns: `repeat(${game.cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${game.rows}, minmax(0, 1fr))`,
                }}
              >
                {displayGrid.map((rowArr, r) =>
                  rowArr.map((gem, c) => {
                    const key = cellKey(r, c)
                    const isSelected = selected?.row === r && selected?.col === c
                    const isCursor = cursor.row === r && cursor.col === c
                    const isHint = hintSet.has(key)
                    const isMatched = matchedKeys.has(key)
                    const isShaking = shakeKeys.has(key)
                    const isSpawned = spawnedKeys.has(key)
                    const gemName =
                      gem !== null ? GEM_PALETTE[gem].label[locale] : ''

                    return (
                      <button
                        key={key}
                        type="button"
                        role="gridcell"
                        aria-label={copy.cellAria(r, c, gemName)}
                        aria-selected={isSelected}
                        onClick={() => handleCellClick(r, c)}
                        onPointerDown={e => handlePointerDown(e, r, c)}
                        className={`relative flex items-center justify-center rounded-xl transition-all duration-150 focus:outline-none ${
                          isSelected
                            ? 'bg-brand-100 dark:bg-brand-900/50 ring-2 ring-brand-500 scale-[1.06] z-10 shadow-md'
                            : isHint
                            ? 'bg-amber-100 dark:bg-amber-900/40 ring-2 ring-amber-400 animate-pulse'
                            : 'bg-white/85 dark:bg-slate-900/75 hover:bg-white dark:hover:bg-slate-800'
                        } ${isCursor && !isSelected ? 'ring-1 ring-slate-400/70 dark:ring-slate-500/70' : ''} ${
                          isShaking ? 'mt-animate-shake ring-2 ring-rose-400' : ''
                        }`}
                      >
                        {gem !== null && (
                          <div
                            className={`w-full h-full flex items-center justify-center ${
                              isMatched ? 'mt-animate-pop' : isSpawned ? 'mt-animate-drop' : ''
                            }`}
                          >
                            <GemGlyph color={gem} showSymbol={showSymbols} />
                          </div>
                        )}
                      </button>
                    )
                  })
                )}
              </div>

              {/* Floating combo toast */}
              {activeComboBanner && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-gray-900/85 dark:bg-white/95 text-white dark:text-gray-900 text-sm font-bold shadow-lg flex items-center gap-1.5 animate-bounce">
                  <Sparkles className="w-4 h-4 text-amber-400 dark:text-amber-500" />
                  <span>{copy.comboBadge(activeComboBanner.combo, activeComboBanner.score)}</span>
                </div>
              )}

              {/* End-game overlay */}
              {game.status !== 'playing' && !isAnimating && (
                <div className="absolute inset-0 z-30 rounded-2xl bg-slate-950/65 backdrop-blur-[2px] flex items-center justify-center p-4">
                  <div className="w-full max-w-xs rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-5 text-center shadow-2xl space-y-3">
                    <div
                      className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center ${
                        game.status === 'won'
                          ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-300'
                          : 'bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {game.status === 'won' ? (
                        <Trophy className="w-6 h-6" />
                      ) : (
                        <Award className="w-6 h-6" />
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {game.status === 'won' ? copy.wonTitle : copy.lostTitle}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {game.status === 'won'
                        ? copy.wonDesc(game.score, game.movesUsed, game.maxCascade)
                        : copy.lostDesc(
                            game.score,
                            game.targetScore,
                            Math.max(0, game.targetScore - game.score)
                          )}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleRestart}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {copy.playAgainBtn}
                      </button>
                      {game.status === 'won' && (
                        <button
                          type="button"
                          onClick={handleNextMode}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200 text-sm font-medium transition-colors"
                        >
                          {copy.nextModeBtn}
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Live status bar */}
            <p className="text-xs sm:text-sm text-center text-gray-600 dark:text-gray-300 min-h-[1.25rem]">
              {statusMessage || copy.statusReady}
            </p>
          </div>

          {/* Sidebar stats & instructions */}
          <div className="space-y-4">
            {/* Primary stat cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-brand-600 dark:text-brand-400">
                  {game.score}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.movesLeftLabel}</div>
                <div
                  className={`mt-1 text-2xl font-bold tabular-nums ${
                    game.movesLeft <= 5
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {game.movesLeft}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.targetLabel}</div>
                <div className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                  {game.targetScore}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 shadow-sm">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.maxCascadeLabel}</div>
                <div className="mt-1 text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {game.maxCascade}×
                </div>
              </div>
            </div>

            {/* Session stats (in-memory only) */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.bestScoreLabel}</span>
                <span className="font-semibold tabular-nums">{sessionStats.bestScore}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.winsLabel}</span>
                <span className="font-semibold tabular-nums">{sessionStats.wins}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.clearedLabel}</span>
                <span className="font-semibold tabular-nums">{game.clearedTotal}</span>
              </div>
              <button
                type="button"
                onClick={() => setSessionStats({ bestScore: 0, wins: 0 })}
                className="w-full mt-1 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {copy.sessionResetBtn}
              </button>
            </div>

            {/* Controls */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" />
                {copy.controlsTitle}
              </h3>
              <dl className="space-y-2 text-xs">
                {copy.controls.map(item => (
                  <div key={item.key} className="flex items-start justify-between gap-2">
                    <dt className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-[11px] text-gray-700 dark:text-gray-200 shrink-0">
                      {item.key}
                    </dt>
                    <dd className="text-right text-gray-600 dark:text-gray-300">{item.desc}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {/* Rules & Scoring */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2.5">
            {copy.howToTitle}
          </h2>
          <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-300 list-disc list-inside">
            {copy.howToItems.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
