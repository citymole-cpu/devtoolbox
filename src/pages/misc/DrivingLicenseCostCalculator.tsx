import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CITY_TIER_PRESETS,
  MAX_CURRENCY,
  MAX_EXTRA_HOURS,
  MAX_INCLUDED_HOURS,
  MAX_RETAKES,
  MAX_ROUND_TRIP_HOURS,
  MAX_EXPECTED_MONTHS,
  MIN_EXPECTED_MONTHS,
  calculateDrivingLicenseCosts,
  createDefaultDrivingLicenseInput,
  type CityTier,
  type ClassTypeId,
  type DrivingLicenseErrorCode,
  type DrivingLicenseInput,
  type DrivingLicenseResult,
  type TimelineStage,
} from '../../lib/drivingLicenseCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CalendarClock,
  Car,
  CheckCircle2,
  Clock,
  Coins,
  Gauge,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: DrivingLicenseInput
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'tier2_standard_cheapest',
    input: createDefaultDrivingLicenseInput('tier2'),
  },
  {
    id: 'tier1_fast_overtakes_vip',
    input: {
      ...createDefaultDrivingLicenseInput('tier1'),
      fastTuition: '5800',
      fastIncludedHours: '18',
      vipTuition: '6700',
      vipIncludedHours: '30',
      vipFreeShuttle: true,
      vipIncludesOneRetake: true,
      subject2Retakes: '2',
      subject3Retakes: '1',
      extraPracticeHours: '8',
      expectedMonths: '3.0',
    },
  },
  {
    id: 'urgent_vip_fastest',
    input: {
      ...createDefaultDrivingLicenseInput('tier1'),
      vipFreeShuttle: true,
      vipIncludesOneRetake: true,
      extraPracticeHours: '2',
      hourlyTimeValue: '100',
      expectedMonths: '1.8',
    },
  },
  {
    id: 'practice_beats_retake',
    input: {
      ...createDefaultDrivingLicenseInput('tier2'),
      subject2Retakes: '1',
      subject3Retakes: '1',
      subject2RetakeFee: '300',
      subject3RetakeFee: '280',
      extraPracticeHours: '0',
      extraHourlyRate: '100',
      hourlyTimeValue: '50',
      expectedMonths: '4.0',
    },
  },
  {
    id: 'tier3_budget_pass',
    input: {
      ...createDefaultDrivingLicenseInput('tier3'),
      extraPracticeHours: '2',
      hourlyTimeValue: '25',
      expectedMonths: '4.0',
    },
  },
]

const EMPTY_INPUT: DrivingLicenseInput = {
  cityTier: 'tier2',
  standardTuition: '',
  standardIncludedHours: '',
  fastTuition: '',
  fastIncludedHours: '',
  vipTuition: '',
  vipIncludedHours: '',
  vipFreeShuttle: true,
  vipIncludesOneRetake: false,
  subject2Retakes: '',
  subject3Retakes: '',
  subject2RetakeFee: '',
  subject3RetakeFee: '',
  extraPracticeHours: '',
  extraHourlyRate: '',
  medicalAndExamFee: '',
  roundTripTransportFee: '',
  roundTripHours: '',
  hourlyTimeValue: '',
  expectedMonths: '',
}

