import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Flame,
  Hammer,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTY_ORDER,
  FIXED_STEP_MS,
  MAX_STEP_MS,
  PENALTY_BOMB,
  SCORE_GOLDEN,
  SCORE_NORMAL,
  calculateAccuracy,
  createGame,
  getComboMultiplier,
  getHolePopProgress,
  restartGame,
  setDifficulty,
  startGame,
  stepGame,
  togglePause,
  whackHole,
  type DifficultyId,
  type EntityKind,
  type HitResult,
  type HoleState,
  type WhackAMoleState,
} from '../../lib/whackAMole'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface FloatingPopup {
  id: number
  holeIndex: number
  text: string
  tone: 'normal' | 'golden' | 'bomb' | 'miss'
}

interface Copy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestLabel: string
  comboLabel: string
  timeLabel: string
  difficultyLabel: string
  diffNames: Record<DifficultyId, string>
  diffHints: Record<DifficultyId, string>
  startBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  readyTitle: string
  readyHint: string
  pausedTitle: string
  pausedHint: string
  endedTitle: string
  newBestBadge: string
  hitsLabel: string
  goldenHitsLabel: string
  bombHitsLabel: string
  emptyMissLabel: string
  escapedLabel: string
  maxComboLabel: string
  accuracyLabel: string
  missText: string
  legendTitle: string
  legendNormal: string
  legendGolden: string
  legendBomb: string
  legendEmpty: string
  controlsTitle: string
  controls: { key: string; desc: string }[]
  holeAria: (index: number) => string
}

