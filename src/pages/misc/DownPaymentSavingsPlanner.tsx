import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DOWN_PAYMENT_PRESETS,
  parseAndCalculateDownPaymentPlan,
  type DownPaymentConclusionLevel,
  type DownPaymentPlannerErrorCode,
  type DownPaymentPlannerResult,
  type DownPaymentPreset,
  type DownPaymentTargetMode,
  type YearlySavingsPoint,
} from '../../lib/downPaymentSavingsPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  Home,
  Info,
  PiggyBank,
  RotateCcw,
  Scale,
  ShieldAlert,
  Trash2,
  TrendingUp,
} from 'lucide-react'

const DEFAULT_PRESET = DOWN_PAYMENT_PRESETS[0]
const QUICK_RATIOS = [0, 15, 20, 30, 40, 50]
const QUICK_CLOSING_RATES = [0, 1, 1.5, 3]
const QUICK_TARGET_YEARS = ['', '1', '2', '3', '5']

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

function formatWanHelper(valueStr: string, lang: Language): string | null {
  const num = Number(valueStr.trim())
  if (!valueStr.trim() || !Number.isFinite(num) || num <= 0) return null
  if (lang === 'en-US') {
    if (num >= 1_000_000) return `≈ ${(num / 1_000_000).toFixed(2)}M`
    if (num >= 1_000) return `≈ ${(num / 1_000).toFixed(1)}K`
    return null
  }
  if (num >= 10_000) {
    return lang === 'ja-JP'
      ? `≈ ${(num / 10_000).toFixed(2)} 万元`
      : `≈ ${(num / 10_000).toFixed(2)} 万元`
  }
  return null
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  inputSectionTitle: string
  modeLabel: string
  modeRatioLabel: string
  modeAmountLabel: string
  housePriceLabel: string
  housePriceOptionalHint: string
  housePricePlaceholder: string
  downPaymentRatioLabel: string
  downPaymentRatioPlaceholder: string
  customDownPaymentLabel: string
  customDownPaymentPlaceholder: string
  closingFeeRateLabel: string
  closingFeeRateHint: string
  existingSavingsLabel: string
  existingSavingsPlaceholder: string
  monthlySavingsLabel: string
  monthlySavingsPlaceholder: string
  annualReturnLabel: string
  annualReturnPlaceholder: string
  targetYearsLabel: string
  targetYearsPlaceholder: string
  targetYearsNoneLabel: string
  yearSuffix: string
  currencyUnit: string
  perMonthUnit: string
  kpiTotalTarget: string
  kpiTargetSub: (base: string, fees: string, ratioText: string) => string
  kpiFundingGap: string
  kpiSurplusTitle: string
  kpiGapSub: (existing: string, progressPct: string) => string
  kpiTimeToReach: string
  kpiImmediateDone: string
  kpiUnreachable: string
  kpiDurationText: (years: number, months: number, totalMonths: number) => string
  kpiDurationZero: string
  kpiTimeSubCurrent: (monthly: string) => string
  kpiTimeSubUnreachable: string
  kpiReverseTitle: string
  kpiReverseNoHorizon: string
  kpiReverseNoHorizonSub: string
  kpiReverseAlreadyCovered: string
  kpiReverseMoreNeeded: (diff: string) => string
  kpiReverseBuffer: (diff: string) => string
  kpiReverseHorizonSub: (years: string) => string
  conclusionTitle: string
  conclusionMessages: Record<
    DownPaymentConclusionLevel,
    (res: DownPaymentPlannerResult) => { title: string; body: string }
  >
  riskPriceTitle: string
  riskPriceBody: (extra: string | null) => string
  reserveReminderTitle: string
  reserveReminderBody: (renoReserve: string) => string
  chartTitle: string
  chartSubtitle: (years: number) => string
  yAxisWanLabel: string
  legendTargetLine: string
  legendCurrentCurve: string
  legendRecommendedCurve: string
  yearTick: (y: number) => string
  comparisonTitle: string
  comparisonSubtitle: string
  colRatio: string
  colBaseDownPayment: string
  colClosingFees: string
  colTotalTarget: string
  colFundingGap: string
  colReachTime: string
  colHorizonMonthly: string
  currentBadge: string
  scheduleTitle: string
  colYear: string
  colAnnualDeposit: string
  colAnnualReturn: string
  colCumSavings: string
  colRemainingGap: string
  colProgress: string
  yearRowLabel: (y: number) => string
  disclaimer: string
  emptyHint: string
  errors: Record<DownPaymentPlannerErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Scenario Presets',
      presetLabels: {
        starter_300w_30pct: {
          title: '3M Home · 30% Down',
          subtitle: 'Save 8,000 / mo',
        },
        first_home_150w_20pct: {
          title: '1.5M Starter · 20% Down',
          subtitle: '3-yr target horizon',
        },
        two_year_sprint_500w: {
          title: '5M Home · 2-Yr Sprint',
          subtitle: '30% down, reverse DCA',
        },
        upgrade_400w_40pct: {
          title: '4M Upgrade · 40% Down',
          subtitle: '5-yr balanced plan',
        },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Plan',
      inputSectionTitle: 'Down Payment & Savings Parameters',
      modeLabel: 'Target Input Mode',
      modeRatioLabel: 'By Down Payment %',
      modeAmountLabel: 'Direct Down Payment Amount',
      housePriceLabel: 'Target Home Price',
      housePriceOptionalHint: '(optional for fee & 20/30/40% comparison)',
      housePricePlaceholder: 'e.g. 3000000',
      downPaymentRatioLabel: 'Down Payment Ratio (%)',
      downPaymentRatioPlaceholder: '0–100 (e.g. 30)',
      customDownPaymentLabel: 'Target Down Payment Amount',
      customDownPaymentPlaceholder: 'e.g. 900000',
      closingFeeRateLabel: 'Est. Deed Tax & One-Time Fees (%)',
      closingFeeRateHint: 'Estimated % of home price (deed tax, maintenance fund, registration)',
      existingSavingsLabel: 'Existing Down Payment Savings',
      existingSavingsPlaceholder: 'e.g. 200000',
      monthlySavingsLabel: 'Current Monthly Savings',
      monthlySavingsPlaceholder: 'e.g. 8000 (0 allowed)',
      annualReturnLabel: 'Expected Annual Return (%)',
      annualReturnPlaceholder: 'e.g. 2.5',
      targetYearsLabel: 'Target Purchase Timeframe (Optional)',
      targetYearsPlaceholder: 'e.g. 2 (years, optional)',
      targetYearsNoneLabel: 'No limit',
      yearSuffix: 'yrs',
      currencyUnit: '',
      perMonthUnit: '/ mo',
      kpiTotalTarget: 'Total Cash Needed (Incl. Est. Fees)',
      kpiTargetSub: (base, fees, ratioText) =>
        `Down payment ${base}${ratioText} + Est. fees ${fees}`,
      kpiFundingGap: 'Remaining Funding Gap',
      kpiSurplusTitle: 'Current Savings Surplus',
      kpiGapSub: (existing, progress) =>
        `Existing ${existing} (${progress}% funded)`,
      kpiTimeToReach: 'Estimated Time to Goal',
      kpiImmediateDone: 'Ready Now',
      kpiUnreachable: 'Not Reached',
      kpiDurationText: (y, m, total) =>
        y > 0 ? `${y}y ${m}m (${total} mos)` : `${m} mos`,
      kpiDurationZero: '0 mos',
      kpiTimeSubCurrent: monthly => `At ${monthly}/mo current pace`,
      kpiTimeSubUnreachable: 'Monthly savings & returns too low to reach within 100 yrs',
      kpiReverseTitle: 'Required Monthly Savings for Horizon',
      kpiReverseNoHorizon: 'Set Target Years',
      kpiReverseNoHorizonSub: 'Enter a target timeframe above to back-calculate monthly savings',
      kpiReverseAlreadyCovered: '0.00 (Covered)',
      kpiReverseMoreNeeded: diff => `Need +${diff}/mo more than current`,
      kpiReverseBuffer: diff => `${diff}/mo buffer above required`,
      kpiReverseHorizonSub: years => `Within ${years}-yr target horizon`,
      conclusionTitle: 'Planning Assessment & Actionable Advice',
      conclusionMessages: {
        already_covered: res => ({
          title: 'Existing savings already cover your down payment target',
          body: `Your current savings (${formatMoney(res.existingSavings)}) already meet or exceed the total target of ${formatMoney(res.totalTargetAmount)} (surplus ${formatMoney(res.surplusAmount)}). Keep funds in liquid, low-risk accounts prior to closing.`,
        }),
        on_track: res => ({
          title: 'Your savings plan is on track within a healthy timeframe',
          body:
            res.targetYears !== null
              ? `At ${formatMoney(res.monthlySavings)}/mo, you can accumulate the ${formatMoney(res.fundingGap)} gap in ${res.reachYearsPart}y ${res.reachMonthsPart}m (${res.monthsToReach} months), meeting your ${res.targetYears}-year target.`
              : `At ${formatMoney(res.monthlySavings)}/mo with ${res.annualReturnPct}% annual return, you will reach your goal in ${res.reachYearsPart}y ${res.reachMonthsPart}m (${res.monthsToReach} months).`,
        }),
        behind_horizon: res => ({
          title: 'Current monthly savings fall short of your target purchase date',
          body: `At ${formatMoney(res.monthlySavings)}/mo, reaching the goal takes ${res.reachYearsPart}y ${res.reachMonthsPart}m, missing your ${res.targetYears}-year horizon by ${formatMoney(res.horizonGap ?? 0)}. Raising monthly savings to ${formatMoney(res.requiredMonthlyForTarget ?? 0)} (+${formatMoney(res.monthlyDiffToTarget ?? 0)}/mo) keeps you on schedule.`,
        }),
        too_long: res => ({
          title: 'Accumulation horizon exceeds 5 years — consider adjusting targets or savings rate',
          body: `At ${formatMoney(res.monthlySavings)}/mo, reaching the target takes ${res.reachYearsPart}y ${res.reachMonthsPart}m (${res.monthsToReach} months). Over long timelines, property prices and policies may shift. Consider lowering the target home price, choosing a smaller starter unit, or increasing monthly contributions / family support.`,
        }),
        unreachable: res => ({
          title: 'Cannot reach down payment target with current monthly savings',
          body: `With ${formatMoney(res.monthlySavings)}/mo and ${res.annualReturnPct}% return, the ${formatMoney(res.fundingGap)} gap cannot be closed within the simulation horizon. Increase monthly savings, add initial capital, or lower the target price.`,
        }),
      },
      riskPriceTitle: 'Home Price Appreciation Risk',
      riskPriceBody: extra =>
        extra
          ? `If home prices rise by 3%/yr over your savings horizon, the required down payment and fees could increase by roughly ${extra}. Review your target budget periodically.`
          : 'Waiting several years exposes your purchasing power to home price fluctuations; consider locking in realistic price tiers and maintaining an inflation buffer.',
      reserveReminderTitle: 'Additional Cash Reserves Beyond Down Payment',
      reserveReminderBody: reno =>
        `Beyond down payment and estimated deed tax, remember to keep liquid cash for renovation & appliances (illustrative ~8% = ${reno}), moving costs, and 3–6 months of mortgage payment buffer.`,
      chartTitle: 'Cumulative Savings Curve vs. Down Payment Target',
      chartSubtitle: years => `Year 0 to Year ${years} projection`,
      yAxisWanLabel: 'Amount (10k)',
      legendTargetLine: 'Total Cash Target',
      legendCurrentCurve: 'Current Monthly Plan',
      legendRecommendedCurve: 'Target-Horizon Required Plan',
      yearTick: y => `Yr ${y}`,
      comparisonTitle: 'Time-to-Goal Across Down Payment Ratios (20% / 30% / 40%)',
      comparisonSubtitle:
        'Compare cash needed and accumulation time under identical savings capacity',
      colRatio: 'Down Payment %',
      colBaseDownPayment: 'Down Payment',
      colClosingFees: 'Est. Fees',
      colTotalTarget: 'Total Target',
      colFundingGap: 'Gap',
      colReachTime: 'Time Needed',
      colHorizonMonthly: 'Req. / Mo (Target)',
      currentBadge: 'Current',
      scheduleTitle: 'Year-by-Year Savings & Gap Schedule',
      colYear: 'Year',
      colAnnualDeposit: 'Annual Savings',
      colAnnualReturn: 'Annual Return',
      colCumSavings: 'Cumulative Savings',
      colRemainingGap: 'Remaining Gap',
      colProgress: 'Progress',
      yearRowLabel: y => (y === 0 ? 'Start (Yr 0)' : `Year ${y}`),
      disclaimer:
        'Disclaimer: Deed tax and one-time closing fees are rough estimates only (actual taxes depend on local policy, property size, and buyer eligibility). Investment returns are assumed constant and not guaranteed. Results are for reference only and do not constitute financial or real estate advice.',
      emptyHint:
        'Enter target home price, down payment parameters, and savings capacity to generate your down payment plan.',
      errors: {
        empty_house_price: 'Please enter the target home price.',
        invalid_house_price: 'Target home price must be a valid number.',
        non_positive_house_price: 'Target home price must be greater than 0.',
        house_price_out_of_range: 'Target home price cannot exceed 1,000,000,000.',
        empty_down_payment_ratio: 'Please enter the down payment ratio (%).',
        invalid_down_payment_ratio: 'Down payment ratio must be a valid number.',
        down_payment_ratio_out_of_range: 'Down payment ratio must be between 0% and 100%.',
        empty_custom_down_payment: 'Please enter the target down payment amount.',
        invalid_custom_down_payment: 'Target down payment amount must be a valid number.',
        negative_custom_down_payment: 'Target down payment amount cannot be negative.',
        custom_down_payment_out_of_range: 'Target down payment amount cannot exceed 1,000,000,000.',
        invalid_closing_fee_rate: 'Estimated closing fee rate must be a valid number.',
        closing_fee_rate_out_of_range: 'Estimated closing fee rate must be between 0% and 20%.',
        invalid_existing_savings: 'Existing savings must be a valid number.',
        negative_existing_savings: 'Existing savings cannot be negative.',
        existing_savings_out_of_range: 'Existing savings cannot exceed 1,000,000,000.',
        invalid_monthly_savings: 'Monthly savings must be a valid number.',
        negative_monthly_savings: 'Monthly savings cannot be negative.',
        monthly_savings_out_of_range: 'Monthly savings cannot exceed 100,000,000.',
        invalid_annual_return: 'Expected annual return must be a valid number.',
        annual_return_out_of_range: 'Expected annual return must be between 0% and 50%.',
        invalid_target_years: 'Target purchase timeframe must be a valid number.',
        target_years_out_of_range: 'Target purchase timeframe must be between 0.1 and 50 years.',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'シナリオ別プリセット',
      presetLabels: {
        starter_300w_30pct: {
          title: '300万住宅・頭金30%',
          subtitle: '毎月 8,000 積立',
        },
        first_home_150w_20pct: {
          title: '150万マイホーム・20%',
          subtitle: '目標期間 3年',
        },
        two_year_sprint_500w: {
          title: '500万住宅・2年集中',
          subtitle: '頭金30%・必要積立逆算',
        },
        upgrade_400w_40pct: {
          title: '400万買替・頭金40%',
          subtitle: '5年バランス計画',
        },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: 'プランをコピー',
      inputSectionTitle: '購入目標・積立パラメータ',
      modeLabel: '頭金設定方式',
      modeRatioLabel: '頭金比率（%）で指定',
      modeAmountLabel: '目標頭金額を直接入力',
      housePriceLabel: '目標物件価格',
      housePriceOptionalHint: '（諸費用概算および 20/30/40% 比較用・任意）',
      housePricePlaceholder: '例: 3000000',
      downPaymentRatioLabel: '頭金比率（%）',
      downPaymentRatioPlaceholder: '0〜100（例: 30）',
      customDownPaymentLabel: '目標頭金額',
      customDownPaymentPlaceholder: '例: 900000',
      closingFeeRateLabel: '契税等諸費用目安（%）',
      closingFeeRateHint: '物件価格に対する概算比率（契税・修繕基金・登記費など）',
      existingSavingsLabel: '現在の住宅購入貯蓄',
      existingSavingsPlaceholder: '例: 200000',
      monthlySavingsLabel: '毎月の積立可能額',
      monthlySavingsPlaceholder: '例: 8000（0も可）',
      annualReturnLabel: '想定年利（%）',
      annualReturnPlaceholder: '例: 2.5',
      targetYearsLabel: '目標購入時期（任意・逆算用）',
      targetYearsPlaceholder: '例: 2（年、任意）',
      targetYearsNoneLabel: '指定なし',
      yearSuffix: '年',
      currencyUnit: '元',
      perMonthUnit: '/ 月',
      kpiTotalTarget: '頭金総額（諸費用概算含む）',
      kpiTargetSub: (base, fees, ratioText) =>
        `頭金 ${base}${ratioText} ＋ 諸費用目安 ${fees}`,
      kpiFundingGap: '資金不足額',
      kpiSurplusTitle: '現在の資金余剰',
      kpiGapSub: (existing, progress) =>
        `既存貯蓄 ${existing}（達成率 ${progress}%）`,
      kpiTimeToReach: '達成見込期間（月単位）',
      kpiImmediateDone: '達成済み',
      kpiUnreachable: '到達不可',
      kpiDurationText: (y, m, total) =>
        y > 0 ? `${y}年${m}ヶ月（計${total}ヶ月）` : `${m}ヶ月`,
      kpiDurationZero: '0ヶ月',
      kpiTimeSubCurrent: monthly => `毎月 ${monthly} 元積立ベース`,
      kpiTimeSubUnreachable: '現在の毎月積立・利回りでは100年以内に到達できません',
      kpiReverseTitle: '目標時期の必要毎月積立額',
      kpiReverseNoHorizon: '目標年数を入力',
      kpiReverseNoHorizonSub: '目標購入時期（年）を入力すると必要積立額を逆算します',
      kpiReverseAlreadyCovered: '0.00（充足済み）',
      kpiReverseMoreNeeded: diff => `現在より +${diff}/月 の増額が必要`,
      kpiReverseBuffer: diff => `目標に対して ${diff}/月 の余裕あり`,
      kpiReverseHorizonSub: years => `${years}年以内の購入目標ベース`,
      conclusionTitle: '診断結果とアドバイス',
      conclusionMessages: {
        already_covered: res => ({
          title: '現在の貯蓄で頭金および諸費用目安を十分にカバーできています',
          body: `既存貯蓄（${formatMoney(res.existingSavings)} 元）が目標総額（${formatMoney(res.totalTargetAmount)} 元）を上回っており、${formatMoney(res.surplusAmount)} 元の余剰があります。購入直前は流動性の高い低リスク資産での保全が安心です。`,
        }),
        on_track: res => ({
          title: '現在の積立ペースで無理なく目標達成できる見込みです',
          body: `毎月 ${formatMoney(res.monthlySavings)} 元の積立と年利 ${res.annualReturnPct}% の運用により、${res.reachYearsPart}年${res.reachMonthsPart}ヶ月（${res.monthsToReach}ヶ月）で目標額に到達できる見込みです。`,
        }),
        behind_horizon: res => ({
          title: '現在の積立額では目標購入時期に間に合いません',
          body: `毎月 ${formatMoney(res.monthlySavings)} 元の積立では達成に ${res.reachYearsPart}年${res.reachMonthsPart}ヶ月かかり、${res.targetYears}年時点の不足額は ${formatMoney(res.horizonGap ?? 0)} 元です。毎月積立を ${formatMoney(res.requiredMonthlyForTarget ?? 0)} 元（+${formatMoney(res.monthlyDiffToTarget ?? 0)} 元/月）へ引き上げると期限通りに達成できます。`,
        }),
        too_long: res => ({
          title: '達成まで5年超 — 物件価格の見直しや積立増額をご検討ください',
          body: `現在のペースでは達成まで ${res.reachYearsPart}年${res.reachMonthsPart}ヶ月（${res.monthsToReach}ヶ月）かかります。長期化すると物件価格やローン政策の変動リスクが高まるため、目標価格の調整、頭金比率の最適化、または毎月積立の増額を検討してください。`,
        }),
        unreachable: res => ({
          title: '現在の設定では頭金目標に到達できません',
          body: `毎月積立 ${formatMoney(res.monthlySavings)} 元・年利 ${res.annualReturnPct}% では ${formatMoney(res.fundingGap)} 元の不足を埋められません。毎月積立の増額や初期資金の追加、目標価格の見直しが必要です。`,
        }),
      },
      riskPriceTitle: '物件価格上昇リスクの注意',
      riskPriceBody: extra =>
        extra
          ? `仮に積立期間中に物件価格が年率3%上昇すると、必要頭金・諸費用が約 ${extra} 元増加する可能性があります。定期的な予算見直しをおすすめします。`
          : '積立期間が長くなると物件価格の変動影響を受けやすくなります。相場の動向を踏まえ、価格帯に余裕を持たせることが重要です。',
      reserveReminderTitle: '頭金以外に確保すべき予備資金',
      reserveReminderBody: reno =>
        `頭金や契税等に加え、内装・家具家電費用（目安8% = ${reno} 元）、仲介・引越費用、および住宅ローン3〜6ヶ月分の緊急予備資金を別途確保してください。`,
      chartTitle: '年別累計貯蓄推移 vs 頭金目標ライン',
      chartSubtitle: years => `0年目〜${years}年目の資産推移シミュレーション`,
      yAxisWanLabel: '金額（万元）',
      legendTargetLine: '頭金総額目標ライン',
      legendCurrentCurve: '現在の積立プラン',
      legendRecommendedCurve: '目標時期逆算プラン',
      yearTick: y => `${y}年`,
      comparisonTitle: '頭金比率別（20% / 30% / 40%）達成期間比較',
      comparisonSubtitle: '同じ積立条件で頭金比率を変更した場合の比較',
      colRatio: '頭金比率',
      colBaseDownPayment: '頭金元本',
      colClosingFees: '諸費用概算',
      colTotalTarget: '必要総額',
      colFundingGap: '不足額',
      colReachTime: '達成見込期間',
      colHorizonMonthly: '目標期間月積立',
      currentBadge: '現在設定',
      scheduleTitle: '年別累計貯蓄・不足額推移表',
      colYear: '経過年',
      colAnnualDeposit: '年間積立額',
      colAnnualReturn: '年間運用益',
      colCumSavings: '累計貯蓄額',
      colRemainingGap: '残不足額',
      colProgress: '達成率',
      yearRowLabel: y => (y === 0 ? '開始時 (0年)' : `${y}年目`),
      disclaimer:
        'ご注意：契税および諸費用は物件価格比率に基づく概算値であり、実際の税額は地域・面積・住宅取得回数等により異なります。運用利回りは一定と仮定した試算であり、将来の成果を保証するものではありません。本ツールの結果は参考用です。',
      emptyHint:
        '目標物件価格・頭金条件・積立可能額を入力すると、達成見込期間と推移グラフが表示されます。',
      errors: {
        empty_house_price: '目標物件価格を入力してください。',
        invalid_house_price: '目標物件価格は有効な数値で入力してください。',
        non_positive_house_price: '目標物件価格は0より大きい値を入力してください。',
        house_price_out_of_range: '目標物件価格は10億元以下で入力してください。',
        empty_down_payment_ratio: '頭金比率（%）を入力してください。',
        invalid_down_payment_ratio: '頭金比率は有効な数値で入力してください。',
        down_payment_ratio_out_of_range: '頭金比率は 0%〜100% の範囲で入力してください。',
        empty_custom_down_payment: '目標頭金額を入力してください。',
        invalid_custom_down_payment: '目標頭金額は有効な数値で入力してください。',
        negative_custom_down_payment: '目標頭金額に負の値は指定できません。',
        custom_down_payment_out_of_range: '目標頭金額は10億元以下で入力してください。',
        invalid_closing_fee_rate: '諸費用目安比率は有効な数値で入力してください。',
        closing_fee_rate_out_of_range: '諸費用目安比率は 0%〜20% の範囲で入力してください。',
        invalid_existing_savings: '既存貯蓄額は有効な数値で入力してください。',
        negative_existing_savings: '既存貯蓄額に負の値は指定できません。',
        existing_savings_out_of_range: '既存貯蓄額は10億元以下で入力してください。',
        invalid_monthly_savings: '毎月積立額は有効な数値で入力してください。',
        negative_monthly_savings: '毎月積立額に負の値は指定できません。',
        monthly_savings_out_of_range: '毎月積立額は1億元以下で入力してください。',
        invalid_annual_return: '想定年利は有効な数値で入力してください。',
        annual_return_out_of_range: '想定年利は 0%〜50% の範囲で入力してください。',
        invalid_target_years: '目標購入時期は有効な数値で入力してください。',
        target_years_out_of_range: '目標購入時期は 0.1〜50 年の範囲で入力してください。',
      },
    }
  }

  return {
    presetsTitle: '常见场景预设',
    presetLabels: {
      starter_300w_30pct: {
        title: '300万房 · 30%首付',
        subtitle: '月存 8,000 元试算',
      },
      first_home_150w_20pct: {
        title: '150万刚需 · 20%首付',
        subtitle: '3年内购房计划',
      },
      two_year_sprint_500w: {
        title: '500万改善 · 2年冲刺',
        subtitle: '30%首付倒推月存',
      },
      upgrade_400w_40pct: {
        title: '400万二套 · 40%首付',
        subtitle: '5年稳健储备方案',
      },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制规划摘要',
    inputSectionTitle: '购房目标与储蓄参数',
    modeLabel: '首付设定方式',
    modeRatioLabel: '按首付比例（%）',
    modeAmountLabel: '直接输入目标首付金额',
    housePriceLabel: '目标房价（元）',
    housePriceOptionalHint: '（选填，用于估算税费与 20%/30%/40% 对比）',
    housePricePlaceholder: '例如：3000000',
    downPaymentRatioLabel: '首付比例（%）',
    downPaymentRatioPlaceholder: '0–100（如 30）',
    customDownPaymentLabel: '目标首付金额（元）',
    customDownPaymentPlaceholder: '例如：900000',
    closingFeeRateLabel: '契税等一次性费用估算比例（%）',
    closingFeeRateHint: '按房价估算契税、公共维修基金、登记费等一次性支出',
    existingSavingsLabel: '已有购房储蓄（元）',
    existingSavingsPlaceholder: '例如：200000（可填 0）',
    monthlySavingsLabel: '每月可存金额（元/月）',
    monthlySavingsPlaceholder: '例如：8000（可填 0）',
    annualReturnLabel: '储蓄年化收益率（%）',
    annualReturnPlaceholder: '例如：2.5（可填 0）',
    targetYearsLabel: '目标购房时间（选填，倒推月存额）',
    targetYearsPlaceholder: '例如：2（年，留空不限）',
    targetYearsNoneLabel: '不设期限',
    yearSuffix: '年',
    currencyUnit: '元',
    perMonthUnit: '/ 月',
    kpiTotalTarget: '首付总额（含契税等估算）',
    kpiTargetSub: (base, fees, ratioText) =>
      `首付 ${base}${ratioText} + 税费估算 ${fees}`,
    kpiFundingGap: '当前资金缺口',
    kpiSurplusTitle: '当前储蓄盈余',
    kpiGapSub: (existing, progress) =>
      `已有储蓄 ${existing}（已达标 ${progress}%）`,
    kpiTimeToReach: '预计攒够时间',
    kpiImmediateDone: '已攒够',
    kpiUnreachable: '暂无法达标',
    kpiDurationText: (y, m, total) =>
      y > 0 ? `${y} 年 ${m} 个月（共 ${total} 个月）` : `${m} 个月`,
    kpiDurationZero: '0 个月',
    kpiTimeSubCurrent: monthly => `按当前每月存 ${monthly} 元测算`,
    kpiTimeSubUnreachable: '当前月存与收益率组合无法在 100 年内攒够',
    kpiReverseTitle: '目标期限内每月需存',
    kpiReverseNoHorizon: '未设目标年限',
    kpiReverseNoHorizonSub: '填写上方“目标购房时间”即可倒推每月需存额',
    kpiReverseAlreadyCovered: '0.00（已覆盖）',
    kpiReverseMoreNeeded: diff => `比当前月存需多存 +${diff} 元/月`,
    kpiReverseBuffer: diff => `当前月存可富余 ${diff} 元/月`,
    kpiReverseHorizonSub: years => `按 ${years} 年内购房目标倒推`,
    conclusionTitle: '规划结论与实操建议',
    conclusionMessages: {
      already_covered: res => ({
        title: '已有购房储蓄已覆盖首付及估算税费目标',
        body: `您当前的购房储蓄（${formatMoney(res.existingSavings)} 元）已达到或超过首付目标总额（${formatMoney(res.totalTargetAmount)} 元），盈余 ${formatMoney(res.surplusAmount)} 元。临近购房签约前建议将资金放在高流动性、低波动的活期或短债产品中。`,
      }),
      on_track: res => ({
        title: '按当前月存节奏可在合理周期内达标',
        body:
          res.targetYears !== null
            ? `按每月存 ${formatMoney(res.monthlySavings)} 元、年化 ${res.annualReturnPct}% 计算，需 ${res.reachYearsPart} 年 ${res.reachMonthsPart} 个月（共 ${res.monthsToReach} 个月）攒够 ${formatMoney(res.fundingGap)} 元缺口，满足您 ${res.targetYears} 年内购房的目标。`
            : `按每月存 ${formatMoney(res.monthlySavings)} 元、年化 ${res.annualReturnPct}% 计算，预计 ${res.reachYearsPart} 年 ${res.reachMonthsPart} 个月（共 ${res.monthsToReach} 个月）攒够首付及估算税费目标。`,
      }),
      behind_horizon: res => ({
        title: '按当前月存额无法在目标购房时间内攒够',
        body: `按当前每月存 ${formatMoney(res.monthlySavings)} 元测算，实际需要 ${res.reachYearsPart} 年 ${res.reachMonthsPart} 个月，距离 ${res.targetYears} 年目标仍存在 ${formatMoney(res.horizonGap ?? 0)} 元缺口。若要按期买房，建议将每月储蓄提升至 ${formatMoney(res.requiredMonthlyForTarget ?? 0)} 元（每月增加 ${formatMoney(res.monthlyDiffToTarget ?? 0)} 元），或适当下调目标房价。`,
      }),
      too_long: res => ({
        title: '攒够首付周期超过 5 年，建议调整购房目标或提高月存额',
        body: `按当前每月存 ${formatMoney(res.monthlySavings)} 元测算，需 ${res.reachYearsPart} 年 ${res.reachMonthsPart} 个月（共 ${res.monthsToReach} 个月）才能达标。周期过长会放大房价波动与政策变化风险，建议考虑降低目标房价（先上车小户型）、提高每月储蓄额或争取一次性资金补充。`,
      }),
      unreachable: res => ({
        title: '按当前月存额与收益率暂无法攒够首付',
        body: `当前每月储蓄 ${formatMoney(res.monthlySavings)} 元且年化收益率 ${res.annualReturnPct}% 时，无法在测算期内填补 ${formatMoney(res.fundingGap)} 元的资金缺口。请增加每月可存金额、补充已有储蓄，或下调目标房价/首付比例。`,
      }),
    },
    riskPriceTitle: '房价上涨风险提示',
    riskPriceBody: extra =>
      extra
        ? `若在储蓄期间房价按年均 3% 温和上涨，届时所需首付及税费可能额外增加约 ${extra} 元；建议每年复盘一次市场均价并动态调整储蓄计划。`
        : '储蓄周期越长，目标房源价格波动对购买力的影响越明显，建议预留一定价格涨幅缓冲。',
    reserveReminderTitle: '首付之外的税费与装修备用金提醒',
    reserveReminderBody: reno =>
      `除首付及契税等交易估算费用外，购房落地还需预留：装修及家电采购（按房价 8% 粗估约 ${reno} 元）、中介与搬家杂费，以及至少 3–6 个月的房贷月供安全垫。`,
    chartTitle: '按年累计储蓄曲线 vs. 首付目标线',
    chartSubtitle: years => `第 0 年至第 ${years} 年累计储蓄走势`,
    yAxisWanLabel: '金额（万元）',
    legendTargetLine: '首付目标线（含估算税费）',
    legendCurrentCurve: '当前月存累计曲线',
    legendRecommendedCurve: '目标年限倒推月存曲线',
    yearTick: y => `第${y}年`,
    comparisonTitle: '不同首付比例（20% / 30% / 40%）达标时间对比',
    comparisonSubtitle: '保持当前已有储蓄、月存额与收益率不变，横向对比不同首付门槛',
    colRatio: '首付比例',
    colBaseDownPayment: '纯首付金额',
    colClosingFees: '契税等估算',
    colTotalTarget: '首付总额',
    colFundingGap: '当前缺口',
    colReachTime: '攒够所需时间',
    colHorizonMonthly: '目标年限倒推月存',
    currentBadge: '当前',
    scheduleTitle: '逐年累计储蓄与缺口明细表',
    colYear: '年份',
    colAnnualDeposit: '当年存入本金',
    colAnnualReturn: '当年预计收益',
    colCumSavings: '年末累计储蓄',
    colRemainingGap: '距离目标缺口',
    colProgress: '达成进度',
    yearRowLabel: y => (y === 0 ? '期初 (第0年)' : `第 ${y} 年`),
    disclaimer:
      '免责声明：契税及一次性费用为按房价比例的估算值，实际税费因城市政策、房屋面积及首套/二套资格而异；储蓄收益率按复利恒定假设测算，不构成投资或购房建议，结果仅供参考。',
    emptyHint: '请输入目标房价、首付比例（或目标首付金额）与每月储蓄参数以生成首付规划。',
    errors: {
      empty_house_price: '请输入目标房价。',
      invalid_house_price: '目标房价须为有效数字。',
      non_positive_house_price: '目标房价必须大于 0。',
      house_price_out_of_range: '目标房价不能超过 10 亿元。',
      empty_down_payment_ratio: '请输入首付比例（%）。',
      invalid_down_payment_ratio: '首付比例须为有效数字。',
      down_payment_ratio_out_of_range: '首付比例须在 0% 到 100% 之间。',
      empty_custom_down_payment: '请输入目标首付金额。',
      invalid_custom_down_payment: '目标首付金额须为有效数字。',
      negative_custom_down_payment: '目标首付金额不能为负数。',
      custom_down_payment_out_of_range: '目标首付金额不能超过 10 亿元。',
      invalid_closing_fee_rate: '税费估算比例须为有效数字。',
      closing_fee_rate_out_of_range: '税费估算比例须在 0% 到 20% 之间。',
      invalid_existing_savings: '已有购房储蓄须为有效数字。',
      negative_existing_savings: '已有购房储蓄不能为负数。',
      existing_savings_out_of_range: '已有购房储蓄不能超过 10 亿元。',
      invalid_monthly_savings: '每月可存金额须为有效数字。',
      negative_monthly_savings: '每月可存金额不能为负数。',
      monthly_savings_out_of_range: '每月可存金额不能超过 1 亿元。',
      invalid_annual_return: '储蓄年化收益率须为有效数字。',
      annual_return_out_of_range: '储蓄年化收益率须在 0% 到 50% 之间。',
      invalid_target_years: '目标购房时间须为有效数字。',
      target_years_out_of_range: '目标购房时间须在 0.1 到 50 年之间。',
    },
  }
}

function SavingsCurveChart({
  series,
  targetLine,
  yAxisLabel,
  yearTick,
}: {
  series: YearlySavingsPoint[]
  targetLine: number
  yAxisLabel: string
  yearTick: (year: number) => string
}) {
  const width = 680
  const height = 270
  const padLeft = 58
  const padRight = 24
  const padTop = 22
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const showRecommended = series.some(
    s => s.recommendedCumulativeSavings !== null
  )

  const allValuesWan = [
    targetLine / 10_000,
    ...series.map(s => s.cumulativeSavings / 10_000),
    ...(showRecommended
      ? series.map(s => (s.recommendedCumulativeSavings ?? 0) / 10_000)
      : []),
  ]
  const rawMax = Math.max(...allValuesWan, 1)
  const yMax = Math.ceil((rawMax * 1.1) / 5) * 5
  const yMin = 0
  const span = Math.max(1, yMax - yMin)

  const count = series.length
  const toY = (valWan: number) => padTop + ((yMax - valWan) / span) * innerH
  const toX = (idx: number) =>
    count <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (count - 1)) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    ratio => Math.round((yMin + ratio * span) * 10) / 10
  )

  const currentPoints = series
    .map(
      (s, idx) =>
        `${toX(idx).toFixed(1)},${toY(s.cumulativeSavings / 10_000).toFixed(1)}`
    )
    .join(' ')

  const recPoints = showRecommended
    ? series
        .map(
          (s, idx) =>
            `${toX(idx).toFixed(1)},${toY((s.recommendedCumulativeSavings ?? 0) / 10_000).toFixed(1)}`
        )
        .join(' ')
    : ''

  const xTickIndices = useMemo(() => {
    if (count <= 7) return series.map((_, idx) => idx)
    const step = Math.ceil((count - 1) / 6)
    const indices: number[] = []
    for (let i = 0; i < count; i += step) {
      indices.push(i)
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1)
    }
    return indices
  }, [count, series])

  const targetLineY = toY(targetLine / 10_000)

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {yTicks.map((val, i) => {
          const y = toY(val)
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={i === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {val.toLocaleString('en-US')}
              </text>
            </g>
          )
        })}

        {/* Target line */}
        <line
          x1={padLeft}
          y1={targetLineY}
          x2={width - padRight}
          y2={targetLineY}
          stroke="#ef4444"
          strokeWidth="2"
          strokeDasharray="6 4"
        />

        {xTickIndices.map(idx => (
          <text
            key={idx}
            x={toX(idx)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearTick(series[idx].year)}
          </text>
        ))}

        {showRecommended && (
          <polyline
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={recPoints}
          />
        )}

        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={currentPoints}
        />

        {series.map((s, idx) => (
          <circle
            key={idx}
            cx={toX(idx)}
            cy={toY(s.cumulativeSavings / 10_000)}
            r={count <= 14 ? 3.5 : 2.5}
            fill="#10b981"
          />
        ))}
      </svg>
    </div>
  )
}

