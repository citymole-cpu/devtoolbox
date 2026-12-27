import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Footprints,
  HelpCircle,
  Image as ImageIcon,
  Info,
  Lightbulb,
  Puzzle,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Star,
  Timer,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  DIFFICULTIES,
  SCENES,
  applyHint,
  calculateScore,
  cancelDrag,
  countLockedPieces,
  createEmptyBestRecords,
  createInitialState,
  dropPiece,
  formatDuration,
  getDifficultyConfig,
  getSceneDefinition,
  hitTestPiece,
  moveDrag,
  shuffleUnplaced,
  startDrag,
  tickElapsed,
  updateBestRecords,
  type BestRecords,
  type DifficultyId,
  type JigsawGameState,
  type JigsawPiece,
  type SceneId,
  type SupportedLocale,
} from '../../lib/jigsawPuzzleGame'
import { renderProceduralScene, tracePiecePath } from '../../lib/jigsawSceneRenderer'

interface SparkleParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  radius: number
}

interface PageCopy {
  privacyBadge: string
  privacyNote: string
  sceneLabel: string
  difficultyLabel: string
  piecesUnit: (n: number) => string
  progressLabel: string
  movesLabel: string
  timeLabel: string
  scoreLabel: string
  bestLabel: string
  bestEmpty: string
  previewOn: string
  previewOff: string
  hintBtn: string
  shuffleBtn: string
  restartBtn: string
  soundOn: string
  soundOff: string
  resetBestBtn: string
  trayCaption: string
  boardCaption: string
  snapHintBadge: string
  referenceTitle: string
  statusIdle: string
  statusPlaying: string
  statusCompleted: string
  victoryTitle: string
  victorySubtitle: (scene: string, diff: string) => string
  newRecordBadge: string
  playAgainBtn: string
  nextSceneBtn: string
  breakdownTitle: string
  bdBase: string
  bdCompletion: string
  bdSpeed: string
  bdEfficiency: string
  bdHintPenalty: string
  bdTotal: string
  hintsUsedLabel: string
  controlsHint: string
  bestRecordsTitle: string
  howToTitle: string
  howToItems: string[]
  canvasAria: string
  scenePreviewAlt: (scene: string) => string
}

