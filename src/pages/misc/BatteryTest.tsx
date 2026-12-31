import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  Clock,
  Info,
  Plug,
  RefreshCw,
  ShieldCheck,
  Unplug,
  Zap,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  appendBatteryEventLog,
  formatBatteryPercent,
  formatBatteryReport,
  formatRemainingTime,
  isBatteryApiSupported,
  normalizeBatterySnapshot,
  type BatteryChangeKind,
  type BatteryEventRecord,
  type BatteryManagerLike,
  type BatteryPowerState,
  type BatterySnapshot,
  type BatteryTier,
} from '../../lib/batteryTest'

type SupportStatus = 'checking' | 'supported' | 'unsupported' | 'error'

interface BatteryLocale {
  privacyBadge: string
  privacyNote: string
  checkingText: string
  unsupportedTitle: string
  unsupportedBody: string
  unsupportedTips: string[]
  errorTitle: string
  errorBody: string
  refreshBtn: string
  copyBtn: string
  statLevel: string
  statPowerState: string
  statChargingTime: string
  statDischargingTime: string
  statTier: string
  lastUpdatedLabel: string
  liveListeningBadge: string
  naWhileDischarging: string
  naWhileCharging: string
  calculatingTime: string
  powerStates: Record<BatteryPowerState, string>
  tiers: Record<BatteryTier, string>
  eventLogTitle: string
  eventLogSubtitle: (count: number) => string
  eventLogEmpty: string
  eventColSeq: string
  eventColTime: string
  eventColType: string
  eventColLevel: string
  eventColState: string
  eventTypes: Record<BatteryChangeKind, string>
  guideTitle: string
  guideItems: string[]
  notesTitle: string
  notesItems: string[]
}

