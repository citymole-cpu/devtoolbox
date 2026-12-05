import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_GROUP_META,
  AGE_GROUP_ORDER,
  CARE_MODE_ORDER,
  CITY_TIER_META,
  CITY_TIER_ORDER,
  ELDERLY_CARE_SCENARIO_PRESETS,
  LIVING_MODE_ORDER,
  SPLIT_MODE_ORDER,
  calculateElderlyCareCost,
  type AgeGroup,
  type CareMode,
  type ChildTimeLevel,
  type CityTier,
  type ElderlyCareErrorCode,
  type ElderlyCareRawInput,
  type LivingMode,
  type SplitMode,
  type YearlyProjectionPoint,
} from '../../lib/elderlyCareCostPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Coins,
  Heart,
  Home,
  Info,
  LineChart,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react'

const DEFAULT_RAW = ELDERLY_CARE_SCENARIO_PRESETS[0].raw

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, string>
  resetBtn: string
  clearBtn: string
  copyReport: string

  profileCardTitle: string
  parentCountLabel: string
  ageGroupLabel: string
  ageGroupNames: Record<AgeGroup, string>
  livingModeLabel: string
  livingModeNames: Record<LivingMode, string>
  cityTierLabel: string
  cityTierNames: Record<CityTier, string>
  applyCityRefBtn: string
  monthlyLivingLabel: string
  monthlyHousingLabel: string
  monthlyHousingHint: string
  monthlyMedicalLabel: string
  reimbursementLabel: string
  medicalInflationLabel: string
  pensionLabel: string
  pensionHint: string

  careSplitCardTitle: string
  careModeLabel: string
  careModeNames: Record<CareMode, string>
  caregiverFeeLabel: string
  nannyFeeLabel: string
  nursingHomeFeeLabel: string
  renovationToggleLabel: string
  renovationYes: string
  renovationNo: string
  renovationCostLabel: string
  renovationHint: string
  childCountLabel: string
  splitModeLabel: string
  splitModeNames: Record<SplitMode, string>
  childLabel: (idx: number) => string
  childIncomeLabel: string
  childCustomPctLabel: string
  customPctSumLabel: string

  kpiAnnualTotal: string
  kpiMonthlyAndFirstYear: (monthly: string, cashFirstYear: string, hasRenovation: boolean) => string
  kpiNetChildren: string
  kpiPensionOffsetDetail: (pension: string, coveragePct: string, surplus: string) => string
  kpiAvgPerChild: string
  kpiPerChildRange: (min: string, max: string) => string
  kpiEmergencyReserve: string
  kpiReserveFormula: (months: number, hospitalBuffer: string, perChild: string) => string

  breakdownTitle: string
  itemLiving: string
  itemHousing: string
  itemMedicalNet: string
  itemCare: string
  itemRenovationAmortized: string
  medicalReimbursedNote: (gross: string, saved: string) => string
  pensionFullyCoveredBanner: (surplus: string) => string

  splitTableTitle: string
  colChild: string
  colRatio: string
  colIncome: string
  colAnnualShare: string
  colMonthlyShare: string
  totalRowLabel: string

  comparisonTitle: string
  comparisonSubtitle: string
  colCareMode: string
  colMonthlyCare: string
  colAnnualCare: string
  colAnnualTotal: string
  colChildrenNet: string
  colChildTime: string
  colQualityHint: string
  currentBadge: string
  lowestBadge: string
  timeLevelLabels: Record<ChildTimeLevel, string>
  qualityHints: Record<CareMode, string>

  chartTitle: string
  chartSubtitle: string
  legendAnnualTotal: string
  legendNetChildren: string
  yearLabel: (y: number) => string
  colYear: string
  colInflationFactor: string
  colMedicalOutOfPocket: string
  colYearTotal: string
  colYearNetChildren: string
  colCumulativeTotal: string
  fiveYearTotalSummary: (sumTotal: string, sumNet: string) => string

  adviceTitle: string
  adviceCrossRegionInsurance: string
  adviceCareByAbility: (ageGroup: AgeGroup) => string
  adviceRenovationAmortize: (oneTime: string, perYear: string) => string
  adviceEmergencyReserve: (reserve: string, months: number) => string
  advicePensionSurplus: (surplus: string) => string
  disclaimer: string

  errorTitle: string
  errors: Record<ElderlyCareErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭赡养场景预设',
    presetLabels: {
      alone_self_care: '独居自理 · 2位老人 (新一线)',
      home_caregiver_split: '居家护工 + 适老化改造 (按收入分摊)',
      live_in_nanny_80plus: '80+ 住家保姆 · 3子女按收入分摊',
      nursing_home_tier1: '一线养老院 · 2位老人均摊',
      pension_self_sufficient: '养老金覆盖全部支出 (子女净承担 0)',
    },
    resetBtn: '重置示例',
    clearBtn: '清空',
    copyReport: '复制测算报告',

    profileCardTitle: '老人情况、居住方式与基础开销',
    parentCountLabel: '赡养老人数量 (位)',
    ageGroupLabel: '老人主要年龄段',
    ageGroupNames: {
      '60-69': '60–69 岁（活力期）',
      '70-79': '70–79 岁（慢病管理期）',
      '80+': '80 岁以上（高龄照护期）',
    },
    livingModeLabel: '居住方式',
    livingModeNames: {
      with_children: '与子女同住',
      alone: '老人独居',
      live_in_nanny: '居家请保姆',
      nursing_home: '入住养老院',
    },
    cityTierLabel: '城市生活成本档位',
    cityTierNames: {
      tier1: '一线城市（北上广深）',
      new_tier1: '新一线城市',
      tier2_3: '二三线城市',
      county: '县城 / 乡镇',
    },
    applyCityRefBtn: '填入该档位参考价',
    monthlyLivingLabel: '每位老人月均生活费 (¥/人/月)',
    monthlyHousingLabel: '居住附加月费 (水电物业/房租 ¥/月)',
    monthlyHousingHint: '独居物业水电或租房补贴可填此处；同住或已含在养老院费内可填 0',
    monthlyMedicalLabel: '每位老人月均医疗总费 (¥/人/月)',
    reimbursementLabel: '医保报销比例 (%)',
    medicalInflationLabel: '预期医疗年通胀率 (%)',
    pensionLabel: '父母养老金月均总收入 (¥/月)',
    pensionHint: '全部被赡养老人每月合计可领养老金（用于抵扣总成本）',

    careSplitCardTitle: '护理方式、适老化改造与子女分摊',
    careModeLabel: '当前护理方式',
    careModeNames: {
      self_care: '居家自理（亲属照料）',
      home_caregiver: '居家护工（白班/钟点）',
      live_in_nanny: '住家保姆（24h 照料）',
      nursing_home: '养老院月费（机构照护）',
    },
    caregiverFeeLabel: '居家护工月费 (¥/月)',
    nannyFeeLabel: '住家保姆月费 (¥/月)',
    nursingHomeFeeLabel: '养老院月费 (¥/人/月)',
    renovationToggleLabel: '是否需要适老化改造（扶手/防滑/卫浴）',
    renovationYes: '需要改造',
    renovationNo: '暂不需要',
    renovationCostLabel: '一次性适老化改造费 (¥)',
    renovationHint: '按 5 年均摊计入年度预算，同时会在下方标注首年一次性现金支出',
    childCountLabel: '分摊子女数量 (人)',
    splitModeLabel: '子女分摊方式',
    splitModeNames: {
      equal: '平均分摊',
      by_income: '按收入比例',
      custom: '自定义比例',
    },
    childLabel: idx => `子女 ${idx}`,
    childIncomeLabel: '月收入 (¥)',
    childCustomPctLabel: '比例 (%)',
    customPctSumLabel: '比例合计',

    kpiAnnualTotal: '年度赡养总成本（预算口径）',
    kpiMonthlyAndFirstYear: (monthly, cashFirstYear, hasRenovation) =>
      `月均 ¥${monthly}${hasRenovation ? ` · 首年含改造现金 ¥${cashFirstYear}` : ''}`,
    kpiNetChildren: '扣养老金后 · 子女净承担额',
    kpiPensionOffsetDetail: (pension, coveragePct, surplus) =>
      Number(surplus.replace(/,/g, '')) > 0
        ? `养老金 ¥${pension}/年（100% 覆盖，结余 ¥${surplus}）`
        : `养老金抵扣 ¥${pension}/年（覆盖 ${coveragePct}%）`,
    kpiAvgPerChild: '每位子女分摊（年 / 月）',
    kpiPerChildRange: (min, max) =>
      min === max ? `均摊每位 ¥${min}/年` : `年分摊区间 ¥${min} – ¥${max}`,
    kpiEmergencyReserve: '建议应急医疗储备金',
    kpiReserveFormula: (months, hospitalBuffer, perChild) =>
      `${months} 个月全额医疗 + 住院缓冲 ¥${hospitalBuffer} · 人均 ¥${perChild}`,

    breakdownTitle: '年度赡养总成本构成明细',
    itemLiving: '日常基本生活费',
    itemHousing: '居住水电/房租附加',
    itemMedicalNet: '医保报销后医疗自付',
    itemCare: '护理/护工/养老院费用',
    itemRenovationAmortized: '适老化改造（5 年均摊）',
    medicalReimbursedNote: (gross, saved) =>
      `医疗总费用 ¥${gross}/年，医保报销节省 ¥${saved}/年`,
    pensionFullyCoveredBanner: surplus =>
      `父母养老金已完全覆盖全部年度赡养预算，年度结余 ¥${surplus}，子女净承担额为 ¥0.00。`,

    splitTableTitle: '子女分摊预算明细',
    colChild: '分摊人',
    colRatio: '承担比例',
    colIncome: '月收入参考',
    colAnnualShare: '年度分摊额',
    colMonthlyShare: '月均分摊额',
    totalRowLabel: '合计（校验等于子女净承担）',

    comparisonTitle: '四种护理方式横向对比',
    comparisonSubtitle:
      '基于当前老人数量、生活费、医疗自付与养老金水平，横向对比自理、居家护工、住家保姆与养老院的年度预算与照护体验',
    colCareMode: '护理方式',
    colMonthlyCare: '护理月费',
    colAnnualCare: '护理年费',
    colAnnualTotal: '年度总成本',
    colChildrenNet: '子女年度净承担',
    colChildTime: '子女时间投入',
    colQualityHint: '老人生活质量提示',
    currentBadge: '当前方案',
    lowestBadge: '成本最低',
    timeLevelLabels: {
      high: '高（亲力照护）',
      medium: '中（日常协调）',
      low: '低（定期探望）',
      lowest: '最低（机构托管）',
    },
    qualityHints: {
      self_care: '熟悉居家环境、自主性强，适合健康自理阶段，需警惕跌倒与突发慢病',
      home_caregiver: '白天有人陪护就医与配餐，兼顾熟悉环境与子女减负，夜间仍需家人照应',
      live_in_nanny: '24 小时贴身照料、饮食作息稳定，需预留保姆房间并注意磨合与监管',
      nursing_home: '专业医护与康复配套完善、突发响应快，需关注老人心理适应与定期探望',
    },

    chartTitle: '未来 5 年成本增长预测（按医疗通胀率）',
    chartSubtitle:
      '第 1 年等于当前年度预算；第 2–5 年医疗自付部分按医疗年通胀率复利递增',
    legendAnnualTotal: '年度赡养总成本',
    legendNetChildren: '子女年度净承担',
    yearLabel: y => `第 ${y} 年`,
    colYear: '年份',
    colInflationFactor: '医疗通胀系数',
    colMedicalOutOfPocket: '医疗自付',
    colYearTotal: '当年总成本',
    colYearNetChildren: '子女净承担',
    colCumulativeTotal: '累计总成本',
    fiveYearTotalSummary: (sumTotal, sumNet) =>
      `5 年累计总成本 ¥${sumTotal} · 5 年累计子女净承担 ¥${sumNet}`,

    adviceTitle: '规划建议与注意事项',
    adviceCrossRegionInsurance:
      '尽早办理父母医保异地就医备案（及门诊慢特病认定），可显著降低跨城随迁或长期居住时的自付比例。',
    adviceCareByAbility: ageGroup =>
      ageGroup === '80+'
        ? '80 岁以上高龄阶段失能与突发风险上升，建议每半年评估一次自理能力（ADL），及时从居家自理衔接至专业护工或医养结合机构。'
        : '护理方式应按老人实际自理能力动态调整：完全自理期优先适老化环境与定期体检，半失能后再引入日间护工或住家照护。',
    adviceRenovationAmortize: (oneTime, perYear) =>
      `本次一次性适老化改造预算 ¥${oneTime}（防滑地垫、卫生间扶手、感应夜灯等），已按 5 年均摊为 ¥${perYear}/年 计入年度预算，建议在改造首年预留整笔现金。`,
    adviceEmergencyReserve: (reserve, months) =>
      `建议由子女共同设立 ¥${reserve} 的专款医疗应急储备金（覆盖 ${months} 个月全额医疗费及住院押金缓冲），避免突发住院打乱日常现金流。`,
    advicePensionSurplus: surplus =>
      `当前父母养老金可覆盖全部测算支出且年余 ¥${surplus}，建议将结余单独留存为父母高龄护理准备金，不与子女日常资金混用。`,
    disclaimer:
      '提示：以上测算基于您输入的消费、医保报销与医疗通胀假设，各地物价、长护险政策及医院收费存在差异，结果仅供参考。',

    errorTitle: '输入参数有误，请检查后重试：',
    errors: {
      empty_parent_count: '请输入赡养老人数量',
      invalid_parent_count: '老人数量必须为整数',
      parent_count_out_of_range: '老人数量需在 1–4 位之间',
      empty_monthly_living: '请输入每位老人月均生活费',
      invalid_monthly_living: '月均生活费格式无效',
      monthly_living_out_of_range: '月均生活费需在 0–500,000 元之间',
      invalid_housing_extra: '居住附加月费格式无效',
      housing_extra_out_of_range: '居住附加月费需在 0–500,000 元之间',
      empty_monthly_medical: '请输入每位老人月均医疗费',
      invalid_monthly_medical: '月均医疗费格式无效',
      monthly_medical_out_of_range: '月均医疗费需在 0–500,000 元之间',
      empty_reimbursement_pct: '请输入医保报销比例',
      invalid_reimbursement_pct: '医保报销比例格式无效',
      reimbursement_pct_out_of_range: '医保报销比例需在 0–100% 之间',
      empty_caregiver_fee: '请输入居家护工月费',
      invalid_caregiver_fee: '居家护工月费格式无效',
      caregiver_fee_out_of_range: '居家护工月费需在 0–500,000 元之间',
      empty_nanny_fee: '请输入住家保姆月费',
      invalid_nanny_fee: '住家保姆月费格式无效',
      nanny_fee_out_of_range: '住家保姆月费需在 0–500,000 元之间',
      empty_nursing_home_fee: '请输入养老院单人月费',
      invalid_nursing_home_fee: '养老院单人月费格式无效',
      nursing_home_fee_out_of_range: '养老院月费需在 0–500,000 元之间',
      empty_pension: '请输入父母养老金月均总收入',
      invalid_pension: '养老金金额格式无效',
      pension_out_of_range: '养老金金额需在 0–500,000 元之间',
      empty_renovation_cost: '请输入适老化改造费用',
      invalid_renovation_cost: '适老化改造费用格式无效',
      renovation_cost_out_of_range: '适老化改造费需在 0–1,000,000 元之间',
      empty_medical_inflation: '请输入医疗年通胀率',
      invalid_medical_inflation: '医疗通胀率格式无效',
      medical_inflation_out_of_range: '医疗通胀率需在 0–30% 之间',
      empty_child_count: '请输入子女数量',
      invalid_child_count: '子女数量必须为整数',
      child_count_out_of_range: '子女数量需在 1–6 人之间',
      empty_child_income: '请填写每位子女的月收入',
      invalid_child_income: '子女月收入格式无效',
      child_income_out_of_range: '子女月收入需在 0–10,000,000 元之间',
      child_income_sum_zero: '按收入比例分摊时，子女总收入必须大于 0',
      empty_child_pct: '请填写每位子女的分摊比例',
      invalid_child_pct: '分摊比例格式无效',
      child_pct_out_of_range: '每位子女分摊比例需在 0–100% 之间',
      child_pct_sum_not_100: '自定义分摊比例之和必须等于 100%',
    },
  },
  'en-US': {
    presetsTitle: 'Common Elderly Care Scenarios',
    presetLabels: {
      alone_self_care: 'Living Alone & Self-Care (2 Parents)',
      home_caregiver_split: 'Home Caregiver + Renovation (By Income)',
      live_in_nanny_80plus: '80+ Live-In Nanny (3 Children by Income)',
      nursing_home_tier1: 'Tier-1 Nursing Home (2 Parents Equal Split)',
      pension_self_sufficient: 'Pension Covers All Costs (Zero Net Burden)',
    },
    resetBtn: 'Reset Demo',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',

    profileCardTitle: 'Parents Profile, Living Arrangement & Base Costs',
    parentCountLabel: 'Number of Parents',
    ageGroupLabel: 'Primary Age Group',
    ageGroupNames: {
      '60-69': '60–69 yrs (Active)',
      '70-79': '70–79 yrs (Chronic Care)',
      '80+': '80+ yrs (High Care Need)',
    },
    livingModeLabel: 'Living Arrangement',
    livingModeNames: {
      with_children: 'With Children',
      alone: 'Living Alone',
      live_in_nanny: 'Home w/ Live-In Nanny',
      nursing_home: 'Nursing Home',
    },
    cityTierLabel: 'City Cost Tier',
    cityTierNames: {
      tier1: 'Tier-1 Metro',
      new_tier1: 'New Tier-1 City',
      tier2_3: 'Tier-2 / Tier-3 City',
      county: 'County / Town',
    },
    applyCityRefBtn: 'Apply Tier Ref Costs',
    monthlyLivingLabel: 'Monthly Living Cost / Parent (¥)',
    monthlyHousingLabel: 'Extra Monthly Housing / Utilities (¥)',
    monthlyHousingHint: 'Utilities/property fee or rent support; enter 0 if living together or bundled',
    monthlyMedicalLabel: 'Gross Monthly Medical / Parent (¥)',
    reimbursementLabel: 'Insurance Reimbursement (%)',
    medicalInflationLabel: 'Annual Medical Inflation (%)',
    pensionLabel: 'Total Parents Monthly Pension (¥)',
    pensionHint: 'Combined monthly pension income offsetting total elderly care costs',

    careSplitCardTitle: 'Care Mode, Aging Renovation & Child Split',
    careModeLabel: 'Selected Care Mode',
    careModeNames: {
      self_care: 'Self-Care (Family)',
      home_caregiver: 'Home Caregiver (Part-time)',
      live_in_nanny: 'Live-In Nanny (24h)',
      nursing_home: 'Nursing Home',
    },
    caregiverFeeLabel: 'Home Caregiver Monthly Fee (¥)',
    nannyFeeLabel: 'Live-In Nanny Monthly Fee (¥)',
    nursingHomeFeeLabel: 'Nursing Home Monthly / Parent (¥)',
    renovationToggleLabel: 'Aging-Friendly Home Renovation',
    renovationYes: 'Needed',
    renovationNo: 'Not Needed',
    renovationCostLabel: 'One-Time Renovation Fee (¥)',
    renovationHint: 'Amortized over 5 years in annual budget; Year-1 cash outlay shown below',
    childCountLabel: 'Number of Children',
    splitModeLabel: 'Cost Split Method',
    splitModeNames: {
      equal: 'Equal Split',
      by_income: 'By Income',
      custom: 'Custom %',
    },
    childLabel: idx => `Child ${idx}`,
    childIncomeLabel: 'Monthly Income (¥)',
    childCustomPctLabel: 'Share (%)',
    customPctSumLabel: 'Share Sum',

    kpiAnnualTotal: 'Annual Gross Care Budget',
    kpiMonthlyAndFirstYear: (monthly, cashFirstYear, hasRenovation) =>
      `¥${monthly}/mo${hasRenovation ? ` · Y1 Cash ¥${cashFirstYear}` : ''}`,
    kpiNetChildren: 'Net Children Burden (After Pension)',
    kpiPensionOffsetDetail: (pension, coveragePct, surplus) =>
      Number(surplus.replace(/,/g, '')) > 0
        ? `Pension ¥${pension}/yr (100% covered, surplus ¥${surplus})`
        : `Pension offsets ¥${pension}/yr (${coveragePct}% covered)`,
    kpiAvgPerChild: 'Per-Child Split (Annual / Monthly)',
    kpiPerChildRange: (min, max) =>
      min === max ? `Equal ¥${min}/yr each` : `Range ¥${min} – ¥${max}/yr`,
    kpiEmergencyReserve: 'Recommended Medical Reserve',
    kpiReserveFormula: (months, hospitalBuffer, perChild) =>
      `${months}mo gross medical + ¥${hospitalBuffer} hospital buffer · ¥${perChild}/child`,

    breakdownTitle: 'Annual Care Cost Breakdown',
    itemLiving: 'Daily Living Expenses',
    itemHousing: 'Housing & Utilities Extra',
    itemMedicalNet: 'Out-of-Pocket Medical',
    itemCare: 'Caregiver / Nanny / Nursing Home',
    itemRenovationAmortized: 'Renovation (5-Yr Amortized)',
    medicalReimbursedNote: (gross, saved) =>
      `Gross medical ¥${gross}/yr; insurance saves ¥${saved}/yr`,
    pensionFullyCoveredBanner: surplus =>
      `Parents' pension fully covers the annual budget with ¥${surplus}/yr surplus. Net children burden is ¥0.00.`,

    splitTableTitle: 'Children Cost-Sharing Breakdown',
    colChild: 'Child',
    colRatio: 'Share %',
    colIncome: 'Monthly Income',
    colAnnualShare: 'Annual Share',
    colMonthlyShare: 'Monthly Share',
    totalRowLabel: 'Total (Matches Net Children Burden)',

    comparisonTitle: 'Care Mode Comparison',
    comparisonSubtitle:
      'Compare annual budget, children net burden, time commitment, and elder quality of life across all care modes',
    colCareMode: 'Care Mode',
    colMonthlyCare: 'Monthly Care',
    colAnnualCare: 'Annual Care',
    colAnnualTotal: 'Annual Total',
    colChildrenNet: 'Net Children',
    colChildTime: 'Child Time',
    colQualityHint: 'Quality of Life Tip',
    currentBadge: 'Selected',
    lowestBadge: 'Lowest Cost',
    timeLevelLabels: {
      high: 'High (Hands-on)',
      medium: 'Medium (Coord.)',
      low: 'Low (Visits)',
      lowest: 'Lowest (Facility)',
    },
    qualityHints: {
      self_care: 'Familiar home & high autonomy; watch for fall hazards and chronic condition changes',
      home_caregiver: 'Daytime meal/medical help at home; family still covers nights and emergencies',
      live_in_nanny: '24h consistent home care; requires spare room and periodic oversight',
      nursing_home: 'On-site medical & rehab staff with fast response; support emotional transition',
    },

    chartTitle: '5-Year Cost Growth Projection (Medical Inflation)',
    chartSubtitle:
      'Year 1 equals current annual cost; Years 2–5 compound medical out-of-pocket costs by medical inflation rate',
    legendAnnualTotal: 'Annual Gross Cost',
    legendNetChildren: 'Net Children Burden',
    yearLabel: y => `Year ${y}`,
    colYear: 'Year',
    colInflationFactor: 'Med. Factor',
    colMedicalOutOfPocket: 'Net Medical',
    colYearTotal: 'Annual Total',
    colYearNetChildren: 'Net Children',
    colCumulativeTotal: 'Cumulative Total',
    fiveYearTotalSummary: (sumTotal, sumNet) =>
      `5-Yr Cumulative Total ¥${sumTotal} · 5-Yr Net Children ¥${sumNet}`,

    adviceTitle: 'Planning Recommendations & Notes',
    adviceCrossRegionInsurance:
      'Register cross-region medical insurance settlement and chronic outpatient coverage early to reduce out-of-pocket medical bills if parents relocate.',
    adviceCareByAbility: ageGroup =>
      ageGroup === '80+'
        ? 'For ages 80+, reassess Activities of Daily Living (ADL) every 6 months to transition smoothly from self-care to professional caregiver or nursing care.'
        : 'Match care mode to actual mobility and ADL independence: prioritize home safety in active years before adding hired care.',
    adviceRenovationAmortize: (oneTime, perYear) =>
      `One-time aging renovation (¥${oneTime}) is amortized over 5 years at ¥${perYear}/yr in the budget; keep full cash ready in Year 1.`,
    adviceEmergencyReserve: (reserve, months) =>
      `Maintain a dedicated ¥${reserve} medical emergency fund (${months} months of gross medical plus hospital deposit buffer) jointly across siblings.`,
    advicePensionSurplus: surplus =>
      `Parents' pension currently leaves ¥${surplus}/yr surplus; ring-fence this surplus for future high-dependency care needs.`,
    disclaimer:
      'Note: Estimates are based on your inputs and assumptions. Actual prices, long-term care insurance, and medical rules vary by city. For reference only.',

    errorTitle: 'Please fix the following input errors:',
    errors: {
      empty_parent_count: 'Enter number of parents',
      invalid_parent_count: 'Number of parents must be an integer',
      parent_count_out_of_range: 'Number of parents must be between 1 and 4',
      empty_monthly_living: 'Enter monthly living cost per parent',
      invalid_monthly_living: 'Invalid monthly living cost',
      monthly_living_out_of_range: 'Monthly living cost must be 0–500,000',
      invalid_housing_extra: 'Invalid monthly housing extra',
      housing_extra_out_of_range: 'Monthly housing extra must be 0–500,000',
      empty_monthly_medical: 'Enter monthly medical cost per parent',
      invalid_monthly_medical: 'Invalid monthly medical cost',
      monthly_medical_out_of_range: 'Monthly medical cost must be 0–500,000',
      empty_reimbursement_pct: 'Enter insurance reimbursement %',
      invalid_reimbursement_pct: 'Invalid reimbursement %',
      reimbursement_pct_out_of_range: 'Reimbursement % must be 0–100%',
      empty_caregiver_fee: 'Enter home caregiver monthly fee',
      invalid_caregiver_fee: 'Invalid caregiver monthly fee',
      caregiver_fee_out_of_range: 'Caregiver monthly fee must be 0–500,000',
      empty_nanny_fee: 'Enter live-in nanny monthly fee',
      invalid_nanny_fee: 'Invalid nanny monthly fee',
      nanny_fee_out_of_range: 'Nanny monthly fee must be 0–500,000',
      empty_nursing_home_fee: 'Enter nursing home monthly fee per parent',
      invalid_nursing_home_fee: 'Invalid nursing home fee',
      nursing_home_fee_out_of_range: 'Nursing home fee must be 0–500,000',
      empty_pension: 'Enter total monthly pension',
      invalid_pension: 'Invalid pension amount',
      pension_out_of_range: 'Pension must be 0–500,000',
      empty_renovation_cost: 'Enter aging renovation cost',
      invalid_renovation_cost: 'Invalid renovation cost',
      renovation_cost_out_of_range: 'Renovation cost must be 0–1,000,000',
      empty_medical_inflation: 'Enter medical inflation %',
      invalid_medical_inflation: 'Invalid medical inflation %',
      medical_inflation_out_of_range: 'Medical inflation % must be 0–30%',
      empty_child_count: 'Enter number of children',
      invalid_child_count: 'Number of children must be an integer',
      child_count_out_of_range: 'Number of children must be between 1 and 6',
      empty_child_income: 'Enter monthly income for every child',
      invalid_child_income: 'Invalid child income',
      child_income_out_of_range: 'Child income must be 0–10,000,000',
      child_income_sum_zero: 'Total children income must exceed 0 when splitting by income',
      empty_child_pct: 'Enter share % for every child',
      invalid_child_pct: 'Invalid child share %',
      child_pct_out_of_range: 'Each share % must be 0–100%',
      child_pct_sum_not_100: 'Custom split percentages must sum to 100%',
    },
  },
  'ja-JP': {
    presetsTitle: 'よくある扶養・介護シナリオプリセット',
    presetLabels: {
      alone_self_care: '独居自立・親2人（新1線都市）',
      home_caregiver_split: '訪問介護＋バリアフリー改修（収入按分）',
      live_in_nanny_80plus: '80歳以上・住み込み介護（子3人収入按分）',
      nursing_home_tier1: '一線都市介護施設・親2人（均等割）',
      pension_self_sufficient: '年金で全額カバー（子の純負担 0）',
    },
    resetBtn: '例に戻す',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',

    profileCardTitle: '親の状況・居住形態と基本費用',
    parentCountLabel: '扶養する親の人数 (人)',
    ageGroupLabel: '主な年齢層',
    ageGroupNames: {
      '60-69': '60–69歳（元気期）',
      '70-79': '70–79歳（慢性疾患管理）',
      '80+': '80歳以上（要介護リスク高）',
    },
    livingModeLabel: '居住形態',
    livingModeNames: {
      with_children: '子と同居',
      alone: '親のみ独居',
      live_in_nanny: '住み込みヘルパー',
      nursing_home: '介護施設入居',
    },
    cityTierLabel: '都市生活費ランク',
    cityTierNames: {
      tier1: '一線都市',
      new_tier1: '新一線都市',
      tier2_3: '二・三線都市',
      county: '地方・県城',
    },
    applyCityRefBtn: '参考単価を反映',
    monthlyLivingLabel: '親1人あたり月額生活費 (¥/人/月)',
    monthlyHousingLabel: '住居・光熱費追加月額 (¥/月)',
    monthlyHousingHint: '独居の光熱・管理費補助など。同居や施設込みの場合は 0',
    monthlyMedicalLabel: '親1人あたり月額医療費総額 (¥/人/月)',
    reimbursementLabel: '医療保険還付率 (%)',
    medicalInflationLabel: '想定医療インフレ率 (%/年)',
    pensionLabel: '親の年金月額合計 (¥/月)',
    pensionHint: '親全員の月額年金収入合計（総費用から控除されます）',

    careSplitCardTitle: '介護方法・バリアフリー改修と子の分担',
    careModeLabel: '現在の介護方法',
    careModeNames: {
      self_care: '自立・家族介護',
      home_caregiver: '訪問ヘルパー（日中）',
      live_in_nanny: '住み込み介護（24時間）',
      nursing_home: '介護施設（月額）',
    },
    caregiverFeeLabel: '訪問ヘルパー月額 (¥/月)',
    nannyFeeLabel: '住み込み介護月額 (¥/月)',
    nursingHomeFeeLabel: '介護施設月額 (¥/人/月)',
    renovationToggleLabel: 'バリアフリー改修（手すり・段差解消等）',
    renovationYes: '改修あり',
    renovationNo: '改修なし',
    renovationCostLabel: '一時改修費用 (¥)',
    renovationHint: '5年均等割で年間予算に算入し、初年度一括現金支出も併記します',
    childCountLabel: '分担する子の人数 (人)',
    splitModeLabel: '子の費用分担方式',
    splitModeNames: {
      equal: '均等割',
      by_income: '収入比例',
      custom: 'カスタム比率',
    },
    childLabel: idx => `子 ${idx}`,
    childIncomeLabel: '月収 (¥)',
    childCustomPctLabel: '割合 (%)',
    customPctSumLabel: '合計割合',

    kpiAnnualTotal: '年間扶養・介護総コスト（予算ベース）',
    kpiMonthlyAndFirstYear: (monthly, cashFirstYear, hasRenovation) =>
      `月平均 ¥${monthly}${hasRenovation ? ` · 初年度改修込現金 ¥${cashFirstYear}` : ''}`,
    kpiNetChildren: '年金控除後・子の純負担額',
    kpiPensionOffsetDetail: (pension, coveragePct, surplus) =>
      Number(surplus.replace(/,/g, '')) > 0
        ? `年金 ¥${pension}/年（100%カバー、余剰 ¥${surplus}）`
        : `年金控除 ¥${pension}/年（カバー率 ${coveragePct}%）`,
    kpiAvgPerChild: '子1人あたり分担額（年 / 月）',
    kpiPerChildRange: (min, max) =>
      min === max ? `均等 ¥${min}/年` : `年額レンジ ¥${min} – ¥${max}`,
    kpiEmergencyReserve: '推奨緊急医療予備資金',
    kpiReserveFormula: (months, hospitalBuffer, perChild) =>
      `医療費 ${months}ヶ月分 + 入院保証金 ¥${hospitalBuffer} · 1人あたり ¥${perChild}`,

    breakdownTitle: '年間コスト構成内訳',
    itemLiving: '基本生活費',
    itemHousing: '住居・光熱追加費',
    itemMedicalNet: '保険控除後の自己負担医療費',
    itemCare: '介護・ヘルパー・施設費',
    itemRenovationAmortized: 'バリアフリー改修（5年均等）',
    medicalReimbursedNote: (gross, saved) =>
      `医療費総額 ¥${gross}/年、保険還付による軽減 ¥${saved}/年`,
    pensionFullyCoveredBanner: surplus =>
      `親の年金で年間予算を全額カバーでき（年余剰 ¥${surplus}）、子の純負担は ¥0.00 です。`,

    splitTableTitle: '子ごとの分担内訳',
    colChild: '分担者',
    colRatio: '負担割合',
    colIncome: '月収参考',
    colAnnualShare: '年間負担額',
    colMonthlyShare: '月平均負担額',
    totalRowLabel: '合計（子の純負担額と一致）',

    comparisonTitle: '4つの介護方法の横並び比較',
    comparisonSubtitle:
      '現在の生活費・医療費・年金を前提に、自立・訪問ヘルパー・住み込み・介護施設の年間コストと介護体験を比較します',
    colCareMode: '介護方法',
    colMonthlyCare: '介護月額',
    colAnnualCare: '介護年額',
    colAnnualTotal: '年間総コスト',
    colChildrenNet: '子の年間純負担',
    colChildTime: '子の時間負担',
    colQualityHint: '親の生活の質ヒント',
    currentBadge: '選択中',
    lowestBadge: '最安',
    timeLevelLabels: {
      high: '大（家族中心）',
      medium: '中（調整必要）',
      low: '小（定期訪問）',
      lowest: '最小（施設委託）',
    },
    qualityHints: {
      self_care: '住み慣れた自宅で自由度が高い一方、転倒や急変への見守り体制が必須',
      home_caregiver: '日中の通院・食事支援と自宅環境を両立。夜間は家族対応が必要',
      live_in_nanny: '24時間ケアで生活リズムが安定。居室の確保と相性確認が重要',
      nursing_home: '専門医療・リハビリ体制と緊急対応が充実。心理的適応のサポートを',
    },

    chartTitle: '今後5年間のコスト推移予測（医療インフレ反映）',
    chartSubtitle:
      '1年目は当年度予算と同額、2–5年目は自己負担医療費が医療インフレ率で増加します',
    legendAnnualTotal: '年間総コスト',
    legendNetChildren: '子の純負担額',
    yearLabel: y => `${y}年目`,
    colYear: '年次',
    colInflationFactor: '医療インフレ倍率',
    colMedicalOutOfPocket: '医療自己負担',
    colYearTotal: '年間総コスト',
    colYearNetChildren: '子の純負担',
    colCumulativeTotal: '累計総コスト',
    fiveYearTotalSummary: (sumTotal, sumNet) =>
      `5年累計総コスト ¥${sumTotal} · 5年累計子の純負担 ¥${sumNet}`,

    adviceTitle: '計画アドバイス・注意事項',
    adviceCrossRegionInsurance:
      '遠隔地受診（異地就医）届出や慢性疾患外来認定を早めに確認・登録しておくと、転居・同居時の医療自己負担を抑えられます。',
    adviceCareByAbility: ageGroup =>
      ageGroup === '80+'
        ? '80歳以上はADL（日常生活動作）の変化が早いため、半年ごとに介護度を見直し、専門ケアへの切替を計画してください。'
        : '自立期は住環境の安全対策を優先し、身体機能の変化に応じて段階的に訪問介護や施設ケアへ移行するのが合理的です。',
    adviceRenovationAmortize: (oneTime, perYear) =>
      `一時改修費 ¥${oneTime} は 5年均等（¥${perYear}/年）で年間予算に組み込んでいますが、初年度は一括資金の確保が必要です。`,
    adviceEmergencyReserve: (reserve, months) =>
      `突発的な入院に備え、兄弟姉妹で医療費 ${months}ヶ月分＋入院保証金を含む ¥${reserve} の緊急予備資金を確保することをおすすめします。`,
    advicePensionSurplus: surplus =>
      `親の年金で年間 ¥${surplus} の余剰が生じています。将来の重度介護移行に備えて親専用口座に積み立てておくと安心です。`,
    disclaimer:
      '注記：試算結果は入力値に基づく概算であり、地域物価・介護保険制度・医療機関により異なります。参考値としてご利用ください。',

    errorTitle: '入力内容を確認してください：',
    errors: {
      empty_parent_count: '親の人数を入力してください',
      invalid_parent_count: '親の人数は整数で入力してください',
      parent_count_out_of_range: '親の人数は 1〜4 人の範囲で指定してください',
      empty_monthly_living: '親1人あたり月額生活費を入力してください',
      invalid_monthly_living: '月額生活費が無効です',
      monthly_living_out_of_range: '月額生活費は 0〜500,000 の範囲で入力してください',
      invalid_housing_extra: '住居・光熱追加月額が無効です',
      housing_extra_out_of_range: '住居・光熱追加月額は 0〜500,000 の範囲で入力してください',
      empty_monthly_medical: '親1人あたり月額医療費を入力してください',
      invalid_monthly_medical: '月額医療費が無効です',
      monthly_medical_out_of_range: '月額医療費は 0〜500,000 の範囲で入力してください',
      empty_reimbursement_pct: '医療保険還付率を入力してください',
      invalid_reimbursement_pct: '医療保険還付率が無効です',
      reimbursement_pct_out_of_range: '還付率は 0〜100% の範囲で入力してください',
      empty_caregiver_fee: '訪問ヘルパー月額を入力してください',
      invalid_caregiver_fee: '訪問ヘルパー月額が無効です',
      caregiver_fee_out_of_range: '訪問ヘルパー月額は 0〜500,000 の範囲で入力してください',
      empty_nanny_fee: '住み込み介護月額を入力してください',
      invalid_nanny_fee: '住み込み介護月額が無効です',
      nanny_fee_out_of_range: '住み込み介護月額は 0〜500,000 の範囲で入力してください',
      empty_nursing_home_fee: '介護施設月額を入力してください',
      invalid_nursing_home_fee: '介護施設月額が無効です',
      nursing_home_fee_out_of_range: '介護施設月額は 0〜500,000 の範囲で入力してください',
      empty_pension: '親の年金月額合計を入力してください',
      invalid_pension: '年金額が無効です',
      pension_out_of_range: '年金額は 0〜500,000 の範囲で入力してください',
      empty_renovation_cost: '改修費用を入力してください',
      invalid_renovation_cost: '改修費用が無効です',
      renovation_cost_out_of_range: '改修費用は 0〜1,000,000 の範囲で入力してください',
      empty_medical_inflation: '医療インフレ率を入力してください',
      invalid_medical_inflation: '医療インフレ率が無効です',
      medical_inflation_out_of_range: '医療インフレ率は 0〜30% の範囲で入力してください',
      empty_child_count: '子の人数を入力してください',
      invalid_child_count: '子の人数は整数で入力してください',
      child_count_out_of_range: '子の人数は 1〜6 人の範囲で指定してください',
      empty_child_income: 'すべての子の月収を入力してください',
      invalid_child_income: '子の月収が無効です',
      child_income_out_of_range: '子の月収は 0〜10,000,000 の範囲で入力してください',
      child_income_sum_zero: '収入比例分担の場合、子の合計月収は 0 より大きい必要があります',
      empty_child_pct: 'すべての子の分担割合を入力してください',
      invalid_child_pct: '分担割合が無効です',
      child_pct_out_of_range: '各子の割合は 0〜100% の範囲で入力してください',
      child_pct_sum_not_100: 'カスタム割合の合計は 100% である必要があります',
    },
  },
}

