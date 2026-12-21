import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculatePercentage,
  formatCleanNumber,
  type AdjustDirection,
  type PercentageErrorCode,
  type PercentageMode,
} from '../../lib/percentageCalculator'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Equal,
  Minus,
  Percent,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

interface ExamplePreset {
  id: string
  mode: PercentageMode
  x: string
  y: string
  adjustDirection?: AdjustDirection
}

const EXAMPLES: ExamplePreset[] = [
  { id: 'part-basic', mode: 'partOf', x: '250', y: '15' },
  { id: 'what-basic', mode: 'whatPercent', x: '45', y: '180' },
  { id: 'change-up', mode: 'percentChange', x: '80', y: '100' },
  { id: 'change-down', mode: 'percentChange', x: '200', y: '150' },
  { id: 'adjust-up', mode: 'adjustByPercent', x: '1200', y: '12.5', adjustDirection: 'increase' },
  { id: 'adjust-down', mode: 'adjustByPercent', x: '500', y: '20', adjustDirection: 'decrease' },
]

const PRECISION_OPTIONS = [2, 4, 6, 8]

export default function PercentageCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<PercentageMode>('partOf')
  const [xInput, setXInput] = useState<string>('250')
  const [yInput, setYInput] = useState<string>('15')
  const [adjustDirection, setAdjustDirection] = useState<AdjustDirection>('increase')
  const [precision, setPrecision] = useState<number>(6)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeSectionTitle: 'Calculation Mode',
        modes: {
          partOf: {
            title: 'Y% of X',
            desc: 'Find the partial value for a given base and percentage',
            xLabel: 'Base Value (X)',
            yLabel: 'Percentage (Y%)',
            xPlaceholder: 'e.g. 250',
            yPlaceholder: 'e.g. 15',
            sentence: (x: string, y: string) => `What is ${y || 'Y'}% of ${x || 'X'}?`,
          },
          whatPercent: {
            title: 'X is What % of Y',
            desc: 'Calculate what percentage one number is of another',
            xLabel: 'Part Value (X)',
            yLabel: 'Whole Value (Y)',
            xPlaceholder: 'e.g. 45',
            yPlaceholder: 'e.g. 180',
            sentence: (x: string, y: string) => `${x || 'X'} is what % of ${y || 'Y'}?`,
          },
          percentChange: {
            title: 'Percentage Change',
            desc: 'Calculate % increase or decrease from X to Y',
            xLabel: 'Initial Value (X)',
            yLabel: 'New Value (Y)',
            xPlaceholder: 'e.g. 80',
            yPlaceholder: 'e.g. 100',
            sentence: (x: string, y: string) => `Percentage change from ${x || 'X'} to ${y || 'Y'}`,
          },
          adjustByPercent: {
            title: 'Increase / Decrease by %',
            desc: 'Add or subtract Y% from base value X',
            xLabel: 'Base Value (X)',
            yLabel: 'Adjustment (%)',
            xPlaceholder: 'e.g. 1200',
            yPlaceholder: 'e.g. 12.5',
            sentence: (x: string, y: string, dir: AdjustDirection) =>
              `${x || 'X'} ${dir === 'increase' ? 'increased' : 'decreased'} by ${y || 'Y'}%`,
          },
        },
        increase: 'Increase (+%)',
        decrease: 'Decrease (−%)',
        precisionLabel: 'Max Decimals',
        examplesLabel: 'Quick Examples',
        exampleLabels: {
          'part-basic': '15% of 250',
          'what-basic': '45 of 180 (%)',
          'change-up': '80 → 100 (+%)',
          'change-down': '200 → 150 (−%)',
          'adjust-up': '1200 + 12.5%',
          'adjust-down': '500 − 20%',
        } as Record<string, string>,
        reset: 'Reset',
        copyResult: 'Copy Result',
        resultTitle: 'Result',
        formulaTitle: 'Formula & Substitution',
        deltaLabel: 'Difference (Δ)',
        multiplierLabel: 'Ratio / Multiplier',
        directionLabels: {
          increase: 'Increase',
          decrease: 'Decrease',
          unchanged: 'No Change',
        },
        emptyHint: 'Enter valid numbers (supports negatives and decimals) to see live calculation and formula steps.',
        copySummary: (title: string, res: string, formula: string, delta?: string) =>
          [
            `Percentage Calculator — ${title}`,
            `Result: ${res}`,
            ...(delta ? [`Difference: ${delta}`] : []),
            `Formula: ${formula}`,
          ].join('\n'),
        errors: {
          empty_input: 'Please fill in both input fields to calculate.',
          invalid_number: 'Please enter valid numbers (negatives and decimals are supported).',
          divide_by_zero: 'Divisor cannot be 0. Please enter a non-zero base/denominator.',
          overflow: 'Number is too large to calculate accurately.',
        } as Record<PercentageErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        modeSectionTitle: '計算モード',
        modes: {
          partOf: {
            title: 'X の Y% はいくら？',
            desc: '基準値と割合から部分値を計算',
            xLabel: '基準値 (X)',
            yLabel: '割合 (Y%)',
            xPlaceholder: '例: 250',
            yPlaceholder: '例: 15',
            sentence: (x: string, y: string) => `${x || 'X'} の ${y || 'Y'}% はいくら？`,
          },
          whatPercent: {
            title: 'X は Y の何%？',
            desc: 'ある値が全体に対して占める割合を計算',
            xLabel: '部分の値 (X)',
            yLabel: '全体の値 (Y)',
            xPlaceholder: '例: 45',
            yPlaceholder: '例: 180',
            sentence: (x: string, y: string) => `${x || 'X'} は ${y || 'Y'} の何%？`,
          },
          percentChange: {
            title: '増減率（変化率 %）',
            desc: 'X から Y への増加率・減少率を計算',
            xLabel: '変化前の値 (X)',
            yLabel: '変化後の値 (Y)',
            xPlaceholder: '例: 80',
            yPlaceholder: '例: 100',
            sentence: (x: string, y: string) => `${x || 'X'} から ${y || 'Y'} への増減率`,
          },
          adjustByPercent: {
            title: 'Y% 増減後の値',
            desc: '基準値 X を Y% 増加または減少させた新値を計算',
            xLabel: '元の値 (X)',
            yLabel: '増減割合 (Y%)',
            xPlaceholder: '例: 1200',
            yPlaceholder: '例: 12.5',
            sentence: (x: string, y: string, dir: AdjustDirection) =>
              `${x || 'X'} を ${y || 'Y'}% ${dir === 'increase' ? '増加' : '減少'}させた値`,
          },
        },
        increase: '増加 (+%)',
        decrease: '減少 (−%)',
        precisionLabel: '小数桁上限',
        examplesLabel: 'クイック例',
        exampleLabels: {
          'part-basic': '250 の 15%',
          'what-basic': '45 は 180 の何%',
          'change-up': '80 → 100 (増加率)',
          'change-down': '200 → 150 (減少率)',
          'adjust-up': '1200 + 12.5%',
          'adjust-down': '500 − 20%',
        } as Record<string, string>,
        reset: 'リセット',
        copyResult: '結果をコピー',
        resultTitle: '計算結果',
        formulaTitle: '計算式・代入過程',
        deltaLabel: '増減差額 (Δ)',
        multiplierLabel: '比率・倍率',
        directionLabels: {
          increase: '増加',
          decrease: '減少',
          unchanged: '変化なし',
        },
        emptyHint: '有効な数値（負の数・小数対応）を入力すると結果と計算式が表示されます。',
        copySummary: (title: string, res: string, formula: string, delta?: string) =>
          [
            `パーセント計算機 — ${title}`,
            `結果: ${res}`,
            ...(delta ? [`差額: ${delta}`] : []),
            `計算式: ${formula}`,
          ].join('\n'),
        errors: {
          empty_input: '両方の入力欄に数値を入力してください。',
          invalid_number: '有効な数値を入力してください（負の数・小数に対応）。',
          divide_by_zero: '分母（基準値）に 0 は指定できません。0 以外の数値を入力してください。',
          overflow: '数値が大きすぎるため正確に計算できません。',
        } as Record<PercentageErrorCode, string>,
      }
    }

    return {
      modeSectionTitle: '计算模式',
      modes: {
        partOf: {
          title: 'X 的 Y% 是多少',
          desc: '已知基数与百分比，求对应的部分值',
          xLabel: '基数 (X)',
          yLabel: '百分比 (Y%)',
          xPlaceholder: '例如 250',
          yPlaceholder: '例如 15',
          sentence: (x: string, y: string) => `${x || 'X'} 的 ${y || 'Y'}% 是多少？`,
        },
        whatPercent: {
          title: 'X 是 Y 的百分之几',
          desc: '已知部分值与整体值，求占比百分比',
          xLabel: '部分值 (X)',
          yLabel: '整体值 (Y)',
          xPlaceholder: '例如 45',
          yPlaceholder: '例如 180',
          sentence: (x: string, y: string) => `${x || 'X'} 是 ${y || 'Y'} 的百分之几？`,
        },
        percentChange: {
          title: '从 X 到 Y 涨跌百分之几',
          desc: '计算两个数值之间的涨幅、跌幅（百分比变化）',
          xLabel: '原值 / 基期值 (X)',
          yLabel: '新值 / 现期值 (Y)',
          xPlaceholder: '例如 80',
          yPlaceholder: '例如 100',
          sentence: (x: string, y: string) => `从 ${x || 'X'} 变化到 ${y || 'Y'} 的涨跌幅`,
        },
        adjustByPercent: {
          title: '增减 Y% 后是多少',
          desc: '基数 X 增加或减少 Y% 后的新值与变化额',
          xLabel: '原值 (X)',
          yLabel: '增减比例 (Y%)',
          xPlaceholder: '例如 1200',
          yPlaceholder: '例如 12.5',
          sentence: (x: string, y: string, dir: AdjustDirection) =>
            `${x || 'X'} ${dir === 'increase' ? '增加' : '减少'} ${y || 'Y'}% 后是多少？`,
        },
      },
      increase: '增加 (+%)',
      decrease: '减少 (−%)',
      precisionLabel: '保留小数上限',
      examplesLabel: '快捷示例',
      exampleLabels: {
        'part-basic': '250 的 15%',
        'what-basic': '45 是 180 的几%',
        'change-up': '80 → 100 涨幅',
        'change-down': '200 → 150 跌幅',
        'adjust-up': '1200 增加 12.5%',
        'adjust-down': '500 减少 20%',
      } as Record<string, string>,
      reset: '重置',
      copyResult: '复制结果',
      resultTitle: '计算结果',
      formulaTitle: '公式与代入过程',
      deltaLabel: '变化额 (Δ)',
      multiplierLabel: '倍数 / 系数',
      directionLabels: {
        increase: '上涨 / 增加',
        decrease: '下跌 / 减少',
        unchanged: '无变化',
      },
      emptyHint: '请输入有效数字（支持负数与小数），实时查看计算结果与公式代入过程。',
      copySummary: (title: string, res: string, formula: string, delta?: string) =>
        [
          `百分比计算器 — ${title}`,
          `结果：${res}`,
          ...(delta ? [`变化额：${delta}`] : []),
          `公式：${formula}`,
        ].join('\n'),
      errors: {
        empty_input: '请完整输入两个数值以开始计算。',
        invalid_number: '请输入有效的数字（支持负数和小数）。',
        divide_by_zero: '除数（基准值）不能为 0，请输入非零数值。',
        overflow: '数值过大，超出安全计算范围。',
      } as Record<PercentageErrorCode, string>,
    }
  }, [language])

  const outcome = useMemo(
    () =>
      calculatePercentage({
        mode,
        x: xInput,
        y: yInput,
        adjustDirection,
        precision,
      }),
    [mode, xInput, yInput, adjustDirection, precision]
  )

  const hasAnyInput = xInput.trim() !== '' || yInput.trim() !== ''

  const handleApplyExample = (preset: ExamplePreset) => {
    setMode(preset.mode)
    setXInput(preset.x)
    setYInput(preset.y)
    if (preset.adjustDirection) {
      setAdjustDirection(preset.adjustDirection)
    }
  }

  const handleReset = () => {
    setXInput('')
    setYInput('')
    setAdjustDirection('increase')
  }

  const currentModeUi = ui.modes[mode]

  const primaryDisplayValue = useMemo(() => {
    if (!outcome.ok) return ''
    return outcome.data.isPercentResult
      ? `${outcome.data.formattedValue}%`
      : outcome.data.formattedValue
  }, [outcome])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    return ui.copySummary(
      currentModeUi.title,
      primaryDisplayValue,
      outcome.data.formula,
      outcome.data.formattedDelta
    )
  }, [outcome, ui, currentModeUi.title, primaryDisplayValue])

  const modeCards: { id: PercentageMode; icon: typeof Percent }[] = [
    { id: 'partOf', icon: Percent },
    { id: 'whatPercent', icon: Calculator },
    { id: 'percentChange', icon: TrendingUp },
    { id: 'adjustByPercent', icon: Sparkles },
  ]

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input & Mode Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Percent className="w-4 h-4 text-orange-500" />
              {ui.modeSectionTitle}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span>{ui.precisionLabel}</span>
                <select
                  value={precision}
                  onChange={e => setPrecision(Number(e.target.value))}
                  aria-label={ui.precisionLabel}
                  className="px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                >
                  {PRECISION_OPTIONS.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
            </div>
          </div>

          {/* Mode Selector Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {modeCards.map(item => {
              const Icon = item.icon
              const active = mode === item.id
              const info = ui.modes[item.id]
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    active
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-1 ring-orange-500/30'
                      : 'border-gray-200 dark:border-gray-800 hover:border-orange-300 dark:hover:border-orange-700'
                  }`}
                >
                  <div className="font-semibold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Icon className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    <span>{info.title}</span>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {info.desc}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Adjust Direction Toggle (only for adjustByPercent) */}
          {mode === 'adjustByPercent' && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setAdjustDirection('increase')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 font-medium transition-colors ${
                    adjustDirection === 'increase'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {ui.increase}
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustDirection('decrease')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 font-medium transition-colors ${
                    adjustDirection === 'decrease'
                      ? 'bg-rose-600 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Minus className="w-3.5 h-3.5" />
                  {ui.decrease}
                </button>
              </div>
            </div>
          )}

          {/* Numeric Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-gray-100 dark:border-gray-800">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {currentModeUi.xLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                value={xInput}
                onChange={e => setXInput(e.target.value)}
                placeholder={currentModeUi.xPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {currentModeUi.yLabel}
              </label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={yInput}
                  onChange={e => setYInput(e.target.value)}
                  placeholder={currentModeUi.yPlaceholder}
                  className={`w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                    mode === 'partOf' || mode === 'adjustByPercent' ? 'pr-9' : ''
                  }`}
                />
                {(mode === 'partOf' || mode === 'adjustByPercent') && (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-mono text-gray-400">
                    %
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Examples */}
          <div className="space-y-1.5 pt-1 border-t border-gray-100 dark:border-gray-800">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.examplesLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map(preset => {
                const active =
                  mode === preset.mode &&
                  xInput === preset.x &&
                  yInput === preset.y &&
                  (preset.mode !== 'adjustByPercent' ||
                    adjustDirection === (preset.adjustDirection ?? 'increase'))
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyExample(preset)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                    }`}
                  >
                    {ui.exampleLabels[preset.id]}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Validation Error */}
          {'error' in outcome && hasAnyInput && outcome.error !== 'empty_input' && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{ui.errors[outcome.error]}</span>
            </div>
          )}
        </div>

        {/* Results Section */}
        {outcome.ok ? (
          <div className="space-y-5">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Primary Result */}
              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-4 sm:col-span-2 lg:col-span-1">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-300 flex items-center justify-between gap-2">
                  <span>{ui.resultTitle}</span>
                  {outcome.data.direction && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        outcome.data.direction === 'increase'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : outcome.data.direction === 'decrease'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {outcome.data.direction === 'increase' && <ArrowUpRight className="w-3 h-3" />}
                      {outcome.data.direction === 'decrease' && <ArrowDownRight className="w-3 h-3" />}
                      {outcome.data.direction === 'unchanged' && <Equal className="w-3 h-3" />}
                      {ui.directionLabels[outcome.data.direction]}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-bold font-mono text-orange-600 dark:text-orange-400 break-all">
                  {primaryDisplayValue}
                </div>
                <div className="mt-1.5 text-xs text-gray-600 dark:text-gray-400">
                  {mode === 'adjustByPercent'
                    ? ui.modes.adjustByPercent.sentence(
                        formatCleanNumber(outcome.data.x, precision),
                        formatCleanNumber(outcome.data.y, precision),
                        adjustDirection
                      )
                    : mode === 'partOf'
                      ? ui.modes.partOf.sentence(
                          formatCleanNumber(outcome.data.x, precision),
                          formatCleanNumber(outcome.data.y, precision)
                        )
                      : mode === 'whatPercent'
                        ? ui.modes.whatPercent.sentence(
                            formatCleanNumber(outcome.data.x, precision),
                            formatCleanNumber(outcome.data.y, precision)
                          )
                        : ui.modes.percentChange.sentence(
                            formatCleanNumber(outcome.data.x, precision),
                            formatCleanNumber(outcome.data.y, precision)
                          )}
                </div>
              </div>

              {/* Delta Card (when available) */}
              {outcome.data.formattedDelta !== undefined && (
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.deltaLabel}
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold font-mono break-all ${
                      (outcome.data.delta ?? 0) > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : (outcome.data.delta ?? 0) < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {outcome.data.formattedDelta}
                  </div>
                  <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 font-mono">
                    <span>{formatCleanNumber(outcome.data.x, precision)}</span>
                    <ArrowRight className="w-3 h-3" />
                    <span>
                      {mode === 'percentChange'
                        ? formatCleanNumber(outcome.data.y, precision)
                        : outcome.data.formattedValue}
                    </span>
                  </div>
                </div>
              )}

              {/* Multiplier / Ratio Card (when available) */}
              {outcome.data.formattedMultiplier !== undefined && (
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.multiplierLabel}
                  </div>
                  <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100 break-all">
                    {outcome.data.formattedMultiplier}×
                  </div>
                </div>
              )}
            </div>

            {/* Formula Substitution Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.formulaTitle}
                </div>
                <CopyButton text={outcome.data.formula} />
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 px-4 py-3 font-mono text-sm text-gray-800 dark:text-gray-200 overflow-x-auto">
                {outcome.data.formula}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {ui.emptyHint}
          </div>
        )}
      </div>
    </ToolPage>
  )
}
