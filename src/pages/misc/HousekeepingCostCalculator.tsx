import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CITY_HOUSEKEEPING_PRESETS,
  calculateHousekeepingCosts,
  createDefaultHousekeepingInput,
  suggestHoursForArea,
  type CityPresetId,
  type HousekeepingErrorCode,
  type HousekeepingInput,
  type HousekeepingOptionId,
  type HousekeepingResult,
} from '../../lib/housekeepingCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle2,
  Clock,
  Coins,
  Home,
  Info,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: HousekeepingInput
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'small_hourly_cheapest',
    input: {
      ...createDefaultHousekeepingInput('tier2'),
      houseAreaSqm: '60',
      weeklyCleanings: '1',
      hoursPerCleaning: '2',
      hourlyWorkerRate: '50',
      monthlyCleaningFee: '1000',
      selfCleanWeeklyHours: '3',
      personalHourlyWage: '80',
    },
  },
  {
    id: 'high_freq_monthly_overtakes',
    input: {
      ...createDefaultHousekeepingInput('tier1'),
      houseAreaSqm: '135',
      weeklyCleanings: '3',
      hoursPerCleaning: '3.5',
      hourlyWorkerRate: '65',
      monthlyCleaningFee: '1380',
      selfCleanWeeklyHours: '8',
      personalHourlyWage: '100',
    },
  },
  {
    id: 'nanny_highest_time_value',
    input: {
      ...createDefaultHousekeepingInput('tier1'),
      houseAreaSqm: '140',
      weeklyCleanings: '3',
      hoursPerCleaning: '3.5',
      liveInNannyMonthlySalary: '7500',
      liveInNannyBoardLodgingMonthly: '1500',
      selfCleanWeeklyHours: '6',
      personalHourlyWage: '180',
      nannyExtraWeeklyHours: '14',
    },
  },
  {
    id: 'crossover_point_check',
    input: {
      ...createDefaultHousekeepingInput('tier2'),
      houseAreaSqm: '110',
      weeklyCleanings: '1.5',
      hoursPerCleaning: '3',
      hourlyWorkerRate: '55',
      monthlyCleaningFee: '1100',
      selfCleanWeeklyHours: '4.5',
      personalHourlyWage: '90',
    },
  },
  {
    id: 'diy_more_worthwhile',
    input: {
      ...createDefaultHousekeepingInput('tier2'),
      houseAreaSqm: '85',
      weeklyCleanings: '1',
      hoursPerCleaning: '3',
      hourlyWorkerRate: '60',
      monthlyCleaningFee: '1100',
      selfCleanWeeklyHours: '3',
      personalHourlyWage: '25',
      nannyExtraWeeklyHours: '8',
    },
  },
  {
    id: 'newborn_matron_plan',
    input: {
      ...createDefaultHousekeepingInput('tier1'),
      houseAreaSqm: '115',
      weeklyCleanings: '2',
      hoursPerCleaning: '3',
      maternityMatronMonthlySalary: '18800',
      maternityMatronMonths: '2',
      matronIncludesHolidayFee: true,
      selfCleanWeeklyHours: '5',
      personalHourlyWage: '120',
    },
  },
]

