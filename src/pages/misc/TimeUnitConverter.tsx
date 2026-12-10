import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  TIME_PRESETS,
  TIME_UNITS,
  convertToAllTimeUnits,
  getUnitLabel,
  getUnitSeconds,
  type TimeConverterErrorCode,
  type TimeUnit,
} from '../../lib/timeUnitConverter'
import { AlertCircle, Briefcase, Clock, RotateCcw, Sparkles } from 'lucide-react'

interface TimeConverterUi {
  inputSectionTitle: string
  inputLabel: string
  unitLabel: string
  inputPlaceholder: string
  workdayToggleTitle: string
  workdayModeOff: string
  workdayModeOn: string
  workdayHintOff: string
  workdayHintOn: string
  presetsTitle: string
  smartSummaryTitle: string
  smartBestLabel: string
  smartCompoundLabel: string
  copyAllSummary: string
  resetBtn: string
  tableTitle: string
  tableSubtitle: string
  colUnit: string
  colValue: string
  colRelation: string
  colAction: string
  activeBadge: string
  rulesTitle: string
  ruleBaseStandard: string
  ruleBaseWorkday: string
  ruleMonthYear: string
  unitNames: Record<TimeUnit, string>
  unitSymbols: Record<TimeUnit, string>
  presetLabels: Record<string, string>
  errors: Record<TimeConverterErrorCode, string>
  summaryHeader: (inputText: string, modeText: string) => string
}

