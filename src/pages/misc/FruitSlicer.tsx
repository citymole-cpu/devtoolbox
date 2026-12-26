import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Bomb,
  Flame,
  Heart,
  Info,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Slice,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BASE_GRAVITY,
  DIFFICULTY_ORDER,
  FIXED_STEP_MS,
  FRUIT_SPECS,
  MULTI_SLICE_BONUS_PER_FRUIT,
  MULTI_SLICE_MIN,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  createGame,
  getComboMultiplier,
  restartGame,
  setDifficulty,
  sliceSegment,
  startGame,
  stepGame,
  togglePause,
  type DifficultyId,
  type FruitKind,
  type FruitSlicerState,
  type GameEntity,
} from '../../lib/fruitSlicer'

type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

interface BladePoint {
  x: number
  y: number
  lifeMs: number
  maxLifeMs: number
}

interface SlicedHalf {
  kind: FruitKind
  side: -1 | 1
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rotation: number
  rotationSpeed: number
  sliceAngle: number
  lifeMs: number
  maxLifeMs: number
}

interface JuiceParticle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: string
  lifeMs: number
  maxLifeMs: number
  gravityScale: number
}

interface JuiceSplat {
  x: number
  y: number
  radius: number
  color: string
  lifeMs: number
  maxLifeMs: number
  drops: { dx: number; dy: number; r: number }[]
}

interface FloatingText {
  x: number
  y: number
  vy: number
  text: string
  color: string
  size: number
  lifeMs: number
  maxLifeMs: number
}

interface MissMark {
  x: number
  lifeMs: number
  maxLifeMs: number
}

interface EffectsState {
  blade: BladePoint[]
  halves: SlicedHalf[]
  particles: JuiceParticle[]
  splats: JuiceSplat[]
  texts: FloatingText[]
  missMarks: MissMark[]
  flashAlpha: number
  shakeMs: number
  shakeIntensity: number
}

interface Copy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestLabel: string
  livesLabel: string
  streakLabel: string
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
  endedBombTitle: string
  endedBombHint: string
  endedMissTitle: string
  endedMissHint: string
  newBestBadge: string
  slicedLabel: string
  missedLabel: string
  maxStreakLabel: string
  multiSliceLabel: string
  multiSliceBanner: (count: number, bonus: number) => string
  legendTitle: string
  legendFruits: string
  legendMulti: string
  legendCombo: string
  legendBomb: string
  legendMiss: string
  controlsTitle: string
  controls: { key: string; desc: string }[]
  canvasAria: string
}

