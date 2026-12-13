import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BIORHYTHM_CYCLES,
  DEFAULT_BIRTH_DATE,
  addDaysISO,
  calculateBiorhythm,
  computeCycleSine,
  getTodayISO,
  getWeekdayLabel,
  type BiorhythmCycleId,
  type BiorhythmErrorCode,
  type BiorhythmPhase,
  type BiorhythmPoint,
  type BiorhythmResult,
} from '../../lib/biorhythmCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Brain,
  Calendar,
  Heart,
  Info,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react'

const CYCLE_ICONS: Record<BiorhythmCycleId, typeof Activity> = {
  physical: Zap,
  emotional: Heart,
  intellectual: Brain,
}

function formatSignedPercent(val: number): string {
  if (val === 0) return '0.0%'
  const sign = val > 0 ? '+' : '−'
  return `${sign}${Math.abs(val).toFixed(1)}%`
}

export default function BiorhythmCalculator() {
  const { language } = useI18n()
  const todayIso = useMemo(() => getTodayISO(), [])

  const [birthDate, setBirthDate] = useState<string>(DEFAULT_BIRTH_DATE)
  const [targetDate, setTargetDate] = useState<string>(todayIso)
  const [visibleCycles, setVisibleCycles] = useState<Record<BiorhythmCycleId, boolean>>({
    physical: true,
    emotional: true,
    intellectual: true,
  })
  const [showComposite, setShowComposite] = useState<boolean>(false)
  const [hoveredOffset, setHoveredOffset] = useState<number | null>(null)
  const [showAllDays, setShowAllDays] = useState<boolean>(false)

  const result = useMemo(
    () => calculateBiorhythm(birthDate, targetDate, todayIso),
    [birthDate, targetDate, todayIso]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerBannerTitle: 'Entertainment Only · No Scientific Evidence',
        inputTitle: 'Birth Date & Target Date',
        birthDateLabel: 'Birth Date',
        targetDateLabel: 'Target Date (Defaults to Today)',
        birthPresetsLabel: 'Sample Birth Dates',
        birthPresets: [
          { label: '1990-01-01', value: '1990-01-01' },
          { label: '1995-06-15', value: '1995-06-15' },
          { label: '2000-02-29 (Leap)', value: '2000-02-29' },
          { label: '23 Days Ago', value: addDaysISO(todayIso, -23) },
        ],
        targetPresetsLabel: 'Quick Target Date',
        targetPresets: [
          { label: 'Today', value: todayIso },
          { label: '+7 Days', value: addDaysISO(todayIso, 7) },
          { label: '+14 Days', value: addDaysISO(todayIso, 14) },
          { label: '+30 Days', value: addDaysISO(todayIso, 30) },
        ],
        reset: 'Reset',
        copyReport: 'Copy Report',
        daysLivedLabel: 'Days Since Birth',
        daysUnit: 'days',
        targetSummaryLabel: 'Target Date',
        compositeLabel: '3-Cycle Average',
        criticalStatusLabel: 'Critical Watch',
        criticalNone: 'None today',
        criticalCount: (n: number) =>
          n >= 2 ? `${n} Critical Overlap` : '1 Critical Cycle',
        cycleNames: {
          physical: 'Physical',
          emotional: 'Emotional',
          intellectual: 'Intellectual',
        } as Record<BiorhythmCycleId, string>,
        cyclePeriodUnit: (p: number) => `${p}-day cycle`,
        cycleDayLabel: (day: number, period: number) => `Day ${day} of ${period}`,
        phaseLabels: {
          high: 'High Phase',
          low: 'Low Phase',
          critical: 'Critical Day',
        } as Record<BiorhythmPhase, string>,
        peakBadge: 'Peak Max',
        troughBadge: 'Trough Min',
        nextPeakLabel: 'Next Peak',
        nextTroughLabel: 'Next Trough',
        nextCriticalLabel: 'Next Critical',
        daysAway: (d: number) => (d === 1 ? 'in 1 day' : `in ${d} days`),
        chartTitle: '30-Day Biorhythm Sine Curves',
        chartSubtitle:
          'Classic 23 / 28 / 33-day sine waves · Hover or tap points to inspect daily values',
        todayMarker: 'Today',
        targetMarker: 'Target',
        compositeName: 'Average',
        inspectHint: 'Hover over the chart to inspect a specific day',
        tableTitle: 'Future 30-Day Forecast Data',
        tableShowAll: 'Show all 31 days',
        tableShowCompact: 'Show first 10 days',
        colDate: 'Date',
        colDaysLived: 'Days Lived',
        colNotes: 'Highlights',
        noteToday: 'Today',
        noteTarget: 'Target',
        noteCritical: (names: string) => `Critical: ${names}`,
        theoryTitle: 'About the Classic Biorhythm Model',
        theoryItems: [
          'Physical (23-day cycle): hypothetically linked to stamina, strength, and coordination.',
          'Emotional (28-day cycle): hypothetically linked to mood, sensitivity, and creativity.',
          'Intellectual (33-day cycle): hypothetically linked to analytical focus, memory, and alertness.',
          'Critical days occur near the 0% baseline crossings (within ±15% of zero), while peak and trough days are the positive and negative extremes.',
        ],
        errors: {
          empty_birth: 'Please enter your birth date.',
          invalid_birth: 'Please enter a valid Gregorian birth date (YYYY-MM-DD).',
          invalid_target: 'Please enter a valid Gregorian target date (YYYY-MM-DD).',
          birth_in_future: 'Birth date cannot be in the future (later than today).',
          birth_after_target: 'Birth date cannot be later than the target date.',
        } as Record<BiorhythmErrorCode, string>,
        reportTitle: 'Biorhythm Calculation Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerBannerTitle: '娯楽・参考専用 · 科学的・医学的根拠はありません',
        inputTitle: '生年月日と基準日',
        birthDateLabel: '生年月日',
        targetDateLabel: '対象日（デフォルトは今日）',
        birthPresetsLabel: 'サンプル生年月日',
        birthPresets: [
          { label: '1990-01-01', value: '1990-01-01' },
          { label: '1995-06-15', value: '1995-06-15' },
          { label: '2000-02-29 (うるう日)', value: '2000-02-29' },
          { label: '23日前', value: addDaysISO(todayIso, -23) },
        ],
        targetPresetsLabel: '対象日クイック選択',
        targetPresets: [
          { label: '今日', value: todayIso },
          { label: '+7日', value: addDaysISO(todayIso, 7) },
          { label: '+14日', value: addDaysISO(todayIso, 14) },
          { label: '+30日', value: addDaysISO(todayIso, 30) },
        ],
        reset: 'リセット',
        copyReport: '結果をコピー',
        daysLivedLabel: '生後経過日数',
        daysUnit: '日',
        targetSummaryLabel: '対象日',
        compositeLabel: '3周期平均',
        criticalStatusLabel: '要注意日',
        criticalNone: '該当なし',
        criticalCount: (n: number) =>
          n >= 2 ? `${n}重要注意日` : '1周期要注意日',
        cycleNames: {
          physical: '身体 (P)',
          emotional: '感情 (E)',
          intellectual: '知性 (I)',
        } as Record<BiorhythmCycleId, string>,
        cyclePeriodUnit: (p: number) => `${p}日周期`,
        cycleDayLabel: (day: number, period: number) => `周期 ${day} / ${period} 日目`,
        phaseLabels: {
          high: '好調期',
          low: '低調期',
          critical: '要注意日',
        } as Record<BiorhythmPhase, string>,
        peakBadge: '最高値',
        troughBadge: '最低値',
        nextPeakLabel: '次の最高値',
        nextTroughLabel: '次の最低値',
        nextCriticalLabel: '次の要注意日',
        daysAway: (d: number) => `${d}日後`,
        chartTitle: '今後30日間のバイオリズム曲線',
        chartSubtitle: '身体23日・感情28日・知性33日の正弦波 · ポイントに触れて各日の値を確認',
        todayMarker: '今日',
        targetMarker: '対象日',
        compositeName: '平均',
        inspectHint: 'グラフ上のポイントにカーソルを合わせると詳細を表示します',
        tableTitle: '今後30日間の日別データ',
        tableShowAll: '全31日を表示',
        tableShowCompact: '最初の10日を表示',
        colDate: '日付',
        colDaysLived: '経過日数',
        colNotes: '状態',
        noteToday: '今日',
        noteTarget: '対象日',
        noteCritical: (names: string) => `要注意: ${names}`,
        theoryTitle: '古典的バイオリズムモデルについて',
        theoryItems: [
          '身体バイオリズム（23日周期）：体力・持久力・身体調子に関連するとされる周期です。',
          '感情バイオリズム（28日周期）：気分・感受性・創造性に関連するとされる周期です。',
          '知性バイオリズム（33日周期）：集中力・記憶力・論理思考に関連するとされる周期です。',
          '0% 付近（±15%未満）を通過する日は「要注意日（クリティカルデー）」、+100% 付近を最高値、-100% 付近を最低値として表示しています。',
        ],
        errors: {
          empty_birth: '生年月日を入力してください。',
          invalid_birth: '有効な西暦の生年月日を入力してください（YYYY-MM-DD）。',
          invalid_target: '有効な西暦の対象日を入力してください（YYYY-MM-DD）。',
          birth_in_future: '生年月日に未来の日付は指定できません。',
          birth_after_target: '生年月日は対象日より前の日付にしてください。',
        } as Record<BiorhythmErrorCode, string>,
        reportTitle: 'バイオリズム計算レポート',
      }
    }

    return {
      disclaimerBannerTitle: '仅供娱乐参考 · 缺乏科学依据',
      inputTitle: '出生日期与目标日期',
      birthDateLabel: '出生日期',
      targetDateLabel: '目标日期（默认今天）',
      birthPresetsLabel: '快捷出生日期',
      birthPresets: [
        { label: '1990-01-01', value: '1990-01-01' },
        { label: '1995-06-15', value: '1995-06-15' },
        { label: '2000-02-29 (闰日)', value: '2000-02-29' },
        { label: '23 天前', value: addDaysISO(todayIso, -23) },
      ],
      targetPresetsLabel: '目标日期快捷选择',
      targetPresets: [
        { label: '今天', value: todayIso },
        { label: '+7 天', value: addDaysISO(todayIso, 7) },
        { label: '+14 天', value: addDaysISO(todayIso, 14) },
        { label: '+30 天', value: addDaysISO(todayIso, 30) },
      ],
      reset: '重置',
      copyReport: '复制报告',
      daysLivedLabel: '已出生天数',
      daysUnit: '天',
      targetSummaryLabel: '测算日期',
      compositeLabel: '三周期均值',
      criticalStatusLabel: '临界日状态',
      criticalNone: '今日无临界',
      criticalCount: (n: number) =>
        n >= 2 ? `${n} 重临界日` : '1 项处于临界',
      cycleNames: {
        physical: '体力节律',
        emotional: '情绪节律',
        intellectual: '智力节律',
      } as Record<BiorhythmCycleId, string>,
      cyclePeriodUnit: (p: number) => `${p} 天周期`,
      cycleDayLabel: (day: number, period: number) => `周期第 ${day} / ${period} 天`,
      phaseLabels: {
        high: '高峰期',
        low: '低谷期',
        critical: '临界日',
      } as Record<BiorhythmPhase, string>,
      peakBadge: '极值高峰日',
      troughBadge: '极值低谷日',
      nextPeakLabel: '下一高峰日',
      nextTroughLabel: '下一低谷日',
      nextCriticalLabel: '下一临界日',
      daysAway: (d: number) => `${d} 天后`,
      chartTitle: '未来 30 天三周期 SVG 曲线图',
      chartSubtitle: '经典 23 / 28 / 33 天正弦曲线 · 悬停或点击日期点查看当日数值',
      todayMarker: '今天',
      targetMarker: '目标日',
      compositeName: '综合均值',
      inspectHint: '将鼠标悬停在曲线日期点上可查看对应日期的详细百分比',
      tableTitle: '未来 30 天逐日节律明细',
      tableShowAll: '展开全部 31 天',
      tableShowCompact: '仅看前 10 天',
      colDate: '日期',
      colDaysLived: '生存天数',
      colNotes: '状态标注',
      noteToday: '今天',
      noteTarget: '目标日',
      noteCritical: (names: string) => `临界: ${names}`,
      theoryTitle: '经典生物节律模型说明',
      theoryItems: [
        '体力节律（23 天周期）：假说中与体能、耐力、协调性相关的周期。',
        '情绪节律（28 天周期）：假说中与心情波动、感受力、创造力相关的周期。',
        '智力节律（33 天周期）：假说中与专注力、记忆力、逻辑分析相关的周期。',
        '当周期曲线接近 0% 基准线（绝对值 < 15%）时标记为“临界日”，+100% 附近为高峰极值日，-100% 附近为低谷极值日。',
      ],
      errors: {
        empty_birth: '请输入出生日期。',
        invalid_birth: '请输入有效的公历出生日期（YYYY-MM-DD）。',
        invalid_target: '请输入有效的公历目标日期（YYYY-MM-DD）。',
        birth_in_future: '出生日期不能晚于今天。',
        birth_after_target: '出生日期不能晚于目标测算日期。',
      } as Record<BiorhythmErrorCode, string>,
      reportTitle: '生物节律测算报告',
    }
  }, [language, todayIso])

  const reportText = useMemo(() => {
    if (!result.ok) return ''
    const r: BiorhythmResult = result
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.birthDateLabel}: ${r.birth.iso} (${getWeekdayLabel(r.birth.dayOfWeek, language)})`,
      `${ui.targetSummaryLabel}: ${r.target.iso} (${getWeekdayLabel(r.target.dayOfWeek, language)})`,
      `${ui.daysLivedLabel}: ${r.daysLived.toLocaleString()} ${ui.daysUnit}`,
      `${ui.compositeLabel}: ${formatSignedPercent(r.compositePercentage)}`,
      '',
      ...r.cycleList.map(c => {
        const name = ui.cycleNames[c.id]
        const phase = ui.phaseLabels[c.phase]
        return [
          `[${name} · ${c.period}d] ${formatSignedPercent(c.percentage)} (${phase})`,
          `  - ${ui.nextPeakLabel}: ${c.nextPeak.date.iso} (${ui.daysAway(c.nextPeak.daysUntil)})`,
          `  - ${ui.nextTroughLabel}: ${c.nextTrough.date.iso} (${ui.daysAway(c.nextTrough.daysUntil)})`,
          `  - ${ui.nextCriticalLabel}: ${c.nextCritical.date.iso} (${ui.daysAway(c.nextCritical.daysUntil)})`,
        ].join('\n')
      }),
      '',
      `※ ${r.disclaimer[language]}`,
    ]
    return lines.join('\n')
  }, [result, ui, language])

  const handleReset = () => {
    setBirthDate(DEFAULT_BIRTH_DATE)
    setTargetDate(todayIso)
    setHoveredOffset(null)
    setVisibleCycles({ physical: true, emotional: true, intellectual: true })
  }

  const toggleCycle = (id: BiorhythmCycleId) => {
    setVisibleCycles(prev => {
      const next = { ...prev, [id]: !prev[id] }
      if (!next.physical && !next.emotional && !next.intellectual) {
        return prev
      }
      return next
    })
  }

  const inspectedPoint: BiorhythmPoint | null = useMemo(() => {
    if (!result.ok) return null
    if (hoveredOffset === null) {
      return result.chartCurve.find(p => p.offset === 0) ?? null
    }
    return result.chartCurve.find(p => p.offset === hoveredOffset) ?? null
  }, [result, hoveredOffset])

  const displayedTableRows = useMemo(() => {
    if (!result.ok) return []
    return showAllDays ? result.futureCurve : result.futureCurve.slice(0, 10)
  }, [result, showAllDays])

  const calcError: BiorhythmErrorCode | null =
    'error' in result ? result.error : null

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Prominent Entertainment / Non-Scientific Disclaimer */}
        <div className="card p-4 border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              {ui.disclaimerBannerTitle}
            </div>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              {result.ok ? result.disclaimer[language] : ''}
              {!result.ok &&
                (language === 'en-US'
                  ? 'For entertainment only — no scientific evidence: Classic 23/28/33-day biorhythms are a pseudoscientific hypothesis unsupported by medical or statistical evidence.'
                  : language === 'ja-JP'
                    ? '娯楽・参考専用（科学的根拠なし）：古典的バイオリズム理論は医学的・統計的根拠のない仮説です。'
                    : '仅供娱乐参考，缺乏科学依据：经典生物节律（体力 23 天、情绪 28 天、智力 33 天）属于假说，尚无现代医学或统计学实证支持。')}
            </p>
          </div>
        </div>

        {/* Input & Presets Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold">{ui.inputTitle}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.reset}</span>
              </button>
              <CopyButton text={reportText} label={ui.copyReport} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Birth Date */}
            <div className="space-y-2.5">
              <label htmlFor="bio-birth-date" className="label text-xs">
                {ui.birthDateLabel}
              </label>
              <input
                id="bio-birth-date"
                type="date"
                value={birthDate}
                max={todayIso}
                onChange={e => setBirthDate(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'empty_birth' ||
                  calcError === 'invalid_birth' ||
                  calcError === 'birth_in_future'
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : ''
                }`}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-gray-400 dark:text-gray-500 mr-1">
                  {ui.birthPresetsLabel}:
                </span>
                {ui.birthPresets.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setBirthDate(preset.value)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                      birthDate === preset.value
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Date */}
            <div className="space-y-2.5">
              <label htmlFor="bio-target-date" className="label text-xs">
                {ui.targetDateLabel}
              </label>
              <input
                id="bio-target-date"
                type="date"
                value={targetDate}
                onChange={e => setTargetDate(e.target.value)}
                className={`input-field font-mono ${
                  calcError === 'invalid_target' ||
                  calcError === 'birth_after_target'
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : ''
                }`}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-gray-400 dark:text-gray-500 mr-1">
                  {ui.targetPresetsLabel}:
                </span>
                {ui.targetPresets.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTargetDate(preset.value)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                      targetDate === preset.value
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {calcError && (
            <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errors[calcError]}</span>
            </div>
          )}
        </div>

        {result.ok && (
          <>
            {/* Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.daysLivedLabel}
                </div>
                <div className="text-xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {result.daysLived.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                    {ui.daysUnit}
                  </span>
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.targetSummaryLabel}
                </div>
                <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.target.iso}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {getWeekdayLabel(result.target.dayOfWeek, language)}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.compositeLabel}
                </div>
                <div
                  className={`text-xl font-extrabold font-mono ${
                    result.compositePercentage > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : result.compositePercentage < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {formatSignedPercent(result.compositePercentage)}
                </div>
              </div>

              <div className="card p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.criticalStatusLabel}
                </div>
                {result.criticalCyclesToday.length > 0 ? (
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {ui.criticalCount(result.criticalCyclesToday.length)}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {result.criticalCyclesToday
                        .map(id => ui.cycleNames[id])
                        .join(' · ')}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {ui.criticalNone}
                  </div>
                )}
              </div>
            </div>

            {/* 3 Cycle Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {result.cycleList.map(cycle => {
                const Icon = CYCLE_ICONS[cycle.id]
                const phaseStyle =
                  cycle.phase === 'critical'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : cycle.phase === 'high'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'

                const barPercent = Math.abs(cycle.percentage) / 2
                const isPositive = cycle.percentage >= 0

                return (
                  <div key={cycle.id} className="card p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: `${cycle.color}18`, color: cycle.color }}
                        >
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                            {ui.cycleNames[cycle.id]}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.cyclePeriodUnit(cycle.period)} ·{' '}
                            {ui.cycleDayLabel(cycle.cycleDay, cycle.period)}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`badge ${phaseStyle}`}>
                          {ui.phaseLabels[cycle.phase]}
                        </span>
                        {cycle.isPeakDay && (
                          <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {ui.peakBadge}
                          </span>
                        )}
                        {cycle.isTroughDay && (
                          <span className="badge bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            {ui.troughBadge}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Percentage & Centered Bi-directional Gauge */}
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span
                          className="text-2xl font-extrabold font-mono"
                          style={{ color: cycle.color }}
                        >
                          {formatSignedPercent(cycle.percentage)}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400">
                          −100% · 0% · +100%
                        </span>
                      </div>
                      <div className="relative h-2.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        {/* Center 0% line */}
                        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gray-400/70 dark:bg-gray-500/70 z-10" />
                        <div
                          className="absolute top-0 bottom-0 rounded-full transition-all duration-300"
                          style={{
                            backgroundColor: cycle.color,
                            left: isPositive ? '50%' : `${50 - barPercent}%`,
                            width: `${barPercent}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Next Milestones */}
                    <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                          {ui.nextPeakLabel}
                        </span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {cycle.nextPeak.date.iso}{' '}
                          <span className="text-gray-400 dark:text-gray-500">
                            ({ui.daysAway(cycle.nextPeak.daysUntil)})
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                          {ui.nextTroughLabel}
                        </span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {cycle.nextTrough.date.iso}{' '}
                          <span className="text-gray-400 dark:text-gray-500">
                            ({ui.daysAway(cycle.nextTrough.daysUntil)})
                          </span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          {ui.nextCriticalLabel}
                        </span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                          {cycle.nextCritical.date.iso}{' '}
                          <span className="text-gray-400 dark:text-gray-500">
                            ({ui.daysAway(cycle.nextCritical.daysUntil)})
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* SVG Curve Chart */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.chartTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>

                {/* Interactive Legend */}
                <div className="flex flex-wrap items-center gap-2">
                  {BIORHYTHM_CYCLES.map(meta => {
                    const active = visibleCycles[meta.id]
                    return (
                      <button
                        key={meta.id}
                        type="button"
                        onClick={() => toggleCycle(meta.id)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-400 dark:text-gray-500 opacity-60'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span>
                          {ui.cycleNames[meta.id]} ({meta.period}d)
                        </span>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    onClick={() => setShowComposite(v => !v)}
                    aria-pressed={showComposite}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                      showComposite
                        ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    <span className="w-3 border-t-2 border-dashed border-emerald-500" />
                    <span>{ui.compositeName}</span>
                  </button>
                </div>
              </div>

              {/* Inspected Day Readout Bar */}
              {inspectedPoint && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/60 text-xs">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {inspectedPoint.date.iso}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">
                      {getWeekdayLabel(inspectedPoint.date.dayOfWeek, language)}
                    </span>
                    {inspectedPoint.isToday && (
                      <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {ui.todayMarker}
                      </span>
                    )}
                    {inspectedPoint.isTarget && !inspectedPoint.isToday && (
                      <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        {ui.targetMarker}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-mono">
                    <span className="text-red-600 dark:text-red-400">
                      {ui.cycleNames.physical}: {formatSignedPercent(inspectedPoint.physical)}
                    </span>
                    <span className="text-blue-600 dark:text-blue-400">
                      {ui.cycleNames.emotional}: {formatSignedPercent(inspectedPoint.emotional)}
                    </span>
                    <span className="text-violet-600 dark:text-violet-400">
                      {ui.cycleNames.intellectual}:{' '}
                      {formatSignedPercent(inspectedPoint.intellectual)}
                    </span>
                    {showComposite && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {ui.compositeName}: {formatSignedPercent(inspectedPoint.composite)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <BiorhythmSvgChart
                result={result}
                visibleCycles={visibleCycles}
                showComposite={showComposite}
                hoveredOffset={hoveredOffset}
                onHoverOffset={setHoveredOffset}
                todayLabel={ui.todayMarker}
                targetLabel={ui.targetMarker}
                ariaLabel={ui.chartTitle}
              />

              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                {ui.inspectHint}
              </p>
            </div>

            {/* Future 30-Day Data Table */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAllDays(v => !v)}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  {showAllDays ? ui.tableShowCompact : ui.tableShowAll}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{ui.colDate}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colDaysLived}</th>
                      <th className="py-2 px-3 font-medium text-right text-red-500">
                        {ui.cycleNames.physical}
                      </th>
                      <th className="py-2 px-3 font-medium text-right text-blue-500">
                        {ui.cycleNames.emotional}
                      </th>
                      <th className="py-2 px-3 font-medium text-right text-violet-500">
                        {ui.cycleNames.intellectual}
                      </th>
                      <th className="py-2 pl-3 font-medium">{ui.colNotes}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono text-xs">
                    {displayedTableRows.map(row => (
                      <tr
                        key={row.date.iso}
                        className={
                          row.isToday
                            ? 'bg-amber-50/70 dark:bg-amber-950/20 font-semibold'
                            : row.isTarget
                              ? 'bg-brand-50/50 dark:bg-brand-950/20 font-semibold'
                              : ''
                        }
                      >
                        <td className="py-2 pr-4 text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {row.date.iso}
                        </td>
                        <td className="py-2 px-3 text-right text-gray-500 dark:text-gray-400">
                          {row.daysLived.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-right text-red-600 dark:text-red-400">
                          {formatSignedPercent(row.physical)}
                        </td>
                        <td className="py-2 px-3 text-right text-blue-600 dark:text-blue-400">
                          {formatSignedPercent(row.emotional)}
                        </td>
                        <td className="py-2 px-3 text-right text-violet-600 dark:text-violet-400">
                          {formatSignedPercent(row.intellectual)}
                        </td>
                        <td className="py-2 pl-3 font-sans">
                          <div className="flex flex-wrap items-center gap-1">
                            {row.isToday && (
                              <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                {ui.noteToday}
                              </span>
                            )}
                            {row.isTarget && !row.isToday && (
                              <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                                {ui.noteTarget}
                              </span>
                            )}
                            {row.criticalCycles.length > 0 && (
                              <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                {ui.noteCritical(
                                  row.criticalCycles.map(id => ui.cycleNames[id]).join('/')
                                )}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Theory & Reference Notes */}
        <div className="card p-5 bg-gray-50/70 dark:bg-gray-900/40 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
            <Info className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <span>{ui.theoryTitle}</span>
          </div>
          <ul className="text-xs text-gray-500 dark:text-gray-400 space-y-1 list-disc list-inside leading-relaxed">
            {ui.theoryItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}

interface BiorhythmSvgChartProps {
  result: BiorhythmResult
  visibleCycles: Record<BiorhythmCycleId, boolean>
  showComposite: boolean
  hoveredOffset: number | null
  onHoverOffset: (offset: number | null) => void
  todayLabel: string
  targetLabel: string
  ariaLabel: string
}

function BiorhythmSvgChart({
  result,
  visibleCycles,
  showComposite,
  hoveredOffset,
  onHoverOffset,
  todayLabel,
  targetLabel,
  ariaLabel,
}: BiorhythmSvgChartProps) {
  const width = 760
  const height = 290
  const padLeft = 48
  const padRight = 22
  const padTop = 28
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const curve = result.chartCurve
  const minOffset = curve[0]?.offset ?? 0
  const maxOffset = curve[curve.length - 1]?.offset ?? 30
  const offsetSpan = Math.max(1, maxOffset - minOffset)

  const toX = (offset: number) =>
    padLeft + ((offset - minOffset) / offsetSpan) * innerW
  const toY = (pct: number) =>
    padTop + ((100 - pct) / 200) * innerH

  const yTicks = [100, 50, 0, -50, -100]

  // Sub-sample sine waves at 0.25-day steps for smooth curves
  const smoothPaths = useMemo(() => {
    const step = 0.25
    const makePoints = (calcFn: (t: number) => number) => {
      const pts: string[] = []
      for (let t = minOffset; t <= maxOffset + 1e-6; t += step) {
        const clampedT = Math.min(t, maxOffset)
        const val = calcFn(clampedT)
        pts.push(`${toX(clampedT).toFixed(1)},${toY(val).toFixed(1)}`)
      }
      return pts.join(' ')
    }

    const pPoints = makePoints(
      t => computeCycleSine(result.daysLived + t, 23) * 100
    )
    const ePoints = makePoints(
      t => computeCycleSine(result.daysLived + t, 28) * 100
    )
    const iPoints = makePoints(
      t => computeCycleSine(result.daysLived + t, 33) * 100
    )
    const cPoints = makePoints(t => {
      const p = computeCycleSine(result.daysLived + t, 23) * 100
      const e = computeCycleSine(result.daysLived + t, 28) * 100
      const i = computeCycleSine(result.daysLived + t, 33) * 100
      return (p + e + i) / 3
    })

    return {
      physical: pPoints,
      emotional: ePoints,
      intellectual: iPoints,
      composite: cPoints,
    }
  }, [result.daysLived, minOffset, maxOffset, innerW, innerH])

  const todayPoint = curve.find(p => p.isToday) ?? null
  const targetPoint = curve.find(p => p.isTarget) ?? null
  const activePoint =
    hoveredOffset !== null
      ? curve.find(p => p.offset === hoveredOffset) ?? null
      : null

  const xTickPoints = useMemo(() => {
    return curve.filter(
      p =>
        p.offset === minOffset ||
        p.offset === 0 ||
        p.offset === maxOffset ||
        (p.offset > 0 && p.offset % 5 === 0 && p.offset < maxOffset - 1)
    )
  }, [curve, minOffset, maxOffset])

  const colWidth = innerW / Math.max(1, curve.length)

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[460px] h-auto select-none"
        role="img"
        aria-label={ariaLabel}
        onMouseLeave={() => onHoverOffset(null)}
      >
        {/* Horizontal Gridlines & Y Labels */}
        {yTicks.map(tick => {
          const y = toY(tick)
          const isZero = tick === 0
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className={
                  isZero
                    ? 'text-gray-400 dark:text-gray-600'
                    : 'text-gray-200 dark:text-gray-800'
                }
                strokeWidth={isZero ? 1.5 : 1}
                strokeDasharray={isZero ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {tick > 0 ? `+${tick}%` : `${tick}%`}
              </text>
            </g>
          )
        })}

        {/* Target Day Vertical Line (if distinct from Today) */}
        {targetPoint && !targetPoint.isToday && (
          <g>
            <line
              x1={toX(targetPoint.offset)}
              y1={padTop}
              x2={toX(targetPoint.offset)}
              y2={padTop + innerH}
              stroke="#6366f1"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <text
              x={toX(targetPoint.offset)}
              y={padTop - 8}
              textAnchor="middle"
              className="fill-indigo-600 dark:fill-indigo-400 text-[10px] font-semibold"
            >
              {targetLabel}
            </text>
          </g>
        )}

        {/* Today Vertical Marker */}
        {todayPoint && (
          <g>
            <line
              x1={toX(todayPoint.offset)}
              y1={padTop}
              x2={toX(todayPoint.offset)}
              y2={padTop + innerH}
              stroke="#f59e0b"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            <rect
              x={toX(todayPoint.offset) - 22}
              y={padTop - 22}
              width="44"
              height="16"
              rx="4"
              fill="#f59e0b"
            />
            <text
              x={toX(todayPoint.offset)}
              y={padTop - 10.5}
              textAnchor="middle"
              className="fill-white text-[10px] font-bold"
            >
              {todayLabel}
            </text>
          </g>
        )}

        {/* Hovered Day Vertical Guide */}
        {activePoint && (
          <line
            x1={toX(activePoint.offset)}
            y1={padTop}
            x2={toX(activePoint.offset)}
            y2={padTop + innerH}
            stroke="currentColor"
            className="text-gray-400/70 dark:text-gray-500/70"
            strokeWidth="1"
          />
        )}

        {/* X Axis Date Labels */}
        {xTickPoints.map(p => (
          <text
            key={p.offset}
            x={toX(p.offset)}
            y={height - 10}
            textAnchor="middle"
            className={`text-[10px] font-mono ${
              p.isToday
                ? 'fill-amber-600 dark:fill-amber-400 font-bold'
                : 'fill-gray-400 dark:fill-gray-500'
            }`}
          >
            {p.date.iso.slice(5)}
          </text>
        ))}

        {/* Composite Average Curve */}
        {showComposite && (
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="1.75"
            strokeDasharray="5 4"
            points={smoothPaths.composite}
          />
        )}

        {/* Three Biorhythm Sine Curves */}
        {visibleCycles.physical && (
          <polyline
            fill="none"
            stroke="#ef4444"
            strokeWidth="2.3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={smoothPaths.physical}
          />
        )}
        {visibleCycles.emotional && (
          <polyline
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2.3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={smoothPaths.emotional}
          />
        )}
        {visibleCycles.intellectual && (
          <polyline
            fill="none"
            stroke="#8b5cf6"
            strokeWidth="2.3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={smoothPaths.intellectual}
          />
        )}

        {/* Highlight Dots on Today / Active Hovered Day */}
        {(activePoint ?? todayPoint ?? targetPoint) && (() => {
          const focus = activePoint ?? todayPoint ?? targetPoint!
          const cx = toX(focus.offset)
          return (
            <g>
              {visibleCycles.physical && (
                <circle
                  cx={cx}
                  cy={toY(focus.physical)}
                  r="4.2"
                  fill="#ef4444"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              )}
              {visibleCycles.emotional && (
                <circle
                  cx={cx}
                  cy={toY(focus.emotional)}
                  r="4.2"
                  fill="#3b82f6"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              )}
              {visibleCycles.intellectual && (
                <circle
                  cx={cx}
                  cy={toY(focus.intellectual)}
                  r="4.2"
                  fill="#8b5cf6"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )
        })()}

        {/* Invisible Hover Hit Columns */}
        {curve.map(p => (
          <rect
            key={p.offset}
            x={toX(p.offset) - colWidth / 2}
            y={padTop}
            width={Math.max(8, colWidth)}
            height={innerH}
            fill="transparent"
            className="cursor-crosshair"
            onMouseEnter={() => onHoverOffset(p.offset)}
            onClick={() => onHoverOffset(p.offset)}
          >
            <title>{`${p.date.iso}: P ${formatSignedPercent(p.physical)} / E ${formatSignedPercent(p.emotional)} / I ${formatSignedPercent(p.intellectual)}`}</title>
          </rect>
        ))}
      </svg>
    </div>
  )
}