const COPY: Record<SupportedLocale, Copy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传零保存',
    privacyNote: '全部逻辑在浏览器本地运行，无网络请求，最佳成绩仅在当前页面内存中保留，不写入 localStorage。',
    scoreLabel: '分数',
    bestLabel: '本页最佳',
    comboLabel: '连击',
    timeLabel: '剩余时间',
    difficultyLabel: '难度',
    diffNames: { easy: '轻松', normal: '标准', hard: '狂热' },
    diffHints: { easy: '3×3 · 60秒', normal: '3×3 · 60秒', hard: '4×3 · 45秒' },
    startBtn: '开始游戏',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    readyTitle: '准备挥锤！',
    readyHint: '快速敲击冒头的地鼠获取连击倍率，金色地鼠 3 倍分值，小心炸弹！',
    pausedTitle: '已暂停',
    pausedHint: '按空格 / P 或点击按钮继续游戏',
    endedTitle: '时间到！',
    newBestBadge: '本页新纪录',
    hitsLabel: '命中地鼠',
    goldenHitsLabel: '金色地鼠',
    bombHitsLabel: '误敲炸弹',
    emptyMissLabel: '敲空次数',
    escapedLabel: '逃跑地鼠',
    maxComboLabel: '最高连击',
    accuracyLabel: '命中率',
    missText: '敲空',
    legendTitle: '目标与计分规则',
    legendNormal: `普通地鼠 +${SCORE_NORMAL} 分（叠加连击倍率）`,
    legendGolden: `金色地鼠 +${SCORE_GOLDEN} 分（出现时间更短）`,
    legendBomb: `炸弹 -${PENALTY_BOMB} 分并清空连击（不敲自动缩回不扣分）`,
    legendEmpty: '敲空洞口或地鼠超时缩回会中断连击；连击达到 3/6/10/15 次依次触发 1.5× / 2× / 2.5× / 3× 倍率。',
    controlsTitle: '操作方式',
    controls: [
      { key: '鼠标 / 触屏', desc: '点击或点按洞口直接挥锤' },
      { key: '数字键 1–9', desc: '3×3 模式下对应洞口快速敲击' },
      { key: '空格 / P', desc: '开始、暂停或继续游戏' },
      { key: 'R', desc: '立即重新开始' },
    ],
    holeAria: (i) => `洞口 ${i + 1}`,
  },
  'en-US': {
    privacyBadge: 'Client-side · Zero Storage',
    privacyNote: 'Runs entirely in your browser with zero network requests. Best score lives in memory for this session only (no localStorage).',
    scoreLabel: 'Score',
    bestLabel: 'Session Best',
    comboLabel: 'Combo',
    timeLabel: 'Time Left',
    difficultyLabel: 'Difficulty',
    diffNames: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
    diffHints: { easy: '3×3 · 60s', normal: '3×3 · 60s', hard: '4×3 · 45s' },
    startBtn: 'Start Game',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    readyTitle: 'Ready to Whack!',
    readyHint: 'Tap popping moles to build your combo multiplier. Golden moles pay 3×, and dodge the bombs!',
    pausedTitle: 'Paused',
    pausedHint: 'Press Space / P or click Resume to continue',
    endedTitle: 'Time Up!',
    newBestBadge: 'New Session Best',
    hitsLabel: 'Hits',
    goldenHitsLabel: 'Golden',
    bombHitsLabel: 'Bombs Hit',
    emptyMissLabel: 'Empty Misses',
    escapedLabel: 'Escaped',
    maxComboLabel: 'Max Combo',
    accuracyLabel: 'Accuracy',
    missText: 'MISS',
    legendTitle: 'Targets & Scoring',
    legendNormal: `Normal mole: +${SCORE_NORMAL} pts (× combo multiplier)`,
    legendGolden: `Golden mole: +${SCORE_GOLDEN} pts (quicker retreat)`,
    legendBomb: `Bomb: -${PENALTY_BOMB} pts & resets combo (safe to ignore)`,
    legendEmpty: 'Missing an empty hole or letting a mole escape breaks your combo. Multipliers unlock at 3/6/10/15 combo: 1.5× / 2× / 2.5× / 3×.',
    controlsTitle: 'Controls',
    controls: [
      { key: 'Click / Tap', desc: 'Whack any hole with mouse or touch' },
      { key: 'Keys 1–9', desc: 'Quick-whack holes in 3×3 modes' },
      { key: 'Space / P', desc: 'Start, pause, or resume game' },
      { key: 'R', desc: 'Restart immediately' },
    ],
    holeAria: (i) => `Hole ${i + 1}`,
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 保存なし',
    privacyNote: 'すべてブラウザ内でローカル動作し通信ゼロ。ベストスコアはこのページを開いている間のみメモリに保持され、localStorage には保存されません。',
    scoreLabel: 'スコア',
    bestLabel: 'ベスト',
    comboLabel: 'コンボ',
    timeLabel: '残り時間',
    difficultyLabel: '難易度',
    diffNames: { easy: 'かんたん', normal: 'ふつう', hard: 'むずかしい' },
    diffHints: { easy: '3×3 · 60秒', normal: '3×3 · 60秒', hard: '4×3 · 45秒' },
    startBtn: 'スタート',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    readyTitle: 'ハンマー準備OK！',
    readyHint: '飛び出すモグラを素早く叩いてコンボ倍率アップ！金モグラは3倍得点、爆弾には注意！',
    pausedTitle: '一時停止中',
    pausedHint: 'スペース / P キーまたはボタンで再開します',
    endedTitle: 'タイムアップ！',
    newBestBadge: '自己ベスト更新',
    hitsLabel: 'ヒット数',
    goldenHitsLabel: '金モグラ',
    bombHitsLabel: '爆弾ミス',
    emptyMissLabel: '空振り',
    escapedLabel: '逃走',
    maxComboLabel: '最大コンボ',
    accuracyLabel: '命中率',
    missText: 'ミス',
    legendTitle: 'ターゲットと得点ルール',
    legendNormal: `通常モグラ：+${SCORE_NORMAL} 点（コンボ倍率適用）`,
    legendGolden: `金モグラ：+${SCORE_GOLDEN} 点（引っ込むのが速い）`,
    legendBomb: `爆弾：-${PENALTY_BOMB} 点＆コンボリセット（無視してOK）`,
    legendEmpty: '空振りやモグラの逃走でコンボが途切れます。コンボ 3/6/10/15 で 1.5× / 2× / 2.5× / 3× 倍率が発動します。',
    controlsTitle: '操作方法',
    controls: [
      { key: 'クリック / タップ', desc: '穴を直接叩く' },
      { key: '数字キー 1–9', desc: '3×3 モードで素早く叩く' },
      { key: 'スペース / P', desc: '開始・一時停止・再開' },
      { key: 'R', desc: 'すぐにやり直す' },
    ],
    holeAria: (i) => `穴 ${i + 1}`,
  },
}