const UI_TEXT: Record<Language, TimeConverterUi> = {
  'zh-CN': {
    inputSectionTitle: '输入时长与换算模式',
    inputLabel: '数值',
    unitLabel: '单位',
    inputPlaceholder: '输入非负数字，例如 90 或 1.5',
    workdayToggleTitle: '工作日换算',
    workdayModeOff: '标准日（24 小时/天）',
    workdayModeOn: '工作日（8 小时/天）',
    workdayHintOff: '当前按自然时间换算：1 天 = 24 小时',
    workdayHintOn: '当前按工作日换算：1 天 = 8 小时（适合研发排期与工时估算）',
    presetsTitle: '常用时长快捷换算',
    smartSummaryTitle: '智能格式化展示',
    smartBestLabel: '最适单一单位',
    smartCompoundLabel: '组合拆解',
    copyAllSummary: '一键复制全部结果',
    resetBtn: '重置默认',
    tableTitle: '全部单位换算结果一览表',
    tableSubtitle: '支持在任意单位输入框中直接修改数值，实时双向联动',
    colUnit: '时间单位',
    colValue: '换算数值（可双向编辑）',
    colRelation: '换算基准',
    colAction: '复制',
    activeBadge: '当前输入',
    rulesTitle: '换算规则说明',
    ruleBaseStandard: '标准模式：1 分 = 60 秒，1 时 = 60 分，1 天 = 24 时（86,400 秒）',
    ruleBaseWorkday: '工作日模式：1 天 = 8 小时（28,800 秒），周/月/年按相应工作日天数折算',
    ruleMonthYear: '统一约定：1 周 = 7 天，1 月 = 30 天，1 年 = 365 天',
    unitNames: {
      second: '秒',
      minute: '分钟',
      hour: '小时',
      day: '天',
      week: '周',
      month: '月',
      year: '年',
    },
    unitSymbols: {
      second: 's',
      minute: 'min',
      hour: 'h',
      day: 'd',
      week: 'wk',
      month: 'mo',
      year: 'yr',
    },
    presetLabels: {
      '15m': '15 分钟',
      '90m': '90 分钟',
      '8h': '8 小时',
      '24h': '24 小时',
      '40h': '40 小时',
      '1w': '1 周',
      '30d': '30 天',
      '365d': '365 天',
    },
    errors: {
      empty: '请输入时间数值后再进行换算。',
      invalid_number: '输入格式无效，请输入合法的非负数字（如 90、1.5 或 3600）。',
      negative: '不支持负数时长，请输入大于或等于 0 的数值。',
      too_large: '输入数值过大，超出安全计算范围（最大支持 10¹⁵ 秒）。',
    },
    summaryHeader: (inputText, modeText) => `【时间单位换算】${inputText}（${modeText}）`,
  },
  'en-US': {
    inputSectionTitle: 'Duration Input & Mode',
    inputLabel: 'Value',
    unitLabel: 'Unit',
    inputPlaceholder: 'Enter a non-negative number, e.g. 90 or 1.5',
    workdayToggleTitle: 'Workday Mode',
    workdayModeOff: 'Standard (24h / day)',
    workdayModeOn: 'Workday (8h / day)',
    workdayHintOff: 'Standard calendar conversion: 1 day = 24 hours',
    workdayHintOn: 'Workday conversion enabled: 1 day = 8 hours (ideal for sprint & effort estimation)',
    presetsTitle: 'Quick Duration Presets',
    smartSummaryTitle: 'Smart Duration Formatting',
    smartBestLabel: 'Best Single Unit',
    smartCompoundLabel: 'Compound Breakdown',
    copyAllSummary: 'Copy All Results',
    resetBtn: 'Reset',
    tableTitle: 'All Time Units Overview',
    tableSubtitle: 'Edit any unit input directly for real-time bidirectional conversion',
    colUnit: 'Unit',
    colValue: 'Converted Value (Editable)',
    colRelation: 'Basis',
    colAction: 'Copy',
    activeBadge: 'Source',
    rulesTitle: 'Conversion Rules',
    ruleBaseStandard: 'Standard mode: 1 min = 60 s, 1 hr = 60 min, 1 day = 24 hr (86,400 s)',
    ruleBaseWorkday: 'Workday mode: 1 day = 8 hr (28,800 s); weeks, months, and years scale proportionally',
    ruleMonthYear: 'Fixed calendar definitions: 1 week = 7 days, 1 month = 30 days, 1 year = 365 days',
    unitNames: {
      second: 'Second',
      minute: 'Minute',
      hour: 'Hour',
      day: 'Day',
      week: 'Week',
      month: 'Month',
      year: 'Year',
    },
    unitSymbols: {
      second: 's',
      minute: 'min',
      hour: 'h',
      day: 'd',
      week: 'wk',
      month: 'mo',
      year: 'yr',
    },
    presetLabels: {
      '15m': '15 min',
      '90m': '90 min',
      '8h': '8 hr',
      '24h': '24 hr',
      '40h': '40 hr',
      '1w': '1 week',
      '30d': '30 days',
      '365d': '365 days',
    },
    errors: {
      empty: 'Please enter a duration value to convert.',
      invalid_number: 'Invalid number format. Please enter a valid non-negative number (e.g. 90 or 1.5).',
      negative: 'Negative durations are not supported. Please enter a value ≥ 0.',
      too_large: 'Input value is too large and exceeds the safe calculation limit (max 10¹⁵ seconds).',
    },
    summaryHeader: (inputText, modeText) => `[Time Unit Conversion] ${inputText} (${modeText})`,
  },
  'ja-JP': {
    inputSectionTitle: '時間入力・換算モード',
    inputLabel: '数値',
    unitLabel: '単位',
    inputPlaceholder: '0 以上の数値を入力（例: 90 または 1.5）',
    workdayToggleTitle: '稼働日換算',
    workdayModeOff: '標準日（24時間 / 日）',
    workdayModeOn: '稼働日（8時間 / 日）',
    workdayHintOff: '標準時間換算：1日 = 24時間',
    workdayHintOn: '稼働日換算：1日 = 8時間（開発スケジュール・工数見積もりに最適）',
    presetsTitle: 'よく使う時間プリセット',
    smartSummaryTitle: 'スマート単位フォーマット',
    smartBestLabel: '最適な単一単位',
    smartCompoundLabel: '複合分解表示',
    copyAllSummary: 'すべての結果をコピー',
    resetBtn: 'リセット',
    tableTitle: '全時間単位 換算一覧表',
    tableSubtitle: 'どの単位の入力欄を編集しても、他の単位がリアルタイムに双方向連動します',
    colUnit: '時間単位',
    colValue: '換算値（双方向編集可）',
    colRelation: '換算基準',
    colAction: 'コピー',
    activeBadge: '入力元',
    rulesTitle: '換算ルール',
    ruleBaseStandard: '標準モード：1分 = 60秒、1時間 = 60分、1日 = 24時間（86,400秒）',
    ruleBaseWorkday: '稼働日モード：1日 = 8時間（28,800秒）、週・月・年も稼働日基準で換算',
    ruleMonthYear: '固定換算定義：1週間 = 7日、1ヶ月 = 30日、1年 = 365日',
    unitNames: {
      second: '秒',
      minute: '分',
      hour: '時間',
      day: '日',
      week: '週間',
      month: 'ヶ月',
      year: '年',
    },
    unitSymbols: {
      second: 's',
      minute: 'min',
      hour: 'h',
      day: 'd',
      week: 'wk',
      month: 'mo',
      year: 'yr',
    },
    presetLabels: {
      '15m': '15分',
      '90m': '90分',
      '8h': '8時間',
      '24h': '24時間',
      '40h': '40時間',
      '1w': '1週間',
      '30d': '30日',
      '365d': '365日',
    },
    errors: {
      empty: '換算する数値を入力してください。',
      invalid_number: '数値形式が正しくありません。0以上の有効な数値（例: 90、1.5）を入力してください。',
      negative: '負の数値は指定できません。0以上の数値を入力してください。',
      too_large: '入力値が大きすぎます（上限 10¹⁵ 秒）。',
    },
    summaryHeader: (inputText, modeText) => `【時間単位換算】${inputText}（${modeText}）`,
  },
}

