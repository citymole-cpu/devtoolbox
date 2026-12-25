import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  RotateCcw,
  ArrowLeftRight,
  ShieldCheck,
  Trophy,
  Award,
  Sparkles,
  Crosshair,
  Info,
  Shapes,
  ChevronRight,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BUBBLE_PALETTE,
  BUBBLE_RADIUS,
  DEFAULT_AIM_ANGLE,
  LEVEL_DEFINITIONS,
  MAX_AIM_ANGLE,
  MIN_AIM_ANGLE,
  SHOOTER_ORIGIN,
  computeAimAngle,
  countBubbles,
  createGame,
  getCellCenter,
  getCeilingY,
  getDangerLineY,
  restartGame,
  setLevel,
  shootBubble,
  swapCurrentAndNext,
  traceShotPath,
  type BubbleColor,
  type BubbleGrid,
  type BubbleShooterState,
  type Point,
  type SupportedLocale,
} from '../../lib/bubbleShooter'

interface BubbleShooterCopy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestScoreLabel: string
  remainingLabel: string
  shotsLabel: string
  comboLabel: string
  maxComboLabel: string
  poppedLabel: string
  droppedLabel: string
  levelLabel: string
  levelNames: Record<number, string>
  ceilingDropLabel: string
  ceilingDropValue: (left: number) => string
  ceilingOffLabel: string
  currentLabel: string
  nextLabel: string
  swapBtn: string
  symbolsBtn: string
  restartBtn: string
  nextLevelBtn: string
  playAgainBtn: string
  fireHint: string
  wonTitle: string
  wonDesc: (score: number, shots: number, dropped: number) => string
  lostTitle: string
  lostDesc: (score: number, remaining: number) => string
  statusPlaying: string
  statusPopped: (popped: number, dropped: number, score: number, combo: number) => string
  statusCeilingDropped: string
  statusWon: string
  statusLost: string
  controlsTitle: string
  controls: { key: string; desc: string }[]
  howToTitle: string
  howToItems: string[]
  canvasAria: (score: number, remaining: number, status: string) => string
  sessionResetBtn: string
  winsLabel: string
}

