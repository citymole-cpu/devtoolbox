import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculatePension,
  type ContributionTier,
  type PensionErrorCode,
} from '../../lib/pensionCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CalendarClock,
  Info,
  Landmark,
  Percent,
  PiggyBank,
  Scale,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react'

interface PensionPreset {
  id: string
  currentAge: string
  retirementAge: string
  monthlySalary: string
  socialAvgSalary: string
  contributionYears: string
  personalAccountBalance: string
  contributionTier: ContributionTier
  label: Record<Language, string>
}

const PENSION_PRESETS: PensionPreset[] = [
  {
    id: 'standard-60',
    currentAge: '35',
    retirementAge: '60',
    monthlySalary: '12000',
    socialAvgSalary: '9000',
    contributionYears: '25',
    personalAccountBalance: '139000',
    contributionTier: 'auto',
    label: {
      'zh-CN': '60岁标准退休（25年/自动档）',
      'en-US': 'Age 60 Standard (25 yrs / Auto)',
      'ja-JP': '60歳標準退職（25年・自動）',
    },
  },
  {
    id: 'retire-55',
    currentAge: '40',
    retirementAge: '55',
    monthlySalary: '10000',
    socialAvgSalary: '8500',
    contributionYears: '25',
    personalAccountBalance: '170000',
    contributionTier: '1.0',
    label: {
      'zh-CN': '55岁退休（170个月计发）',
      'en-US': 'Age 55 Retirement (170 mos)',
      'ja-JP': '55歳退職（170ヶ月支給）',
    },
  },
  {
    id: 'min-15y',
    currentAge: '45',
    retirementAge: '60',
    monthlySalary: '8000',
    socialAvgSalary: '8000',
    contributionYears: '15',
    personalAccountBalance: '60000',
    contributionTier: '0.8',
    label: {
      'zh-CN': '15年最低缴费边界（0.8档）',
      'en-US': '15-Yr Min Boundary (0.8 Tier)',
      'ja-JP': '15年最低納付境界（0.8区分）',
    },
  },
  {
    id: 'high-tier',
    currentAge: '30',
    retirementAge: '60',
    monthlySalary: '25000',
    socialAvgSalary: '10000',
    contributionYears: '35',
    personalAccountBalance: '360000',
    contributionTier: '2.0',
    label: {
      'zh-CN': '长缴费高档位（35年/200%档）',
      'en-US': 'Long Tenure High Tier (35 yrs / 2.0)',
      'ja-JP': '長期・高区分（35年・200%）',
    },
  },
]

