import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_MAX_TRACKED_TRACES,
  DEFAULT_MAX_TRAIL_POINTS,
  DEFAULT_MIN_POINT_DISTANCE,
  type CanvasBounds,
  type TouchCapability,
  type TouchInputType,
  type TouchSummary,
  type TouchTrace,
  type TouchTrackerState,
  computeTouchSummary,
  createTouchTrackerState,
  detectTouchCapability,
  endTouch,
  formatCoord,
  formatPercent,
  moveTouch,
  startTouch,
} from '../../lib/touchScreenTest'
import {
  Crosshair,
  Grid3x3,
  Hand,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  nonTouchTitle: string
  nonTouchDesc: string
  capabilityTouch: string
  capabilityNoTouch: string
  capabilityPointer: string
  capabilityLegacyTouch: string
  capabilityPointsUnit: string
  activeLabel: string
  maxLabel: string
  startsLabel: string
  reportedMaxLabel: string
  reportedMaxUnknown: string
  clearBtn: string
  gridToggle: string
  trailsToggle: string
  coordsToggle: string
  expandBtn: string
  collapseBtn: string
  canvasHintTitle: string
  canvasHintDesc: string
  canvasEscHint: string
  tableTitle: string
  tableEmpty: string
  colId: string
  colType: string
  colCoord: string
  colNormalized: string
  colPressure: string
  colPoints: string
  colStatus: string
  statusActive: string
  statusEnded: string
  typeLabels: Record<TouchInputType, string>
  statsAcceptedLabel: string
  statsDroppedLabel: string
  guideTitle: string
  guides: { title: string; body: string }[]
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零上传、零外部素材、零持久化（触控数据仅存内存，不写入 localStorage）。',
    nonTouchTitle: '未检测到触摸屏设备',
    nonTouchDesc: '当前浏览器报告 maxTouchPoints 为 0，且未检测到粗指针输入。你仍可用鼠标在画布上按下并拖动以模拟单点触控与轨迹测试；如需测试多点触控，请在手机、平板或触控屏笔记本上打开本页。',
    capabilityTouch: '已检测到触摸能力',
    capabilityNoTouch: '非触控设备（鼠标模拟）',
    capabilityPointer: 'Pointer Events',
    capabilityLegacyTouch: 'Touch Events 回退',
    capabilityPointsUnit: '点',
    activeLabel: '当前触点数',
    maxLabel: '历史最大同时触点',
    startsLabel: '累计触控次数',
    reportedMaxLabel: '设备上报最大触点',
    reportedMaxUnknown: '未上报',
    clearBtn: '清除画布与统计',
    gridToggle: '网格参考线',
    trailsToggle: '保留松开轨迹',
    coordsToggle: '显示坐标标注',
    expandBtn: '全屏测试',
    collapseBtn: '退出全屏',
    canvasHintTitle: '在画布上单指/多指滑动以检测触控',
    canvasHintDesc: '支持多点同时触控与轨迹绘制；鼠标可模拟单点拖动。画布已禁用默认滚动与缩放。',
    canvasEscHint: '按 Esc 退出全屏测试',
    tableTitle: '触点明细（当前与最近）',
    tableEmpty: '暂无触控记录，请在上方画布触摸或拖动鼠标。',
    colId: '编号',
    colType: '输入类型',
    colCoord: '像素坐标',
    colNormalized: '归一化位置',
    colPressure: '压感',
    colPoints: '轨迹点数',
    colStatus: '状态',
    statusActive: '按住中',
    statusEnded: '已松开',
    typeLabels: {
      touch: '触摸',
      mouse: '鼠标',
      pen: '手写笔',
      unknown: '未知',
    },
    statsAcceptedLabel: '有效采样点',
    statsDroppedLabel: '超出限长丢弃',
    guideTitle: '检测建议与常见异常说明',
    guides: [
      {
        title: '排查断触与死区',
        body: '开启「网格参考线」与「保留松开轨迹」，使用全屏测试从屏幕四边与四角缓慢画「米」字及平行条纹。若某区域轨迹突然中断、跳变或无法落笔，可能存在触控死区或排线接触不良。',
      },
      {
        title: '检查多点触控上限',
        body: '将多根手指同时按在画布上，观察「当前触点数」与「历史最大同时触点」是否与设备规格一致（常见手机和平板支持 5–10 点）。注意部分系统对 3–5 指手势有快捷截屏/切屏拦截。',
      },
      {
        title: '识别鬼触（Ghost Touch）',
        body: '双手离开屏幕静止观察 15–30 秒。若画布在无人触碰时自发出现轨迹或计数跳动，通常与贴膜起泡/静电、劣质充电器干扰或触控层老化有关。',
      },
      {
        title: '边缘手势干扰',
        body: '在全面屏设备边缘滑入可能触发系统返回或通知栏手势，属于操作系统拦截而非屏幕损坏；可先在屏幕边缘内侧几毫米处慢速滑动排查。',
      },
    ],
  },
  'en-US': {
    privacyNote: 'Runs 100% locally in your browser. Zero uploads, zero external assets, and zero persistence (touch data stays in memory only — never written to localStorage).',
    nonTouchTitle: 'No touch screen detected',
    nonTouchDesc: 'Your browser reports maxTouchPoints = 0 and no coarse pointer input. You can still click and drag with a mouse to simulate single-point touch and trail drawing. Open this page on a phone, tablet, or touchscreen laptop to test multi-touch.',
    capabilityTouch: 'Touch input detected',
    capabilityNoTouch: 'Non-touch device (mouse simulation)',
    capabilityPointer: 'Pointer Events',
    capabilityLegacyTouch: 'Touch Events fallback',
    capabilityPointsUnit: 'pts',
    activeLabel: 'Active Touch Points',
    maxLabel: 'Peak Simultaneous Touches',
    startsLabel: 'Total Touch Starts',
    reportedMaxLabel: 'Browser maxTouchPoints',
    reportedMaxUnknown: 'Not reported',
    clearBtn: 'Clear Canvas & Stats',
    gridToggle: 'Grid Overlay',
    trailsToggle: 'Keep Ended Trails',
    coordsToggle: 'Show Coordinates',
    expandBtn: 'Fullscreen Test',
    collapseBtn: 'Exit Fullscreen',
    canvasHintTitle: 'Touch or drag across the canvas with one or more fingers',
    canvasHintDesc: 'Tracks simultaneous multi-touch points and trails. Mouse drag simulates a single point. Default scrolling and pinch-zoom are disabled inside the pad.',
    canvasEscHint: 'Press Esc to exit fullscreen test',
    tableTitle: 'Touch Points Detail (Active & Recent)',
    tableEmpty: 'No touch data yet. Touch or drag inside the canvas above.',
    colId: 'ID',
    colType: 'Input Type',
    colCoord: 'Pixels',
    colNormalized: 'Normalized',
    colPressure: 'Pressure',
    colPoints: 'Trail Pts',
    colStatus: 'Status',
    statusActive: 'Active',
    statusEnded: 'Ended',
    typeLabels: {
      touch: 'Touch',
      mouse: 'Mouse',
      pen: 'Pen',
      unknown: 'Unknown',
    },
    statsAcceptedLabel: 'Accepted samples',
    statsDroppedLabel: 'Dropped (trail cap)',
    guideTitle: 'Testing Tips & Common Issues',
    guides: [
      {
        title: 'Spot Dead Zones',
        body: 'Enable Grid Overlay and Keep Ended Trails, enter Fullscreen Test, and slowly draw parallel stripes and diagonals edge-to-edge. Gaps or sudden jumps indicate possible dead zones or digitizer issues.',
      },
      {
        title: 'Verify Multi-Touch Limit',
        body: 'Press multiple fingers down together and compare Peak Simultaneous Touches against your device spec (typically 5–10 points). Note that 3- to 5-finger OS gestures may intercept touches.',
      },
      {
        title: 'Detect Ghost Touches',
        body: 'Keep your hands off the screen for 15–30 seconds. Spontaneous trails or changing counts may stem from static, a damaged screen protector, charging interference, or an aging digitizer.',
      },
      {
        title: 'Edge Gesture Interference',
        body: 'Swiping right from screen edges may trigger system back/notification gestures. That is OS-level behavior, not a hardware fault — test a few millimeters inward to confirm.',
      },
    ],
  },
  'ja-JP': {
    privacyNote: '100% ブラウザ内でローカル動作。データ送信・外部素材・永続保存なし（タッチデータはメモリ上のみで保持し、localStorage には書き込みません）。',
    nonTouchTitle: 'タッチパネルが検出されませんでした',
    nonTouchDesc: 'ブラウザから maxTouchPoints = 0（粗いポインターなし）と報告されています。マウスドラッグでシングルタッチと軌跡のシミュレーションは可能です。マルチタッチをテストする場合は、スマートフォン・タブレット・タッチ対応 PC で開いてください。',
    capabilityTouch: 'タッチ入力を検出',
    capabilityNoTouch: '非タッチ端末（マウス代用）',
    capabilityPointer: 'Pointer Events',
    capabilityLegacyTouch: 'Touch Events フォールバック',
    capabilityPointsUnit: '点',
    activeLabel: '現在のタッチ数',
    maxLabel: '最大同時タッチ数',
    startsLabel: '累計タッチ回数',
    reportedMaxLabel: '端末の最大対応点数',
    reportedMaxUnknown: '未報告',
    clearBtn: 'キャンバスと統計をクリア',
    gridToggle: 'グリッド線',
    trailsToggle: '離した軌跡を残す',
    coordsToggle: '座標ラベル表示',
    expandBtn: '全画面テスト',
    collapseBtn: '全画面を終了',
    canvasHintTitle: 'キャンバスを 1 本または複数本の指でなぞってください',
    canvasHintDesc: 'マルチタッチの同時認識と軌跡描画に対応。マウスで単一点ドラッグを模擬できます。キャンバス内のスクロール・ズームは無効化されています。',
    canvasEscHint: 'Esc キーで全画面テストを終了',
    tableTitle: 'タッチポイント詳細（現在・直近）',
    tableEmpty: 'まだタッチ記録がありません。上のキャンバスをタッチまたはドラッグしてください。',
    colId: 'ID',
    colType: '入力種別',
    colCoord: '座標 (px)',
    colNormalized: '正規化位置',
    colPressure: '筆圧',
    colPoints: '軌跡点数',
    colStatus: '状態',
    statusActive: 'タッチ中',
    statusEnded: '離上',
    typeLabels: {
      touch: 'タッチ',
      mouse: 'マウス',
      pen: 'ペン',
      unknown: '不明',
    },
    statsAcceptedLabel: '有効サンプル数',
    statsDroppedLabel: '上限超過で破棄',
    guideTitle: '確認のコツとよくある不具合',
    guides: [
      {
        title: '無反応エリア（デッドゾーン）の確認',
        body: 'グリッド線と「離した軌跡を残す」をオンにして全画面テストへ入り、縦横・対角線にゆっくりなぞります。線が途切れたり大きく飛ぶ箇所があれば反応不良の可能性があります。',
      },
      {
        title: 'マルチタッチ上限の確認',
        body: '複数の指を同時に置き、最大同時タッチ数が端末仕様（一般的に 5〜10 点）と一致するか確認します。OS の 3〜5 本指ジェスチャーで中断される場合があります。',
      },
      {
        title: 'ゴーストタッチの確認',
        body: '画面に触れずに 15〜30 秒様子を見ます。勝手に軌跡が描かれたり点数が増える場合、静電気・フィルムの気泡・充電器ノイズ・パネル劣化が疑われます。',
      },
      {
        title: '画面端のシステムジェスチャー',
        body: '画面端からスワイプすると OS の戻る操作や通知シェードが反応することがありますが、故障ではなく OS 側の制御です。少し内側からなぞって確認してください。',
      },
    ],
  },
}