const COPY: Record<SupportedLocale, BubbleShooterCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote:
      '六边形网格碰撞、反弹瞄准、消除与掉落计算全部在浏览器内存中运行，零网络请求、不写入 localStorage；本页最佳分与胜局仅暂存在当前页面，刷新即重置。',
    scoreLabel: '当前得分',
    bestScoreLabel: '本页最佳',
    remainingLabel: '剩余泡泡',
    shotsLabel: '发射次数',
    comboLabel: '连击',
    maxComboLabel: '最高连击',
    poppedLabel: '消除总数',
    droppedLabel: '掉落总数',
    levelLabel: '关卡难度',
    levelNames: { 1: '入门 · 4色', 2: '经典 · 5色', 3: '挑战 · 6色' },
    ceilingDropLabel: '顶压倒计时',
    ceilingDropValue: left => `再空射 ${left} 次下压`,
    ceilingOffLabel: '已关闭',
    currentLabel: '当前',
    nextLabel: '下一颗',
    swapBtn: '交换',
    symbolsBtn: '色盲符号',
    restartBtn: '重新开始',
    nextLevelBtn: '下一关',
    playAgainBtn: '再来一局',
    fireHint: '移动瞄准，点击/松手发射；点击“交换”或按 S 切换当前与下一颗泡泡。',
    wonTitle: '恭喜通关！',
    wonDesc: (score, shots, dropped) => `得分 ${score} · 发射 ${shots} 次 · 悬空掉落 ${dropped} 颗`,
    lostTitle: '泡泡触及警戒线',
    lostDesc: (score, remaining) => `本局得分 ${score} · 剩余 ${remaining} 颗泡泡`,
    statusPlaying: '瞄准并点击画布发射泡泡',
    statusPopped: (popped, dropped, score, combo) =>
      dropped > 0
        ? `消除 ${popped} 颗 + 掉落 ${dropped} 颗，+${score} 分${combo > 1 ? `（${combo} 连击！）` : ''}`
        : `消除 ${popped} 颗，+${score} 分${combo > 1 ? `（${combo} 连击！）` : ''}`,
    statusCeilingDropped: '顶板下压一行，注意警戒线！',
    statusWon: '已清空全部泡泡，胜利！',
    statusLost: '泡泡已越过警戒线，游戏结束',
    controlsTitle: '操作方式',
    controls: [
      { key: '鼠标 / 触屏', desc: '移动瞄准线，点击或松手发射' },
      { key: '← / → 或 A / D', desc: '微调发射角度' },
      { key: 'Space / Enter', desc: '发射当前泡泡' },
      { key: 'S / ↑', desc: '交换当前与下一颗泡泡' },
      { key: 'R', desc: '重新开始当前关卡' },
    ],
    howToTitle: '玩法规则',
    howToItems: [
      '发射泡泡命中同色并形成至少 3 颗相邻连通即可消除。',
      '利用左右墙面反弹，把泡泡打到狭窄空隙或上方同色区域。',
      '失去与顶部连接的悬空泡泡会整体掉落，并获得双倍（20 分/颗）奖励。',
      '连续发射未触发消除时，顶部会在倒计时归零后整体下压一行。',
      '清空棋盘即可获胜；若有泡泡压过底部红色警戒线则本局失败。',
    ],
    canvasAria: (score, remaining, status) =>
      `泡泡龙游戏画布，当前得分 ${score}，剩余 ${remaining} 颗泡泡，状态：${status}`,
    sessionResetBtn: '清零统计',
    winsLabel: '胜局',
  },
  'en-US': {
    privacyBadge: 'Client-Side · Zero Upload · No Persistence',
    privacyNote:
      'All hexagonal grid physics, bounce raycasting, popping, and drop detection run solely in browser memory with zero network requests and no localStorage writes. Best score and wins reset on refresh.',
    scoreLabel: 'Score',
    bestScoreLabel: 'Session Best',
    remainingLabel: 'Remaining',
    shotsLabel: 'Shots',
    comboLabel: 'Combo',
    maxComboLabel: 'Max Combo',
    poppedLabel: 'Popped',
    droppedLabel: 'Dropped',
    levelLabel: 'Stage',
    levelNames: { 1: 'Easy · 4 Colors', 2: 'Classic · 5 Colors', 3: 'Challenge · 6 Colors' },
    ceilingDropLabel: 'Ceiling Drop',
    ceilingDropValue: left => `${left} miss${left === 1 ? '' : 'es'} left`,
    ceilingOffLabel: 'Off',
    currentLabel: 'Current',
    nextLabel: 'Next',
    swapBtn: 'Swap',
    symbolsBtn: 'Symbols',
    restartBtn: 'Restart',
    nextLevelBtn: 'Next Stage',
    playAgainBtn: 'Play Again',
    fireHint: 'Move to aim, click or release to shoot. Press S or click Swap to switch bubbles.',
    wonTitle: 'Stage Cleared!',
    wonDesc: (score, shots, dropped) => `Score ${score} · ${shots} shots · ${dropped} dropped`,
    lostTitle: 'Reached Danger Line',
    lostDesc: (score, remaining) => `Score ${score} · ${remaining} bubble${remaining === 1 ? '' : 's'} left`,
    statusPlaying: 'Aim and click the board to shoot',
    statusPopped: (popped, dropped, score, combo) =>
      dropped > 0
        ? `Popped ${popped} + dropped ${dropped}, +${score} pts${combo > 1 ? ` (${combo}x combo!)` : ''}`
        : `Popped ${popped}, +${score} pts${combo > 1 ? ` (${combo}x combo!)` : ''}`,
    statusCeilingDropped: 'Ceiling dropped one row — watch the danger line!',
    statusWon: 'All bubbles cleared! You win!',
    statusLost: 'A bubble crossed the danger line. Game over.',
    controlsTitle: 'Controls',
    controls: [
      { key: 'Mouse / Touch', desc: 'Aim trajectory, click or release to fire' },
      { key: '← / → or A / D', desc: 'Fine-tune aim angle' },
      { key: 'Space / Enter', desc: 'Fire current bubble' },
      { key: 'S / ↑', desc: 'Swap current and next bubble' },
      { key: 'R', desc: 'Restart current stage' },
    ],
    howToTitle: 'Rules',
    howToItems: [
      'Match 3 or more connected bubbles of the same color to pop them.',
      'Bank shots off the left and right walls to reach tight gaps and high clusters.',
      'Any bubbles disconnected from the ceiling drop for double points (20 pts each).',
      'Non-clearing shots count down until the ceiling drops by one row.',
      'Clear every bubble to win; crossing the red danger line ends the game.',
    ],
    canvasAria: (score, remaining, status) =>
      `Bubble Shooter board, score ${score}, ${remaining} bubbles left, status: ${status}`,
    sessionResetBtn: 'Reset Stats',
    winsLabel: 'Wins',
  },
  'ja-JP': {
    privacyBadge: '完全ローカル · 送信なし · 保存なし',
    privacyNote:
      '六角形グリッド判定・壁反射・消去・落下計算はすべてブラウザのメモリ内のみで動作し、通信や localStorage 保存は一切行いません。ベストスコアと勝利数は再読み込みでリセットされます。',
    scoreLabel: 'スコア',
    bestScoreLabel: 'セッション最高',
    remainingLabel: '残りバブル',
    shotsLabel: '発射数',
    comboLabel: 'コンボ',
    maxComboLabel: '最大コンボ',
    poppedLabel: '消去合計',
    droppedLabel: '落下合計',
    levelLabel: 'ステージ',
    levelNames: { 1: '入門 · 4色', 2: '定番 · 5色', 3: '挑戦 · 6色' },
    ceilingDropLabel: '天井降下',
    ceilingDropValue: left => `あと ${left} 回ミスで降下`,
    ceilingOffLabel: 'なし',
    currentLabel: '現在',
    nextLabel: '次',
    swapBtn: '入替',
    symbolsBtn: '記号表示',
    restartBtn: 'やり直す',
    nextLevelBtn: '次のステージ',
    playAgainBtn: 'もう一度遊ぶ',
    fireHint: 'カーソルで狙ってクリック／離して発射。S キーまたは「入替」でバブルを交換できます。',
    wonTitle: 'クリア！',
    wonDesc: (score, shots, dropped) => `スコア ${score} · 発射 ${shots} 回 · 落下 ${dropped} 個`,
    lostTitle: '警戒ラインに到達',
    lostDesc: (score, remaining) => `スコア ${score} · 残り ${remaining} 個`,
    statusPlaying: '狙いを定めて盤面をクリックしてください',
    statusPopped: (popped, dropped, score, combo) =>
      dropped > 0
        ? `${popped} 個消去 + ${dropped} 個落下（+${score} 点${combo > 1 ? `・${combo}コンボ！` : ''}）`
        : `${popped} 個消去（+${score} 点${combo > 1 ? `・${combo}コンボ！` : ''}）`,
    statusCeilingDropped: '天井が 1 段下がりました。警戒ラインに注意！',
    statusWon: 'すべてのバブルを消去しました！勝利！',
    statusLost: '警戒ラインを超えました。ゲームオーバー。',
    controlsTitle: '操作方法',
    controls: [
      { key: 'マウス / タッチ', desc: '照準を移動し、クリック／離して発射' },
      { key: '← / → または A / D', desc: '発射角度を微調整' },
      { key: 'Space / Enter', desc: 'バブルを発射' },
      { key: 'S / ↑', desc: '現在と次のバブルを入れ替え' },
      { key: 'R', desc: '現在のステージをやり直す' },
    ],
    howToTitle: 'ルール',
    howToItems: [
      '同じ色のバブルを 3 つ以上つなげると消去できます。',
      '左右の壁で反射させて、隙間や上部の同色グループを狙えます。',
      '天井から切り離されたバブルはまとめて落下し、2 倍（1 個 20 点）のボーナスになります。',
      '消せないショットが続くと、カウントダウン後に天井が 1 段下がります。',
      'すべて消すとクリア、赤い警戒ラインに届くとゲームオーバーです。',
    ],
    canvasAria: (score, remaining, status) =>
      `バブルシューター盤面、スコア ${score}、残り ${remaining} 個、状態：${status}`,
    sessionResetBtn: '記録リセット',
    winsLabel: '勝利数',
  },
}

