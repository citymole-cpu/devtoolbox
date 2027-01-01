import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_MAX_SAMPLES,
  DEFAULT_MAX_STROKES,
  DEFAULT_MAX_STROKE_WIDTH,
  DEFAULT_MAX_TREND_POINTS,
  DEFAULT_MIN_STROKE_WIDTH,
  type PressureCurve,
  type StylusCapability,
  type StylusPointerType,
  type StylusSample,
  type StylusStroke,
  computeStylusStats,
  createEmptyStats,
  detectStylusCapability,
  formatDegrees,
  formatPercent,
  formatPressure,
  formatStylusReport,
  getRecentTrendSamples,
  normalizeStylusSample,
  pressureToStrokeWidth,
} from '../../lib/stylusTest'
import {
  Check,
  Compass,
  Copy,
  Grid3x3,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  MousePointer,
  PenTool,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react'

const POINTER_COLORS: Record<StylusPointerType, string> = {
  pen: '#4f46e5', // indigo-600
  touch: '#059669', // emerald-600
  mouse: '#d97706', // amber-600
  unknown: '#6b7280', // gray-500
}

const POINTER_BADGE_CLASSES: Record<StylusPointerType, string> = {
  pen: 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  touch: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  mouse: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  unknown: 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700',
}

interface LocaleText {
  privacyNote: string
  noPenTitle: string
  noPenDesc: string
  pointerEventsSupported: string
  pointerEventsUnsupported: string
  coalescedSupported: string
  coalescedUnsupported: string
  penActiveBanner: string
  stateIdle: string
  stateHover: string
  stateDrawing: string
  currentInput: string
  currentPressure: string
  currentTilt: string
  currentTwist: string
  currentWidth: string
  twistUnsupported: string
  clearBtn: string
  copyBtn: string
  copiedBtn: string
  copyFailed: string
  gridToggle: string
  colorByTypeToggle: string
  coalescedToggle: string
  tiltCursorToggle: string
  expandBtn: string
  collapseBtn: string
  minWidthLabel: string
  maxWidthLabel: string
  curveLabel: string
  curveOptions: Record<PressureCurve, string>
  canvasHintTitle: string
  canvasHintDesc: string
  canvasEscHint: string
  typeLabels: Record<StylusPointerType, string>
  tiltRadarTitle: string
  tiltRadarNote: string
  trendTitle: string
  trendEmpty: string
  trendPressure: string
  trendTiltX: string
  trendTiltY: string
  statsTitle: string
  statStrokes: string
  statSamples: string
  statHoverSamples: string
  statBreakdown: string
  statMaxPressure: string
  statAvgPressure: string
  statPressureLevels: string
  statPenOnly: string
  statTiltXRange: string
  statTiltYRange: string
  statMaxTiltMag: string
  statTwistRange: string
  statClamped: string
  signalPen: string
  signalVarPressure: string
  signalTilt: string
  signalTwist: string
  signalYes: string
  signalNo: string
  guideTitle: string
  guides: { title: string; body: string }[]
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零持久化（不写入 localStorage）、零上传、无外部素材，所有笔迹与采样仅保留在当前页面内存中。',
    noPenTitle: '未检测到触控笔输入（可用鼠标/手指试画）',
    noPenDesc: '压感（pressure）、倾斜（tiltX/tiltY）与扭转（twist）依赖硬件、驱动与浏览器支持。当前若无触控笔/数位板，可直接用鼠标或手指在画布上试画验证笔迹，但鼠标通常只输出固定压感（按下 0.5 / 悬停 0）且倾斜为 0°。',
    pointerEventsSupported: 'Pointer Events 可用',
    pointerEventsUnsupported: 'Pointer Events 不可用',
    coalescedSupported: '支持 getCoalescedEvents',
    coalescedUnsupported: '不支持合并事件',
    penActiveBanner: '已识别到真实触控笔（pointerType = pen）输入',
    stateIdle: '待输入',
    stateHover: '悬停中',
    stateDrawing: '书写中',
    currentInput: '当前输入类型',
    currentPressure: '当前压感',
    currentTilt: '当前倾斜',
    currentTwist: '笔杆扭转',
    currentWidth: '实时笔宽',
    twistUnsupported: '未上报 / 0°',
    clearBtn: '清空画布与统计',
    copyBtn: '复制报告',
    copiedBtn: '已复制',
    copyFailed: '复制失败，请检查剪贴板权限',
    gridToggle: '网格',
    colorByTypeToggle: '按类型着色',
    coalescedToggle: '合并高采样',
    tiltCursorToggle: '倾角光标',
    expandBtn: '全屏画布',
    collapseBtn: '退出全屏',
    minWidthLabel: '最小笔宽',
    maxWidthLabel: '最大笔宽',
    curveLabel: '压感曲线',
    curveOptions: {
      linear: '线性',
      soft: '轻柔',
      firm: '偏硬',
    },
    canvasHintTitle: '在画布上使用触控笔轻重落笔与倾斜滑动',
    canvasHintDesc: '笔迹粗细随压感实时变化；支持悬停检测倾斜角。无笔设备可用鼠标或手指试画。',
    canvasEscHint: '按 Esc 退出全屏画布',
    typeLabels: {
      pen: '触控笔 (pen)',
      touch: '触摸 (touch)',
      mouse: '鼠标 (mouse)',
      unknown: '未知',
    },
    tiltRadarTitle: '倾斜方向雷达',
    tiltRadarNote: '基于 tiltX / tiltY (-90° ~ 90°)',
    trendTitle: '实时压感与倾斜走势',
    trendEmpty: '在画布上落笔后显示最近采样曲线。',
    trendPressure: '压感 (0–1)',
    trendTiltX: 'tiltX',
    trendTiltY: 'tiltY',
    statsTitle: '采样统计汇总',
    statStrokes: '笔画数',
    statSamples: '有效采样点',
    statHoverSamples: '悬停采样点',
    statBreakdown: '输入分布（笔 / 触 / 鼠）',
    statMaxPressure: '最大压感',
    statAvgPressure: '平均压感',
    statPressureLevels: '已捕获压感级数',
    statPenOnly: '仅笔输入压感区间',
    statTiltXRange: 'tiltX 范围',
    statTiltYRange: 'tiltY 范围',
    statMaxTiltMag: '最大合成倾角',
    statTwistRange: 'twist 范围',
    statClamped: '越界钳制点数',
    signalPen: '检测到笔输入',
    signalVarPressure: '压感连续变化',
    signalTilt: '倾斜信号',
    signalTwist: '扭转信号',
    signalYes: '已检测',
    signalNo: '未检测',
    guideTitle: '使用说明与排查提示',
    guides: [
      {
        title: '1. 如何判断触控笔压感是否正常',
        body: '用触控笔从极轻滑到重压画几条长线：线条粗细应平滑由细变粗，压感走势曲线呈斜坡状，且“已捕获压感级数”明显高于 2。如果始终固定在 0.500，通常是驱动未启用或浏览器将笔识别为鼠标。',
      },
      {
        title: '2. 为什么 tiltX / tiltY 或 twist 没有变化',
        body: '并非所有触控笔与数位板都内置倾斜传感器或旋转（twist）传感器。tiltX/tiltY 范围在 -90° ~ 90°，twist 范围在 0° ~ 359°。若始终为 0°，说明当前硬件或浏览器驱动未上报对应字段。',
      },
      {
        title: '3. 压感曲线与合并事件说明',
        body: '“轻柔”曲线会放大轻压区域的笔宽变化，“偏硬”需要更大力度才能达到最大笔宽。“合并高采样”启用 getCoalescedEvents() 以还原浏览器在帧间合并的高频笔迹点，曲线更顺滑。',
      },
      {
        title: '4. 与触摸屏测试的区别',
        body: '本工具聚焦单支触控笔的压感、倾斜、扭转与笔宽响应；如果需要检测多点触控与屏幕盲区，请使用站内的“触摸屏测试”工具。',
      },
    ],
  },
  'en-US': {
    privacyNote: '100% local in your browser — zero persistence (no localStorage writes), zero uploads, and no external assets. All strokes and telemetry stay in memory only.',
    noPenTitle: 'No stylus input detected yet (try drawing with mouse or touch)',
    noPenDesc: 'Pressure, tilt (tiltX/tiltY), and twist depend on your hardware, driver, OS, and browser. Without a stylus or drawing tablet, you can still draw with a mouse or finger to verify canvas rendering, though mice typically emit fixed pressure (0.5 down / 0 hover) and 0° tilt.',
    pointerEventsSupported: 'Pointer Events ready',
    pointerEventsUnsupported: 'Pointer Events unavailable',
    coalescedSupported: 'getCoalescedEvents supported',
    coalescedUnsupported: 'No coalesced events',
    penActiveBanner: 'Active stylus input detected (pointerType = pen)',
    stateIdle: 'Idle',
    stateHover: 'Hovering',
    stateDrawing: 'Drawing',
    currentInput: 'Input Type',
    currentPressure: 'Pressure',
    currentTilt: 'Tilt',
    currentTwist: 'Barrel Twist',
    currentWidth: 'Stroke Width',
    twistUnsupported: 'Unreported / 0°',
    clearBtn: 'Clear Canvas & Stats',
    copyBtn: 'Copy Report',
    copiedBtn: 'Copied',
    copyFailed: 'Copy failed — check clipboard permissions',
    gridToggle: 'Grid',
    colorByTypeToggle: 'Color by Type',
    coalescedToggle: 'Coalesced Events',
    tiltCursorToggle: 'Tilt Cursor',
    expandBtn: 'Expand Canvas',
    collapseBtn: 'Exit Fullscreen',
    minWidthLabel: 'Min Width',
    maxWidthLabel: 'Max Width',
    curveLabel: 'Pressure Curve',
    curveOptions: {
      linear: 'Linear',
      soft: 'Soft',
      firm: 'Firm',
    },
    canvasHintTitle: 'Draw with your stylus using light-to-firm pressure and tilt',
    canvasHintDesc: 'Stroke width responds to live pressure; hover shows tilt angle when supported. Mouse/touch work for quick checks.',
    canvasEscHint: 'Press Esc to exit fullscreen canvas',
    typeLabels: {
      pen: 'Pen (stylus)',
      touch: 'Touch',
      mouse: 'Mouse',
      unknown: 'Unknown',
    },
    tiltRadarTitle: 'Tilt Direction Radar',
    tiltRadarNote: 'Mapped from tiltX / tiltY (-90° to 90°)',
    trendTitle: 'Live Pressure & Tilt Trend',
    trendEmpty: 'Draw on the canvas to plot recent pressure and tilt samples.',
    trendPressure: 'Pressure (0–1)',
    trendTiltX: 'tiltX',
    trendTiltY: 'tiltY',
    statsTitle: 'Sampling Statistics',
    statStrokes: 'Strokes',
    statSamples: 'Active Samples',
    statHoverSamples: 'Hover Samples',
    statBreakdown: 'Breakdown (pen / touch / mouse)',
    statMaxPressure: 'Max Pressure',
    statAvgPressure: 'Avg Pressure',
    statPressureLevels: 'Captured Pressure Levels',
    statPenOnly: 'Pen-Only Pressure Range',
    statTiltXRange: 'tiltX Range',
    statTiltYRange: 'tiltY Range',
    statMaxTiltMag: 'Max Combined Tilt',
    statTwistRange: 'twist Range',
    statClamped: 'Clamped Out-of-Range',
    signalPen: 'Pen Input',
    signalVarPressure: 'Variable Pressure',
    signalTilt: 'Tilt Signal',
    signalTwist: 'Twist Signal',
    signalYes: 'Detected',
    signalNo: 'Not seen',
    guideTitle: 'Usage Notes & Troubleshooting',
    guides: [
      {
        title: '1. Checking if pen pressure works properly',
        body: 'Draw slow strokes fading from very light touch to firm press. Line thickness should ramp smoothly, the trend graph should slope cleanly, and captured pressure levels should exceed 2. A constant 0.500 usually means driver/browser fallback to mouse mode.',
      },
      {
        title: '2. Why tiltX / tiltY or twist stays at 0°',
        body: 'Not every stylus or drawing tablet includes tilt or barrel-rotation (twist) sensors. tiltX/tiltY span -90° to 90° and twist spans 0° to 359°. Constant 0° indicates the hardware, driver, or browser is not reporting those fields.',
      },
      {
        title: '3. Pressure curves & coalesced events',
        body: 'Soft emphasizes light pressure sensitivity; Firm requires heavier presses to reach max width. Coalesced Events uses getCoalescedEvents() to recover high-frequency samples batched between animation frames for smoother strokes.',
      },
      {
        title: '4. Difference from Touch Screen Test',
        body: 'This tool focuses specifically on stylus pressure, tilt, twist, and variable stroke width. Use the Touch Screen Test tool if you need multi-touch and screen dead-zone testing.',
      },
    ],
  },
  'ja-JP': {
    privacyNote: '100% ブラウザ内でローカル実行 — 永続化なし（localStorage に保存しません）、外部送信なし、外部素材なし。すべてのストロークと数値はメモリ内のみで保持されます。',
    noPenTitle: 'スタイラス入力はまだ検出されていません（マウス／指でも試せます）',
    noPenDesc: '筆圧（pressure）・傾き（tiltX/tiltY）・回転（twist）はハードウェア・ドライバ・OS・ブラウザの対応に依存します。ペン非接続環境でもマウスや指で描画確認できますが、マウスは通常固定の筆圧（押下 0.5／ホバー 0）・傾き 0° を返します。',
    pointerEventsSupported: 'Pointer Events 対応',
    pointerEventsUnsupported: 'Pointer Events 非対応',
    coalescedSupported: 'getCoalescedEvents 対応',
    coalescedUnsupported: '合成イベント非対応',
    penActiveBanner: 'スタイラス入力を検出しました（pointerType = pen）',
    stateIdle: '待機中',
    stateHover: 'ホバー中',
    stateDrawing: '描画中',
    currentInput: '現在の入力種別',
    currentPressure: '現在の筆圧',
    currentTilt: '現在の傾き',
    currentTwist: '軸回転 (twist)',
    currentWidth: 'リアルタイム線幅',
    twistUnsupported: '未通知 / 0°',
    clearBtn: 'キャンバスと統計を消去',
    copyBtn: 'レポートをコピー',
    copiedBtn: 'コピーしました',
    copyFailed: 'コピーに失敗しました。クリップボード権限を確認してください',
    gridToggle: 'グリッド',
    colorByTypeToggle: '種別で色分け',
    coalescedToggle: '高頻度補間',
    tiltCursorToggle: '傾きカーソル',
    expandBtn: '全画面キャンバス',
    collapseBtn: '全画面を終了',
    minWidthLabel: '最小線幅',
    maxWidthLabel: '最大線幅',
    curveLabel: '筆圧カーブ',
    curveOptions: {
      linear: 'リニア',
      soft: 'ソフト',
      firm: 'ハード',
    },
    canvasHintTitle: 'スタイラスで強弱や傾きを変えながら描いてください',
    canvasHintDesc: '線幅は筆圧に応じてリアルタイムに変化します。ホバー時の傾き取得にも対応。マウス・指でも描画可能です。',
    canvasEscHint: 'Esc キーで全画面表示を終了',
    typeLabels: {
      pen: 'スタイラス (pen)',
      touch: 'タッチ (touch)',
      mouse: 'マウス (mouse)',
      unknown: '不明',
    },
    tiltRadarTitle: '傾き方向レーダー',
    tiltRadarNote: 'tiltX / tiltY (-90° ~ 90°)',
    trendTitle: 'リアルタイム筆圧・傾き推移',
    trendEmpty: 'キャンバスに描画すると直近サンプルの推移を表示します。',
    trendPressure: '筆圧 (0–1)',
    trendTiltX: 'tiltX',
    trendTiltY: 'tiltY',
    statsTitle: 'サンプリング統計',
    statStrokes: 'ストローク数',
    statSamples: '有効サンプル数',
    statHoverSamples: 'ホバーサンプル数',
    statBreakdown: '入力内訳（ペン / タッチ / マウス）',
    statMaxPressure: '最大筆圧',
    statAvgPressure: '平均筆圧',
    statPressureLevels: '検出筆圧ステップ数',
    statPenOnly: 'ペンのみ筆圧範囲',
    statTiltXRange: 'tiltX 範囲',
    statTiltYRange: 'tiltY 範囲',
    statMaxTiltMag: '最大合成傾き角',
    statTwistRange: 'twist 範囲',
    statClamped: '範囲外クランプ数',
    signalPen: 'ペン入力検出',
    signalVarPressure: '筆圧変化',
    signalTilt: '傾き信号',
    signalTwist: '回転信号',
    signalYes: '検出あり',
    signalNo: '未検出',
    guideTitle: '使い方とトラブルシューティング',
    guides: [
      {
        title: '1. 筆圧が正常に効いているか確認する',
        body: 'ごく軽いタッチから強い筆圧まで徐々に力を入れながら長い線を引いてください。線幅が滑らかに太くなり、推移グラフがスロープ状に変化し、検出ステップ数が 2 を大きく超えていれば正常です。常に 0.500 固定の場合はドライバ設定やブラウザのマウス互換動作を確認してください。',
      },
      {
        title: '2. tiltX / tiltY や twist が変化しない理由',
        body: 'すべてのスタイラスやペンタブレットが傾き・回転（twist）センサーを搭載しているわけではありません。tiltX/tiltY は -90°〜90°、twist は 0°〜359° です。常に 0° の場合はハードウェアやドライバが値を返していません。',
      },
      {
        title: '3. 筆圧カーブと高頻度補間',
        body: '「ソフト」は弱い筆圧でも太くなりやすく、「ハード」は強い筆圧で最大線幅に達します。「高頻度補間」は getCoalescedEvents() を使ってフレーム間にまとめられた座標点を取り出し、より滑らかな線を描画します。',
      },
      {
        title: '4. タッチスクリーンテストとの違い',
        body: '本ツールはスタイラスの筆圧・傾き・回転・線幅応答に特化しています。マルチタッチや反応しない領域の検査には「タッチスクリーンテスト」をご利用ください。',
      },
    ],
  },
}