const LOCALES: Record<Language, BatteryLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地读取 · 零上传零保存',
    privacyNote:
      '电池电量与充电状态仅在当前浏览器本地通过标准 API 读取，零网络请求，不写入 localStorage，不上传、不保存，关闭或刷新页面即清空。',
    checkingText: '正在检测浏览器电池状态 API 支持情况并读取设备信息…',
    unsupportedTitle: '当前浏览器不支持电池状态 API（Battery Status API）',
    unsupportedBody:
      '你的浏览器未提供 navigator.getBattery 接口。部分浏览器（如 Safari / iOS 浏览器、Firefox 等）出于隐私防指纹考虑默认不支持或已移除该 API，因此无法在网页中读取实时电量与充电时间。',
    unsupportedTips: [
      '如需在网页查看实时电池状态，可尝试使用支持该标准 API 的桌面端或安卓端 Chromium 内核浏览器。',
      '在手机、平板或笔记本电脑上，也可以直接查看系统状态栏或系统设置中的“电池”页面获取更精确的硬件信息。',
      '本页面不会尝试任何绕过限制的手段，也不会上传任何设备信息。',
    ],
    errorTitle: '无法读取电池信息',
    errorBody: '浏览器虽然声明了 navigator.getBattery 接口，但调用时返回了错误或被权限策略拦截。',
    refreshBtn: '立即刷新',
    copyBtn: '复制报告',
    statLevel: '当前电量百分比',
    statPowerState: '当前电源状态',
    statChargingTime: '预计充满时间',
    statDischargingTime: '预计耗尽时间',
    statTier: '电量等级',
    lastUpdatedLabel: '最近更新',
    liveListeningBadge: '实时监听变化中',
    naWhileDischarging: '未连接电源',
    naWhileCharging: '已连接电源',
    calculatingTime: '未知 / 计算中',
    powerStates: {
      full: '已充满（连接电源）',
      charging: '正在充电',
      discharging: '放电中（使用电池）',
      unknown: '未知',
    },
    tiers: {
      full: '充足（95%–100%）',
      high: '较高（50%–94%）',
      medium: '中等（20%–49%）',
      low: '偏低（10%–19%）',
      critical: '极低（<10%）',
      unknown: '未知',
    },
    eventLogTitle: '本次会话状态变化记录',
    eventLogSubtitle: count => `仅保留内存中的最近 ${count} 条记录（刷新即清空）`,
    eventLogEmpty: '尚未捕获状态记录。插拔电源或电量变化时会自动追加。',
    eventColSeq: '#',
    eventColTime: '时间',
    eventColType: '事件类型',
    eventColLevel: '电量',
    eventColState: '状态',
    eventTypes: {
      initial: '初始读取',
      levelchange: '电量变化',
      chargingchange: '充放电切换',
      chargingtimechange: '充电时间更新',
      dischargingtimechange: '放电时间更新',
      refresh: '手动刷新',
    },
    guideTitle: '字段说明',
    guideItems: [
      '电量百分比：由系统上报的 0–1 浮点值换算为 0%–100%，实时监听 levelchange 事件更新。',
      '充电状态：反映当前是否接入外部电源（chargingchange 事件触发时自动切换）。',
      '预计充满 / 耗尽时间：来自操作系统估算的剩余秒数；若为 Infinity 或系统暂无法估算，则显示“未知 / 计算中”。',
      '电量等级：极低（<10%）、偏低（10%–19%）、中等（20%–49%）、较高（50%–94%）、充足（95%–100%）。',
    ],
    notesTitle: '注意事项与局限说明',
    notesItems: [
      '部分无电池的台式电脑在支持该 API 的浏览器中会固定上报 100% 且“正在充电 / 已充满”。',
      '浏览器无法读取电池健康度、循环次数、电压或电芯温度等底层硬件参数，相关数据需在系统自带工具中查看。',
      '剩余时间仅为系统动态估算值，插拔电源或切换负载时出现“未知 / 计算中”或数值波动属正常现象。',
    ],
  },
  'en-US': {
    privacyBadge: 'Local Read Only · Zero Upload & Storage',
    privacyNote:
      'Battery level and charging status are read locally in your browser via the standard API only. Zero network requests, no localStorage writes, no uploads — clearing automatically when you refresh or close the page.',
    checkingText: 'Checking Battery Status API support and reading device status…',
    unsupportedTitle: 'Battery Status API is not supported in this browser',
    unsupportedBody:
      'This browser does not expose navigator.getBattery. Some browsers (such as Safari / iOS browsers and Firefox) intentionally omit or removed this API for privacy and anti-fingerprinting reasons, so live battery level and remaining time cannot be read from a web page.',
    unsupportedTips: [
      'To check live battery status in the browser, try a desktop or Android Chromium-based browser that supports the standard API.',
      'On phones, tablets, and laptops, your OS status bar or system Battery settings always provide the most accurate hardware readout.',
      'This page never attempts workarounds or uploads any device details.',
    ],
    errorTitle: 'Unable to read battery information',
    errorBody:
      'Your browser exposes navigator.getBattery, but reading it rejected with an error or was blocked by a permissions policy.',
    refreshBtn: 'Refresh',
    copyBtn: 'Copy Report',
    statLevel: 'Battery Level',
    statPowerState: 'Power State',
    statChargingTime: 'Est. Time to Full',
    statDischargingTime: 'Est. Time to Empty',
    statTier: 'Level Tier',
    lastUpdatedLabel: 'Last updated',
    liveListeningBadge: 'Listening for live changes',
    naWhileDischarging: 'Not plugged in',
    naWhileCharging: 'Plugged in',
    calculatingTime: 'Unknown / Calculating',
    powerStates: {
      full: 'Fully charged (Plugged in)',
      charging: 'Charging',
      discharging: 'Discharging (On battery)',
      unknown: 'Unknown',
    },
    tiers: {
      full: 'Full (95%–100%)',
      high: 'High (50%–94%)',
      medium: 'Medium (20%–49%)',
      low: 'Low (10%–19%)',
      critical: 'Critical (<10%)',
      unknown: 'Unknown',
    },
    eventLogTitle: 'Session Change Log',
    eventLogSubtitle: count => `In-memory only — showing latest ${count} events (cleared on refresh)`,
    eventLogEmpty: 'No events captured yet. Changes appear automatically when plugging/unplugging or when level changes.',
    eventColSeq: '#',
    eventColTime: 'Time',
    eventColType: 'Event',
    eventColLevel: 'Level',
    eventColState: 'State',
    eventTypes: {
      initial: 'Initial read',
      levelchange: 'Level changed',
      chargingchange: 'Power toggled',
      chargingtimechange: 'Charge ETA updated',
      dischargingtimechange: 'Discharge ETA updated',
      refresh: 'Manual refresh',
    },
    guideTitle: 'How to Read These Fields',
    guideItems: [
      'Battery Level: Reported as a 0–1 value and formatted to 0%–100%, updated live via the levelchange event.',
      'Power State: Indicates whether external power is connected (updated automatically via chargingchange).',
      'Time to Full / Empty: OS-estimated remaining seconds; shown as "Unknown / Calculating" when Infinity or unavailable.',
      'Level Tier: Critical (<10%), Low (10%–19%), Medium (20%–49%), High (50%–94%), Full (95%–100%).',
    ],
    notesTitle: 'Notes & Limitations',
    notesItems: [
      'Desktop PCs without a battery typically report 100% and plugged-in / charging in supporting browsers.',
      'Web APIs cannot access battery health percentage, cycle count, voltage, or temperature — use your OS utility for those.',
      'Remaining time is a dynamic OS estimate and may fluctuate or display "Unknown / Calculating" right after plugging in or changing workload.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル取得のみ · 送信・保存なし',
    privacyNote:
      'バッテリー残量と充電状態は標準 API を使ってブラウザ内でローカルに読み取ります。通信なし、localStorage への書き込みなし、アップロードなしで、再読み込みすると消去されます。',
    checkingText: 'Battery Status API の対応状況を確認し、デバイス情報を取得しています…',
    unsupportedTitle: 'このブラウザは Battery Status API に対応していません',
    unsupportedBody:
      '現在のブラウザでは navigator.getBattery が提供されていません。一部のブラウザ（Safari / iOS ブラウザ、Firefox など）ではプライバシー保護（フィンガープリント対策）のため、この API を非対応または削除しているため、Web ページから残量や残り時間を取得できません。',
    unsupportedTips: [
      'ブラウザ上でリアルタイムのバッテリー状態を確認したい場合は、対応しているデスクトップ版または Android 版 Chromium 系ブラウザをお試しください。',
      'スマートフォン・タブレット・ノート PC では、OS のステータスバーやシステム設定の「バッテリー」画面が最も正確です。',
      'このページは制限の回避やデバイス情報の外部送信を行いません。',
    ],
    errorTitle: 'バッテリー情報を取得できませんでした',
    errorBody:
      'navigator.getBattery は存在しますが、呼び出し時にエラーが発生したか、権限ポリシーによりブロックされました。',
    refreshBtn: '今すぐ更新',
    copyBtn: 'レポートをコピー',
    statLevel: 'バッテリー残量',
    statPowerState: '電源状態',
    statChargingTime: '満充電までの推定時間',
    statDischargingTime: '放電までの推定時間',
    statTier: '残量レベル',
    lastUpdatedLabel: '最終更新',
    liveListeningBadge: 'リアルタイム監視中',
    naWhileDischarging: '電源未接続',
    naWhileCharging: '電源接続中',
    calculatingTime: '不明 / 計算中',
    powerStates: {
      full: '満充電（電源接続中）',
      charging: '充電中',
      discharging: '放電中（バッテリー駆動）',
      unknown: '不明',
    },
    tiers: {
      full: '十分（95%〜100%）',
      high: '高め（50%〜94%）',
      medium: '中程度（20%〜49%）',
      low: '少なめ（10%〜19%）',
      critical: '極めて少ない（10%未満）',
      unknown: '不明',
    },
    eventLogTitle: 'このセッションの状態変化ログ',
    eventLogSubtitle: count => `メモリ内のみ保持・直近 ${count} 件を表示（更新で消去）`,
    eventLogEmpty: 'まだ記録はありません。電源の抜き差しや残量変化時に自動で追加されます。',
    eventColSeq: '#',
    eventColTime: '時刻',
    eventColType: 'イベント',
    eventColLevel: '残量',
    eventColState: '状態',
    eventTypes: {
      initial: '初回取得',
      levelchange: '残量変化',
      chargingchange: '充電状態切替',
      chargingtimechange: '充電時間更新',
      dischargingtimechange: '放電時間更新',
      refresh: '手動更新',
    },
    guideTitle: '各項目の見方',
    guideItems: [
      'バッテリー残量：システムから返される 0〜1 の値を 0%〜100% に換算し、levelchange イベントでリアルタイム更新します。',
      '電源状態：外部電源に接続されているかを表示します（chargingchange イベントで自動更新）。',
      '満充電 / 放電までの推定時間：OS が見積もる残り秒数です。Infinity や算出不可の場合は「不明 / 計算中」と表示されます。',
      '残量レベル：極めて少ない（10%未満）、少なめ（10%〜19%）、中程度（20%〜49%）、高め（50%〜94%）、十分（95%〜100%）。',
    ],
    notesTitle: '注意事項と制限',
    notesItems: [
      'バッテリーを搭載していないデスクトップ PC では、対応ブラウザで 100%・充電中 / 満充電として固定表示されることがあります。',
      'Web API からはバッテリー健康度、充放電サイクル数、電圧、温度などの詳細情報は取得できません。OS 標準ツールをご確認ください。',
      '残り時間は動的な推定値のため、電源の抜き差し直後や負荷変動時に「不明 / 計算中」になったり大きく変動したりすることがあります。',
    ],
  },
}