interface PopParticle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: BubbleColor
  life: number
  maxLife: number
}

interface FallingBubble {
  x: number
  y: number
  vx: number
  vy: number
  color: BubbleColor
  life: number
  maxLife: number
}

interface ProjectileAnim {
  color: BubbleColor
  points: Point[]
  segLengths: number[]
  totalLength: number
  traveled: number
  speed: number
  targetState: BubbleShooterState
}

interface FloatingScore {
  x: number
  y: number
  text: string
  life: number
  maxLife: number
}

interface SessionStats {
  bestScore: number
  wins: number
}

function drawBubbleSymbol(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: BubbleColor,
  radius: number
) {
  const meta = BUBBLE_PALETTE[color]
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = 'rgba(255,255,255,0.78)'
  ctx.fillStyle = 'rgba(255,255,255,0.78)'
  ctx.lineWidth = Math.max(1.5, radius * 0.1)
  const s = radius * 0.34

  switch (meta.symbol) {
    case 'circle':
      ctx.beginPath()
      ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2)
      ctx.stroke()
      break
    case 'diamond':
      ctx.beginPath()
      ctx.moveTo(0, -s)
      ctx.lineTo(s, 0)
      ctx.lineTo(0, s)
      ctx.lineTo(-s, 0)
      ctx.closePath()
      ctx.stroke()
      break
    case 'triangle':
      ctx.beginPath()
      ctx.moveTo(0, -s)
      ctx.lineTo(s * 0.95, s * 0.78)
      ctx.lineTo(-s * 0.95, s * 0.78)
      ctx.closePath()
      ctx.stroke()
      break
    case 'square':
      ctx.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44)
      break
    case 'star': {
      ctx.beginPath()
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 - Math.PI / 2
        const r = i % 2 === 0 ? s : s * 0.42
        const px = Math.cos(ang) * r
        const py = Math.sin(ang) * r
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'plus':
      ctx.beginPath()
      ctx.moveTo(-s * 0.85, 0)
      ctx.lineTo(s * 0.85, 0)
      ctx.moveTo(0, -s * 0.85)
      ctx.lineTo(0, s * 0.85)
      ctx.stroke()
      break
  }
  ctx.restore()
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: BubbleColor,
  showSymbols: boolean,
  alpha = 1
) {
  const palette = BUBBLE_PALETTE[color]
  ctx.save()
  ctx.globalAlpha = alpha

  // Main glossy radial gradient
  const grad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.34,
    radius * 0.1,
    x,
    y,
    radius
  )
  grad.addColorStop(0, palette.highlight)
  grad.addColorStop(0.42, palette.fill)
  grad.addColorStop(1, palette.stroke)

  ctx.beginPath()
  ctx.arc(x, y, radius - 0.8, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  ctx.lineWidth = 1.2
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.stroke()

  // Specular highlight dot
  ctx.beginPath()
  ctx.ellipse(
    x - radius * 0.32,
    y - radius * 0.36,
    radius * 0.28,
    radius * 0.17,
    -0.55,
    0,
    Math.PI * 2
  )
  ctx.fillStyle = 'rgba(255,255,255,0.52)'
  ctx.fill()

  if (showSymbols) {
    drawBubbleSymbol(ctx, x, y + radius * 0.08, color, radius)
  }

  ctx.restore()
}

