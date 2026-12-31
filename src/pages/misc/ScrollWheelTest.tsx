import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Info,
  Mouse,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_LINE_HEIGHT_PX,
  DEFAULT_LINES_PER_NOTCH,
  DEFAULT_PAGE_HEIGHT_PX,
  DEFAULT_PIXELS_PER_NOTCH,
  DEFAULT_REVERSE_JUMP_WINDOW_MS,
  MAX_REVERSE_JUMP_WINDOW_MS,
  MIN_REVERSE_JUMP_WINDOW_MS,
  PIXELS_PER_NOTCH_PRESETS,
  REVERSE_JUMP_WINDOW_PRESETS,
  createScrollWheelSessionState,
  formatNotches,
  formatNumber,
  formatScrollReport,
  formatSignedPx,
  getReverseJumpRatePercent,
  getTotalIgnoredWheelEvents,
  recomputeReverseJumps,
  recomputeWheelMetrics,
  recordWheelEvent,
  type ScrollWheelSessionState,
  type WheelDeltaModeName,
  type WheelDirection,
} from '../../lib/scrollWheelTest'

interface ScrollLocale {
  privacyBadge: string
  privacyNote: string
  estimateBannerTitle: string
  estimateBannerBody: string
  resetBtn: string
  copyBtn: string
  testZoneReadyTitle: string
  testZoneHint: string
  testZoneSubHint: string
  testZoneScrollLocked: string
  reverseJumpAlert: string
  directionLabels: Record<WheelDirection, string>
  deltaModeLabels: Record<WheelDeltaModeName, string>
  statDirection: string
  statLastDelta: (raw: string, norm: string) => string
  statUpDown: string
  statLeftRight: (l: number, r: number) => string
  statCumulativeY: string
  statNetY: (val: string) => string
  statEstimatedNotches: string
  statEstimateBadge: string
  statNotchesSub: (up: string, down: string) => string
  statReverseJumps: string
  statReverseRate: (pct: string) => string
  settingsTitle: string
  reverseWindowLabel: string
  reverseWindowHint: string
  pixelsPerNotchLabel: string
  pixelsPerNotchHint: string
  conversionFormulaTitle: string
  conversionFormula: (linePx: number, pagePx: number, linesPerNotch: number, pxPerNotch: number) => string
  timelineTitle: string
  timelineSubtitle: (count: number) => string
  timelineEmpty: string
  timelineLegendUp: string
  timelineLegendDown: string
  timelineLegendJump: string
  eventsTitle: string
  eventsSubtitle: (shown: number, total: number) => string
  eventsEmpty: string
  colSeq: string
  colDirection: string
  colMode: string
  colRaw: string
  colNormalized: string
  colNotches: string
  colInterval: string
  colStatus: string
  statusNormal: string
  statusReverseJump: string
  ignoredLabel: string
  ignoredBreakdown: (inv: number, mode: number, zero: number, ts: number) => string
  truncatedHint: string
  guideTitle: string
  guideItems: string[]
  reportTitle: string
  reportTotalEvents: string
  reportVerticalCounts: string
  reportHorizontalCounts: string
  reportCumulativeY: string
  reportEstimatedNotches: string
  reportReverseJumps: string
  reportReverseWindow: string
  reportPixelsPerNotch: string
  reportLastMode: string
  reportIgnored: string
  reportEstimateNote: string
}

