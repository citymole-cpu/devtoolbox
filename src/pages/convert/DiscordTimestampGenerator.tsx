import { useEffect, useMemo, useState } from 'react'
import { Clock, RotateCcw, Sparkles, AlertCircle, MessageSquare } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  formatDateTimeLocalInput,
  generateDiscordTimestamps,
  getLocalUtcOffsetLabel,
  parseDateTimeLocal,
  parseUnixTimestamp,
  type DiscordTimestampErrorCode,
  type DiscordTimestampStyle,
  type UnixInputUnit,
} from '../../lib/discordTimestamp'

type InputSource = 'datetime' | 'unix'

interface StyleMeta {
  label: string
  hint: string
}

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      inputSectionTitle: 'Date, Time & Unix Timestamp',
      datetimeLabel: 'Local Date & Time',
      unixLabel: 'Unix Timestamp (seconds or milliseconds)',
      unixPlaceholder: 'e.g. 1735689600 or 1735689600000',
      unitAuto: 'Auto',
      unitSec: 'Seconds (s)',
      unitMs: 'Milliseconds (ms)',
      detectedSec: 'Auto-detected: Seconds (s)',
      detectedMs: 'Auto-detected: Milliseconds (ms)',
      presetsLabel: 'Quick Presets',
      presetNow: 'Now',
      presetPlus15m: '+15 min',
      presetPlus1h: '+1 hour',
      presetPlus3h: '+3 hours',
      presetTomorrow9: 'Tomorrow 09:00',
      presetNextWeek: '+7 days',
      presetEpoch: 'Unix Epoch (0)',
      reset: 'Reset',
      summaryUnix: 'Unix Seconds',
      summaryUtc: 'UTC (ISO 8601)',
      summaryTz: 'Local Timezone',
      formatsTitle: 'Discord Timestamp Formats',
      copyAll: 'Copy All',
      colStyle: 'Format',
      colCode: 'Discord Code',
      colPreview: 'Localized Preview',
      colAction: 'Copy',
      copyBtn: 'Copy',
      defaultBadge: 'Default',
      messagePreviewTitle: 'Discord Message Preview',
      messageSamplePrefix: 'Event starts at',
      messageCopyBtn: 'Copy Snippet',
      tipTitle: 'How Discord Timestamps Work',
      tipBody:
        'Paste any <t:UNIX:STYLE> code into a Discord message, embed, or channel topic. Discord automatically renders it in each viewer’s own local timezone and language.',
      styles: {
        t: { label: 'Short Time', hint: 'Hours & minutes' },
        T: { label: 'Long Time', hint: 'Hours, minutes & seconds' },
        d: { label: 'Short Date', hint: 'Numeric date' },
        D: { label: 'Long Date', hint: 'Full month name' },
        f: { label: 'Short Date/Time', hint: 'Discord default format' },
        F: { label: 'Long Date/Time', hint: 'Includes weekday' },
        R: { label: 'Relative Time', hint: 'Auto-updating countdown' },
      } as Record<DiscordTimestampStyle, StyleMeta>,
      errors: {
        EMPTY_INPUT: 'Please select a date/time or enter a Unix timestamp.',
        INVALID_DATETIME_FORMAT: 'Invalid date/time format. Expected YYYY-MM-DDTHH:mm(:ss).',
        INVALID_CALENDAR_DATE: 'Invalid calendar date or time (for example, Feb 30 does not exist).',
        INVALID_UNIX_TIMESTAMP: 'Please enter a valid integer Unix timestamp (digits only, optional +/- sign).',
        OUT_OF_RANGE: 'Timestamp is out of the valid date range (±8,640,000,000,000 seconds).',
      } as Record<DiscordTimestampErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      inputSectionTitle: '日時・Unix タイムスタンプ入力',
      datetimeLabel: 'ローカル日時',
      unixLabel: 'Unix タイムスタンプ（秒 / ミリ秒）',
      unixPlaceholder: '例: 1735689600 または 1735689600000',
      unitAuto: '自動判定',
      unitSec: '秒 (s)',
      unitMs: 'ミリ秒 (ms)',
      detectedSec: '自動判定：秒 (s)',
      detectedMs: '自動判定：ミリ秒 (ms)',
      presetsLabel: 'クイックプリセット',
      presetNow: '現在時刻',
      presetPlus15m: '15分後',
      presetPlus1h: '1時間後',
      presetPlus3h: '3時間後',
      presetTomorrow9: '明日 09:00',
      presetNextWeek: '7日後',
      presetEpoch: 'Unix エポック (0)',
      reset: 'リセット',
      summaryUnix: 'Unix 秒',
      summaryUtc: 'UTC (ISO 8601)',
      summaryTz: 'ローカルタイムゾーン',
      formatsTitle: 'Discord タイムスタンプ形式（全7種）',
      copyAll: 'すべてコピー',
      colStyle: '形式',
      colCode: 'Discord コード',
      colPreview: '表示プレビュー',
      colAction: 'コピー',
      copyBtn: 'コピー',
      defaultBadge: '標準',
      messagePreviewTitle: 'Discord メッセージプレビュー',
      messageSamplePrefix: 'イベント開始時刻：',
      messageCopyBtn: '文例をコピー',
      tipTitle: 'Discord タイムスタンプの仕組み',
      tipBody:
        '<t:UNIX:STYLE> 形式のコードを Discord のメッセージやトピックに貼り付けるだけで、閲覧するユーザーそれぞれのタイムゾーンと言語に合わせて自動表示されます。',
      styles: {
        t: { label: '短い時刻', hint: '時・分のみ' },
        T: { label: '長い時刻', hint: '時・分・秒' },
        d: { label: '短い日付', hint: '数値表記の日付' },
        D: { label: '長い日付', hint: '年月日の正式表記' },
        f: { label: '短い日時', hint: 'Discord の標準形式' },
        F: { label: '長い日時', hint: '曜日を含む日時' },
        R: { label: '相対時間', hint: '自動更新カウントダウン' },
      } as Record<DiscordTimestampStyle, StyleMeta>,
      errors: {
        EMPTY_INPUT: '日時を選択するか、Unix タイムスタンプを入力してください。',
        INVALID_DATETIME_FORMAT: '日時の形式が正しくありません（YYYY-MM-DDTHH:mm:ss）。',
        INVALID_CALENDAR_DATE: '存在しない日付または時刻です（例：2月30日など）。',
        INVALID_UNIX_TIMESTAMP: '有効な整数の Unix タイムスタンプを入力してください。',
        OUT_OF_RANGE: 'タイムスタンプが有効な日時範囲（±8,640,000,000,000 秒）を超えています。',
      } as Record<DiscordTimestampErrorCode, string>,
    }
  }

  return {
    inputSectionTitle: '选择日期时间或粘贴 Unix 时间戳',
    datetimeLabel: '本地日期时间',
    unixLabel: 'Unix 时间戳（支持秒 / 毫秒）',
    unixPlaceholder: '例如 1735689600 或 1735689600000',
    unitAuto: '自动识别',
    unitSec: '秒 (s)',
    unitMs: '毫秒 (ms)',
    detectedSec: '自动识别为：秒 (s)',
    detectedMs: '自动识别为：毫秒 (ms)',
    presetsLabel: '快捷预设',
    presetNow: '当前时间',
    presetPlus15m: '15 分钟后',
    presetPlus1h: '1 小时后',
    presetPlus3h: '3 小时后',
    presetTomorrow9: '明天 09:00',
    presetNextWeek: '7 天后',
    presetEpoch: 'Unix 纪元 (0)',
    reset: '重置',
    summaryUnix: 'Unix 秒级时间戳',
    summaryUtc: 'UTC 时间 (ISO 8601)',
    summaryTz: '当前本地时区',
    formatsTitle: '7 种 Discord 时间戳代码',
    copyAll: '复制全部',
    colStyle: '格式说明',
    colCode: 'Discord 代码',
    colPreview: '本地化预览',
    colAction: '操作',
    copyBtn: '复制',
    defaultBadge: '默认',
    messagePreviewTitle: 'Discord 消息效果预览',
    messageSamplePrefix: '活动开始时间：',
    messageCopyBtn: '复制示例',
    tipTitle: '使用说明',
    tipBody:
      '将生成的 <t:UNIX:样式> 代码直接粘贴到 Discord 聊天消息、公告或 Embed 中，Discord 会自动按每位成员的本地时区与语言进行渲染，无需人工换算时差。',
    styles: {
      t: { label: '短时间', hint: '仅显示时分' },
      T: { label: '长时间', hint: '显示时分秒' },
      d: { label: '短日期', hint: '数字日期格式' },
      D: { label: '长日期', hint: '完整年月日' },
      f: { label: '短日期时间', hint: 'Discord 默认格式' },
      F: { label: '长日期时间', hint: '含星期与完整日期时间' },
      R: { label: '相对时间', hint: '动态倒计时 / 距今时间' },
    } as Record<DiscordTimestampStyle, StyleMeta>,
    errors: {
      EMPTY_INPUT: '请选择日期时间或输入 Unix 时间戳。',
      INVALID_DATETIME_FORMAT: '日期时间格式不正确，请使用 YYYY-MM-DDTHH:mm(:ss) 格式。',
      INVALID_CALENDAR_DATE: '日期或时间无效（例如 2 月 30 日不存在）。',
      INVALID_UNIX_TIMESTAMP: '请输入有效的整数 Unix 时间戳（仅支持数字与可选 +/- 符号）。',
      OUT_OF_RANGE: '时间戳超出有效日期范围（±8,640,000,000,000 秒）。',
    } as Record<DiscordTimestampErrorCode, string>,
  }
}

