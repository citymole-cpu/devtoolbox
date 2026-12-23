import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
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
  BOUNCE_THRESHOLD_MS,
  DOUBLE_CLICK_WINDOW_OPTIONS,
  KNOWN_MOUSE_BUTTON_KEYS,
  createInitialMouseTestState,
  formatMouseTestSummary,
  recordMouseDown,
  recordMouseUp,
  recordWheelEvent,
  releaseAllButtons,
  resetMouseTestState,
  setDoubleClickWindow,
  type MouseButtonKey,
  type MouseTestState,
  type WheelDeltaModeName,
  type WheelPrimaryDirection,
} from '../../lib/mouseTest'

interface MouseTestLocale {
  privacyBadge: string
  privacyNote: string
  testZoneTitle: string
  testZoneHint: string
  testZoneSubHint: string
  activePressLabel: string
  windowLabel: string
  resetBtn: string
  copyBtn: string
  copyTitle: string
  summaryTotalDown: string
  summaryTotalUp: string
  summaryDoubleClicks: string
  summaryBounces: string
  bounceWarning: (ms: number) => string
  doubleClickDetected: (buttonName: string, ms: number | null) => string
  doubleClickIdle: string
  mouseDiagramTitle: string
  buttonCardsTitle: string
  downLabel: string
  upLabel: string
  dblLabel: string
  bounceLabel: string
  minIntervalLabel: string
  pressedBadge: string
  wheelCardTitle: string
  wheelUp: string
  wheelDown: string
  wheelLeft: string
  wheelRight: string
  wheelEvents: string
  wheelTotalDeltaY: string
  wheelTotalDeltaX: string
  wheelLastDelta: string
  wheelMode: string
  lastEventTitle: string
  noEventYet: string
  eventTypeLabel: string
  eventButtonLabel: string
  eventRawButtonLabel: string
  eventMaskLabel: string
  eventCoordsLabel: string
  eventIntervalLabel: string
  eventDeltaLabel: string
  eventLogTitle: string
  eventLogEmpty: string
  disclaimerTitle: string
  disclaimerBody: string
  buttonNames: Record<MouseButtonKey, string>
  buttonCodes: Record<MouseButtonKey, string>
  directions: Record<WheelPrimaryDirection, string>
  deltaModes: Record<WheelDeltaModeName, string>
  eventTypes: Record<'mousedown' | 'mouseup' | 'wheel', string>
}