const COPY: Record<SupportedLocale, Copy> = {
  'zh-CN': {
    privacyBadge: '纯前端 · 零上传零保存',
    privacyNote: '全部游戏逻辑与渲染均在浏览器本地完成，无网络请求，最佳成绩仅在当前页面内存中保留，不写入 localStorage。',
    scoreLabel: '分数',
    bestLabel: '本页最佳',
    livesLabel: '生命',
    streakLabel: '连切',
    difficultyLabel: '难度',
    diffNames: { easy: '轻松', normal: '标准', hard: '狂热' },
    diffHints: { easy: '4 生命 · 舒缓', normal: '3 生命 · 经典', hard: '3 生命 · 高速' },
    startBtn: '开始游戏',
    pauseBtn: '暂停',
    resumeBtn: '继续',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    readyTitle: '滑动切水果！',
    readyHint: '按住鼠标拖动或手指滑动，切开抛起的水果，躲开炸弹，尽可能连切高分！',
    pausedTitle: '已暂停',
    pausedHint: '按空格 / P 或点击按钮继续游戏',
    endedBombTitle: '切到炸弹！',
    endedBombHint: '炸弹引爆导致游戏结束，下次看准再挥刀。',
    endedMissTitle: '生命耗尽！',
    endedMissHint: '漏掉太多水果啦，保持节奏再来一局！',
    newBestBadge: '本页新纪录',
    slicedLabel: '切中水果',
    missedLabel: '漏切水果',
    maxStreakLabel: '最高连切',
    multiSliceLabel: '多连切次数',
    multiSliceBanner: (count, bonus) => `${count} 连切！+${bonus}`,
    legendTitle: '水果与计分规则',
    legendFruits: '西瓜/橙子/苹果 +10，蜜桃 +12，柠檬/奇异果 +15，火龙果 +20（均叠加连切倍率）',
    legendMulti: `一刀同时切中 ${MULTI_SLICE_MIN} 个及以上水果触发额外奖励：数量 × ${MULTI_SLICE_BONUS_PER_FRUIT} 分`,
    legendCombo: '连续切中不漏掉：3 / 6 / 10 / 15 次依次触发 1.5× / 2× / 2.5× / 3× 倍率',
    legendBomb: '切到黑色炸弹立即结束本局；不切它自然落出屏幕不扣命',
    legendMiss: '未切开的普通水果落出屏幕底部扣 1 生命并清零连切，生命归零终局',
    controlsTitle: '操作方式',
    controls: [
      { key: '鼠标拖动', desc: '按住左键滑动轨迹切开水果' },
      { key: '触屏滑动', desc: '单指划过水果即可劈开两半' },
      { key: '空格 / P', desc: '开始、暂停或继续游戏' },
      { key: 'R', desc: '立即重新开始' },
    ],
    canvasAria: '切水果游戏画布',
  },
  'en-US': {
    privacyBadge: 'Client-side · Zero Storage',
    privacyNote: 'Everything runs locally in your browser with zero network requests. Best score lives in memory for this session only (no localStorage).',
    scoreLabel: 'Score',
    bestLabel: 'Session Best',
    livesLabel: 'Lives',
    streakLabel: 'Streak',
    difficultyLabel: 'Difficulty',
    diffNames: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
    diffHints: { easy: '4 lives · Chill', normal: '3 lives · Classic', hard: '3 lives · Fast' },
    startBtn: 'Start Game',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    readyTitle: 'Slice the Fruit!',
    readyHint: 'Drag with your mouse or swipe on touchscreens to slice flying fruit and dodge bombs.',
    pausedTitle: 'Paused',
    pausedHint: 'Press Space / P or click Resume to continue',
    endedBombTitle: 'Boom! Hit a Bomb',
    endedBombHint: 'Slicing a bomb ends the run immediately. Watch out for the burning fuse!',
    endedMissTitle: 'Out of Lives!',
    endedMissHint: 'Too many fruits dropped past the bottom edge. Try another run!',
    newBestBadge: 'New Session Best',
    slicedLabel: 'Sliced',
    missedLabel: 'Missed',
    maxStreakLabel: 'Max Streak',
    multiSliceLabel: 'Multi-Slices',
    multiSliceBanner: (count, bonus) => `${count}-COMBO! +${bonus}`,
    legendTitle: 'Scoring & Rules',
    legendFruits: 'Watermelon/Orange/Apple +10, Peach +12, Lemon/Kiwi +15, Dragonfruit +20 (scales with streak multiplier)',
    legendMulti: `Slicing ${MULTI_SLICE_MIN}+ fruits in one swipe awards count × ${MULTI_SLICE_BONUS_PER_FRUIT} bonus points`,
    legendCombo: 'Keep your streak alive: 3 / 6 / 10 / 15 hits unlock 1.5× / 2× / 2.5× / 3× multiplier',
    legendBomb: 'Slicing a bomb ends the game immediately; letting it fall is completely safe',
    legendMiss: 'Missing an unsliced fruit costs 1 life and resets your streak',
    controlsTitle: 'Controls',
    controls: [
      { key: 'Mouse Drag', desc: 'Hold and drag across fruits to slice' },
      { key: 'Touch Swipe', desc: 'Swipe directly across fruits on mobile' },
      { key: 'Space / P', desc: 'Start, pause, or resume' },
      { key: 'R', desc: 'Restart immediately' },
    ],
    canvasAria: 'Fruit slicer game canvas',
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 保存なし',
    privacyNote: 'すべての処理と描画はブラウザ内で完結し、通信は一切ありません。ベストスコアはこのページのメモリ内のみ（localStorage 不使用）で保持されます。',
    scoreLabel: 'スコア',
    bestLabel: 'ページ内ベスト',
    livesLabel: 'ライフ',
    streakLabel: '連続',
    difficultyLabel: '難易度',
    diffNames: { easy: 'かんたん', normal: 'ふつう', hard: 'むずかしい' },
    diffHints: { easy: 'ライフ 4 · ゆっくり', normal: 'ライフ 3 · 標準', hard: 'ライフ 3 · 高速' },
    startBtn: 'ゲーム開始',
    pauseBtn: '一時停止',
    resumeBtn: '再開',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一回',
    readyTitle: 'フルーツを切ろう！',
    readyHint: 'マウスドラッグやスワイプで飛び上がる果物を斬り、爆弾をよけてコンボを決めよう！',
    pausedTitle: '一時停止中',
    pausedHint: 'スペース / P またはボタンで再開',
    endedBombTitle: '爆弾に当たった！',
    endedBombHint: '爆弾を切ると即ゲームオーバー。導火線に注意しよう。',
    endedMissTitle: 'ライフ切れ！',
    endedMissHint: '落としすぎました。リズムをつかんで再挑戦！',
    newBestBadge: 'ベスト記録更新',
    slicedLabel: 'カット数',
    missedLabel: '取り逃し',
    maxStreakLabel: '最大連続',
    multiSliceLabel: '同時コンボ',
    multiSliceBanner: (count, bonus) => `${count} 連切り！+${bonus}`,
    legendTitle: 'ルールと得点',
    legendFruits: 'スイカ/オレンジ/リンゴ +10、モモ +12、レモン/キウイ +15、ドラゴンフルーツ +20（連続倍率適用）',
    legendMulti: `ひと振りで ${MULTI_SLICE_MIN} 個以上同時に切ると 個数 × ${MULTI_SLICE_BONUS_PER_FRUIT} 点ボーナス`,
    legendCombo: '取り逃しなしで連続 3 / 6 / 10 / 15 回になると 1.5× / 2× / 2.5× / 3× 倍率',
    legendBomb: '爆弾を切ると即終了。切らずに落ちるのはセーフ',
    legendMiss: '果物を切らずに落とすとライフ -1、連続リセット',
    controlsTitle: '操作方法',
    controls: [
      { key: 'マウスドラッグ', desc: '左ボタンを押しながらなぞって斬る' },
      { key: 'スワイプ', desc: '指で果物をなぞって真っ二つに' },
      { key: 'スペース / P', desc: '開始・一時停止・再開' },
      { key: 'R', desc: 'すぐにやり直す' },
    ],
    canvasAria: 'フルーツスライスゲーム画面',
  },
}

function createEmptyEffects(): EffectsState {
  return {
    blade: [],
    halves: [],
    particles: [],
    splats: [],
    texts: [],
    missMarks: [],
    flashAlpha: 0,
    shakeMs: 0,
    shakeIntensity: 0,
  }
}

function pickLocale(language: string): SupportedLocale {
  if (language === 'en-US' || language === 'ja-JP') return language
  return 'zh-CN'
}