function FiveYearGrowthChart({
  series,
  ui,
}: {
  series: YearlyProjectionPoint[]
  ui: UiCopy
}) {
  const width = 640
  const height = 240
  const padL = 62
  const padR = 24
  const padT = 20
  const padB = 34
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const maxY = Math.max(
    1,
    ...series.flatMap(p => [p.annualTotalCostYuan, p.annualNetChildrenBurdenYuan])
  )

  const xFor = (idx: number) =>
    series.length <= 1 ? padL : padL + (idx / (series.length - 1)) * plotW
  const yFor = (val: number) => padT + plotH - (val / maxY) * plotH

  const buildPath = (getter: (p: YearlyProjectionPoint) => number) =>
    series
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)},${yFor(getter(p)).toFixed(1)}`
      )
      .join(' ')

  const totalPath = buildPath(p => p.annualTotalCostYuan)
  const netPath = buildPath(p => p.annualNetChildrenBurdenYuan)
  const yTicks = [0, 0.25, 0.5, 0.75, 1]

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[460px] h-auto select-none"
        role="img"
        aria-label={ui.chartTitle}
      >
        {yTicks.map(t => {
          const y = padT + plotH - t * plotH
          const val = Math.round(maxY * t)
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                className="stroke-gray-200 dark:stroke-gray-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
              </text>
            </g>
          )
        })}

        {series.map((p, idx) => (
          <text
            key={p.year}
            x={xFor(idx)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-500 dark:fill-gray-400 text-[11px]"
          >
            {ui.yearLabel(p.year)}
          </text>
        ))}

        <path
          d={totalPath}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d={netPath}
          fill="none"
          stroke="#10b981"
          strokeWidth={3}
          strokeLinecap="round"
        />

        {series.map((p, idx) => (
          <g key={p.year}>
            <circle
              cx={xFor(idx)}
              cy={yFor(p.annualTotalCostYuan)}
              r={3.5}
              fill="#f59e0b"
            />
            <circle
              cx={xFor(idx)}
              cy={yFor(p.annualNetChildrenBurdenYuan)}
              r={4}
              fill="#10b981"
            />
          </g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-5 text-xs text-gray-600 dark:text-gray-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-amber-500 inline-block" />
          {ui.legendAnnualTotal}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
          {ui.legendNetChildren}
        </span>
      </div>
    </div>
  )
}

export default function ElderlyCareCostPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [raw, setRaw] = useState<ElderlyCareRawInput>(DEFAULT_RAW)

  const updateField = <K extends keyof ElderlyCareRawInput>(
    key: K,
    value: ElderlyCareRawInput[K]
  ) => {
    setRaw(prev => ({ ...prev, [key]: value }))
  }

  const applyCityTierRef = (tier: CityTier) => {
    const meta = CITY_TIER_META[tier]
    setRaw(prev => ({
      ...prev,
      cityTier: tier,
      monthlyLivingPerParent: String(meta.monthlyLivingPerParent),
      monthlyHousingExtra:
        prev.livingMode === 'alone'
          ? String(meta.monthlyHousingExtraAlone)
          : prev.livingMode === 'nursing_home'
            ? '0'
            : prev.monthlyHousingExtra,
      monthlyMedicalPerParent: String(meta.monthlyMedicalPerParent),
      homeCaregiverMonthlyFee: String(meta.homeCaregiverMonthlyFee),
      liveInNannyMonthlyFee: String(meta.liveInNannyMonthlyFee),
      nursingHomeMonthlyFeePerParent: String(meta.nursingHomeMonthlyFeePerParent),
    }))
  }

  const handleAgeGroupChange = (ageGroup: AgeGroup) => {
    setRaw(prev => ({
      ...prev,
      ageGroup,
      medicalInflationPct: String(AGE_GROUP_META[ageGroup].defaultMedicalInflationPct),
    }))
  }

  const handleLivingModeChange = (livingMode: LivingMode) => {
    setRaw(prev => {
      const next: ElderlyCareRawInput = { ...prev, livingMode }
      if (livingMode === 'nursing_home') {
        next.careMode = 'nursing_home'
      } else if (livingMode === 'live_in_nanny') {
        next.careMode = 'live_in_nanny'
      }
      return next
    })
  }

  const updateChildIncome = (idx: number, val: string) => {
    setRaw(prev => {
      const next = [...prev.childIncomes]
      next[idx] = val
      return { ...prev, childIncomes: next }
    })
  }

  const updateChildCustomPct = (idx: number, val: string) => {
    setRaw(prev => {
      const next = [...prev.childCustomPcts]
      next[idx] = val
      return { ...prev, childCustomPcts: next }
    })
  }

  const applyPreset = (presetRaw: ElderlyCareRawInput) => {
    setRaw({
      ...presetRaw,
      childIncomes: [...presetRaw.childIncomes],
      childCustomPcts: [...presetRaw.childCustomPcts],
    })
  }

  const clearAll = () => {
    setRaw({
      parentCount: '2',
      ageGroup: '70-79',
      livingMode: 'alone',
      cityTier: 'new_tier1',
      monthlyLivingPerParent: '',
      monthlyHousingExtra: '0',
      monthlyMedicalPerParent: '',
      medicalReimbursementPct: '65',
      careMode: 'self_care',
      homeCaregiverMonthlyFee: '',
      liveInNannyMonthlyFee: '',
      nursingHomeMonthlyFeePerParent: '',
      parentsMonthlyPension: '',
      needsRenovation: false,
      renovationCost: '0',
      medicalInflationPct: '6',
      childCount: '2',
      splitMode: 'equal',
      childIncomes: ['15000', '10000', '10000', '10000', '10000', '10000'],
      childCustomPcts: ['50', '50', '0', '0', '0', '0'],
    })
  }

  const parsedChildCount = useMemo(() => {
    const n = Number(raw.childCount)
    if (!Number.isInteger(n) || n < 1 || n > 6) return 2
    return n
  }, [raw.childCount])

  const customPctSum = useMemo(() => {
    let sum = 0
    for (let i = 0; i < parsedChildCount; i += 1) {
      const v = Number(raw.childCustomPcts[i] ?? '')
      if (!Number.isFinite(v)) return null
      sum += v
    }
    return Math.round(sum * 100) / 100
  }, [raw.childCustomPcts, parsedChildCount])

  const outcome = useMemo(() => calculateElderlyCareCost(raw), [raw])

  const reportText = useMemo(() => {
    if (!('data' in outcome)) return ''
    const d = outcome.data
    const lines = [
      `[${ui.kpiAnnualTotal}] ¥${formatMoney(d.annualTotalCostYuan)} (¥${formatMoney(d.monthlyTotalCostYuan)}/mo)`,
      `[${ui.kpiNetChildren}] ¥${formatMoney(d.annualNetChildrenBurdenYuan)} (¥${formatMoney(d.monthlyNetChildrenBurdenYuan)}/mo)`,
      `[${ui.kpiEmergencyReserve}] ¥${formatMoney(d.emergencyMedicalReserveYuan)}`,
      ...d.childShares.map(
        c =>
          `- ${ui.childLabel(c.index)} (${c.ratioPct}%): ¥${formatMoney(c.annualYuan)}/yr (¥${formatMoney(c.monthlyYuan)}/mo)`
      ),
      ...d.fiveYearProjection.map(
        p =>
          `- ${ui.yearLabel(p.year)}: Total ¥${formatMoney(p.annualTotalCostYuan)}, Net Children ¥${formatMoney(p.annualNetChildrenBurdenYuan)}`
      ),
    ]
    return lines.join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {'data' in outcome && <CopyButton text={reportText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_RAW)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ELDERLY_CARE_SCENARIO_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.raw)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors"
              >
                {ui.presetLabels[p.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Parents Profile, Living & Base Expenses */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Home className="w-4 h-4 text-emerald-500" />
              <h2>{ui.profileCardTitle}</h2>
            </div>

            {/* Parent count & Age group */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.parentCountLabel}
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {['1', '2', '3', '4'].map(cnt => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => updateField('parentCount', cnt)}
                      className={`py-2 rounded-lg border text-xs font-mono font-medium transition-colors ${
                        raw.parentCount === cnt
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.ageGroupLabel}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {AGE_GROUP_ORDER.map(ag => (
                    <button
                      key={ag}
                      type="button"
                      onClick={() => handleAgeGroupChange(ag)}
                      className={`px-2 py-2 rounded-lg border text-[11px] font-medium transition-colors ${
                        raw.ageGroup === ag
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {ag}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.ageGroupNames[raw.ageGroup]}
                </p>
              </div>
            </div>

            {/* Living mode */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.livingModeLabel}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {LIVING_MODE_ORDER.map(lm => (
                  <button
                    key={lm}
                    type="button"
                    onClick={() => handleLivingModeChange(lm)}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                      raw.livingMode === lm
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {ui.livingModeNames[lm]}
                  </button>
                ))}
              </div>
            </div>

            {/* City Tier */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.cityTierLabel}
                </label>
                <button
                  type="button"
                  onClick={() => applyCityTierRef(raw.cityTier)}
                  className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  {ui.applyCityRefBtn}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CITY_TIER_ORDER.map(ct => (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => applyCityTierRef(ct)}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
                      raw.cityTier === ct
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {ui.cityTierNames[ct]}
                  </button>
                ))}
              </div>
            </div>

            {/* Monthly Living & Housing Extra */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.monthlyLivingLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={raw.monthlyLivingPerParent}
                  onChange={e => updateField('monthlyLivingPerParent', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.monthlyHousingLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={raw.monthlyHousingExtra}
                  onChange={e => updateField('monthlyHousingExtra', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.monthlyHousingHint}
                </p>
              </div>
            </div>

            {/* Medical, Reimbursement & Inflation */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.monthlyMedicalLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={raw.monthlyMedicalPerParent}
                  onChange={e => updateField('monthlyMedicalPerParent', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.reimbursementLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  value={raw.medicalReimbursementPct}
                  onChange={e => updateField('medicalReimbursementPct', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.medicalInflationLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  value={raw.medicalInflationPct}
                  onChange={e => updateField('medicalInflationPct', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            {/* Parents Pension */}
            <div className="pt-1 border-t border-gray-100 dark:border-gray-800">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.pensionLabel}
              </label>
              <input
                type="number"
                min="0"
                step="200"
                value={raw.parentsMonthlyPension}
                onChange={e => updateField('parentsMonthlyPension', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                {ui.pensionHint}
              </p>
            </div>
          </div>

          {/* Card 2: Care Mode, Renovation & Children Split */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Sliders className="w-4 h-4 text-blue-500" />
              <h2>{ui.careSplitCardTitle}</h2>
            </div>

            {/* Care Mode selector */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.careModeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CARE_MODE_ORDER.map(cm => (
                  <button
                    key={cm}
                    type="button"
                    onClick={() => updateField('careMode', cm)}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                      raw.careMode === cm
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {ui.careModeNames[cm]}
                  </button>
                ))}
              </div>
            </div>

            {/* Care Fees (all 3 editable for comparison) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.caregiverFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={raw.homeCaregiverMonthlyFee}
                  onChange={e => updateField('homeCaregiverMonthlyFee', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.nannyFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={raw.liveInNannyMonthlyFee}
                  onChange={e => updateField('liveInNannyMonthlyFee', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.nursingHomeFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="200"
                  value={raw.nursingHomeMonthlyFeePerParent}
                  onChange={e =>
                    updateField('nursingHomeMonthlyFeePerParent', e.target.value)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            {/* Aging Renovation */}
            <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-200">
                  {ui.renovationToggleLabel}
                </span>
                <div className="flex gap-1.5">
                  {([false, true] as const).map(flag => (
                    <button
                      key={String(flag)}
                      type="button"
                      onClick={() => updateField('needsRenovation', flag)}
                      className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                        raw.needsRenovation === flag
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {flag ? ui.renovationYes : ui.renovationNo}
                    </button>
                  ))}
                </div>
              </div>

              {raw.needsRenovation && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.renovationCostLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={raw.renovationCost}
                    onChange={e => updateField('renovationCost', e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono text-sm"
                  />
                  <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.renovationHint}
                  </p>
                </div>
              )}
            </div>

            {/* Children Count & Split Mode */}
            <div className="space-y-3 pt-1 border-t border-gray-100 dark:border-gray-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.childCountLabel}
                  </label>
                  <div className="grid grid-cols-6 gap-1">
                    {['1', '2', '3', '4', '5', '6'].map(cnt => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => updateField('childCount', cnt)}
                        className={`py-1.5 rounded-lg border text-xs font-mono font-medium transition-colors ${
                          raw.childCount === cnt
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.splitModeLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SPLIT_MODE_ORDER.map(sm => (
                      <button
                        key={sm}
                        type="button"
                        onClick={() => updateField('splitMode', sm)}
                        className={`px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          raw.splitMode === sm
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {ui.splitModeNames[sm]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {raw.splitMode === 'by_income' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {Array.from({ length: parsedChildCount }).map((_, idx) => (
                    <div key={idx}>
                      <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                        {ui.childLabel(idx + 1)} · {ui.childIncomeLabel}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="500"
                        value={raw.childIncomes[idx] ?? '10000'}
                        onChange={e => updateChildIncome(idx, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              {raw.splitMode === 'custom' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.customPctSumLabel}:
                    </span>
                    <span
                      className={`font-mono font-semibold ${
                        customPctSum !== null && Math.abs(customPctSum - 100) <= 0.05
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {customPctSum ?? '--'}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {Array.from({ length: parsedChildCount }).map((_, idx) => (
                      <div key={idx}>
                        <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                          {ui.childLabel(idx + 1)} · {ui.childCustomPctLabel}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="5"
                          value={raw.childCustomPcts[idx] ?? '0'}
                          onChange={e => updateChildCustomPct(idx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-rose-700 dark:text-rose-300 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{ui.errorTitle}</span>
            </div>
            <ul className="list-disc list-inside text-xs space-y-0.5 pl-1">
              {outcome.errors.map((err, idx) => (
                <li key={`${err.code}-${idx}`}>{ui.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results */}
        {'data' in outcome && (
          <>
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>{ui.kpiAnnualTotal}</span>
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.annualTotalCostYuan)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiMonthlyAndFirstYear(
                    formatMoney(outcome.data.monthlyTotalCostYuan),
                    formatMoney(outcome.data.firstYearCashOutlayYuan),
                    outcome.data.needsRenovation && outcome.data.oneTimeRenovationYuan > 0
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Wallet className="w-4 h-4" />
                  <span>{ui.kpiNetChildren}</span>
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.annualNetChildrenBurdenYuan)}
                </div>
                <div className="text-xs text-emerald-700/80 dark:text-emerald-400/80 font-mono">
                  {ui.kpiPensionOffsetDetail(
                    formatMoney(outcome.data.annualPensionYuan),
                    outcome.data.pensionCoveragePct.toFixed(1),
                    formatMoney(outcome.data.annualPensionSurplusYuan)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Scale className="w-4 h-4 text-blue-500" />
                  <span>{ui.kpiAvgPerChild}</span>
                </div>
                <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥
                  {formatMoney(
                    outcome.data.annualNetChildrenBurdenYuan / outcome.data.childCount
                  )}{' '}
                  <span className="text-xs font-normal text-gray-500">
                    / ¥
                    {formatMoney(
                      outcome.data.monthlyNetChildrenBurdenYuan / outcome.data.childCount
                    )}
                  </span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiPerChildRange(
                    formatMoney(
                      Math.min(...outcome.data.childShares.map(c => c.annualYuan))
                    ),
                    formatMoney(
                      Math.max(...outcome.data.childShares.map(c => c.annualYuan))
                    )
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <ShieldCheck className="w-4 h-4 text-rose-500" />
                  <span>{ui.kpiEmergencyReserve}</span>
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.emergencyMedicalReserveYuan)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiReserveFormula(
                    outcome.data.emergencyReserveMonths,
                    formatMoney(outcome.data.hospitalDepositBufferYuan),
                    formatMoney(outcome.data.emergencyReservePerChildYuan)
                  )}
                </div>
              </div>
            </div>

            {outcome.data.isFullyCoveredByPension && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {ui.pensionFullyCoveredBanner(
                    formatMoney(outcome.data.annualPensionSurplusYuan)
                  )}
                </span>
              </div>
            )}

            {/* Annual Cost Breakdown + Children Split */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Breakdown */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <h2>{ui.breakdownTitle}</h2>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: ui.itemLiving,
                      amount: outcome.data.annualLivingYuan,
                      color: 'bg-emerald-500',
                    },
                    {
                      label: ui.itemHousing,
                      amount: outcome.data.annualHousingYuan,
                      color: 'bg-cyan-500',
                    },
                    {
                      label: ui.itemMedicalNet,
                      amount: outcome.data.annualMedicalOutOfPocketYuan,
                      color: 'bg-rose-500',
                    },
                    {
                      label: ui.itemCare,
                      amount: outcome.data.annualCareYuan,
                      color: 'bg-blue-500',
                    },
                    {
                      label: ui.itemRenovationAmortized,
                      amount: outcome.data.annualRenovationAmortizedYuan,
                      color: 'bg-amber-500',
                    },
                  ].map(item => {
                    const pct =
                      outcome.data.annualTotalCostYuan > 0
                        ? (item.amount / outcome.data.annualTotalCostYuan) * 100
                        : 0
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-700 dark:text-gray-300">
                            {item.label}
                          </span>
                          <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(item.amount)} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <p className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                  {ui.medicalReimbursedNote(
                    formatMoney(outcome.data.annualMedicalGrossYuan),
                    formatMoney(outcome.data.annualMedicalReimbursedYuan)
                  )}
                </p>
              </div>

              {/* Children Split Table */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <Scale className="w-4 h-4 text-blue-500" />
                  <h2>{ui.splitTableTitle}</h2>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{ui.colChild}</th>
                        <th className="py-2 px-3 font-medium">{ui.colRatio}</th>
                        {outcome.data.splitMode === 'by_income' && (
                          <th className="py-2 px-3 font-medium">{ui.colIncome}</th>
                        )}
                        <th className="py-2 px-3 font-medium">{ui.colAnnualShare}</th>
                        <th className="py-2 pl-3 font-medium">{ui.colMonthlyShare}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                      {outcome.data.childShares.map(child => (
                        <tr key={child.index}>
                          <td className="py-2.5 pr-3 font-sans font-medium text-gray-900 dark:text-gray-100">
                            {ui.childLabel(child.index)}
                          </td>
                          <td className="py-2.5 px-3">{child.ratioPct.toFixed(2)}%</td>
                          {outcome.data.splitMode === 'by_income' && (
                            <td className="py-2.5 px-3 text-gray-500 dark:text-gray-400">
                              ¥{formatMoney(child.incomeYuan ?? 0)}
                            </td>
                          )}
                          <td className="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400">
                            ¥{formatMoney(child.annualYuan)}
                          </td>
                          <td className="py-2.5 pl-3">¥{formatMoney(child.monthlyYuan)}</td>
                        </tr>
                      ))}
                      <tr className="bg-gray-50/80 dark:bg-gray-800/40 font-semibold">
                        <td className="py-2.5 pr-3 font-sans text-gray-700 dark:text-gray-200">
                          {ui.totalRowLabel}
                        </td>
                        <td className="py-2.5 px-3">100.00%</td>
                        {outcome.data.splitMode === 'by_income' && (
                          <td className="py-2.5 px-3">--</td>
                        )}
                        <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-300">
                          ¥
                          {formatMoney(
                            outcome.data.childShares.reduce(
                              (acc, c) => acc + c.annualYuan,
                              0
                            )
                          )}
                        </td>
                        <td className="py-2.5 pl-3">
                          ¥{formatMoney(outcome.data.monthlyNetChildrenBurdenYuan)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Care Modes Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <Building2 className="w-4 h-4 text-emerald-500" />
                  <h2>{ui.comparisonTitle}</h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.comparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colCareMode}</th>
                      <th className="py-2 px-3 font-medium">{ui.colMonthlyCare}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualCare}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualTotal}</th>
                      <th className="py-2 px-3 font-medium">{ui.colChildrenNet}</th>
                      <th className="py-2 px-3 font-medium">{ui.colChildTime}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colQualityHint}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {outcome.data.careModeComparison.map(row => (
                      <tr
                        key={row.mode}
                        className={
                          row.isCurrent
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                            : 'hover:bg-gray-50/60 dark:hover:bg-gray-800/40'
                        }
                      >
                        <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{ui.careModeNames[row.mode]}</span>
                            {row.isCurrent && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                {ui.currentBadge}
                              </span>
                            )}
                            {row.isLowestCost && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                {ui.lowestBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                          ¥{formatMoney(row.monthlyCareYuan)}
                        </td>
                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                          ¥{formatMoney(row.annualCareYuan)}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">
                          ¥{formatMoney(row.annualTotalCostYuan)}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          ¥{formatMoney(row.annualNetChildrenBurdenYuan)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {ui.timeLevelLabels[row.childTimeLevel]}
                        </td>
                        <td className="py-2.5 pl-3 text-xs text-gray-600 dark:text-gray-300 min-w-[220px]">
                          {ui.qualityHints[row.mode]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5-Year Cost Growth Projection */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                    <LineChart className="w-4 h-4 text-amber-500" />
                    <h2>{ui.chartTitle}</h2>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>
                <span className="text-xs font-mono text-gray-600 dark:text-gray-300">
                  {ui.fiveYearTotalSummary(
                    formatMoney(outcome.data.fiveYearTotalCostSumYuan),
                    formatMoney(outcome.data.fiveYearNetChildrenSumYuan)
                  )}
                </span>
              </div>

              <FiveYearGrowthChart series={outcome.data.fiveYearProjection} ui={ui} />

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs text-left border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 font-sans">
                      <th className="py-2 pr-3 font-medium">{ui.colYear}</th>
                      <th className="py-2 px-3 font-medium">{ui.colInflationFactor}</th>
                      <th className="py-2 px-3 font-medium">{ui.colMedicalOutOfPocket}</th>
                      <th className="py-2 px-3 font-medium">{ui.colYearTotal}</th>
                      <th className="py-2 px-3 font-medium">{ui.colYearNetChildren}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colCumulativeTotal}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {outcome.data.fiveYearProjection.map(pt => (
                      <tr key={pt.year}>
                        <td className="py-2 pr-3 font-sans font-medium">
                          {ui.yearLabel(pt.year)}
                        </td>
                        <td className="py-2 px-3">×{pt.medicalInflationFactor.toFixed(2)}</td>
                        <td className="py-2 px-3">
                          ¥{formatMoney(pt.annualMedicalOutOfPocketYuan)}
                        </td>
                        <td className="py-2 px-3 font-semibold">
                          ¥{formatMoney(pt.annualTotalCostYuan)}
                        </td>
                        <td className="py-2 px-3 font-semibold text-emerald-600 dark:text-emerald-400">
                          ¥{formatMoney(pt.annualNetChildrenBurdenYuan)}
                        </td>
                        <td className="py-2 pl-3">
                          ¥{formatMoney(pt.cumulativeTotalCostYuan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recommendations & Disclaimer */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Info className="w-4 h-4 text-blue-500" />
                <h2>{ui.adviceTitle}</h2>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{ui.adviceCrossRegionInsurance}</span>
                </li>
                <li className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <span>{ui.adviceCareByAbility(outcome.data.ageGroup)}</span>
                </li>
                {outcome.data.needsRenovation && outcome.data.oneTimeRenovationYuan > 0 && (
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      {ui.adviceRenovationAmortize(
                        formatMoney(outcome.data.oneTimeRenovationYuan),
                        formatMoney(outcome.data.annualRenovationAmortizedYuan)
                      )}
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    {ui.adviceEmergencyReserve(
                      formatMoney(outcome.data.emergencyMedicalReserveYuan),
                      outcome.data.emergencyReserveMonths
                    )}
                  </span>
                </li>
                {outcome.data.annualPensionSurplusYuan > 0 && (
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>
                      {ui.advicePensionSurplus(
                        formatMoney(outcome.data.annualPensionSurplusYuan)
                      )}
                    </span>
                  </li>
                )}
              </ul>

              <p className="pt-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                {ui.disclaimer}
              </p>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
