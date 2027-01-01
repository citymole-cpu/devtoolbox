import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_CUSTOM_INPUT,
  MAX_HISTORY_ENTRIES,
  MAX_SEGMENTS,
  MAX_SEGMENT_MS,
  MAX_TOTAL_DURATION_MS,
  MIN_SEGMENT_MS,
  VIBRATION_PRESETS,
  computePatternStats,
  detectVibrationSupport,
  formatDuration,
  formatPatternString,
  formatTestReport,
  getPresetPattern,
  parsePatternInput,
  stopVibration,
  triggerVibration,
  type HistoryEntry,
  type PresetId,
  type SupportReasonCode,
  type UserAgentHint,
} from '../../lib/vibrationTest'
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Square,
  Vibrate,
  XCircle,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  supportedTitle: string
  supportedDesc: string
  desktopCaveat: string
  unsupportedTitle: string
  unsupportedReasons: Record<Exclude<SupportReasonCode, 'supported'>, string>
  deviceHints: Record<UserAgentHint, string>
  apiStatusLabel: string
  apiAvailable: string
  apiUnavailable: string
  deviceTypeLabel: string
  sessionCountLabel: string
  timesUnit: string
  presetsTitle: string
  presetsDesc: string
  presetNames: Record<PresetId, string>
  presetDescs: Record<PresetId, string>
  pulsesShort: string
  customTitle: string
  customPlaceholder: string
  customHelper: string
  quickAppendLabel: string
  clearCustomBtn: string
  validationInvalidError: string
  validationEmptyError: string
  validationRemovedNote: (count: number, tokens: string) => string
  validationClampedNote: (count: number) => string
  validationTruncatedCountNote: (max: number) => string
  validationTruncatedDurationNote: (maxMs: number) => string
  timelineTitle: string
  vibrateLegend: string
  pauseLegend: string
  statTotalDuration: string
  statVibrateTime: string
  statPauseTime: string
  statPulseCount: string
  statDutyCycle: string
  vibrateBtn: string
  vibratingBtn: string
  stopBtn: string
  repeatToggleLabel: string
  repeatToggleHint: string
  statusIdle: string
  statusPlaying: string
  statusReturnedFalse: string
  statusUnsupportedTriggered: string
  statusErrorPrefix: string
  historyTitle: string
  historyEmpty: string
  clearHistoryBtn: string
  copyReportBtn: string
  copiedBtn: string
  historyStatusLabels: Record<HistoryEntry['status'], string>
  compatTitle: string
  compatItems: string[]
  tipsTitle: string
  tipsItems: string[]
  colRun: string
  colTime: string
  colPattern: string
  colDuration: string
  colStatus: string
  repeatCycleDelayNote: string
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '仅在当前页面内存中记录测试次数与历史，不写入 localStorage，不上传任何数据。',
    supportedTitle: '当前浏览器支持 Vibration API',
    supportedDesc: '检测到 navigator.vibrate 可用。点击下方按钮即可向设备马达发送震动指令。',
    desktopCaveat:
      '注意：部分桌面浏览器也暴露了 navigator.vibrate 接口，但由于没有物理震动马达，调用后可能没有任何体感；请优先在手机浏览器上测试。',
    unsupportedTitle: '当前环境不支持 Vibration API',
    unsupportedReasons: {
      no_navigator: '未检测到浏览器 navigator 对象，无法访问震动接口。',
      ios_unsupported:
        '检测到 iOS/iPadOS 设备。Safari 及 iOS 上所有第三方浏览器受系统 WebKit 限制，均不支持网页 Vibration API（即使手机本身带震动马达）。',
      no_api:
        '当前浏览器未提供 navigator.vibrate 接口。大多数桌面端浏览器（Windows / macOS / Linux Chrome、Edge、Safari 等）出于设备特性与规范限制均不支持该接口。',
    },
    deviceHints: {
      android: 'Android 移动设备',
      ios: 'iOS / iPadOS 设备',
      desktop: '桌面端浏览器',
      unknown: '未知设备',
    },
    apiStatusLabel: 'Vibration API',
    apiAvailable: '可用',
    apiUnavailable: '不支持',
    deviceTypeLabel: '检测环境',
    sessionCountLabel: '本次测试次数',
    timesUnit: '次',
    presetsTitle: '选择震动模式',
    presetsDesc: '点击预设卡片切换震动序列，偶数位为震动时长（ms），奇数位为停顿时长（ms）。',
    presetNames: {
      short: '短震',
      long: '长震',
      double: '双震',
      heartbeat: '心跳',
      triple: '三连震',
      sos: 'SOS 节奏',
      pulse: '渐变脉冲',
      custom: '自定义序列',
    },
    presetDescs: {
      short: '单次 200ms 快速反馈',
      long: '持续 800ms 检测马达稳定性',
      double: '来电/通知式双击震动',
      heartbeat: '模拟双搏心跳节律',
      triple: '连续三次轻快短脉冲',
      sos: '短短长长短经典节奏',
      pulse: '由短到长递增测试',
      custom: '自由输入毫秒时长序列',
    },
    pulsesShort: '次脉冲',
    customTitle: '自定义时长序列（毫秒 ms）',
    customPlaceholder: '例如：200, 100, 300, 100, 200',
    customHelper: `支持逗号、中文逗号、分号或空格分隔。单段范围 ${MIN_SEGMENT_MS}–${MAX_SEGMENT_MS} ms，最多 ${MAX_SEGMENTS} 段，总时长上限 ${MAX_TOTAL_DURATION_MS} ms。`,
    quickAppendLabel: '快捷追加：',
    clearCustomBtn: '清空',
    validationEmptyError: '请输入至少一个正整数毫秒值（例如：200）。',
    validationInvalidError: '未找到有效的正数时长，请检查输入中是否包含负数、0 或非数字字符。',
    validationRemovedNote: (count, tokens) => `已过滤 ${count} 个非法值：${tokens}`,
    validationClampedNote: (count) => `已将 ${count} 个超出范围的时长钳制到 ${MIN_SEGMENT_MS}–${MAX_SEGMENT_MS} ms。`,
    validationTruncatedCountNote: (max) => `超过最大段数限制，已截取前 ${max} 段。`,
    validationTruncatedDurationNote: (maxMs) => `总时长超过上限，已截断至 ${maxMs} ms。`,
    timelineTitle: '震动节奏时间轴',
    vibrateLegend: '震动',
    pauseLegend: '停顿',
    statTotalDuration: '总时长',
    statVibrateTime: '累计震动',
    statPauseTime: '累计停顿',
    statPulseCount: '脉冲次数',
    statDutyCycle: '震动占空比',
    vibrateBtn: '开始震动测试',
    vibratingBtn: '震动中…',
    stopBtn: '停止震动',
    repeatToggleLabel: '循环重复测试',
    repeatToggleHint: '每轮结束后间隔 450 ms 自动重播，点击「停止震动」或切到后台自动停止。',
    statusIdle: '就绪：选择模式后点击「开始震动测试」。',
    statusPlaying: '正在执行震动序列并同步播放时间轴…',
    statusReturnedFalse:
      'navigator.vibrate() 返回了 false：浏览器可能拦截了本次震动（例如未先点击交互、页面处于后台、或设备限制）。',
    statusUnsupportedTriggered: '当前环境不支持 Vibration API，仅已演示时间轴预览并记录测试次数，不会产生真实震动。',
    statusErrorPrefix: '调用异常：',
    historyTitle: '本次测试记录（仅内存）',
    historyEmpty: '暂未执行测试，点击「开始震动测试」后将在此记录。',
    clearHistoryBtn: '清空记录',
    copyReportBtn: '复制报告',
    copiedBtn: '已复制',
    historyStatusLabels: {
      ok: '已触发',
      returned_false: '被拦截 (false)',
      unsupported: '不支持 API',
      error: '异常',
    },
    compatTitle: '浏览器与设备兼容性说明',
    compatItems: [
      'Android 端 Chrome、Firefox、Edge、Opera 及多数基于 Chromium 的浏览器原生支持 Vibration API。',
      'iOS / iPadOS（Safari 及所有第三方浏览器）因苹果系统 WebKit 限制不支持 Vibration API，无法通过网页控制手机震动。',
      '桌面端 Windows / macOS / Linux 浏览器通常不支持或无物理震动马达，网页仅用于展示模式预览。',
      '部分浏览器要求必须在 HTTPS 或 localhost 环境下，并由用户主动点击交互后才允许触发震动。',
    ],
    tipsTitle: '无震动排查建议',
    tipsItems: [
      '确认手机未开启「勿扰模式」「专注模式」或「省电模式」（部分系统会静音或禁用震动）。',
      '检查系统设置中的「触感反馈 / 震动强度」是否被关闭或调到最低。',
      '若仅长震无感觉或有异响，可能是手机线性/转子马达硬件老化或松动，建议结合多次短震与长震对比。',
    ],
    colRun: '#',
    colTime: '时间',
    colPattern: '模式 / 序列 (ms)',
    colDuration: '总时长',
    colStatus: '状态',
    repeatCycleDelayNote: '循环模式开启中',
  },
  'en-US': {
    privacyNote: 'Test counts and logs stay in memory only — never written to localStorage and never uploaded.',
    supportedTitle: 'Vibration API is available in this browser',
    supportedDesc: 'navigator.vibrate was detected. Click the button below to send a vibration pattern to your device motor.',
    desktopCaveat:
      'Note: Some desktop browsers expose navigator.vibrate as a no-op because they lack a physical motor. Test on a mobile device for real haptic feedback.',
    unsupportedTitle: 'Vibration API is not supported here',
    unsupportedReasons: {
      no_navigator: 'No browser navigator object was detected, so the Vibration API cannot be accessed.',
      ios_unsupported:
        'iOS/iPadOS detected. Due to WebKit platform restrictions, Safari and all third-party browsers on iOS do not support the web Vibration API.',
      no_api:
        'This browser does not expose navigator.vibrate. Most desktop browsers (Chrome, Edge, Safari on Windows/macOS/Linux) do not support web vibration.',
    },
    deviceHints: {
      android: 'Android Device',
      ios: 'iOS / iPadOS Device',
      desktop: 'Desktop Browser',
      unknown: 'Unknown Device',
    },
    apiStatusLabel: 'Vibration API',
    apiAvailable: 'Available',
    apiUnavailable: 'Unsupported',
    deviceTypeLabel: 'Environment',
    sessionCountLabel: 'Session Tests',
    timesUnit: '',
    presetsTitle: 'Choose a Vibration Pattern',
    presetsDesc: 'Even positions are vibrate durations (ms); odd positions are pause durations (ms).',
    presetNames: {
      short: 'Short',
      long: 'Long',
      double: 'Double',
      heartbeat: 'Heartbeat',
      triple: 'Triple',
      sos: 'SOS Rhythm',
      pulse: 'Gradual Pulse',
      custom: 'Custom Pattern',
    },
    presetDescs: {
      short: 'Single 200 ms quick pulse',
      long: 'Sustained 800 ms motor check',
      double: 'Notification-style double buzz',
      heartbeat: 'Double-beat rhythmic pattern',
      triple: 'Three crisp short pulses',
      sos: 'Short-short-long classic rhythm',
      pulse: 'Escalating pulse duration test',
      custom: 'Enter any ms duration sequence',
    },
    pulsesShort: 'pulses',
    customTitle: 'Custom Duration Sequence (ms)',
    customPlaceholder: 'e.g. 200, 100, 300, 100, 200',
    customHelper: `Separate values with commas, semicolons, or spaces. Segment range: ${MIN_SEGMENT_MS}–${MAX_SEGMENT_MS} ms, max ${MAX_SEGMENTS} segments, max total ${MAX_TOTAL_DURATION_MS} ms.`,
    quickAppendLabel: 'Quick append:',
    clearCustomBtn: 'Clear',
    validationEmptyError: 'Enter at least one positive millisecond value (e.g. 200).',
    validationInvalidError: 'No valid positive durations found. Check for negatives, zero, or non-numeric tokens.',
    validationRemovedNote: (count, tokens) => `Filtered ${count} invalid value(s): ${tokens}`,
    validationClampedNote: (count) => `Clamped ${count} segment(s) to ${MIN_SEGMENT_MS}–${MAX_SEGMENT_MS} ms.`,
    validationTruncatedCountNote: (max) => `Exceeded segment limit; truncated to first ${max} segments.`,
    validationTruncatedDurationNote: (maxMs) => `Exceeded total duration limit; capped at ${maxMs} ms.`,
    timelineTitle: 'Pattern Timeline',
    vibrateLegend: 'Vibrate',
    pauseLegend: 'Pause',
    statTotalDuration: 'Total Duration',
    statVibrateTime: 'Vibrate Time',
    statPauseTime: 'Pause Time',
    statPulseCount: 'Pulses',
    statDutyCycle: 'Duty Cycle',
    vibrateBtn: 'Test Vibration',
    vibratingBtn: 'Vibrating…',
    stopBtn: 'Stop',
    repeatToggleLabel: 'Loop Continuously',
    repeatToggleHint: 'Repeats every 450 ms after finishing until you click Stop or switch tabs.',
    statusIdle: 'Ready: choose a pattern and click "Test Vibration".',
    statusPlaying: 'Playing vibration pattern and syncing timeline…',
    statusReturnedFalse:
      'navigator.vibrate() returned false. The browser may have blocked it (requires user gesture, active tab, or device permission).',
    statusUnsupportedTriggered: 'Vibration API is unsupported here. The timeline preview ran and the session counter incremented without physical vibration.',
    statusErrorPrefix: 'API error: ',
    historyTitle: 'Session Test Log (In-Memory)',
    historyEmpty: 'No tests run yet. Click "Test Vibration" to log runs here.',
    clearHistoryBtn: 'Clear Log',
    copyReportBtn: 'Copy Report',
    copiedBtn: 'Copied',
    historyStatusLabels: {
      ok: 'Triggered',
      returned_false: 'Blocked (false)',
      unsupported: 'Unsupported',
      error: 'Error',
    },
    compatTitle: 'Browser & Device Compatibility',
    compatItems: [
      'Android Chrome, Firefox, Edge, Opera, and most Chromium-based browsers natively support the Vibration API.',
      'iOS / iPadOS (Safari and all third-party browsers) do not support the web Vibration API due to WebKit limitations.',
      'Desktop browsers on Windows, macOS, and Linux generally lack support or a physical vibration motor.',
      'Browsers typically require HTTPS or localhost plus a direct user tap/click gesture before vibrating.',
    ],
    tipsTitle: 'Troubleshooting No Vibration',
    tipsItems: [
      'Make sure Do Not Disturb, Focus mode, or Battery Saver is turned off (many devices suppress vibration).',
      'Check system settings for Haptics / Vibration intensity to confirm it is enabled.',
      'Compare short vs. long patterns if the motor feels weak, inconsistent, or makes unusual rattling noises.',
    ],
    colRun: '#',
    colTime: 'Time',
    colPattern: 'Pattern / Sequence (ms)',
    colDuration: 'Duration',
    colStatus: 'Status',
    repeatCycleDelayNote: 'Loop enabled',
  },
  'ja-JP': {
    privacyNote: 'テスト回数と履歴はこのページのメモリ内のみに保持され、localStorage への保存や外部送信は一切行いません。',
    supportedTitle: 'このブラウザは Vibration API に対応しています',
    supportedDesc: 'navigator.vibrate を検出しました。下のボタンを押すと端末のバイブレーションモーターへパターンを送信します。',
    desktopCaveat:
      '注意：一部のデスクトップブラウザでは API が存在しても物理モーターがないため振動しません。実機確認はスマートフォンブラウザをお使いください。',
    unsupportedTitle: 'この環境は Vibration API 非対応です',
    unsupportedReasons: {
      no_navigator: 'ブラウザの navigator オブジェクトが検出できないため利用できません。',
      ios_unsupported:
        'iOS / iPadOS 端末を検出しました。WebKit の制限により、Safari を含む iOS 上のすべてのブラウザは Web Vibration API に非対応です。',
      no_api:
        'このブラウザには navigator.vibrate がありません。ほとんどのデスクトップブラウザ（Windows / macOS / Linux）は非対応です。',
    },
    deviceHints: {
      android: 'Android 端末',
      ios: 'iOS / iPadOS 端末',
      desktop: 'デスクトップブラウザ',
      unknown: '不明な環境',
    },
    apiStatusLabel: 'Vibration API',
    apiAvailable: '対応',
    apiUnavailable: '非対応',
    deviceTypeLabel: '判定環境',
    sessionCountLabel: '今回のテスト回数',
    timesUnit: '回',
    presetsTitle: '振動パターンを選択',
    presetsDesc: '偶数番目が振動時間（ms）、奇数番目が休止時間（ms）です。',
    presetNames: {
      short: '短振動',
      long: '長振動',
      double: '2回振動',
      heartbeat: '鼓動リズム',
      triple: '3連パルス',
      sos: 'SOS リズム',
      pulse: '段階パルス',
      custom: 'カスタム',
    },
    presetDescs: {
      short: '200ms の単発パルス確認',
      long: '800ms 連続でモーター安定確認',
      double: '通知風の2連続バイブ',
      heartbeat: '心拍に近い2拍リズム',
      triple: '軽快な3回連続ショート振動',
      sos: '短・長を組み合わせた定番リズム',
      pulse: '短から長へ段階的に増加',
      custom: 'ミリ秒シーケンスを自由入力',
    },
    pulsesShort: 'パルス',
    customTitle: 'カスタム時間シーケンス（ms）',
    customPlaceholder: '例：200, 100, 300, 100, 200',
    customHelper: `カンマ・全角カンマ・セミコロン・空白区切り対応。1区間 ${MIN_SEGMENT_MS}〜${MAX_SEGMENT_MS} ms、最大 ${MAX_SEGMENTS} 区間、合計上限 ${MAX_TOTAL_DURATION_MS} ms。`,
    quickAppendLabel: 'クイック追加：',
    clearCustomBtn: 'クリア',
    validationEmptyError: '正のミリ秒値を1つ以上入力してください（例：200）。',
    validationInvalidError: '有効な正の数値がありません。負の数・0・数値以外の文字を確認してください。',
    validationRemovedNote: (count, tokens) => `不正な値 ${count} 件を除外しました：${tokens}`,
    validationClampedNote: (count) => `範囲外の値 ${count} 件を ${MIN_SEGMENT_MS}〜${MAX_SEGMENT_MS} ms に補正しました。`,
    validationTruncatedCountNote: (max) => `区間数上限を超えたため先頭 ${max} 区間に切り詰めました。`,
    validationTruncatedDurationNote: (maxMs) => `合計時間上限を超えたため ${maxMs} ms に制限しました。`,
    timelineTitle: '振動タイムライン',
    vibrateLegend: '振動',
    pauseLegend: '休止',
    statTotalDuration: '合計時間',
    statVibrateTime: '振動合計',
    statPauseTime: '休止合計',
    statPulseCount: 'パルス数',
    statDutyCycle: '稼働率',
    vibrateBtn: '振動テスト開始',
    vibratingBtn: '振動中…',
    stopBtn: '停止',
    repeatToggleLabel: 'ループ繰り返し',
    repeatToggleHint: '終了後 450 ms 間隔で自動再生します。「停止」ボタンまたはタブ切替で停止します。',
    statusIdle: '準備完了：パターンを選んで「振動テスト開始」を押してください。',
    statusPlaying: '振動パターンを実行しタイムラインを同期再生中…',
    statusReturnedFalse:
      'navigator.vibrate() が false を返しました。ユーザー操作不足・バックグラウンド・端末制限などでブロックされた可能性があります。',
    statusUnsupportedTriggered: 'この環境は API 非対応のため、タイムラインのプレビュー再生と回数記録のみを行いました。',
    statusErrorPrefix: '呼び出しエラー：',
    historyTitle: '今回のテスト履歴（メモリ内のみ）',
    historyEmpty: 'まだテスト履歴はありません。「振動テスト開始」を押すと記録されます。',
    clearHistoryBtn: '履歴クリア',
    copyReportBtn: 'レポートコピー',
    copiedBtn: 'コピー済み',
    historyStatusLabels: {
      ok: '実行済み',
      returned_false: 'ブロック (false)',
      unsupported: 'API 非対応',
      error: 'エラー',
    },
    compatTitle: 'ブラウザ・端末の互換性',
    compatItems: [
      'Android 版 Chrome / Firefox / Edge / Opera など多くの Chromium 系ブラウザが Vibration API に対応しています。',
      'iOS / iPadOS（Safari および全サードパーティ製ブラウザ）は WebKit 制限により非対応です。',
      'Windows / macOS / Linux のデスクトップブラウザは通常非対応または振動モーター非搭載です。',
      '多くのブラウザで HTTPS または localhost 環境かつユーザー操作後の呼び出しが必要です。',
    ],
    tipsTitle: '振動しない場合のチェック項目',
    tipsItems: [
      'おやすみモード・集中モード・省電力モードがオンになっていないか確認してください。',
      '端末設定の「触覚フィードバック／バイブ強度」が有効か確認してください。',
      '短振動と長振動を試し、弱さや異音がある場合はモーターの劣化・緩みも考えられます。',
    ],
    colRun: '#',
    colTime: '時刻',
    colPattern: 'パターン / シーケンス (ms)',
    colDuration: '合計',
    colStatus: '状態',
    repeatCycleDelayNote: 'ループ有効',
  },
}

