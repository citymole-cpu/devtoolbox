import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_STAGE_ORDER,
  CHILD_RAISING_SCENARIO_PRESETS,
  CITY_TIER_ORDER,
  EXPENSE_ITEM_ORDER,
  PARENTING_STYLE_ORDER,
  getPresetAnnualExpenses,
  parseAndCalculateChildRaisingCost,
  toRawExpenses,
  type AgeStageKey,
  type AnnualExpensesRawMap,
  type ChildRaisingErrorCode,
  type ChildRaisingResult,
  type ChildRaisingScenarioPreset,
  type CityTierKey,
  type ExpenseItemKey,
  type ParentingStyleKey,
} from '../../lib/childRaisingCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Baby,
  Building2,
  Calculator,
  CheckCircle2,
  GraduationCap,
  Info,
  LineChart,
  PieChart,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react'

const DEFAULT_PRESET = CHILD_RAISING_SCENARIO_PRESETS[0]
const QUICK_CHILD_COUNTS = [1, 2, 3]
const QUICK_AGES = [0, 3, 6, 10, 14]
const QUICK_MARGINAL_RATIOS = [65, 75, 85, 100]

const STAGE_STYLES: Record<
  AgeStageKey,
  { stroke: string; dot: string; bar: string; badge: string }
> = {
  stage_0_3: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
  },
  stage_3_6: {
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400',
  },
  stage_6_12: {
    stroke: '#3b82f6',
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
  },
  stage_12_15: {
    stroke: '#6366f1',
    dot: 'bg-indigo-500',
    bar: 'bg-indigo-500',
    badge: 'text-indigo-600 dark:text-indigo-400',
  },
  stage_15_18: {
    stroke: '#ec4899',
    dot: 'bg-pink-500',
    bar: 'bg-pink-500',
    badge: 'text-pink-600 dark:text-pink-400',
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
  presetLabels: Record<ChildRaisingScenarioPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  basicInputTitle: string
  childCountLabel: string
  childCountUnit: string
  childAgeLabel: string
  childAgeHint: string
  childAgeUnit: string
  cityTierLabel: string
  cityTiers: Record<CityTierKey, { title: string; desc: string }>
  parentingStyleLabel: string
  parentingStyles: Record<ParentingStyleKey, { title: string; desc: string }>
  inflationLabel: string
  inflationHint: string
  marginalRatioLabel: string
  marginalRatioHint: string
  expensesTitle: string
  expensesCustomBadge: string
  expensesRestoreBtn: string
  expensesSubtitle: string
  expenseItems: Record<ExpenseItemKey, { label: string; stageHint: string }>
  perYearUnit: string
  perMonthUnit: string
  currencyUnit: string
  kpiTotalTitle: (childAge: number) => string
  kpiTotalSub: (present: string, inflationExtra: string, pct: number) => string
  kpiMonthlyTitle: string
  kpiMonthlySub: (presentMonthly: string, months: number) => string
  kpiPeakTitle: string
  kpiPeakSub: (sharePct: number, annualPeakName: string, annualPeakCost: string) => string
  kpiEduTitle: string
  kpiEduSub: (eduAmount: string) => string
  remainingNote: (childAge: number, remYears: number, fullTotal: string, elapsedRef: string) => string
  conclusionTitle: string
  peakConclusion: (
    totalPeakStage: string,
    totalPeakCost: string,
    totalPeakPct: number,
    annualPeakStage: string,
    annualPeakCost: string
  ) => string
  eduConclusionHigh: (pct: number) => string
  eduConclusionModerate: (pct: number) => string
  eduConclusionLow: (pct: number) => string
  eduPlannerTip: string
  eduPlannerLinkText: string
  marginalTip: (count: number, savings: string, ratioPct: number) => string
  disclaimer: string
  donutTitle: string
  donutCenterLabel: string
  curveTitle: string
  curveSubtitle: (startAge: number) => string
  legendPresent: string
  legendInflated: string
  yAxisWanLabel: string
  ageTick: (age: number) => string
  stageLabels: Record<AgeStageKey, string>
  stageTableTitle: string
  colStage: string
  colRemainingYears: string
  colAnnualCost: string
  colPresentCost: string
  colInflatedCost: string
  colShare: string
  elapsedBadge: string
  partialBadge: (rem: number, total: number) => string
  yearsUnit: (y: number) => string
  marginalTitle: string
  marginalSubtitle: (ratioPct: number) => string
  colChildren: string
  colFactor: string
  colTotalInflated: string
  colMonthlyAvg: string
  colMarginalAdded: string
  colSavingsVsNaive: string
  childrenCountLabel: (n: number) => string
  cityComparisonTitle: string
  cityComparisonSubtitle: (styleLabel: string) => string
  colCityTier: string
  colCityPresent: string
  colCityInflated: string
  colCityMonthly: string
  colCityDiff: string
  currentTag: string
  scheduleTitle: string
  showScheduleBtn: string
  hideScheduleBtn: string
  colYearIdx: string
  colAge: string
  colAnnualPresent: string
  colAnnualInflated: string
  colCumPresent: string
  colCumInflated: string
  emptyHint: string
  errors: Record<ChildRaisingErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Scenario Presets',
      presetLabels: {
        tier1_single_0: { title: 'Tier-1 · 1 Child (0–18)', subtitle: 'Moderate style · 3% infl.' },
        tier2_two_kids: { title: 'Tier-2/3 · 2 Children', subtitle: 'Marginal savings · 0–18' },
        new_tier1_age10: { title: 'New Tier-1 · Age 10', subtitle: '8 yrs remaining (10–18)' },
        tier1_affluent: { title: 'Tier-1 · Affluent', subtitle: 'Enrichment & private path' },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Summary',
      basicInputTitle: 'Family & Consumption Parameters',
      childCountLabel: 'Number of Children',
      childCountUnit: 'child(ren)',
      childAgeLabel: 'Current Child Age',
      childAgeHint: '0–17 yrs (calculates remaining years to 18)',
      childAgeUnit: 'yrs',
      cityTierLabel: 'City Consumption Tier',
      cityTiers: {
        tier1: { title: 'Tier-1 City', desc: 'Beijing / Shanghai / GZ / SZ' },
        new_tier1: { title: 'New Tier-1', desc: 'Hangzhou / Chengdu / Nanjing' },
        tier2_3: { title: 'Tier-2 / Tier-3', desc: 'Regional & prefecture cities' },
        county: { title: 'County / Town', desc: 'Lower living & tuition costs' },
      },
      parentingStyleLabel: 'Parenting Style',
      parentingStyles: {
        basic: { title: 'Basic', desc: 'Public schools, essential care' },
        moderate: { title: 'Moderate', desc: 'Balanced care & hobbies' },
        affluent: { title: 'Affluent', desc: 'Private/bilingual & enrichment' },
      },
      inflationLabel: 'Annual Inflation Rate (%)',
      inflationHint: 'Compounded annually from current age to 18',
      marginalRatioLabel: 'Additional Child Cost Ratio (%)',
      marginalRatioHint: '2nd/3rd child cost vs 1st child (shared gear/clothes)',
      expensesTitle: 'Annual Stage Expenses (1st Child, Today’s Price)',
      expensesCustomBadge: 'Custom Override',
      expensesRestoreBtn: 'Restore Tier Preset',
      expensesSubtitle: 'Editing any field overrides the tier preset in real time',
      expenseItems: {
        milkDiaper: { label: 'Formula & Diapers', stageHint: 'Ages 0–3 · feeding & daily care' },
        earlyCare: { label: 'Daycare & Early Ed', stageHint: 'Ages 0–3 · nursery & classes' },
        kindergarten: { label: 'Kindergarten', stageHint: 'Ages 3–6 · tuition & activities' },
        primary: { label: 'Primary School', stageHint: 'Ages 6–12 · living & hobbies' },
        middleSchool: { label: 'Middle School', stageHint: 'Ages 12–15 · living & tutoring' },
        highSchool: { label: 'High School', stageHint: 'Ages 15–18 · study & prep' },
      },
      perYearUnit: '/ yr',
      perMonthUnit: '/ mo',
      currencyUnit: '',
      kpiTotalTitle: age =>
        age === 0 ? '0–18 Total Cost (Inflated)' : `Age ${age}–18 Remaining (Inflated)`,
      kpiTotalSub: (present, extra, pct) =>
        `Today's price ${present} + Inflation ${extra} (+${pct}%)`,
      kpiMonthlyTitle: 'Monthly Average (Inflated)',
      kpiMonthlySub: (pm, months) => `Today's price ${pm}/mo · ${months} months`,
      kpiPeakTitle: 'Peak Spending Stage',
      kpiPeakSub: (pct, annName, annCost) =>
        `${pct}% share · Highest/yr: ${annName} (${annCost}/yr)`,
      kpiEduTitle: 'Est. Education Share',
      kpiEduSub: amt => `Education & early care total: ${amt}`,
      remainingNote: (age, rem, full, elapsed) =>
        `Child is ${age} yrs old (${rem} yrs remaining until 18). Full 0–18 cost at current settings is ${full}; estimated spent prior to age ${age} is ~${elapsed} (today's price).`,
      conclusionTitle: 'Key Insights & Planning Advice',
      peakConclusion: (totName, totCost, totPct, annName, annCost) =>
        `Peak Stage Alert: "${totName}" accounts for the largest cumulative share (${totCost}, ${totPct}%), while "${annName}" has the highest annual spending intensity (${annCost}/yr). Plan cash flow ahead of transition years.`,
      eduConclusionHigh: pct =>
        `High Education Share Warning (${pct}%): Education and enrichment exceed 55% of total child-raising costs. Avoid over-scheduling costly classes and safeguard family liquidity.`,
      eduConclusionModerate: pct =>
        `Moderate Education Share (${pct}%): Education spending is balanced (40%–55%). Maintain flexibility as school stages advance.`,
      eduConclusionLow: pct =>
        `Controlled Education Share (${pct}%): Basic living and care dominate, keeping discretionary education pressure low.`,
      eduPlannerTip:
        'Start an education fund early to harness compounding and smooth peak-year cash flow pressure.',
      eduPlannerLinkText: 'Open Education Fund Planner',
      marginalTip: (count, savings, ratioPct) =>
        `Multi-Child Marginal Effect (${count} children at ${ratioPct}% ratio): Shared items save ~${savings} compared to multiplying single-child cost linearly.`,
      disclaimer:
        'Note: Estimates are for planning reference only. Actual costs vary significantly by city, school choice, and household lifestyle.',
      donutTitle: 'Cost Share by Age Stage',
      donutCenterLabel: 'Total Cost',
      curveTitle: 'Cumulative Cost Curve: Today’s Price vs. Inflated',
      curveSubtitle: age => `Cumulative household spend from age ${age} to 18`,
      legendPresent: 'Today’s Price Cumulative',
      legendInflated: 'Inflation-Adjusted Cumulative',
      yAxisWanLabel: 'Amount (10k)',
      ageTick: a => `Age ${a}`,
      stageLabels: {
        stage_0_3: '0–3 Infancy',
        stage_3_6: '3–6 Kindergarten',
        stage_6_12: '6–12 Primary',
        stage_12_15: '12–15 Middle',
        stage_15_18: '15–18 High School',
      },
      stageTableTitle: 'Stage-by-Stage Cost Breakdown',
      colStage: 'Age Stage',
      colRemainingYears: 'Remaining',
      colAnnualCost: 'Annual (Today)',
      colPresentCost: 'Today’s Subtotal',
      colInflatedCost: 'Inflated Subtotal',
      colShare: 'Share',
      elapsedBadge: 'Passed',
      partialBadge: (rem, tot) => `${rem}/${tot} yrs left`,
      yearsUnit: y => `${y} yr(s)`,
      marginalTitle: 'Multi-Child Marginal Cost Comparison',
      marginalSubtitle: ratio => `Additional child factor: ${ratio}% (saves ${100 - ratio}%)`,
      colChildren: 'Children',
      colFactor: 'Cost Multiplier',
      colTotalInflated: 'Total (Inflated)',
      colMonthlyAvg: 'Monthly Avg',
      colMarginalAdded: 'Marginal Added',
      colSavingsVsNaive: 'Shared Savings',
      childrenCountLabel: n => (n === 1 ? '1 Child' : `${n} Children`),
      cityComparisonTitle: 'City Tier Consumption Comparison',
      cityComparisonSubtitle: style => `Reference presets under ${style} style`,
      colCityTier: 'City Tier',
      colCityPresent: 'Today’s Total',
      colCityInflated: 'Inflated Total',
      colCityMonthly: 'Monthly Avg',
      colCityDiff: 'Diff vs Current',
      currentTag: 'Current',
      scheduleTitle: 'Year-by-Year Cash Flow Schedule',
      showScheduleBtn: 'Expand Schedule',
      hideScheduleBtn: 'Collapse',
      colYearIdx: 'Year',
      colAge: 'Child Age',
      colAnnualPresent: 'Annual (Today)',
      colAnnualInflated: 'Annual (Inflated)',
      colCumPresent: 'Cum. (Today)',
      colCumInflated: 'Cum. (Inflated)',
      emptyHint: 'Enter valid child-raising parameters above to view the breakdown.',
      errors: {
        empty_child_count: 'Please enter the number of children.',
        invalid_child_count: 'Number of children must be a valid integer.',
        child_count_out_of_range: 'Number of children must be between 1 and 6.',
        empty_child_age: 'Please enter the child’s current age.',
        invalid_child_age: 'Child age must be a valid integer.',
        child_age_out_of_range: 'Child age must be between 0 and 17.',
        empty_inflation: 'Please enter an annual inflation rate.',
        invalid_inflation: 'Inflation rate must be a valid number.',
        inflation_out_of_range: 'Inflation rate must be between 0% and 20%.',
        empty_marginal_ratio: 'Please enter the additional child cost ratio.',
        invalid_marginal_ratio: 'Additional child cost ratio must be a valid number.',
        marginal_ratio_out_of_range: 'Additional child cost ratio must be between 40% and 100%.',
        empty_expense: 'Annual expense cannot be empty (0 is allowed).',
        invalid_expense: 'Annual expense must be a valid number.',
        negative_expense: 'Annual expense cannot be negative.',
        expense_too_large: 'Annual expense exceeds 10,000,000 limit.',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'シナリオプリセット',
      presetLabels: {
        tier1_single_0: { title: '一線都市・1人 (0–18歳)', subtitle: '標準プラン・インフレ3%' },
        tier2_two_kids: { title: '二三線・2人世帯', subtitle: '第2子限界コスト比較' },
        new_tier1_age10: { title: '新一線・現在10歳', subtitle: '残り8年 (10–18歳)' },
        tier1_affluent: { title: '一線都市・ゆとり型', subtitle: '幼児教育・私立重視' },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: '結果をコピー',
      basicInputTitle: '家族構成・消費レベル設定',
      childCountLabel: 'お子様の人数',
      childCountUnit: '人',
      childAgeLabel: '現在の年齢',
      childAgeHint: '0–17 歳の整数（18歳までの残存年数を算出）',
      childAgeUnit: '歳',
      cityTierLabel: '都市の消費水準',
      cityTiers: {
        tier1: { title: '一線都市', desc: '北京・上海・広州・深圳等' },
        new_tier1: { title: '新一線都市', desc: '杭州・成都・南京等' },
        tier2_3: { title: '二・三線都市', desc: '地方主要都市' },
        county: { title: '県城・地方町', desc: '生活・教育費が比較的低め' },
      },
      parentingStyleLabel: '養育スタイル',
      parentingStyles: {
        basic: { title: '標準節約型', desc: '公立中心・基本生活重視' },
        moderate: { title: 'バランス型', desc: '標準的な養育と習い事' },
        affluent: { title: '充実ゆとり型', desc: '私立・早期教育・複数習い事' },
      },
      inflationLabel: '年間インフレ率 (%)',
      inflationHint: '現在年齢から18歳まで毎年複利で反映',
      marginalRatioLabel: '第2子以降のコスト比率 (%)',
      marginalRatioHint: '衣類・用品共用による第1子比の限界費用割合',
      expensesTitle: '段階別年間支出（第1子・現在価値）',
      expensesCustomBadge: 'カスタム上書き中',
      expensesRestoreBtn: '標準値に戻す',
      expensesSubtitle: '各項目を編集すると即座にプリセットを上書き計算します',
      expenseItems: {
        milkDiaper: { label: '粉ミルク・おむつ等', stageHint: '0–3歳・授乳/日用品' },
        earlyCare: { label: '保育・早期教育', stageHint: '0–3歳・託児/幼児教室' },
        kindergarten: { label: '幼稚園段階', stageHint: '3–6歳・保育料/生活費' },
        primary: { label: '小学校段階', stageHint: '6–12歳・生活/習い事' },
        middleSchool: { label: '中学校段階', stageHint: '12–15歳・生活/塾費用' },
        highSchool: { label: '高校段階', stageHint: '15–18歳・学費/進学対策' },
      },
      perYearUnit: '/ 年',
      perMonthUnit: '/ 月',
      currencyUnit: '元',
      kpiTotalTitle: age =>
        age === 0 ? '0–18歳 総養育費（インフレ後）' : `${age}–18歳 残存養育費（インフレ後）`,
      kpiTotalSub: (present, extra, pct) =>
        `現在価値 ${present} + インフレ増 ${extra} (+${pct}%)`,
      kpiMonthlyTitle: '月平均支出（インフレ後）',
      kpiMonthlySub: (pm, months) => `現在価値 ${pm}/月 · 計 ${months} ヶ月`,
      kpiPeakTitle: '支出ピーク段階',
      kpiPeakSub: (pct, annName, annCost) =>
        `構成比 ${pct}% · 年額最高: ${annName} (${annCost}/年)`,
      kpiEduTitle: '教育関連費の目安割合',
      kpiEduSub: amt => `教育・保育関連合計: ${amt}`,
      remainingNote: (age, rem, full, elapsed) =>
        `現在 ${age} 歳（18歳まで残り ${rem} 年）。0–18歳全期間の参考総額は ${full}、${age}歳までの経過目安は約 ${elapsed}（現在価値）です。`,
      conclusionTitle: '分析サマリーとプランニング提案',
      peakConclusion: (totName, totCost, totPct, annName, annCost) =>
        `支出ピーク注意：累計額が最大の段階は「${totName}」（${totCost}、${totPct}%）、年額負担が最も重い段階は「${annName}」（${annCost}/年）です。進学前の資金準備が重要です。`,
      eduConclusionHigh: pct =>
        `教育費比率高め（${pct}%）：教育・習い事関連が総費用の55%を超えています。過度な課外投資を抑え、家計の流動性を確保しましょう。`,
      eduConclusionModerate: pct =>
        `教育費比率は標準的（${pct}%）：生活費と教育費のバランス（40%–55%）が保たれています。`,
      eduConclusionLow: pct =>
        `教育費比率は抑制的（${pct}%）：基礎養育費が中心で、家計への教育費負担は比較的軽めです。`,
      eduPlannerTip:
        '早期から教育資金を積み立てることで、複利効果により進学ピーク期の負担を平準化できます。',
      eduPlannerLinkText: '教育資金積立プランナーを開く',
      marginalTip: (count, savings, ratioPct) =>
        `多子世帯の限界コスト効果（${count}人・第2子以降 ${ratioPct}%）：用品共用等により単純人数倍に比べ約 ${savings} 節約できます。`,
      disclaimer:
        '※表示金額は参考試算です。実際の養育費は地域・学校選択・ライフスタイルにより大きく異なります。',
      donutTitle: '年齢段階別の支出構成比',
      donutCenterLabel: '総費用',
      curveTitle: '累計養育費推移：現在価値 vs インフレ反映後',
      curveSubtitle: age => `${age}歳から18歳までの累計支出カーブ`,
      legendPresent: '現在価値（インフレなし）',
      legendInflated: 'インフレ反映後',
      yAxisWanLabel: '金額 (万元)',
      ageTick: a => `${a}歳`,
      stageLabels: {
        stage_0_3: '0–3歳 乳幼児',
        stage_3_6: '3–6歳 幼稚園',
        stage_6_12: '6–12歳 小学校',
        stage_12_15: '12–15歳 中学校',
        stage_15_18: '15–18歳 高校',
      },
      stageTableTitle: '年齢段階別の費用内訳',
      colStage: '年齢段階',
      colRemainingYears: '残存年数',
      colAnnualCost: '年額(現在)',
      colPresentCost: '現在価値小計',
      colInflatedCost: 'インフレ後小計',
      colShare: '割合',
      elapsedBadge: '経過済',
      partialBadge: (rem, tot) => `残 ${rem}/${tot} 年`,
      yearsUnit: y => `${y} 年`,
      marginalTitle: '多子世帯の限界コスト比較',
      marginalSubtitle: ratio => `第2子以降コスト係数 ${ratio}%（${100 - ratio}% 節減）`,
      colChildren: '人数',
      colFactor: '実質倍率',
      colTotalInflated: '総額(インフレ後)',
      colMonthlyAvg: '月平均',
      colMarginalAdded: '1人追加増分',
      colSavingsVsNaive: '共用節減額',
      childrenCountLabel: n => `${n}人`,
      cityComparisonTitle: '都市レベル別の養育費比較',
      cityComparisonSubtitle: style => `「${style}」スタイルの標準比較`,
      colCityTier: '都市ランク',
      colCityPresent: '現在価値総額',
      colCityInflated: 'インフレ後総額',
      colCityMonthly: '月平均',
      colCityDiff: '現在設定との差',
      currentTag: '選択中',
      scheduleTitle: '年次別キャッシュフロー明細',
      showScheduleBtn: '年次明細を表示',
      hideScheduleBtn: '折りたたむ',
      colYearIdx: '年目',
      colAge: '年齢',
      colAnnualPresent: '年額(現在)',
      colAnnualInflated: '年額(インフレ後)',
      colCumPresent: '累計(現在)',
      colCumInflated: '累計(インフレ後)',
      emptyHint: '有効な養育パラメータを入力すると試算結果が表示されます。',
      errors: {
        empty_child_count: 'お子様の人数を入力してください。',
        invalid_child_count: '人数は整数で入力してください。',
        child_count_out_of_range: '人数は 1〜6 人の範囲で入力してください。',
        empty_child_age: '現在の年齢を入力してください。',
        invalid_child_age: '年齢は整数で入力してください。',
        child_age_out_of_range: '年齢は 0〜17 歳の範囲で入力してください。',
        empty_inflation: 'インフレ率を入力してください。',
        invalid_inflation: 'インフレ率は有効な数値で入力してください。',
        inflation_out_of_range: 'インフレ率は 0%〜20% の範囲で入力してください。',
        empty_marginal_ratio: '第2子以降のコスト比率を入力してください。',
        invalid_marginal_ratio: '第2子以降のコスト比率は数値で入力してください。',
        marginal_ratio_out_of_range: '第2子以降のコスト比率は 40%〜100% で入力してください。',
        empty_expense: '年間支出を入力してください（0 も可）。',
        invalid_expense: '年間支出は有効な数値で入力してください。',
        negative_expense: '年間支出はマイナスにできません。',
        expense_too_large: '年間支出は 10,000,000 以下にしてください。',
      },
    }
  }

  return {
    presetsTitle: '场景预设',
    presetLabels: {
      tier1_single_0: { title: '一线城市 · 单孩 0–18 岁', subtitle: '中等抚养 · 3% 通胀' },
      tier2_two_kids: { title: '二三线 · 双孩家庭', subtitle: '含二孩边际成本对比' },
      new_tier1_age10: { title: '新一线 · 孩子已 10 岁', subtitle: '测算 10–18 岁剩余 8 年' },
      tier1_affluent: { title: '一线城市 · 宽裕型', subtitle: '早教素养与优质教育' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制报告',
    basicInputTitle: '家庭与消费档位参数',
    childCountLabel: '孩子数量',
    childCountUnit: '个',
    childAgeLabel: '孩子当前年龄',
    childAgeHint: '输入 0–17 岁整数（测算当前至 18 岁剩余成本）',
    childAgeUnit: '岁',
    cityTierLabel: '城市消费档位',
    cityTiers: {
      tier1: { title: '一线城市', desc: '北上广深等高消费城市' },
      new_tier1: { title: '新一线城市', desc: '杭蓉宁汉苏等省会强市' },
      tier2_3: { title: '二三线城市', desc: '地级市与区域中心' },
      county: { title: '县城 / 乡镇', desc: '生活与教育成本较低' },
    },
    parentingStyleLabel: '抚养方式',
    parentingStyles: {
      basic: { title: '普通型', desc: '公办普惠为主，重基础保障' },
      moderate: { title: '中等型', desc: '均衡养育，适度兴趣培养' },
      affluent: { title: '宽裕型', desc: '民办/双语与多门素养拓展' },
    },
    inflationLabel: '年均通胀率 (%)',
    inflationHint: '按年复利递增至 18 岁（设 0 可看现价）',
    marginalRatioLabel: '二孩/多孩边际成本系数 (%)',
    marginalRatioHint: '第 2 孩起相对首孩支出比例（衣物用品书籍共享折减）',
    expensesTitle: '各阶段年支出（首孩当前现价，元/年）',
    expensesCustomBadge: '已自定义覆盖',
    expensesRestoreBtn: '恢复档位预设',
    expensesSubtitle: '修改任意金额即实时覆盖当前城市/抚养方式预设',
    expenseItems: {
      milkDiaper: { label: '奶粉尿布', stageHint: '0–3 岁 · 喂养与日用洗护' },
      earlyCare: { label: '托育早教', stageHint: '0–3 岁 · 托班与早教启蒙' },
      kindergarten: { label: '幼儿园', stageHint: '3–6 岁 · 保教费与兴趣班' },
      primary: { label: '小学', stageHint: '6–12 岁 · 生活与素质培养' },
      middleSchool: { label: '初中', stageHint: '12–15 岁 · 生活与学科拓展' },
      highSchool: { label: '高中', stageHint: '15–18 岁 · 学习与升学备考' },
    },
    perYearUnit: '元/年',
    perMonthUnit: '元/月',
    currencyUnit: '元',
    kpiTotalTitle: age =>
      age === 0 ? '0–18 岁养育总成本（含通胀）' : `${age}–18 岁剩余成本（含通胀）`,
    kpiTotalSub: (present, extra, pct) =>
      `不含通胀现价 ${present} + 通胀影响 ${extra} (+${pct}%)`,
    kpiMonthlyTitle: '月均支出（含通胀）',
    kpiMonthlySub: (pm, months) => `现价月均 ${pm} 元 · 共 ${months} 个月`,
    kpiPeakTitle: '高峰支出阶段',
    kpiPeakSub: (pct, annName, annCost) =>
      `占总支出 ${pct}% · 年均最高：${annName} (${annCost} 元/年)`,
    kpiEduTitle: '教育类支出估算占比',
    kpiEduSub: amt => `托育/学业/培优估算合计：${amt} 元`,
    remainingNote: (age, rem, full, elapsed) =>
      `孩子当前 ${age} 岁（距 18 岁还剩 ${rem} 年）。按当前消费水平，0–18 岁全周期含通胀总成本约为 ${full} 元；${age} 岁前已过阶段参考支出约 ${elapsed} 元（现价）。`,
    conclusionTitle: '养育分析结论与规划建议',
    peakConclusion: (totName, totCost, totPct, annName, annCost) =>
      `高峰支出提醒：累计总支出最高的阶段为「${totName}」（${totCost} 元，占比 ${totPct}%），而年均支出强度最高的是「${annName}」（约 ${annCost} 元/年），建议提前留出大额教育与生活现金流。`,
    eduConclusionHigh: pct =>
      `教育支出占比过高提醒（${pct}%）：托育早教、择校及课外培优占总养育成本已超 55%，容易挤压家庭应急资金与家长养老储备，建议结合孩子兴趣适度取舍。`,
    eduConclusionModerate: pct =>
      `教育支出占比适中（${pct}%）：处于 40%–55% 均衡区间，随学龄推进可提前锁定刚性学费与兴趣预算边界。`,
    eduConclusionLow: pct =>
      `教育支出占比较稳健（${pct}%）：基础生活照护为主，家庭教育现金流压力相对可控。`,
    eduPlannerTip:
      '建议尽早启动专款教育金定投规划，利用时间复利平滑中学及大学阶段的高峰支出压力。',
    eduPlannerLinkText: '前往「教育金储备规划计算器」',
    marginalTip: (count, savings, ratioPct) =>
      `多孩边际成本提示（${count} 孩 · 边际系数 ${ratioPct}%）：因童车衣物、玩具绘本及经验复用，相比纯线性叠加（×${count}）预计可节省约 ${savings} 元。`,
    disclaimer:
      '提示：以上金额为基于公开养育消费区间的参考估算，各地物价、公办/民办择校及家庭消费习惯差异较大，请以实际预算为准。',
    donutTitle: '各年龄段成本占比环形图',
    donutCenterLabel: '养育总成本',
    curveTitle: '按年龄累计成本对比（现价 vs 通胀后）',
    curveSubtitle: age => `从 ${age} 岁到 18 岁逐年累计支出走势`,
    legendPresent: '不含通胀（现价累计）',
    legendInflated: '考虑通胀后累计',
    yAxisWanLabel: '金额（万元）',
    ageTick: a => `${a}岁`,
    stageLabels: {
      stage_0_3: '0–3 岁 婴幼儿',
      stage_3_6: '3–6 岁 幼儿园',
      stage_6_12: '6–12 岁 小学',
      stage_12_15: '12–15 岁 初中',
      stage_15_18: '15–18 岁 高中',
    },
    stageTableTitle: '分阶段养育成本明细表',
    colStage: '年龄段',
    colRemainingYears: '计入年数',
    colAnnualCost: '家庭年支出(现价)',
    colPresentCost: '现价小计',
    colInflatedCost: '通胀后小计',
    colShare: '占比',
    elapsedBadge: '已过阶段',
    partialBadge: (rem, tot) => `余 ${rem}/${tot} 年`,
    yearsUnit: y => `${y} 年`,
    marginalTitle: '二孩 / 多孩边际成本对比',
    marginalSubtitle: ratio => `第 2 孩起按首孩 ${ratio}% 测算（含 ${100 - ratio}% 共享折减）`,
    colChildren: '孩数',
    colFactor: '等效倍数',
    colTotalInflated: '总成本(含通胀)',
    colMonthlyAvg: '月均支出',
    colMarginalAdded: '新增边际成本',
    colSavingsVsNaive: '较线性叠加节省',
    childrenCountLabel: n => `${n} 孩`,
    cityComparisonTitle: '不同城市消费档位对比',
    cityComparisonSubtitle: style => `基于「${style}」抚养方式的同口径参考对比`,
    colCityTier: '城市档位',
    colCityPresent: '现价总成本',
    colCityInflated: '通胀后总成本',
    colCityMonthly: '月均支出',
    colCityDiff: '与当前差额',
    currentTag: '当前',
    scheduleTitle: '逐年支出与累计明细表',
    showScheduleBtn: '展开逐年明细',
    hideScheduleBtn: '收起明细',
    colYearIdx: '第几年',
    colAge: '孩子年龄',
    colAnnualPresent: '当年现价',
    colAnnualInflated: '当年通胀后',
    colCumPresent: '累计现价',
    colCumInflated: '累计通胀后',
    emptyHint: '请在左侧输入有效的养育参数以查看测算结果。',
    errors: {
      empty_child_count: '请输入孩子数量。',
      invalid_child_count: '孩子数量必须为有效整数。',
      child_count_out_of_range: '孩子数量需在 1–6 之间。',
      empty_child_age: '请输入孩子当前年龄。',
      invalid_child_age: '孩子年龄必须为有效整数。',
      child_age_out_of_range: '孩子年龄需在 0–17 岁之间。',
      empty_inflation: '请输入年均通胀率。',
      invalid_inflation: '年均通胀率必须为有效数字。',
      inflation_out_of_range: '年均通胀率需在 0%–20% 之间。',
      empty_marginal_ratio: '请输入二孩/多孩边际成本系数。',
      invalid_marginal_ratio: '边际成本系数必须为有效数字。',
      marginal_ratio_out_of_range: '边际成本系数需在 40%–100% 之间。',
      empty_expense: '各阶段年支出不能为空（可填 0）。',
      invalid_expense: '年支出必须为有效数字。',
      negative_expense: '年支出不能为负数。',
      expense_too_large: '单项年支出不能超过 10,000,000 元。',
    },
  }
}

function StageDonutChart({
  result,
  ui,
}: {
  result: ChildRaisingResult
  ui: UiCopy
}) {
  const activeStages = result.stages.filter(s => s.inflatedCost > 0)
  const total = activeStages.reduce((sum, s) => sum + s.inflatedCost, 0)
  const radius = 58
  const circumference = 2 * Math.PI * radius

  let offsetAcc = 0
  const segments = activeStages.map(stage => {
    const ratio = total > 0 ? stage.inflatedCost / total : 0
    const length = ratio * circumference
    const seg = {
      stage,
      dasharray: `${length} ${Math.max(0, circumference - length)}`,
      dashoffset: -offsetAcc,
    }
    offsetAcc += length
    return seg
  })

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="22"
            className="text-gray-100 dark:text-gray-800"
          />
          {segments.map(({ stage, dasharray, dashoffset }) => (
            <circle
              key={stage.key}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={STAGE_STYLES[stage.key].stroke}
              strokeWidth="22"
              strokeDasharray={dasharray}
              strokeDashoffset={dashoffset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[11px] text-gray-500 dark:text-gray-400">
            {ui.donutCenterLabel}
          </span>
          <span className="text-sm font-bold text-gray-900 dark:text-gray-100 tabular-nums">
            {formatCompactMoney(result.inflatedTotalCost)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {result.stages.map(stage => (
          <div key={stage.key} className="flex items-center justify-between text-xs gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${STAGE_STYLES[stage.key].dot}`}
              />
              <span
                className={`truncate ${
                  stage.isElapsed
                    ? 'text-gray-400 dark:text-gray-500 line-through'
                    : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {ui.stageLabels[stage.key]}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 tabular-nums">
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {formatCompactMoney(stage.inflatedCost)}
              </span>
              <span className="text-gray-500 dark:text-gray-400 w-12 text-right">
                {stage.sharePct.toFixed(1)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function CumulativeCostLineChart({
  result,
  ui,
}: {
  result: ChildRaisingResult
  ui: UiCopy
}) {
  const points = result.yearlySchedule
  if (points.length === 0) return null

  const width = 560
  const height = 220
  const padLeft = 52
  const padRight = 18
  const padTop = 18
  const padBottom = 34
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const maxY = Math.max(
    1,
    ...points.map(p => Math.max(p.cumulativePresentCost, p.cumulativeInflatedCost))
  )

  const getX = (idx: number) =>
    points.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (points.length - 1)) * plotW
  const getY = (val: number) => padTop + plotH - (val / maxY) * plotH

  const presentPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.cumulativePresentCost).toFixed(1)}`)
    .join(' ')

  const inflatedPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.cumulativeInflatedCost).toFixed(1)}`)
    .join(' ')

  const yTicks = [0, 0.25, 0.5, 0.75, 1]
  const xTickIndices =
    points.length <= 6
      ? points.map((_, i) => i)
      : [
          0,
          Math.floor((points.length - 1) / 3),
          Math.floor(((points.length - 1) * 2) / 3),
          points.length - 1,
        ]

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-gray-500 dark:text-gray-400">{ui.yAxisWanLabel}</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
            <span className="w-3 h-0.5 bg-sky-500 inline-block" />
            {ui.legendPresent}
          </span>
          <span className="inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
            <span className="w-3 h-0.5 bg-orange-500 inline-block" />
            {ui.legendInflated}
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {yTicks.map(t => {
          const val = maxY * t
          const y = getY(val)
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                strokeDasharray="3 3"
                className="text-gray-200 dark:text-gray-800"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px]"
              >
                {(val / 10000).toFixed(val >= 100000 ? 0 : 1)}
              </text>
            </g>
          )
        })}

        <path
          d={presentPath}
          fill="none"
          stroke="#0ea5e9"
          strokeWidth="2.5"
          strokeDasharray="5 3"
        />
        <path d={inflatedPath} fill="none" stroke="#f97316" strokeWidth="2.75" />

        {points.map((p, i) => (
          <g key={p.age}>
            <circle cx={getX(i)} cy={getY(p.cumulativePresentCost)} r="2.5" fill="#0ea5e9" />
            <circle cx={getX(i)} cy={getY(p.cumulativeInflatedCost)} r="3" fill="#f97316" />
          </g>
        ))}

        {xTickIndices.map(idx => {
          const pt = points[idx]
          if (!pt) return null
          return (
            <text
              key={pt.age}
              x={getX(idx)}
              y={height - 10}
              textAnchor="middle"
              className="fill-gray-500 dark:fill-gray-400 text-[10px]"
            >
              {ui.ageTick(pt.age + 1)}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

export default function ChildRaisingCostCalculator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [childCount, setChildCount] = useState(String(DEFAULT_PRESET.childCount))
  const [childAge, setChildAge] = useState(String(DEFAULT_PRESET.childAge))
  const [cityTier, setCityTier] = useState<CityTierKey>(DEFAULT_PRESET.cityTier)
  const [parentingStyle, setParentingStyle] = useState<ParentingStyleKey>(
    DEFAULT_PRESET.parentingStyle
  )
  const [annualInflationPct, setAnnualInflationPct] = useState(
    String(DEFAULT_PRESET.annualInflationPct)
  )
  const [additionalChildRatioPct, setAdditionalChildRatioPct] = useState(
    String(DEFAULT_PRESET.additionalChildRatioPct)
  )
  const [annualExpenses, setAnnualExpenses] = useState<AnnualExpensesRawMap>(() =>
    toRawExpenses(
      getPresetAnnualExpenses(DEFAULT_PRESET.cityTier, DEFAULT_PRESET.parentingStyle)
    )
  )
  const [showSchedule, setShowSchedule] = useState(false)

  const applyPreset = (preset: ChildRaisingScenarioPreset) => {
    setChildCount(String(preset.childCount))
    setChildAge(String(preset.childAge))
    setCityTier(preset.cityTier)
    setParentingStyle(preset.parentingStyle)
    setAnnualInflationPct(String(preset.annualInflationPct))
    setAdditionalChildRatioPct(String(preset.additionalChildRatioPct))
    setAnnualExpenses(
      toRawExpenses(getPresetAnnualExpenses(preset.cityTier, preset.parentingStyle))
    )
  }

  const handleCityTierChange = (tier: CityTierKey) => {
    setCityTier(tier)
    setAnnualExpenses(toRawExpenses(getPresetAnnualExpenses(tier, parentingStyle)))
  }

  const handleStyleChange = (style: ParentingStyleKey) => {
    setParentingStyle(style)
    setAnnualExpenses(toRawExpenses(getPresetAnnualExpenses(cityTier, style)))
  }

  const handleRestorePresetExpenses = () => {
    setAnnualExpenses(toRawExpenses(getPresetAnnualExpenses(cityTier, parentingStyle)))
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setChildCount('')
    setChildAge('')
    setAnnualInflationPct('')
    setAdditionalChildRatioPct('75')
    setAnnualExpenses({
      milkDiaper: '',
      earlyCare: '',
      kindergarten: '',
      primary: '',
      middleSchool: '',
      highSchool: '',
    })
  }

  const response = useMemo(
    () =>
      parseAndCalculateChildRaisingCost({
        childCount,
        childAge,
        cityTier,
        parentingStyle,
        annualInflationPct,
        additionalChildRatioPct,
        annualExpenses,
      }),
    [
      childCount,
      childAge,
      cityTier,
      parentingStyle,
      annualInflationPct,
      additionalChildRatioPct,
      annualExpenses,
    ]
  )

  const result = 'result' in response ? response.result : null
  const errorMessage =
    'error' in response
      ? response.errorField
        ? `${ui.expenseItems[response.errorField].label}: ${ui.errors[response.error]}`
        : ui.errors[response.error]
      : null

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    const unit = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
    return [
      `${ui.cityTierLabel}: ${ui.cityTiers[result.cityTier].title} | ${ui.parentingStyleLabel}: ${ui.parentingStyles[result.parentingStyle].title}`,
      `${ui.childCountLabel}: ${result.childCount} | ${ui.childAgeLabel}: ${result.childAge}`,
      `${ui.kpiTotalTitle(result.childAge)}: ${formatMoney(result.inflatedTotalCost)}${unit}`,
      `${ui.kpiMonthlyTitle}: ${formatMoney(result.inflatedMonthlyAvg)}${unit}`,
      `${ui.kpiPeakTitle}: ${ui.stageLabels[result.peakTotalStageKey]} (${formatMoney(result.peakTotalStageCost)}${unit}, ${result.peakTotalStageSharePct}%)`,
      `${ui.kpiEduTitle}: ${result.educationSharePct}%`,
      '---',
      ...result.stages.map(
        s =>
          `${ui.stageLabels[s.key]}: ${formatMoney(s.inflatedCost)}${unit} (${s.sharePct}%)`
      ),
      '---',
      ui.disclaimer,
    ].join('\n')
  }, [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Scenario Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}
            </span>
            {CHILD_RAISING_SCENARIO_PRESETS.map(preset => {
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

        {/* Input Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Family & Tier Config */}
          <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.basicInputTitle}
              </h2>
            </div>

            {/* Child Count & Current Age */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.childCountLabel}
                </label>
                <div className="flex gap-1.5 mb-2">
                  {QUICK_CHILD_COUNTS.map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setChildCount(String(n))}
                      className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                        childCount === String(n)
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      {n} {ui.childCountUnit}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={6}
                  step={1}
                  value={childCount}
                  onChange={e => setChildCount(e.target.value)}
                  placeholder="1–6"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.childAgeLabel}
                </label>
                <div className="flex gap-1 mb-2">
                  {QUICK_AGES.map(age => (
                    <button
                      key={age}
                      type="button"
                      onClick={() => setChildAge(String(age))}
                      className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                        childAge === String(age)
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      {age}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={0}
                  max={17}
                  step={1}
                  value={childAge}
                  onChange={e => setChildAge(e.target.value)}
                  placeholder="0–17"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.childAgeHint}</p>
              </div>
            </div>

            {/* City Tier */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.cityTierLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CITY_TIER_ORDER.map(tier => {
                  const active = cityTier === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleCityTierChange(tier)}
                      className={`p-2.5 text-left rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {ui.cityTiers[tier].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                        {ui.cityTiers[tier].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Parenting Style */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.parentingStyleLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {PARENTING_STYLE_ORDER.map(style => {
                  const active = parentingStyle === style
                  return (
                    <button
                      key={style}
                      type="button"
                      onClick={() => handleStyleChange(style)}
                      className={`p-2.5 text-left rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {ui.parentingStyles[style].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2">
                        {ui.parentingStyles[style].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Inflation & Marginal Ratio */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.inflationLabel}
                </label>
                <div className="flex gap-1 mb-2">
                  {[0, 2, 3, 4].map(rate => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setAnnualInflationPct(String(rate))}
                      className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                        annualInflationPct === String(rate)
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.1}
                  value={annualInflationPct}
                  onChange={e => setAnnualInflationPct(e.target.value)}
                  placeholder="0–20"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.inflationHint}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.marginalRatioLabel}
                </label>
                <div className="flex gap-1 mb-2">
                  {QUICK_MARGINAL_RATIOS.map(ratio => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAdditionalChildRatioPct(String(ratio))}
                      className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                        additionalChildRatioPct === String(ratio)
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ratio}%
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={40}
                  max={100}
                  step={1}
                  value={additionalChildRatioPct}
                  onChange={e => setAdditionalChildRatioPct(e.target.value)}
                  placeholder="40–100"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.marginalRatioHint}</p>
              </div>
            </div>
          </div>

          {/* Right: Stage Annual Expenses (Custom Overrides) */}
          <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Baby className="w-4 h-4 text-orange-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.expensesTitle}
                  </h2>
                  {result?.isCustomExpense && (
                    <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                      {ui.expensesCustomBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.expensesSubtitle}
                </p>
              </div>

              {result?.isCustomExpense && (
                <button
                  type="button"
                  onClick={handleRestorePresetExpenses}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-orange-300 dark:border-orange-700 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  {ui.expensesRestoreBtn}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {EXPENSE_ITEM_ORDER.map(key => {
                const meta = ui.expenseItems[key]
                return (
                  <div
                    key={key}
                    className="p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-gray-800 dark:text-gray-100">
                        {meta.label}
                      </label>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.perYearUnit}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={annualExpenses[key]}
                      onChange={e =>
                        setAnnualExpenses(prev => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                    />
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {meta.stageHint}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Results Section */}
        {!result ? (
          !errorMessage && (
            <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl">
              {ui.emptyHint}
            </div>
          )
        ) : (
          <div className="space-y-6">
            {/* Remaining horizon context banner when childAge > 0 */}
            {result.childAge > 0 && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 text-xs text-blue-800 dark:text-blue-200">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {ui.remainingNote(
                    result.childAge,
                    result.remainingYears,
                    formatCompactMoney(result.fullHorizonInflatedCost),
                    formatCompactMoney(result.elapsedPresentReferenceCost)
                  )}
                </span>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalTitle(result.childAge)}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  {formatCompactMoney(result.inflatedTotalCost)}
                  {ui.currencyUnit ? (
                    <span className="text-xs font-normal ml-1">{ui.currencyUnit}</span>
                  ) : null}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalSub(
                    formatCompactMoney(result.presentTotalCost),
                    formatCompactMoney(result.inflationExtraCost),
                    result.inflationIncreasePct
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiMonthlyTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatCompactMoney(result.inflatedMonthlyAvg)}
                  {ui.currencyUnit ? (
                    <span className="text-xs font-normal ml-1">{ui.currencyUnit}</span>
                  ) : null}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiMonthlySub(
                    formatCompactMoney(result.presentMonthlyAvg),
                    result.remainingMonths
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiPeakTitle}
                </div>
                <div className="mt-1.5 text-lg font-bold text-gray-900 dark:text-gray-100 truncate">
                  {ui.stageLabels[result.peakTotalStageKey]}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPeakSub(
                    result.peakTotalStageSharePct,
                    ui.stageLabels[result.peakAnnualStageKey],
                    formatCompactMoney(result.peakAnnualStageCost)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiEduTitle}
                </div>
                <div
                  className={`mt-1.5 text-2xl font-bold tabular-nums ${
                    result.educationShareLevel === 'high'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.educationSharePct.toFixed(1)}%
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiEduSub(formatCompactMoney(result.educationInflatedTotal))}
                </div>
              </div>
            </div>

            {/* Conclusions & Planning Advice */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.conclusionTitle}
                </h3>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {ui.peakConclusion(
                      ui.stageLabels[result.peakTotalStageKey],
                      formatCompactMoney(result.peakTotalStageCost),
                      result.peakTotalStageSharePct,
                      ui.stageLabels[result.peakAnnualStageKey],
                      formatCompactMoney(result.peakAnnualStageCost)
                    )}
                  </span>
                </div>

                <div
                  className={`flex items-start gap-2.5 p-3 rounded-lg ${
                    result.educationShareLevel === 'high'
                      ? 'bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                      : 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  {result.educationShareLevel === 'high' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  )}
                  <span>
                    {result.educationShareLevel === 'high'
                      ? ui.eduConclusionHigh(result.educationSharePct)
                      : result.educationShareLevel === 'moderate'
                        ? ui.eduConclusionModerate(result.educationSharePct)
                        : ui.eduConclusionLow(result.educationSharePct)}
                  </span>
                </div>

                {result.childCount > 1 && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200">
                    <Users className="w-4 h-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
                    <span>
                      {ui.marginalTip(
                        result.childCount,
                        formatCompactMoney(result.marginalSavingsTotal),
                        result.additionalChildRatioPct
                      )}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                  <div className="flex items-start gap-2">
                    <GraduationCap className="w-4 h-4 shrink-0 mt-0.5 text-orange-500" />
                    <span>{ui.eduPlannerTip}</span>
                  </div>
                  <Link
                    to="/misc/education-fund-planner"
                    className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline shrink-0"
                  >
                    {ui.eduPlannerLinkText}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <p className="text-[11px] text-gray-400 dark:text-gray-500 pt-1">
                {ui.disclaimer}
              </p>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.donutTitle}
                  </h3>
                </div>
                <StageDonutChart result={result} ui={ui} />
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LineChart className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.curveTitle}
                    </h3>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.curveSubtitle(result.childAge)}
                  </span>
                </div>
                <CumulativeCostLineChart result={result} ui={ui} />
              </div>
            </div>

            {/* Stage Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.stageTableTitle}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.colStage}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colRemainingYears}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colAnnualCost}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colPresentCost}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colInflatedCost}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.colShare}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.stages.map(stage => (
                      <tr key={stage.key} className={stage.isElapsed ? 'opacity-50' : ''}>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${STAGE_STYLES[stage.key].dot}`}
                            />
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {ui.stageLabels[stage.key]}
                            </span>
                            {stage.isElapsed && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-gray-100 dark:bg-gray-800 text-gray-500">
                                {ui.elapsedBadge}
                              </span>
                            )}
                            {stage.isPartiallyElapsed && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                                {ui.partialBadge(stage.remainingYears, stage.durationYears)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {ui.yearsUnit(stage.remainingYears)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {formatCompactMoney(stage.householdAnnualCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-gray-700 dark:text-gray-200">
                          {formatCompactMoney(stage.presentCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                          {formatCompactMoney(stage.inflatedCost)}
                        </td>
                        <td className="py-2.5 pl-3 text-right tabular-nums">
                          <span className={`font-medium ${STAGE_STYLES[stage.key].badge}`}>
                            {stage.sharePct.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Marginal Multi-Child & City Tier Comparisons */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Multi-Child Marginal Comparison */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.marginalTitle}
                    </h3>
                  </div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.marginalSubtitle(result.additionalChildRatioPct)}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-2 text-left font-medium">{ui.colChildren}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colFactor}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colTotalInflated}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colMarginalAdded}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.colSavingsVsNaive}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {result.marginalComparison.map(row => {
                        const isCurrent = row.childCount === result.childCount
                        return (
                          <tr
                            key={row.childCount}
                            className={isCurrent ? 'bg-orange-50/70 dark:bg-orange-950/25' : ''}
                          >
                            <td className="py-2 pr-2 font-medium text-gray-900 dark:text-gray-100">
                              <span className="inline-flex items-center gap-1.5">
                                {ui.childrenCountLabel(row.childCount)}
                                {isCurrent && (
                                  <span className="px-1.5 py-0.5 text-[10px] rounded bg-orange-100 dark:bg-orange-900/60 text-orange-700 dark:text-orange-300">
                                    {ui.currentTag}
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                              ×{row.effectiveMultiplier.toFixed(2)}
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                              {formatCompactMoney(row.inflatedTotalCost)}
                            </td>
                            <td className="py-2 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                              +{formatCompactMoney(row.marginalAddedCost)}
                            </td>
                            <td className="py-2 pl-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                              {row.cumulativeSavings > 0
                                ? `-${formatCompactMoney(row.cumulativeSavings)}`
                                : '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* City Tier Comparison */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.cityComparisonTitle}
                    </h3>
                  </div>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.cityComparisonSubtitle(ui.parentingStyles[result.parentingStyle].title)}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-2 text-left font-medium">{ui.colCityTier}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colCityPresent}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colCityInflated}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colCityMonthly}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.colCityDiff}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {result.cityTierComparison.map(row => (
                        <tr
                          key={row.cityTier}
                          className={row.isCurrent ? 'bg-orange-50/70 dark:bg-orange-950/25' : ''}
                        >
                          <td className="py-2 pr-2 font-medium text-gray-900 dark:text-gray-100">
                            <span className="inline-flex items-center gap-1.5">
                              {ui.cityTiers[row.cityTier].title}
                              {row.isCurrent && (
                                <span className="px-1.5 py-0.5 text-[10px] rounded bg-orange-100 dark:bg-orange-900/60 text-orange-700 dark:text-orange-300">
                                  {ui.currentTag}
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                            {formatCompactMoney(row.presentTotalCost)}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                            {formatCompactMoney(row.inflatedTotalCost)}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                            {formatCompactMoney(row.inflatedMonthlyAvg)}
                          </td>
                          <td
                            className={`py-2 pl-2 text-right tabular-nums font-medium ${
                              row.diffVsCurrentInflated > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : row.diffVsCurrentInflated < 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-gray-400'
                            }`}
                          >
                            {row.diffVsCurrentInflated === 0
                              ? '—'
                              : `${row.diffVsCurrentInflated > 0 ? '+' : ''}${formatCompactMoney(
                                  row.diffVsCurrentInflated
                                )}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Collapsible Yearly Schedule */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.scheduleTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSchedule(prev => !prev)}
                  className="px-3 py-1 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  {showSchedule ? ui.hideScheduleBtn : ui.showScheduleBtn}
                </button>
              </div>

              {showSchedule && (
                <div className="overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-white dark:bg-gray-900">
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-2 text-left font-medium">{ui.colYearIdx}</th>
                        <th className="py-2 px-2 text-left font-medium">{ui.colAge}</th>
                        <th className="py-2 px-2 text-left font-medium">{ui.colStage}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colAnnualPresent}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colAnnualInflated}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.colCumPresent}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.colCumInflated}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {result.yearlySchedule.map(row => (
                        <tr key={row.age}>
                          <td className="py-1.5 pr-2 tabular-nums text-gray-500 dark:text-gray-400">
                            {row.yearIndex}
                          </td>
                          <td className="py-1.5 px-2 tabular-nums text-gray-800 dark:text-gray-200">
                            {ui.ageTick(row.age)} → {ui.ageTick(row.age + 1)}
                          </td>
                          <td className="py-1.5 px-2 text-gray-600 dark:text-gray-300">
                            {ui.stageLabels[row.stageKey]}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                            {formatCompactMoney(row.presentAnnualCost)}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                            {formatCompactMoney(row.inflatedAnnualCost)}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                            {formatCompactMoney(row.cumulativePresentCost)}
                          </td>
                          <td className="py-1.5 pl-2 text-right tabular-nums font-semibold text-orange-600 dark:text-orange-400">
                            {formatCompactMoney(row.cumulativeInflatedCost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
