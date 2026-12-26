import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Crosshair,
  Heart,
  Info,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOSS_WAVE,
  FIXED_STEP_MS,
  MAX_STEP_MS,
  TOTAL_WAVES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createGame,
  movePlayerTo,
  restartGame,
  startGame,
  stepGame,
  togglePause,
  type Enemy,
  type PowerUp,
  type SpaceShooterEvent,
  type SpaceShooterState,
  type SupportedLocale,
} from '../../lib/spaceShooter'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface FloatingText {
  x: number
  y: number
  vy: number
  life: number
  maxLife: number
  text: string
  color: string
}

interface Star {
  x: number
  y: number
  speed: number
  size: number
  alpha: number
  tint: string
}

interface HudSnapshot {
  score: number
  bestScore: number
  lives: number
  maxLives: number
  shield: boolean
  weaponLevel: number
  maxWeaponLevel: number
  wave: number
  totalWaves: number
  waveKills: number
  waveQuota: number
  kills: number
  status: SpaceShooterState['status']
  bossHp: number | null
  bossMaxHp: number | null
  bossPhase: number | null
}

interface ShooterCopy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestLabel: string
  waveLabel: string
  livesLabel: string
  weaponLabel: string
  killsLabel: string
  bossLabel: string
  autoFireLabel: string
  autoFireOn: string
  autoFireOff: string
  startBtn: string
  pauseBtn: string
  resumeBtn: string
  restartBtn: string
  playAgainBtn: string
  readyTitle: string
  readyHint: string
  pausedTitle: string
  pausedHint: string
  wonTitle: string
  wonDesc: (score: number, kills: number) => string
  lostTitle: string
  lostDesc: (score: number, wave: number, kills: number) => string
  newBestBadge: string
  waveBanner: (wave: number, total: number) => string
  bossBanner: string
  phaseBanner: (phase: number) => string
  shieldBreakText: string
  powerUpText: Record<PowerUp['kind'], string>
  controlsTitle: string
  controls: { key: string; desc: string }[]
  tipsTitle: string
  tips: string[]
  canvasAria: (score: number, wave: number, lives: number, status: string) => string
  touchHint: string
  statusText: Record<SpaceShooterState['status'], string>
}