function MoleSprite({ entity, hitResult }: { entity: EntityKind; hitResult: HitResult }) {
  const isWhacked = hitResult !== null

  if (entity === 'bomb') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" aria-hidden="true">
        {isWhacked && (
          <g>
            <circle cx="50" cy="52" r="46" fill="#ef4444" opacity="0.35" />
            <path
              d="M50 4 L60 28 L86 16 L70 40 L94 52 L68 62 L82 86 L56 72 L46 96 L38 70 L14 82 L28 58 L6 46 L32 36 L18 14 L44 28 Z"
              fill="#f97316"
              stroke="#fef08a"
              strokeWidth="3"
            />
          </g>
        )}
        {/* Spark */}
        <path
          d="M66 15 Q74 8 82 16"
          fill="none"
          stroke="#d97706"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <g className={isWhacked ? '' : 'animate-pulse'}>
          <circle cx="84" cy="17" r="7" fill="#fef08a" />
          <circle cx="84" cy="17" r="4" fill="#ef4444" />
        </g>
        {/* Cap */}
        <rect x="40" y="18" width="20" height="12" rx="3" fill="#4b5563" stroke="#1f2937" strokeWidth="2.5" />
        {/* Body */}
        <circle cx="50" cy="58" r="32" fill="#1f2937" stroke="#030712" strokeWidth="3" />
        {/* Specular highlight */}
        <ellipse cx="38" cy="46" rx="9" ry="5" transform="rotate(-30 38 46)" fill="#6b7280" opacity="0.7" />
        {/* Warning stripe / skull-like X */}
        <path d="M40 52 L60 72 M60 52 L40 72" stroke="#f87171" strokeWidth="5" strokeLinecap="round" />
      </svg>
    )
  }

  const isGolden = entity === 'golden'
  const furMain = isGolden ? '#f59e0b' : '#92400e'
  const furLight = isGolden ? '#fde047' : '#b45309'
  const furStroke = isGolden ? '#92400e' : '#451a03'
  const snoutColor = isGolden ? '#fef3c7' : '#fde68a'
  const noseColor = isGolden ? '#dc2626' : '#ec4899'

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible" aria-hidden="true">
      {/* Golden aura / crown */}
      {isGolden && (
        <>
          <circle cx="50" cy="56" r="40" fill="#fde047" opacity="0.22" />
          <path
            d="M32 27 L36 10 L46 21 L50 8 L54 21 L64 10 L68 27 Z"
            fill="#facc15"
            stroke="#b45309"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="30" r="3.5" fill="#fef08a" />
          <circle cx="82" cy="28" r="3" fill="#fef08a" />
        </>
      )}

      {/* Ears */}
      <circle cx="24" cy="42" r="10" fill={furMain} stroke={furStroke} strokeWidth="3" />
      <circle cx="24" cy="42" r="5" fill="#fca5a5" opacity="0.65" />
      <circle cx="76" cy="42" r="10" fill={furMain} stroke={furStroke} strokeWidth="3" />
      <circle cx="76" cy="42" r="5" fill="#fca5a5" opacity="0.65" />

      {/* Head & body */}
      <path
        d="M18 96 L18 58 C18 32 32 22 50 22 C68 22 82 32 82 58 L82 96 Z"
        fill={furMain}
        stroke={furStroke}
        strokeWidth="3"
      />
      {/* Highlight */}
      <ellipse cx="40" cy="36" rx="14" ry="7" transform="rotate(-12 40 36)" fill={furLight} opacity="0.5" />

      {/* Eyes */}
      {isWhacked ? (
        <g stroke="#111827" strokeWidth="3.5" strokeLinecap="round">
          <path d="M31 46 L41 56 M41 46 L31 56" />
          <path d="M59 46 L69 56 M69 46 L59 56" />
        </g>
      ) : (
        <g>
          <circle cx="36" cy="51" r="5.5" fill="#111827" />
          <circle cx="34.2" cy="49" r="2" fill="#ffffff" />
          <circle cx="64" cy="51" r="5.5" fill="#111827" />
          <circle cx="62.2" cy="49" r="2" fill="#ffffff" />
        </g>
      )}

      {/* Snout */}
      <ellipse cx="50" cy="67" rx="18" ry="12" fill={snoutColor} stroke={furStroke} strokeWidth="2" />
      {/* Nose */}
      <ellipse cx="50" cy="62" rx="7" ry="5" fill={noseColor} />
      <ellipse cx="48" cy="60.5" rx="2.2" ry="1.2" fill="#ffffff" opacity="0.7" />
      {/* Buck teeth */}
      <rect x="44" y="71" width="5.5" height="6" rx="1.5" fill="#ffffff" stroke="#6b7280" strokeWidth="1" />
      <rect x="50.5" y="71" width="5.5" height="6" rx="1.5" fill="#ffffff" stroke="#6b7280" strokeWidth="1" />
      {/* Whiskers */}
      <g stroke={furStroke} strokeWidth="2" strokeLinecap="round" opacity="0.75">
        <path d="M26 65 L37 67" />
        <path d="M25 71 L36 70" />
        <path d="M74 65 L63 67" />
        <path d="M75 71 L64 70" />
      </g>

      {/* Dizzy stars on whack */}
      {isWhacked && (
        <g fill={isGolden ? '#fef08a' : '#facc15'} stroke="#b45309" strokeWidth="1.5">
          <polygon points="24,14 27,21 34,21 28,25 30,32 24,28 18,32 20,25 14,21 21,21" />
          <polygon points="78,12 80,17 86,17 81,21 83,26 78,23 73,26 75,21 70,17 76,17" />
        </g>
      )}
    </svg>
  )
}