const TIER_COLORS: Record<BatteryTier, { bar: string; text: string; badge: string }> = {
  full: {
    bar: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  },
  high: {
    bar: 'bg-brand-500',
    text: 'text-brand-600 dark:text-brand-400',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
  },
  medium: {
    bar: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  },
  low: {
    bar: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
    badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200',
  },
  critical: {
    bar: 'bg-red-500',
    text: 'text-red-600 dark:text-red-400',
    badge: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  },
  unknown: {
    bar: 'bg-gray-400',
    text: 'text-gray-600 dark:text-gray-400',
    badge: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
}

function formatClockTime(timestampMs: number, language: Language): string {
  try {
    return new Intl.DateTimeFormat(language, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(timestampMs))
  } catch {
    return new Date(timestampMs).toISOString().slice(11, 19)
  }
}

export default function BatteryTest() {
  const { language } = useI18n()
  const txt = LOCALES[language]

  const [status, setStatus] = useState<SupportStatus>('checking')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [snapshot, setSnapshot] = useState<BatterySnapshot>(() => normalizeBatterySnapshot(null))
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number | null>(null)
  const [eventLog, setEventLog] = useState<BatteryEventRecord[]>([])

  const batteryRef = useRef<BatteryManagerLike | null>(null)
  const seqRef = useRef<number>(0)

  const recordReading = useCallback((manager: BatteryManagerLike, kind: BatteryChangeKind) => {
    const next = normalizeBatterySnapshot({
      level: manager.level,
      charging: manager.charging,
      chargingTime: manager.chargingTime,
      dischargingTime: manager.dischargingTime,
    })
    const now = Date.now()
    seqRef.current += 1
    setSnapshot(next)
    setLastUpdatedMs(now)
    setEventLog(prev => appendBatteryEventLog(prev, next, kind, seqRef.current, now))
  }, [])

  useEffect(() => {
    let cancelled = false
    let cleanupListeners: (() => void) | null = null

    if (typeof navigator === 'undefined' || !isBatteryApiSupported(navigator)) {
      setStatus('unsupported')
      return
    }

    navigator
      .getBattery()
      .then(manager => {
        if (cancelled) return
        batteryRef.current = manager
        setStatus('supported')
        recordReading(manager, 'initial')

        const onLevelChange = () => recordReading(manager, 'levelchange')
        const onChargingChange = () => recordReading(manager, 'chargingchange')
        const onChargingTimeChange = () => recordReading(manager, 'chargingtimechange')
        const onDischargingTimeChange = () => recordReading(manager, 'dischargingtimechange')

        manager.addEventListener('levelchange', onLevelChange)
        manager.addEventListener('chargingchange', onChargingChange)
        manager.addEventListener('chargingtimechange', onChargingTimeChange)
        manager.addEventListener('dischargingtimechange', onDischargingTimeChange)

        cleanupListeners = () => {
          manager.removeEventListener('levelchange', onLevelChange)
          manager.removeEventListener('chargingchange', onChargingChange)
          manager.removeEventListener('chargingtimechange', onChargingTimeChange)
          manager.removeEventListener('dischargingtimechange', onDischargingTimeChange)
        }
      })
      .catch(err => {
        if (cancelled) return
        setStatus('error')
        setErrorMessage(err instanceof Error ? err.message : String(err))
      })

    return () => {
      cancelled = true
      if (cleanupListeners) {
        cleanupListeners()
      }
      batteryRef.current = null
    }
  }, [recordReading])

  const handleRefresh = useCallback(() => {
    const manager = batteryRef.current
    if (!manager) return
    recordReading(manager, 'refresh')
  }, [recordReading])

  const tierStyle = TIER_COLORS[snapshot.tier]

  const chargingTimeDisplay = useMemo(() => {
    if (snapshot.charging === false) return txt.naWhileDischarging
    if (snapshot.powerState === 'full' && snapshot.chargingTimeSec === 0) {
      return formatRemainingTime(0, language)
    }
    if (snapshot.chargingTimeIsInfinity) return txt.calculatingTime
    return formatRemainingTime(snapshot.chargingTimeSec, language, {
      unknownLabel: txt.calculatingTime,
      invalidLabel: txt.calculatingTime,
    })
  }, [snapshot, language, txt.calculatingTime, txt.naWhileDischarging])

  const dischargingTimeDisplay = useMemo(() => {
    if (snapshot.charging === true) return txt.naWhileCharging
    if (snapshot.dischargingTimeIsInfinity) return txt.calculatingTime
    return formatRemainingTime(snapshot.dischargingTimeSec, language, {
      unknownLabel: txt.calculatingTime,
      invalidLabel: txt.calculatingTime,
    })
  }, [snapshot, language, txt.calculatingTime, txt.naWhileCharging])

  const reportText = useMemo(() => {
    const capturedAtText = lastUpdatedMs !== null ? formatClockTime(lastUpdatedMs, language) : '—'
    return formatBatteryReport(snapshot, language, capturedAtText)
  }, [snapshot, language, lastUpdatedMs])

  const renderStatusIcon = () => {
    if (snapshot.powerState === 'charging') {
      return <BatteryCharging className={`w-7 h-7 ${tierStyle.text}`} />
    }
    switch (snapshot.tier) {
      case 'full':
        return <BatteryFull className={`w-7 h-7 ${tierStyle.text}`} />
      case 'high':
      case 'medium':
        return <BatteryMedium className={`w-7 h-7 ${tierStyle.text}`} />
      case 'low':
        return <BatteryLow className={`w-7 h-7 ${tierStyle.text}`} />
      case 'critical':
        return <BatteryWarning className={`w-7 h-7 ${tierStyle.text}`} />
      default:
        return <Battery className={`w-7 h-7 ${tierStyle.text}`} />
    }
  }

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/20 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {txt.privacyBadge}
          </span>
          <span className="text-emerald-800/90 dark:text-emerald-200/85">{txt.privacyNote}</span>
        </div>

        {/* Checking state */}
        {status === 'checking' && (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-8 text-center">
            <Battery className="w-10 h-10 mx-auto mb-3 text-gray-400 animate-pulse" />
            <p className="text-sm text-gray-600 dark:text-gray-300">{txt.checkingText}</p>
          </div>
        )}

        {/* Unsupported browser notice */}
        {status === 'unsupported' && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-amber-950 dark:text-amber-100">
                  {txt.unsupportedTitle}
                </h2>
                <p className="text-sm text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  {txt.unsupportedBody}
                </p>
              </div>
            </div>
            <ul className="space-y-1.5 text-xs text-amber-900/85 dark:text-amber-200/85 list-disc pl-9 leading-relaxed">
              {txt.unsupportedTips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Error state */}
        {status === 'error' && (
          <div className="rounded-2xl border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/25 p-6 space-y-2">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-red-950 dark:text-red-100">
                  {txt.errorTitle}
                </h2>
                <p className="text-sm text-red-900/90 dark:text-red-200/90 leading-relaxed">
                  {txt.errorBody}
                </p>
                {errorMessage && (
                  <p className="font-mono text-xs text-red-700 dark:text-red-300 pt-1">
                    {errorMessage}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Supported live dashboard */}
        {status === 'supported' && (
          <>
            {/* Main visual battery card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {renderStatusIcon()}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                        {formatBatteryPercent(snapshot.level)}
                      </span>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tierStyle.badge}`}>
                        {txt.tiers[snapshot.tier]}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5 flex items-center gap-1.5">
                      {snapshot.charging ? (
                        <Plug className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Unplug className="w-4 h-4 text-gray-400" />
                      )}
                      <span>{txt.powerStates[snapshot.powerState]}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs text-gray-600 dark:text-gray-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {txt.liveListeningBadge}
                  </span>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {txt.refreshBtn}
                  </button>
                  <CopyButton text={reportText} label={txt.copyBtn} />
                </div>
              </div>

              {/* Graphic battery gauge */}
              <div className="flex items-center gap-2">
                <div
                  className="relative flex-1 h-12 sm:h-14 rounded-xl border-2 border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 p-1.5 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={snapshot.percent ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={txt.statLevel}
                >
                  <div
                    className={`h-full rounded-lg transition-all duration-500 ${tierStyle.bar}`}
                    style={{ width: `${Math.max(0, Math.min(100, snapshot.percent ?? 0))}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-gray-900/75 text-xs sm:text-sm font-mono font-semibold text-gray-900 dark:text-gray-100 shadow-sm">
                      {snapshot.charging && <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />}
                      {formatBatteryPercent(snapshot.level)}
                    </span>
                  </div>
                </div>
                <div
                  className="w-2.5 h-6 rounded-r-md bg-gray-300 dark:bg-gray-600 shrink-0"
                  aria-hidden="true"
                />
              </div>

              {lastUpdatedMs !== null && (
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {txt.lastUpdatedLabel}: {formatClockTime(lastUpdatedMs, language)}
                </p>
              )}
            </div>

            {/* Key stats cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Battery className="w-3.5 h-3.5" />
                  {txt.statLevel}
                </div>
                <div className={`text-xl font-bold font-mono tabular-nums ${tierStyle.text}`}>
                  {formatBatteryPercent(snapshot.level)}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  {txt.statPowerState}
                </div>
                <div className="text-base font-semibold text-gray-900 dark:text-gray-100 leading-snug">
                  {txt.powerStates[snapshot.powerState]}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {txt.statChargingTime}
                </div>
                <div className="text-base font-semibold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {chargingTimeDisplay}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {txt.statDischargingTime}
                </div>
                <div className="text-base font-semibold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                  {dischargingTimeDisplay}
                </div>
              </div>
            </div>

            {/* Session change log */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-500" />
                  {txt.eventLogTitle}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {txt.eventLogSubtitle(eventLog.length)}
                </span>
              </div>

              {eventLog.length === 0 ? (
                <p className="px-4 py-6 text-xs text-gray-500 dark:text-gray-400 text-center">
                  {txt.eventLogEmpty}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800/60 text-[11px] font-medium text-gray-500 dark:text-gray-400 uppercase">
                        <th className="px-4 py-2 w-12">{txt.eventColSeq}</th>
                        <th className="px-4 py-2">{txt.eventColTime}</th>
                        <th className="px-4 py-2">{txt.eventColType}</th>
                        <th className="px-4 py-2 text-right">{txt.eventColLevel}</th>
                        <th className="px-4 py-2">{txt.eventColState}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {eventLog.map(item => (
                        <tr key={item.seq} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                          <td className="px-4 py-2 font-mono text-xs text-gray-500 dark:text-gray-400">
                            {item.seq}
                          </td>
                          <td className="px-4 py-2 font-mono text-xs text-gray-700 dark:text-gray-300 tabular-nums">
                            {formatClockTime(item.timestampMs, language)}
                          </td>
                          <td className="px-4 py-2 text-xs text-gray-700 dark:text-gray-300">
                            {txt.eventTypes[item.kind]}
                          </td>
                          <td className="px-4 py-2 text-right font-mono text-xs font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                            {item.percent !== null ? `${item.percent}%` : '—'}
                          </td>
                          <td className="px-4 py-2 text-xs text-gray-600 dark:text-gray-300">
                            {txt.powerStates[item.powerState]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* Guide & Notes (always visible even on unsupported browsers) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-500" />
              {txt.guideTitle}
            </h3>
            <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 list-disc pl-5 leading-relaxed">
              {txt.guideItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              {txt.notesTitle}
            </h3>
            <ul className="space-y-1.5 text-xs text-amber-900/90 dark:text-amber-200/90 list-disc pl-5 leading-relaxed">
              {txt.notesItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