const COPY: Record<SupportedLocale, ShooterCopy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传 · 零持久化',
    privacyNote:
      '飞船物理、弹幕碰撞、波次与 Boss 状态全部在浏览器内存中运行，零网络请求、不写入 localStorage；本页最高分仅保存在当前页面内存中，刷新即重置。',
    scoreLabel: '当前得分',
    bestLabel: '本页最佳',
    waveLabel: '当前波次',
    livesLabel: '剩余生命',
    weaponLabel: '武器等级',
    killsLabel: '击毁敌机',
    bossLabel: 'Boss 护盾',
    autoFireLabel: '自动射击',
    autoFireOn: '开',
    autoFireOff: '关',
    startBtn: '开始出击',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    readyTitle: '准备起飞',
    readyHint: '使用方向键 / WASD 移动、空格射击，或直接在画布上拖动飞船自动开火',
    pausedTitle: '战斗已暂停',
    pausedHint: '按 P / Esc 或点击继续恢复战斗',
    wonTitle: '通关胜利！',
    wonDesc: (score, kills) => `成功击破最终 Boss！总得分 ${score.toLocaleString()}，共击毁 ${kills} 架敌机。`,
    lostTitle: '战机被击毁',
    lostDesc: (score, wave, kills) => `止步第 ${wave} 波，得分 ${score.toLocaleString()}，共击毁 ${kills} 架敌机。`,
    newBestBadge: '新纪录！',
    waveBanner: (wave, total) => `第 ${wave} / ${total} 波`,
    bossBanner: '警告 · 最终 Boss 来袭',
    phaseBanner: (phase) => `Boss 阶段 ${phase}`,
    shieldBreakText: '护盾破碎！',
    powerUpText: {
      weapon: '火力升级',
      shield: '能量护盾',
      life: '生命 +1',
      score: '积分 +250',
    },
    controlsTitle: '操作说明',
    controls: [
      { key: 'WASD / ↑↓←→', desc: '全方向移动战机' },
      { key: 'Space', desc: '按住射击（默认开启自动射击，可手动切换）' },
      { key: '画布拖动', desc: '触屏 / 鼠标直接拖动战机并自动开火' },
      { key: 'P / Esc', desc: '暂停 / 继续' },
      { key: 'R', desc: '立即重新开始' },
    ],
    tipsTitle: '战斗贴士',
    tips: [
      '战机受击判定集中在机身核心区域，擦边弹幕不会误伤。',
      '击败重装炮舰必掉道具；武器满级（Lv.4）或护盾已满时拾取会转化为额外积分。',
      '第 5 波 Boss 共 3 个阶段，随着血量下降会切换扇形、瞄准与环形弹幕。',
      '受击时护盾优先抵挡；无护盾掉血后会获得短暂无敌闪烁时间。',
    ],
    canvasAria: (score, wave, lives, status) =>
      `太空射击游戏画布，当前状态：${status}，第 ${wave} 波，得分 ${score}，生命 ${lives}`,
    touchHint: '提示：手机端可直接用手指在画布内滑动操控飞船躲避弹幕。',
    statusText: {
      ready: '准备就绪',
      playing: '战斗中',
      paused: '已暂停',
      won: '已通关',
      lost: '已结束',
    },
  },
  'en-US': {
    privacyBadge: 'Client-Side · Zero Upload · No Storage',
    privacyNote:
      'All ship physics, bullet patterns, waves, and boss logic run purely in browser memory with zero network requests and no localStorage. Your best score lives only for this page session.',
    scoreLabel: 'Score',
    bestLabel: 'Session Best',
    waveLabel: 'Wave',
    livesLabel: 'Lives',
    weaponLabel: 'Weapon',
    killsLabel: 'Destroyed',
    bossLabel: 'Boss Hull',
    autoFireLabel: 'Auto-Fire',
    autoFireOn: 'ON',
    autoFireOff: 'OFF',
    startBtn: 'Launch',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    readyTitle: 'Ready for Launch',
    readyHint: 'Move with Arrow keys / WASD, hold Space to fire, or drag directly on the canvas.',
    pausedTitle: 'Paused',
    pausedHint: 'Press P / Esc or click Resume to jump back in.',
    wonTitle: 'Victory!',
    wonDesc: (score, kills) =>
      `Boss defeated! Final score ${score.toLocaleString()} with ${kills} enemies destroyed.`,
    lostTitle: 'Ship Destroyed',
    lostDesc: (score, wave, kills) =>
      `Reached Wave ${wave} with score ${score.toLocaleString()} and ${kills} enemies destroyed.`,
    newBestBadge: 'New Best!',
    waveBanner: (wave, total) => `Wave ${wave} / ${total}`,
    bossBanner: 'WARNING · BOSS INCOMING',
    phaseBanner: (phase) => `Boss Phase ${phase}`,
    shieldBreakText: 'Shield Down!',
    powerUpText: {
      weapon: 'Weapon Up',
      shield: 'Shield',
      life: 'Life +1',
      score: '+250 pts',
    },
    controlsTitle: 'Controls',
    controls: [
      { key: 'WASD / Arrows', desc: 'Fly your starfighter in any direction' },
      { key: 'Space', desc: 'Fire weapons (auto-fire enabled by default)' },
      { key: 'Drag Canvas', desc: 'Touch or mouse drag to steer and auto-fire' },
      { key: 'P / Esc', desc: 'Pause / Resume' },
      { key: 'R', desc: 'Restart immediately' },
    ],
    tipsTitle: 'Flight Tips',
    tips: [
      'Your hitbox is centered on the core cockpit, making tight dodges fair.',
      'Heavy gunships always drop a power-up; overflowing upgrades convert to bonus points.',
      'The Wave 5 Boss cycles through 3 escalating bullet-hell phases as its hull drops.',
      'Energy shields absorb one hit; hull damage grants brief invincibility frames.',
    ],
    canvasAria: (score, wave, lives, status) =>
      `Space Shooter canvas, status: ${status}, wave ${wave}, score ${score}, lives ${lives}`,
    touchHint: 'Tip: On touch screens, drag anywhere on the canvas to steer smoothly.',
    statusText: {
      ready: 'Ready',
      playing: 'Playing',
      paused: 'Paused',
      won: 'Victory',
      lost: 'Game Over',
    },
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信なし · 保存なし',
    privacyNote:
      '自機の挙動・弾幕判定・ウェーブ・ボス戦はすべてブラウザメモリ内で処理され、外部通信や localStorage 保存は一切ありません。ハイスコアはこのページを開いている間のみ保持されます。',
    scoreLabel: 'スコア',
    bestLabel: '自己ベスト',
    waveLabel: 'ウェーブ',
    livesLabel: '残機',
    weaponLabel: '武装レベル',
    killsLabel: '撃墜数',
    bossLabel: 'ボス耐久',
    autoFireLabel: '自動射撃',
    autoFireOn: 'ON',
    autoFireOff: 'OFF',
    startBtn: '出撃する',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    readyTitle: '出撃準備完了',
    readyHint: '矢印キー / WASD で移動、スペースで射撃。画面をドラッグしても操作できます。',
    pausedTitle: '一時停止中',
    pausedHint: 'P / Esc キーまたは再開ボタンで戻ります',
    wonTitle: 'ミッション達成！',
    wonDesc: (score, kills) =>
      `最終ボスを撃破！スコア ${score.toLocaleString()}、撃墜数 ${kills} 機。`,
    lostTitle: '自機撃墜',
    lostDesc: (score, wave, kills) =>
      `ウェーブ ${wave} で終了。スコア ${score.toLocaleString()}、撃墜数 ${kills} 機。`,
    newBestBadge: '新記録！',
    waveBanner: (wave, total) => `WAVE ${wave} / ${total}`,
    bossBanner: '警告 · ボス接近中',
    phaseBanner: (phase) => `ボス フェーズ ${phase}`,
    shieldBreakText: 'シールド破壊！',
    powerUpText: {
      weapon: '武装強化',
      shield: 'シールド獲得',
      life: '残機 +1',
      score: '+250 点',
    },
    controlsTitle: '操作方法',
    controls: [
      { key: 'WASD / 矢印キー', desc: '自機を全方向に移動' },
      { key: 'Space', desc: 'ショット（初期状態で自動射撃 ON）' },
      { key: '画面ドラッグ', desc: 'タッチ / マウスで移動＆自動射撃' },
      { key: 'P / Esc', desc: '一時停止 / 再開' },
      { key: 'R', desc: 'すぐにやり直す' },
    ],
    tipsTitle: '攻略のヒント',
    tips: [
      '当たり判定は機体中央のコア部分のみ。ギリギリの弾幕回避が可能です。',
      '大型ガンシップは必ずアイテムをドロップ。最大強化時はボーナス得点になります。',
      'ウェーブ 5 のボスは残り耐久に応じて 3 段階の弾幕パターンへ変化します。',
      'シールドは 1 回被弾を防ぎ、被弾直後は短い無敵時間があります。',
    ],
    canvasAria: (score, wave, lives, status) =>
      `スペースシューター画面、状態：${status}、ウェーブ ${wave}、スコア ${score}、残機 ${lives}`,
    touchHint: 'ヒント：スマホではキャンバス上を指でスライドして快適に操縦できます。',
    statusText: {
      ready: '待機中',
      playing: 'プレイ中',
      paused: '一時停止',
      won: 'クリア',
      lost: 'ゲームオーバー',
    },
  },
}