const EMPTY_INPUT: HousekeepingInput = {
  cityPreset: 'tier2',
  houseAreaSqm: '',
  weeklyCleanings: '',
  hoursPerCleaning: '',
  hourlyWorkerRate: '',
  monthlyCleaningFee: '',
  liveInNannyMonthlySalary: '',
  liveInNannyBoardLodgingMonthly: '',
  maternityMatronMonthlySalary: '',
  maternityMatronMonths: '',
  selfCleanWeeklyHours: '',
  personalHourlyWage: '',
  agencyFee: '',
  holidayOvertimeFee: '',
  nannyExtraWeeklyHours: '',
  monthlyIncludesAgencyFee: false,
  matronIncludesHolidayFee: false,
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

function formatSignedMoney(value: number): string {
  const prefix = value > 0 ? '+' : value < 0 ? '-' : ''
  return `${prefix}¥${formatMoney(Math.abs(value))}`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  sectionDemandTitle: string
  cityTierLabel: string
  cityNames: Record<CityPresetId, string>
  cityDesc: Record<CityPresetId, string>
  houseAreaLabel: string
  weeklyCleaningsLabel: string
  hoursPerCleaningLabel: string
  suggestHoursBtn: string
  suggestHoursHint: (h: string) => string
  sectionRatesTitle: string
  hourlyRateLabel: string
  monthlyFeeLabel: string
  monthlyAgencyToggle: string
  nannySalaryLabel: string
  nannyBoardLabel: string
  matronSalaryLabel: string
  matronMonthsLabel: string
  matronHolidayToggle: string
  agencyFeeLabel: string
  holidayFeeLabel: string
  sectionTimeTitle: string
  selfCleanHoursLabel: string
  personalWageLabel: string
  nannyExtraHoursLabel: string
  nannyExtraHoursHint: string
  optionNames: Record<HousekeepingOptionId, string>
  optionShortNames: Record<HousekeepingOptionId, string>
  optionDesc: Record<HousekeepingOptionId, string>
  kpiCheapestRegular: string
  kpiHighestTimeValue: string
  kpiBestNetBenefit: string
  kpiPaybackVerdict: string
  kpiPaybackYes: string
  kpiPaybackNo: string
  kpiSaveVsOther: (name: string, amt: string) => string
  kpiHoursPerYearSub: (hrs: string) => string
  kpiBreakevenWageSub: (wage: string) => string
  conclusionTitle: string
  getConclusion: (res: HousekeepingResult) => {
    level: 'success' | 'warning'
    headline: string
    bullets: string[]
  }
  comparisonTitle: string
  comparisonSubtitle: string
  colOption: string
  colCycle: string
  colBaseFee: string
  colExtraFee: string
  colAnnualCash: string
  colMonthlyAvg: string
  colSavedHours: string
  colTimeValue: string
  colNetBenefit: string
  colBreakevenWage: string
  badgeCheapestRegular: string
  badgeHighestTime: string
  badgeBestNet: string
  monthsUnit: string
  hoursUnit: string
  timesPerWeekUnit: string
  sqmUnit: string
  diyRowLabel: string
  diyRowNote: string
  crossoverTitle: string
  crossoverFreqLabel: string
  crossoverAreaLabel: string
  crossoverNotReached: string
  areaTableTitle: string
  areaTableDesc: string
  freqTableTitle: string
  freqTableDesc: string
  colArea: string
  colEstHours: string
  colFreq: string
  colHourlyCost: string
  colMonthlyCost: string
  colNannyCost: string
  colBestPick: string
  colOvertakeTag: string
  tagMonthlyWins: string
  tagHourlyWins: string
  paybackCardTitle: string
  paybackDiyCostLabel: string
  paybackBestOptionLabel: string
  paybackNetDiffLabel: string
  paybackMinWageLabel: string
  paybackCurrentWageLabel: string
  disclaimer: string
  errorTitle: string
  errorMap: Record<HousekeepingErrorCode, string>
  buildReport: (res: HousekeepingResult) => string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '快捷情景预设',
    presetLabels: {
      small_hourly_cheapest: { title: '小户型钟点工最省', subtitle: '60㎡ · 每周 1 次 × 2h · 钟点工最划算' },
      high_freq_monthly_overtakes: { title: '高频大户包月反超', subtitle: '135㎡ · 每周 3 次 · 包月比钟点工省' },
      nanny_highest_time_value: { title: '双职工保姆时间价值最高', subtitle: '时薪 ¥180 · 住家保姆净收益转正' },
      crossover_point_check: { title: '临界点交叉测算', subtitle: '110㎡ · 处于钟点工/包月临界区间' },
      diy_more_worthwhile: { title: '自己打扫更划算', subtitle: '个人时薪 ¥25 · 低于请家政回本线' },
      newborn_matron_plan: { title: '月嫂阶段服务对比', subtitle: '2 个月月嫂照护 vs 常规家政支出' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyReport: '复制测算报告',
    sectionDemandTitle: '1. 城市参考与房屋保洁需求',
    cityTierLabel: '城市消费档位（一键填充参考价）',
    cityNames: {
      tier1: '一线城市',
      tier2: '新一线 / 二线城市',
      tier3: '三四线城市',
    },
    cityDesc: {
      tier1: '北上广深等高人工与食宿成本地区',
      tier2: '省会与主流二线城市标准市场价',
      tier3: '三四线及县域城市亲民价位',
    },
    houseAreaLabel: '房屋建筑面积（㎡）',
    weeklyCleaningsLabel: '每周保洁次数（次/周）',
    hoursPerCleaningLabel: '每次保洁时长（小时）',
    suggestHoursBtn: '按面积估算',
    suggestHoursHint: h => `按当前面积常规建议约 ${h} 小时/次`,
    sectionRatesTitle: '2. 四种家政方式单价与附加费用',
    hourlyRateLabel: '钟点工单价（元/小时）',
    monthlyFeeLabel: '包月保洁月费（元/月）',
    monthlyAgencyToggle: '包月保洁计入中介费',
    nannySalaryLabel: '住家保姆月薪（元/月）',
    nannyBoardLabel: '住家食宿摊销（元/月）',
    matronSalaryLabel: '月嫂月薪（元/月）',
    matronMonthsLabel: '月嫂服务月数（月）',
    matronHolidayToggle: '月嫂服务期跨法定节假日（计入加班费）',
    agencyFeeLabel: '签约中介费（元）',
    holidayFeeLabel: '全年节假日加班费/补贴（元/年）',
    sectionTimeTitle: '3. 自己打扫耗时与个人时间价值',
    selfCleanHoursLabel: '自己打扫每周耗时（小时/周）',
    personalWageLabel: '个人时薪（元/小时）',
    nannyExtraHoursLabel: '住家保姆额外家务省时（小时/周）',
    nannyExtraHoursHint: '除定期保洁外，住家保姆还帮您节省买菜做饭、洗晒收纳等日常耗时（默认 12h/周），用于计算综合时间价值',
    optionNames: {
      hourly: '钟点工',
      monthly: '包月保洁',
      nanny: '住家保姆',
      matron: '月嫂（阶段性）',
    },
    optionShortNames: {
      hourly: '钟点工',
      monthly: '包月保洁',
      nanny: '住家保姆',
      matron: '月嫂',
    },
    optionDesc: {
      hourly: '按次按时计费，灵活无长期绑定',
      monthly: '固定月费定期上门，高频大户型更稳',
      nanny: '全年住家照料保洁+三餐家务，省时最多',
      matron: '产后新生儿及母婴专属照护，按服务月数计总价',
    },
    kpiCheapestRegular: '日常保洁年费最省',
    kpiHighestTimeValue: '时间节省价值最高',
    kpiBestNetBenefit: '时间净收益最优方案',
    kpiPaybackVerdict: '请家政 vs 自己打扫',
    kpiPaybackYes: '请家政已回本划算',
    kpiPaybackNo: '自己打扫更划算',
    kpiSaveVsOther: (name, amt) => `比${name}年省 ¥${amt}`,
    kpiHoursPerYearSub: hrs => `年省个人时间约 ${hrs} 小时`,
    kpiBreakevenWageSub: wage => `最低回本时薪 ¥${wage}/h`,
    conclusionTitle: '结论与决策建议',
    getConclusion: res => {
      const h = res.options.hourly
      const m = res.options.monthly
      const n = res.options.nanny
      const bullets: string[] = []
      const level: 'success' | 'warning' = res.payback.hiringPaysBack ? 'success' : 'warning'

      const headline = res.payback.diyMoreCostEffective
        ? `当前时薪（¥${formatMoney(res.personalHourlyWage)}/h）低于回本线，自己打扫经济上更划算；若必请家政首选${res.cheapestRegularOption === 'hourly' ? '钟点工' : res.cheapestRegularOption === 'monthly' ? '包月保洁' : '住家保姆'}`
        : `请家政已回本！日常最省选${res.cheapestRegularOption === 'hourly' ? '钟点工' : res.cheapestRegularOption === 'monthly' ? '包月保洁' : '住家保姆'}（¥${formatMoney(res.options[res.cheapestRegularOption].annualCashCost)}/年），净收益最高为${res.options[res.bestNetBenefitOption].id === 'nanny' ? '住家保姆' : res.options[res.bestNetBenefitOption].id === 'monthly' ? '包月保洁' : res.options[res.bestNetBenefitOption].id === 'hourly' ? '钟点工' : '月嫂'}`

      if (res.crossover.monthlyOvertakesHourlyNow) {
        bullets.push(
          `面积大或次数多时包月更划算：当前每周 ${res.weeklyCleanings} 次 × ${res.hoursPerCleaning} 小时，包月保洁（¥${formatMoney(m.annualCashCost)}/年）已反超钟点工（¥${formatMoney(h.annualCashCost)}/年），每年省 ¥${formatMoney(h.annualCashCost - m.annualCashCost)}。`
        )
      } else {
        const freqText = res.crossover.breakevenWeeklyCleanings !== null
          ? `当每周保洁超过 ${res.crossover.breakevenWeeklyCleanings} 次`
          : '高频保洁时'
        const areaText = res.crossover.breakevenAreaSqm !== null
          ? `或房屋面积超过 ${res.crossover.breakevenAreaSqm}㎡`
          : ''
        bullets.push(
          `小户型低频选钟点工最省：当前钟点工年费 ¥${formatMoney(h.annualCashCost)}，比包月保洁（¥${formatMoney(m.annualCashCost)}/年）省 ¥${formatMoney(m.annualCashCost - h.annualCashCost)}；${freqText}${areaText}时包月将反超更划算。`
        )
      }

      bullets.push(
        `双职工家庭优先算时间价值再决定：自己打扫年耗时 ${res.payback.diyAnnualHours} 小时（基准时间价值 ¥${formatMoney(res.payback.diyTimeValue)}/年）；住家保姆含食宿中介年费 ¥${formatMoney(n.annualCashCost)}，年省 ${n.savedAnnualHours} 小时（时间价值 ¥${formatMoney(n.timeSavedValue)}），净收益 ${formatSignedMoney(n.netBenefit)}。`
      )

      if (res.payback.lowestBreakevenWage !== null) {
        bullets.push(
          res.payback.hiringPaysBack
            ? `回本判定：个人时薪 ¥${formatMoney(res.personalHourlyWage)}/h 高于最低回本门槛 ¥${formatMoney(res.payback.lowestBreakevenWage)}/h，外包家务可释放高价值工作与休息时间。`
            : `回本判定：当前个人时薪 ¥${formatMoney(res.personalHourlyWage)}/h 低于请家政最低回本线（¥${formatMoney(res.payback.lowestBreakevenWage)}/h），按纯时间折算自己打扫更划算。`
        )
      }

      bullets.push(
        `阶段性服务提示：月嫂 ${res.maternityMatronMonths} 个月总费用约 ¥${formatMoney(res.options.matron.annualCashCost)}（月均 ¥${formatMoney(res.options.matron.effectiveMonthlyCost)}），属于产后刚需专项支出，不建议直接与全年保洁等额替代对比。以上测算结果仅供参考。`
      )

      return { level, headline, bullets }
    },
    comparisonTitle: '四种家政方式年度成本与时间价值对比',
    comparisonSubtitle: '含基础服务费、住家食宿摊销、中介费、节假日加班费与个人时间净收益',
    colOption: '服务方式',
    colCycle: '计费周期',
    colBaseFee: '基础服务费',
    colExtraFee: '食宿/中介/加班',
    colAnnualCash: '年/期现金总计',
    colMonthlyAvg: '折算月均',
    colSavedHours: '年省时',
    colTimeValue: '时间节省价值',
    colNetBenefit: '净收益（省时-花费）',
    colBreakevenWage: '回本个人时薪',
    badgeCheapestRegular: '日常最省',
    badgeHighestTime: '时间价值最高',
    badgeBestNet: '净收益最优',
    monthsUnit: '个月',
    hoursUnit: '小时',
    timesPerWeekUnit: '次/周',
    sqmUnit: '㎡',
    diyRowLabel: '自己打扫（基准对照）',
    diyRowNote: '零现金支出，但占用全部个人打扫时间',
    crossoverTitle: '方案优劣临界点与敏感度分析',
    crossoverFreqLabel: '每周保洁次数临界点（包月反超钟点工）',
    crossoverAreaLabel: '房屋面积临界点（按当前打扫效率缩放）',
    crossoverNotReached: '当前费率下包月暂未形成交点',
    areaTableTitle: '按房屋面积变化对比（估算等比工时）',
    areaTableDesc: '假设保洁耗时随房屋面积等比变化，包月固定套餐在大户型中优势明显',
    freqTableTitle: '按每周保洁次数变化对比',
    freqTableDesc: '观察不同每周上门频次下，钟点工何时被包月保洁反超',
    colArea: '房屋面积',
    colEstHours: '估算时长/次',
    colFreq: '每周次数',
    colHourlyCost: '钟点工年费',
    colMonthlyCost: '包月年费',
    colNannyCost: '住家保姆年费',
    colBestPick: '日常最省',
    colOvertakeTag: '包月 vs 钟点工',
    tagMonthlyWins: '包月反超',
    tagHourlyWins: '钟点工更省',
    paybackCardTitle: '请家政 vs 自己打扫回本详情',
    paybackDiyCostLabel: '自己打扫年时间价值（基准）',
    paybackBestOptionLabel: '时间净收益最高日常方案',
    paybackNetDiffLabel: '请家政年净收益',
    paybackMinWageLabel: '请家政最低回本个人时薪',
    paybackCurrentWageLabel: '当前个人时薪',
    disclaimer: '注：本计算器所有金额、耗时与临界点测算结果仅供参考，实际价格因城市区域、房屋脏污程度、阿姨经验等级及春节等节假日供需波动而有所不同。',
    errorTitle: '输入参数有误，请修正后查看测算结果：',
    errorMap: {
      empty_house_area: '请输入房屋面积',
      invalid_house_area: '房屋面积格式无效',
      house_area_out_of_range: '房屋面积需大于 0 且不超过 2,000 ㎡',
      empty_weekly_cleanings: '请输入每周保洁次数',
      invalid_weekly_cleanings: '每周保洁次数格式无效',
      weekly_cleanings_out_of_range: '每周保洁次数需大于 0 且不超过 14 次',
      empty_hours_per_cleaning: '请输入每次保洁时长',
      invalid_hours_per_cleaning: '每次保洁时长格式无效',
      hours_per_cleaning_out_of_range: '每次保洁时长需大于 0 且不超过 24 小时',
      empty_hourly_rate: '请输入钟点工单价',
      invalid_hourly_rate: '钟点工单价格式无效',
      hourly_rate_out_of_range: '钟点工单价需大于 0 且不超过 10,000 元/小时',
      empty_monthly_fee: '请输入包月保洁月费',
      invalid_monthly_fee: '包月保洁月费格式无效',
      monthly_fee_out_of_range: '包月保洁月费需大于 0 且不超过 100,000 元/月',
      empty_nanny_salary: '请输入住家保姆月薪',
      invalid_nanny_salary: '住家保姆月薪格式无效',
      nanny_salary_out_of_range: '住家保姆月薪需大于 0 且不超过 200,000 元/月',
      empty_board_lodging: '请输入住家食宿月成本（无则填 0）',
      invalid_board_lodging: '住家食宿月成本格式无效',
      board_lodging_out_of_range: '住家食宿月成本需在 0–50,000 元/月之间',
      empty_matron_salary: '请输入月嫂月薪',
      invalid_matron_salary: '月嫂月薪格式无效',
      matron_salary_out_of_range: '月嫂月薪需大于 0 且不超过 300,000 元/月',
      empty_matron_months: '请输入月嫂服务月数',
      invalid_matron_months: '月嫂服务月数格式无效',
      matron_months_out_of_range: '月嫂服务月数需大于 0 且不超过 12 个月',
      empty_self_clean_hours: '请输入自己打扫每周耗时（无则填 0）',
      invalid_self_clean_hours: '自己打扫每周耗时格式无效',
      self_clean_hours_out_of_range: '自己打扫每周耗时需在 0–100 小时之间',
      empty_personal_wage: '请输入个人时薪（无则填 0）',
      invalid_personal_wage: '个人时薪格式无效',
      personal_wage_out_of_range: '个人时薪需在 0–50,000 元/小时之间',
      empty_agency_fee: '请输入中介费（无则填 0）',
      invalid_agency_fee: '中介费格式无效',
      agency_fee_out_of_range: '中介费需在 0–100,000 元之间',
      empty_holiday_fee: '请输入节假日加班费（无则填 0）',
      invalid_holiday_fee: '节假日加班费格式无效',
      holiday_fee_out_of_range: '节假日加班费需在 0–100,000 元之间',
      empty_nanny_extra_hours: '请输入住家保姆额外省时（无则填 0）',
      invalid_nanny_extra_hours: '住家保姆额外省时格式无效',
      nanny_extra_hours_out_of_range: '住家保姆额外省时需在 0–60 小时/周之间',
    },
    buildReport: res => {
      const lines = [
        `【家政服务成本对比测算报告】`,
        `房屋面积：${res.houseAreaSqm}㎡ | 需求：每周 ${res.weeklyCleanings} 次 × ${res.hoursPerCleaning}h | 个人时薪：¥${res.personalHourlyWage}/h`,
        ``,
        `--- 四种方式年度费用与时间价值 ---`,
        ...res.optionList.map(
          o =>
            `- ${
              o.id === 'hourly'
                ? '钟点工'
                : o.id === 'monthly'
                ? '包月保洁'
                : o.id === 'nanny'
                ? '住家保姆'
                : `月嫂(${o.serviceMonths}个月)`
            }：现金 ¥${formatMoney(o.annualCashCost)}（月均 ¥${formatMoney(o.effectiveMonthlyCost)}），省时 ${o.savedAnnualHours}h，时间价值 ¥${formatMoney(o.timeSavedValue)}，净收益 ${formatSignedMoney(o.netBenefit)}`
        ),
        ``,
        `--- 临界点与回本判定 ---`,
        `日常保洁最省：${res.cheapestRegularOption === 'hourly' ? '钟点工' : res.cheapestRegularOption === 'monthly' ? '包月保洁' : '住家保姆'}`,
        `每周次数临界点（包月反超钟点工）：${res.crossover.breakevenWeeklyCleanings ?? '无'} 次/周`,
        `房屋面积临界点（包月反超钟点工）：${res.crossover.breakevenAreaSqm ?? '无'} ㎡`,
        `请家政 vs 自己打扫：${res.payback.hiringPaysBack ? '请家政回本划算' : '自己打扫更划算'}（最低回本时薪 ¥${res.payback.lowestBreakevenWage ?? '-'} /h）`,
        `注：以上测算结果仅供参考。`,
      ]
      return lines.join('\n')
    },
  },
  'en-US': {
    presetsTitle: 'Quick Scenarios',
    presetLabels: {
      small_hourly_cheapest: { title: 'Small Home: Hourly Wins', subtitle: '60㎡ · 1x/wk × 2h · Lowest annual cost' },
      high_freq_monthly_overtakes: { title: 'High-Freq: Monthly Overtakes', subtitle: '135㎡ · 3x/wk · Monthly beats hourly' },
      nanny_highest_time_value: { title: 'Dual-Income: Nanny Best Time Value', subtitle: 'Wage ¥180/h · Positive net time benefit' },
      crossover_point_check: { title: 'Crossover Threshold Check', subtitle: '110㎡ · Near hourly vs. monthly breakeven' },
      diy_more_worthwhile: { title: 'DIY More Cost-Effective', subtitle: 'Wage ¥25/h · Below housekeeping payback' },
      newborn_matron_plan: { title: 'Maternity Matron Plan', subtitle: '2-month postpartum care vs. regular options' },
    },
    resetBtn: 'Reset Defaults',
    clearBtn: 'Clear Inputs',
    copyReport: 'Copy Report',
    sectionDemandTitle: '1. City Tier & Cleaning Demand',
    cityTierLabel: 'City Price Tier (Quick Fill)',
    cityNames: {
      tier1: 'Tier 1 City',
      tier2: 'Tier 2 / New Tier 1',
      tier3: 'Tier 3 / Smaller City',
    },
    cityDesc: {
      tier1: 'Higher labor and board/lodging rates',
      tier2: 'Mainstream metropolitan market rates',
      tier3: 'Lower regional housekeeping rates',
    },
    houseAreaLabel: 'Home Area (㎡)',
    weeklyCleaningsLabel: 'Cleanings per Week',
    hoursPerCleaningLabel: 'Hours per Visit',
    suggestHoursBtn: 'Estimate by Area',
    suggestHoursHint: h => `Suggested ~${h} hrs/visit for this area`,
    sectionRatesTitle: '2. Service Rates & Additional Fees',
    hourlyRateLabel: 'Hourly Worker Rate (¥/hr)',
    monthlyFeeLabel: 'Monthly Package Fee (¥/mo)',
    monthlyAgencyToggle: 'Include agency fee for monthly plan',
    nannySalaryLabel: 'Live-in Nanny Salary (¥/mo)',
    nannyBoardLabel: 'Nanny Board & Lodging (¥/mo)',
    matronSalaryLabel: 'Maternity Matron Salary (¥/mo)',
    matronMonthsLabel: 'Matron Service Months',
    matronHolidayToggle: 'Matron period crosses holidays (add overtime)',
    agencyFeeLabel: 'Agency Placement Fee (¥)',
    holidayFeeLabel: 'Annual Holiday Overtime / Bonus (¥/yr)',
    sectionTimeTitle: '3. DIY Time & Personal Hourly Value',
    selfCleanHoursLabel: 'DIY Cleaning Time (hrs/wk)',
    personalWageLabel: 'Personal Hourly Value (¥/hr)',
    nannyExtraHoursLabel: 'Extra Daily Chores Saved by Nanny (hrs/wk)',
    nannyExtraHoursHint: 'Beyond weekly cleaning, a live-in nanny saves daily cooking, laundry, and tidying hours (default 12 hrs/wk).',
    optionNames: {
      hourly: 'Hourly Worker',
      monthly: 'Monthly Package',
      nanny: 'Live-in Nanny',
      matron: 'Maternity Matron',
    },
    optionShortNames: {
      hourly: 'Hourly',
      monthly: 'Monthly',
      nanny: 'Nanny',
      matron: 'Matron',
    },
    optionDesc: {
      hourly: 'Pay per visit/hour, flexible with no lock-in',
      monthly: 'Fixed monthly contract, cost-effective for frequent visits',
      nanny: 'Full-year live-in cleaning + cooking & daily chores',
      matron: 'Short-term postpartum & newborn specialist over N months',
    },
    kpiCheapestRegular: 'Cheapest Regular Plan',
    kpiHighestTimeValue: 'Highest Time Value Saved',
    kpiBestNetBenefit: 'Best Net Time Benefit',
    kpiPaybackVerdict: 'Hire vs. DIY Payback',
    kpiPaybackYes: 'Hiring Pays Back',
    kpiPaybackNo: 'DIY Saves More',
    kpiSaveVsOther: (name, amt) => `Saves ¥${amt}/yr vs. ${name}`,
    kpiHoursPerYearSub: hrs => `Saves ~${hrs} hrs/yr`,
    kpiBreakevenWageSub: wage => `Min payback wage: ¥${wage}/h`,
    conclusionTitle: 'Summary & Recommendations',
    getConclusion: res => {
      const h = res.options.hourly
      const m = res.options.monthly
      const n = res.options.nanny
      const bullets: string[] = []
      const level: 'success' | 'warning' = res.payback.hiringPaysBack ? 'success' : 'warning'
      const regularName = res.cheapestRegularOption === 'hourly' ? 'Hourly Worker' : res.cheapestRegularOption === 'monthly' ? 'Monthly Package' : 'Live-in Nanny'
      const bestNetName = res.options[res.bestNetBenefitOption].id === 'nanny' ? 'Live-in Nanny' : res.options[res.bestNetBenefitOption].id === 'monthly' ? 'Monthly Package' : res.options[res.bestNetBenefitOption].id === 'hourly' ? 'Hourly Worker' : 'Maternity Matron'

      const headline = res.payback.diyMoreCostEffective
        ? `At ¥${formatMoney(res.personalHourlyWage)}/h, DIY is more cost-effective; if outsourcing, ${regularName} is cheapest`
        : `Hiring pays back! Cheapest regular: ${regularName} (¥${formatMoney(res.options[res.cheapestRegularOption].annualCashCost)}/yr); Best net benefit: ${bestNetName}`

      if (res.crossover.monthlyOvertakesHourlyNow) {
        bullets.push(
          `Larger homes or higher frequency favor monthly plans: at ${res.weeklyCleanings}x/wk × ${res.hoursPerCleaning}h, Monthly (¥${formatMoney(m.annualCashCost)}/yr) beats Hourly (¥${formatMoney(h.annualCashCost)}/yr), saving ¥${formatMoney(h.annualCashCost - m.annualCashCost)}/yr.`
        )
      } else {
        const freqText = res.crossover.breakevenWeeklyCleanings !== null
          ? `above ${res.crossover.breakevenWeeklyCleanings} visits/wk`
          : 'at higher frequencies'
        const areaText = res.crossover.breakevenAreaSqm !== null
          ? ` or above ${res.crossover.breakevenAreaSqm}㎡`
          : ''
        bullets.push(
          `Small homes with low frequency save most with Hourly: ¥${formatMoney(h.annualCashCost)}/yr saves ¥${formatMoney(m.annualCashCost - h.annualCashCost)} vs. Monthly. Monthly overtakes ${freqText}${areaText}.`
        )
      }

      bullets.push(
        `Dual-income households should weigh time value first: DIY takes ${res.payback.diyAnnualHours} hrs/yr (¥${formatMoney(res.payback.diyTimeValue)}). Live-in Nanny costs ¥${formatMoney(n.annualCashCost)}/yr (incl. board/lodging) but saves ${n.savedAnnualHours} hrs (¥${formatMoney(n.timeSavedValue)}), net ${formatSignedMoney(n.netBenefit)}.`
      )

      if (res.payback.lowestBreakevenWage !== null) {
        bullets.push(
          res.payback.hiringPaysBack
            ? `Payback check: Personal wage ¥${formatMoney(res.personalHourlyWage)}/h exceeds the ¥${formatMoney(res.payback.lowestBreakevenWage)}/h breakeven threshold.`
            : `Payback check: Personal wage ¥${formatMoney(res.personalHourlyWage)}/h is below the ¥${formatMoney(res.payback.lowestBreakevenWage)}/h breakeven threshold, so DIY wins purely on hourly economics.`
        )
      }

      bullets.push(
        `Maternity Matron (${res.maternityMatronMonths} mo, ¥${formatMoney(res.options.matron.annualCashCost)} total / ¥${formatMoney(res.options.matron.effectiveMonthlyCost)}/mo) is a specialized postpartum service rather than a year-round cleaning substitute. Results are for reference only.`
      )

      return { level, headline, bullets }
    },
    comparisonTitle: 'Annual Cost & Time-Value Comparison (4 Options)',
    comparisonSubtitle: 'Includes service fee, nanny board & lodging, agency fee, holiday overtime, and net time benefit',
    colOption: 'Service Option',
    colCycle: 'Period',
    colBaseFee: 'Base Fee',
    colExtraFee: 'Board/Agency/Holiday',
    colAnnualCash: 'Total Cash',
    colMonthlyAvg: 'Avg / Mo',
    colSavedHours: 'Hours Saved',
    colTimeValue: 'Time Value',
    colNetBenefit: 'Net Benefit',
    colBreakevenWage: 'Breakeven Wage',
    badgeCheapestRegular: 'Lowest Cost',
    badgeHighestTime: 'Top Time Value',
    badgeBestNet: 'Best Net',
    monthsUnit: 'mo',
    hoursUnit: 'h',
    timesPerWeekUnit: '/wk',
    sqmUnit: '㎡',
    diyRowLabel: 'DIY Cleaning (Baseline)',
    diyRowNote: '¥0 cash spent, consumes all personal cleaning hours',
    crossoverTitle: 'Crossover Points & Sensitivity Analysis',
    crossoverFreqLabel: 'Weekly Frequency Crossover (Monthly beats Hourly)',
    crossoverAreaLabel: 'Home Area Crossover (Proportional hours)',
    crossoverNotReached: 'No crossover under current rates',
    areaTableTitle: 'Sensitivity by Home Area',
    areaTableDesc: 'Cleaning duration scales proportionally with floor area against fixed monthly package',
    freqTableTitle: 'Sensitivity by Weekly Cleanings',
    freqTableDesc: 'See exactly when Monthly Package overtakes Hourly Worker as frequency rises',
    colArea: 'Area',
    colEstHours: 'Est. Hrs/Visit',
    colFreq: 'Visits/Wk',
    colHourlyCost: 'Hourly/Yr',
    colMonthlyCost: 'Monthly/Yr',
    colNannyCost: 'Nanny/Yr',
    colBestPick: 'Cheapest',
    colOvertakeTag: 'Monthly vs. Hourly',
    tagMonthlyWins: 'Monthly Wins',
    tagHourlyWins: 'Hourly Wins',
    paybackCardTitle: 'Hiring vs. DIY Payback Details',
    paybackDiyCostLabel: 'DIY Annual Time Value (Baseline)',
    paybackBestOptionLabel: 'Best Regular Net-Benefit Option',
    paybackNetDiffLabel: 'Annual Net Benefit',
    paybackMinWageLabel: 'Minimum Breakeven Personal Wage',
    paybackCurrentWageLabel: 'Current Personal Hourly Wage',
    disclaimer: 'Note: All estimates, hours, and crossover points are for reference only. Actual pricing varies by city, home condition, caregiver experience, and seasonal demand.',
    errorTitle: 'Please fix the following input issues:',
    errorMap: {
      empty_house_area: 'Please enter home area',
      invalid_house_area: 'Invalid home area format',
      house_area_out_of_range: 'Home area must be > 0 and ≤ 2,000 ㎡',
      empty_weekly_cleanings: 'Please enter cleanings per week',
      invalid_weekly_cleanings: 'Invalid cleanings per week',
      weekly_cleanings_out_of_range: 'Cleanings per week must be > 0 and ≤ 14',
      empty_hours_per_cleaning: 'Please enter hours per visit',
      invalid_hours_per_cleaning: 'Invalid hours per visit',
      hours_per_cleaning_out_of_range: 'Hours per visit must be > 0 and ≤ 24',
      empty_hourly_rate: 'Please enter hourly worker rate',
      invalid_hourly_rate: 'Invalid hourly worker rate',
      hourly_rate_out_of_range: 'Hourly rate must be > 0 and ≤ 10,000',
      empty_monthly_fee: 'Please enter monthly package fee',
      invalid_monthly_fee: 'Invalid monthly package fee',
      monthly_fee_out_of_range: 'Monthly fee must be > 0 and ≤ 100,000',
      empty_nanny_salary: 'Please enter live-in nanny monthly salary',
      invalid_nanny_salary: 'Invalid nanny salary',
      nanny_salary_out_of_range: 'Nanny salary must be > 0 and ≤ 200,000',
      empty_board_lodging: 'Please enter nanny board & lodging cost (0 if none)',
      invalid_board_lodging: 'Invalid board & lodging cost',
      board_lodging_out_of_range: 'Board & lodging must be between 0 and 50,000',
      empty_matron_salary: 'Please enter maternity matron salary',
      invalid_matron_salary: 'Invalid matron salary',
      matron_salary_out_of_range: 'Matron salary must be > 0 and ≤ 300,000',
      empty_matron_months: 'Please enter matron service months',
      invalid_matron_months: 'Invalid matron service months',
      matron_months_out_of_range: 'Matron service months must be > 0 and ≤ 12',
      empty_self_clean_hours: 'Please enter DIY weekly hours (0 if none)',
      invalid_self_clean_hours: 'Invalid DIY weekly hours',
      self_clean_hours_out_of_range: 'DIY weekly hours must be between 0 and 100',
      empty_personal_wage: 'Please enter personal hourly wage (0 if none)',
      invalid_personal_wage: 'Invalid personal hourly wage',
      personal_wage_out_of_range: 'Personal wage must be between 0 and 50,000',
      empty_agency_fee: 'Please enter agency fee (0 if none)',
      invalid_agency_fee: 'Invalid agency fee',
      agency_fee_out_of_range: 'Agency fee must be between 0 and 100,000',
      empty_holiday_fee: 'Please enter holiday overtime fee (0 if none)',
      invalid_holiday_fee: 'Invalid holiday overtime fee',
      holiday_fee_out_of_range: 'Holiday fee must be between 0 and 100,000',
      empty_nanny_extra_hours: 'Please enter nanny extra saved hours (0 if none)',
      invalid_nanny_extra_hours: 'Invalid nanny extra saved hours',
      nanny_extra_hours_out_of_range: 'Nanny extra hours must be between 0 and 60 hrs/wk',
    },
    buildReport: res => {
      const lines = [
        `[Housekeeping Cost Comparison Report]`,
        `Area: ${res.houseAreaSqm}㎡ | Schedule: ${res.weeklyCleanings}x/wk × ${res.hoursPerCleaning}h | Wage: ¥${res.personalHourlyWage}/h`,
        ``,
        ...res.optionList.map(
          o =>
            `- ${o.id}: Cash ¥${formatMoney(o.annualCashCost)} (¥${formatMoney(o.effectiveMonthlyCost)}/mo), Saved ${o.savedAnnualHours}h, Time Value ¥${formatMoney(o.timeSavedValue)}, Net ${formatSignedMoney(o.netBenefit)}`
        ),
        ``,
        `Cheapest Regular: ${res.cheapestRegularOption}`,
        `Weekly Frequency Crossover: ${res.crossover.breakevenWeeklyCleanings ?? 'N/A'} /wk`,
        `Area Crossover: ${res.crossover.breakevenAreaSqm ?? 'N/A'} ㎡`,
        `Payback Verdict: ${res.payback.hiringPaysBack ? 'Hiring pays back' : 'DIY is more cost-effective'} (Min wage ¥${res.payback.lowestBreakevenWage ?? '-'}/h)`,
        `Note: For reference only.`,
      ]
      return lines.join('\n')
    },
  },
  'ja-JP': {
    presetsTitle: 'クイックシナリオ',
    presetLabels: {
      small_hourly_cheapest: { title: '小型住宅・スポット最安', subtitle: '60㎡ · 週1回×2h · スポット依頼がお得' },
      high_freq_monthly_overtakes: { title: '高頻度・月額定額が逆転', subtitle: '135㎡ · 週3回 · 定額プランが割安' },
      nanny_highest_time_value: { title: '共働き・住み込み時間価値最大', subtitle: '時給¥180 · 時間価値純利益がプラス' },
      crossover_point_check: { title: '損益分岐点チェック', subtitle: '110㎡ · スポット vs 定額の分岐付近' },
      diy_more_worthwhile: { title: '自力掃除がお得', subtitle: '個人時給¥25 · 外注損益分岐点未満' },
      newborn_matron_plan: { title: '産後ケア（月嫂）比較', subtitle: '2ヶ月間の産後ケア費用と通常家事の比較' },
    },
    resetBtn: 'デフォルトに戻す',
    clearBtn: '入力をクリア',
    copyReport: 'レポートをコピー',
    sectionDemandTitle: '1. 都市ランクと掃除ニーズ',
    cityTierLabel: '都市相場プリセット',
    cityNames: {
      tier1: '一線都市（大都市圏）',
      tier2: '準一線・二線都市',
      tier3: '三四線・地方都市',
    },
    cityDesc: {
      tier1: '人件費・食住コストが高めの大都市基準',
      tier2: '主要地方都市の標準的な市場相場',
      tier3: '比較的リーズナブルな地域相場',
    },
    houseAreaLabel: '延床面積（㎡）',
    weeklyCleaningsLabel: '週あたりの掃除回数（回/週）',
    hoursPerCleaningLabel: '1回あたりの掃除時間（時間）',
    suggestHoursBtn: '面積から目安算出',
    suggestHoursHint: h => `この広さの標準目安は約 ${h} 時間/回です`,
    sectionRatesTitle: '2. 4方式の料金・諸費用',
    hourlyRateLabel: '時間制スポット単価（元/時間）',
    monthlyFeeLabel: '月額定額クリーニング（元/月）',
    monthlyAgencyToggle: '月額プランに仲介手数料を含める',
    nannySalaryLabel: '住み込み家政婦の月給（元/月）',
    nannyBoardLabel: '住み込み食住コスト（元/月）',
    matronSalaryLabel: '産後ケア（月嫂）月給（元/月）',
    matronMonthsLabel: '産後ケア利用月数（ヶ月）',
    matronHolidayToggle: '産後ケア期間に祝日割増を含める',
    agencyFeeLabel: '仲介手数料（元）',
    holidayFeeLabel: '年間祝日割増・手当（元/年）',
    sectionTimeTitle: '3. 自力掃除の時間と時間価値',
    selfCleanHoursLabel: '自力掃除の週間所要時間（時間/週）',
    personalWageLabel: '個人時給換算（元/時間）',
    nannyExtraHoursLabel: '住み込みの追加家事時短（時間/週）',
    nannyExtraHoursHint: '定期掃除に加え、料理・洗濯・買い物等で節約できる週間時間（既定12時間/週）',
    optionNames: {
      hourly: '時間制スポット',
      monthly: '月額定額パック',
      nanny: '住み込み家政婦',
      matron: '産後ケア（月嫂）',
    },
    optionShortNames: {
      hourly: 'スポット',
      monthly: '月額定額',
      nanny: '住み込み',
      matron: '産後ケア',
    },
    optionDesc: {
      hourly: '利用分だけ支払う柔軟なスポット契約',
      monthly: '定額制の定期訪問、広い住居や高頻度に有利',
      nanny: '通年で掃除・料理・家事全般をカバーし時短最大',
      matron: '産後数ヶ月間の母子集中ケア（期間合計で算出）',
    },
    kpiCheapestRegular: '日常清掃の最安プラン',
    kpiHighestTimeValue: '時間節約価値が最大',
    kpiBestNetBenefit: '時間純利益が最適',
    kpiPaybackVerdict: '外注 vs 自力掃除',
    kpiPaybackYes: '外注で元が取れる',
    kpiPaybackNo: '自力掃除がお得',
    kpiSaveVsOther: (name, amt) => `${name}より年 ¥${amt} 節約`,
    kpiHoursPerYearSub: hrs => `年間約 ${hrs} 時間を節約`,
    kpiBreakevenWageSub: wage => `損益分岐時給 ¥${wage}/h`,
    conclusionTitle: '結論とアドバイス',
    getConclusion: res => {
      const h = res.options.hourly
      const m = res.options.monthly
      const n = res.options.nanny
      const bullets: string[] = []
      const level: 'success' | 'warning' = res.payback.hiringPaysBack ? 'success' : 'warning'
      const regularName = res.cheapestRegularOption === 'hourly' ? '時間制スポット' : res.cheapestRegularOption === 'monthly' ? '月額定額パック' : '住み込み家政婦'
      const bestNetName = res.options[res.bestNetBenefitOption].id === 'nanny' ? '住み込み家政婦' : res.options[res.bestNetBenefitOption].id === 'monthly' ? '月額定額パック' : res.options[res.bestNetBenefitOption].id === 'hourly' ? '時間制スポット' : '産後ケア'

      const headline = res.payback.diyMoreCostEffective
        ? `個人時給 ¥${formatMoney(res.personalHourlyWage)}/h は分岐点未満のため自力掃除がお得。外注する場合は「${regularName}」が最安です`
        : `家事外注がペイします！日常最安は「${regularName}」（年 ¥${formatMoney(res.options[res.cheapestRegularOption].annualCashCost)}）、純利益最大は「${bestNetName}」`

      if (res.crossover.monthlyOvertakesHourlyNow) {
        bullets.push(
          `広い住居・高頻度では月額定額が有利：週 ${res.weeklyCleanings} 回 × ${res.hoursPerCleaning}h では月額定額（年 ¥${formatMoney(m.annualCashCost)}）がスポット（年 ¥${formatMoney(h.annualCashCost)}）より年 ¥${formatMoney(h.annualCashCost - m.annualCashCost)} 安くなります。`
        )
      } else {
        const freqText = res.crossover.breakevenWeeklyCleanings !== null
          ? `週 ${res.crossover.breakevenWeeklyCleanings} 回超`
          : '高頻度時'
        const areaText = res.crossover.breakevenAreaSqm !== null
          ? `または ${res.crossover.breakevenAreaSqm}㎡超`
          : ''
        bullets.push(
          `小型住宅・低頻度はスポットが最安：スポット年額 ¥${formatMoney(h.annualCashCost)} は月額定額より年 ¥${formatMoney(m.annualCashCost - h.annualCashCost)} お得です（${freqText}${areaText}で月額が逆転）。`
        )
      }

      bullets.push(
        `共働き世帯は時間価値を優先：自力掃除は年 ${res.payback.diyAnnualHours}h（¥${formatMoney(res.payback.diyTimeValue)}相当）。住み込みは食住込み年 ¥${formatMoney(n.annualCashCost)} で年 ${n.savedAnnualHours}h（¥${formatMoney(n.timeSavedValue)}）を創出し、純利益は ${formatSignedMoney(n.netBenefit)} です。`
      )

      if (res.payback.lowestBreakevenWage !== null) {
        bullets.push(
          res.payback.hiringPaysBack
            ? `回収判定：個人時給 ¥${formatMoney(res.personalHourlyWage)}/h が最低損益分岐時給 ¥${formatMoney(res.payback.lowestBreakevenWage)}/h を上回っています。`
            : `回収判定：個人時給 ¥${formatMoney(res.personalHourlyWage)}/h が最低分岐時給 ¥${formatMoney(res.payback.lowestBreakevenWage)}/h 未満のため、金銭換算では自力掃除が有利です。`
        )
      }

      bullets.push(
        `産後ケア（${res.maternityMatronMonths} ヶ月計 ¥${formatMoney(res.options.matron.annualCashCost)} / 月平均 ¥${formatMoney(res.options.matron.effectiveMonthlyCost)}）は期間限定の専門ケアです。本試算結果は参考値です。`
      )

      return { level, headline, bullets }
    },
    comparisonTitle: '4方式の年間コストと時間価値比較',
    comparisonSubtitle: '基本料金・住み込み食住費・仲介手数料・祝日割増と時間純利益を比較',
    colOption: 'サービス方式',
    colCycle: '期間',
    colBaseFee: '基本料金',
    colExtraFee: '食住/仲介/祝日',
    colAnnualCash: '現金支出合計',
    colMonthlyAvg: '月平均',
    colSavedHours: '年節約時間',
    colTimeValue: '時間価値',
    colNetBenefit: '純利益',
    colBreakevenWage: '分岐時給',
    badgeCheapestRegular: '日常最安',
    badgeHighestTime: '時間価値最大',
    badgeBestNet: '純利益最適',
    monthsUnit: 'ヶ月',
    hoursUnit: 'h',
    timesPerWeekUnit: '回/週',
    sqmUnit: '㎡',
    diyRowLabel: '自力掃除（基準比較）',
    diyRowNote: '現金支出ゼロだが自身の掃除時間をすべて消費',
    crossoverTitle: '損益分岐点・感度分析',
    crossoverFreqLabel: '週あたりの回数分岐点（月額がスポットを逆転）',
    crossoverAreaLabel: '延床面積分岐点（面積比例時間換算）',
    crossoverNotReached: '現在の単価条件では交点なし',
    areaTableTitle: '住宅面積別の比較推移',
    areaTableDesc: '面積に比例して掃除時間が増えると仮定した年間コスト比較',
    freqTableTitle: '週間掃除回数別の比較推移',
    freqTableDesc: '週回数の増加に伴い、月額定額プランがスポットを逆転する境界を確認',
    colArea: '面積',
    colEstHours: '推定時間/回',
    colFreq: '週回数',
    colHourlyCost: 'スポット年額',
    colMonthlyCost: '月額年額',
    colNannyCost: '住み込み年額',
    colBestPick: '日常最安',
    colOvertakeTag: '月額 vs スポット',
    tagMonthlyWins: '月額が割安',
    tagHourlyWins: 'スポットが割安',
    paybackCardTitle: '家事外注 vs 自力掃除の回収詳細',
    paybackDiyCostLabel: '自力掃除の年間時間価値（基準）',
    paybackBestOptionLabel: '時間純利益が最大の日常方式',
    paybackNetDiffLabel: '外注による年間純利益',
    paybackMinWageLabel: '外注ペイに必要な最低個人時給',
    paybackCurrentWageLabel: '現在の個人時給',
    disclaimer: '※本ツールの計算結果・所要時間・損益分岐点はすべて参考値です。実際の費用は地域・物件状態・スタッフ経験・繁忙期により異なります。',
    errorTitle: '入力内容を確認してください：',
    errorMap: {
      empty_house_area: '延床面積を入力してください',
      invalid_house_area: '延床面積の形式が不正です',
      house_area_out_of_range: '延床面積は 0 より大きく 2,000㎡以下にしてください',
      empty_weekly_cleanings: '週あたりの掃除回数を入力してください',
      invalid_weekly_cleanings: '週あたりの掃除回数が不正です',
      weekly_cleanings_out_of_range: '週あたりの掃除回数は 0 超〜14 回にしてください',
      empty_hours_per_cleaning: '1回あたりの掃除時間を入力してください',
      invalid_hours_per_cleaning: '1回あたりの掃除時間が不正です',
      hours_per_cleaning_out_of_range: '1回あたりの掃除時間は 0 超〜24 時間にしてください',
      empty_hourly_rate: '時間制スポット単価を入力してください',
      invalid_hourly_rate: '時間制スポット単価が不正です',
      hourly_rate_out_of_range: 'スポット単価は 0 超〜10,000 にしてください',
      empty_monthly_fee: '月額定額料金を入力してください',
      invalid_monthly_fee: '月額定額料金が不正です',
      monthly_fee_out_of_range: '月額定額料金は 0 超〜100,000 にしてください',
      empty_nanny_salary: '住み込み家政婦の月給を入力してください',
      invalid_nanny_salary: '住み込み家政婦の月給が不正です',
      nanny_salary_out_of_range: '住み込み家政婦の月給は 0 超〜200,000 にしてください',
      empty_board_lodging: '食住コストを入力してください（0可）',
      invalid_board_lodging: '食住コストが不正です',
      board_lodging_out_of_range: '食住コストは 0〜50,000 にしてください',
      empty_matron_salary: '産後ケアの月給を入力してください',
      invalid_matron_salary: '産後ケアの月給が不正です',
      matron_salary_out_of_range: '産後ケアの月給は 0 超〜300,000 にしてください',
      empty_matron_months: '産後ケアの利用月数を入力してください',
      invalid_matron_months: '産後ケアの利用月数が不正です',
      matron_months_out_of_range: '産後ケアの利用月数は 0 超〜12 ヶ月にしてください',
      empty_self_clean_hours: '自力掃除の週間時間を入力してください（0可）',
      invalid_self_clean_hours: '自力掃除の週間時間が不正です',
      self_clean_hours_out_of_range: '自力掃除の週間時間は 0〜100 にしてください',
      empty_personal_wage: '個人時給を入力してください（0可）',
      invalid_personal_wage: '個人時給が不正です',
      personal_wage_out_of_range: '個人時給は 0〜50,000 にしてください',
      empty_agency_fee: '仲介手数料を入力してください（0可）',
      invalid_agency_fee: '仲介手数料が不正です',
      agency_fee_out_of_range: '仲介手数料は 0〜100,000 にしてください',
      empty_holiday_fee: '祝日割増を入力してください（0可）',
      invalid_holiday_fee: '祝日割増が不正です',
      holiday_fee_out_of_range: '祝日割増は 0〜100,000 にしてください',
      empty_nanny_extra_hours: '追加家事時短を入力してください（0可）',
      invalid_nanny_extra_hours: '追加家事時短が不正です',
      nanny_extra_hours_out_of_range: '追加家事時短は 0〜60 時間/週にしてください',
    },
    buildReport: res => {
      const lines = [
        `【家事代行・家政サービスコスト比較レポート】`,
        `面積: ${res.houseAreaSqm}㎡ | 頻度: 週${res.weeklyCleanings}回 × ${res.hoursPerCleaning}h | 個人時給: ¥${res.personalHourlyWage}/h`,
        ``,
        ...res.optionList.map(
          o =>
            `- ${o.id}: 現金 ¥${formatMoney(o.annualCashCost)} (月均 ¥${formatMoney(o.effectiveMonthlyCost)}), 節約 ${o.savedAnnualHours}h, 時間価値 ¥${formatMoney(o.timeSavedValue)}, 純利益 ${formatSignedMoney(o.netBenefit)}`
        ),
        ``,
        `日常最安: ${res.cheapestRegularOption}`,
        `週回数分岐点: ${res.crossover.breakevenWeeklyCleanings ?? '-'} 回/週`,
        `面積分岐点: ${res.crossover.breakevenAreaSqm ?? '-'} ㎡`,
        `判定: ${res.payback.hiringPaysBack ? '外注が有利' : '自力掃除が有利'} (最低分岐時給 ¥${res.payback.lowestBreakevenWage ?? '-'}/h)`,
        `※本計算結果は参考値です。`,
      ]
      return lines.join('\n')
    },
  },
}

const INPUT_CLASS =
  'w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none'

export default function HousekeepingCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [input, setInput] = useState<HousekeepingInput>(() =>
    createDefaultHousekeepingInput('tier2')
  )
  const [activePresetId, setActivePresetId] = useState<string>('small_hourly_cheapest')

  const outcome = useMemo(() => calculateHousekeepingCosts(input), [input])
  const result = 'data' in outcome ? outcome.data : null
  const errors = 'errors' in outcome ? outcome.errors : []

  const conclusion = useMemo(
    () => (result ? ui.getConclusion(result) : null),
    [result, ui]
  )

  const updateField = <K extends keyof HousekeepingInput>(
    key: K,
    value: HousekeepingInput[K]
  ) => {
    setActivePresetId('')
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const handleCityTierChange = (tier: CityPresetId) => {
    const preset = CITY_HOUSEKEEPING_PRESETS[tier]
    setActivePresetId('')
    setInput(prev => ({
      ...prev,
      cityPreset: tier,
      hourlyWorkerRate: String(preset.hourlyWorkerRate),
      monthlyCleaningFee: String(preset.monthlyCleaningFee),
      liveInNannyMonthlySalary: String(preset.liveInNannyMonthlySalary),
      liveInNannyBoardLodgingMonthly: String(preset.liveInNannyBoardLodgingMonthly),
      maternityMatronMonthlySalary: String(preset.maternityMatronMonthlySalary),
      agencyFee: String(preset.agencyFee),
      holidayOvertimeFee: String(preset.holidayOvertimeFee),
    }))
  }

  const handleApplySuggestedHours = () => {
    const areaNum = Number(input.houseAreaSqm)
    if (Number.isFinite(areaNum) && areaNum > 0) {
      updateField('hoursPerCleaning', String(suggestHoursForArea(areaNum)))
    }
  }

  const applyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id)
    setInput(preset.input)
  }

  const handleReset = () => {
    setActivePresetId('')
    setInput(createDefaultHousekeepingInput('tier2'))
  }

  const handleClear = () => {
    setActivePresetId('')
    setInput(EMPTY_INPUT)
  }

  const parsedArea = Number(input.houseAreaSqm)
  const suggestedHoursText =
    Number.isFinite(parsedArea) && parsedArea > 0
      ? String(suggestHoursForArea(parsedArea))
      : null

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action & Preset Bar */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clearBtn}</span>
              </button>
              {result && <CopyButton text={ui.buildReport(result)} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {SCENARIO_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              const active = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-2.5 rounded-lg border transition-colors ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 bg-gray-50/60 dark:bg-gray-950/50'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{label.title}</div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card 1: City Tier & Home Demand */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Home className="w-4 h-4 text-brand-500" />
              <span>{ui.sectionDemandTitle}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.cityTierLabel}
              </label>
              <div className="space-y-1.5">
                {(['tier1', 'tier2', 'tier3'] as CityPresetId[]).map(tier => {
                  const active = input.cityPreset === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleCityTierChange(tier)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 hover:border-brand-300'
                      }`}
                    >
                      <div className="text-xs font-semibold">{ui.cityNames[tier]}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.cityDesc[tier]}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.houseAreaLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  step="5"
                  value={input.houseAreaSqm}
                  onChange={e => updateField('houseAreaSqm', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.weeklyCleaningsLabel}
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={input.weeklyCleanings}
                  onChange={e => updateField('weeklyCleanings', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                    {ui.hoursPerCleaningLabel}
                  </label>
                  <button
                    type="button"
                    onClick={handleApplySuggestedHours}
                    className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    {ui.suggestHoursBtn}
                  </button>
                </div>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={input.hoursPerCleaning}
                  onChange={e => updateField('hoursPerCleaning', e.target.value)}
                  className={INPUT_CLASS}
                />
                {suggestedHoursText && (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {ui.suggestHoursHint(suggestedHoursText)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Four Service Rates & Fees */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{ui.sectionRatesTitle}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.hourlyRateLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  step="5"
                  value={input.hourlyWorkerRate}
                  onChange={e => updateField('hourlyWorkerRate', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.monthlyFeeLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  step="50"
                  value={input.monthlyCleaningFee}
                  onChange={e => updateField('monthlyCleaningFee', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.nannySalaryLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  step="200"
                  value={input.liveInNannyMonthlySalary}
                  onChange={e => updateField('liveInNannyMonthlySalary', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.nannyBoardLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={input.liveInNannyBoardLodgingMonthly}
                  onChange={e => updateField('liveInNannyBoardLodgingMonthly', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.matronSalaryLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  step="500"
                  value={input.maternityMatronMonthlySalary}
                  onChange={e => updateField('maternityMatronMonthlySalary', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.matronMonthsLabel}
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={input.maternityMatronMonths}
                  onChange={e => updateField('maternityMatronMonths', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.agencyFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={input.agencyFee}
                  onChange={e => updateField('agencyFee', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.holidayFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={input.holidayOvertimeFee}
                  onChange={e => updateField('holidayOvertimeFee', e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.monthlyIncludesAgencyFee}
                  onChange={e => updateField('monthlyIncludesAgencyFee', e.target.checked)}
                  className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.monthlyAgencyToggle}</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.matronIncludesHolidayFee}
                  onChange={e => updateField('matronIncludesHolidayFee', e.target.checked)}
                  className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.matronHolidayToggle}</span>
              </label>
            </div>
          </div>

          {/* Card 3: DIY Hours & Personal Time Value */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>{ui.sectionTimeTitle}</span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.selfCleanHoursLabel}
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={input.selfCleanWeeklyHours}
                onChange={e => updateField('selfCleanWeeklyHours', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.personalWageLabel}
              </label>
              <input
                type="number"
                min="0"
                step="5"
                value={input.personalHourlyWage}
                onChange={e => updateField('personalHourlyWage', e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.nannyExtraHoursLabel}
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={input.nannyExtraWeeklyHours}
                onChange={e => updateField('nannyExtraWeeklyHours', e.target.value)}
                className={INPUT_CLASS}
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
                {ui.nannyExtraHoursHint}
              </p>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {errors.length > 0 && (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errorTitle}</span>
            </div>
            <ul className="list-disc pl-5 text-xs text-rose-700 dark:text-rose-300 space-y-1">
              {errors.map((err, i) => (
                <li key={i}>{ui.errorMap[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results */}
        {result && conclusion && (
          <div className="space-y-6">
            {/* Conclusion Banner */}
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                conclusion.level === 'success'
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-amber-50/80 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                {conclusion.level === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                )}
                <span>
                  {ui.conclusionTitle} · {conclusion.headline}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300 list-disc pl-5">
                {conclusion.bullets.map((b, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiCheapestRegular}</span>
                  <Coins className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {ui.optionShortNames[result.cheapestRegularOption]} · ¥
                  {formatMoney(result.options[result.cheapestRegularOption].annualCashCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.cheapestRegularOption === 'hourly'
                    ? ui.kpiSaveVsOther(
                        ui.optionShortNames.monthly,
                        formatMoney(
                          result.options.monthly.annualCashCost -
                            result.options.hourly.annualCashCost
                        )
                      )
                    : result.cheapestRegularOption === 'monthly'
                    ? ui.kpiSaveVsOther(
                        ui.optionShortNames.hourly,
                        formatMoney(
                          result.options.hourly.annualCashCost -
                            result.options.monthly.annualCashCost
                        )
                      )
                    : `¥${formatMoney(result.options.nanny.effectiveMonthlyCost)} / ${ui.monthsUnit}`}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiHighestTimeValue}</span>
                  <Clock className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-xl font-bold text-brand-600 dark:text-brand-400">
                  {ui.optionShortNames[result.highestTimeValueOption]} · ¥
                  {formatMoney(result.options[result.highestTimeValueOption].timeSavedValue)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiHoursPerYearSub(
                    String(result.options[result.highestTimeValueOption].savedAnnualHours)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiBestNetBenefit}</span>
                  <Award className="w-4 h-4 text-indigo-500" />
                </div>
                <div
                  className={`text-xl font-bold ${
                    result.options[result.bestNetBenefitOption].netBenefit >= 0
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {ui.optionShortNames[result.bestNetBenefitOption]} ·{' '}
                  {formatSignedMoney(result.options[result.bestNetBenefitOption].netBenefit)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.options[result.bestNetBenefitOption].breakevenPersonalWage !== null
                    ? ui.kpiBreakevenWageSub(
                        formatMoney(
                          result.options[result.bestNetBenefitOption].breakevenPersonalWage!
                        )
                      )
                    : '-'}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiPaybackVerdict}</span>
                  <Scale className="w-4 h-4 text-amber-500" />
                </div>
                <div
                  className={`text-xl font-bold ${
                    result.payback.hiringPaysBack
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {result.payback.hiringPaysBack ? ui.kpiPaybackYes : ui.kpiPaybackNo}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.payback.lowestBreakevenWage !== null
                    ? ui.kpiBreakevenWageSub(formatMoney(result.payback.lowestBreakevenWage))
                    : '-'}
                </div>
              </div>
            </div>

            {/* 4-Mode Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Users className="w-4 h-4 text-brand-500" />
                  <span>{ui.comparisonTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {ui.comparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colOption}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colCycle}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colBaseFee}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colExtraFee}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colAnnualCash}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colMonthlyAvg}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colSavedHours}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTimeValue}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colNetBenefit}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colBreakevenWage}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.optionList.map(opt => {
                      const isCheapestReg = opt.id === result.cheapestRegularOption
                      const isHighestTime = opt.id === result.highestTimeValueOption
                      const isBestNet = opt.id === result.bestNetBenefitOption
                      const extraTotal = opt.boardLodgingCost + opt.agencyCost + opt.holidayCost
                      return (
                        <tr
                          key={opt.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                        >
                          <td className="py-2.5 px-3 text-xs font-semibold text-gray-900 dark:text-gray-100">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{ui.optionNames[opt.id]}</span>
                              {isCheapestReg && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px]">
                                  {ui.badgeCheapestRegular}
                                </span>
                              )}
                              {isHighestTime && (
                                <span className="px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 text-[10px]">
                                  {ui.badgeHighestTime}
                                </span>
                              )}
                              {isBestNet && opt.netBenefit > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px]">
                                  {ui.badgeBestNet}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-normal text-gray-400 mt-0.5">
                              {ui.optionDesc[opt.id]}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            {opt.serviceMonths} {ui.monthsUnit}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            ¥{formatMoney(opt.baseServiceCost)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            ¥{formatMoney(extraTotal)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs font-bold text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(opt.annualCashCost)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            ¥{formatMoney(opt.effectiveMonthlyCost)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            {opt.savedAnnualHours} {ui.hoursUnit}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-brand-600 dark:text-brand-400">
                            ¥{formatMoney(opt.timeSavedValue)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono text-xs font-semibold ${
                              opt.netBenefit >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatSignedMoney(opt.netBenefit)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            {opt.breakevenPersonalWage !== null
                              ? `¥${formatMoney(opt.breakevenPersonalWage)}/h`
                              : '-'}
                          </td>
                        </tr>
                      )
                    })}

                    {/* DIY Baseline Row */}
                    <tr className="bg-gray-50/80 dark:bg-gray-950/60">
                      <td className="py-2.5 px-3 text-xs font-semibold text-gray-700 dark:text-gray-300">
                        <div>{ui.diyRowLabel}</div>
                        <div className="text-[10px] font-normal text-gray-400 mt-0.5">
                          {ui.diyRowNote}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500">
                        12 {ui.monthsUnit}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500">¥0</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500">¥0</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-bold text-gray-700 dark:text-gray-300">
                        ¥0
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500">¥0</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-rose-600 dark:text-rose-400">
                        -{result.payback.diyAnnualHours} {ui.hoursUnit}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-rose-600 dark:text-rose-400">
                        -¥{formatMoney(result.payback.diyTimeValue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500">-</td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500">-</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Crossover Points & Sensitivity Tables + Payback Card */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  <span>{ui.crossoverTitle}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                    {ui.crossoverFreqLabel}:{' '}
                    <strong className="font-mono">
                      {result.crossover.breakevenWeeklyCleanings !== null
                        ? `${result.crossover.breakevenWeeklyCleanings} ${ui.timesPerWeekUnit}`
                        : ui.crossoverNotReached}
                    </strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-300">
                    {ui.crossoverAreaLabel}:{' '}
                    <strong className="font-mono">
                      {result.crossover.breakevenAreaSqm !== null
                        ? `${result.crossover.breakevenAreaSqm} ${ui.sqmUnit}`
                        : ui.crossoverNotReached}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Area Sensitivity */}
                <div className="space-y-2">
                  <div>
                    <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.areaTableTitle}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.areaTableDesc}
                    </p>
                  </div>
                  <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-950/60 border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 px-2.5 text-left font-medium">{ui.colArea}</th>
                          <th className="py-2 px-2.5 text-right font-medium">{ui.colEstHours}</th>
                          <th className="py-2 px-2.5 text-right font-medium">{ui.colHourlyCost}</th>
                          <th className="py-2 px-2.5 text-right font-medium">{ui.colMonthlyCost}</th>
                          <th className="py-2 px-2.5 text-center font-medium">{ui.colOvertakeTag}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {result.crossover.areaSensitivity.map(row => (
                          <tr
                            key={row.areaSqm}
                            className={
                              row.isCurrent
                                ? 'bg-brand-50/60 dark:bg-brand-950/30 font-medium'
                                : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                            }
                          >
                            <td className="py-2 px-2.5 font-mono text-gray-900 dark:text-gray-100">
                              {row.areaSqm} {ui.sqmUnit}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                              {row.estimatedHoursPerVisit} {ui.hoursUnit}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-800 dark:text-gray-200">
                              ¥{formatMoney(row.hourlyAnnualCost)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-800 dark:text-gray-200">
                              ¥{formatMoney(row.monthlyAnnualCost)}
                            </td>
                            <td className="py-2 px-2.5 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                                  row.monthlyOvertakesHourly
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                                }`}
                              >
                                {row.monthlyOvertakesHourly ? ui.tagMonthlyWins : ui.tagHourlyWins}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Frequency Sensitivity */}
                <div className="space-y-2">
                  <div>
                    <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.freqTableTitle}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.freqTableDesc}
                    </p>
                  </div>
                  <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-950/60 border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 px-2.5 text-left font-medium">{ui.colFreq}</th>
                          <th className="py-2 px-2.5 text-right font-medium">{ui.colHourlyCost}</th>
                          <th className="py-2 px-2.5 text-right font-medium">{ui.colMonthlyCost}</th>
                          <th className="py-2 px-2.5 text-right font-medium">{ui.colNannyCost}</th>
                          <th className="py-2 px-2.5 text-center font-medium">{ui.colBestPick}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {result.crossover.frequencySensitivity.map(row => (
                          <tr
                            key={row.weeklyCleanings}
                            className={
                              row.isCurrent
                                ? 'bg-brand-50/60 dark:bg-brand-950/30 font-medium'
                                : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                            }
                          >
                            <td className="py-2 px-2.5 font-mono text-gray-900 dark:text-gray-100">
                              {row.weeklyCleanings} {ui.timesPerWeekUnit}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-800 dark:text-gray-200">
                              ¥{formatMoney(row.hourlyAnnualCost)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-800 dark:text-gray-200">
                              ¥{formatMoney(row.monthlyAnnualCost)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                              ¥{formatMoney(row.nannyAnnualCost)}
                            </td>
                            <td className="py-2 px-2.5 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${
                                  row.cheapestRegular === 'monthly'
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                    : row.cheapestRegular === 'nanny'
                                    ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                                    : 'bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300'
                                }`}
                              >
                                {ui.optionShortNames[row.cheapestRegular]}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Payback Card */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Calculator className="w-4 h-4 text-brand-500" />
                <span>{ui.paybackCardTitle}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/60 dark:bg-gray-950/40">
                  <div className="text-gray-500 dark:text-gray-400">{ui.paybackDiyCostLabel}</div>
                  <div className="mt-1 text-base font-mono font-bold text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(result.payback.diyTimeValue)}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    {result.payback.diyAnnualHours} {ui.hoursUnit}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/60 dark:bg-gray-950/40">
                  <div className="text-gray-500 dark:text-gray-400">
                    {ui.paybackBestOptionLabel}
                  </div>
                  <div className="mt-1 text-base font-bold text-brand-600 dark:text-brand-400">
                    {ui.optionShortNames[result.payback.bestRegularOption]}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    ¥{formatMoney(result.payback.bestRegularCashCost)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/60 dark:bg-gray-950/40">
                  <div className="text-gray-500 dark:text-gray-400">{ui.paybackNetDiffLabel}</div>
                  <div
                    className={`mt-1 text-base font-mono font-bold ${
                      result.payback.bestRegularNetBenefit >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {formatSignedMoney(result.payback.bestRegularNetBenefit)}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    ¥{formatMoney(result.payback.bestRegularTimeSavedValue)}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/60 dark:bg-gray-950/40">
                  <div className="text-gray-500 dark:text-gray-400">{ui.paybackMinWageLabel}</div>
                  <div className="mt-1 text-base font-mono font-bold text-gray-900 dark:text-gray-100">
                    {result.payback.lowestBreakevenWage !== null
                      ? `¥${formatMoney(result.payback.lowestBreakevenWage)}/h`
                      : '-'}
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    {result.payback.lowestBreakevenWageRegular
                      ? ui.optionShortNames[result.payback.lowestBreakevenWageRegular]
                      : '-'}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 bg-gray-50/60 dark:bg-gray-950/40">
                  <div className="text-gray-500 dark:text-gray-400">
                    {ui.paybackCurrentWageLabel}
                  </div>
                  <div className="mt-1 text-base font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    ¥{formatMoney(result.personalHourlyWage)}/h
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    <span>
                      {result.payback.hiringPaysBack ? ui.kpiPaybackYes : ui.kpiPaybackNo}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              {ui.disclaimer}
            </p>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