const DEFAULT_CAPABILITY: TouchCapability = {
  hasTouchEvents: false,
  hasPointerEvents: true,
  maxTouchPoints: 0,
  isTouchDevice: false,
}

const TRACKER_OPTIONS = {
  maxTrailPoints: DEFAULT_MAX_TRAIL_POINTS,
  minDistance: DEFAULT_MIN_POINT_DISTANCE,
  maxTraces: DEFAULT_MAX_TRACKED_TRACES,
  clamp: true,
}

const UI_SYNC_INTERVAL_MS = 50
const MOUSE_FALLBACK_ID = -1

type ExtendedTouch = React.Touch & {
  force?: number
  radiusX?: number
  radiusY?: number
}

function toTouchRawInput(touch: React.Touch, timestamp: number) {
  const ext = touch as ExtendedTouch
  return {
    x: touch.clientX,
    y: touch.clientY,
    timestamp,
    pressure: ext.force,
    radiusX: ext.radiusX,
    radiusY: ext.radiusY,
  }
}

function drawCanvasScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  traces: readonly TouchTrace[],
  options: {
    showGrid: boolean
    keepTrails: boolean
    showCoords: boolean
    isDark: boolean
  },
) {
  ctx.clearRect(0, 0, width, height)

  // Background fill for crisp contrast in both themes
  ctx.fillStyle = options.isDark ? '#0b1220' : '#f8fafc'
  ctx.fillRect(0, 0, width, height)

  if (options.showGrid) {
    const step = 48
    ctx.save()
    ctx.strokeStyle = options.isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.16)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0)
      ctx.lineTo(x + 0.5, height)
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(width, y + 0.5)
    }
    ctx.stroke()

    // Center crosshairs & diagonal edge guides
    ctx.strokeStyle = options.isDark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(37, 99, 235, 0.2)'
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    ctx.moveTo(width / 2, 0)
    ctx.lineTo(width / 2, height)
    ctx.moveTo(0, height / 2)
    ctx.lineTo(width, height / 2)
    ctx.moveTo(0, 0)
    ctx.lineTo(width, height)
    ctx.moveTo(width, 0)
    ctx.lineTo(0, height)
    ctx.stroke()
    ctx.restore()
  }

  // Draw trails first, then active reticles on top
  for (const trace of traces) {
    if (!trace.active && !options.keepTrails) continue
    if (trace.points.length === 0) continue

    ctx.save()
    ctx.strokeStyle = trace.color
    ctx.globalAlpha = trace.active ? 0.92 : 0.42
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (trace.points.length > 1) {
      ctx.lineWidth = trace.active ? 4 : 2.5
      ctx.beginPath()
      ctx.moveTo(trace.points[0].x, trace.points[0].y)
      for (let i = 1; i < trace.points.length; i++) {
        ctx.lineTo(trace.points[i].x, trace.points[i].y)
      }
      ctx.stroke()
    }

    // Start anchor dot
    const first = trace.points[0]
    ctx.fillStyle = trace.color
    ctx.beginPath()
    ctx.arc(first.x, first.y, trace.active ? 4 : 3, 0, Math.PI * 2)
    ctx.fill()

    // Ended marker
    if (!trace.active) {
      const last = trace.points[trace.points.length - 1]
      ctx.strokeStyle = trace.color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(last.x, last.y, 7, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }

  // Draw active touch markers & labels
  for (const trace of traces) {
    if (!trace.active || trace.points.length === 0) continue
    const last = trace.points[trace.points.length - 1]

    const rx = last.radiusX && last.radiusX >= 10 ? Math.min(last.radiusX, 90) : 26
    const ry = last.radiusY && last.radiusY >= 10 ? Math.min(last.radiusY, 90) : 26

    ctx.save()
    // Crosshair lines across canvas for this active point
    ctx.strokeStyle = trace.color
    ctx.globalAlpha = 0.28
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(last.x, 0)
    ctx.lineTo(last.x, height)
    ctx.moveTo(0, last.y)
    ctx.lineTo(width, last.y)
    ctx.stroke()

    // Contact halo
    ctx.globalAlpha = 0.2
    ctx.fillStyle = trace.color
    ctx.beginPath()
    ctx.ellipse(last.x, last.y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()

    // Contact ring
    ctx.globalAlpha = 0.95
    ctx.strokeStyle = trace.color
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(last.x, last.y, rx, ry, 0, 0, Math.PI * 2)
    ctx.stroke()

    // Center badge
    ctx.fillStyle = trace.color
    ctx.beginPath()
    ctx.arc(last.x, last.y, 13, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = '600 11px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`#${trace.label}`, last.x, last.y + 0.5)

    // Optional coordinate pill
    if (options.showCoords) {
      const pressurePart =
        last.pressure !== undefined && last.pressure > 0
          ? `  P:${last.pressure.toFixed(2)}`
          : ''
      const label = `(${formatCoord(last.x)}, ${formatCoord(last.y)}) ${formatPercent(last.nx, 0)},${formatPercent(last.ny, 0)}${pressurePart}`
      ctx.font = '500 11px "JetBrains Mono", monospace'
      const textWidth = ctx.measureText(label).width
      const padX = 7
      const pillW = textWidth + padX * 2
      const pillH = 22
      let pillX = last.x - pillW / 2
      let pillY = last.y - Math.max(ry, 26) - pillH - 8
      if (pillY < 6) pillY = last.y + Math.max(ry, 26) + 8
      if (pillX < 6) pillX = 6
      if (pillX + pillW > width - 6) pillX = Math.max(6, width - pillW - 6)

      ctx.fillStyle = options.isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.94)'
      ctx.strokeStyle = trace.color
      ctx.lineWidth = 1.25
      ctx.beginPath()
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(pillX, pillY, pillW, pillH, 6)
      } else {
        ctx.rect(pillX, pillY, pillW, pillH)
      }
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = options.isDark ? '#f1f5f9' : '#0f172a'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, pillX + padX, pillY + pillH / 2 + 0.5)
    }

    ctx.restore()
  }
}

