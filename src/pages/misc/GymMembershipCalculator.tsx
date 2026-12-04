import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  LOW_ADHERENCE_THRESHOLD_PCT,
  MAX_ADHERENCE_PCT,
  MAX_ANNUAL_CARD_PRICE,
  MAX_COMMUTE_FARE_PER_VISIT,
  MAX_COMMUTE_MINUTES_PER_VISIT,
  MAX_DROP_IN_PRICE,
  MAX_HOME_EQUIPMENT_UPFRONT,
  MAX_HOME_MONTHLY_CONSUMABLES,
  MAX_HOURLY_TIME_VALUE,
  MAX_MONTHLY_CARD_PRICE,
  MAX_OUTDOOR_ANNUAL_GEAR,
  MAX_WEEKLY_VISITS,
  calculateGymMembership,
  type AdviceMode,
  type GymMembershipErrorCode,
  type GymMembershipInput,
  type GymMembershipResult,
  type PlanId,
  type ThreeYearCurvePoint,
} from '../../lib/gymMembershipCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Dumbbell,
  Footprints,
  Home,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Train,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: GymMembershipInput
  label: Record<Language, string>
}

const DEFAULT_INPUT: GymMembershipInput = {
  annualCardPrice: '2400',
  monthlyCardPrice: '280',
  dropInPrice: '50',
  plannedWeeklyVisits: '3',
  adherenceRatePct: '70',
  homeEquipmentUpfront: '1800',
  homeMonthlyConsumables: '40',
  outdoorAnnualGearCost: '900',
  commuteMinutesPerVisit: '30',
  commuteFarePerVisit: '6',
  hourlyTimeValue: '0',
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'balanced',
    input: DEFAULT_INPUT,
    label: {
      'zh-CN': '常规对比 (3次/周·70%)',
      'en-US': 'Standard (3x/wk · 70%)',
      'ja-JP': '標準比較 (週3回・70%)',
    },
  },
  {
    id: 'high-adherence-annual',
    input: {
      annualCardPrice: '1200',
      monthlyCardPrice: '220',
      dropInPrice: '50',
      plannedWeeklyVisits: '4',
      adherenceRatePct: '90',
      homeEquipmentUpfront: '3000',
      homeMonthlyConsumables: '60',
      outdoorAnnualGearCost: '1500',
      commuteMinutesPerVisit: '10',
      commuteFarePerVisit: '0',
      hourlyTimeValue: '0',
    },
    label: {
      'zh-CN': '高坚持率年卡最划算',
      'en-US': 'High Adherence (Annual)',
      'ja-JP': '高継続率（年会員有利）',
    },
  },
  {
    id: 'low-adherence-dropin',
    input: {
      annualCardPrice: '2400',
      monthlyCardPrice: '280',
      dropInPrice: '45',
      plannedWeeklyVisits: '2',
      adherenceRatePct: '20',
      homeEquipmentUpfront: '2000',
      homeMonthlyConsumables: '50',
      outdoorAnnualGearCost: '1200',
      commuteMinutesPerVisit: '25',
      commuteFarePerVisit: '4',
      hourlyTimeValue: '0',
    },
    label: {
      'zh-CN': '低坚持率次卡最划算',
      'en-US': 'Low Adherence (Drop-in)',
      'ja-JP': '低継続率（都度払い有利）',
    },
  },
  {
    id: 'home-winner',
    input: {
      annualCardPrice: '2400',
      monthlyCardPrice: '280',
      dropInPrice: '50',
      plannedWeeklyVisits: '3',
      adherenceRatePct: '80',
      homeEquipmentUpfront: '600',
      homeMonthlyConsumables: '20',
      outdoorAnnualGearCost: '1000',
      commuteMinutesPerVisit: '30',
      commuteFarePerVisit: '6',
      hourlyTimeValue: '0',
    },
    label: {
      'zh-CN': '居家健身胜出',
      'en-US': 'Home Workout Wins',
      'ja-JP': '宅トレ有利',
    },
  },
  {
    id: 'commute-reversal',
    input: {
      annualCardPrice: '1800',
      monthlyCardPrice: '240',
      dropInPrice: '50',
      plannedWeeklyVisits: '3',
      adherenceRatePct: '85',
      homeEquipmentUpfront: '2000',
      homeMonthlyConsumables: '40',
      outdoorAnnualGearCost: '2600',
      commuteMinutesPerVisit: '40',
      commuteFarePerVisit: '10',
      hourlyTimeValue: '40',
    },
    label: {
      'zh-CN': '通勤成本反转结论',
      'en-US': 'Commute Cost Reversal',
      'ja-JP': '通勤コスト逆転',
    },
  },
  {
    id: 'zero-adherence',
    input: {
      ...DEFAULT_INPUT,
      adherenceRatePct: '0',
    },
    label: {
      'zh-CN': '坚持率为 0%',
      'en-US': '0% Adherence',
      'ja-JP': '継続率 0%',
    },
  },
]

const WEEKLY_VISIT_CHIPS = ['1', '2', '3', '4', '5']
const ADHERENCE_CHIPS = ['0', '30', '50', '70', '90', '100']
const HOURLY_VALUE_CHIPS = ['0', '30', '50', '100']

interface UiCopy {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyReport: string
  gymSectionTitle: string
  frequencySectionTitle: string
  homeOutdoorSectionTitle: string
  commuteSectionTitle: string

  annualCardLabel: string
  monthlyCardLabel: string
  dropInLabel: string
  weeklyVisitsLabel: string
  adherenceLabel: string
  homeUpfrontLabel: string
  homeConsumablesLabel: string
  outdoorGearLabel: string
  commuteMinutesLabel: string
  commuteFareLabel: string
  hourlyValueLabel: string

  currencyUnit: string
  unitPerYear: string
  unitPerMonth: string
  unitPerVisit: string
  unitVisitsPerYear: string
  unitMinutes: string
  unitHours: string
  unitMonths: string

  attendanceSummary: (planned: string, actual: string, monthly: string) => string
  commuteSummary: (fare: string, hours: string, timeCost: string) => string

  planNames: Record<PlanId, string>
  planShortNames: Record<PlanId, string>
  bestGymBadge: string
  bestYear1Badge: string
  bestThreeYearBadge: string

  verdictGymBest: (plan: string, cost: string) => string
  verdictOverallBest: (plan: string, year1: string, threeYrAvg: string) => string
  verdictZeroAdherence: string
  commuteReversalAlert: (withoutPlan: string, withPlan: string, commuteCost: string) => string

  comparisonTableTitle: string
  thPlan: string
  thBaseCost: string
  thCommuteCost: string
  thYear1Total: string
  thThreeYearAvg: string
  thEffectivePerVisit: string
  thBasePerVisit: string
  zeroVisitsTag: string

  breakevenTitle: string
  breakevenAnnualDropInLabel: string
  breakevenAnnualDropInValue: (visits: number, pct: string | null) => string
  breakevenAnnualMonthlyLabel: string
  breakevenAnnualMonthlyValue: (months: string) => string
  breakevenMonthlyDropInLabel: string
  breakevenMonthlyDropInValue: (visits: number, pct: string | null) => string
  homePaybackLabel: string
  homePaybackValue: (months: string | null) => string
  neverBreakeven: string

  curveTitle: string
  curveSubtitle: string
  curveYAxis: string
  curveYearTick: (month: number) => string
  curvePaybackLabel: (months: string) => string

  sensitivityTitle: string
  sensitivitySubtitle: (plannedAnnual: string) => string
  thAdherence: string
  thAnnualVisits: string
  thBestGym: string
  thBestOverall: string
  currentTag: string

  adviceTitle: string
  adviceHeadlines: Record<AdviceMode, string>
  adviceDescriptions: Record<AdviceMode, (d: GymMembershipResult, bestName: string) => string>
  lowAdherenceWarning: (pct: string, thresholdVisits: number | null) => string
  trialMonthReminderTitle: string
  trialMonthReminderBody: string
  beginnerStartTitle: string
  beginnerStartBody: string
  disclaimer: string

  errors: Record<GymMembershipErrorCode, string>
  report: {
    title: string
    inputs: string
    plans: string
    breakeven: string
    disclaimer: string
  }
}

const COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '快捷场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyReport: '复制对比报告',
    gymSectionTitle: '健身房卡种报价',
    frequencySectionTitle: '训练频率与坚持率',
    homeOutdoorSectionTitle: '居家健身与户外跑步投入',
    commuteSectionTitle: '健身房通勤耗时与交通费',

    annualCardLabel: '年卡价格（元/年）',
    monthlyCardLabel: '月卡价格（元/月）',
    dropInLabel: '次卡单价（元/次）',
    weeklyVisitsLabel: '预计每周去几次（次/周）',
    adherenceLabel: '坚持率：实际能去的比例（0–100%）',
    homeUpfrontLabel: '居家健身一次性器械投入（元）',
    homeConsumablesLabel: '居家月均耗材与补充费用（元/月）',
    outdoorGearLabel: '户外跑步装备年均成本（跑鞋/服饰等，元/年）',
    commuteMinutesLabel: '健身房通勤单次往返耗时（分钟/次）',
    commuteFareLabel: '健身房通勤单次往返交通费（元/次）',
    hourlyValueLabel: '通勤时间价值（可选时薪，0=仅算现金，元/小时）',

    currencyUnit: '元',
    unitPerYear: '元/年',
    unitPerMonth: '元/月',
    unitPerVisit: '元/次',
    unitVisitsPerYear: '次/年',
    unitMinutes: '分钟',
    unitHours: '小时',
    unitMonths: '个月',

    attendanceSummary: (planned, actual, monthly) =>
      `按全年 52 周估算：计划去 ${planned} 次/年，按坚持率折算实际去 ${actual} 次/年（约 ${monthly} 次/月）。`,
    commuteSummary: (fare, hours, timeCost) =>
      `健身房年通勤交通费约 ${fare} 元，年往返耗时约 ${hours} 小时（折算时间成本 ${timeCost} 元/年）。`,

    planNames: {
      gym_annual: '健身房年卡',
      gym_monthly: '健身房月卡（12个月）',
      gym_dropin: '健身房次卡（按次付费）',
      home: '居家健身',
      outdoor: '户外跑步',
    },
    planShortNames: {
      gym_annual: '年卡',
      gym_monthly: '月卡',
      gym_dropin: '次卡',
      home: '居家',
      outdoor: '户外跑',
    },
    bestGymBadge: '健身房最优',
    bestYear1Badge: '首年最划算',
    bestThreeYearBadge: '3年年均最优',

    verdictGymBest: (plan, cost) => `健身房内部最划算：${plan}（首年 ${cost} 元）`,
    verdictOverallBest: (plan, year1, threeYrAvg) =>
      `全 5 方案首年最划算：${plan}（首年 ${year1} 元，3 年折合 ${threeYrAvg} 元/年）`,
    verdictZeroAdherence:
      '当前实际去馆次数为 0 次/年：年卡与月卡将 100% 沉没浪费，请勿提前办长期卡！',
    commuteReversalAlert: (withoutPlan, withPlan, commuteCost) =>
      `通勤成本反转结论：不含通勤时「${withoutPlan}」最划算，计入每年 ${commuteCost} 元通勤交通与时间成本后，「${withPlan}」反超成为更优方案。`,

    comparisonTableTitle: '5 种健身方案年度与单次成本对比',
    thPlan: '方案',
    thBaseCost: '卡费/装备（首年）',
    thCommuteCost: '年通勤成本',
    thYear1Total: '首年总成本',
    thThreeYearAvg: '3年折合年均',
    thEffectivePerVisit: '实际单次成本',
    thBasePerVisit: '纯会费/装备单次',
    zeroVisitsTag: '—（0 次）',

    breakevenTitle: '回本阈值与优劣临界点',
    breakevenAnnualDropInLabel: '年卡「回本」最低去馆次数（vs 次卡）',
    breakevenAnnualDropInValue: (visits, pct) =>
      pct !== null
        ? `${visits} 次/年（对应坚持率 ≥ ${pct}%）`
        : `${visits} 次/年`,
    breakevenAnnualMonthlyLabel: '年卡「回本」最低使用月数（vs 月卡）',
    breakevenAnnualMonthlyValue: months => `${months} 个月/年`,
    breakevenMonthlyDropInLabel: '连续月卡回本最低去馆次数（vs 次卡）',
    breakevenMonthlyDropInValue: (visits, pct) =>
      pct !== null
        ? `${visits} 次/年（对应坚持率 ≥ ${pct}%）`
        : `${visits} 次/年`,
    homePaybackLabel: '居家健身 3 年内超越健身房年卡拐点',
    homePaybackValue: months =>
      months !== null
        ? months === '0'
          ? '第 0 个月起即更省钱'
          : `约第 ${months} 个月回本反超`
        : '3 年内未反超（或年卡更低）',
    neverBreakeven: '当前单价下无法回本',

    curveTitle: '居家 vs 健身房 3 年累计总成本对比曲线（0–36 个月）',
    curveSubtitle: '居家健身前期买器械较高、后续仅耗材；健身房年卡与通勤成本随时间线性累计',
    curveYAxis: '累计总成本（元）',
    curveYearTick: m => (m === 0 ? '起点' : `第${m}月`),
    curvePaybackLabel: m => `居家反超点 (${m}月)`,

    sensitivityTitle: '不同坚持率下的方案优劣临界点对照',
    sensitivitySubtitle: plannedAnnual =>
      `基于计划每年去 ${plannedAnnual} 次，观察坚持率从 0% 到 100% 时各方案首年总成本与单次成本变化`,
    thAdherence: '坚持率',
    thAnnualVisits: '实际次数/年',
    thBestGym: '健身房最优',
    thBestOverall: '全方案最优',
    currentTag: '当前',

    adviceTitle: '决策建议与避坑提醒',
    adviceHeadlines: {
      zero_adherence: '当前预计 0 次到馆：强烈建议先用免费居家/户外热身，别办任何付费会员卡',
      commute_reversed: '通勤成本已反转结论：家门口或居家训练的隐性性价比更高',
      home_or_outdoor_best: '低固定成本或零通勤方案胜出，避免健身房沉没成本风险',
      dropin_best: '坚持率偏低或频率不高：按次付费（次卡）能帮你躲开“办卡不去的税”',
      monthly_best: '月卡折算低于年卡或适合过渡观察，保持灵活更稳妥',
      annual_best: '高频且高坚持率下年卡单次成本最低，确认场馆便利性后再锁定',
    },
    adviceDescriptions: {
      zero_adherence: () =>
        '当实际去馆次数为 0 时，年卡和月卡会变成纯浪费。建议先从楼下快走、跑步或居家徒手训练坚持 4 周以上，再考虑付费方案。',
      commute_reversed: (d, bestName) =>
        `纯看会费似乎健身房很划算，但计入每年 ${d.annualCommuteTotalCost.toFixed(0)} 元交通与时间成本后，${bestName} 综合成本更低。`,
      home_or_outdoor_best: (d, bestName) =>
        `当前参数下「${bestName}」首年与长期性价比更占优（实际去馆 ${d.actualAnnualVisits} 次/年）。零通勤阻力也更容易长期坚持。`,
      dropin_best: (d) =>
        `当前实际仅去 ${d.actualAnnualVisits} 次/年，低于年卡回本门槛，选择次卡可按实际出勤付费，避免提前掏空年费。`,
      monthly_best: (d) =>
        `当前年卡定价高于 12 个月月卡总和（或灵活性优先），建议先按月付费，随时根据出勤状态调整。`,
      annual_best: (d) =>
        `按当前 ${d.adherenceRatePct}% 坚持率（约 ${d.actualAnnualVisits} 次/年），健身房年卡折合单次成本最低。`,
    },
    lowAdherenceWarning: (pct, thresholdVisits) =>
      thresholdVisits !== null
        ? `坚持率偏低提醒：当前坚持率 ${pct}% 低于阈值，且年卡需至少去 ${thresholdVisits} 次/年才回本，建议优先选择次卡或月卡，不要直接买年卡。`
        : `坚持率偏低提醒：当前坚持率 ${pct}% 低于 ${LOW_ADHERENCE_THRESHOLD_PCT}%，建议优先次卡或月卡，避免年卡沉没成本。`,
    trialMonthReminderTitle: '年卡购买前先试用月卡提醒',
    trialMonthReminderBody:
      '即使算出来年卡最划算，也建议先买 1 个月月卡或体验次卡实测 4 周：验证下班后的真实出勤率、高峰期器械排队情况和通勤疲惫感，确认能稳定每周到馆后再转年卡。',
    beginnerStartTitle: '新手从居家/户外起步建议',
    beginnerStartBody:
      '健身新手前 1–2 个月习惯尚未稳固，最容易高估坚持率。建议先用一对可调哑铃/瑜伽垫（居家）或一双跑鞋（户外）建立每周 3 次的习惯，稳定后再升级器械或办健身房卡。',
    disclaimer:
      '※ 以上测算基于您输入的费用与出勤估算，未计入私教课、泳池/团课附加价值或二手器械残值，结果仅供参考，请结合自身训练偏好理性决策。',

    errors: {
      empty_annual_card: '请输入健身房年卡价格（可填 0）。',
      invalid_annual_card: '年卡价格必须是有效数字。',
      negative_annual_card: '年卡价格不能为负数。',
      annual_card_out_of_range: `年卡价格不能超过 ${MAX_ANNUAL_CARD_PRICE} 元。`,
      empty_monthly_card: '请输入健身房月卡价格（可填 0）。',
      invalid_monthly_card: '月卡价格必须是有效数字。',
      negative_monthly_card: '月卡价格不能为负数。',
      monthly_card_out_of_range: `月卡价格不能超过 ${MAX_MONTHLY_CARD_PRICE} 元。`,
      empty_drop_in: '请输入健身房次卡单价（可填 0）。',
      invalid_drop_in: '次卡单价必须是有效数字。',
      negative_drop_in: '次卡单价不能为负数。',
      drop_in_out_of_range: `次卡单价不能超过 ${MAX_DROP_IN_PRICE} 元。`,
      empty_weekly_visits: '请输入预计每周去几次（0–21）。',
      invalid_weekly_visits: '每周计划次数必须是有效数字。',
      negative_weekly_visits: '每周计划次数不能为负数。',
      weekly_visits_out_of_range: `每周计划次数不能超过 ${MAX_WEEKLY_VISITS} 次。`,
      empty_adherence_rate: '请输入坚持率（0–100%）。',
      invalid_adherence_rate: '坚持率必须是 0–100 之间的有效数字。',
      negative_adherence_rate: '坚持率不能为负数。',
      adherence_rate_out_of_range: `坚持率不能超过 ${MAX_ADHERENCE_PCT}%。`,
      empty_home_upfront: '请输入居家一次性器械投入（可填 0）。',
      invalid_home_upfront: '居家一次性投入必须是有效数字。',
      negative_home_upfront: '居家一次性投入不能为负数。',
      home_upfront_out_of_range: `居家一次性投入不能超过 ${MAX_HOME_EQUIPMENT_UPFRONT} 元。`,
      empty_home_consumables: '请输入居家月均耗材费用（可填 0）。',
      invalid_home_consumables: '居家月均耗材必须是有效数字。',
      negative_home_consumables: '居家月均耗材不能为负数。',
      home_consumables_out_of_range: `居家月均耗材不能超过 ${MAX_HOME_MONTHLY_CONSUMABLES} 元。`,
      empty_outdoor_gear: '请输入户外跑步装备年均成本（可填 0）。',
      invalid_outdoor_gear: '户外装备年均成本必须是有效数字。',
      negative_outdoor_gear: '户外装备年均成本不能为负数。',
      outdoor_gear_out_of_range: `户外装备年均成本不能超过 ${MAX_OUTDOOR_ANNUAL_GEAR} 元。`,
      empty_commute_minutes: '请输入通勤单次往返耗时（可填 0）。',
      invalid_commute_minutes: '通勤耗时必须是有效数字。',
      negative_commute_minutes: '通勤耗时不能为负数。',
      commute_minutes_out_of_range: `通勤单次耗时不能超过 ${MAX_COMMUTE_MINUTES_PER_VISIT} 分钟。`,
      empty_commute_fare: '请输入通勤单次交通费（可填 0）。',
      invalid_commute_fare: '通勤交通费必须是有效数字。',
      negative_commute_fare: '通勤交通费不能为负数。',
      commute_fare_out_of_range: `通勤单次交通费不能超过 ${MAX_COMMUTE_FARE_PER_VISIT} 元。`,
      empty_hourly_value: '请输入时间价值时薪（可填 0）。',
      invalid_hourly_value: '时间价值时薪必须是有效数字。',
      negative_hourly_value: '时间价值时薪不能为负数。',
      hourly_value_out_of_range: `时间价值时薪不能超过 ${MAX_HOURLY_TIME_VALUE} 元/小时。`,
    },
    report: {
      title: '健身会员性价比对比报告',
      inputs: '输入参数',
      plans: '各方案成本明细',
      breakeven: '回本阈值与临界点',
      disclaimer: '以上结果仅供参考，请结合个人习惯理性选择。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Scenarios',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',
    gymSectionTitle: 'Gym Membership Pricing',
    frequencySectionTitle: 'Planned Frequency & Adherence',
    homeOutdoorSectionTitle: 'Home & Outdoor Alternatives',
    commuteSectionTitle: 'Gym Commute Time & Fare',

    annualCardLabel: 'Annual Membership Price (/yr)',
    monthlyCardLabel: 'Monthly Membership Price (/mo)',
    dropInLabel: 'Drop-in / Day Pass Price (/visit)',
    weeklyVisitsLabel: 'Planned Visits per Week',
    adherenceLabel: 'Adherence Rate (% of planned visits actually completed)',
    homeUpfrontLabel: 'Home Equipment Upfront Cost',
    homeConsumablesLabel: 'Home Monthly Consumables',
    outdoorGearLabel: 'Outdoor Running Annual Gear Cost',
    commuteMinutesLabel: 'Round-trip Commute Time per Visit (min)',
    commuteFareLabel: 'Round-trip Commute Fare per Visit',
    hourlyValueLabel: 'Commute Time Value (/hr, 0 = cash only)',

    currencyUnit: '',
    unitPerYear: '/yr',
    unitPerMonth: '/mo',
    unitPerVisit: '/visit',
    unitVisitsPerYear: 'visits/yr',
    unitMinutes: 'min',
    unitHours: 'hrs',
    unitMonths: 'months',

    attendanceSummary: (planned, actual, monthly) =>
      `Based on 52 weeks/yr: ${planned} planned visits/yr → ${actual} actual visits/yr (~${monthly}/mo) after adherence.`,
    commuteSummary: (fare, hours, timeCost) =>
      `Annual gym commute fare: ${fare}; commute time: ${hours} hrs/yr (time value: ${timeCost}/yr).`,

    planNames: {
      gym_annual: 'Gym Annual Pass',
      gym_monthly: 'Gym Monthly Pass (12 mo)',
      gym_dropin: 'Gym Drop-in (Pay per Visit)',
      home: 'Home Workout',
      outdoor: 'Outdoor Running',
    },
    planShortNames: {
      gym_annual: 'Annual',
      gym_monthly: 'Monthly',
      gym_dropin: 'Drop-in',
      home: 'Home',
      outdoor: 'Outdoor',
    },
    bestGymBadge: 'Best Gym Option',
    bestYear1Badge: 'Best Year 1',
    bestThreeYearBadge: 'Best 3-Yr Avg',

    verdictGymBest: (plan, cost) => `Best Gym Option: ${plan} (Year 1: ${cost})`,
    verdictOverallBest: (plan, year1, threeYrAvg) =>
      `Best Overall (Year 1): ${plan} (${year1} in Year 1; ${threeYrAvg}/yr 3-yr avg)`,
    verdictZeroAdherence:
      '0 actual gym visits/year: Annual and monthly passes would be 100% wasted sunk cost. Do not lock into a membership!',
    commuteReversalAlert: (withoutPlan, withPlan, commuteCost) =>
      `Commute Reversal: Without commute, "${withoutPlan}" is cheapest; after adding ${commuteCost}/yr in commute fare & time cost, "${withPlan}" becomes more cost-effective.`,

    comparisonTableTitle: '5-Option Annual & Effective Per-Visit Comparison',
    thPlan: 'Option',
    thBaseCost: 'Fee / Gear (Yr 1)',
    thCommuteCost: 'Annual Commute',
    thYear1Total: 'Year 1 Total',
    thThreeYearAvg: '3-Yr Avg / Yr',
    thEffectivePerVisit: 'Effective / Visit',
    thBasePerVisit: 'Fee-Only / Visit',
    zeroVisitsTag: '— (0 visits)',

    breakevenTitle: 'Breakeven Thresholds & Critical Points',
    breakevenAnnualDropInLabel: 'Min Visits for Annual Pass to Beat Drop-in',
    breakevenAnnualDropInValue: (visits, pct) =>
      pct !== null
        ? `${visits} visits/yr (≥ ${pct}% adherence)`
        : `${visits} visits/yr`,
    breakevenAnnualMonthlyLabel: 'Min Months for Annual Pass to Beat Monthly',
    breakevenAnnualMonthlyValue: months => `${months} months/yr`,
    breakevenMonthlyDropInLabel: 'Min Visits for 12-Mo Monthly Pass to Beat Drop-in',
    breakevenMonthlyDropInValue: (visits, pct) =>
      pct !== null
        ? `${visits} visits/yr (≥ ${pct}% adherence)`
        : `${visits} visits/yr`,
    homePaybackLabel: 'Home vs. Gym Annual 3-Year Crossover',
    homePaybackValue: months =>
      months !== null
        ? months === '0'
          ? 'Cheaper from Month 0'
          : `Breaks even at Month ${months}`
        : 'Does not cross within 36 months',
    neverBreakeven: 'Cannot break even at current pricing',

    curveTitle: 'Home vs. Gym 3-Year Cumulative Cost Curve (0–36 Months)',
    curveSubtitle: 'Home workout front-loads equipment cost with low ongoing spend; gym costs accumulate continuously',
    curveYAxis: 'Cumulative Cost',
    curveYearTick: m => (m === 0 ? 'Start' : `M${m}`),
    curvePaybackLabel: m => `Home Payback (M${m})`,

    sensitivityTitle: 'Adherence Rate Sensitivity & Critical Thresholds',
    sensitivitySubtitle: plannedAnnual =>
      `How Year 1 total cost and per-visit cost shift from 0% to 100% adherence (${plannedAnnual} planned visits/yr)`,
    thAdherence: 'Adherence',
    thAnnualVisits: 'Actual Visits/Yr',
    thBestGym: 'Best Gym',
    thBestOverall: 'Best Overall',
    currentTag: 'Current',

    adviceTitle: 'Recommendations & Buyer Reminders',
    adviceHeadlines: {
      zero_adherence: '0 Actual Visits Projected: Start Free Outdoors/Home Before Paying Anything',
      commute_reversed: 'Commute Cost Flips the Winner: Zero-Commute Training Wins Overall',
      home_or_outdoor_best: 'Low-Fixed-Cost Home or Outdoor Training Leads on Value',
      dropin_best: 'Low Attendance Ahead: Pay-Per-Visit Drop-in Avoids Sunk Membership Loss',
      monthly_best: 'Monthly Pass Beats Annual or Offers Safer Flexibility Right Now',
      annual_best: 'High Consistency Makes the Annual Pass Lowest Cost per Visit',
    },
    adviceDescriptions: {
      zero_adherence: () =>
        'With 0 actual gym visits, any annual or monthly pass is pure sunk cost. Build a 4-week habit via bodyweight workouts or outdoor walks first.',
      commute_reversed: (d, bestName) =>
        `Membership fees alone look competitive, but ${d.annualCommuteTotalCost.toFixed(0)}/yr in commute fare & time cost pushes ${bestName} ahead.`,
      home_or_outdoor_best: (d, bestName) =>
        `At ${d.actualAnnualVisits} visits/yr, ${bestName} delivers the lowest annual cost with zero commute friction.`,
      dropin_best: (d) =>
        `At ${d.actualAnnualVisits} actual visits/yr, you are below the annual-pass breakeven threshold—drop-in passes save money and eliminate lock-in risk.`,
      monthly_best: () =>
        'Monthly pricing is cheaper than 12 months on the annual rate or better suited while testing consistency.',
      annual_best: (d) =>
        `At ${d.adherenceRatePct}% adherence (~${d.actualAnnualVisits} visits/yr), the annual pass achieves the lowest effective cost per session.`,
    },
    lowAdherenceWarning: (pct, thresholdVisits) =>
      thresholdVisits !== null
        ? `Low Adherence Warning: Your ${pct}% adherence is below the threshold; an annual pass needs at least ${thresholdVisits} visits/yr to break even. Choose drop-in or monthly passes instead.`
        : `Low Adherence Warning: Your ${pct}% adherence is below ${LOW_ADHERENCE_THRESHOLD_PCT}%. Prefer drop-in or monthly passes over locking into an annual contract.`,
    trialMonthReminderTitle: 'Try a 1-Month Pass Before Buying Annual',
    trialMonthReminderBody:
      'Even when an annual plan wins on paper, buy a 1-month pass or trial pack first for 4 weeks to verify real evening motivation, peak-hour crowding, and commute fatigue.',
    beginnerStartTitle: 'Beginner Advice: Start at Home or Outdoors',
    beginnerStartBody:
      'Newcomers often overestimate consistency in month one. Build a 3x/week routine with basic home gear or running shoes for 4–8 weeks before committing to big memberships or heavy equipment.',
    disclaimer:
      '* Estimates are for reference only and exclude personal training, pool/class premiums, or used-equipment resale value.',

    errors: {
      empty_annual_card: 'Please enter the annual membership price (0 allowed).',
      invalid_annual_card: 'Annual membership price must be a valid number.',
      negative_annual_card: 'Annual membership price cannot be negative.',
      annual_card_out_of_range: `Annual price cannot exceed ${MAX_ANNUAL_CARD_PRICE}.`,
      empty_monthly_card: 'Please enter the monthly membership price (0 allowed).',
      invalid_monthly_card: 'Monthly membership price must be a valid number.',
      negative_monthly_card: 'Monthly membership price cannot be negative.',
      monthly_card_out_of_range: `Monthly price cannot exceed ${MAX_MONTHLY_CARD_PRICE}.`,
      empty_drop_in: 'Please enter the drop-in price (0 allowed).',
      invalid_drop_in: 'Drop-in price must be a valid number.',
      negative_drop_in: 'Drop-in price cannot be negative.',
      drop_in_out_of_range: `Drop-in price cannot exceed ${MAX_DROP_IN_PRICE}.`,
      empty_weekly_visits: 'Please enter planned visits per week (0–21).',
      invalid_weekly_visits: 'Planned weekly visits must be a valid number.',
      negative_weekly_visits: 'Planned weekly visits cannot be negative.',
      weekly_visits_out_of_range: `Planned weekly visits cannot exceed ${MAX_WEEKLY_VISITS}.`,
      empty_adherence_rate: 'Please enter adherence rate (0–100%).',
      invalid_adherence_rate: 'Adherence rate must be a valid number between 0 and 100.',
      negative_adherence_rate: 'Adherence rate cannot be negative.',
      adherence_rate_out_of_range: `Adherence rate cannot exceed ${MAX_ADHERENCE_PCT}%.`,
      empty_home_upfront: 'Please enter home upfront equipment cost (0 allowed).',
      invalid_home_upfront: 'Home upfront cost must be a valid number.',
      negative_home_upfront: 'Home upfront cost cannot be negative.',
      home_upfront_out_of_range: `Home upfront cost cannot exceed ${MAX_HOME_EQUIPMENT_UPFRONT}.`,
      empty_home_consumables: 'Please enter home monthly consumables cost (0 allowed).',
      invalid_home_consumables: 'Home monthly consumables must be a valid number.',
      negative_home_consumables: 'Home monthly consumables cannot be negative.',
      home_consumables_out_of_range: `Home monthly consumables cannot exceed ${MAX_HOME_MONTHLY_CONSUMABLES}.`,
      empty_outdoor_gear: 'Please enter annual outdoor running gear cost (0 allowed).',
      invalid_outdoor_gear: 'Outdoor annual gear cost must be a valid number.',
      negative_outdoor_gear: 'Outdoor annual gear cost cannot be negative.',
      outdoor_gear_out_of_range: `Outdoor annual gear cost cannot exceed ${MAX_OUTDOOR_ANNUAL_GEAR}.`,
      empty_commute_minutes: 'Please enter round-trip commute minutes per visit (0 allowed).',
      invalid_commute_minutes: 'Commute minutes must be a valid number.',
      negative_commute_minutes: 'Commute minutes cannot be negative.',
      commute_minutes_out_of_range: `Commute minutes cannot exceed ${MAX_COMMUTE_MINUTES_PER_VISIT}.`,
      empty_commute_fare: 'Please enter round-trip commute fare per visit (0 allowed).',
      invalid_commute_fare: 'Commute fare must be a valid number.',
      negative_commute_fare: 'Commute fare cannot be negative.',
      commute_fare_out_of_range: `Commute fare cannot exceed ${MAX_COMMUTE_FARE_PER_VISIT}.`,
      empty_hourly_value: 'Please enter hourly time value (0 allowed).',
      invalid_hourly_value: 'Hourly time value must be a valid number.',
      negative_hourly_value: 'Hourly time value cannot be negative.',
      hourly_value_out_of_range: `Hourly time value cannot exceed ${MAX_HOURLY_TIME_VALUE}.`,
    },
    report: {
      title: 'Gym Membership Cost-Effectiveness Report',
      inputs: 'Inputs',
      plans: 'Plan Cost Breakdown',
      breakeven: 'Breakeven Thresholds',
      disclaimer: 'Results are for reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: 'クイックシナリオ',
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',
    gymSectionTitle: 'ジム料金プラン',
    frequencySectionTitle: '予定頻度・継続率',
    homeOutdoorSectionTitle: '宅トレ・ランニング費用',
    commuteSectionTitle: 'ジム往復の通勤時間・交通費',

    annualCardLabel: '年会員料金（年額）',
    monthlyCardLabel: '月会員料金（月額）',
    dropInLabel: '都度利用（ビジター）料金（1回）',
    weeklyVisitsLabel: '予定回数（回/週）',
    adherenceLabel: '継続率：実際に通える割合（0–100%）',
    homeUpfrontLabel: '宅トレ初期器具代（一括）',
    homeConsumablesLabel: '宅トレ月額消耗品費（プロテイン等）',
    outdoorGearLabel: '屋外ランニング年間ギア費（靴・ウェア）',
    commuteMinutesLabel: 'ジム往復の移動時間（分/回）',
    commuteFareLabel: 'ジム往復の交通費（1回あたり）',
    hourlyValueLabel: '移動時間の時給換算（0=現金のみ）',

    currencyUnit: '円',
    unitPerYear: '円/年',
    unitPerMonth: '円/月',
    unitPerVisit: '円/回',
    unitVisitsPerYear: '回/年',
    unitMinutes: '分',
    unitHours: '時間',
    unitMonths: 'ヶ月',

    attendanceSummary: (planned, actual, monthly) =>
      `年間52週換算：予定 ${planned} 回/年 → 継続率反映後の実利用 ${actual} 回/年（約 ${monthly} 回/月）。`,
    commuteSummary: (fare, hours, timeCost) =>
      `ジム年間交通費：${fare} 円、移動時間：${hours} 時間/年（時間コスト換算：${timeCost} 円/年）。`,

    planNames: {
      gym_annual: 'ジム年会員',
      gym_monthly: 'ジム月会員（12ヶ月）',
      gym_dropin: 'ジム都度払い（回数券）',
      home: '宅トレ（自宅トレーニング）',
      outdoor: '屋外ランニング',
    },
    planShortNames: {
      gym_annual: '年会員',
      gym_monthly: '月会員',
      gym_dropin: '都度払い',
      home: '宅トレ',
      outdoor: '屋外ラン',
    },
    bestGymBadge: 'ジム内最安',
    bestYear1Badge: '初年度最安',
    bestThreeYearBadge: '3年平均最安',

    verdictGymBest: (plan, cost) => `ジム内最安プラン：${plan}（初年度 ${cost} 円）`,
    verdictOverallBest: (plan, year1, threeYrAvg) =>
      `全5プラン初年度最安：${plan}（初年度 ${year1} 円 / 3年平均 ${threeYrAvg} 円/年）`,
    verdictZeroAdherence:
      '実利用回数が年0回です：年会員・月会員は100%無駄になります。長期契約は避けてください！',
    commuteReversalAlert: (withoutPlan, withPlan, commuteCost) =>
      `通勤コストで結論逆転：会費のみでは「${withoutPlan}」が最安ですが、年間 ${commuteCost} 円の交通・時間コストを加えると「${withPlan}」が最有利になります。`,

    comparisonTableTitle: '5つの運動プラン年間＆1回あたりコスト比較',
    thPlan: 'プラン',
    thBaseCost: '会費/ギア（初年度）',
    thCommuteCost: '年間通勤コスト',
    thYear1Total: '初年度合計',
    thThreeYearAvg: '3年平均/年',
    thEffectivePerVisit: '実質1回単価',
    thBasePerVisit: '会費のみ単価',
    zeroVisitsTag: '—（0回）',

    breakevenTitle: '損益分岐点・回本ライン',
    breakevenAnnualDropInLabel: '年会員が都度払いに勝つ最低回数',
    breakevenAnnualDropInValue: (visits, pct) =>
      pct !== null
        ? `${visits} 回/年（継続率 ${pct}% 以上）`
        : `${visits} 回/年`,
    breakevenAnnualMonthlyLabel: '年会員が月会員より安くなる利用月数',
    breakevenAnnualMonthlyValue: months => `${months} ヶ月/年`,
    breakevenMonthlyDropInLabel: '12ヶ月月会員が都度払いに勝つ最低回数',
    breakevenMonthlyDropInValue: (visits, pct) =>
      pct !== null
        ? `${visits} 回/年（継続率 ${pct}% 以上）`
        : `${visits} 回/年`,
    homePaybackLabel: '宅トレがジム年会員を上回る損益分岐',
    homePaybackValue: months =>
      months !== null
        ? months === '0'
          ? '初月から宅トレが有利'
          : `約 ${months} ヶ月目に逆転`
        : '36ヶ月以内には逆転せず',
    neverBreakeven: '現在の単価設定では分岐点なし',

    curveTitle: '宅トレ vs ジム 3年間累計総コスト推移（0〜36ヶ月）',
    curveSubtitle: '宅トレは初期器具投資が先行し以後は維持費のみ、ジムは会費と通勤費が毎月積み上がります',
    curveYAxis: '累計コスト（円）',
    curveYearTick: m => (m === 0 ? '開始' : `${m}ヶ月`),
    curvePaybackLabel: m => `宅トレ分岐点 (${m}ヶ月)`,

    sensitivityTitle: '継続率別の損益分岐シミュレーション',
    sensitivitySubtitle: plannedAnnual =>
      `年間予定 ${plannedAnnual} 回に対し、継続率 0%〜100% での各プラン初年度コストと最有利プランの変化`,
    thAdherence: '継続率',
    thAnnualVisits: '実利用/年',
    thBestGym: 'ジム内最適',
    thBestOverall: '総合最適',
    currentTag: '現在',

    adviceTitle: '意思決定アドバイス・注意点',
    adviceHeadlines: {
      zero_adherence: '実利用0回見込み：まずは無料の屋外・自宅トレーニングから始めましょう',
      commute_reversed: '通勤コストで結論が逆転：移動ゼロの宅トレ・屋外運動が有利です',
      home_or_outdoor_best: '固定費と移動負担が少ない宅トレ・屋外ランがコスパ首位です',
      dropin_best: '継続率が低め・回数少なめ：都度払いで幽霊会員リスクを回避できます',
      monthly_best: '月会員のほうが年会員より割安または柔軟に調整しやすい状態です',
      annual_best: '高い継続率により年会員の1回あたり単価が最も割安になります',
    },
    adviceDescriptions: {
      zero_adherence: () =>
        '実利用が0回の場合、年会員や月会員はすべてサンクコストになります。まず4週間無料で習慣化を試しましょう。',
      commute_reversed: (d, bestName) =>
        `会費単体ではジムが安く見えても、年間 ${d.annualCommuteTotalCost.toFixed(0)} 円の通勤負担を含めると ${bestName} が有利です。`,
      home_or_outdoor_best: (d, bestName) =>
        `年間 ${d.actualAnnualVisits} 回のペースでは、通勤ゼロの「${bestName}」が総合コストで優位です。`,
      dropin_best: (d) =>
        `年間 ${d.actualAnnualVisits} 回では年会員の損益分岐を下回るため、都度払いが最も無駄がありません。`,
      monthly_best: () =>
        '年会員より12ヶ月分の月会員が安い、または継続率の見極め段階として月払いが安全です。',
      annual_best: (d) =>
        `継続率 ${d.adherenceRatePct}%（年 ${d.actualAnnualVisits} 回）なら年会員の1回単価が最安になります。`,
    },
    lowAdherenceWarning: (pct, thresholdVisits) =>
      thresholdVisits !== null
        ? `継続率注意：現在の継続率 ${pct}% は分岐点未満です（年会員は年 ${thresholdVisits} 回以上で元が取れます）。都度払いか月会員を推奨します。`
        : `継続率注意：現在の継続率 ${pct}% は ${LOW_ADHERENCE_THRESHOLD_PCT}% 未満です。都度払いか月会員から試すことをおすすめします。`,
    trialMonthReminderTitle: '年会員契約前に「まず1ヶ月」のお試しを',
    trialMonthReminderBody:
      '試算上は年会員が最安でも、契約前に1ヶ月会員やビジターで4週間試し、仕事終わりの疲労感や混雑状況を実測してから年契約へ移行するのが安全です。',
    beginnerStartTitle: '初心者は宅トレ・屋外ランからのスタートがおすすめ',
    beginnerStartBody:
      '最初の1〜2ヶ月は継続率を高く見積もりがちです。まずは自重・可変式ダンベル・ランニングシューズ等で週3回の習慣を作ってからジム契約や大型器具を検討しましょう。',
    disclaimer:
      '※ 本試算は入力値に基づく参考目安です。パーソナル指導料・プール/スタジオ付加価値・器具売却価格等は含まれません。',

    errors: {
      empty_annual_card: '年会員料金を入力してください（0可）。',
      invalid_annual_card: '年会員料金は有効な数値で入力してください。',
      negative_annual_card: '年会員料金に負の値は指定できません。',
      annual_card_out_of_range: `年会員料金は ${MAX_ANNUAL_CARD_PRICE} 以下にしてください。`,
      empty_monthly_card: '月会員料金を入力してください（0可）。',
      invalid_monthly_card: '月会員料金は有効な数値で入力してください。',
      negative_monthly_card: '月会員料金に負の値は指定できません。',
      monthly_card_out_of_range: `月会員料金は ${MAX_MONTHLY_CARD_PRICE} 以下にしてください。`,
      empty_drop_in: '都度利用料金を入力してください（0可）。',
      invalid_drop_in: '都度利用料金は有効な数値で入力してください。',
      negative_drop_in: '都度利用料金に負の値は指定できません。',
      drop_in_out_of_range: `都度利用料金は ${MAX_DROP_IN_PRICE} 以下にしてください。`,
      empty_weekly_visits: '週あたりの予定回数を入力してください（0〜21）。',
      invalid_weekly_visits: '予定回数は有効な数値で入力してください。',
      negative_weekly_visits: '予定回数に負の値は指定できません。',
      weekly_visits_out_of_range: `予定回数は ${MAX_WEEKLY_VISITS} 以下にしてください。`,
      empty_adherence_rate: '継続率（0〜100%）を入力してください。',
      invalid_adherence_rate: '継続率は 0〜100 の数値で入力してください。',
      negative_adherence_rate: '継続率に負の値は指定できません。',
      adherence_rate_out_of_range: `継続率は ${MAX_ADHERENCE_PCT}% 以下にしてください。`,
      empty_home_upfront: '宅トレ初期器具代を入力してください（0可）。',
      invalid_home_upfront: '初期器具代は有効な数値で入力してください。',
      negative_home_upfront: '初期器具代に負の値は指定できません。',
      home_upfront_out_of_range: `初期器具代は ${MAX_HOME_EQUIPMENT_UPFRONT} 以下にしてください。`,
      empty_home_consumables: '宅トレ月額消耗品費を入力してください（0可）。',
      invalid_home_consumables: '月額消耗品費は有効な数値で入力してください。',
      negative_home_consumables: '月額消耗品費に負の値は指定できません。',
      home_consumables_out_of_range: `月額消耗品費は ${MAX_HOME_MONTHLY_CONSUMABLES} 以下にしてください。`,
      empty_outdoor_gear: '屋外ラン年間ギア費を入力してください（0可）。',
      invalid_outdoor_gear: '年間ギア費は有効な数値で入力してください。',
      negative_outdoor_gear: '年間ギア費に負の値は指定できません。',
      outdoor_gear_out_of_range: `年間ギア費は ${MAX_OUTDOOR_ANNUAL_GEAR} 以下にしてください。`,
      empty_commute_minutes: '往復移動時間（分）を入力してください（0可）。',
      invalid_commute_minutes: '移動時間は有効な数値で入力してください。',
      negative_commute_minutes: '移動時間に負の値は指定できません。',
      commute_minutes_out_of_range: `移動時間は ${MAX_COMMUTE_MINUTES_PER_VISIT} 分以下にしてください。`,
      empty_commute_fare: '往復交通費を入力してください（0可）。',
      invalid_commute_fare: '往復交通費は有効な数値で入力してください。',
      negative_commute_fare: '往復交通費に負の値は指定できません。',
      commute_fare_out_of_range: `往復交通費は ${MAX_COMMUTE_FARE_PER_VISIT} 以下にしてください。`,
      empty_hourly_value: '移動時間の時給換算を入力してください（0可）。',
      invalid_hourly_value: '時給換算は有効な数値で入力してください。',
      negative_hourly_value: '時給換算に負の値は指定できません。',
      hourly_value_out_of_range: `時給換算は ${MAX_HOURLY_TIME_VALUE} 以下にしてください。`,
    },
    report: {
      title: 'ジム会員コスパ比較レポート',
      inputs: '入力条件',
      plans: 'プラン別コスト内訳',
      breakeven: '損益分岐点',
      disclaimer: '本試算は参考目安です。',
    },
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatPerVisit(value: number | null, zeroTag: string): string {
  if (value === null) return zeroTag
  return formatMoney(value)
}

function buildReportText(result: GymMembershipResult, ui: UiCopy): string {
  const unit = ui.currencyUnit ? ` ${ui.currencyUnit}` : ''
  const lines: string[] = [
    `=== ${ui.report.title} ===`,
    '',
    `[${ui.report.inputs}]`,
    `- ${ui.annualCardLabel}: ${formatMoney(result.annualCardPrice)}${unit} | ${ui.monthlyCardLabel}: ${formatMoney(result.monthlyCardPrice)}${unit} | ${ui.dropInLabel}: ${formatMoney(result.dropInPrice)}${unit}`,
    `- ${ui.weeklyVisitsLabel}: ${result.plannedWeeklyVisits} | ${ui.adherenceLabel}: ${result.adherenceRatePct}% (${result.actualAnnualVisits} ${ui.unitVisitsPerYear})`,
    `- ${ui.homeUpfrontLabel}: ${formatMoney(result.homeEquipmentUpfront)}${unit} | ${ui.homeConsumablesLabel}: ${formatMoney(result.homeMonthlyConsumables)}${unit} | ${ui.outdoorGearLabel}: ${formatMoney(result.outdoorAnnualGearCost)}${unit}`,
    `- ${ui.commuteMinutesLabel}: ${result.commuteMinutesPerVisit} ${ui.unitMinutes} | ${ui.commuteFareLabel}: ${formatMoney(result.commuteFarePerVisit)}${unit} | ${ui.hourlyValueLabel}: ${formatMoney(result.hourlyTimeValue)}${unit}`,
    '',
    `[${ui.report.plans}]`,
    ...result.plans.map(
      p =>
        `- ${ui.planNames[p.id]}: Yr1=${formatMoney(p.year1TotalCost)}${unit}, 3YrAvg=${formatMoney(p.threeYearAvgAnnualCost)}${unit}/yr, PerVisit=${formatPerVisit(p.effectiveFullPerVisit, ui.zeroVisitsTag)}`
    ),
    '',
    `[${ui.report.breakeven}]`,
    `- ${ui.breakevenAnnualDropInLabel}: ${
      result.breakevenAnnualVsDropInVisits !== null
        ? ui.breakevenAnnualDropInValue(
            result.breakevenAnnualVsDropInVisits,
            result.breakevenAnnualVsDropInAdherencePct !== null
              ? String(result.breakevenAnnualVsDropInAdherencePct)
              : null
          )
        : ui.neverBreakeven
    }`,
    `- ${ui.breakevenAnnualMonthlyLabel}: ${
      result.breakevenAnnualVsMonthlyMonths !== null
        ? ui.breakevenAnnualMonthlyValue(String(result.breakevenAnnualVsMonthlyMonths))
        : ui.neverBreakeven
    }`,
    `- ${ui.homePaybackLabel}: ${ui.homePaybackValue(
      result.homeVsGymAnnualPaybackMonths !== null
        ? String(result.homeVsGymAnnualPaybackMonths)
        : null
    )}`,
    '',
    ui.report.disclaimer,
  ]
  return lines.join('\n')
}

interface CurveChartProps {
  curve: ThreeYearCurvePoint[]
  paybackMonths: number | null
  ui: UiCopy
}

function ThreeYearCurveChart({ curve, paybackMonths, ui }: CurveChartProps) {
  const width = 680
  const height = 270
  const padLeft = 64
  const padRight = 24
  const padTop = 22
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const maxVal = Math.max(
    100,
    ...curve.flatMap(p => [
      p.homeCumulative,
      p.gymAnnualCumulative,
      p.gymMonthlyCumulative,
      p.gymDropInCumulative,
      p.outdoorCumulative,
    ])
  )
  const yMax = Math.ceil((maxVal * 1.08) / 100) * 100

  const toX = (month: number) => padLeft + (month / 36) * innerW
  const toY = (val: number) => padTop + innerH - (val / yMax) * innerH

  const toPolyline = (pick: (p: ThreeYearCurvePoint) => number) =>
    curve.map(p => `${toX(p.month).toFixed(1)},${toY(pick(p)).toFixed(1)}`).join(' ')

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(r * yMax))
  const xTicks = [0, 6, 12, 18, 24, 30, 36]

  const showPayback =
    paybackMonths !== null && paybackMonths > 0 && paybackMonths <= 36

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[360px] h-auto select-none"
        role="img"
        aria-label={ui.curveYAxis}
      >
        {yTicks.map((val, idx) => {
          const y = toY(val)
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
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

        {showPayback && paybackMonths !== null && (
          <g>
            <line
              x1={toX(paybackMonths)}
              y1={padTop}
              x2={toX(paybackMonths)}
              y2={padTop + innerH}
              stroke="#10b981"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text
              x={Math.min(width - padRight - 4, toX(paybackMonths) + 4)}
              y={padTop + 12}
              className="fill-emerald-600 dark:fill-emerald-400 text-[10px] font-medium"
            >
              {ui.curvePaybackLabel(String(paybackMonths))}
            </text>
          </g>
        )}

        {xTicks.map(m => (
          <text
            key={m}
            x={toX(m)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {ui.curveYearTick(m)}
          </text>
        ))}

        <polyline
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="5 4"
          strokeLinejoin="round"
          points={toPolyline(p => p.gymMonthlyCumulative)}
        />
        <polyline
          fill="none"
          stroke="#ec4899"
          strokeWidth="2"
          strokeDasharray="2 4"
          strokeLinejoin="round"
          points={toPolyline(p => p.gymDropInCumulative)}
        />
        <polyline
          fill="none"
          stroke="#06b6d4"
          strokeWidth="2"
          strokeLinejoin="round"
          points={toPolyline(p => p.outdoorCumulative)}
        />
        <polyline
          fill="none"
          stroke="#6366f1"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={toPolyline(p => p.gymAnnualCumulative)}
        />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={toPolyline(p => p.homeCumulative)}
        />

        {curve.map(p => (
          <g key={p.month}>
            <circle cx={toX(p.month)} cy={toY(p.homeCumulative)} r={3} fill="#10b981" />
            <circle cx={toX(p.month)} cy={toY(p.gymAnnualCumulative)} r={3} fill="#6366f1" />
          </g>
        ))}
      </svg>
    </div>
  )
}

export default function GymMembershipCalculator() {
  const { language } = useI18n()
  const ui = COPY[language]

  const [input, setInput] = useState<GymMembershipInput>(DEFAULT_INPUT)
  const outcome = useMemo(() => calculateGymMembership(input), [input])

  const updateField = (key: keyof GymMembershipInput, value: string) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const handleReset = () => setInput(DEFAULT_INPUT)

  const handleClear = () =>
    setInput({
      annualCardPrice: '',
      monthlyCardPrice: '',
      dropInPrice: '',
      plannedWeeklyVisits: '',
      adherenceRatePct: '',
      homeEquipmentUpfront: '',
      homeMonthlyConsumables: '',
      outdoorAnnualGearCost: '',
      commuteMinutesPerVisit: '',
      commuteFarePerVisit: '',
      hourlyTimeValue: '',
    })

  const reportText = useMemo(() => {
    if (!outcome.ok) return ''
    return buildReportText(outcome.data, ui)
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Preset & Actions Bar */}
        <div className="card p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {outcome.ok && <CopyButton text={reportText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clearBtn}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput(preset.input)}
                className="px-2.5 py-1 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gym Membership Pricing + Frequency */}
          <div className="card p-5 space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Dumbbell className="w-4 h-4 text-indigo-500" />
                <h2>{ui.gymSectionTitle}</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.annualCardLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_ANNUAL_CARD_PRICE}
                    step="50"
                    value={input.annualCardPrice}
                    onChange={e => updateField('annualCardPrice', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.monthlyCardLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_MONTHLY_CARD_PRICE}
                    step="10"
                    value={input.monthlyCardPrice}
                    onChange={e => updateField('monthlyCardPrice', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.dropInLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_DROP_IN_PRICE}
                    step="5"
                    value={input.dropInPrice}
                    onChange={e => updateField('dropInPrice', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 dark:border-gray-800 pt-4 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <h2>{ui.frequencySectionTitle}</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.weeklyVisitsLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_WEEKLY_VISITS}
                    step="0.5"
                    value={input.plannedWeeklyVisits}
                    onChange={e => updateField('plannedWeeklyVisits', e.target.value)}
                    className="input w-full font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {WEEKLY_VISIT_CHIPS.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateField('plannedWeeklyVisits', v)}
                        className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                          input.plannedWeeklyVisits === v
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.adherenceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_ADHERENCE_PCT}
                    step="5"
                    value={input.adherenceRatePct}
                    onChange={e => updateField('adherenceRatePct', e.target.value)}
                    className="input w-full font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {ADHERENCE_CHIPS.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateField('adherenceRatePct', v)}
                        className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                          input.adherenceRatePct === v
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300'
                        }`}
                      >
                        {v}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {outcome.ok && (
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                  <span>
                    {ui.attendanceSummary(
                      String(outcome.data.plannedAnnualVisits),
                      String(outcome.data.actualAnnualVisits),
                      String(outcome.data.actualMonthlyVisits)
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Home / Outdoor + Commute */}
          <div className="card p-5 space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Home className="w-4 h-4 text-emerald-500" />
                <h2>{ui.homeOutdoorSectionTitle}</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.homeUpfrontLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_HOME_EQUIPMENT_UPFRONT}
                    step="100"
                    value={input.homeEquipmentUpfront}
                    onChange={e => updateField('homeEquipmentUpfront', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.homeConsumablesLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_HOME_MONTHLY_CONSUMABLES}
                    step="10"
                    value={input.homeMonthlyConsumables}
                    onChange={e => updateField('homeMonthlyConsumables', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.outdoorGearLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_OUTDOOR_ANNUAL_GEAR}
                    step="50"
                    value={input.outdoorAnnualGearCost}
                    onChange={e => updateField('outdoorAnnualGearCost', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 dark:border-gray-800 pt-4 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Train className="w-4 h-4 text-amber-500" />
                <h2>{ui.commuteSectionTitle}</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.commuteMinutesLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_COMMUTE_MINUTES_PER_VISIT}
                    step="5"
                    value={input.commuteMinutesPerVisit}
                    onChange={e => updateField('commuteMinutesPerVisit', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.commuteFareLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_COMMUTE_FARE_PER_VISIT}
                    step="1"
                    value={input.commuteFarePerVisit}
                    onChange={e => updateField('commuteFarePerVisit', e.target.value)}
                    className="input w-full font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.hourlyValueLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={MAX_HOURLY_TIME_VALUE}
                    step="5"
                    value={input.hourlyTimeValue}
                    onChange={e => updateField('hourlyTimeValue', e.target.value)}
                    className="input w-full font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {HOURLY_VALUE_CHIPS.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateField('hourlyTimeValue', v)}
                        className={`px-2 py-0.5 text-xs rounded border transition-colors ${
                          input.hourlyTimeValue === v
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {outcome.ok && (
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  <span>
                    {ui.commuteSummary(
                      formatMoney(outcome.data.annualCommuteFare),
                      String(outcome.data.annualCommuteHours),
                      formatMoney(outcome.data.annualCommuteTimeCost)
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {'error' in outcome ? (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm font-medium">{ui.errors[outcome.error.code]}</div>
          </div>
        ) : null}

        {/* Results */}
        {outcome.ok && (
          <div className="space-y-6">
            {/* Verdict Banner */}
            <div className="card p-4 border-l-4 border-l-brand-500 space-y-2.5">
              {(() => {
                const bestGym = outcome.data.plans.find(
                  p => p.id === outcome.data.bestGymPlan
                )!
                const bestOverall = outcome.data.plans.find(
                  p => p.id === outcome.data.bestOverallYear1Plan
                )!
                return (
                  <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                      <Dumbbell className="w-4 h-4" />
                      {ui.verdictGymBest(
                        ui.planNames[bestGym.id],
                        formatMoney(bestGym.year1TotalCost)
                      )}
                    </span>
                    <span className="text-gray-300 dark:text-gray-700">|</span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <Award className="w-4 h-4" />
                      {ui.verdictOverallBest(
                        ui.planNames[bestOverall.id],
                        formatMoney(bestOverall.year1TotalCost),
                        formatMoney(bestOverall.threeYearAvgAnnualCost)
                      )}
                    </span>
                  </div>
                )
              })()}

              {outcome.data.actualAnnualVisits === 0 && (
                <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                  <span>{ui.verdictZeroAdherence}</span>
                </div>
              )}

              {outcome.data.commuteReversedConclusion && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {ui.commuteReversalAlert(
                      ui.planNames[outcome.data.bestPlanWithoutCommute],
                      ui.planNames[outcome.data.bestOverallYear1Plan],
                      formatMoney(outcome.data.annualCommuteTotalCost)
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* 5 Plan KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
              {outcome.data.plans.map(plan => {
                const highlight = plan.isBestOverallYear1
                return (
                  <div
                    key={plan.id}
                    className={`card p-4 space-y-2 ${
                      highlight
                        ? 'ring-2 ring-emerald-500/70 dark:ring-emerald-400/60'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                        {ui.planNames[plan.id]}
                      </span>
                      <div className="flex flex-wrap gap-1 justify-end">
                        {plan.isBestOverallYear1 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            {ui.bestYear1Badge}
                          </span>
                        )}
                        {plan.isBestGymPlan && (
                          <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                            {ui.bestGymBadge}
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="text-xl font-bold text-gray-900 dark:text-gray-100 font-mono">
                        {formatMoney(plan.year1TotalCost)}
                        <span className="text-[11px] font-normal text-gray-500 ml-1">
                          {ui.unitPerYear}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ui.thThreeYearAvg}: {formatMoney(plan.threeYearAvgAnnualCost)}
                      </div>
                    </div>

                    <div className="pt-1 border-t border-gray-100 dark:border-gray-800 text-xs flex items-center justify-between">
                      <span className="text-gray-500 dark:text-gray-400">
                        {ui.thEffectivePerVisit}
                      </span>
                      <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                        {formatPerVisit(plan.effectiveFullPerVisit, ui.zeroVisitsTag)}
                        {plan.effectiveFullPerVisit !== null ? ` ${ui.unitPerVisit}` : ''}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Detailed Comparison Table + Breakeven Card */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="card p-5 xl:col-span-2 space-y-4">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTableTitle}
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 text-left font-medium">{ui.thPlan}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.thBaseCost}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.thCommuteCost}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.thYear1Total}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.thThreeYearAvg}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.thBasePerVisit}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.thEffectivePerVisit}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                      {outcome.data.plans.map(plan => (
                        <tr
                          key={plan.id}
                          className={
                            plan.isBestOverallYear1
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                              : undefined
                          }
                        >
                          <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            <span>{ui.planNames[plan.id]}</span>
                            {plan.isBestOverallThreeYear && !plan.isBestOverallYear1 && (
                              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded bg-teal-100 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300">
                                {ui.bestThreeYearBadge}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono">
                            {formatMoney(plan.membershipOrGearYear1Cost)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-gray-600 dark:text-gray-400">
                            {formatMoney(plan.commuteCashCost + plan.commuteTimeCost)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-semibold">
                            {formatMoney(plan.year1TotalCost)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono">
                            {formatMoney(plan.threeYearAvgAnnualCost)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-gray-600 dark:text-gray-400">
                            {formatPerVisit(plan.membershipOnlyPerVisit, ui.zeroVisitsTag)}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-semibold text-brand-600 dark:text-brand-400">
                            {formatPerVisit(plan.effectiveFullPerVisit, ui.zeroVisitsTag)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Breakeven Thresholds */}
              <div className="card p-5 space-y-4">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <Footprints className="w-4 h-4 text-brand-500" />
                  <h3>{ui.breakevenTitle}</h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 space-y-1">
                    <div className="text-gray-500 dark:text-gray-400">
                      {ui.breakevenAnnualDropInLabel}
                    </div>
                    <div className="font-mono font-semibold text-sm text-indigo-600 dark:text-indigo-400">
                      {outcome.data.breakevenAnnualVsDropInVisits !== null
                        ? ui.breakevenAnnualDropInValue(
                            outcome.data.breakevenAnnualVsDropInVisits,
                            outcome.data.breakevenAnnualVsDropInAdherencePct !== null
                              ? String(outcome.data.breakevenAnnualVsDropInAdherencePct)
                              : null
                          )
                        : ui.neverBreakeven}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 space-y-1">
                    <div className="text-gray-500 dark:text-gray-400">
                      {ui.breakevenAnnualMonthlyLabel}
                    </div>
                    <div className="font-mono font-semibold text-sm text-gray-900 dark:text-gray-100">
                      {outcome.data.breakevenAnnualVsMonthlyMonths !== null
                        ? ui.breakevenAnnualMonthlyValue(
                            String(outcome.data.breakevenAnnualVsMonthlyMonths)
                          )
                        : ui.neverBreakeven}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 space-y-1">
                    <div className="text-gray-500 dark:text-gray-400">
                      {ui.breakevenMonthlyDropInLabel}
                    </div>
                    <div className="font-mono font-semibold text-sm text-gray-900 dark:text-gray-100">
                      {outcome.data.breakevenMonthlyVsDropInVisits !== null
                        ? ui.breakevenMonthlyDropInValue(
                            outcome.data.breakevenMonthlyVsDropInVisits,
                            outcome.data.breakevenMonthlyVsDropInAdherencePct !== null
                              ? String(outcome.data.breakevenMonthlyVsDropInAdherencePct)
                              : null
                          )
                        : ui.neverBreakeven}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-1">
                    <div className="text-emerald-700 dark:text-emerald-300">
                      {ui.homePaybackLabel}
                    </div>
                    <div className="font-mono font-semibold text-sm text-emerald-700 dark:text-emerald-300">
                      {ui.homePaybackValue(
                        outcome.data.homeVsGymAnnualPaybackMonths !== null
                          ? String(outcome.data.homeVsGymAnnualPaybackMonths)
                          : null
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Year Cumulative Cost Curve */}
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                    {ui.curveTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.curveSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
                    {ui.planShortNames.home}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-indigo-500 inline-block" />
                    {ui.planShortNames.gym_annual}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-amber-500 inline-block" />
                    {ui.planShortNames.gym_monthly}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-pink-500 inline-block" />
                    {ui.planShortNames.gym_dropin}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-cyan-500 inline-block" />
                    {ui.planShortNames.outdoor}
                  </span>
                </div>
              </div>

              <ThreeYearCurveChart
                curve={outcome.data.threeYearCurve}
                paybackMonths={outcome.data.homeVsGymAnnualPaybackMonths}
                ui={ui}
              />
            </div>

            {/* Adherence Sensitivity Table */}
            <div className="card p-5 space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                  {ui.sensitivityTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.sensitivitySubtitle(String(outcome.data.plannedAnnualVisits))}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.thAdherence}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.thAnnualVisits}</th>
                      <th className="py-2 px-2 text-right font-medium">
                        {ui.planShortNames.gym_annual}
                      </th>
                      <th className="py-2 px-2 text-right font-medium">
                        {ui.planShortNames.gym_monthly}
                      </th>
                      <th className="py-2 px-2 text-right font-medium">
                        {ui.planShortNames.gym_dropin}
                      </th>
                      <th className="py-2 px-2 text-right font-medium">
                        {ui.planShortNames.home}
                      </th>
                      <th className="py-2 px-2 text-right font-medium">
                        {ui.planShortNames.outdoor}
                      </th>
                      <th className="py-2 px-2 text-center font-medium">{ui.thBestGym}</th>
                      <th className="py-2 pl-2 text-center font-medium">{ui.thBestOverall}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {outcome.data.adherenceRows.map(row => (
                      <tr
                        key={row.adherencePct}
                        className={
                          row.isCurrent
                            ? 'bg-brand-50/70 dark:bg-brand-950/30 font-semibold'
                            : undefined
                        }
                      >
                        <td className="py-2 pr-3 font-mono whitespace-nowrap">
                          {row.adherencePct}%
                          {row.isCurrent && (
                            <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded bg-brand-500 text-white">
                              {ui.currentTag}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right font-mono">{row.annualVisits}</td>
                        <td className="py-2 px-2 text-right font-mono">
                          {formatMoney(row.gymAnnualYear1Cost)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          {formatMoney(row.gymMonthlyYear1Cost)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          {formatMoney(row.gymDropInYear1Cost)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          {formatMoney(row.homeYear1Cost)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          {formatMoney(row.outdoorYear1Cost)}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                            {ui.planShortNames[row.bestGymPlan]}
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-center">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                            {ui.planShortNames[row.bestOverallYear1Plan]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Advice & Reminders */}
            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <h3>{ui.adviceTitle}</h3>
              </div>

              <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-4 space-y-1.5">
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.adviceHeadlines[outcome.data.adviceMode]}
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  {ui.adviceDescriptions[outcome.data.adviceMode](
                    outcome.data,
                    ui.planNames[outcome.data.bestOverallYear1Plan]
                  )}
                </p>
              </div>

              {outcome.data.shouldWarnLowAdherence && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    {ui.lowAdherenceWarning(
                      String(outcome.data.adherenceRatePct),
                      outcome.data.breakevenAnnualVsDropInVisits
                    )}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {ui.trialMonthReminderTitle}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    {ui.trialMonthReminderBody}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {ui.beginnerStartTitle}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    {ui.beginnerStartBody}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.disclaimer}
              </p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