export default function DiscordTimestampGenerator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const initialDate = useMemo(() => new Date(), [])
  const [source, setSource] = useState<InputSource>('datetime')
  const [dateTimeInput, setDateTimeInput] = useState<string>(() =>
    formatDateTimeLocalInput(initialDate),
  )
  const [unixInput, setUnixInput] = useState<string>(() =>
    String(Math.floor(initialDate.getTime() / 1000)),
  )
  const [unitMode, setUnitMode] = useState<UnixInputUnit>('auto')
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  // Keep relative time preview fresh every second
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const parsed = useMemo(() => {
    if (source === 'unix') {
      return parseUnixTimestamp(unixInput, unitMode)
    }
    return parseDateTimeLocal(dateTimeInput)
  }, [source, unixInput, unitMode, dateTimeInput])

  const generated = useMemo(() => {
    if (!parsed.ok) return null
    return generateDiscordTimestamps(parsed.unixSeconds, {
      locale: language,
      nowMs,
    })
  }, [parsed, language, nowMs])

  const applyDate = (date: Date) => {
    const unixSec = Math.floor(date.getTime() / 1000)
    setSource('datetime')
    setDateTimeInput(formatDateTimeLocalInput(date))
    setUnixInput(String(unixSec))
    setUnitMode('auto')
  }

  const handleDateTimeChange = (value: string) => {
    setSource('datetime')
    setDateTimeInput(value)
    const res = parseDateTimeLocal(value)
    if (res.ok) {
      setUnixInput(String(res.unixSeconds))
    }
  }

  const handleUnixChange = (value: string) => {
    setSource('unix')
    setUnixInput(value)
    const res = parseUnixTimestamp(value, unitMode)
    if (res.ok) {
      const formatted = formatDateTimeLocalInput(res.date)
      if (formatted) {
        setDateTimeInput(formatted)
      }
    }
  }

  const handleUnitModeChange = (nextMode: UnixInputUnit) => {
    setUnitMode(nextMode)
    setSource('unix')
    const res = parseUnixTimestamp(unixInput, nextMode)
    if (res.ok) {
      const formatted = formatDateTimeLocalInput(res.date)
      if (formatted) {
        setDateTimeInput(formatted)
      }
    }
  }

  const handlePresetOffset = (offsetSeconds: number) => {
    applyDate(new Date(Date.now() + offsetSeconds * 1000))
  }

  const handlePresetTomorrowNine = () => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    d.setHours(9, 0, 0, 0)
    applyDate(d)
  }

  const handlePresetEpoch = () => {
    setSource('unix')
    setUnitMode('s')
    setUnixInput('0')
    setDateTimeInput(formatDateTimeLocalInput(new Date(0)))
  }

  const handleReset = () => {
    applyDate(new Date())
  }

  const copyAllText = useMemo(() => {
    if (!generated || !generated.ok) return ''
    return generated.entries
      .map((entry) => `${ui.styles[entry.style].label} (${entry.style}): ${entry.code}  # ${entry.preview}`)
      .join('\n')
  }, [generated, ui.styles])

  const entryMap = useMemo(() => {
    if (!generated || !generated.ok) return null
    return Object.fromEntries(generated.entries.map((e) => [e.style, e])) as Record<
      DiscordTimestampStyle,
      { style: DiscordTimestampStyle; code: string; preview: string }
    >
  }, [generated])

  const sampleMessageCode = entryMap
    ? `${ui.messageSamplePrefix} ${entryMap.F.code} (${entryMap.R.code})`
    : ''

  const errorCode: DiscordTimestampErrorCode | null = (() => {
    if (parsed.ok === false) return parsed.errorCode
    if (generated && generated.ok === false) return generated.errorCode
    return null
  })()

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input & Presets Card */}
        <div className="card p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <h2 className="font-semibold text-base">{ui.inputSectionTitle}</h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local datetime-local input */}
            <div>
              <label htmlFor="discord-datetime-input" className="label">
                {ui.datetimeLabel}
              </label>
              <input
                id="discord-datetime-input"
                type="datetime-local"
                step="1"
                value={dateTimeInput}
                onChange={(e) => handleDateTimeChange(e.target.value)}
                className="input-field font-mono"
              />
            </div>

            {/* Direct Unix timestamp input */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="discord-unix-input" className="label mb-0">
                  {ui.unixLabel}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  {(
                    [
                      ['auto', ui.unitAuto],
                      ['s', ui.unitSec],
                      ['ms', ui.unitMs],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleUnitModeChange(mode)}
                      className={`px-2 py-0.5 transition-colors ${
                        unitMode === mode
                          ? 'bg-brand-600 text-white font-medium'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="discord-unix-input"
                type="text"
                inputMode="numeric"
                value={unixInput}
                onChange={(e) => handleUnixChange(e.target.value)}
                placeholder={ui.unixPlaceholder}
                className="input-field font-mono"
              />
              {source === 'unix' && parsed.ok && parsed.detectedUnit && unitMode === 'auto' && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {parsed.detectedUnit === 'ms' ? ui.detectedMs : ui.detectedSec}
                </p>
              )}
            </div>
          </div>

          {/* Quick presets */}
          <div className="pt-1 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 inline-flex items-center gap-1 mr-1">
                <Sparkles className="w-3.5 h-3.5" />
                {ui.presetsLabel}:
              </span>
              <button
                type="button"
                onClick={() => handlePresetOffset(0)}
                className="btn-secondary btn-sm"
              >
                {ui.presetNow}
              </button>
              <button
                type="button"
                onClick={() => handlePresetOffset(15 * 60)}
                className="btn-secondary btn-sm"
              >
                {ui.presetPlus15m}
              </button>
              <button
                type="button"
                onClick={() => handlePresetOffset(3600)}
                className="btn-secondary btn-sm"
              >
                {ui.presetPlus1h}
              </button>
              <button
                type="button"
                onClick={() => handlePresetOffset(3 * 3600)}
                className="btn-secondary btn-sm"
              >
                {ui.presetPlus3h}
              </button>
              <button
                type="button"
                onClick={handlePresetTomorrowNine}
                className="btn-secondary btn-sm"
              >
                {ui.presetTomorrow9}
              </button>
              <button
                type="button"
                onClick={() => handlePresetOffset(7 * 86400)}
                className="btn-secondary btn-sm"
              >
                {ui.presetNextWeek}
              </button>
              <button
                type="button"
                onClick={handlePresetEpoch}
                className="btn-secondary btn-sm"
              >
                {ui.presetEpoch}
              </button>
            </div>
          </div>

          {/* Error banner */}
          {errorCode && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">{ui.errors[errorCode]}</p>
                <p className="text-xs opacity-80 font-mono mt-0.5">{errorCode}</p>
              </div>
            </div>
          )}
        </div>

        {/* Resolved summary & 7 format outputs */}
        {parsed.ok && generated && generated.ok && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="card p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summaryUnix}</div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {generated.unixSeconds}
                  </code>
                  <CopyButton text={String(generated.unixSeconds)} />
                </div>
              </div>
              <div className="card p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summaryUtc}</div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="text-sm font-mono font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {generated.isoString}
                  </code>
                  <CopyButton text={generated.isoString} />
                </div>
              </div>
              <div className="card p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summaryTz}</div>
                <div className="mt-1 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {getLocalUtcOffsetLabel(parsed.date)}
                </div>
              </div>
            </div>

            {/* 7 Discord Formats Table */}
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold text-base">{ui.formatsTitle}</h2>
                <CopyButton
                  text={copyAllText}
                  label={ui.copyAll}
                  className="border border-gray-200 dark:border-gray-700"
                />
              </div>

              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {generated.entries.map((entry) => {
                  const meta = ui.styles[entry.style]
                  return (
                    <div
                      key={entry.style}
                      className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                    >
                      {/* Format badge & label */}
                      <div className="md:col-span-3 flex items-center gap-3 min-w-0">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 font-mono font-bold text-sm flex-shrink-0">
                          {entry.style}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                              {meta.label}
                            </span>
                            {entry.style === 'f' && (
                              <span className="badge bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                {ui.defaultBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {meta.hint}
                          </p>
                        </div>
                      </div>

                      {/* Discord code */}
                      <div className="md:col-span-4">
                        <code className="inline-block px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-mono text-sm select-all break-all">
                          {entry.code}
                        </code>
                      </div>

                      {/* Discord-like preview pill */}
                      <div className="md:col-span-4">
                        <span className="inline-block px-2.5 py-1 rounded bg-indigo-500/15 dark:bg-indigo-400/20 text-indigo-800 dark:text-indigo-200 text-sm font-medium">
                          {entry.preview}
                        </span>
                      </div>

                      {/* Copy action */}
                      <div className="md:col-span-1 flex md:justify-end">
                        <CopyButton
                          text={entry.code}
                          label={ui.copyBtn}
                          className="border border-gray-200 dark:border-gray-700"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Discord Message Simulation */}
            {entryMap && (
              <div className="card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-500" />
                    <h2 className="font-semibold text-sm">{ui.messagePreviewTitle}</h2>
                  </div>
                  <CopyButton
                    text={sampleMessageCode}
                    label={ui.messageCopyBtn}
                    className="border border-gray-200 dark:border-gray-700"
                  />
                </div>
                <div className="rounded-lg bg-[#313338] text-[#dbdee1] p-4 text-sm leading-relaxed">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-white">DevToolBox Bot</span>
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-[#5865f2] text-white">
                      APP
                    </span>
                    <span className="text-xs text-[#949ba4]">{entryMap.t.preview}</span>
                  </div>
                  <p>
                    {ui.messageSamplePrefix}{' '}
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-white font-medium">
                      {entryMap.F.preview}
                    </span>{' '}
                    (
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-white font-medium">
                      {entryMap.R.preview}
                    </span>
                    )
                  </p>
                </div>
                <p className="text-xs font-mono text-gray-500 dark:text-gray-400 break-all">
                  {sampleMessageCode}
                </p>
              </div>
            )}
          </>
        )}

        {/* Usage Tip */}
        <div className="card p-4 bg-gray-50/60 dark:bg-gray-900/60">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{ui.tipTitle}</h3>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {ui.tipBody}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