function TrendChart({
  samples,
  text,
}: {
  samples: StylusSample[]
  text: LocaleText
}) {
  const width = 600
  const height = 148
  const padX = 28
  const padY = 14
  const plotW = width - padX * 2
  const plotH = height - padY * 2

  const paths = useMemo(() => {
    if (samples.length < 2) return null
    const stepX = plotW / Math.max(1, samples.length - 1)
    let pressureD = ''
    let tiltXD = ''
    let tiltYD = ''

    samples.forEach((s, i) => {
      const x = padX + i * stepX
      const py = padY + (1 - Math.max(0, Math.min(1, s.pressure))) * plotH
      pressureD += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${py.toFixed(1)}`

      const tx = s.tiltX === null ? 0 : s.tiltX
      const ty = s.tiltY === null ? 0 : s.tiltY
      const txY = padY + (0.5 - tx / 180) * plotH
      const tyY = padY + (0.5 - ty / 180) * plotH
      tiltXD += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${txY.toFixed(1)}`
      tiltYD += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${tyY.toFixed(1)}`
    })

    return { pressureD, tiltXD, tiltYD }
  }, [samples, plotW, plotH])

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{text.trendTitle}</h2>
        <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
            {text.trendPressure}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-sky-500" />
            {text.trendTiltX}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-rose-500" />
            {text.trendTiltY}
          </span>
        </div>
      </div>

      {!paths ? (
        <div className="h-[148px] flex items-center justify-center rounded-lg border border-dashed border-gray-200 dark:border-gray-800 text-xs text-gray-400 dark:text-gray-500">
          {text.trendEmpty}
        </div>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[148px] overflow-visible">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padY + (1 - t) * plotH
            return (
              <g key={t}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className={t === 0.5 ? 'text-gray-300 dark:text-gray-700' : 'text-gray-100 dark:text-gray-800'}
                  strokeDasharray={t === 0.5 ? '4 4' : undefined}
                  strokeWidth={1}
                />
                {(t === 0 || t === 0.5 || t === 1) && (
                  <text
                    x={padX - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize={9}
                    fill="currentColor"
                    className="text-gray-400 dark:text-gray-500 font-mono"
                  >
                    {t.toFixed(1)}
                  </text>
                )}
              </g>
            )
          })}
          <path d={paths.tiltXD} fill="none" stroke="#0ea5e9" strokeWidth={1.5} strokeOpacity={0.75} />
          <path d={paths.tiltYD} fill="none" stroke="#f43f5e" strokeWidth={1.5} strokeOpacity={0.75} />
          <path d={paths.pressureD} fill="none" stroke="#4f46e5" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      )}
    </div>
  )
}

function TiltRadar({
  tiltX,
  tiltY,
  twist,
  title,
  note,
}: {
  tiltX: number | null
  tiltY: number | null
  twist: number | null
  title: string
  note: string
}) {
  const size = 136
  const c = size / 2
  const r = 52
  const tx = tiltX ?? 0
  const ty = tiltY ?? 0
  const dotX = c + (tx / 90) * r
  const dotY = c + (ty / 90) * r
  const hasTwist = twist !== null && twist !== 0

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col items-center justify-center">
      <div className="w-full flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-indigo-500" />
          {title}
        </span>
      </div>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="my-1">
        <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" className="text-gray-200 dark:text-gray-700" strokeWidth={1.5} />
        <circle cx={c} cy={c} r={r * 0.66} fill="none" stroke="currentColor" className="text-gray-100 dark:text-gray-800" strokeWidth={1} strokeDasharray="3 3" />
        <circle cx={c} cy={c} r={r * 0.33} fill="none" stroke="currentColor" className="text-gray-100 dark:text-gray-800" strokeWidth={1} strokeDasharray="3 3" />
        <line x1={c - r} y1={c} x2={c + r} y2={c} stroke="currentColor" className="text-gray-200 dark:text-gray-700" strokeWidth={1} />
        <line x1={c} y1={c - r} x2={c} y2={c + r} stroke="currentColor" className="text-gray-200 dark:text-gray-700" strokeWidth={1} />
        <line x1={c} y1={c} x2={dotX} y2={dotY} stroke="#4f46e5" strokeWidth={2.5} strokeLinecap="round" />
        <circle cx={dotX} cy={dotY} r={5.5} fill="#4f46e5" />
        {hasTwist && (
          <g transform={`translate(${dotX}, ${dotY}) rotate(${twist})`}>
            <line x1={0} y1={-11} x2={0} y2={11} stroke="#0ea5e9" strokeWidth={2} strokeLinecap="round" />
            <circle cx={0} cy={-11} r={2} fill="#0ea5e9" />
          </g>
        )}
        <text x={c} y={12} textAnchor="middle" fontSize={9} fill="currentColor" className="text-gray-400 font-mono">-90°</text>
        <text x={c} y={size - 4} textAnchor="middle" fontSize={9} fill="currentColor" className="text-gray-400 font-mono">+90°</text>
        <text x={4} y={c + 3} textAnchor="start" fontSize={9} fill="currentColor" className="text-gray-400 font-mono">-90°</text>
        <text x={size - 4} y={c + 3} textAnchor="end" fontSize={9} fill="currentColor" className="text-gray-400 font-mono">+90°</text>
      </svg>
      <span className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">{note}</span>
    </div>
  )
}

export default function StylusTest() {
  const { language } = useI18n()
  const text = TEXT[language] ?? TEXT['zh-CN']

  const capability = useMemo<StylusCapability>(() => detectStylusCapability(), [])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const strokesRef = useRef<StylusStroke[]>([])
  const allSamplesRef = useRef<StylusSample[]>([])
  const activeStrokeMapRef = useRef<Map<number, StylusStroke>>(new Map())
  const nextStrokeIdRef = useRef(1)
  const rafRef = useRef<number | null>(null)
  const dirtyRef = useRef(false)
  const copyTimerRef = useRef<number | null>(null)

  const [showGrid, setShowGrid] = useState(true)
  const [colorByType, setColorByType] = useState(true)
  const [useCoalesced, setUseCoalesced] = useState(true)
  const [showTiltCursor, setShowTiltCursor] = useState(true)
  const [minWidth, setMinWidth] = useState(DEFAULT_MIN_STROKE_WIDTH)
  const [maxWidth, setMaxWidth] = useState(DEFAULT_MAX_STROKE_WIDTH)
  const [curve, setCurve] = useState<PressureCurve>('linear')
  const [expanded, setExpanded] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  const [latestSample, setLatestSample] = useState<StylusSample | null>(null)
  const [stats, setStats] = useState(() => createEmptyStats())
  const [trendSamples, setTrendSamples] = useState<StylusSample[]>([])
  const [isDrawing, setIsDrawing] = useState(false)

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1))
    const cssW = canvas.clientWidth
    const cssH = canvas.clientHeight
    if (cssW <= 0 || cssH <= 0) return

    const targetW = Math.round(cssW * dpr)
    const targetH = Math.round(cssH * dpr)
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, cssW, cssH)

    const isDark = document.documentElement.classList.contains('dark')
    if (showGrid) {
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.14)'
      ctx.lineWidth = 1
      const step = 32
      ctx.beginPath()
      for (let x = step; x < cssW; x += step) {
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, cssH)
      }
      for (let y = step; y < cssH; y += step) {
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(cssW, y + 0.5)
      }
      ctx.stroke()

      // Diagonal guide cross
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(100, 116, 139, 0.08)'
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.moveTo(0, cssH / 2)
      ctx.lineTo(cssW, cssH / 2)
      ctx.moveTo(cssW / 2, 0)
      ctx.lineTo(cssW / 2, cssH)
      ctx.stroke()
      ctx.setLineDash([])
    }

    const strokes = strokesRef.current
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    for (let sIdx = 0; sIdx < strokes.length; sIdx++) {
      const stroke = strokes[sIdx]
      const pts = stroke.samples
      if (pts.length === 0) continue

      const strokeColor = colorByType
        ? POINTER_COLORS[stroke.pointerType]
        : isDark
          ? '#e2e8f0'
          : '#0f172a'
      ctx.fillStyle = strokeColor
      ctx.strokeStyle = strokeColor

      if (pts.length === 1) {
        const p = pts[0]
        const w = pressureToStrokeWidth(p.pressure, minWidth, maxWidth, curve)
        ctx.beginPath()
        ctx.arc(p.x, p.y, w / 2, 0, Math.PI * 2)
        ctx.fill()
        continue
      }

      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1]
        const curr = pts[i]
        const avgP = (prev.pressure + curr.pressure) / 2
        const w = pressureToStrokeWidth(avgP, minWidth, maxWidth, curve)
        ctx.lineWidth = w
        ctx.beginPath()
        ctx.moveTo(prev.x, prev.y)
        ctx.lineTo(curr.x, curr.y)
        ctx.stroke()
      }
    }

    // Live cursor tilt vector overlay
    if (showTiltCursor && latestSample && latestSample.x >= 0 && latestSample.y >= 0 && latestSample.x <= cssW && latestSample.y <= cssH) {
      const w = latestSample.isHover
        ? Math.max(2, minWidth)
        : pressureToStrokeWidth(latestSample.pressure, minWidth, maxWidth, curve)
      const cursorColor = colorByType ? POINTER_COLORS[latestSample.pointerType] : '#4f46e5'

      ctx.save()
      ctx.strokeStyle = cursorColor
      ctx.globalAlpha = 0.75
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(latestSample.x, latestSample.y, Math.max(4, w / 2 + 2), 0, Math.PI * 2)
      ctx.stroke()

      const tx = latestSample.tiltX ?? 0
      const ty = latestSample.tiltY ?? 0
      if (tx !== 0 || ty !== 0) {
        ctx.beginPath()
        ctx.moveTo(latestSample.x, latestSample.y)
        ctx.lineTo(latestSample.x + tx * 0.75, latestSample.y + ty * 0.75)
        ctx.stroke()
      }
      ctx.restore()
    }

    ctx.restore()
  }, [showGrid, colorByType, minWidth, maxWidth, curve, showTiltCursor, latestSample])

  const flushUiUpdates = useCallback(() => {
    const samples = allSamplesRef.current
    const activeSamples = samples.filter((s) => !s.isHover && s.phase !== 'up')
    setStats(computeStylusStats(samples, strokesRef.current.length))
    setTrendSamples(getRecentTrendSamples(activeSamples, DEFAULT_MAX_TREND_POINTS))
    setIsDrawing(activeStrokeMapRef.current.size > 0)
    redrawCanvas()
    dirtyRef.current = false
  }, [redrawCanvas])

  const scheduleFlush = useCallback(() => {
    if (dirtyRef.current) return
    dirtyRef.current = true
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      flushUiUpdates()
    })
  }, [flushUiUpdates])

  useEffect(() => {
    redrawCanvas()
  }, [redrawCanvas, expanded])

  useEffect(() => {
    const handleResize = () => redrawCanvas()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [redrawCanvas])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expanded) setExpanded(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [expanded])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  const extractSamplesFromEvent = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>, phase: 'hover' | 'down' | 'move' | 'up'): StylusSample[] => {
      const canvas = canvasRef.current
      if (!canvas) return []
      const rect = canvas.getBoundingClientRect()
      const nativeEvent = e.nativeEvent
      const useBatch =
        useCoalesced &&
        phase === 'move' &&
        typeof nativeEvent.getCoalescedEvents === 'function'
      const sourceEvents = useBatch ? nativeEvent.getCoalescedEvents() : [nativeEvent]
      const list = sourceEvents.length > 0 ? sourceEvents : [nativeEvent]

      const out: StylusSample[] = []
      for (let i = 0; i < list.length; i++) {
        const ev = list[i]
        const sample = normalizeStylusSample({
          x: ev.clientX - rect.left,
          y: ev.clientY - rect.top,
          timestamp: ev.timeStamp,
          pointerType: ev.pointerType,
          pressure: ev.pressure,
          tiltX: ev.tiltX,
          tiltY: ev.tiltY,
          twist: ev.twist,
          buttons: ev.buttons,
          pointerId: ev.pointerId,
          phase,
          coalesced: useBatch && i < list.length - 1,
        })
        if (sample) out.push(sample)
      }
      return out
    },
    [useCoalesced],
  )

  const pushSamples = useCallback((samples: StylusSample[]) => {
    const buf = allSamplesRef.current
    for (let i = 0; i < samples.length; i++) {
      buf.push(samples[i])
    }
    if (buf.length > DEFAULT_MAX_SAMPLES) {
      buf.splice(0, buf.length - DEFAULT_MAX_SAMPLES)
    }
  }, [])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Ignore browsers that reject capture on synthetic events
      }
      const samples = extractSamplesFromEvent(e, 'down')
      if (samples.length === 0) return

      const first = samples[0]
      const stroke: StylusStroke = {
        id: nextStrokeIdRef.current++,
        pointerId: first.pointerId,
        pointerType: first.pointerType,
        startedAt: first.timestamp,
        endedAt: null,
        samples: [...samples],
        active: true,
      }
      strokesRef.current.push(stroke)
      if (strokesRef.current.length > DEFAULT_MAX_STROKES) {
        strokesRef.current.shift()
      }
      activeStrokeMapRef.current.set(first.pointerId, stroke)
      pushSamples(samples)
      setLatestSample(samples[samples.length - 1])
      scheduleFlush()
    },
    [extractSamplesFromEvent, pushSamples, scheduleFlush],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const activeStroke = activeStrokeMapRef.current.get(e.pointerId)
      const phase = activeStroke ? 'move' : 'hover'
      const samples = extractSamplesFromEvent(e, phase)
      if (samples.length === 0) return

      if (activeStroke) {
        for (let i = 0; i < samples.length; i++) {
          activeStroke.samples.push(samples[i])
        }
      }
      pushSamples(samples)
      setLatestSample(samples[samples.length - 1])
      scheduleFlush()
    },
    [extractSamplesFromEvent, pushSamples, scheduleFlush],
  )

  const finishPointer = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const activeStroke = activeStrokeMapRef.current.get(e.pointerId)
      if (!activeStroke) return

      const samples = extractSamplesFromEvent(e, 'up')
      if (samples.length > 0) {
        const last = samples[samples.length - 1]
        activeStroke.endedAt = last.timestamp
        pushSamples(samples)
        setLatestSample(last)
      }
      activeStroke.active = false
      activeStrokeMapRef.current.delete(e.pointerId)
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId)
        }
      } catch {
        // Safe ignore
      }
      scheduleFlush()
    },
    [extractSamplesFromEvent, pushSamples, scheduleFlush],
  )

  const handleClear = useCallback(() => {
    strokesRef.current = []
    allSamplesRef.current = []
    activeStrokeMapRef.current.clear()
    setLatestSample(null)
    setStats(createEmptyStats())
    setTrendSamples([])
    setIsDrawing(false)
    redrawCanvas()
  }, [redrawCanvas])

  const handleCopyReport = useCallback(async () => {
    const report = formatStylusReport(stats, language, capability, {
      minWidth,
      maxWidth,
      curve,
      generatedAt: new Date().toISOString(),
    })
    try {
      await navigator.clipboard.writeText(report)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 2000)
  }, [stats, language, capability, minWidth, maxWidth, curve])

  const liveWidth = latestSample
    ? pressureToStrokeWidth(latestSample.pressure, minWidth, maxWidth, curve)
    : minWidth

  const stateLabel = isDrawing
    ? text.stateDrawing
    : latestSample?.isHover
      ? text.stateHover
      : text.stateIdle

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy & zero-persistence banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{text.privacyNote}</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800 bg-white/70 dark:bg-gray-900/60 font-medium">
              {capability.hasPointerEvents ? text.pointerEventsSupported : text.pointerEventsUnsupported}
            </span>
            <span className="px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800 bg-white/70 dark:bg-gray-900/60 font-medium">
              {capability.hasCoalescedEvents ? text.coalescedSupported : text.coalescedUnsupported}
            </span>
          </div>
        </div>

        {/* Pen status banner */}
        {stats.hasPenInput ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/80 dark:bg-indigo-950/30 px-4 py-2.5 text-sm text-indigo-800 dark:text-indigo-200">
            <PenTool className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
            <span className="font-medium">{text.penActiveBanner}</span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 mt-0.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <div>
              <p className="font-semibold">{text.noPenTitle}</p>
              <p className="mt-0.5 opacity-90">{text.noPenDesc}</p>
            </div>
          </div>
        )}

        {/* Live Telemetry Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{text.currentInput}</span>
              <span className="font-mono">{stateLabel}</span>
            </div>
            <div className="mt-2">
              {latestSample ? (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${POINTER_BADGE_CLASSES[latestSample.pointerType]}`}
                >
                  {latestSample.pointerType === 'pen' ? (
                    <PenTool className="w-3.5 h-3.5" />
                  ) : (
                    <MousePointer className="w-3.5 h-3.5" />
                  )}
                  {text.typeLabels[latestSample.pointerType]}
                </span>
              ) : (
                <span className="text-lg font-mono font-bold text-gray-400 dark:text-gray-600">—</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{text.currentPressure}</span>
              <span className="font-mono">{latestSample ? formatPercent(latestSample.pressure) : '—'}</span>
            </div>
            <div className="mt-1.5 text-xl font-mono font-bold text-gray-900 dark:text-gray-100">
              {latestSample ? formatPressure(latestSample.pressure) : '0.000'}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 transition-[width] duration-75"
                style={{ width: `${latestSample ? Math.round(latestSample.pressure * 100) : 0}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span>{text.currentTilt}</span>
              <span className="font-mono">
                {latestSample ? formatDegrees(latestSample.tiltMagnitude, 1) : '—'}
              </span>
            </div>
            <div className="mt-1.5 text-base font-mono font-bold text-gray-900 dark:text-gray-100">
              X {latestSample ? formatDegrees(latestSample.tiltX) : '—'} / Y{' '}
              {latestSample ? formatDegrees(latestSample.tiltY) : '—'}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5">
            <div className="text-xs text-gray-500 dark:text-gray-400">{text.currentTwist}</div>
            <div className="mt-1.5 text-xl font-mono font-bold text-gray-900 dark:text-gray-100">
              {latestSample && latestSample.twist !== null && latestSample.twist !== 0
                ? formatDegrees(latestSample.twist)
                : latestSample?.twist === 0
                  ? '0°'
                  : text.twistUnsupported}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3.5 col-span-2 lg:col-span-1">
            <div className="text-xs text-gray-500 dark:text-gray-400">{text.currentWidth}</div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-xl font-mono font-bold text-gray-900 dark:text-gray-100">
                {liveWidth.toFixed(1)} px
              </span>
              <span
                className="rounded-full bg-indigo-600 dark:bg-indigo-400"
                style={{
                  width: Math.max(4, Math.min(24, liveWidth)),
                  height: Math.max(4, Math.min(24, liveWidth)),
                }}
              />
            </div>
          </div>
        </div>

        {/* Canvas Controls & Drawing Surface */}
        <div
          ref={containerRef}
          className={
            expanded
              ? 'fixed inset-0 z-50 flex flex-col bg-white dark:bg-gray-950 p-4 gap-3'
              : 'rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {text.clearBtn}
              </button>
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
              >
                {copyStatus === 'copied' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copyStatus === 'copied'
                  ? text.copiedBtn
                  : copyStatus === 'error'
                    ? text.copyFailed
                    : text.copyBtn}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                aria-pressed={showGrid}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  showGrid
                    ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <Grid3x3 className="w-3.5 h-3.5" />
                {text.gridToggle}
              </button>
              <button
                type="button"
                onClick={() => setColorByType((v) => !v)}
                aria-pressed={colorByType}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  colorByType
                    ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {text.colorByTypeToggle}
              </button>
              <button
                type="button"
                onClick={() => setShowTiltCursor((v) => !v)}
                aria-pressed={showTiltCursor}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  showTiltCursor
                    ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                {text.tiltCursorToggle}
              </button>
              {capability.hasCoalescedEvents && (
                <button
                  type="button"
                  onClick={() => setUseCoalesced((v) => !v)}
                  aria-pressed={useCoalesced}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    useCoalesced
                      ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {text.coalescedToggle}
                </button>
              )}
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                {expanded ? text.collapseBtn : text.expandBtn}
              </button>
            </div>
          </div>

          {/* Brush width & curve settings */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-800 pt-2.5">
            <span className="inline-flex items-center gap-1 font-medium text-gray-700 dark:text-gray-300">
              <Sliders className="w-3.5 h-3.5" />
              {text.curveLabel}:
            </span>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              {(['linear', 'soft', 'firm'] as PressureCurve[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurve(c)}
                  className={`px-2.5 py-1 font-medium transition-colors ${
                    curve === c
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {text.curveOptions[c]}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2">
              <span>{text.minWidthLabel}:</span>
              <input
                type="range"
                min={0.5}
                max={12}
                step={0.5}
                value={minWidth}
                onChange={(e) => setMinWidth(Number(e.target.value))}
                className="w-20 accent-indigo-600"
              />
              <span className="font-mono w-10">{minWidth.toFixed(1)}px</span>
            </label>

            <label className="inline-flex items-center gap-2">
              <span>{text.maxWidthLabel}:</span>
              <input
                type="range"
                min={4}
                max={48}
                step={1}
                value={maxWidth}
                onChange={(e) => setMaxWidth(Number(e.target.value))}
                className="w-24 accent-indigo-600"
              />
              <span className="font-mono w-10">{maxWidth.toFixed(0)}px</span>
            </label>

            {colorByType && (
              <div className="ml-auto hidden sm:flex items-center gap-3">
                {(['pen', 'touch', 'mouse'] as StylusPointerType[]).map((pt) => (
                  <span key={pt} className="inline-flex items-center gap-1 text-[11px]">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: POINTER_COLORS[pt] }}
                    />
                    {text.typeLabels[pt]}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Drawing Canvas */}
          <div
            className={`relative w-full overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950 ${
              expanded ? 'flex-1 min-h-0' : 'h-[360px] sm:h-[420px]'
            }`}
          >
            {stats.strokeCount === 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center select-none">
                <PenTool className="w-8 h-8 text-gray-300 dark:text-gray-700 mb-2" />
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{text.canvasHintTitle}</p>
                <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 max-w-md">{text.canvasHintDesc}</p>
                {expanded && (
                  <p className="mt-3 text-xs text-indigo-500 font-medium">{text.canvasEscHint}</p>
                )}
              </div>
            )}
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishPointer}
              onPointerCancel={finishPointer}
              className="block w-full h-full cursor-crosshair touch-none select-none"
              aria-label={text.canvasHintTitle}
            />
          </div>
        </div>

        {/* Trend & Tilt Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <TrendChart samples={trendSamples} text={text} />
          </div>
          <TiltRadar
            tiltX={latestSample?.tiltX ?? null}
            tiltY={latestSample?.tiltY ?? null}
            twist={latestSample?.twist ?? null}
            title={text.tiltRadarTitle}
            note={text.tiltRadarNote}
          />
        </div>

        {/* Summary Statistics */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{text.statsTitle}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {[
                { label: text.signalPen, active: stats.hasPenInput },
                { label: text.signalVarPressure, active: stats.hasVariablePressure },
                { label: text.signalTilt, active: stats.hasTiltSignal },
                { label: text.signalTwist, active: stats.hasTwistSignal },
              ].map((sig) => (
                <span
                  key={sig.label}
                  className={`px-2 py-0.5 rounded-full border font-medium ${
                    sig.active
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {sig.label}: {sig.active ? text.signalYes : text.signalNo}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statStrokes}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.strokeCount}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statSamples}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.totalSamples}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statHoverSamples}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.hoverSamples}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statBreakdown}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.counts.pen} / {stats.counts.touch} / {stats.counts.mouse}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statMaxPressure}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.pressure ? formatPressure(stats.pressure.max) : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statAvgPressure}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.pressure ? formatPressure(stats.pressure.avg) : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statPressureLevels}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.pressure ? stats.pressure.uniqueLevels : 0}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statPenOnly}</div>
              <div className="mt-1 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.penPressure
                  ? `${formatPressure(stats.penPressure.min)} – ${formatPressure(stats.penPressure.max)}`
                  : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statTiltXRange}</div>
              <div className="mt-1 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.tiltX ? `${formatDegrees(stats.tiltX.min)} ~ ${formatDegrees(stats.tiltX.max)}` : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statTiltYRange}</div>
              <div className="mt-1 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.tiltY ? `${formatDegrees(stats.tiltY.min)} ~ ${formatDegrees(stats.tiltY.max)}` : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statMaxTiltMag}</div>
              <div className="mt-1 text-base font-mono font-semibold text-gray-900 dark:text-gray-100">
                {formatDegrees(stats.maxTiltMagnitude, 1)}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
              <div className="text-gray-500 dark:text-gray-400">{text.statTwistRange}</div>
              <div className="mt-1 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                {stats.twist ? `${formatDegrees(stats.twist.min)} ~ ${formatDegrees(stats.twist.max)}` : '—'}
              </div>
            </div>
          </div>
          {stats.clampedCount > 0 && (
            <p className="mt-3 text-[11px] text-amber-600 dark:text-amber-400 font-mono">
              {text.statClamped}: {stats.clampedCount}
            </p>
          )}
        </div>

        {/* Guide Section */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">{text.guideTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {text.guides.map((item) => (
              <div key={item.title} className="rounded-lg bg-gray-50 dark:bg-gray-800/50 p-3">
                <h3 className="text-xs font-semibold text-gray-900 dark:text-gray-100">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