function buildPolylineMetrics(points: Point[]): { segLengths: number[]; totalLength: number } {
  const segLengths: number[] = []
  let totalLength = 0
  for (let i = 1; i < points.length; i++) {
    const len = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
    segLengths.push(len)
    totalLength += len
  }
  return { segLengths, totalLength }
}

function samplePolyline(points: Point[], segLengths: number[], distance: number): Point {
  if (points.length === 0) return SHOOTER_ORIGIN
  if (distance <= 0) return points[0]
  let acc = 0
  for (let i = 0; i < segLengths.length; i++) {
    const seg = segLengths[i]
    if (acc + seg >= distance && seg > 0) {
      const t = (distance - acc) / seg
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * t,
        y: points[i].y + (points[i + 1].y - points[i].y) * t,
      }
    }
    acc += seg
  }
  return points[points.length - 1]
}

function BubbleSwatch({ color, showSymbols }: { color: BubbleColor; showSymbols: boolean }) {
  const palette = BUBBLE_PALETTE[color]
  return (
    <span
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full shadow-md ring-2 ring-white/40 dark:ring-slate-700"
      style={{
        background: `radial-gradient(circle at 32% 30%, ${palette.highlight}, ${palette.fill} 48%, ${palette.stroke} 100%)`,
      }}
    >
      {showSymbols && (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-white/80 opacity-85" />
      )}
    </span>
  )
}