const LOCALES: Record<Language, ScrollLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote:
      '所有滚轮事件仅在当前浏览器内存中实时处理，零网络请求，不写入 localStorage，不上传、不保存，刷新页面即清空。',
    estimateBannerTitle: '估算说明（基于 WheelEvent delta 换算）',
    estimateBannerBody:
      '不同系统、浏览器、鼠标与触控板的 deltaY/deltaMode 单位差异较大。本工具的“累计格数”为基于 delta 的估算值；“疑似反向跳变”仅在短时间窗口内出现上下反向事件时标记，快速来回拨动或触控板惯性也可能导致误报。',
    resetBtn: '重置数据',
    copyBtn: '复制报告',
    testZoneReadyTitle: '在此区域内上下滚动鼠标滚轮',
    testZoneHint: '已阻止测试区内的页面滚动与中键滚屏，可连续滚动检测方向与跳格',
    testZoneSubHint: '支持普通有段滚轮、无极滚轮及触控板双指滚动（含横向 deltaX 识别）',
    testZoneScrollLocked: '测试区内已锁定页面滚动',
    reverseJumpAlert: '检测到疑似反向跳变（可能是滚轮编码器跳格）',
    directionLabels: {
      up: '向上滚动',
      down: '向下滚动',
      left: '向左滚动',
      right: '向右滚动',
      none: '等待滚动',
    },
    deltaModeLabels: {
      pixel: '像素 (0)',
      line: '行 (1)',
      page: '页 (2)',
    },
    statDirection: '当前方向',
    statLastDelta: (raw, norm) => `原始 ${raw} · 换算 ${norm}`,
    statUpDown: '向上 / 向下次数',
    statLeftRight: (l, r) => `横向：← ${l} / → ${r}`,
    statCumulativeY: '纵向累计位移',
    statNetY: (val) => `净位移 ${val}`,
    statEstimatedNotches: '累计估算格数',
    statEstimateBadge: '估算值',
    statNotchesSub: (up, down) => `↑ ${up} · ↓ ${down}（基于 delta 估算）`,
    statReverseJumps: '疑似反向跳变',
    statReverseRate: (pct) => `占纵向相邻事件 ${pct}%`,
    settingsTitle: '检测与换算参数',
    reverseWindowLabel: '反向跳变时间窗口',
    reverseWindowHint: '在设定毫秒内连续出现相反纵向方向（上↔下）即标记为疑似跳格，调整后实时重算。',
    pixelsPerNotchLabel: '每格像素估算值（Pixel 模式）',
    pixelsPerNotchHint: 'Chrome/Windows 常规鼠标常见为 100 px/格，高分辨率或部分鼠标为 120 px/格。',
    conversionFormulaTitle: '单位换算规则',
    conversionFormula: (linePx, pagePx, linesPerNotch, pxPerNotch) =>
      `pixel(0)=原值 · line(1)=×${linePx}px（${linesPerNotch}行≈1格）· page(2)=×${pagePx}px（1页≈1格）· 像素模式 ${pxPerNotch}px≈1格`,
    timelineTitle: '最近滚轮事件走势',
    timelineSubtitle: (count) => `最近 ${count} 条纵向事件（向上/向下与疑似跳变）`,
    timelineEmpty: '在上方测试区滚动滚轮后，将实时显示方向与幅度柱状图。',
    timelineLegendUp: '向上 (↑)',
    timelineLegendDown: '向下 (↓)',
    timelineLegendJump: '疑似反向跳变',
    eventsTitle: '最近事件明细',
    eventsSubtitle: (shown, total) => `显示最新 ${shown} 条 / 共 ${total} 条有效事件`,
    eventsEmpty: '暂无滚轮事件记录。',
    colSeq: '序号',
    colDirection: '方向',
    colMode: 'deltaMode',
    colRaw: '原始 deltaY / X',
    colNormalized: '换算位移 (px)',
    colNotches: '估算格数',
    colInterval: '间隔 (ms)',
    colStatus: '状态',
    statusNormal: '正常',
    statusReverseJump: '疑似跳变',
    ignoredLabel: '已忽略异常/零增量事件',
    ignoredBreakdown: (inv, mode, zero, ts) =>
      `非法输入 ${inv} · 无效模式 ${mode} · 零增量 ${zero} · 时间戳异常 ${ts}`,
    truncatedHint: '已超过单次内存保存上限，早期事件已滚动淘汰；计数器仍为会话累计值。',
    guideTitle: '如何排查滚轮跳格/回滚？',
    guideItems: [
      '朝单一方向（如仅向下）匀速慢滚 20–30 格，观察是否出现“向上”计数或橙色“疑似反向跳变”标记。',
      '若慢滚时频繁触发反向跳变，通常提示滚轮机械编码器积灰、磨损或接触不良（可先尝试压缩空气清理）。',
      '触控板、无极滚轮或快速来回拨动滚轮也会触发短时间反向事件，请结合实际手感综合判断。',
      '不同浏览器的 deltaMode 不同（如 Chrome 多为 pixel 模式，Firefox 多为 line 模式），格数均为估算值。',
    ],
    reportTitle: 'DevToolBox 鼠标滚轮测试报告',
    reportTotalEvents: '有效滚轮事件',
    reportVerticalCounts: '纵向计数',
    reportHorizontalCounts: '横向计数',
    reportCumulativeY: '纵向累计位移',
    reportEstimatedNotches: '累计估算格数（基于 delta）',
    reportReverseJumps: '疑似反向跳变',
    reportReverseWindow: '反向判定窗口',
    reportPixelsPerNotch: '每格像素估算值',
    reportLastMode: '最近 deltaMode',
    reportIgnored: '忽略异常事件',
    reportEstimateNote: '注：格数与疑似跳变均基于浏览器 WheelEvent delta 估算，仅供参考。',
  },
  'en-US': {
    privacyBadge: 'Local Only · Zero Upload & No Storage',
    privacyNote:
      'All wheel events are processed solely in browser memory. No network requests, no localStorage writes, and no saved history — refresh to clear.',
    estimateBannerTitle: 'Estimation Notice (Derived from WheelEvent delta)',
    estimateBannerBody:
      'Wheel deltaY/deltaMode units vary across OS, browsers, mice, and trackpads. Estimated notch counts are heuristic values derived from deltas. Suspected reverse jumps flag opposite vertical events within a short window, which can also be triggered by fast intentional reversing or trackpad inertia.',
    resetBtn: 'Reset',
    copyBtn: 'Copy Report',
    testZoneReadyTitle: 'Scroll your mouse wheel inside this area',
    testZoneHint: 'Page scrolling and middle-click autoscroll are blocked inside this zone',
    testZoneSubHint: 'Supports stepped wheels, free-spin wheels, and trackpads (including horizontal deltaX)',
    testZoneScrollLocked: 'Page scroll locked inside test zone',
    reverseJumpAlert: 'Suspected reverse jump detected (possible encoder skip)',
    directionLabels: {
      up: 'Scroll Up',
      down: 'Scroll Down',
      left: 'Scroll Left',
      right: 'Scroll Right',
      none: 'Waiting…',
    },
    deltaModeLabels: {
      pixel: 'Pixel (0)',
      line: 'Line (1)',
      page: 'Page (2)',
    },
    statDirection: 'Current Direction',
    statLastDelta: (raw, norm) => `Raw ${raw} · Norm ${norm}`,
    statUpDown: 'Up / Down Events',
    statLeftRight: (l, r) => `Horizontal: ← ${l} / → ${r}`,
    statCumulativeY: 'Cumulative Vertical',
    statNetY: (val) => `Net ${val}`,
    statEstimatedNotches: 'Est. Notches',
    statEstimateBadge: 'Estimate',
    statNotchesSub: (up, down) => `↑ ${up} · ↓ ${down} (delta-based est.)`,
    statReverseJumps: 'Suspected Reverse Jumps',
    statReverseRate: (pct) => `${pct}% of vertical transitions`,
    settingsTitle: 'Detection & Conversion Settings',
    reverseWindowLabel: 'Reverse Jump Window',
    reverseWindowHint:
      'Flags opposite vertical events (Up ↔ Down) within this window (ms) as suspected skips. Recalculates live.',
    pixelsPerNotchLabel: 'Pixels per Notch (Pixel Mode)',
    pixelsPerNotchHint:
      'Common standard mouse wheels emit ~100 px/notch in Chromium on Windows; some report 120 px/notch.',
    conversionFormulaTitle: 'Normalization Rules',
    conversionFormula: (linePx, pagePx, linesPerNotch, pxPerNotch) =>
      `pixel(0)=raw · line(1)=×${linePx}px (${linesPerNotch} lines≈1 notch) · page(2)=×${pagePx}px (1 page≈1 notch) · pixel mode ${pxPerNotch}px≈1 notch`,
    timelineTitle: 'Recent Wheel Activity',
    timelineSubtitle: (count) => `Latest ${count} vertical events (direction & suspected jumps)`,
    timelineEmpty: 'Scroll inside the test zone above to see live direction bars and jump markers.',
    timelineLegendUp: 'Up (↑)',
    timelineLegendDown: 'Down (↓)',
    timelineLegendJump: 'Suspected Jump',
    eventsTitle: 'Recent Events',
    eventsSubtitle: (shown, total) => `Showing latest ${shown} of ${total} valid events`,
    eventsEmpty: 'No wheel events recorded yet.',
    colSeq: '#',
    colDirection: 'Direction',
    colMode: 'deltaMode',
    colRaw: 'Raw deltaY / X',
    colNormalized: 'Normalized (px)',
    colNotches: 'Est. Notches',
    colInterval: 'Interval (ms)',
    colStatus: 'Status',
    statusNormal: 'OK',
    statusReverseJump: 'Suspected Jump',
    ignoredLabel: 'Ignored invalid / zero-delta events',
    ignoredBreakdown: (inv, mode, zero, ts) =>
      `Invalid input ${inv} · Invalid mode ${mode} · Zero delta ${zero} · Timestamp ${ts}`,
    truncatedHint:
      'In-memory event buffer limit reached; oldest rows were evicted while session totals remain cumulative.',
    guideTitle: 'How to Check for Scroll Wheel Skipping',
    guideItems: [
      'Scroll slowly in one direction (e.g., down only) for 20–30 notches and watch for unexpected Up counts or amber Reverse Jump flags.',
      'Frequent reverse jumps during slow single-direction scrolling often indicate dust, wear, or bounce in the rotary encoder.',
      'Trackpad momentum, free-spinning wheels, or deliberate rapid reversals can also trigger the alert — interpret alongside physical feel.',
      'Browsers report different deltaModes (e.g., pixel mode vs line mode), so notch counts are always estimates.',
    ],
    reportTitle: 'DevToolBox Scroll Wheel Test Report',
    reportTotalEvents: 'Valid wheel events',
    reportVerticalCounts: 'Vertical counts',
    reportHorizontalCounts: 'Horizontal counts',
    reportCumulativeY: 'Cumulative vertical',
    reportEstimatedNotches: 'Estimated notches (delta-based)',
    reportReverseJumps: 'Suspected reverse jumps',
    reportReverseWindow: 'Reverse jump window',
    reportPixelsPerNotch: 'Pixels per notch',
    reportLastMode: 'Last deltaMode',
    reportIgnored: 'Ignored events',
    reportEstimateNote:
      'Note: Notch counts and suspected reverse jumps are estimates derived from browser WheelEvent delta values.',
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 送信・保存なし',
    privacyNote:
      'すべてのホイールイベントはブラウザのメモリ内でのみ処理されます。外部送信や localStorage 保存は行わず、ページ再読み込みで消去されます。',
    estimateBannerTitle: '推定値に関する注意（WheelEvent delta 換算）',
    estimateBannerBody:
      'deltaY/deltaMode の単位は OS・ブラウザ・マウス・トラックパッドによって異なります。「推定ノッチ数」は delta 値からの概算です。「逆方向ジャンプ疑い」は短い時間幅で上下が反転した場合に表示されるため、高速な往復操作やトラックパッド慣性でも反応する場合があります。',
    resetBtn: 'リセット',
    copyBtn: 'レポートコピー',
    testZoneReadyTitle: 'このエリア内でマウスホイールをスクロールしてください',
    testZoneHint: 'テストエリア内のページスクロールと中クリック自動スクロールを無効化しています',
    testZoneSubHint: 'ノッチ式ホイール・フリースピン・トラックパッド（横 deltaX 含む）に対応',
    testZoneScrollLocked: 'エリア内のページスクロールを固定中',
    reverseJumpAlert: '逆方向ジャンプ疑いを検知（ホイール飛びの可能性）',
    directionLabels: {
      up: '上スクロール',
      down: '下スクロール',
      left: '左スクロール',
      right: '右スクロール',
      none: '待機中…',
    },
    deltaModeLabels: {
      pixel: 'ピクセル (0)',
      line: '行 (1)',
      page: 'ページ (2)',
    },
    statDirection: '現在の方向',
    statLastDelta: (raw, norm) => `元値 ${raw} · 換算 ${norm}`,
    statUpDown: '上 / 下 回数',
    statLeftRight: (l, r) => `横方向: ← ${l} / → ${r}`,
    statCumulativeY: '縦方向 累計移動量',
    statNetY: (val) => `正味 ${val}`,
    statEstimatedNotches: '累計推定ノッチ数',
    statEstimateBadge: '推定値',
    statNotchesSub: (up, down) => `↑ ${up} · ↓ ${down}（delta ベース推定）`,
    statReverseJumps: '逆方向ジャンプ疑い',
    statReverseRate: (pct) => `縦方向遷移の ${pct}%`,
    settingsTitle: '判定・換算設定',
    reverseWindowLabel: '逆方向ジャンプ判定幅',
    reverseWindowHint:
      '設定したミリ秒以内に上下が反転した場合に「逆方向ジャンプ疑い」としてマークし、即時再計算します。',
    pixelsPerNotchLabel: '1ノッチあたりピクセル推定値（Pixel モード）',
    pixelsPerNotchHint:
      'Windows の Chromium 系では標準マウスで約 100 px/ノッチ、一部マウスで 120 px/ノッチが多く見られます。',
    conversionFormulaTitle: '単位換算ルール',
    conversionFormula: (linePx, pagePx, linesPerNotch, pxPerNotch) =>
      `pixel(0)=原値 · line(1)=×${linePx}px（${linesPerNotch}行≈1ノッチ）· page(2)=×${pagePx}px（1ページ≈1ノッチ）· pixel モード ${pxPerNotch}px≈1ノッチ`,
    timelineTitle: '直近のスクロール推移',
    timelineSubtitle: (count) => `直近 ${count} 件の縦イベント（方向と逆方向ジャンプ疑い）`,
    timelineEmpty: '上のテストエリアでスクロールすると、方向と移動量のバーが表示されます。',
    timelineLegendUp: '上 (↑)',
    timelineLegendDown: '下 (↓)',
    timelineLegendJump: '逆方向ジャンプ疑い',
    eventsTitle: '直近イベント詳細',
    eventsSubtitle: (shown, total) => `最新 ${shown} 件 / 有効合計 ${total} 件`,
    eventsEmpty: 'ホイールイベントはまだ記録されていません。',
    colSeq: '番号',
    colDirection: '方向',
    colMode: 'deltaMode',
    colRaw: '元 deltaY / X',
    colNormalized: '換算 (px)',
    colNotches: '推定ノッチ',
    colInterval: '間隔 (ms)',
    colStatus: '状態',
    statusNormal: '正常',
    statusReverseJump: 'ジャンプ疑い',
    ignoredLabel: '無視した異常・ゼロイベント',
    ignoredBreakdown: (inv, mode, zero, ts) =>
      `不正入力 ${inv} · 不正モード ${mode} · ゼロ増分 ${zero} · 時刻異常 ${ts}`,
    truncatedHint: 'メモリ保持上限を超えたため古い行を破棄しました（合計カウンターは継続）。',
    guideTitle: 'ホイール飛び・チャタリング確認の目安',
    guideItems: [
      '一方向（例：下方向のみ）へゆっくり 20〜30 ノッチ回し、意図しない上方向カウントや橙色の警告が出ないか確認します。',
      '単方向スクロールで逆方向ジャンプ疑いが頻発する場合、エンコーダーのホコリや摩耗が疑われます。',
      'トラックパッドの慣性や高速な往復スクロールでも警告が出るため、実際の操作感とあわせて判断してください。',
      'ブラウザごとに deltaMode が異なる（pixel / line 等）ため、ノッチ数は常に推定値です。',
    ],
    reportTitle: 'DevToolBox スクロールホイールテストレポート',
    reportTotalEvents: '有効イベント数',
    reportVerticalCounts: '縦方向回数',
    reportHorizontalCounts: '横方向回数',
    reportCumulativeY: '縦方向 累計移動量',
    reportEstimatedNotches: '累計推定ノッチ数（delta ベース）',
    reportReverseJumps: '逆方向ジャンプ疑い',
    reportReverseWindow: '逆方向判定幅',
    reportPixelsPerNotch: '1ノッチ換算ピクセル',
    reportLastMode: '直近 deltaMode',
    reportIgnored: '無視したイベント',
    reportEstimateNote:
      '注：ノッチ数および逆方向ジャンプ疑いはブラウザの WheelEvent delta からの推定値です。',
  },
}

