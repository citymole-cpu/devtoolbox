import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateTip,
  MAX_PEOPLE,
  MIN_PEOPLE,
  SLIDER_MAX_TIP_PERCENT,
  type RoundingMode,
  type TipErrorCode,
} from '../../lib/tipCalculator'
import {
  AlertCircle,
  Coins,
  Minus,
  Percent,
  Plus,
  Smile,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'

const QUICK_TIP_PRESETS = [10, 15, 18, 20, 25]

const SERVICE_QUALITY_PRESETS = [
  { key: 'fair' as const, rate: 10 },
  { key: 'good' as const, rate: 15 },
  { key: 'excellent' as const, rate: 20 },
]

function formatMoney(value: number, mode: RoundingMode): string {
  const digits = mode === 'yuan' ? 0 : mode === 'dime' ? 1 : 2
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

function formatMoneyExact(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Number(value.toFixed(2)))
}

export default function TipCalculator() {
  const { language } = useI18n()

  const [billAmount, setBillAmount] = useState<string>('200')
  const [tipPercent, setTipPercent] = useState<string>('15')
  const [peopleCount, setPeopleCount] = useState<string>('2')
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('none')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        sectionTitle: 'Bill & Tip Settings',
        billLabel: 'Bill Amount',
        billPlaceholder: 'e.g. 200',
        tipRateLabel: 'Tip Percentage',
        tipSliderHint: 'Slider supports 0%–30% (or type up to 100%)',
        quickTipsLabel: 'Quick Tip Presets',
        serviceQualityLabel: 'By Service Quality',
        serviceLevels: {
          fair: 'Fair (10%)',
          good: 'Good (15%)',
          excellent: 'Excellent (20%)',
        },
        peopleLabel: 'Split Between (People)',
        peopleUnit: (n: number) => (n === 1 ? '1 person' : `${n} people`),
        peopleRangeHint: `Supports ${MIN_PEOPLE}–${MAX_PEOPLE} people`,
        roundingLabel: 'Rounding Option',
        roundingOptions: {
          none: 'Exact (0.01)',
          dime: 'Nearest 0.1',
          yuan: 'Nearest 1',
        } as Record<RoundingMode, string>,
        clear: 'Clear',
        copyResult: 'Copy Result',
        resultTipAmount: 'Tip Amount',
        resultTotalAmount: 'Total Amount',
        resultPerPersonTotal: 'Per Person Total',
        resultPerPersonTip: 'Per Person Tip',
        unroundedRef: (val: string) => `Exact: ${val}`,
        billShareLabel: 'Bill',
        tipShareLabel: 'Tip',
        breakdownTitle: 'Bill Breakdown',
        effectiveTipLabel: (pct: string) => `Effective tip rate: ${pct}%`,
        emptyHint: 'Enter a valid bill amount, tip percentage, and people count to see live results.',
        copySummary: (d: {
          bill: string
          rate: string
          people: number
          rounding: string
          tip: string
          total: string
          perPerson: string
          perPersonTip: string
        }) =>
          [
            'Tip Calculator Result',
            `Bill Amount: ${d.bill}`,
            `Tip Rate: ${d.rate}%`,
            `People: ${d.people}`,
            `Rounding: ${d.rounding}`,
            `Tip Amount: ${d.tip}`,
            `Total Amount: ${d.total}`,
            `Per Person Total: ${d.perPerson}`,
            `Per Person Tip: ${d.perPersonTip}`,
          ].join('\n'),
        errors: {
          invalid_bill: 'Bill amount must be a valid number greater than 0.',
          bill_out_of_range: 'Bill amount exceeds the supported maximum.',
          invalid_tip_percent: 'Tip percentage must be a valid number.',
          tip_percent_out_of_range: 'Tip percentage must be between 0% and 100%.',
          invalid_people: 'Number of people must be a valid integer.',
          people_out_of_range: `Number of people must be between ${MIN_PEOPLE} and ${MAX_PEOPLE}.`,
        } as Record<TipErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        sectionTitle: '会計・チップ設定',
        billLabel: '会計金額（チップ前）',
        billPlaceholder: '例: 200',
        tipRateLabel: 'チップ割合 (%)',
        tipSliderHint: 'スライダーは 0%〜30%（手入力は 0%〜100% 対応）',
        quickTipsLabel: 'よく使う割合',
        serviceQualityLabel: 'サービス満足度で選ぶ',
        serviceLevels: {
          fair: '普通 (10%)',
          good: '満足 (15%)',
          excellent: '大満足 (20%)',
        },
        peopleLabel: '割り勘人数',
        peopleUnit: (n: number) => `${n} 名`,
        peopleRangeHint: `${MIN_PEOPLE}〜${MAX_PEOPLE} 名まで対応`,
        roundingLabel: '端数処理（四捨五入）',
        roundingOptions: {
          none: '端数処理なし (0.01)',
          dime: '0.1 単位で四捨五入',
          yuan: '1 単位で四捨五入',
        } as Record<RoundingMode, string>,
        clear: 'クリア',
        copyResult: '結果をコピー',
        resultTipAmount: 'チップ金額',
        resultTotalAmount: '合計金額',
        resultPerPersonTotal: '1人あたり合計',
        resultPerPersonTip: '1人あたりチップ',
        unroundedRef: (val: string) => `端数処理前: ${val}`,
        billShareLabel: '会計本体',
        tipShareLabel: 'チップ',
        breakdownTitle: '金額構成',
        effectiveTipLabel: (pct: string) => `実質チップ率: ${pct}%`,
        emptyHint: '有効な会計金額・チップ割合・人数を入力すると計算結果が表示されます。',
        copySummary: (d: {
          bill: string
          rate: string
          people: number
          rounding: string
          tip: string
          total: string
          perPerson: string
          perPersonTip: string
        }) =>
          [
            'チップ計算結果',
            `会計金額: ${d.bill}`,
            `チップ割合: ${d.rate}%`,
            `人数: ${d.people}名`,
            `端数処理: ${d.rounding}`,
            `チップ金額: ${d.tip}`,
            `合計金額: ${d.total}`,
            `1人あたり合計: ${d.perPerson}`,
            `1人あたりチップ: ${d.perPersonTip}`,
          ].join('\n'),
        errors: {
          invalid_bill: '会計金額は 0 より大きい有効な数値を入力してください。',
          bill_out_of_range: '会計金額が対応上限を超えています。',
          invalid_tip_percent: 'チップ割合は有効な数値を入力してください。',
          tip_percent_out_of_range: 'チップ割合は 0%〜100% の範囲で入力してください。',
          invalid_people: '人数は有効な整数を入力してください。',
          people_out_of_range: `人数は ${MIN_PEOPLE}〜${MAX_PEOPLE} 名の範囲で入力してください。`,
        } as Record<TipErrorCode, string>,
      }
    }

    return {
      sectionTitle: '账单与小费设置',
      billLabel: '账单金额',
      billPlaceholder: '例如 200',
      tipRateLabel: '小费比例 (%)',
      tipSliderHint: '滑杆范围 0%–30%（手动输入支持 0%–100%）',
      quickTipsLabel: '快捷比例',
      serviceQualityLabel: '按服务质量一键设置',
      serviceLevels: {
        fair: '一般 (10%)',
        good: '满意 (15%)',
        excellent: '非常满意 (20%)',
      },
      peopleLabel: '分摊人数',
      peopleUnit: (n: number) => `${n} 人`,
      peopleRangeHint: `支持 ${MIN_PEOPLE}–${MAX_PEOPLE} 人分摊`,
      roundingLabel: '四舍五入选项',
      roundingOptions: {
        none: '精确到分 (0.01)',
        dime: '四舍五入到角 (0.1)',
        yuan: '四舍五入到元 (1)',
      } as Record<RoundingMode, string>,
      clear: '清空',
      copyResult: '复制结果',
      resultTipAmount: '小费金额',
      resultTotalAmount: '总金额',
      resultPerPersonTotal: '人均金额',
      resultPerPersonTip: '人均小费',
      unroundedRef: (val: string) => `未舍入：${val}`,
      billShareLabel: '账单本金',
      tipShareLabel: '小费',
      breakdownTitle: '费用构成',
      effectiveTipLabel: (pct: string) => `实际小费比例：${pct}%`,
      emptyHint: '请输入有效的账单金额、小费比例与分摊人数，实时查看计算结果。',
      copySummary: (d: {
        bill: string
        rate: string
        people: number
        rounding: string
        tip: string
        total: string
        perPerson: string
        perPersonTip: string
      }) =>
        [
          '小费计算结果',
          `账单金额：${d.bill}`,
          `小费比例：${d.rate}%`,
          `分摊人数：${d.people} 人`,
          `四舍五入：${d.rounding}`,
          `小费金额：${d.tip}`,
          `总金额：${d.total}`,
          `人均金额：${d.perPerson}`,
          `人均小费：${d.perPersonTip}`,
        ].join('\n'),
      errors: {
        invalid_bill: '账单金额必须是大于 0 的有效数字。',
        bill_out_of_range: '账单金额超出支持上限。',
        invalid_tip_percent: '小费比例必须是有效数字。',
        tip_percent_out_of_range: '小费比例必须在 0% 到 100% 之间。',
        invalid_people: '分摊人数必须是有效整数。',
        people_out_of_range: `分摊人数必须在 ${MIN_PEOPLE} 到 ${MAX_PEOPLE} 人之间。`,
      } as Record<TipErrorCode, string>,
    }
  }, [language])

  const hasAnyInput =
    billAmount.trim() !== '' || tipPercent.trim() !== '' || peopleCount.trim() !== ''

  const outcome = useMemo(
    () =>
      calculateTip({
        billAmount,
        tipPercent,
        peopleCount,
        roundingMode,
      }),
    [billAmount, tipPercent, peopleCount, roundingMode]
  )

  const sliderTipValue = useMemo(() => {
    const n = Number(tipPercent)
    if (!Number.isFinite(n)) return 0
    return Math.min(SLIDER_MAX_TIP_PERCENT, Math.max(0, n))
  }, [tipPercent])

  const parsedPeople = useMemo(() => {
    const n = Number(peopleCount)
    if (!Number.isFinite(n) || !Number.isInteger(n)) return null
    return n
  }, [peopleCount])

  const handleAdjustPeople = (delta: number) => {
    const current = parsedPeople ?? MIN_PEOPLE
    const next = Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, current + delta))
    setPeopleCount(String(next))
  }

  const handleClear = () => {
    setBillAmount('')
    setTipPercent('0')
    setPeopleCount('1')
    setRoundingMode('none')
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      bill: formatMoneyExact(d.billAmount),
      rate: formatPercent(d.tipPercent),
      people: d.peopleCount,
      rounding: ui.roundingOptions[d.roundingMode],
      tip: formatMoney(d.tipAmount, d.roundingMode),
      total: formatMoney(d.totalAmount, d.roundingMode),
      perPerson: formatMoney(d.perPersonTotal, d.roundingMode),
      perPersonTip: formatMoney(d.perPersonTip, d.roundingMode),
    })
  }, [outcome, ui])

  const billRatio = useMemo(() => {
    if (!outcome.ok || outcome.data.totalAmount <= 0) return 100
    return Math.min(100, Math.max(0, (outcome.data.billAmount / outcome.data.totalAmount) * 100))
  }, [outcome])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Main Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          {/* Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-orange-500" />
              {ui.sectionTitle}
            </span>
            <div className="flex items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>

          {/* Bill Amount & People Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.billLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                value={billAmount}
                onChange={e => setBillAmount(e.target.value)}
                placeholder={ui.billPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-orange-500" />
                  {ui.peopleLabel}
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.peopleRangeHint}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAdjustPeople(-1)}
                  disabled={parsedPeople !== null && parsedPeople <= MIN_PEOPLE}
                  aria-label="Decrease people"
                  className="p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min={MIN_PEOPLE}
                  max={MAX_PEOPLE}
                  value={peopleCount}
                  onChange={e => setPeopleCount(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm text-center focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={() => handleAdjustPeople(1)}
                  disabled={parsedPeople !== null && parsedPeople >= MAX_PEOPLE}
                  aria-label="Increase people"
                  className="p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Tip Percentage Slider & Presets */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Percent className="w-4 h-4 text-orange-500" />
                {ui.tipRateLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  max="100"
                  value={tipPercent}
                  onChange={e => setTipPercent(e.target.value)}
                  aria-label={ui.tipRateLabel}
                  className="w-24 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm text-right focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
                <span className="text-sm font-mono text-gray-500 dark:text-gray-400">%</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <input
                type="range"
                min="0"
                max={SLIDER_MAX_TIP_PERCENT}
                step="1"
                value={sliderTipValue}
                onChange={e => setTipPercent(e.target.value)}
                className="w-full accent-orange-500 cursor-pointer"
              />
              <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 font-mono">
                <span>0%</span>
                <span>10%</span>
                <span>15%</span>
                <span>20%</span>
                <span>30%</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.tipSliderHint}</p>
            </div>

            {/* Quick Tip Buttons */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.quickTipsLabel}
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_TIP_PRESETS.map(rate => {
                  const active = tipPercent.trim() !== '' && Number(tipPercent) === rate
                  return (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setTipPercent(String(rate))}
                      className={`px-3.5 py-1.5 rounded-lg border text-xs font-mono font-medium transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                      }`}
                    >
                      {rate}%
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Service Quality Presets */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
                <Smile className="w-3.5 h-3.5 text-orange-500" />
                {ui.serviceQualityLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SERVICE_QUALITY_PRESETS.map(item => {
                  const active = tipPercent.trim() !== '' && Number(tipPercent) === item.rate
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTipPercent(String(item.rate))}
                      className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                      }`}
                    >
                      {ui.serviceLevels[item.key]}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Rounding Mode Selector */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.roundingLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {(['none', 'dime', 'yuan'] as RoundingMode[]).map(mode => {
                const active = roundingMode === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRoundingMode(mode)}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                    }`}
                  >
                    {ui.roundingOptions[mode]}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && hasAnyInput && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1">
              {outcome.errors.map(err => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{ui.errors[err]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Results Section */}
        {outcome.ok ? (
          <div className="space-y-5">
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-4">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-300">
                  {ui.resultTotalAmount}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-orange-600 dark:text-orange-400 break-all">
                  {formatMoney(outcome.data.totalAmount, outcome.data.roundingMode)}
                </div>
                {outcome.data.roundingMode !== 'none' && (
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.unroundedRef(formatMoneyExact(outcome.data.rawTotalAmount))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {ui.resultPerPersonTotal}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 break-all">
                  {formatMoney(outcome.data.perPersonTotal, outcome.data.roundingMode)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.peopleUnit(outcome.data.peopleCount)}
                  {outcome.data.roundingMode !== 'none' && (
                    <span className="ml-1.5 font-mono">
                      ({ui.unroundedRef(formatMoneyExact(outcome.data.rawPerPersonTotal))})
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.resultTipAmount}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100 break-all">
                  {formatMoney(outcome.data.tipAmount, outcome.data.roundingMode)}
                </div>
                {outcome.data.roundingMode !== 'none' && (
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.unroundedRef(formatMoneyExact(outcome.data.rawTipAmount))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.resultPerPersonTip}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100 break-all">
                  {formatMoney(outcome.data.perPersonTip, outcome.data.roundingMode)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.effectiveTipLabel(formatPercent(outcome.data.effectiveTipPercent))}
                </div>
              </div>
            </div>

            {/* Visual Share Breakdown */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <span>{ui.breakdownTitle}</span>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {ui.billShareLabel}: {formatMoneyExact(outcome.data.billAmount)} +{' '}
                  {ui.tipShareLabel}: {formatMoney(outcome.data.tipAmount, outcome.data.roundingMode)}
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                <div
                  className="bg-blue-500 h-full transition-all duration-200"
                  style={{ width: `${billRatio}%` }}
                />
                <div
                  className="bg-orange-500 h-full transition-all duration-200"
                  style={{ width: `${Math.max(0, 100 - billRatio)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  {ui.billShareLabel} ({billRatio.toFixed(1)}%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                  {ui.tipShareLabel} ({Math.max(0, 100 - billRatio).toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}
      </div>
    </ToolPage>
  )
}
