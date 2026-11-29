import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateElectricityBill,
  DEFAULT_TIER_RATES,
  DEFAULT_TOU_RATES,
  TIER_1_LIMIT,
  TIER_2_LIMIT,
  type ElectricityBillingMode,
  type ElectricityErrorReason,
  type ElectricityInputField,
} from '../../lib/electricityBillCalculator'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  Minus,
  RotateCcw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'

interface ElectricityPreset {
  id: string
  mode: ElectricityBillingMode
  usageKwh: string
  peakKwh: string
  valleyKwh: string
  lastMonthKwh: string
  label: {
    'zh-CN': string
    'en-US': string
    'ja-JP': string
  }
}

const ELECTRICITY_PRESETS: ElectricityPreset[] = [
  {
    id: 'tier1-180',
    mode: 'tiered',
    usageKwh: '180',
    peakKwh: '110',
    valleyKwh: '70',
    lastMonthKwh: '150',
    label: {
      'zh-CN': '第一档日常 (180度)',
      'en-US': 'Tier 1 Daily (180 kWh)',
      'ja-JP': '第1段階・日常 (180 kWh)',
    },
  },
  {
    id: 'tier2-320',
    mode: 'tiered',
    usageKwh: '320',
    peakKwh: '200',
    valleyKwh: '120',
    lastMonthKwh: '260',
    label: {
      'zh-CN': '第二档家庭 (320度)',
      'en-US': 'Tier 2 Home (320 kWh)',
      'ja-JP': '第2段階・家庭 (320 kWh)',
    },
  },
  {
    id: 'tier3-520',
    mode: 'tiered',
    usageKwh: '520',
    peakKwh: '320',
    valleyKwh: '200',
    lastMonthKwh: '380',
    label: {
      'zh-CN': '第三档夏季 (520度)',
      'en-US': 'Tier 3 Summer (520 kWh)',
      'ja-JP': '第3段階・夏期 (520 kWh)',
    },
  },
  {
    id: 'tou-night-400',
    mode: 'tou',
    usageKwh: '400',
    peakKwh: '140',
    valleyKwh: '260',
    lastMonthKwh: '350',
    label: {
      'zh-CN': '峰谷夜省电 (峰140+谷260)',
      'en-US': 'TOU Night Saver (140P+260V)',
      'ja-JP': '時間帯別・夜型 (140昼+260夜)',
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

function formatKwh(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2)
}

export default function ElectricityBillCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<ElectricityBillingMode>('tiered')
  const [usageKwh, setUsageKwh] = useState<string>('320')
  const [tier1Rate, setTier1Rate] = useState<string>(String(DEFAULT_TIER_RATES.tier1))
  const [tier2Rate, setTier2Rate] = useState<string>(String(DEFAULT_TIER_RATES.tier2))
  const [tier3Rate, setTier3Rate] = useState<string>(String(DEFAULT_TIER_RATES.tier3))

  const [peakKwh, setPeakKwh] = useState<string>('140')
  const [valleyKwh, setValleyKwh] = useState<string>('260')
  const [peakRate, setPeakRate] = useState<string>(String(DEFAULT_TOU_RATES.peak))
  const [valleyRate, setValleyRate] = useState<string>(String(DEFAULT_TOU_RATES.valley))

  const [lastMonthKwh, setLastMonthKwh] = useState<string>('260')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        copyResult: 'Copy Result',
        clear: 'Clear',
        resetRates: 'Reset Default Rates',
        modeLabel: 'Billing Mode',
        modeTiered: 'Tiered Pricing (3 Tiers)',
        modeTieredDesc: '0–230 / 231–400 / 401+ kWh',
        modeTou: 'Peak / Valley TOU + Comparison',
        modeTouDesc: 'Compare TOU bill against non-TOU tiered bill',
        usageLabel: 'Monthly Electricity Usage (kWh)',
        usagePlaceholder: 'e.g. 320',
        lastMonthLabel: 'Last Month Usage (kWh, Optional)',
        lastMonthPlaceholder: 'e.g. 260 (for MoM comparison)',
        tierRatesTitle: 'Tiered Unit Prices (CNY/kWh, Editable)',
        tierRatesCompareNote: 'Used for non-TOU comparison & last-month estimate',
        tier1Label: `Tier 1 (0–${TIER_1_LIMIT} kWh)`,
        tier2Label: `Tier 2 (${TIER_1_LIMIT + 1}–${TIER_2_LIMIT} kWh)`,
        tier3Label: `Tier 3 (${TIER_2_LIMIT + 1}+ kWh)`,
        touInputsTitle: 'Peak / Valley Usage & Rates',
        peakKwhLabel: 'Peak Usage (kWh)',
        peakRateLabel: 'Peak Unit Price (CNY/kWh)',
        valleyKwhLabel: 'Valley Usage (kWh)',
        valleyRateLabel: 'Valley Unit Price (CNY/kWh)',
        currency: 'CNY',
        kwhUnit: 'kWh',
        rateUnit: 'CNY/kWh',
        totalBillLabel: 'Total Electricity Bill',
        touBillLabel: 'TOU Total Bill',
        tieredBillLabel: 'Tiered Total Bill',
        avgPriceLabel: 'Average Unit Price',
        totalUsageLabel: 'Total Usage',
        currentTierLabel: 'Current Tier Status',
        tierNames: {
          0: 'Zero Usage',
          1: 'Tier 1',
          2: 'Tier 2',
          3: 'Tier 3',
        } as Record<0 | 1 | 2 | 3, string>,
        remainingTierHint: (rem: number, nextTier: number) =>
          `${formatKwh(rem)} kWh left before Tier ${nextTier}`,
        tier3MaxHint: 'Entered highest Tier 3 bracket',
        touVerdictTouCheaper: (saved: number, pct: number) =>
          `Peak/Valley TOU is cheaper — saves ${formatMoney(saved)} CNY (${pct.toFixed(1)}% less than non-TOU tiered pricing).`,
        touVerdictTieredCheaper: (extra: number, pct: number) =>
          `Non-TOU Tiered pricing is cheaper — TOU costs ${formatMoney(extra)} CNY more (+${pct.toFixed(1)}% vs tiered).`,
        touVerdictEqual:
          'Peak/Valley TOU and non-TOU Tiered pricing result in the exact same bill.',
        touBreakdownTitle: 'Peak / Valley Breakdown',
        peakRow: 'Peak Period',
        valleyRow: 'Valley Period',
        touCompareTitle: 'TOU vs. Non-TOU Tiered Comparison',
        tierTableTitle: 'Tiered Billing Breakdown',
        tierTableCompareTitle: 'Equivalent Non-TOU Tiered Breakdown (For Comparison)',
        colTier: 'Tier',
        colRange: 'Range',
        colUsage: 'Usage (kWh)',
        colRate: 'Unit Price',
        colSubtotal: 'Subtotal (CNY)',
        colShare: 'Cost Share',
        rangeLabels: {
          1: `0 – ${TIER_1_LIMIT} kWh`,
          2: `${TIER_1_LIMIT + 1} – ${TIER_2_LIMIT} kWh`,
          3: `${TIER_2_LIMIT + 1}+ kWh`,
        } as Record<1 | 2 | 3, string>,
        lastMonthTitle: 'Month-over-Month Comparison (vs. Last Month)',
        lastMonthNote: 'Last month bill is estimated using the current tiered unit prices.',
        lastMonthUsageTitle: 'Last Month Usage',
        lastMonthBillTitle: 'Last Month Est. Bill',
        usageChangeTitle: 'Usage Change',
        billChangeTitle: 'Bill Change',
        unchanged: 'Unchanged',
        emptyHint:
          'Enter your monthly electricity usage (or peak & valley usage) to calculate tiered bills, average price, and comparisons.',
        disclaimer:
          'Note: The 3-tier thresholds (0–230 / 231–400 / 401+ kWh) and unit prices (0.55 / 0.60 / 0.85 CNY/kWh; Peak 0.58 / Valley 0.30 CNY/kWh) are reference values only. Actual residential tier thresholds, TOU hours, and unit rates vary by local power utility—please follow your local utility standards.',
        fieldNames: {
          usageKwh: 'Monthly usage',
          tier1Rate: 'Tier 1 unit price',
          tier2Rate: 'Tier 2 unit price',
          tier3Rate: 'Tier 3 unit price',
          peakKwh: 'Peak usage',
          valleyKwh: 'Valley usage',
          peakRate: 'Peak unit price',
          valleyRate: 'Valley unit price',
          lastMonthKwh: 'Last month usage',
        } as Record<ElectricityInputField, string>,
        reasonMessages: {
          empty: 'cannot be empty',
          not_number: 'must be a valid number',
          negative: 'cannot be negative',
          out_of_range: 'exceeds the maximum allowed range',
        } as Record<ElectricityErrorReason, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'よく使うプリセット',
        copyResult: '結果をコピー',
        clear: 'クリア',
        resetRates: '初期単価に戻す',
        modeLabel: '計算モード',
        modeTiered: '3段階従量料金',
        modeTieredDesc: '0〜230 / 231〜400 / 401+ kWh',
        modeTou: '時間帯別（ピーク/オフピーク）比較',
        modeTouDesc: '時間帯別料金と通常の段階料金を比較',
        usageLabel: '今月の使用電力量（kWh / 度）',
        usagePlaceholder: '例: 320',
        lastMonthLabel: '先月の使用電力量（kWh、任意）',
        lastMonthPlaceholder: '例: 260（前月比較用）',
        tierRatesTitle: '段階別単価（元/kWh・編集可）',
        tierRatesCompareNote: '通常段階料金との比較および先月試算に使用',
        tier1Label: `第1段階（0〜${TIER_1_LIMIT} kWh）`,
        tier2Label: `第2段階（${TIER_1_LIMIT + 1}〜${TIER_2_LIMIT} kWh）`,
        tier3Label: `第3段階（${TIER_2_LIMIT + 1} kWh〜）`,
        touInputsTitle: 'ピーク・オフピーク使用量と単価',
        peakKwhLabel: 'ピーク使用量（kWh）',
        peakRateLabel: 'ピーク単価（元/kWh）',
        valleyKwhLabel: 'オフピーク使用量（kWh）',
        valleyRateLabel: 'オフピーク単価（元/kWh）',
        currency: '元',
        kwhUnit: '度',
        rateUnit: '元/度',
        totalBillLabel: '電気代合計',
        touBillLabel: '時間帯別 電気代合計',
        tieredBillLabel: '通常段階料金 電気代',
        avgPriceLabel: '平均単価',
        totalUsageLabel: '合計使用電力量',
        currentTierLabel: '現在の段階',
        tierNames: {
          0: '使用量 0',
          1: '第1段階',
          2: '第2段階',
          3: '第3段階',
        } as Record<0 | 1 | 2 | 3, string>,
        remainingTierHint: (rem: number, nextTier: number) =>
          `第${nextTier}段階まで残り ${formatKwh(rem)} 度`,
        tier3MaxHint: '最上位の第3段階に入っています',
        touVerdictTouCheaper: (saved: number, pct: number) =>
          `時間帯別プランがお得です！通常の段階料金より ${formatMoney(saved)} 元（${pct.toFixed(1)}%）節約できます。`,
        touVerdictTieredCheaper: (extra: number, pct: number) =>
          `通常の段階料金がお得です！時間帯別は段階料金より ${formatMoney(extra)} 元（+${pct.toFixed(1)}%）高くなります。`,
        touVerdictEqual:
          '時間帯別プランと通常の段階料金の合計金額は同じです。',
        touBreakdownTitle: 'ピーク・オフピーク内訳',
        peakRow: 'ピーク時間帯',
        valleyRow: 'オフピーク時間帯',
        touCompareTitle: '時間帯別 vs 通常段階料金 比較',
        tierTableTitle: '段階別料金明細',
        tierTableCompareTitle: '同使用量の通常段階料金明細（比較用）',
        colTier: '段階',
        colRange: '電力量区分',
        colUsage: '使用量',
        colRate: '単価',
        colSubtotal: '小計（元）',
        colShare: '金額構成比',
        rangeLabels: {
          1: `0〜${TIER_1_LIMIT} 度`,
          2: `${TIER_1_LIMIT + 1}〜${TIER_2_LIMIT} 度`,
          3: `${TIER_2_LIMIT + 1} 度以上`,
        } as Record<1 | 2 | 3, string>,
        lastMonthTitle: '先月との比較',
        lastMonthNote: '先月電気代は現在の段階別単価で試算しています。',
        lastMonthUsageTitle: '先月使用量',
        lastMonthBillTitle: '先月電気代（参考）',
        usageChangeTitle: '使用量増減',
        billChangeTitle: '電気代増減',
        unchanged: '増減なし',
        emptyHint:
          '今月の使用電力量（またはピーク・オフピーク使用量）を入力すると、段階別電気代・平均単価・比較結果が表示されます。',
        disclaimer:
          '注：本ツールの段階区分（0〜230 / 231〜400 / 401+ 度）および単価（0.55 / 0.60 / 0.85 元/度、ピーク 0.58 / オフピーク 0.30 元/度）は参考値です。実際の基準は地域の電力会社の公式規定に従ってください。',
        fieldNames: {
          usageKwh: '今月の使用電力量',
          tier1Rate: '第1段階単価',
          tier2Rate: '第2段階単価',
          tier3Rate: '第3段階単価',
          peakKwh: 'ピーク使用量',
          valleyKwh: 'オフピーク使用量',
          peakRate: 'ピーク単価',
          valleyRate: 'オフピーク単価',
          lastMonthKwh: '先月の使用電力量',
        } as Record<ElectricityInputField, string>,
        reasonMessages: {
          empty: 'を入力してください',
          not_number: 'は有効な数値で入力してください',
          negative: 'は 0 以上で入力してください（負の値は不可）',
          out_of_range: 'が許容上限を超えています',
        } as Record<ElectricityErrorReason, string>,
      }
    }

    return {
      presetsTitle: '常用场景预设',
      copyResult: '复制结果',
      clear: '清空',
      resetRates: '恢复默认单价',
      modeLabel: '计价模式',
      modeTiered: '阶梯电价计算',
      modeTieredDesc: '0–230 / 231–400 / 401 度以上三档累进',
      modeTou: '峰谷分时计算与对比',
      modeTouDesc: '对比峰谷分时与不分时阶梯价哪种更划算',
      usageLabel: '本月总用电量（度）',
      usagePlaceholder: '例如 320',
      lastMonthLabel: '上月用电量（度，可选对比）',
      lastMonthPlaceholder: '例如 260（留空则不对比）',
      tierRatesTitle: '三档阶梯单价（元/度，可修改）',
      tierRatesCompareNote: '同时用于峰谷对比与上月参考电费估算',
      tier1Label: `第一档（0–${TIER_1_LIMIT} 度）`,
      tier2Label: `第二档（${TIER_1_LIMIT + 1}–${TIER_2_LIMIT} 度）`,
      tier3Label: `第三档（${TIER_2_LIMIT + 1} 度以上）`,
      touInputsTitle: '峰谷分时电量与单价',
      peakKwhLabel: '峰时电量（度）',
      peakRateLabel: '峰时单价（元/度）',
      valleyKwhLabel: '谷时电量（度）',
      valleyRateLabel: '谷时单价（元/度）',
      currency: '元',
      kwhUnit: '度',
      rateUnit: '元/度',
      totalBillLabel: '本月总电费',
      touBillLabel: '峰谷分时总电费',
      tieredBillLabel: '不分时阶梯电费',
      avgPriceLabel: '平均电价',
      totalUsageLabel: '总用电量',
      currentTierLabel: '当前阶梯档位',
      tierNames: {
        0: '零用电',
        1: '第一档',
        2: '第二档',
        3: '第三档',
      } as Record<0 | 1 | 2 | 3, string>,
      remainingTierHint: (rem: number, nextTier: number) =>
        `距离第${nextTier === 2 ? '二' : '三'}档还剩 ${formatKwh(rem)} 度`,
      tier3MaxHint: '已进入最高第三档区间',
      touVerdictTouCheaper: (saved: number, pct: number) =>
        `峰谷分时更划算！比不分时阶梯电价节省 ${formatMoney(saved)} 元（省 ${pct.toFixed(1)}%）。`,
      touVerdictTieredCheaper: (extra: number, pct: number) =>
        `不分时阶梯电价更划算！峰谷分时比阶梯电价多花 ${formatMoney(extra)} 元（高出 ${pct.toFixed(1)}%）。`,
      touVerdictEqual: '峰谷分时与不分时阶梯电价总电费相同。',
      touBreakdownTitle: '峰谷电费明细',
      peakRow: '峰时用电',
      valleyRow: '谷时用电',
      touCompareTitle: '峰谷分时 vs 不分时阶梯电价对比',
      tierTableTitle: '各档阶梯电费明细',
      tierTableCompareTitle: '同等电量不分时阶梯明细（用于对比）',
      colTier: '档位',
      colRange: '电量区间',
      colUsage: '本档电量',
      colRate: '单价',
      colSubtotal: '电费小计',
      colShare: '电费占比',
      rangeLabels: {
        1: `0–${TIER_1_LIMIT} 度`,
        2: `${TIER_1_LIMIT + 1}–${TIER_2_LIMIT} 度`,
        3: `${TIER_2_LIMIT + 1} 度及以上`,
      } as Record<1 | 2 | 3, string>,
      lastMonthTitle: '与上月电费对比',
      lastMonthNote: '上月参考电费按当前三档阶梯单价测算。',
      lastMonthUsageTitle: '上月用电量',
      lastMonthBillTitle: '上月参考电费',
      usageChangeTitle: '用电量增减',
      billChangeTitle: '电费增减',
      unchanged: '持平',
      emptyHint:
        '请输入本月总用电量（或峰谷分时电量），即可实时计算各档明细、总电费与平均电价。',
      disclaimer:
        '注：页面默认的阶梯档位（0–230 / 231–400 / 401 度以上）与单价（0.55 / 0.60 / 0.85 元/度，峰时 0.58 / 谷时 0.30 元/度）均为参考值。各地供电局分档基数、年/月阶梯规则及峰谷时段电价不同，实际收费请以当地供电部门公布标准为准。',
      fieldNames: {
        usageKwh: '本月总用电量',
        tier1Rate: '第一档单价',
        tier2Rate: '第二档单价',
        tier3Rate: '第三档单价',
        peakKwh: '峰时电量',
        valleyKwh: '谷时电量',
        peakRate: '峰时单价',
        valleyRate: '谷时单价',
        lastMonthKwh: '上月用电量',
      } as Record<ElectricityInputField, string>,
      reasonMessages: {
        empty: '不能为空',
        not_number: '必须为有效数字',
        negative: '不能为负数',
        out_of_range: '超出允许范围',
      } as Record<ElectricityErrorReason, string>,
    }
  }, [language])

  const calcResult = useMemo(
    () =>
      calculateElectricityBill({
        mode,
        usageKwh,
        tier1Rate,
        tier2Rate,
        tier3Rate,
        peakKwh,
        valleyKwh,
        peakRate,
        valleyRate,
        lastMonthKwh,
      }),
    [
      mode,
      usageKwh,
      tier1Rate,
      tier2Rate,
      tier3Rate,
      peakKwh,
      valleyKwh,
      peakRate,
      valleyRate,
      lastMonthKwh,
    ]
  )

  const invalidFields = useMemo(() => {
    const set = new Set<ElectricityInputField>()
    if (!calcResult.ok && !calcResult.isEmpty) {
      for (const err of calcResult.errors) {
        set.add(err.field)
      }
    }
    return set
  }, [calcResult])

  const inputClass = (field: ElectricityInputField) =>
    `w-full px-3.5 py-2.5 rounded-lg border font-mono text-sm bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 ${
      invalidFields.has(field)
        ? 'border-red-500 dark:border-red-500 focus:ring-red-500/30 focus:border-red-500'
        : 'border-gray-300 dark:border-gray-700 focus:ring-orange-500/40 focus:border-orange-500'
    }`

  const applyPreset = (preset: ElectricityPreset) => {
    setMode(preset.mode)
    setUsageKwh(preset.usageKwh)
    setPeakKwh(preset.peakKwh)
    setValleyKwh(preset.valleyKwh)
    setLastMonthKwh(preset.lastMonthKwh)
  }

  const handleClear = () => {
    setUsageKwh('')
    setPeakKwh('')
    setValleyKwh('')
    setLastMonthKwh('')
  }

  const handleResetRates = () => {
    setTier1Rate(String(DEFAULT_TIER_RATES.tier1))
    setTier2Rate(String(DEFAULT_TIER_RATES.tier2))
    setTier3Rate(String(DEFAULT_TIER_RATES.tier3))
    setPeakRate(String(DEFAULT_TOU_RATES.peak))
    setValleyRate(String(DEFAULT_TOU_RATES.valley))
  }

  const copySummaryText = useMemo(() => {
    if (!calcResult.ok || !calcResult.data) return ''
    const d = calcResult.data
    const lines: string[] = [
      `${d.mode === 'tiered' ? ui.modeTiered : ui.modeTou}`,
      `${ui.totalUsageLabel}: ${formatKwh(d.totalKwh)} ${ui.kwhUnit}`,
      `${d.mode === 'tiered' ? ui.totalBillLabel : ui.touBillLabel}: ${formatMoney(d.totalCost)} ${ui.currency}`,
      `${ui.avgPriceLabel}: ${formatUnitPrice(d.averagePrice)} ${ui.rateUnit}`,
    ]

    if (d.tou) {
      lines.push(
        `---`,
        `${ui.peakRow}: ${formatKwh(d.tou.peakKwh)} ${ui.kwhUnit} × ${d.tou.peakRate} = ${formatMoney(d.tou.peakCost)} ${ui.currency}`,
        `${ui.valleyRow}: ${formatKwh(d.tou.valleyKwh)} ${ui.kwhUnit} × ${d.tou.valleyRate} = ${formatMoney(d.tou.valleyCost)} ${ui.currency}`,
        `${ui.tieredBillLabel}: ${formatMoney(d.tou.tieredEquivalent.totalCost)} ${ui.currency}`,
        d.tou.cheaperPlan === 'tou'
          ? ui.touVerdictTouCheaper(d.tou.savingsAmount, d.tou.savingsPercentVsTiered)
          : d.tou.cheaperPlan === 'tiered'
            ? ui.touVerdictTieredCheaper(d.tou.savingsAmount, d.tou.savingsPercentVsTiered)
            : ui.touVerdictEqual
      )
    } else {
      lines.push(`---`)
      for (const tier of d.tiered.tiers) {
        lines.push(
          `${ui.tierNames[tier.tier]} (${ui.rangeLabels[tier.tier]}): ${formatKwh(tier.kwh)} ${ui.kwhUnit} × ${tier.rate} = ${formatMoney(tier.cost)} ${ui.currency}`
        )
      }
    }

    if (d.lastMonth) {
      const lm = d.lastMonth
      const signBill = lm.billDiff > 0 ? '+' : ''
      const pctStr =
        lm.billChangePercent !== null
          ? ` (${lm.billChangePercent > 0 ? '+' : ''}${lm.billChangePercent.toFixed(1)}%)`
          : ''
      lines.push(
        `---`,
        `${ui.lastMonthUsageTitle}: ${formatKwh(lm.lastMonthKwh)} ${ui.kwhUnit}`,
        `${ui.lastMonthBillTitle}: ${formatMoney(lm.lastMonthBill)} ${ui.currency}`,
        `${ui.billChangeTitle}: ${signBill}${formatMoney(lm.billDiff)} ${ui.currency}${pctStr}`
      )
    }

    return lines.join('\n')
  }, [calcResult, ui])

  const formatSignedMoney = (v: number) =>
    `${v > 0 ? '+' : v < 0 ? '-' : ''}${formatMoney(Math.abs(v))} ${ui.currency}`

  const formatSignedKwh = (v: number) =>
    `${v > 0 ? '+' : v < 0 ? '-' : ''}${formatKwh(Math.abs(v))} ${ui.kwhUnit}`

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}
            </span>
            {ELECTRICITY_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-200 hover:border-orange-400 dark:hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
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

        {/* Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('tiered')}
            className={`text-left p-4 rounded-xl border transition-all ${
              mode === 'tiered'
                ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-2 ring-orange-500/20'
                : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
              <Layers
                className={`w-4 h-4 ${
                  mode === 'tiered' ? 'text-orange-500' : 'text-gray-400'
                }`}
              />
              {ui.modeTiered}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ui.modeTieredDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode('tou')}
            className={`text-left p-4 rounded-xl border transition-all ${
              mode === 'tou'
                ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-2 ring-orange-500/20'
                : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
              <Clock
                className={`w-4 h-4 ${
                  mode === 'tou' ? 'text-orange-500' : 'text-gray-400'
                }`}
              />
              {ui.modeTou}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ui.modeTouDesc}
            </p>
          </button>
        </div>

        {/* Inputs Panel */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          {mode === 'tiered' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.usageLabel}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={usageKwh}
                  onChange={e => setUsageKwh(e.target.value)}
                  placeholder={ui.usagePlaceholder}
                  className={inputClass('usageKwh')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.lastMonthLabel}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={lastMonthKwh}
                  onChange={e => setLastMonthKwh(e.target.value)}
                  placeholder={ui.lastMonthPlaceholder}
                  className={inputClass('lastMonthKwh')}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {ui.touInputsTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.peakKwhLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={peakKwh}
                    onChange={e => setPeakKwh(e.target.value)}
                    placeholder="140"
                    className={inputClass('peakKwh')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.peakRateLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={peakRate}
                    onChange={e => setPeakRate(e.target.value)}
                    placeholder="0.58"
                    className={inputClass('peakRate')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.valleyKwhLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={valleyKwh}
                    onChange={e => setValleyKwh(e.target.value)}
                    placeholder="260"
                    className={inputClass('valleyKwh')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.valleyRateLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={valleyRate}
                    onChange={e => setValleyRate(e.target.value)}
                    placeholder="0.30"
                    className={inputClass('valleyRate')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.lastMonthLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={lastMonthKwh}
                    onChange={e => setLastMonthKwh(e.target.value)}
                    placeholder={ui.lastMonthPlaceholder}
                    className={inputClass('lastMonthKwh')}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tiered Unit Prices */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {ui.tierRatesTitle}
                </span>
                {mode === 'tou' && (
                  <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">
                    ({ui.tierRatesCompareNote})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleResetRates}
                className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline"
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
              <Zap className="w-4 h-4 text-orange-500 shrink-0" />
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
              <div className="bg-gradient-to-br from-orange-500 to-amber-500 text-white rounded-xl p-5 shadow-sm">
                <div className="text-xs font-medium text-orange-100">
                  {calcResult.data.mode === 'tou'
                    ? ui.touBillLabel
                    : ui.totalBillLabel}
                </div>
                <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tracking-tight">
                  {formatMoney(calcResult.data.totalCost)}
                  <span className="ml-1.5 text-sm font-normal text-orange-100">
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
                  {formatUnitPrice(calcResult.data.averagePrice)}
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
                  {formatKwh(calcResult.data.totalKwh)}
                  <span className="ml-1.5 text-xs font-normal text-gray-500">
                    {ui.kwhUnit}
                  </span>
                </div>
              </div>

              {/* Current Tier / Tiered Reference */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {calcResult.data.mode === 'tou'
                    ? ui.tieredBillLabel
                    : ui.currentTierLabel}
                </div>
                {calcResult.data.tou ? (
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {formatMoney(calcResult.data.tou.tieredEquivalent.totalCost)}
                    <span className="ml-1.5 text-xs font-normal text-gray-500">
                      {ui.currency}
                    </span>
                  </div>
                ) : (
                  <>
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
                  </>
                )}
              </div>
            </div>

            {/* TOU Comparison Section */}
            {calcResult.data.tou && (
              <div className="space-y-4">
                <div
                  className={`flex items-start gap-3 rounded-xl border p-4 text-sm font-medium ${
                    calcResult.data.tou.cheaperPlan === 'tou'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'
                      : calcResult.data.tou.cheaperPlan === 'tiered'
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300'
                        : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>
                    {calcResult.data.tou.cheaperPlan === 'tou'
                      ? ui.touVerdictTouCheaper(
                          calcResult.data.tou.savingsAmount,
                          calcResult.data.tou.savingsPercentVsTiered
                        )
                      : calcResult.data.tou.cheaperPlan === 'tiered'
                        ? ui.touVerdictTieredCheaper(
                            calcResult.data.tou.savingsAmount,
                            calcResult.data.tou.savingsPercentVsTiered
                          )
                        : ui.touVerdictEqual}
                  </span>
                </div>

                {/* TOU Breakdown Table */}
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {ui.touBreakdownTitle}
                    </h2>
                    <span className="text-xs text-gray-400">
                      {ui.touCompareTitle}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-gray-50 dark:bg-gray-800/70 text-xs text-gray-500 dark:text-gray-400">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">{ui.colTier}</th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            {ui.colUsage}
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            {ui.colRate}
                          </th>
                          <th className="px-4 py-2.5 font-medium text-right">
                            {ui.colSubtotal}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono text-xs sm:text-sm">
                        <tr>
                          <td className="px-4 py-2.5 font-sans font-medium text-amber-700 dark:text-amber-400">
                            {ui.peakRow}
                          </td>
                          <td className="px-4 py-2.5 text-right text-gray-700 dark:text-gray-300">
                            {formatKwh(calcResult.data.tou.peakKwh)} {ui.kwhUnit}
                          </td>
                          <td className="px-4 py-2.5 text-right text-gray-500 dark:text-gray-400">
                            {calcResult.data.tou.peakRate.toFixed(4)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-gray-900 dark:text-gray-100">
                            {formatMoney(calcResult.data.tou.peakCost)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-sans font-medium text-blue-700 dark:text-blue-400">
                            {ui.valleyRow}
                          </td>
                          <td className="px-4 py-2.5 text-right text-gray-700 dark:text-gray-300">
                            {formatKwh(calcResult.data.tou.valleyKwh)} {ui.kwhUnit}
                          </td>
                          <td className="px-4 py-2.5 text-right text-gray-500 dark:text-gray-400">
                            {calcResult.data.tou.valleyRate.toFixed(4)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-gray-900 dark:text-gray-100">
                            {formatMoney(calcResult.data.tou.valleyCost)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Tier Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {calcResult.data.mode === 'tou'
                    ? ui.tierTableCompareTitle
                    : ui.tierTableTitle}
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
                          className="hover:bg-orange-50/40 dark:hover:bg-orange-950/15 transition-colors"
                        >
                          <td className="px-4 py-3 font-sans font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                            {ui.tierNames[row.tier]}
                          </td>
                          <td className="px-4 py-3 font-sans text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {ui.rangeLabels[row.tier]}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                            {formatKwh(row.kwh)}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-500 dark:text-gray-400">
                            {row.rate.toFixed(4)}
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
                      {formatKwh(calcResult.data.lastMonth.lastMonthKwh)}{' '}
                      <span className="text-xs font-normal text-gray-500">
                        {ui.kwhUnit}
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
                        calcResult.data.lastMonth.kwhDiff > 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : calcResult.data.lastMonth.kwhDiff < 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {calcResult.data.lastMonth.kwhDiff > 0 ? (
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                      ) : calcResult.data.lastMonth.kwhDiff < 0 ? (
                        <ArrowDownRight className="w-4 h-4 shrink-0" />
                      ) : (
                        <Minus className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {calcResult.data.lastMonth.kwhDiff === 0
                          ? ui.unchanged
                          : formatSignedKwh(calcResult.data.lastMonth.kwhDiff)}
                      </span>
                      {calcResult.data.lastMonth.kwhChangePercent !== null && (
                        <span className="text-xs font-normal">
                          (
                          {calcResult.data.lastMonth.kwhChangePercent > 0
                            ? '+'
                            : ''}
                          {calcResult.data.lastMonth.kwhChangePercent.toFixed(1)}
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