const TIER_OPTIONS: Array<{
  value: ContributionTier
  label: Record<Language, string>
  short: Record<Language, string>
}> = [
  {
    value: 'auto',
    label: {
      'zh-CN': '按工资/社平自动折算（0.6–3.0）',
      'en-US': 'Auto from Salary / Avg Wage (0.6–3.0)',
      'ja-JP': '給与/平均賃金から自動算出（0.6–3.0）',
    },
    short: {
      'zh-CN': '自动折算',
      'en-US': 'Auto',
      'ja-JP': '自動',
    },
  },
  {
    value: '0.6',
    label: { 'zh-CN': '60% 最低档（0.6）', 'en-US': '60% Floor (0.6)', 'ja-JP': '60% 下限（0.6）' },
    short: { 'zh-CN': '0.6档', 'en-US': '0.6', 'ja-JP': '0.6' },
  },
  {
    value: '0.8',
    label: { 'zh-CN': '80% 档（0.8）', 'en-US': '80% Tier (0.8)', 'ja-JP': '80% 区分（0.8）' },
    short: { 'zh-CN': '0.8档', 'en-US': '0.8', 'ja-JP': '0.8' },
  },
  {
    value: '1.0',
    label: { 'zh-CN': '100% 标准档（1.0）', 'en-US': '100% Standard (1.0)', 'ja-JP': '100% 標準（1.0）' },
    short: { 'zh-CN': '1.0档', 'en-US': '1.0', 'ja-JP': '1.0' },
  },
  {
    value: '1.5',
    label: { 'zh-CN': '150% 档（1.5）', 'en-US': '150% Tier (1.5)', 'ja-JP': '150% 区分（1.5）' },
    short: { 'zh-CN': '1.5档', 'en-US': '1.5', 'ja-JP': '1.5' },
  },
  {
    value: '2.0',
    label: { 'zh-CN': '200% 档（2.0）', 'en-US': '200% Tier (2.0)', 'ja-JP': '200% 区分（2.0）' },
    short: { 'zh-CN': '2.0档', 'en-US': '2.0', 'ja-JP': '2.0' },
  },
  {
    value: '3.0',
    label: { 'zh-CN': '300% 封顶档（3.0）', 'en-US': '300% Cap (3.0)', 'ja-JP': '300% 上限（3.0）' },
    short: { 'zh-CN': '3.0档', 'en-US': '3.0', 'ja-JP': '3.0' },
  },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatTrim(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

interface UiText {
  presetsTitle: string
  copyResult: string
  clear: string
  inputTitle: string
  currentAgeLabel: string
  currentAgePlaceholder: string
  retirementAgeLabel: string
  retirementAgePlaceholder: string
  monthlySalaryLabel: string
  monthlySalaryPlaceholder: string
  socialAvgSalaryLabel: string
  socialAvgSalaryPlaceholder: string
  contributionYearsLabel: string
  contributionYearsPlaceholder: string
  personalAccountLabel: string
  personalAccountPlaceholder: string
  personalAccountHint: string
  tierLabel: string
  tierHintAuto: (raw: string, used: string) => string
  tierHintFixed: (used: string) => string
  minYearsWarning: (years: number) => string
  monthlyPensionTitle: string
  annualPensionLabel: string
  replacementRateTitle: string
  replacementRateFormula: string
  replacementLevelHigh: string
  replacementLevelMid: string
  replacementLevelLow: string
  basicPensionTitle: string
  personalPensionTitle: string
  shareLabel: (pct: string) => string
  compositionTitle: string
  detailTitle: string
  detailIndex: string
  detailPayoutMonths: string
  detailPayoutRefNote: string
  detailYearsToRetire: string
  detailClampedNote: (usedAge: number) => string
  monthsUnit: string
  yearsUnit: string
  comparisonTitle: string
  comparisonNote: string
  colScenario: string
  colRetireAge: string
  colYears: string
  colPayoutMonths: string
  colBasic: string
  colPersonal: string
  colMonthlyTotal: string
  colAnnualTotal: string
  colReplacement: string
  colDelta: string
  scenarioEarly: string
  scenarioPlanned: string
  scenarioDelayed: string
  ineligibleShort: string
  baselineTag: string
  emptyHint: string
  disclaimer: string
  errors: Record<PensionErrorCode, string>
  copySummary: (params: {
    currentAge: string
    retirementAge: string
    monthlySalary: string
    socialAvgSalary: string
    contributionYears: string
    personalAccount: string
    indexStr: string
    payoutMonths: number
    basicMonthly: string
    personalMonthly: string
    totalMonthly: string
    totalAnnual: string
    replacementRate: string
    comparisonLines: string[]
  }) => string
}

const UI_TEXT: Record<Language, UiText> = {
  'zh-CN': {
    presetsTitle: '快捷场景',
    copyResult: '复制测算结果',
    clear: '清空',
    inputTitle: '参保与工资参数',
    currentAgeLabel: '当前年龄（岁）',
    currentAgePlaceholder: '例如 35',
    retirementAgeLabel: '计划退休年龄（岁）',
    retirementAgePlaceholder: '例如 60',
    monthlySalaryLabel: '本人月平均工资（元）',
    monthlySalaryPlaceholder: '例如 12000',
    socialAvgSalaryLabel: '当地社会平均工资（元/月）',
    socialAvgSalaryPlaceholder: '例如 9000',
    contributionYearsLabel: '累计缴费年限（年）',
    contributionYearsPlaceholder: '例如 25',
    personalAccountLabel: '个人账户余额（元）',
    personalAccountPlaceholder: '例如 139000（可填 0）',
    personalAccountHint: '退休时个人账户累计储存额（可填 0 测算纯基础养老金）',
    tierLabel: '缴费档位（平均缴费指数）',
    tierHintAuto: (raw, used) => `工资/社平 = ${raw}，折算缴费指数（限 0.6–3.0）：${used}`,
    tierHintFixed: used => `已选固定缴费档位，本人平均缴费指数 = ${used}`,
    minYearsWarning: years =>
      `当前缴费年限为 ${years} 年，低于现行通常要求的 15 年最低领取年限；下方仍按公式给出数学参考估算，实际领取资格以社保部门审核为准。`,
    monthlyPensionTitle: '预估每月可领养老金',
    annualPensionLabel: '折合年领养老金',
    replacementRateTitle: '养老金替代率',
    replacementRateFormula: '月领养老金 ÷ 退休前月工资',
    replacementLevelHigh: '替代率较高（≥70%），退休生活保障较充裕',
    replacementLevelMid: '替代率中等（45%–70%），建议适当搭配补充养老储蓄',
    replacementLevelLow: '替代率偏低（<45%），建议延长缴费年限或增加商业/个人养老金储备',
    basicPensionTitle: '基础养老金（月领）',
    personalPensionTitle: '个人账户养老金（月领）',
    shareLabel: pct => `占总额 ${pct}%`,
    compositionTitle: '养老金构成占比',
    detailTitle: '核心测算指标',
    detailIndex: '本人平均缴费指数',
    detailPayoutMonths: '个人账户计发月数',
    detailPayoutRefNote: '参考值：60岁 139 个月 / 55岁 170 个月 / 50岁 195 个月',
    detailYearsToRetire: '距离计划退休',
    detailClampedNote: usedAge => `（注：按 ${usedAge} 岁标准计发月数表边界值参考）`,
    monthsUnit: '个月',
    yearsUnit: '年',
    comparisonTitle: '不同退休年龄对比（提前 / 延迟 5 年）',
    comparisonNote: '说明：对比场景假设缴费年限随退休年龄同步增减 5 年，个人账户按当前填入余额 ÷ 对应计发月数测算。',
    colScenario: '退休方案',
    colRetireAge: '退休年龄',
    colYears: '缴费年限',
    colPayoutMonths: '计发月数',
    colBasic: '基础养老金/月',
    colPersonal: '个人账户/月',
    colMonthlyTotal: '月领合计',
    colAnnualTotal: '年领合计',
    colReplacement: '替代率',
    colDelta: '较原计划月差额',
    scenarioEarly: '提前 5 年退休',
    scenarioPlanned: '按计划退休',
    scenarioDelayed: '延迟 5 年退休',
    ineligibleShort: '早于当前年龄',
    baselineTag: '基准',
    emptyHint: '请输入年龄、工资、缴费年限与个人账户余额，或点击上方快捷场景开始测算',
    disclaimer:
      '免责声明：本工具仅按现行城镇职工基本养老金参考公式进行前端本地估算，未计入未来社平工资增长、个人账户记账利息、视同缴费年限及过渡性养老金等因素，测算结果仅供参考，实际发放金额以各地社保部门核算为准。',
    errors: {
      empty_current_age: '请输入当前年龄',
      invalid_current_age: '当前年龄必须为有效数字',
      negative_current_age: '当前年龄不能为负数',
      zero_current_age: '当前年龄必须大于 0',
      current_age_out_of_range: '当前年龄不能超过 100 岁',
      empty_retirement_age: '请输入计划退休年龄',
      invalid_retirement_age: '计划退休年龄必须为有效数字',
      negative_retirement_age: '计划退休年龄不能为负数',
      zero_retirement_age: '计划退休年龄必须大于 0',
      retirement_age_out_of_range: '计划退休年龄不能超过 100 岁',
      retirement_age_lt_current_age: '计划退休年龄不能小于当前年龄',
      empty_monthly_salary: '请输入本人月平均工资',
      invalid_monthly_salary: '本人月平均工资必须为有效数字',
      negative_monthly_salary: '本人月平均工资不能为负数',
      zero_monthly_salary: '本人月平均工资必须大于 0',
      monthly_salary_out_of_range: '本人月平均工资超出合理上限',
      empty_social_avg_salary: '请输入当地社会平均工资',
      invalid_social_avg_salary: '当地社会平均工资必须为有效数字',
      negative_social_avg_salary: '当地社会平均工资不能为负数',
      zero_social_avg_salary: '当地社会平均工资必须大于 0',
      social_avg_salary_out_of_range: '当地社会平均工资超出合理上限',
      empty_contribution_years: '请输入累计缴费年限',
      invalid_contribution_years: '缴费年限必须为有效数字',
      negative_contribution_years: '缴费年限不能为负数',
      zero_contribution_years: '缴费年限不能为零',
      contribution_years_out_of_range: '缴费年限不能超过 70 年',
      empty_personal_account: '请输入个人账户余额（无余额请填 0）',
      invalid_personal_account: '个人账户余额必须为有效数字',
      negative_personal_account: '个人账户余额不能为负数',
      personal_account_out_of_range: '个人账户余额超出合理上限',
    },
    copySummary: p =>
      [
        '【养老金测算参考结果】',
        `当前年龄：${p.currentAge} 岁 | 计划退休年龄：${p.retirementAge} 岁`,
        `月平均工资：¥${p.monthlySalary} | 当地社平工资：¥${p.socialAvgSalary}`,
        `缴费年限：${p.contributionYears} 年 | 个人账户余额：¥${p.personalAccount}`,
        `本人平均缴费指数：${p.indexStr} | 计发月数：${p.payoutMonths} 个月`,
        `基础养老金：¥${p.basicMonthly}/月 | 个人账户养老金：¥${p.personalMonthly}/月`,
        `预估月领：¥${p.totalMonthly}/月 | 预估年领：¥${p.totalAnnual}/年 | 替代率：${p.replacementRate}%`,
        '--- 不同退休年龄对比 ---',
        ...p.comparisonLines,
        '（注：测算结果为参考值，以社保部门实际核算为准）',
      ].join('\n'),
  },
  'en-US': {
    presetsTitle: 'Quick Presets',
    copyResult: 'Copy Result',
    clear: 'Clear',
    inputTitle: 'Contribution & Salary Parameters',
    currentAgeLabel: 'Current Age (yrs)',
    currentAgePlaceholder: 'e.g. 35',
    retirementAgeLabel: 'Planned Retirement Age (yrs)',
    retirementAgePlaceholder: 'e.g. 60',
    monthlySalaryLabel: 'Monthly Avg Salary (¥)',
    monthlySalaryPlaceholder: 'e.g. 12000',
    socialAvgSalaryLabel: 'Local Social Avg Wage (¥/mo)',
    socialAvgSalaryPlaceholder: 'e.g. 9000',
    contributionYearsLabel: 'Contribution Years',
    contributionYearsPlaceholder: 'e.g. 25',
    personalAccountLabel: 'Personal Account Balance (¥)',
    personalAccountPlaceholder: 'e.g. 139000 (0 allowed)',
    personalAccountHint: 'Accumulated personal pension account balance (enter 0 to estimate basic pension only)',
    tierLabel: 'Contribution Tier (Index)',
    tierHintAuto: (raw, used) => `Salary / Avg Wage = ${raw}, clamped index (0.6–3.0): ${used}`,
    tierHintFixed: used => `Fixed tier selected, average contribution index = ${used}`,
    minYearsWarning: years =>
      `Contribution years (${years}) is below the typical 15-year minimum qualifying threshold. Formula estimates are still shown for reference; eligibility is subject to social security authority rules.`,
    monthlyPensionTitle: 'Estimated Monthly Pension',
    annualPensionLabel: 'Estimated Annual Pension',
    replacementRateTitle: 'Replacement Rate',
    replacementRateFormula: 'Monthly Pension ÷ Pre-Retirement Salary',
    replacementLevelHigh: 'High replacement rate (≥70%) — solid retirement coverage',
    replacementLevelMid: 'Moderate replacement rate (45%–70%) — consider supplemental savings',
    replacementLevelLow: 'Low replacement rate (<45%) — consider longer tenure or private pension plans',
    basicPensionTitle: 'Basic Pension (Monthly)',
    personalPensionTitle: 'Personal Account Pension (Monthly)',
    shareLabel: pct => `${pct}% of total`,
    compositionTitle: 'Pension Composition',
    detailTitle: 'Key Calculation Metrics',
    detailIndex: 'Avg Contribution Index',
    detailPayoutMonths: 'Payout Divisor Months',
    detailPayoutRefNote: 'Reference: 139 mos at 60 / 170 mos at 55 / 195 mos at 50',
    detailYearsToRetire: 'Years to Retirement',
    detailClampedNote: usedAge => `(clamped to age ${usedAge} reference table boundary)`,
    monthsUnit: 'mos',
    yearsUnit: 'yrs',
    comparisonTitle: 'Retirement Age Comparison (-5 / +5 Years)',
    comparisonNote: 'Note: Comparison adjusts contribution years by ±5 yrs alongside retirement age, using current personal account balance ÷ each age payout divisor.',
    colScenario: 'Scenario',
    colRetireAge: 'Retire Age',
    colYears: 'Years',
    colPayoutMonths: 'Divisor',
    colBasic: 'Basic / mo',
    colPersonal: 'Personal / mo',
    colMonthlyTotal: 'Monthly Total',
    colAnnualTotal: 'Annual Total',
    colReplacement: 'Replacement',
    colDelta: 'Monthly Delta',
    scenarioEarly: '5 Years Earlier',
    scenarioPlanned: 'Planned',
    scenarioDelayed: '5 Years Later',
    ineligibleShort: 'Below current age',
    baselineTag: 'Base',
    emptyHint: 'Enter age, salary, contribution years, and personal account balance, or pick a preset above',
    disclaimer:
      'Disclaimer: Estimates are calculated locally using standard reference formulas and exclude future wage growth, account interest, and transitional benefits. Final payout is determined by the local social security authority.',
    errors: {
      empty_current_age: 'Please enter your current age',
      invalid_current_age: 'Current age must be a valid number',
      negative_current_age: 'Current age cannot be negative',
      zero_current_age: 'Current age must be greater than 0',
      current_age_out_of_range: 'Current age cannot exceed 100',
      empty_retirement_age: 'Please enter your planned retirement age',
      invalid_retirement_age: 'Retirement age must be a valid number',
      negative_retirement_age: 'Retirement age cannot be negative',
      zero_retirement_age: 'Retirement age must be greater than 0',
      retirement_age_out_of_range: 'Retirement age cannot exceed 100',
      retirement_age_lt_current_age: 'Planned retirement age cannot be less than current age',
      empty_monthly_salary: 'Please enter your monthly average salary',
      invalid_monthly_salary: 'Monthly salary must be a valid number',
      negative_monthly_salary: 'Monthly salary cannot be negative',
      zero_monthly_salary: 'Monthly salary must be greater than 0',
      monthly_salary_out_of_range: 'Monthly salary exceeds allowed maximum',
      empty_social_avg_salary: 'Please enter local social average wage',
      invalid_social_avg_salary: 'Social average wage must be a valid number',
      negative_social_avg_salary: 'Social average wage cannot be negative',
      zero_social_avg_salary: 'Social average wage must be greater than 0',
      social_avg_salary_out_of_range: 'Social average wage exceeds allowed maximum',
      empty_contribution_years: 'Please enter contribution years',
      invalid_contribution_years: 'Contribution years must be a valid number',
      negative_contribution_years: 'Contribution years cannot be negative',
      zero_contribution_years: 'Contribution years cannot be zero',
      contribution_years_out_of_range: 'Contribution years cannot exceed 70',
      empty_personal_account: 'Please enter personal account balance (enter 0 if none)',
      invalid_personal_account: 'Personal account balance must be a valid number',
      negative_personal_account: 'Personal account balance cannot be negative',
      personal_account_out_of_range: 'Personal account balance exceeds allowed maximum',
    },
    copySummary: p =>
      [
        '[Pension Estimate Summary]',
        `Current Age: ${p.currentAge} | Planned Retirement Age: ${p.retirementAge}`,
        `Monthly Salary: ¥${p.monthlySalary} | Local Avg Wage: ¥${p.socialAvgSalary}`,
        `Contribution Years: ${p.contributionYears} yrs | Personal Account: ¥${p.personalAccount}`,
        `Contribution Index: ${p.indexStr} | Payout Divisor: ${p.payoutMonths} mos`,
        `Basic Pension: ¥${p.basicMonthly}/mo | Personal Account Pension: ¥${p.personalMonthly}/mo`,
        `Estimated Total: ¥${p.totalMonthly}/mo (¥${p.totalAnnual}/yr) | Replacement Rate: ${p.replacementRate}%`,
        '--- Retirement Age Comparison ---',
        ...p.comparisonLines,
        '(For reference only; subject to official social security calculation.)',
      ].join('\n'),
  },
  'ja-JP': {
    presetsTitle: 'プリセット',
    copyResult: '結果をコピー',
    clear: 'クリア',
    inputTitle: '加入・給与パラメータ',
    currentAgeLabel: '現在の年齢（歳）',
    currentAgePlaceholder: '例: 35',
    retirementAgeLabel: '退職予定年齢（歳）',
    retirementAgePlaceholder: '例: 60',
    monthlySalaryLabel: '本人平均月収（元）',
    monthlySalaryPlaceholder: '例: 12000',
    socialAvgSalaryLabel: '地域社会平均賃金（元/月）',
    socialAvgSalaryPlaceholder: '例: 9000',
    contributionYearsLabel: '納付年数（年）',
    contributionYearsPlaceholder: '例: 25',
    personalAccountLabel: '個人口座残高（元）',
    personalAccountPlaceholder: '例: 139000（0も可）',
    personalAccountHint: '個人年金口座の積立残高（0 を入力して基礎年金のみ試算可能）',
    tierLabel: '納付区分（平均納付指数）',
    tierHintAuto: (raw, used) => `給与/平均賃金 = ${raw}、適用指数（0.6–3.0上限下限）: ${used}`,
    tierHintFixed: used => `固定区分を選択中：平均納付指数 = ${used}`,
    minYearsWarning: years =>
      `納付年数（${years} 年）が一般的な最低受給要件（15 年）を下回っています。数式に基づく参考値を表示していますが、実際の受給資格は社会保険当局の審査に準じます。`,
    monthlyPensionTitle: '月額年金見込額',
    annualPensionLabel: '年額年金見込額',
    replacementRateTitle: '所得代替率',
    replacementRateFormula: '月額年金 ÷ 退職前月収',
    replacementLevelHigh: '代替率高め（70%以上）— 老後資金のカバー率が高い水準です',
    replacementLevelMid: '代替率標準（45%–70%）— 追加の個人年金・貯蓄の併用を推奨します',
    replacementLevelLow: '代替率低め（45%未満）— 納付年数の延長や私的年金の活用をご検討ください',
    basicPensionTitle: '基礎年金（月額）',
    personalPensionTitle: '個人口座年金（月額）',
    shareLabel: pct => `全体の ${pct}%`,
    compositionTitle: '年金構成比',
    detailTitle: '主な試算指標',
    detailIndex: '平均納付指数',
    detailPayoutMonths: '支給除数月数',
    detailPayoutRefNote: '参考値：60歳 139ヶ月 / 55歳 170ヶ月 / 50歳 195ヶ月',
    detailYearsToRetire: '退職までの年数',
    detailClampedNote: usedAge => `（注：基準表の境界 ${usedAge} 歳の月数を参照）`,
    monthsUnit: 'ヶ月',
    yearsUnit: '年',
    comparisonTitle: '退職年齢別比較（5年前倒し / 5年繰下げ）',
    comparisonNote: '注：比較では退職年齢に合わせて納付年数を ±5 年調整し、個人口座残高は現在の入力額を各年齢の支給月数で割って試算します。',
    colScenario: 'プラン',
    colRetireAge: '退職年齢',
    colYears: '納付年数',
    colPayoutMonths: '支給月数',
    colBasic: '基礎年金/月',
    colPersonal: '個人口座/月',
    colMonthlyTotal: '月額合計',
    colAnnualTotal: '年額合計',
    colReplacement: '代替率',
    colDelta: '計画比（月額差）',
    scenarioEarly: '5年前倒し',
    scenarioPlanned: '予定通り',
    scenarioDelayed: '5年繰下げ',
    ineligibleShort: '現在年齢未満',
    baselineTag: '基準',
    emptyHint: '年齢・給与・納付年数・個人口座残高を入力するか、上のプリセットを選択してください',
    disclaimer:
      '免責事項：本ツールは標準的な参考計算式によるブラウザ内試算であり、将来の平均賃金上昇率・口座利息・経過的年金等は考慮していません。実際の支給額は社会保険当局の正式な算定に準じます。',
    errors: {
      empty_current_age: '現在の年齢を入力してください',
      invalid_current_age: '現在の年齢は有効な数値で入力してください',
      negative_current_age: '現在の年齢に負の数は入力できません',
      zero_current_age: '現在の年齢は 0 より大きい値を入力してください',
      current_age_out_of_range: '現在の年齢は 100 歳以下で入力してください',
      empty_retirement_age: '退職予定年齢を入力してください',
      invalid_retirement_age: '退職予定年齢は有効な数値で入力してください',
      negative_retirement_age: '退職予定年齢に負の数は入力できません',
      zero_retirement_age: '退職予定年齢は 0 より大きい値を入力してください',
      retirement_age_out_of_range: '退職予定年齢は 100 歳以下で入力してください',
      retirement_age_lt_current_age: '退職予定年齢は現在の年齢以上に設定してください',
      empty_monthly_salary: '本人平均月収を入力してください',
      invalid_monthly_salary: '本人平均月収は有効な数値で入力してください',
      negative_monthly_salary: '本人平均月収に負の数は入力できません',
      zero_monthly_salary: '本人平均月収は 0 より大きい値を入力してください',
      monthly_salary_out_of_range: '本人平均月収が上限を超えています',
      empty_social_avg_salary: '地域社会平均賃金を入力してください',
      invalid_social_avg_salary: '地域社会平均賃金は有効な数値で入力してください',
      negative_social_avg_salary: '地域社会平均賃金に負の数は入力できません',
      zero_social_avg_salary: '地域社会平均賃金は 0 より大きい値を入力してください',
      social_avg_salary_out_of_range: '地域社会平均賃金が上限を超えています',
      empty_contribution_years: '納付年数を入力してください',
      invalid_contribution_years: '納付年数は有効な数値で入力してください',
      negative_contribution_years: '納付年数に負の数は入力できません',
      zero_contribution_years: '納付年数は 0 より大きい値を入力してください',
      contribution_years_out_of_range: '納付年数は 70 年以下で入力してください',
      empty_personal_account: '個人口座残高を入力してください（ない場合は 0）',
      invalid_personal_account: '個人口座残高は有効な数値で入力してください',
      negative_personal_account: '個人口座残高に負の数は入力できません',
      personal_account_out_of_range: '個人口座残高が上限を超えています',
    },
    copySummary: p =>
      [
        '【年金試算結果（参考値）】',
        `現在の年齢：${p.currentAge} 歳 | 退職予定年齢：${p.retirementAge} 歳`,
        `平均月収：¥${p.monthlySalary} | 社会平均賃金：¥${p.socialAvgSalary}`,
        `納付年数：${p.contributionYears} 年 | 個人口座残高：¥${p.personalAccount}`,
        `平均納付指数：${p.indexStr} | 支給月数：${p.payoutMonths} ヶ月`,
        `基礎年金：¥${p.basicMonthly}/月 | 個人口座年金：¥${p.personalMonthly}/月`,
        `月額見込：¥${p.totalMonthly}/月 | 年額見込：¥${p.totalAnnual}/年 | 代替率：${p.replacementRate}%`,
        '--- 退職年齢別比較 ---',
        ...p.comparisonLines,
        '（注：試算結果は参考値であり、実際の支給額は社会保険当局の算定に準じます）',
      ].join('\n'),
  },
}

const RETIREMENT_QUICK_AGES = [50, 55, 60, 65]

export default function PensionCalculator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language]

  const [currentAge, setCurrentAge] = useState('35')
  const [retirementAge, setRetirementAge] = useState('60')
  const [monthlySalary, setMonthlySalary] = useState('12000')
  const [socialAvgSalary, setSocialAvgSalary] = useState('9000')
  const [contributionYears, setContributionYears] = useState('25')
  const [personalAccountBalance, setPersonalAccountBalance] = useState('139000')
  const [contributionTier, setContributionTier] = useState<ContributionTier>('auto')

  const hasAnyInput = Boolean(
    currentAge.trim() ||
      retirementAge.trim() ||
      monthlySalary.trim() ||
      socialAvgSalary.trim() ||
      contributionYears.trim() ||
      personalAccountBalance.trim()
  )

  const outcome = useMemo(
    () =>
      calculatePension({
        currentAge,
        retirementAge,
        monthlySalary,
        socialAvgSalary,
        contributionYears,
        personalAccountBalance,
        contributionTier,
      }),
    [
      currentAge,
      retirementAge,
      monthlySalary,
      socialAvgSalary,
      contributionYears,
      personalAccountBalance,
      contributionTier,
    ]
  )

  const applyPreset = (preset: PensionPreset) => {
    setCurrentAge(preset.currentAge)
    setRetirementAge(preset.retirementAge)
    setMonthlySalary(preset.monthlySalary)
    setSocialAvgSalary(preset.socialAvgSalary)
    setContributionYears(preset.contributionYears)
    setPersonalAccountBalance(preset.personalAccountBalance)
    setContributionTier(preset.contributionTier)
  }

  const handleClear = () => {
    setCurrentAge('')
    setRetirementAge('')
    setMonthlySalary('')
    setSocialAvgSalary('')
    setContributionYears('')
    setPersonalAccountBalance('')
    setContributionTier('auto')
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const comparisonLines = d.comparisons.map(c => {
      const label =
        c.offsetYears === -5
          ? ui.scenarioEarly
          : c.offsetYears === 0
            ? ui.scenarioPlanned
            : ui.scenarioDelayed
      if (!c.eligible) {
        return `${label} (${formatTrim(c.retirementAge)}): ${ui.ineligibleShort}`
      }
      const deltaStr =
        c.offsetYears === 0
          ? ui.baselineTag
          : `${c.deltaMonthlyFromBase >= 0 ? '+' : ''}¥${formatMoney(c.deltaMonthlyFromBase)}`
      return `${label} (${formatTrim(c.retirementAge)} | ${formatTrim(c.effectiveContributionYears)}${ui.yearsUnit} | ${c.payoutMonths}${ui.monthsUnit}): ¥${formatMoney(c.totalMonthly)}/mo (${deltaStr})`
    })

    return ui.copySummary({
      currentAge: formatTrim(d.currentAge),
      retirementAge: formatTrim(d.retirementAge),
      monthlySalary: formatMoney(d.monthlySalary),
      socialAvgSalary: formatMoney(d.socialAvgSalary),
      contributionYears: formatTrim(d.contributionYears),
      personalAccount: formatMoney(d.personalAccountBalance),
      indexStr: d.contributionIndex.toFixed(2),
      payoutMonths: d.payoutMonths,
      basicMonthly: formatMoney(d.basicPensionMonthly),
      personalMonthly: formatMoney(d.personalPensionMonthly),
      totalMonthly: formatMoney(d.totalMonthly),
      totalAnnual: formatMoney(d.totalAnnual),
      replacementRate: d.replacementRatePercent.toFixed(2),
      comparisonLines,
    })
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action Bar: Presets + Copy & Clear */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}:
            </span>
            {PENSION_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyResult}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-brand-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Current Age */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.currentAgeLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={currentAge}
                onChange={e => setCurrentAge(e.target.value)}
                placeholder={ui.currentAgePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            {/* Planned Retirement Age */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.retirementAgeLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={retirementAge}
                onChange={e => setRetirementAge(e.target.value)}
                placeholder={ui.retirementAgePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {RETIREMENT_QUICK_AGES.map(age => (
                  <button
                    key={age}
                    type="button"
                    onClick={() => setRetirementAge(String(age))}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      retirementAge.trim() === String(age)
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-brand-400'
                    }`}
                  >
                    {age}
                  </button>
                ))}
              </div>
            </div>

            {/* Contribution Years */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.contributionYearsLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={contributionYears}
                onChange={e => setContributionYears(e.target.value)}
                placeholder={ui.contributionYearsPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            {/* Monthly Salary */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.monthlySalaryLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={monthlySalary}
                onChange={e => setMonthlySalary(e.target.value)}
                placeholder={ui.monthlySalaryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            {/* Social Avg Salary */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.socialAvgSalaryLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={socialAvgSalary}
                onChange={e => setSocialAvgSalary(e.target.value)}
                placeholder={ui.socialAvgSalaryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            {/* Personal Account Balance */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.personalAccountLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={personalAccountBalance}
                onChange={e => setPersonalAccountBalance(e.target.value)}
                placeholder={ui.personalAccountPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
              <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                {ui.personalAccountHint}
              </p>
            </div>
          </div>

          {/* Contribution Tier */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.tierLabel}
              </label>
              {outcome.ok && (
                <span className="text-[11px] text-brand-600 dark:text-brand-400 font-medium">
                  {contributionTier === 'auto'
                    ? ui.tierHintAuto(
                        outcome.data.rawSalaryIndex.toFixed(2),
                        outcome.data.contributionIndex.toFixed(2)
                      )
                    : ui.tierHintFixed(outcome.data.contributionIndex.toFixed(2))}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {TIER_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setContributionTier(opt.value)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    contributionTier === opt.value
                      ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  {opt.value === 'auto' ? opt.label[language] : opt.short[language]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && hasAnyInput && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 space-y-1.5">
            {outcome.errors.map((err, i) => (
              <div key={`${err.code}-${i}`} className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{ui.errors[err.code]}</span>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {outcome.ok ? (
          <div className="space-y-5">
            {/* < 15 Years Policy Boundary Warning */}
            {outcome.data.belowMinimumYearsWarning && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-500" />
                <span>{ui.minYearsWarning(outcome.data.contributionYears)}</span>
              </div>
            )}

            {/* Primary KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Total Monthly + Annual */}
              <div className="rounded-xl border border-brand-200 dark:border-brand-900/60 bg-brand-50/60 dark:bg-brand-950/20 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-brand-700 dark:text-brand-300">
                  <span>{ui.monthlyPensionTitle}</span>
                  <Wallet className="w-4 h-4 text-brand-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-brand-700 dark:text-brand-300">
                  ¥{formatMoney(outcome.data.totalMonthly)}
                </div>
                <div className="mt-1.5 text-xs text-gray-600 dark:text-gray-400 font-mono">
                  {ui.annualPensionLabel}: ¥{formatMoney(outcome.data.totalAnnual)}
                </div>
              </div>

              {/* Replacement Rate */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                  <span>{ui.replacementRateTitle}</span>
                  <Percent className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {outcome.data.replacementRatePercent.toFixed(2)}%
                </div>
                <div className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {outcome.data.replacementRatePercent >= 70
                    ? ui.replacementLevelHigh
                    : outcome.data.replacementRatePercent >= 45
                      ? ui.replacementLevelMid
                      : ui.replacementLevelLow}
                </div>
              </div>

              {/* Basic Pension */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                  <span>{ui.basicPensionTitle}</span>
                  <Landmark className="w-4 h-4 text-blue-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.basicPensionMonthly)}
                </div>
                <div className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.shareLabel(outcome.data.basicSharePercent.toFixed(1))}
                </div>
              </div>

              {/* Personal Account Pension */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                  <span>{ui.personalPensionTitle}</span>
                  <PiggyBank className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-2 font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.personalPensionMonthly)}
                </div>
                <div className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.shareLabel(outcome.data.personalSharePercent.toFixed(1))}
                </div>
              </div>
            </div>

            {/* Composition Bar + Core Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Composition Bar */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <Scale className="w-4 h-4 text-brand-500" />
                    {ui.compositionTitle}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                    {ui.replacementRateFormula}
                  </span>
                </div>

                <div className="w-full h-3.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  <div
                    className="h-full bg-blue-500 transition-all"
                    style={{ width: `${outcome.data.basicSharePercent}%` }}
                  />
                  <div
                    className="h-full bg-amber-500 transition-all"
                    style={{ width: `${outcome.data.personalSharePercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 p-3">
                    <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      {ui.basicPensionTitle}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.basicPensionMonthly)} ({outcome.data.basicSharePercent.toFixed(1)}%)
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                      {formatMoney(outcome.data.socialAvgSalary)} × (1 + {outcome.data.contributionIndex.toFixed(2)}) ÷ 2 × {formatTrim(outcome.data.contributionYears)} × 1%
                    </div>
                  </div>

                  <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 p-3">
                    <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      {ui.personalPensionTitle}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(outcome.data.personalPensionMonthly)} ({outcome.data.personalSharePercent.toFixed(1)}%)
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-gray-500 dark:text-gray-400">
                      ¥{formatMoney(outcome.data.personalAccountBalance)} ÷ {outcome.data.payoutMonths} {ui.monthsUnit}
                    </div>
                  </div>
                </div>
              </div>

              {/* Core Calculation Metrics */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-brand-500" />
                  {ui.detailTitle}
                </div>

                <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-gray-600 dark:text-gray-400">{ui.detailIndex}</span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {outcome.data.contributionIndex.toFixed(2)}
                    </span>
                  </div>

                  <div className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-gray-600 dark:text-gray-400">{ui.detailPayoutMonths}</div>
                      <div className="text-[11px] text-gray-400 dark:text-gray-500">
                        {ui.detailPayoutRefNote}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {outcome.data.payoutMonths} {ui.monthsUnit}
                      </span>
                      {outcome.data.payoutClamped && (
                        <div className="text-[11px] text-amber-600 dark:text-amber-400">
                          {ui.detailClampedNote(outcome.data.payoutAgeUsed)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <span className="text-gray-600 dark:text-gray-400">{ui.detailYearsToRetire}</span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      {formatTrim(outcome.data.yearsToRetirement)} {ui.yearsUnit}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Retirement Age Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTitle}
                </h3>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.comparisonNote}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 text-left font-medium">{ui.colScenario}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colRetireAge}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colYears}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colPayoutMonths}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colBasic}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colPersonal}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colMonthlyTotal}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colAnnualTotal}</th>
                      <th className="py-2.5 px-2 text-right font-medium">{ui.colReplacement}</th>
                      <th className="py-2.5 pl-2 text-right font-medium">{ui.colDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    {outcome.data.comparisons.map(row => {
                      const label =
                        row.offsetYears === -5
                          ? ui.scenarioEarly
                          : row.offsetYears === 0
                            ? ui.scenarioPlanned
                            : ui.scenarioDelayed
                      const isPlanned = row.offsetYears === 0

                      return (
                        <tr
                          key={row.offsetYears}
                          className={
                            isPlanned
                              ? 'bg-brand-50/40 dark:bg-brand-950/20 font-semibold'
                              : ''
                          }
                        >
                          <td className="py-2.5 pr-3 font-sans text-gray-800 dark:text-gray-200 whitespace-nowrap">
                            <span>{label}</span>
                            {isPlanned && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 text-[10px] font-semibold">
                                {ui.baselineTag}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-right text-gray-700 dark:text-gray-300">
                            {formatTrim(row.retirementAge)}
                          </td>
                          {row.eligible ? (
                            <>
                              <td className="py-2.5 px-2 text-right text-gray-700 dark:text-gray-300">
                                {formatTrim(row.effectiveContributionYears)}
                              </td>
                              <td className="py-2.5 px-2 text-right text-gray-700 dark:text-gray-300">
                                {row.payoutMonths}
                              </td>
                              <td className="py-2.5 px-2 text-right text-gray-900 dark:text-gray-100">
                                ¥{formatMoney(row.basicPensionMonthly)}
                              </td>
                              <td className="py-2.5 px-2 text-right text-gray-900 dark:text-gray-100">
                                ¥{formatMoney(row.personalPensionMonthly)}
                              </td>
                              <td className="py-2.5 px-2 text-right text-brand-700 dark:text-brand-300 font-semibold">
                                ¥{formatMoney(row.totalMonthly)}
                              </td>
                              <td className="py-2.5 px-2 text-right text-gray-800 dark:text-gray-200">
                                ¥{formatMoney(row.totalAnnual)}
                              </td>
                              <td className="py-2.5 px-2 text-right text-gray-700 dark:text-gray-300">
                                {row.replacementRatePercent.toFixed(1)}%
                              </td>
                              <td
                                className={`py-2.5 pl-2 text-right font-semibold ${
                                  row.offsetYears === 0
                                    ? 'text-gray-400'
                                    : row.deltaMonthlyFromBase >= 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {row.offsetYears === 0
                                  ? '—'
                                  : `${row.deltaMonthlyFromBase >= 0 ? '+' : '-'}¥${formatMoney(Math.abs(row.deltaMonthlyFromBase))}`}
                              </td>
                            </>
                          ) : (
                            <td
                              colSpan={8}
                              className="py-2.5 px-2 text-right font-sans text-gray-400 dark:text-gray-500"
                            >
                              {ui.ineligibleShort}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-4 text-xs text-gray-500 dark:text-gray-400 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
          <span>{ui.disclaimer}</span>
        </div>
      </div>
    </ToolPage>
  )
}
