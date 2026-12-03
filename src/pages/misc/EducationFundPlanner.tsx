import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  EDUCATION_SCENARIO_PRESETS,
  EDUCATION_STAGE_ORDER,
  TIER_ANNUAL_COSTS,
  getStageTiming,
  parseAndCalculateEducationFund,
  type AbroadTrackMode,
  type EducationFundErrorCode,
  type EducationFundResult,
  type EducationScenarioPreset,
  type EducationStageKey,
  type EducationTierKey,
  type PlanningConclusionLevel,
  type YearlyProjectionPoint,
} from '../../lib/educationFundPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  GraduationCap,
  Info,
  PieChart,
  PiggyBank,
  Plane,
  RotateCcw,
  School,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

const DEFAULT_PRESET = EDUCATION_SCENARIO_PRESETS[0]

const QUICK_AGES = [0, 3, 6, 10, 15]

const STAGE_STYLES: Record<
  EducationStageKey,
  { stroke: string; dot: string; badge: string; bar: string }
> = {
  kindergarten: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  primary: {
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  secondary: {
    stroke: '#3b82f6',
    dot: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
    bar: 'bg-blue-500',
  },
  university: {
    stroke: '#6366f1',
    dot: 'bg-indigo-500',
    badge: 'text-indigo-600 dark:text-indigo-400',
    bar: 'bg-indigo-500',
  },
  abroad: {
    stroke: '#ec4899',
    dot: 'bg-pink-500',
    badge: 'text-pink-600 dark:text-pink-400',
    bar: 'bg-pink-500',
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

function getStageIcon(key: EducationStageKey) {
  switch (key) {
    case 'kindergarten':
      return <Sparkles className="w-3.5 h-3.5" />
    case 'primary':
      return <BookOpen className="w-3.5 h-3.5" />
    case 'secondary':
      return <School className="w-3.5 h-3.5" />
    case 'university':
      return <GraduationCap className="w-3.5 h-3.5" />
    case 'abroad':
      return <Plane className="w-3.5 h-3.5" />
  }
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  basicInputTitle: string
  childAgeLabel: string
  childAgePlaceholder: string
  childAgeUnit: string
  tuitionInflationLabel: string
  tuitionInflationPlaceholder: string
  tuitionInflationHint: string
  existingSavingsLabel: string
  existingSavingsPlaceholder: string
  annualReturnLabel: string
  annualReturnPlaceholder: string
  monthlyContributionLabel: string
  monthlyContributionPlaceholder: string
  currencyUnit: string
  perMonthUnit: string
  perYearUnit: string
  tierPresetsLabel: string
  tierLabels: Record<EducationTierKey, { title: string; desc: string }>
  stagesTitle: string
  stagesHint: string
  stageLabels: Record<EducationStageKey, string>
  abroadModeLabel: string
  abroadUndergradLabel: string
  abroadGradLabel: string
  stageAgeSpan: (startAge: number, endAge: number, years: number) => string
  stageAnnualCostLabel: string
  stageElapsedBadge: string
  stagePartialBadge: (rem: number) => string
  kpiTotalDemand: string
  kpiPresentSub: (present: string, inflation: string) => string
  kpiFundingGap: string
  kpiSurplusTitle: string
  kpiGapSubTargetAge: (age: number, proj: string) => string
  kpiRecommendedMonthly: string
  kpiImmediateLump: string
  kpiAlreadyCoveredVal: string
  kpiMonthlyDiffMore: (diff: string) => string
  kpiMonthlyDiffLess: (diff: string) => string
  kpiReachedAge: string
  kpiReachedNever: string
  kpiReachedImmediate: string
  kpiReachedOnTimeSub: (targetAge: number) => string
  kpiReachedLateSub: (targetAge: number, lateYears: string) => string
  kpiReachedUnreachableSub: string
  conclusionTitle: string
  conclusionMessages: Record<
    PlanningConclusionLevel,
    (res: EducationFundResult) => { title: string; body: string }
  >
  shortHorizonNote: (years: number) => string
  compoundTitle: string
  compoundBody: (
    delayYears: number,
    delayedAge: number,
    nowMonthly: string,
    delayedMonthly: string,
    extraMonthly: string,
    extraPrincipal: string
  ) => string
  chartTitle: string
  chartSubtitle: (startAge: number, endAge: number) => string
  legendTargetLine: string
  legendCurrentCurve: string
  legendRecommendedCurve: string
  yAxisWanLabel: string
  ageTick: (age: number) => string
  stageDonutTitle: string
  stageDonutCenter: string
  stageTableTitle: string
  colStage: string
  colAgeYears: string
  colAnnualNow: string
  colEntryCost: string
  colInflatedTotal: string
  colShare: string
  scheduleTitle: string
  colYear: string
  colChildAge: string
  colAnnualContrib: string
  colAnnualReturn: string
  colCumSavings: string
  colRemainingGap: string
  colProgress: string
  yearLabel: (y: number) => string
  ageLabel: (a: number) => string
  disclaimer: string
  emptyHint: string
  errors: Record<EducationFundErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Scenario Presets',
      presetLabels: {
        age3_public_uni: {
          title: 'Age 3 · Public Univ.',
          subtitle: '4 yrs domestic public',
        },
        age0_abroad: {
          title: 'Age 0 · Study Abroad',
          subtitle: 'Overseas 4-yr degree',
        },
        age0_full_public: {
          title: 'Age 0 · K12 + Univ.',
          subtitle: 'All public stages',
        },
        age15_urgent_uni: {
          title: 'Age 15 · Tight Horizon',
          subtitle: '3 yrs left to college',
        },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Plan',
      basicInputTitle: 'Child Profile & Savings Parameters',
      childAgeLabel: 'Child Current Age',
      childAgePlaceholder: '0–25',
      childAgeUnit: 'yrs',
      tuitionInflationLabel: 'Annual Tuition Inflation (%)',
      tuitionInflationPlaceholder: 'e.g. 3.5',
      tuitionInflationHint: 'Compounded annually to each academic year',
      existingSavingsLabel: 'Existing Education Savings',
      existingSavingsPlaceholder: 'e.g. 20000',
      annualReturnLabel: 'Expected Annual Return (%)',
      annualReturnPlaceholder: 'e.g. 4.5',
      monthlyContributionLabel: 'Current Monthly Contribution',
      monthlyContributionPlaceholder: 'e.g. 1000 (0 allowed)',
      currencyUnit: '',
      perMonthUnit: '/ mo',
      perYearUnit: '/ yr',
      tierPresetsLabel: 'Reference Cost Tier (fill stage costs)',
      tierLabels: {
        public: {
          title: 'Domestic Public',
          desc: 'Public tuition + living estimate',
        },
        private: {
          title: 'Domestic Private',
          desc: 'Private / bilingual schools',
        },
        overseas: {
          title: 'Study Abroad',
          desc: 'International / overseas path',
        },
      },
      stagesTitle: 'Target Education Stages (Single or Multi-Select)',
      stagesHint: 'Select one or more stages and adjust current annual cost',
      stageLabels: {
        kindergarten: 'Kindergarten',
        primary: 'Primary School',
        secondary: 'Middle & High School',
        university: 'Undergraduate Univ.',
        abroad: 'Study Abroad',
      },
      abroadModeLabel: 'Abroad Track',
      abroadUndergradLabel: 'Age 18 · 4 yrs (Undergrad)',
      abroadGradLabel: 'Age 22 · 2 yrs (Master)',
      stageAgeSpan: (start, end, years) => `Ages ${start}–${end} · ${years} yrs`,
      stageAnnualCostLabel: 'Current Annual Cost',
      stageElapsedBadge: 'Passed',
      stagePartialBadge: rem => `${rem} yr(s) left`,
      kpiTotalDemand: 'Total Inflated Demand',
      kpiPresentSub: (present, inf) =>
        `Today's cost ${present} + Inflation ${inf}`,
      kpiFundingGap: 'Funding Gap at Target Age',
      kpiSurplusTitle: 'Projected Surplus at Target Age',
      kpiGapSubTargetAge: (age, proj) =>
        `Projected by age ${age}: ${proj}`,
      kpiRecommendedMonthly: 'Recommended Monthly DCA',
      kpiImmediateLump: 'Immediate Lump Sum',
      kpiAlreadyCoveredVal: '0.00 (Covered)',
      kpiMonthlyDiffMore: diff => `Need +${diff}/mo more than current`,
      kpiMonthlyDiffLess: diff => `${diff}/mo buffer above required`,
      kpiReachedAge: 'Projected Target-Met Age',
      kpiReachedNever: 'Not Reached',
      kpiReachedImmediate: 'Covered Now',
      kpiReachedOnTimeSub: age => `On track before target age ${age}`,
      kpiReachedLateSub: (age, late) =>
        `${late} yr(s) after target age ${age}`,
      kpiReachedUnreachableSub:
        'Increase contribution or return to reach goal',
      conclusionTitle: 'Planning Assessment & Action Advice',
      conclusionMessages: {
        already_covered: res => ({
          title: 'Existing savings already cover the education goal',
          body: res.alreadyCoveredImmediately
            ? `Your current savings (${formatMoney(res.existingSavings)}) already meet or exceed the total inflated education demand (${formatMoney(res.totalEducationDemand)}). Focus on capital preservation and liquidity matching.`
            : `With a ${res.annualReturnPct}% annual return, your existing savings (${formatMoney(res.existingSavings)}) are projected to grow to ${formatMoney(res.projectedExistingAtTarget)} by age ${res.targetAge}, fully covering the ${formatMoney(res.totalEducationDemand)} goal without extra monthly deposits.`,
        }),
        on_track: res => ({
          title: 'Current monthly plan is on track to meet your goal',
          body: `Contributing ${formatMoney(res.monthlyContribution)}/mo is projected to reach ${formatMoney(res.projectedSavingsAtTarget)} by age ${res.targetAge}, exceeding the ${formatMoney(res.totalEducationDemand)} requirement by ${formatMoney(res.surplusAtTarget)}.`,
        }),
        minor_gap: res => ({
          title: 'Small funding gap remaining — easily closed with minor adjustments',
          body: `At ${formatMoney(res.monthlyContribution)}/mo, a gap of ${formatMoney(res.fundingGapAtTarget)} remains at age ${res.targetAge}. Raising your monthly deposit to ${formatMoney(res.recommendedMonthlyContribution ?? 0)} (+${formatMoney(res.monthlyDifference ?? 0)}/mo) closes the gap on schedule.`,
        }),
        major_gap: res => ({
          title: 'Significant funding gap — raise contributions or adjust targets',
          body: `Your current plan leaves a ${formatMoney(res.fundingGapAtTarget)} shortfall at age ${res.targetAge} (only ${Math.round((res.projectedSavingsAtTarget / Math.max(1, res.totalEducationDemand)) * 100)}% funded). Consider increasing monthly DCA to ${formatMoney(res.recommendedMonthlyContribution ?? 0)}, adding lump-sum reserves, or scaling down stage budgets.`,
        }),
        short_horizon_gap: res => ({
          title: 'Tight time horizon & funding gap — prioritize liquidity and higher savings',
          body:
            res.yearsToTarget === 0
              ? `The target stage starts immediately with a ${formatMoney(res.fundingGapAtTarget)} gap. Rely on existing liquid assets or adjust stage budget rather than long-term compounding.`
              : `Only ${res.yearsToTarget} year(s) remain until age ${res.targetAge}, leaving little compounding runway. A gap of ${formatMoney(res.fundingGapAtTarget)} requires ${formatMoney(res.recommendedMonthlyContribution ?? 0)}/mo, or consider boosting lump-sum reserves / moderating school budget.`,
        }),
      },
      shortHorizonNote: years =>
        `Short horizon alert (${years} yr(s) left): Keep funds in lower-volatility liquid assets rather than chasing high-risk returns.`,
      compoundTitle: 'Start Early Compounding Advantage',
      compoundBody: (
        delayYears,
        delayedAge,
        nowMonthly,
        delayedMonthly,
        extraMonthly,
        extraPrincipal
      ) =>
        `Starting at current age requires ${nowMonthly}/mo. Waiting ${delayYears} years (until age ${delayedAge}) jumps the required monthly contribution to ${delayedMonthly}/mo (+${extraMonthly}/mo) and costs ${extraPrincipal} more in total out-of-pocket principal.`,
      chartTitle: 'Cumulative Savings Curve vs. Target Demand Line',
      chartSubtitle: (start, end) => `Projection from age ${start} to age ${end}`,
      legendTargetLine: 'Total Education Target',
      legendCurrentCurve: 'Current Monthly Plan',
      legendRecommendedCurve: 'Recommended DCA Plan',
      yAxisWanLabel: 'Amount (10k)',
      ageTick: a => `Age ${a}`,
      stageDonutTitle: 'Cost Share by Education Stage',
      stageDonutCenter: 'Total Demand',
      stageTableTitle: 'Stage-by-Stage Inflated Cost Breakdown',
      colStage: 'Stage',
      colAgeYears: 'Ages / Left',
      colAnnualNow: 'Current / Yr',
      colEntryCost: 'Entry Yr Cost',
      colInflatedTotal: 'Stage Demand',
      colShare: 'Share',
      scheduleTitle: 'Year-by-Year Accumulation & Gap Schedule',
      colYear: 'Year',
      colChildAge: 'Child Age',
      colAnnualContrib: 'Annual DCA',
      colAnnualReturn: 'Annual Return',
      colCumSavings: 'Cumulative Savings',
      colRemainingGap: 'Remaining Gap',
      colProgress: 'Funded %',
      yearLabel: y => `Yr ${y}`,
      ageLabel: a => `${a} yrs`,
      disclaimer:
        'Reference note: Preset school costs are illustrative estimates only. Actual tuition, living expenses, inflation, and investment returns vary and are not guaranteed. Results are for planning reference only and do not constitute financial advice.',
      emptyHint:
        'Enter child profile, select target stages, and set financial rates to calculate your education fund plan.',
      errors: {
        empty_child_age: 'Please enter the child’s current age.',
        invalid_child_age: 'Child age must be a valid integer (0–25).',
        child_age_out_of_range: 'Child age must be between 0 and 25.',
        no_stage_selected: 'Please select at least one target education stage.',
        all_stages_passed:
          'All selected education stages have already passed based on the child’s current age.',
        empty_stage_cost: 'Please enter the annual cost for each selected stage.',
        invalid_stage_cost: 'Stage annual cost must be a valid number.',
        negative_stage_cost: 'Stage annual cost cannot be negative.',
        stage_cost_too_large: 'Stage annual cost cannot exceed 100,000,000.',
        empty_inflation: 'Please enter the annual tuition inflation rate.',
        invalid_inflation: 'Tuition inflation rate must be a valid number.',
        inflation_out_of_range: 'Tuition inflation rate must be between 0% and 30%.',
        empty_return_rate: 'Please enter the expected annual investment return.',
        invalid_return_rate: 'Expected annual return must be a valid number.',
        return_rate_out_of_range: 'Expected annual return must be between 0% and 50%.',
        invalid_existing_savings: 'Existing savings must be a valid number.',
        negative_existing_savings: 'Existing savings cannot be negative.',
        existing_savings_too_large: 'Existing savings cannot exceed 1,000,000,000.',
        invalid_monthly_contribution: 'Monthly contribution must be a valid number.',
        negative_monthly_contribution: 'Monthly contribution cannot be negative.',
        monthly_contribution_too_large:
          'Monthly contribution cannot exceed 100,000,000.',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'シナリオ別プリセット',
      presetLabels: {
        age3_public_uni: {
          title: '3歳・公立大学',
          subtitle: '国内公立4年制',
        },
        age0_abroad: {
          title: '0歳・海外留学',
          subtitle: '海外学部4年間',
        },
        age0_full_public: {
          title: '0歳・幼〜大一貫',
          subtitle: '全段階公立コース',
        },
        age15_urgent_uni: {
          title: '15歳・大学直前',
          subtitle: '入学まで残り3年',
        },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: 'プランをコピー',
      basicInputTitle: 'お子様の年齢・積立条件',
      childAgeLabel: 'お子様の現在年齢',
      childAgePlaceholder: '0〜25',
      childAgeUnit: '歳',
      tuitionInflationLabel: '学費の年間上昇率（%）',
      tuitionInflationPlaceholder: '例: 3.5',
      tuitionInflationHint: '各学年次まで年次複利でインフレ換算',
      existingSavingsLabel: '現在の教育資金貯蓄（元）',
      existingSavingsPlaceholder: '例: 20000',
      annualReturnLabel: '想定年間運用利回り（%）',
      annualReturnPlaceholder: '例: 4.5',
      monthlyContributionLabel: '現在の毎月積立額（元/月）',
      monthlyContributionPlaceholder: '例: 1000（0も可）',
      currencyUnit: '元',
      perMonthUnit: '/ 月',
      perYearUnit: '/ 年',
      tierPresetsLabel: '費用水準プリセット（各段階へ一括入力）',
      tierLabels: {
        public: {
          title: '国内公立',
          desc: '公立学費＋生活費目安',
        },
        private: {
          title: '国内私立',
          desc: '私立・インター校目安',
        },
        overseas: {
          title: '海外留学',
          desc: '国際校・海外進学コース',
        },
      },
      stagesTitle: '目標教育段階（単一・複数選択可）',
      stagesHint: '準備したい教育段階を選び、現在ベースの年間費用を調整できます',
      stageLabels: {
        kindergarten: '幼稚園',
        primary: '小学校',
        secondary: '中学・高校',
        university: '大学学部',
        abroad: '海外留学',
      },
      abroadModeLabel: '留学区分',
      abroadUndergradLabel: '18歳〜 4年（学部留学）',
      abroadGradLabel: '22歳〜 2年（院留学）',
      stageAgeSpan: (start, end, years) => `${start}〜${end}歳・${years}年間`,
      stageAnnualCostLabel: '現在の年間費用',
      stageElapsedBadge: '終了済み',
      stagePartialBadge: rem => `残り${rem}年`,
      kpiTotalDemand: '教育資金総需要（物価反映）',
      kpiPresentSub: (present, inf) =>
        `現在価値 ${present} ＋ 上昇分 ${inf}`,
      kpiFundingGap: '目標年齢時点の不足額',
      kpiSurplusTitle: '目標年齢時点の余剰見込',
      kpiGapSubTargetAge: (age, proj) => `${age}歳時点見込残高: ${proj}`,
      kpiRecommendedMonthly: '推奨毎月積立額',
      kpiImmediateLump: '即時準備が必要',
      kpiAlreadyCoveredVal: '0.00（充足済み）',
      kpiMonthlyDiffMore: diff => `現在より +${diff}/月 の増額が必要`,
      kpiMonthlyDiffLess: diff => `現在積立に ${diff}/月 の余裕あり`,
      kpiReachedAge: '目標達成見込年齢',
      kpiReachedNever: '未到達',
      kpiReachedImmediate: '現在達成済み',
      kpiReachedOnTimeSub: age => `目標年齢（${age}歳）までに達成可能`,
      kpiReachedLateSub: (age, late) => `目標（${age}歳）より ${late}年 遅れ`,
      kpiReachedUnreachableSub: '積立額または利回りの見直しが必要です',
      conclusionTitle: '診断結果とアドバイス',
      conclusionMessages: {
        already_covered: res => ({
          title: '現在の貯蓄だけで教育資金目標を十分にカバーできます',
          body: res.alreadyCoveredImmediately
            ? `現在の教育貯蓄（${formatMoney(res.existingSavings)} 元）が総需要（${formatMoney(res.totalEducationDemand)} 元）を上回っています。今後は元本保全と流動性確保を重視してください。`
            : `年利 ${res.annualReturnPct}% の運用により、現在の貯蓄は ${res.targetAge} 歳時点で ${formatMoney(res.projectedExistingAtTarget)} 元に増え、追加積立なしで目標を達成できる見込みです。`,
        }),
        on_track: res => ({
          title: '現在の毎月積立額で順調に目標達成できる見込みです',
          body: `毎月 ${formatMoney(res.monthlyContribution)} 元の積立により、${res.targetAge} 歳時点で ${formatMoney(res.projectedSavingsAtTarget)} 元に到達し、必要額を上回ります（余剰 ${formatMoney(res.surplusAtTarget)} 元）。`,
        }),
        minor_gap: res => ({
          title: 'わずかな不足見込 — 少しの増額で達成可能です',
          body: `現在の積立では ${res.targetAge} 歳時点で ${formatMoney(res.fundingGapAtTarget)} 元不足します。毎月積立を ${formatMoney(res.recommendedMonthlyContribution ?? 0)} 元（+${formatMoney(res.monthlyDifference ?? 0)} 元/月）へ引き上げると期限通りに達成できます。`,
        }),
        major_gap: res => ({
          title: '大きな資金不足が見込まれます — 積立増額や進路見直しを検討',
          body: `${res.targetAge} 歳時点で ${formatMoney(res.fundingGapAtTarget)} 元の不足となります。推奨積立額 ${formatMoney(res.recommendedMonthlyContribution ?? 0)} 元/月への増額、一時金の追加、または教育費目標の調整をご検討ください。`,
        }),
        short_horizon_gap: res => ({
          title: '準備期間が短く資金不足 — 流動性確保と早急な上乗せを優先',
          body:
            res.yearsToTarget === 0
              ? `対象段階がすでに開始時期を迎えており、${formatMoney(res.fundingGapAtTarget)} 元の不足があります。長期積立ではなく既存資産の充当や予算調整が必要です。`
              : `${res.targetAge} 歳まで残り ${res.yearsToTarget} 年と短く複利効果が限られます。不足額 ${formatMoney(res.fundingGapAtTarget)} 元を補うには毎月 ${formatMoney(res.recommendedMonthlyContribution ?? 0)} 元、またはまとまった初期資金の追加が必要です。`,
        }),
      },
      shortHorizonNote: years =>
        `短期注意（残り ${years} 年）：運用期間が短いため、高リスク投資は避け預金や低リスク債券など流動性の高い資産を優先してください。`,
      compoundTitle: '早期積立による複利効果のヒント',
      compoundBody: (
        delayYears,
        delayedAge,
        nowMonthly,
        delayedMonthly,
        extraMonthly,
        extraPrincipal
      ) =>
        `今すぐ始めれば毎月 ${nowMonthly} 元で足りますが、${delayYears} 年遅らせて ${delayedAge} 歳から始めると必要積立額は ${delayedMonthly} 元/月（+${extraMonthly} 元/月）に増え、元本負担総額も ${extraPrincipal} 元多くなります。`,
      chartTitle: '年別累計貯蓄推移 vs 目標需要ライン',
      chartSubtitle: (start, end) => `${start}歳から${end}歳までの資産推移`,
      legendTargetLine: '教育資金総需要ライン',
      legendCurrentCurve: '現在の積立プラン',
      legendRecommendedCurve: '推奨積立プラン',
      yAxisWanLabel: '金額（万元）',
      ageTick: a => `${a}歳`,
      stageDonutTitle: '教育段階別の費用構成比',
      stageDonutCenter: '総需要',
      stageTableTitle: '段階別の学費インフレ換算明細',
      colStage: '教育段階',
      colAgeYears: '年齢・残年数',
      colAnnualNow: '現在年額',
      colEntryCost: '入学初年度費',
      colInflatedTotal: '段階総需要',
      colShare: '割合',
      scheduleTitle: '年別累計貯蓄・資金ギャップ推移表',
      colYear: '年次',
      colChildAge: '年齢',
      colAnnualContrib: '年間積立',
      colAnnualReturn: '年間運用益',
      colCumSavings: '累計残高',
      colRemainingGap: '残り不足額',
      colProgress: '達成率',
      yearLabel: y => `${y}年目`,
      ageLabel: a => `${a}歳`,
      disclaimer:
        'ご注意：各段階の費用プリセットは参考値であり、実際の学費・インフレ率・運用利回りは保証されません。試算結果は参考情報としてご活用ください（投資助言ではありません）。',
      emptyHint:
        'お子様の年齢・目標教育段階・積立条件を入力すると、教育資金プランと推移グラフが表示されます。',
      errors: {
        empty_child_age: 'お子様の現在年齢を入力してください。',
        invalid_child_age: '現在年齢は 0〜25 の整数で入力してください。',
        child_age_out_of_range: '現在年齢は 0〜25 歳の範囲で入力してください。',
        no_stage_selected: '目標教育段階を少なくとも 1 つ選択してください。',
        all_stages_passed:
          '選択された教育段階はすべて現在年齢を過ぎています。段階や年齢を見直してください。',
        empty_stage_cost: '選択中の教育段階の年間費用を入力してください。',
        invalid_stage_cost: '年間費用は有効な数値を入力してください。',
        negative_stage_cost: '年間費用に負の値は入力できません。',
        stage_cost_too_large: '年間費用は 1 億元以下で入力してください。',
        empty_inflation: '学費の年間上昇率を入力してください。',
        invalid_inflation: '年間上昇率は有効な数値を入力してください。',
        inflation_out_of_range: '年間上昇率は 0%〜30% の範囲で入力してください。',
        empty_return_rate: '想定年間運用利回りを入力してください。',
        invalid_return_rate: '運用利回りは有効な数値を入力してください。',
        return_rate_out_of_range: '運用利回りは 0%〜50% の範囲で入力してください。',
        invalid_existing_savings: '現在の教育資金貯蓄は有効な数値を入力してください。',
        negative_existing_savings: '現在の貯蓄に負の値は入力できません。',
        existing_savings_too_large: '現在の貯蓄は 10 億元以下で入力してください。',
        invalid_monthly_contribution: '毎月積立額は有効な数値を入力してください。',
        negative_monthly_contribution: '毎月積立額に負の値は入力できません。',
        monthly_contribution_too_large: '毎月積立額は 1 億元以下で入力してください。',
      },
    }
  }

  return {
    presetsTitle: '常用场景预设',
    presetLabels: {
      age3_public_uni: {
        title: '3岁 · 公立大学',
        subtitle: '国内公办本科4年',
      },
      age0_abroad: {
        title: '0岁 · 出国留学',
        subtitle: '海外本科4年全额',
      },
      age0_full_public: {
        title: '0岁 · 幼至本全阶段',
        subtitle: '全阶段国内公立',
      },
      age15_urgent_uni: {
        title: '15岁 · 冲刺大学',
        subtitle: '距入学仅剩3年',
      },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制规划报告',
    basicInputTitle: '孩子信息与定投参数',
    childAgeLabel: '孩子当前年龄',
    childAgePlaceholder: '0–25',
    childAgeUnit: '岁',
    tuitionInflationLabel: '学费年均涨幅（%）',
    tuitionInflationPlaceholder: '例如 3.5',
    tuitionInflationHint: '按年复利折算至各阶段入学及在读年份',
    existingSavingsLabel: '已有教育储蓄（元）',
    existingSavingsPlaceholder: '例如 20000（无填 0）',
    annualReturnLabel: '预期年化收益率（%）',
    annualReturnPlaceholder: '例如 4.5（可填 0）',
    monthlyContributionLabel: '当前每月可定投（元/月）',
    monthlyContributionPlaceholder: '例如 1000（可填 0）',
    currencyUnit: '元',
    perMonthUnit: '/ 月',
    perYearUnit: '/ 年',
    tierPresetsLabel: '阶段费用参考预设（一键填入下方各阶段年均费用）',
    tierLabels: {
      public: {
        title: '国内公立路线',
        desc: '公办学杂+基础生活费',
      },
      private: {
        title: '国内私立/双语',
        desc: '民办及双语学校参考',
      },
      overseas: {
        title: '国际/出国留学',
        desc: '国际学校与海外留学',
      },
    },
    stagesTitle: '目标教育阶段（支持单选或多选）',
    stagesHint: '勾选要储备的教育阶段，并可按实际情况修改各阶段当前年均费用',
    stageLabels: {
      kindergarten: '幼儿园',
      primary: '小学',
      secondary: '中学（初高中）',
      university: '大学本科',
      abroad: '出国留学',
    },
    abroadModeLabel: '留学学制',
    abroadUndergradLabel: '18岁起 · 4年（本科留学）',
    abroadGradLabel: '22岁起 · 2年（硕士深造）',
    stageAgeSpan: (start, end, years) => `${start}–${end}岁 · ${years}年`,
    stageAnnualCostLabel: '当前年均费用',
    stageElapsedBadge: '已过阶段',
    stagePartialBadge: rem => `剩余 ${rem} 年`,
    kpiTotalDemand: '教育金总需求（含涨幅）',
    kpiPresentSub: (present, inf) =>
      `按现价 ${present} + 学费涨幅 ${inf}`,
    kpiFundingGap: '目标年龄资金缺口',
    kpiSurplusTitle: '目标年龄预计盈余',
    kpiGapSubTargetAge: (age, proj) =>
      `${age}岁入学时预计攒够 ${proj}`,
    kpiRecommendedMonthly: '建议每月定投额',
    kpiImmediateLump: '需一次性补齐',
    kpiAlreadyCoveredVal: '0.00（已覆盖）',
    kpiMonthlyDiffMore: diff => `比当前定投需多存 +${diff}/月`,
    kpiMonthlyDiffLess: diff => `比最低要求富余 ${diff}/月`,
    kpiReachedAge: '按当前定投达标年龄',
    kpiReachedNever: '规划期内未达标',
    kpiReachedImmediate: '已立即达标',
    kpiReachedOnTimeSub: age => `可在 ${age} 岁目标年龄前按期达标`,
    kpiReachedLateSub: (age, late) => `较 ${age} 岁目标推迟约 ${late} 年`,
    kpiReachedUnreachableSub: '需提高月定投额或收益率以达成目标',
    conclusionTitle: '规划结论与实操建议',
    conclusionMessages: {
      already_covered: res => ({
        title: '已有教育储蓄已覆盖目标需求，无需额外定投压力',
        body: res.alreadyCoveredImmediately
          ? `当前已有教育储蓄 ${formatMoney(res.existingSavings)} 元已达到或超过折算后的总需求 ${formatMoney(res.totalEducationDemand)} 元。建议做好专款专用与低波动稳健配置，匹配入学用款节奏。`
          : `按 ${res.annualReturnPct}% 年化收益复利测算，当前已有储蓄 ${formatMoney(res.existingSavings)} 元到 ${res.targetAge} 岁时预计增至 ${formatMoney(res.projectedExistingAtTarget)} 元，已足够覆盖 ${formatMoney(res.totalEducationDemand)} 元需求。`,
      }),
      on_track: res => ({
        title: '当前定投方案充足，可按期达标',
        body: `按每月定投 ${formatMoney(res.monthlyContribution)} 元测算，至孩子 ${res.targetAge} 岁时累计储备预计达 ${formatMoney(res.projectedSavingsAtTarget)} 元，可完全覆盖总需求 ${formatMoney(res.totalEducationDemand)} 元并盈余 ${formatMoney(res.surplusAtTarget)} 元。`,
      }),
      minor_gap: res => ({
        title: '存在小幅资金缺口，微调定投即可补齐',
        body: `按当前每月 ${formatMoney(res.monthlyContribution)} 元定投，至 ${res.targetAge} 岁仍有 ${formatMoney(res.fundingGapAtTarget)} 元缺口。建议将月定投提高至 ${formatMoney(res.recommendedMonthlyContribution ?? 0)} 元（每月增加 ${formatMoney(res.monthlyDifference ?? 0)} 元）即可按期达标。`,
      }),
      major_gap: res => ({
        title: '资金缺口较大，建议提高定投额或适当调整教育目标',
        body: `按当前方案，至 ${res.targetAge} 岁仍存在 ${formatMoney(res.fundingGapAtTarget)} 元资金缺口（仅覆盖约 ${Math.round((res.projectedSavingsAtTarget / Math.max(1, res.totalEducationDemand)) * 100)}%）。建议将月定投提至 ${formatMoney(res.recommendedMonthlyContribution ?? 0)} 元、利用年终奖等一次性补充储备，或适当调整学校档位/留学方案。`,
      }),
      short_horizon_gap: res => ({
        title: '距离入学时间较短且存在缺口，需优先补充本金与稳健配置',
        body:
          res.yearsToTarget === 0
            ? `目标教育阶段已进入当期用款，尚有 ${formatMoney(res.fundingGapAtTarget)} 元缺口，无法依赖长期定投复利，建议优先动用现有流动储蓄或调整预算安排。`
            : `距离 ${res.targetAge} 岁仅剩 ${res.yearsToTarget} 年，复利时间窗口较短。当前方案仍有 ${formatMoney(res.fundingGapAtTarget)} 元缺口，若要按期达标需每月定投 ${formatMoney(res.recommendedMonthlyContribution ?? 0)} 元；若月定投压力过大，建议叠加一次性存款或调整阶段目标。`,
      }),
    },
    shortHorizonNote: years =>
      `时间较紧提示（仅剩 ${years} 年）：短期教育金不宜追求高波动高收益资产，建议以货币基金、国债、短债或定期存款等低风险高流动性工具为主。`,
    compoundTitle: '尽早开始定投的复利提示',
    compoundBody: (
      delayYears,
      delayedAge,
      nowMonthly,
      delayedMonthly,
      extraMonthly,
      extraPrincipal
    ) =>
      `现在开始每月只需定投 ${nowMonthly} 元；若推迟 ${delayYears} 年到 ${delayedAge} 岁再开始，每月需定投 ${delayedMonthly} 元（多掏 ${extraMonthly} 元/月），且累计投入本金会多出 ${extraPrincipal} 元。越早启动，复利分担越多。`,
    chartTitle: '按年累计储蓄曲线与目标线对比图',
    chartSubtitle: (start, end) => `${start}岁至${end}岁累计储蓄与总需求对比`,
    legendTargetLine: '教育金总需求目标线',
    legendCurrentCurve: '当前定投方案曲线',
    legendRecommendedCurve: '建议定投达标曲线',
    yAxisWanLabel: '金额（万元）',
    ageTick: a => `${a}岁`,
    stageDonutTitle: '各阶段教育费用占比',
    stageDonutCenter: '总需求',
    stageTableTitle: '各教育阶段费用折算明细',
    colStage: '教育阶段',
    colAgeYears: '对应年龄 / 剩余',
    colAnnualNow: '当前年均费用',
    colEntryCost: '入学首年费用',
    colInflatedTotal: '阶段总需求（含涨幅）',
    colShare: '费用占比',
    scheduleTitle: '按年累计储蓄与资金缺口变化明细',
    colYear: '年份',
    colChildAge: '孩子年龄',
    colAnnualContrib: '当年定投',
    colAnnualReturn: '当年收益',
    colCumSavings: '期末累计储蓄',
    colRemainingGap: '剩余资金缺口',
    colProgress: '目标完成度',
    yearLabel: y => (y === 0 ? '期初' : `第 ${y} 年`),
    ageLabel: a => `${a}岁`,
    disclaimer:
      '重要提示：各阶段费用预设仅供参考，实际学费与生活费因地区、学校及政策而异；预期投资收益率不代表未来真实收益、投资收益不保证，测算结果仅供参考，不构成投资建议。',
    emptyHint:
      '请输入孩子年龄、勾选目标教育阶段并填写涨幅与收益率，即可测算教育金需求与定投方案。',
    errors: {
      empty_child_age: '请输入孩子当前年龄。',
      invalid_child_age: '孩子年龄须为 0–25 之间的整数。',
      child_age_out_of_range: '孩子年龄须在 0 到 25 岁之间。',
      no_stage_selected: '请至少选择一个目标教育阶段。',
      all_stages_passed:
        '所选教育阶段均已超过当前年龄，请调整孩子年龄或勾选后续阶段。',
      empty_stage_cost: '请填写已选教育阶段的当前年均费用。',
      invalid_stage_cost: '阶段年均费用须为有效数字。',
      negative_stage_cost: '阶段年均费用不能为负数。',
      stage_cost_too_large: '阶段年均费用不能超过 1 亿元。',
      empty_inflation: '请输入学费年均涨幅。',
      invalid_inflation: '学费年均涨幅须为有效数字。',
      inflation_out_of_range: '学费年均涨幅须在 0% 到 30% 之间。',
      empty_return_rate: '请输入预期年化收益率。',
      invalid_return_rate: '预期年化收益率须为有效数字。',
      return_rate_out_of_range: '预期年化收益率须在 0% 到 50% 之间。',
      invalid_existing_savings: '已有教育储蓄须为有效数字。',
      negative_existing_savings: '已有教育储蓄不能为负数。',
      existing_savings_too_large: '已有教育储蓄不能超过 10 亿元。',
      invalid_monthly_contribution: '每月定投金额须为有效数字。',
      negative_monthly_contribution: '每月定投金额不能为负数。',
      monthly_contribution_too_large: '每月定投金额不能超过 1 亿元。',
    },
  }
}

function EducationCurveChart({
  series,
  targetDemand,
  recommendedMonthly,
  monthlyContribution,
  targetAge,
  targetReachedAge,
  yAxisLabel,
  ageTick,
}: {
  series: YearlyProjectionPoint[]
  targetDemand: number
  recommendedMonthly: number | null
  monthlyContribution: number
  targetAge: number
  targetReachedAge: number | null
  yAxisLabel: string
  ageTick: (age: number) => string
}) {
  const width = 680
  const height = 270
  const padLeft = 58
  const padRight = 24
  const padTop = 22
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const showRecommendedLine =
    recommendedMonthly !== null &&
    Math.abs(recommendedMonthly - monthlyContribution) > 1

  const allValuesWan = [
    targetDemand / 10_000,
    ...series.map(s => s.cumulativeSavings / 10_000),
    ...(showRecommendedLine
      ? series.map(s => s.recommendedCumulativeSavings / 10_000)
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

  const recPoints = showRecommendedLine
    ? series
        .map(
          (s, idx) =>
            `${toX(idx).toFixed(1)},${toY(s.recommendedCumulativeSavings / 10_000).toFixed(1)}`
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

  const targetLineY = toY(targetDemand / 10_000)
  const reachedPoint =
    targetReachedAge !== null &&
    targetReachedAge >= series[0].age &&
    targetReachedAge <= targetAge
      ? {
          x:
            count <= 1
              ? padLeft + innerW / 2
              : padLeft +
                ((targetReachedAge - series[0].age) /
                  Math.max(1, series[series.length - 1].age - series[0].age)) *
                  innerW,
          y: targetLineY,
        }
      : null

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {/* Grid lines & Y labels */}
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

        {/* Target Demand horizontal line */}
        <line
          x1={padLeft}
          y1={targetLineY}
          x2={width - padRight}
          y2={targetLineY}
          stroke="#ef4444"
          strokeWidth="2"
          strokeDasharray="6 4"
        />

        {/* X axis ticks */}
        {xTickIndices.map(idx => (
          <text
            key={idx}
            x={toX(idx)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {ageTick(series[idx].age)}
          </text>
        ))}

        {/* Recommended DCA curve */}
        {showRecommendedLine && (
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

        {/* Current DCA curve */}
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={currentPoints}
        />

        {/* Data dots */}
        {series.map((s, idx) => (
          <circle
            key={idx}
            cx={toX(idx)}
            cy={toY(s.cumulativeSavings / 10_000)}
            r={count <= 12 ? 3.5 : 2.5}
            fill="#10b981"
          />
        ))}

        {/* Reached marker on target line */}
        {reachedPoint && (
          <g>
            <circle
              cx={reachedPoint.x}
              cy={reachedPoint.y}
              r="5"
              fill="#f59e0b"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  )
}

export default function EducationFundPlanner() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [childAge, setChildAge] = useState(String(DEFAULT_PRESET.childAge))
  const [selectedStages, setSelectedStages] = useState<EducationStageKey[]>(
    DEFAULT_PRESET.selectedStages
  )
  const [abroadMode, setAbroadMode] = useState<AbroadTrackMode>(
    DEFAULT_PRESET.abroadMode
  )
  const [stageAnnualCosts, setStageAnnualCosts] = useState<
    Record<EducationStageKey, string>
  >(() => {
    const tierCosts = TIER_ANNUAL_COSTS[DEFAULT_PRESET.tier]
    return {
      kindergarten: String(tierCosts.kindergarten),
      primary: String(tierCosts.primary),
      secondary: String(tierCosts.secondary),
      university: String(tierCosts.university),
      abroad: String(tierCosts.abroad),
    }
  })
  const [tuitionInflationPct, setTuitionInflationPct] = useState(
    String(DEFAULT_PRESET.tuitionInflationPct)
  )
  const [existingSavings, setExistingSavings] = useState(
    String(DEFAULT_PRESET.existingSavings)
  )
  const [annualReturnPct, setAnnualReturnPct] = useState(
    String(DEFAULT_PRESET.annualReturnPct)
  )
  const [monthlyContribution, setMonthlyContribution] = useState(
    String(DEFAULT_PRESET.monthlyContribution)
  )

  const applyScenarioPreset = (preset: EducationScenarioPreset) => {
    const tierCosts = TIER_ANNUAL_COSTS[preset.tier]
    setChildAge(String(preset.childAge))
    setSelectedStages(preset.selectedStages)
    setAbroadMode(preset.abroadMode)
    setStageAnnualCosts({
      kindergarten: String(tierCosts.kindergarten),
      primary: String(tierCosts.primary),
      secondary: String(tierCosts.secondary),
      university: String(tierCosts.university),
      abroad: String(tierCosts.abroad),
    })
    setTuitionInflationPct(String(preset.tuitionInflationPct))
    setExistingSavings(String(preset.existingSavings))
    setAnnualReturnPct(String(preset.annualReturnPct))
    setMonthlyContribution(String(preset.monthlyContribution))
  }

  const applyTierCosts = (tier: EducationTierKey) => {
    const tierCosts = TIER_ANNUAL_COSTS[tier]
    setStageAnnualCosts({
      kindergarten: String(tierCosts.kindergarten),
      primary: String(tierCosts.primary),
      secondary: String(tierCosts.secondary),
      university: String(tierCosts.university),
      abroad: String(tierCosts.abroad),
    })
  }

  const handleReset = () => applyScenarioPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setChildAge('')
    setSelectedStages(['university'])
    setStageAnnualCosts({
      kindergarten: '',
      primary: '',
      secondary: '',
      university: '',
      abroad: '',
    })
    setTuitionInflationPct('')
    setExistingSavings('0')
    setAnnualReturnPct('')
    setMonthlyContribution('0')
  }

  const toggleStage = (key: EducationStageKey) => {
    setSelectedStages(prev =>
      prev.includes(key) ? prev.filter(s => s !== key) : [...prev, key]
    )
  }

  const updateStageCost = (key: EducationStageKey, value: string) => {
    setStageAnnualCosts(prev => ({ ...prev, [key]: value }))
  }

  const parsedAgeNum = Number(childAge)
  const validAgeForPreview =
    childAge.trim() !== '' &&
    Number.isInteger(parsedAgeNum) &&
    parsedAgeNum >= 0 &&
    parsedAgeNum <= 25

  const response = useMemo(
    () =>
      parseAndCalculateEducationFund({
        childAge,
        selectedStages,
        abroadMode,
        stageAnnualCosts,
        tuitionInflationPct,
        existingSavings,
        annualReturnPct,
        monthlyContribution,
      }),
    [
      childAge,
      selectedStages,
      abroadMode,
      stageAnnualCosts,
      tuitionInflationPct,
      existingSavings,
      annualReturnPct,
      monthlyContribution,
    ]
  )

  const result = 'result' in response ? response.result : null
  const errorMessage =
    'error' in response
      ? response.errorStage
        ? `${ui.stageLabels[response.errorStage]}: ${ui.errors[response.error]}`
        : ui.errors[response.error]
      : null

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    const unit = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
    const lines = [
      `${ui.childAgeLabel}: ${ui.ageLabel(result.childAge)}`,
      `${ui.kpiTotalDemand}: ${formatMoney(result.totalEducationDemand)}${unit}`,
      `${ui.kpiRecommendedMonthly}: ${
        result.recommendedMonthlyContribution === null
          ? ui.kpiImmediateLump
          : `${formatMoney(result.recommendedMonthlyContribution)}${unit} ${ui.perMonthUnit}`
      }`,
      `${result.fundingGapAtTarget > 0 ? ui.kpiFundingGap : ui.kpiSurplusTitle}: ${formatMoney(
        result.fundingGapAtTarget > 0
          ? result.fundingGapAtTarget
          : result.surplusAtTarget
      )}${unit}`,
      `${ui.kpiReachedAge}: ${
        result.targetReachedAge === null
          ? ui.kpiReachedNever
          : ui.ageLabel(result.targetReachedAge)
      }`,
      '---',
      ...result.stages.map(
        s =>
          `${ui.stageLabels[s.key]}: ${formatMoney(s.inflatedTotalCost)}${unit} (${s.sharePct}%)`
      ),
    ]
    return lines.join('\n')
  }, [result, ui])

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
            {EDUCATION_SCENARIO_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyScenarioPreset(preset)}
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
            {result && (
              <CopyButton text={copySummaryText} label={ui.copyReport} />
            )}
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

        {/* Inputs Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Child & Financial Parameters */}
          <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.basicInputTitle}
              </h2>
            </div>

            {/* Child Age */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.childAgeLabel} ({ui.childAgeUnit})
                </label>
                <div className="flex items-center gap-1">
                  {QUICK_AGES.map(a => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setChildAge(String(a))}
                      className={`px-1.5 py-0.5 text-[11px] rounded border transition-colors ${
                        childAge === String(a)
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                inputMode="numeric"
                step="1"
                min="0"
                max="25"
                value={childAge}
                onChange={e => setChildAge(e.target.value)}
                placeholder={ui.childAgePlaceholder}
                className="input-field font-mono"
              />
            </div>

            {/* Inflation & Return */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.tuitionInflationLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="30"
                  value={tuitionInflationPct}
                  onChange={e => setTuitionInflationPct(e.target.value)}
                  placeholder={ui.tuitionInflationPlaceholder}
                  className="input-field font-mono"
                />
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                  {ui.tuitionInflationHint}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.annualReturnLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="50"
                  value={annualReturnPct}
                  onChange={e => setAnnualReturnPct(e.target.value)}
                  placeholder={ui.annualReturnPlaceholder}
                  className="input-field font-mono"
                />
              </div>
            </div>

            {/* Existing Savings & Monthly Contribution */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.monthlyContributionLabel}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="100"
                  min="0"
                  value={monthlyContribution}
                  onChange={e => setMonthlyContribution(e.target.value)}
                  placeholder={ui.monthlyContributionPlaceholder}
                  className="input-field font-mono"
                />
              </div>
            </div>

            {/* Tier Presets */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                {ui.tierPresetsLabel}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['public', 'private', 'overseas'] as EducationTierKey[]).map(
                  tier => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => applyTierCosts(tier)}
                      className="p-2 text-left rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-orange-400 dark:hover:border-orange-500 transition-colors"
                    >
                      <div className="text-xs font-semibold text-gray-800 dark:text-gray-100">
                        {ui.tierLabels[tier].title}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">
                        {ui.tierLabels[tier].desc}
                      </div>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Right: Target Education Stages & Costs */}
          <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-orange-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.stagesTitle}
                  </h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.stagesHint}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {EDUCATION_STAGE_ORDER.map(key => {
                const checked = selectedStages.includes(key)
                const timing = getStageTiming(key, abroadMode)
                const endAge = timing.startAge + timing.durationYears - 1
                const style = STAGE_STYLES[key]
                const remaining = validAgeForPreview
                  ? Math.max(0, endAge - Math.max(parsedAgeNum, timing.startAge) + 1)
                  : timing.durationYears
                const isElapsed = validAgeForPreview && parsedAgeNum > endAge
                const isPartial =
                  validAgeForPreview &&
                  !isElapsed &&
                  remaining < timing.durationYears

                return (
                  <div
                    key={key}
                    className={`rounded-xl border p-3 transition-colors ${
                      checked
                        ? 'border-orange-300 dark:border-orange-700/70 bg-orange-50/40 dark:bg-orange-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-900/40 opacity-75'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none min-w-[180px]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStage(key)}
                          className="w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                        />
                        <span
                          className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                            checked
                              ? 'text-gray-900 dark:text-gray-100'
                              : 'text-gray-600 dark:text-gray-400'
                          }`}
                        >
                          <span className={style.badge}>{getStageIcon(key)}</span>
                          {ui.stageLabels[key]}
                        </span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                          {ui.stageAgeSpan(
                            timing.startAge,
                            endAge,
                            timing.durationYears
                          )}
                        </span>
                        {isElapsed && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                            {ui.stageElapsedBadge}
                          </span>
                        )}
                        {isPartial && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                            {ui.stagePartialBadge(remaining)}
                          </span>
                        )}
                      </label>

                      <div className="flex items-center gap-2 ml-auto">
                        <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                          {ui.stageAnnualCostLabel}
                        </span>
                        <div className="relative w-36">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="1000"
                            min="0"
                            disabled={!checked}
                            value={stageAnnualCosts[key]}
                            onChange={e => updateStageCost(key, e.target.value)}
                            className="input-field font-mono text-right pr-12 py-1.5 text-sm disabled:opacity-50"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-gray-400 pointer-events-none">
                            {ui.currencyUnit}
                            {ui.perYearUnit}
                          </span>
                        </div>
                      </div>
                    </div>

                    {key === 'abroad' && (
                      <div className="mt-2 pt-2 border-t border-gray-200/70 dark:border-gray-800 flex flex-wrap items-center gap-2 pl-6">
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.abroadModeLabel}:
                        </span>
                        {(['undergrad_18', 'grad_22'] as AbroadTrackMode[]).map(
                          mode => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setAbroadMode(mode)}
                              className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                                abroadMode === mode
                                  ? 'bg-pink-500 text-white border-pink-500'
                                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-pink-400'
                              }`}
                            >
                              {mode === 'undergrad_18'
                                ? ui.abroadUndergradLabel
                                : ui.abroadGradLabel}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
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

        {/* Results */}
        {result && (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Demand */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalDemand}
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-1.5">
                  {formatMoney(result.totalEducationDemand)}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {ui.kpiPresentSub(
                    formatCompactMoney(result.totalPresentCost),
                    formatCompactMoney(result.inflationImpact)
                  )}
                </div>
              </div>

              {/* Gap / Surplus at Target Age */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {result.fundingGapAtTarget > 0
                    ? ui.kpiFundingGap
                    : ui.kpiSurplusTitle}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono mt-1.5 ${
                    result.fundingGapAtTarget > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatMoney(
                    result.fundingGapAtTarget > 0
                      ? result.fundingGapAtTarget
                      : result.surplusAtTarget
                  )}
                  {ui.currencyUnit && (
                    <span className="text-xs font-normal text-gray-500 ml-1">
                      {ui.currencyUnit}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {ui.kpiGapSubTargetAge(
                    result.targetAge,
                    formatCompactMoney(result.projectedSavingsAtTarget)
                  )}
                </div>
              </div>

              {/* Recommended Monthly DCA */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiRecommendedMonthly}
                </div>
                <div className="text-2xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400 mt-1.5">
                  {result.recommendedMonthlyContribution === null ? (
                    <span className="text-lg">{ui.kpiImmediateLump}</span>
                  ) : result.alreadyCoveredByExistingGrowth ? (
                    <span className="text-lg text-emerald-600 dark:text-emerald-400">
                      {ui.kpiAlreadyCoveredVal}
                    </span>
                  ) : (
                    <>
                      {formatMoney(result.recommendedMonthlyContribution)}
                      {ui.currencyUnit && (
                        <span className="text-xs font-normal text-gray-500 ml-1">
                          {ui.currencyUnit}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {result.monthlyDifference === null
                    ? ui.kpiImmediateLump
                    : result.monthlyDifference > 0.01
                      ? ui.kpiMonthlyDiffMore(
                          formatCompactMoney(result.monthlyDifference)
                        )
                      : ui.kpiMonthlyDiffLess(
                          formatCompactMoney(Math.abs(result.monthlyDifference))
                        )}
                </div>
              </div>

              {/* Target-Met Age */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiReachedAge}
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono mt-1.5 ${
                    result.isTargetMetOnTime
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {result.alreadyCoveredImmediately
                    ? ui.kpiReachedImmediate
                    : result.targetReachedAge === null
                      ? ui.kpiReachedNever
                      : ui.ageLabel(result.targetReachedAge)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">
                  {result.targetReachedAge === null
                    ? ui.kpiReachedUnreachableSub
                    : result.isTargetMetOnTime
                      ? ui.kpiReachedOnTimeSub(result.targetAge)
                      : ui.kpiReachedLateSub(
                          result.targetAge,
                          String(result.yearsAfterTargetToReach ?? 0)
                        )}
                </div>
              </div>
            </div>

            {/* Conclusion & Compounding Insight */}
            {(() => {
              const msg = ui.conclusionMessages[result.conclusionLevel](result)
              const isGood =
                result.conclusionLevel === 'already_covered' ||
                result.conclusionLevel === 'on_track'
              const isUrgent =
                result.conclusionLevel === 'short_horizon_gap' ||
                result.conclusionLevel === 'major_gap'
              return (
                <div
                  className={`rounded-xl border p-4 space-y-2.5 ${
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
                      <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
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

                  {result.isShortHorizon && (
                    <div className="flex items-start gap-2 pl-7 text-xs text-amber-800 dark:text-amber-300 font-medium">
                      <Clock className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{ui.shortHorizonNote(result.yearsToTarget)}</span>
                    </div>
                  )}

                  {result.compoundComparison && (
                    <div className="flex items-start gap-2 pl-7 pt-1 border-t border-black/5 dark:border-white/10 text-xs text-indigo-800 dark:text-indigo-300">
                      <PiggyBank className="w-4 h-4 flex-shrink-0 mt-0.5 text-indigo-500" />
                      <div>
                        <span className="font-semibold">
                          {ui.compoundTitle}:{' '}
                        </span>
                        {ui.compoundBody(
                          result.compoundComparison.delayYears,
                          result.compoundComparison.delayedStartAge,
                          formatMoney(result.recommendedMonthlyContribution ?? 0),
                          formatMoney(
                            result.compoundComparison.delayedMonthlyRequired ?? 0
                          ),
                          formatMoney(
                            result.compoundComparison.extraMonthlyRequired ?? 0
                          ),
                          formatCompactMoney(
                            result.compoundComparison.extraPrincipalCost ?? 0
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            {/* Curve Chart + Stage Donut */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Cumulative Savings Curve vs Target Line */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.chartTitle}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.chartSubtitle(
                        result.childAge,
                        result.yearlySeries[result.yearlySeries.length - 1]?.age ??
                          result.targetAge
                      )}{' '}
                      · {ui.yAxisWanLabel}
                    </p>
                  </div>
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
                  {result.recommendedMonthlyContribution !== null &&
                    Math.abs(
                      result.recommendedMonthlyContribution -
                        result.monthlyContribution
                    ) > 1 && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-4 h-0.5 border-t-2 border-dashed border-blue-500 inline-block" />
                        {ui.legendRecommendedCurve}
                      </span>
                    )}
                </div>

                <EducationCurveChart
                  series={result.yearlySeries}
                  targetDemand={result.totalEducationDemand}
                  recommendedMonthly={result.recommendedMonthlyContribution}
                  monthlyContribution={result.monthlyContribution}
                  targetAge={result.targetAge}
                  targetReachedAge={result.targetReachedAge}
                  yAxisLabel={ui.yAxisWanLabel}
                  ageTick={ui.ageTick}
                />
              </div>

              {/* Stage Share Donut */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.stageDonutTitle}
                  </h3>
                </div>

                <div className="flex flex-col items-center gap-4">
                  <div className="relative w-44 h-44">
                    <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                      <circle
                        cx="70"
                        cy="70"
                        r="54"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="18"
                        className="text-gray-100 dark:text-gray-800"
                      />
                      {(() => {
                        const circumference = 2 * Math.PI * 54
                        let offset = 0
                        return result.stages
                          .filter(s => s.sharePct > 0)
                          .map(s => {
                            const ratio = s.sharePct / 100
                            const segLen = circumference * ratio
                            const dashArray = `${segLen} ${Math.max(0, circumference - segLen)}`
                            const dashOffset = -offset
                            offset += segLen
                            return (
                              <circle
                                key={s.key}
                                cx="70"
                                cy="70"
                                r="54"
                                fill="none"
                                stroke={STAGE_STYLES[s.key].stroke}
                                strokeWidth="18"
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                              />
                            )
                          })
                      })()}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.stageDonutCenter}
                      </span>
                      <span className="text-sm font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                        {formatCompactMoney(result.totalEducationDemand)}
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-2">
                    {result.stages.map(s => (
                      <div
                        key={s.key}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${STAGE_STYLES[s.key].dot}`}
                          />
                          <span className="font-medium text-gray-700 dark:text-gray-300 truncate">
                            {ui.stageLabels[s.key]}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono flex-shrink-0">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {formatCompactMoney(s.inflatedTotalCost)}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400 w-12 text-right">
                            {s.sharePct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Stage Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.stageTableTitle}
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colStage}
                      </th>
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colAgeYears}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colAnnualNow}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colEntryCost}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colInflatedTotal}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colShare}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.stages.map(s => (
                      <tr
                        key={s.key}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                      >
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-gray-100">
                          <span className="inline-flex items-center gap-2">
                            <span className={STAGE_STYLES[s.key].badge}>
                              {getStageIcon(s.key)}
                            </span>
                            {ui.stageLabels[s.key]}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-gray-600 dark:text-gray-400 font-mono">
                          {s.startAge}–{s.endAge} · {s.remainingYears}y
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {formatMoney(s.currentAnnualCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {s.isFullyElapsed
                            ? '-'
                            : formatMoney(s.entryYearAnnualCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(s.inflatedTotalCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                          {s.sharePct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Yearly Accumulation & Gap Schedule */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.scheduleTitle}
              </h3>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="sticky top-0 bg-white dark:bg-gray-900 z-10">
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colYear}
                      </th>
                      <th className="py-2.5 px-3 text-left font-medium">
                        {ui.colChildAge}
                      </th>
                      <th className="py-2.5 px-3 text-right font-medium">
                        {ui.colAnnualContrib}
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
                          {ui.yearLabel(row.year)}
                        </td>
                        <td className="py-2 px-3 text-xs font-mono text-gray-600 dark:text-gray-400">
                          {ui.ageLabel(row.age)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {formatMoney(row.annualContribution)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          {formatMoney(row.annualInvestmentReturn)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.cumulativeSavings)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono ${
                            row.fundingGap > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {formatMoney(row.fundingGap)}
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
