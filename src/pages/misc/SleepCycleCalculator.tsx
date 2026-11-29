import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_FALL_ASLEEP_MINUTES,
  DEFAULT_WAKE_TIME,
  MAX_FALL_ASLEEP_MINUTES,
  MIN_FALL_ASLEEP_MINUTES,
  SLEEP_CYCLE_MINUTES,
  calculateSleepCycles,
  getCurrentTimeHHMM,
  type CycleRangePreset,
  type SleepCalculatorErrorCode,
  type SleepCalculatorMode,
  type SleepQualityTier,
} from '../../lib/sleepCycleCalculator'
import {
  AlarmClock,
  AlertCircle,
  BedDouble,
  Clock,
  Info,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react'

const WAKE_TIME_PRESETS = ['06:00', '06:30', '07:00', '07:30', '08:00', '08:30']
const FALL_ASLEEP_PRESETS = [0, 10, 15, 20, 30]

export default function SleepCycleCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<SleepCalculatorMode>('wake-time')
  const [wakeTimeInput, setWakeTimeInput] = useState<string>(DEFAULT_WAKE_TIME)
  const [sleepStartInput, setSleepStartInput] = useState<string>(() => getCurrentTimeHHMM())
  const [fallAsleepInput, setFallAsleepInput] = useState<string>(String(DEFAULT_FALL_ASLEEP_MINUTES))
  const [preset, setPreset] = useState<CycleRangePreset>('4-6')
  const [selectedCycle, setSelectedCycle] = useState<number | null>(null)

  const activeTimeInput = mode === 'wake-time' ? wakeTimeInput : sleepStartInput

  const parsedFallAsleep = useMemo(() => {
    const trimmed = fallAsleepInput.trim()
    if (!trimmed) return DEFAULT_FALL_ASLEEP_MINUTES
    return Number(trimmed)
  }, [fallAsleepInput])

  const result = useMemo(
    () => calculateSleepCycles(mode, activeTimeInput, parsedFallAsleep, preset),
    [mode, activeTimeInput, parsedFallAsleep, preset]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeWakeLabel: 'Calculate by Wake-Up Time',
        modeWakeDesc: 'Find ideal bedtimes for your target alarm',
        modeNowLabel: 'Sleep Now',
        modeNowDesc: 'Find best wake-up times starting from now',
        wakeTimeLabel: 'Target Wake-Up Time',
        sleepStartLabel: 'Bedtime (Defaults to Current Time)',
        useCurrentTime: 'Refresh Now',
        quickTimes: 'Quick presets',
        fallAsleepLabel: 'Time to Fall Asleep',
        minutesUnit: 'min',
        fallAsleepHint: `${MIN_FALL_ASLEEP_MINUTES}–${MAX_FALL_ASLEEP_MINUTES} min, default ${DEFAULT_FALL_ASLEEP_MINUTES} min`,
        resetDefault: 'Default 15m',
        cycleRangeLabel: 'Cycle Range',
        presetLabels: {
          '4-6': '4–6 Cycles (Standard)',
          '3-6': '3–6 Cycles',
          '1-6': '1–6 Cycles (All)',
        } as Record<CycleRangePreset, string>,
        cycleFilterLabel: 'Highlight / Filter Cycle',
        allCycles: 'All',
        cycleUnit: (c: number) => `${c} ${c === 1 ? 'Cycle' : 'Cycles'}`,
        copyAll: 'Copy Schedule',
        copySingle: 'Copy',
        resultsHeadingWake: (time: string) => `Suggested Bedtimes to Wake Up at ${time}`,
        resultsHeadingNow: (time: string) => `Suggested Wake-Up Times if Going to Bed at ${time}`,
        resultsSubheading: (fallMin: number) =>
          `Includes ${fallMin} min to fall asleep · Each sleep cycle = ${SLEEP_CYCLE_MINUTES} min`,
        tierLabels: {
          recommended: 'Recommended',
          acceptable: 'Acceptable',
          short: 'Too Short',
        } as Record<SleepQualityTier, string>,
        tierLegend: {
          recommended: 'Recommended (5–6 cycles · 7.5–9h)',
          acceptable: 'Acceptable (4 cycles · 6h)',
          short: 'Short (1–3 cycles · 1.5–4.5h)',
        } as Record<SleepQualityTier, string>,
        formatDuration: (minutes: number) => {
          const h = Math.floor(minutes / 60)
          const m = minutes % 60
          if (m === 0) return `${h}h`
          return `${h}h ${m}m`
        },
        dayOffsetLabel: (offset: number) => {
          if (offset < 0) return offset === -1 ? 'Previous night' : `${offset}d`
          if (offset > 0) return offset === 1 ? 'Next day' : `+${offset}d`
          return 'Same day'
        },
        timelineText: (bed: string, asleep: string, wake: string, fallMin: number) =>
          fallMin > 0
            ? `In bed ${bed} → Asleep ${asleep} → Wake ${wake}`
            : `Sleep ${bed} → Wake ${wake}`,
        sleepDurationLabel: 'Sleep duration',
        inBedDurationLabel: 'In bed',
        scienceTitle: '90-Minute Sleep Cycle & 7–9 Hours Guidance',
        scienceParagraphs: [
          'A complete human sleep cycle lasts roughly 90 minutes on average, progressing through light sleep, deep slow-wave sleep, and REM (rapid eye movement) dreaming sleep.',
          'Waking up at the end of a full cycle—during lighter sleep rather than deep sleep—helps minimize morning grogginess (sleep inertia) and leaves you feeling more refreshed.',
          'For most healthy adults, 7 to 9 hours of sleep per night (5 to 6 complete cycles) is recommended. 4 cycles (6 hours) can work occasionally, while 1–3 cycles (1.5–4.5 hours) is short and insufficient for full nightly recovery.',
        ],
        noteTitle: 'Reference Note',
        noteText:
          'Individual cycle length varies slightly (typically 80–110 minutes). All calculations run locally in your browser.',
        errors: {
          invalid_time: 'Please enter a valid 24-hour time (HH:mm, e.g. 07:00).',
          invalid_fall_asleep: `Fall-asleep time must be a whole number between ${MIN_FALL_ASLEEP_MINUTES} and ${MAX_FALL_ASLEEP_MINUTES} minutes.`,
        } as Record<SleepCalculatorErrorCode, string>,
        summaryHeader: 'Sleep Cycle Schedule',
        summaryModeWake: 'Target Wake-Up Time',
        summaryModeNow: 'Bedtime',
        summaryFallAsleep: 'Time to Fall Asleep',
      }
    }

    if (language === 'ja-JP') {
      return {
        modeWakeLabel: '起床時刻から逆算',
        modeWakeDesc: '目標の起床時刻に合わせた就寝時刻を提案',
        modeNowLabel: '今から寝る場合',
        modeNowDesc: '現在時刻から起きやすい起床時刻を提案',
        wakeTimeLabel: '目標の起床時刻',
        sleepStartLabel: '就寝時刻（デフォルトは現在時刻）',
        useCurrentTime: '現在時刻を取得',
        quickTimes: 'よく使う時刻',
        fallAsleepLabel: '入眠までの時間',
        minutesUnit: '分',
        fallAsleepHint: `${MIN_FALL_ASLEEP_MINUTES}〜${MAX_FALL_ASLEEP_MINUTES} 分、標準 ${DEFAULT_FALL_ASLEEP_MINUTES} 分`,
        resetDefault: '標準 15分',
        cycleRangeLabel: 'サイクル表示範囲',
        presetLabels: {
          '4-6': '4〜6 サイクル（標準）',
          '3-6': '3〜6 サイクル',
          '1-6': '1〜6 サイクル（全て）',
        } as Record<CycleRangePreset, string>,
        cycleFilterLabel: 'サイクル数で絞り込み',
        allCycles: 'すべて',
        cycleUnit: (c: number) => `${c} サイクル`,
        copyAll: '結果をコピー',
        copySingle: 'コピー',
        resultsHeadingWake: (time: string) => `${time} に起きるためのおすすめ就寝時刻`,
        resultsHeadingNow: (time: string) => `${time} に就寝する場合のおすすめ起床時刻`,
        resultsSubheading: (fallMin: number) =>
          `入眠時間 ${fallMin} 分を含む · 1 サイクル = ${SLEEP_CYCLE_MINUTES} 分`,
        tierLabels: {
          recommended: 'おすすめ',
          acceptable: '許容範囲',
          short: '短すぎ',
        } as Record<SleepQualityTier, string>,
        tierLegend: {
          recommended: 'おすすめ（5〜6サイクル · 7.5〜9時間）',
          acceptable: '許容範囲（4サイクル · 6時間）',
          short: '短すぎ（1〜3サイクル · 1.5〜4.5時間）',
        } as Record<SleepQualityTier, string>,
        formatDuration: (minutes: number) => {
          const h = Math.floor(minutes / 60)
          const m = minutes % 60
          if (m === 0) return `${h}時間`
          return `${h}時間${m}分`
        },
        dayOffsetLabel: (offset: number) => {
          if (offset < 0) return offset === -1 ? '前夜' : `${offset}日`
          if (offset > 0) return offset === 1 ? '翌日' : `+${offset}日`
          return '当日'
        },
        timelineText: (bed: string, asleep: string, wake: string, fallMin: number) =>
          fallMin > 0
            ? `就寝 ${bed} → 入眠 ${asleep} → 起床 ${wake}`
            : `入眠 ${bed} → 起床 ${wake}`,
        sleepDurationLabel: '睡眠時間',
        inBedDurationLabel: '在床時間',
        scienceTitle: '90分睡眠サイクルと成人の推奨睡眠時間（7〜9時間）',
        scienceParagraphs: [
          '人の睡眠は、ノンレム睡眠（浅い眠り・深い眠り）とレム睡眠を組み合わせた約90分のサイクルを繰り返します。',
          '深い睡眠の途中で無理に起きると強い眠気（睡眠慣性）が残りやすいため、サイクルの区切りとなる浅い睡眠のタイミングで目覚めるとすっきり起きやすくなります。',
          '成人の理想的な睡眠時間は 7〜9 時間（5〜6 サイクル）とされています。4 サイクル（6 時間）は一時的な許容ライン、1〜3 サイクル（1.5〜4.5 時間）は睡眠不足になりやすい短い睡眠です。',
        ],
        noteTitle: '参考メモ',
        noteText:
          '睡眠サイクルの長さには個人差（目安 80〜110 分）があります。計算はすべてブラウザ内でローカルに完結します。',
        errors: {
          invalid_time: '正しい 24 時間形式の時刻を入力してください（例: 07:00）。',
          invalid_fall_asleep: `入眠までの時間は ${MIN_FALL_ASLEEP_MINUTES}〜${MAX_FALL_ASLEEP_MINUTES} の整数で入力してください。`,
        } as Record<SleepCalculatorErrorCode, string>,
        summaryHeader: '睡眠サイクル計算結果',
        summaryModeWake: '目標起床時刻',
        summaryModeNow: '就寝時刻',
        summaryFallAsleep: '入眠までの時間',
      }
    }

    return {
      modeWakeLabel: '按起床时间推算',
      modeWakeDesc: '输入期望起床时间，反推最佳入睡时间',
      modeNowLabel: '按现在入睡推算',
      modeNowDesc: '从当前时间起算，推算最佳起床时间',
      wakeTimeLabel: '期望起床时间',
      sleepStartLabel: '准备入睡时间（默认当前时间）',
      useCurrentTime: '刷新当前时间',
      quickTimes: '快捷选择',
      fallAsleepLabel: '入睡所需时间',
      minutesUnit: '分钟',
      fallAsleepHint: `${MIN_FALL_ASLEEP_MINUTES}–${MAX_FALL_ASLEEP_MINUTES} 分钟，默认 ${DEFAULT_FALL_ASLEEP_MINUTES} 分钟`,
      resetDefault: '默认 15 分钟',
      cycleRangeLabel: '周期范围切换',
      presetLabels: {
        '4-6': '4–6 个周期（标准）',
        '3-6': '3–6 个周期',
        '1-6': '1–6 个周期（全部）',
      } as Record<CycleRangePreset, string>,
      cycleFilterLabel: '指定周期数',
      allCycles: '全部',
      cycleUnit: (c: number) => `${c} 个周期`,
      copyAll: '一键复制结果',
      copySingle: '复制',
      resultsHeadingWake: (time: string) => `若想在 ${time} 起床，建议上床时间`,
      resultsHeadingNow: (time: string) => `若在 ${time} 准备入睡，建议起床时间`,
      resultsSubheading: (fallMin: number) =>
        `已计入 ${fallMin} 分钟入睡缓冲 · 每个完整周期约 ${SLEEP_CYCLE_MINUTES} 分钟`,
      tierLabels: {
        recommended: '推荐',
        acceptable: '可接受',
        short: '偏短',
      } as Record<SleepQualityTier, string>,
      tierLegend: {
        recommended: '推荐（5–6 周期 · 7.5–9 小时）',
        acceptable: '可接受（4 周期 · 6 小时）',
        short: '偏短（1–3 周期 · 1.5–4.5 小时）',
      } as Record<SleepQualityTier, string>,
      formatDuration: (minutes: number) => {
        const h = Math.floor(minutes / 60)
        const m = minutes % 60
        if (m === 0) return `${h} 小时`
        return `${h} 小时 ${m} 分钟`
      },
      dayOffsetLabel: (offset: number) => {
        if (offset < 0) return offset === -1 ? '前一晚' : `${offset} 天`
        if (offset > 0) return offset === 1 ? '次日' : `+${offset} 天`
        return '当天'
      },
      timelineText: (bed: string, asleep: string, wake: string, fallMin: number) =>
        fallMin > 0
          ? `${bed} 上床 → ${asleep} 入睡 → ${wake} 起床`
          : `${bed} 入睡 → ${wake} 起床`,
      sleepDurationLabel: '实际睡眠',
      inBedDurationLabel: '在床时长',
      scienceTitle: '90 分钟睡眠周期原理与成年人 7–9 小时睡眠建议',
      scienceParagraphs: [
        '人类的睡眠并非均匀静止，而是以约 90 分钟为一个周期循环交替，每个周期依次经历浅睡眠、深度慢波睡眠与快速眼动（REM）睡眠阶段。',
        '若在深睡期被闹钟强行唤醒，容易出现明显的昏沉感（睡眠惯性）；而在一个完整周期结束、处于浅睡过渡期醒来，精力往往更清醒。',
        '世界卫生组织与睡眠医学会建议成年人每晚保持 7–9 小时睡眠（约 5–6 个完整周期）。4 个周期（6 小时）适合临时应急，1–3 个周期（1.5–4.5 小时）属于偏短睡眠，长期如此易造成睡眠债累积。',
      ],
      noteTitle: '参考说明',
      noteText:
        '个人睡眠周期通常在 80–110 分钟之间微幅波动，90 分钟为平均参考值。所有计算均在本地完成，不上传任何数据。',
      errors: {
        invalid_time: '请输入有效的 24 小时制时间（格式 HH:mm，如 07:00）。',
        invalid_fall_asleep: `入睡耗时需为 ${MIN_FALL_ASLEEP_MINUTES}–${MAX_FALL_ASLEEP_MINUTES} 分钟之间的整数。`,
      } as Record<SleepCalculatorErrorCode, string>,
      summaryHeader: '睡眠周期计算结果',
      summaryModeWake: '期望起床时间',
      summaryModeNow: '准备入睡时间',
      summaryFallAsleep: '入睡所需时间',
    }
  }, [language])

  const handleModeChange = (nextMode: SleepCalculatorMode) => {
    setMode(nextMode)
    if (nextMode === 'sleep-now') {
      setSleepStartInput(getCurrentTimeHHMM())
    }
  }

  const handleTimeChange = (value: string) => {
    if (mode === 'wake-time') {
      setWakeTimeInput(value)
    } else {
      setSleepStartInput(value)
    }
  }

  const handlePresetChange = (nextPreset: CycleRangePreset) => {
    setPreset(nextPreset)
    setSelectedCycle(null)
  }

  const displayedOptions = useMemo(() => {
    if (!result.ok) return []
    if (selectedCycle === null) return result.options
    const filtered = result.options.filter(o => o.cycles === selectedCycle)
    return filtered.length > 0 ? filtered : result.options
  }, [result, selectedCycle])

  const sliderFallAsleepValue = useMemo(() => {
    if (!Number.isFinite(parsedFallAsleep)) return DEFAULT_FALL_ASLEEP_MINUTES
    return Math.min(MAX_FALL_ASLEEP_MINUTES, Math.max(MIN_FALL_ASLEEP_MINUTES, Math.round(parsedFallAsleep)))
  }, [parsedFallAsleep])

  const copySummaryText = useMemo(() => {
    if (!result.ok) return ''
    const modeLabel = result.mode === 'wake-time' ? ui.summaryModeWake : ui.summaryModeNow
    const lines = displayedOptions.map(opt => {
      const tier = ui.tierLabels[opt.tier]
      const dur = ui.formatDuration(opt.sleepDurationMinutes)
      const offsetStr = ui.dayOffsetLabel(opt.dayOffset)
      return `  - ${opt.targetTime.formatted} (${offsetStr}) | ${ui.cycleUnit(opt.cycles)} | ${dur} [${tier}]`
    })
    return [
      ui.summaryHeader,
      `${modeLabel}: ${result.anchorTime.formatted}`,
      `${ui.summaryFallAsleep}: ${result.fallAsleepMinutes} ${ui.minutesUnit}`,
      ...lines,
    ].join('\n')
  }, [result, displayedOptions, ui])

  const getCardStyle = (tier: SleepQualityTier) => {
    switch (tier) {
      case 'recommended':
        return {
          card: 'border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/30',
          badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
          time: 'text-emerald-700 dark:text-emerald-300',
          dot: 'bg-emerald-500',
        }
      case 'acceptable':
        return {
          card: 'border-amber-300 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/25',
          badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
          time: 'text-amber-700 dark:text-amber-300',
          dot: 'bg-amber-500',
        }
      case 'short':
        return {
          card: 'border-rose-300 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/25',
          badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/70 dark:text-rose-300 border-rose-200 dark:border-rose-800',
          time: 'text-rose-700 dark:text-rose-300',
          dot: 'bg-rose-500',
        }
    }
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Mode Switch & Copy Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700/80">
            <button
              type="button"
              onClick={() => handleModeChange('wake-time')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'wake-time'
                  ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <AlarmClock className="w-4 h-4" />
              <span>{ui.modeWakeLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('sleep-now')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'sleep-now'
                  ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>{ui.modeNowLabel}</span>
            </button>
          </div>

          <CopyButton
            text={copySummaryText}
            label={ui.copyAll}
            className="border border-gray-200 dark:border-gray-700"
          />
        </div>

        {/* Input Configuration Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Time Selector */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="sleep-time-input"
                  className="label text-xs flex items-center gap-1.5 mb-0"
                >
                  {mode === 'wake-time' ? (
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                  ) : (
                    <BedDouble className="w-3.5 h-3.5 text-indigo-500" />
                  )}
                  <span>{mode === 'wake-time' ? ui.wakeTimeLabel : ui.sleepStartLabel}</span>
                </label>

                {mode === 'sleep-now' && (
                  <button
                    type="button"
                    onClick={() => setSleepStartInput(getCurrentTimeHHMM())}
                    className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{ui.useCurrentTime}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="sleep-time-input"
                  type="time"
                  value={activeTimeInput}
                  onChange={e => handleTimeChange(e.target.value)}
                  className="input-field font-mono text-base sm:text-lg font-semibold flex-1"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">
                  {ui.quickTimes}:
                </span>
                {(mode === 'wake-time'
                  ? WAKE_TIME_PRESETS
                  : ['22:00', '22:30', '23:00', '23:30', '00:00', '00:30']
                ).map(presetTime => (
                  <button
                    key={presetTime}
                    type="button"
                    onClick={() => handleTimeChange(presetTime)}
                    className={`px-2 py-0.5 rounded-md text-xs font-mono border transition-colors ${
                      activeTimeInput === presetTime
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {presetTime}
                  </button>
                ))}
              </div>
            </div>

            {/* Fall Asleep Latency */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="fall-asleep-input"
                  className="label text-xs flex items-center gap-1.5 mb-0"
                >
                  <Clock className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.fallAsleepLabel}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setFallAsleepInput(String(DEFAULT_FALL_ASLEEP_MINUTES))}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{ui.resetDefault}</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  aria-label={ui.fallAsleepLabel}
                  type="range"
                  min={MIN_FALL_ASLEEP_MINUTES}
                  max={60}
                  step={1}
                  value={Math.min(60, sliderFallAsleepValue)}
                  onChange={e => setFallAsleepInput(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    id="fall-asleep-input"
                    type="number"
                    min={MIN_FALL_ASLEEP_MINUTES}
                    max={MAX_FALL_ASLEEP_MINUTES}
                    step={1}
                    value={fallAsleepInput}
                    onChange={e => setFallAsleepInput(e.target.value)}
                    className="input-field font-mono text-sm w-20 text-center"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.minutesUnit}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.fallAsleepHint}
                </span>
                <div className="flex items-center gap-1">
                  {FALL_ASLEEP_PRESETS.map(mins => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setFallAsleepInput(String(mins))}
                      className={`px-2 py-0.5 rounded-md text-xs font-mono border transition-colors ${
                        Number(fallAsleepInput) === mins
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Cycle Range & Specific Cycle Filter */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.cycleRangeLabel}:
              </span>
              {(['4-6', '3-6', '1-6'] as CycleRangePreset[]).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePresetChange(p)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    preset === p
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                  }`}
                >
                  {ui.presetLabels[p]}
                </button>
              ))}
            </div>

            {result.ok && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-0.5">
                  {ui.cycleFilterLabel}:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCycle(null)}
                  className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors ${
                    selectedCycle === null
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {ui.allCycles}
                </button>
                {result.options.map(opt => (
                  <button
                    key={opt.cycles}
                    type="button"
                    onClick={() =>
                      setSelectedCycle(prev => (prev === opt.cycles ? null : opt.cycles))
                    }
                    className={`px-2 py-1 rounded-md text-xs font-mono border transition-colors ${
                      selectedCycle === opt.cycles
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {opt.cycles}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Error Display */}
        {'error' in result && (
          <div
            role="alert"
            className="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{ui.errors[result.error]}</span>
          </div>
        )}

        {/* Results Section */}
        {result.ok && (
          <div className="card p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-500 shrink-0" />
                  <span>
                    {result.mode === 'wake-time'
                      ? ui.resultsHeadingWake(result.anchorTime.formatted)
                      : ui.resultsHeadingNow(result.anchorTime.formatted)}
                  </span>
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {ui.resultsSubheading(result.fallAsleepMinutes)}
                </p>
              </div>

              {/* Tier Color Legend */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>{ui.tierLegend.recommended}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span>{ui.tierLegend.acceptable}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span>{ui.tierLegend.short}</span>
                </span>
              </div>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {displayedOptions.map(opt => {
                const style = getCardStyle(opt.tier)
                const durationLabel = ui.formatDuration(opt.sleepDurationMinutes)
                const inBedLabel = ui.formatDuration(opt.totalInBedMinutes)
                const offsetText = ui.dayOffsetLabel(opt.dayOffset)

                return (
                  <div
                    key={opt.cycles}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-shadow hover:shadow-sm ${style.card}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                          <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                            {ui.cycleUnit(opt.cycles)}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className={`text-3xl font-bold font-mono tracking-tight ${style.time}`}>
                            {opt.targetTime.formatted}
                          </span>
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {offsetText}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${style.badge}`}
                      >
                        {ui.tierLabels[opt.tier]}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300 pt-2 border-t border-black/5 dark:border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {ui.sleepDurationLabel}: <strong className="font-mono">{durationLabel}</strong>
                        </span>
                        {result.fallAsleepMinutes > 0 && (
                          <span className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.inBedDurationLabel} {inBedLabel}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400 truncate">
                          {ui.timelineText(
                            result.mode === 'wake-time'
                              ? opt.targetTime.formatted
                              : result.anchorTime.formatted,
                            opt.sleepStartTime.formatted,
                            opt.wakeUpTime.formatted,
                            result.fallAsleepMinutes
                          )}
                        </span>
                        <CopyButton
                          text={`${opt.targetTime.formatted} (${ui.cycleUnit(opt.cycles)}, ${durationLabel})`}
                          label={ui.copySingle}
                          className="shrink-0"
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Science & Adult Sleep Recommendation Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Info className="w-4 h-4 text-brand-500 shrink-0" />
            <span>{ui.scienceTitle}</span>
          </h2>
          <div className="space-y-2 text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {ui.scienceParagraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
            <strong className="font-medium">{ui.noteTitle}: </strong>
            {ui.noteText}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