const COPY: Record<SupportedLocale, PageCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '图案生成、拼块裁切、拖拽吸附与计分全部在浏览器本地 Canvas 中完成，零网络请求、不使用他人图片。本页最佳成绩仅保存在当前页面内存中，不写入 localStorage，刷新即重置。',
    sceneLabel: '选择图案',
    difficultyLabel: '难度档位',
    piecesUnit: n => `${n} 块`,
    progressLabel: '已拼合',
    movesLabel: '步数',
    timeLabel: '用时',
    scoreLabel: '当前得分',
    bestLabel: '本页最佳',
    bestEmpty: '暂无',
    previewOn: '隐藏原图',
    previewOff: '原图预览',
    hintBtn: '提示一块',
    shuffleBtn: '打乱余块',
    restartBtn: '重新开始',
    soundOn: '音效开',
    soundOff: '音效关',
    resetBestBtn: '清空最佳',
    trayCaption: '待拼区（拖拽任意拼块至上方画框）',
    boardCaption: '拼图画板（靠近正确位置自动吸附高亮）',
    snapHintBadge: '松手即可吸附',
    referenceTitle: '原图参考',
    statusIdle: '从下方待拼区拖动任意拼块到画板开始计时',
    statusPlaying: '拼图进行中：拖动拼块至正确位置松手即可吸附锁定',
    statusCompleted: '恭喜！你已完整拼出整幅图案！',
    victoryTitle: '拼图完成！',
    victorySubtitle: (scene, diff) => `${scene} · ${diff}`,
    newRecordBadge: '本页新纪录',
    playAgainBtn: '再玩一局',
    nextSceneBtn: '换一幅图',
    breakdownTitle: '得分明细',
    bdBase: '拼块基础分',
    bdCompletion: '通关奖励',
    bdSpeed: '速度加成',
    bdEfficiency: '效率加成',
    bdHintPenalty: '提示扣分',
    bdTotal: '总得分',
    hintsUsedLabel: '提示次数',
    controlsHint: '鼠标 / 触屏拖拽拼块；快捷键：P 切换原图预览 · H 提示一块 · S 打乱余块 · R 重开 · Esc 取消拖动',
    bestRecordsTitle: '本页各难度最佳',
    howToTitle: '玩法说明',
    howToItems: [
      '全部 5 幅图案均由 Canvas 程序实时矢量绘制，色彩层次分明、无外部图片依赖。',
      '相邻拼块的凹凸卡口严格互补，所有外边界保持平直，可先拼四角和边框降低难度。',
      '拖动拼块靠近正确落点时会出现金色/绿色吸附高亮框，此时松手即可精准锁定。',
      '开启「原图预览」会在画板底部显示半透明参照图，并在旁侧展示高清小图对照。',
      '可将暂未确定位置的拼块先停放在画板空白处，或随时点「打乱余块」整理下方待拼区。',
    ],
    canvasAria: '互动拼图画布，可拖拽拼块至上方画板拼合',
    scenePreviewAlt: scene => `${scene} 原图参考预览`,
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote:
      'Procedural artwork, jigsaw slicing, drag-and-snap physics, and scoring run entirely in your browser Canvas with zero network requests or third-party images. Best scores stay in page memory only (no localStorage) and reset on refresh.',
    sceneLabel: 'Artwork Scene',
    difficultyLabel: 'Difficulty',
    piecesUnit: n => `${n} pcs`,
    progressLabel: 'Matched',
    movesLabel: 'Moves',
    timeLabel: 'Time',
    scoreLabel: 'Score',
    bestLabel: 'Session Best',
    bestEmpty: 'None',
    previewOn: 'Hide Preview',
    previewOff: 'Show Preview',
    hintBtn: 'Hint (+1)',
    shuffleBtn: 'Shuffle Tray',
    restartBtn: 'Restart',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
    resetBestBtn: 'Clear Best',
    trayCaption: 'Piece Tray (drag any piece onto the board above)',
    boardCaption: 'Puzzle Board (magnetic snap highlight near target)',
    snapHintBadge: 'Release to snap',
    referenceTitle: 'Reference Image',
    statusIdle: 'Drag any piece from the tray onto the board to start the timer',
    statusPlaying: 'In progress: drop pieces near their matching spot to snap & lock',
    statusCompleted: 'Congratulations! You completed the puzzle!',
    victoryTitle: 'Puzzle Complete!',
    victorySubtitle: (scene, diff) => `${scene} · ${diff}`,
    newRecordBadge: 'New Session Best',
    playAgainBtn: 'Play Again',
    nextSceneBtn: 'Next Scene',
    breakdownTitle: 'Score Breakdown',
    bdBase: 'Piece Base',
    bdCompletion: 'Completion Bonus',
    bdSpeed: 'Speed Bonus',
    bdEfficiency: 'Efficiency Bonus',
    bdHintPenalty: 'Hint Penalty',
    bdTotal: 'Total Score',
    hintsUsedLabel: 'Hints Used',
    controlsHint: 'Drag with mouse or touch. Shortcuts: P Preview · H Hint · S Shuffle · R Restart · Esc Cancel drag',
    bestRecordsTitle: 'Session Best by Difficulty',
    howToTitle: 'How to Play',
    howToItems: [
      'All 5 scenes are procedurally rendered on Canvas with vivid contrast and zero external images.',
      'Adjacent interlocking tabs are mathematically complementary with flat outer border edges.',
      'Move a piece near its true position to trigger the glowing snap highlight, then release to lock.',
      'Toggle "Show Preview" for a translucent board ghost overlay plus a crisp side reference card.',
      'You can park loose pieces anywhere on the board or click "Shuffle Tray" to reorganize remaining pieces.',
    ],
    canvasAria: 'Interactive jigsaw puzzle canvas. Drag pieces onto the board to assemble the picture.',
    scenePreviewAlt: scene => `Reference preview for ${scene}`,
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・送信／保存なし',
    privacyNote:
      'イラスト生成・ピース分割・ドラッグ吸着・採点はすべてブラウザ内の Canvas で完結し、通信や外部画像は一切使用しません。ベスト記録はページ内メモリのみに保持され、localStorage には保存されません。',
    sceneLabel: '絵柄を選択',
    difficultyLabel: '難易度',
    piecesUnit: n => `${n} ピース`,
    progressLabel: '完成数',
    movesLabel: '手数',
    timeLabel: '時間',
    scoreLabel: 'スコア',
    bestLabel: '今回ベスト',
    bestEmpty: 'なし',
    previewOn: '見本を隠す',
    previewOff: '見本を表示',
    hintBtn: 'ヒント1枚',
    shuffleBtn: 'シャッフル',
    restartBtn: 'やり直す',
    soundOn: '効果音ON',
    soundOff: '効果音OFF',
    resetBestBtn: '記録消去',
    trayCaption: 'ピーストレイ（上のボードへドラッグ）',
    boardCaption: 'パズルボード（正解付近で自動吸着ハイライト）',
    snapHintBadge: '離すと吸着します',
    referenceTitle: '完成見本',
    statusIdle: 'トレイからピースをドラッグして開始するとタイマーが動きます',
    statusPlaying: 'プレイ中：正しい位置の近くで離すとピタッと吸着して固定されます',
    statusCompleted: 'おめでとうございます！パズルが完成しました！',
    victoryTitle: 'パズル完成！',
    victorySubtitle: (scene, diff) => `${scene} · ${diff}`,
    newRecordBadge: '新記録達成',
    playAgainBtn: 'もう一度遊ぶ',
    nextSceneBtn: '次の絵柄へ',
    breakdownTitle: 'スコア内訳',
    bdBase: 'ピース基本点',
    bdCompletion: '完成ボーナス',
    bdSpeed: 'スピード加算',
    bdEfficiency: '効率ボーナス',
    bdHintPenalty: 'ヒント減点',
    bdTotal: '合計スコア',
    hintsUsedLabel: 'ヒント回数',
    controlsHint: 'マウス／タッチでドラッグ。ショートカット：P 見本 · H ヒント · S シャッフル · R リスタート · Esc キャンセル',
    bestRecordsTitle: '難易度別ベスト（本ページ内）',
    howToTitle: '遊び方',
    howToItems: [
      '全5種類の絵柄はすべて Canvas 上でリアルタイムにベクター描画されます。外部画像は使いません。',
      '隣り合う凹凸タブは厳密に噛み合う形状で、外周は直線なので四隅と枠から揃えるのがおすすめです。',
      '正解位置の近くに運ぶと光る吸着ガイドが表示され、離すと自動でロックされます。',
      '「見本を表示」を切り替えるとボードに薄いガイド画像と横の見本カードが表示されます。',
      '迷ったピースはボード上の空きスペースに仮置きでき、「シャッフル」でトレイを並べ替えられます。',
    ],
    canvasAria: 'インタラクティブなジグソーパズルキャンバス。ピースをドラッグして絵を完成させます。',
    scenePreviewAlt: scene => `${scene} の完成見本`,
  },
}