export default function BubbleShooter() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<BubbleShooterState>(() => createGame({ level: 1 }))
  const [aimAngle, setAimAngle] = useState<number>(DEFAULT_AIM_ANGLE)
  const [showSymbols, setShowSymbols] = useState<boolean>(true)
  const [sessionStats, setSessionStats] = useState<SessionStats>({ bestScore: 0, wins: 0 })
  const [statusMessage, setStatusMessage] = useState<string>(copy.statusPlaying)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gameRef = useRef<BubbleShooterState>(game)
  const aimAngleRef = useRef<number>(aimAngle)
  const showSymbolsRef = useRef<boolean>(showSymbols)
  const displayGridRef = useRef<BubbleGrid>(game.grid)
  const displayCeilingDropsRef = useRef<number>(game.ceilingDrops)
  const projectileRef = useRef<ProjectileAnim | null>(null)
  const particlesRef = useRef<PopParticle[]>([])
  const fallingRef = useRef<FallingBubble[]>([])
  const floatingScoresRef = useRef<FloatingScore[]>([])
  const isPointerDownRef = useRef<boolean>(false)
  const lastSeqHandledRef = useRef<number>(0)

  gameRef.current = game
  aimAngleRef.current = aimAngle
  showSymbolsRef.current = showSymbols

  // Keep status line localized when language switches
  useEffect(() => {
    if (game.status === 'won') setStatusMessage(copy.statusWon)
    else if (game.status === 'lost') setStatusMessage(copy.statusLost)
    else if (!game.lastEvent) setStatusMessage(copy.statusPlaying)
  }, [copy.statusLost, copy.statusPlaying, copy.statusWon, game.lastEvent, game.status])

  const commitShotVisuals = useCallback(
    (nextState: BubbleShooterState) => {
      displayGridRef.current = nextState.grid
      displayCeilingDropsRef.current = nextState.ceilingDrops
      const ev = nextState.lastEvent
      if (!ev || ev.seq === lastSeqHandledRef.current) return
      lastSeqHandledRef.current = ev.seq

      // Spawn pop burst particles
      for (const cell of ev.popped) {
        const c = getCellCenter(cell.row, cell.col, nextState.ceilingDrops - (ev.ceilingDropped ? 1 : 0))
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.5
          const spd = 75 + Math.random() * 115
          particlesRef.current.push({
            x: c.x,
            y: c.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 35,
            radius: 3 + Math.random() * 4,
            color: cell.color,
            life: 0,
            maxLife: 0.36 + Math.random() * 0.14,
          })
        }
      }

      // Spawn falling bubbles
      for (const cell of ev.dropped) {
        const c = getCellCenter(cell.row, cell.col, nextState.ceilingDrops - (ev.ceilingDropped ? 1 : 0))
        fallingRef.current.push({
          x: c.x,
          y: c.y,
          vx: (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 60,
          color: cell.color,
          life: 0,
          maxLife: 0.85,
        })
      }

      if (ev.scoreGained > 0) {
        const anchor = getCellCenter(ev.landingCell.row, ev.landingCell.col, nextState.ceilingDrops)
        floatingScoresRef.current.push({
          x: Math.max(44, Math.min(BOARD_WIDTH - 44, anchor.x)),
          y: Math.max(36, anchor.y - 10),
          text: `+${ev.scoreGained}`,
          life: 0,
          maxLife: 0.9,
        })
      }

      setGame(nextState)
      setSessionStats(prev => ({
        bestScore: Math.max(prev.bestScore, nextState.score),
        wins: prev.wins + (nextState.status === 'won' ? 1 : 0),
      }))

      if (nextState.status === 'won') {
        setStatusMessage(copy.statusWon)
      } else if (nextState.status === 'lost') {
        setStatusMessage(copy.statusLost)
      } else if (ev.popped.length > 0) {
        setStatusMessage(
          copy.statusPopped(ev.popped.length, ev.dropped.length, ev.scoreGained, ev.combo)
        )
      } else if (ev.ceilingDropped) {
        setStatusMessage(copy.statusCeilingDropped)
      } else {
        setStatusMessage(copy.statusPlaying)
      }
    },
    [copy]
  )

  const fireShot = useCallback(
    (angleOverride?: number) => {
      if (projectileRef.current) return
      const current = gameRef.current
      if (current.status !== 'playing') return
      const angle = angleOverride ?? aimAngleRef.current
      const next = shootBubble(current, angle)
      if (next === current || !next.lastEvent) return

      const metrics = buildPolylineMetrics(next.lastEvent.path)
      // Keep pre-shot board visible while the projectile travels.
      displayGridRef.current = current.grid
      displayCeilingDropsRef.current = current.ceilingDrops
      projectileRef.current = {
        color: next.lastEvent.color,
        points: next.lastEvent.path,
        segLengths: metrics.segLengths,
        totalLength: metrics.totalLength,
        traveled: 0,
        speed: 1350,
        targetState: next,
      }
    },
    []
  )

  const handleRestart = useCallback(() => {
    projectileRef.current = null
    particlesRef.current = []
    fallingRef.current = []
    floatingScoresRef.current = []
    const fresh = restartGame(gameRef.current)
    displayGridRef.current = fresh.grid
    displayCeilingDropsRef.current = fresh.ceilingDrops
    lastSeqHandledRef.current = 0
    setGame(fresh)
    setStatusMessage(copy.statusPlaying)
  }, [copy.statusPlaying])

  const handleSelectLevel = useCallback(
    (levelId: number) => {
      projectileRef.current = null
      particlesRef.current = []
      fallingRef.current = []
      floatingScoresRef.current = []
      const fresh = setLevel(levelId)
      displayGridRef.current = fresh.grid
      displayCeilingDropsRef.current = fresh.ceilingDrops
      lastSeqHandledRef.current = 0
      setGame(fresh)
      setStatusMessage(copy.statusPlaying)
    },
    [copy.statusPlaying]
  )

  const handleSwap = useCallback(() => {
    if (projectileRef.current) return
    setGame(prev => swapCurrentAndNext(prev))
  }, [])

  const getBoardCoords = useCallback((clientX: number, clientY: number): Point | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_WIDTH,
      y: ((clientY - rect.top) / rect.height) * BOARD_HEIGHT,
    }
  }, [])

  const updateAimFromClientPoint = useCallback(
    (clientX: number, clientY: number): number | null => {
      const pt = getBoardCoords(clientX, clientY)
      if (!pt) return null
      const angle = computeAimAngle(SHOOTER_ORIGIN.x, SHOOTER_ORIGIN.y, pt.x, pt.y)
      if (angle !== null) {
        setAimAngle(angle)
        aimAngleRef.current = angle
      }
      return angle
    },
    [getBoardCoords]
  )

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        setAimAngle(prev => Math.max(MIN_AIM_ANGLE, prev - 0.055))
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        setAimAngle(prev => Math.min(MAX_AIM_ANGLE, prev + 0.055))
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        fireShot()
      } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowUp') {
        e.preventDefault()
        handleSwap()
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        handleRestart()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fireShot, handleRestart, handleSwap])

  // Main Canvas render & animation loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let lastTime = performance.now()

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      const targetW = Math.round(BOARD_WIDTH * dpr)
      const targetH = Math.round(BOARD_HEIGHT * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Advance active projectile
      const proj = projectileRef.current
      if (proj) {
        proj.traveled += proj.speed * dt
        if (proj.traveled >= proj.totalLength) {
          projectileRef.current = null
          commitShotVisuals(proj.targetState)
        }
      }

      // Advance pop particles
      particlesRef.current = particlesRef.current.filter(p => {
        p.life += dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 320 * dt
        return p.life < p.maxLife
      })

      // Advance falling bubbles
      fallingRef.current = fallingRef.current.filter(b => {
        b.life += dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.vy += 760 * dt
        return b.life < b.maxLife && b.y < BOARD_HEIGHT + 50
      })

      // Advance floating score labels
      floatingScoresRef.current = floatingScoresRef.current.filter(f => {
        f.life += dt
        f.y -= 36 * dt
        return f.life < f.maxLife
      })

      // Theme detection
      const isDark = document.documentElement.classList.contains('dark')
      const bgGrad = ctx.createLinearGradient(0, 0, 0, BOARD_HEIGHT)
      if (isDark) {
        bgGrad.addColorStop(0, '#0f172a')
        bgGrad.addColorStop(1, '#1e293b')
      } else {
        bgGrad.addColorStop(0, '#eef2ff')
        bgGrad.addColorStop(1, '#f8fafc')
      }
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)

      // Subtle side wall borders
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(99,102,141,0.16)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(1, 0)
      ctx.lineTo(1, BOARD_HEIGHT)
      ctx.moveTo(BOARD_WIDTH - 1, 0)
      ctx.lineTo(BOARD_WIDTH - 1, BOARD_HEIGHT)
      ctx.stroke()

      const grid = displayGridRef.current
      const ceilingDrops = displayCeilingDropsRef.current
      const ceilingY = getCeilingY(ceilingDrops)
      const dangerY = getDangerLineY(gameRef.current.loseRow)

      // Ceiling bar
      if (ceilingY > 0) {
        const roofGrad = ctx.createLinearGradient(0, 0, 0, ceilingY)
        roofGrad.addColorStop(0, isDark ? '#334155' : '#cbd5e1')
        roofGrad.addColorStop(1, isDark ? '#475569' : '#94a3b8')
        ctx.fillStyle = roofGrad
        ctx.fillRect(0, 0, BOARD_WIDTH, ceilingY)
        // subtle hazard stripes
        ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.45)'
        ctx.lineWidth = 2
        for (let sx = -ceilingY; sx < BOARD_WIDTH + ceilingY; sx += 18) {
          ctx.beginPath()
          ctx.moveTo(sx, 0)
          ctx.lineTo(sx + ceilingY * 0.5, ceilingY)
          ctx.stroke()
        }
      }

      // Danger line
      ctx.save()
      ctx.setLineDash([7, 6])
      ctx.strokeStyle = isDark ? 'rgba(248,113,113,0.65)' : 'rgba(239,68,68,0.58)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(0, dangerY)
      ctx.lineTo(BOARD_WIDTH, dangerY)
      ctx.stroke()
      ctx.restore()

      // Draw grid bubbles
      const showSym = showSymbolsRef.current
      for (let r = 0; r < grid.length; r++) {
        const row = grid[r]
        for (let c = 0; c < row.length; c++) {
          const color = row[c]
          if (color === null) continue
          const center = getCellCenter(r, c, ceilingDrops)
          drawBubble(ctx, center.x, center.y, BUBBLE_RADIUS, color, showSym)
        }
      }

      // Draw aiming trajectory preview (only when playing & no projectile in flight)
      const currentGame = gameRef.current
      if (currentGame.status === 'playing' && !projectileRef.current) {
        const traj = traceShotPath(currentGame, aimAngleRef.current, 2)
        if (traj.valid && traj.points.length >= 2) {
          const palette = BUBBLE_PALETTE[currentGame.currentColor]
          ctx.save()
          ctx.setLineDash([5, 7])
          ctx.lineWidth = 2.2
          ctx.lineCap = 'round'
          ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.55)' : 'rgba(51,65,85,0.42)'
          ctx.beginPath()
          ctx.moveTo(traj.points[0].x, traj.points[0].y)
          for (let i = 1; i < traj.points.length; i++) {
            ctx.lineTo(traj.points[i].x, traj.points[i].y)
          }
          ctx.stroke()
          ctx.restore()

          // Ghost landing ring
          if (traj.landingCell) {
            const lc = getCellCenter(
              traj.landingCell.row,
              traj.landingCell.col,
              currentGame.ceilingDrops
            )
            ctx.save()
            ctx.beginPath()
            ctx.arc(lc.x, lc.y, BUBBLE_RADIUS - 2, 0, Math.PI * 2)
            ctx.strokeStyle = palette.fill
            ctx.globalAlpha = 0.65
            ctx.lineWidth = 2
            ctx.setLineDash([4, 4])
            ctx.stroke()
            ctx.restore()
          }
        }
      }

      // Draw shooter turret base
      ctx.save()
      ctx.beginPath()
      ctx.arc(SHOOTER_ORIGIN.x, SHOOTER_ORIGIN.y, 32, Math.PI, 0, false)
      ctx.fillStyle = isDark ? 'rgba(51,65,85,0.85)' : 'rgba(203,213,225,0.85)'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = isDark ? '#64748b' : '#94a3b8'
      ctx.stroke()

      // Turret barrel
      ctx.translate(SHOOTER_ORIGIN.x, SHOOTER_ORIGIN.y)
      ctx.rotate(aimAngleRef.current + Math.PI / 2)
      ctx.fillStyle = isDark ? '#94a3b8' : '#475569'
      ctx.beginPath()
      ctx.roundRect(-6, -42, 12, 34, 6)
      ctx.fill()
      ctx.restore()

      // Active flying projectile or chambered bubble
      if (projectileRef.current) {
        const p = projectileRef.current
        const pos = samplePolyline(p.points, p.segLengths, p.traveled)
        drawBubble(ctx, pos.x, pos.y, BUBBLE_RADIUS, p.color, showSym)
      } else if (currentGame.status === 'playing') {
        drawBubble(
          ctx,
          SHOOTER_ORIGIN.x,
          SHOOTER_ORIGIN.y,
          BUBBLE_RADIUS,
          currentGame.currentColor,
          showSym
        )
      }

      // Next bubble mini preview on bottom-left corner of shooter deck
      drawBubble(
        ctx,
        SHOOTER_ORIGIN.x - 66,
        SHOOTER_ORIGIN.y + 8,
        13,
        currentGame.nextColor,
        showSym,
        0.95
      )

      // Falling dropped bubbles
      for (const b of fallingRef.current) {
        const alpha = Math.max(0, 1 - b.life / b.maxLife)
        drawBubble(ctx, b.x, b.y, BUBBLE_RADIUS, b.color, showSym, alpha)
      }

      // Pop particles
      for (const p of particlesRef.current) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife)
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.fillStyle = BUBBLE_PALETTE[p.color].highlight
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Floating score popups
      for (const f of floatingScoresRef.current) {
        const alpha = Math.max(0, 1 - f.life / f.maxLife)
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.font = '700 18px Inter, system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillStyle = isDark ? '#fef08a' : '#b45309'
        ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.9)'
        ctx.lineWidth = 3.5
        ctx.strokeText(f.text, f.x, f.y)
        ctx.fillText(f.text, f.x, f.y)
        ctx.restore()
      }

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [commitShotVisuals])

  const remainingBubbles = useMemo(() => countBubbles(game.grid), [game.grid])
  const dropsLeft =
    game.ceilingDropShots > 0 ? Math.max(1, game.ceilingDropShots - game.shotsWithoutPop) : 0
  const hasNextLevel = game.level < LEVEL_DEFINITIONS.length

  return (
    <ToolPage>
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Privacy Notice */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{copy.privacyBadge}</span>
          </div>
          <p className="text-emerald-800/90 dark:text-emerald-300/90">{copy.privacyNote}</p>
        </div>

        {/* Main Game Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,480px)_1fr]">
          {/* Canvas Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-gray-600 dark:text-gray-300">
                <Crosshair className="h-3.5 w-3.5 text-indigo-500" />
                <span>{statusMessage}</span>
              </div>
              <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {copy.levelNames[game.level] ?? `L${game.level}`}
              </span>
            </div>

            <div className="relative mx-auto w-full max-w-[440px] overflow-hidden rounded-xl border border-gray-200 shadow-inner dark:border-gray-700">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label={copy.canvasAria(game.score, remainingBubbles, statusMessage)}
                className="block aspect-[440/560] w-full cursor-crosshair touch-none select-none"
                onMouseMove={e => {
                  updateAimFromClientPoint(e.clientX, e.clientY)
                }}
                onMouseDown={e => {
                  if (e.button !== 0) return
                  const angle = updateAimFromClientPoint(e.clientX, e.clientY)
                  if (angle !== null) fireShot(angle)
                }}
                onTouchStart={e => {
                  if (e.touches.length === 0) return
                  isPointerDownRef.current = true
                  const t = e.touches[0]
                  updateAimFromClientPoint(t.clientX, t.clientY)
                }}
                onTouchMove={e => {
                  if (!isPointerDownRef.current || e.touches.length === 0) return
                  const t = e.touches[0]
                  updateAimFromClientPoint(t.clientX, t.clientY)
                }}
                onTouchEnd={e => {
                  if (!isPointerDownRef.current) return
                  isPointerDownRef.current = false
                  const t = e.changedTouches[0]
                  if (t) {
                    const angle = updateAimFromClientPoint(t.clientX, t.clientY)
                    fireShot(angle ?? undefined)
                  }
                }}
              />

              {/* Win / Loss Overlay */}
              {game.status !== 'playing' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 p-6 text-center backdrop-blur-sm">
                  <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-white/95 p-6 shadow-2xl dark:bg-gray-900/95">
                    {game.status === 'won' ? (
                      <Trophy className="mx-auto mb-3 h-10 w-10 text-amber-500" />
                    ) : (
                      <Sparkles className="mx-auto mb-3 h-10 w-10 text-rose-500" />
                    )}
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {game.status === 'won' ? copy.wonTitle : copy.lostTitle}
                    </h3>
                    <p className="mt-1.5 text-sm text-gray-600 dark:text-gray-300">
                      {game.status === 'won'
                        ? copy.wonDesc(game.score, game.shots, game.droppedTotal)
                        : copy.lostDesc(game.score, remainingBubbles)}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      {game.status === 'won' && hasNextLevel && (
                        <button
                          type="button"
                          onClick={() => handleSelectLevel(game.level + 1)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
                        >
                          {copy.nextLevelBtn}
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRestart}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
                      >
                        <RotateCcw className="h-4 w-4" />
                        {copy.playAgainBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-2.5 text-center text-xs text-gray-500 dark:text-gray-400">
              {copy.fireHint}
            </p>
          </div>

          {/* Right Controls & Stats Column */}
          <div className="space-y-4">
            {/* Bubble Chamber & Quick Actions */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      {copy.currentLabel}
                    </span>
                    <BubbleSwatch color={game.currentColor} showSymbols={showSymbols} />
                  </div>
                  <button
                    type="button"
                    onClick={handleSwap}
                    disabled={game.status !== 'playing'}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    {copy.swapBtn}
                  </button>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      {copy.nextLabel}
                    </span>
                    <div className="scale-90 opacity-90">
                      <BubbleSwatch color={game.nextColor} showSymbols={showSymbols} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSymbols(v => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      showSymbols
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Shapes className="h-3.5 w-3.5" />
                    {copy.symbolsBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {copy.restartBtn}
                  </button>
                </div>
              </div>

              {/* Level Picker */}
              <div className="mt-4 border-t border-gray-100 pt-3.5 dark:border-gray-800">
                <span className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-400">
                  {copy.levelLabel}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {LEVEL_DEFINITIONS.map(def => {
                    const active = game.level === def.id
                    return (
                      <button
                        key={def.id}
                        type="button"
                        onClick={() => handleSelectLevel(def.id)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                        }`}
                      >
                        {copy.levelNames[def.id]}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Score & Stats Grid */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-gray-900 dark:text-white">
                    {game.score}
                  </div>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-3 dark:bg-amber-950/30">
                  <div className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
                    <Award className="h-3.5 w-3.5" />
                    {copy.bestScoreLabel}
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold text-amber-800 dark:text-amber-200">
                    {sessionStats.bestScore}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.remainingLabel}
                  </div>
                  <div className="mt-1 font-mono text-xl font-semibold text-gray-900 dark:text-white">
                    {remainingBubbles}
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800/70">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.shotsLabel}</div>
                  <div className="mt-1 font-mono text-xl font-semibold text-gray-900 dark:text-white">
                    {game.shots}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-gray-100 pt-3 text-xs dark:border-gray-800">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">{copy.ceilingDropLabel}</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {game.ceilingDropShots > 0
                      ? copy.ceilingDropValue(dropsLeft)
                      : copy.ceilingOffLabel}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">{copy.comboLabel}</span>
                  <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                    {game.combo} / {copy.maxComboLabel} {game.maxCombo}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">{copy.poppedLabel}</span>
                  <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                    {game.poppedTotal}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">{copy.droppedLabel}</span>
                  <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                    {game.droppedTotal}
                  </span>
                </div>
                <div className="col-span-2 flex items-center justify-between pt-1">
                  <span className="text-gray-500 dark:text-gray-400">
                    {copy.winsLabel}: <strong className="font-mono text-gray-800 dark:text-gray-200">{sessionStats.wins}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSessionStats({ bestScore: 0, wins: 0 })}
                    className="text-[11px] text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    {copy.sessionResetBtn}
                  </button>
                </div>
              </div>
            </div>

            {/* Controls Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-2.5 text-sm font-semibold text-gray-900 dark:text-white">
                {copy.controlsTitle}
              </h3>
              <dl className="space-y-1.5 text-xs">
                {copy.controls.map(item => (
                  <div key={item.key} className="flex items-center justify-between gap-2">
                    <dt className="shrink-0 rounded border border-gray-200 bg-gray-50 px-2 py-0.5 font-mono text-[11px] text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                      {item.key}
                    </dt>
                    <dd className="text-right text-gray-600 dark:text-gray-400">{item.desc}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* How to Play Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                <Info className="h-4 w-4 text-indigo-500" />
                {copy.howToTitle}
              </h3>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                {copy.howToItems.map(line => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