export default function TouchScreenTest() {
  const { language } = useI18n()
  const t = TEXT[language]

  const [capability, setCapability] = useState<TouchCapability>(DEFAULT_CAPABILITY)
  const [showGrid, setShowGrid] = useState(true)
  const [keepTrails, setKeepTrails] = useState(true)
  const [showCoords, setShowCoords] = useState(true)
  const [isExpanded, setIsExpanded] = useState(false)
  const [summary, setSummary] = useState<TouchSummary>(() =>
    computeTouchSummary(createTouchTrackerState()),
  )

  const trackerRef = useRef<TouchTrackerState>(createTouchTrackerState())
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastSyncRef = useRef<number>(0)
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 })
  const mouseDownRef = useRef(false)
  const optionsRef = useRef({ showGrid, keepTrails, showCoords })
  optionsRef.current = { showGrid, keepTrails, showCoords }

  const isDarkTheme = () => {
    if (typeof document === 'undefined') return false
    return document.documentElement.classList.contains('dark')
  }

  const renderNow = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width, height } = sizeRef.current
    if (width <= 0 || height <= 0) return

    drawCanvasScene(ctx, width, height, trackerRef.current.traces, {
      showGrid: optionsRef.current.showGrid,
      keepTrails: optionsRef.current.keepTrails,
      showCoords: optionsRef.current.showCoords,
      isDark: isDarkTheme(),
    })
  }, [])

  const scheduleRender = useCallback(() => {
    if (typeof window === 'undefined' || rafRef.current !== null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      renderNow()
    })
  }, [renderNow])

  const syncSummary = useCallback((force = false) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (!force && now - lastSyncRef.current < UI_SYNC_INTERVAL_MS) return
    lastSyncRef.current = now
    setSummary(computeTouchSummary(trackerRef.current))
  }, [])

  // Detect browser capability on mount
  useEffect(() => {
    setCapability(detectTouchCapability())
  }, [])

  // Observe canvas container size and keep DPR sharp
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round(rect.width))
      const height = Math.max(1, Math.round(rect.height))
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
      }
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      sizeRef.current = { width, height }
      scheduleRender()
    }

    updateSize()

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateSize)
      observer.observe(canvas)
    }
    window.addEventListener('resize', updateSize)

    // Watch root theme class changes so canvas background updates seamlessly
    let mutationObserver: MutationObserver | null = null
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      mutationObserver = new MutationObserver(() => scheduleRender())
      mutationObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      })
    }

    return () => {
      if (observer) observer.disconnect()
      if (mutationObserver) mutationObserver.disconnect()
      window.removeEventListener('resize', updateSize)
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [scheduleRender, isExpanded])

  // Re-render whenever display toggles change
  useEffect(() => {
    scheduleRender()
  }, [showGrid, keepTrails, showCoords, scheduleRender])

  // Sync fullscreen exit and Escape shortcut
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (typeof document !== 'undefined' && !document.fullscreenElement) {
        setIsExpanded(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isExpanded) {
        setIsExpanded(false)
        if (typeof document !== 'undefined' && document.fullscreenElement) {
          void document.exitFullscreen?.().catch(() => {})
        }
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isExpanded])

  const getBounds = useCallback((): CanvasBounds | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    }
  }, [])

  const usePointerEvents = capability.hasPointerEvents

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (!usePointerEvents) return
      event.preventDefault()
      const bounds = getBounds()
      if (!bounds) return

      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Ignore if capture is unsupported for this pointer
      }

      trackerRef.current = startTouch(
        trackerRef.current,
        event.pointerId,
        event.pointerType,
        {
          x: event.clientX,
          y: event.clientY,
          timestamp: event.timeStamp,
          pressure: event.pressure,
          radiusX: event.width ? event.width / 2 : undefined,
          radiusY: event.height ? event.height / 2 : undefined,
        },
        bounds,
        TRACKER_OPTIONS,
      )
      scheduleRender()
      syncSummary(true)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (!usePointerEvents) return
      if (!trackerRef.current.activeIds.includes(event.pointerId)) return
      event.preventDefault()
      const bounds = getBounds()
      if (!bounds) return

      trackerRef.current = moveTouch(
        trackerRef.current,
        event.pointerId,
        {
          x: event.clientX,
          y: event.clientY,
          timestamp: event.timeStamp,
          pressure: event.pressure,
          radiusX: event.width ? event.width / 2 : undefined,
          radiusY: event.height ? event.height / 2 : undefined,
        },
        bounds,
        TRACKER_OPTIONS,
      )
      scheduleRender()
      syncSummary(false)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handlePointerUpOrCancel = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (!usePointerEvents) return
      if (!trackerRef.current.activeIds.includes(event.pointerId)) return
      event.preventDefault()
      const bounds = getBounds()

      trackerRef.current = endTouch(
        trackerRef.current,
        event.pointerId,
        {
          x: event.clientX,
          y: event.clientY,
          timestamp: event.timeStamp,
          pressure: event.pressure,
          radiusX: event.width ? event.width / 2 : undefined,
          radiusY: event.height ? event.height / 2 : undefined,
        },
        bounds,
        TRACKER_OPTIONS,
      )
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
      } catch {
        // Ignore capture release errors
      }
      scheduleRender()
      syncSummary(true)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  // Legacy Touch Events fallback when PointerEvent is unavailable
  const handleTouchStart = useCallback(
    (event: React.TouchEvent<HTMLCanvasElement>) => {
      if (usePointerEvents) return
      event.preventDefault()
      const bounds = getBounds()
      if (!bounds) return
      let next = trackerRef.current
      for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i]
        next = startTouch(
          next,
          touch.identifier,
          'touch',
          toTouchRawInput(touch, event.timeStamp),
          bounds,
          TRACKER_OPTIONS,
        )
      }
      trackerRef.current = next
      scheduleRender()
      syncSummary(true)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handleTouchMove = useCallback(
    (event: React.TouchEvent<HTMLCanvasElement>) => {
      if (usePointerEvents) return
      event.preventDefault()
      const bounds = getBounds()
      if (!bounds) return
      let next = trackerRef.current
      for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i]
        next = moveTouch(
          next,
          touch.identifier,
          toTouchRawInput(touch, event.timeStamp),
          bounds,
          TRACKER_OPTIONS,
        )
      }
      trackerRef.current = next
      scheduleRender()
      syncSummary(false)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handleTouchEndOrCancel = useCallback(
    (event: React.TouchEvent<HTMLCanvasElement>) => {
      if (usePointerEvents) return
      event.preventDefault()
      const bounds = getBounds()
      let next = trackerRef.current
      for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i]
        next = endTouch(
          next,
          touch.identifier,
          toTouchRawInput(touch, event.timeStamp),
          bounds,
          TRACKER_OPTIONS,
        )
      }
      trackerRef.current = next
      scheduleRender()
      syncSummary(true)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  // Legacy Mouse fallback when PointerEvent is unavailable
  const handleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (usePointerEvents) return
      const bounds = getBounds()
      if (!bounds) return
      mouseDownRef.current = true
      trackerRef.current = startTouch(
        trackerRef.current,
        MOUSE_FALLBACK_ID,
        'mouse',
        { x: event.clientX, y: event.clientY, timestamp: event.timeStamp },
        bounds,
        TRACKER_OPTIONS,
      )
      scheduleRender()
      syncSummary(true)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (usePointerEvents || !mouseDownRef.current) return
      const bounds = getBounds()
      if (!bounds) return
      trackerRef.current = moveTouch(
        trackerRef.current,
        MOUSE_FALLBACK_ID,
        { x: event.clientX, y: event.clientY, timestamp: event.timeStamp },
        bounds,
        TRACKER_OPTIONS,
      )
      scheduleRender()
      syncSummary(false)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handleMouseUp = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (usePointerEvents || !mouseDownRef.current) return
      mouseDownRef.current = false
      const bounds = getBounds()
      trackerRef.current = endTouch(
        trackerRef.current,
        MOUSE_FALLBACK_ID,
        { x: event.clientX, y: event.clientY, timestamp: event.timeStamp },
        bounds,
        TRACKER_OPTIONS,
      )
      scheduleRender()
      syncSummary(true)
    },
    [getBounds, scheduleRender, syncSummary, usePointerEvents],
  )

  const handleClear = useCallback(() => {
    mouseDownRef.current = false
    trackerRef.current = createTouchTrackerState()
    syncSummary(true)
    scheduleRender()
  }, [scheduleRender, syncSummary])

  const handleToggleFullscreen = useCallback(async () => {
    if (isExpanded) {
      setIsExpanded(false)
      if (typeof document !== 'undefined' && document.fullscreenElement) {
        try {
          await document.exitFullscreen?.()
        } catch {
          // Ignore exit errors
        }
      }
      return
    }

    setIsExpanded(true)
    const el = containerRef.current
    if (el && typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen()
      } catch {
        // Fallback to in-page fixed overlay if Fullscreen API is blocked
      }
    }
  }, [isExpanded])

  const recentTraces = useMemo(() => {
    const active = [...summary.activeTraces].reverse()
    const ended = [...summary.endedTraces].reverse().slice(0, 10)
    return [...active, ...ended]
  }, [summary.activeTraces, summary.endedTraces])

  const hasAnyTrace = summary.traceCount > 0

  return (
    <ToolPage>
      <div className="space-y-4">
        {/* Privacy note */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
          <p>{t.privacyNote}</p>
        </div>

        {/* Non-touch device notice */}
        {!capability.isTouchDevice && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
            <MousePointerClick className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="font-semibold">{t.nonTouchTitle}</p>
              <p className="text-amber-800/90 dark:text-amber-200/85">{t.nonTouchDesc}</p>
            </div>
          </div>
        )}

        {/* Top metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{t.activeLabel}</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold font-mono text-blue-600 dark:text-blue-400">
                {summary.activeCount}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.capabilityPointsUnit}</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{t.maxLabel}</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {summary.maxSimultaneous}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.capabilityPointsUnit}</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{t.startsLabel}</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold font-mono text-gray-900 dark:text-gray-100">
                {summary.totalTouchStarts}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{t.reportedMaxLabel}</div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                {capability.maxTouchPoints > 0 ? capability.maxTouchPoints : t.reportedMaxUnknown}
              </span>
              {capability.maxTouchPoints > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">{t.capabilityPointsUnit}</span>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white px-3.5 py-2 text-sm font-medium transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {t.clearBtn}
            </button>

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              {isExpanded ? t.collapseBtn : t.expandBtn}
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-300">
              <Hand className="w-3.5 h-3.5" />
              {capability.isTouchDevice ? t.capabilityTouch : t.capabilityNoTouch}
              {' · '}
              {usePointerEvents ? t.capabilityPointer : t.capabilityLegacyTouch}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={e => setShowGrid(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
              />
              <Grid3x3 className="w-3.5 h-3.5 text-gray-500" />
              {t.gridToggle}
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={keepTrails}
                onChange={e => setKeepTrails(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
              />
              <Layers className="w-3.5 h-3.5 text-gray-500" />
              {t.trailsToggle}
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={showCoords}
                onChange={e => setShowCoords(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
              />
              <Crosshair className="w-3.5 h-3.5 text-gray-500" />
              {t.coordsToggle}
            </label>
          </div>
        </div>

        {/* Interactive canvas container */}
        <div
          ref={containerRef}
          className={
            isExpanded
              ? 'fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 flex flex-col'
              : 'relative rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-slate-50 dark:bg-slate-950 shadow-sm'
          }
        >
          {isExpanded && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white/95 dark:bg-gray-900/95 border-b border-gray-200 dark:border-gray-800 backdrop-blur">
              <div className="flex items-center gap-4 text-sm font-mono">
                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                  {t.activeLabel}: {summary.activeCount}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {t.maxLabel}: {summary.maxSimultaneous}
                </span>
                <span className="hidden sm:inline text-xs font-sans text-gray-500 dark:text-gray-400">
                  {t.canvasEscHint}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.clearBtn}
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggleFullscreen()}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  {t.collapseBtn}
                </button>
              </div>
            </div>
          )}

          <div className={isExpanded ? 'relative flex-1 min-h-0' : 'relative h-[420px] sm:h-[480px] w-full'}>
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              onLostPointerCapture={handlePointerUpOrCancel}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEndOrCancel}
              onTouchCancel={handleTouchEndOrCancel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="block w-full h-full touch-none select-none cursor-crosshair"
            />

            {!hasAnyTrace && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <div className="rounded-2xl bg-white/85 dark:bg-gray-900/80 border border-gray-200/80 dark:border-gray-700/70 backdrop-blur-sm px-6 py-5 max-w-md shadow-sm">
                  <Hand className="w-8 h-8 mx-auto text-blue-500 mb-2.5" />
                  <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {t.canvasHintTitle}
                  </p>
                  <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {t.canvasHintDesc}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Active & recent touch point table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.tableTitle}</h2>
            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 font-mono">
              <span>{t.statsAcceptedLabel}: {summary.totalPointsAccepted}</span>
              <span>{t.statsDroppedLabel}: {summary.totalPointsDropped}</span>
            </div>
          </div>

          {recentTraces.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">{t.tableEmpty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{t.colId}</th>
                    <th className="py-2 pr-3 font-medium">{t.colType}</th>
                    <th className="py-2 pr-3 font-medium">{t.colCoord}</th>
                    <th className="py-2 pr-3 font-medium">{t.colNormalized}</th>
                    <th className="py-2 pr-3 font-medium">{t.colPressure}</th>
                    <th className="py-2 pr-3 font-medium">{t.colPoints}</th>
                    <th className="py-2 font-medium">{t.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                  {recentTraces.map(trace => {
                    const last = trace.points[trace.points.length - 1]
                    return (
                      <tr key={`${trace.id}-${trace.label}`} className="font-mono text-xs">
                        <td className="py-2 pr-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: trace.color }}
                            />
                            #{trace.label}
                          </span>
                        </td>
                        <td className="py-2 pr-3 font-sans text-gray-700 dark:text-gray-300">
                          {t.typeLabels[trace.pointerType]}
                        </td>
                        <td className="py-2 pr-3 text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {last ? `${formatCoord(last.x)}, ${formatCoord(last.y)}` : '—'}
                        </td>
                        <td className="py-2 pr-3 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          {last ? `${formatPercent(last.nx)}, ${formatPercent(last.ny)}` : '—'}
                        </td>
                        <td className="py-2 pr-3 text-gray-600 dark:text-gray-400">
                          {last && last.pressure !== undefined ? last.pressure.toFixed(2) : '—'}
                        </td>
                        <td className="py-2 pr-3 text-gray-700 dark:text-gray-300">
                          {trace.points.length}
                          {trace.droppedPoints > 0 ? ` (+${trace.droppedPoints})` : ''}
                        </td>
                        <td className="py-2 font-sans">
                          <span
                            className={
                              trace.active
                                ? 'inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2 py-0.5 text-[11px] font-medium'
                                : 'inline-flex items-center rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-0.5 text-[11px] font-medium'
                            }
                          >
                            {trace.active ? t.statusActive : t.statusEnded}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Guide cards */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Info className="w-4 h-4 text-blue-500" />
            {t.guideTitle}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {t.guides.map(item => (
              <div
                key={item.title}
                className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 p-3"
              >
                <h3 className="text-xs font-semibold text-gray-900 dark:text-gray-100 mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