function createStarfield(): Star[] {
  const stars: Star[] = []
  const tints = ['#f8fafc', '#bae6fd', '#e0e7ff', '#fef08a']
  // Deterministic seeded LCG so initial visual layout is consistent.
  let seed = 20261226
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 82; i++) {
    const layer = i < 42 ? 0 : i < 68 ? 1 : 2
    stars.push({
      x: rand() * WORLD_WIDTH,
      y: rand() * WORLD_HEIGHT,
      speed: layer === 0 ? 0.35 : layer === 1 ? 0.72 : 1.35,
      size: layer === 0 ? 1.1 : layer === 1 ? 1.8 : 2.5,
      alpha: layer === 0 ? 0.45 : layer === 1 ? 0.7 : 0.95,
      tint: tints[Math.floor(rand() * tints.length)],
    })
  }
  return stars
}

function buildHudSnapshot(state: SpaceShooterState, bestScore: number): HudSnapshot {
  const boss = state.enemies.find(e => e.kind === 'boss')
  return {
    score: state.score,
    bestScore,
    lives: state.lives,
    maxLives: state.maxLives,
    shield: state.shield,
    weaponLevel: state.weaponLevel,
    maxWeaponLevel: state.maxWeaponLevel,
    wave: state.wave,
    totalWaves: state.totalWaves,
    waveKills: state.waveKills,
    waveQuota: state.waveQuota,
    kills: state.kills,
    status: state.status,
    bossHp: boss ? boss.hp : null,
    bossMaxHp: boss ? boss.maxHp : null,
    bossPhase: boss ? boss.phase ?? 1 : null,
  }
}