function drawWoodBackground(ctx: CanvasRenderingContext2D) {
  // Warm dark walnut cutting-board backdrop so bright fruits pop clearly
  const grad = ctx.createRadialGradient(
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.35,
    60,
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.5,
    STAGE_WIDTH * 0.72
  )
  grad.addColorStop(0, '#5a3a22')
  grad.addColorStop(0.55, '#3b2415')
  grad.addColorStop(1, '#24150c')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT)

  // Subtle horizontal bamboo/plank grain
  ctx.save()
  const plankCount = 6
  const plankH = STAGE_HEIGHT / plankCount
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 178, 0.025)' : 'rgba(0, 0, 0, 0.05)'
    ctx.fillRect(0, y, STAGE_WIDTH, plankH)

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(STAGE_WIDTH, y)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255, 210, 160, 0.035)'
    ctx.lineWidth = 1
    for (let g = 0; g < 3; g++) {
      const gy = y + 18 + g * 24
      ctx.beginPath()
      ctx.moveTo(0, gy)
      ctx.bezierCurveTo(
        STAGE_WIDTH * 0.33,
        gy + (i % 2 === 0 ? 4 : -4),
        STAGE_WIDTH * 0.66,
        gy + (i % 2 === 0 ? -3 : 3),
        STAGE_WIDTH,
        gy
      )
      ctx.stroke()
    }
  }
  ctx.restore()

  // Soft vignette frame
  const vignette = ctx.createRadialGradient(
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.5,
    STAGE_HEIGHT * 0.42,
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.5,
    STAGE_WIDTH * 0.68
  )
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.38)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT)
}