function DirectionIcon({ direction, className }: { direction: WheelDirection; className?: string }) {
  if (direction === 'up') return <ArrowUp className={className} />
  if (direction === 'down') return <ArrowDown className={className} />
  if (direction === 'left') return <ArrowLeft className={className} />
  if (direction === 'right') return <ArrowRight className={className} />
  return <ArrowUpDown className={className} />
}

const MAX_TIMELINE_BARS = 60
const MAX_TABLE_ROWS = 40

export default function ScrollWheelTest() {
  const { language } = useI18n()
  const copy = LOCALES[language]

  const [reverseWindowMs, setReverseWindowMs] = useState<number>(DEFAULT_REVERSE_JUMP_WINDOW_MS)
  const [pixelsPerNotch, setPixelsPerNotch] = useState<number>(DEFAULT_PIXELS_PER_NOTCH)
  const [state, setState] = useState<ScrollWheelSessionState>(() =>
    createScrollWheelSessionState(DEFAULT_REVERSE_JUMP_WINDOW_MS),
  )

  const stateRef = useRef<ScrollWheelSessionState>(state)
  const optionsRef = useRef({
    lineHeightPx: DEFAULT_LINE_HEIGHT_PX,
    pageHeightPx: DEFAULT_PAGE_HEIGHT_PX,
    pixelsPerNotch: DEFAULT_PIXELS_PER_NOTCH,
    linesPerNotch: DEFAULT_LINES_PER_NOTCH,
    reverseJumpWindowMs: DEFAULT_REVERSE_JUMP_WINDOW_MS,
  })
  const testZoneRef = useRef<HTMLDivElement | null>(null)
  const [isHoveringZone, setIsHoveringZone] = useState(false)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    optionsRef.current = {
      lineHeightPx: DEFAULT_LINE_HEIGHT_PX,
      pageHeightPx: DEFAULT_PAGE_HEIGHT_PX,
      pixelsPerNotch,
      linesPerNotch: DEFAULT_LINES_PER_NOTCH,
      reverseJumpWindowMs: reverseWindowMs,
    }
  }, [pixelsPerNotch, reverseWindowMs])

  // Native non-passive wheel listener to reliably prevent page scrolling inside the test zone
  useEffect(() => {
    const el = testZoneRef.current
    if (!el) return

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()

      const timestampMs =
        typeof e.timeStamp === 'number' && Number.isFinite(e.timeStamp) && e.timeStamp >= 0
          ? e.timeStamp
          : performance.now()

      const res = recordWheelEvent(
        stateRef.current,
        {
          deltaX: e.deltaX,
          deltaY: e.deltaY,
          deltaMode: e.deltaMode,
          timestampMs,
        },
        optionsRef.current,
      )
      stateRef.current = res.state
      setState(res.state)
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', handleWheel)
    }
  }, [])

  const handleMouseDown = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    // Prevent middle-click autoscroll icon inside the test zone
    if (e.button === 1) {
      e.preventDefault()
    }
  }, [])

  const handleReset = useCallback(() => {
    const next = createScrollWheelSessionState(reverseWindowMs)
    stateRef.current = next
    setState(next)
  }, [reverseWindowMs])

  const handleReverseWindowChange = useCallback((nextMs: number) => {
    setReverseWindowMs(nextMs)
    setState((prev) => {
      const updated = recomputeReverseJumps(prev, nextMs)
      stateRef.current = updated
      return updated
    })
  }, [])

  const handlePixelsPerNotchChange = useCallback(
    (nextPx: number) => {
      setPixelsPerNotch(nextPx)
      setState((prev) => {
        const updated = recomputeWheelMetrics(prev, {
          lineHeightPx: DEFAULT_LINE_HEIGHT_PX,
          pageHeightPx: DEFAULT_PAGE_HEIGHT_PX,
          pixelsPerNotch: nextPx,
          linesPerNotch: DEFAULT_LINES_PER_NOTCH,
          reverseJumpWindowMs: reverseWindowMs,
        })
        stateRef.current = updated
        return updated
      })
    },
    [reverseWindowMs],
  )

  const timelineEvents = useMemo(
    () => state.events.filter((e) => e.verticalDirection !== 'none').slice(-MAX_TIMELINE_BARS),
    [state.events],
  )

  const maxTimelineAbs = useMemo(() => {
    let maxVal = 100
    for (const ev of timelineEvents) {
      const abs = Math.abs(ev.normalizedY)
      if (abs > maxVal) maxVal = abs
    }
    return maxVal
  }, [timelineEvents])

  const recentTableRows = useMemo(
    () => [...state.events].reverse().slice(0, MAX_TABLE_ROWS),
    [state.events],
  )

  const ignoredTotal = getTotalIgnoredWheelEvents(state)
  const reverseRate = getReverseJumpRatePercent(state)

  const reportText = useMemo(
    () =>
      formatScrollReport(state, pixelsPerNotch, {
        title: copy.reportTitle,
        totalEvents: copy.reportTotalEvents,
        verticalCounts: copy.reportVerticalCounts,
        horizontalCounts: copy.reportHorizontalCounts,
        cumulativeY: copy.reportCumulativeY,
        estimatedNotches: copy.reportEstimatedNotches,
        reverseJumps: copy.reportReverseJumps,
        reverseWindow: copy.reportReverseWindow,
        pixelsPerNotch: copy.reportPixelsPerNotch,
        lastMode: copy.reportLastMode,
        ignored: copy.reportIgnored,
        estimateNote: copy.reportEstimateNote,
      }),
    [copy, pixelsPerNotch, state],
  )

  const dirColorClass = state.lastEventWasReverseJump
    ? 'text-amber-600 dark:text-amber-400'
    : state.lastDirection === 'up'
      ? 'text-sky-600 dark:text-sky-400'
      : state.lastDirection === 'down'
        ? 'text-emerald-600 dark:text-emerald-400'
        : state.lastDirection === 'left' || state.lastDirection === 'right'
          ? 'text-violet-600 dark:text-violet-400'
          : 'text-gray-500 dark:text-gray-400'

  const zoneBorderClass = state.lastEventWasReverseJump
    ? 'border-amber-400 dark:border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
    : state.lastDirection === 'up'
      ? 'border-sky-400 dark:border-sky-500 bg-sky-50/60 dark:bg-sky-950/25'
      : state.lastDirection === 'down'
        ? 'border-emerald-400 dark:border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/25'
        : isHoveringZone
          ? 'border-brand-400 dark:border-brand-500 bg-brand-50/40 dark:bg-brand-950/20'
          : 'border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/60'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy & estimation notice */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
              <div className="font-semibold mb-0.5">{copy.privacyBadge}</div>
              <p className="opacity-90">{copy.privacyNote}</p>
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 p-3.5 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              <div className="font-semibold mb-0.5">{copy.estimateBannerTitle}</div>
              <p className="opacity-90">{copy.estimateBannerBody}</p>
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <Mouse className="w-4 h-4" />
            <span>{copy.testZoneScrollLocked}</span>
            {state.lastDeltaModeName && (
              <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-mono">
                deltaMode: {copy.deltaModeLabels[state.lastDeltaModeName]}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <CopyButton text={reportText} label={copy.copyBtn} className="border border-gray-200 dark:border-gray-700" />
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{copy.resetBtn}</span>
            </button>
          </div>
        </div>

        {/* Interactive scroll test zone */}
        <div
          ref={testZoneRef}
          onMouseEnter={() => setIsHoveringZone(true)}
          onMouseLeave={() => setIsHoveringZone(false)}
          onMouseDown={handleMouseDown}
          role="region"
          aria-label={copy.testZoneReadyTitle}
          className={`relative rounded-2xl border-2 transition-colors select-none cursor-ns-resize overscroll-contain px-6 py-12 flex flex-col items-center justify-center text-center gap-3 min-h-[240px] ${zoneBorderClass}`}
        >
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center border bg-white/90 dark:bg-gray-900/90 shadow-sm transition-transform ${
              state.lastEventWasReverseJump
                ? 'border-amber-400 text-amber-600 dark:text-amber-400 scale-105'
                : 'border-gray-200 dark:border-gray-700'
            }`}
          >
            {state.lastEventWasReverseJump ? (
              <AlertTriangle className="w-8 h-8" />
            ) : (
              <DirectionIcon direction={state.lastDirection} className={`w-8 h-8 ${dirColorClass}`} />
            )}
          </div>

          <div className={`text-2xl font-bold tracking-tight ${dirColorClass}`}>
            {state.started ? copy.directionLabels[state.lastDirection] : copy.testZoneReadyTitle}
          </div>

          {state.lastEventWasReverseJump && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{copy.reverseJumpAlert}</span>
            </div>
          )}

          {state.started && state.lastRawDeltaY !== null && state.lastNormalizedY !== null ? (
            <div className="font-mono text-sm text-gray-700 dark:text-gray-300">
              {copy.statLastDelta(
                `${state.lastRawDeltaY > 0 ? '+' : ''}${state.lastRawDeltaY}`,
                formatSignedPx(state.lastNormalizedY),
              )}
              {state.lastIntervalMs !== null && (
                <span className="ml-2 text-gray-500 dark:text-gray-400">
                  ({formatNumber(state.lastIntervalMs, 1)} ms)
                </span>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-400 max-w-xl">{copy.testZoneHint}</p>
          )}

          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xl">{copy.testZoneSubHint}</p>
        </div>

        {/* Summary stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statDirection}</div>
            <div className={`mt-1.5 text-xl font-bold flex items-center gap-1.5 ${dirColorClass}`}>
              <DirectionIcon direction={state.lastDirection} className="w-5 h-5" />
              <span>{copy.directionLabels[state.lastDirection]}</span>
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              #{state.totalEvents}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statUpDown}</div>
            <div className="mt-1.5 text-xl font-bold font-mono flex items-baseline gap-2">
              <span className="text-sky-600 dark:text-sky-400">↑ {state.upCount}</span>
              <span className="text-gray-300 dark:text-gray-700">/</span>
              <span className="text-emerald-600 dark:text-emerald-400">↓ {state.downCount}</span>
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {copy.statLeftRight(state.leftCount, state.rightCount)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statCumulativeY}</div>
            <div className="mt-1.5 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {Math.round(state.totalPixelsY)} px
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {copy.statNetY(formatSignedPx(state.netPixelsY))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{copy.statEstimatedNotches}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 font-medium">
                {copy.statEstimateBadge}
              </span>
            </div>
            <div className="mt-1.5 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {formatNotches(state.estimatedNotchesTotal)}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {copy.statNotchesSub(
                formatNotches(state.estimatedNotchesUp),
                formatNotches(state.estimatedNotchesDown),
              )}
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              state.suspectedReverseJumpCount > 0
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/25'
                : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
            }`}
          >
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statReverseJumps}</div>
            <div
              className={`mt-1.5 text-xl font-bold font-mono ${
                state.suspectedReverseJumpCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-gray-900 dark:text-gray-100'
              }`}
            >
              {state.suspectedReverseJumpCount}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {copy.statReverseRate(formatNumber(reverseRate, 1))}
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-4">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{copy.settingsTitle}</div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-gray-700 dark:text-gray-300">{copy.reverseWindowLabel}</span>
                <span className="font-mono text-brand-600 dark:text-brand-400">{reverseWindowMs} ms</span>
              </div>
              <input
                type="range"
                min={MIN_REVERSE_JUMP_WINDOW_MS}
                max={MAX_REVERSE_JUMP_WINDOW_MS}
                step={10}
                value={reverseWindowMs}
                onChange={(e) => handleReverseWindowChange(Number(e.target.value))}
                className="w-full accent-brand-600"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {REVERSE_JUMP_WINDOW_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleReverseWindowChange(preset)}
                    className={`px-2 py-0.5 text-xs rounded-md font-mono border transition-colors ${
                      reverseWindowMs === preset
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {preset}ms
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{copy.reverseWindowHint}</p>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-gray-700 dark:text-gray-300">{copy.pixelsPerNotchLabel}</span>
                <span className="font-mono text-brand-600 dark:text-brand-400">{pixelsPerNotch} px</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PIXELS_PER_NOTCH_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePixelsPerNotchChange(preset)}
                    className={`px-2.5 py-1 text-xs rounded-md font-mono border transition-colors ${
                      pixelsPerNotch === preset
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {preset} px / notch
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{copy.pixelsPerNotchHint}</p>
              <div className="mt-2 text-[11px] font-mono text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/60 rounded-lg px-2.5 py-1.5">
                <span className="font-sans font-medium mr-1">{copy.conversionFormulaTitle}:</span>
                {copy.conversionFormula(
                  DEFAULT_LINE_HEIGHT_PX,
                  DEFAULT_PAGE_HEIGHT_PX,
                  DEFAULT_LINES_PER_NOTCH,
                  pixelsPerNotch,
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Timeline chart */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-1.5 text-gray-900 dark:text-gray-100">
                <Activity className="w-4 h-4 text-brand-500" />
                <span>{copy.timelineTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {copy.timelineSubtitle(timelineEvents.length)}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                {copy.timelineLegendUp}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                {copy.timelineLegendDown}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                {copy.timelineLegendJump}
              </span>
            </div>
          </div>

          {timelineEvents.length === 0 ? (
            <div className="h-28 flex items-center justify-center text-xs text-gray-400 dark:text-gray-500 rounded-lg border border-dashed border-gray-200 dark:border-gray-800">
              {copy.timelineEmpty}
            </div>
          ) : (
            <div className="h-32 relative flex items-center gap-1 overflow-hidden px-1">
              <div className="absolute inset-x-0 top-1/2 h-px bg-gray-200 dark:bg-gray-700 pointer-events-none" />
              {timelineEvents.map((ev) => {
                const ratio = Math.min(1, Math.abs(ev.normalizedY) / maxTimelineAbs)
                const halfHeightPct = Math.max(12, Math.round(ratio * 48))
                const isUp = ev.verticalDirection === 'up'
                const colorClass = ev.isSuspectedReverseJump
                  ? 'bg-amber-500'
                  : isUp
                    ? 'bg-sky-500'
                    : 'bg-emerald-500'
                return (
                  <div
                    key={ev.seq}
                    className="flex-1 min-w-[3px] h-full relative"
                    title={`#${ev.seq} ${copy.directionLabels[ev.direction]} ${formatSignedPx(ev.normalizedY)}${
                      ev.isSuspectedReverseJump ? ` · ${copy.statusReverseJump}` : ''
                    }`}
                  >
                    <div
                      className={`w-full rounded-sm absolute ${colorClass}`}
                      style={
                        isUp
                          ? { bottom: '50%', height: `${halfHeightPct}%` }
                          : { top: '50%', height: `${halfHeightPct}%` }
                      }
                    />
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent events table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{copy.eventsTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {copy.eventsSubtitle(recentTableRows.length, state.totalEvents)}
              </p>
            </div>
            {ignoredTotal > 0 && (
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {copy.ignoredLabel}: <span className="font-mono font-medium">{ignoredTotal}</span>{' '}
                <span className="hidden sm:inline">
                  (
                  {copy.ignoredBreakdown(
                    state.ignoredBreakdown.invalid_input,
                    state.ignoredBreakdown.invalid_mode,
                    state.ignoredBreakdown.zero_delta,
                    state.ignoredBreakdown.invalid_timestamp + state.ignoredBreakdown.backwards_timestamp,
                  )}
                  )
                </span>
              </div>
            )}
          </div>

          {state.truncated && (
            <div className="px-4 py-2 text-xs bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
              {copy.truncatedHint}
            </div>
          )}

          {recentTableRows.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-gray-400 dark:text-gray-500">
              {copy.eventsEmpty}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">{copy.colSeq}</th>
                    <th className="px-3 py-2 text-left font-medium">{copy.colDirection}</th>
                    <th className="px-3 py-2 text-left font-medium">{copy.colMode}</th>
                    <th className="px-3 py-2 text-right font-medium">{copy.colRaw}</th>
                    <th className="px-3 py-2 text-right font-medium">{copy.colNormalized}</th>
                    <th className="px-3 py-2 text-right font-medium">{copy.colNotches}</th>
                    <th className="px-3 py-2 text-right font-medium">{copy.colInterval}</th>
                    <th className="px-3 py-2 text-left font-medium">{copy.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                  {recentTableRows.map((ev) => (
                    <tr
                      key={ev.seq}
                      className={
                        ev.isSuspectedReverseJump
                          ? 'bg-amber-50/70 dark:bg-amber-950/25'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                      }
                    >
                      <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{ev.seq}</td>
                      <td className="px-3 py-2 font-sans">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            ev.verticalDirection === 'up'
                              ? 'text-sky-600 dark:text-sky-400'
                              : ev.verticalDirection === 'down'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-violet-600 dark:text-violet-400'
                          }`}
                        >
                          <DirectionIcon direction={ev.direction} className="w-3.5 h-3.5" />
                          <span>{copy.directionLabels[ev.direction]}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2 font-sans text-gray-600 dark:text-gray-400">
                        {copy.deltaModeLabels[ev.deltaModeName]}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                        {ev.rawDeltaY} / {ev.rawDeltaX}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                        {formatSignedPx(ev.normalizedY)}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">
                        {formatNotches(ev.estimatedNotchesY)}
                      </td>
                      <td className="px-3 py-2 text-right text-gray-500 dark:text-gray-400">
                        {ev.intervalMs === null ? '—' : formatNumber(ev.intervalMs, 1)}
                      </td>
                      <td className="px-3 py-2 font-sans">
                        {ev.isSuspectedReverseJump ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{copy.statusReverseJump}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500">{copy.statusNormal}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Guide */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">{copy.guideTitle}</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            {copy.guideItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