export default function WhackAMole() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<WhackAMoleState>(() => createGame('normal'))
  const [bestScore, setBestScore] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)
  const [popups, setPopups] = useState<FloatingPopup[]>([])
  const [hammerHole, setHammerHole] = useState<{ index: number; seq: number } | null>(null)
  const [shaking, setShaking] = useState(false)

  const stateRef = useRef<WhackAMoleState>(game)
  const popupIdRef = useRef(1)
  const hammerSeqRef = useRef(1)
  const timersRef = useRef<number[]>([])

  stateRef.current = game

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id)
      fn()
    }, ms)
    timersRef.current.push(id)
  }, [])

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id)
      }
      timersRef.current = []
    }
  }, [])

  // Update session-only best score (never localStorage)
  useEffect(() => {
    if (game.score > bestScore) {
      setBestScore(game.score)
      if (game.status === 'playing' || game.status === 'ended') {
        setIsNewBest(true)
      }
    }
  }, [game.score, game.status, bestScore])

  // Fixed-step animation loop
  useEffect(() => {
    if (game.status !== 'playing') return

    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const loop = (now: number) => {
      const rawDelta = now - lastTime
      lastTime = now
      const clampedDelta = Math.min(MAX_STEP_MS, Math.max(0, rawDelta))
      accumulator += clampedDelta

      let next = stateRef.current
      let changed = false

      while (accumulator >= FIXED_STEP_MS && next.status === 'playing') {
        next = stepGame(next, FIXED_STEP_MS)
        accumulator -= FIXED_STEP_MS
        changed = true
      }

      if (changed) {
        stateRef.current = next
        setGame(next)
      }

      if (next.status === 'playing') {
        rafId = window.requestAnimationFrame(loop)
      }
    }

    rafId = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(rafId)
  }, [game.status])

  const pushPopup = useCallback(
    (holeIndex: number, text: string, tone: FloatingPopup['tone']) => {
      const id = popupIdRef.current
      popupIdRef.current += 1
      setPopups((prev) => [...prev.slice(-10), { id, holeIndex, text, tone }])
      scheduleTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id))
      }, 650)
    },
    [scheduleTimeout]
  )

  const handleWhack = useCallback(
    (holeIndex: number) => {
      const current = stateRef.current
      if (current.status !== 'playing') return

      const seq = hammerSeqRef.current
      hammerSeqRef.current += 1
      setHammerHole({ index: holeIndex, seq })
      scheduleTimeout(() => {
        setHammerHole((prev) => (prev && prev.seq === seq ? null : prev))
      }, 170)

      const { state: next, event } = whackHole(current, holeIndex)
      if (next !== current) {
        stateRef.current = next
        setGame(next)
      }

      if (event.kind === 'hit') {
        const multTag = event.multiplier > 1 ? ` ×${event.multiplier}` : ''
        pushPopup(
          holeIndex,
          `+${event.points}${multTag}`,
          event.entity === 'golden' ? 'golden' : 'normal'
        )
      } else if (event.kind === 'bomb') {
        pushPopup(holeIndex, `-${event.penalty || PENALTY_BOMB}`, 'bomb')
        setShaking(true)
        scheduleTimeout(() => setShaking(false), 320)
      } else if (event.kind === 'miss') {
        const label = event.penalty > 0 ? `${copy.missText} -${event.penalty}` : copy.missText
        pushPopup(holeIndex, label, 'miss')
      }
    },
    [copy.missText, pushPopup, scheduleTimeout]
  )

  const handleStart = useCallback(() => {
    setPopups([])
    setIsNewBest(false)
    const next = startGame(stateRef.current)
    stateRef.current = next
    setGame(next)
  }, [])

  const handleRestart = useCallback(() => {
    setPopups([])
    setIsNewBest(false)
    const next = restartGame(stateRef.current)
    stateRef.current = next
    setGame(next)
  }, [])

  const handleTogglePause = useCallback(() => {
    const next = togglePause(stateRef.current)
    stateRef.current = next
    setGame(next)
  }, [])

  const handleSelectDifficulty = useCallback((diff: DifficultyId) => {
    setPopups([])
    setIsNewBest(false)
    const next = setDifficulty(stateRef.current, diff)
    stateRef.current = next
    setGame(next)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      const key = e.key.toLowerCase()
      if (key === ' ' || key === 'p') {
        e.preventDefault()
        const cur = stateRef.current
        if (cur.status === 'ready' || cur.status === 'ended') {
          handleStart()
        } else {
          handleTogglePause()
        }
        return
      }
      if (key === 'r') {
        e.preventDefault()
        handleRestart()
        return
      }

      if (stateRef.current.status === 'playing' && stateRef.current.holes.length === 9) {
        if (key >= '1' && key <= '9') {
          e.preventDefault()
          handleWhack(Number(key) - 1)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRestart, handleStart, handleTogglePause, handleWhack])

  const multiplier = getComboMultiplier(game.combo)
  const secondsLeft = Math.ceil(game.remainingMs / 1000)
  const timePct = game.durationMs > 0 ? Math.max(0, Math.min(100, (game.remainingMs / game.durationMs) * 100)) : 0
  const accuracy = calculateAccuracy(game)
  const isUrgent = secondsLeft <= 8 && game.status === 'playing'
  const isWarn = secondsLeft <= 15 && secondsLeft > 8 && game.status === 'playing'

  const timeBarColor = isUrgent
    ? 'bg-rose-500'
    : isWarn
      ? 'bg-amber-400'
      : 'bg-emerald-500'

  const gridColsClass =
    game.cols === 4 ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-3'

  const renderHole = (hole: HoleState) => {
    const popProgress = getHolePopProgress(hole)
    const translateY = (1 - popProgress) * 95
    const holePopups = popups.filter((p) => p.holeIndex === hole.index)
    const showHammer = hammerHole?.index === hole.index

    return (
      <div key={hole.index} className="relative flex flex-col items-center justify-end select-none">
        {/* Floating score popups */}
        <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-0.5">
          {holePopups.map((p) => (
            <span
              key={p.id}
              className={`whitespace-nowrap px-2 py-0.5 rounded-full text-xs sm:text-sm font-extrabold shadow-md animate-bounce ${
                p.tone === 'golden'
                  ? 'bg-amber-300 text-amber-950'
                  : p.tone === 'bomb'
                    ? 'bg-rose-600 text-white'
                    : p.tone === 'miss'
                      ? 'bg-gray-900/85 text-gray-200'
                      : 'bg-white text-emerald-700'
              }`}
            >
              {p.text}
            </span>
          ))}
        </div>

        {/* Interactive hole button */}
        <button
          type="button"
          aria-label={copy.holeAria(hole.index)}
          onPointerDown={(e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return
            e.preventDefault()
            handleWhack(hole.index)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleWhack(hole.index)
            }
          }}
          className="relative w-full aspect-[4/3.6] rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 cursor-pointer touch-manipulation group"
        >
          {/* Keycap hint for 3x3 */}
          {game.holes.length === 9 && (
            <span className="hidden sm:inline-flex pointer-events-none absolute top-1.5 left-1.5 z-20 h-5 w-5 items-center justify-center rounded-md bg-black/25 text-[10px] font-mono font-semibold text-white/80">
              {hole.index + 1}
            </span>
          )}

          {/* Mallet strike flash */}
          {showHammer && (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
              <div className="rounded-full bg-white/40 p-2.5 animate-ping">
                <Hammer className="w-7 h-7 text-amber-200 -rotate-45" />
              </div>
            </div>
          )}

          {/* Grass rim shadow */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[88%] h-[42%] rounded-[50%] bg-emerald-950/35 blur-[2px]" />

          {/* Back dark hole interior */}
          <div className="absolute bottom-[10%] left-1/2 -translate-x-1/2 w-[82%] h-[36%] rounded-[50%] bg-gradient-to-b from-stone-950 via-stone-900 to-stone-800 border-2 border-stone-950/80 shadow-inner" />

          {/* Clipped pop-up sprite chamber */}
          <div
            className="absolute left-1/2 -translate-x-1/2 bottom-[22%] w-[78%] h-[78%] overflow-hidden pointer-events-none"
            style={{
              borderBottomLeftRadius: '44% 26%',
              borderBottomRightRadius: '44% 26%',
            }}
          >
            {hole.entity && (
              <div
                className="w-full h-full flex items-end justify-center will-change-transform"
                style={{
                  transform: `translateY(${translateY.toFixed(1)}%) scale(${hole.phase === 'whacked' ? 0.94 : 1})`,
                  transition: hole.phase === 'whacked' ? 'transform 60ms ease-out' : undefined,
                }}
              >
                <div className="w-[88%] h-[92%]">
                  <MoleSprite entity={hole.entity} hitResult={hole.hitResult} />
                </div>
              </div>
            )}
          </div>

          {/* Front dirt mound lip (occludes bottom edge of sprite) */}
          <div
            className="pointer-events-none absolute bottom-[5%] left-1/2 -translate-x-1/2 w-[90%] h-[22%] rounded-b-[50%] border-b-4 border-amber-950/60"
            style={{
              background:
                'radial-gradient(ellipse at 50% 0%, transparent 48%, #78350f 52%, #451a03 100%)',
            }}
          />
          {/* Subtle grass tufts beside hole */}
          <div className="pointer-events-none absolute bottom-[11%] left-[6%] w-2.5 h-3.5 rounded-t-full bg-emerald-400/70 -rotate-12" />
          <div className="pointer-events-none absolute bottom-[12%] right-[6%] w-2.5 h-3 rounded-t-full bg-lime-400/70 rotate-12" />
        </button>
      </div>
    )
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
        {/* Privacy note */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Main game card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          {/* HUD stats bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/70">
            <div className="rounded-xl bg-white dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700 px-3 py-2">
              <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono text-gray-900 dark:text-white tabular-nums">
                {game.score}
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700 px-3 py-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  {copy.comboLabel}
                </span>
                {multiplier > 1 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 font-bold">
                    ×{multiplier}
                  </span>
                )}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono text-orange-600 dark:text-orange-400 tabular-nums">
                {game.combo}
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700 px-3 py-2">
              <div className="flex items-center gap-1 text-[11px] font-medium text-gray-500 dark:text-gray-400">
                <Timer className={`w-3.5 h-3.5 ${isUrgent ? 'text-rose-500 animate-pulse' : ''}`} />
                {copy.timeLabel}
              </div>
              <div
                className={`text-xl sm:text-2xl font-extrabold font-mono tabular-nums ${
                  isUrgent
                    ? 'text-rose-600 dark:text-rose-400'
                    : isWarn
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-gray-900 dark:text-white'
                }`}
              >
                {secondsLeft}s
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700 px-3 py-2">
              <div className="flex items-center gap-1 text-[11px] font-medium text-gray-500 dark:text-gray-400">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                {copy.bestLabel}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                {bestScore}
              </div>
            </div>
          </div>

          {/* Time progress bar */}
          <div className="h-2 w-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-75 ${timeBarColor}`}
              style={{ width: `${timePct}%` }}
            />
          </div>

          {/* Controls row */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{copy.difficultyLabel}:</span>
              <div className="inline-flex rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-100/80 dark:bg-gray-800 p-0.5">
                {DIFFICULTY_ORDER.map((diffId) => {
                  const active = game.difficulty === diffId
                  return (
                    <button
                      key={diffId}
                      type="button"
                      onClick={() => handleSelectDifficulty(diffId)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                      title={copy.diffHints[diffId]}
                    >
                      {copy.diffNames[diffId]}
                    </button>
                  )
                })}
              </div>
              <span className="hidden md:inline text-xs text-gray-400 dark:text-gray-500 font-mono">
                {copy.diffHints[game.difficulty]}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {(game.status === 'ready' || game.status === 'ended') && (
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {game.status === 'ended' ? copy.playAgainBtn : copy.startBtn}
                </button>
              )}

              {(game.status === 'playing' || game.status === 'paused') && (
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  {game.status === 'paused' ? (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      {copy.resumeBtn}
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" />
                      {copy.pauseBtn}
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                {copy.restartBtn}
              </button>
            </div>
          </div>

          {/* Lawn Playfield */}
          <div className="p-4 sm:p-6 bg-gray-100/60 dark:bg-gray-950/60">
            <div
              className={`relative mx-auto max-w-2xl rounded-3xl border-4 border-emerald-700/80 dark:border-emerald-900 bg-gradient-to-b from-emerald-500 via-emerald-600 to-green-700 dark:from-emerald-800 dark:via-emerald-900 dark:to-green-950 p-4 sm:p-6 shadow-xl overflow-hidden transition-transform ${
                shaking ? 'translate-x-1 -rotate-1' : ''
              }`}
            >
              {/* Subtle lawn texture stripes */}
              <div
                className="pointer-events-none absolute inset-0 opacity-15"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 28px, transparent 28px, transparent 56px)',
                }}
              />

              {/* Holes grid */}
              <div className={`relative z-10 grid ${gridColsClass} gap-3 sm:gap-5`}>
                {game.holes.map(renderHole)}
              </div>

              {/* Ready Overlay */}
              {game.status === 'ready' && (
                <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
                  <div className="w-full max-w-md rounded-2xl bg-white/95 dark:bg-gray-900/95 border border-gray-200 dark:border-gray-700 p-6 text-center shadow-2xl">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400">
                      <Hammer className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">{copy.readyTitle}</h2>
                    <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-300">{copy.readyHint}</p>

                    <div className="mt-4 flex items-center justify-center gap-5">
                      <div className="flex flex-col items-center">
                        <div className="w-11 h-11">
                          <MoleSprite entity="normal" hitResult={null} />
                        </div>
                        <span className="text-[11px] font-bold text-gray-700 dark:text-gray-200">+{SCORE_NORMAL}</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-11 h-11">
                          <MoleSprite entity="golden" hitResult={null} />
                        </div>
                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">+{SCORE_GOLDEN}</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-11 h-11">
                          <MoleSprite entity="bomb" hitResult={null} />
                        </div>
                        <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">-{PENALTY_BOMB}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleStart}
                      className="mt-5 inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-lg transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {copy.startBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Paused Overlay */}
              {game.status === 'paused' && (
                <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
                  <div className="w-full max-w-sm rounded-2xl bg-white/95 dark:bg-gray-900/95 border border-gray-200 dark:border-gray-700 p-6 text-center shadow-2xl">
                    <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">{copy.pausedTitle}</h2>
                    <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-300">{copy.pausedHint}</p>
                    <div className="mt-5 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition-colors"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        {copy.resumeBtn}
                      </button>
                      <button
                        type="button"
                        onClick={handleRestart}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        {copy.restartBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Ended Overlay */}
              {game.status === 'ended' && (
                <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4">
                  <div className="w-full max-w-md rounded-2xl bg-white/95 dark:bg-gray-900/95 border border-gray-200 dark:border-gray-700 p-6 text-center shadow-2xl">
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">{copy.endedTitle}</h2>
                      {isNewBest && game.score > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                          <Sparkles className="w-3 h-3" />
                          {copy.newBestBadge}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 text-4xl font-black font-mono text-brand-600 dark:text-brand-400 tabular-nums">
                      {game.score}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-xl bg-gray-100 dark:bg-gray-800 p-2">
                        <div className="text-gray-500 dark:text-gray-400">{copy.hitsLabel}</div>
                        <div className="font-bold font-mono text-base text-gray-900 dark:text-white">{game.hits}</div>
                      </div>
                      <div className="rounded-xl bg-gray-100 dark:bg-gray-800 p-2">
                        <div className="text-gray-500 dark:text-gray-400">{copy.goldenHitsLabel}</div>
                        <div className="font-bold font-mono text-base text-amber-600 dark:text-amber-400">{game.goldenHits}</div>
                      </div>
                      <div className="rounded-xl bg-gray-100 dark:bg-gray-800 p-2">
                        <div className="text-gray-500 dark:text-gray-400">{copy.bombHitsLabel}</div>
                        <div className="font-bold font-mono text-base text-rose-600 dark:text-rose-400">{game.bombHits}</div>
                      </div>
                      <div className="rounded-xl bg-gray-100 dark:bg-gray-800 p-2">
                        <div className="text-gray-500 dark:text-gray-400">{copy.emptyMissLabel}</div>
                        <div className="font-bold font-mono text-base text-gray-900 dark:text-white">{game.emptyWhacks}</div>
                      </div>
                      <div className="rounded-xl bg-gray-100 dark:bg-gray-800 p-2">
                        <div className="text-gray-500 dark:text-gray-400">{copy.escapedLabel}</div>
                        <div className="font-bold font-mono text-base text-gray-900 dark:text-white">{game.missedMoles}</div>
                      </div>
                      <div className="rounded-xl bg-gray-100 dark:bg-gray-800 p-2">
                        <div className="text-gray-500 dark:text-gray-400">{copy.maxComboLabel}</div>
                        <div className="font-bold font-mono text-base text-orange-600 dark:text-orange-400">{game.maxCombo}</div>
                      </div>
                    </div>
                    <div className="mt-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
                      <span>{copy.accuracyLabel}:</span>
                      <span className="font-mono text-sm">{accuracy}%</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleStart}
                      className="mt-5 inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-lg transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Rules & Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white mb-2.5">
              <Info className="w-4 h-4 text-brand-500" />
              {copy.legendTitle}
            </h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
              <li>• {copy.legendNormal}</li>
              <li>• {copy.legendGolden}</li>
              <li>• {copy.legendBomb}</li>
              <li className="text-gray-500 dark:text-gray-400 pt-1">{copy.legendEmpty}</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white mb-2.5">
              <Hammer className="w-4 h-4 text-brand-500" />
              {copy.controlsTitle}
            </h3>
            <div className="grid grid-cols-1 gap-1.5 text-xs sm:text-sm">
              {copy.controls.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3 py-1 border-b border-gray-100 dark:border-gray-800 last:border-b-0">
                  <kbd className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 font-mono text-[11px] font-semibold text-gray-800 dark:text-gray-200 shrink-0">
                    {item.key}
                  </kbd>
                  <span className="text-gray-600 dark:text-gray-300 text-right">{item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