function getBasisText(unit: TimeUnit, workdayMode: boolean, language: Language): string {
  const hours = workdayMode ? 8 : 24
  if (language === 'en-US') {
    switch (unit) {
      case 'second':
        return 'Base unit (1 s)'
      case 'minute':
        return '1 min = 60 s'
      case 'hour':
        return '1 hr = 60 min = 3,600 s'
      case 'day':
        return `1 day = ${hours} hr`
      case 'week':
        return `1 week = 7 days (${7 * hours} hr)`
      case 'month':
        return `1 month = 30 days (${30 * hours} hr)`
      case 'year':
        return `1 year = 365 days (${365 * hours} hr)`
    }
  }
  if (language === 'ja-JP') {
    switch (unit) {
      case 'second':
        return '基本単位 (1秒)'
      case 'minute':
        return '1分 = 60秒'
      case 'hour':
        return '1時間 = 60分 = 3,600秒'
      case 'day':
        return `1日 = ${hours}時間`
      case 'week':
        return `1週間 = 7日 (${7 * hours}時間)`
      case 'month':
        return `1ヶ月 = 30日 (${30 * hours}時間)`
      case 'year':
        return `1年 = 365日 (${365 * hours}時間)`
    }
  }
  switch (unit) {
    case 'second':
      return '基准单位 (1 秒)'
    case 'minute':
      return '1 分钟 = 60 秒'
    case 'hour':
      return '1 小时 = 60 分钟 = 3,600 秒'
    case 'day':
      return workdayMode ? '1 天（工作日）= 8 小时' : '1 天 = 24 小时'
    case 'week':
      return `1 周 = 7 天 (${7 * hours} 小时)`
    case 'month':
      return `1 月 = 30 天 (${30 * hours} 小时)`
    case 'year':
      return `1 年 = 365 天 (${365 * hours} 小时)`
  }
}

