import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEADZONE_PRESETS,
  DEFAULT_DEADZONE,
  MAX_DEADZONE,
  MIN_DEADZONE,
  type NormalizedGamepadState,
  type NormalizedStick,
  type StandardButtonKey,
  clampDeadzone,
  formatAngleDeg,
  formatAxisValue,
  formatPercent,
  getButtonInfo,
  getConnectedGamepads,
  isGamepadApiSupported,
} from '../../lib/gamepadTest'
import {
  AlertTriangle,
  CheckCircle2,
  Gamepad2,
  HelpCircle,
  Radio,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Vibrate,
} from 'lucide-react'

interface SessionStats {
  testedButtons: number[]
  peakLeft: number
  peakRight: number
}

interface LocaleText {
  privacyNote: string
  unsupportedTitle: string
  unsupportedDesc: string
  waitingTitle: string
  waitingDesc: string
  waitingHint: string
  connectedLabel: string
  slotLabel: string
  deviceInfoTitle: string
  deviceIdLabel: string
  unnamedDevice: string
  mappingLabel: string
  mappingStandard: string
  mappingOther: string
  buttonsCountLabel: string
  axesCountLabel: string
  activeButtonsLabel: string
  vibrationLabel: string
  vibrationSupported: string
  vibrationUnsupported: string
  testVibrationBtn: string
  vibrationBusy: string
  vibrationError: string
  controlsTitle: string
  deadzoneLabel: string
  deadzoneHint: string
  resetSessionBtn: string
  testedCountLabel: string
  peakDeflectionLabel: string
  sticksTitle: string
  leftStickLabel: string
  rightStickLabel: string
  axisX: string
  axisY: string
  magnitudeLabel: string
  angleLabel: string
  rawLabel: string
  inDeadzone: string
  activeStick: string
  triggersTitle: string
  leftTriggerLabel: string
  rightTriggerLabel: string
  triggerValueLabel: string
  pressedBadge: string
  releasedBadge: string
  buttonsTitle: string
  buttonsDesc: string
  legendActive: string
  legendTested: string
  legendIdle: string
  extraAxesTitle: string
  axisLabel: string
  noExtraAxes: string
  activeNowTitle: string
  activeNowNone: string
  tipsTitle: string
  tips: string[]
  buttonNames: Record<StandardButtonKey, string>
  customButtonName: (index: number) => string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '本工具完全在浏览器本地通过 Gamepad API 实时读取输入状态：零上传、零外部素材、零持久化（不写入 localStorage 或 IndexedDB）。',
    unsupportedTitle: '当前浏览器不支持 Gamepad API',
    unsupportedDesc:
      '请升级或改用最新版 Chrome、Edge、Firefox 或 Safari 后再进行手柄测试。',
    waitingTitle: '尚未检测到已连接的手柄',
    waitingDesc:
      '请通过 USB 或蓝牙连接手柄，然后按下手柄上的任意按键或轻推摇杆以唤醒浏览器识别。',
    waitingHint: '提示：出于隐私保护，浏览器通常只有在手柄连接后产生一次按键操作才会向页面公开设备状态。',
    connectedLabel: '已连接',
    slotLabel: '插槽',
    deviceInfoTitle: '设备信息',
    deviceIdLabel: '设备标识',
    unnamedDevice: '未命名手柄设备',
    mappingLabel: '按键映射',
    mappingStandard: '标准映射 (standard)',
    mappingOther: '非标准 / 自定义映射',
    buttonsCountLabel: '按键数',
    axesCountLabel: '轴数',
    activeButtonsLabel: '当前按下',
    vibrationLabel: '震动反馈',
    vibrationSupported: '支持',
    vibrationUnsupported: '未检测到',
    testVibrationBtn: '短震测试',
    vibrationBusy: '震动中…',
    vibrationError: '当前浏览器或设备未能触发震动。',
    controlsTitle: '死区与本次会话',
    deadzoneLabel: '摇杆死区（径向）',
    deadzoneHint: '调至 0% 可更直观检查摇杆是否存在轻微漂移；适当增大死区可过滤中心抖动。',
    resetSessionBtn: '重置本次记录',
    testedCountLabel: '已测按键',
    peakDeflectionLabel: '峰值偏移 (L / R)',
    sticksTitle: '双摇杆实时位置图',
    leftStickLabel: '左摇杆（轴 0 / 1）',
    rightStickLabel: '右摇杆（轴 2 / 3）',
    axisX: 'X 轴',
    axisY: 'Y 轴',
    magnitudeLabel: '偏移幅度',
    angleLabel: '极坐标角度',
    rawLabel: '原始值',
    inDeadzone: '死区内',
    activeStick: '偏移中',
    triggersTitle: '扳机键（模拟量）',
    leftTriggerLabel: '左扳机 (LT / B6)',
    rightTriggerLabel: '右扳机 (RT / B7)',
    triggerValueLabel: '行程值',
    pressedBadge: '按下',
    releasedBadge: '松开',
    buttonsTitle: '全部按键状态网格',
    buttonsDesc: '按下任意按键将实时高亮，并标记为“本次已测”，方便逐键排查失灵或连击。',
    legendActive: '当前按下',
    legendTested: '本次已测',
    legendIdle: '未触发',
    extraAxesTitle: '原始轴数值',
    axisLabel: '轴',
    noExtraAxes: '无额外轴数据。',
    activeNowTitle: '当前激活的按键',
    activeNowNone: '当前无按键按下',
    tipsTitle: '使用说明与排查技巧',
    tips: [
      '连接后若未立即显示，请按下手柄任意按键以唤醒浏览器 Gamepad API。',
      '将死区滑块调至 0%，松开摇杆观察中心点与 X/Y 读数，可快速判断摇杆是否漂移。',
      '扳机键支持模拟量进度条（0.000–1.000），缓慢按压可检查线性行程是否顺滑、无跳变。',
      '非标准映射手柄的按键索引可能与标准布局不同，请结合按键网格与原始轴数值核对。',
      '所有状态与“已测按键”记录仅保存在页面内存中，刷新或关闭页面即清除，不会写入 localStorage。',
    ],
    buttonNames: {
      'face-bottom': '底部功能键',
      'face-right': '右侧功能键',
      'face-left': '左侧功能键',
      'face-top': '顶部功能键',
      'left-bumper': '左肩键',
      'right-bumper': '右肩键',
      'left-trigger': '左扳机',
      'right-trigger': '右扳机',
      select: '选择 / 视图键',
      start: '开始 / 菜单键',
      'left-stick-press': '左摇杆按下',
      'right-stick-press': '右摇杆按下',
      'dpad-up': '方向键 上',
      'dpad-down': '方向键 下',
      'dpad-left': '方向键 左',
      'dpad-right': '方向键 右',
      home: '主页 / 引导键',
    },
    customButtonName: (index) => `按键 B${index}`,
  },
  'en-US': {
    privacyNote:
      'Reads controller input locally in real time via the browser Gamepad API. Zero uploads, zero external assets, and zero persistence (nothing is written to localStorage or IndexedDB).',
    unsupportedTitle: 'Gamepad API Not Supported',
    unsupportedDesc:
      'Please upgrade or switch to a recent version of Chrome, Edge, Firefox, or Safari to test your controller.',
    waitingTitle: 'No Controller Detected Yet',
    waitingDesc:
      'Connect a gamepad via USB or Bluetooth, then press any button or nudge a stick to wake it up.',
    waitingHint:
      'Tip: For privacy, browsers generally hide connected gamepads until you press a button on the controller.',
    connectedLabel: 'Connected',
    slotLabel: 'Slot',
    deviceInfoTitle: 'Device Information',
    deviceIdLabel: 'Device ID',
    unnamedDevice: 'Unnamed Gamepad',
    mappingLabel: 'Mapping',
    mappingStandard: 'Standard mapping',
    mappingOther: 'Non-standard / custom mapping',
    buttonsCountLabel: 'Buttons',
    axesCountLabel: 'Axes',
    activeButtonsLabel: 'Pressed',
    vibrationLabel: 'Vibration',
    vibrationSupported: 'Supported',
    vibrationUnsupported: 'Not detected',
    testVibrationBtn: 'Pulse Test',
    vibrationBusy: 'Vibrating…',
    vibrationError: 'Could not trigger vibration on this browser or device.',
    controlsTitle: 'Deadzone & Session',
    deadzoneLabel: 'Radial Stick Deadzone',
    deadzoneHint:
      'Set deadzone to 0% to inspect potential stick drift; raise it to filter tiny center jitter.',
    resetSessionBtn: 'Reset Session',
    testedCountLabel: 'Tested Buttons',
    peakDeflectionLabel: 'Peak Deflection (L / R)',
    sticksTitle: 'Dual Analog Sticks',
    leftStickLabel: 'Left Stick (Axes 0 / 1)',
    rightStickLabel: 'Right Stick (Axes 2 / 3)',
    axisX: 'X Axis',
    axisY: 'Y Axis',
    magnitudeLabel: 'Magnitude',
    angleLabel: 'Polar Angle',
    rawLabel: 'Raw',
    inDeadzone: 'Deadzone',
    activeStick: 'Active',
    triggersTitle: 'Analog Triggers',
    leftTriggerLabel: 'Left Trigger (LT / B6)',
    rightTriggerLabel: 'Right Trigger (RT / B7)',
    triggerValueLabel: 'Travel',
    pressedBadge: 'Pressed',
    releasedBadge: 'Idle',
    buttonsTitle: 'Button Matrix',
    buttonsDesc:
      'Press any button to highlight it live and mark it as tested during this session.',
    legendActive: 'Pressed now',
    legendTested: 'Tested',
    legendIdle: 'Untested',
    extraAxesTitle: 'Raw Axis Readouts',
    axisLabel: 'Axis',
    noExtraAxes: 'No extra axes reported.',
    activeNowTitle: 'Currently Active Buttons',
    activeNowNone: 'No buttons pressed',
    tipsTitle: 'Tips & Troubleshooting',
    tips: [
      'If your controller does not appear right away, press any button to wake the browser Gamepad API.',
      'Lower the deadzone slider to 0% and release both sticks to check for center drift on X/Y.',
      'Squeeze each trigger slowly to verify smooth linear travel from 0.000 to 1.000 without jumps.',
      'Non-standard controllers may report different button indices; compare against the raw axis and button grid.',
      'All readings and tested-button marks live in page memory only and reset on refresh (no localStorage).',
    ],
    buttonNames: {
      'face-bottom': 'Face Bottom',
      'face-right': 'Face Right',
      'face-left': 'Face Left',
      'face-top': 'Face Top',
      'left-bumper': 'Left Bumper',
      'right-bumper': 'Right Bumper',
      'left-trigger': 'Left Trigger',
      'right-trigger': 'Right Trigger',
      select: 'Select / View',
      start: 'Start / Menu',
      'left-stick-press': 'Left Stick Click',
      'right-stick-press': 'Right Stick Click',
      'dpad-up': 'D-Pad Up',
      'dpad-down': 'D-Pad Down',
      'dpad-left': 'D-Pad Left',
      'dpad-right': 'D-Pad Right',
      home: 'Home / Guide',
    },
    customButtonName: (index) => `Button B${index}`,
  },
  'ja-JP': {
    privacyNote:
      'ブラウザの Gamepad API を使用してローカルで入力状態をリアルタイム取得します。外部送信・外部素材・永続保存（localStorage / IndexedDB 書き込み）は一切ありません。',
    unsupportedTitle: 'Gamepad API 非対応ブラウザ',
    unsupportedDesc:
      'ゲームパッドテストを行うには、最新の Chrome、Edge、Firefox、または Safari をご利用ください。',
    waitingTitle: 'ゲームパッドが検出されていません',
    waitingDesc:
      'USB または Bluetooth でコントローラーを接続し、いずれかのボタンを押すかスティックを動かしてください。',
    waitingHint:
      'ヒント：プライバシー保護のため、接続後にボタンを1回押すまでブラウザが認識しない場合があります。',
    connectedLabel: '接続済み',
    slotLabel: 'スロット',
    deviceInfoTitle: 'デバイス情報',
    deviceIdLabel: 'デバイス ID',
    unnamedDevice: '名称未設定コントローラー',
    mappingLabel: 'マッピング',
    mappingStandard: '標準マッピング (standard)',
    mappingOther: '非標準 / カスタムマッピング',
    buttonsCountLabel: 'ボタン数',
    axesCountLabel: '軸数',
    activeButtonsLabel: '押下中',
    vibrationLabel: '振動機能',
    vibrationSupported: '対応',
    vibrationUnsupported: '未検出',
    testVibrationBtn: '振動テスト',
    vibrationBusy: '振動中…',
    vibrationError: 'このブラウザまたはデバイスでは振動を実行できませんでした。',
    controlsTitle: 'デッドゾーンとセッション記録',
    deadzoneLabel: 'スティック・デッドゾーン（円形）',
    deadzoneHint:
      '0% にするとドリフトの確認がしやすくなります。値を上げると中央の微細なブレを除外します。',
    resetSessionBtn: '記録をリセット',
    testedCountLabel: '確認済みボタン',
    peakDeflectionLabel: '最大傾き (L / R)',
    sticksTitle: 'デュアルアナログスティック',
    leftStickLabel: '左スティック（軸 0 / 1）',
    rightStickLabel: '右スティック（軸 2 / 3）',
    axisX: 'X 軸',
    axisY: 'Y 軸',
    magnitudeLabel: '傾き量',
    angleLabel: '極座標角度',
    rawLabel: '生値',
    inDeadzone: '不感帯内',
    activeStick: '入力中',
    triggersTitle: 'アナログトリガー',
    leftTriggerLabel: '左トリガー (LT / B6)',
    rightTriggerLabel: '右トリガー (RT / B7)',
    triggerValueLabel: '入力値',
    pressedBadge: '押下',
    releasedBadge: '待機',
    buttonsTitle: 'ボタン状態グリッド',
    buttonsDesc:
      'ボタンを押すとリアルタイムに強調表示され、確認済みとしてマークされます。',
    legendActive: '押下中',
    legendTested: '確認済み',
    legendIdle: '未確認',
    extraAxesTitle: '生軸値一覧',
    axisLabel: '軸',
    noExtraAxes: '追加の軸データはありません。',
    activeNowTitle: '現在押されているボタン',
    activeNowNone: '押されているボタンはありません',
    tipsTitle: '使い方・確認のコツ',
    tips: [
      '接続後に表示されない場合は、コントローラーの任意のボタンを押してブラウザに認識させてください。',
      'デッドゾーンを 0% にしてスティックを離し、X/Y の数値が 0 付近で安定するか確認できます。',
      'トリガーをゆっくり引き、0.000〜1.000 まで滑らかに変化するかチェックできます。',
      '非標準マッピングのコントローラーはボタン番号が異なる場合があるため、グリッドと軸一覧を併用してください。',
      '確認済みマークや最大値などの状態はメモリ内のみに保持され、更新すると消去されます（localStorage 不使用）。',
    ],
    buttonNames: {
      'face-bottom': '下フェイスボタン',
      'face-right': '右フェイスボタン',
      'face-left': '左フェイスボタン',
      'face-top': '上フェイスボタン',
      'left-bumper': '左ショルダー',
      'right-bumper': '右ショルダー',
      'left-trigger': '左トリガー',
      'right-trigger': '右トリガー',
      select: 'セレクト / ビュー',
      start: 'スタート / メニュー',
      'left-stick-press': '左スティック押下',
      'right-stick-press': '右スティック押下',
      'dpad-up': '十字キー 上',
      'dpad-down': '十字キー 下',
      'dpad-left': '十字キー 左',
      'dpad-right': '十字キー 右',
      home: 'ホーム / ガイド',
    },
    customButtonName: (index) => `ボタン B${index}`,
  },
}

