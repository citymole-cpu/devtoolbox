import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  COVERAGE_TIERS,
  EMERGENCY_SCENARIO_PRESETS,
  EXPENSE_CATEGORIES,
  INCOME_STABILITY_OPTIONS,
  YIELD_PRESETS,
  parseAndCalculateEmergencyFund,
  type CoverageTierMonths,
  type DebtBurdenLevel,
  type EmergencyFundConclusionCode,
  type EmergencyFundErrorCode,
  type EmergencyFundErrorField,
  type EmergencyFundResult,
  type EmergencyScenarioPreset,
  type ExpenseCategoryKey,
  type IncomeStabilityKey,
  type StorageLayerKey,
  type TargetTierMode,
} from '../../lib/emergencyFundPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  Briefcase,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  Layers,
  PieChart,
  PiggyBank,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = EMERGENCY_SCENARIO_PRESETS[0]

const EXPENSE_STYLES: Record<
  ExpenseCategoryKey,
  { stroke: string; dot: string; bar: string }
> = {
  housing: { stroke: '#f97316', dot: 'bg-orange-500', bar: 'bg-orange-500' },
  living: { stroke: '#3b82f6', dot: 'bg-blue-500', bar: 'bg-blue-500' },
  dependents: { stroke: '#10b981', dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
  insurance: { stroke: '#8b5cf6', dot: 'bg-violet-500', bar: 'bg-violet-500' },
  other: { stroke: '#6b7280', dot: 'bg-gray-500', bar: 'bg-gray-500' },
}

const LAYER_STYLES: Record<
  StorageLayerKey,
  { badge: string; bar: string; border: string }
> = {
  demand: {
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300',
    bar: 'bg-sky-500',
    border: 'border-sky-200 dark:border-sky-800/60',
  },
  money_market: {
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    bar: 'bg-emerald-500',
    border: 'border-emerald-200 dark:border-emerald-800/60',
  },
  short_term_deposit: {
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    bar: 'bg-amber-500',
    border: 'border-amber-200 dark:border-amber-800/60',
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  expensesTitle: string
  expensesHint: string
  expenseLabels: Record<ExpenseCategoryKey, string>
  totalExpenseLabel: string
  incomeProfileTitle: string
  monthlyIncomeLabel: string
  monthlyIncomePlaceholder: string
  incomeStabilityLabel: string
  stabilityOptions: Record<
    IncomeStabilityKey,
    { title: string; baseHint: string }
  >
  existingSavingsLabel: string
  existingSavingsPlaceholder: string
  monthlyContributionLabel: string
  monthlyContributionPlaceholder: string
  annualYieldLabel: string
  annualYieldPlaceholder: string
  yieldPresetLabels: Record<'demand' | 'money_market' | 'short_term_cd', string>
  targetTierLabel: string
  autoTierLabel: (months: number) => string
  tierOptionLabel: (months: number) => string
  debtBurdenLabel: string
  debtBurdenBadges: Record<DebtBurdenLevel, string>
  expenseRatioLabel: (pct: number) => string
  housingRatioLabel: (pct: number) => string
  currencyUnit: string
  perMonthUnit: string
  monthsUnit: (m: number) => string
  durationFormat: (totalMonths: number) => string
  kpiTargetTitle: string
  kpiTargetSub: (effectiveMonths: number, autoMonths: number) => string
  kpiCoverageTitle: string
  kpiCoverageNone: string
  kpiCoverageSub: (pct: number) => string
  kpiGapTitle: string
  kpiSurplusTitle: string
  kpiGapSubZero: string
  kpiGapSubCurrent: (saved: string) => string
  kpiTimeTitle: string
  kpiTimeReached: string
  kpiTimeUnreachable: string
  kpiTimeSubReached: string
  kpiTimeSubPlan12: (neededMonthly: string) => string
  kpiTimeSubUnreachable: string
  conclusionTitle: string
  conclusionMessages: Record<
    EmergencyFundConclusionCode,
    (res: EmergencyFundResult, fmtDuration: (m: number) => string) => {
      title: string
      body: string
    }
  >
  surplusWarning: (contrib: string, surplusCap: string) => string
  reviewReminder: string
  chartTitle: string
  chartSubtitle: (months: number) => string
  legendTargetLine: string
  legendBalanceCurve: string
  legendPrincipalCurve: string
  monthTick: (m: number) => string
  donutTitle: string
  donutCenter: string
  tierComparisonTitle: string
  tierComparisonHint: string
  colTier: string
  colTargetAmount: string
  colGapOrSurplus: string
  colTimeToReach: string
  colStatus: string
  badgeRecommended: string
  badgeCurrent: string
  statusCovered: string
  statusGap: string
  layeredTitle: string
  layeredSubtitle: (blendedYield: number, annualInt: string) => string
  layerCards: Record<
    StorageLayerKey,
    { title: string; liquidity: string; desc: string }
  >
  layerTargetLabel: string
  layerCurrentLabel: string
  layerRefYieldLabel: string
  layerEstInterestLabel: string
  disclaimer: string
  fieldNames: Record<EmergencyFundErrorField, string>
  errors: Record<EmergencyFundErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Scenario Presets',
      presetLabels: {
        dual_income_15k: { title: 'Dual-Income · 15k/mo', subtitle: '6-mo reserve' },
        freelance_single: { title: 'Freelancer · Single', subtitle: '9-mo reserve' },
        single_income_family: { title: 'Single-Income Family', subtitle: 'With dependents' },
        self_employed_high: { title: 'Self-Employed', subtitle: '12-mo reserve' },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Plan',
      expensesTitle: 'Monthly Essential Expenses',
      expensesHint: 'Include only core obligations needed to maintain basic living',
      expenseLabels: {
        housing: 'Mortgage / Rent',
        living: 'Daily Living (Food & Utilities)',
        dependents: 'Children / Dependents',
        insurance: 'Insurance & Healthcare',
        other: 'Other Essential Bills',
      },
      totalExpenseLabel: 'Total Monthly Essentials',
      incomeProfileTitle: 'Income Stability & Savings Plan',
      monthlyIncomeLabel: 'Monthly After-Tax Income',
      monthlyIncomePlaceholder: 'e.g. 28000',
      incomeStabilityLabel: 'Income Stability',
      stabilityOptions: {
        dual_income: { title: 'Dual Income', baseHint: '3–6 mos base' },
        single_income: { title: 'Single Income', baseHint: '6–9 mos base' },
        freelance: { title: 'Freelancer', baseHint: '9–12 mos base' },
        self_employed: { title: 'Self-Employed', baseHint: '12 mos base' },
      },
      existingSavingsLabel: 'Existing Emergency Savings',
      existingSavingsPlaceholder: 'e.g. 30000',
      monthlyContributionLabel: 'Monthly Savings Contribution',
      monthlyContributionPlaceholder: 'e.g. 5000 (0 allowed)',
      annualYieldLabel: 'Expected Annual Yield (%)',
      annualYieldPlaceholder: 'e.g. 1.8',
      yieldPresetLabels: {
        demand: 'Demand 0.2%',
        money_market: 'MMF 1.8%',
        short_term_cd: 'Short CD 2.2%',
      },
      targetTierLabel: 'Coverage Target Tier',
      autoTierLabel: m => `Auto (${m} mos)`,
      tierOptionLabel: m => `${m} mos`,
      debtBurdenLabel: 'Fixed Obligation Pressure',
      debtBurdenBadges: {
        low: 'Low Pressure',
        moderate: 'Moderate Pressure',
        high: 'High Pressure',
      },
      expenseRatioLabel: pct => `Expense/Income ${pct}%`,
      housingRatioLabel: pct => `Housing/Income ${pct}%`,
      currencyUnit: '',
      perMonthUnit: '/ mo',
      monthsUnit: m => `${m} mo${m === 1 ? '' : 's'}`,
      durationFormat: total => {
        if (total === 0) return 'Covered'
        const yrs = Math.floor(total / 12)
        const mos = total % 12
        if (yrs === 0) return `${mos} mo${mos > 1 ? 's' : ''}`
        if (mos === 0) return `${yrs} yr${yrs > 1 ? 's' : ''}`
        return `${yrs} yr${yrs > 1 ? 's' : ''} ${mos} mo${mos > 1 ? 's' : ''}`
      },
      kpiTargetTitle: 'Recommended Emergency Target',
      kpiTargetSub: (eff, auto) =>
        eff === auto
          ? `Weighted ${eff} mos by stability & obligations`
          : `Manual ${eff} mos (Auto suggests ${auto} mos)`,
      kpiCoverageTitle: 'Current Coverage Months',
      kpiCoverageNone: 'N/A (0 expense)',
      kpiCoverageSub: pct => `${pct}% of target funded`,
      kpiGapTitle: 'Funding Gap',
      kpiSurplusTitle: 'Excess Reserve',
      kpiGapSubZero: 'Enter monthly expenses to evaluate',
      kpiGapSubCurrent: saved => `Current emergency savings: ${saved}`,
      kpiTimeTitle: 'Time to Reach Target',
      kpiTimeReached: 'Goal Met',
      kpiTimeUnreachable: 'Not Reached',
      kpiTimeSubReached: 'Existing reserve meets selected tier',
      kpiTimeSubPlan12: needed => `Need ${needed}/mo to finish in 12 mos`,
      kpiTimeSubUnreachable: 'Increase monthly savings to close gap',
      conclusionTitle: 'Assessment & Recommendations',
      conclusionMessages: {
        zero_expense: () => ({
          title: 'Monthly essential expenses are currently 0',
          body: 'Please enter at least one monthly essential expense (such as rent/mortgage or living costs) to calculate your recommended emergency fund target and coverage months.',
        }),
        already_reached: res => ({
          title: `Emergency fund target (${res.effectiveTargetMonths} months) is fully funded`,
          body: `Your current reserve (${formatMoney(res.existingSavings)}) exceeds the ${formatMoney(res.recommendedTarget)} target by ${formatMoney(res.surplus)}. Consider deploying excess cash into index funds, short/medium-term bond funds, early high-interest debt payoff, or goal-specific savings instead of keeping everything in low-yield demand deposits.`,
        }),
        zero_contribution: res => ({
          title: 'Monthly contribution is 0 — funding gap cannot shrink',
          body: `You currently have a ${formatMoney(res.fundingGap)} gap (${res.currentCoverageMonths ?? 0} mos covered vs. ${res.effectiveTargetMonths} mos target). Pause discretionary or high-risk investments and prioritize directing monthly cashflow into your emergency fund first.`,
        }),
        unreachable_horizon: res => ({
          title: 'Current contribution takes over 50 years to reach target',
          body: `With a ${formatMoney(res.fundingGap)} gap, your current monthly contribution (${formatMoney(res.monthlyContribution)}) is too small relative to the target. Raising it toward ${formatMoney(res.suggestedMonthlyFor12Months)}/mo can complete the reserve within 12 months.`,
        }),
        on_track_fast: (res, fmt) => ({
          title: `On track — target reachable in ${fmt(res.monthsToReachTarget ?? 0)}`,
          body: `Prioritize maintaining ${formatMoney(res.monthlyContribution)}/mo into liquid reserves before taking on volatile investments. Once ${formatMoney(res.recommendedTarget)} is reached, redirect surplus cashflow toward long-term wealth goals.`,
        }),
        on_track_moderate: (res, fmt) => ({
          title: `Steady progress — target reachable in ${fmt(res.monthsToReachTarget ?? 0)}`,
          body: `Keep building your reserve ahead of high-risk investing. Channeling bonuses or windfalls can shorten the timeline; reaching the goal in 12 months requires about ${formatMoney(res.suggestedMonthlyFor12Months)}/mo.`,
        }),
        on_track_slow: (res, fmt) => ({
          title: `Long build-up (${fmt(res.monthsToReachTarget ?? 0)}) — consider boosting savings rate`,
          body: `Your reserve gap is ${formatMoney(res.fundingGap)}. Trimming non-essential spending or adding lump-sum bonuses to your emergency bucket helps build your safety net sooner (12-month pace: ${formatMoney(res.suggestedMonthlyFor12Months)}/mo).`,
        }),
      },
      surplusWarning: (contrib, cap) =>
        `Note: Monthly contribution (${contrib}) exceeds your estimated monthly surplus after essentials (${cap}). Verify cashflow sustainability.`,
      reviewReminder:
        'Periodic review: Re-evaluate your emergency fund every 6 months or whenever income stability, mortgage/rent, or family size changes.',
      chartTitle: 'Cumulative Reserve Projection vs. Target Line',
      chartSubtitle: m => `Monthly compounding simulation over ${m} months`,
      legendTargetLine: 'Target Reserve',
      legendBalanceCurve: 'Projected Reserve',
      legendPrincipalCurve: 'Cumulative Principal',
      monthTick: m => `M${m}`,
      donutTitle: 'Essential Expense Breakdown',
      donutCenter: 'Monthly Total',
      tierComparisonTitle: '3 / 6 / 9 / 12-Month Coverage Comparison',
      tierComparisonHint: 'Click a tier row to preview as target',
      colTier: 'Coverage Tier',
      colTargetAmount: 'Target Amount',
      colGapOrSurplus: 'Gap / Surplus',
      colTimeToReach: 'Time to Reach',
      colStatus: 'Status',
      badgeRecommended: 'Recommended',
      badgeCurrent: 'Selected',
      statusCovered: 'Funded',
      statusGap: 'Building',
      layeredTitle: 'Tiered Liquidity & Storage Allocation',
      layeredSubtitle: (y, int) =>
        `Blended ref yield ~${y}% · Est. annual interest at target: ${int}`,
      layerCards: {
        demand: {
          title: 'Layer 1 · Demand / Cash',
          liquidity: 'Instant Access',
          desc: 'Checking or bank demand account for immediate same-day emergencies.',
        },
        money_market: {
          title: 'Layer 2 · Money Market Fund',
          liquidity: 'T+0 / T+1',
          desc: 'Core emergency reserve balancing fast redemption and steady yield.',
        },
        short_term_deposit: {
          title: 'Layer 3 · Short-Term CD / Treasury',
          liquidity: '1–6 Mo Ladder',
          desc: 'Laddered short-term time deposits or repo instruments for higher yield.',
        },
      },
      layerTargetLabel: 'Target Allocation',
      layerCurrentLabel: 'Current Split',
      layerRefYieldLabel: 'Ref Yield',
      layerEstInterestLabel: 'Est. Annual Yield',
      disclaimer:
        'Disclaimer: Recommended coverage tiers, reference yields, and tiered allocation ratios are illustrative estimates for planning reference only and do not constitute personalized investment or financial advice.',
      fieldNames: {
        housing: 'Mortgage / Rent',
        living: 'Daily Living',
        dependents: 'Dependents',
        insurance: 'Insurance & Medical',
        other: 'Other Essentials',
        monthlyIncome: 'Monthly Income',
        existingSavings: 'Existing Savings',
        monthlyContribution: 'Monthly Contribution',
        annualYieldPct: 'Annual Yield',
      },
      errors: {
        empty_yield: 'Please enter the expected annual yield (%).',
        invalid_number: 'Please enter a valid number.',
        negative_value: 'Amount cannot be negative.',
        value_too_large: 'Amount cannot exceed 1,000,000,000.',
        yield_out_of_range: 'Annual yield must be between 0% and 50%.',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'シナリオ別プリセット',
      presetLabels: {
        dual_income_15k: { title: '共働き・月支出1.5万', subtitle: '6ヶ月分目安' },
        freelance_single: { title: '単身・フリーランス', subtitle: '9ヶ月分目安' },
        single_income_family: { title: '片働き子育て世帯', subtitle: '扶養あり' },
        self_employed_high: { title: '自営業・事業主', subtitle: '12ヶ月分目安' },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: 'プランをコピー',
      expensesTitle: '毎月の必須生活費（内訳）',
      expensesHint: '生活維持に最低限必要な固定費・生活費のみを入力してください',
      expenseLabels: {
        housing: '住宅ローン / 家賃',
        living: '食費・光熱費・通信等',
        dependents: '教育・養育・仕送り',
        insurance: '保険料・医療費',
        other: 'その他必須支出',
      },
      totalExpenseLabel: '月間必須支出 合計',
      incomeProfileTitle: '収入安定性・積立条件',
      monthlyIncomeLabel: '世帯手取り月収',
      monthlyIncomePlaceholder: '例: 28000',
      incomeStabilityLabel: '収入の安定性',
      stabilityOptions: {
        dual_income: { title: '共働き世帯', baseHint: '目安 3〜6ヶ月' },
        single_income: { title: '片働き世帯', baseHint: '目安 6〜9ヶ月' },
        freelance: { title: 'フリーランス', baseHint: '目安 9〜12ヶ月' },
        self_employed: { title: '自営業・経営', baseHint: '目安 12ヶ月' },
      },
      existingSavingsLabel: '現在の緊急予備資金',
      existingSavingsPlaceholder: '例: 30000',
      monthlyContributionLabel: '毎月の積立可能額',
      monthlyContributionPlaceholder: '例: 5000（0も可）',
      annualYieldLabel: '想定年間利回り（%）',
      annualYieldPlaceholder: '例: 1.8',
      yieldPresetLabels: {
        demand: '普通預金 0.2%',
        money_market: 'MMF 1.8%',
        short_term_cd: '短期定期 2.2%',
      },
      targetTierLabel: '目標カバー月数',
      autoTierLabel: m => `自動推奨 (${m}ヶ月)`,
      tierOptionLabel: m => `${m}ヶ月`,
      debtBurdenLabel: '固定費・負債負担度',
      debtBurdenBadges: {
        low: '負担軽め',
        moderate: '標準負担',
        high: '負担重め',
      },
      expenseRatioLabel: pct => `支出率 ${pct}%`,
      housingRatioLabel: pct => `住居費率 ${pct}%`,
      currencyUnit: '',
      perMonthUnit: '/ 月',
      monthsUnit: m => `${m}ヶ月`,
      durationFormat: total => {
        if (total === 0) return '達成済み'
        const yrs = Math.floor(total / 12)
        const mos = total % 12
        if (yrs === 0) return `${mos}ヶ月`
        if (mos === 0) return `${yrs}年`
        return `${yrs}年${mos}ヶ月`
      },
      kpiTargetTitle: '推奨緊急予備資金目標',
      kpiTargetSub: (eff, auto) =>
        eff === auto
          ? `収入安定性・負債負担から ${eff}ヶ月分を推奨`
          : `手動選択 ${eff}ヶ月（自動推奨 ${auto}ヶ月）`,
      kpiCoverageTitle: '現在のカバー月数',
      kpiCoverageNone: '算出対象外（支出0）',
      kpiCoverageSub: pct => `目標達成率 ${pct}%`,
      kpiGapTitle: '目標までの不足額',
      kpiSurplusTitle: '目標超過の余剰額',
      kpiGapSubZero: '毎月の必須支出を入力してください',
      kpiGapSubCurrent: saved => `現在の予備資金: ${saved}`,
      kpiTimeTitle: '目標達成までの期間',
      kpiTimeReached: '達成済み',
      kpiTimeUnreachable: '未到達',
      kpiTimeSubReached: '現在の貯蓄で選択目標を満たしています',
      kpiTimeSubPlan12: needed => `1年達成には月 ${needed} が目安`,
      kpiTimeSubUnreachable: '積立額を増やす必要があります',
      conclusionTitle: '診断結果とアドバイス',
      conclusionMessages: {
        zero_expense: () => ({
          title: '毎月の必須支出が 0 になっています',
          body: '家賃や生活費などの必須支出を1項目以上入力すると、推奨予備資金とカバー月数を算出できます。',
        }),
        already_reached: res => ({
          title: `緊急予備資金（${res.effectiveTargetMonths}ヶ月分）はすでに達成済みです`,
          body: `現在の予備資金（${formatMoney(res.existingSavings)}）が目標額（${formatMoney(res.recommendedTarget)}）を ${formatMoney(res.surplus)} 上回っています。余剰資金は低金利の普通預金に寝かせず、インデックス積立や債券、高金利負債の繰上返済などへの配分もご検討ください。`,
        }),
        zero_contribution: res => ({
          title: '毎月積立額が 0 のため不足額が減りません',
          body: `現在 ${formatMoney(res.fundingGap)} の不足があります（現在 ${res.currentCoverageMonths ?? 0}ヶ月分）。まずは変動性の高い投資よりも緊急予備資金の確保を最優先にしてください。`,
        }),
        unreachable_horizon: res => ({
          title: '現在の積立ペースでは達成まで50年以上かかります',
          body: `不足額 ${formatMoney(res.fundingGap)} に対して月積立額（${formatMoney(res.monthlyContribution)}）が小さいため、積立増額をご検討ください（12ヶ月達成目安：月 ${formatMoney(res.suggestedMonthlyFor12Months)}）。`,
        }),
        on_track_fast: (res, fmt) => ({
          title: `順調です — 約 ${fmt(res.monthsToReachTarget ?? 0)} で達成予定`,
          body: `毎月 ${formatMoney(res.monthlyContribution)} の積立を最優先で継続し、目標 ${formatMoney(res.recommendedTarget)} 到達後に余剰資金を中長期投資へ回すのが安全です。`,
        }),
        on_track_moderate: (res, fmt) => ({
          title: `着実に積み上げ中 — 約 ${fmt(res.monthsToReachTarget ?? 0)} で達成予定`,
          body: `予備資金完成まではリスク資産への投資を控えめにし、ボーナス等の一部充当も有効です（1年達成の月額目安：${formatMoney(res.suggestedMonthlyFor12Months)}）。`,
        }),
        on_track_slow: (res, fmt) => ({
          title: `達成まで長め（${fmt(res.monthsToReachTarget ?? 0)}）— 積立増額を検討`,
          body: `不足額は ${formatMoney(res.fundingGap)} です。固定費の見直しや臨時収入の充当により防衛資金を早めに確保しましょう（1年達成目安：月 ${formatMoney(res.suggestedMonthlyFor12Months)}）。`,
        }),
      },
      surplusWarning: (contrib, cap) =>
        `注意：毎月積立額（${contrib}）が月収から必須支出を引いた余剰（${cap}）を上回っています。収支計画をご確認ください。`,
      reviewReminder:
        '定期見直し：半年ごと、または収入の安定性・住宅ローン・家族構成が変化した際に再試算してください。',
      chartTitle: '緊急予備資金の積立推移と目標ライン',
      chartSubtitle: m => `${m}ヶ月間の月次複利シミュレーション`,
      legendTargetLine: '目標金額',
      legendBalanceCurve: '予想残高',
      legendPrincipalCurve: '積立元本累計',
      monthTick: m => `${m}M`,
      donutTitle: '必須支出の構成比',
      donutCenter: '月間支出',
      tierComparisonTitle: '3 / 6 / 9 / 12ヶ月カバー目標の比較',
      tierComparisonHint: '行をクリックすると目標月数を切り替えられます',
      colTier: 'カバー月数',
      colTargetAmount: '目標金額',
      colGapOrSurplus: '不足 / 余剰',
      colTimeToReach: '達成目安',
      colStatus: '状態',
      badgeRecommended: '推奨',
      badgeCurrent: '選択中',
      statusCovered: '達成',
      statusGap: '積立中',
      layeredTitle: '流動性別の階層配分アドバイス',
      layeredSubtitle: (y, int) =>
        `加重参考利回り 約${y}% ・ 目標到達時の年間想定利息: ${int}`,
      layerCards: {
        demand: {
          title: '第1層・普通預金 / 現金',
          liquidity: '即時引出可',
          desc: '当日の急な出費に即対応できる最も流動性の高い枠。',
        },
        money_market: {
          title: '第2層・MMF / 現金管理商品',
          liquidity: 'T+0 / T+1',
          desc: '高い流動性と普通預金以上の利回りを両立する主力枠。',
        },
        short_term_deposit: {
          title: '第3層・短期定期 / 国債現先',
          liquidity: '1〜6ヶ月満期',
          desc: '期間を分散（ラダー運用）して利回りを高める枠。',
        },
      },
      layerTargetLabel: '目標配分額',
      layerCurrentLabel: '現在貯蓄の目安配分',
      layerRefYieldLabel: '参考利回り',
      layerEstInterestLabel: '年間想定利息',
      disclaimer:
        '免責事項：推奨月数・参考利回り・階層配分比率は一般的な家計管理の目安であり、投資助言や特定の金融商品の推奨ではありません。計算結果は参考値としてご利用ください。',
      fieldNames: {
        housing: '住宅ローン / 家賃',
        living: '日常生活費',
        dependents: '扶養・教育費',
        insurance: '保険・医療費',
        other: 'その他必須支出',
        monthlyIncome: '世帯月収',
        existingSavings: '現在の緊急予備資金',
        monthlyContribution: '毎月の積立額',
        annualYieldPct: '想定年利回り',
      },
      errors: {
        empty_yield: '想定年間利回り（%）を入力してください。',
        invalid_number: '有効な数値を入力してください。',
        negative_value: '負の値は入力できません。',
        value_too_large: '1,000,000,000 以下の数値を入力してください。',
        yield_out_of_range: '年間利回りは 0%〜50% の範囲で入力してください。',
      },
    }
  }

  // zh-CN
  return {
    presetsTitle: '常见场景预设',
    presetLabels: {
      dual_income_15k: { title: '双职工 · 月支出 1.5 万', subtitle: '标准 6 个月备付' },
      freelance_single: { title: '单收入 · 自由职业', subtitle: '建议 9 个月备付' },
      single_income_family: { title: '单收入有孩家庭', subtitle: '稳健 6 个月备付' },
      self_employed_high: { title: '个体经营 · 高波动', subtitle: '建议 12 个月备付' },
    },
    resetBtn: '重置示例',
    clearBtn: '清空',
    copyReport: '复制规划摘要',
    expensesTitle: '家庭月必要支出明细（元/月）',
    expensesHint: '仅统计断收期间必须维持的刚性开支，不含非必要消费',
    expenseLabels: {
      housing: '房贷 / 房租',
      living: '日常生活（餐饮/水电/交通）',
      dependents: '子女教育 / 托育 / 赡养',
      insurance: '商业保险与医疗刚需',
      other: '其他必要固定支出',
    },
    totalExpenseLabel: '家庭月必要支出合计',
    incomeProfileTitle: '收入稳定性与存钱计划',
    monthlyIncomeLabel: '家庭税后月收入（元）',
    monthlyIncomePlaceholder: '例如 28000',
    incomeStabilityLabel: '家庭收入稳定性',
    stabilityOptions: {
      dual_income: { title: '双收入家庭', baseHint: '基础 3–6 个月' },
      single_income: { title: '单收入家庭', baseHint: '基础 6–9 个月' },
      freelance: { title: '自由职业', baseHint: '基础 9–12 个月' },
      self_employed: { title: '个体经营', baseHint: '基础 12 个月' },
    },
    existingSavingsLabel: '现有应急储蓄（元）',
    existingSavingsPlaceholder: '例如 30000',
    monthlyContributionLabel: '每月可存金额（元/月）',
    monthlyContributionPlaceholder: '例如 5000（可填 0）',
    annualYieldLabel: '存放方式年化收益（%）',
    annualYieldPlaceholder: '例如 1.8',
    yieldPresetLabels: {
      demand: '活期 0.2%',
      money_market: '货币基金 1.8%',
      short_term_cd: '短期定存 2.2%',
    },
    targetTierLabel: '目标覆盖档位',
    autoTierLabel: m => `智能推荐 (${m} 个月)`,
    tierOptionLabel: m => `${m} 个月`,
    debtBurdenLabel: '负债与刚性负担',
    debtBurdenBadges: {
      low: '压力较低',
      moderate: '压力适中',
      high: '压力偏高',
    },
    expenseRatioLabel: pct => `刚性支出占收入 ${pct}%`,
    housingRatioLabel: pct => `房贷/房租占比 ${pct}%`,
    currencyUnit: '元',
    perMonthUnit: '/ 月',
    monthsUnit: m => `${m} 个月`,
    durationFormat: total => {
      if (total === 0) return '已达标'
      const yrs = Math.floor(total / 12)
      const mos = total % 12
      if (yrs === 0) return `${mos} 个月`
      if (mos === 0) return `${yrs} 年`
      return `${yrs} 年 ${mos} 个月`
    },
    kpiTargetTitle: '建议应急金目标',
    kpiTargetSub: (eff, auto) =>
      eff === auto
        ? `按收入稳定性与负担加权推荐 ${eff} 个月`
        : `已手动选 ${eff} 个月（智能推荐 ${auto} 个月）`,
    kpiCoverageTitle: '当前覆盖月数',
    kpiCoverageNone: '暂不适用（支出为 0）',
    kpiCoverageSub: pct => `已达成目标的 ${pct}%`,
    kpiGapTitle: '应急金缺口',
    kpiSurplusTitle: '超额备用金盈余',
    kpiGapSubZero: '请至少填写一项家庭月必要支出',
    kpiGapSubCurrent: saved => `当前已有应急储蓄：${saved} 元`,
    kpiTimeTitle: '按当前存额达标时间',
    kpiTimeReached: '已达标',
    kpiTimeUnreachable: '暂无法达标',
    kpiTimeSubReached: '当前储蓄已满足所选覆盖档位',
    kpiTimeSubPlan12: needed => `若希望 1 年内攒够，约需 ${needed} 元/月`,
    kpiTimeSubUnreachable: '请提高每月可存金额或调整目标档位',
    conclusionTitle: '测算结论与执行建议',
    conclusionMessages: {
      zero_expense: () => ({
        title: '当前家庭月必要支出为 0 元',
        body: '请至少填写一项家庭月必要支出（如房贷/房租、日常餐饮水电等），系统将自动计算建议应急金总额、当前覆盖月数与达标周期。',
      }),
      already_reached: res => ({
        title: `恭喜，应急金已达到 ${res.effectiveTargetMonths} 个月目标标准`,
        body: `当前应急储蓄（${formatMoney(res.existingSavings)} 元）已超出目标（${formatMoney(res.recommendedTarget)} 元）${formatMoney(res.surplus)} 元。建议保留目标额度在稳健高流动性账户中，将超额资金分流至指数基金定投、中短债基、提前偿还高息负债或教育/养老专项储蓄，避免长期停留在低息活期中被通胀稀释。`,
      }),
      zero_contribution: res => ({
        title: '当前每月存额为 0，应急金缺口无法自动缩小',
        body: `目前仍有 ${formatMoney(res.fundingGap)} 元缺口（当前仅覆盖 ${res.currentCoverageMonths ?? 0} 个月，距离 ${res.effectiveTargetMonths} 个月目标尚有距离）。建议优先暂停高风险投资，先从每月结余中划拨固定金额补足家庭安全垫。`,
      }),
      unreachable_horizon: res => ({
        title: '按当前每月存额，超过 50 年仍难以攒够目标',
        body: `当前缺口为 ${formatMoney(res.fundingGap)} 元，仅靠当前月存 ${formatMoney(res.monthlyContribution)} 元推进较慢。建议压缩非必要开支或将年终奖注入应急金账户；若计划 12 个月内达标，每月需存约 ${formatMoney(res.suggestedMonthlyFor12Months)} 元。`,
      }),
      on_track_fast: (res, fmt) => ({
        title: `进度良好，预计 ${fmt(res.monthsToReachTarget ?? 0)} 即可攒够应急金`,
        body: `建议在达标前优先将每月 ${formatMoney(res.monthlyContribution)} 元存入高流动性账户（缺口 ${formatMoney(res.fundingGap)} 元），达标后再将后续结余转向中长期增值资产。`,
      }),
      on_track_moderate: (res, fmt) => ({
        title: `稳步积累中，预计 ${fmt(res.monthsToReachTarget ?? 0)} 达成目标`,
        body: `在补足 ${formatMoney(res.fundingGap)} 元缺口前，建议优先存钱确保家庭抗风险底线，谨慎控制高波动资产比例；如将年终奖或奖金补充存入，可明显缩短达标时间（1 年达标参考月存：${formatMoney(res.suggestedMonthlyFor12Months)} 元）。`,
      }),
      on_track_slow: (res, fmt) => ({
        title: `达标周期较长（约 ${fmt(res.monthsToReachTarget ?? 0)}），建议提高月存优先级`,
        body: `当前距 ${res.effectiveTargetMonths} 个月目标仍有 ${formatMoney(res.fundingGap)} 元缺口。建议梳理非刚性消费、优先保证每月应急储蓄转入，或先以 3 个月基础档作为阶段目标逐级达成。`,
      }),
    },
    surplusWarning: (contrib, cap) =>
      `现金流提示：当前填写的每月可存金额（${contrib} 元）高于“月收入减去必要支出”的结余上限（${cap} 元），请核对是否影响日常开支。`,
    reviewReminder:
      '定期复核提示：建议每 6 个月，或在家庭收入稳定性、房贷/房租、子女/赡养结构发生变化时重新测算一次应急金目标。',
    chartTitle: '应急金累计增长曲线 vs 目标线',
    chartSubtitle: m => `按当前年化收益率模拟未来 ${m} 个月累计变化`,
    legendTargetLine: '应急金目标线',
    legendBalanceCurve: '预计累计储备',
    legendPrincipalCurve: '累计投入本金',
    monthTick: m => `第${m}月`,
    donutTitle: '月必要支出结构占比',
    donutCenter: '月支出合计',
    tierComparisonTitle: '3 / 6 / 9 / 12 个月覆盖档位对比',
    tierComparisonHint: '点击任意档位行可切换为当前测算目标',
    colTier: '覆盖档位',
    colTargetAmount: '目标金额',
    colGapOrSurplus: '缺口 / 盈余',
    colTimeToReach: '预计达标时间',
    colStatus: '当前状态',
    badgeRecommended: '推荐档位',
    badgeCurrent: '当前目标',
    statusCovered: '已达标',
    statusGap: '蓄水中',
    layeredTitle: '分层存放与流动性配置建议',
    layeredSubtitle: (y, int) =>
      `组合参考年化约 ${y}% · 达标后预计年收益约 ${int} 元`,
    layerCards: {
      demand: {
        title: '第一层 · 活期存款 / 现金',
        liquidity: '实时到账',
        desc: '应对当天突发医疗、维修或紧急周转，保障 100% 即时可用。',
      },
      money_market: {
        title: '第二层 · 货币基金 / 现金管理',
        liquidity: 'T+0 / T+1',
        desc: '作为应急金主力账户，兼顾快速赎回流动性与稳健货币收益。',
      },
      short_term_deposit: {
        title: '第三层 · 短期定存 / 国债逆回购',
        liquidity: '1–6 个月阶梯',
        desc: '通过 1/3/6 个月阶梯存单或逆回购锁定更高利息，降低通胀损耗。',
      },
    },
    layerTargetLabel: '目标配置额',
    layerCurrentLabel: '现有储蓄参考拆分',
    layerRefYieldLabel: '参考年化',
    layerEstInterestLabel: '达标年息估算',
    disclaimer:
      '免责声明：测算结果、推荐覆盖月数及分层存放比例均基于常见家庭财务规划经验估算，参考收益率不代表实际产品收益承诺。所有测算仅供参考，不构成具体投资或理财建议。',
    fieldNames: {
      housing: '房贷 / 房租',
      living: '日常生活支出',
      dependents: '子女与抚养支出',
      insurance: '保险与医疗支出',
      other: '其他必要支出',
      monthlyIncome: '家庭税后月收入',
      existingSavings: '现有应急储蓄',
      monthlyContribution: '每月可存金额',
      annualYieldPct: '存放方式年化收益',
    },
    errors: {
      empty_yield: '请填写存放方式年化收益率（%）。',
      invalid_number: '请输入有效的数字。',
      negative_value: '金额或比例不能为负数。',
      value_too_large: '输入金额不能超过 1,000,000,000。',
      yield_out_of_range: '年化收益率需在 0% 至 50% 之间。',
    },
  }
}

function getStabilityIcon(key: IncomeStabilityKey) {
  switch (key) {
    case 'dual_income':
      return <ShieldCheck className="w-3.5 h-3.5" />
    case 'single_income':
      return <Wallet className="w-3.5 h-3.5" />
    case 'freelance':
      return <Briefcase className="w-3.5 h-3.5" />
    case 'self_employed':
      return <TrendingUp className="w-3.5 h-3.5" />
  }
}

export default function EmergencyFundPlanner() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [expenses, setExpenses] = useState<Record<ExpenseCategoryKey, string>>(() => ({
    housing: String(DEFAULT_PRESET.expenses.housing),
    living: String(DEFAULT_PRESET.expenses.living),
    dependents: String(DEFAULT_PRESET.expenses.dependents),
    insurance: String(DEFAULT_PRESET.expenses.insurance),
    other: String(DEFAULT_PRESET.expenses.other),
  }))
  const [monthlyIncome, setMonthlyIncome] = useState<string>(
    String(DEFAULT_PRESET.monthlyIncome)
  )
  const [incomeStability, setIncomeStability] = useState<IncomeStabilityKey>(
    DEFAULT_PRESET.incomeStability
  )
  const [existingSavings, setExistingSavings] = useState<string>(
    String(DEFAULT_PRESET.existingSavings)
  )
  const [monthlyContribution, setMonthlyContribution] = useState<string>(
    String(DEFAULT_PRESET.monthlyContribution)
  )
  const [annualYieldPct, setAnnualYieldPct] = useState<string>(
    String(DEFAULT_PRESET.annualYieldPct)
  )
  const [targetTierMode, setTargetTierMode] = useState<TargetTierMode>('auto')

  const applyPreset = (preset: EmergencyScenarioPreset) => {
    setExpenses({
      housing: String(preset.expenses.housing),
      living: String(preset.expenses.living),
      dependents: String(preset.expenses.dependents),
      insurance: String(preset.expenses.insurance),
      other: String(preset.expenses.other),
    })
    setMonthlyIncome(String(preset.monthlyIncome))
    setIncomeStability(preset.incomeStability)
    setExistingSavings(String(preset.existingSavings))
    setMonthlyContribution(String(preset.monthlyContribution))
    setAnnualYieldPct(String(preset.annualYieldPct))
    setTargetTierMode('auto')
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setExpenses({
      housing: '0',
      living: '0',
      dependents: '0',
      insurance: '0',
      other: '0',
    })
    setMonthlyIncome('0')
    setExistingSavings('0')
    setMonthlyContribution('0')
    setAnnualYieldPct('1.8')
    setTargetTierMode('auto')
  }

  const updateExpense = (key: ExpenseCategoryKey, val: string) => {
    setExpenses(prev => ({ ...prev, [key]: val }))
  }

  const response = useMemo(
    () =>
      parseAndCalculateEmergencyFund({
        expenses,
        monthlyIncome,
        incomeStability,
        existingSavings,
        monthlyContribution,
        annualYieldPct,
        targetTierMode,
      }),
    [
      expenses,
      monthlyIncome,
      incomeStability,
      existingSavings,
      monthlyContribution,
      annualYieldPct,
      targetTierMode,
    ]
  )

  const result = 'result' in response ? response.result : null
  const errorMessage =
    'error' in response
      ? `${ui.fieldNames[response.errorField]}: ${ui.errors[response.error]}`
      : null

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    const unit = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
    return [
      `${ui.totalExpenseLabel}: ${formatMoney(result.totalMonthlyExpense)}${unit} ${ui.perMonthUnit}`,
      `${ui.incomeStabilityLabel}: ${ui.stabilityOptions[result.incomeStability].title}`,
      `${ui.kpiTargetTitle}: ${formatMoney(result.recommendedTarget)}${unit} (${ui.monthsUnit(result.effectiveTargetMonths)})`,
      `${ui.kpiCoverageTitle}: ${
        result.currentCoverageMonths === null
          ? ui.kpiCoverageNone
          : ui.monthsUnit(result.currentCoverageMonths)
      }`,
      `${result.fundingGap > 0 ? ui.kpiGapTitle : ui.kpiSurplusTitle}: ${formatMoney(
        result.fundingGap > 0 ? result.fundingGap : result.surplus
      )}${unit}`,
      `${ui.kpiTimeTitle}: ${
        result.monthsToReachTarget === null
          ? ui.kpiTimeUnreachable
          : result.monthsToReachTarget === 0
            ? ui.kpiTimeReached
            : ui.durationFormat(result.monthsToReachTarget)
      }`,
      '---',
      ...result.storageLayers.map(
        l =>
          `${ui.layerCards[l.key].title} (${l.sharePct}%): ${formatMoney(l.targetAmount)}${unit}`
      ),
    ].join('\n')
  }, [result, ui])

  // SVG Donut Data
  const donutSegments = useMemo(() => {
    if (!result || result.totalMonthlyExpense <= 0) return []
    const radius = 52
    const circumference = 2 * Math.PI * radius
    let offset = 0
    return result.expenses
      .filter(e => e.amount > 0)
      .map(item => {
        const frac = item.amount / result.totalMonthlyExpense
        const dash = frac * circumference
        const seg = {
          key: item.key,
          amount: item.amount,
          sharePct: item.sharePct,
          stroke: EXPENSE_STYLES[item.key].stroke,
          dashArray: `${dash} ${circumference - dash}`,
          dashOffset: -offset,
        }
        offset += dash
        return seg
      })
  }, [result])

  // SVG Line Chart Data
  const chartGeometry = useMemo(() => {
    if (!result || result.projectionSeries.length < 2) return null
    const series = result.projectionSeries
    const width = 620
    const height = 220
    const padL = 56
    const padR = 16
    const padT = 18
    const padB = 30
    const innerW = width - padL - padR
    const innerH = height - padT - padB

    const maxVal = Math.max(
      result.recommendedTarget * 1.1,
      ...series.map(p => p.balance),
      1000
    )
    const maxMonth = series[series.length - 1].month || 1

    const toX = (m: number) => padL + (m / maxMonth) * innerW
    const toY = (v: number) => padT + innerH - (v / maxVal) * innerH

    const balancePoints = series.map(p => `${toX(p.month).toFixed(1)},${toY(p.balance).toFixed(1)}`).join(' ')
    const principalPoints = series.map(p => `${toX(p.month).toFixed(1)},${toY(p.principal).toFixed(1)}`).join(' ')
    const targetY = toY(result.recommendedTarget)

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => ({
      val: maxVal * r,
      y: toY(maxVal * r),
    }))

    const stepCount = Math.min(4, maxMonth)
    const xTicks = Array.from({ length: stepCount + 1 }, (_, i) => {
      const m = Math.round((maxMonth * i) / stepCount)
      return { month: m, x: toX(m) }
    })

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      balancePoints,
      principalPoints,
      targetY,
      yTicks,
      xTicks,
      lastPoint: series[series.length - 1],
      toX,
      toY,
    }
  }, [result])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}
            </span>
            {EMERGENCY_SCENARIO_PRESETS.map(preset => {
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

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Income Stability & Savings Plan */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.incomeProfileTitle}
              </h2>
            </div>

            {/* Income Stability Selector */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.incomeStabilityLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {INCOME_STABILITY_OPTIONS.map(opt => {
                  const active = incomeStability === opt
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setIncomeStability(opt)}
                      className={`p-2.5 text-left rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-orange-300 dark:hover:border-orange-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900 dark:text-gray-100">
                        <span className={active ? 'text-orange-500' : 'text-gray-400'}>
                          {getStabilityIcon(opt)}
                        </span>
                        {ui.stabilityOptions[opt].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.stabilityOptions[opt].baseHint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Income & Existing Savings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.monthlyIncomeLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="500"
                  min="0"
                  value={monthlyIncome}
                  onChange={e => setMonthlyIncome(e.target.value)}
                  placeholder={ui.monthlyIncomePlaceholder}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.existingSavingsLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="1000"
                  min="0"
                  value={existingSavings}
                  onChange={e => setExistingSavings(e.target.value)}
                  placeholder={ui.existingSavingsPlaceholder}
                  className="input-field font-mono"
                />
              </div>
            </div>

            {/* Monthly Contribution & Annual Yield */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.monthlyContributionLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="500"
                  min="0"
                  value={monthlyContribution}
                  onChange={e => setMonthlyContribution(e.target.value)}
                  placeholder={ui.monthlyContributionPlaceholder}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.annualYieldLabel}
                  </label>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="50"
                  value={annualYieldPct}
                  onChange={e => setAnnualYieldPct(e.target.value)}
                  placeholder={ui.annualYieldPlaceholder}
                  className="input-field font-mono"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {YIELD_PRESETS.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setAnnualYieldPct(String(p.ratePct))}
                      className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                        Number(annualYieldPct) === p.ratePct
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                      }`}
                    >
                      {ui.yieldPresetLabels[p.id]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Target Tier Override */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                {ui.targetTierLabel}
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTargetTierMode('auto')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    targetTierMode === 'auto'
                      ? 'bg-orange-500 text-white border-orange-500'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                  }`}
                >
                  {ui.autoTierLabel(result ? result.autoRecommendedMonths : 6)}
                </button>
                {COVERAGE_TIERS.map(tier => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setTargetTierMode(tier)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      targetTierMode === tier
                        ? 'bg-orange-500 text-white border-orange-500'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                    }`}
                  >
                    {ui.tierOptionLabel(tier)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Monthly Essential Expenses */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-orange-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.expensesTitle}
                  </h2>
                </div>
                {result && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                      result.debtBurdenLevel === 'high'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                        : result.debtBurdenLevel === 'moderate'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    }`}
                  >
                    {ui.debtBurdenLabel}: {ui.debtBurdenBadges[result.debtBurdenLevel]}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.expensesHint}
              </p>
            </div>

            <div className="space-y-3">
              {EXPENSE_CATEGORIES.map(key => (
                <div key={key} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-6 flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${EXPENSE_STYLES[key].dot}`}
                    />
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                      {ui.expenseLabels[key]}
                    </label>
                  </div>
                  <div className="col-span-6">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="500"
                      min="0"
                      value={expenses[key]}
                      onChange={e => updateExpense(key, e.target.value)}
                      className="input-field font-mono text-right"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Total Essential Expense Banner */}
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.totalExpenseLabel}
                </div>
                {result && (result.expenseToIncomeRatioPct !== null || result.housingRatioPct !== null) && (
                  <div className="flex flex-wrap gap-2 mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                    {result.expenseToIncomeRatioPct !== null && (
                      <span>{ui.expenseRatioLabel(result.expenseToIncomeRatioPct)}</span>
                    )}
                    {result.housingRatioPct !== null && (
                      <span>· {ui.housingRatioLabel(result.housingRatioPct)}</span>
                    )}
                  </div>
                )}
              </div>
              <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                {result ? formatMoney(result.totalMonthlyExpense) : '--'}{' '}
                <span className="text-xs font-normal text-gray-500">
                  {ui.currencyUnit} {ui.perMonthUnit}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Validation Error Banner */}
        {errorMessage && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Recommended Target */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiTargetTitle}</span>
                  <ShieldCheck className="w-4 h-4 text-orange-500" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(result.recommendedTarget)}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiTargetSub(result.effectiveTargetMonths, result.autoRecommendedMonths)}
                </div>
              </div>

              {/* Current Coverage Months */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiCoverageTitle}</span>
                  <PiggyBank className="w-4 h-4 text-blue-500" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.currentCoverageMonths === null
                    ? ui.kpiCoverageNone
                    : ui.monthsUnit(result.currentCoverageMonths)}
                </div>
                <div className="mt-2 w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      result.isGoalReached ? 'bg-emerald-500' : 'bg-orange-500'
                    }`}
                    style={{ width: `${Math.min(100, result.completionPct)}%` }}
                  />
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiCoverageSub(result.completionPct)}
                </div>
              </div>

              {/* Gap or Surplus */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{result.fundingGap > 0 ? ui.kpiGapTitle : ui.kpiSurplusTitle}</span>
                  {result.fundingGap > 0 ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                </div>
                <div
                  className={`mt-2 text-2xl font-bold font-mono ${
                    result.fundingGap > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatMoney(result.fundingGap > 0 ? result.fundingGap : result.surplus)}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {result.isZeroExpense
                    ? ui.kpiGapSubZero
                    : ui.kpiGapSubCurrent(formatMoney(result.existingSavings))}
                </div>
              </div>

              {/* Time to Reach Target */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiTimeTitle}</span>
                  <Clock className="w-4 h-4 text-violet-500" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.monthsToReachTarget === null
                    ? ui.kpiTimeUnreachable
                    : result.monthsToReachTarget === 0
                      ? ui.kpiTimeReached
                      : ui.durationFormat(result.monthsToReachTarget)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {result.isGoalReached || result.isZeroExpense
                    ? ui.kpiTimeSubReached
                    : result.monthsToReachTarget === null
                      ? ui.kpiTimeSubUnreachable
                      : ui.kpiTimeSubPlan12(formatCompactMoney(result.suggestedMonthlyFor12Months))}
                </div>
              </div>
            </div>

            {/* Conclusion & Action Advice */}
            {(() => {
              const msg = ui.conclusionMessages[result.conclusionCode](
                result,
                ui.durationFormat
              )
              const isPositive = result.conclusionCode === 'already_reached'
              const isWarn =
                result.conclusionCode === 'zero_contribution' ||
                result.conclusionCode === 'unreachable_horizon' ||
                result.conclusionCode === 'zero_expense'

              return (
                <div
                  className={`rounded-xl border p-5 space-y-2.5 ${
                    isPositive
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                      : isWarn
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
                        : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isPositive ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : isWarn ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.conclusionTitle}: {msg.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-gray-700 dark:text-gray-300">
                    {msg.body}
                  </p>
                  {result.isContributionExceedsSurplus && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                      {ui.surplusWarning(
                        formatMoney(result.monthlyContribution),
                        formatMoney(Math.max(0, result.monthlySurplusCapacity))
                      )}
                    </p>
                  )}
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.reviewReminder}
                  </p>
                </div>
              )
            })()}

            {/* Charts Row: Growth Projection Curve + Expense Structure Donut */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Line Chart */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.chartTitle}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.chartSubtitle(
                        result.projectionSeries[result.projectionSeries.length - 1]?.month ?? 0
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-red-500 inline-block" />
                      {ui.legendTargetLine}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-orange-500 inline-block" />
                      {ui.legendBalanceCurve}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-blue-500 inline-block" />
                      {ui.legendPrincipalCurve}
                    </span>
                  </div>
                </div>

                {chartGeometry && (
                  <svg
                    viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                    className="w-full h-56 overflow-visible"
                  >
                    {chartGeometry.yTicks.map((tick, idx) => (
                      <g key={idx}>
                        <line
                          x1={chartGeometry.padL}
                          y1={tick.y}
                          x2={chartGeometry.width - chartGeometry.padR}
                          y2={tick.y}
                          stroke="currentColor"
                          className="text-gray-100 dark:text-gray-800"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={chartGeometry.padL - 8}
                          y={tick.y + 3}
                          textAnchor="end"
                          className="fill-gray-400 text-[10px] font-mono"
                        >
                          {tick.val >= 10000
                            ? `${(tick.val / 10000).toFixed(1)}w`
                            : formatCompactMoney(tick.val)}
                        </text>
                      </g>
                    ))}

                    {chartGeometry.xTicks.map((tick, idx) => (
                      <text
                        key={idx}
                        x={tick.x}
                        y={chartGeometry.height - 8}
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono"
                      >
                        {ui.monthTick(tick.month)}
                      </text>
                    ))}

                    {/* Target Horizontal Line */}
                    {result.recommendedTarget > 0 && (
                      <line
                        x1={chartGeometry.padL}
                        y1={chartGeometry.targetY}
                        x2={chartGeometry.width - chartGeometry.padR}
                        y2={chartGeometry.targetY}
                        stroke="#ef4444"
                        strokeWidth="1.5"
                        strokeDasharray="5 4"
                      />
                    )}

                    {/* Principal Curve */}
                    <polyline
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="1.75"
                      strokeDasharray="4 3"
                      points={chartGeometry.principalPoints}
                    />

                    {/* Projected Balance Curve */}
                    <polyline
                      fill="none"
                      stroke="#f97316"
                      strokeWidth="2.5"
                      points={chartGeometry.balancePoints}
                    />
                  </svg>
                )}
              </div>

              {/* Expense Donut Chart */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex items-center gap-2 mb-3">
                  <PieChart className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.donutTitle}
                  </h3>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
                  <div className="relative w-36 h-36 flex-shrink-0">
                    <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                      <circle
                        cx="70"
                        cy="70"
                        r="52"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="16"
                        className="text-gray-100 dark:text-gray-800"
                      />
                      {donutSegments.map(seg => (
                        <circle
                          key={seg.key}
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          stroke={seg.stroke}
                          strokeWidth="16"
                          strokeDasharray={seg.dashArray}
                          strokeDashoffset={seg.dashOffset}
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] text-gray-500 dark:text-gray-400">
                        {ui.donutCenter}
                      </span>
                      <span className="text-xs font-bold font-mono text-gray-900 dark:text-gray-100">
                        {formatCompactMoney(result.totalMonthlyExpense)}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    {result.expenses.map(item => (
                      <div key={item.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 text-gray-700 dark:text-gray-300 truncate">
                            <span
                              className={`w-2 h-2 rounded-full flex-shrink-0 ${EXPENSE_STYLES[item.key].dot}`}
                            />
                            {ui.expenseLabels[item.key]}
                          </span>
                          <span className="font-mono text-gray-600 dark:text-gray-400 ml-2">
                            {item.sharePct}%
                          </span>
                        </div>
                        <div className="w-full h-1 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${EXPENSE_STYLES[item.key].bar}`}
                            style={{ width: `${item.sharePct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 3 / 6 / 9 / 12 Month Tier Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.tierComparisonTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.tierComparisonHint}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 font-medium">{ui.colTier}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colTargetAmount}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colGapOrSurplus}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colTimeToReach}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.tierComparisons.map(row => (
                      <tr
                        key={row.months}
                        onClick={() => setTargetTierMode(row.months as CoverageTierMonths)}
                        className={`cursor-pointer transition-colors ${
                          row.isSelected
                            ? 'bg-orange-50/70 dark:bg-orange-950/30'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{ui.monthsUnit(row.months)}</span>
                            {row.isRecommended && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300">
                                {ui.badgeRecommended}
                              </span>
                            )}
                            {row.isSelected && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                                {ui.badgeCurrent}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.targetAmount)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono ${
                            row.gap > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {row.gap > 0
                            ? `-${formatMoney(row.gap)}`
                            : `+${formatMoney(row.surplus)}`}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {row.monthsToReach === null
                            ? ui.kpiTimeUnreachable
                            : row.monthsToReach === 0
                              ? ui.kpiTimeReached
                              : ui.durationFormat(row.monthsToReach)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] rounded-full font-medium ${
                              result.isZeroExpense
                                ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                                : row.isCovered
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                            }`}
                          >
                            {row.isCovered ? ui.statusCovered : ui.statusGap}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Layered Storage Strategy */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.layeredTitle}
                  </h3>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.layeredSubtitle(
                    result.blendedRefYieldPct,
                    formatMoney(result.estimatedAnnualInterestAtTarget)
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {result.storageLayers.map(layer => {
                  const meta = ui.layerCards[layer.key]
                  const style = LAYER_STYLES[layer.key]
                  return (
                    <div
                      key={layer.key}
                      className={`rounded-xl border p-4 space-y-3 bg-gray-50/50 dark:bg-gray-800/30 ${style.border}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                          {meta.title}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${style.badge}`}>
                          {meta.liquidity}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-baseline justify-between">
                          <span className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.layerTargetLabel} ({layer.sharePct}%)
                          </span>
                          <span className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                            {formatMoney(layer.targetAmount)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{ width: `${layer.sharePct}%` }}
                          />
                        </div>
                      </div>

                      <div className="text-[11px] text-gray-500 dark:text-gray-400 space-y-1 pt-1 border-t border-gray-200/70 dark:border-gray-700/60">
                        <div className="flex justify-between">
                          <span>{ui.layerCurrentLabel}</span>
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            {formatMoney(layer.currentAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>{ui.layerRefYieldLabel}</span>
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            ~{layer.refYieldPct}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>{ui.layerEstInterestLabel}</span>
                          <span className="font-mono text-gray-700 dark:text-gray-300">
                            {formatMoney(layer.estimatedAnnualInterest)}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                        {meta.desc}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.disclaimer}
            </p>
          </>
        )}
      </div>
    </ToolPage>
  )
}