const REPEAT_GAP_MS = 450

function formatNowTime(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export default function VibrationTest() {
  const { language } = useI18n()
  const text = LOCALE_TEXT[language] ?? LOCALE_TEXT['zh-CN']

  const support = useMemo(() => detectVibrationSupport(), [])

  const [selectedPreset, setSelectedPreset] = useState<PresetId>('double')
  const [customInput, setCustomInput] = useState<string>(DEFAULT_CUSTOM_INPUT)
  const [loopEnabled, setLoopEnabled] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progressMs, setProgressMs] = useState(0)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [statusTone, setStatusTone] = useState<'idle' | 'playing' | 'warning' | 'error'>('idle')
  const [sessionCount, setSessionCount] = useState(0)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [copied, setCopied] = useState(false)

  const runCounterRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const loopTimerRef = useRef<number | null>(null)
  const playingRef = useRef(false)
  const loopEnabledRef = useRef(false)
  const copyTimerRef = useRef<number | null>(null)

  loopEnabledRef.current = loopEnabled

  const customValidation = useMemo(() => parsePatternInput(customInput), [customInput])

  const activePattern = useMemo(() => {
    if (selectedPreset === 'custom') {
      return customValidation.valid ? customValidation.pattern : []
    }
    return getPresetPattern(selectedPreset)
  }, [selectedPreset, customValidation])

  const activeStats = useMemo(() => computePatternStats(activePattern), [activePattern])

  const clearTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current)
      loopTimerRef.current = null
    }
  }, [])

  const handleStop = useCallback(
    (silent = false) => {
      playingRef.current = false
      clearTimers()
      stopVibration()
      setIsPlaying(false)
      setProgressMs(0)
      if (!silent) {
        setStatusTone('idle')
        setStatusMessage(null)
      }
    },
    [clearTimers],
  )

  const appendHistory = useCallback(
    (presetId: PresetId, pattern: number[], totalDurationMs: number, pulseCount: number, status: HistoryEntry['status']) => {
      runCounterRef.current += 1
      const entryId = runCounterRef.current
      setSessionCount(entryId)
      setHistory((prev) => [
        {
          id: entryId,
          presetId,
          pattern: [...pattern],
          totalDurationMs,
          pulseCount,
          timestamp: formatNowTime(),
          status,
        },
        ...prev,
      ].slice(0, MAX_HISTORY_ENTRIES))
    },
    [],
  )

  const runPlaybackCycle = useCallback(
    (presetId: PresetId, pattern: number[]) => {
      const stats = computePatternStats(pattern)
      if (stats.totalDurationMs <= 0) return

      clearTimers()
      const res = triggerVibration(pattern)
      let historyStatus: HistoryEntry['status'] = 'ok'

      if (!res.supported) {
        historyStatus = 'unsupported'
        setStatusTone('warning')
        setStatusMessage(text.statusUnsupportedTriggered)
      } else if (res.returnedFalse) {
        historyStatus = 'returned_false'
        setStatusTone('warning')
        setStatusMessage(text.statusReturnedFalse)
      } else if (res.error) {
        historyStatus = 'error'
        setStatusTone('error')
        setStatusMessage(`${text.statusErrorPrefix}${res.error}`)
      } else {
        setStatusTone('playing')
        setStatusMessage(text.statusPlaying)
      }

      appendHistory(presetId, pattern, stats.totalDurationMs, stats.pulseCount, historyStatus)

      playingRef.current = true
      setIsPlaying(true)
      setProgressMs(0)

      const startTime = performance.now()
      const total = stats.totalDurationMs

      const step = (now: number) => {
        if (!playingRef.current) return
        const elapsed = now - startTime
        if (elapsed >= total) {
          setProgressMs(total)
          if (loopEnabledRef.current && res.supported && res.ok) {
            loopTimerRef.current = window.setTimeout(() => {
              if (playingRef.current && loopEnabledRef.current) {
                runPlaybackCycle(presetId, pattern)
              }
            }, REPEAT_GAP_MS)
          } else {
            playingRef.current = false
            setIsPlaying(false)
            setProgressMs(0)
            if (historyStatus === 'ok') {
              setStatusTone('idle')
              setStatusMessage(null)
            }
          }
          return
        }
        setProgressMs(elapsed)
        rafRef.current = requestAnimationFrame(step)
      }

      rafRef.current = requestAnimationFrame(step)
    },
    [appendHistory, clearTimers, text.statusErrorPrefix, text.statusPlaying, text.statusReturnedFalse, text.statusUnsupportedTriggered],
  )

  const handleStart = useCallback(() => {
    if (activePattern.length === 0) return
    runPlaybackCycle(selectedPreset, activePattern)
  }, [activePattern, runPlaybackCycle, selectedPreset])

  const handleSelectPreset = useCallback(
    (id: PresetId) => {
      if (isPlaying) handleStop(true)
      setSelectedPreset(id)
      setStatusTone('idle')
      setStatusMessage(null)
    },
    [handleStop, isPlaying],
  )

  const handleAppendCustom = useCallback((ms: number) => {
    setSelectedPreset('custom')
    setCustomInput((prev) => {
      const trimmed = prev.trim()
      return trimmed ? `${trimmed}, ${ms}` : String(ms)
    })
  }, [])

  const handleClearHistory = useCallback(() => {
    setHistory([])
  }, [])

  const handleCopyReport = useCallback(async () => {
    const report = formatTestReport(support, sessionCount, activePattern, history)
    try {
      await navigator.clipboard.writeText(report)
      setCopied(true)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback ignored cleanly when clipboard API is blocked.
    }
  }, [activePattern, history, sessionCount, support])

  // Stop vibration cleanly on unmount or when tab becomes hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && playingRef.current) {
        handleStop(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      playingRef.current = false
      clearTimers()
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      stopVibration()
    }
  }, [clearTimers, handleStop])

  const activeSegmentIndex = useMemo(() => {
    if (!isPlaying) return -1
    for (const seg of activeStats.segments) {
      if (progressMs >= seg.startMs && progressMs < seg.endMs) return seg.index
    }
    return -1
  }, [activeStats.segments, isPlaying, progressMs])

  const isCurrentlyVibrating =
    activeSegmentIndex >= 0 && activeStats.segments[activeSegmentIndex]?.type === 'vibrate'

  const progressPct =
    activeStats.totalDurationMs > 0
      ? Math.min(100, Math.max(0, (progressMs / activeStats.totalDurationMs) * 100))
      : 0

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Compatibility Banner */}
        <section
          className={`rounded-xl border p-4 sm:p-5 ${
            support.supported
              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
              : 'border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              {support.supported ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <div className="space-y-1">
                <h2
                  className={`text-sm font-semibold sm:text-base ${
                    support.supported
                      ? 'text-emerald-900 dark:text-emerald-200'
                      : 'text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {support.supported ? text.supportedTitle : text.unsupportedTitle}
                </h2>
                <p
                  className={`text-xs leading-relaxed sm:text-sm ${
                    support.supported
                      ? 'text-emerald-800/90 dark:text-emerald-300/90'
                      : 'text-amber-800/90 dark:text-amber-300/90'
                  }`}
                >
                  {support.supported
                    ? text.supportedDesc
                    : text.unsupportedReasons[support.reasonCode === 'supported' ? 'no_api' : support.reasonCode]}
                </p>
                {support.supported && support.userAgentHint === 'desktop' && (
                  <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    {text.desktopCaveat}
                  </p>
                )}
              </div>
            </div>

            {/* Compact Status Badges */}
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <div className="rounded-lg border border-gray-200 bg-white/80 px-3 py-1.5 text-xs dark:border-gray-800 dark:bg-gray-900/70">
                <span className="text-gray-500 dark:text-gray-400">{text.apiStatusLabel}: </span>
                <span
                  className={`font-semibold ${
                    support.supported
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {support.supported ? text.apiAvailable : text.apiUnavailable}
                </span>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white/80 px-3 py-1.5 text-xs dark:border-gray-800 dark:bg-gray-900/70">
                <span className="text-gray-500 dark:text-gray-400">{text.deviceTypeLabel}: </span>
                <span className="font-semibold text-gray-800 dark:text-gray-200">
                  {text.deviceHints[support.userAgentHint]}
                </span>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white/80 px-3 py-1.5 text-xs dark:border-gray-800 dark:bg-gray-900/70">
                <span className="text-gray-500 dark:text-gray-400">{text.sessionCountLabel}: </span>
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                  {sessionCount}
                  {text.timesUnit}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1.5 border-t border-black/5 pt-2.5 text-xs text-gray-600 dark:border-white/10 dark:text-gray-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{text.privacyNote}</span>
          </div>
        </section>

        {/* Main Controls & Action Card */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border transition-all ${
                  isCurrentlyVibrating
                    ? 'scale-105 animate-pulse border-blue-400 bg-blue-100 text-blue-700 shadow-md dark:border-blue-500 dark:bg-blue-900/50 dark:text-blue-300'
                    : 'border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                {isCurrentlyVibrating ? (
                  <Vibrate className="h-8 w-8" />
                ) : (
                  <Smartphone className="h-8 w-8" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {text.presetNames[selectedPreset]}
                  </span>
                  <span className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    {activePattern.length > 0 ? `[${formatPatternString(activePattern)}]` : '[]'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
                  {statusMessage ?? text.statusIdle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleStart}
                disabled={activePattern.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                {isPlaying ? text.vibratingBtn : text.vibrateBtn}
              </button>
              <button
                type="button"
                onClick={() => handleStop(false)}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <Square className="h-4 w-4" />
                {text.stopBtn}
              </button>
            </div>
          </div>

          {/* Loop toggle & status tone note */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-gray-700 dark:text-gray-300 sm:text-sm">
              <input
                type="checkbox"
                checked={loopEnabled}
                onChange={(e) => setLoopEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <Repeat className="h-4 w-4 text-gray-500 dark:text-gray-400" />
              <span className="font-medium">{text.repeatToggleLabel}</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{text.repeatToggleHint}</span>
            </label>
            {statusTone === 'warning' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {text.apiUnavailable}
              </span>
            )}
            {statusTone === 'error' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/40 dark:text-red-300">
                <XCircle className="h-3.5 w-3.5" />
                Error
              </span>
            )}
            {loopEnabled && isPlaying && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                <Repeat className="h-3 w-3" />
                {text.repeatCycleDelayNote}
              </span>
            )}
          </div>

          {/* Visual Timeline */}
          <div className="mt-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-1.5 font-medium text-gray-800 dark:text-gray-200">
                <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                {text.timelineTitle}
              </div>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-600 dark:bg-blue-500" />
                  {text.vibrateLegend}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-gray-200 dark:bg-gray-700" />
                  {text.pauseLegend}
                </span>
                <span className="font-mono">{formatDuration(activeStats.totalDurationMs)}</span>
              </div>
            </div>

            <div className="relative flex h-12 w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-gray-800/70">
              {activeStats.segments.length === 0 ? (
                <div className="flex w-full items-center justify-center text-xs text-gray-400">—</div>
              ) : (
                activeStats.segments.map((seg) => {
                  const widthPct =
                    activeStats.totalDurationMs > 0
                      ? (seg.durationMs / activeStats.totalDurationMs) * 100
                      : 0
                  const isActive = seg.index === activeSegmentIndex
                  return (
                    <div
                      key={seg.index}
                      style={{ width: `${widthPct}%` }}
                      title={`${seg.type === 'vibrate' ? text.vibrateLegend : text.pauseLegend}: ${seg.durationMs} ms`}
                      className={`flex h-full items-center justify-center overflow-hidden rounded-sm border-r border-white/40 px-0.5 text-[10px] font-mono transition-colors last:border-r-0 dark:border-gray-900/50 ${
                        seg.type === 'vibrate'
                          ? isActive
                            ? 'bg-blue-500 font-semibold text-white ring-2 ring-inset ring-blue-200'
                            : 'bg-blue-600/85 text-white dark:bg-blue-600/80'
                          : isActive
                            ? 'bg-gray-300 text-gray-800 dark:bg-gray-600 dark:text-gray-100'
                            : 'bg-gray-200/80 text-gray-600 dark:bg-gray-700/80 dark:text-gray-300'
                      }`}
                    >
                      {widthPct >= 8 ? `${seg.durationMs}` : ''}
                    </div>
                  )
                })
              )}
              {isPlaying && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-400 shadow"
                  style={{ left: `${progressPct}%` }}
                />
              )}
            </div>
          </div>

          {/* Stats Cards */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.statTotalDuration}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {activeStats.totalDurationMs} ms
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.statVibrateTime}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                {activeStats.vibrateDurationMs} ms
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.statPauseTime}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-700 dark:text-gray-300">
                {activeStats.pauseDurationMs} ms
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.statPulseCount}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                {activeStats.pulseCount}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-800/50">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.statDutyCycle}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {(activeStats.dutyCycle * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </section>

        {/* Presets Grid */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 sm:text-base">
              {text.presetsTitle}
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{text.presetsDesc}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {VIBRATION_PRESETS.map((preset) => {
              const stats = computePatternStats(preset.pattern)
              const active = selectedPreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/40'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700 dark:hover:bg-gray-800/60'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {text.presetNames[preset.id]}
                    </span>
                    <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                      {stats.totalDurationMs} ms
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                    {text.presetDescs[preset.id]}
                  </p>
                  <div className="mt-2.5 flex w-full items-center justify-between gap-2 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                    <span className="truncate">[{formatPatternString(preset.pattern)}]</span>
                    <span className="shrink-0">
                      {stats.pulseCount} {text.pulsesShort}
                    </span>
                  </div>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => handleSelectPreset('custom')}
              className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition ${
                selectedPreset === 'custom'
                  ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500 dark:border-blue-500 dark:bg-blue-950/40'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700 dark:hover:bg-gray-800/60'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {text.presetNames.custom}
                </span>
                <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                  {customValidation.valid ? `${customValidation.stats.totalDurationMs} ms` : '—'}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                {text.presetDescs.custom}
              </p>
              <div className="mt-2.5 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                {customValidation.valid
                  ? `${customValidation.stats.pulseCount} ${text.pulsesShort}`
                  : '0'}
              </div>
            </button>
          </div>

          {/* Custom Sequence Editor */}
          <div className="mt-5 rounded-lg border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="vibration-custom-input"
                className="text-sm font-medium text-gray-800 dark:text-gray-200"
              >
                {text.customTitle}
              </label>
              <button
                type="button"
                onClick={() => {
                  setSelectedPreset('custom')
                  setCustomInput('')
                }}
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {text.clearCustomBtn}
              </button>
            </div>
            <input
              id="vibration-custom-input"
              type="text"
              value={customInput}
              onFocus={() => {
                if (selectedPreset !== 'custom') setSelectedPreset('custom')
              }}
              onChange={(e) => {
                setSelectedPreset('custom')
                setCustomInput(e.target.value)
              }}
              placeholder={text.customPlaceholder}
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{text.quickAppendLabel}</span>
              {[100, 200, 300, 500, 1000].map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => handleAppendCustom(ms)}
                  className="rounded border border-gray-300 bg-white px-2 py-0.5 font-mono text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  +{ms}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{text.customHelper}</p>

            {/* Validation Notices */}
            {selectedPreset === 'custom' && !customValidation.valid && (
              <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                {customValidation.error === 'empty'
                  ? text.validationEmptyError
                  : text.validationInvalidError}
              </p>
            )}
            {customValidation.removedCount > 0 && customValidation.valid && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                {text.validationRemovedNote(
                  customValidation.removedCount,
                  customValidation.invalidTokens.slice(0, 6).join(', '),
                )}
              </p>
            )}
            {customValidation.clampedCount > 0 && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                {text.validationClampedNote(customValidation.clampedCount)}
              </p>
            )}
            {customValidation.truncatedByCount && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                {text.validationTruncatedCountNote(MAX_SEGMENTS)}
              </p>
            )}
            {customValidation.truncatedByDuration && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                {text.validationTruncatedDurationNote(MAX_TOTAL_DURATION_MS)}
              </p>
            )}
          </div>
        </section>

        {/* In-Memory History */}
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 sm:text-base">
              {text.historyTitle}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? text.copiedBtn : text.copyReportBtn}
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                disabled={history.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {text.clearHistoryBtn}
              </button>
            </div>
          </div>

          {history.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-200 px-4 py-6 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
              {text.historyEmpty}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{text.colRun}</th>
                    <th className="py-2 pr-3 font-medium">{text.colTime}</th>
                    <th className="py-2 pr-3 font-medium">{text.colPattern}</th>
                    <th className="py-2 pr-3 font-medium">{text.colDuration}</th>
                    <th className="py-2 font-medium">{text.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {history.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2 pr-3 font-mono text-gray-500 dark:text-gray-400">
                        #{entry.id}
                      </td>
                      <td className="py-2 pr-3 font-mono text-gray-700 dark:text-gray-300">
                        {entry.timestamp}
                      </td>
                      <td className="py-2 pr-3">
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {text.presetNames[entry.presetId]}
                        </span>{' '}
                        <span className="font-mono text-gray-500 dark:text-gray-400">
                          [{formatPatternString(entry.pattern)}]
                        </span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-gray-700 dark:text-gray-300">
                        {entry.totalDurationMs} ms
                      </td>
                      <td className="py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            entry.status === 'ok'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : entry.status === 'error'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          }`}
                        >
                          {text.historyStatusLabels[entry.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Compatibility & Troubleshooting */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Info className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              {text.compatTitle}
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              {text.compatItems.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500/70" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              {text.tipsTitle}
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              {text.tipsItems.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500/70" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
