import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  LOW_BILLABLE_RATE_THRESHOLD,
  MAX_ANNUAL_OVERHEAD,
  MAX_BENEFIT_RATE,
  MAX_BILLABLE_RATE,
  MAX_EMPLOYED_MONTHS,
  MAX_HOURS_PER_DAY,
  MAX_MONTHLY_SOCIAL,
  MAX_OFF_SEASON_BUFFER,
  MAX_PROJECT_HOURS,
  MAX_PROPOSED_QUOTE,
  MAX_TARGET_INCOME,
  MAX_TAX_RATE,
  MAX_WORK_DAYS,
  MIN_BILLABLE_RATE,
  calculateFreelanceRates,
  type FreelanceRateErrorCode,
  type FreelanceRateInput,
  type PricingBasis,
} from '../../lib/freelanceRateCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Umbrella,
  Wallet,
} from 'lucide-react'

interface FreelancePreset {
  id: string
  input: FreelanceRateInput
  label: Record<Language, string>
}

const DEFAULT_INPUT: FreelanceRateInput = {
  targetNetAnnualIncome: '240000',
  workDaysPerYear: '220',
  hoursPerDay: '8',
  billableRatePercent: '65',
  monthlySocialSecurity: '2000',
  taxAndFeeRatePercent: '10',
  annualOverheadCost: '12000',
  pricingBasis: 'hourly',
  projectEstimatedHours: '40',
  proposedQuote: '320',
  offSeasonBufferPercent: '15',
  employedMonthlySalary: '18000',
  employedMonthsPerYear: '13',
  employerBenefitRatePercent: '30',
  employeeSocialRatePercent: '18',
}

const PRESETS: FreelancePreset[] = [
  {
    id: 'standard-dev-designer',
    input: DEFAULT_INPUT,
    label: {
      'zh-CN': '独立开发 / 设计标准档',
      'en-US': 'Independent Dev / Designer',
      'ja-JP': 'フリーランス開発・デザイン標準',
    },
  },
  {
    id: 'low-billable-beginner',
    input: {
      ...DEFAULT_INPUT,
      targetNetAnnualIncome: '180000',
      billableRatePercent: '45',
      monthlySocialSecurity: '1800',
      taxAndFeeRatePercent: '8',
      annualOverheadCost: '8000',
      pricingBasis: 'daily',
      proposedQuote: '1800',
      employedMonthlySalary: '14000',
      employedMonthsPerYear: '12',
    },
    label: {
      'zh-CN': '获客期低计费率 (45%)',
      'en-US': 'Early Stage Low Billable (45%)',
      'ja-JP': '低稼働率・営業中心期 (45%)',
    },
  },
  {
    id: 'below-breakeven-alert',
    input: {
      ...DEFAULT_INPUT,
      targetNetAnnualIncome: '240000',
      billableRatePercent: '60',
      pricingBasis: 'project',
      projectEstimatedHours: '40',
      proposedQuote: '8500',
      employedMonthlySalary: '18000',
    },
    label: {
      'zh-CN': '客户压价低于保本 (预警)',
      'en-US': 'Lowball Project Quote (Alert)',
      'ja-JP': '損益分岐未満の案件 (警告)',
    },
  },
  {
    id: 'senior-consultant',
    input: {
      ...DEFAULT_INPUT,
      targetNetAnnualIncome: '450000',
      workDaysPerYear: '200',
      hoursPerDay: '7',
      billableRatePercent: '70',
      monthlySocialSecurity: '3200',
      taxAndFeeRatePercent: '12',
      annualOverheadCost: '24000',
      pricingBasis: 'daily',
      projectEstimatedHours: '35',
      proposedQuote: '4500',
      offSeasonBufferPercent: '20',
      employedMonthlySalary: '30000',
      employedMonthsPerYear: '14',
    },
    label: {
      'zh-CN': '资深顾问高客单价',
      'en-US': 'Senior Consultant Rate',
      'ja-JP': 'シニアコンサル高単価',
    },
  },
]

const EMPTY_INPUT: FreelanceRateInput = {
  targetNetAnnualIncome: '',
  workDaysPerYear: '',
  hoursPerDay: '',
  billableRatePercent: '',
  monthlySocialSecurity: '0',
  taxAndFeeRatePercent: '0',
  annualOverheadCost: '0',
  pricingBasis: 'hourly',
  projectEstimatedHours: '40',
  proposedQuote: '',
  offSeasonBufferPercent: '15',
  employedMonthlySalary: '0',
  employedMonthsPerYear: '12',
  employerBenefitRatePercent: '30',
  employeeSocialRatePercent: '18',
}

interface UiCopy {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyResult: string
  currencySymbol: string
  yearUnit: string
  monthUnit: string
  dayUnit: string
  hourUnit: string

  incomeCostCardTitle: string
  targetIncomeLabel: string
  workDaysLabel: string
  hoursPerDayLabel: string
  billableRateLabel: string
  billableRateHint: (threshold: number) => string
  monthlySocialLabel: string
  taxRateLabel: string
  annualOverheadLabel: string
  offSeasonBufferLabel: string

  quoteCheckCardTitle: string
  pricingBasisLabel: string
  basisLabels: Record<PricingBasis, string>
  projectHoursLabel: string
  proposedQuoteLabels: Record<PricingBasis, string>
  proposedQuotePlaceholder: string

  employedCardTitle: string
  employedSalaryLabel: string
  employedMonthsLabel: string
  employerBenefitRateLabel: string
  employeeSocialRateLabel: string
  employedHint: string

  validationTitle: string
  errors: Record<FreelanceRateErrorCode, string>

  conclusionTitle: string
  conclusionLineRates: (hourly: string, daily: string, optimalHourly: string) => string
  conclusionLowBillable: (rate: string) => string
  conclusionBelowBreakeven: (gap: string, pct: string) => string
  conclusionBelowBuffer: string
  conclusionTaxReminder: string
  conclusionRefOnly: string

  kpiBreakevenHourly: string
  kpiBreakevenDaily: string
  kpiOptimalHourly: string
  kpiOptimalDaily: string
  kpiProjectRange: string
  kpiProjectFloor: string
  kpiProjectOptimal: string
  kpiProjectPremium: string
  kpiProjectHoursSub: (h: string, d: string) => string

  quoteHealthTitle: string
  quoteHealthBelowBreakeven: string
  quoteHealthBelowBuffer: string
  quoteHealthHealthy: string
  quoteHealthEqHourly: string
  quoteHealthEqDaily: string
  quoteHealthEqProject: string
  quoteHealthProjNet: string
  quoteHealthGap: string

  revenueBreakdownTitle: string
  revRequiredGross: string
  revTargetNet: string
  revAnnualSocial: string
  revAnnualOverhead: string
  revEstimatedTax: string
  revBillableHours: (billable: string, total: string, billDays: string) => string

  sensitivityTitle: string
  sensitivitySub: string
  sensitivityColRate: string
  sensitivityColHours: string
  sensitivityColBreakevenHr: string
  sensitivityColBreakevenDay: string
  sensitivityColProject: string
  sensitivityColOptimalHr: string
  sensitivityColDiff: string
  sensitivityCurrentBadge: string

  compareTitle: string
  compareFreelanceCol: string
  compareEmployedCol: string
  compareRefProposed: string
  compareRefOptimal: string
  compareAnnualGross: string
  compareEmployerBenefits: string
  compareTotalPackage: string
  compareEmployeeSocialTax: string
  compareNetCash: string
  compareFreelanceTaxOverhead: string
  compareFreelanceNet: string
  compareDiffNet: string
  compareDiffPackage: string
  compareEqSalary: (months: string) => string
  compareVerdictHigher: string
  compareVerdictLower: string

  offSeasonTitle: string
  offSeasonBufferedFloor: string
  offSeasonMonthlyBurn: string
  offSeasonReserve3: string
  offSeasonReserve6: string
  offSeasonMonthlySetAside: string
  offSeasonCoveredMonths: (months: string) => string
  offSeasonTips: string[]

  disclaimerTitle: string
  disclaimerBullets: string[]