export default function DownPaymentSavingsPlanner() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [targetMode, setTargetMode] = useState<DownPaymentTargetMode>(
    DEFAULT_PRESET.targetMode
  )
  const [housePrice, setHousePrice] = useState(String(DEFAULT_PRESET.housePrice))
  const [downPaymentRatioPct, setDownPaymentRatioPct] = useState(
    String(DEFAULT_PRESET.downPaymentRatioPct)
  )
  const [customDownPaymentAmount, setCustomDownPaymentAmount] = useState(
    String(DEFAULT_PRESET.customDownPaymentAmount)
  )
  const [closingFeeRatePct, setClosingFeeRatePct] = useState(
    String(DEFAULT_PRESET.closingFeeRatePct)
  )
  const [existingSavings, setExistingSavings] = useState(
    String(DEFAULT_PRESET.existingSavings)
  )
  const [monthlySavings, setMonthlySavings] = useState(
    String(DEFAULT_PRESET.monthlySavings)
  )
  const [annualReturnPct, setAnnualReturnPct] = useState(
    String(DEFAULT_PRESET.annualReturnPct)
  )
  const [targetYears, setTargetYears] = useState(DEFAULT_PRESET.targetYears)

  const applyPreset = (preset: DownPaymentPreset) => {
    setTargetMode(preset.targetMode)
    setHousePrice(String(preset.housePrice))
    setDownPaymentRatioPct(String(preset.downPaymentRatioPct))
    setCustomDownPaymentAmount(String(preset.customDownPaymentAmount))
    setClosingFeeRatePct(String(preset.closingFeeRatePct))
    setExistingSavings(String(preset.existingSavings))
    setMonthlySavings(String(preset.monthlySavings))
    setAnnualReturnPct(String(preset.annualReturnPct))
    setTargetYears(preset.targetYears)
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setHousePrice('')
    setDownPaymentRatioPct('30')
    setCustomDownPaymentAmount('')
    setClosingFeeRatePct('1.5')
    setExistingSavings('0')
    setMonthlySavings('')
    setAnnualReturnPct('2.5')
    setTargetYears('')
  }

  const outcome = useMemo(
    () =>
      parseAndCalculateDownPaymentPlan({
        targetMode,
        housePrice,
        downPaymentRatioPct,
        customDownPaymentAmount,
        closingFeeRatePct,
        existingSavings,
        monthlySavings,
        annualReturnPct,
        targetYears,
      }),
    [
      targetMode,
      housePrice,
      downPaymentRatioPct,
      customDownPaymentAmount,
      closingFeeRatePct,
      existingSavings,
      monthlySavings,
      annualReturnPct,
      targetYears,
    ]
  )

  const hasAnyInput =
    targetMode === 'ratio' ? housePrice.trim() !== '' : customDownPaymentAmount.trim() !== ''
  const result = 'data' in outcome ? outcome.data : null
  const errorMessage =
    'errors' in outcome && hasAnyInput ? ui.errors[outcome.errors[0]] : null

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    const duration =
      result.monthsToReach === null
        ? ui.kpiUnreachable
        : result.monthsToReach === 0
          ? ui.kpiDurationZero
          : ui.kpiDurationText(
              result.reachYearsPart ?? 0,
              result.reachMonthsPart ?? 0,
              result.monthsToReach
            )
    const lines = [
      `${ui.kpiTotalTarget}: ${formatMoney(result.totalTargetAmount)}`,
      `${ui.kpiFundingGap}: ${formatMoney(result.fundingGap)}`,
      `${ui.kpiTimeToReach}: ${duration}`,
    ]
    if (result.requiredMonthlyForTarget !== null) {
      lines.push(
        `${ui.kpiReverseTitle} (${result.targetYears} ${ui.yearSuffix}): ${formatMoney(result.requiredMonthlyForTarget)}${ui.perMonthUnit}`
      )
    }
    return lines.join('\n')
  }, [result, ui])

  const housePriceHint = formatWanHelper(housePrice, language)
  const customAmtHint = formatWanHelper(customDownPaymentAmount, language)
  const existingHint = formatWanHelper(existingSavings, language)

  const initialProgressPct =
    result && result.totalTargetAmount > 0
      ? Math.min(100, (result.existingSavings / result.totalTargetAmount) * 100).toFixed(1)
      : '100.0'

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Scenario Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              {ui.presetsTitle}:
            </span>
            {DOWN_PAYMENT_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1.5 text-left rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 hover:border-orange-400 dark:hover:border-orange-500 transition-colors"
                >
                  <div className="text-xs font-medium text-gray-800 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {result && <CopyButton text={copySummaryText} label={ui.copyReport} />}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.resetBtn}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {ui.clearBtn}
            </button>
          </div>
        </div>

        {/* Inputs Panel */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputSectionTitle}
              </h2>
            </div>

            {/* Target Mode Switch */}
            <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
              {(['ratio', 'amount'] as DownPaymentTargetMode[]).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTargetMode(mode)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    targetMode === mode
                      ? 'bg-white dark:bg-gray-900 text-orange-600 dark:text-orange-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {mode === 'ratio' ? ui.modeRatioLabel : ui.modeAmountLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Target House Price */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.housePriceLabel}
                {targetMode === 'amount' && (
                  <span className="text-[11px] font-normal text-gray-400 ml-1">
                    {ui.housePriceOptionalHint}
                  </span>
                )}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="50000"
                min="0"
                value={housePrice}
                onChange={e => setHousePrice(e.target.value)}
                placeholder={ui.housePricePlaceholder}
                className="input-field font-mono"
              />
              {housePriceHint && (
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 font-mono">
                  {housePriceHint}
                </p>
              )}
            </div>

            {/* Down Payment Ratio OR Direct Amount */}
            {targetMode === 'ratio' ? (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.downPaymentRatioLabel}
                  </label>
                  <div className="flex items-center gap-1">
                    {QUICK_RATIOS.map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setDownPaymentRatioPct(String(r))}
                        className={`px-1.5 py-0.5 text-[11px] rounded border transition-colors ${
                          downPaymentRatioPct === String(r)
                            ? 'bg-orange-500 text-white border-orange-500'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                        }`}
                      >
                        {r}%
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="5"
                  min="0"
                  max="100"
                  value={downPaymentRatioPct}
                  onChange={e => setDownPaymentRatioPct(e.target.value)}
                  placeholder={ui.downPaymentRatioPlaceholder}
                  className="input-field font-mono"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.customDownPaymentLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="10000"
                  min="0"
                  value={customDownPaymentAmount}
                  onChange={e => setCustomDownPaymentAmount(e.target.value)}
                  placeholder={ui.customDownPaymentPlaceholder}
                  className="input-field font-mono"
                />
                {customAmtHint && (
                  <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 font-mono">
                    {customAmtHint}
                  </p>
                )}
              </div>
            )}

            {/* Closing Fee Rate Estimate */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.closingFeeRateLabel}
                </label>
                <div className="flex items-center gap-1">
                  {QUICK_CLOSING_RATES.map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setClosingFeeRatePct(String(r))}
                      className={`px-1.5 py-0.5 text-[11px] rounded border transition-colors ${
                        closingFeeRatePct === String(r)
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                      }`}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="20"
                value={closingFeeRatePct}
                onChange={e => setClosingFeeRatePct(e.target.value)}
                className="input-field font-mono"
              />
              <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                {ui.closingFeeRateHint}
              </p>
            </div>

            {/* Existing Savings */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.existingSavingsLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="10000"
                min="0"
                value={existingSavings}
                onChange={e => setExistingSavings(e.target.value)}
                placeholder={ui.existingSavingsPlaceholder}
                className="input-field font-mono"
              />
              {existingHint && (
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 font-mono">
                  {existingHint}
                </p>
              )}
            </div>

            {/* Monthly Savings */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.monthlySavingsLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="500"
                min="0"
                value={monthlySavings}
                onChange={e => setMonthlySavings(e.target.value)}
                placeholder={ui.monthlySavingsPlaceholder}
                className="input-field font-mono"
              />
            </div>

            {/* Annual Return */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.annualReturnLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="50"
                value={annualReturnPct}
                onChange={e => setAnnualReturnPct(e.target.value)}
                placeholder={ui.annualReturnPlaceholder}
                className="input-field font-mono"
              />
            </div>

            {/* Target Purchase Timeframe (Optional) */}
            <div className="md:col-span-2 lg:col-span-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.targetYearsLabel}
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_TARGET_YEARS.map(yr => (
                    <button
                      key={yr || 'none'}
                      type="button"
                      onClick={() => setTargetYears(yr)}
                      className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                        targetYears === yr
                          ? 'bg-indigo-500 text-white border-indigo-500'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-400'
                      }`}
                    >
                      {yr === '' ? ui.targetYearsNoneLabel : `${yr} ${ui.yearSuffix}`}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0.1"
                max="50"
                value={targetYears}
                onChange={e => setTargetYears(e.target.value)}
                placeholder={ui.targetYearsPlaceholder}
                className="input-field font-mono max-w-xs"
              />
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {!result && !errorMessage && (
          <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl">
            {ui.emptyHint}
          </div>
        )}

        {result && (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Target */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalTarget}
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-1.5">
                  {formatMoney(result.totalTargetAmount)}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {ui.kpiTargetSub(
                    formatCompactMoney(result.baseDownPayment),
                    formatCompactMoney(result.estimatedClosingFees),
                    result.effectiveRatioPct !== null
                      ? ` (${result.effectiveRatioPct.toFixed(1)}%)`
                      : ''
                  )}
                </div>
              </div>

              {/* Funding Gap / Surplus */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {result.alreadyCovered ? ui.kpiSurplusTitle : ui.kpiFundingGap}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono mt-1.5 ${
                    result.alreadyCovered
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatMoney(
                    result.alreadyCovered ? result.surplusAmount : result.fundingGap
                  )}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {ui.kpiGapSub(
                    formatCompactMoney(result.existingSavings),
                    initialProgressPct
                  )}
                </div>
              </div>

              {/* Estimated Time to Reach */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiTimeToReach}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono mt-1.5 ${
                    result.alreadyCovered
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : result.monthsToReach === null
                        ? 'text-rose-600 dark:text-rose-400'
                        : result.isLongHorizon
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {result.alreadyCovered
                    ? ui.kpiImmediateDone
                    : result.monthsToReach === null
                      ? ui.kpiUnreachable
                      : ui.kpiDurationText(
                          result.reachYearsPart ?? 0,
                          result.reachMonthsPart ?? 0,
                          result.monthsToReach
                        )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {result.monthsToReach === null
                    ? ui.kpiTimeSubUnreachable
                    : ui.kpiTimeSubCurrent(formatCompactMoney(result.monthlySavings))}
                </div>
              </div>

              {/* Reverse-Calculated Monthly Savings */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiReverseTitle}
                </div>
                <div className="text-2xl font-extrabold font-mono text-blue-600 dark:text-blue-400 mt-1.5">
                  {result.requiredMonthlyForTarget === null ? (
                    <span className="text-lg text-gray-400 dark:text-gray-500">
                      {ui.kpiReverseNoHorizon}
                    </span>
                  ) : result.alreadyCoveredByGrowthInHorizon ? (
                    <span className="text-lg text-emerald-600 dark:text-emerald-400">
                      {ui.kpiReverseAlreadyCovered}
                    </span>
                  ) : (
                    <>
                      {formatMoney(result.requiredMonthlyForTarget)}
                      {ui.currencyUnit && (
                        <span className="text-xs font-normal text-gray-500 ml-1">
                          {ui.currencyUnit}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {result.requiredMonthlyForTarget === null
                    ? ui.kpiReverseNoHorizonSub
                    : result.monthlyDiffToTarget !== null &&
                        result.monthlyDiffToTarget > 0.01
                      ? ui.kpiReverseMoreNeeded(
                          formatCompactMoney(result.monthlyDiffToTarget)
                        )
                      : result.monthlyDiffToTarget !== null
                        ? ui.kpiReverseBuffer(
                            formatCompactMoney(Math.abs(result.monthlyDiffToTarget))
                          )
                        : ui.kpiReverseHorizonSub(String(result.targetYears ?? ''))}
                </div>
              </div>
            </div>

            {/* Conclusion & Risk/Reserve Guidance */}
            {(() => {
              const msg = ui.conclusionMessages[result.conclusionLevel](result)
              const isGood =
                result.conclusionLevel === 'already_covered' ||
                result.conclusionLevel === 'on_track'
              const isUrgent =
                result.conclusionLevel === 'unreachable' ||
                result.conclusionLevel === 'behind_horizon'
              return (
                <div
                  className={`rounded-xl border p-4 space-y-3 ${
                    isGood
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25'
                      : isUrgent
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25'
                        : 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isGood ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : isUrgent ? (
                      <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {ui.conclusionTitle}
                      </div>
                      <div className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {msg.title}
                      </div>
                      <p className="text-xs leading-relaxed text-gray-700 dark:text-gray-300">
                        {msg.body}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-0 md:pl-7 pt-2 border-t border-black/5 dark:border-white/10">
                    <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                      <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">{ui.riskPriceTitle}: </span>
                        {ui.riskPriceBody(
                          result.housePriceGrowthRiskExtra !== null &&
                            result.housePriceGrowthRiskExtra > 0
                            ? formatCompactMoney(result.housePriceGrowthRiskExtra)
                            : null
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-indigo-800 dark:text-indigo-300">
                      <Home className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">
                          {ui.reserveReminderTitle}:{' '}
                        </span>
                        {ui.reserveReminderBody(
                          formatCompactMoney(result.recommendedRenovationReserve)
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}

            {/* Curve Chart & Ratio Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Cumulative Savings Curve */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.chartTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle(
                      result.yearlySeries[result.yearlySeries.length - 1]?.year ?? 0
                    )}{' '}
                    · {ui.yAxisWanLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 h-0.5 border-t-2 border-dashed border-red-500 inline-block" />
                    {ui.legendTargetLine}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-4 h-0.5 bg-emerald-500 inline-block" />
                    {ui.legendCurrentCurve}
                  </span>
                  {result.yearlySeries.some(
                    s => s.recommendedCumulativeSavings !== null
                  ) && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-4 h-0.5 border-t-2 border-dashed border-blue-500 inline-block" />
                      {ui.legendRecommendedCurve}
                    </span>
                  )}
                </div>

                <SavingsCurveChart
                  series={result.yearlySeries}
                  targetLine={result.totalTargetAmount}
                  yAxisLabel={ui.yAxisWanLabel}
                  yearTick={ui.yearTick}
                />
              </div>

              {/* 20% / 30% / 40% Ratio Comparison */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.comparisonTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.comparisonSubtitle}
                  </p>
                </div>

                {result.ratioComparisons.length === 0 ? (
                  <div className="py-10 text-center text-xs text-gray-400 dark:text-gray-500 flex flex-col items-center gap-2">
                    <Building2 className="w-6 h-6 opacity-50" />
                    <span>{ui.housePriceOptionalHint}</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 px-2 text-left font-medium">
                            {ui.colRatio}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colTotalTarget}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colFundingGap}
                          </th>
                          <th className="py-2 px-2 text-right font-medium">
                            {ui.colReachTime}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {result.ratioComparisons.map(row => (
                          <tr
                            key={row.ratioPct}
                            className={
                              row.isCurrentRatio
                                ? 'bg-orange-50/70 dark:bg-orange-950/20'
                                : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                            }
                          >
                            <td className="py-2.5 px-2 font-mono font-semibold text-gray-900 dark:text-gray-100">
                              <div className="flex items-center gap-1.5">
                                <span>{row.ratioPct}%</span>
                                {row.isCurrentRatio && (
                                  <span className="text-[10px] font-sans px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300">
                                    {ui.currentBadge}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] font-normal text-gray-400">
                                {formatCompactMoney(row.baseDownPayment)} +{' '}
                                {formatCompactMoney(row.estimatedClosingFees)}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-gray-800 dark:text-gray-200">
                              {formatCompactMoney(row.totalTarget)}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-rose-600 dark:text-rose-400">
                              {formatCompactMoney(row.fundingGap)}
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                              {row.monthsToReach === 0 ? (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  {ui.kpiImmediateDone}
                                </span>
                              ) : row.monthsToReach === null ? (
                                <span className="text-rose-600 dark:text-rose-400">
                                  {ui.kpiUnreachable}
                                </span>
                              ) : (
                                <>
                                  <div>
                                    {ui.kpiDurationText(
                                      row.yearsPart ?? 0,
                                      row.monthsPart ?? 0,
                                      row.monthsToReach
                                    )}
                                  </div>
                                  {row.requiredMonthlyForHorizon !== null && (
                                    <div className="text-[10px] font-normal text-blue-600 dark:text-blue-400">
                                      {formatCompactMoney(row.requiredMonthlyForHorizon)}
                                      {ui.perMonthUnit}
                                    </div>
                                  )}
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Yearly Savings Schedule */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <PiggyBank className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.scheduleTitle}
                </h3>
              </div>

              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="sticky top-0 bg-white dark:bg-gray-900 z-10">
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colYear}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colAnnualDeposit}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colAnnualReturn}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colCumSavings}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colRemainingGap}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colProgress}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.yearlySeries.map(row => (
                      <tr
                        key={row.year}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                      >
                        <td className="py-2 px-3 text-xs font-medium text-gray-700 dark:text-gray-300">
                          {ui.yearRowLabel(row.year)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {formatMoney(row.annualDeposit)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          {formatMoney(row.annualReturn)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.cumulativeSavings)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono ${
                            row.remainingGap > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {formatMoney(row.remainingGap)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                          {row.progressPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-gray-400" />
          <p className="leading-relaxed">{ui.disclaimer}</p>
        </div>
      </div>
    </ToolPage>
  )
}
