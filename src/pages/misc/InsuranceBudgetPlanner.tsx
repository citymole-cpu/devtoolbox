import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  ADULT_AGE_GROUPS,
  CHILD_AGE_GROUPS,
  COVERAGE_TYPES,
  INSURANCE_PRESETS,
  parseAndCalculateInsuranceBudget,
  type AdultAgeGroup,
  type BudgetStatusLevel,
  type BudgetTierKey,
  type ChildAgeGroup,
  type CoverageAllocationItem,
  type CoverageType,
  type EarnerMode,
  type InsuranceBudgetErrorCode,
  type InsuranceBudgetResult,
  type InsurancePreset,
} from '../../lib/insuranceBudgetPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  HeartHandshake,
  Info,
  PieChart,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'

const DEFAULT_PRESET = INSURANCE_PRESETS[0]
const QUICK_INCOMES = [0, 150_000, 300_000, 500_000, 1_000_000]

const COVERAGE_COLORS: Record<
  CoverageType,
  { stroke: string; dot: string; badge: string; bar: string }
> = {
  medical: {
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    bar: 'bg-emerald-500',
  },
  accident: {
    stroke: '#0ea5e9',
    dot: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300',
    bar: 'bg-sky-500',
  },
  critical_illness: {
    stroke: '#f97316',
    dot: 'bg-orange-500',
    badge: 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300',
    bar: 'bg-orange-500',
  },
  life: {
    stroke: '#8b5cf6',
    dot: 'bg-violet-500',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
    bar: 'bg-violet-500',
  },
  annuity: {
    stroke: '#ec4899',
    dot: 'bg-pink-500',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300',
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

function formatAmountHelper(valueStr: string, lang: Language): string | null {
  const num = Number(valueStr.trim())
  if (!valueStr.trim() || !Number.isFinite(num) || num <= 0) return null
  if (lang === 'en-US') {
    if (num >= 1_000_000) return `≈ ${(num / 1_000_000).toFixed(2)}M`
    if (num >= 1_000) return `≈ ${(num / 1_000).toFixed(1)}K`
    return null
  }
  if (num >= 10_000) {
    return `≈ ${(num / 10_000).toFixed(2)} 万元`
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
  annualIncomeLabel: string
  annualIncomePlaceholder: string
  earnerModeLabel: string
  earnerModes: Record<EarnerMode, { label: string; hint: string }>
  singleAdultAutoNote: string
  adultCountLabel: string
  adultAgeGroupLabel: string
  adultAgeLabels: Record<AdultAgeGroup, string>
  childCountLabel: string
  childAgeGroupLabel: string
  childAgeLabels: Record<ChildAgeGroup, string>
  childAgeDisabledHint: string
  existingPremiumLabel: string
  existingPremiumPlaceholder: string
  mortgageBalanceLabel: string
  mortgageBalancePlaceholder: string
  coverageSelectionLabel: string
  selectCoreBtn: string
  selectAllBtn: string
  clearSelectionBtn: string
  coverageLabels: Record<CoverageType, { name: string; role: string }>
  perYearUnit: string
  perMonthUnit: string
  kpiRecommendedTitle: string
  kpiRecommendedSub: (rangeMin: string, rangeMax: string, monthly: string) => string
  kpiDoubleTenTitle: string
  kpiDoubleTenSub: (coverageTarget: string) => string
  kpiExistingTitle: string
  kpiExistingRatioZero: string
  kpiExistingSub: (ratioText: string) => string
  kpiGapTitle: string
  kpiOverspendTitle: string
  kpiZeroIncomeStatus: string
  kpiStatusLabels: Record<BudgetStatusLevel, string>
  kpiGapSubRoom: (pct: string) => string
  kpiGapSubOver: (ceiling: string) => string
  rateBreakdownTitle: string
  rateFactorLabels: {
    base: string
    earner: string
    child: string
    age: string
    debt: string
    annuity: string
  }
  allocationSectionTitle: string
  allocationSectionSub: string
  donutCenterLabel: string
  colPriority: string
  colCoverage: string
  colWeight: string
  colAnnualPremium: string
  colMonthlyPremium: string
  colSumAssured: string
  colRoleNote: string
  sumAssuredZeroNote: string
  tierSectionTitle: string
  tierSectionSub: string
  tierLabels: Record<BudgetTierKey, { title: string; focus: string }>
  tierBadgeRecommended: string
  tierRateLabel: string
  tierAnnualLabel: string
  tierMonthlyLabel: string
  tierCoverageLabel: string
  tierMultipleSuffix: (mult: number) => string
  tierGapAdd: (amt: string) => string
  tierGapOver: (amt: string) => string
  adviceSectionTitle: string
  adviceBudgetHeadline: Record<
    BudgetStatusLevel,
    (res: InsuranceBudgetResult) => { title: string; body: string }
  >
  adviceBreadwinnerTitle: string
  adviceBreadwinnerBody: (res: InsuranceBudgetResult) => string
  adviceCoverageTitle: string
  adviceCoverageMissingCore: string
  adviceCoverageMissingLife: (mortgage: string) => string
  adviceCoverageAnnuityFirst: string
  adviceCoverageSenior: string
  adviceCoverageHealthy: string
  adviceReviewTitle: string
  adviceReviewBody: string
  disclaimer: string
  errors: Record<InsuranceBudgetErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '典型家庭场景',
    presetLabels: {
      dual_30w_one_child: { title: '30万双职工一孩', subtitle: '31–45岁 · 房贷100万' },
      single_earner_pillar: { title: '单收入支柱家庭', subtitle: '30万单职工 · 风险集中' },
      young_couple_starter: { title: '青年夫妇刚起步', subtitle: '20万年入 · 房贷50万' },
      midlife_comprehensive: { title: '中产全面规划', subtitle: '60万年入 · 含年金储备' },
    },
    resetBtn: '恢复示例',
    clearBtn: '清空',
    copyReport: '复制规划摘要',
    inputSectionTitle: '家庭收入、成员与保障偏好',
    annualIncomeLabel: '家庭税后年收入（元/年）',
    annualIncomePlaceholder: '如 300000（可填 0 测试无收入场景）',
    earnerModeLabel: '家庭收入来源结构',
    earnerModes: {
      dual: { label: '双职工（多方收入）', hint: '风险分散，基准比例起配' },
      single: { label: '单收入（核心支柱）', hint: '收入集中，建议提高寿险/重疾权重' },
    },
    singleAdultAutoNote: '当前仅 1 位成年人，已自动按单收入家庭测算',
    adultCountLabel: '成年人数量（人）',
    adultAgeGroupLabel: '成年人主要年龄段',
    adultAgeLabels: {
      '18_30': '18–30 岁（青年起步）',
      '31_45': '31–45 岁（家庭支柱期）',
      '46_60': '46–60 岁（中老年过渡）',
      '60_plus': '60 岁以上（高龄防风险）',
    },
    childCountLabel: '孩子数量（人）',
    childAgeGroupLabel: '孩子主要年龄段',
    childAgeLabels: {
      '0_5': '0–5 岁（学龄前）',
      '6_12': '6–12 岁（小学阶段）',
      '13_17': '13–17 岁（中学阶段）',
    },
    childAgeDisabledHint: '孩子数量为 0 时不计入儿童加权',
    existingPremiumLabel: '已有商业保险年保费（元/年）',
    existingPremiumPlaceholder: '无则填 0',
    mortgageBalanceLabel: '家庭负债 / 房贷余额（元）',
    mortgageBalancePlaceholder: '无负债填 0',
    coverageSelectionLabel: '保障偏好（可多选，用于保费与保额分配）',
    selectCoreBtn: '四大基础保障',
    selectAllBtn: '全选',
    clearSelectionBtn: '全不选',
    coverageLabels: {
      medical: { name: '医疗险', role: '报销大额住院/外购药费用，高杠杆兜底' },
      accident: { name: '意外险', role: '覆盖意外身故/伤残/意外医疗，保费低杠杆高' },
      critical_illness: { name: '重疾险', role: '确诊即赔，弥补3–5年收入中断与康复开支' },
      life: { name: '定期寿险', role: '身故/全残赔付，覆盖房贷负债与家庭基本开支' },
      annuity: { name: '年金险/储蓄险', role: '中长期教育/养老现金流规划，需在保障配齐后考虑' },
    },
    perYearUnit: '/年',
    perMonthUnit: '/月',
    kpiRecommendedTitle: '建议年保费预算',
    kpiRecommendedSub: (rangeMin, rangeMax, monthly) =>
      `10%–20% 区间：¥${rangeMin}–¥${rangeMax} · 折合 ¥${monthly}/月`,
    kpiDoubleTenTitle: '双十原则参考基准',
    kpiDoubleTenSub: coverageTarget => `建议核心风险保额目标 ≈ ¥${coverageTarget}（10倍年收入+负债）`,
    kpiExistingTitle: '已有年保费占比',
    kpiExistingRatioZero: '年收入为 0（无法按比例分摊）',
    kpiExistingSub: ratioText => `占家庭年收入 ${ratioText}`,
    kpiGapTitle: '预算剩余空间（缺口）',
    kpiOverspendTitle: '保费已超建议预算',
    kpiZeroIncomeStatus: '无稳定年收入',
    kpiStatusLabels: {
      zero_income: '建议暂缓高额保费',
      over_ceiling: '严重超支（>20%）',
      over_recommended: '略超建议预算',
      balanced: '处于合理区间',
      under_budget: '仍有补充空间',
    },
    kpiGapSubRoom: pct => `距离建议预算还可补充（当前占建议预算 ${pct}%）`,
    kpiGapSubOver: ceiling => `20% 上限为 ¥${ceiling}/年，注意避免挤压日常现金流`,
    rateBreakdownTitle: '建议预算比例构成',
    rateFactorLabels: {
      base: '双十基准',
      earner: '单收入加权',
      child: '子女抚养',
      age: '年龄费率',
      debt: '房贷负债',
      annuity: '年金储备',
    },
    allocationSectionTitle: '各险种建议保费与保额分配',
    allocationSectionSub: '按家庭结构、年龄段与负债动态加权（优先配齐纯保障，再考虑储蓄类）',
    donutCenterLabel: '年预算',
    colPriority: '优先级',
    colCoverage: '险种',
    colWeight: '预算占比',
    colAnnualPremium: '建议年保费',
    colMonthlyPremium: '折合月保费',
    colSumAssured: '建议总保额',
    colRoleNote: '保障定位',
    sumAssuredZeroNote: '年收入为0，按需留存基础医疗',
    tierSectionTitle: '三档预算方案对比（基础 / 均衡 / 全面）',
    tierSectionSub: '不同保费投入比例下的年/月支出、与现有保费差额及总风险保额对比',
    tierLabels: {
      basic: { title: '基础档（10%）', focus: '守住底线：百万医疗 + 意外 + 支柱基础重疾/定寿' },
      balanced: { title: '均衡档（推荐）', focus: '攻守兼备：足额重疾 + 覆盖房贷定寿 + 全家医疗意外' },
      comprehensive: { title: '全面档（20%）', focus: '高配全面：5倍+年收入重疾 + 高保额医疗 + 储蓄/年金' },
    },
    tierBadgeRecommended: '当前推荐',
    tierRateLabel: '占年收入比例',
    tierAnnualLabel: '年保费预算',
    tierMonthlyLabel: '月均支出',
    tierCoverageLabel: '核心风险总保额',
    tierMultipleSuffix: mult => `约 ${mult}× 年收入`,
    tierGapAdd: amt => `可再补 ¥${amt}/年`,
    tierGapOver: amt => `已超出 ¥${amt}/年`,
    adviceSectionTitle: '配置结论与优先级建议',
    adviceBudgetHeadline: {
      zero_income: res => ({
        title: '当前家庭年收入为 0：优先保留现金流与社保，避免新增刚性商业保费',
        body:
          res.existingPremium > 0
            ? `您当前已有年保费 ¥${formatMoney(res.existingPremium)}，在缺乏稳定收入期间会持续消耗储蓄。建议暂停非必要储蓄型保单或评估保费豁免/减额交清，仅靠应急金维持最低成本的百万医疗与意外保障。`
            : '在年收入为 0 的阶段不建议按照收入比例配置长期缴费商业保险。建议先确保城乡居民医保/职工医保不断缴，待收入恢复后再按 10%–20% 区间逐步配置。',
      }),
      over_ceiling: res => ({
        title: `保费严重超支：当前年保费已占年收入 ${res.existingRatioPct}%（超出 20% 警戒线）`,
        body: `现有保费 ¥${formatMoney(res.existingPremium)} 已超出建议预算 ¥${formatMoney(res.overspendAmount)}，且高于年收入 20% 上限（¥${formatMoney(res.budgetMax)}）。过高的固定保费易挤压日常开支与应急储蓄，建议立即梳理现有保单，检查是否存在高保费低保额的返还型/重复险种。`,
      }),
      over_recommended: res => ({
        title: `保费略超建议值：当前支出 ¥${formatMoney(res.existingPremium)}/年（占收入 ${res.existingRatioPct}%）`,
        body: `高于当前家庭结构建议预算 ¥${formatMoney(res.recommendedAnnualBudget)}（超支 ¥${formatMoney(res.overspendAmount)}），虽仍在 20% 上限内，但建议核查保额是否足够覆盖房贷与家庭支柱责任，避免“保费高、保额低”。`,
      }),
      balanced: res => ({
        title: `保费支出健康：当前占年收入 ${res.existingRatioPct}%，处于合理区间`,
        body: `您当前已投入 ¥${formatMoney(res.existingPremium)}/年，距离推荐目标 ¥${formatMoney(res.recommendedAnnualBudget)} 仍有 ¥${formatMoney(res.budgetGap)}/年优化空间，可优先补齐保额偏低的险种。`,
      }),
      under_budget: res => ({
        title: `尚有较大保障空间：当前保费占收入 ${res.existingRatioPct}%（低于 10% 双十基准）`,
        body: `距离推荐预算 ¥${formatMoney(res.recommendedAnnualBudget)}/年 还有 ¥${formatMoney(res.budgetGap)}/年配置空间。建议优先按“医疗 → 意外 → 重疾 → 定期寿险”的顺序为家庭经济支柱补齐保额。`,
      }),
    },
    adviceBreadwinnerTitle: '投保顺序原则：先大人、后小孩；先经济支柱、后其他成员',
    adviceBreadwinnerBody: res => {
      const parts: string[] = []
      if (res.flags.isSingleEarner) {
        parts.push(
          '您的家庭属于单收入结构，全部现金流与房贷还款高度依赖唯一经济支柱，建议将 70% 以上的预算优先投向核心收入贡献者的定期寿险、重疾险与医疗险。'
        )
      } else {
        parts.push(
          '双职工家庭建议按两位成年人的实际收入贡献比例分配保额与预算，核心支柱优先配齐定期寿险与重疾险，再为老人和孩子补充医疗与意外。'
        )
      }
      if (res.flags.hasChildren) {
        parts.push(
          `家有 ${res.input.childCount} 位未成年子女，切忌先给孩子买高额教育金/返还型保险而忽视父母自身保障；孩子优先配“少儿医保 + 百万医疗 + 意外险 + 定期/消费型少儿重疾”即可。`
        )
      }
      if (res.flags.hasMortgage) {
        parts.push(
          `当前尚有房贷余额 ¥${formatCompactMoney(res.input.mortgageBalance)}，建议经济支柱的定期寿险保额不低于未还负债总额，确保极端风险下房产与家庭生活不受影响。`
        )
      }
      return parts.join(' ')
    },
    adviceCoverageTitle: '险种结构核查提示',
    adviceCoverageMissingCore:
      '您未勾选「医疗险」或「意外险」。这两类险种杠杆极高、保费较低，通常是家庭保险最优先配置的底座，建议纳入方案。',
    adviceCoverageMissingLife: mortgage =>
      `家庭仍有房贷余额 ¥${mortgage}，但未选择「定期寿险」。若支柱发生极端风险，房贷偿还可能承压，建议补充足额定期寿险。`,
    adviceCoverageAnnuityFirst:
      '您已勾选「年金险/储蓄险」，但基础医疗或重疾保障尚未勾选。建议遵循“先保障、后理财”，在基础纯保障型险种配齐后再配置年金储备。',
    adviceCoverageSenior:
      '成年人主要年龄段为 60 岁以上：该年龄段重疾险与寿险常存在保费倒挂或健康告知受限情况，预算应向百万医疗险、防癌医疗险及高龄意外险倾斜。',
    adviceCoverageHealthy:
      '当前已勾选的险种覆盖核心风险转移需求，建议重点关注保单的等待期、免赔额、续保条件与健康告知要求。',
    adviceReviewTitle: '定期复核与动态调整提示',
    adviceReviewBody:
      '建议每年或家庭发生重大变化（年收入明显增减、结婚生子、新增或还清房贷、子女升学）时重新测算一次保费预算与保额缺口，避免保障随通胀缩水或保费长期超负荷。',
    disclaimer:
      '免责声明：本计算器基于“双十原则”及常见家庭财务规划经验比例生成参考估算，实际商业保险保费受投保年龄、性别、健康状况、职业类别、保障期限与产品条款影响显著。所有输出仅供预算规划参考，不构成任何保险购买建议、投保要约或核保结论；正式投保前请结合自身情况咨询持牌保险顾问或仔细阅读保险条款。',
    errors: {
      empty_annual_income: '请输入家庭税后年收入（无收入请填 0）。',
      invalid_annual_income: '家庭年收入必须为有效数字。',
      negative_annual_income: '家庭年收入不能为负数。',
      annual_income_out_of_range: '家庭年收入超出允许上限（10 亿元）。',
      empty_adult_count: '请输入成年人数量（至少 1 人）。',
      invalid_adult_count: '成年人数量必须为整数。',
      adult_count_out_of_range: '成年人数量需在 1–10 人之间。',
      empty_child_count: '请输入孩子数量（无子女请填 0）。',
      invalid_child_count: '孩子数量必须为整数。',
      child_count_out_of_range: '孩子数量需在 0–10 人之间。',
      invalid_existing_premium: '已有年保费必须为有效数字。',
      negative_existing_premium: '已有年保费不能为负数。',
      existing_premium_out_of_range: '已有年保费超出允许上限（1 亿元）。',
      invalid_mortgage_balance: '房贷余额必须为有效数字。',
      negative_mortgage_balance: '房贷余额不能为负数。',
      mortgage_balance_out_of_range: '房贷余额超出允许上限（10 亿元）。',
      no_coverage_selected: '请至少勾选 1 种保障险种，以便生成保费与保额分配方案。',
    },
  },
  'en-US': {
    presetsTitle: 'Household Presets',
    presetLabels: {
      dual_30w_one_child: { title: '300K Dual-Income + 1 Child', subtitle: 'Age 31–45 · 1M Mortgage' },
      single_earner_pillar: { title: 'Single-Earner Family', subtitle: '300K Income · Concentrated Risk' },
      young_couple_starter: { title: 'Young Couple Starter', subtitle: '200K Income · 500K Mortgage' },
      midlife_comprehensive: { title: 'Midlife Full Plan', subtitle: '600K Income · Incl. Annuity' },
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Summary',
    inputSectionTitle: 'Income, Household Structure & Coverage Preferences',
    annualIncomeLabel: 'Annual Household Net Income',
    annualIncomePlaceholder: 'e.g. 300000 (enter 0 for zero-income check)',
    earnerModeLabel: 'Income Earner Structure',
    earnerModes: {
      dual: { label: 'Dual Earner', hint: 'Diversified income sources' },
      single: { label: 'Single Earner (Sole Pillar)', hint: 'Higher concentration risk & protection weight' },
    },
    singleAdultAutoNote: 'Automatically treated as single-earner when adult count is 1',
    adultCountLabel: 'Adults',
    adultAgeGroupLabel: 'Primary Adult Age Band',
    adultAgeLabels: {
      '18_30': '18–30 yrs (Early Career)',
      '31_45': '31–45 yrs (Peak Responsibility)',
      '46_60': '46–60 yrs (Pre-Retirement)',
      '60_plus': '60+ yrs (Senior Protection)',
    },
    childCountLabel: 'Children',
    childAgeGroupLabel: 'Primary Child Age Band',
    childAgeLabels: {
      '0_5': '0–5 yrs (Preschool)',
      '6_12': '6–12 yrs (Primary School)',
      '13_17': '13–17 yrs (Secondary School)',
    },
    childAgeDisabledHint: 'Ignored when child count is 0',
    existingPremiumLabel: 'Existing Annual Premium',
    existingPremiumPlaceholder: '0 if none',
    mortgageBalanceLabel: 'Debt / Mortgage Balance',
    mortgageBalancePlaceholder: '0 if debt-free',
    coverageSelectionLabel: 'Coverage Preferences (multi-select for allocation)',
    selectCoreBtn: 'Core 4 Protections',
    selectAllBtn: 'Select All',
    clearSelectionBtn: 'Clear All',
    coverageLabels: {
      medical: { name: 'Medical', role: 'High-leverage inpatient & specialty drug reimbursement' },
      accident: { name: 'Accident', role: 'Low-cost protection for accidental death, disability & ER care' },
      critical_illness: { name: 'Critical Illness', role: 'Lump-sum payout replacing 3–5 years of income during recovery' },
      life: { name: 'Term Life', role: 'Death/disability cover protecting mortgage & dependents' },
      annuity: { name: 'Annuity / Savings', role: 'Long-term education/retirement cashflow after core protection' },
    },
    perYearUnit: '/yr',
    perMonthUnit: '/mo',
    kpiRecommendedTitle: 'Recommended Annual Budget',
    kpiRecommendedSub: (rangeMin, rangeMax, monthly) =>
      `10%–20% band: ${rangeMin}–${rangeMax} · ${monthly}/mo`,
    kpiDoubleTenTitle: 'Double-Ten Rule Benchmark',
    kpiDoubleTenSub: coverageTarget =>
      `Target core risk coverage ≈ ${coverageTarget} (10× income + debt)`,
    kpiExistingTitle: 'Existing Premium Ratio',
    kpiExistingRatioZero: 'Annual income is 0 (ratio unavailable)',
    kpiExistingSub: ratioText => `${ratioText} of annual household income`,
    kpiGapTitle: 'Remaining Budget Room (Gap)',
    kpiOverspendTitle: 'Over Recommended Budget',
    kpiZeroIncomeStatus: 'Zero Income',
    kpiStatusLabels: {
      zero_income: 'Pause Non-Essential Premiums',
      over_ceiling: 'Severely Over (>20%)',
      over_recommended: 'Above Recommended',
      balanced: 'Healthy Range',
      under_budget: 'Room to Expand',
    },
    kpiGapSubRoom: pct => `Room to add toward target (currently ${pct}% of target)`,
    kpiGapSubOver: ceiling => `20% ceiling is ${ceiling}/yr — avoid straining cashflow`,
    rateBreakdownTitle: 'Recommended Rate Composition',
    rateFactorLabels: {
      base: 'Double-Ten Base',
      earner: 'Single-Earner Risk',
      child: 'Dependents',
      age: 'Age Tier',
      debt: 'Mortgage Load',
      annuity: 'Annuity Add-on',
    },
    allocationSectionTitle: 'Coverage Allocation & Suggested Sum Assured',
    allocationSectionSub: 'Weighted dynamically by earner structure, age band, and mortgage balance',
    donutCenterLabel: 'Annual',
    colPriority: 'Priority',
    colCoverage: 'Coverage',
    colWeight: 'Share',
    colAnnualPremium: 'Annual Budget',
    colMonthlyPremium: 'Monthly',
    colSumAssured: 'Target Sum Assured',
    colRoleNote: 'Protection Role',
    sumAssuredZeroNote: 'Zero income — keep minimal medical cover only if affordable',
    tierSectionTitle: 'Budget Tier Comparison (Basic / Balanced / Comprehensive)',
    tierSectionSub: 'Compare annual outlay, gap vs. current premiums, and total risk coverage across tiers',
    tierLabels: {
      basic: { title: 'Basic (10%)', focus: 'Essential floor: Medical + Accident + starter Term Life/CI' },
      balanced: { title: 'Balanced (Recommended)', focus: 'Solid CI + full debt-matched Term Life + family Medical/Accident' },
      comprehensive: { title: 'Comprehensive (20%)', focus: 'High-limit CI (5×) + upgraded Medical + Annuity/Savings' },
    },
    tierBadgeRecommended: 'Recommended',
    tierRateLabel: 'Income Ratio',
    tierAnnualLabel: 'Annual Budget',
    tierMonthlyLabel: 'Monthly Avg',
    tierCoverageLabel: 'Est. Core Coverage',
    tierMultipleSuffix: mult => `~${mult}× income`,
    tierGapAdd: amt => `Add ${amt}/yr`,
    tierGapOver: amt => `Over by ${amt}/yr`,
    adviceSectionTitle: 'Planning Conclusions & Action Priorities',
    adviceBudgetHeadline: {
      zero_income: res => ({
        title: 'Annual Income is 0: Preserve Cashflow & Public Coverage First',
        body:
          res.existingPremium > 0
            ? `You currently pay ${formatMoney(res.existingPremium)}/yr in premiums, which drains savings without active income. Consider pausing savings-type policies or reviewing grace/paid-up options while retaining only low-cost medical and accident cover via emergency funds.`
            : 'When annual income is 0, avoid committing to long-term commercial insurance contracts. Prioritize maintaining statutory health coverage and revisit the 10%–20% budget band once income resumes.',
      }),
      over_ceiling: res => ({
        title: `Severe Overspend: Existing Premiums Take ${res.existingRatioPct}% of Income (>20% Ceiling)`,
        body: `Your existing premium (${formatMoney(res.existingPremium)}/yr) exceeds the recommended budget by ${formatMoney(res.overspendAmount)} and breaches the 20% ceiling (${formatMoney(res.budgetMax)}/yr). Audit policies for overlapping coverage or expensive savings-bundled riders.`,
      }),
      over_recommended: res => ({
        title: `Moderately Over Budget: Spending ${formatMoney(res.existingPremium)}/yr (${res.existingRatioPct}% of Income)`,
        body: `This is ${formatMoney(res.overspendAmount)} above your tailored recommendation (${formatMoney(res.recommendedAnnualBudget)}/yr), though still under the 20% ceiling. Verify that your sum assured adequately covers debt and income replacement.`,
      }),
      balanced: res => ({
        title: `Healthy Budget Level: Currently ${res.existingRatioPct}% of Income`,
        body: `You currently spend ${formatMoney(res.existingPremium)}/yr, leaving ${formatMoney(res.budgetGap)}/yr of room before reaching the ${formatMoney(res.recommendedAnnualBudget)}/yr balanced target.`,
      }),
      under_budget: res => ({
        title: `Coverage Expansion Room: Currently ${res.existingRatioPct}% of Income (<10% Baseline)`,
        body: `You have ${formatMoney(res.budgetGap)}/yr of budget headroom toward your recommended ${formatMoney(res.recommendedAnnualBudget)}/yr target. Prioritize Medical, Accident, Critical Illness, and Term Life for primary earners first.`,
      }),
    },
    adviceBreadwinnerTitle: 'Priority Rule: Breadwinners Before Dependents, Protection Before Savings',
    adviceBreadwinnerBody: res => {
      const parts: string[] = []
      if (res.flags.isSingleEarner) {
        parts.push(
          'Your household relies on a single income stream. Allocate over 70% of your budget to the sole breadwinner’s Term Life, Critical Illness, and Medical coverage before adding secondary policies.'
        )
      } else {
        parts.push(
          'For dual-earner households, size Term Life and Critical Illness proportionally to each earner’s income contribution before adding child or senior policies.'
        )
      }
      if (res.flags.hasChildren) {
        parts.push(
          `With ${res.input.childCount} child(ren), avoid heavy child education/annuity plans until parents’ core risk protection is complete; children typically need only public healthcare + medical + accident + affordable CI.`
        )
      }
      if (res.flags.hasMortgage) {
        parts.push(
          `With ${formatCompactMoney(res.input.mortgageBalance)} in mortgage debt, ensure Term Life sum assured at least covers the outstanding balance.`
        )
      }
      return parts.join(' ')
    },
    adviceCoverageTitle: 'Portfolio Structure Checks',
    adviceCoverageMissingCore:
      'Medical or Accident coverage is unchecked. These two provide the highest risk-transfer leverage per dollar and should usually form the foundation.',
    adviceCoverageMissingLife: mortgage =>
      `You have ${mortgage} in mortgage balance without Term Life selected. Consider adding Term Life so debt obligations do not burden surviving family members.`,
    adviceCoverageAnnuityFirst:
      'Annuity is selected while Medical or Critical Illness is missing. Complete pure protection layers before allocating budget to savings/annuity policies.',
    adviceCoverageSenior:
      'For the 60+ age band, Critical Illness and Term Life often face premium inversion or underwriting limits; focus budget on medical, cancer-care, and senior accident policies.',
    adviceCoverageHealthy:
      'Your selected coverages address core protection layers. Pay close attention to waiting periods, deductibles, guaranteed renewability, and health declarations.',
    adviceReviewTitle: 'Annual Review & Income Adjustment',
    adviceReviewBody:
      'Re-evaluate your insurance budget annually or upon major milestones (income changes, childbirth, new mortgage, or debt payoff) to prevent under-insurance or budget strain.',
    disclaimer:
      'Disclaimer: Calculations are reference estimates based on the Double-Ten Principle and general household financial planning guidelines. Actual premiums depend on age, gender, health underwriting, occupation, policy term, and insurer pricing. This tool does not constitute insurance advice or an offer of coverage.',
    errors: {
      empty_annual_income: 'Please enter annual household income (enter 0 if none).',
      invalid_annual_income: 'Annual income must be a valid number.',
      negative_annual_income: 'Annual income cannot be negative.',
      annual_income_out_of_range: 'Annual income exceeds the maximum limit (1B).',
      empty_adult_count: 'Please enter the number of adults (at least 1).',
      invalid_adult_count: 'Adult count must be an integer.',
      adult_count_out_of_range: 'Adult count must be between 1 and 10.',
      empty_child_count: 'Please enter the number of children (0 if none).',
      invalid_child_count: 'Child count must be an integer.',
      child_count_out_of_range: 'Child count must be between 0 and 10.',
      invalid_existing_premium: 'Existing annual premium must be a valid number.',
      negative_existing_premium: 'Existing annual premium cannot be negative.',
      existing_premium_out_of_range: 'Existing annual premium exceeds the maximum limit.',
      invalid_mortgage_balance: 'Mortgage balance must be a valid number.',
      negative_mortgage_balance: 'Mortgage balance cannot be negative.',
      mortgage_balance_out_of_range: 'Mortgage balance exceeds the maximum limit.',
      no_coverage_selected: 'Please select at least one coverage type to generate an allocation plan.',
    },
  },
  'ja-JP': {
    presetsTitle: 'モデル世帯プリセット',
    presetLabels: {
      dual_30w_one_child: { title: '年収30万 共働き・子1人', subtitle: '31–45歳 · ローン100万' },
      single_earner_pillar: { title: '片働き世帯（大黒柱）', subtitle: '年収30万 · 収入集中型' },
      young_couple_starter: { title: '若手共働き夫婦', subtitle: '年収20万 · ローン50万' },
      midlife_comprehensive: { title: 'ミドル世代総合プラン', subtitle: '年収60万 · 年金保険含む' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    copyReport: '概要をコピー',
    inputSectionTitle: '世帯年収・家族構成・保障ニーズ',
    annualIncomeLabel: '世帯年間手取り収入（/年）',
    annualIncomePlaceholder: '例: 300000（無収入ケースは 0）',
    earnerModeLabel: '世帯の収入構造',
    earnerModes: {
      dual: { label: '共働き（複数収入源）', hint: '収入リスク分散、標準比率ベース' },
      single: { label: '片働き（単独稼ぎ手）', hint: '収入依存度が高く生命・疾病保障を厚めに配分' },
    },
    singleAdultAutoNote: '成人が1名のため自動的に片働き世帯として試算します',
    adultCountLabel: '成人人数（名）',
    adultAgeGroupLabel: '主な成人年齢層',
    adultAgeLabels: {
      '18_30': '18–30歳（若年層）',
      '31_45': '31–45歳（働き盛り）',
      '46_60': '46–60歳（ミドル・シニア移行）',
      '60_plus': '60歳以上（シニア期）',
    },
    childCountLabel: 'お子様人数（名）',
    childAgeGroupLabel: '主な年齢層',
    childAgeLabels: {
      '0_5': '0–5歳（未就学）',
      '6_12': '6–12歳（小学生）',
      '13_17': '13–17歳（中高生）',
    },
    childAgeDisabledHint: 'お子様0名の場合は加算されません',
    existingPremiumLabel: '既存の民間保険 年間保険料（/年）',
    existingPremiumPlaceholder: '未加入は 0',
    mortgageBalanceLabel: '住宅ローン・負債残高',
    mortgageBalancePlaceholder: '負債なしは 0',
    coverageSelectionLabel: '希望保障タイプ（複数選択可・配分算出に使用）',
    selectCoreBtn: '基本4保障',
    selectAllBtn: '全選択',
    clearSelectionBtn: '全解除',
    coverageLabels: {
      medical: { name: '医療保険', role: '高額入院・先進医療・自由診療費のカバー' },
      accident: { name: '傷害保険', role: '低保険料で事故による死亡・後遺障害・通院をカバー' },
      critical_illness: { name: '三大疾病・重疾保険', role: '診断一時金で3〜5年の収入減と療養費を補填' },
      life: { name: '定期生命保険', role: '万一の際のローン返済・遺族生活費を確保' },
      annuity: { name: '個人年金・貯蓄型', role: '基本保障充足後の教育・老後資金づくり' },
    },
    perYearUnit: '/年',
    perMonthUnit: '/月',
    kpiRecommendedTitle: '推奨年間保険料予算',
    kpiRecommendedSub: (rangeMin, rangeMax, monthly) =>
      `10%–20%目安: ${rangeMin}–${rangeMax} · 月額換算 ${monthly}/月`,
    kpiDoubleTenTitle: 'ダブルテン原則の目安',
    kpiDoubleTenSub: coverageTarget =>
      `推奨リスク保障総額 ≈ ${coverageTarget}（年収10倍＋負債）`,
    kpiExistingTitle: '既存保険料の対収入比率',
    kpiExistingRatioZero: '年収が 0 のため比率算出不可',
    kpiExistingSub: ratioText => `世帯年収の ${ratioText}`,
    kpiGapTitle: '予算余力（不足・調整枠）',
    kpiOverspendTitle: '推奨予算を超過',
    kpiZeroIncomeStatus: '収入 0 の状態',
    kpiStatusLabels: {
      zero_income: '高額契約の保留を推奨',
      over_ceiling: '大幅超過（>20%）',
      over_recommended: '推奨水準をやや超過',
      balanced: '適正レンジ内',
      under_budget: '保障追加の余地あり',
    },
    kpiGapSubRoom: pct => `推奨予算まで追加可能（現在 ${pct}% 水準）`,
    kpiGapSubOver: ceiling => `上限20%（${ceiling}/年）を超えないよう見直しを推奨`,
    rateBreakdownTitle: '推奨予算比率の内訳',
    rateFactorLabels: {
      base: '基準10%',
      earner: '片働き加算',
      child: '扶養加算',
      age: '年齢加算',
      debt: 'ローン加算',
      annuity: '年金加算',
    },
    allocationSectionTitle: '保険種類別の推奨保険料と必要保障額',
    allocationSectionSub: '家族構成・年齢層・負債残高に応じて重み付け配分',
    donutCenterLabel: '年間予算',
    colPriority: '優先順',
    colCoverage: '保険種類',
    colWeight: '配分比',
    colAnnualPremium: '年間予算目安',
    colMonthlyPremium: '月額目安',
    colSumAssured: '推奨保障額',
    colRoleNote: '保障の役割',
    sumAssuredZeroNote: '年収0のため最小限の医療保障のみ検討',
    tierSectionTitle: '3段階予算プラン比較（基礎 / バランス / 充実）',
    tierSectionSub: '予算比率ごとの年間・月額負担、既存保険料との差額、総保障額を比較',
    tierLabels: {
      basic: { title: '基礎プラン（10%）', focus: '最低限の防衛：医療＋傷害＋大黒柱の基礎生命/疾病' },
      balanced: { title: 'バランスプラン（推奨）', focus: '標準防衛：十分な重疾＋ローン対応生命＋家族医療/傷害' },
      comprehensive: { title: '充実プラン（20%）', focus: '手厚い保障：高保障重疾＋医療拡充＋個人年金積立' },
    },
    tierBadgeRecommended: '推奨プラン',
    tierRateLabel: '年収比率',
    tierAnnualLabel: '年間予算',
    tierMonthlyLabel: '月額換算',
    tierCoverageLabel: '主要保障総額目安',
    tierMultipleSuffix: mult => `約 ${mult}× 年収`,
    tierGapAdd: amt => `あと ${amt}/年 追加可`,
    tierGapOver: amt => `${amt}/年 超過`,
    adviceSectionTitle: 'プランニング結論と優先順位アドバイス',
    adviceBudgetHeadline: {
      zero_income: res => ({
        title: '世帯年収が 0 です：現金流動性と公的医療保険を最優先してください',
        body:
          res.existingPremium > 0
            ? `現在年間 ${formatMoney(res.existingPremium)} の保険料支出があり、無収入期には貯蓄を圧迫します。貯蓄型保険の払済・減額や見直しを検討し、緊急予備資金の範囲内で低コストな医療・傷害のみ維持することを推奨します。`
            : '収入がない状態での新規長期保険契約は推奨されません。公的医療保険の継続を最優先し、収入回復後に10%〜20%の目安で再設計してください。',
      }),
      over_ceiling: res => ({
        title: `保険料が大幅超過：年収の ${res.existingRatioPct}%（上限20%超）`,
        body: `既存保険料 ${formatMoney(res.existingPremium)}/年は推奨予算を ${formatMoney(res.overspendAmount)} 上回り、上限20%（${formatMoney(res.budgetMax)}/年）も超過しています。重複保障や割高な貯蓄型特約の見直しをおすすめします。`,
      }),
      over_recommended: res => ({
        title: `推奨予算をやや超過：年 ${formatMoney(res.existingPremium)}（年収の ${res.existingRatioPct}%）`,
        body: `推奨額 ${formatMoney(res.recommendedAnnualBudget)}/年を ${formatMoney(res.overspendAmount)} 上回っています。上限20%以内ではありますが、「保険料が高い割に必要保障額が不足」していないか確認しましょう。`,
      }),
      balanced: res => ({
        title: `適正な保険料水準：現在 年収の ${res.existingRatioPct}%`,
        body: `現在の支出は ${formatMoney(res.existingPremium)}/年で、バランス推奨額 ${formatMoney(res.recommendedAnnualBudget)}/年まであと ${formatMoney(res.budgetGap)}/年の調整余地があります。`,
      }),
      under_budget: res => ({
        title: `保障拡充の余地あり：現在 年収の ${res.existingRatioPct}%（基準10%未満）`,
        body: `推奨予算 ${formatMoney(res.recommendedAnnualBudget)}/年まで ${formatMoney(res.budgetGap)}/年の余力があります。家計の稼ぎ手を優先し、医療→傷害→重疾→定期生命の順で整備しましょう。`,
      }),
    },
    adviceBreadwinnerTitle: '加入優先順位：子どもより親、貯蓄よりリスク保障、大黒柱を最優先',
    adviceBreadwinnerBody: res => {
      const parts: string[] = []
      if (res.flags.isSingleEarner) {
        parts.push(
          '片働き世帯のため世帯収入が1名に集中しています。予算の70%以上を大黒柱の定期生命・重疾・医療保障に優先配分してください。'
        )
      } else {
        parts.push(
          '共働き世帯では各パートナーの収入寄与度に応じて生命・重疾保障を配分し、その上で家族の医療・傷害を整えるのが効果的です。'
        )
      }
      if (res.flags.hasChildren) {
        parts.push(
          `お子様が ${res.input.childCount} 名いますが、親の保障が整う前に高額な学資・貯蓄型保険へ偏らないよう注意し、子どもは公的医療＋医療・傷害＋掛け捨て重疾を中心に検討してください。`
        )
      }
      if (res.flags.hasMortgage) {
        parts.push(
          `住宅ローン残高 ${formatCompactMoney(res.input.mortgageBalance)} を考慮し、定期生命保険の保障額は負債残高を下回らない水準を目安にしてください。`
        )
      }
      return parts.join(' ')
    },
    adviceCoverageTitle: '保障構成チェック',
    adviceCoverageMissingCore:
      '「医療保険」または「傷害保険」が未選択です。少額の保険料で大きなリスクに備えられる基本土台のため、優先的な検討をおすすめします。',
    adviceCoverageMissingLife: mortgage =>
      `負債残高 ${mortgage} がありますが「定期生命保険」が未選択です。万一の返済負担を残さないためにも定期生命の組み入れをご検討ください。`,
    adviceCoverageAnnuityFirst:
      '医療または重疾が未選択の状態で「個人年金」が選択されています。純粋なリスク保障を揃えてから貯蓄・年金商品を検討する順序が安全です。',
    adviceCoverageSenior:
      '60歳以上の年齢層では重疾・生命保険の保険料が割高になりやすいため、医療保険・がん保障・シニア向け傷害保険を優先するのが合理的です。',
    adviceCoverageHealthy:
      '選択された保険種目は主要なリスクをバランス良くカバーしています。免責金額・待機期間・更新条件・告知事項もあわせて確認してください。',
    adviceReviewTitle: '定期的な見直しと収入連動のリマインド',
    adviceReviewBody:
      '年に1回、または収入変動・出産・住宅購入・ローン完済などのライフイベント時に再計算し、インフレや家族状況の変化に合わせて保障額と予算を見直しましょう。',
    disclaimer:
      '免責事項：本ツールの試算結果は「ダブルテン原則」および一般的な家計設計の目安に基づく参考値であり、実際の保険料は年齢・性別・健康状態・職業・保険期間・商品約款により異なります。特定の保険商品の勧誘や購入助言を目的としたものではありません。ご契約の際は保険約款をご確認のうえ専門家にご相談ください。',
    errors: {
      empty_annual_income: '世帯年間手取り収入を入力してください（無収入の場合は 0）。',
      invalid_annual_income: '年間収入は有効な数値で入力してください。',
      negative_annual_income: '年間収入はマイナスにできません。',
      annual_income_out_of_range: '年間収入が上限（10億）を超えています。',
      empty_adult_count: '成人人数を入力してください（1名以上）。',
      invalid_adult_count: '成人人数は整数で入力してください。',
      adult_count_out_of_range: '成人人数は 1〜10 名の範囲で入力してください。',
      empty_child_count: 'お子様人数を入力してください（いない場合は 0）。',
      invalid_child_count: 'お子様人数は整数で入力してください。',
      child_count_out_of_range: 'お子様人数は 0〜10 名の範囲で入力してください。',
      invalid_existing_premium: '既存保険料は有効な数値で入力してください。',
      negative_existing_premium: '既存保険料はマイナスにできません。',
      existing_premium_out_of_range: '既存保険料が上限を超えています。',
      invalid_mortgage_balance: 'ローン残高は有効な数値で入力してください。',
      negative_mortgage_balance: 'ローン残高はマイナスにできません。',
      mortgage_balance_out_of_range: 'ローン残高が上限を超えています。',
      no_coverage_selected: '予算配分を算出するには少なくとも 1 つの保障タイプを選択してください。',
    },
  },
}

function AllocationDonutChart({
  allocations,
  totalBudget,
  centerLabel,
  coverageLabels,
}: {
  allocations: CoverageAllocationItem[]
  totalBudget: number
  centerLabel: string
  coverageLabels: Record<CoverageType, { name: string; role: string }>
}) {
  const size = 180
  const strokeWidth = 24
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const center = size / 2

  let cumulativeOffset = 0

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-gray-100 dark:text-gray-800"
          />
          {totalBudget > 0 &&
            allocations.map(item => {
              const segmentLen = (item.weightPct / 100) * circumference
              const dashArray = `${segmentLen} ${circumference - segmentLen}`
              const dashOffset = -cumulativeOffset
              cumulativeOffset += segmentLen
              return (
                <circle
                  key={item.type}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={COVERAGE_COLORS[item.type].stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                />
              )
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[11px] text-gray-500 dark:text-gray-400">{centerLabel}</span>
          <span className="text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
            ¥{formatCompactMoney(totalBudget)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {allocations.map(item => (
          <div key={item.type} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
                <span className={`w-2.5 h-2.5 rounded-full ${COVERAGE_COLORS[item.type].dot}`} />
                {coverageLabels[item.type].name}
              </span>
              <span className="font-mono text-gray-700 dark:text-gray-300">
                ¥{formatCompactMoney(item.annualPremium)} ({item.weightPct.toFixed(1)}%)
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className={`h-full rounded-full ${COVERAGE_COLORS[item.type].bar}`}
                style={{ width: `${Math.min(100, Math.max(2, item.weightPct))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function InsuranceBudgetPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [annualIncome, setAnnualIncome] = useState<string>(String(DEFAULT_PRESET.annualIncome))
  const [earnerMode, setEarnerMode] = useState<EarnerMode>(DEFAULT_PRESET.earnerMode)
  const [adultCount, setAdultCount] = useState<string>(String(DEFAULT_PRESET.adultCount))
  const [adultAgeGroup, setAdultAgeGroup] = useState<AdultAgeGroup>(DEFAULT_PRESET.adultAgeGroup)
  const [childCount, setChildCount] = useState<string>(String(DEFAULT_PRESET.childCount))
  const [childAgeGroup, setChildAgeGroup] = useState<ChildAgeGroup>(DEFAULT_PRESET.childAgeGroup)
  const [existingPremium, setExistingPremium] = useState<string>(
    String(DEFAULT_PRESET.existingPremium)
  )
  const [mortgageBalance, setMortgageBalance] = useState<string>(
    String(DEFAULT_PRESET.mortgageBalance)
  )
  const [selectedCoverages, setSelectedCoverages] = useState<CoverageType[]>(
    DEFAULT_PRESET.selectedCoverages
  )

  function applyPreset(preset: InsurancePreset) {
    setAnnualIncome(String(preset.annualIncome))
    setEarnerMode(preset.earnerMode)
    setAdultCount(String(preset.adultCount))
    setAdultAgeGroup(preset.adultAgeGroup)
    setChildCount(String(preset.childCount))
    setChildAgeGroup(preset.childAgeGroup)
    setExistingPremium(String(preset.existingPremium))
    setMortgageBalance(String(preset.mortgageBalance))
    setSelectedCoverages(preset.selectedCoverages)
  }

  function handleReset() {
    applyPreset(DEFAULT_PRESET)
  }

  function handleClear() {
    setAnnualIncome('')
    setEarnerMode('dual')
    setAdultCount('2')
    setAdultAgeGroup('31_45')
    setChildCount('0')
    setChildAgeGroup('0_5')
    setExistingPremium('0')
    setMortgageBalance('0')
    setSelectedCoverages(['medical', 'accident', 'critical_illness', 'life'])
  }

  function toggleCoverage(type: CoverageType) {
    setSelectedCoverages(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    )
  }

  const outcome = useMemo(
    () =>
      parseAndCalculateInsuranceBudget({
        annualIncome,
        earnerMode,
        adultCount,
        adultAgeGroup,
        childCount,
        childAgeGroup,
        existingPremium,
        mortgageBalance,
        selectedCoverages,
      }),
    [
      annualIncome,
      earnerMode,
      adultCount,
      adultAgeGroup,
      childCount,
      childAgeGroup,
      existingPremium,
      mortgageBalance,
      selectedCoverages,
    ]
  )

  const parsedAdultNum = Number(adultCount.trim())
  const isSingleAdultForced = Number.isInteger(parsedAdultNum) && parsedAdultNum === 1
  const parsedChildNum = Number(childCount.trim())
  const hasZeroChildren = Number.isInteger(parsedChildNum) && parsedChildNum === 0

  const result = 'data' in outcome ? outcome.data : null
  const errorMessages = 'errors' in outcome ? outcome.errors.map(code => ui.errors[code]) : []

  const incomeHint = formatAmountHelper(annualIncome, language)
  const existingHint = formatAmountHelper(existingPremium, language)
  const mortgageHint = formatAmountHelper(mortgageBalance, language)

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `${ui.kpiRecommendedTitle}: ¥${formatMoney(result.recommendedAnnualBudget)}${ui.perYearUnit} (${result.recommendedRatePct}%)`,
      `${ui.kpiDoubleTenTitle}: ¥${formatMoney(result.doubleTenBaseline)}${ui.perYearUnit} / ¥${formatCompactMoney(result.doubleTenCoverageTarget)}`,
      `${ui.kpiExistingTitle}: ¥${formatMoney(result.existingPremium)}${ui.perYearUnit} (${result.existingRatioPct !== null ? `${result.existingRatioPct}%` : '-'})`,
      ...result.allocations.map(
        a =>
          `- ${ui.coverageLabels[a.type].name}: ¥${formatMoney(a.annualPremium)}${ui.perYearUnit} (${a.weightPct.toFixed(1)}%) | ${ui.colSumAssured}: ¥${formatCompactMoney(a.recommendedSumAssured)}`
      ),
    ]
    return lines.join('\n')
  }, [result, ui])

  const statusBadgeClass = (status: BudgetStatusLevel) => {
    switch (status) {
      case 'over_ceiling':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
      case 'over_recommended':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
      case 'zero_income':
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
      case 'balanced':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
      case 'under_budget':
        return 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
    }
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              {ui.presetsTitle}:
            </span>
            {INSURANCE_PRESETS.map(preset => {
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

        {/* Input Panel */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputSectionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Annual Household Income */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.annualIncomeLabel}
                </label>
              </div>
              <input
                type="number"
                inputMode="decimal"
                step="10000"
                min="0"
                value={annualIncome}
                onChange={e => setAnnualIncome(e.target.value)}
                placeholder={ui.annualIncomePlaceholder}
                className="input-field font-mono"
              />
              <div className="flex flex-wrap items-center justify-between gap-1 mt-1.5">
                <div className="flex flex-wrap gap-1">
                  {QUICK_INCOMES.map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAnnualIncome(String(val))}
                      className={`px-1.5 py-0.5 text-[11px] rounded border transition-colors ${
                        annualIncome === String(val)
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400'
                      }`}
                    >
                      {val === 0
                        ? '0'
                        : language === 'en-US'
                          ? `${val / 1000}K`
                          : `${val / 10000}万`}
                    </button>
                  ))}
                </div>
                {incomeHint && (
                  <span className="text-[11px] text-gray-400 font-mono">{incomeHint}</span>
                )}
              </div>
            </div>

            {/* Existing Annual Premium */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.existingPremiumLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="1000"
                min="0"
                value={existingPremium}
                onChange={e => setExistingPremium(e.target.value)}
                placeholder={ui.existingPremiumPlaceholder}
                className="input-field font-mono"
              />
              {existingHint && (
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 font-mono">
                  {existingHint}
                </p>
              )}
            </div>

            {/* Mortgage Balance */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.mortgageBalanceLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="50000"
                min="0"
                value={mortgageBalance}
                onChange={e => setMortgageBalance(e.target.value)}
                placeholder={ui.mortgageBalancePlaceholder}
                className="input-field font-mono"
              />
              {mortgageHint && (
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 font-mono">
                  {mortgageHint}
                </p>
              )}
            </div>

            {/* Earner Mode */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.earnerModeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['dual', 'single'] as EarnerMode[]).map(mode => {
                  const effectiveSelected = isSingleAdultForced
                    ? mode === 'single'
                    : earnerMode === mode
                  const disabled = isSingleAdultForced && mode === 'dual'
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={disabled}
                      onClick={() => setEarnerMode(mode)}
                      className={`p-2 text-left rounded-lg border transition-colors ${
                        disabled
                          ? 'opacity-45 cursor-not-allowed border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900'
                          : effectiveSelected
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-orange-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {ui.earnerModes[mode].label}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-tight">
                        {ui.earnerModes[mode].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
              {isSingleAdultForced && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                  {ui.singleAdultAutoNote}
                </p>
              )}
            </div>

            {/* Adults Count & Age Group */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.adultCountLabel}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="1"
                  max="10"
                  value={adultCount}
                  onChange={e => setAdultCount(e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.adultAgeGroupLabel}
                </label>
                <select
                  value={adultAgeGroup}
                  onChange={e => setAdultAgeGroup(e.target.value as AdultAgeGroup)}
                  className="input-field text-xs"
                >
                  {ADULT_AGE_GROUPS.map(g => (
                    <option key={g} value={g}>
                      {ui.adultAgeLabels[g]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Children Count & Age Group */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.childCountLabel}
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min="0"
                  max="10"
                  value={childCount}
                  onChange={e => setChildCount(e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.childAgeGroupLabel}
                </label>
                <select
                  value={childAgeGroup}
                  disabled={hasZeroChildren}
                  onChange={e => setChildAgeGroup(e.target.value as ChildAgeGroup)}
                  className="input-field text-xs disabled:opacity-50"
                >
                  {CHILD_AGE_GROUPS.map(g => (
                    <option key={g} value={g}>
                      {ui.childAgeLabels[g]}
                    </option>
                  ))}
                </select>
                {hasZeroChildren && (
                  <p className="text-[10px] text-gray-400 mt-1">{ui.childAgeDisabledHint}</p>
                )}
              </div>
            </div>
          </div>

          {/* Coverage Preferences Multi-select */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-orange-500" />
                {ui.coverageSelectionLabel}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCoverages(['medical', 'accident', 'critical_illness', 'life'])
                  }
                  className="px-2 py-0.5 text-[11px] rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400 transition-colors"
                >
                  {ui.selectCoreBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCoverages([...COVERAGE_TYPES])}
                  className="px-2 py-0.5 text-[11px] rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-orange-400 transition-colors"
                >
                  {ui.selectAllBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCoverages([])}
                  className="px-2 py-0.5 text-[11px] rounded border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-rose-400 transition-colors"
                >
                  {ui.clearSelectionBtn}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {COVERAGE_TYPES.map(type => {
                const active = selectedCoverages.includes(type)
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleCoverage(type)}
                    className={`p-3 text-left rounded-xl border transition-all ${
                      active
                        ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 shadow-sm'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 hover:border-orange-300 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-900 dark:text-gray-100">
                        <span className={`w-2 h-2 rounded-full ${COVERAGE_COLORS[type].dot}`} />
                        {ui.coverageLabels[type].name}
                      </span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold ${
                          active
                            ? 'bg-orange-500 text-white'
                            : 'border border-gray-300 dark:border-gray-600 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                      {ui.coverageLabels[type].role}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Validation Error Banner */}
        {errorMessages.length > 0 && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <ul className="space-y-1">
              {errorMessages.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Main Results */}
        {result && (
          <>
            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Recommended Annual Budget */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiRecommendedTitle}
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-mono font-semibold rounded-full bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300">
                    {result.recommendedRatePct}%
                  </span>
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatCompactMoney(result.recommendedAnnualBudget)}
                  <span className="text-xs font-normal text-gray-400 ml-1">{ui.perYearUnit}</span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiRecommendedSub(
                    formatCompactMoney(result.budgetMin),
                    formatCompactMoney(result.budgetMax),
                    formatCompactMoney(result.recommendedMonthlyBudget)
                  )}
                </p>
              </div>

              {/* Double-Ten Benchmark */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiDoubleTenTitle}
                  </span>
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatCompactMoney(result.doubleTenBaseline)}
                  <span className="text-xs font-normal text-gray-400 ml-1">{ui.perYearUnit}</span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiDoubleTenSub(formatCompactMoney(result.doubleTenCoverageTarget))}
                </p>
              </div>

              {/* Existing Premium & Ratio */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiExistingTitle}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${statusBadgeClass(
                      result.budgetStatus
                    )}`}
                  >
                    {ui.kpiStatusLabels[result.budgetStatus]}
                  </span>
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.existingRatioPct !== null ? `${result.existingRatioPct}%` : '—'}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.existingRatioPct !== null
                    ? `${ui.kpiExistingSub(`${result.existingRatioPct}%`)} (¥${formatCompactMoney(result.existingPremium)}${ui.perYearUnit})`
                    : ui.kpiExistingRatioZero}
                </p>
              </div>

              {/* Gap or Overspend */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {result.isOverRecommended ? ui.kpiOverspendTitle : ui.kpiGapTitle}
                  </span>
                  {result.isOverRecommended ? (
                    <ShieldAlert className="w-4 h-4 text-rose-500" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-sky-500" />
                  )}
                </div>
                <div
                  className={`text-2xl font-bold font-mono ${
                    result.isOverRecommended
                      ? 'text-rose-600 dark:text-rose-400'
                      : result.budgetGap === 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  {result.isOverRecommended
                    ? `+¥${formatCompactMoney(result.overspendAmount)}`
                    : `¥${formatCompactMoney(result.budgetGap)}`}
                  <span className="text-xs font-normal text-gray-400 ml-1">{ui.perYearUnit}</span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.flags.hasZeroIncome
                    ? ui.kpiZeroIncomeStatus
                    : result.isOverRecommended
                      ? ui.kpiGapSubOver(formatCompactMoney(result.budgetMax))
                      : ui.kpiGapSubRoom(
                          result.recommendedAnnualBudget > 0
                            ? ((result.existingPremium / result.recommendedAnnualBudget) * 100).toFixed(
                                1
                              )
                            : '0.0'
                        )}
                </p>
              </div>
            </div>

            {/* Rate Breakdown Pills */}
            {!result.flags.hasZeroIncome && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-gray-600 dark:text-gray-400 mr-1">
                  {ui.rateBreakdownTitle}:
                </span>
                <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-gray-700 dark:text-gray-300">
                  {ui.rateFactorLabels.base} {result.rateBreakdown.basePct}%
                </span>
                {result.rateBreakdown.earnerPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-orange-50 dark:bg-orange-950/40 font-mono text-orange-700 dark:text-orange-300">
                    +{ui.rateFactorLabels.earner} {result.rateBreakdown.earnerPct}%
                  </span>
                )}
                {result.rateBreakdown.childPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/40 font-mono text-sky-700 dark:text-sky-300">
                    +{ui.rateFactorLabels.child} {result.rateBreakdown.childPct}%
                  </span>
                )}
                {result.rateBreakdown.agePct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-violet-50 dark:bg-violet-950/40 font-mono text-violet-700 dark:text-violet-300">
                    +{ui.rateFactorLabels.age} {result.rateBreakdown.agePct}%
                  </span>
                )}
                {result.rateBreakdown.debtPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 font-mono text-amber-700 dark:text-amber-300">
                    +{ui.rateFactorLabels.debt} {result.rateBreakdown.debtPct}%
                  </span>
                )}
                {result.rateBreakdown.annuityPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-pink-50 dark:bg-pink-950/40 font-mono text-pink-700 dark:text-pink-300">
                    +{ui.rateFactorLabels.annuity} {result.rateBreakdown.annuityPct}%
                  </span>
                )}
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100 ml-auto">
                  = {result.recommendedRatePct}%
                </span>
              </div>
            )}

            {/* Allocation Chart + Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.allocationSectionTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.allocationSectionSub}
                </p>
              </div>

              <AllocationDonutChart
                allocations={result.allocations}
                totalBudget={result.recommendedAnnualBudget}
                centerLabel={ui.donutCenterLabel}
                coverageLabels={ui.coverageLabels}
              />

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colPriority}</th>
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colCoverage}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colWeight}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colAnnualPremium}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colMonthlyPremium}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colSumAssured}</th>
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colRoleNote}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.allocations.map(item => (
                      <tr
                        key={item.type}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                      >
                        <td className="py-2.5 px-3 font-mono text-xs text-gray-500">
                          #{item.priorityOrder}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${COVERAGE_COLORS[item.type].badge}`}
                          >
                            {ui.coverageLabels[item.type].name}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {item.weightPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(item.annualPremium)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                          ¥{formatMoney(item.monthlyPremium)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          {item.recommendedSumAssured > 0
                            ? `¥${formatCompactMoney(item.recommendedSumAssured)}`
                            : ui.sumAssuredZeroNote}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-gray-500 dark:text-gray-400">
                          {ui.coverageLabels[item.type].role}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3-Tier Budget Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.tierSectionTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.tierSectionSub}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {result.tierComparisons.map(tier => (
                  <div
                    key={tier.tier}
                    className={`rounded-xl border p-4 space-y-3 ${
                      tier.isRecommendedTier
                        ? 'border-orange-500 bg-orange-50/40 dark:bg-orange-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-800/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.tierLabels[tier.tier].title}
                      </span>
                      {tier.isRecommendedTier && (
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-orange-500 text-white">
                          {ui.tierBadgeRecommended}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      {ui.tierLabels[tier.tier].focus}
                    </p>
                    <div className="space-y-1.5 pt-2 border-t border-gray-200/70 dark:border-gray-800 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">{ui.tierRateLabel}</span>
                        <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {tier.ratePct}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">{ui.tierAnnualLabel}</span>
                        <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatCompactMoney(tier.annualBudget)}
                          {ui.perYearUnit}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">
                          {ui.tierMonthlyLabel}
                        </span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">
                          ¥{formatCompactMoney(tier.monthlyBudget)}
                          {ui.perMonthUnit}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">
                          {ui.tierCoverageLabel}
                        </span>
                        <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                          ¥{formatCompactMoney(tier.estimatedCoverageTotal)}
                          {tier.coverageMultiple !== null && (
                            <span className="text-[10px] font-normal text-gray-400 ml-1">
                              ({ui.tierMultipleSuffix(tier.coverageMultiple)})
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                    <div
                      className={`text-[11px] font-mono font-medium pt-1 ${
                        tier.isOverExisting
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {tier.isOverExisting
                        ? ui.tierGapOver(formatCompactMoney(-tier.gapToExisting))
                        : ui.tierGapAdd(formatCompactMoney(tier.gapToExisting))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Conclusions & Recommendations */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.adviceSectionTitle}
                </h3>
              </div>

              {/* Budget Headline */}
              {(() => {
                const msg = ui.adviceBudgetHeadline[result.budgetStatus](result)
                const isWarn =
                  result.budgetStatus === 'over_ceiling' ||
                  result.budgetStatus === 'over_recommended' ||
                  result.budgetStatus === 'zero_income'
                return (
                  <div
                    className={`p-4 rounded-xl border flex items-start gap-3 ${
                      result.budgetStatus === 'over_ceiling'
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30'
                        : isWarn
                          ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30'
                          : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30'
                    }`}
                  >
                    {isWarn ? (
                      <AlertTriangle
                        className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                          result.budgetStatus === 'over_ceiling'
                            ? 'text-rose-500'
                            : 'text-amber-500'
                        }`}
                      />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-500" />
                    )}
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {msg.title}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                        {msg.body}
                      </p>
                    </div>
                  </div>
                )
              })()}

              {/* Priority & Structure Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 space-y-1.5">
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.adviceBreadwinnerTitle}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {ui.adviceBreadwinnerBody(result)}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 space-y-1.5">
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.adviceCoverageTitle}
                  </div>
                  <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {result.flags.missingCoreMedicalOrAccident && (
                      <li>• {ui.adviceCoverageMissingCore}</li>
                    )}
                    {result.flags.missingTermLifeWithMortgage && (
                      <li>
                        •{' '}
                        {ui.adviceCoverageMissingLife(
                          formatCompactMoney(result.input.mortgageBalance)
                        )}
                      </li>
                    )}
                    {result.flags.hasAnnuityWithoutCore && (
                      <li>• {ui.adviceCoverageAnnuityFirst}</li>
                    )}
                    {result.flags.seniorAgeCaution && <li>• {ui.adviceCoverageSenior}</li>}
                    {!result.flags.missingCoreMedicalOrAccident &&
                      !result.flags.missingTermLifeWithMortgage &&
                      !result.flags.hasAnnuityWithoutCore &&
                      !result.flags.seniorAgeCaution && <li>• {ui.adviceCoverageHealthy}</li>}
                  </ul>
                </div>

                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 space-y-1.5">
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.adviceReviewTitle}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {ui.adviceReviewBody}
                  </p>
                </div>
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