const LOCALES: Record<Language, MouseTestLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零保存',
    privacyNote: '所有鼠标事件仅在当前浏览器内存中检测，零网络请求，不上传、不保存，刷新即清空。',
    testZoneTitle: '鼠标测试区（在此处点击或滚动滚轮）',
    testZoneHint: '支持左键 / 中键 / 右键 / 侧键（后退/前进）点击，以及上下左右滚轮检测',
    testZoneSubHint: '已在此区域屏蔽右键菜单、中键自动滚屏、侧键导航与页面滚动',
    activePressLabel: '当前按下',
    windowLabel: '双击判定窗口',
    resetBtn: '重置计数',
    copyBtn: '复制报告',
    copyTitle: 'DevToolBox 鼠标测试报告',
    summaryTotalDown: '按下总数',
    summaryTotalUp: '松开总数',
    summaryDoubleClicks: '双击次数',
    summaryBounces: '疑似连击/抖动',
    bounceWarning: ms => `检测到 ${ms} ms 超快双击（< ${BOUNCE_THRESHOLD_MS} ms），可能存在微动连击抖动`,
    doubleClickDetected: (btn, ms) =>
      ms === null ? `检测到 ${btn} 双击` : `检测到 ${btn} 双击（间隔 ${ms} ms）`,
    doubleClickIdle: '在设定窗口内连续按下同一按键将触发双击提示',
    mouseDiagramTitle: '实时鼠标示意图',
    buttonCardsTitle: '按键状态与计数',
    downLabel: '按下',
    upLabel: '松开',
    dblLabel: '双击',
    bounceLabel: '疑似抖动',
    minIntervalLabel: '最短间隔',
    pressedBadge: '按下中',
    wheelCardTitle: '滚轮状态与累计量',
    wheelUp: '向上滚动',
    wheelDown: '向下滚动',
    wheelLeft: '向左滚动',
    wheelRight: '向右滚动',
    wheelEvents: '滚轮事件',
    wheelTotalDeltaY: '累计 deltaY',
    wheelTotalDeltaX: '累计 deltaX',
    wheelLastDelta: '最近增量',
    wheelMode: 'deltaMode',
    lastEventTitle: '最近一次事件',
    noEventYet: '尚无事件，请在上方测试区内点击或滚动鼠标。',
    eventTypeLabel: '事件类型',
    eventButtonLabel: '映射按键',
    eventRawButtonLabel: '原始 button',
    eventMaskLabel: 'buttons 掩码',
    eventCoordsLabel: '相对坐标',
    eventIntervalLabel: '同键间隔',
    eventDeltaLabel: '滚轮增量',
    eventLogTitle: '最近事件记录',
    eventLogEmpty: '暂无记录',
    disclaimerTitle: '说明与提示',
    disclaimerBody:
      '本工具通过浏览器 Pointer/Mouse/Wheel 标准事件检测按键与滚轮状态。部分浏览器或操作系统会拦截侧键前进/后退或特殊驱动宏键；如间隔长期低于 80 ms 且非刻意连点，通常提示微动开关可能存在双击老化现象。',
    buttonNames: {
      left: '左键',
      middle: '中键',
      right: '右键',
      back: '侧键 4（后退）',
      forward: '侧键 5（前进）',
      unknown: '未知按键',
    },
    buttonCodes: {
      left: 'button = 0',
      middle: 'button = 1',
      right: 'button = 2',
      back: 'button = 3',
      forward: 'button = 4',
      unknown: '其他/未知',
    },
    directions: {
      up: '向上',
      down: '向下',
      left: '向左',
      right: '向右',
      none: '无',
    },
    deltaModes: {
      pixel: '像素 (0)',
      line: '行 (1)',
      page: '页 (2)',
      unknown: '未知',
    },
    eventTypes: {
      mousedown: '按下 (mousedown)',
      mouseup: '松开 (mouseup)',
      wheel: '滚轮 (wheel)',
    },
  },
  'en-US': {
    privacyBadge: 'Local only · Zero upload or storage',
    privacyNote: 'All mouse events stay strictly in browser memory. Zero network requests, no upload, no persistence.',
    testZoneTitle: 'Mouse Test Zone (Click or Scroll Here)',
    testZoneHint: 'Supports Left / Middle / Right / Side (Back & Forward) buttons plus vertical & horizontal wheel',
    testZoneSubHint: 'Context menu, middle-click autoscroll, side navigation, and page scroll are prevented inside this zone',
    activePressLabel: 'Pressed',
    windowLabel: 'Double-click window',
    resetBtn: 'Reset',
    copyBtn: 'Copy Report',
    copyTitle: 'DevToolBox Mouse Test Report',
    summaryTotalDown: 'Total Down',
    summaryTotalUp: 'Total Up',
    summaryDoubleClicks: 'Double-Clicks',
    summaryBounces: 'Bounce / Chattering',
    bounceWarning: ms => `Ultra-fast double-click (${ms} ms < ${BOUNCE_THRESHOLD_MS} ms) — possible switch chattering`,
    doubleClickDetected: (btn, ms) =>
      ms === null ? `Double-click detected on ${btn}` : `Double-click on ${btn} (${ms} ms interval)`,
    doubleClickIdle: 'Press the same button twice within the window to trigger double-click detection',
    mouseDiagramTitle: 'Live Mouse Diagram',
    buttonCardsTitle: 'Button States & Counters',
    downLabel: 'Down',
    upLabel: 'Up',
    dblLabel: 'Dbl',
    bounceLabel: 'Bounce',
    minIntervalLabel: 'Min interval',
    pressedBadge: 'ACTIVE',
    wheelCardTitle: 'Scroll Wheel Status',
    wheelUp: 'Scroll Up',
    wheelDown: 'Scroll Down',
    wheelLeft: 'Scroll Left',
    wheelRight: 'Scroll Right',
    wheelEvents: 'Wheel events',
    wheelTotalDeltaY: 'Total deltaY',
    wheelTotalDeltaX: 'Total deltaX',
    wheelLastDelta: 'Last delta',
    wheelMode: 'deltaMode',
    lastEventTitle: 'Last Event Details',
    noEventYet: 'No events yet. Click or scroll inside the test zone above.',
    eventTypeLabel: 'Event type',
    eventButtonLabel: 'Mapped button',
    eventRawButtonLabel: 'Raw button',
    eventMaskLabel: 'buttons mask',
    eventCoordsLabel: 'Zone coords',
    eventIntervalLabel: 'Same-button gap',
    eventDeltaLabel: 'Wheel delta',
    eventLogTitle: 'Recent Events',
    eventLogEmpty: 'No records yet',
    disclaimerTitle: 'Notes & Tips',
    disclaimerBody:
      'Detection uses standard browser Mouse/Wheel events. Some browsers or OS shortcuts may intercept side buttons or custom driver macros. Repeated unintentional intervals below 80 ms often indicate a worn micro-switch.',
    buttonNames: {
      left: 'Left Button',
      middle: 'Middle Button',
      right: 'Right Button',
      back: 'Side 4 (Back)',
      forward: 'Side 5 (Forward)',
      unknown: 'Unknown Button',
    },
    buttonCodes: {
      left: 'button = 0',
      middle: 'button = 1',
      right: 'button = 2',
      back: 'button = 3',
      forward: 'button = 4',
      unknown: 'Other / unknown',
    },
    directions: {
      up: 'Up',
      down: 'Down',
      left: 'Left',
      right: 'Right',
      none: 'None',
    },
    deltaModes: {
      pixel: 'Pixel (0)',
      line: 'Line (1)',
      page: 'Page (2)',
      unknown: 'Unknown',
    },
    eventTypes: {
      mousedown: 'mousedown',
      mouseup: 'mouseup',
      wheel: 'wheel',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・送信保存なし',
    privacyNote: 'すべてのマウスイベントはブラウザのメモリ内のみで処理され、送信・保存されません。',
    testZoneTitle: 'マウステストエリア（ここでクリック・スクロール）',
    testZoneHint: '左 / 中 / 右 / サイドボタン（戻る・進む）、上下左右ホイールスクロールに対応',
    testZoneSubHint: 'このエリア内では右クリックメニュー・中クリック自動スクロール・戻る/進む・ページスクロールを抑制しています',
    activePressLabel: '押下中',
    windowLabel: 'ダブルクリック判定幅',
    resetBtn: 'リセット',
    copyBtn: '結果をコピー',
    copyTitle: 'DevToolBox マウステスト結果',
    summaryTotalDown: '押下合計',
    summaryTotalUp: '離上合計',
    summaryDoubleClicks: 'ダブルクリック',
    summaryBounces: 'チャタリング疑い',
    bounceWarning: ms => `超高速ダブルクリック検出（${ms} ms < ${BOUNCE_THRESHOLD_MS} ms）チャタリングの可能性があります`,
    doubleClickDetected: (btn, ms) =>
      ms === null ? `${btn} のダブルクリックを検出` : `${btn} ダブルクリック（間隔 ${ms} ms）`,
    doubleClickIdle: '判定幅内に同じボタンを 2 回押すとダブルクリックを検出します',
    mouseDiagramTitle: 'リアルタイムマウス図',
    buttonCardsTitle: 'ボタン状態・回数',
    downLabel: '押下',
    upLabel: '離上',
    dblLabel: 'ダブル',
    bounceLabel: 'チャタリング',
    minIntervalLabel: '最短間隔',
    pressedBadge: '押下中',
    wheelCardTitle: 'ホイール状態・累計量',
    wheelUp: '上スクロール',
    wheelDown: '下スクロール',
    wheelLeft: '左スクロール',
    wheelRight: '右スクロール',
    wheelEvents: 'イベント数',
    wheelTotalDeltaY: '累計 deltaY',
    wheelTotalDeltaX: '累計 deltaX',
    wheelLastDelta: '直近 delta',
    wheelMode: 'deltaMode',
    lastEventTitle: '直近のイベント詳細',
    noEventYet: 'まだイベントがありません。上のテストエリアで操作してください。',
    eventTypeLabel: 'イベント種別',
    eventButtonLabel: '判定ボタン',
    eventRawButtonLabel: '元の button',
    eventMaskLabel: 'buttons マスク',
    eventCoordsLabel: 'エリア座標',
    eventIntervalLabel: '同ボタン間隔',
    eventDeltaLabel: 'ホイール差分',
    eventLogTitle: '最近のイベント履歴',
    eventLogEmpty: '履歴なし',
    disclaimerTitle: '補足とヒント',
    disclaimerBody:
      'ブラウザ標準の Mouse / Wheel イベントで判定しています。OS やブラウザの設定によってはサイドボタンやマクロキーが先に処理される場合があります。意図せず 80 ms 未満の連打が発生する場合、スイッチ劣化（チャタリング）の可能性があります。',
    buttonNames: {
      left: '左ボタン',
      middle: '中ボタン',
      right: '右ボタン',
      back: 'サイド 4（戻る）',
      forward: 'サイド 5（進む）',
      unknown: '不明なボタン',
    },
    buttonCodes: {
      left: 'button = 0',
      middle: 'button = 1',
      right: 'button = 2',
      back: 'button = 3',
      forward: 'button = 4',
      unknown: 'その他 / 不明',
    },
    directions: {
      up: '上',
      down: '下',
      left: '左',
      right: '右',
      none: 'なし',
    },
    deltaModes: {
      pixel: 'ピクセル (0)',
      line: '行 (1)',
      page: 'ページ (2)',
      unknown: '不明',
    },
    eventTypes: {
      mousedown: '押下 (mousedown)',
      mouseup: '離上 (mouseup)',
      wheel: 'ホイール (wheel)',
    },
  },
}

