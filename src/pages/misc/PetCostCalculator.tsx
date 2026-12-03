import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_CURRENT_AGE_YEARS,
  MAX_OWNERSHIP_YEARS,
  PET_COST_PRESETS,
  QUICK_OWNERSHIP_YEARS,
  calculatePetCost,
  type PetCostCategoryKey,
  type PetCostErrorCode,
  type PetCostPreset,
  type PetCostYearlyPoint,
  type PetSize,
  type PetType,
} from '../../lib/petCostCalculator'
import {
  AlertCircle,
  Bone,
  Cat,
  CheckCircle2,
  Dog,
  Heart,
  Info,
  LineChart,
  PawPrint,
  PieChart,
  RotateCcw,
  Scissors,
  Shield,
  Sparkles,
  Stethoscope,
  Trash2,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = PET_COST_PRESETS[2] // medium dog 10y

const CATEGORY_COLORS: Record<
  PetCostCategoryKey,
  { bar: string; dot: string; text: string }
> = {
  food: {
    bar: 'bg-orange-500',
    dot: 'bg-orange-500',
    text: 'text-orange-600 dark:text-orange-400',
  },
  treatsToys: {
    bar: 'bg-amber-500',
    dot: 'bg-amber-500',
    text: 'text-amber-600 dark:text-amber-400',
  },
  medical: {
    bar: 'bg-rose-500',
    dot: 'bg-rose-500',
    text: 'text-rose-600 dark:text-rose-400',
  },
  grooming: {
    bar: 'bg-sky-500',
    dot: 'bg-sky-500',
    text: 'text-sky-600 dark:text-sky-400',
  },
  insurance: {
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  oneTime: {
    bar: 'bg-indigo-500',
    dot: 'bg-indigo-500',
    text: 'text-indigo-600 dark:text-indigo-400',
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<PetCostPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyResult: string
  basicsTitle: string
  petTypeLabel: string
  petTypes: Record<PetType, { title: string; hint: string }>
  petSizeLabel: string
  petSizes: Record<PetSize, { title: string; hint: string }>
  currentAgeLabel: string
  currentAgePlaceholder: string
  currentAgeHint: string
  ownershipYearsLabel: string
  ownershipYearsPlaceholder: string
  ownershipYearsHint: string
  yearsUnit: string
  recurringTitle: string
  foodMonthlyLabel: string
  foodMonthlyHint: string
  treatsToysMonthlyLabel: string
  treatsToysMonthlyHint: string
  medicalAnnualLabel: string
  medicalAnnualHint: string
  groomingMonthlyLabel: string
  groomingMonthlyHint: string
  insuranceMonthlyLabel: string
  insuranceMonthlyHint: string
  oneTimeTitle: string
  adoptZeroPurchaseBtn: string
  zeroAllOneTimeBtn: string
  purchaseFeeLabel: string
  purchaseFeeHint: string
  sterilizationFeeLabel: string
  sterilizationFeeHint: string
  suppliesFeeLabel: string
  suppliesFeeHint: string
  yuanUnit: string
  yuanPerMonth: string
  yuanPerYear: string
  validationTitle: string
  errors: Record<PetCostErrorCode, string>
  zeroYearsNotice: string
  kpiMonthlyAvg: string
  kpiMonthlyRecurringSub: (val: string) => string
  kpiMonthlyZeroSub: (val: string) => string
  kpiAnnualAvg: string
  kpiAnnualRecurringSub: (val: string) => string
  kpiLifecycleTotal: (years: number) => string
  kpiLifecycleSplitSub: (oneTime: string, recurring: string) => string
  kpiTopExpense: string
  kpiTopExpenseSub: (pct: string) => string
  kpiNoExpense: string
  splitTitle: string
  splitOneTimeLabel: string
  splitRecurringLabel: string
  splitOneTimeItems: (purchase: string, ster: string, supplies: string) => string
  splitRecurringItems: (monthly: string, annual: string, years: number) => string
  breakdownTitle: string
  colCategory: string
  colMonthly: string
  colAnnual: string
  colLifecycle: (years: number) => string
  colShare: string
  categories: Record<PetCostCategoryKey, string>
  zeroTotalNote: string
  chartTitle: string
  chartSubtitle: string
  chartLegendTotal: string
  chartLegendRecurring: string
  chartYAxisLabel: string
  chartYearTick: (y: number) => string
  tableTitle: string
  tableShowAll: string
  tableCollapse: string
  colYear: string
  colCumOneTime: string
  colCumRecurring: string
  colCumTotal: string
  adviceTitle: string
  adviceBudgetReady: (monthly: string, total: string, years: number) => string
  adviceEmergencyFund: (medicalMonthly: string) => string
  adviceAdoptTipZero: string
  adviceAdoptTipPaid: (fee: string) => string
  adviceSeniorTip: (endAge: string) => string
  disclaimerTitle: string
  disclaimerBullets: string[]
  copySummary: {
    header: string
    petLine: (type: string, size: string | null, years: number) => string
    monthly: string
    annual: string
    total: string
    oneTime: string
    recurring: string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见品种体型与月均粮费参考预设（点击一键填入）',
    presetLabels: {
      cat_standard: { title: '家猫（英短/田园猫等）', subtitle: '月粮 ¥280 · 15 年' },
      dog_small: { title: '小型犬（泰迪/比熊等）', subtitle: '月粮 ¥260 · 14 年' },
      dog_medium: { title: '中型犬（柴犬/边牧等）', subtitle: '月粮 ¥500 · 10 年' },
      dog_large: { title: '大型犬（金毛/拉布拉多）', subtitle: '月粮 ¥920 · 10 年' },
      other_pet: { title: '其他宠（兔/仓鼠/鹦鹉）', subtitle: '月粮 ¥120 · 5 年' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyResult: '复制结果',
    basicsTitle: '宠物档案与饲养年限',
    petTypeLabel: '宠物类型',
    petTypes: {
      cat: { title: '猫', hint: '寿命约 12–18 年' },
      dog: { title: '狗', hint: '寿命约 10–15 年' },
      other: { title: '其他宠物', hint: '异宠 / 小宠' },
    },
    petSizeLabel: '宠物体型（仅猫狗）',
    petSizes: {
      small: { title: '小型', hint: '约 < 10 kg' },
      medium: { title: '中型', hint: '约 10–25 kg' },
      large: { title: '大型', hint: '约 > 25 kg' },
    },
    currentAgeLabel: '宠物当前年龄（岁，可选）',
    currentAgePlaceholder: '例如：1',
    currentAgeHint: `0–${MAX_CURRENT_AGE_YEARS} 岁，用于推算老年期护理提醒`,
    ownershipYearsLabel: '预计饲养年限（年）',
    ownershipYearsPlaceholder: '例如：10',
    ownershipYearsHint: `支持 0–${MAX_OWNERSHIP_YEARS} 年（0 年仅统计一次性置办费用）`,
    yearsUnit: '年',
    recurringTitle: '日常经常性支出（元）',
    foodMonthlyLabel: '每月主粮费用（元/月）',
    foodMonthlyHint: '干粮、湿粮、罐头等主食开支',
    treatsToysMonthlyLabel: '每月零食与玩具（元/月）',
    treatsToysMonthlyHint: '冻干零食、磨牙棒、猫抓板/玩具消耗',
    medicalAnnualLabel: '医疗与疫苗年均费用（元/年）',
    medicalAnnualHint: '常规疫苗、驱虫、体检及基础门诊均摊',
    groomingMonthlyLabel: '每月洗护与美容（元/月）',
    groomingMonthlyHint: '洗澡美容、剪毛、猫砂/尿垫等清洁耗材',
    insuranceMonthlyLabel: '每月宠物保险（元/月）',
    insuranceMonthlyHint: '宠物医疗险/意外险保费（无则填 0）',
    oneTimeTitle: '一次性初始费用（元）',
    adoptZeroPurchaseBtn: '领养场景（购置费置 0）',
    zeroAllOneTimeBtn: '全部一次性费用置 0',
    purchaseFeeLabel: '购买 / 领养费用（元）',
    purchaseFeeHint: '购宠费用或领养押金/交通接宠费',
    sterilizationFeeLabel: '绝育与首年免疫（元）',
    sterilizationFeeHint: '绝育手术、芯片与首次全套免疫',
    suppliesFeeLabel: '初始用品购置（元）',
    suppliesFeeHint: '笼舍/窝垫、食盆饮水机、牵引绳、航空箱等',
    yuanUnit: '元',
    yuanPerMonth: '元/月',
    yuanPerYear: '元/年',
    validationTitle: '请检查输入参数',
    errors: {
      empty_ownership_years: '请输入预计饲养年限（可输入 0 至 50 的整数）。',
      invalid_ownership_years: '预计饲养年限必须为有效整数。',
      negative_ownership_years: '预计饲养年限不能为负数。',
      ownership_years_out_of_range: `预计饲养年限不能超过 ${MAX_OWNERSHIP_YEARS} 年。`,
      invalid_current_age: '当前年龄必须为有效数字。',
      negative_current_age: '当前年龄不能为负数。',
      current_age_out_of_range: `当前年龄不能超过 ${MAX_CURRENT_AGE_YEARS} 岁。`,
      invalid_food_monthly: '每月主粮费用必须为有效数字。',
      negative_food_monthly: '每月主粮费用不能为负数。',
      food_monthly_out_of_range: '每月主粮费用超出允许上限。',
      invalid_treats_toys_monthly: '每月零食与玩具费用必须为有效数字。',
      negative_treats_toys_monthly: '每月零食与玩具费用不能为负数。',
      treats_toys_monthly_out_of_range: '每月零食与玩具费用超出允许上限。',
      invalid_medical_annual: '医疗与疫苗年均费用必须为有效数字。',
      negative_medical_annual: '医疗与疫苗年均费用不能为负数。',
      medical_annual_out_of_range: '医疗与疫苗年均费用超出允许上限。',
      invalid_grooming_monthly: '每月洗护美容费用必须为有效数字。',
      negative_grooming_monthly: '每月洗护美容费用不能为负数。',
      grooming_monthly_out_of_range: '每月洗护美容费用超出允许上限。',
      invalid_insurance_monthly: '每月宠物保险费用必须为有效数字。',
      negative_insurance_monthly: '每月宠物保险费用不能为负数。',
      insurance_monthly_out_of_range: '每月宠物保险费用超出允许上限。',
      invalid_purchase_fee: '购买/领养费用必须为有效数字。',
      negative_purchase_fee: '购买/领养费用不能为负数。',
      purchase_fee_out_of_range: '购买/领养费用超出允许上限。',
      invalid_sterilization_fee: '绝育费用必须为有效数字。',
      negative_sterilization_fee: '绝育费用不能为负数。',
      sterilization_fee_out_of_range: '绝育费用超出允许上限。',
      invalid_supplies_fee: '初始用品费用必须为有效数字。',
      negative_supplies_fee: '初始用品费用不能为负数。',
      supplies_fee_out_of_range: '初始用品费用超出允许上限。',
    },
    zeroYearsNotice: '当前预计饲养年限为 0 年：仅统计一次性置办/领养费用，经常性持续费用计为 ¥0.00。',
    kpiMonthlyAvg: '月均总成本（含摊销）',
    kpiMonthlyRecurringSub: val => `经常性月支出：¥${val}/月`,
    kpiMonthlyZeroSub: val => `0 年期不计持续支出（参考月支 ¥${val}）`,
    kpiAnnualAvg: '年度总成本（含摊销）',
    kpiAnnualRecurringSub: val => `经常性年支出：¥${val}/年`,
    kpiLifecycleTotal: years => `${years} 年饲养总成本`,
    kpiLifecycleSplitSub: (oneTime, recurring) =>
      `一次性 ¥${oneTime} + 经常性 ¥${recurring}`,
    kpiTopExpense: '最大支出分项',
    kpiTopExpenseSub: pct => `占全周期总成本 ${pct}%`,
    kpiNoExpense: '暂无支出（¥0.00）',
    splitTitle: '一次性费用与经常性费用拆分',
    splitOneTimeLabel: '一次性初始费用',
    splitRecurringLabel: '经常性持续费用',
    splitOneTimeItems: (purchase, ster, supplies) =>
      `购买/领养 ¥${purchase} · 绝育 ¥${ster} · 用品 ¥${supplies}`,
    splitRecurringItems: (monthly, annual, years) =>
      `月均 ¥${monthly} × 12 = ¥${annual}/年 × ${years} 年`,
    breakdownTitle: '全周期成本分项占比与明细',
    colCategory: '费用分项',
    colMonthly: '月均折算',
    colAnnual: '年均折算',
    colLifecycle: years => `${years} 年合计`,
    colShare: '占比',
    categories: {
      food: '主粮费用',
      treatsToys: '零食与玩具',
      medical: '医疗与疫苗',
      grooming: '洗护美容与耗材',
      insurance: '宠物保险',
      oneTime: '一次性置办/领养',
    },
    zeroTotalNote: '当前所有费用合计为 ¥0.00。',
    chartTitle: '按年累计饲养成本曲线',
    chartSubtitle: '第 0 年起点为一次性初始费用，随后每年累加经常性饲养支出',
    chartLegendTotal: '全周期累计总成本',
    chartLegendRecurring: '经常性累计支出',
    chartYAxisLabel: '累计成本（万元）',
    chartYearTick: y => `第${y}年`,
    tableTitle: '逐年累计成本明细表',
    tableShowAll: '展开全部年份',
    tableCollapse: '收起部分年份',
    colYear: '饲养年份',
    colCumOneTime: '一次性费用（元）',
    colCumRecurring: '经常性累计（元）',
    colCumTotal: '累计总成本（元）',
    adviceTitle: '养宠预算与决策建议',
    adviceBudgetReady: (monthly, total, years) =>
      `预算规划提示：按当前输入，建议每月预留约 ¥${monthly} 的稳定养宠现金流（${years} 年累计约 ¥${total}），避免后期因预算不足影响宠物照护质量。`,
    adviceEmergencyFund: medicalMonthly =>
      `医疗储备建议：常规医疗折合每月约 ¥${medicalMonthly}，建议额外设立 ¥3,000–¥10,000 的突发急诊备用金或配置宠物医疗险以对冲大病风险。`,
    adviceAdoptTipZero:
      '领养代替购买：当前购置费为 ¥0（领养/亲友赠予模式），省下的购置预算可用于提升主粮品质、绝育及体检保障。',
    adviceAdoptTipPaid: fee =>
      `领养代替购买提示：您当前预留了 ¥${fee} 购宠费用；若选择正规救助站或领养代替购买，通常仅需少量免疫押金即可，可显著降低前期门槛并帮助流浪动物。`,
    adviceSeniorTip: endAge =>
      `老年期提示：预计饲养结束时宠物年龄约 ${endAge} 岁，步入中老年后关节、口腔与慢病体检频率上升，后期医疗预算通常需上浮 30%–100%。`,
    disclaimerTitle: '口径说明与免责提示',
    disclaimerBullets: [
      '以上所有费用单价均为当前用户输入值（或参考预设值），未计入通货膨胀与品牌升级浮动。',
      '医疗费用因所在城市消费水平、医院等级及宠物个体遗传与健康状况差异极大（单次急诊/手术可能数千元至上万元）。',
      '本计算器结果仅作养宠前财务评估与预算规划参考，不构成任何商业或医疗建议。',
    ],
    copySummary: {
      header: '宠物饲养成本测算结果',
      petLine: (type, size, years) =>
        `宠物：${type}${size ? `（${size}）` : ''} | 预计饲养 ${years} 年`,
      monthly: '月均总成本（含摊销）',
      annual: '年度总成本（含摊销）',
      total: '全周期总成本',
      oneTime: '一次性费用',
      recurring: '经常性费用',
      note: '注：价格为当前输入值，医疗费用因地区与健康状况差异较大，结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Breed Size & Monthly Food Presets (Click to Fill)',
    presetLabels: {
      cat_standard: { title: 'Cat (DSH / British Shorthair)', subtitle: 'Food ¥280/mo · 15 yrs' },
      dog_small: { title: 'Small Dog (Poodle / Bichon)', subtitle: 'Food ¥260/mo · 14 yrs' },
      dog_medium: { title: 'Medium Dog (Shiba / Border Collie)', subtitle: 'Food ¥500/mo · 10 yrs' },
      dog_large: { title: 'Large Dog (Golden / Labrador)', subtitle: 'Food ¥920/mo · 10 yrs' },
      other_pet: { title: 'Other Pet (Rabbit / Hamster / Bird)', subtitle: 'Food ¥120/mo · 5 yrs' },
    },
    resetBtn: 'Reset Default',
    clearBtn: 'Clear',
    copyResult: 'Copy Result',
    basicsTitle: 'Pet Profile & Ownership Horizon',
    petTypeLabel: 'Pet Type',
    petTypes: {
      cat: { title: 'Cat', hint: 'Typical ~12–18 yrs' },
      dog: { title: 'Dog', hint: 'Typical ~10–15 yrs' },
      other: { title: 'Other', hint: 'Small / Exotic pets' },
    },
    petSizeLabel: 'Size (Cats & Dogs Only)',
    petSizes: {
      small: { title: 'Small', hint: '< 10 kg' },
      medium: { title: 'Medium', hint: '10–25 kg' },
      large: { title: 'Large', hint: '> 25 kg' },
    },
    currentAgeLabel: 'Current Age (years, optional)',
    currentAgePlaceholder: 'e.g. 1',
    currentAgeHint: `0–${MAX_CURRENT_AGE_YEARS} yrs, used for senior-care reminders`,
    ownershipYearsLabel: 'Expected Ownership (years)',
    ownershipYearsPlaceholder: 'e.g. 10',
    ownershipYearsHint: `Supports 0–${MAX_OWNERSHIP_YEARS} yrs (0 yrs counts upfront fees only)`,
    yearsUnit: 'yrs',
    recurringTitle: 'Recurring Care Expenses',
    foodMonthlyLabel: 'Monthly Food Cost (/mo)',
    foodMonthlyHint: 'Dry kibble, wet food, canned meals',
    treatsToysMonthlyLabel: 'Monthly Treats & Toys (/mo)',
    treatsToysMonthlyHint: 'Snacks, chews, scratchers, enrichment toys',
    medicalAnnualLabel: 'Annual Medical & Vaccines (/yr)',
    medicalAnnualHint: 'Routine vaccines, deworming, checkups',
    groomingMonthlyLabel: 'Monthly Grooming & Litter (/mo)',
    groomingMonthlyHint: 'Bathing, trimming, litter, pee pads',
    insuranceMonthlyLabel: 'Monthly Pet Insurance (/mo)',
    insuranceMonthlyHint: 'Medical / accident coverage (0 if none)',
    oneTimeTitle: 'One-Time Setup & Adoption Fees',
    adoptZeroPurchaseBtn: 'Adopt (Set Purchase to 0)',
    zeroAllOneTimeBtn: 'Zero All One-Time Fees',
    purchaseFeeLabel: 'Purchase / Adoption Fee',
    purchaseFeeHint: 'Adoption deposit or purchase price',
    sterilizationFeeLabel: 'Spay / Neuter & Initial Shots',
    sterilizationFeeHint: 'Sterilization surgery, microchip, starter vaccines',
    suppliesFeeLabel: 'Initial Supplies & Gear',
    suppliesFeeHint: 'Bed/crate, bowls, fountain, leash, carrier',
    yuanUnit: '¥',
    yuanPerMonth: '¥/mo',
    yuanPerYear: '¥/yr',
    validationTitle: 'Please check your inputs',
    errors: {
      empty_ownership_years: 'Please enter expected ownership years (integer 0–50).',
      invalid_ownership_years: 'Expected ownership years must be a whole number.',
      negative_ownership_years: 'Expected ownership years cannot be negative.',
      ownership_years_out_of_range: `Expected ownership years cannot exceed ${MAX_OWNERSHIP_YEARS}.`,
      invalid_current_age: 'Current age must be a valid number.',
      negative_current_age: 'Current age cannot be negative.',
      current_age_out_of_range: `Current age cannot exceed ${MAX_CURRENT_AGE_YEARS}.`,
      invalid_food_monthly: 'Monthly food cost must be a valid number.',
      negative_food_monthly: 'Monthly food cost cannot be negative.',
      food_monthly_out_of_range: 'Monthly food cost exceeds the maximum limit.',
      invalid_treats_toys_monthly: 'Monthly treats & toys cost must be a valid number.',
      negative_treats_toys_monthly: 'Monthly treats & toys cost cannot be negative.',
      treats_toys_monthly_out_of_range: 'Monthly treats & toys cost exceeds the maximum limit.',
      invalid_medical_annual: 'Annual medical cost must be a valid number.',
      negative_medical_annual: 'Annual medical cost cannot be negative.',
      medical_annual_out_of_range: 'Annual medical cost exceeds the maximum limit.',
      invalid_grooming_monthly: 'Monthly grooming cost must be a valid number.',
      negative_grooming_monthly: 'Monthly grooming cost cannot be negative.',
      grooming_monthly_out_of_range: 'Monthly grooming cost exceeds the maximum limit.',
      invalid_insurance_monthly: 'Monthly insurance cost must be a valid number.',
      negative_insurance_monthly: 'Monthly insurance cost cannot be negative.',
      insurance_monthly_out_of_range: 'Monthly insurance cost exceeds the maximum limit.',
      invalid_purchase_fee: 'Purchase / adoption fee must be a valid number.',
      negative_purchase_fee: 'Purchase / adoption fee cannot be negative.',
      purchase_fee_out_of_range: 'Purchase / adoption fee exceeds the maximum limit.',
      invalid_sterilization_fee: 'Sterilization fee must be a valid number.',
      negative_sterilization_fee: 'Sterilization fee cannot be negative.',
      sterilization_fee_out_of_range: 'Sterilization fee exceeds the maximum limit.',
      invalid_supplies_fee: 'Initial supplies fee must be a valid number.',
      negative_supplies_fee: 'Initial supplies fee cannot be negative.',
      supplies_fee_out_of_range: 'Initial supplies fee exceeds the maximum limit.',
    },
    zeroYearsNotice:
      'Ownership horizon is 0 years: only one-time setup/adoption costs are counted; recurring expenses are ¥0.00.',
    kpiMonthlyAvg: 'Monthly Avg (Amortized)',
    kpiMonthlyRecurringSub: val => `Recurring run-rate: ¥${val}/mo`,
    kpiMonthlyZeroSub: val => `0-yr horizon (ref recurring ¥${val}/mo)`,
    kpiAnnualAvg: 'Annual Avg (Amortized)',
    kpiAnnualRecurringSub: val => `Recurring run-rate: ¥${val}/yr`,
    kpiLifecycleTotal: years => `${years}-Year Total Cost`,
    kpiLifecycleSplitSub: (oneTime, recurring) =>
      `One-time ¥${oneTime} + Recurring ¥${recurring}`,
    kpiTopExpense: 'Largest Cost Category',
    kpiTopExpenseSub: pct => `${pct}% of total lifecycle cost`,
    kpiNoExpense: 'No expenses (¥0.00)',
    splitTitle: 'One-Time vs. Recurring Cost Split',
    splitOneTimeLabel: 'One-Time Upfront Costs',
    splitRecurringLabel: 'Recurring Ongoing Costs',
    splitOneTimeItems: (purchase, ster, supplies) =>
      `Purchase/Adopt ¥${purchase} · Spay/Neuter ¥${ster} · Supplies ¥${supplies}`,
    splitRecurringItems: (monthly, annual, years) =>
      `¥${monthly}/mo × 12 = ¥${annual}/yr × ${years} yrs`,
    breakdownTitle: 'Lifecycle Cost Breakdown & Share',
    colCategory: 'Category',
    colMonthly: 'Monthly Eq.',
    colAnnual: 'Annual Eq.',
    colLifecycle: years => `${years}-Yr Total`,
    colShare: 'Share',
    categories: {
      food: 'Food',
      treatsToys: 'Treats & Toys',
      medical: 'Medical & Vaccines',
      grooming: 'Grooming & Supplies',
      insurance: 'Pet Insurance',
      oneTime: 'One-Time Setup',
    },
    zeroTotalNote: 'All cost items currently sum to ¥0.00.',
    chartTitle: 'Cumulative Pet Cost Curve by Year',
    chartSubtitle: 'Year 0 starts at one-time upfront costs, then adds recurring annual costs each year',
    chartLegendTotal: 'Total Cumulative Cost',
    chartLegendRecurring: 'Recurring Cumulative Only',
    chartYAxisLabel: 'Cumulative Cost (10k ¥)',
    chartYearTick: y => `Yr ${y}`,
    tableTitle: 'Year-by-Year Cumulative Cost Table',
    tableShowAll: 'Show All Years',
    tableCollapse: 'Collapse',
    colYear: 'Year',
    colCumOneTime: 'One-Time (¥)',
    colCumRecurring: 'Recurring Cum. (¥)',
    colCumTotal: 'Total Cum. (¥)',
    adviceTitle: 'Pre-Pet Budget & Adoption Advice',
    adviceBudgetReady: (monthly, total, years) =>
      `Budget Readiness: Plan for ~¥${monthly}/mo in steady cash flow (~¥${total} over ${years} years) so care quality never suffers from unexpected shortfalls.`,
    adviceEmergencyFund: medicalMonthly =>
      `Medical Buffer: Routine vet care averages ~¥${medicalMonthly}/mo; keeping an extra ¥3,000–¥10,000 emergency fund or pet insurance helps handle sudden illness or surgery.`,
    adviceAdoptTipZero:
      'Adopt, Don’t Shop: With ¥0 purchase fee (adoption mode), you can redirect upfront savings toward better nutrition, spay/neuter, and preventive checkups.',
    adviceAdoptTipPaid: fee =>
      `Adopt, Don’t Shop Tip: You budgeted ¥${fee} for purchase. Adopting from a shelter often waives purchase fees and reduces upfront cost while giving a stray pet a home.`,
    adviceSeniorTip: endAge =>
      `Senior Stage Note: Your pet will reach ~${endAge} years old by the end of this horizon; senior checkups and chronic care often raise late-stage vet costs by 30%–100%.`,
    disclaimerTitle: 'Notes & Disclaimer',
    disclaimerBullets: [
      'All unit prices reflect your current inputs (or reference presets) without inflation adjustments.',
      'Veterinary costs vary drastically by city, clinic tier, breed genetics, and individual health (single emergencies can cost thousands).',
      'Results are for personal budgeting reference only and do not constitute financial or veterinary advice.',
    ],
    copySummary: {
      header: 'Pet Ownership Cost Estimate',
      petLine: (type, size, years) =>
        `Pet: ${type}${size ? ` (${size})` : ''} | Horizon: ${years} yrs`,
      monthly: 'Monthly Avg (Amortized)',
      annual: 'Annual Avg (Amortized)',
      total: 'Total Lifecycle Cost',
      oneTime: 'One-Time Costs',
      recurring: 'Recurring Costs',
      note: 'Note: Based on current input prices; vet costs vary by region & health. For reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: 'ペット種別・体格・月額フード目安プリセット（クリックで入力）',
    presetLabels: {
      cat_standard: { title: '猫（雑種・ブリティッシュ等）', subtitle: '食費 ¥280/月 · 15年' },
      dog_small: { title: '小型犬（トイプードル等）', subtitle: '食費 ¥260/月 · 14年' },
      dog_medium: { title: '中型犬（柴犬・ボーダー等）', subtitle: '食費 ¥500/月 · 10年' },
      dog_large: { title: '大型犬（ゴールデン等）', subtitle: '食費 ¥920/月 · 10年' },
      other_pet: { title: '小動物（うさぎ・小鳥等）', subtitle: '食費 ¥120/月 · 5年' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    copyResult: '結果をコピー',
    basicsTitle: 'ペット属性・飼育年数',
    petTypeLabel: 'ペットの種類',
    petTypes: {
      cat: { title: '猫', hint: '寿命目安 12〜18年' },
      dog: { title: '犬', hint: '寿命目安 10〜15年' },
      other: { title: 'その他', hint: '小動物・エキゾチック' },
    },
    petSizeLabel: '体格（犬・猫のみ）',
    petSizes: {
      small: { title: '小型', hint: '約 10kg 未満' },
      medium: { title: '中型', hint: '約 10〜25kg' },
      large: { title: '大型', hint: '約 25kg 超' },
    },
    currentAgeLabel: '現在の年齢（歳・任意）',
    currentAgePlaceholder: '例：1',
    currentAgeHint: `0〜${MAX_CURRENT_AGE_YEARS} 歳（シニア期の医療費注意喚起に使用）`,
    ownershipYearsLabel: '想定飼育年数（年）',
    ownershipYearsPlaceholder: '例：10',
    ownershipYearsHint: `0〜${MAX_OWNERSHIP_YEARS} 年（0年は初期費用のみ集計）`,
    yearsUnit: '年',
    recurringTitle: '経常的な飼育費用（月額・年額）',
    foodMonthlyLabel: '毎月の主食（フード）代（/月）',
    foodMonthlyHint: 'ドライフード・ウェットフード等',
    treatsToysMonthlyLabel: '毎月のおやつ・おもちゃ代（/月）',
    treatsToysMonthlyHint: 'おやつ・デンタルガム・消耗おもちゃ',
    medicalAnnualLabel: '医療・ワクチン年額目安（/年）',
    medicalAnnualHint: '混合ワクチン・予防薬・定期健診',
    groomingMonthlyLabel: '毎月のトリミング・衛生用品（/月）',
    groomingMonthlyHint: 'シャンプー・トリミング・猫砂・シーツ',
    insuranceMonthlyLabel: '毎月のペット保険料（/月）',
    insuranceMonthlyHint: 'ペット医療保険（未加入は 0）',
    oneTimeTitle: '初期・一時費用',
    adoptZeroPurchaseBtn: '保護譲受（生体代を 0 に）',
    zeroAllOneTimeBtn: '初期費用をすべて 0 に',
    purchaseFeeLabel: '購入・譲受費用',
    purchaseFeeHint: '生体価格または保護団体の譲渡費用',
    sterilizationFeeLabel: '避妊去勢・初期ワクチン費',
    sterilizationFeeHint: '避妊/去勢手術・マイクロチップ・初回接種',
    suppliesFeeLabel: '初期用品一式',
    suppliesFeeHint: 'ケージ・ベッド・食器・給水器・リード・キャリー',
    yuanUnit: '元',
    yuanPerMonth: '元/月',
    yuanPerYear: '元/年',
    validationTitle: '入力内容を確認してください',
    errors: {
      empty_ownership_years: '想定飼育年数を入力してください（0〜50の整数）。',
      invalid_ownership_years: '想定飼育年数は整数で入力してください。',
      negative_ownership_years: '想定飼育年数は 0 以上で入力してください。',
      ownership_years_out_of_range: `想定飼育年数は ${MAX_OWNERSHIP_YEARS} 年以下にしてください。`,
      invalid_current_age: '現在の年齢は有効な数値で入力してください。',
      negative_current_age: '現在の年齢は 0 以上で入力してください。',
      current_age_out_of_range: `現在の年齢は ${MAX_CURRENT_AGE_YEARS} 歳以下にしてください。`,
      invalid_food_monthly: '毎月のフード代は有効な数値で入力してください。',
      negative_food_monthly: '毎月のフード代はマイナスにできません。',
      food_monthly_out_of_range: '毎月のフード代が上限を超えています。',
      invalid_treats_toys_monthly: '毎月のおやつ・おもちゃ代は有効な数値で入力してください。',
      negative_treats_toys_monthly: '毎月のおやつ・おもちゃ代はマイナスにできません。',
      treats_toys_monthly_out_of_range: '毎月のおやつ・おもちゃ代が上限を超えています。',
      invalid_medical_annual: '年間医療・ワクチン費は有効な数値で入力してください。',
      negative_medical_annual: '年間医療・ワクチン費はマイナスにできません。',
      medical_annual_out_of_range: '年間医療・ワクチン費が上限を超えています。',
      invalid_grooming_monthly: '毎月のトリミング費は有効な数値で入力してください。',
      negative_grooming_monthly: '毎月のトリミング費はマイナスにできません。',
      grooming_monthly_out_of_range: '毎月のトリミング費が上限を超えています。',
      invalid_insurance_monthly: '毎月の保険料は有効な数値で入力してください。',
      negative_insurance_monthly: '毎月の保険料はマイナスにできません。',
      insurance_monthly_out_of_range: '毎月の保険料が上限を超えています。',
      invalid_purchase_fee: '購入・譲受費用は有効な数値で入力してください。',
      negative_purchase_fee: '購入・譲受費用はマイナスにできません。',
      purchase_fee_out_of_range: '購入・譲受費用が上限を超えています。',
      invalid_sterilization_fee: '避妊去勢費用は有効な数値で入力してください。',
      negative_sterilization_fee: '避妊去勢費用はマイナスにできません。',
      sterilization_fee_out_of_range: '避妊去勢費用が上限を超えています。',
      invalid_supplies_fee: '初期用品費用は有効な数値で入力してください。',
      negative_supplies_fee: '初期用品費用はマイナスにできません。',
      supplies_fee_out_of_range: '初期用品費用が上限を超えています。',
    },
    zeroYearsNotice: '想定飼育年数が 0 年のため、初期費用のみを集計し経常費用は 0.00 としています。',
    kpiMonthlyAvg: '月平均コスト（初期費按分込）',
    kpiMonthlyRecurringSub: val => `毎月の経常支出：${val} 元/月`,
    kpiMonthlyZeroSub: val => `0年のため経常費なし（参考月額 ${val} 元）`,
    kpiAnnualAvg: '年平均コスト（初期費按分込）',
    kpiAnnualRecurringSub: val => `年間の経常支出：${val} 元/年`,
    kpiLifecycleTotal: years => `${years} 年間の総飼育コスト`,
    kpiLifecycleSplitSub: (oneTime, recurring) =>
      `初期費用 ${oneTime} + 経常費 ${recurring}`,
    kpiTopExpense: '最大支出項目',
    kpiTopExpenseSub: pct => `総コストの ${pct}% を占めます`,
    kpiNoExpense: '支出なし（0.00）',
    splitTitle: '初期費用と経常費用の内訳',
    splitOneTimeLabel: '初期・一時費用',
    splitRecurringLabel: '経常・継続費用',
    splitOneTimeItems: (purchase, ster, supplies) =>
      `生体/譲受 ${purchase} · 避妊去勢 ${ster} · 用品 ${supplies}`,
    splitRecurringItems: (monthly, annual, years) =>
      `月額 ${monthly} × 12 = ${annual}/年 × ${years} 年`,
    breakdownTitle: '項目別コスト構成比と詳細',
    colCategory: '費用項目',
    colMonthly: '月換算',
    colAnnual: '年換算',
    colLifecycle: years => `${years}年合計`,
    colShare: '構成比',
    categories: {
      food: '主食（フード）',
      treatsToys: 'おやつ・おもちゃ',
      medical: '医療・ワクチン',
      grooming: 'トリミング・衛生',
      insurance: 'ペット保険',
      oneTime: '初期費用一式',
    },
    zeroTotalNote: '現在、すべての費用合計は 0.00 です。',
    chartTitle: '年別累計飼育コスト推移グラフ',
    chartSubtitle: '0年目は初期費用からスタートし、毎年経常費用が積み上がります',
    chartLegendTotal: '累計総コスト',
    chartLegendRecurring: '経常費累計のみ',
    chartYAxisLabel: '累計コスト（万元）',
    chartYearTick: y => `${y}年目`,
    tableTitle: '年別累計コスト明細表',
    tableShowAll: 'すべて表示',
    tableCollapse: '折りたたむ',
    colYear: '経過年数',
    colCumOneTime: '初期費用（元）',
    colCumRecurring: '経常費累計（元）',
    colCumTotal: '累計総額（元）',
    adviceTitle: '飼育予算と迎える前のアドバイス',
    adviceBudgetReady: (monthly, total, years) =>
      `予算計画の目安：毎月約 ${monthly} 元の安定支出（${years} 年間で計約 ${total} 元）を無理なく捻出できるか事前に確認しておきましょう。`,
    adviceEmergencyFund: medicalMonthly =>
      `医療費の備え：通常医療は月換算約 ${medicalMonthly} 元ですが、急病や手術に備えて予備資金やペット保険の検討をおすすめします。`,
    adviceAdoptTipZero:
      '保護犬・保護猫の譲受：購入費が 0 のため、浮いた初期予算を良質なフードや健診・避妊去勢に充てることができます。',
    adviceAdoptTipPaid: fee =>
      `保護譲受の検討：現在、購入費に ${fee} 元を見込んでいます。保護シェルター等からの譲受を検討すると初期負担を抑えつつ命を救う選択ができます。`,
    adviceSeniorTip: endAge =>
      `シニア期の注意：想定終了時点の年齢は約 ${endAge} 歳です。高齢期は通院や検査が増え、医療費が 30%〜100% 増加する傾向があります。`,
    disclaimerTitle: '計算条件とご注意事項',
    disclaimerBullets: [
      '各単価は現在の入力値（またはプリセット参考値）に基づいており、インフレや価格改定は考慮していません。',
      '医療費は地域・動物病院・犬種/猫種・個体差によって大きく変動します（緊急手術等で高額になる場合があります）。',
      '本シミュレーションは飼育前の家計試算用であり、参考値としてご活用ください。',
    ],
    copySummary: {
      header: 'ペット飼育コスト試算結果',
      petLine: (type, size, years) =>
        `ペット：${type}${size ? `（${size}）` : ''} | 想定飼育 ${years} 年`,
      monthly: '月平均コスト（按分込）',
      annual: '年平均コスト（按分込）',
      total: '総飼育コスト',
      oneTime: '初期費用合計',
      recurring: '経常費用合計',
      note: '注：価格は現在の入力値です。医療費は地域・健康状態で大きく異なり、結果は参考値です。',
    },
  },
}

export default function PetCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [petType, setPetType] = useState<PetType>(DEFAULT_PRESET.petType)
  const [petSize, setPetSize] = useState<PetSize>(DEFAULT_PRESET.petSize)
  const [currentAgeYears, setCurrentAgeYears] = useState<string>(DEFAULT_PRESET.currentAgeYears)
  const [ownershipYears, setOwnershipYears] = useState<string>(DEFAULT_PRESET.ownershipYears)
  const [foodMonthly, setFoodMonthly] = useState<string>(DEFAULT_PRESET.foodMonthly)
  const [treatsToysMonthly, setTreatsToysMonthly] = useState<string>(
    DEFAULT_PRESET.treatsToysMonthly
  )
  const [medicalAnnual, setMedicalAnnual] = useState<string>(DEFAULT_PRESET.medicalAnnual)
  const [groomingMonthly, setGroomingMonthly] = useState<string>(DEFAULT_PRESET.groomingMonthly)
  const [insuranceMonthly, setInsuranceMonthly] = useState<string>(DEFAULT_PRESET.insuranceMonthly)
  const [purchaseOrAdoptionFee, setPurchaseOrAdoptionFee] = useState<string>(
    DEFAULT_PRESET.purchaseOrAdoptionFee
  )
  const [sterilizationFee, setSterilizationFee] = useState<string>(
    DEFAULT_PRESET.sterilizationFee
  )
  const [initialSuppliesFee, setInitialSuppliesFee] = useState<string>(
    DEFAULT_PRESET.initialSuppliesFee
  )
  const [showAllRows, setShowAllRows] = useState<boolean>(false)

  const applyPreset = (preset: PetCostPreset) => {
    setPetType(preset.petType)
    setPetSize(preset.petSize)
    setCurrentAgeYears(preset.currentAgeYears)
    setOwnershipYears(preset.ownershipYears)
    setFoodMonthly(preset.foodMonthly)
    setTreatsToysMonthly(preset.treatsToysMonthly)
    setMedicalAnnual(preset.medicalAnnual)
    setGroomingMonthly(preset.groomingMonthly)
    setInsuranceMonthly(preset.insuranceMonthly)
    setPurchaseOrAdoptionFee(preset.purchaseOrAdoptionFee)
    setSterilizationFee(preset.sterilizationFee)
    setInitialSuppliesFee(preset.initialSuppliesFee)
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setCurrentAgeYears('')
    setOwnershipYears('')
    setFoodMonthly('')
    setTreatsToysMonthly('')
    setMedicalAnnual('')
    setGroomingMonthly('')
    setInsuranceMonthly('')
    setPurchaseOrAdoptionFee('')
    setSterilizationFee('')
    setInitialSuppliesFee('')
  }

  const activePresetId = useMemo(() => {
    const found = PET_COST_PRESETS.find(
      p =>
        p.petType === petType &&
        (p.petType === 'other' || p.petSize === petSize) &&
        p.ownershipYears === ownershipYears.trim() &&
        p.foodMonthly === foodMonthly.trim() &&
        p.treatsToysMonthly === treatsToysMonthly.trim() &&
        p.medicalAnnual === medicalAnnual.trim() &&
        p.groomingMonthly === groomingMonthly.trim() &&
        p.insuranceMonthly === insuranceMonthly.trim() &&
        p.purchaseOrAdoptionFee === purchaseOrAdoptionFee.trim() &&
        p.sterilizationFee === sterilizationFee.trim() &&
        p.initialSuppliesFee === initialSuppliesFee.trim()
    )
    return found ? found.id : null
  }, [
    petType,
    petSize,
    ownershipYears,
    foodMonthly,
    treatsToysMonthly,
    medicalAnnual,
    groomingMonthly,
    insuranceMonthly,
    purchaseOrAdoptionFee,
    sterilizationFee,
    initialSuppliesFee,
  ])

  const outcome = useMemo(
    () =>
      calculatePetCost({
        petType,
        petSize,
        currentAgeYears,
        ownershipYears,
        foodMonthly,
        treatsToysMonthly,
        medicalAnnual,
        groomingMonthly,
        insuranceMonthly,
        purchaseOrAdoptionFee,
        sterilizationFee,
        initialSuppliesFee,
      }),
    [
      petType,
      petSize,
      currentAgeYears,
      ownershipYears,
      foodMonthly,
      treatsToysMonthly,
      medicalAnnual,
      groomingMonthly,
      insuranceMonthly,
      purchaseOrAdoptionFee,
      sterilizationFee,
      initialSuppliesFee,
    ]
  )

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const typeLabel = ui.petTypes[d.petType].title
    const sizeLabel = d.petSize ? ui.petSizes[d.petSize].title : null
    return [
      ui.copySummary.header,
      ui.copySummary.petLine(typeLabel, sizeLabel, d.ownershipYears),
      `${ui.copySummary.monthly}: ${formatMoney(d.effectiveMonthlyAvgYuan)} ${ui.yuanPerMonth}`,
      `${ui.copySummary.annual}: ${formatMoney(d.effectiveAnnualAvgYuan)} ${ui.yuanPerYear}`,
      `${ui.copySummary.total}: ${formatMoney(d.totalLifecycleCostYuan)} ${ui.yuanUnit}`,
      `${ui.copySummary.oneTime}: ${formatMoney(d.oneTimeTotalYuan)} ${ui.yuanUnit} (${d.oneTimeSharePercent.toFixed(1)}%)`,
      `${ui.copySummary.recurring}: ${formatMoney(d.recurringTotalYuan)} ${ui.yuanUnit} (${d.recurringSharePercent.toFixed(1)}%)`,
      ui.copySummary.note,
    ].join('\n')
  }, [outcome, ui])

  const displayedRows = useMemo(() => {
    if (!outcome.ok) return []
    const rows = outcome.data.yearlySeries
    if (showAllRows || rows.length <= 11) return rows
    return [...rows.slice(0, 6), ...rows.slice(-4)]
  }, [outcome, showAllRows])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Quick Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {copyText && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {PET_COST_PRESETS.map(preset => {
              const active = activePresetId === preset.id
              const label = ui.presetLabels[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                    active
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-900 dark:text-orange-100'
                      : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                  }`}
                >
                  <div className="text-xs font-semibold">{label.title}</div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Pet Type, Size & Horizon */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <PawPrint className="w-4 h-4 text-orange-500" />
              <h2>{ui.basicsTitle}</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.petTypeLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['cat', 'dog', 'other'] as const).map(type => {
                  const active = petType === type
                  const Icon = type === 'cat' ? Cat : type === 'dog' ? Dog : PawPrint
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPetType(type)}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                          : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{ui.petTypes[type].title}</span>
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.petTypes[type].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {petType !== 'other' && (
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.petSizeLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['small', 'medium', 'large'] as const).map(size => {
                    const active = petSize === size
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setPetSize(size)}
                        className={`p-2 rounded-lg border text-center transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                            : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        <div className="text-xs font-semibold">{ui.petSizes[size].title}</div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {ui.petSizes[size].hint}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.ownershipYearsLabel}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max={MAX_OWNERSHIP_YEARS}
                value={ownershipYears}
                onChange={e => setOwnershipYears(e.target.value)}
                placeholder={ui.ownershipYearsPlaceholder}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {QUICK_OWNERSHIP_YEARS.map(y => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setOwnershipYears(String(y))}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      ownershipYears.trim() === String(y)
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {y}
                    {ui.yearsUnit}
                  </button>
                ))}
              </div>
              <span className="mt-1 block text-[11px] text-gray-400">{ui.ownershipYearsHint}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.currentAgeLabel}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max={MAX_CURRENT_AGE_YEARS}
                value={currentAgeYears}
                onChange={e => setCurrentAgeYears(e.target.value)}
                placeholder={ui.currentAgePlaceholder}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <span className="mt-1 block text-[11px] text-gray-400">{ui.currentAgeHint}</span>
            </div>
          </div>

          {/* Card 2: Recurring Costs */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3.5">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Bone className="w-4 h-4 text-amber-500" />
              <h2>{ui.recurringTitle}</h2>
            </div>

            <NumberField
              label={ui.foodMonthlyLabel}
              hint={ui.foodMonthlyHint}
              value={foodMonthly}
              onChange={setFoodMonthly}
              placeholder="500"
            />
            <NumberField
              label={ui.treatsToysMonthlyLabel}
              hint={ui.treatsToysMonthlyHint}
              value={treatsToysMonthly}
              onChange={setTreatsToysMonthly}
              placeholder="160"
            />
            <NumberField
              label={ui.medicalAnnualLabel}
              hint={ui.medicalAnnualHint}
              value={medicalAnnual}
              onChange={setMedicalAnnual}
              placeholder="2200"
              step="100"
            />
            <NumberField
              label={ui.groomingMonthlyLabel}
              hint={ui.groomingMonthlyHint}
              value={groomingMonthly}
              onChange={setGroomingMonthly}
              placeholder="260"
            />
            <NumberField
              label={ui.insuranceMonthlyLabel}
              hint={ui.insuranceMonthlyHint}
              value={insuranceMonthly}
              onChange={setInsuranceMonthly}
              placeholder="90"
            />
          </div>

          {/* Card 3: One-Time Costs */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Wallet className="w-4 h-4 text-indigo-500" />
                <h2>{ui.oneTimeTitle}</h2>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setPurchaseOrAdoptionFee('0')}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
              >
                {ui.adoptZeroPurchaseBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPurchaseOrAdoptionFee('0')
                  setSterilizationFee('0')
                  setInitialSuppliesFee('0')
                }}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                {ui.zeroAllOneTimeBtn}
              </button>
            </div>

            <NumberField
              label={ui.purchaseFeeLabel}
              hint={ui.purchaseFeeHint}
              value={purchaseOrAdoptionFee}
              onChange={setPurchaseOrAdoptionFee}
              placeholder="0"
              step="100"
            />
            <NumberField
              label={ui.sterilizationFeeLabel}
              hint={ui.sterilizationFeeHint}
              value={sterilizationFee}
              onChange={setSterilizationFee}
              placeholder="1200"
              step="100"
            />
            <NumberField
              label={ui.suppliesFeeLabel}
              hint={ui.suppliesFeeHint}
              value={initialSuppliesFee}
              onChange={setInitialSuppliesFee}
              placeholder="1400"
              step="100"
            />
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{ui.validationTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-xs sm:text-sm">
              {outcome.errors.map((err, i) => (
                <li key={`${err.code}-${i}`}>{ui.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results */}
        {'data' in outcome && (
          <>
            {outcome.data.ownershipYears === 0 && (
              <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 p-3.5 text-xs sm:text-sm text-blue-800 dark:text-blue-200 flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-blue-500" />
                <span>{ui.zeroYearsNotice}</span>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiMonthlyAvg}</div>
                <div className="mt-1 text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  ¥{formatMoney(outcome.data.effectiveMonthlyAvgYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanPerMonth}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {outcome.data.ownershipYears > 0
                    ? ui.kpiMonthlyRecurringSub(formatMoney(outcome.data.monthlyRecurringYuan))
                    : ui.kpiMonthlyZeroSub(formatMoney(outcome.data.monthlyRecurringYuan))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiAnnualAvg}</div>
                <div className="mt-1 text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
                  ¥{formatMoney(outcome.data.effectiveAnnualAvgYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanPerYear}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualRecurringSub(formatMoney(outcome.data.annualRecurringYuan))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiLifecycleTotal(outcome.data.ownershipYears)}
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
                  ¥{formatMoney(outcome.data.totalLifecycleCostYuan)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiLifecycleSplitSub(
                    formatMoney(outcome.data.oneTimeTotalYuan),
                    formatMoney(outcome.data.recurringTotalYuan)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiTopExpense}</div>
                <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {outcome.data.largestCategoryKey
                    ? ui.categories[outcome.data.largestCategoryKey]
                    : ui.kpiNoExpense}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {outcome.data.largestCategoryKey
                    ? ui.kpiTopExpenseSub(
                        (
                          outcome.data.breakdown.find(
                            b => b.key === outcome.data.largestCategoryKey
                          )?.percent ?? 0
                        ).toFixed(1)
                      )
                    : '—'}
                </div>
              </div>
            </div>

            {/* One-Time vs Recurring Split */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Scissors className="w-4 h-4 text-indigo-500" />
                <h3>{ui.splitTitle}</h3>
              </div>

              <div className="w-full h-4 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                {outcome.data.totalLifecycleCostYuan > 0 && (
                  <>
                    <div
                      className="h-full bg-indigo-500 transition-all"
                      style={{ width: `${outcome.data.oneTimeSharePercent}%` }}
                      title={`${ui.splitOneTimeLabel}: ${outcome.data.oneTimeSharePercent.toFixed(1)}%`}
                    />
                    <div
                      className="h-full bg-orange-500 transition-all"
                      style={{ width: `${outcome.data.recurringSharePercent}%` }}
                      title={`${ui.splitRecurringLabel}: ${outcome.data.recurringSharePercent.toFixed(1)}%`}
                    />
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      {ui.splitOneTimeLabel}
                    </span>
                    <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                      ¥{formatMoney(outcome.data.oneTimeTotalYuan)} (
                      {outcome.data.oneTimeSharePercent.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                    {ui.splitOneTimeItems(
                      formatMoney(outcome.data.purchaseOrAdoptionFeeYuan),
                      formatMoney(outcome.data.sterilizationFeeYuan),
                      formatMoney(outcome.data.initialSuppliesFeeYuan)
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-orange-100 dark:border-orange-900/50 bg-orange-50/40 dark:bg-orange-950/20 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      {ui.splitRecurringLabel}
                    </span>
                    <span className="font-mono text-sm font-bold text-orange-600 dark:text-orange-400">
                      ¥{formatMoney(outcome.data.recurringTotalYuan)} (
                      {outcome.data.recurringSharePercent.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                    {ui.splitRecurringItems(
                      formatMoney(outcome.data.monthlyRecurringYuan),
                      formatMoney(outcome.data.annualRecurringYuan),
                      outcome.data.ownershipYears
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Category Breakdown Chart & Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <PieChart className="w-4 h-4 text-orange-500" />
                <h3>{ui.breakdownTitle}</h3>
              </div>

              {outcome.data.totalLifecycleCostYuan === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">{ui.zeroTotalNote}</p>
              ) : (
                <>
                  {/* Stacked horizontal bar */}
                  <div className="w-full h-5 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                    {outcome.data.breakdown
                      .filter(item => item.totalYuan > 0)
                      .map(item => (
                        <div
                          key={item.key}
                          className={`h-full ${CATEGORY_COLORS[item.key].bar} transition-all`}
                          style={{ width: `${item.percent}%` }}
                          title={`${ui.categories[item.key]}: ¥${formatMoney(item.totalYuan)} (${item.percent.toFixed(1)}%)`}
                        />
                      ))}
                  </div>

                  {/* Per-category visual bars + table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                        <tr>
                          <th className="px-3 py-2.5 text-left font-medium">{ui.colCategory}</th>
                          <th className="px-3 py-2.5 text-right font-medium">{ui.colMonthly}</th>
                          <th className="px-3 py-2.5 text-right font-medium">{ui.colAnnual}</th>
                          <th className="px-3 py-2.5 text-right font-medium">
                            {ui.colLifecycle(outcome.data.ownershipYears)}
                          </th>
                          <th className="px-3 py-2.5 text-right font-medium w-40">{ui.colShare}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                        {outcome.data.breakdown.map(item => (
                          <tr key={item.key} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                            <td className="px-3 py-2.5">
                              <span className="inline-flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${CATEGORY_COLORS[item.key].dot}`}
                                />
                                {ui.categories[item.key]}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-gray-600 dark:text-gray-300">
                              ¥{formatMoney(item.monthlyEquivalentYuan)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-gray-600 dark:text-gray-300">
                              ¥{formatMoney(item.annualEquivalentYuan)}
                            </td>
                            <td
                              className={`px-3 py-2.5 text-right font-mono font-semibold ${CATEGORY_COLORS[item.key].text}`}
                            >
                              ¥{formatMoney(item.totalYuan)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center justify-end gap-2">
                                <div className="w-20 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                  <div
                                    className={`h-full ${CATEGORY_COLORS[item.key].bar}`}
                                    style={{ width: `${Math.min(100, item.percent)}%` }}
                                  />
                                </div>
                                <span className="font-mono text-xs w-12 text-right text-gray-600 dark:text-gray-400">
                                  {item.percent.toFixed(1)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* Yearly Cumulative Cost Curve */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                    <LineChart className="w-4 h-4 text-orange-500" />
                    <h3>{ui.chartTitle}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-orange-500 inline-block rounded" />
                    <span className="text-gray-600 dark:text-gray-300">{ui.chartLegendTotal}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t-2 border-dashed border-indigo-500 inline-block" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {ui.chartLegendRecurring}
                    </span>
                  </span>
                </div>
              </div>

              <PetCostSvgChart
                series={outcome.data.yearlySeries}
                ownershipYears={outcome.data.ownershipYears}
                yAxisLabel={ui.chartYAxisLabel}
                yearTick={ui.chartYearTick}
              />
            </div>

            {/* Year-by-Year Cumulative Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h3>
                {outcome.data.yearlySeries.length > 11 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRows(v => !v)}
                    className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    {showAllRows ? ui.tableCollapse : ui.tableShowAll}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colYear}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colCumOneTime}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colCumRecurring}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colCumTotal}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    {displayedRows.map(row => (
                      <tr key={row.year} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                        <td className="px-4 py-2 font-sans text-gray-700 dark:text-gray-300">
                          {ui.chartYearTick(row.year)}
                        </td>
                        <td className="px-4 py-2 text-right text-indigo-600 dark:text-indigo-400">
                          {formatMoney(row.oneTimeCumulativeYuan)}
                        </td>
                        <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-300">
                          {formatMoney(row.recurringCumulativeYuan)}
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-orange-600 dark:text-orange-400">
                          {formatMoney(row.totalCumulativeYuan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Advice & Recommendations */}
            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 text-xs sm:text-sm text-emerald-900 dark:text-emerald-100 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Heart className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{ui.adviceTitle}</span>
              </div>
              <ul className="space-y-1.5 text-xs sm:text-sm">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {ui.adviceBudgetReady(
                      formatMoney(outcome.data.effectiveMonthlyAvgYuan),
                      formatMoney(outcome.data.totalLifecycleCostYuan),
                      outcome.data.ownershipYears
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Stethoscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {ui.adviceEmergencyFund(formatMoney(outcome.data.medicalMonthlyEquivalentYuan))}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {outcome.data.isAdoptionZeroPurchase
                      ? ui.adviceAdoptTipZero
                      : ui.adviceAdoptTipPaid(formatMoney(outcome.data.purchaseOrAdoptionFeeYuan))}
                  </span>
                </li>
                {outcome.data.seniorStageAlert && outcome.data.projectedEndAgeYears !== null && (
                  <li className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{ui.adviceSeniorTip(String(outcome.data.projectedEndAgeYears))}</span>
                  </li>
                )}
              </ul>
            </div>
          </>
        )}

        {/* Disclaimer */}
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <ul className="list-disc pl-4 space-y-0.5">
              {ui.disclaimerBullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

function NumberField({
  label,
  hint,
  value,
  onChange,
  placeholder,
  step = '10',
}: {
  label: string
  hint: string
  value: string
  onChange: (val: string) => void
  placeholder: string
  step?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
        {label}
      </label>
      <input
        type="number"
        step={step}
        min="0"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
      />
      <span className="mt-1 block text-[11px] text-gray-400">{hint}</span>
    </div>
  )
}

function PetCostSvgChart({
  series,
  ownershipYears,
  yAxisLabel,
  yearTick,
}: {
  series: PetCostYearlyPoint[]
  ownershipYears: number
  yAxisLabel: string
  yearTick: (y: number) => string
}) {
  const width = 680
  const height = 250
  const padLeft = 64
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const allValuesWan = series.flatMap(s => [
    s.totalCumulativeYuan / 10_000,
    s.recurringCumulativeYuan / 10_000,
  ])
  const rawMax = Math.max(...allValuesWan, 0.5)
  const yMax = Math.ceil(rawMax * 1.1 * 2) / 2
  const span = Math.max(0.5, yMax)

  const toY = (valWan: number) => padTop + ((yMax - valWan) / span) * innerH
  const toX = (year: number) =>
    ownershipYears <= 0 ? padLeft + innerW / 2 : padLeft + (year / ownershipYears) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round(ratio * span * 100) / 100)

  const totalPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(s.totalCumulativeYuan / 10_000).toFixed(1)}`)
    .join(' ')
  const recurringPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(s.recurringCumulativeYuan / 10_000).toFixed(1)}`)
    .join(' ')

  const xTickIndices = useMemo(() => {
    const count = series.length
    if (count <= 7) return series.map((_, idx) => idx)
    const step = Math.ceil((count - 1) / 5)
    const indices: number[] = []
    for (let i = 0; i < count; i += step) {
      indices.push(i)
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1)
    }
    return indices
  }, [series])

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

        {series.length > 1 && (
          <>
            <polyline
              fill="none"
              stroke="#6366f1"
              strokeWidth="2"
              strokeDasharray="5 4"
              points={recurringPoints}
            />
            <polyline fill="none" stroke="#f97316" strokeWidth="2.5" points={totalPoints} />
          </>
        )}

        {series.map(s => (
          <g key={s.year}>
            <circle
              cx={toX(s.year)}
              cy={toY(s.totalCumulativeYuan / 10_000)}
              r="3.2"
              fill="#f97316"
            />
            <circle
              cx={toX(s.year)}
              cy={toY(s.recurringCumulativeYuan / 10_000)}
              r="2.5"
              fill="#6366f1"
            />
          </g>
        ))}

        {xTickIndices.map(idx => {
          const s = series[idx]
          return (
            <text
              key={s.year}
              x={toX(s.year)}
              y={height - 10}
              textAnchor="middle"
              className="fill-gray-500 dark:fill-gray-400 text-[10px]"
            >
              {yearTick(s.year)}
            </text>
          )
        })}
      </svg>
    </div>
  )
}