function drawFruitArtwork(
  ctx: CanvasRenderingContext2D,
  kind: FruitKind,
  radius: number,
  showInterior: boolean
) {
  const spec = FRUIT_SPECS[kind]

  if (showInterior) {
    // Draw outer rind first
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fillStyle = spec.rindColor
    ctx.fill()

    // Inner pith ring for citrus/watermelon/dragonfruit
    const pithRadius = radius * (kind === 'watermelon' ? 0.88 : kind === 'orange' ? 0.89 : 0.9)
    if (kind === 'watermelon' || kind === 'orange' || kind === 'lemon' || kind === 'dragonfruit') {
      ctx.beginPath()
      ctx.arc(0, 0, pithRadius, 0, Math.PI * 2)
      ctx.fillStyle = kind === 'watermelon' ? '#e8f5c8' : '#fff8e7'
      ctx.fill()
    }

    const fleshRadius = radius * (kind === 'watermelon' ? 0.78 : kind === 'orange' ? 0.81 : 0.84)
    ctx.beginPath()
    ctx.arc(0, 0, fleshRadius, 0, Math.PI * 2)
    ctx.fillStyle = spec.innerColor
    ctx.fill()

    // Interior details
    if (kind === 'watermelon') {
      ctx.fillStyle = '#231815'
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const sx = Math.cos(a) * fleshRadius * 0.56
        const sy = Math.sin(a) * fleshRadius * 0.56
        ctx.save()
        ctx.translate(sx, sy)
        ctx.rotate(a + Math.PI / 2)
        ctx.beginPath()
        ctx.ellipse(0, 0, 2.2, 4.2, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    } else if (kind === 'orange' || kind === 'lemon') {
      ctx.strokeStyle = '#fff9eb'
      ctx.lineWidth = 2.2
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(Math.cos(a) * fleshRadius, Math.sin(a) * fleshRadius)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2)
      ctx.fillStyle = '#fff9eb'
      ctx.fill()
    } else if (kind === 'kiwi') {
      ctx.beginPath()
      ctx.ellipse(0, 0, radius * 0.34, radius * 0.28, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#e8f5cf'
      ctx.fill()
      ctx.fillStyle = '#241c15'
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(Math.cos(a) * radius * 0.44, Math.sin(a) * radius * 0.39, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (kind === 'dragonfruit') {
      ctx.fillStyle = '#1f1b24'
      for (let i = 0; i < 18; i++) {
        const a = i * 2.399
        const dist = Math.sqrt((i + 1) / 18) * fleshRadius * 0.85
        ctx.beginPath()
        ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 1.9, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (kind === 'apple') {
      ctx.fillStyle = '#5c341d'
      ctx.beginPath()
      ctx.ellipse(-4.5, 0, 2.3, 4.4, -0.35, 0, Math.PI * 2)
      ctx.ellipse(4.5, 0, 2.3, 4.4, 0.35, 0, Math.PI * 2)
      ctx.fill()
    } else if (kind === 'peach') {
      ctx.beginPath()
      ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2)
      ctx.fillStyle = '#b54a3f'
      ctx.fill()
    }
    return
  }

  // Drop shadow for whole fruit
  ctx.save()
  ctx.beginPath()
  ctx.arc(4, 7, radius * 0.96, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)'
  ctx.fill()
  ctx.restore()

  if (kind === 'watermelon') {
    const g = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 4, 0, 0, radius)
    g.addColorStop(0, '#50a64c')
    g.addColorStop(0.65, '#2d7a36')
    g.addColorStop(1, '#1a4a20')
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()

    // Dark wavy stripes
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.clip()
    ctx.strokeStyle = '#183f1d'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath()
      const sx = s * radius * 0.38
      ctx.moveTo(sx, -radius)
      ctx.quadraticCurveTo(sx + (s % 2 === 0 ? 7 : -7), 0, sx, radius)
      ctx.stroke()
    }
    ctx.restore()
  } else if (kind === 'orange') {
    const g = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 3, 0, 0, radius)
    g.addColorStop(0, '#ffbd54')
    g.addColorStop(0.65, '#f5841f')
    g.addColorStop(1, '#bf570c')
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()

    // Tiny leaf
    ctx.fillStyle = '#3b9433'
    ctx.beginPath()
    ctx.ellipse(6, -radius + 2, 9, 4.5, -0.45, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#5c3c1e'
    ctx.fillRect(-1.5, -radius - 4, 3, 8)
  } else if (kind === 'apple') {
    const g = ctx.createRadialGradient(-radius * 0.25, -radius * 0.3, 3, 0, 0, radius * 1.05)
    g.addColorStop(0, '#ff5c63')
    g.addColorStop(0.65, '#d92b36')
    g.addColorStop(1, '#8c1720')
    ctx.beginPath()
    ctx.arc(0, 2, radius * 0.96, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()

    // Stem & leaf
    ctx.strokeStyle = '#633c1b'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, -radius * 0.72)
    ctx.quadraticCurveTo(3, -radius * 1.15, 7, -radius * 1.12)
    ctx.stroke()
    ctx.fillStyle = '#47a63c'
    ctx.beginPath()
    ctx.ellipse(9, -radius * 0.85, 10, 4.8, -0.3, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === 'lemon') {
    const g = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 3, 0, 0, radius * 1.2)
    g.addColorStop(0, '#fff79e')
    g.addColorStop(0.6, '#f4d026')
    g.addColorStop(1, '#c49d0a')
    ctx.beginPath()
    ctx.ellipse(0, 0, radius * 1.18, radius * 0.84, 0, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()
    // Tips
    ctx.beginPath()
    ctx.arc(-radius * 1.12, 0, 4.5, 0, Math.PI * 2)
    ctx.arc(radius * 1.12, 0, 4.5, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === 'kiwi') {
    const g = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 3, 0, 0, radius * 1.05)
    g.addColorStop(0, '#b28558')
    g.addColorStop(0.65, '#8d633a')
    g.addColorStop(1, '#5a3b1f')
    ctx.beginPath()
    ctx.ellipse(0, 0, radius * 1.04, radius * 0.92, 0, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()
    // Subtle fuzzy specks
    ctx.fillStyle = 'rgba(255, 240, 210, 0.25)'
    for (let i = 0; i < 14; i++) {
      const a = i * 2.1
      const d = (0.28 + (i % 4) * 0.16) * radius
      ctx.beginPath()
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.88, 1.3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (kind === 'peach') {
    const g = ctx.createRadialGradient(-radius * 0.25, -radius * 0.3, 4, 0, 0, radius)
    g.addColorStop(0, '#ffe0ba')
    g.addColorStop(0.55, '#ff9c8a')
    g.addColorStop(1, '#d95757')
    ctx.beginPath()
    ctx.arc(0, 1, radius * 0.98, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()

    // Soft crease
    ctx.strokeStyle = 'rgba(180, 60, 60, 0.28)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(0, -radius * 0.88)
    ctx.quadraticCurveTo(radius * 0.18, 0, 0, radius * 0.85)
    ctx.stroke()

    ctx.fillStyle = '#47a63c'
    ctx.beginPath()
    ctx.ellipse(-6, -radius * 0.9, 9, 4.5, 0.35, 0, Math.PI * 2)
    ctx.fill()
  } else if (kind === 'dragonfruit') {
    const g = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 4, 0, 0, radius)
    g.addColorStop(0, '#ff5ca3')
    g.addColorStop(0.65, '#d92677')
    g.addColorStop(1, '#8c1248')
    ctx.beginPath()
    ctx.ellipse(0, 0, radius * 0.92, radius * 1.04, 0, 0, Math.PI * 2)
    ctx.fillStyle = g
    ctx.fill()

    // Green flame fins
    ctx.fillStyle = '#7fc942'
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      ctx.save()
      ctx.rotate(a)
      ctx.beginPath()
      ctx.moveTo(-4, -radius * 0.72)
      ctx.quadraticCurveTo(0, -radius * 1.24, 5, -radius * 0.72)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }

  // Glossy specular highlight
  ctx.save()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)'
  ctx.beginPath()
  ctx.ellipse(-radius * 0.32, -radius * 0.34, radius * 0.26, radius * 0.14, -0.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawBomb(ctx: CanvasRenderingContext2D, radius: number, elapsedMs: number) {
  // Shadow
  ctx.beginPath()
  ctx.arc(4, 7, radius * 0.98, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)'
  ctx.fill()

  // Metallic dark sphere
  const g = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 4, 0, 0, radius)
  g.addColorStop(0, '#5a606c')
  g.addColorStop(0.55, '#252932')
  g.addColorStop(1, '#0e1015')
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = g
  ctx.fill()

  // Pulsing red danger ring
  const pulse = 0.55 + 0.45 * Math.sin(elapsedMs * 0.015)
  ctx.strokeStyle = `rgba(255, 72, 66, ${0.45 + pulse * 0.45})`
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, radius - 3, 0, Math.PI * 2)
  ctx.stroke()

  // Fuse cap
  ctx.fillStyle = '#404552'
  ctx.fillRect(-7, -radius - 4, 14, 10)

  // Fuse cord
  ctx.strokeStyle = '#d1b58c'
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, -radius - 4)
  ctx.quadraticCurveTo(9, -radius - 16, 16, -radius - 12)
  ctx.stroke()

  // Animated spark
  const sparkR = 5 + Math.sin(elapsedMs * 0.04) * 2
  const sparkGrad = ctx.createRadialGradient(16, -radius - 12, 1, 16, -radius - 12, sparkR * 2.1)
  sparkGrad.addColorStop(0, '#fffce6')
  sparkGrad.addColorStop(0.4, '#ffae2b')
  sparkGrad.addColorStop(1, 'rgba(255, 70, 30, 0)')
  ctx.fillStyle = sparkGrad
  ctx.beginPath()
  ctx.arc(16, -radius - 12, sparkR * 2.1, 0, Math.PI * 2)
  ctx.fill()

  // Warning cross icon
  ctx.strokeStyle = 'rgba(255, 82, 72, 0.92)'
  ctx.lineWidth = 3.8
  ctx.lineCap = 'round'
  const c = radius * 0.34
  ctx.beginPath()
  ctx.moveTo(-c, -c)
  ctx.lineTo(c, c)
  ctx.moveTo(c, -c)
  ctx.lineTo(-c, c)
  ctx.stroke()
}

function drawEntity(ctx: CanvasRenderingContext2D, entity: GameEntity, elapsedMs: number) {
  ctx.save()
  ctx.translate(entity.x, entity.y)
  ctx.rotate(entity.rotation)
  if (entity.kind === 'bomb') {
    drawBomb(ctx, entity.radius, elapsedMs)
  } else {
    drawFruitArtwork(ctx, entity.kind, entity.radius, false)
  }
  ctx.restore()
}

function drawSlicedHalf(ctx: CanvasRenderingContext2D, half: SlicedHalf) {
  const alpha = Math.max(0, Math.min(1, half.lifeMs / half.maxLifeMs))
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(half.x, half.y)
  ctx.rotate(half.rotation)

  ctx.beginPath()
  if (half.side === -1) {
    ctx.rect(-half.radius * 1.6, -half.radius * 1.6, half.radius * 3.2, half.radius * 1.6)
  } else {
    ctx.rect(-half.radius * 1.6, 0, half.radius * 3.2, half.radius * 1.6)
  }
  ctx.clip()

  drawFruitArtwork(ctx, half.kind, half.radius, true)

  // Clean slice edge highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-half.radius, 0)
  ctx.lineTo(half.radius, 0)
  ctx.stroke()
  ctx.restore()
}

function drawBlade(ctx: CanvasRenderingContext2D, blade: BladePoint[]) {
  if (blade.length < 2) return
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  for (let i = 1; i < blade.length; i++) {
    const p0 = blade[i - 1]
    const p1 = blade[i]
    const ratio = Math.max(0, Math.min(1, p1.lifeMs / p1.maxLifeMs))
    const widthOuter = ratio * 15
    const widthCore = ratio * 6

    ctx.strokeStyle = `rgba(125, 224, 255, ${ratio * 0.55})`
    ctx.lineWidth = widthOuter
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.stroke()

    ctx.strokeStyle = `rgba(255, 255, 255, ${ratio * 0.96})`
    ctx.lineWidth = widthCore
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.stroke()
  }
  ctx.restore()
}

export default function FruitSlicer() {
  const { language } = useI18n()
  const locale = pickLocale(language)
  const copy = COPY[locale]

  const [gameState, setGameState] = useState<FruitSlicerState>(() => createGame('normal'))
  const [bestScore, setBestScore] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const stateRef = useRef<FruitSlicerState>(gameState)
  const bestRef = useRef(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const effectsRef = useRef<EffectsState>(createEmptyEffects())
  const pointerRef = useRef<{ active: boolean; x: number; y: number; pointerId: number | null }>({
    active: false,
    x: 0,
    y: 0,
    pointerId: null,
  })
  const copyRef = useRef(copy)
  copyRef.current = copy

  const syncState = useCallback((next: FruitSlicerState) => {
    stateRef.current = next
    setGameState(next)
    if (next.score > bestRef.current) {
      bestRef.current = next.score
      setBestScore(next.score)
      setIsNewBest(true)
    }
  }, [])

  const spawnJuiceBurst = useCallback(
    (x: number, y: number, color: string, radius: number) => {
      const fx = effectsRef.current
      const drops: { dx: number; dy: number; r: number }[] = []
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2
        const d = radius * (0.65 + Math.random() * 0.75)
        drops.push({
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d,
          r: 4 + Math.random() * 7,
        })
      }
      fx.splats.push({
        x,
        y,
        radius: radius * (0.85 + Math.random() * 0.25),
        color,
        lifeMs: 2600,
        maxLifeMs: 2600,
        drops,
      })
      if (fx.splats.length > 18) fx.splats.shift()

      for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2
        const speed = 130 + Math.random() * 290
        fx.particles.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 80,
          radius: 3 + Math.random() * 4.8,
          color,
          lifeMs: 420 + Math.random() * 260,
          maxLifeMs: 680,
          gravityScale: 0.75,
        })
      }
    },
    []
  )

  const spawnBombExplosion = useCallback((x: number, y: number) => {
    const fx = effectsRef.current
    fx.flashAlpha = 0.85
    fx.shakeMs = 420
    fx.shakeIntensity = 12
    const colors = ['#fff5cc', '#ffae2b', '#ff4d2e', '#3a3a42']
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2
      const speed = 90 + Math.random() * 460
      fx.particles.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 4 + Math.random() * 9,
        color: colors[i % colors.length],
        lifeMs: 520 + Math.random() * 380,
        maxLifeMs: 900,
        gravityScale: 0.25,
      })
    }
  }, [])

  const renderCanvas = useCallback((ctx: CanvasRenderingContext2D) => {
    const state = stateRef.current
    const fx = effectsRef.current

    ctx.save()
    if (fx.shakeMs > 0) {
      const mag = (fx.shakeMs / 420) * fx.shakeIntensity
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2)
    }

    drawWoodBackground(ctx)

    // Background juice splats
    for (const splat of fx.splats) {
      const alpha = Math.max(0, Math.min(1, splat.lifeMs / splat.maxLifeMs)) * 0.42
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = splat.color
      ctx.beginPath()
      ctx.arc(splat.x, splat.y, splat.radius, 0, Math.PI * 2)
      ctx.fill()
      for (const drop of splat.drops) {
        ctx.beginPath()
        ctx.arc(splat.x + drop.dx, splat.y + drop.dy, drop.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // Active fruits & bombs
    for (const entity of state.entities) {
      drawEntity(ctx, entity, state.elapsedMs)
    }

    // Sliced halves
    for (const half of fx.halves) {
      drawSlicedHalf(ctx, half)
    }

    // Juice / explosion particles
    for (const p of fx.particles) {
      const alpha = Math.max(0, Math.min(1, p.lifeMs / p.maxLifeMs))
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Missed fruit markers at bottom edge
    for (const mark of fx.missMarks) {
      const alpha = Math.max(0, Math.min(1, mark.lifeMs / mark.maxLifeMs))
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.strokeStyle = '#ff5252'
      ctx.lineWidth = 4.5
      ctx.lineCap = 'round'
      const my = STAGE_HEIGHT - 28
      ctx.beginPath()
      ctx.moveTo(mark.x - 10, my - 10)
      ctx.lineTo(mark.x + 10, my + 10)
      ctx.moveTo(mark.x + 10, my - 10)
      ctx.lineTo(mark.x - 10, my + 10)
      ctx.stroke()
      ctx.restore()
    }

    // Blade trail
    drawBlade(ctx, fx.blade)

    // Floating score / combo popups
    for (const ft of fx.texts) {
      const alpha = Math.max(0, Math.min(1, ft.lifeMs / ft.maxLifeMs))
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.font = `800 ${ft.size}px Inter, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgba(20, 10, 5, 0.78)'
      ctx.strokeText(ft.text, ft.x, ft.y)
      ctx.fillStyle = ft.color
      ctx.fillText(ft.text, ft.x, ft.y)
      ctx.restore()
    }

    // Explosion white flash
    if (fx.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 245, 210, ${fx.flashAlpha})`
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT)
    }

    ctx.restore()
  }, [])

  const updateEffects = useCallback((dtMs: number) => {
    const fx = effectsRef.current
    const dtSec = dtMs / 1000

    for (let i = fx.blade.length - 1; i >= 0; i--) {
      fx.blade[i].lifeMs -= dtMs
      if (fx.blade[i].lifeMs <= 0) fx.blade.splice(i, 1)
    }

    for (let i = fx.halves.length - 1; i >= 0; i--) {
      const h = fx.halves[i]
      h.vy += BASE_GRAVITY * 0.95 * dtSec
      h.x += h.vx * dtSec
      h.y += h.vy * dtSec
      h.rotation += h.rotationSpeed * dtSec
      h.lifeMs -= dtMs
      if (h.lifeMs <= 0 || h.y > STAGE_HEIGHT + 120) {
        fx.halves.splice(i, 1)
      }
    }

    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i]
      p.vy += BASE_GRAVITY * p.gravityScale * dtSec
      p.x += p.vx * dtSec
      p.y += p.vy * dtSec
      p.lifeMs -= dtMs
      if (p.lifeMs <= 0) fx.particles.splice(i, 1)
    }

    for (let i = fx.splats.length - 1; i >= 0; i--) {
      fx.splats[i].lifeMs -= dtMs
      if (fx.splats[i].lifeMs <= 0) fx.splats.splice(i, 1)
    }

    for (let i = fx.texts.length - 1; i >= 0; i--) {
      const t = fx.texts[i]
      t.y += t.vy * dtSec
      t.lifeMs -= dtMs
      if (t.lifeMs <= 0) fx.texts.splice(i, 1)
    }

    for (let i = fx.missMarks.length - 1; i >= 0; i--) {
      fx.missMarks[i].lifeMs -= dtMs
      if (fx.missMarks[i].lifeMs <= 0) fx.missMarks.splice(i, 1)
    }

    if (fx.flashAlpha > 0) {
      fx.flashAlpha = Math.max(0, fx.flashAlpha - dtMs * 0.0028)
    }
    if (fx.shakeMs > 0) {
      fx.shakeMs = Math.max(0, fx.shakeMs - dtMs)
    }
  }, [])

  // Main animation & fixed-step simulation loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = STAGE_WIDTH * dpr
    canvas.height = STAGE_HEIGHT * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0

    const loop = (now: number) => {
      const rawDt = Math.min(80, Math.max(0, now - lastTime))
      lastTime = now

      const current = stateRef.current
      if (current.status === 'playing') {
        accumulator += rawDt
        while (accumulator >= FIXED_STEP_MS && stateRef.current.status === 'playing') {
          const res = stepGame(stateRef.current, FIXED_STEP_MS)
          accumulator -= FIXED_STEP_MS
          if (!res.ignored) {
            stateRef.current = res.state
            if (res.missedFruits.length > 0) {
              for (const m of res.missedFruits) {
                effectsRef.current.missMarks.push({
                  x: m.x,
                  lifeMs: 850,
                  maxLifeMs: 850,
                })
              }
              syncState(res.state)
            } else if (res.endedByMiss) {
              syncState(res.state)
            }
          }
        }
      } else {
        accumulator = 0
      }

      if (current.status !== 'paused') {
        updateEffects(rawDt)
      }

      renderCanvas(ctx)
      rafId = window.requestAnimationFrame(loop)
    }

    rafId = window.requestAnimationFrame(loop)
    return () => window.cancelAnimationFrame(rafId)
  }, [renderCanvas, syncState, updateEffects])

  const getStagePoint = useCallback((event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * STAGE_HEIGHT,
    }
  }, [])

  const applySliceLine = useCallback(
    (x1: number, y1: number, x2: number, y2: number) => {
      const current = stateRef.current
      if (current.status !== 'playing') return

      const res = sliceSegment(current, x1, y1, x2, y2)
      if (res.ignored) return

      if (res.hitBomb) {
        spawnBombExplosion(res.hitBomb.x, res.hitBomb.y)
        syncState(res.state)
        return
      }

      if (res.slicedFruits.length > 0) {
        const fx = effectsRef.current
        let sumX = 0
        let sumY = 0

        for (const sf of res.slicedFruits) {
          const spec = FRUIT_SPECS[sf.kind]
          sumX += sf.x
          sumY += sf.y
          spawnJuiceBurst(sf.x, sf.y, spec.juiceColor, sf.radius)

          const perpX = -Math.sin(sf.sliceAngle)
          const perpY = Math.cos(sf.sliceAngle)
          const sepSpeed = 125

          fx.halves.push(
            {
              kind: sf.kind,
              side: -1,
              x: sf.x - perpX * 4,
              y: sf.y - perpY * 4,
              vx: sf.vx * 0.4 - perpX * sepSpeed,
              vy: sf.vy * 0.4 - perpY * sepSpeed - 70,
              radius: sf.radius,
              rotation: sf.sliceAngle,
              rotationSpeed: -3.2 - Math.random() * 1.8,
              sliceAngle: sf.sliceAngle,
              lifeMs: 1100,
              maxLifeMs: 1100,
            },
            {
              kind: sf.kind,
              side: 1,
              x: sf.x + perpX * 4,
              y: sf.y + perpY * 4,
              vx: sf.vx * 0.4 + perpX * sepSpeed,
              vy: sf.vy * 0.4 + perpY * sepSpeed - 50,
              radius: sf.radius,
              rotation: sf.sliceAngle,
              rotationSpeed: 3.2 + Math.random() * 1.8,
              sliceAngle: sf.sliceAngle,
              lifeMs: 1100,
              maxLifeMs: 1100,
            }
          )

          fx.texts.push({
            x: sf.x,
            y: sf.y - 16,
            vy: -72,
            text: sf.multiplier > 1 ? `+${sf.points} (${sf.multiplier}×)` : `+${sf.points}`,
            color: sf.multiplier >= 2 ? '#ffe066' : '#ffffff',
            size: sf.multiplier >= 2 ? 22 : 18,
            lifeMs: 760,
            maxLifeMs: 760,
          })
        }

        if (res.multiSliceBonus > 0) {
          fx.shakeMs = 180
          fx.shakeIntensity = 5
          fx.texts.push({
            x: sumX / res.slicedFruits.length,
            y: sumY / res.slicedFruits.length - 44,
            vy: -56,
            text: copyRef.current.multiSliceBanner(res.multiSliceCount, res.multiSliceBonus),
            color: '#7de0ff',
            size: 28,
            lifeMs: 1050,
            maxLifeMs: 1050,
          })
        }

        syncState(res.state)
      }
    },
    [spawnBombExplosion, spawnJuiceBurst, syncState]
  )

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (stateRef.current.status !== 'playing') return
      const pt = getStagePoint(event)
      if (!pt) return
      event.currentTarget.setPointerCapture(event.pointerId)
      pointerRef.current = { active: true, x: pt.x, y: pt.y, pointerId: event.pointerId }
      effectsRef.current.blade.push({ x: pt.x, y: pt.y, lifeMs: 170, maxLifeMs: 170 })
    },
    [getStagePoint]
  )

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const ptr = pointerRef.current
      if (!ptr.active || ptr.pointerId !== event.pointerId) return
      if (stateRef.current.status !== 'playing') return
      const pt = getStagePoint(event)
      if (!pt) return

      const dist = Math.hypot(pt.x - ptr.x, pt.y - ptr.y)
      if (dist >= 3) {
        effectsRef.current.blade.push({ x: pt.x, y: pt.y, lifeMs: 170, maxLifeMs: 170 })
        applySliceLine(ptr.x, ptr.y, pt.x, pt.y)
        ptr.x = pt.x
        ptr.y = pt.y
      }
    },
    [applySliceLine, getStagePoint]
  )

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (pointerRef.current.pointerId === event.pointerId) {
      pointerRef.current.active = false
      pointerRef.current.pointerId = null
    }
  }, [])

  const handleStart = useCallback(() => {
    effectsRef.current = createEmptyEffects()
    setIsNewBest(false)
    syncState(startGame(stateRef.current))
  }, [syncState])

  const handleRestart = useCallback(() => {
    effectsRef.current = createEmptyEffects()
    setIsNewBest(false)
    syncState(restartGame(stateRef.current))
  }, [syncState])

  const handleTogglePause = useCallback(() => {
    syncState(togglePause(stateRef.current))
  }, [syncState])

  const handleSelectDifficulty = useCallback(
    (diff: DifficultyId) => {
      const current = stateRef.current
      if (current.status === 'ready') {
        syncState(setDifficulty(current, diff))
      } else {
        effectsRef.current = createEmptyEffects()
        setIsNewBest(false)
        syncState(restartGame(current, diff))
      }
    },
    [syncState]
  )

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.code === 'Space' || e.key === 'p' || e.key === 'P') {
        e.preventDefault()
        const st = stateRef.current.status
        if (st === 'ready' || st === 'ended') {
          handleStart()
        } else {
          handleTogglePause()
        }
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        handleRestart()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRestart, handleStart, handleTogglePause])

  const multiplier = getComboMultiplier(gameState.streak)
  const livesArray = Array.from({ length: gameState.maxLives }, (_, i) => i < gameState.lives)

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{copy.privacyBadge}</span>
          </div>
          <span className="text-emerald-800/80 dark:text-emerald-300/80">{copy.privacyNote}</span>
        </div>

        {/* Top HUD & controls */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.scoreLabel}</div>
            <div className="mt-0.5 text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
              {gameState.score}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              <span>{copy.bestLabel}</span>
            </div>
            <div className="mt-0.5 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {bestScore}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <Flame className="h-3.5 w-3.5 text-orange-500" />
              <span>{copy.streakLabel}</span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100">
                {gameState.streak}
              </span>
              {multiplier > 1 && (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                  {multiplier}×
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.livesLabel}</div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {livesArray.map((alive, idx) => (
                <Heart
                  key={idx}
                  className={`h-5 w-5 transition-transform ${
                    alive
                      ? 'fill-rose-500 text-rose-500 scale-100'
                      : 'text-gray-300 dark:text-gray-700 scale-90'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Difficulty & action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {copy.difficultyLabel}:
            </span>
            {DIFFICULTY_ORDER.map((diff) => {
              const active = gameState.difficulty === diff
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => handleSelectDifficulty(diff)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  {copy.diffNames[diff]}
                  <span className="ml-1 opacity-75">({copy.diffHints[diff]})</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {gameState.status === 'playing' || gameState.status === 'paused' ? (
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                {gameState.status === 'paused' ? (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {copy.resumeBtn}
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    {copy.pauseBtn}
                  </>
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {gameState.status === 'ready' ? copy.startBtn : copy.restartBtn}
            </button>
          </div>
        </div>

        {/* Game canvas */}
        <div className="relative overflow-hidden rounded-2xl border border-amber-900/40 bg-[#24150c] shadow-lg">
          <canvas
            ref={canvasRef}
            aria-label={copy.canvasAria}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className="block w-full aspect-[800/540] cursor-crosshair select-none"
          />

          {/* Ready Overlay */}
          {gameState.status === 'ready' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-md rounded-2xl border border-white/15 bg-gray-950/85 p-6 text-center text-white shadow-2xl">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 shadow-lg">
                  <Slice className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-xl font-bold">{copy.readyTitle}</h2>
                <p className="mt-2 text-sm text-gray-300">{copy.readyHint}</p>
                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Play className="h-4 w-4" />
                  {copy.startBtn}
                </button>
              </div>
            </div>
          )}

          {/* Paused Overlay */}
          {gameState.status === 'paused' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-gray-950/88 p-6 text-center text-white shadow-2xl">
                <Pause className="mx-auto mb-2 h-8 w-8 text-amber-400" />
                <h2 className="text-xl font-bold">{copy.pausedTitle}</h2>
                <p className="mt-2 text-sm text-gray-300">{copy.pausedHint}</p>
                <div className="mt-5 flex justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    <Play className="h-4 w-4" />
                    {copy.resumeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {copy.restartBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Ended Overlay */}
          {gameState.status === 'ended' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-md rounded-2xl border border-white/15 bg-gray-950/92 p-6 text-center text-white shadow-2xl">
                <div
                  className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${
                    gameState.endReason === 'bomb'
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {gameState.endReason === 'bomb' ? (
                    <Bomb className="h-6 w-6" />
                  ) : (
                    <Trophy className="h-6 w-6" />
                  )}
                </div>

                <h2 className="text-xl font-bold">
                  {gameState.endReason === 'bomb' ? copy.endedBombTitle : copy.endedMissTitle}
                </h2>
                <p className="mt-1.5 text-sm text-gray-300">
                  {gameState.endReason === 'bomb' ? copy.endedBombHint : copy.endedMissHint}
                </p>

                {isNewBest && gameState.score > 0 && (
                  <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    {copy.newBestBadge}
                  </div>
                )}

                <div className="mt-4 text-4xl font-extrabold tabular-nums text-white">
                  {gameState.score}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-white/5 px-2.5 py-2">
                    <div className="text-gray-400">{copy.slicedLabel}</div>
                    <div className="mt-0.5 font-semibold tabular-nums">{gameState.slicedCount}</div>
                  </div>
                  <div className="rounded-lg bg-white/5 px-2.5 py-2">
                    <div className="text-gray-400">{copy.missedLabel}</div>
                    <div className="mt-0.5 font-semibold tabular-nums">{gameState.missedCount}</div>
                  </div>
                  <div className="rounded-lg bg-white/5 px-2.5 py-2">
                    <div className="text-gray-400">{copy.maxStreakLabel}</div>
                    <div className="mt-0.5 font-semibold tabular-nums">{gameState.maxStreak}</div>
                  </div>
                  <div className="rounded-lg bg-white/5 px-2.5 py-2">
                    <div className="text-gray-400">{copy.multiSliceLabel}</div>
                    <div className="mt-0.5 font-semibold tabular-nums">
                      {gameState.multiSliceCount}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRestart}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" />
                  {copy.playAgainBtn}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Legend & Controls */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Info className="h-4 w-4 text-brand-500" />
              {copy.legendTitle}
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              <li>• {copy.legendFruits}</li>
              <li>• {copy.legendMulti}</li>
              <li>• {copy.legendCombo}</li>
              <li>• {copy.legendBomb}</li>
              <li>• {copy.legendMiss}</li>
            </ul>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Slice className="h-4 w-4 text-brand-500" />
              {copy.controlsTitle}
            </h3>
            <dl className="mt-2.5 space-y-2 text-xs">
              {copy.controls.map((item) => (
                <div key={item.key} className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 rounded bg-gray-100 px-2 py-0.5 font-mono font-medium text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                    {item.key}
                  </dt>
                  <dd className="text-right text-gray-600 dark:text-gray-400">{item.desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