export default function TimeUnitConverter() {
  const { language } = useI18n()
  const ui = UI_TEXT[language] ?? UI_TEXT['zh-CN']

  const [rawInput, setRawInput] = useState<string>('90')
  const [activeUnit, setActiveUnit] = useState<TimeUnit>('minute')
  const [workdayMode, setWorkdayMode] = useState<boolean>(false)

  const result = useMemo(
    () => convertToAllTimeUnits(rawInput, activeUnit, { workdayMode, language }),
    [rawInput, activeUnit, workdayMode, language]
  )

  const summaryCopyText = useMemo(() => {
    if (!result.ok) return ''
    const modeText = workdayMode ? ui.workdayModeOn : ui.workdayModeOff
    const inputUnitLabel = getUnitLabel(activeUnit, result.inputValue, language)
    const lines = [
      ui.summaryHeader(`${rawInput.trim()} ${inputUnitLabel}`, modeText),
      `${ui.smartBestLabel}: ${result.smart.bestText}`,
      `${ui.smartCompoundLabel}: ${result.smart.compoundText}`,
      '---',
      ...result.entries.map(entry => {
        const label = getUnitLabel(entry.unit, entry.value, language)
        return `${ui.unitNames[entry.unit]} (${ui.unitSymbols[entry.unit]}): ${entry.formatted} ${label}`
      }),
    ]
    return lines.join('\n')
  }, [result, workdayMode, ui, activeUnit, rawInput, language])

  const handleUnitValueChange = (unit: TimeUnit, val: string) => {
    setActiveUnit(unit)
    setRawInput(val)
  }

  const handlePresetClick = (value: string, unit: TimeUnit) => {
    setActiveUnit(unit)
    setRawInput(value)
  }

  const handleReset = () => {
    setActiveUnit('minute')
    setRawInput('90')
    setWorkdayMode(false)
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top Controls Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold">{ui.inputSectionTitle}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={summaryCopyText}
                label={ui.copyAllSummary}
                className="border border-gray-200 dark:border-gray-700"
              />
              <button
                type="button"
                onClick={handleReset}
                className="btn btn-secondary btn-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
            </div>
          </div>

          {/* Primary Input + Unit + Workday Toggle */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-4">
              <label className="label text-xs">{ui.inputLabel}</label>
              <input
                type="text"
                inputMode="decimal"
                value={rawInput}
                onChange={e => setRawInput(e.target.value)}
                placeholder={ui.inputPlaceholder}
                className={`input-field font-mono text-base font-semibold ${
                  !result.ok ? 'border-red-400 dark:border-red-500 focus:ring-red-500/30' : ''
                }`}
              />
            </div>

            <div className="lg:col-span-3">
              <label className="label text-xs">{ui.unitLabel}</label>
              <select
                value={activeUnit}
                onChange={e => setActiveUnit(e.target.value as TimeUnit)}
                className="select-field w-full font-medium"
              >
                {TIME_UNITS.map(u => (
                  <option key={u} value={u}>
                    {ui.unitNames[u]} ({ui.unitSymbols[u]})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-5">
              <label className="label text-xs flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-brand-500" />
                <span>{ui.workdayToggleTitle}</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWorkdayMode(false)}
                  className={`btn btn-sm justify-center ${
                    !workdayMode ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {ui.workdayModeOff}
                </button>
                <button
                  type="button"
                  onClick={() => setWorkdayMode(true)}
                  className={`btn btn-sm justify-center ${
                    workdayMode ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {ui.workdayModeOn}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                {workdayMode ? ui.workdayHintOn : ui.workdayHintOff}
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {!result.ok && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errors['error' in result ? result.error : 'invalid_number']}</span>
            </div>
          )}

          {/* Quick Presets */}
          <div className="pt-2 border-t flex flex-col gap-2.5">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsTitle}
            </span>
            <div className="flex flex-wrap gap-2">
              {TIME_PRESETS.map(preset => {
                const isSelected =
                  activeUnit === preset.unit && rawInput.trim() === preset.value
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset.value, preset.unit)}
                    className={`btn btn-sm ${
                      isSelected ? 'btn-primary' : 'btn-secondary'
                    }`}
                  >
                    {ui.presetLabels[preset.id]}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Smart Formatting Highlight */}
        {result.ok && (
          <div className="card p-5 bg-gradient-to-br from-brand-50/60 to-white dark:from-brand-950/25 dark:to-gray-900 border-brand-200/80 dark:border-brand-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand-500" />
                <span className="text-sm font-semibold">{ui.smartSummaryTitle}</span>
              </div>
              <span className="badge bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                {workdayMode ? ui.workdayModeOn : ui.workdayModeOff}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/90 dark:bg-gray-900/80 border border-brand-100 dark:border-gray-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.smartBestLabel}
                  </div>
                  <div className="mt-1 text-xl font-bold font-mono text-brand-600 dark:text-brand-400 truncate">
                    {result.smart.bestText}
                  </div>
                </div>
                <CopyButton text={result.smart.bestText} />
              </div>

              <div className="p-4 rounded-xl bg-white/90 dark:bg-gray-900/80 border border-brand-100 dark:border-gray-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.smartCompoundLabel}
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100 break-words">
                    {result.smart.compoundText}
                  </div>
                </div>
                <CopyButton text={result.smart.compoundText} />
              </div>
            </div>
          </div>
        )}

        {/* Bidirectional All-Unit Conversion Table */}
        <div className="card overflow-hidden">
          <div className="p-5 border-b flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">{ui.tableTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.tableSubtitle}
              </p>
            </div>
            {result.ok && (
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                = {result.units.second.formatted} s
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/60 border-b text-left text-xs font-semibold text-gray-500 dark:text-gray-400">
                  <th className="py-3 px-4 whitespace-nowrap">{ui.colUnit}</th>
                  <th className="py-3 px-4 min-w-[220px]">{ui.colValue}</th>
                  <th className="py-3 px-4 whitespace-nowrap hidden sm:table-cell">{ui.colRelation}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{ui.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {TIME_UNITS.map(unit => {
                  const isActive = activeUnit === unit
                  const displayValue = isActive
                    ? rawInput
                    : result.ok
                      ? result.units[unit].formatted
                      : ''
                  const copyVal = result.ok ? result.units[unit].formatted : ''
                  const secPerUnit = getUnitSeconds(unit, workdayMode)

                  return (
                    <tr
                      key={unit}
                      className={`transition-colors ${
                        isActive
                          ? 'bg-brand-50/40 dark:bg-brand-950/20'
                          : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {ui.unitNames[unit]}
                          </span>
                          <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-mono">
                            {ui.unitSymbols[unit]}
                          </span>
                          {isActive && (
                            <span className="badge bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                              {ui.activeBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-400 sm:hidden mt-0.5">
                          {getBasisText(unit, workdayMode, language)}
                        </div>
                      </td>

                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={displayValue}
                          onChange={e => handleUnitValueChange(unit, e.target.value)}
                          aria-label={ui.unitNames[unit]}
                          className={`input-field font-mono font-semibold ${
                            isActive
                              ? 'border-brand-400 dark:border-brand-600 text-brand-700 dark:text-brand-300'
                              : ''
                          }`}
                        />
                      </td>

                      <td className="py-3 px-4 text-xs text-gray-500 dark:text-gray-400 hidden sm:table-cell whitespace-nowrap">
                        <div>{getBasisText(unit, workdayMode, language)}</div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          {secPerUnit.toLocaleString()} s
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <CopyButton text={copyVal} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Rules Note */}
        <div className="card p-4 sm:p-5 bg-gray-50/70 dark:bg-gray-900/60 text-xs text-gray-600 dark:text-gray-400 flex flex-col gap-1.5">
          <div className="font-semibold text-gray-700 dark:text-gray-300">
            {ui.rulesTitle}
          </div>
          <p>• {ui.ruleBaseStandard}</p>
          <p>• {ui.ruleBaseWorkday}</p>
          <p>• {ui.ruleMonthYear}</p>
        </div>
      </div>
    </ToolPage>
  )
}