const WHEEL_FLASH_MS = 220

export default function MouseTest() {
  const { language } = useI18n()
  const copy = LOCALES[language] ?? LOCALES['zh-CN']

  const [state, setState] = useState<MouseTestState>(() => createInitialMouseTestState())
  const [wheelFlash, setWheelFlash] = useState<WheelPrimaryDirection>('none')
  const [doubleClickBanner, setDoubleClickBanner] = useState<{
    button: MouseButtonKey
    intervalMs: number | null
    isBounce: boolean
  } | null>(null)

  const zoneRef = useRef<HTMLDivElement | null>(null)
  const wheelFlashTimerRef = useRef<number | null>(null)
  const dblTimerRef = useRef<number | null>(null)

  const getRelativeCoords = useCallback((clientX: number, clientY: number) => {
    const el = zoneRef.current
    if (!el) return { x: Math.round(clientX), y: Math.round(clientY) }
    const rect = el.getBoundingClientRect()
    return {
      x: Math.round(clientX - rect.left),
      y: Math.round(clientY - rect.top),
    }
  }, [])

  const triggerWheelFlash = useCallback((direction: WheelPrimaryDirection) => {
    if (direction === 'none') return
    setWheelFlash(direction)
    if (wheelFlashTimerRef.current !== null) {
      window.clearTimeout(wheelFlashTimerRef.current)
    }
    wheelFlashTimerRef.current = window.setTimeout(() => {
      setWheelFlash('none')
      wheelFlashTimerRef.current = null
    }, WHEEL_FLASH_MS)
  }, [])

  const triggerDoubleClickBanner = useCallback(
    (button: MouseButtonKey, intervalMs: number | null, isBounce: boolean) => {
      setDoubleClickBanner({ button, intervalMs, isBounce })
      if (dblTimerRef.current !== null) {
        window.clearTimeout(dblTimerRef.current)
      }
      dblTimerRef.current = window.setTimeout(() => {
        setDoubleClickBanner(null)
        dblTimerRef.current = null
      }, 2400)
    },
    []
  )

  // Native non-passive wheel listener so preventDefault() reliably stops page scrolling.
  useEffect(() => {
    const el = zoneRef.current
    if (!el) return

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { x, y } = getRelativeCoords(e.clientX, e.clientY)
      setState(prev => {
        const next = recordWheelEvent(prev, {
          deltaX: e.deltaX,
          deltaY: e.deltaY,
          deltaZ: e.deltaZ,
          deltaMode: e.deltaMode,
          buttons: e.buttons,
          x,
          y,
          timestampMs: e.timeStamp,
        })
        if (next.lastEvent) {
          triggerWheelFlash(next.lastEvent.wheelDirection)
        }
        return next
      })
    }

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    const handleAuxClick = (e: MouseEvent) => {
      e.preventDefault()
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    el.addEventListener('contextmenu', handleContextMenu)
    el.addEventListener('auxclick', handleAuxClick)

    return () => {
      el.removeEventListener('wheel', handleWheel)
      el.removeEventListener('contextmenu', handleContextMenu)
      el.removeEventListener('auxclick', handleAuxClick)
    }
  }, [getRelativeCoords, triggerWheelFlash])

  // Clear pressed highlights on window blur and release buttons dragged outside the test zone.
  useEffect(() => {
    const handleBlur = () => {
      setState(prev => releaseAllButtons(prev))
    }

    const handleWindowMouseUp = (e: MouseEvent) => {
      if (zoneRef.current?.contains(e.target as Node)) return
      setState(prev => {
        const anyPressed = Object.values(prev.pressed).some(Boolean)
        if (!anyPressed) return prev
        return releaseAllButtons(prev)
      })
    }

    window.addEventListener('blur', handleBlur)
    window.addEventListener('mouseup', handleWindowMouseUp)

    return () => {
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('mouseup', handleWindowMouseUp)
    }
  }, [])

  // Cleanup timers on unmount.
  useEffect(() => {
    return () => {
      if (wheelFlashTimerRef.current !== null) {
        window.clearTimeout(wheelFlashTimerRef.current)
      }
      if (dblTimerRef.current !== null) {
        window.clearTimeout(dblTimerRef.current)
      }
    }
  }, [])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Prevent middle-click autoscroll, side-button history navigation, and text selection.
      if (e.button === 1 || e.button === 3 || e.button === 4) {
        e.preventDefault()
      }
      const { x, y } = getRelativeCoords(e.clientX, e.clientY)
      const nowMs = e.nativeEvent.timeStamp
      setState(prev => {
        const next = recordMouseDown(prev, {
          button: e.button,
          buttons: e.buttons,
          x,
          y,
          timestampMs: nowMs,
        })
        if (next.lastEvent?.isDoubleClick) {
          triggerDoubleClickBanner(
            next.lastEvent.button,
            next.lastEvent.intervalMs,
            next.lastEvent.isBounce
          )
        }
        return next
      })
    },
    [getRelativeCoords, triggerDoubleClickBanner]
  )

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button === 1 || e.button === 3 || e.button === 4) {
        e.preventDefault()
      }
      const { x, y } = getRelativeCoords(e.clientX, e.clientY)
      setState(prev =>
        recordMouseUp(prev, {
          button: e.button,
          buttons: e.buttons,
          x,
          y,
          timestampMs: e.nativeEvent.timeStamp,
        })
      )
    },
    [getRelativeCoords]
  )

  const handleReset = useCallback(() => {
    setState(prev => resetMouseTestState(prev.doubleClickWindowMs))
    setWheelFlash('none')
    setDoubleClickBanner(null)
  }, [])

  const handleWindowChange = useCallback((ms: number) => {
    setState(prev => setDoubleClickWindow(prev, ms))
  }, [])

  const summaryText = useMemo(
    () =>
      formatMouseTestSummary(state, {
        title: copy.copyTitle,
        totalDownLabel: copy.summaryTotalDown,
        totalUpLabel: copy.summaryTotalUp,
        doubleClicksLabel: copy.summaryDoubleClicks,
        bounceLabel: copy.summaryBounces,
        windowLabel: copy.windowLabel,
        buttonNames: copy.buttonNames,
        wheelLabel: copy.wheelCardTitle,
        wheelUpLabel: copy.wheelUp,
        wheelDownLabel: copy.wheelDown,
        wheelLeftLabel: copy.wheelLeft,
        wheelRightLabel: copy.wheelRight,
        disclaimer: copy.privacyBadge,
      }),
    [copy, state]
  )

  const visibleButtons: MouseButtonKey[] = useMemo(() => {
    const showUnknown = state.buttons.unknown.down > 0 || state.buttons.unknown.up > 0
    return showUnknown ? [...KNOWN_MOUSE_BUTTON_KEYS, 'unknown'] : [...KNOWN_MOUSE_BUTTON_KEYS]
  }, [state.buttons.unknown.down, state.buttons.unknown.up])

  const activeNames = useMemo(() => {
    const list: string[] = []
    for (const key of visibleButtons) {
      if (state.pressed[key]) list.push(copy.buttonNames[key])
    }
    return list
  }, [copy.buttonNames, state.pressed, visibleButtons])

  const last = state.lastEvent

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Top bar: privacy badge, double-click window selector, actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              {copy.privacyBadge}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.privacyNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
              {copy.windowLabel}
            </span>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
              {DOUBLE_CLICK_WINDOW_OPTIONS.map(ms => {
                const active = state.doubleClickWindowMs === ms
                return (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => handleWindowChange(ms)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ms}ms
                  </button>
                )
              })}
            </div>

            <CopyButton text={summaryText} label={copy.copyBtn} />

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {copy.resetBtn}
            </button>
          </div>
        </div>

        {/* Interactive Test Zone + Live Mouse Diagram */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              ref={zoneRef}
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onDragStart={e => e.preventDefault()}
              role="application"
              aria-label={copy.testZoneTitle}
              className={`select-none cursor-crosshair min-h-[260px] rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-colors ${
                activeNames.length > 0 || wheelFlash !== 'none'
                  ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                  : 'border-gray-300 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/70 hover:border-blue-400 dark:hover:border-blue-600'
              }`}
            >
              <Mouse
                className={`w-10 h-10 mb-3 transition-transform ${
                  activeNames.length > 0
                    ? 'text-blue-600 dark:text-blue-400 scale-110'
                    : 'text-gray-400 dark:text-gray-500'
                }`}
              />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {copy.testZoneTitle}
              </h2>
              <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300 max-w-md">
                {copy.testZoneHint}
              </p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 max-w-md">
                {copy.testZoneSubHint}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 min-h-[28px]">
                {activeNames.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    {copy.activePressLabel}: {activeNames.join(' + ')}
                  </span>
                )}
                {wheelFlash !== 'none' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    {wheelFlash === 'up' && <ArrowUp className="w-3.5 h-3.5" />}
                    {wheelFlash === 'down' && <ArrowDown className="w-3.5 h-3.5" />}
                    {wheelFlash === 'left' && <ArrowLeft className="w-3.5 h-3.5" />}
                    {wheelFlash === 'right' && <ArrowRight className="w-3.5 h-3.5" />}
                    {copy.directions[wheelFlash]}
                  </span>
                )}
              </div>
            </div>

            {/* Double-click banner */}
            <div
              className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2.5 transition-colors ${
                doubleClickBanner?.isBounce
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                  : doubleClickBanner
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
              }`}
            >
              {doubleClickBanner?.isBounce ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <Activity className="w-4 h-4 shrink-0" />
              )}
              <span className="font-medium">
                {doubleClickBanner?.isBounce && doubleClickBanner.intervalMs !== null
                  ? copy.bounceWarning(doubleClickBanner.intervalMs)
                  : doubleClickBanner
                    ? copy.doubleClickDetected(
                        copy.buttonNames[doubleClickBanner.button],
                        doubleClickBanner.intervalMs
                      )
                    : copy.doubleClickIdle}
              </span>
            </div>
          </div>

          {/* Live Mouse SVG Diagram */}
          <div className="lg:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col items-center justify-between">
            <div className="w-full flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {copy.mouseDiagramTitle}
              </h3>
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                mask: {state.activeMask}
              </span>
            </div>

            <svg
              viewBox="0 0 220 260"
              className="w-full max-w-[210px] h-auto select-none"
              role="img"
              aria-label={copy.mouseDiagramTitle}
            >
              {/* Mouse body shell */}
              <path
                d="M 110 20 C 60 20 35 60 35 125 L 35 170 C 35 220 68 245 110 245 C 152 245 185 220 185 170 L 185 125 C 185 60 160 20 110 20 Z"
                className="fill-gray-100 dark:fill-gray-800 stroke-gray-300 dark:stroke-gray-600"
                strokeWidth="3"
              />
              {/* Left button */}
              <path
                d="M 108 24 C 63 26 40 62 40 120 L 108 120 Z"
                className={
                  state.pressed.left
                    ? 'fill-blue-500 stroke-blue-700'
                    : 'fill-white dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'
                }
                strokeWidth="2"
              />
              {/* Right button */}
              <path
                d="M 112 24 C 157 26 180 62 180 120 L 112 120 Z"
                className={
                  state.pressed.right
                    ? 'fill-blue-500 stroke-blue-700'
                    : 'fill-white dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'
                }
                strokeWidth="2"
              />
              {/* Forward side button (5) */}
              <rect
                x="23"
                y="92"
                width="12"
                height="32"
                rx="5"
                className={
                  state.pressed.forward
                    ? 'fill-emerald-500 stroke-emerald-700'
                    : 'fill-gray-200 dark:fill-gray-700 stroke-gray-400 dark:stroke-gray-500'
                }
                strokeWidth="2"
              />
              {/* Back side button (4) */}
              <rect
                x="23"
                y="132"
                width="12"
                height="32"
                rx="5"
                className={
                  state.pressed.back
                    ? 'fill-emerald-500 stroke-emerald-700'
                    : 'fill-gray-200 dark:fill-gray-700 stroke-gray-400 dark:stroke-gray-500'
                }
                strokeWidth="2"
              />
              {/* Wheel housing */}
              <rect
                x="97"
                y="54"
                width="26"
                height="52"
                rx="13"
                className="fill-gray-200 dark:fill-gray-900 stroke-gray-400 dark:stroke-gray-600"
                strokeWidth="2"
              />
              {/* Middle wheel button */}
              <rect
                x="101"
                y="60"
                width="18"
                height="40"
                rx="9"
                className={
                  state.pressed.middle
                    ? 'fill-blue-500'
                    : wheelFlash === 'up' || wheelFlash === 'down'
                      ? 'fill-indigo-500'
                      : 'fill-gray-400 dark:fill-gray-600'
                }
              />
              {/* Wheel direction triangles */}
              <polygon
                points="110,36 103,48 117,48"
                className={
                  wheelFlash === 'up'
                    ? 'fill-indigo-500'
                    : 'fill-gray-300 dark:fill-gray-600'
                }
              />
              <polygon
                points="110,118 103,109 117,109"
                className={
                  wheelFlash === 'down'
                    ? 'fill-indigo-500'
                    : 'fill-gray-300 dark:fill-gray-600'
                }
              />
              {/* Button labels */}
              <text
                x="72"
                y="90"
                textAnchor="middle"
                className={`text-[12px] font-bold ${
                  state.pressed.left ? 'fill-white' : 'fill-gray-600 dark:fill-gray-200'
                }`}
              >
                L ({state.buttons.left.down})
              </text>
              <text
                x="148"
                y="90"
                textAnchor="middle"
                className={`text-[12px] font-bold ${
                  state.pressed.right ? 'fill-white' : 'fill-gray-600 dark:fill-gray-200'
                }`}
              >
                R ({state.buttons.right.down})
              </text>
              <text
                x="110"
                y="185"
                textAnchor="middle"
                className="text-[11px] font-mono fill-gray-500 dark:fill-gray-400"
              >
                M:{state.buttons.middle.down} · B4:{state.buttons.back.down} · B5:{state.buttons.forward.down}
              </text>
              <text
                x="110"
                y="206"
                textAnchor="middle"
                className="text-[11px] font-mono fill-gray-500 dark:fill-gray-400"
              >
                ↑{state.wheel.up} ↓{state.wheel.down} ←{state.wheel.left} →{state.wheel.right}
              </text>
            </svg>

            <div className="w-full grid grid-cols-4 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-center">
              <div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400">{copy.summaryTotalDown}</div>
                <div className="text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
                  {state.totalDown}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400">{copy.summaryTotalUp}</div>
                <div className="text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
                  {state.totalUp}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400">{copy.summaryDoubleClicks}</div>
                <div className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {state.totalDoubleClicks}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400">{copy.summaryBounces}</div>
                <div
                  className={`text-sm font-bold font-mono ${
                    state.totalBounces > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  {state.totalBounces}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Button Status Cards */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            {copy.buttonCardsTitle}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {visibleButtons.map(key => {
              const btn = state.buttons[key]
              const isPressed = state.pressed[key]
              return (
                <div
                  key={key}
                  className={`rounded-xl border p-3.5 transition-all ${
                    isPressed
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 ring-2 ring-blue-500/30'
                      : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {copy.buttonNames[key]}
                      </div>
                      <div className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                        {copy.buttonCodes[key]}
                      </div>
                    </div>
                    {isPressed && (
                      <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {copy.pressedBadge}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-y-1.5 gap-x-2 text-xs">
                    <div className="text-gray-500 dark:text-gray-400">{copy.downLabel}</div>
                    <div className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {btn.down}
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">{copy.upLabel}</div>
                    <div className="text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {btn.up}
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">{copy.dblLabel}</div>
                    <div className="text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {btn.doubleClick}
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">{copy.bounceLabel}</div>
                    <div
                      className={`text-right font-mono font-semibold ${
                        btn.bounce > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {btn.bounce}
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">{copy.minIntervalLabel}</div>
                    <div className="text-right font-mono text-gray-700 dark:text-gray-300">
                      {btn.minIntervalMs === null ? '-' : `${btn.minIntervalMs}ms`}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Wheel & Last Event Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Wheel Card */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {copy.wheelCardTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { key: 'up', label: copy.wheelUp, count: state.wheel.up, Icon: ArrowUp },
                { key: 'down', label: copy.wheelDown, count: state.wheel.down, Icon: ArrowDown },
                { key: 'left', label: copy.wheelLeft, count: state.wheel.left, Icon: ArrowLeft },
                { key: 'right', label: copy.wheelRight, count: state.wheel.right, Icon: ArrowRight },
              ].map(({ key, label, count, Icon }) => {
                const active = wheelFlash === key
                return (
                  <div
                    key={key}
                    className={`rounded-lg border p-2.5 text-center transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mx-auto mb-1 ${
                        active ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400'
                      }`}
                    />
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{label}</div>
                    <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                      {count}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.wheelEvents}</span>
                <span className="font-mono font-medium">{state.wheel.events}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.wheelMode}</span>
                <span className="font-mono font-medium">{copy.deltaModes[state.wheel.lastDeltaMode]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.wheelTotalDeltaY}</span>
                <span className="font-mono font-medium">{state.wheel.totalDeltaY}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.wheelTotalDeltaX}</span>
                <span className="font-mono font-medium">{state.wheel.totalDeltaX}</span>
              </div>
              <div className="col-span-2 flex justify-between">
                <span className="text-gray-500 dark:text-gray-400">{copy.wheelLastDelta}</span>
                <span className="font-mono font-medium">
                  ({state.wheel.lastDeltaX}, {state.wheel.lastDeltaY})
                </span>
              </div>
            </div>
          </div>

          {/* Last Event Card */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
              {copy.lastEventTitle}
            </h3>
            {!last ? (
              <div className="h-[140px] flex items-center justify-center text-xs text-gray-500 dark:text-gray-400 text-center">
                {copy.noEventYet}
              </div>
            ) : (
              <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
                <dt className="text-gray-500 dark:text-gray-400">{copy.eventTypeLabel}</dt>
                <dd className="text-right font-mono font-medium text-gray-900 dark:text-gray-100">
                  {copy.eventTypes[last.type]}
                </dd>

                <dt className="text-gray-500 dark:text-gray-400">{copy.eventButtonLabel}</dt>
                <dd className="text-right font-medium text-gray-900 dark:text-gray-100">
                  {last.type === 'wheel' ? copy.directions[last.wheelDirection] : copy.buttonNames[last.button]}
                </dd>

                <dt className="text-gray-500 dark:text-gray-400">{copy.eventRawButtonLabel}</dt>
                <dd className="text-right font-mono text-gray-700 dark:text-gray-300">
                  {last.rawButton === null ? '-' : last.rawButton}
                </dd>

                <dt className="text-gray-500 dark:text-gray-400">{copy.eventMaskLabel}</dt>
                <dd className="text-right font-mono text-gray-700 dark:text-gray-300">
                  {last.buttonsMask} (0b{last.buttonsMask.toString(2).padStart(5, '0')})
                </dd>

                <dt className="text-gray-500 dark:text-gray-400">{copy.eventCoordsLabel}</dt>
                <dd className="text-right font-mono text-gray-700 dark:text-gray-300">
                  ({last.x}, {last.y})
                </dd>

                <dt className="text-gray-500 dark:text-gray-400">{copy.eventIntervalLabel}</dt>
                <dd className="text-right font-mono text-gray-700 dark:text-gray-300">
                  {last.intervalMs === null ? '-' : `${last.intervalMs} ms`}
                  {last.isBounce && (
                    <span className="ml-1.5 rounded bg-amber-100 dark:bg-amber-900/50 px-1 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">
                      BOUNCE
                    </span>
                  )}
                  {last.isDoubleClick && !last.isBounce && (
                    <span className="ml-1.5 rounded bg-emerald-100 dark:bg-emerald-900/50 px-1 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                      DBL
                    </span>
                  )}
                </dd>

                <dt className="text-gray-500 dark:text-gray-400">{copy.eventDeltaLabel}</dt>
                <dd className="text-right font-mono text-gray-700 dark:text-gray-300">
                  {last.type === 'wheel' ? `(${last.deltaX}, ${last.deltaY})` : '-'}
                </dd>
              </dl>
            )}
          </div>
        </div>

        {/* Recent Event Log */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2.5">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            {copy.eventLogTitle}
          </h3>
          {state.recentEvents.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.eventLogEmpty}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {state.recentEvents.map(ev => (
                <span
                  key={ev.seq}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-mono ${
                    ev.isBounce
                      ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                      : ev.isDoubleClick
                        ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                        : ev.type === 'wheel'
                          ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  #{ev.seq}{' '}
                  {ev.type === 'wheel'
                    ? `wheel(${copy.directions[ev.wheelDirection]})`
                    : `${ev.type === 'mousedown' ? '↓' : '↑'}${copy.buttonNames[ev.button]}`}
                  {ev.intervalMs !== null && ev.type === 'mousedown' ? ` ${ev.intervalMs}ms` : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 p-4 flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-400">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-gray-400" />
          <div className="space-y-1">
            <div className="font-semibold text-gray-700 dark:text-gray-300">
              {copy.disclaimerTitle}
            </div>
            <p className="leading-relaxed">{copy.disclaimerBody}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