  copySummary: {
    header: string
    inputs: (net: string, days: string, hrs: string, billable: string) => string
    rates: (hr: string, day: string, optHr: string, optDay: string) => string
    project: (hrs: string, floor: string, opt: string, prem: string) => string
    compare: (flNet: string, empPkg: string, eqSal: string) => string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见自由职业场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyResult: '复制报价报告',
    currencySymbol: '¥',
    yearUnit: '年',
    monthUnit: '月',
    dayUnit: '天',
    hourUnit: '小时',

    incomeCostCardTitle: '收入目标、工作量与固定成本',
    targetIncomeLabel: '目标年收入（税后净到手，元）',
    workDaysLabel: '每年期望工作天数（天/年）',
    hoursPerDayLabel: '每天工作 / 基础工时（小时/天）',
    billableRateLabel: '可计费率（实际能收费工作占比 %）',
    billableRateHint: threshold =>
      `其余时间用于找客户、沟通、报价与学习；低于 ${threshold}% 时需重点提价或接长单。`,
    monthlySocialLabel: '社保 / 公积金自缴月额（元/月）',
    taxRateLabel: '个税 / 平台抽成 / 开票综合成本（%）',
    annualOverheadLabel: '办公、设备与软件年均成本（元/年）',
    offSeasonBufferLabel: '淡季收入波动缓冲比例（%）',

    quoteCheckCardTitle: '项目报价口径与拟报价体检',
    pricingBasisLabel: '项目报价口径',
    basisLabels: {
      hourly: '按小时报价',
      daily: '按天报价',
      project: '按项目总价',
    },
    projectHoursLabel: '典型项目预计可计费工时（小时）',
    proposedQuoteLabels: {
      hourly: '拟报价 / 客户给价（元/小时，可选）',
      daily: '拟报价 / 客户给价（元/天，可选）',
      project: '拟报价 / 客户给价（元/项目，可选）',
    },
    proposedQuotePlaceholder: '留空仅看参考价；填入可校验是否低于保本价',

    employedCardTitle: '同等打工年薪对比基准（含五险一金折算）',
    employedSalaryLabel: '同等岗位打工税前月薪（元/月）',
    employedMonthsLabel: '打工全年发薪月数（月）',
    employerBenefitRateLabel: '单位额外承担五险一金/福利比例（%）',
    employeeSocialRateLabel: '个人五险一金扣缴比例（%）',
    employedHint: '单位通常额外承担约 28%–35% 的五险一金及带薪年假等隐性福利，对比时需计入折算。',

    validationTitle: '请检查以下输入项',
    errors: {
      empty_target_income: '请填写目标税后年收入。',
      invalid_target_income: '目标税后年收入必须是有效数字。',
      target_income_out_of_range: `目标税后年收入需大于 0 且不超过 ${MAX_TARGET_INCOME.toLocaleString('zh-CN')}。`,
      empty_work_days: '请填写每年期望工作天数。',
      invalid_work_days: '每年期望工作天数必须是有效数字。',
      work_days_out_of_range: `每年期望工作天数需大于 0 且不超过 ${MAX_WORK_DAYS} 天。`,
      empty_hours_per_day: '请填写每天基础工时。',
      invalid_hours_per_day: '每天基础工时必须是有效数字。',
      hours_per_day_out_of_range: `每天基础工时需大于 0 且不超过 ${MAX_HOURS_PER_DAY} 小时。`,
      empty_billable_rate: '请填写可计费率。',
      invalid_billable_rate: '可计费率必须是有效数字。',
      billable_rate_out_of_range: `可计费率应在 ${MIN_BILLABLE_RATE}% 到 ${MAX_BILLABLE_RATE}% 之间。`,
      invalid_monthly_social: '社保/公积金自缴月额必须是有效数字。',
      monthly_social_out_of_range: `社保/公积金自缴月额应在 0 到 ${MAX_MONTHLY_SOCIAL.toLocaleString('zh-CN')} 之间。`,
      invalid_tax_rate: '个税/综合成本比例必须是有效数字。',
      tax_rate_out_of_range: `个税/综合成本比例应在 0% 到 ${MAX_TAX_RATE}% 之间。`,
      invalid_annual_overhead: '办公与设备年均成本必须是有效数字。',
      annual_overhead_out_of_range: '办公与设备年均成本超出合理范围。',
      empty_project_hours: '请填写项目预计可计费工时。',
      invalid_project_hours: '项目预计工时必须是有效数字。',
      project_hours_out_of_range: `项目预计工时需大于 0 且不超过 ${MAX_PROJECT_HOURS} 小时。`,
      invalid_proposed_quote: '拟报价必须是有效数字。',
      proposed_quote_out_of_range: '拟报价需大于 0 且在合理范围内。',
      invalid_off_season_buffer: '淡季缓冲比例必须是有效数字。',
      off_season_buffer_out_of_range: `淡季缓冲比例应在 0% 到 ${MAX_OFF_SEASON_BUFFER}% 之间。`,
      invalid_employed_salary: '同等打工月薪必须是有效数字。',
      employed_salary_out_of_range: '同等打工月薪超出合理范围。',
      empty_employed_months: '请填写打工发薪月数。',
      invalid_employed_months: '发薪月数必须是有效数字。',
      employed_months_out_of_range: `发薪月数应在 1 到 ${MAX_EMPLOYED_MONTHS} 个月之间。`,
      invalid_employer_benefit_rate: '单位五险一金比例必须是有效数字。',
      employer_benefit_rate_out_of_range: `单位五险一金比例应在 0% 到 ${MAX_BENEFIT_RATE}% 之间。`,
      invalid_employee_social_rate: '个人五险一金比例必须是有效数字。',
      employee_social_rate_out_of_range: '个人五险一金比例超出合理范围。',
    },

    conclusionTitle: '综合测算结论与接单建议',
    conclusionLineRates: (hourly, daily, optimalHourly) =>
      `保本底线：时薪 ¥${hourly} / 日薪 ¥${daily}；叠加淡季缓冲与议价空间后，最优建议对外报价为 ¥${optimalHourly}/小时。`,
    conclusionLowBillable: rate =>
      `当前可计费率仅 ${rate}%（低于 60%）：非收费耗时过多，建议先提价或尽量接周期较长的包月/长单，降低获客与沟通损耗。`,
    conclusionBelowBreakeven: (gap, pct) =>
      `报价跌破保本线：当前拟报价折合时薪低于保本价 ¥${gap}（低 ${pct}%），按此价格接单属于贴钱或拉低时间价值，宁可不接！`,
    conclusionBelowBuffer:
      '当前拟报价虽高于保本线，但尚未覆盖淡季波动缓冲，遇到空窗期或改稿易摊薄收益，建议适当上浮报价。',
    conclusionTaxReminder:
      '成本提醒：务必把个税/开票/平台抽成以及自缴社保公积金、设备软件折旧全部算进报价底盘，切勿按“纯打工时薪”直接报价。',
    conclusionRefOnly: '注：以上测算与报价建议仅供参考，请结合行业行情、客户预算及实际税负调整。',

    kpiBreakevenHourly: '保本时薪（底线）',
    kpiBreakevenDaily: '保本日薪（按有效工作日）',
    kpiOptimalHourly: '最优建议时薪',
    kpiOptimalDaily: '最优建议日薪',
    kpiProjectRange: '项目报价参考区间',
    kpiProjectFloor: '保本底价',
    kpiProjectOptimal: '最优建议价',
    kpiProjectPremium: '加急/高复杂度',
    kpiProjectHoursSub: (h, d) => `按 ${h} 可计费小时（约 ${d} 天）测算`,

    quoteHealthTitle: '拟报价合规体检',
    quoteHealthBelowBreakeven: '高危预警：低于保本价，宁可不接',
    quoteHealthBelowBuffer: '利润偏薄：高于保本但未达淡季缓冲线',
    quoteHealthHealthy: '报价健康：覆盖税费社保与淡季缓冲',
    quoteHealthEqHourly: '折合时薪',
    quoteHealthEqDaily: '折合日薪',
    quoteHealthEqProject: '折合项目总价',
    quoteHealthProjNet: '按此价全年税后净收入',
    quoteHealthGap: '与保本时薪差额',

    revenueBreakdownTitle: '保本年营收倒推结构',
    revRequiredGross: '保本所需年总营收（含税）',
    revTargetNet: '目标税后净收入',
    revAnnualSocial: '全年自缴社保公积金',
    revAnnualOverhead: '办公与设备年均成本',
    revEstimatedTax: '预估个税及综合费率',
    revBillableHours: (billable, total, billDays) =>
      `有效可计费工时：${billable} 小时/年（总工时 ${total} 小时，折合可计费 ${billDays} 天）`,

    sensitivityTitle: '不同可计费率下的报价敏感度表',
    sensitivitySub: '可计费率越低，同样目标年收入分摊到每个收费小时的价格越高；低于 60% 时应优先提价或接长单。',
    sensitivityColRate: '可计费率',
    sensitivityColHours: '年可计费工时',
    sensitivityColBreakevenHr: '保本时薪',
    sensitivityColBreakevenDay: '保本日薪',
    sensitivityColProject: '参考项目价',
    sensitivityColOptimalHr: '最优建议时薪',
    sensitivityColDiff: '较当前浮动',
    sensitivityCurrentBadge: '当前',

    compareTitle: '接单价 vs 同等打工年薪对比（含五险一金折算）',
    compareFreelanceCol: '自由职业接单',
    compareEmployedCol: '同等全职打工',
    compareRefProposed: '按当前拟报价折算',
    compareRefOptimal: '按最优建议报价折算',
    compareAnnualGross: '年税前营收 / 现金年薪',
    compareEmployerBenefits: '单位缴纳五险一金折算',
    compareTotalPackage: '全包总价值（含单位福利）',
    compareEmployeeSocialTax: '个人五险一金 + 估算个税',
    compareNetCash: '打工税后到手现金',
    compareFreelanceTaxOverhead: '自由职业税费 + 社保 + 办公',
    compareFreelanceNet: '自由职业税后净到手',
    compareDiffNet: '净到手现金差额（接单 - 打工）',
    compareDiffPackage: '含五险一金全包净值差额',
    compareEqSalary: months => `接单净收入相当于打工税前月薪（${months}薪制）`,
    compareVerdictHigher: '当前接单净收益高于同等打工全包总值，自由职业性价比占优。',
    compareVerdictLower: '计入单位五险一金后，当前接单净收益低于同等打工全包总值，建议上调报价或控制空窗期。',

    offSeasonTitle: '淡季收入波动缓冲建议',
    offSeasonBufferedFloor: '淡季缓冲安全底价（时薪 / 日薪）',
    offSeasonMonthlyBurn: '月均生活与刚性成本支出',
    offSeasonReserve3: '建议 3 个月淡季缓冲基金',
    offSeasonReserve6: '稳健 6 个月抗风险备用金',
    offSeasonMonthlySetAside: '建议每月从回款中拨备',
    offSeasonCoveredMonths: months => `按当前缓冲溢价，全年可额外覆盖约 ${months} 个月无单淡季`,
    offSeasonTips: [
      '把老客户转化为月度顾问（Retainer）或长周期合同，将单次项目波动转为稳定月现金流。',
      '每次收到项目尾款时先划转固定比例到独立“淡季蓄水池”账户，不把旺季高流水当成可随便花掉的月薪。',
      '淡季空窗时优先用于打磨作品集、复盘标准化模板或拓展长期渠道，避免低价接单拉坏报价体系。',
    ],

    disclaimerTitle: '口径说明与免责声明',
    disclaimerBullets: [
      '保本所需年总营收 =（目标税后年收入 + 全年自缴社保公积金 + 办公设备年均成本）÷（1 - 综合税费比例）。',
      '保本日薪按有效可计费天数折算（保本时薪 × 每天基础工时），已把非计费的获客、沟通与行政时间分摊进去。',
      '打工对比中的五险一金与个税采用中国通用参考口径估算（含 6 万元年度免征额及七级超额累进税率），不同城市缴费基数与行业福利差异较大。',
      '本工具所有测算结果与报价建议仅供参考，不构成税务、财务或法律意见。',
    ],

    copySummary: {
      header: '自由职业报价测算报告',
      inputs: (net, days, hrs, billable) =>
        `目标税后年收入：¥${net} | 年工作 ${days} 天 × ${hrs} 小时 | 可计费率 ${billable}%`,
      rates: (hr, day, optHr, optDay) =>
        `保本底价：¥${hr}/小时（¥${day}/天） | 最优建议报价：¥${optHr}/小时（¥${optDay}/天）`,
      project: (hrs, floor, opt, prem) =>
        `项目报价参考（${hrs}小时）：保本 ¥${floor} | 建议 ¥${opt} | 加急溢价 ¥${prem}`,
      compare: (flNet, empPkg, eqSal) =>
        `接单税后净收入 ¥${flNet} vs 同等打工含五险一金价值 ¥${empPkg}（约合打工税前月薪 ¥${eqSal}）`,
      note: '注：结果仅供参考，请结合实际行业行情与税负情况调整报价。',
    },
  },
  'en-US': {
    presetsTitle: 'Common Freelance Scenarios',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyResult: 'Copy Report',
    currencySymbol: '¥',
    yearUnit: 'yr',
    monthUnit: 'mo',
    dayUnit: 'd',
    hourUnit: 'hr',

    incomeCostCardTitle: 'Income Goal, Schedule & Fixed Costs',
    targetIncomeLabel: 'Target Net Annual Income (After Tax, ¥)',
    workDaysLabel: 'Expected Work Days per Year',
    hoursPerDayLabel: 'Work Hours per Day',
    billableRateLabel: 'Billable Utilization Rate (%)',
    billableRateHint: threshold =>
      `Non-billable time covers pitching, admin & learning; below ${threshold}%, raise rates or prioritize retainers.`,
    monthlySocialLabel: 'Self-Paid Social Security / Pension (¥/mo)',
    taxRateLabel: 'Income Tax, Platform & Invoicing Fee Rate (%)',
    annualOverheadLabel: 'Annual Equipment, Software & Office Cost (¥/yr)',
    offSeasonBufferLabel: 'Off-Season Fluctuation Buffer (%)',

    quoteCheckCardTitle: 'Pricing Basis & Quote Health Check',
    pricingBasisLabel: 'Pricing Basis',
    basisLabels: {
      hourly: 'Hourly',
      daily: 'Daily',
      project: 'Per Project',
    },
    projectHoursLabel: 'Typical Project Billable Hours',
    proposedQuoteLabels: {
      hourly: 'Proposed / Client Hourly Rate (¥/hr, optional)',
      daily: 'Proposed / Client Day Rate (¥/day, optional)',
      project: 'Proposed / Client Project Fee (¥, optional)',
    },
    proposedQuotePlaceholder: 'Leave empty for benchmarks; enter to check vs. breakeven',

    employedCardTitle: 'Full-Time Employment Benchmark (with Benefits)',
    employedSalaryLabel: 'Equivalent Monthly Gross Salary (¥/mo)',
    employedMonthsLabel: 'Paid Months per Year',
    employerBenefitRateLabel: 'Employer Benefits / Social Insurance Rate (%)',
    employeeSocialRateLabel: 'Employee Social Deduction Rate (%)',
    employedHint: 'Employers typically contribute ~28%–35% extra in benefits, insurance, and paid leave.',

    validationTitle: 'Please check the following inputs',
    errors: {
      empty_target_income: 'Please enter target net annual income.',
      invalid_target_income: 'Target net annual income must be a valid number.',
      target_income_out_of_range: 'Target net annual income must be > 0 and within range.',
      empty_work_days: 'Please enter expected work days per year.',
      invalid_work_days: 'Work days must be a valid number.',
      work_days_out_of_range: `Work days must be > 0 and <= ${MAX_WORK_DAYS}.`,
      empty_hours_per_day: 'Please enter daily work hours.',
      invalid_hours_per_day: 'Daily work hours must be a valid number.',
      hours_per_day_out_of_range: `Daily work hours must be > 0 and <= ${MAX_HOURS_PER_DAY}.`,
      empty_billable_rate: 'Please enter billable rate (%).',
      invalid_billable_rate: 'Billable rate must be a valid number.',
      billable_rate_out_of_range: `Billable rate must be between ${MIN_BILLABLE_RATE}% and ${MAX_BILLABLE_RATE}%.`,
      invalid_monthly_social: 'Monthly social security must be a valid number.',
      monthly_social_out_of_range: 'Monthly social security is out of range.',
      invalid_tax_rate: 'Tax & fee rate must be a valid number.',
      tax_rate_out_of_range: `Tax & fee rate must be between 0% and ${MAX_TAX_RATE}%.`,
      invalid_annual_overhead: 'Annual overhead must be a valid number.',
      annual_overhead_out_of_range: 'Annual overhead is out of range.',
      empty_project_hours: 'Please enter estimated project hours.',
      invalid_project_hours: 'Project hours must be a valid number.',
      project_hours_out_of_range: `Project hours must be > 0 and <= ${MAX_PROJECT_HOURS}.`,
      invalid_proposed_quote: 'Proposed quote must be a valid number.',
      proposed_quote_out_of_range: 'Proposed quote must be > 0 and within range.',
      invalid_off_season_buffer: 'Off-season buffer must be a valid number.',
      off_season_buffer_out_of_range: `Off-season buffer must be between 0% and ${MAX_OFF_SEASON_BUFFER}%.`,
      invalid_employed_salary: 'Equivalent monthly salary must be a valid number.',
      employed_salary_out_of_range: 'Equivalent monthly salary is out of range.',
      empty_employed_months: 'Please enter paid months per year.',
      invalid_employed_months: 'Paid months must be a valid number.',
      employed_months_out_of_range: `Paid months must be between 1 and ${MAX_EMPLOYED_MONTHS}.`,
      invalid_employer_benefit_rate: 'Employer benefit rate must be a valid number.',
      employer_benefit_rate_out_of_range: `Employer benefit rate must be between 0% and ${MAX_BENEFIT_RATE}%.`,
      invalid_employee_social_rate: 'Employee deduction rate must be a valid number.',
      employee_social_rate_out_of_range: 'Employee deduction rate is out of range.',
    },

    conclusionTitle: 'Key Takeaways & Pricing Advice',
    conclusionLineRates: (hourly, daily, optimalHourly) =>
      `Breakeven Floor: ¥${hourly}/hr (¥${daily}/day). With off-season buffer & negotiation margin, optimal rate is ¥${optimalHourly}/hr.`,
    conclusionLowBillable: rate =>
      `Billable rate is ${rate}% (< 60%): non-billable overhead is high. Raise your rates or pivot to longer retainer engagements.`,
    conclusionBelowBreakeven: (gap, pct) =>
      `Below Breakeven Alert: Your proposed quote is ¥${gap}/hr (${pct}%) below breakeven. Walk away rather than taking a loss!`,
    conclusionBelowBuffer:
      'Quote clears breakeven but falls short of the off-season buffer. Consider quoting higher to absorb dry spells or revisions.',
    conclusionTaxReminder:
      'Remember to price taxes, platform fees, self-paid social insurance, and equipment overhead into every quote.',
    conclusionRefOnly: 'Note: All calculations and advice are for reference only.',

    kpiBreakevenHourly: 'Breakeven Hourly',
    kpiBreakevenDaily: 'Breakeven Daily',
    kpiOptimalHourly: 'Optimal Hourly Quote',
    kpiOptimalDaily: 'Optimal Daily Quote',
    kpiProjectRange: 'Project Quote Range',
    kpiProjectFloor: 'Floor',
    kpiProjectOptimal: 'Optimal',
    kpiProjectPremium: 'Rush / Complex',
    kpiProjectHoursSub: (h, d) => `Based on ${h} billable hrs (~${d} days)`,

    quoteHealthTitle: 'Proposed Quote Health Check',
    quoteHealthBelowBreakeven: 'Danger: Below Breakeven — Better to Decline',
    quoteHealthBelowBuffer: 'Thin Margin: Above Breakeven, Below Buffer',
    quoteHealthHealthy: 'Healthy Quote: Covers Costs & Buffer',
    quoteHealthEqHourly: 'Equivalent Hourly',
    quoteHealthEqDaily: 'Equivalent Daily',
    quoteHealthEqProject: 'Equivalent Project',
    quoteHealthProjNet: 'Projected Annual Net',
    quoteHealthGap: 'Gap vs. Breakeven/hr',

    revenueBreakdownTitle: 'Required Annual Revenue Breakdown',
    revRequiredGross: 'Required Gross Revenue',
    revTargetNet: 'Target Net Income',
    revAnnualSocial: 'Annual Social Security',
    revAnnualOverhead: 'Annual Overhead',
    revEstimatedTax: 'Est. Taxes & Fees',
    revBillableHours: (billable, total, billDays) =>
      `Billable hours: ${billable} hrs/yr (out of ${total} total hrs, ~${billDays} billable days)`,

    sensitivityTitle: 'Rate Sensitivity by Billable Utilization',
    sensitivitySub: 'Lower billable utilization sharply increases the required hourly rate; below 60%, raise prices or lock in retainers.',
    sensitivityColRate: 'Billable %',
    sensitivityColHours: 'Billable Hrs/Yr',
    sensitivityColBreakevenHr: 'Breakeven /hr',
    sensitivityColBreakevenDay: 'Breakeven /day',
    sensitivityColProject: 'Project Floor',
    sensitivityColOptimalHr: 'Optimal /hr',
    sensitivityColDiff: 'vs. Current',
    sensitivityCurrentBadge: 'Current',

    compareTitle: 'Freelance Quote vs. Full-Time Package (incl. Benefits)',
    compareFreelanceCol: 'Freelance',
    compareEmployedCol: 'Full-Time Job',
    compareRefProposed: 'Based on Proposed Quote',
    compareRefOptimal: 'Based on Optimal Quote',
    compareAnnualGross: 'Annual Gross Revenue / Cash Salary',
    compareEmployerBenefits: 'Employer Social & Benefits Value',
    compareTotalPackage: 'Total Value (incl. Employer Benefits)',
    compareEmployeeSocialTax: 'Employee Social + Est. IIT',
    compareNetCash: 'Employed Take-Home Cash',
    compareFreelanceTaxOverhead: 'Taxes + Social + Overhead',
    compareFreelanceNet: 'Freelance Net Take-Home',
    compareDiffNet: 'Net Cash Difference',
    compareDiffPackage: 'Net vs. Full Benefits Package',
    compareEqSalary: months => `Equivalent Full-Time Gross Monthly Salary (${months} mos/yr)`,
    compareVerdictHigher: 'Your freelance net exceeds the equivalent full-time package including employer benefits.',
    compareVerdictLower: 'After factoring in employer benefits, this rate trails the full-time benchmark—consider raising rates.',

    offSeasonTitle: 'Off-Season Fluctuation Buffer Plan',
    offSeasonBufferedFloor: 'Off-Season Buffered Floor (Hourly / Daily)',
    offSeasonMonthlyBurn: 'Monthly Living & Fixed Burn',
    offSeasonReserve3: '3-Month Off-Season Reserve',
    offSeasonReserve6: '6-Month Resilient Reserve',
    offSeasonMonthlySetAside: 'Suggested Monthly Reserve Set-Aside',
    offSeasonCoveredMonths: months => `Buffer premium covers roughly ${months} dry months per year`,
    offSeasonTips: [
      'Convert repeat clients into monthly retainers to smooth out seasonal revenue spikes and troughs.',
      'Transfer a fixed reserve percentage from every invoice into a separate buffer account before paying yourself.',
      'Use slow months for portfolio upgrades, reusable templates, and outreach instead of accepting underpriced work.',
    ],

    disclaimerTitle: 'Methodology & Disclaimer',
    disclaimerBullets: [
      'Required Gross Revenue = (Target Net Income + Annual Social Security + Annual Overhead) / (1 - Tax & Fee Rate).',
      'Breakeven Daily Rate allocates non-billable acquisition/admin time across billable days (Breakeven Hourly × Hours/Day).',
      'Employment tax comparison uses simplified progressive annual tax brackets for reference; local rules and perks vary.',
      'All results and recommendations are for reference only.',
    ],

    copySummary: {
      header: 'Freelance Rate Calculation Report',
      inputs: (net, days, hrs, billable) =>
        `Target Net: ¥${net}/yr | ${days} days × ${hrs} hrs | Billable: ${billable}%`,
      rates: (hr, day, optHr, optDay) =>
        `Breakeven: ¥${hr}/hr (¥${day}/day) | Optimal: ¥${optHr}/hr (¥${optDay}/day)`,
      project: (hrs, floor, opt, prem) =>
        `Project (${hrs} hrs): Floor ¥${floor} | Optimal ¥${opt} | Premium ¥${prem}`,
      compare: (flNet, empPkg, eqSal) =>
        `Freelance Net ¥${flNet} vs. Full-Time Package ¥${empPkg} (Eq. Monthly Salary: ¥${eqSal})`,
      note: 'Note: Results are for reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: 'よくあるフリーランス設定プリセット',
    resetBtn: 'デフォルトに戻す',
    clearBtn: 'クリア',
    copyResult: 'レポートをコピー',
    currencySymbol: '¥',
    yearUnit: '年',
    monthUnit: '月',
    dayUnit: '日',
    hourUnit: '時間',

    incomeCostCardTitle: '目標年収・稼働条件・固定経費',
    targetIncomeLabel: '目標手取り年収（税引後、円/元）',
    workDaysLabel: '年間稼働予定日数（日/年）',
    hoursPerDayLabel: '1日の基準稼働時間（時間/日）',
    billableRateLabel: '請求可能稼働率（実請求時間の割合 %）',
    billableRateHint: threshold =>
      `残りは営業・見積・学習などの非請求時間です。${threshold}%未満の場合は単価引上げや長期契約を優先しましょう。`,
    monthlySocialLabel: '社会保険・年金等の自己負担月額',
    taxRateLabel: '所得税・プラットフォーム手数料・インボイス等総合率（%）',
    annualOverheadLabel: '機材・ソフト・オフィス年間経費',
    offSeasonBufferLabel: '閑散期変動バッファ率（%）',

    quoteCheckCardTitle: '見積単位と提示単価チェック',
    pricingBasisLabel: '見積単位',
    basisLabels: {
      hourly: '時給単価',
      daily: '日額単価',
      project: '案件一括',
    },
    projectHoursLabel: '想定案件の請求対象時間（時間）',
    proposedQuoteLabels: {
      hourly: '提示予定・クライアント提示の時給（任意）',
      daily: '提示予定・クライアント提示の日額（任意）',
      project: '提示予定・クライアント提示の案件総額（任意）',
    },
    proposedQuotePlaceholder: '空欄で基準のみ表示／入力で損益分岐割れを判定',

    employedCardTitle: '正社員給与との比較基準（会社負担社保込み）',
    employedSalaryLabel: '比較対象の正社員 額面月給',
    employedMonthsLabel: '年間支給月数（賞与含む）',
    employerBenefitRateLabel: '会社負担の社会保険・福利厚生率（%）',
    employeeSocialRateLabel: '個人負担の社会保険料率（%）',
    employedHint: '会社員は額面給与に加えて約28%〜35%の会社負担社保や有給等の価値が含まれます。',

    validationTitle: '入力内容を確認してください',
    errors: {
      empty_target_income: '目標手取り年収を入力してください。',
      invalid_target_income: '目標手取り年収は有効な数値で入力してください。',
      target_income_out_of_range: '目標手取り年収は0より大きく範囲内の値にしてください。',
      empty_work_days: '年間稼働予定日数を入力してください。',
      invalid_work_days: '年間稼働日数は有効な数値で入力してください。',
      work_days_out_of_range: `年間稼働日数は 0 超 ${MAX_WORK_DAYS} 日以下にしてください。`,
      empty_hours_per_day: '1日の基準稼働時間を入力してください。',
      invalid_hours_per_day: '1日の稼働時間は有効な数値で入力してください。',
      hours_per_day_out_of_range: `1日の稼働時間は 0 超 ${MAX_HOURS_PER_DAY} 時間以下にしてください。`,
      empty_billable_rate: '請求可能稼働率を入力してください。',
      invalid_billable_rate: '請求可能稼働率は有効な数値で入力してください。',
      billable_rate_out_of_range: `請求可能稼働率は ${MIN_BILLABLE_RATE}%〜${MAX_BILLABLE_RATE}% の範囲で入力してください。`,
      invalid_monthly_social: '月額社会保険料は有効な数値で入力してください。',
      monthly_social_out_of_range: '月額社会保険料が範囲外です。',
      invalid_tax_rate: '税・手数料率は有効な数値で入力してください。',
      tax_rate_out_of_range: `税・手数料率は 0%〜${MAX_TAX_RATE}% の範囲で入力してください。`,
      invalid_annual_overhead: '年間経費は有効な数値で入力してください。',
      annual_overhead_out_of_range: '年間経費が範囲外です。',
      empty_project_hours: '想定案件時間を入力してください。',
      invalid_project_hours: '想定案件時間は有効な数値で入力してください。',
      project_hours_out_of_range: `想定案件時間は 0 超 ${MAX_PROJECT_HOURS} 時間以下にしてください。`,
      invalid_proposed_quote: '提示単価は有効な数値で入力してください。',
      proposed_quote_out_of_range: '提示単価が範囲外です。',
      invalid_off_season_buffer: '閑散期バッファ率は有効な数値で入力してください。',
      off_season_buffer_out_of_range: `閑散期バッファ率は 0%〜${MAX_OFF_SEASON_BUFFER}% の範囲で入力してください。`,
      invalid_employed_salary: '正社員月給は有効な数値で入力してください。',
      employed_salary_out_of_range: '正社員月給が範囲外です。',
      empty_employed_months: '年間支給月数を入力してください。',
      invalid_employed_months: '年間支給月数は有効な数値で入力してください。',
      employed_months_out_of_range: `年間支給月数は 1〜${MAX_EMPLOYED_MONTHS} ヶ月の範囲で入力してください。`,
      invalid_employer_benefit_rate: '会社負担率は有効な数値で入力してください。',
      employer_benefit_rate_out_of_range: `会社負担率は 0%〜${MAX_BENEFIT_RATE}% の範囲で入力してください。`,
      invalid_employee_social_rate: '個人負担率は有効な数値で入力してください。',
      employee_social_rate_out_of_range: '個人負担率が範囲外です。',
    },

    conclusionTitle: '総合診断と見積もりアドバイス',
    conclusionLineRates: (hourly, daily, optimalHourly) =>
      `損益分岐ライン：時給 ¥${hourly} / 日額 ¥${daily}。閑散期バッファと交渉余地を含めた最適推奨単価は ¥${optimalHourly}/時間 です。`,
    conclusionLowBillable: rate =>
      `請求可能稼働率が ${rate}%（60%未満）です。非請求時間の負担が大きいため、単価引上げか長期リテイナー契約を優先してください。`,
    conclusionBelowBreakeven: (gap, pct) =>
      `損益分岐割れ警告：提示額は損益分岐時給より ¥${gap}（${pct}%）低く、受注すると実質赤字・時間単価低下になります。見送り推奨！`,
    conclusionBelowBuffer:
      '損益分岐は上回っていますが閑散期バッファが不足しています。修正対応や空き期間に備えて上乗せを推奨します。',
    conclusionTaxReminder:
      '重要：税金・手数料・自己負担の社会保険・機材費を必ず単価に織り込んでください。',
    conclusionRefOnly: '※計算結果およびアドバイスはすべて目安・参考値です。',

    kpiBreakevenHourly: '損益分岐 時給',
    kpiBreakevenDaily: '損益分岐 日額',
    kpiOptimalHourly: '最適推奨 時給',
    kpiOptimalDaily: '最適推奨 日額',
    kpiProjectRange: '案件見積レンジ',
    kpiProjectFloor: '損益分岐下限',
    kpiProjectOptimal: '最適推奨額',
    kpiProjectPremium: '特急・高難度',
    kpiProjectHoursSub: (h, d) => `請求時間 ${h}h（約 ${d}日分）換算`,

    quoteHealthTitle: '提示単価の健全性チェック',
    quoteHealthBelowBreakeven: '危険：損益分岐未満 — 受注見送り推奨',
    quoteHealthBelowBuffer: '薄利：損益分岐超・バッファ未達',
    quoteHealthHealthy: '健全：コストと閑散期バッファを確保',
    quoteHealthEqHourly: '時給換算',
    quoteHealthEqDaily: '日額換算',
    quoteHealthEqProject: '案件総額換算',
    quoteHealthProjNet: 'この単価での年間手取り見込',
    quoteHealthGap: '損益分岐時給との差額',

    revenueBreakdownTitle: '必要年間売上の逆算内訳',
    revRequiredGross: '必要年間売上（税込・控除前）',
    revTargetNet: '目標手取り年収',
    revAnnualSocial: '年間自己負担社保',
    revAnnualOverhead: '年間固定経費',
    revEstimatedTax: '想定税金・手数料',
    revBillableHours: (billable, total, billDays) =>
      `年間請求可能時間：${billable} 時間（総稼働 ${total} 時間 / 有効請求日数 ${billDays} 日）`,

    sensitivityTitle: '稼働率（請求可能率）別の単価感度テーブル',
    sensitivitySub: '稼働率が下がるほど必要時給は急上昇します。60%未満では値上げや継続契約が不可欠です。',
    sensitivityColRate: '請求稼働率',
    sensitivityColHours: '年間請求時間',
    sensitivityColBreakevenHr: '損益分岐時給',
    sensitivityColBreakevenDay: '損益分岐日額',
    sensitivityColProject: '案件下限額',
    sensitivityColOptimalHr: '最適推奨時給',
    sensitivityColDiff: '現在比変動',
    sensitivityCurrentBadge: '現在',

    compareTitle: 'フリーランス単価 vs 正社員年収比較（会社負担社保込み）',
    compareFreelanceCol: 'フリーランス',
    compareEmployedCol: '正社員ベンチマーク',
    compareRefProposed: '現在の提示単価で試算',
    compareRefOptimal: '最適推奨単価で試算',
    compareAnnualGross: '年間売上 / 額面年収',
    compareEmployerBenefits: '会社負担社保・福利厚生換算',
    compareTotalPackage: '総報酬価値（会社負担込み）',
    compareEmployeeSocialTax: '個人社保 + 概算所得税',
    compareNetCash: '正社員 手取り現金',
    compareFreelanceTaxOverhead: '税金 + 社保 + 経費',
    compareFreelanceNet: 'フリーランス 純手取り',
    compareDiffNet: '手取り現金差額',
    compareDiffPackage: '会社負担込み総価値との差額',
    compareEqSalary: months => `同等価値の正社員月給換算（年${months}ヶ月支給）`,
    compareVerdictHigher: '会社負担社保を含めてもフリーランス手取りが上回っています。',
    compareVerdictLower: '会社負担社保を加味すると正社員水準を下回っています。単価見直しを検討してください。',

    offSeasonTitle: '閑散期リスク・バッファ計画',
    offSeasonBufferedFloor: '閑散期バッファ込み下限（時給 / 日額）',
    offSeasonMonthlyBurn: '月間生活費・固定費目安',
    offSeasonReserve3: '推奨 3ヶ月分防衛資金',
    offSeasonReserve6: '堅実 6ヶ月分予備資金',
    offSeasonMonthlySetAside: '毎月の推奨積立額',
    offSeasonCoveredMonths: months => `バッファ上乗せにより年間約 ${months} ヶ月分の無収入期間を吸収可能`,
    offSeasonTips: [
      '既存クライアントに月額顧問（リテイナー）契約を提案し、売上の波を平準化しましょう。',
      '入金のたびに一定割合を「閑散期プール口座」へ自動振替し、繁忙期収入を全額使わない仕組みを作りましょう。',
      '閑散期は安値受注で単価を崩さず、ポートフォリオ更新や標準化テンプレート整備に充てましょう。',
    ],

    disclaimerTitle: '計算ロジックと免責事項',
    disclaimerBullets: [
      '必要年間売上 =（目標手取り年収 + 年間自己負担社保 + 年間固定経費）÷（1 - 税・手数料率）。',
      '損益分岐日額は非請求時間（営業・事務）を請求可能日数へ配賦して算出しています。',
      '正社員比較の税金・社会保険は簡易累進税率モデルによる目安です。',
      '本ツールの試算結果は参考用であり、税務・法務アドバイスではありません。',
    ],

    copySummary: {
      header: 'フリーランス単価試算レポート',
      inputs: (net, days, hrs, billable) =>
        `目標手取り：¥${net}/年 | 年${days}日 × ${hrs}h | 請求稼働率 ${billable}%`,
      rates: (hr, day, optHr, optDay) =>
        `損益分岐：¥${hr}/h（¥${day}/日） | 最適推奨：¥${optHr}/h（¥${optDay}/日）`,
      project: (hrs, floor, opt, prem) =>
        `案件目安（${hrs}h）：下限 ¥${floor} | 推奨 ¥${opt} | 特急 ¥${prem}`,
      compare: (flNet, empPkg, eqSal) =>
        `フリーランス手取り ¥${flNet} vs 正社員総価値 ¥${empPkg}（正社員月給換算 ¥${eqSal}）`,
      note: '※結果は参考値です。実際の業界相場や税負担に合わせて調整してください。',
    },
  },
}

const inputClass =
  'w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500'

const cardClass =
  'rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-4 sm:p-5'

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

export default function FreelanceRateCalculator() {
  const { language } = useI18n()
  const copy = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [input, setInput] = useState<FreelanceRateInput>(DEFAULT_INPUT)

  const outcome = useMemo(() => calculateFreelanceRates(input), [input])

  const updateField = <K extends keyof FreelanceRateInput>(key: K, value: FreelanceRateInput[K]) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return [
      copy.copySummary.header,
      copy.copySummary.inputs(
        formatMoney(d.targetNetAnnualIncome),
        String(d.workDaysPerYear),
        String(d.hoursPerDay),
        String(d.billableRatePercent)
      ),
      copy.copySummary.rates(
        formatMoney(d.breakevenHourlyRate),
        formatMoney(d.breakevenDailyRate),
        formatMoney(d.optimalHourlyRate),
        formatMoney(d.optimalDailyRate)
      ),
      copy.copySummary.project(
        String(d.projectRange.estimatedHours),
        formatMoney(d.projectRange.floorTotal),
        formatMoney(d.projectRange.optimalTotal),
        formatMoney(d.projectRange.premiumTotal)
      ),
      copy.copySummary.compare(
        formatMoney(d.employmentComparison.freelanceAnnualNet),
        formatMoney(d.employmentComparison.employedTotalNetWithHousingOrBenefits),
        formatMoney(d.employmentComparison.equivalentEmployedMonthlySalary)
      ),
      copy.copySummary.note,
    ].join('\n')
  }, [outcome, copy])

  const maxSensitivityHourly = useMemo(() => {
    if (!outcome.ok) return 1
    return Math.max(...outcome.data.sensitivityTable.map(r => r.breakevenHourlyRate), 1)
  }, [outcome])

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Presets & Actions */}
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{copy.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setInput(DEFAULT_INPUT)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.resetBtn}
              </button>
              <button
                type="button"
                onClick={() => setInput(EMPTY_INPUT)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 text-gray-600 dark:text-gray-400 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {copy.clearBtn}
              </button>
              {outcome.ok && <CopyButton text={reportText} label={copy.copyResult} />}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput(preset.input)}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 text-gray-700 dark:text-gray-300 transition-colors"
              >
                {preset.label[language] ?? preset.label['zh-CN']}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Income, Schedule & Costs */}
          <div className={cardClass}>
            <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">
              <Calculator className="w-5 h-5 text-brand-500" />
              <span>{copy.incomeCostCardTitle}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.targetIncomeLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  max={MAX_TARGET_INCOME}
                  value={input.targetNetAnnualIncome}
                  onChange={e => updateField('targetNetAnnualIncome', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.workDaysLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  max={MAX_WORK_DAYS}
                  value={input.workDaysPerYear}
                  onChange={e => updateField('workDaysPerYear', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.hoursPerDayLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max={MAX_HOURS_PER_DAY}
                  value={input.hoursPerDay}
                  onChange={e => updateField('hoursPerDay', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {copy.billableRateLabel}
                  </label>
                  <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {input.billableRatePercent || 0}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={MIN_BILLABLE_RATE}
                    max={MAX_BILLABLE_RATE}
                    step="1"
                    value={Number(input.billableRatePercent) || MIN_BILLABLE_RATE}
                    onChange={e => updateField('billableRatePercent', e.target.value)}
                    className="flex-1 accent-brand-500"
                  />
                  <input
                    type="number"
                    min={MIN_BILLABLE_RATE}
                    max={MAX_BILLABLE_RATE}
                    value={input.billableRatePercent}
                    onChange={e => updateField('billableRatePercent', e.target.value)}
                    className="w-20 px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {copy.billableRateHint(LOW_BILLABLE_RATE_THRESHOLD)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.monthlySocialLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max={MAX_MONTHLY_SOCIAL}
                  value={input.monthlySocialSecurity}
                  onChange={e => updateField('monthlySocialSecurity', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.taxRateLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={MAX_TAX_RATE}
                  value={input.taxAndFeeRatePercent}
                  onChange={e => updateField('taxAndFeeRatePercent', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.annualOverheadLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max={MAX_ANNUAL_OVERHEAD}
                  value={input.annualOverheadCost}
                  onChange={e => updateField('annualOverheadCost', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.offSeasonBufferLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max={MAX_OFF_SEASON_BUFFER}
                  value={input.offSeasonBufferPercent}
                  onChange={e => updateField('offSeasonBufferPercent', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Pricing Basis, Quote Check & Employment Benchmark */}
          <div className="flex flex-col gap-6">
            <div className={cardClass}>
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">
                <Briefcase className="w-5 h-5 text-brand-500" />
                <span>{copy.quoteCheckCardTitle}</span>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {copy.pricingBasisLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['hourly', 'daily', 'project'] as PricingBasis[]).map(basis => (
                      <button
                        key={basis}
                        type="button"
                        onClick={() => updateField('pricingBasis', basis)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                          input.pricingBasis === basis
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {copy.basisLabels[basis]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {copy.projectHoursLabel}
                    </label>
                    <input
                      type="number"
                      min="0.5"
                      max={MAX_PROJECT_HOURS}
                      value={input.projectEstimatedHours}
                      onChange={e => updateField('projectEstimatedHours', e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                      {copy.proposedQuoteLabels[input.pricingBasis]}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={MAX_PROPOSED_QUOTE}
                      placeholder={copy.proposedQuotePlaceholder}
                      value={input.proposedQuote}
                      onChange={e => updateField('proposedQuote', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: Employment Comparison Benchmark */}
            <div className={cardClass}>
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">
                <Building2 className="w-5 h-5 text-brand-500" />
                <span>{copy.employedCardTitle}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {copy.employedSalaryLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={MAX_TARGET_INCOME}
                    value={input.employedMonthlySalary}
                    onChange={e => updateField('employedMonthlySalary', e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {copy.employedMonthsLabel}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={MAX_EMPLOYED_MONTHS}
                    value={input.employedMonthsPerYear}
                    onChange={e => updateField('employedMonthsPerYear', e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {copy.employerBenefitRateLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={MAX_BENEFIT_RATE}
                    value={input.employerBenefitRatePercent}
                    onChange={e => updateField('employerBenefitRatePercent', e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {copy.employeeSocialRateLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={MAX_TAX_RATE}
                    value={input.employeeSocialRatePercent}
                    onChange={e => updateField('employeeSocialRatePercent', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-gray-500 dark:text-gray-400">{copy.employedHint}</p>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/30 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{copy.validationTitle}</span>
            </div>
            <ul className="list-disc pl-5 text-sm text-red-600 dark:text-red-300 space-y-1">
              {outcome.errors.map((err, idx) => (
                <li key={`${err.code}-${idx}`}>{copy.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Output Results */}
        {outcome.ok && (
          <>
            {/* Conclusion & Decision Advice Banner */}
            <div className="rounded-xl border border-brand-200 dark:border-brand-800/60 bg-brand-50/70 dark:bg-brand-950/30 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-base font-semibold text-brand-800 dark:text-brand-200 mb-3">
                <Scale className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <span>{copy.conclusionTitle}</span>
              </div>
              <div className="flex flex-col gap-2 text-sm text-gray-800 dark:text-gray-200">
                <p className="font-semibold">
                  {copy.conclusionLineRates(
                    formatMoney(outcome.data.breakevenHourlyRate),
                    formatMoney(outcome.data.breakevenDailyRate),
                    formatMoney(outcome.data.optimalHourlyRate)
                  )}
                </p>

                {outcome.data.adviceFlags.includes('below_breakeven_quote') && (
                  <p className="flex items-start gap-2 text-red-700 dark:text-red-300 font-medium">
                    <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      {copy.conclusionBelowBreakeven(
                        formatMoney(Math.abs(outcome.data.proposedAnalysis.gapVsBreakevenHourly)),
                        String(Math.abs(outcome.data.proposedAnalysis.gapVsBreakevenPercent))
                      )}
                    </span>
                  </p>
                )}

                {outcome.data.adviceFlags.includes('below_buffer_quote') && (
                  <p className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{copy.conclusionBelowBuffer}</span>
                  </p>
                )}

                {outcome.data.adviceFlags.includes('low_billable_rate') && (
                  <p className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{copy.conclusionLowBillable(String(outcome.data.billableRatePercent))}</span>
                  </p>
                )}

                <p className="flex items-start gap-2 text-indigo-700 dark:text-indigo-300">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{copy.conclusionTaxReminder}</span>
                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400 pt-1">{copy.conclusionRefOnly}</p>
              </div>
            </div>

            {/* Core Rate KPIs + Project Quote Range */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiBreakevenHourly}</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                  {copy.currencySymbol}
                  {formatMoney(outcome.data.breakevenHourlyRate)}
                  <span className="text-xs font-normal text-gray-500"> / {copy.hourUnit}</span>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiBreakevenDaily}</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                  {copy.currencySymbol}
                  {formatMoney(outcome.data.breakevenDailyRate)}
                  <span className="text-xs font-normal text-gray-500"> / {copy.dayUnit}</span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {copy.kpiOptimalHourly}
                </div>
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                  {copy.currencySymbol}
                  {formatMoney(outcome.data.optimalHourlyRate)}
                  <span className="text-xs font-normal"> / {copy.hourUnit}</span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {copy.kpiOptimalDaily}
                </div>
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                  {copy.currencySymbol}
                  {formatMoney(outcome.data.optimalDailyRate)}
                  <span className="text-xs font-normal"> / {copy.dayUnit}</span>
                </div>
              </div>
            </div>

            {/* Project Range & Proposed Quote Check */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={cardClass}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                    <Clock className="w-5 h-5 text-brand-500" />
                    <span>{copy.kpiProjectRange}</span>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.kpiProjectHoursSub(
                      String(outcome.data.projectRange.estimatedHours),
                      String(outcome.data.projectRange.estimatedDays)
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.kpiProjectFloor}</div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1">
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.projectRange.floorTotal)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                      {copy.kpiProjectOptimal}
                    </div>
                    <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.projectRange.optimalTotal)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60">
                    <div className="text-[11px] text-indigo-700 dark:text-indigo-300">
                      {copy.kpiProjectPremium}
                    </div>
                    <div className="text-lg font-bold text-indigo-700 dark:text-indigo-300 mt-1">
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.projectRange.premiumTotal)}
                    </div>
                  </div>
                </div>

                {/* Annual Revenue Reverse-Calculation Breakdown */}
                <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    {copy.revenueBreakdownTitle}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                    {copy.revBillableHours(
                      String(outcome.data.annualBillableHours),
                      String(outcome.data.totalAnnualWorkHours),
                      String(outcome.data.billableDaysPerYear)
                    )}
                  </p>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between font-semibold text-gray-900 dark:text-gray-100 pb-1.5 border-b border-gray-100 dark:border-gray-800">
                      <span>{copy.revRequiredGross}</span>
                      <span>
                        {copy.currencySymbol}
                        {formatMoney(outcome.data.requiredAnnualGrossRevenue)}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>{copy.revTargetNet}</span>
                      <span>
                        {copy.currencySymbol}
                        {formatMoney(outcome.data.targetNetAnnualIncome)}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>{copy.revAnnualSocial}</span>
                      <span>
                        {copy.currencySymbol}
                        {formatMoney(outcome.data.annualSocialSecurity)}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>{copy.revAnnualOverhead}</span>
                      <span>
                        {copy.currencySymbol}
                        {formatMoney(outcome.data.annualOverheadCost)}
                      </span>
                    </div>
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>
                        {copy.revEstimatedTax} ({outcome.data.taxAndFeeRatePercent}%)
                      </span>
                      <span>
                        {copy.currencySymbol}
                        {formatMoney(outcome.data.estimatedAnnualTaxAndFees)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Proposed Quote Health Check */}
              <div className={cardClass}>
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  <ShieldAlert className="w-5 h-5 text-brand-500" />
                  <span>{copy.quoteHealthTitle}</span>
                </div>

                {outcome.data.proposedAnalysis.hasQuote ? (
                  <div className="flex flex-col gap-4">
                    <div
                      className={`p-3.5 rounded-lg border text-sm font-semibold flex items-center gap-2 ${
                        outcome.data.proposedAnalysis.status === 'below_breakeven'
                          ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                          : outcome.data.proposedAnalysis.status === 'below_buffer'
                          ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                          : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {outcome.data.proposedAnalysis.status === 'healthy' ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      )}
                      <span>
                        {outcome.data.proposedAnalysis.status === 'below_breakeven'
                          ? copy.quoteHealthBelowBreakeven
                          : outcome.data.proposedAnalysis.status === 'below_buffer'
                          ? copy.quoteHealthBelowBuffer
                          : copy.quoteHealthHealthy}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60">
                        <div className="text-gray-500 dark:text-gray-400">{copy.quoteHealthEqHourly}</div>
                        <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-1">
                          {copy.currencySymbol}
                          {formatMoney(outcome.data.proposedAnalysis.equivalentHourlyRate)}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60">
                        <div className="text-gray-500 dark:text-gray-400">{copy.quoteHealthEqDaily}</div>
                        <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-1">
                          {copy.currencySymbol}
                          {formatMoney(outcome.data.proposedAnalysis.equivalentDailyRate)}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60">
                        <div className="text-gray-500 dark:text-gray-400">{copy.quoteHealthEqProject}</div>
                        <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-1">
                          {copy.currencySymbol}
                          {formatMoney(outcome.data.proposedAnalysis.equivalentProjectTotal)}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60">
                        <div className="text-gray-500 dark:text-gray-400">{copy.quoteHealthGap}</div>
                        <div
                          className={`text-base font-bold mt-1 ${
                            outcome.data.proposedAnalysis.gapVsBreakevenHourly >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {outcome.data.proposedAnalysis.gapVsBreakevenHourly >= 0 ? '+' : '-'}
                          {copy.currencySymbol}
                          {formatMoney(Math.abs(outcome.data.proposedAnalysis.gapVsBreakevenHourly))} (
                          {outcome.data.proposedAnalysis.gapVsBreakevenPercent >= 0 ? '+' : ''}
                          {outcome.data.proposedAnalysis.gapVsBreakevenPercent}%)
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-400">{copy.quoteHealthProjNet}</span>
                      <span
                        className={`text-base font-bold ${
                          outcome.data.proposedAnalysis.projectedAnnualNet >=
                          outcome.data.targetNetAnnualIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {copy.currencySymbol}
                        {formatMoney(outcome.data.proposedAnalysis.projectedAnnualNet)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-gray-400 py-8 text-center">
                    {copy.proposedQuotePlaceholder}
                  </p>
                )}
              </div>
            </div>

            {/* Sensitivity Table across Billable Rates */}
            <div className={cardClass}>
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
                <BarChart3 className="w-5 h-5 text-brand-500" />
                <span>{copy.sensitivityTitle}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">{copy.sensitivitySub}</p>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3">{copy.sensitivityColRate}</th>
                      <th className="py-2 px-3">{copy.sensitivityColHours}</th>
                      <th className="py-2 px-3">{copy.sensitivityColBreakevenHr}</th>
                      <th className="py-2 px-3">{copy.sensitivityColBreakevenDay}</th>
                      <th className="py-2 px-3">{copy.sensitivityColProject}</th>
                      <th className="py-2 px-3">{copy.sensitivityColOptimalHr}</th>
                      <th className="py-2 pl-3">{copy.sensitivityColDiff}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outcome.data.sensitivityTable.map(row => {
                      const barPct = Math.min(100, Math.round((row.breakevenHourlyRate / maxSensitivityHourly) * 100))
                      return (
                        <tr
                          key={row.billableRatePercent}
                          className={`border-b border-gray-100 dark:border-gray-800/60 ${
                            row.isCurrent ? 'bg-brand-50/70 dark:bg-brand-950/30 font-semibold' : ''
                          }`}
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <span>{row.billableRatePercent}%</span>
                            {row.isCurrent && (
                              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300">
                                {copy.sensitivityCurrentBadge}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">{row.annualBillableHours} h</td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <span className="w-20">
                                {copy.currencySymbol}
                                {formatMoney(row.breakevenHourlyRate)}
                              </span>
                              <div className="hidden sm:block w-24 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    row.billableRatePercent < LOW_BILLABLE_RATE_THRESHOLD
                                      ? 'bg-amber-500'
                                      : 'bg-brand-500'
                                  }`}
                                  style={{ width: `${barPct}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            {copy.currencySymbol}
                            {formatMoney(row.breakevenDailyRate)}
                          </td>
                          <td className="py-2.5 px-3">
                            {copy.currencySymbol}
                            {formatMoney(row.breakevenProjectQuote)}
                          </td>
                          <td className="py-2.5 px-3 text-emerald-700 dark:text-emerald-400">
                            {copy.currencySymbol}
                            {formatMoney(row.optimalHourlyRate)}
                          </td>
                          <td
                            className={`py-2.5 pl-3 ${
                              row.changeVsCurrentPercent > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : row.changeVsCurrentPercent < 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-gray-500'
                            }`}
                          >
                            {row.changeVsCurrentPercent > 0 ? '+' : ''}
                            {row.changeVsCurrentPercent}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Freelance vs Full-Time Employment Comparison */}
            <div className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                  <TrendingUp className="w-5 h-5 text-brand-500" />
                  <span>{copy.compareTitle}</span>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  {outcome.data.employmentComparison.freelanceReferenceLabel === 'proposed'
                    ? copy.compareRefProposed
                    : copy.compareRefOptimal}{' '}
                  ({copy.currencySymbol}
                  {formatMoney(outcome.data.employmentComparison.freelanceHourlyUsed)}/{copy.hourUnit})
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="p-4 rounded-xl border border-brand-200 dark:border-brand-800/60 bg-brand-50/30 dark:bg-brand-950/20 space-y-2 text-xs">
                  <div className="font-semibold text-sm text-brand-700 dark:text-brand-300">
                    {copy.compareFreelanceCol}
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>{copy.compareAnnualGross}</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.employmentComparison.freelanceAnnualGross)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>{copy.compareFreelanceTaxOverhead}</span>
                    <span>
                      -{copy.currencySymbol}
                      {formatMoney(
                        round2Diff(
                          outcome.data.employmentComparison.freelanceAnnualGross,
                          outcome.data.employmentComparison.freelanceAnnualNet
                        )
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-brand-200/70 dark:border-brand-800/50 font-semibold text-sm text-gray-900 dark:text-gray-100">
                    <span>{copy.compareFreelanceNet}</span>
                    <span>
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.employmentComparison.freelanceAnnualNet)}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-2 text-xs">
                  <div className="font-semibold text-sm text-gray-800 dark:text-gray-200">
                    {copy.compareEmployedCol}
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>{copy.compareAnnualGross}</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.employmentComparison.employedAnnualGross)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>
                      {copy.compareEmployerBenefits} ({outcome.data.employmentComparison.employerBenefitRatePercent}%)
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      +{copy.currencySymbol}
                      {formatMoney(outcome.data.employmentComparison.employerBenefitsAnnual)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>{copy.compareEmployeeSocialTax}</span>
                    <span>
                      -{copy.currencySymbol}
                      {formatMoney(
                        outcome.data.employmentComparison.employeeSocialAnnual +
                          outcome.data.employmentComparison.employedEstimatedTax
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-400">
                    <span>{copy.compareNetCash}</span>
                    <span>
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.employmentComparison.employedEstimatedNetCash)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-gray-700 font-semibold text-sm text-gray-900 dark:text-gray-100">
                    <span>{copy.compareTotalPackage}</span>
                    <span>
                      {copy.currencySymbol}
                      {formatMoney(outcome.data.employmentComparison.employedTotalNetWithHousingOrBenefits)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">{copy.compareDiffNet}</div>
                  <div
                    className={`text-base font-bold mt-1 ${
                      outcome.data.employmentComparison.freelanceNetVsEmployedNetCash >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {outcome.data.employmentComparison.freelanceNetVsEmployedNetCash >= 0 ? '+' : '-'}
                    {copy.currencySymbol}
                    {formatMoney(Math.abs(outcome.data.employmentComparison.freelanceNetVsEmployedNetCash))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">{copy.compareDiffPackage}</div>
                  <div
                    className={`text-base font-bold mt-1 ${
                      outcome.data.employmentComparison.freelanceNetVsEmployedTotalPackage >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {outcome.data.employmentComparison.freelanceNetVsEmployedTotalPackage >= 0 ? '+' : '-'}
                    {copy.currencySymbol}
                    {formatMoney(
                      Math.abs(outcome.data.employmentComparison.freelanceNetVsEmployedTotalPackage)
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">
                    {copy.compareEqSalary(String(outcome.data.employmentComparison.employedMonthsPerYear))}
                  </div>
                  <div className="text-base font-bold text-brand-600 dark:text-brand-400 mt-1">
                    {copy.currencySymbol}
                    {formatMoney(outcome.data.employmentComparison.equivalentEmployedMonthlySalary)} / {copy.monthUnit}
                  </div>
                </div>
              </div>

              {outcome.data.employmentComparison.employedAnnualGross > 0 && (
                <div className="mt-3 text-xs font-medium">
                  {outcome.data.employmentComparison.freelanceBeatsEmployedPackage ? (
                    <span className="text-emerald-600 dark:text-emerald-400">{copy.compareVerdictHigher}</span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">{copy.compareVerdictLower}</span>
                  )}
                </div>
              )}
            </div>

            {/* Off-Season Income Fluctuation Buffer */}
            <div className={cardClass}>
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">
                <Umbrella className="w-5 h-5 text-brand-500" />
                <span>{copy.offSeasonTitle}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4 text-xs">
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">{copy.offSeasonBufferedFloor}</div>
                  <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-1">
                    {copy.currencySymbol}
                    {formatMoney(outcome.data.offSeasonPlan.bufferedHourlyRate)} /{' '}
                    {copy.currencySymbol}
                    {formatMoney(outcome.data.offSeasonPlan.bufferedDailyRate)}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">{copy.offSeasonMonthlySetAside}</div>
                  <div className="text-base font-bold text-brand-600 dark:text-brand-400 mt-1">
                    {copy.currencySymbol}
                    {formatMoney(outcome.data.offSeasonPlan.suggestedMonthlyReserveSetAside)} / {copy.monthUnit}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">{copy.offSeasonReserve3}</div>
                  <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-1">
                    {copy.currencySymbol}
                    {formatMoney(outcome.data.offSeasonPlan.recommendedReserve3Months)}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-gray-500 dark:text-gray-400">{copy.offSeasonReserve6}</div>
                  <div className="text-base font-bold text-gray-900 dark:text-gray-100 mt-1">
                    {copy.currencySymbol}
                    {formatMoney(outcome.data.offSeasonPlan.recommendedReserve6Months)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300 mb-3">
                <Wallet className="w-4 h-4 flex-shrink-0" />
                <span>
                  {copy.offSeasonCoveredMonths(
                    String(outcome.data.offSeasonPlan.maxDryMonthsCoveredByBuffer)
                  )}
                </span>
              </div>

              <ul className="list-disc pl-5 text-xs text-gray-600 dark:text-gray-400 space-y-1.5">
                {copy.offSeasonTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 p-4 text-xs text-gray-600 dark:text-gray-400">
          <div className="font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-gray-500" />
            <span>{copy.disclaimerTitle}</span>
          </div>
          <ul className="list-disc pl-4 space-y-1">
            {copy.disclaimerBullets.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}

function round2Diff(gross: number, net: number): number {
  return Math.round((gross - net + 1e-9) * 100) / 100
}
