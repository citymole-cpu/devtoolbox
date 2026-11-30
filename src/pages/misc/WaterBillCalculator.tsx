import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateWaterBill,
  DEFAULT_WATER_TIER_RATES,
  TIER_1_LIMIT,
  TIER_2_LIMIT,
  type WaterErrorReason,
  type WaterInputField,
} from '../../lib/waterBillCalculator'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Droplets,
  Info,
  Minus,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'

interface WaterPreset {
  id: string
  usageTons: string
  peopleCount: string
  lastMonthTons: string
  label: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

const WATER_PRESETS: WaterPreset[] = [
  {
    id: 'tier1-12',
    usageTons: '12',
    peopleCount: '2',
    lastMonthTons: '10',
    label: {
      'zh-CN': '第一档日常 (12吨/2人)',
      'en-US': 'Tier 1 Daily (12t / 2 ppl)',
      'ja-JP': '第1段階・日常 (12t / 2人)',
    },
  },
  {
    id: 'tier2-20',
    usageTons: '20',
    peopleCount: '3',
    lastMonthTons: '15',
    label: {
      'zh-CN': '第二档家庭 (20吨/3人)',
      'en-US': 'Tier 2 Family (20t / 3 ppl)',
      'ja-JP': '第2段階・家庭 (20t / 3人)',
    },
  },
  {
    id: 'tier3-32',
    usageTons: '32',
    peopleCount: '4',
    lastMonthTons: '24',
    label: {
      'zh-CN': '第三档多人口 (32吨/4人)',
      'en-US': 'Tier 3 Large Home (32t / 4 ppl)',
      'ja-JP': '第3段階・多人数 (32t / 4人)',
    },
  },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatUnitPrice(value: number): string {
  return value.toFixed(4)
}

function formatTons(value: number): string {
  return Number.isInteger(value) ? String(value) : Number(value.toFixed(2)).toString()
}

export default function WaterBillCalculator() {
  const { language } = useI18n()

  const [usageTons, setUsageTons] = useState<string>('20')
  const [peopleCount, setPeopleCount] = useState<string>('3')
  const [lastMonthTons, setLastMonthTons] = useState<string>('15')

  const [tier1Rate, setTier1Rate] = useState<string>(
    String(DEFAULT_WATER_TIER_RATES.tier1)
  )
  const [tier2Rate, setTier2Rate] = useState<string>(
    String(DEFAULT_WATER_TIER_RATES.tier2)
  )
  const [tier3Rate, setTier3Rate] = useState<string>(
    String(DEFAULT_WATER_TIER_RATES.tier3)
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        copyResult: 'Copy Result',
        clear: 'Clear',
        resetRates: 'Reset Default Rates',
        usageLabel: 'Monthly Water Usage (tons / m³)',
        usagePlaceholder: 'e.g. 20',
        peopleLabel: 'Household Size (people, optional)',
        peoplePlaceholder: 'e.g. 3 (for per-capita stats)',
        lastMonthLabel: 'Last Month Usage (tons, optional)',
        lastMonthPlaceholder: 'e.g. 15 (for MoM comparison)',
        tierRatesTitle: '3-Tier Unit Prices (CNY/ton, Editable)',
        tierRatesFeeNote:
          'Default reference rates include water resource fee & sewage treatment fee',
        tier1Label: `Tier 1 (0–${TIER_1_LIMIT} tons)`,
        tier2Label: `Tier 2 (${TIER_1_LIMIT + 1}–${TIER_2_LIMIT} tons)`,
        tier3Label: `Tier 3 (${TIER_2_LIMIT + 1}+ tons)`,
        currency: 'CNY',
        tonUnit: 'tons',
        rateUnit: 'CNY/ton',
        personUnit: 'ppl',
        perPersonTonUnit: 'tons/person',
        perPersonCostUnit: 'CNY/person',
        totalBillLabel: 'Total Water Bill',
        avgPriceLabel: 'Average Unit Price',
        totalUsageLabel: 'Total Water Usage',
        currentTierLabel: 'Current Tier Status',
        tierNames: {
          0: 'Zero Usage',
          1: 'Tier 1',
          2: 'Tier 2',
          3: 'Tier 3',
        } as Record<0 | 1 | 2 | 3, string>,
        remainingTierHint: (rem: number, nextTier: number) =>
          `${formatTons(rem)} tons left before Tier ${nextTier}`,
        tier3MaxHint: 'Entered highest Tier 3 bracket',
        perCapitaTitle: 'Per-Capita Summary',
        perCapitaPeopleLabel: 'Household Size',
        perCapitaTonsLabel: 'Water per Person',
        perCapitaCostLabel: 'Bill per Person',
        tierTableTitle: 'Tiered Water Bill Breakdown',
        colTier: 'Tier',
        colRange: 'Usage Range',
        colUsage: 'Usage (tons)',
        colRate: 'Unit Price',
        colSubtotal: 'Subtotal (CNY)',
        colShare: 'Cost Share',
        rangeLabels: {
          1: `0 – ${TIER_1_LIMIT} tons`,
          2: `${TIER_1_LIMIT + 1} – ${TIER_2_LIMIT} tons`,
          3: `${TIER_2_LIMIT + 1}+ tons`,
        } as Record<1 | 2 | 3, string>,
        lastMonthTitle: 'Month-over-Month Comparison (vs. Last Month)',
        lastMonthNote: 'Last month bill is estimated using the current tiered unit prices.',
        lastMonthUsageTitle: 'Last Month Usage',
        lastMonthBillTitle: 'Last Month Est. Bill',
        usageChangeTitle: 'Usage Change',
        billChangeTitle: 'Bill Change',
        unchanged: 'Unchanged',
        emptyHint:
          'Enter your monthly water usage (tons) to calculate tiered water bills, average unit price, per-capita stats, and month-over-month comparison.',
        disclaimer:
          'Note: The 3-tier thresholds (0–15 / 16–25 / 26+ tons) and unit prices (3.5 / 5.0 / 7.0 CNY/ton, inclusive of water resource fee and sewage treatment fee) are reference values only. Actual residential water tier quotas and comprehensive water rates vary by city and household population—please refer to your local water utility standards.',
        fieldNames: {
          usageTons: 'Monthly water usage',
          tier1Rate: 'Tier 1 unit price',
          tier2Rate: 'Tier 2 unit price',
          tier3Rate: 'Tier 3 unit price',
          peopleCount: 'Household size',
          lastMonthTons: 'Last month usage',
        } as Record<WaterInputField, string>,
        reasonMessages: {
          empty: 'cannot be empty',
          not_number: 'must be a valid number',
          negative: 'cannot be negative',
          not_positive: 'must be at least 1',
          not_integer: 'must be a whole integer',
          out_of_range: 'exceeds the maximum allowed range',
        } as Record<WaterErrorReason, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'よく使うプリセット',
        copyResult: '結果をコピー',
        clear: 'クリア',
        resetRates: '初期単価に戻す',
        usageLabel: '今月の使用水量（トン / m³）',
        usagePlaceholder: '例: 20',
        peopleLabel: '世帯人数（人・任意）',
        peoplePlaceholder: '例: 3（1人あたり試算用）',
        lastMonthLabel: '先月の使用水量（トン・任意）',
        lastMonthPlaceholder: '例: 15（前月比較用）',
        tierRatesTitle: '3段階水道単価（元/トン・編集可）',
        tierRatesFeeNote: '初期参考単価には水資源費および下水道処理費が含まれます',
        tier1Label: `第1段階（0〜${TIER_1_LIMIT} トン）`,
        tier2Label: `第2段階（${TIER_1_LIMIT + 1}〜${TIER_2_LIMIT} トン）`,
        tier3Label: `第3段階（${TIER_2_LIMIT + 1} トン〜）`,
        currency: '元',
        tonUnit: 'トン',
        rateUnit: '元/トン',
        personUnit: '人',
        perPersonTonUnit: 'トン/人',
        perPersonCostUnit: '元/人',
        totalBillLabel: '今月の水道料金合計',
        avgPriceLabel: '平均単価',
        totalUsageLabel: '総使用水量',
        currentTierLabel: '現在の段階',
        tierNames: {
          0: '使用量 0',
          1: '第1段階',
          2: '第2段階',
          3: '第3段階',
        } as Record<0 | 1 | 2 | 3, string>,
        remainingTierHint: (rem: number, nextTier: number) =>
          `第${nextTier}段階まで残り ${formatTons(rem)} トン`,
        tier3MaxHint: '最上位の第3段階に入っています',
        perCapitaTitle: '1人あたり試算',
        perCapitaPeopleLabel: '世帯人数',
        perCapitaTonsLabel: '1人あたり使用量',
        perCapitaCostLabel: '1人あたり水道代',
        tierTableTitle: '段階別水道料金明細',
        colTier: '段階',
        colRange: '水量区分',
        colUsage: '使用量（トン）',
        colRate: '単価',
        colSubtotal: '小計（元）',
        colShare: '金額構成比',
        rangeLabels: {
          1: `0〜${TIER_1_LIMIT} トン`,
          2: `${TIER_1_LIMIT + 1}〜${TIER_2_LIMIT} トン`,
          3: `${TIER_2_LIMIT + 1} トン以上`,
        } as Record<1 | 2 | 3, string>,
        lastMonthTitle: '先月との比較',
        lastMonthNote: '先月水道料金は現在の段階別単価で試算しています。',
        lastMonthUsageTitle: '先月使用量',
        lastMonthBillTitle: '先月水道代（参考）',
        usageChangeTitle: '使用量増減',
        billChangeTitle: '水道代増減',
        unchanged: '増減なし',
        emptyHint:
          '今月の使用水量（トン）を入力すると、段階別明細・合計金額・平均単価・1人あたり試算・前月比較が表示されます。',
        disclaimer:
          '注：本ツールの段階区分（0〜15 / 16〜25 / 26+ トン）および単価（3.5 / 5.0 / 7.0 元/トン、水資源費・下水道処理費込み）は参考値です。実際の基準は地域の水道局の公式規定に従ってください。',
        fieldNames: {
          usageTons: '今月の使用水量',
          tier1Rate: '第1段階単価',
          tier2Rate: '第2段階単価',
          tier3Rate: '第3段階単価',
          peopleCount: '世帯人数',
          lastMonthTons: '先月の使用水量',
        } as Record<WaterInputField, string>,
        reasonMessages: {
          empty: 'を入力してください',
          not_number: 'は有効な数値で入力してください',
          negative: 'は 0 以上で入力してください（負の値は不可）',
          not_positive: 'は 1 以上で入力してください',
          not_integer: 'は整数で入力してください',
          out_of_range: 'が許容上限を超えています',
        } as Record<WaterErrorReason, string>,
      }
    }

    return {
      presetsTitle: '常用场景预设',
      copyResult: '复制结果',
      clear: '清空',
      resetRates: '恢复默认单价',
      usageLabel: '本月总用水量（吨 / m³）',
      usagePlaceholder: '例如 20',
      peopleLabel: '用水人数（人，可选人均计算）',
      peoplePlaceholder: '例如 3（留空则不算人均）',
      lastMonthLabel: '上月用水量（吨，可选对比）',
      lastMonthPlaceholder: '例如 15（留空则不对比）',
      tierRatesTitle: '三档阶梯水价单价（元/吨，可修改）',
      tierRatesFeeNote: '默认参考价已含水资源费与污水处理费',
      tier1Label: `第一档（0–${TIER_1_LIMIT} 吨）`,
      tier2Label: `第二档（${TIER_1_LIMIT + 1}–${TIER_2_LIMIT} 吨）`,
      tier3Label: `第三档（${TIER_2_LIMIT + 1} 吨以上）`,
      currency: '元',
      tonUnit: '吨',
      rateUnit: '元/吨',
      personUnit: '人',
      perPersonTonUnit: '吨/人',
      perPersonCostUnit: '元/人',
      totalBillLabel: '本月总水费',
      avgPriceLabel: '平均水价',
      totalUsageLabel: '总用水量',
      currentTierLabel: '当前阶梯档位',
      tierNames: {
        0: '零用水',
        1: '第一档',
        2: '第二档',
        3: '第三档',
      } as Record<0 | 1 | 2 | 3, string>,
      remainingTierHint: (rem: number, nextTier: number) =>
        `距离第${nextTier === 2 ? '二' : '三'}档还剩 ${formatTons(rem)} 吨`,
      tier3MaxHint: '已进入最高第三档区间',
      perCapitaTitle: '人均用水与水费',
      perCapitaPeopleLabel: '用水人数',
      perCapitaTonsLabel: '人均用水量',
      perCapitaCostLabel: '人均水费',
      tierTableTitle: '各档阶梯水费明细',
      colTier: '档位',
      colRange: '水量区间',
      colUsage: '本档用水量（吨）',
      colRate: '单价（元/吨）',
      colSubtotal: '水费小计（元）',
      colShare: '水费占比',
      rangeLabels: {
        1: `0–${TIER_1_LIMIT} 吨`,
        2: `${TIER_1_LIMIT + 1}–${TIER_2_LIMIT} 吨`,
        3: `${TIER_2_LIMIT + 1} 吨以上`,
      } as Record<1 | 2 | 3, string>,
      lastMonthTitle: '与上月水费对比',
      lastMonthNote: '上月参考水费按当前三档阶梯单价测算。',
      lastMonthUsageTitle: '上月用水量',
      lastMonthBillTitle: '上月参考水费',
      usageChangeTitle: '用水量增减',
      billChangeTitle: '水费增减',
      unchanged: '持平',
      emptyHint:
        '请输入本月总用水量（吨），即可实时计算各档明细、总水费、平均水价、人均分摊与上月对比。',
      disclaimer:
        '注：页面默认的阶梯档位（0–15 / 16–25 / 26 吨以上）与参考单价（3.5 / 5.0 / 7.0 元/吨，含基本水价、水资源费与污水处理费）均为参考值。各地供水部门分档水量、阶梯周期与综合水价标准不同（部分城市支持多人口申请增容），实际收费请以当地供水部门公布标准为准。',
      fieldNames: {
        usageTons: '本月总用水量',
        tier1Rate: '第一档单价',
        tier2Rate: '第二档单价',
        tier3Rate: '第三档单价',
        peopleCount: '用水人数',
        lastMonthTons: '上月用水量',
      } as Record<WaterInputField, string>,
      reasonMessages: {
        empty: '不能为空',
        not_number: '必须为有效数字',
        negative: '不能为负数',
        not_positive: '必须大于或等于 1',
        not_integer: '必须为正整数',
        out_of_range: '超出允许范围',
      } as Record<WaterErrorReason, string>,
    }
  }, [language])

  const calcResult = useMemo(
    () =>
      calculateWaterBill({
        usageTons,
        tier1Rate,
        tier2Rate,
        tier3Rate,
        peopleCount,
        lastMonthTons,
      }),
    [usageTons, tier1Rate, tier2Rate, tier3Rate, peopleCount, lastMonthTons]
  )

  const invalidFields = useMemo(() => {
    const set = new Set<WaterInputField>()
    if (!calcResult.ok && !calcResult.isEmpty) {
      for (const err of calcResult.errors) {
        set.add(err.field)
      }
    }
    return set
  }, [calcResult])

  const inputClass = (field: WaterInputField) =>
    `w-full px-3.5 py-2.5 rounded-lg border font-mono text-sm bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 ${
      invalidFields.has(field)
        ? 'border-red-500 dark:border-red-500 focus:ring-red-500/30 focus:border-red-500'
        : 'border-gray-300 dark:border-gray-700 focus:ring-sky-500/40 focus:border-sky-500'
    }`

  const applyPreset = (preset: WaterPreset) => {
    setUsageTons(preset.usageTons)
    setPeopleCount(preset.peopleCount)
    setLastMonthTons(preset.lastMonthTons)
  }

  const handleClear = () => {
    setUsageTons('')
    setPeopleCount('')
    setLastMonthTons('')
  }

  const handleResetRates = () => {
    setTier1Rate(String(DEFAULT_WATER_TIER_RATES.tier1))
    setTier2Rate(String(DEFAULT_WATER_TIER_RATES.tier2))
    setTier3Rate(String(DEFAULT_WATER_TIER_RATES.tier3))
  }

  const copySummaryText = useMemo(() => {
    if (!calcResult.ok || !calcResult.data) return ''
    const { tiered, perCapita, lastMonth } = calcResult.data
    const lines: string[] = [
      `${ui.totalUsageLabel}: ${formatTons(tiered.totalTons)} ${ui.tonUnit}`,
      `${ui.totalBillLabel}: ${formatMoney(tiered.totalCost)} ${ui.currency}`,
      `${ui.avgPriceLabel}: ${formatUnitPrice(tiered.averagePrice)} ${ui.rateUnit}`,
      `---`,
    ]

    for (const tier of tiered.tiers) {
      lines.push(
        `${ui.tierNames[tier.tier]} (${ui.rangeLabels[tier.tier]}): ${formatTons(tier.tons)} ${ui.tonUnit} × ${tier.rate} = ${formatMoney(tier.cost)} ${ui.currency}`
      )
    }

    if (perCapita) {
      lines.push(
        `---`,
        `${ui.perCapitaPeopleLabel}: ${perCapita.peopleCount} ${ui.personUnit}`,
        `${ui.perCapitaTonsLabel}: ${formatTons(perCapita.tonsPerPerson)} ${ui.perPersonTonUnit}`,
        `${ui.perCapitaCostLabel}: ${formatMoney(perCapita.costPerPerson)} ${ui.perPersonCostUnit}`
      )
    }

    if (lastMonth) {
      const signBill = lastMonth.billDiff > 0 ? '+' : ''
      const pctStr =
        lastMonth.billChangePercent !== null
          ? ` (${lastMonth.billChangePercent > 0 ? '+' : ''}${lastMonth.billChangePercent.toFixed(1)}%)`
          : ''
      lines.push(
        `---`,
        `${ui.lastMonthUsageTitle}: ${formatTons(lastMonth.lastMonthTons)} ${ui.tonUnit}`,
        `${ui.lastMonthBillTitle}: ${formatMoney(lastMonth.lastMonthBill)} ${ui.currency}`,
        `${ui.billChangeTitle}: ${signBill}${formatMoney(lastMonth.billDiff)} ${ui.currency}${pctStr}`
      )
    }

    return lines.join('\n')
  }, [calcResult, ui])

  const formatSignedMoney = (v: number) =>
    `${v > 0 ? '+' : v < 0 ? '-' : ''}${formatMoney(Math.abs(v))} ${ui.currency}`

  const formatSignedTons = (v: number) =>
    `${v > 0 ? '+' : v < 0 ? '-' : ''}${formatTons(Math.abs(v))} ${ui.tonUnit}`

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              {ui.presetsTitle}
            </span>
            {WATER_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 hover:border-sky-400 dark:hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
              >
                {preset.label[language] ?? preset.label['zh-CN']}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {calcResult.ok && (
              <CopyButton text={copySummaryText} label={ui.copyResult} />
            )}
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {ui.clear}
            </button>
          </div>
        </div>

        {/* Inputs Panel */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.usageLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={usageTons}
                onChange={e => setUsageTons(e.target.value)}
                placeholder={ui.usagePlaceholder}
                className={inputClass('usageTons')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.peopleLabel}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={peopleCount}
                onChange={e => setPeopleCount(e.target.value)}
                placeholder={ui.peoplePlaceholder}
                className={inputClass('peopleCount')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.lastMonthLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={lastMonthTons}
                onChange={e => setLastMonthTons(e.target.value)}
                placeholder={ui.lastMonthPlaceholder}
                className={inputClass('lastMonthTons')}
              />
            </div>
          </div>

          {/* Tiered Unit Prices */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {ui.tierRatesTitle}
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  ({ui.tierRatesFeeNote})
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetRates}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                {ui.resetRates}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.tier1Label}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={tier1Rate}
                  onChange={e => setTier1Rate(e.target.value)}
                  className={inputClass('tier1Rate')}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.tier2Label}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={tier2Rate}
                  onChange={e => setTier2Rate(e.target.value)}
                  className={inputClass('tier2Rate')}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.tier3Label}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={tier3Rate}
                  onChange={e => setTier3Rate(e.target.value)}
                  className={inputClass('tier3Rate')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Error / Empty State */}
        {!calcResult.ok || !calcResult.data ? (
          calcResult.isEmpty ? (
            <div className="flex items-center gap-2.5 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
              <Droplets className="w-4 h-4 text-sky-500 shrink-0" />
              <span>{ui.emptyHint}</span>
            </div>
          ) : (
            <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-xl p-4 space-y-1.5">
              {calcResult.errors.map((err, idx) => (
                <div
                  key={`${err.field}-${idx}`}
                  className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {ui.fieldNames[err.field]} {ui.reasonMessages[err.reason]}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : (
          <>
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Cost */}
              <div className="bg-gradient-to-br from-sky-500 to-cyan-600 text-white rounded-xl p-5 shadow-sm">
                <div className="text-xs font-medium text-sky-100">
                  {ui.totalBillLabel}
                </div>
                <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tracking-tight">
                  {formatMoney(calcResult.data.tiered.totalCost)}
                  <span className="ml-1.5 text-sm font-normal text-sky-100">
                    {ui.currency}
                  </span>
                </div>
              </div>

              {/* Average Unit Price */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.avgPriceLabel}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatUnitPrice(calcResult.data.tiered.averagePrice)}
                  <span className="ml-1.5 text-xs font-normal text-gray-500">
                    {ui.rateUnit}
                  </span>
                </div>
              </div>

              {/* Total Usage */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.totalUsageLabel}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatTons(calcResult.data.tiered.totalTons)}
                  <span className="ml-1.5 text-xs font-normal text-gray-500">
                    {ui.tonUnit}
                  </span>
                </div>
              </div>

              {/* Current Tier */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.currentTierLabel}
                </div>
                <div className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100">
                  {ui.tierNames[calcResult.data.tiered.currentTier]}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {calcResult.data.tiered.currentTier === 3
                    ? ui.tier3MaxHint
                    : calcResult.data.tiered.remainingInTier !== null
                      ? ui.remainingTierHint(
                          calcResult.data.tiered.remainingInTier,
                          calcResult.data.tiered.currentTier === 2 ? 3 : 2
                        )
                      : null}
                </div>
              </div>
            </div>

            {/* Per-Capita Summary Card */}
            {calcResult.data.perCapita && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-500" />
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.perCapitaTitle}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.perCapitaPeopleLabel}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {calcResult.data.perCapita.peopleCount}{' '}
                      <span className="text-xs font-normal text-gray-500">
                        {ui.personUnit}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.perCapitaTonsLabel}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {formatTons(calcResult.data.perCapita.tonsPerPerson)}{' '}
                      <span className="text-xs font-normal text-gray-500">
                        {ui.perPersonTonUnit}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/50 p-3.5">
                    <div className="text-xs text-sky-700 dark:text-sky-300">
                      {ui.perCapitaCostLabel}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono text-sky-700 dark:text-sky-300">
                      {formatMoney(calcResult.data.perCapita.costPerPerson)}{' '}
                      <span className="text-xs font-normal">
                        {ui.perPersonCostUnit}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tier Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.tierTableTitle}
                </h2>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {formatMoney(calcResult.data.tiered.totalCost)} {ui.currency}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800/70 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">{ui.colTier}</th>
                      <th className="px-4 py-2.5 font-medium">{ui.colRange}</th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colUsage}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colRate}
                      </th>
                      <th className="px-4 py-2.5 font-medium text-right">
                        {ui.colSubtotal}
                      </th>
                      <th className="px-4 py-2.5 font-medium w-40">
                        {ui.colShare}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono text-xs sm:text-sm">
                    {calcResult.data.tiered.tiers.map(row => {
                      const barColor =
                        row.tier === 1
                          ? 'bg-emerald-500'
                          : row.tier === 2
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                      return (
                        <tr
                          key={row.tier}
                          className="hover:bg-sky-50/40 dark:hover:bg-sky-950/15 transition-colors"
                        >
                          <td className="px-4 py-3 font-sans font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                            {ui.tierNames[row.tier]}
                          </td>
                          <td className="px-4 py-3 font-sans text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {ui.rangeLabels[row.tier]}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                            {formatTons(row.tons)}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-500 dark:text-gray-400">
                            {row.rate.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-gray-100">
                            {formatMoney(row.cost)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${barColor} transition-all`}
                                  style={{ width: `${row.costPercent}%` }}
                                />
                              </div>
                              <span className="w-12 text-right text-xs text-gray-500 dark:text-gray-400">
                                {row.costPercent.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Last Month Comparison Card */}
            {calcResult.data.lastMonth && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {ui.lastMonthTitle}
                  </h2>
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    {ui.lastMonthNote}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.lastMonthUsageTitle}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {formatTons(calcResult.data.lastMonth.lastMonthTons)}{' '}
                      <span className="text-xs font-normal text-gray-500">
                        {ui.tonUnit}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.lastMonthBillTitle}
                    </div>
                    <div className="mt-1 text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {formatMoney(calcResult.data.lastMonth.lastMonthBill)}{' '}
                      <span className="text-xs font-normal text-gray-500">
                        {ui.currency}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.usageChangeTitle}
                    </div>
                    <div
                      className={`mt-1 flex items-center gap-1 text-lg font-semibold font-mono ${
                        calcResult.data.lastMonth.tonsDiff > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : calcResult.data.lastMonth.tonsDiff < 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {calcResult.data.lastMonth.tonsDiff > 0 ? (
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                      ) : calcResult.data.lastMonth.tonsDiff < 0 ? (
                        <ArrowDownRight className="w-4 h-4 shrink-0" />
                      ) : (
                        <Minus className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {calcResult.data.lastMonth.tonsDiff === 0
                          ? ui.unchanged
                          : formatSignedTons(calcResult.data.lastMonth.tonsDiff)}
                      </span>
                      {calcResult.data.lastMonth.tonsChangePercent !== null && (
                        <span className="text-xs font-normal">
                          (
                          {calcResult.data.lastMonth.tonsChangePercent > 0
                            ? '+'
                            : ''}
                          {calcResult.data.lastMonth.tonsChangePercent.toFixed(1)}
                          %)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3.5">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.billChangeTitle}
                    </div>
                    <div
                      className={`mt-1 flex items-center gap-1 text-lg font-semibold font-mono ${
                        calcResult.data.lastMonth.billDiff > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : calcResult.data.lastMonth.billDiff < 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {calcResult.data.lastMonth.billDiff > 0 ? (
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                      ) : calcResult.data.lastMonth.billDiff < 0 ? (
                        <ArrowDownRight className="w-4 h-4 shrink-0" />
                      ) : (
                        <Minus className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {calcResult.data.lastMonth.billDiff === 0
                          ? ui.unchanged
                          : formatSignedMoney(calcResult.data.lastMonth.billDiff)}
                      </span>
                      {calcResult.data.lastMonth.billChangePercent !== null && (
                        <span className="text-xs font-normal">
                          (
                          {calcResult.data.lastMonth.billChangePercent > 0
                            ? '+'
                            : ''}
                          {calcResult.data.lastMonth.billChangePercent.toFixed(1)}
                          %)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Reference Notice / Disclaimer */}
        <div className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-800 rounded-xl px-4 py-3">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-gray-400" />
          <span>{ui.disclaimer}</span>
        </div>
      </div>
    </ToolPage>
  )
}