function formatCny(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

function formatCny2(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  citySectionTitle: string
  cityTierNames: Record<CityTier, string>
  cityTierDesc: Record<CityTier, string>
  classNames: Record<ClassTypeId, string>
  classDesc: Record<ClassTypeId, string>
  tuitionLabel: string
  includedHoursLabel: string
  hoursUnit: string
  monthsUnit: string
  daysUnit: string
  vipFreeShuttleLabel: string
  vipOneRetakeLabel: string
  examAndPracticeTitle: string
  s2RetakesLabel: string
  s3RetakesLabel: string
  s2RetakeFeeLabel: string
  s3RetakeFeeLabel: string
  extraHoursLabel: string
  extraHoursHint: string
  extraRateLabel: string
  medicalExamFeeLabel: string
  transportAndTimeTitle: string
  roundTripFeeLabel: string
  roundTripHoursLabel: string
  hourlyTimeValueLabel: string
  expectedMonthsLabel: string
  kpiCheapestCash: string
  kpiFastest: string
  kpiDeadlinePick: string
  kpiNoDeadlinePick: string
  kpiComprehensiveBest: string
  kpiSaveVsFast: (amt: string) => string
  kpiSaveVsVip: (amt: string) => string
  kpiTotalTimeSub: (hours: string, cost: string) => string
  kpiDeadlineMet: string
  kpiDeadlineMissed: string
  conclusionTitle: string
  getConclusion: (res: DrivingLicenseResult) => {
    level: 'success' | 'warning' | 'danger'
    headline: string
    bullets: string[]
  }
  comparisonTitle: string
  colClass: string
  colTuition: string
  colExtraPractice: string
  colExamFee: string
  colRetakeCost: string
  colTransport: string
  colCashTotal: string
  colTimeCost: string
  colComprehensive: string
  colDuration: string
  colDeadline: string
  badgeCheapest: string
  badgeFastest: string
  badgeVipWaiver: (amt: string) => string
  badgeFreeShuttle: string
  fastOvertakeBanner: (fastAmt: string, vipAmt: string) => string
  retakeTableTitle: string
  retakeTableDesc: string
  colRetakeCount: string
  colRetakeAddedFee: string
  colCheapestPick: string
  colFastVsVip: string
  overtakenTag: string
  notOvertakenTag: string
  practiceTradeoffTitle: string
  singleRetakeCashLabel: string
  singleRetakeTimeLabel: string
  singleRetakeTotalLabel: string
  breakevenHoursLabel: string
  breakevenCashOnly: (h: string) => string
  practiceLevelBadge: Record<'low' | 'balanced' | 'ample', string>
  practiceAdviceText: (res: DrivingLicenseResult) => string
  timelineTitle: string
  timelineSubtitle: string
  stageNames: Record<TimelineStage['stage'], string>
  timeBreakdownTitle: string
  colTrips: string
  colCommuteHours: string
  colPracticeExamHours: string
  colTotalHours: string
  colOpportunityCost: string
  disclaimer: string
  errorTitle: string
  errorMap: Record<DrivingLicenseErrorCode, string>
  buildReport: (res: DrivingLicenseResult) => string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '快捷情景预设',
    presetLabels: {
      tier2_standard_cheapest: { title: '二线普通班最省', subtitle: '0 补考 · 4h 加练 · 性价比最高' },
      tier1_fast_overtakes_vip: { title: '一线快班含补考反超', subtitle: '补考 3 次 + 加练后快班贵过 VIP' },
      urgent_vip_fastest: { title: '急拿证 VIP 最快', subtitle: '期望 1.8 个月内 · 高时薪折算' },
      practice_beats_retake: { title: '加练比补考划算', subtitle: '测算补考综合代价 vs 加练课时' },
      tier3_budget_pass: { title: '三四线低成本拿证', subtitle: '县城/三四线 · 预算友好的方案' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyReport: '复制测算报告',
    citySectionTitle: '1. 城市档位与三种班型配置',
    cityTierNames: {
      tier1: '一线城市（北上广深等）',
      tier2: '新一线 / 二线城市',
      tier3: '三四线城市 / 县城',
    },
    cityTierDesc: {
      tier1: '学费与场地费较高，约考排队偏长',
      tier2: '全国主流价位，普通班约 3–4 个月',
      tier3: '学费亲民，约考节奏相对更快',
    },
    classNames: {
      standard: '普通班',
      fast: '快班',
      vip: 'VIP 班',
    },
    classDesc: {
      standard: '多人一车排队练车，价格最低但耗时较长',
      fast: '优先约车与约考，折中平衡费用与拿证周期',
      vip: '1 对 1 练车与专属约考通道，拿证最快',
    },
    tuitionLabel: '班型学费（元）',
    includedHoursLabel: '包含练车课时（小时）',
    hoursUnit: '小时',
    monthsUnit: '个月',
    daysUnit: '天',
    vipFreeShuttleLabel: 'VIP 含接送班车（免额外交通费）',
    vipOneRetakeLabel: 'VIP 含 1 次补考补贴/免单次补考费',
    examAndPracticeTitle: '2. 补考次数、加练与官方费用',
    s2RetakesLabel: '科目二预计补考次数',
    s3RetakesLabel: '科目三预计补考次数',
    s2RetakeFeeLabel: '科二单次补考费（元）',
    s3RetakeFeeLabel: '科三单次补考费（元）',
    extraHoursLabel: '相对普通班额外练车（小时）',
    extraHoursHint: '系统以「普通班包含课时 + 额外练车小时」作为总需练车时长，各班型超出自身包含课时的部分按单价计费',
    extraRateLabel: '额外练车单价（元/小时）',
    medicalExamFeeLabel: '体检与各科初考报名费（元）',
    transportAndTimeTitle: '3. 交通耗时、时间折算与期望周期',
    roundTripFeeLabel: '单次往返驾校交通费（元）',
    roundTripHoursLabel: '单次往返交通耗时（小时）',
    hourlyTimeValueLabel: '个人时间折算时薪（元/小时）',
    expectedMonthsLabel: '期望拿证月数（个月）',
    kpiCheapestCash: '现金最省班型',
    kpiFastest: '拿证最快班型',
    kpiDeadlinePick: '期望期内最省推荐',
    kpiNoDeadlinePick: '当前均超期望月数',
    kpiComprehensiveBest: '含时间折算最优',
    kpiSaveVsFast: amt => `比快班省 ¥${amt}`,
    kpiSaveVsVip: amt => `比 VIP 省 ¥${amt}`,
    kpiTotalTimeSub: (hours, cost) => `总耗时 ${hours} 小时 · 时间折算 ¥${cost}`,
    kpiDeadlineMet: '符合期望周期',
    kpiDeadlineMissed: '超出期望周期',
    conclusionTitle: '结论与建议',
    getConclusion: res => {
      const std = res.classes.standard
      const fst = res.classes.fast
      const vip = res.classes.vip
      const bullets: string[] = []
      let level: 'success' | 'warning' | 'danger' = 'success'
      let headline = ''

      if (std.meetsDeadline) {
        headline = `时间充裕选普通班最省钱（现金总计 ¥${formatCny(std.cashTotal)}）`
        bullets.push(
          `时间充裕选普通班最省：普通班预计 ${std.estimatedMonths} 个月拿证（满足 ${res.expectedMonths} 个月期望），比快班省 ¥${formatCny(res.savingsStandardVsFast)}，比 VIP 班省 ¥${formatCny(res.savingsStandardVsVip)}。`
        )
      } else if (fst.meetsDeadline) {
        level = res.fastOvertakesVip ? 'warning' : 'success'
        headline = res.fastOvertakesVip
          ? `赶时间但需警惕：快班含补考/加练后已反超 VIP 班 ¥${formatCny(fst.cashTotal - vip.cashTotal)}`
          : `赶时间可选快班（预计 ${fst.estimatedMonths} 个月拿证），但需严控补考风险`
        bullets.push(
          `赶时间选快班注意补考风险：普通班预计 ${std.estimatedMonths} 个月超出期望（${res.expectedMonths} 个月），快班可在 ${fst.estimatedMonths} 个月内拿证；但一旦出现补考（每次至少增加 ¥${formatCny(res.practiceAnalysis.avgSingleRetakeFee)} 补考费与约 ${res.practiceAnalysis.singleRetakeDelayDays} 天排队），快班成本会快速逼近甚至反超 VIP。`
        )
      } else if (vip.meetsDeadline) {
        level = 'warning'
        headline = `仅 VIP 班可满足 ${res.expectedMonths} 个月内拿证（预计 ${vip.estimatedMonths} 个月）`
        bullets.push(
          `时间紧迫：普通班（${std.estimatedMonths} 个月）与快班（${fst.estimatedMonths} 个月）均超期望月数，建议选 VIP 班或适当放宽拿证预期。`
        )
      } else {
        level = 'danger'
        headline = `所有班型均超出 ${res.expectedMonths} 个月期望周期（最快 VIP 约 ${vip.estimatedMonths} 个月）`
        bullets.push(
          `周期预警：按当前补考次数（共 ${res.totalRetakes} 次），最快的 VIP 班也需约 ${vip.estimatedMonths} 个月，建议减少补考风险或适当延长期望拿证时间。`
        )
      }

      if (res.fastOvertakesVip) {
        bullets.push(
          `快班反超提醒：当前配置下快班总现金成本（¥${formatCny(fst.cashTotal)}）已高于 VIP 班（¥${formatCny(vip.cashTotal)}），因为 VIP 班包含了更多练车课时/接送或补考保障。`
        )
      }

      const pa = res.practiceAnalysis
      if (pa.breakevenExtraHoursTotal !== null) {
        bullets.push(
          `练车不足时加练比补考划算：单次补考综合代价约 ¥${formatCny(pa.singleRetakeTotalCost)}（含交通与时间成本）且拖慢约 ${pa.singleRetakeDelayDays} 天；按 ¥${formatCny(pa.extraHourlyRate)}/小时计算，考前加练不超过 ${pa.breakevenExtraHoursTotal} 小时都比挂科补考更划算。`
        )
      } else {
        bullets.push(
          `练车提示：当前额外加练单价为 ¥0/小时，考前充分加练可显著降低补考概率与排队等待成本。`
        )
      }

      return { level, headline, bullets }
    },
    comparisonTitle: '各班型总成本与耗时对比',
    colClass: '班型',
    colTuition: '学费',
    colExtraPractice: '额外加练费',
    colExamFee: '体检报名',
    colRetakeCost: '补考费',
    colTransport: '往返交通',
    colCashTotal: '现金总成本',
    colTimeCost: '时间折算',
    colComprehensive: '综合总成本',
    colDuration: '预计拿证',
    colDeadline: '期望匹配',
    badgeCheapest: '现金最省',
    badgeFastest: '拿证最快',
    badgeVipWaiver: amt => `含补贴 -¥${amt}`,
    badgeFreeShuttle: '含班车接送',
    fastOvertakeBanner: (fastAmt, vipAmt) =>
      `快班成本反超：含当前补考与加练后，快班总价（¥${fastAmt}）已高于 VIP 班（¥${vipAmt}），建议直接对比 VIP 班权益。`,
    retakeTableTitle: '补考次数敏感度分析（0–5 次累计补考对总成本与周期的影响）',
    retakeTableDesc: '假设科二/科三补考均匀分布，观察随补考次数增加，各班型现金总成本与拿证月数变化',
    colRetakeCount: '累计补考',
    colRetakeAddedFee: '基准补考费',
    colCheapestPick: '当档最省',
    colFastVsVip: '快班 vs VIP',
    overtakenTag: '快班已反超',
    notOvertakenTag: '快班更省',
    practiceTradeoffTitle: '练车投入 vs 补考代价权衡',
    singleRetakeCashLabel: '单次补考现金支出（含 1 趟交通）',
    singleRetakeTimeLabel: '单次补考时间折算 + 排队延迟',
    singleRetakeTotalLabel: '单次补考综合代价',
    breakevenHoursLabel: '加练保本上限（综合口径）',
    breakevenCashOnly: h => `纯现金口径上限：${h} 小时`,
    practiceLevelBadge: {
      low: '课时偏紧 · 补考风险偏高',
      balanced: '课时适中 · 建议考前模拟',
      ample: '课时较充足 · 一次过把握高',
    },
    practiceAdviceText: res => {
      const pa = res.practiceAnalysis
      if (pa.breakevenExtraHoursTotal === null) {
        return `当前普通班有效练车 ${pa.standardEffectiveHours} 小时。加练单价为 0，建议练熟再约考以避开补考排队。`
      }
      return `当前普通班有效练车 ${pa.standardEffectiveHours} 小时。每挂科 1 次除了多花 ¥${formatCny(pa.avgSingleRetakeFee)} 补考费和 ¥${formatCny(pa.singleRetakeExtraTransport)} 交通费，还会耗费时间成本 ¥${formatCny(pa.singleRetakeTimeValue)} 并延迟约 ${pa.singleRetakeDelayDays} 天；在 ${pa.breakevenExtraHoursTotal} 小时以内，花钱加练比赌运气补考更划算。`
    },
    timelineTitle: '拿证全流程时间线对比',
    timelineSubtitle: '拆解 报名受理 → 科目一 → 科目二 → 科目三/科四 → 制证拿证 五个阶段预计天数（含补考排队）',
    stageNames: {
      registration: '报名体检受理',
      subject1: '科目一（理论）',
      subject2: '科目二（场地）',
      subject3_4: '科目三&四（路考）',
      issuance: '制证拿证',
    },
    timeBreakdownTitle: '总时间投入与机会成本折算',
    colTrips: '往返总趟数',
    colCommuteHours: '往返通勤耗时',
    colPracticeExamHours: '练车+考试耗时',
    colTotalHours: '总投入工时',
    colOpportunityCost: '时间机会成本',
    disclaimer: '说明：以上学费预设、练车课时、补考排队天数及时间折算均为估算模型，结果仅供参考，请以当地驾校合同及车管所公示为准。',
    errorTitle: '输入参数有误，请检查后重试：',
    errorMap: {
      empty_standard_tuition: '请输入普通班学费',
      invalid_standard_tuition: '普通班学费必须是有效数字',
      standard_tuition_out_of_range: `普通班学费须大于 0 且不超过 ${MAX_CURRENCY}`,
      empty_standard_hours: '请输入普通班包含课时',
      invalid_standard_hours: '普通班包含课时必须是有效数字',
      standard_hours_out_of_range: `普通班包含课时须大于 0 且不超过 ${MAX_INCLUDED_HOURS}`,
      empty_fast_tuition: '请输入快班学费',
      invalid_fast_tuition: '快班学费必须是有效数字',
      fast_tuition_out_of_range: `快班学费须大于 0 且不超过 ${MAX_CURRENCY}`,
      empty_fast_hours: '请输入快班包含课时',
      invalid_fast_hours: '快班包含课时必须是有效数字',
      fast_hours_out_of_range: `快班包含课时须大于 0 且不超过 ${MAX_INCLUDED_HOURS}`,
      empty_vip_tuition: '请输入 VIP 班学费',
      invalid_vip_tuition: 'VIP 班学费必须是有效数字',
      vip_tuition_out_of_range: `VIP 班学费须大于 0 且不超过 ${MAX_CURRENCY}`,
      empty_vip_hours: '请输入 VIP 班包含课时',
      invalid_vip_hours: 'VIP 班包含课时必须是有效数字',
      vip_hours_out_of_range: `VIP 班包含课时须大于 0 且不超过 ${MAX_INCLUDED_HOURS}`,
      empty_s2_retakes: '请输入科目二预计补考次数',
      invalid_s2_retakes: '科目二补考次数必须为整数',
      s2_retakes_out_of_range: `科目二补考次数须在 0–${MAX_RETAKES} 之间`,
      empty_s3_retakes: '请输入科目三预计补考次数',
      invalid_s3_retakes: '科目三补考次数必须为整数',
      s3_retakes_out_of_range: `科目三补考次数须在 0–${MAX_RETAKES} 之间`,
      empty_s2_retake_fee: '请输入科目二单次补考费',
      invalid_s2_retake_fee: '科目二补考费必须是有效数字',
      s2_retake_fee_out_of_range: `科目二补考费须在 0–${MAX_CURRENCY} 之间`,
      empty_s3_retake_fee: '请输入科目三单次补考费',
      invalid_s3_retake_fee: '科目三补考费必须是有效数字',
      s3_retake_fee_out_of_range: `科目三补考费须在 0–${MAX_CURRENCY} 之间`,
      empty_extra_hours: '请输入额外练车小时数',
      invalid_extra_hours: '额外练车小时数必须是有效数字',
      extra_hours_out_of_range: `额外练车小时数须在 0–${MAX_EXTRA_HOURS} 之间`,
      empty_extra_rate: '请输入额外练车单价',
      invalid_extra_rate: '额外练车单价必须是有效数字',
      extra_rate_out_of_range: `额外练车单价须在 0–${MAX_CURRENCY} 之间`,
      empty_medical_exam_fee: '请输入体检与考试报名费',
      invalid_medical_exam_fee: '体检与考试报名费必须是有效数字',
      medical_exam_fee_out_of_range: `体检与考试报名费须在 0–${MAX_CURRENCY} 之间`,
      empty_transport_fee: '请输入单次往返交通费',
      invalid_transport_fee: '单次往返交通费必须是有效数字',
      transport_fee_out_of_range: `单次往返交通费须在 0–${MAX_CURRENCY} 之间`,
      empty_round_trip_hours: '请输入单次往返交通耗时',
      invalid_round_trip_hours: '单次往返交通耗时必须是有效数字',
      round_trip_hours_out_of_range: `单次往返交通耗时须在 0–${MAX_ROUND_TRIP_HOURS} 小时之间`,
      empty_hourly_time_value: '请输入个人时间折算时薪',
      invalid_hourly_time_value: '个人时间折算时薪必须是有效数字',
      hourly_time_value_out_of_range: `个人时间折算时薪须在 0–${MAX_CURRENCY} 之间`,
      empty_expected_months: '请输入期望拿证月数',
      invalid_expected_months: '期望拿证月数必须是有效数字',
      expected_months_out_of_range: `期望拿证月数须在 ${MIN_EXPECTED_MONTHS}–${MAX_EXPECTED_MONTHS} 个月之间`,
    },
    buildReport: res => {
      const lines = [
        '=== 学车考驾照成本测算报告（仅供参考）===',
        `城市档位：${res.cityTier} | 期望拿证：${res.expectedMonths} 个月 | 预计补考：科二 ${res.subject2Retakes} 次 + 科三 ${res.subject3Retakes} 次`,
        ...res.classList.map(
          c =>
            `- ${c.id === 'standard' ? '普通班' : c.id === 'fast' ? '快班' : 'VIP 班'}：现金总计 ¥${formatCny(c.cashTotal)}（含学费 ¥${formatCny(c.tuition)} + 加练 ¥${formatCny(c.extraPracticeCost)} + 报名体检 ¥${formatCny(c.medicalAndExamFee)} + 补考 ¥${formatCny(c.retakeCost)} + 交通 ¥${formatCny(c.transportCost)}）| 时间折算 ¥${formatCny(c.timeOpportunityCost)}（${c.totalTimeHours}h）| 综合 ¥${formatCny(c.comprehensiveTotal)} | 预计 ${c.estimatedMonths} 个月`
        ),
        `现金最省：${res.cheapestCashClass} | 最快拿证：${res.fastestClass} | 期望期内推荐：${res.bestWithinDeadlineClass ?? '无班型满足'}`,
      ]
      return lines.join('\n')
    },
  },
  'en-US': {
    presetsTitle: 'Quick Scenarios',
    presetLabels: {
      tier2_standard_cheapest: { title: 'Tier 2 Standard Cheapest', subtitle: '0 retakes · 4h extra · Best value' },
      tier1_fast_overtakes_vip: { title: 'Tier 1 Fast Overtakes VIP', subtitle: '3 retakes + extra practice' },
      urgent_vip_fastest: { title: 'Urgent VIP Fastest', subtitle: 'Within 1.8 mo · High time value' },
      practice_beats_retake: { title: 'Practice Beats Retake', subtitle: 'Compare retake cost vs extra hours' },
      tier3_budget_pass: { title: 'Tier 3 Budget Pass', subtitle: 'Lower tuition & faster queues' },
    },
    resetBtn: 'Reset Defaults',
    clearBtn: 'Clear Inputs',
    copyReport: 'Copy Report',
    citySectionTitle: '1. City Tier & Class Tiers',
    cityTierNames: {
      tier1: 'Tier 1 City (Beijing/Shanghai/etc.)',
      tier2: 'New Tier 1 / Tier 2 City',
      tier3: 'Tier 3 / County City',
    },
    cityTierDesc: {
      tier1: 'Higher tuition and longer exam waitlists',
      tier2: 'Mainstream pricing, ~3–4 months standard',
      tier3: 'Affordable tuition and shorter queues',
    },
    classNames: {
      standard: 'Standard',
      fast: 'Fast Track',
      vip: 'VIP',
    },
    classDesc: {
      standard: 'Shared car & normal scheduling; lowest fee, longest wait',
      fast: 'Priority scheduling; balanced cost and speed',
      vip: '1-on-1 coaching & priority exams; fastest license',
    },
    tuitionLabel: 'Tuition (CNY)',
    includedHoursLabel: 'Included Practice (hrs)',
    hoursUnit: 'hrs',
    monthsUnit: 'mo',
    daysUnit: 'd',
    vipFreeShuttleLabel: 'VIP includes shuttle (¥0 transport)',
    vipOneRetakeLabel: 'VIP covers 1 retake fee',
    examAndPracticeTitle: '2. Retakes, Extra Practice & Official Fees',
    s2RetakesLabel: 'Subject 2 Expected Retakes',
    s3RetakesLabel: 'Subject 3 Expected Retakes',
    s2RetakeFeeLabel: 'Subject 2 Retake Fee (CNY)',
    s3RetakeFeeLabel: 'Subject 3 Retake Fee (CNY)',
    extraHoursLabel: 'Extra Practice Above Standard (hrs)',
    extraHoursHint: 'Total needed hours = Standard included hours + extra hours; each tier only pays for hours beyond its own included quota.',
    extraRateLabel: 'Extra Practice Hourly Rate (CNY/hr)',
    medicalExamFeeLabel: 'Medical & First-Exam Reg Fee (CNY)',
    transportAndTimeTitle: '3. Commute, Time Value & Target Deadline',
    roundTripFeeLabel: 'Round-Trip Transport Fee (CNY)',
    roundTripHoursLabel: 'Round-Trip Commute Time (hrs)',
    hourlyTimeValueLabel: 'Personal Time Value (CNY/hr)',
    expectedMonthsLabel: 'Target Months to License',
    kpiCheapestCash: 'Lowest Cash Cost',
    kpiFastest: 'Fastest License',
    kpiDeadlinePick: 'Best Within Target',
    kpiNoDeadlinePick: 'None Within Target',
    kpiComprehensiveBest: 'Best Incl. Time Value',
    kpiSaveVsFast: amt => `Saves ¥${amt} vs Fast`,
    kpiSaveVsVip: amt => `Saves ¥${amt} vs VIP`,
    kpiTotalTimeSub: (hours, cost) => `${hours} hrs total · Time cost ¥${cost}`,
    kpiDeadlineMet: 'Meets Target',
    kpiDeadlineMissed: 'Exceeds Target',
    conclusionTitle: 'Conclusion & Advice',
    getConclusion: res => {
      const std = res.classes.standard
      const fst = res.classes.fast
      const vip = res.classes.vip
      const bullets: string[] = []
      let level: 'success' | 'warning' | 'danger' = 'success'
      let headline = ''

      if (std.meetsDeadline) {
        headline = `Standard is cheapest when time permits (Cash ¥${formatCny(std.cashTotal)})`
        bullets.push(
          `Standard saves most when not rushed: ~${std.estimatedMonths} mo meets your ${res.expectedMonths}-mo target, saving ¥${formatCny(res.savingsStandardVsFast)} vs Fast and ¥${formatCny(res.savingsStandardVsVip)} vs VIP.`
        )
      } else if (fst.meetsDeadline) {
        level = res.fastOvertakesVip ? 'warning' : 'success'
        headline = res.fastOvertakesVip
          ? `Watch out: Fast Track incl. retakes exceeds VIP by ¥${formatCny(fst.cashTotal - vip.cashTotal)}`
          : `Fast Track meets your ${res.expectedMonths}-mo deadline (~${fst.estimatedMonths} mo); watch retake risk`
        bullets.push(
          `Fast Track suits tight schedules, but retakes erode savings: Standard (~${std.estimatedMonths} mo) misses your deadline while Fast finishes in ~${fst.estimatedMonths} mo. However, each retake adds ~¥${formatCny(res.practiceAnalysis.avgSingleRetakeFee)} plus ~${res.practiceAnalysis.singleRetakeDelayDays} days of waiting.`
        )
      } else if (vip.meetsDeadline) {
        level = 'warning'
        headline = `Only VIP meets your ${res.expectedMonths}-mo deadline (~${vip.estimatedMonths} mo)`
        bullets.push(
          `Tight timeline: Standard (${std.estimatedMonths} mo) and Fast (${fst.estimatedMonths} mo) both exceed your target; choose VIP or extend your expected timeline.`
        )
      } else {
        level = 'danger'
        headline = `All tiers exceed ${res.expectedMonths} mo (fastest VIP ~${vip.estimatedMonths} mo)`
        bullets.push(
          `Timeline alert: With ${res.totalRetakes} retakes, even VIP takes ~${vip.estimatedMonths} mo. Reduce retake risk or extend your target timeline.`
        )
      }

      if (res.fastOvertakesVip) {
        bullets.push(
          `Fast overtakes VIP: Fast Track cash cost (¥${formatCny(fst.cashTotal)}) now exceeds VIP (¥${formatCny(vip.cashTotal)}) due to VIP's extra included hours, shuttle, or retake benefit.`
        )
      }

      const pa = res.practiceAnalysis
      if (pa.breakevenExtraHoursTotal !== null) {
        bullets.push(
          `Extra practice beats retakes when underprepared: One retake costs ~¥${formatCny(pa.singleRetakeTotalCost)} (incl. commute & time value) plus ~${pa.singleRetakeDelayDays} days delay. At ¥${formatCny(pa.extraHourlyRate)}/hr, up to ${pa.breakevenExtraHoursTotal} hrs of extra practice is cheaper than failing once.`
        )
      } else {
        bullets.push(`Extra practice rate is ¥0/hr; practicing thoroughly before exams reduces retake and delay risks.`)
      }

      return { level, headline, bullets }
    },
    comparisonTitle: 'Class Cost & Timeline Comparison',
    colClass: 'Class',
    colTuition: 'Tuition',
    colExtraPractice: 'Extra Practice',
    colExamFee: 'Reg & Medical',
    colRetakeCost: 'Retakes',
    colTransport: 'Transport',
    colCashTotal: 'Cash Total',
    colTimeCost: 'Time Value',
    colComprehensive: 'Total w/ Time',
    colDuration: 'Est. Time',
    colDeadline: 'Target',
    badgeCheapest: 'Lowest Cash',
    badgeFastest: 'Fastest',
    badgeVipWaiver: amt => `Waiver -¥${amt}`,
    badgeFreeShuttle: 'Shuttle Incl.',
    fastOvertakeBanner: (fastAmt, vipAmt) =>
      `Fast Track exceeds VIP: With current retakes & extra practice, Fast (¥${fastAmt}) costs more than VIP (¥${vipAmt}).`,
    retakeTableTitle: 'Retake Sensitivity (0–5 Total Retakes)',
    retakeTableDesc: 'Total cash cost and estimated months across retake counts (split evenly between Subject 2 & 3)',
    colRetakeCount: 'Retakes',
    colRetakeAddedFee: 'Base Retake Fee',
    colCheapestPick: 'Cheapest',
    colFastVsVip: 'Fast vs VIP',
    overtakenTag: 'Fast > VIP',
    notOvertakenTag: 'Fast ≤ VIP',
    practiceTradeoffTitle: 'Extra Practice vs Retake Trade-off',
    singleRetakeCashLabel: '1 Retake Cash Cost (incl. 1 trip)',
    singleRetakeTimeLabel: '1 Retake Time Value + Queue Delay',
    singleRetakeTotalLabel: '1 Retake Total Cost',
    breakevenHoursLabel: 'Max Extra Hours Cheaper Than 1 Retake',
    breakevenCashOnly: h => `Cash-only breakeven: ${h} hrs`,
    practiceLevelBadge: {
      low: 'Low Hours · Higher Retake Risk',
      balanced: 'Moderate Hours · Mock Test Advised',
      ample: 'Ample Hours · High First-Pass Odds',
    },
    practiceAdviceText: res => {
      const pa = res.practiceAnalysis
      if (pa.breakevenExtraHoursTotal === null) {
        return `Standard effective practice is ${pa.standardEffectiveHours} hrs. With ¥0 extra practice rate, thorough prep avoids retake delays.`
      }
      return `Standard effective practice is ${pa.standardEffectiveHours} hrs. Failing once adds ¥${formatCny(pa.avgSingleRetakeFee)} retake fee, ¥${formatCny(pa.singleRetakeExtraTransport)} transport, ¥${formatCny(pa.singleRetakeTimeValue)} time cost, and ~${pa.singleRetakeDelayDays} days wait—so up to ${pa.breakevenExtraHoursTotal} hrs of extra coaching beats retaking.`
    },
    timelineTitle: 'License Stage Timeline',
    timelineSubtitle: 'Estimated days for Registration → Subject 1 → Subject 2 → Subject 3 & 4 → Issuance (incl. retake waits)',
    stageNames: {
      registration: 'Registration & Medical',
      subject1: 'Subject 1 (Theory)',
      subject2: 'Subject 2 (Track)',
      subject3_4: 'Subject 3 & 4 (Road)',
      issuance: 'License Issuance',
    },
    timeBreakdownTitle: 'Time Investment & Opportunity Cost',
    colTrips: 'Total Trips',
    colCommuteHours: 'Commute Hrs',
    colPracticeExamHours: 'Practice & Exam Hrs',
    colTotalHours: 'Total Hours',
    colOpportunityCost: 'Time Cost',
    disclaimer: 'Note: Tuition presets, included hours, queue days, and time valuations are estimates for reference only. Confirm actual fees and terms with local driving schools.',
    errorTitle: 'Please fix the following input errors:',
    errorMap: {
      empty_standard_tuition: 'Enter Standard class tuition',
      invalid_standard_tuition: 'Standard tuition must be a valid number',
      standard_tuition_out_of_range: `Standard tuition must be > 0 and ≤ ${MAX_CURRENCY}`,
      empty_standard_hours: 'Enter Standard included hours',
      invalid_standard_hours: 'Standard included hours must be a valid number',
      standard_hours_out_of_range: `Standard included hours must be > 0 and ≤ ${MAX_INCLUDED_HOURS}`,
      empty_fast_tuition: 'Enter Fast Track tuition',
      invalid_fast_tuition: 'Fast Track tuition must be a valid number',
      fast_tuition_out_of_range: `Fast Track tuition must be > 0 and ≤ ${MAX_CURRENCY}`,
      empty_fast_hours: 'Enter Fast Track included hours',
      invalid_fast_hours: 'Fast Track included hours must be a valid number',
      fast_hours_out_of_range: `Fast Track included hours must be > 0 and ≤ ${MAX_INCLUDED_HOURS}`,
      empty_vip_tuition: 'Enter VIP tuition',
      invalid_vip_tuition: 'VIP tuition must be a valid number',
      vip_tuition_out_of_range: `VIP tuition must be > 0 and ≤ ${MAX_CURRENCY}`,
      empty_vip_hours: 'Enter VIP included hours',
      invalid_vip_hours: 'VIP included hours must be a valid number',
      vip_hours_out_of_range: `VIP included hours must be > 0 and ≤ ${MAX_INCLUDED_HOURS}`,
      empty_s2_retakes: 'Enter Subject 2 retakes',
      invalid_s2_retakes: 'Subject 2 retakes must be an integer',
      s2_retakes_out_of_range: `Subject 2 retakes must be 0–${MAX_RETAKES}`,
      empty_s3_retakes: 'Enter Subject 3 retakes',
      invalid_s3_retakes: 'Subject 3 retakes must be an integer',
      s3_retakes_out_of_range: `Subject 3 retakes must be 0–${MAX_RETAKES}`,
      empty_s2_retake_fee: 'Enter Subject 2 retake fee',
      invalid_s2_retake_fee: 'Subject 2 retake fee must be a valid number',
      s2_retake_fee_out_of_range: `Subject 2 retake fee must be 0–${MAX_CURRENCY}`,
      empty_s3_retake_fee: 'Enter Subject 3 retake fee',
      invalid_s3_retake_fee: 'Subject 3 retake fee must be a valid number',
      s3_retake_fee_out_of_range: `Subject 3 retake fee must be 0–${MAX_CURRENCY}`,
      empty_extra_hours: 'Enter extra practice hours',
      invalid_extra_hours: 'Extra practice hours must be a valid number',
      extra_hours_out_of_range: `Extra practice hours must be 0–${MAX_EXTRA_HOURS}`,
      empty_extra_rate: 'Enter extra practice hourly rate',
      invalid_extra_rate: 'Extra practice rate must be a valid number',
      extra_rate_out_of_range: `Extra practice rate must be 0–${MAX_CURRENCY}`,
      empty_medical_exam_fee: 'Enter medical & exam registration fee',
      invalid_medical_exam_fee: 'Medical & exam fee must be a valid number',
      medical_exam_fee_out_of_range: `Medical & exam fee must be 0–${MAX_CURRENCY}`,
      empty_transport_fee: 'Enter round-trip transport fee',
      invalid_transport_fee: 'Transport fee must be a valid number',
      transport_fee_out_of_range: `Transport fee must be 0–${MAX_CURRENCY}`,
      empty_round_trip_hours: 'Enter round-trip commute hours',
      invalid_round_trip_hours: 'Commute hours must be a valid number',
      round_trip_hours_out_of_range: `Commute hours must be 0–${MAX_ROUND_TRIP_HOURS}`,
      empty_hourly_time_value: 'Enter hourly time value',
      invalid_hourly_time_value: 'Hourly time value must be a valid number',
      hourly_time_value_out_of_range: `Hourly time value must be 0–${MAX_CURRENCY}`,
      empty_expected_months: 'Enter target months to license',
      invalid_expected_months: 'Target months must be a valid number',
      expected_months_out_of_range: `Target months must be ${MIN_EXPECTED_MONTHS}–${MAX_EXPECTED_MONTHS}`,
    },
    buildReport: res => {
      const lines = [
        '=== Driving License Cost Report (Reference Only) ===',
        `City Tier: ${res.cityTier} | Target: ${res.expectedMonths} mo | Retakes: S2=${res.subject2Retakes}, S3=${res.subject3Retakes}`,
        ...res.classList.map(
          c =>
            `- ${c.id.toUpperCase()}: Cash ¥${formatCny(c.cashTotal)} (Tuition ¥${formatCny(c.tuition)}, Extra ¥${formatCny(c.extraPracticeCost)}, Exam ¥${formatCny(c.medicalAndExamFee)}, Retake ¥${formatCny(c.retakeCost)}, Transit ¥${formatCny(c.transportCost)}) | Time ¥${formatCny(c.timeOpportunityCost)} (${c.totalTimeHours}h) | Total ¥${formatCny(c.comprehensiveTotal)} | ~${c.estimatedMonths} mo`
        ),
      ]
      return lines.join('\n')
    },
  },
  'ja-JP': {
    presetsTitle: 'クイックシナリオ',
    presetLabels: {
      tier2_standard_cheapest: { title: '二線都市・通常コース最安', subtitle: '再試験0回・追加練習4h' },
      tier1_fast_overtakes_vip: { title: '一線都市・短期コース逆転', subtitle: '再試験3回＋追加練習でVIP超え' },
      urgent_vip_fastest: { title: 'お急ぎ VIP 最短取得', subtitle: '目標1.8ヶ月以内・高時給換算' },
      practice_beats_retake: { title: '補習が再試験よりお得', subtitle: '再試験コスト vs 追加練習比較' },
      tier3_budget_pass: { title: '三四線都市・低予算プラン', subtitle: '学費安め・予約もスムーズ' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: '入力クリア',
    copyReport: '試算結果をコピー',
    citySectionTitle: '1. 都市ランクと3コース設定',
    cityTierNames: {
      tier1: '一線都市（北京・上海など）',
      tier2: '新一線・二線都市',
      tier3: '三四線都市・県城',
    },
    cityTierDesc: {
      tier1: '受講料が高く、試験予約待ちも長め',
      tier2: '標準的な相場、通常コースで約3〜4ヶ月',
      tier3: '受講料が手頃で試験予約も比較的早い',
    },
    classNames: {
      standard: '通常コース',
      fast: '短期コース',
      vip: 'VIP コース',
    },
    classDesc: {
      standard: '相乗り教習・通常予約。最安だが期間は長め',
      fast: '優先予約で費用とスピードのバランス重視',
      vip: 'マンツーマン指導＆優先試験で最短取得',
    },
    tuitionLabel: '基本受講料（元）',
    includedHoursLabel: 'コース内実車時間（時間）',
    hoursUnit: '時間',
    monthsUnit: 'ヶ月',
    daysUnit: '日',
    vipFreeShuttleLabel: 'VIP 送迎バス込み（交通費 0 元）',
    vipOneRetakeLabel: 'VIP 再試験費用 1 回分補償込み',
    examAndPracticeTitle: '2. 再試験回数・追加練習・法定費用',
    s2RetakesLabel: '科目二（場内）予定再試験回数',
    s3RetakesLabel: '科目三（路上）予定再試験回数',
    s2RetakeFeeLabel: '科目二 再試験料（元/回）',
    s3RetakeFeeLabel: '科目三 再試験料（元/回）',
    extraHoursLabel: '通常基準への追加練習（時間）',
    extraHoursHint: '「通常コース時間＋追加練習」を必要総時間とし、各コースの上限超過分のみ追加料金を加算します',
    extraRateLabel: '追加練習単価（元/時間）',
    medicalExamFeeLabel: '健康診断・初回受験登録料（元）',
    transportAndTimeTitle: '3. 通学交通・時間換算・目標期間',
    roundTripFeeLabel: '往復交通費（元/回）',
    roundTripHoursLabel: '往復移動時間（時間/回）',
    hourlyTimeValueLabel: '個人の時間単価換算（元/時間）',
    expectedMonthsLabel: '目標取得期間（ヶ月）',
    kpiCheapestCash: '現金支出が最安',
    kpiFastest: '最短取得コース',
    kpiDeadlinePick: '目標期間内の最安推奨',
    kpiNoDeadlinePick: '目標期間内に収まらず',
    kpiComprehensiveBest: '時間価値込み最適',
    kpiSaveVsFast: amt => `短期より ¥${amt} お得`,
    kpiSaveVsVip: amt => `VIP より ¥${amt} お得`,
    kpiTotalTimeSub: (hours, cost) => `合計 ${hours} 時間・時間換算 ¥${cost}`,
    kpiDeadlineMet: '目標内',
    kpiDeadlineMissed: '目標超過',
    conclusionTitle: '診断結果とアドバイス',
    getConclusion: res => {
      const std = res.classes.standard
      const fst = res.classes.fast
      const vip = res.classes.vip
      const bullets: string[] = []
      let level: 'success' | 'warning' | 'danger' = 'success'
      let headline = ''

      if (std.meetsDeadline) {
        headline = `時間に余裕があれば通常コースが最安（現金合計 ¥${formatCny(std.cashTotal)}）`
        bullets.push(
          `時間に余裕がある場合は通常コースが最も節約できます（約 ${std.estimatedMonths} ヶ月で目標 ${res.expectedMonths} ヶ月以内、短期比 ¥${formatCny(res.savingsStandardVsFast)} 節約、VIP 比 ¥${formatCny(res.savingsStandardVsVip)} 節約）。`
        )
      } else if (fst.meetsDeadline) {
        level = res.fastOvertakesVip ? 'warning' : 'success'
        headline = res.fastOvertakesVip
          ? `要注意：再試験・追加練習込みで短期コースが VIP より ¥${formatCny(fst.cashTotal - vip.cashTotal)} 高くなりました`
          : `お急ぎなら短期コース（約 ${fst.estimatedMonths} ヶ月）が目標内ですが再試験リスクに注意`
        bullets.push(
          `お急ぎの場合は短期コースが有効ですが再試験コストに注意：通常コース（${std.estimatedMonths} ヶ月）は目標超過となる一方、短期は約 ${fst.estimatedMonths} ヶ月で完了。ただし再試験 1 回ごとに約 ¥${formatCny(res.practiceAnalysis.avgSingleRetakeFee)} と約 ${res.practiceAnalysis.singleRetakeDelayDays} 日の待ち時間が発生します。`
        )
      } else if (vip.meetsDeadline) {
        level = 'warning'
        headline = `VIP コースのみ目標 ${res.expectedMonths} ヶ月以内に取得可能（約 ${vip.estimatedMonths} ヶ月）`
        bullets.push(
          `期間がタイトです：通常・短期ともに目標期間を超えるため、VIP コースを選ぶか目標期間を延ばすことを検討してください。`
        )
      } else {
        level = 'danger'
        headline = `全コースが目標 ${res.expectedMonths} ヶ月を超過（最短 VIP でも約 ${vip.estimatedMonths} ヶ月）`
        bullets.push(
          `期間警告：予定再試験 ${res.totalRetakes} 回の条件下では最短の VIP でも約 ${vip.estimatedMonths} ヶ月かかります。`
        )
      }

      if (res.fastOvertakesVip) {
        bullets.push(
          `短期コースの逆転：現在の条件では短期コースの現金総額（¥${formatCny(fst.cashTotal)}）が VIP（¥${formatCny(vip.cashTotal)}）を上回っています（VIP の教習時間・送迎・再試験補償による）。`
        )
      }

      const pa = res.practiceAnalysis
      if (pa.breakevenExtraHoursTotal !== null) {
        bullets.push(
          `練習不足なら追加教習が再試験よりお得：再試験 1 回の総合損失は約 ¥${formatCny(pa.singleRetakeTotalCost)}（交通・時間換算込み）＋約 ${pa.singleRetakeDelayDays} 日遅延。¥${formatCny(pa.extraHourlyRate)}/時間なら ${pa.breakevenExtraHoursTotal} 時間以内の事前補習の方が割安です。`
        )
      } else {
        bullets.push(`追加練習単価が 0 元のため、受験前に十分な練習を積むことで再試験リスクを抑えられます。`)
      }

      return { level, headline, bullets }
    },
    comparisonTitle: 'コース別コスト・期間比較',
    colClass: 'コース',
    colTuition: '受講料',
    colExtraPractice: '追加練習費',
    colExamFee: '検診・登録',
    colRetakeCost: '再試験料',
    colTransport: '交通費',
    colCashTotal: '現金総額',
    colTimeCost: '時間換算',
    colComprehensive: '総合コスト',
    colDuration: '目安期間',
    colDeadline: '目標判定',
    badgeCheapest: '現金最安',
    badgeFastest: '最短',
    badgeVipWaiver: amt => `補償 -¥${amt}`,
    badgeFreeShuttle: '送迎込み',
    fastOvertakeBanner: (fastAmt, vipAmt) =>
      `短期コース逆転：再試験・追加練習を含めると短期（¥${fastAmt}）が VIP（¥${vipAmt}）より高額になります。`,
    retakeTableTitle: '再試験回数別シミュレーション（0〜5 回）',
    retakeTableDesc: '再試験回数の増加に伴う現金総額と取得月数の推移（科目二・三に均等配分）',
    colRetakeCount: '再試験回数',
    colRetakeAddedFee: '基準再試験料',
    colCheapestPick: '最安コース',
    colFastVsVip: '短期 vs VIP',
    overtakenTag: '短期 > VIP',
    notOvertakenTag: '短期 ≤ VIP',
    practiceTradeoffTitle: '追加練習 vs 再試験コスト比較',
    singleRetakeCashLabel: '再試験 1 回の現金支出（交通費1回分込み）',
    singleRetakeTimeLabel: '再試験 1 回の時間換算＋待機日数',
    singleRetakeTotalLabel: '再試験 1 回の総合コスト',
    breakevenHoursLabel: '再試験より割安な追加練習上限',
    breakevenCashOnly: h => `現金基準の上限：${h} 時間`,
    practiceLevelBadge: {
      low: '練習時間少なめ・再試験リスク高',
      balanced: '標準的・模擬試験推奨',
      ample: '十分・一発合格を狙いやすい',
    },
    practiceAdviceText: res => {
      const pa = res.practiceAnalysis
      if (pa.breakevenExtraHoursTotal === null) {
        return `通常コースの実質練習時間は ${pa.standardEffectiveHours} 時間です。追加練習費 0 元のため十分な事前練習をおすすめします。`
      }
      return `通常コースの実質練習時間は ${pa.standardEffectiveHours} 時間です。1 回不合格になると再試験料 ¥${formatCny(pa.avgSingleRetakeFee)}＋交通費 ¥${formatCny(pa.singleRetakeExtraTransport)}＋時間コスト ¥${formatCny(pa.singleRetakeTimeValue)}（計約 ${pa.singleRetakeDelayDays} 日遅延）が発生するため、${pa.breakevenExtraHoursTotal} 時間以内の追加練習が合理的です。`
    },
    timelineTitle: '免許取得タイムライン比較',
    timelineSubtitle: '登録・検診 → 科目一 → 科目二 → 科目三・四 → 交付 の各段階日数（再試験待ち含む）',
    stageNames: {
      registration: '登録・健康診断',
      subject1: '科目一（学科）',
      subject2: '科目二（場内）',
      subject3_4: '科目三・四（路上）',
      issuance: '免許証交付',
    },
    timeBreakdownTitle: '総時間コスト換算内訳',
    colTrips: '通学・受験回数',
    colCommuteHours: '移動時間',
    colPracticeExamHours: '教習・受験時間',
    colTotalHours: '総所要時間',
    colOpportunityCost: '時間機会コスト',
    disclaimer: '※ 各都市の受講料・教習時間・待ち日数・時間価値換算は参考試算モデルです。実際の料金や契約条件は各地の教習所・交通局にてご確認ください。',
    errorTitle: '入力エラーを確認してください：',
    errorMap: {
      empty_standard_tuition: '通常コースの受講料を入力してください',
      invalid_standard_tuition: '通常コースの受講料は有効な数値で入力してください',
      standard_tuition_out_of_range: `通常コースの受講料は 0 超〜${MAX_CURRENCY} 以下にしてください`,
      empty_standard_hours: '通常コースの実車時間を入力してください',
      invalid_standard_hours: '通常コースの実車時間は有効な数値で入力してください',
      standard_hours_out_of_range: `通常コースの実車時間は 0 超〜${MAX_INCLUDED_HOURS} 以下にしてください`,
      empty_fast_tuition: '短期コースの受講料を入力してください',
      invalid_fast_tuition: '短期コースの受講料は有効な数値で入力してください',
      fast_tuition_out_of_range: `短期コースの受講料は 0 超〜${MAX_CURRENCY} 以下にしてください`,
      empty_fast_hours: '短期コースの実車時間を入力してください',
      invalid_fast_hours: '短期コースの実車時間は有効な数値で入力してください',
      fast_hours_out_of_range: `短期コースの実車時間は 0 超〜${MAX_INCLUDED_HOURS} 以下にしてください`,
      empty_vip_tuition: 'VIP コースの受講料を入力してください',
      invalid_vip_tuition: 'VIP コースの受講料は有効な数値で入力してください',
      vip_tuition_out_of_range: `VIP コースの受講料は 0 超〜${MAX_CURRENCY} 以下にしてください`,
      empty_vip_hours: 'VIP コースの実車時間を入力してください',
      invalid_vip_hours: 'VIP コースの実車時間は有効な数値で入力してください',
      vip_hours_out_of_range: `VIP コースの実車時間は 0 超〜${MAX_INCLUDED_HOURS} 以下にしてください`,
      empty_s2_retakes: '科目二の再試験回数を入力してください',
      invalid_s2_retakes: '科目二の再試験回数は整数で入力してください',
      s2_retakes_out_of_range: `科目二の再試験回数は 0〜${MAX_RETAKES} の範囲にしてください`,
      empty_s3_retakes: '科目三の再試験回数を入力してください',
      invalid_s3_retakes: '科目三の再試験回数は整数で入力してください',
      s3_retakes_out_of_range: `科目三の再試験回数は 0〜${MAX_RETAKES} の範囲にしてください`,
      empty_s2_retake_fee: '科目二の再試験料を入力してください',
      invalid_s2_retake_fee: '科目二の再試験料は有効な数値で入力してください',
      s2_retake_fee_out_of_range: `科目二の再試験料は 0〜${MAX_CURRENCY} の範囲にしてください`,
      empty_s3_retake_fee: '科目三の再試験料を入力してください',
      invalid_s3_retake_fee: '科目三の再試験料は有効な数値で入力してください',
      s3_retake_fee_out_of_range: `科目三の再試験料は 0〜${MAX_CURRENCY} の範囲にしてください`,
      empty_extra_hours: '追加練習時間を入力してください',
      invalid_extra_hours: '追加練習時間は有効な数値で入力してください',
      extra_hours_out_of_range: `追加練習時間は 0〜${MAX_EXTRA_HOURS} の範囲にしてください`,
      empty_extra_rate: '追加練習単価を入力してください',
      invalid_extra_rate: '追加練習単価は有効な数値で入力してください',
      extra_rate_out_of_range: `追加練習単価は 0〜${MAX_CURRENCY} の範囲にしてください`,
      empty_medical_exam_fee: '健康診断・登録料を入力してください',
      invalid_medical_exam_fee: '健康診断・登録料は有効な数値で入力してください',
      medical_exam_fee_out_of_range: `健康診断・登録料は 0〜${MAX_CURRENCY} の範囲にしてください`,
      empty_transport_fee: '往復交通費を入力してください',
      invalid_transport_fee: '往復交通費は有効な数値で入力してください',
      transport_fee_out_of_range: `往復交通費は 0〜${MAX_CURRENCY} の範囲にしてください`,
      empty_round_trip_hours: '往復移動時間を入力してください',
      invalid_round_trip_hours: '往復移動時間は有効な数値で入力してください',
      round_trip_hours_out_of_range: `往復移動時間は 0〜${MAX_ROUND_TRIP_HOURS} 時間の範囲にしてください`,
      empty_hourly_time_value: '時間単価換算を入力してください',
      invalid_hourly_time_value: '時間単価換算は有効な数値で入力してください',
      hourly_time_value_out_of_range: `時間単価換算は 0〜${MAX_CURRENCY} の範囲にしてください`,
      empty_expected_months: '目標取得月数を入力してください',
      invalid_expected_months: '目標取得月数は有効な数値で入力してください',
      expected_months_out_of_range: `目標取得月数は ${MIN_EXPECTED_MONTHS}〜${MAX_EXPECTED_MONTHS} ヶ月の範囲にしてください`,
    },
    buildReport: res => {
      const lines = [
        '=== 自動車免許取得コスト試算レポート（参考値）===',
        `都市ランク: ${res.cityTier} | 目標期間: ${res.expectedMonths}ヶ月 | 再試験: 科目二 ${res.subject2Retakes}回 / 科目三 ${res.subject3Retakes}回`,
        ...res.classList.map(
          c =>
            `- ${c.id === 'standard' ? '通常' : c.id === 'fast' ? '短期' : 'VIP'}: 現金 ¥${formatCny(c.cashTotal)} / 時間価値込み ¥${formatCny(c.comprehensiveTotal)} (${c.totalTimeHours}h) / 約 ${c.estimatedMonths}ヶ月`
        ),
      ]
      return lines.join('\n')
    },
  },
}

const STAGE_COLORS: Record<TimelineStage['stage'], string> = {
  registration: 'bg-sky-500',
  subject1: 'bg-indigo-500',
  subject2: 'bg-amber-500',
  subject3_4: 'bg-emerald-500',
  issuance: 'bg-purple-500',
}

export default function DrivingLicenseCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [input, setInput] = useState<DrivingLicenseInput>(() =>
    createDefaultDrivingLicenseInput('tier2')
  )
  const [activePreset, setActivePreset] = useState<string>('tier2_standard_cheapest')

  const outcome = useMemo(() => calculateDrivingLicenseCosts(input), [input])

  const handleCityTierChange = (tier: CityTier) => {
    const preset = CITY_TIER_PRESETS[tier]
    setActivePreset('')
    setInput(prev => ({
      ...prev,
      cityTier: tier,
      standardTuition: String(preset.classes.standard.tuition),
      standardIncludedHours: String(preset.classes.standard.includedHours),
      fastTuition: String(preset.classes.fast.tuition),
      fastIncludedHours: String(preset.classes.fast.includedHours),
      vipTuition: String(preset.classes.vip.tuition),
      vipIncludedHours: String(preset.classes.vip.includedHours),
      subject2RetakeFee: String(preset.subject2RetakeFee),
      subject3RetakeFee: String(preset.subject3RetakeFee),
      extraHourlyRate: String(preset.extraHourlyRate),
      medicalAndExamFee: String(preset.medicalAndExamFee),
      roundTripTransportFee: String(preset.roundTripTransportFee),
      roundTripHours: String(preset.roundTripHours),
    }))
  }

  const updateField = <K extends keyof DrivingLicenseInput>(
    field: K,
    value: DrivingLicenseInput[K]
  ) => {
    setActivePreset('')
    setInput(prev => ({ ...prev, [field]: value }))
  }

  const applyPreset = (preset: ScenarioPreset) => {
    setActivePreset(preset.id)
    setInput(preset.input)
  }

  const handleReset = () => {
    setActivePreset('tier2_standard_cheapest')
    setInput(createDefaultDrivingLicenseInput('tier2'))
  }

  const handleClear = () => {
    setActivePreset('')
    setInput(EMPTY_INPUT)
  }

  const result = 'data' in outcome ? outcome.data : null
  const errors = 'errors' in outcome ? outcome.errors : []
  const conclusion = result ? ui.getConclusion(result) : null
  const maxTimelineDays = result
    ? Math.max(...result.classList.map(c => c.estimatedDays), 1)
    : 1

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Scenario Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {result && <CopyButton text={ui.buildReport(result)} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {SCENARIO_PRESETS.map(p => {
              const label = ui.presetLabels[p.id]
              const active = activePreset === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`text-left p-2.5 rounded-lg border transition-colors ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Input Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Section 1: City Tier & Class Config */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Car className="w-4 h-4 text-brand-500" />
              <span>{ui.citySectionTitle}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(['tier1', 'tier2', 'tier3'] as CityTier[]).map(tier => {
                const selected = input.cityTier === tier
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleCityTierChange(tier)}
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      selected
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40'
                        : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.cityTierNames[tier]}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                      {ui.cityTierDesc[tier]}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Standard */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 space-y-2.5 bg-gray-50/60 dark:bg-gray-950/40">
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.classNames.standard}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.classDesc.standard}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.tuitionLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={input.standardTuition}
                    onChange={e => updateField('standardTuition', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.includedHoursLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.standardIncludedHours}
                    onChange={e => updateField('standardIncludedHours', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>

              {/* Fast */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 space-y-2.5 bg-gray-50/60 dark:bg-gray-950/40">
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.classNames.fast}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.classDesc.fast}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.tuitionLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={input.fastTuition}
                    onChange={e => updateField('fastTuition', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.includedHoursLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.fastIncludedHours}
                    onChange={e => updateField('fastIncludedHours', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>

              {/* VIP */}
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 space-y-2.5 bg-gray-50/60 dark:bg-gray-950/40">
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.classNames.vip}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.classDesc.vip}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.tuitionLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={input.vipTuition}
                    onChange={e => updateField('vipTuition', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.includedHoursLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.vipIncludedHours}
                    onChange={e => updateField('vipIncludedHours', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-[11px] text-gray-700 dark:text-gray-300 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={input.vipFreeShuttle}
                    onChange={e => updateField('vipFreeShuttle', e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.vipFreeShuttleLabel}</span>
                </label>
                <label className="flex items-center gap-2 text-[11px] text-gray-700 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.vipIncludesOneRetake}
                    onChange={e => updateField('vipIncludesOneRetake', e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.vipOneRetakeLabel}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 2 & 3: Retakes, Practice, Transport, Deadline */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Gauge className="w-4 h-4 text-amber-500" />
                <span>{ui.examAndPracticeTitle}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.s2RetakesLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.subject2Retakes}
                    onChange={e => updateField('subject2Retakes', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.s3RetakesLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.subject3Retakes}
                    onChange={e => updateField('subject3Retakes', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.s2RetakeFeeLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={input.subject2RetakeFee}
                    onChange={e => updateField('subject2RetakeFee', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.s3RetakeFeeLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={input.subject3RetakeFee}
                    onChange={e => updateField('subject3RetakeFee', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.extraHoursLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.extraPracticeHours}
                    onChange={e => updateField('extraPracticeHours', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.extraRateLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={input.extraHourlyRate}
                    onChange={e => updateField('extraHourlyRate', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                {ui.extraHoursHint}
              </p>

              <div>
                <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.medicalExamFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={input.medicalAndExamFee}
                  onChange={e => updateField('medicalAndExamFee', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>{ui.transportAndTimeTitle}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.roundTripFeeLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="2"
                    value={input.roundTripTransportFee}
                    onChange={e => updateField('roundTripTransportFee', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.roundTripHoursLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={input.roundTripHours}
                    onChange={e => updateField('roundTripHours', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.hourlyTimeValueLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={input.hourlyTimeValue}
                    onChange={e => updateField('hourlyTimeValue', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {ui.expectedMonthsLabel}
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={input.expectedMonths}
                    onChange={e => updateField('expectedMonths', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>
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
                  : conclusion.level === 'danger'
                  ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/80'
                  : 'bg-amber-50/80 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                {conclusion.level === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                ) : conclusion.level === 'danger' ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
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

            {result.fastOvertakesVip && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/30 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>
                  {ui.fastOvertakeBanner(
                    formatCny(result.classes.fast.cashTotal),
                    formatCny(result.classes.vip.cashTotal)
                  )}
                </span>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiCheapestCash}</span>
                  <Coins className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {ui.classNames[result.cheapestCashClass]} · ¥
                  {formatCny(result.classes[result.cheapestCashClass].cashTotal)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.cheapestCashClass === 'standard'
                    ? `${ui.kpiSaveVsFast(formatCny(result.savingsStandardVsFast))} · ${ui.kpiSaveVsVip(formatCny(result.savingsStandardVsVip))}`
                    : `${result.classes[result.cheapestCashClass].estimatedMonths} ${ui.monthsUnit}`}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiFastest}</span>
                  <Gauge className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {ui.classNames[result.fastestClass]} ·{' '}
                  {result.classes[result.fastestClass].estimatedMonths} {ui.monthsUnit}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.classes[result.fastestClass].estimatedDays} {ui.daysUnit} · ¥
                  {formatCny(result.classes[result.fastestClass].cashTotal)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiDeadlinePick}</span>
                  <CalendarClock className="w-4 h-4 text-amber-500" />
                </div>
                <div
                  className={`text-xl font-bold ${
                    result.bestWithinDeadlineClass
                      ? 'text-brand-600 dark:text-brand-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {result.bestWithinDeadlineClass
                    ? `${ui.classNames[result.bestWithinDeadlineClass]} · ¥${formatCny(
                        result.classes[result.bestWithinDeadlineClass].cashTotal
                      )}`
                    : ui.kpiNoDeadlinePick}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  ≤ {result.expectedMonths} {ui.monthsUnit}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiComprehensiveBest}</span>
                  <Award className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                  {ui.classNames[result.bestComprehensiveClass]} · ¥
                  {formatCny(result.classes[result.bestComprehensiveClass].comprehensiveTotal)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalTimeSub(
                    String(result.classes[result.bestComprehensiveClass].totalTimeHours),
                    formatCny(result.classes[result.bestComprehensiveClass].timeOpportunityCost)
                  )}
                </div>
              </div>
            </div>

            {/* Class Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Car className="w-4 h-4 text-brand-500" />
                <span>{ui.comparisonTitle}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colClass}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTuition}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colExtraPractice}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colExamFee}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colRetakeCost}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTransport}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colCashTotal}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTimeCost}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colComprehensive}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colDuration}</th>
                      <th className="py-2.5 px-3 text-center font-medium">{ui.colDeadline}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.classList.map(c => {
                      const isCheapest = c.id === result.cheapestCashClass
                      const isFastest = c.id === result.fastestClass
                      return (
                        <tr
                          key={c.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                        >
                          <td className="py-2.5 px-3 text-xs font-semibold text-gray-900 dark:text-gray-100">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{ui.classNames[c.id]}</span>
                              {isCheapest && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px]">
                                  {ui.badgeCheapest}
                                </span>
                              )}
                              {isFastest && (
                                <span className="px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 text-[10px]">
                                  {ui.badgeFastest}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            ¥{formatCny(c.tuition)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            <div>¥{formatCny(c.extraPracticeCost)}</div>
                            <div className="text-[10px] text-gray-400">
                              {c.paidExtraHours} {ui.hoursUnit}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            ¥{formatCny(c.medicalAndExamFee)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            <div>¥{formatCny(c.retakeCost)}</div>
                            {c.retakeWaiverDiscount > 0 && (
                              <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                                {ui.badgeVipWaiver(formatCny(c.retakeWaiverDiscount))}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            <div>¥{formatCny(c.transportCost)}</div>
                            {c.id === 'vip' && input.vipFreeShuttle && (
                              <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                                {ui.badgeFreeShuttle}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs font-bold text-gray-900 dark:text-gray-100">
                            ¥{formatCny(c.cashTotal)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            <div>¥{formatCny(c.timeOpportunityCost)}</div>
                            <div className="text-[10px] text-gray-400">
                              {c.totalTimeHours} {ui.hoursUnit}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            ¥{formatCny(c.comprehensiveTotal)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            {c.estimatedMonths} {ui.monthsUnit}
                          </td>
                          <td className="py-2.5 px-3 text-center text-[11px]">
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-medium ${
                                c.meetsDeadline
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {c.meetsDeadline ? ui.kpiDeadlineMet : ui.kpiDeadlineMissed}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Retake Sensitivity & Practice Tradeoff */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Retake Sensitivity Table */}
              <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    <TrendingUp className="w-4 h-4 text-amber-500" />
                    <span>{ui.retakeTableTitle}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {ui.retakeTableDesc}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 px-2.5 text-left font-medium">{ui.colRetakeCount}</th>
                        <th className="py-2 px-2.5 text-right font-medium">
                          {ui.colRetakeAddedFee}
                        </th>
                        <th className="py-2 px-2.5 text-right font-medium">
                          {ui.classNames.standard}
                        </th>
                        <th className="py-2 px-2.5 text-right font-medium">{ui.classNames.fast}</th>
                        <th className="py-2 px-2.5 text-right font-medium">{ui.classNames.vip}</th>
                        <th className="py-2 px-2.5 text-center font-medium">
                          {ui.colCheapestPick}
                        </th>
                        <th className="py-2 px-2.5 text-center font-medium">{ui.colFastVsVip}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {result.retakeSensitivity.map(row => {
                        const isCurrent = row.retakeCount === result.totalRetakes
                        return (
                          <tr
                            key={row.retakeCount}
                            className={
                              isCurrent
                                ? 'bg-brand-50/60 dark:bg-brand-950/30 font-medium'
                                : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                            }
                          >
                            <td className="py-2 px-2.5 text-xs text-gray-900 dark:text-gray-100">
                              {row.retakeCount}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                              ¥{formatCny(row.retakeFee)}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-xs text-gray-800 dark:text-gray-200">
                              <div>¥{formatCny(row.standardCash)}</div>
                              <div className="text-[10px] text-gray-400">
                                {row.standardMonths} {ui.monthsUnit}
                              </div>
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-xs text-gray-800 dark:text-gray-200">
                              <div>¥{formatCny(row.fastCash)}</div>
                              <div className="text-[10px] text-gray-400">
                                {row.fastMonths} {ui.monthsUnit}
                              </div>
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-xs text-gray-800 dark:text-gray-200">
                              <div>¥{formatCny(row.vipCash)}</div>
                              <div className="text-[10px] text-gray-400">
                                {row.vipMonths} {ui.monthsUnit}
                              </div>
                            </td>
                            <td className="py-2 px-2.5 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
                              {ui.classNames[row.cheapestClass]}
                            </td>
                            <td className="py-2 px-2.5 text-center text-[11px]">
                              <span
                                className={`inline-block px-2 py-0.5 rounded ${
                                  row.fastOvertakesVip
                                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                                }`}
                              >
                                {row.fastOvertakesVip ? ui.overtakenTag : ui.notOvertakenTag}
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Practice vs Retake Tradeoff Card */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    <Info className="w-4 h-4 text-brand-500" />
                    <span>{ui.practiceTradeoffTitle}</span>
                  </div>
                </div>

                <div>
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md text-xs font-medium ${
                      result.practiceAnalysis.practiceHoursLevel === 'low'
                        ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                        : result.practiceAnalysis.practiceHoursLevel === 'balanced'
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {ui.practiceLevelBadge[result.practiceAnalysis.practiceHoursLevel]}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.singleRetakeCashLabel}
                    </span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      ¥
                      {formatCny2(
                        result.practiceAnalysis.avgSingleRetakeFee +
                          result.practiceAnalysis.singleRetakeExtraTransport
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.singleRetakeTimeLabel}
                    </span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                      ¥{formatCny2(result.practiceAnalysis.singleRetakeTimeValue)} +{' '}
                      {result.practiceAnalysis.singleRetakeDelayDays} {ui.daysUnit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.singleRetakeTotalLabel}
                    </span>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                      ¥{formatCny2(result.practiceAnalysis.singleRetakeTotalCost)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.breakevenHoursLabel}
                    </span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {result.practiceAnalysis.breakevenExtraHoursTotal !== null
                        ? `${result.practiceAnalysis.breakevenExtraHoursTotal} ${ui.hoursUnit}`
                        : '∞'}
                    </span>
                  </div>
                  {result.practiceAnalysis.breakevenExtraHoursCash !== null && (
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 text-right">
                      {ui.breakevenCashOnly(String(result.practiceAnalysis.breakevenExtraHoursCash))}
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-950/60 rounded-lg p-3">
                  {ui.practiceAdviceText(result)}
                </p>
              </div>
            </div>

            {/* Timeline Breakdown */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <CalendarClock className="w-4 h-4 text-brand-500" />
                  <span>{ui.timelineTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {ui.timelineSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-[11px] text-gray-600 dark:text-gray-400">
                {(['registration', 'subject1', 'subject2', 'subject3_4', 'issuance'] as const).map(
                  stage => (
                    <div key={stage} className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-sm ${STAGE_COLORS[stage]}`} />
                      <span>{ui.stageNames[stage]}</span>
                    </div>
                  )
                )}
              </div>

              <div className="space-y-3">
                {result.classList.map(c => (
                  <div key={c.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        {ui.classNames[c.id]}
                      </span>
                      <span className="font-mono text-gray-600 dark:text-gray-400">
                        {c.estimatedDays} {ui.daysUnit}（≈ {c.estimatedMonths} {ui.monthsUnit}）
                      </span>
                    </div>
                    <div className="w-full h-6 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                      {c.timeline.map(st => {
                        const pct = (st.days / maxTimelineDays) * 100
                        return (
                          <div
                            key={st.stage}
                            style={{ width: `${pct}%` }}
                            title={`${ui.stageNames[st.stage]}: ${st.days} ${ui.daysUnit}`}
                            className={`${STAGE_COLORS[st.stage]} h-full flex items-center justify-center text-[10px] font-mono text-white border-r border-white/20 last:border-r-0`}
                          >
                            {st.days >= 8 ? `${st.days}${ui.daysUnit}` : ''}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Time Cost Breakdown */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>{ui.timeBreakdownTitle}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 px-3 text-left font-medium">{ui.colClass}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colTrips}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colCommuteHours}</th>
                      <th className="py-2 px-3 text-right font-medium">
                        {ui.colPracticeExamHours}
                      </th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colTotalHours}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colOpportunityCost}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colComprehensive}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.classList.map(c => (
                      <tr key={c.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                        <td className="py-2 px-3 text-xs font-semibold text-gray-900 dark:text-gray-100">
                          {ui.classNames[c.id]}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          {c.tripsCount}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          {c.commuteHours} {ui.hoursUnit}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          {c.practiceAndExamHours} {ui.hoursUnit}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs font-semibold text-gray-900 dark:text-gray-100">
                          {c.totalTimeHours} {ui.hoursUnit}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs text-amber-600 dark:text-amber-400">
                          ¥{formatCny(c.timeOpportunityCost)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          ¥{formatCny(c.comprehensiveTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