interface StickVisualizerProps {
  title: string
  stick: NormalizedStick
  deadzone: number
  peak: number
  text: LocaleText
}

function StickVisualizer({ title, stick, deadzone, peak, text }: StickVisualizerProps) {
  const size = 200
  const center = size / 2
  const radius = 80
  const dzRadius = Math.max(0, Math.min(radius, deadzone * radius))
  const dotX = center + stick.x * radius
  const dotY = center + stick.y * radius
  const rawDotX = center + stick.rawX * radius
  const rawDotY = center + stick.rawY * radius

  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</span>
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
            stick.inDeadzone
              ? 'bg-gray-200/80 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
              : 'bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300'
          }`}
        >
          {stick.inDeadzone ? text.inDeadzone : text.activeStick}
        </span>
      </div>

      <div className="flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-48 h-48 select-none"
          role="img"
          aria-label={`${title} ${formatAxisValue(stick.x, 2)}, ${formatAxisValue(stick.y, 2)}`}
        >
          {/* Outer boundary */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            className="fill-white dark:fill-gray-900 stroke-gray-300 dark:stroke-gray-700"
            strokeWidth={2}
          />
          {/* Half guide circle */}
          <circle
            cx={center}
            cy={center}
            r={radius * 0.5}
            className="fill-none stroke-gray-200 dark:stroke-gray-800"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          {/* Deadzone circle */}
          {dzRadius > 0.5 && (
            <circle
              cx={center}
              cy={center}
              r={dzRadius}
              className="fill-amber-400/10 stroke-amber-500/60 dark:stroke-amber-400/50"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
          )}
          {/* Crosshair */}
          <line
            x1={center - radius}
            y1={center}
            x2={center + radius}
            y2={center}
            className="stroke-gray-200 dark:stroke-gray-800"
            strokeWidth={1}
          />
          <line
            x1={center}
            y1={center - radius}
            x2={center}
            y2={center + radius}
            className="stroke-gray-200 dark:stroke-gray-800"
            strokeWidth={1}
          />
          {/* Vector line from center */}
          <line
            x1={center}
            y1={center}
            x2={dotX}
            y2={dotY}
            className="stroke-brand-500"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* Raw ghost dot when different from filtered dot */}
          {(Math.abs(rawDotX - dotX) > 1.5 || Math.abs(rawDotY - dotY) > 1.5) && (
            <circle
              cx={rawDotX}
              cy={rawDotY}
              r={4}
              className="fill-amber-500/60 stroke-amber-600/80"
              strokeWidth={1}
            />
          )}
          {/* Active stick dot */}
          <circle
            cx={dotX}
            cy={dotY}
            r={8}
            className={
              stick.inDeadzone
                ? 'fill-gray-400 dark:fill-gray-500 stroke-white dark:stroke-gray-900'
                : 'fill-brand-600 dark:fill-brand-400 stroke-white dark:stroke-gray-900'
            }
            strokeWidth={2}
          />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
        <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-2.5 py-1.5 flex justify-between">
          <span className="text-gray-500 dark:text-gray-400 font-sans">{text.axisX}</span>
          <span className="text-gray-900 dark:text-gray-100">{formatAxisValue(stick.x)}</span>
        </div>
        <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-2.5 py-1.5 flex justify-between">
          <span className="text-gray-500 dark:text-gray-400 font-sans">{text.axisY}</span>
          <span className="text-gray-900 dark:text-gray-100">{formatAxisValue(stick.y)}</span>
        </div>
        <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-2.5 py-1.5 flex justify-between">
          <span className="text-gray-500 dark:text-gray-400 font-sans">{text.magnitudeLabel}</span>
          <span className="text-gray-900 dark:text-gray-100">{formatPercent(stick.magnitude)}</span>
        </div>
        <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 px-2.5 py-1.5 flex justify-between">
          <span className="text-gray-500 dark:text-gray-400 font-sans">{text.angleLabel}</span>
          <span className="text-gray-900 dark:text-gray-100">{formatAngleDeg(stick.angleDeg)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 font-mono">
        <span>
          {text.rawLabel}: ({formatAxisValue(stick.rawX, 2)}, {formatAxisValue(stick.rawY, 2)})
        </span>
        <span>MAX: {formatPercent(peak)}</span>
      </div>
    </div>
  )
}

export default function GamepadTest() {
  const { language } = useI18n()
  const text = LOCALES[language] ?? LOCALES['zh-CN']

  const supported = useMemo(() => isGamepadApiSupported(), [])
  const [gamepads, setGamepads] = useState<NormalizedGamepadState[]>([])
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
  const [deadzone, setDeadzone] = useState<number>(DEFAULT_DEADZONE)
  const [sessionStats, setSessionStats] = useState<Record<number, SessionStats>>({})
  const [vibrating, setVibrating] = useState(false)
  const [vibrationError, setVibrationError] = useState<string | null>(null)

  const deadzoneRef = useRef(deadzone)
  deadzoneRef.current = deadzone

  const testedSetsRef = useRef<Map<number, Set<number>>>(new Map())
  const peakRef = useRef<Map<number, { left: number; right: number }>>(new Map())
  const vibrationTimerRef = useRef<number | null>(null)

  const pollOnce = useCallback(() => {
    if (!supported) return
    const list = getConnectedGamepads(undefined, { deadzone: deadzoneRef.current })
    setGamepads(list)

    if (list.length > 0) {
      let statsChanged = false
      for (const pad of list) {
        let tested = testedSetsRef.current.get(pad.index)
        if (!tested) {
          tested = new Set<number>()
          testedSetsRef.current.set(pad.index, tested)
        }
        const prevSize = tested.size
        for (const btn of pad.buttons) {
          if (btn.pressed || btn.value > 0.05) {
            tested.add(btn.index)
          }
        }
        if (tested.size !== prevSize) statsChanged = true

        let peak = peakRef.current.get(pad.index)
        if (!peak) {
          peak = { left: 0, right: 0 }
          peakRef.current.set(pad.index, peak)
        }
        if (pad.leftStick.rawMagnitude > peak.left + 0.001) {
          peak.left = pad.leftStick.rawMagnitude
          statsChanged = true
        }
        if (pad.rightStick.rawMagnitude > peak.right + 0.001) {
          peak.right = pad.rightStick.rawMagnitude
          statsChanged = true
        }
      }

      if (statsChanged) {
        const snapshot: Record<number, SessionStats> = {}
        for (const pad of list) {
          const tested = testedSetsRef.current.get(pad.index)
          const peak = peakRef.current.get(pad.index)
          snapshot[pad.index] = {
            testedButtons: tested ? Array.from(tested).sort((a, b) => a - b) : [],
            peakLeft: peak ? peak.left : 0,
            peakRight: peak ? peak.right : 0,
          }
        }
        setSessionStats(snapshot)
      }
    }
  }, [supported])

  useEffect(() => {
    if (!supported) return

    let rafId: number | null = null
    let disposed = false

    const tick = () => {
      if (disposed) return
      pollOnce()
      rafId = window.requestAnimationFrame(tick)
    }

    const handleConnect = (event: GamepadEvent) => {
      if (event.gamepad && typeof event.gamepad.index === 'number') {
        setSelectedSlot((prev) => (prev === null ? event.gamepad.index : prev))
      }
      pollOnce()
    }

    const handleDisconnect = () => {
      setVibrationError(null)
      pollOnce()
    }

    window.addEventListener('gamepadconnected', handleConnect)
    window.addEventListener('gamepaddisconnected', handleDisconnect)
    rafId = window.requestAnimationFrame(tick)

    return () => {
      disposed = true
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      if (vibrationTimerRef.current !== null) {
        window.clearTimeout(vibrationTimerRef.current)
        vibrationTimerRef.current = null
      }
      window.removeEventListener('gamepadconnected', handleConnect)
      window.removeEventListener('gamepaddisconnected', handleDisconnect)
    }
  }, [supported, pollOnce])

  useEffect(() => {
    if (gamepads.length === 0) {
      if (selectedSlot !== null) setSelectedSlot(null)
      return
    }
    if (selectedSlot === null || !gamepads.some((g) => g.index === selectedSlot)) {
      setSelectedSlot(gamepads[0].index)
    }
  }, [gamepads, selectedSlot])

  const activeGamepad = useMemo(() => {
    if (gamepads.length === 0) return null
    return gamepads.find((g) => g.index === selectedSlot) ?? gamepads[0]
  }, [gamepads, selectedSlot])

  const activeStats: SessionStats = useMemo(() => {
    if (!activeGamepad) return { testedButtons: [], peakLeft: 0, peakRight: 0 }
    return (
      sessionStats[activeGamepad.index] ?? {
        testedButtons: [],
        peakLeft: 0,
        peakRight: 0,
      }
    )
  }, [activeGamepad, sessionStats])

  const testedSet = useMemo(() => new Set(activeStats.testedButtons), [activeStats.testedButtons])

  const handleResetSession = useCallback(() => {
    if (!activeGamepad) return
    testedSetsRef.current.set(activeGamepad.index, new Set())
    peakRef.current.set(activeGamepad.index, { left: 0, right: 0 })
    setSessionStats((prev) => ({
      ...prev,
      [activeGamepad.index]: { testedButtons: [], peakLeft: 0, peakRight: 0 },
    }))
  }, [activeGamepad])

  const handleTestVibration = useCallback(async () => {
    if (!activeGamepad || vibrating || !supported) return
    setVibrationError(null)
    try {
      const rawPads = navigator.getGamepads?.()
      const rawPad = rawPads?.[activeGamepad.index] as
        | (Gamepad & {
            vibrationActuator?: {
              playEffect?: (
                type: string,
                params: { duration: number; strongMagnitude: number; weakMagnitude: number }
              ) => Promise<unknown>
            }
            hapticActuators?: ArrayLike<{ pulse?: (value: number, duration: number) => Promise<unknown> }>
          })
        | null
        | undefined

      if (!rawPad) return
      setVibrating(true)
      if (rawPad.vibrationActuator?.playEffect) {
        await rawPad.vibrationActuator.playEffect('dual-rumble', {
          duration: 280,
          strongMagnitude: 0.65,
          weakMagnitude: 0.35,
        })
      } else if (rawPad.hapticActuators?.[0]?.pulse) {
        await rawPad.hapticActuators[0].pulse(0.6, 280)
      }
    } catch {
      setVibrationError(text.vibrationError)
    } finally {
      vibrationTimerRef.current = window.setTimeout(() => {
        setVibrating(false)
        vibrationTimerRef.current = null
      }, 300)
    }
  }, [activeGamepad, vibrating, supported, text.vibrationError])

  const getButtonLabel = useCallback(
    (index: number) => {
      const info = getButtonInfo(index)
      if (!info) {
        return { code: `B${index}`, name: text.customButtonName(index) }
      }
      return { code: info.code, name: text.buttonNames[info.key] }
    },
    [text]
  )

  const activeButtons = useMemo(
    () => (activeGamepad ? activeGamepad.buttons.filter((b) => b.pressed) : []),
    [activeGamepad]
  )

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy / zero persistence notice */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-sm text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p>{text.privacyNote}</p>
        </div>

        {/* Unsupported browser notice */}
        {!supported && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex flex-col gap-1">
              <h2 className="font-semibold">{text.unsupportedTitle}</h2>
              <p className="text-sm opacity-90">{text.unsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Waiting state */}
        {supported && !activeGamepad && (
          <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-10 text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Gamepad2 className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {text.waitingTitle}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 max-w-xl">{text.waitingDesc}</p>
            <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs text-gray-600 dark:text-gray-300">
              <Radio className="w-3.5 h-3.5 animate-pulse text-brand-500" />
              <span>{text.waitingHint}</span>
            </div>
          </div>
        )}

        {/* Connected gamepad dashboard */}
        {supported && activeGamepad && (
          <>
            {/* Slot switcher & device header */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <Gamepad2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {activeGamepad.id || text.unnamedDevice}
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" />
                        {text.connectedLabel}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {text.slotLabel} #{activeGamepad.index} ·{' '}
                      {activeGamepad.mapping === 'standard'
                        ? text.mappingStandard
                        : `${text.mappingOther} (${activeGamepad.mapping})`}
                    </p>
                  </div>
                </div>

                {activeGamepad.hasVibration && (
                  <button
                    type="button"
                    onClick={handleTestVibration}
                    disabled={vibrating}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-60 transition-colors"
                  >
                    <Vibrate className="w-4 h-4" />
                    <span>{vibrating ? text.vibrationBusy : text.testVibrationBtn}</span>
                  </button>
                )}
              </div>

              {vibrationError && (
                <p className="text-xs text-amber-600 dark:text-amber-400">{vibrationError}</p>
              )}

              {gamepads.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {gamepads.map((pad) => {
                    const selected = pad.index === activeGamepad.index
                    return (
                      <button
                        key={pad.index}
                        type="button"
                        onClick={() => setSelectedSlot(pad.index)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          selected
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {text.slotLabel} #{pad.index}
                      </button>
                    )
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {text.buttonsCountLabel}
                  </div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {activeGamepad.buttons.length}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {text.axesCountLabel}
                  </div>
                  <div className="mt-1 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {activeGamepad.axes.length}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {text.activeButtonsLabel}
                  </div>
                  <div className="mt-1 font-mono font-semibold text-brand-600 dark:text-brand-400">
                    {activeGamepad.pressedCount}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {text.vibrationLabel}
                  </div>
                  <div className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                    {activeGamepad.hasVibration
                      ? text.vibrationSupported
                      : text.vibrationUnsupported}
                  </div>
                </div>
              </div>
            </div>

            {/* Deadzone & session summary */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {text.controlsTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{text.resetSessionBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="gamepad-deadzone"
                      className="font-medium text-gray-700 dark:text-gray-300"
                    >
                      {text.deadzoneLabel}
                    </label>
                    <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                      {Math.round(deadzone * 100)}%
                    </span>
                  </div>
                  <input
                    id="gamepad-deadzone"
                    type="range"
                    min={MIN_DEADZONE}
                    max={MAX_DEADZONE}
                    step={0.01}
                    value={deadzone}
                    onChange={(e) => setDeadzone(clampDeadzone(Number(e.target.value)))}
                    className="w-full accent-brand-600"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {DEADZONE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDeadzone(preset)}
                        className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                          Math.abs(deadzone - preset) < 0.005
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {Math.round(preset * 100)}%
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{text.deadzoneHint}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 self-start">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {text.testedCountLabel}
                    </div>
                    <div className="mt-1 text-lg font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {activeStats.testedButtons.length} / {activeGamepad.buttons.length}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {text.peakDeflectionLabel}
                    </div>
                    <div className="mt-1 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatPercent(activeStats.peakLeft)} / {formatPercent(activeStats.peakRight)}
                    </div>
                  </div>
                  <div className="col-span-2 rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      {text.activeNowTitle}
                    </div>
                    {activeButtons.length === 0 ? (
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {text.activeNowNone}
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {activeButtons.map((btn) => {
                          const label = getButtonLabel(btn.index)
                          return (
                            <span
                              key={btn.index}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-600 text-white text-xs font-mono"
                            >
                              {label.code}
                              <span className="opacity-80">{btn.value.toFixed(2)}</span>
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Dual sticks & triggers */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {text.sticksTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <StickVisualizer
                    title={text.leftStickLabel}
                    stick={activeGamepad.leftStick}
                    deadzone={deadzone}
                    peak={activeStats.peakLeft}
                    text={text}
                  />
                  <StickVisualizer
                    title={text.rightStickLabel}
                    stick={activeGamepad.rightStick}
                    deadzone={deadzone}
                    peak={activeStats.peakRight}
                    text={text}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {text.triggersTitle}
                </h3>
                {[
                  { label: text.leftTriggerLabel, trigger: activeGamepad.leftTrigger },
                  { label: text.rightTriggerLabel, trigger: activeGamepad.rightTrigger },
                ].map(({ label, trigger }) => (
                  <div
                    key={trigger.label}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          trigger.pressed
                            ? 'bg-brand-600 text-white'
                            : 'bg-gray-200/80 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {trigger.pressed ? text.pressedBadge : text.releasedBadge}
                      </span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-600 dark:bg-brand-400 transition-[width] duration-75"
                        style={{ width: `${trigger.percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-gray-600 dark:text-gray-400">
                      <span>
                        {text.triggerValueLabel}: {trigger.value.toFixed(3)}
                      </span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {trigger.percent}%
                      </span>
                    </div>
                  </div>
                ))}

                {/* Raw axes compact list */}
                <div className="mt-1 pt-3 border-t border-gray-200 dark:border-gray-800 flex flex-col gap-2">
                  <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {text.extraAxesTitle}
                  </h4>
                  <div className="flex flex-col gap-1.5">
                    {activeGamepad.axes.map((axis, idx) => {
                      const pct = Math.max(0, Math.min(100, ((axis + 1) / 2) * 100))
                      return (
                        <div key={idx} className="flex items-center gap-2 text-xs font-mono">
                          <span className="w-12 text-gray-500 dark:text-gray-400 flex-shrink-0">
                            {text.axisLabel} {idx}
                          </span>
                          <div className="relative flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-800">
                            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gray-400/60" />
                            <div
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-brand-600 dark:bg-brand-400"
                              style={{ left: `${pct}%` }}
                            />
                          </div>
                          <span className="w-14 text-right text-gray-800 dark:text-gray-200 flex-shrink-0">
                            {formatAxisValue(axis, 2)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Button matrix */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {text.buttonsTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {text.buttonsDesc}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-600" />
                    {text.legendActive}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    {text.legendTested}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
                    {text.legendIdle}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {activeGamepad.buttons.map((btn) => {
                  const label = getButtonLabel(btn.index)
                  const wasTested = testedSet.has(btn.index)
                  const cardClass = btn.pressed
                    ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                    : wasTested
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-gray-900 dark:text-gray-100'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 text-gray-700 dark:text-gray-300'

                  return (
                    <div
                      key={btn.index}
                      className={`rounded-xl border p-3 flex flex-col gap-1.5 transition-colors ${cardClass}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-mono font-bold">{label.code}</span>
                        <span
                          className={`text-[11px] font-mono ${
                            btn.pressed
                              ? 'text-white/90'
                              : 'text-gray-400 dark:text-gray-500'
                          }`}
                        >
                          #{btn.index}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          btn.pressed ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'
                        }`}
                        title={label.name}
                      >
                        {label.name}
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-75 ${
                            btn.pressed ? 'bg-white' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.round(btn.value * 100)}%` }}
                        />
                      </div>
                      <div
                        className={`text-[11px] font-mono text-right ${
                          btn.pressed ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {btn.value.toFixed(2)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}

        {/* Tips card (always visible) */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <HelpCircle className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            <span>{text.tipsTitle}</span>
          </div>
          <ul className="list-disc pl-5 flex flex-col gap-1.5 text-sm text-gray-600 dark:text-gray-400">
            {text.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