export default function SpaceShooter() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gameRef = useRef<SpaceShooterState>(createGame())
  const bestScoreRef = useRef<number>(0)
  const keysRef = useRef<Set<string>>(new Set())
  const pointerDragRef = useRef<{
    active: boolean
    pointerId: number | null
    offsetX: number
    offsetY: number
  }>({ active: false, pointerId: null, offsetX: 0, offsetY: 0 })
  const autoFireRef = useRef<boolean>(true)
  const particlesRef = useRef<Particle[]>([])
  const floatingTextsRef = useRef<FloatingText[]>([])
  const starsRef = useRef<Star[]>(createStarfield())
  const shakeRef = useRef<number>(0)
  const copyRef = useRef<ShooterCopy>(copy)
  const [autoFire, setAutoFire] = useState(true)
  const [isNewBest, setIsNewBest] = useState(false)
  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(gameRef.current, 0))

  useEffect(() => {
    copyRef.current = copy
  }, [copy])

  useEffect(() => {
    autoFireRef.current = autoFire
  }, [autoFire])

  const syncHud = useCallback((state: SpaceShooterState) => {
    if (state.score > bestScoreRef.current) {
      bestScoreRef.current = state.score
      setIsNewBest(state.score > 0)
    }
    setHud(buildHudSnapshot(state, bestScoreRef.current))
  }, [])

  const spawnBurst = useCallback(
    (x: number, y: number, count: number, colors: string[], speedMax: number, sizeMax: number) => {
      const list = particlesRef.current
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 35 + Math.random() * speedMax
        const life = 0.25 + Math.random() * 0.45
        list.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: 1.5 + Math.random() * sizeMax,
          color: colors[i % colors.length],
        })
      }
      if (list.length > 260) {
        list.splice(0, list.length - 260)
      }
    },
    [],
  )

  const addFloatingText = useCallback((x: number, y: number, text: string, color: string) => {
    floatingTextsRef.current.push({
      x,
      y,
      vy: -42,
      life: 0.95,
      maxLife: 0.95,
      text,
      color,
    })
    if (floatingTextsRef.current.length > 24) {
      floatingTextsRef.current.shift()
    }
  }, [])

  const processEvents = useCallback(
    (events: SpaceShooterEvent[]) => {
      const c = copyRef.current
      for (const ev of events) {
        switch (ev.type) {
          case 'hit':
            if (ev.x !== undefined && ev.y !== undefined) {
              spawnBurst(ev.x, ev.y, 4, ['#fef08a', '#38bdf8'], 95, 2.2)
            }
            break
          case 'enemy_destroyed':
            if (ev.x !== undefined && ev.y !== undefined) {
              if (ev.enemyKind === 'boss') {
                spawnBurst(ev.x, ev.y, 48, ['#f97316', '#facc15', '#ef4444', '#ffffff'], 230, 5.5)
                shakeRef.current = 16
              } else if (ev.enemyKind === 'gunship') {
                spawnBurst(ev.x, ev.y, 20, ['#fb923c', '#fde047', '#f43f5e'], 155, 3.8)
                shakeRef.current = Math.max(shakeRef.current, 6)
              } else {
                spawnBurst(ev.x, ev.y, 12, ['#38bdf8', '#fbbf24', '#f87171'], 125, 2.8)
              }
              if (ev.scoreDelta && ev.scoreDelta > 0) {
                addFloatingText(ev.x, ev.y - 6, `+${ev.scoreDelta}`, '#fde047')
              }
            }
            break
          case 'boss_phase':
            if (ev.x !== undefined && ev.y !== undefined && ev.bossPhase) {
              spawnBurst(ev.x, ev.y, 24, ['#c084fc', '#f472b6', '#ffffff'], 185, 4)
              addFloatingText(ev.x, ev.y, c.phaseBanner(ev.bossPhase), '#e879f9')
              shakeRef.current = Math.max(shakeRef.current, 8)
            }
            break
          case 'powerup':
            if (ev.x !== undefined && ev.y !== undefined && ev.powerUpKind) {
              spawnBurst(ev.x, ev.y, 10, ['#34d399', '#67e8f9', '#fef08a'], 110, 2.6)
              addFloatingText(ev.x, ev.y - 8, c.powerUpText[ev.powerUpKind], '#6ee7b7')
            }
            break
          case 'shield_break':
            if (ev.x !== undefined && ev.y !== undefined) {
              spawnBurst(ev.x, ev.y, 20, ['#38bdf8', '#818cf8', '#e0f2fe'], 170, 3.5)
              addFloatingText(ev.x, ev.y - 16, c.shieldBreakText, '#7dd3fc')
              shakeRef.current = Math.max(shakeRef.current, 7)
            }
            break
          case 'player_hit':
            if (ev.x !== undefined && ev.y !== undefined) {
              spawnBurst(ev.x, ev.y, 22, ['#f43f5e', '#fb923c', '#fef08a'], 165, 3.6)
              shakeRef.current = Math.max(shakeRef.current, 10)
            }
            break
          case 'game_over':
            if (ev.x !== undefined && ev.y !== undefined) {
              spawnBurst(ev.x, ev.y, 38, ['#ef4444', '#f97316', '#facc15', '#ffffff'], 200, 4.5)
              shakeRef.current = 14
            }
            break
          case 'wave_clear':
            if (ev.scoreDelta && ev.scoreDelta > 0) {
              addFloatingText(WORLD_WIDTH / 2, WORLD_HEIGHT * 0.42, `+${ev.scoreDelta}`, '#34d399')
            }
            break
          default:
            break
        }
      }
    },
    [addFloatingText, spawnBurst],
  )

  const handleStart = useCallback(() => {
    const next = startGame(gameRef.current)
    gameRef.current = next
    setIsNewBest(false)
    syncHud(next)
  }, [syncHud])

  const handlePauseToggle = useCallback(() => {
    const next = togglePause(gameRef.current)
    gameRef.current = next
    syncHud(next)
  }, [syncHud])

  const handleRestart = useCallback(() => {
    particlesRef.current = []
    floatingTextsRef.current = []
    shakeRef.current = 0
    pointerDragRef.current.active = false
    const next = restartGame(gameRef.current, { startPlaying: true })
    gameRef.current = next
    setIsNewBest(false)
    syncHud(next)
  }, [syncHud])

  // Keyboard controls
  useEffect(() => {
    const gameKeys = new Set([
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      ' ',
    ])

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
      if (gameKeys.has(e.code) || gameKeys.has(e.key)) {
        e.preventDefault()
      }
      keysRef.current.add(e.code)

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameRef.current.status === 'playing' || gameRef.current.status === 'paused') {
          handlePauseToggle()
        }
      } else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        handleRestart()
      } else if (e.code === 'Space' && gameRef.current.status === 'ready') {
        handleStart()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code)
    }

    const onBlur = () => {
      keysRef.current.clear()
      pointerDragRef.current.active = false
    }

    window.addEventListener('keydown', onKeyDown, { passive: false })
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [handlePauseToggle, handleRestart, handleStart])

  // Pointer drag controls on canvas
  const toWorldCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD_WIDTH,
      y: ((clientY - rect.top) / rect.height) * WORLD_HEIGHT,
    }
  }, [])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = toWorldCoords(e.clientX, e.clientY)
      if (!pt) return
      if (gameRef.current.status === 'ready') {
        handleStart()
      }
      if (gameRef.current.status !== 'playing') return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      pointerDragRef.current = {
        active: true,
        pointerId: e.pointerId,
        offsetX: gameRef.current.playerX - pt.x,
        offsetY: gameRef.current.playerY - pt.y,
      }
    },
    [handleStart, toWorldCoords],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = pointerDragRef.current
      if (!drag.active || drag.pointerId !== e.pointerId) return
      if (gameRef.current.status !== 'playing') return
      const pt = toWorldCoords(e.clientX, e.clientY)
      if (!pt) return
      const next = movePlayerTo(gameRef.current, pt.x + drag.offsetX, pt.y + drag.offsetY)
      gameRef.current = next
    },
    [toWorldCoords],
  )

  const endPointerDrag = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerDragRef.current.pointerId === e.pointerId) {
      pointerDragRef.current.active = false
      pointerDragRef.current.pointerId = null
    }
  }, [])

  // Main simulation + high-DPI Canvas render loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0
    let lastHudSync = 0

    const drawPlayerShip = (
      ctx: CanvasRenderingContext2D,
      state: SpaceShooterState,
      nowSec: number,
    ) => {
      if (state.status === 'lost') return
      const blink = state.invincibleMs > 0 && Math.floor(state.invincibleMs / 80) % 2 === 0
      if (blink) {
        ctx.save()
        ctx.globalAlpha = 0.42
      } else {
        ctx.save()
      }

      const x = state.playerX
      const y = state.playerY

      // Thruster flame
      const flameLen = 13 + Math.sin(nowSec * 38) * 5
      const flameGrad = ctx.createLinearGradient(x, y + 14, x, y + 14 + flameLen)
      flameGrad.addColorStop(0, '#fef08a')
      flameGrad.addColorStop(0.5, '#38bdf8')
      flameGrad.addColorStop(1, 'rgba(56,189,248,0)')
      ctx.fillStyle = flameGrad
      ctx.beginPath()
      ctx.moveTo(x - 7, y + 14)
      ctx.lineTo(x, y + 14 + flameLen)
      ctx.lineTo(x + 7, y + 14)
      ctx.closePath()
      ctx.fill()

      // Side wings
      ctx.fillStyle = '#0284c7'
      ctx.beginPath()
      ctx.moveTo(x, y - 6)
      ctx.lineTo(x - 20, y + 14)
      ctx.lineTo(x - 10, y + 17)
      ctx.lineTo(x, y + 8)
      ctx.lineTo(x + 10, y + 17)
      ctx.lineTo(x + 20, y + 14)
      ctx.closePath()
      ctx.fill()

      // Wing highlights
      ctx.fillStyle = '#38bdf8'
      ctx.beginPath()
      ctx.moveTo(x - 18, y + 13)
      ctx.lineTo(x - 9, y + 1)
      ctx.lineTo(x - 10, y + 15)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x + 18, y + 13)
      ctx.lineTo(x + 9, y + 1)
      ctx.lineTo(x + 10, y + 15)
      ctx.closePath()
      ctx.fill()

      // Fuselage
      const bodyGrad = ctx.createLinearGradient(x, y - 22, x, y + 16)
      bodyGrad.addColorStop(0, '#f8fafc')
      bodyGrad.addColorStop(0.55, '#cbd5e1')
      bodyGrad.addColorStop(1, '#475569')
      ctx.fillStyle = bodyGrad
      ctx.beginPath()
      ctx.moveTo(x, y - 22)
      ctx.lineTo(x + 9, y - 2)
      ctx.lineTo(x + 7, y + 15)
      ctx.lineTo(x - 7, y + 15)
      ctx.lineTo(x - 9, y - 2)
      ctx.closePath()
      ctx.fill()

      // Cockpit glow
      ctx.fillStyle = '#0ea5e9'
      ctx.beginPath()
      ctx.ellipse(x, y - 4, 4, 7.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e0f2fe'
      ctx.beginPath()
      ctx.ellipse(x - 1, y - 6, 1.5, 3.2, 0, 0, Math.PI * 2)
      ctx.fill()

      // Shield aura
      if (state.shield) {
        const pulse = 26 + Math.sin(nowSec * 7) * 2
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)'
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.arc(x, y + 1, pulse, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }

      ctx.restore()
    }

    const drawEnemy = (ctx: CanvasRenderingContext2D, enemy: Enemy, nowSec: number) => {
      ctx.save()
      ctx.translate(enemy.x, enemy.y)
      const flash = enemy.hitFlashMs > 0

      if (enemy.kind === 'scout') {
        ctx.fillStyle = flash ? '#ffffff' : '#fb7185'
        ctx.beginPath()
        ctx.moveTo(0, 14)
        ctx.lineTo(16, -6)
        ctx.lineTo(8, -14)
        ctx.lineTo(-8, -14)
        ctx.lineTo(-16, -6)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = flash ? '#fef08a' : '#881337'
        ctx.beginPath()
        ctx.arc(0, -1, 5, 0, Math.PI * 2)
        ctx.fill()
      } else if (enemy.kind === 'striker') {
        ctx.fillStyle = flash ? '#ffffff' : '#a78bfa'
        ctx.beginPath()
        ctx.moveTo(0, 16)
        ctx.lineTo(18, 2)
        ctx.lineTo(14, -14)
        ctx.lineTo(0, -8)
        ctx.lineTo(-14, -14)
        ctx.lineTo(-18, 2)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = flash ? '#fef08a' : '#4c1d95'
        ctx.beginPath()
        ctx.ellipse(0, 1, 6, 8, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fde047'
        ctx.beginPath()
        ctx.arc(0, 4, 2.5, 0, Math.PI * 2)
        ctx.fill()
      } else if (enemy.kind === 'gunship') {
        ctx.fillStyle = flash ? '#ffffff' : '#f97316'
        ctx.beginPath()
        ctx.moveTo(0, 21)
        ctx.lineTo(25, 8)
        ctx.lineTo(26, -12)
        ctx.lineTo(12, -20)
        ctx.lineTo(-12, -20)
        ctx.lineTo(-26, -12)
        ctx.lineTo(-25, 8)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#7c2d12'
        ctx.fillRect(-19, 10, 6, 12)
        ctx.fillRect(13, 10, 6, 12)
        ctx.fillStyle = '#fde047'
        ctx.beginPath()
        ctx.arc(0, 0, 7, 0, Math.PI * 2)
        ctx.fill()

        // Mini HP bar
        if (enemy.hp < enemy.maxHp) {
          const w = 40
          ctx.fillStyle = 'rgba(15,23,42,0.75)'
          ctx.fillRect(-w / 2, -27, w, 4)
          ctx.fillStyle = '#fb923c'
          ctx.fillRect(-w / 2, -27, (w * enemy.hp) / enemy.maxHp, 4)
        }
      } else {
        // Boss dreadnought
        const phase = enemy.phase ?? 1
        const glowColor =
          phase === 3 ? 'rgba(244, 63, 94, 0.35)' : phase === 2 ? 'rgba(192, 132, 252, 0.3)' : 'rgba(249, 115, 22, 0.25)'
        ctx.fillStyle = glowColor
        ctx.beginPath()
        ctx.ellipse(0, 2, 74 + Math.sin(nowSec * 6) * 4, 46, 0, 0, Math.PI * 2)
        ctx.fill()

        // Main armor hull
        const hullGrad = ctx.createLinearGradient(0, -38, 0, 38)
        if (flash) {
          hullGrad.addColorStop(0, '#ffffff')
          hullGrad.addColorStop(1, '#fecdd3')
        } else if (phase === 3) {
          hullGrad.addColorStop(0, '#f43f5e')
          hullGrad.addColorStop(1, '#881337')
        } else if (phase === 2) {
          hullGrad.addColorStop(0, '#c084fc')
          hullGrad.addColorStop(1, '#581c87')
        } else {
          hullGrad.addColorStop(0, '#fb923c')
          hullGrad.addColorStop(1, '#9a3412')
        }
        ctx.fillStyle = hullGrad
        ctx.beginPath()
        ctx.moveTo(0, 38)
        ctx.lineTo(28, 28)
        ctx.lineTo(64, 14)
        ctx.lineTo(58, -22)
        ctx.lineTo(24, -36)
        ctx.lineTo(-24, -36)
        ctx.lineTo(-58, -22)
        ctx.lineTo(-64, 14)
        ctx.lineTo(-28, 28)
        ctx.closePath()
        ctx.fill()

        ctx.strokeStyle = '#fde68a'
        ctx.lineWidth = 2
        ctx.stroke()

        // Turret pods
        ctx.fillStyle = '#1e293b'
        ctx.fillRect(-44, 14, 14, 18)
        ctx.fillRect(30, 14, 14, 18)

        // Pulsing reactor core
        const coreR = 13 + Math.sin(nowSec * 9) * 2
        const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR)
        coreGrad.addColorStop(0, '#ffffff')
        coreGrad.addColorStop(0.5, phase === 3 ? '#fb7185' : '#fde047')
        coreGrad.addColorStop(1, 'rgba(244,63,94,0)')
        ctx.fillStyle = coreGrad
        ctx.beginPath()
        ctx.arc(0, 0, coreR, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
    }

    const drawPowerUp = (ctx: CanvasRenderingContext2D, p: PowerUp, nowSec: number) => {
      const palette: Record<PowerUp['kind'], { bg: string; ring: string; label: string }> = {
        weapon: { bg: '#f59e0b', ring: '#fef08a', label: 'W' },
        shield: { bg: '#0ea5e9', ring: '#bae6fd', label: 'S' },
        life: { bg: '#10b981', ring: '#a7f3d0', label: '+' },
        score: { bg: '#a855f7', ring: '#e9d5ff', label: '★' },
      }
      const style = palette[p.kind]
      const pulse = p.radius + 3 + Math.sin(nowSec * 8 + p.id) * 2
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.strokeStyle = style.ring
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, pulse, 0, Math.PI * 2)
      ctx.stroke()

      ctx.globalAlpha = 1
      ctx.fillStyle = style.bg
      ctx.beginPath()
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.5
      ctx.stroke()

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 12px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(style.label, 0, 0.5)
      ctx.restore()
    }

    const frame = (now: number) => {
      const rawDt = Math.min(MAX_STEP_MS, Math.max(0, now - lastTime))
      lastTime = now
      const dtSec = rawDt / 1000
      const nowSec = now / 1000

      let state = gameRef.current
      if (state.status === 'playing') {
        accumulator += rawDt
        const keys = keysRef.current
        const moveX =
          (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
          (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0)
        const moveY =
          (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) -
          (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0)
        const shoot =
          autoFireRef.current || keys.has('Space') || pointerDragRef.current.active

        while (accumulator >= FIXED_STEP_MS && state.status === 'playing') {
          state = stepGame(state, FIXED_STEP_MS, { moveX, moveY, shoot })
          if (state.lastEvents.length > 0) {
            processEvents(state.lastEvents)
          }
          accumulator -= FIXED_STEP_MS
        }
        gameRef.current = state

        if (now - lastHudSync > 70 || state.status !== 'playing') {
          lastHudSync = now
          syncHud(state)
        }
      } else {
        accumulator = 0
      }

      // Advance cosmetic particles & floating text even after game over for smooth fade
      for (const p of particlesRef.current) {
        p.x += p.vx * dtSec
        p.y += p.vy * dtSec
        p.vx *= 0.96
        p.vy *= 0.96
        p.life -= dtSec
      }
      particlesRef.current = particlesRef.current.filter(p => p.life > 0)

      for (const t of floatingTextsRef.current) {
        t.y += t.vy * dtSec
        t.life -= dtSec
      }
      floatingTextsRef.current = floatingTextsRef.current.filter(t => t.life > 0)

      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dtSec * 32)
      }

      // Render canvas
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const targetW = Math.round(WORLD_WIDTH * dpr)
        const targetH = Math.round(WORLD_HEIGHT * dpr)
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.save()
          ctx.scale(dpr, dpr)

          // Micro screen shake
          if (shakeRef.current > 0.2) {
            const sx = (Math.random() - 0.5) * shakeRef.current
            const sy = (Math.random() - 0.5) * shakeRef.current
            ctx.translate(sx, sy)
          }

          // Deep space backdrop gradient
          const bg = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT)
          bg.addColorStop(0, '#020617')
          bg.addColorStop(0.5, '#0f172a')
          bg.addColorStop(1, '#1e1b4b')
          ctx.fillStyle = bg
          ctx.fillRect(-20, -20, WORLD_WIDTH + 40, WORLD_HEIGHT + 40)

          // Subtle nebula glows
          const neb1 = ctx.createRadialGradient(110, 180, 10, 110, 180, 180)
          neb1.addColorStop(0, 'rgba(56, 189, 248, 0.14)')
          neb1.addColorStop(1, 'rgba(56, 189, 248, 0)')
          ctx.fillStyle = neb1
          ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)

          const neb2 = ctx.createRadialGradient(380, 420, 10, 380, 420, 200)
          neb2.addColorStop(0, 'rgba(168, 85, 247, 0.15)')
          neb2.addColorStop(1, 'rgba(168, 85, 247, 0)')
          ctx.fillStyle = neb2
          ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT)

          // Parallax starfield
          const scroll = state.status === 'paused' ? state.scrollOffset : state.scrollOffset + nowSec * 12
          for (const star of starsRef.current) {
            const sy = (star.y + scroll * star.speed) % WORLD_HEIGHT
            ctx.globalAlpha = star.alpha
            ctx.fillStyle = star.tint
            ctx.beginPath()
            ctx.arc(star.x, sy, star.size, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1

          // Power-ups
          for (const p of state.powerUps) {
            drawPowerUp(ctx, p, nowSec)
          }

          // Player bullets
          for (const b of state.playerBullets) {
            if (b.kind === 'plasma') {
              ctx.fillStyle = '#38bdf8'
              ctx.fillRect(b.x - 4, b.y - 10, 8, 20)
              ctx.fillStyle = '#f0f9ff'
              ctx.fillRect(b.x - 2, b.y - 8, 4, 16)
            } else {
              ctx.fillStyle = '#38bdf8'
              ctx.fillRect(b.x - 2.5, b.y - 7, 5, 14)
              ctx.fillStyle = '#e0f2fe'
              ctx.fillRect(b.x - 1, b.y - 6, 2, 12)
            }
          }

          // Enemies
          for (const enemy of state.enemies) {
            drawEnemy(ctx, enemy, nowSec)
          }

          // Player fighter
          drawPlayerShip(ctx, state, nowSec)

          // Enemy bullets
          for (const b of state.enemyBullets) {
            ctx.fillStyle = b.kind === 'ring' ? '#e879f9' : b.kind === 'bolt' ? '#fb7185' : '#fb923c'
            ctx.beginPath()
            ctx.arc(b.x, b.y, b.radius + 1.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#ffffff'
            ctx.beginPath()
            ctx.arc(b.x, b.y, Math.max(2, b.radius - 2.5), 0, Math.PI * 2)
            ctx.fill()
          }

          // Particles
          for (const p of particlesRef.current) {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
            ctx.fillStyle = p.color
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.globalAlpha = 1

          // Floating texts
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          for (const t of floatingTextsRef.current) {
            ctx.globalAlpha = Math.max(0, t.life / t.maxLife)
            ctx.font = 'bold 14px Inter, system-ui, sans-serif'
            ctx.fillStyle = 'rgba(2,6,23,0.65)'
            ctx.fillText(t.text, t.x + 1, t.y + 1)
            ctx.fillStyle = t.color
            ctx.fillText(t.text, t.x, t.y)
          }
          ctx.globalAlpha = 1

          // Wave banner on canvas
          if (state.status === 'playing' && state.waveBannerMs > 0) {
            const alpha = Math.min(1, state.waveBannerMs / 400)
            const c = copyRef.current
            const label =
              state.wave === BOSS_WAVE
                ? c.bossBanner
                : c.waveBanner(state.wave, state.totalWaves)
            ctx.save()
            ctx.globalAlpha = alpha
            ctx.fillStyle =
              state.wave === BOSS_WAVE ? 'rgba(136, 19, 55, 0.78)' : 'rgba(15, 23, 42, 0.72)'
            ctx.fillRect(40, WORLD_HEIGHT * 0.36 - 24, WORLD_WIDTH - 80, 48)
            ctx.strokeStyle = state.wave === BOSS_WAVE ? '#fb7185' : '#38bdf8'
            ctx.lineWidth = 1.5
            ctx.strokeRect(40, WORLD_HEIGHT * 0.36 - 24, WORLD_WIDTH - 80, 48)
            ctx.fillStyle = '#f8fafc'
            ctx.font = 'bold 20px Inter, system-ui, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(label, WORLD_WIDTH / 2, WORLD_HEIGHT * 0.36)
            ctx.restore()
          }

          ctx.restore()
        }
      }

      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(rafId)
  }, [processEvents, syncHud])

  const bossProgressPct =
    hud.bossHp !== null && hud.bossMaxHp
      ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))
      : 0

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy Banner */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 dark:bg-emerald-400/10 px-2.5 py-0.5 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-900/80 dark:text-emerald-200/80">{copy.privacyNote}</span>
        </div>

        {/* HUD Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {copy.scoreLabel}
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums">{hud.score.toLocaleString()}</div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              {copy.bestLabel}
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {hud.bestScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Crosshair className="w-3.5 h-3.5 text-indigo-500" />
              {copy.waveLabel}
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums">
              {hud.wave} / {TOTAL_WAVES}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Heart className="w-3.5 h-3.5 text-rose-500" />
              {copy.livesLabel}
            </div>
            <div className="mt-1 flex items-center gap-1">
              {Array.from({ length: hud.maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < hud.lives
                      ? 'fill-rose-500 text-rose-500'
                      : 'text-gray-300 dark:text-gray-700'
                  }`}
                />
              ))}
              {hud.shield && (
                <Shield className="w-4 h-4 ml-1 fill-sky-400/30 text-sky-500" />
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              {copy.weaponLabel}
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums">
              Lv.{hud.weaponLevel}
              <span className="text-xs font-normal text-gray-400">/{hud.maxWeaponLevel}</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.killsLabel}</div>
            <div className="mt-0.5 text-lg font-bold tabular-nums">{hud.kills}</div>
          </div>
        </div>

        {/* Main Play Area + Sidebar Info */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,520px)_1fr] gap-4 items-start">
          {/* Canvas Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 shadow-sm">
            {/* Action bar */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-1 font-medium">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      hud.status === 'playing'
                        ? 'bg-emerald-500'
                        : hud.status === 'paused'
                          ? 'bg-amber-500'
                          : hud.status === 'won'
                            ? 'bg-sky-500'
                            : hud.status === 'lost'
                              ? 'bg-rose-500'
                              : 'bg-gray-400'
                    }`}
                  />
                  {copy.statusText[hud.status]}
                </span>
                {hud.wave < BOSS_WAVE && hud.status === 'playing' && (
                  <span className="tabular-nums text-gray-500 dark:text-gray-400">
                    {hud.waveKills}/{hud.waveQuota}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoFire(v => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    autoFire
                      ? 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {copy.autoFireLabel}: {autoFire ? copy.autoFireOn : copy.autoFireOff}
                </button>

                {(hud.status === 'playing' || hud.status === 'paused') && (
                  <button
                    type="button"
                    onClick={handlePauseToggle}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-300 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    {hud.status === 'paused' ? (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        {copy.resumeBtn}
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        {copy.pauseBtn}
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 dark:border-gray-700 px-2.5 py-1.5 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {copy.restartBtn}
                </button>
              </div>
            </div>

            {/* Boss HP Bar */}
            {hud.bossHp !== null && hud.bossMaxHp !== null && (
              <div className="mb-2.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-semibold text-rose-300">
                    {copy.bossLabel} · {copy.phaseBanner(hud.bossPhase ?? 1)}
                  </span>
                  <span className="tabular-nums text-gray-300">
                    {hud.bossHp} / {hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all duration-75"
                    style={{ width: `${bossProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Canvas */}
            <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 select-none touch-none">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label={copy.canvasAria(
                  hud.score,
                  hud.wave,
                  hud.lives,
                  copy.statusText[hud.status],
                )}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={endPointerDrag}
                onPointerCancel={endPointerDrag}
                className="block w-full aspect-[480/640] cursor-crosshair"
              />

              {/* Ready Overlay */}
              {hud.status === 'ready' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 px-6 text-center backdrop-blur-[2px]">
                  <div className="rounded-2xl border border-sky-400/30 bg-slate-900/90 px-6 py-5 shadow-2xl max-w-xs">
                    <h2 className="text-xl font-bold text-white">{copy.readyTitle}</h2>
                    <p className="mt-2 text-xs sm:text-sm text-slate-300">{copy.readyHint}</p>
                    <button
                      type="button"
                      onClick={handleStart}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      {copy.startBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Paused Overlay */}
              {hud.status === 'paused' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 px-6 text-center backdrop-blur-[2px]">
                  <div className="rounded-2xl border border-slate-700 bg-slate-900/95 px-6 py-5 shadow-xl max-w-xs">
                    <h2 className="text-lg font-bold text-white">{copy.pausedTitle}</h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-300">{copy.pausedHint}</p>
                    <button
                      type="button"
                      onClick={handlePauseToggle}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      {copy.resumeBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Victory Overlay */}
              {hud.status === 'won' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-6 text-center backdrop-blur-[2px]">
                  <div className="rounded-2xl border border-emerald-400/40 bg-slate-900/95 px-6 py-5 shadow-2xl max-w-xs">
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-xl font-bold text-emerald-400">{copy.wonTitle}</h2>
                      {isNewBest && (
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          {copy.newBestBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-200">
                      {copy.wonDesc(hud.score, hud.kills)}
                    </p>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Game Over Overlay */}
              {hud.status === 'lost' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/65 px-6 text-center backdrop-blur-[2px]">
                  <div className="rounded-2xl border border-rose-500/40 bg-slate-900/95 px-6 py-5 shadow-2xl max-w-xs">
                    <div className="flex items-center justify-center gap-2">
                      <h2 className="text-xl font-bold text-rose-400">{copy.lostTitle}</h2>
                      {isNewBest && (
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          {copy.newBestBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-200">
                      {copy.lostDesc(hud.score, hud.wave, hud.kills)}
                    </p>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-2.5 text-center text-xs text-gray-500 dark:text-gray-400">
              {copy.touchHint}
            </p>
          </div>

          {/* Controls & Tips Sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Crosshair className="w-4 h-4 text-brand-500" />
                {copy.controlsTitle}
              </h3>
              <ul className="mt-3 space-y-2 text-xs sm:text-sm">
                {copy.controls.map(item => (
                  <li key={item.key} className="flex items-start gap-2.5">
                    <kbd className="shrink-0 rounded-md border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 font-mono text-[11px] font-medium text-gray-700 dark:text-gray-200">
                      {item.key}
                    </kbd>
                    <span className="text-gray-600 dark:text-gray-300">{item.desc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Info className="w-4 h-4 text-amber-500" />
                {copy.tipsTitle}
              </h3>
              <ul className="mt-3 space-y-2 list-disc pl-4 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                {copy.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>

            {/* Power-up legend */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 px-2.5 py-2 text-amber-800 dark:text-amber-200">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-500 font-bold text-white">
                    W
                  </span>
                  <span>{copy.powerUpText.weapon}</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-sky-50 dark:bg-sky-950/30 px-2.5 py-2 text-sky-800 dark:text-sky-200">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 font-bold text-white">
                    S
                  </span>
                  <span>{copy.powerUpText.shield}</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-2 text-emerald-800 dark:text-emerald-200">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 font-bold text-white">
                    +
                  </span>
                  <span>{copy.powerUpText.life}</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-purple-50 dark:bg-purple-950/30 px-2.5 py-2 text-purple-800 dark:text-purple-200">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-purple-500 font-bold text-white">
                    ★
                  </span>
                  <span>{copy.powerUpText.score}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