const SOURCE_SCALE = 2 // 1200x900 offscreen master image for crisp HiDPI pieces

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export default function JigsawPuzzleGame() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [sceneId, setSceneId] = useState<SceneId>('sunset-mountains')
  const [difficultyId, setDifficultyId] = useState<DifficultyId>('medium')
  const [gameState, setGameState] = useState<JigsawGameState>(() =>
    createInitialState('sunset-mountains', 'medium')
  )
  const [bestRecords, setBestRecords] = useState<BestRecords>(() => createEmptyBestRecords())
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('')
  const [pulsePiece, setPulsePiece] = useState<{ id: number; until: number } | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const particlesRef = useRef<SparkleParticle[]>([])
  const gameStateRef = useRef<JigsawGameState>(gameState)
  const activePointerIdRef = useRef<number | null>(null)
  const lastFrameRef = useRef<number>(0)
  const recordSavedRef = useRef<boolean>(false)

  gameStateRef.current = gameState

  const playTone = useCallback(
    (type: 'pickup' | 'snap' | 'return' | 'win') => {
      if (!soundEnabled) return
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioCtor) return
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtor()
        }
        const ctx = audioCtxRef.current
        if (ctx.state === 'suspended') {
          void ctx.resume()
        }
        const now = ctx.currentTime

        const note = (freq: number, start: number, dur: number, gainPeak: number, wave: OscillatorType = 'sine') => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = wave
          osc.frequency.setValueAtTime(freq, now + start)
          gain.gain.setValueAtTime(0.0001, now + start)
          gain.gain.exponentialRampToValueAtTime(gainPeak, now + start + 0.015)
          gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(now + start)
          osc.stop(now + start + dur + 0.02)
        }

        if (type === 'pickup') {
          note(390, 0, 0.06, 0.04, 'triangle')
        } else if (type === 'snap') {
          note(587.33, 0, 0.09, 0.07, 'sine')
          note(880, 0.045, 0.14, 0.06, 'sine')
        } else if (type === 'return') {
          note(260, 0, 0.07, 0.03, 'triangle')
        } else if (type === 'win') {
          note(523.25, 0, 0.18, 0.08, 'sine')
          note(659.25, 0.1, 0.18, 0.08, 'sine')
          note(783.99, 0.2, 0.22, 0.08, 'sine')
          note(1046.5, 0.32, 0.42, 0.09, 'triangle')
        }
      } catch {
        // Ignore audio errors when autoplay policies restrict AudioContext
      }
    },
    [soundEnabled]
  )

  const spawnBurst = useCallback((cx: number, cy: number, count: number, palette: string[]) => {
    const list = particlesRef.current
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2
      const spd = 40 + Math.random() * 140
      list.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.4,
        color: palette[i % palette.length],
        radius: 2 + Math.random() * 3.5,
      })
    }
  }, [])

  // Render procedural offscreen artwork whenever scene changes
  useEffect(() => {
    const offscreen = document.createElement('canvas')
    const metrics = gameStateRef.current.metrics
    renderProceduralScene(
      offscreen,
      sceneId,
      metrics.boardWidth * SOURCE_SCALE,
      metrics.boardHeight * SOURCE_SCALE
    )
    sourceCanvasRef.current = offscreen
    setPreviewDataUrl(offscreen.toDataURL('image/png'))
  }, [sceneId])

  // Track completion and update session-only best record once per game
  useEffect(() => {
    if (gameState.status === 'completed' && !recordSavedRef.current) {
      recordSavedRef.current = true
      setBestRecords(prev => {
        const res = updateBestRecords(prev, gameState)
        setIsNewRecord(res.isNewRecord)
        return res.records
      })
    } else if (gameState.status !== 'completed') {
      recordSavedRef.current = false
    }
  }, [gameState])

  // Timer tick while playing
  useEffect(() => {
    if (gameState.status !== 'playing') return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const dt = now - last
      last = now
      setGameState(prev => tickElapsed(prev, dt))
    }, 250)
    return () => window.clearInterval(timer)
  }, [gameState.status])

  const startNewGame = useCallback(
    (nextScene: SceneId = sceneId, nextDifficulty: DifficultyId = difficultyId) => {
      activePointerIdRef.current = null
      particlesRef.current = []
      recordSavedRef.current = false
      setIsNewRecord(false)
      setPulsePiece(null)
      setSceneId(nextScene)
      setDifficultyId(nextDifficulty)
      setGameState(createInitialState(nextScene, nextDifficulty))
    },
    [sceneId, difficultyId]
  )

  const handleHint = useCallback(() => {
    const current = gameStateRef.current
    if (current.status === 'completed') return
    const outcome = applyHint(current)
    if (outcome.result === 'invalid') return
    setGameState(outcome.state)
    const piece = outcome.state.pieces.find(p => p.id === outcome.pieceId)
    if (piece) {
      const { metrics } = outcome.state
      const cx = piece.targetX + metrics.pieceWidth / 2
      const cy = piece.targetY + metrics.pieceHeight / 2
      setPulsePiece({ id: piece.id, until: performance.now() + 550 })
      if (outcome.result === 'completed') {
        playTone('win')
        spawnBurst(
          metrics.boardX + metrics.boardWidth / 2,
          metrics.boardY + metrics.boardHeight / 2,
          44,
          ['#facc15', '#38bdf8', '#f472b6', '#34d399', '#fb923c']
        )
      } else {
        playTone('snap')
        spawnBurst(cx, cy, 14, ['#fde047', '#34d399', '#ffffff'])
      }
    }
  }, [playTone, spawnBurst])

  const handleShuffle = useCallback(() => {
    setGameState(prev => shuffleUnplaced(prev))
    playTone('return')
  }, [playTone])

  const handleNextScene = useCallback(() => {
    const idx = SCENES.findIndex(s => s.id === sceneId)
    const next = SCENES[(idx + 1) % SCENES.length].id
    startNewGame(next, difficultyId)
  }, [sceneId, difficultyId, startNewGame])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const key = e.key.toLowerCase()
      if (key === 'p') {
        setShowPreview(v => !v)
      } else if (key === 'h') {
        handleHint()
      } else if (key === 's') {
        handleShuffle()
      } else if (key === 'r') {
        startNewGame()
      } else if (key === 'escape') {
        activePointerIdRef.current = null
        setGameState(prev => cancelDrag(prev))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleHint, handleShuffle, startNewGame])

  // Convert DOM pointer event to logical Canvas coordinates
  const toLogicalCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    const state = gameStateRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    const x = ((clientX - rect.left) / rect.width) * state.metrics.canvasWidth
    const y = ((clientY - rect.top) / rect.height) * state.metrics.canvasHeight
    return { x, y }
  }, [])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const coords = toLogicalCoords(e.clientX, e.clientY)
      if (!coords) return
      const current = gameStateRef.current
      if (current.status === 'completed') return

      const hit = hitTestPiece(current, coords.x, coords.y)
      if (!hit) return

      e.preventDefault()
      activePointerIdRef.current = e.pointerId
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore capture error
      }
      const next = startDrag(current, hit.id, coords.x, coords.y)
      setGameState(next)
      playTone('pickup')
    },
    [toLogicalCoords, playTone]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return
      const coords = toLogicalCoords(e.clientX, e.clientY)
      if (!coords) return
      e.preventDefault()
      setGameState(prev => moveDrag(prev, coords.x, coords.y))
    },
    [toLogicalCoords]
  )

  const finishDrag = useCallback(
    (pointerId: number, clientX?: number, clientY?: number) => {
      if (activePointerIdRef.current !== pointerId) return
      activePointerIdRef.current = null
      const current = gameStateRef.current
      const coords =
        clientX !== undefined && clientY !== undefined
          ? toLogicalCoords(clientX, clientY)
          : null

      const outcome = coords
        ? dropPiece(current, coords.x, coords.y)
        : dropPiece(current)

      if (outcome.result === 'invalid') {
        setGameState(prev => cancelDrag(prev))
        return
      }
      setGameState(outcome.state)

      const { metrics } = outcome.state
      if (outcome.result === 'snapped' || outcome.result === 'completed') {
        const piece = outcome.state.pieces.find(p => p.id === outcome.pieceId)
        if (piece) {
          setPulsePiece({ id: piece.id, until: performance.now() + 500 })
          spawnBurst(
            piece.targetX + metrics.pieceWidth / 2,
            piece.targetY + metrics.pieceHeight / 2,
            outcome.result === 'completed' ? 28 : 12,
            ['#fde047', '#34d399', '#38bdf8', '#ffffff']
          )
        }
        if (outcome.result === 'completed') {
          playTone('win')
          spawnBurst(
            metrics.boardX + metrics.boardWidth / 2,
            metrics.boardY + metrics.boardHeight / 2,
            40,
            ['#facc15', '#f472b6', '#38bdf8', '#34d399', '#fb923c']
          )
        } else {
          playTone('snap')
        }
      } else if (outcome.result === 'returned') {
        playTone('return')
      }
    },
    [toLogicalCoords, playTone, spawnBurst]
  )

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      finishDrag(e.pointerId, e.clientX, e.clientY)
    },
    [finishDrag]
  )

  const handlePointerCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return
    activePointerIdRef.current = null
    setGameState(prev => cancelDrag(prev))
  }, [])

  // Main Canvas draw loop
  useEffect(() => {
    let rafId = 0

    const drawPiece = (
      ctx: CanvasRenderingContext2D,
      piece: JigsawPiece,
      state: JigsawGameState,
      source: HTMLCanvasElement,
      isDragging: boolean,
      isSnapTarget: boolean,
      pulseStrength: number
    ) => {
      const { metrics } = state
      const scale = piece.locked || piece.onBoard || isDragging ? 1 : metrics.trayScale
      const pw = metrics.pieceWidth
      const ph = metrics.pieceHeight
      const tab = metrics.tabDepth

      ctx.save()
      ctx.translate(piece.x, piece.y)
      if (scale !== 1) {
        ctx.scale(scale, scale)
      }

      if (!piece.locked) {
        ctx.shadowColor = isDragging ? 'rgba(15,23,42,0.42)' : 'rgba(15,23,42,0.24)'
        ctx.shadowBlur = isDragging ? 16 : 6
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = isDragging ? 8 : 3
      }

      tracePiecePath(ctx, pw, ph, piece.edges, tab)
      ctx.save()
      ctx.fillStyle = '#1e293b'
      ctx.fill()
      ctx.restore()

      // Remove drop shadow before clipping & drawing artwork
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0

      ctx.save()
      tracePiecePath(ctx, pw, ph, piece.edges, tab)
      ctx.clip()
      ctx.drawImage(
        source,
        -piece.col * pw,
        -piece.row * ph,
        metrics.boardWidth,
        metrics.boardHeight
      )

      // Subtle bevel tint on unlocked pieces for crisp tactile separation
      if (!piece.locked) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)'
        ctx.fillRect(-tab, -tab, pw + tab * 2, ph * 0.25 + tab)
      }

      // Snap flash highlight pulse
      if (pulseStrength > 0) {
        ctx.fillStyle = `rgba(253, 224, 71, ${pulseStrength * 0.45})`
        ctx.fillRect(-tab, -tab, pw + tab * 2, ph + tab * 2)
      }
      ctx.restore()

      // Edge stroke
      tracePiecePath(ctx, pw, ph, piece.edges, tab)
      if (isDragging && isSnapTarget) {
        ctx.strokeStyle = '#10b981'
        ctx.lineWidth = 3
      } else if (isDragging) {
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 2.4
      } else if (piece.locked) {
        ctx.strokeStyle = state.status === 'completed' ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.22)'
        ctx.lineWidth = 0.8
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.72)'
        ctx.lineWidth = 1.6 / Math.max(scale, 0.45)
      }
      ctx.stroke()

      ctx.restore()
    }

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current
      const source = sourceCanvasRef.current
      const state = gameStateRef.current
      if (!canvas || !source) {
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      const dt = lastFrameRef.current > 0 ? Math.min((now - lastFrameRef.current) / 1000, 0.05) : 0.016
      lastFrameRef.current = now

      const { metrics } = state
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.round(metrics.canvasWidth * dpr)
      const targetH = Math.round(metrics.canvasHeight * dpr)
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      ctx.save()
      ctx.scale(dpr, dpr)

      const isDark = document.documentElement.classList.contains('dark')
      // Workspace backdrop
      ctx.fillStyle = isDark ? '#0f172a' : '#f1f5f9'
      ctx.fillRect(0, 0, metrics.canvasWidth, metrics.canvasHeight)

      // Board outer frame
      ctx.save()
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)'
      ctx.shadowBlur = 12
      ctx.shadowOffsetY = 4
      drawRoundedRect(ctx, metrics.boardX - 6, metrics.boardY - 6, metrics.boardWidth + 12, metrics.boardHeight + 12, 12)
      ctx.fillStyle = isDark ? '#1e293b' : '#cbd5e1'
      ctx.fill()
      ctx.restore()

      // Board inner surface
      ctx.fillStyle = isDark ? '#020617' : '#e2e8f0'
      ctx.fillRect(metrics.boardX, metrics.boardY, metrics.boardWidth, metrics.boardHeight)

      // Optional translucent ghost preview overlay
      if (showPreview && state.status !== 'completed') {
        ctx.save()
        ctx.globalAlpha = isDark ? 0.28 : 0.34
        ctx.drawImage(source, metrics.boardX, metrics.boardY, metrics.boardWidth, metrics.boardHeight)
        ctx.restore()
      }

      // Faint jigsaw target slot grid on board
      if (state.status !== 'completed') {
        ctx.save()
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(51,65,85,0.22)'
        ctx.lineWidth = 1
        for (const p of state.pieces) {
          if (p.locked) continue
          ctx.save()
          ctx.translate(p.targetX, p.targetY)
          tracePiecePath(ctx, metrics.pieceWidth, metrics.pieceHeight, p.edges, metrics.tabDepth)
          ctx.stroke()
          ctx.restore()
        }
        ctx.restore()
      }

      // Tray panel background
      drawRoundedRect(ctx, metrics.trayX, metrics.trayY, metrics.trayWidth, metrics.trayHeight, 12)
      ctx.fillStyle = isDark ? '#1e293b' : '#e2e8f0'
      ctx.fill()
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.24)' : 'rgba(100,116,139,0.28)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Small tray caption label in top margin gap
      ctx.fillStyle = isDark ? '#94a3b8' : '#475569'
      ctx.font = '600 11px Inter, system-ui, sans-serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(copy.trayCaption, metrics.trayX + 4, metrics.trayY - 11)

      // Subtle slot boxes in tray for visual order
      for (let i = 0; i < state.pieces.length; i++) {
        const col = i % metrics.trayCols
        const row = Math.floor(i / metrics.trayCols)
        const cx = metrics.trayX + 14 + col * metrics.trayCellWidth
        const cy = metrics.trayY + 14 + row * metrics.trayCellHeight
        drawRoundedRect(ctx, cx + 3, cy + 3, metrics.trayCellWidth - 6, metrics.trayCellHeight - 6, 8)
        ctx.fillStyle = isDark ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.55)'
        ctx.fill()
      }

      // 1) Draw locked pieces first (seamless picture assembly)
      for (const p of state.pieces) {
        if (!p.locked) continue
        const pulse =
          pulsePiece && pulsePiece.id === p.id && now < pulsePiece.until
            ? (pulsePiece.until - now) / 500
            : 0
        drawPiece(ctx, p, state, source, false, false, pulse)
      }

      // 2) Draw glowing snap target outline when hovering near true slot
      const drag = state.drag
      if (drag && drag.snapPreview) {
        const dragged = state.pieces.find(p => p.id === drag.pieceId)
        if (dragged) {
          ctx.save()
          ctx.translate(dragged.targetX, dragged.targetY)
          tracePiecePath(ctx, metrics.pieceWidth, metrics.pieceHeight, dragged.edges, metrics.tabDepth)
          ctx.fillStyle = 'rgba(16, 185, 129, 0.28)'
          ctx.fill()
          ctx.strokeStyle = '#10b981'
          ctx.lineWidth = 3.2
          ctx.setLineDash([7, 5])
          ctx.stroke()
          ctx.restore()
        }
      }

      // 3) Draw unlocked non-dragged pieces sorted by zIndex
      const loose = state.pieces
        .filter(p => !p.locked && (!drag || p.id !== drag.pieceId))
        .sort((a, b) => a.zIndex - b.zIndex)
      for (const p of loose) {
        drawPiece(ctx, p, state, source, false, false, 0)
      }

      // 4) Draw actively dragged piece on top
      if (drag) {
        const dragged = state.pieces.find(p => p.id === drag.pieceId)
        if (dragged) {
          drawPiece(ctx, dragged, state, source, true, drag.snapPreview, 0)
          if (drag.snapPreview) {
            const label = copy.snapHintBadge
            ctx.save()
            ctx.font = '600 11px Inter, system-ui, sans-serif'
            const tw = ctx.measureText(label).width + 16
            const bx = Math.max(8, Math.min(metrics.canvasWidth - tw - 8, dragged.x + metrics.pieceWidth / 2 - tw / 2))
            const by = Math.max(8, dragged.y - 26)
            drawRoundedRect(ctx, bx, by, tw, 20, 10)
            ctx.fillStyle = '#059669'
            ctx.fill()
            ctx.fillStyle = '#ffffff'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(label, bx + tw / 2, by + 10)
            ctx.restore()
          }
        }
      }

      // 5) Update & render sparkle particles
      const alive: SparkleParticle[] = []
      for (const pt of particlesRef.current) {
        pt.life += dt
        if (pt.life >= pt.maxLife) continue
        pt.x += pt.vx * dt
        pt.y += pt.vy * dt
        pt.vy += 180 * dt
        const alpha = 1 - pt.life / pt.maxLife
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.fillStyle = pt.color
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        alive.push(pt)
      }
      particlesRef.current = alive

      ctx.restore()
      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [showPreview, copy.trayCaption, copy.snapHintBadge, pulsePiece])

  const lockedCount = useMemo(() => countLockedPieces(gameState), [gameState])
  const totalCount = gameState.pieces.length
  const progressPct = totalCount > 0 ? Math.round((lockedCount / totalCount) * 100) : 0
  const scoreBreakdown = useMemo(() => calculateScore(gameState), [gameState])
  const currentBest = bestRecords[difficultyId]
  const currentSceneDef = getSceneDefinition(sceneId)
  const currentDiffDef = getDifficultyConfig(difficultyId)
  const hasAnyBest = DIFFICULTIES.some(d => bestRecords[d.id] !== null)

  const statusText =
    gameState.status === 'completed'
      ? copy.statusCompleted
      : gameState.status === 'playing'
        ? copy.statusPlaying
        : copy.statusIdle

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-6xl mx-auto">
        {/* Privacy Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0">
            <div className="font-semibold">{copy.privacyBadge}</div>
            <p className="mt-0.5 text-emerald-800/90 dark:text-emerald-300/90 text-xs leading-relaxed">
              {copy.privacyNote}
            </p>
          </div>
        </div>

        {/* Scene & Difficulty Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
          <div className="lg:col-span-7 flex flex-col gap-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" />
              {copy.sceneLabel}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SCENES.map(s => {
                const active = s.id === sceneId
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => startNewGame(s.id, difficultyId)}
                    className={`group flex flex-col items-stretch gap-1.5 rounded-lg border p-1.5 text-left transition-all ${
                      active
                        ? 'border-brand-500 ring-2 ring-brand-500/30 bg-brand-50/60 dark:bg-brand-950/30'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-gray-50/60 dark:bg-gray-800/40'
                    }`}
                  >
                    <div
                      className="h-9 w-full rounded-md shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${s.previewGradient[0]}, ${s.previewGradient[1]}, ${s.previewGradient[2]})`,
                      }}
                    />
                    <span className="text-xs font-medium truncate text-gray-800 dark:text-gray-100">
                      {s.name[locale]}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <Puzzle className="w-3.5 h-3.5" />
              {copy.difficultyLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DIFFICULTIES.map(d => {
                const active = d.id === difficultyId
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => startNewGame(sceneId, d.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-500 text-white shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span>{d.label[locale]}</span>
                    <span className={active ? 'text-white/85' : 'text-gray-400'}>
                      {copy.piecesUnit(d.totalPieces)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* HUD Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              {copy.progressLabel}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-lg font-bold font-mono tabular-nums">
                {lockedCount}/{totalCount}
              </span>
              <span className="text-xs text-gray-400">{progressPct}%</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-sky-500" />
              {copy.movesLabel}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums">{gameState.moves}</div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Timer className="w-3.5 h-3.5 text-amber-500" />
              {copy.timeLabel}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums">
              {formatDuration(gameState.elapsedMs)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-violet-500" />
              {copy.scoreLabel}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums">
              {scoreBreakdown.totalScore}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3.5 py-2.5">
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              {copy.bestLabel}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums">
              {currentBest ? currentBest.score : copy.bestEmpty}
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreview(v => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                showPreview
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showPreview ? copy.previewOn : copy.previewOff}
            </button>

            <button
              type="button"
              onClick={handleHint}
              disabled={gameState.status === 'completed'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-sm font-medium hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 transition-colors"
            >
              <Lightbulb className="w-4 h-4" />
              {copy.hintBtn}
            </button>

            <button
              type="button"
              onClick={handleShuffle}
              disabled={gameState.status === 'completed'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors"
            >
              <Shuffle className="w-4 h-4" />
              {copy.shuffleBtn}
            </button>

            <button
              type="button"
              onClick={() => startNewGame()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {copy.restartBtn}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled(v => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-gray-400" />}
            {soundEnabled ? copy.soundOn : copy.soundOff}
          </button>
        </div>

        {/* Status Message */}
        <div
          className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium ${
            gameState.status === 'completed'
              ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
              : 'bg-gray-100 text-gray-700 dark:bg-gray-800/80 dark:text-gray-300'
          }`}
        >
          {gameState.status === 'completed' ? (
            <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
          ) : (
            <HelpCircle className="w-4 h-4 text-brand-500 flex-shrink-0" />
          )}
          <span>{statusText}</span>
        </div>

        {/* Main Workspace: Interactive Canvas + Optional Reference Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className={`${showPreview ? 'lg:col-span-9' : 'lg:col-span-12'} rounded-xl border border-gray-200 dark:border-gray-800 bg-slate-100 dark:bg-slate-900 p-2 sm:p-3 shadow-sm overflow-hidden`}>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5 px-1 flex items-center justify-between">
              <span>{copy.boardCaption}</span>
              <span className="font-mono">{currentSceneDef.name[locale]}</span>
            </div>
            <canvas
              ref={canvasRef}
              aria-label={copy.canvasAria}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              className="w-full h-auto block rounded-lg select-none cursor-grab active:cursor-grabbing touch-none"
            />
          </div>

          {showPreview && previewDataUrl && (
            <aside className="lg:col-span-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 shadow-sm flex flex-col gap-2">
              <div className="text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-between">
                <span>{copy.referenceTitle}</span>
                <span className="text-[11px] text-gray-400">{currentSceneDef.name[locale]}</span>
              </div>
              <img
                src={previewDataUrl}
                alt={copy.scenePreviewAlt(currentSceneDef.name[locale])}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                {currentSceneDef.description[locale]}
              </p>
            </aside>
          )}
        </div>

        {/* Victory Summary Panel */}
        {gameState.status === 'completed' && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 p-5 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Trophy className="w-6 h-6 text-amber-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {copy.victoryTitle}
                  </h2>
                  {isNewRecord && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                      {copy.newRecordBadge}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {copy.victorySubtitle(currentSceneDef.name[locale], currentDiffDef.label[locale])}
                </p>
                <div className="mt-2 flex items-center gap-1">
                  {[1, 2, 3].map(n => (
                    <Star
                      key={n}
                      className={`w-6 h-6 ${
                        n <= scoreBreakdown.stars
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startNewGame()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.playAgainBtn}
                </button>
                <button
                  type="button"
                  onClick={handleNextScene}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-100 text-sm font-semibold transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  {copy.nextSceneBtn}
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-amber-200 dark:border-amber-800/60">
              <div className="text-xs font-semibold text-amber-900 dark:text-amber-300 mb-2">
                {copy.breakdownTitle}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="rounded-lg bg-white/80 dark:bg-gray-900/60 p-2.5">
                  <div className="text-gray-500 dark:text-gray-400">{copy.bdBase}</div>
                  <div className="mt-0.5 font-mono font-bold text-sm">+{scoreBreakdown.baseScore}</div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-gray-900/60 p-2.5">
                  <div className="text-gray-500 dark:text-gray-400">{copy.bdCompletion}</div>
                  <div className="mt-0.5 font-mono font-bold text-sm">+{scoreBreakdown.completionBonus}</div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-gray-900/60 p-2.5">
                  <div className="text-gray-500 dark:text-gray-400">{copy.bdSpeed}</div>
                  <div className="mt-0.5 font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    +{scoreBreakdown.speedBonus}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-gray-900/60 p-2.5">
                  <div className="text-gray-500 dark:text-gray-400">{copy.bdEfficiency}</div>
                  <div className="mt-0.5 font-mono font-bold text-sm text-sky-600 dark:text-sky-400">
                    +{scoreBreakdown.efficiencyBonus}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 dark:bg-gray-900/60 p-2.5">
                  <div className="text-gray-500 dark:text-gray-400">
                    {copy.bdHintPenalty} ({gameState.hintsUsed})
                  </div>
                  <div className="mt-0.5 font-mono font-bold text-sm text-rose-600 dark:text-rose-400">
                    -{scoreBreakdown.hintPenalty}
                  </div>
                </div>
                <div className="rounded-lg bg-amber-500/20 dark:bg-amber-500/20 p-2.5 border border-amber-400/50">
                  <div className="text-amber-900 dark:text-amber-200 font-semibold">{copy.bdTotal}</div>
                  <div className="mt-0.5 font-mono font-bold text-base text-amber-900 dark:text-amber-100">
                    {scoreBreakdown.totalScore}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Controls Hint */}
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">{copy.controlsHint}</p>

        {/* Session Best Table */}
        {hasAnyBest && (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                {copy.bestRecordsTitle}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setBestRecords(createEmptyBestRecords())
                  setIsNewRecord(false)
                }}
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {copy.resetBestBtn}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {DIFFICULTIES.map(d => {
                const rec = bestRecords[d.id]
                return (
                  <div
                    key={d.id}
                    className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 px-3 py-2 text-xs"
                  >
                    <div className="font-medium text-gray-700 dark:text-gray-200">{d.label[locale]}</div>
                    {rec ? (
                      <div className="mt-1 font-mono text-gray-600 dark:text-gray-300 space-y-0.5">
                        <div className="font-bold text-amber-600 dark:text-amber-400">{rec.score}</div>
                        <div>
                          {formatDuration(rec.elapsedMs)} · {rec.moves} {copy.movesLabel}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1 text-gray-400">{copy.bestEmpty}</div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* How to Play */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-2">
            <Info className="w-4 h-4 text-brand-500" />
            {copy.howToTitle}
          </h3>
          <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5 leading-relaxed">
            {copy.howToItems.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
