import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_ANNUAL_FEE_YUAN,
  MAX_ANNUAL_MILEAGE_KM,
  MAX_CAR_PRICE_YUAN,
  MAX_CONSUMPTION_PER_100KM,
  MAX_DEPRECIATION_RATE_PERCENT,
  MAX_ENERGY_PRICE_YUAN,
  MAX_HOURLY_WAGE_YUAN,
  MAX_LOAN_RATE_PERCENT,
  MAX_LOAN_YEARS,
  MAX_MONTHLY_PARKING_YUAN,
  MAX_MONTHLY_RENTAL_DAYS,
  MAX_MONTHLY_RIDE_MILEAGE_KM,
  MAX_MONTHLY_RIDE_TRIPS,
  MAX_PARKING_SEARCH_MINUTES_PER_DAY,
  MAX_RENTAL_DAILY_RATE_YUAN,
  MAX_RENTAL_PICKUP_MINUTES_PER_MONTH,
  MAX_RIDE_PRICE_PER_KM,
  MAX_WAIT_MINUTES_PER_TRIP,
  calculateOwnCarVsRideHailing,
  createDefaultOwnCarVsRideHailingInput,
  type OptionAnnualBreakdown,
  type OwnCarVsRideHailingErrorCode,
  type OwnCarVsRideHailingInput,
  type PowertrainType,
  type TransportOptionId,
} from '../../lib/ownCarVsRideHailing'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Car,
  CheckCircle2,
  Clock,
  Fuel,
  Info,
  KeyRound,
  LineChart,
  Navigation,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: OwnCarVsRideHailingInput
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'standard_commute',
    input: createDefaultOwnCarVsRideHailingInput(),
  },
  {
    id: 'low_mileage_ride',
    input: {
      ...createDefaultOwnCarVsRideHailingInput(),
      annualMileageKm: '4000',
      monthlyRideTrips: '24',
      monthlyRentalDays: '5',
      monthlyParkingYuan: '600',
    },
  },
  {
    id: 'high_mileage_own',
    input: {
      ...createDefaultOwnCarVsRideHailingInput(),
      carPurchasePriceYuan: '140000',
      annualMileageKm: '26000',
      monthlyRideTrips: '70',
      monthlyRentalDays: '25',
      monthlyParkingYuan: '350',
    },
  },
  {
    id: 'occasional_rental',
    input: {
      ...createDefaultOwnCarVsRideHailingInput(),
      annualMileageKm: '8000',
      monthlyRideTrips: '36',
      rentalDailyRateYuan: '160',
      monthlyRentalDays: '4',
      monthlyParkingYuan: '600',
    },
  },
  {
    id: 'high_parking_city',
    input: {
      ...createDefaultOwnCarVsRideHailingInput(),
      carPurchasePriceYuan: '200000',
      annualMileageKm: '10000',
      monthlyParkingYuan: '2000',
      monthlyRideTrips: '45',
      monthlyRentalDays: '8',
    },
  },
  {
    id: 'ev_commuter',
    input: {
      ...createDefaultOwnCarVsRideHailingInput(),
      carPurchasePriceYuan: '160000',
      powertrain: 'ev',
      consumptionPer100Km: '15.0',
      energyUnitPriceYuan: '0.8',
      annualInsuranceYuan: '5500',
      annualMaintenanceYuan: '1200',
      annualMileageKm: '18000',
      monthlyParkingYuan: '400',
      monthlyRideTrips: '55',
      monthlyRentalDays: '10',
    },
  },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatInt(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, string>
  copyResult: string
  resetBtn: string
  clearBtn: string
  optionNames: Record<TransportOptionId, string>
  optionShort: Record<TransportOptionId, string>
  carSectionTitle: string
  carPriceLabel: string
  downPaymentLabel: string
  loanYearsLabel: string
  loanRateLabel: string
  deprRateLabel: string
  deprPreview: (rate5Y: string, val5Y: string) => string
  mileageSectionTitle: string
  annualMileageLabel: string
  powertrainLabel: string
  powertrainGas: string
  powertrainEv: string
  consumptionLabel: (pt: PowertrainType) => string
  energyPriceLabel: (pt: PowertrainType) => string
  insuranceLabel: string
  maintenanceLabel: string
  parkingLabel: string
  rideRentalSectionTitle: string
  ridePriceLabel: string
  monthlyRideTripsLabel: string
  syncRideMileageLabel: string
  customRideMileageLabel: string
  rentalDailyRateLabel: string
  monthlyRentalDaysLabel: string
  hourlyWageLabel: string
  timeAssumptionsLabel: string
  waitMinutesLabel: string
  parkingSearchMinutesLabel: string
  rentalPickupMinutesLabel: string
  errorTitle: string
  errors: Record<OwnCarVsRideHailingErrorCode, string>
  kpiBestTitle: string
  kpiBestHint: (cash: string, time: string) => string
  kpiBreakevenTitle: string
  kpiBreakevenKm: (km: string) => string
  kpiBreakevenAlways: string
  kpiBreakevenNever: string
  kpiBreakevenHint: string
  kpiResidualTitle: string
  kpiResidualHint: (rate: string, pmt: string) => string
  kpiSavingsTitle: string
  kpiSavingsHint: (secondName: string) => string
  recommendationTitle: string
  recommendationSummary: (best: string, annualTotal: string, savings: string, second: string) => string
  highParkingWarning: (share: string, monthlyParking: string) => string
  conclusionTitle: string
  conclusionBullets: [string, string, string]
  disclaimer: string
  comparisonTitle: string
  colMetric: string
  rowDepreciation: string
  rowInterest: string
  rowEnergy: string
  rowFixedFees: string
  rowCashTotal: string
  rowTimeCost: string
  rowAnnualTotal: string
  rowFiveYearTotal: string
  rowCostPerKm: string
  recommendedBadge: string
  mileageChartTitle: string
  mileageChartSubtitle: string
  mileageAxisLabel: string
  annualCostAxisLabel: string
  currentMileageTag: (km: string) => string
  optimalSegmentsTitle: string
  segmentRange: (from: string, to: string | null) => string
  crossoverDetailsTitle: string
  crossoverPairLabels: Record<'own_vs_ride' | 'own_vs_rental' | 'ride_vs_rental', string>
  crossoverAtKm: (km: string) => string
  crossoverAlwaysFirst: (first: string) => string
  crossoverAlwaysSecond: (second: string) => string
  crossoverParallel: string
  fiveYearTitle: string
  fiveYearSubtitle: string
  colYear: string
  colOwnNet: string
  colOwnCash: string
  colResidual: string
  colRideCum: string
  colRentalCum: string
  yearLabel: (y: number) => string
  qualitativeTitle: string
  qualitativeRows: {
    dimension: string
    own: string
    ride: string
    rental: string
  }[]
  copySummary: {
    header: string
    best: (name: string, total: string) => string
    ownLine: (total: string, cash: string) => string
    rideLine: (total: string, cash: string) => string
    rentalLine: (total: string, cash: string) => string
    breakevenLine: (val: string) => string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见用车场景预设',
    presetLabels: {
      standard_commute: '标准通勤 1.2万km',
      low_mileage_ride: '低里程打车 4000km',
      high_mileage_own: '高频长里程 2.6万km',
      occasional_rental: '偶尔周末租车 8000km',
      high_parking_city: '一线高停车费 2000元/月',
      ev_commuter: '纯电私家车 1.8万km',
    },
    copyResult: '复制对比摘要',
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    optionNames: {
      own: '自有私家车',
      ride: '网约车 / 打车',
      rental: '长租车 / 按天租车',
    },
    optionShort: {
      own: '买车',
      ride: '打车',
      rental: '租车',
    },
    carSectionTitle: '1. 购车价格、贷款与折旧残值',
    carPriceLabel: '购车价（元）',
    downPaymentLabel: '首付比例（%）',
    loanYearsLabel: '贷款年数（年）',
    loanRateLabel: '贷款年利率（%）',
    deprRateLabel: '年折旧率（%）',
    deprPreview: (rate5Y, val5Y) => `按年折旧估算：5 年后残值率约 ${rate5Y}%（约 ¥${val5Y}）`,
    mileageSectionTitle: '2. 年行驶里程、能耗与养车费用',
    annualMileageLabel: '年均行驶里程（公里/年）',
    powertrainLabel: '动力类型',
    powertrainGas: '燃油车（L/100km）',
    powertrainEv: '纯电动车（kWh/100km）',
    consumptionLabel: pt => (pt === 'gas' ? '百公里油耗（L/100km）' : '百公里电耗（kWh/100km）'),
    energyPriceLabel: pt => (pt === 'gas' ? '油价（元/L）' : '电价（元/kWh）'),
    insuranceLabel: '保险年均费用（元/年）',
    maintenanceLabel: '保养维修年均费用（元/年）',
    parkingLabel: '停车费月均（元/月）',
    rideRentalSectionTitle: '3. 打车、租车参数与时间成本',
    ridePriceLabel: '打车单价（元/公里）',
    monthlyRideTripsLabel: '每月打车次数（次/月）',
    syncRideMileageLabel: '按相同年里程对比打车费用（关闭可自定义每月打车里程）',
    customRideMileageLabel: '自定义每月打车里程（公里/月）',
    rentalDailyRateLabel: '租车日租金（元/天）',
    monthlyRentalDaysLabel: '每月租车天数（天/月）',
    hourlyWageLabel: '个人时薪（元/小时，折算等车/找车位时间）',
    timeAssumptionsLabel: '时间耗时参数（可选微调）',
    waitMinutesLabel: '打车等车（分钟/次）',
    parkingSearchMinutesLabel: '开车找车位（分钟/天）',
    rentalPickupMinutesLabel: '租车取还（分钟/月）',
    errorTitle: '输入参数存在错误，请检查：',
    errors: {
      empty_car_price: '请输入购车价。',
      invalid_car_price: '购车价必须是有效数字。',
      car_price_out_of_range: `购车价需大于 0 且不超过 ${MAX_CAR_PRICE_YUAN.toLocaleString()} 元。`,
      empty_down_payment: '请输入首付比例。',
      invalid_down_payment: '首付比例必须是有效数字。',
      down_payment_out_of_range: '首付比例需在 0%–100% 之间。',
      empty_loan_years: '请输入贷款年数。',
      invalid_loan_years: '贷款年数必须是有效数字。',
      loan_years_out_of_range: `贷款年数需在 0–${MAX_LOAN_YEARS} 年之间。`,
      loan_years_required_for_financing: '首付比例低于 100% 时，贷款年数必须大于 0。',
      empty_loan_rate: '请输入贷款年利率。',
      invalid_loan_rate: '贷款年利率必须是有效数字。',
      loan_rate_out_of_range: `贷款年利率需在 0%–${MAX_LOAN_RATE_PERCENT}% 之间。`,
      empty_annual_mileage: '请输入年均行驶里程。',
      invalid_annual_mileage: '年均行驶里程必须是有效数字。',
      annual_mileage_out_of_range: `年均行驶里程需大于 0 且不超过 ${MAX_ANNUAL_MILEAGE_KM.toLocaleString()} 公里。`,
      empty_consumption: '请输入百公里能耗。',
      invalid_consumption: '百公里能耗必须是有效数字。',
      consumption_out_of_range: `百公里能耗需大于 0 且不超过 ${MAX_CONSUMPTION_PER_100KM}。`,
      empty_energy_price: '请输入油价或电价。',
      invalid_energy_price: '油价或电价必须是有效数字。',
      energy_price_out_of_range: `油价或电价需在 0–${MAX_ENERGY_PRICE_YUAN} 元之间。`,
      empty_insurance: '请输入保险年均费用。',
      invalid_insurance: '保险年均费用必须是有效数字。',
      insurance_out_of_range: `保险年均费用需在 0–${MAX_ANNUAL_FEE_YUAN.toLocaleString()} 元之间。`,
      empty_maintenance: '请输入保养维修年均费用。',
      invalid_maintenance: '保养维修年均费用必须是有效数字。',
      maintenance_out_of_range: `保养维修年均费用需在 0–${MAX_ANNUAL_FEE_YUAN.toLocaleString()} 元之间。`,
      empty_parking: '请输入停车费月均金额。',
      invalid_parking: '停车费月均金额必须是有效数字。',
      parking_out_of_range: `停车费月均需在 0–${MAX_MONTHLY_PARKING_YUAN.toLocaleString()} 元之间。`,
      empty_depreciation: '请输入年折旧率。',
      invalid_depreciation: '年折旧率必须是有效数字。',
      depreciation_out_of_range: `年折旧率需在 0%–${MAX_DEPRECIATION_RATE_PERCENT}% 之间。`,
      empty_ride_price: '请输入打车单价。',
      invalid_ride_price: '打车单价必须是有效数字。',
      ride_price_out_of_range: `打车单价需大于 0 且不超过 ${MAX_RIDE_PRICE_PER_KM} 元/公里。`,
      empty_ride_trips: '请输入每月打车次数。',
      invalid_ride_trips: '每月打车次数必须是有效数字。',
      ride_trips_out_of_range: `每月打车次数需在 0–${MAX_MONTHLY_RIDE_TRIPS} 次之间。`,
      empty_custom_ride_mileage: '请输入自定义每月打车里程。',
      invalid_custom_ride_mileage: '每月打车里程必须是有效数字。',
      custom_ride_mileage_out_of_range: `每月打车里程需在 0–${MAX_MONTHLY_RIDE_MILEAGE_KM.toLocaleString()} 公里之间。`,
      empty_rental_daily_rate: '请输入租车日租金。',
      invalid_rental_daily_rate: '租车日租金必须是有效数字。',
      rental_daily_rate_out_of_range: `租车日租金需在 0–${MAX_RENTAL_DAILY_RATE_YUAN.toLocaleString()} 元之间。`,
      empty_rental_days: '请输入每月租车天数。',
      invalid_rental_days: '每月租车天数必须是有效数字。',
      rental_days_out_of_range: `每月租车天数需在 0–${MAX_MONTHLY_RENTAL_DAYS} 天之间。`,
      empty_hourly_wage: '请输入个人时薪。',
      invalid_hourly_wage: '个人时薪必须是有效数字。',
      hourly_wage_out_of_range: `个人时薪需在 0–${MAX_HOURLY_WAGE_YUAN.toLocaleString()} 元之间。`,
      invalid_wait_minutes: '打车等车时间必须是有效数字。',
      wait_minutes_out_of_range: `等车时间需在 0–${MAX_WAIT_MINUTES_PER_TRIP} 分钟之间。`,
      invalid_parking_search_minutes: '找车位时间必须是有效数字。',
      parking_search_minutes_out_of_range: `找车位时间需在 0–${MAX_PARKING_SEARCH_MINUTES_PER_DAY} 分钟之间。`,
      invalid_rental_pickup_minutes: '租车取还时间必须是有效数字。',
      rental_pickup_minutes_out_of_range: `租车取还时间需在 0–${MAX_RENTAL_PICKUP_MINUTES_PER_MONTH} 分钟之间。`,
    },
    kpiBestTitle: '最划算出行方式',
    kpiBestHint: (cash, time) => `含现金 ¥${cash} + 时间成本 ¥${time}/年`,
    kpiBreakevenTitle: '买车回本里程（vs 打车）',
    kpiBreakevenKm: km => `${km} km/年`,
    kpiBreakevenAlways: '全里程买车更省',
    kpiBreakevenNever: '买车难以回本',
    kpiBreakevenHint: '年里程超过该临界点后买车比打车更省',
    kpiResidualTitle: '5 年后预计车辆残值',
    kpiResidualHint: (rate, pmt) => `5 年残值率 ${rate}% · 贷款月供 ¥${pmt}`,
    kpiSavingsTitle: '年均比次优方案节省',
    kpiSavingsHint: secondName => `对比第二名「${secondName}」`,
    recommendationTitle: '综合测算结论',
    recommendationSummary: (best, annualTotal, savings, second) =>
      `当前设定下「${best}」最划算，年均总成本约 ¥${annualTotal}（含时间成本），每年比「${second}」节省约 ¥${savings}。`,
    highParkingWarning: (share, monthlyParking) =>
      `高停车费提醒：月均停车费 ¥${monthlyParking} 占买车年总成本的 ${share}%，显著拉高了买车回本门槛，建议优先评估打车或按需租车。`,
    conclusionTitle: '决策建议',
    conclusionBullets: [
      '年里程较低、日常通勤短途为主时，选网约车/打车通常最省，还能保留购车首付资金的流动性。',
      '年里程较高且小区/公司停车便宜（或有自建充电桩）时，买车单公里边际成本低，长期更划算。',
      '平时公共交通为主、仅周末或节假日偶尔长途自驾时，按天/按月租车往往在三者中性价比最高。',
    ],
    disclaimer: '注：以上测算基于静态参数假设与等额本息估算，未计入车牌指标费用、违章罚款、突发大修及首付理财机会收益，结果仅供参考。',
    comparisonTitle: '三种出行方式年度与 5 年成本对比明细',
    colMetric: '费用 / 成本项目',
    rowDepreciation: '车辆年均折旧（5 年摊销）',
    rowInterest: '贷款年均利息（5 年内摊销）',
    rowEnergy: '能源 / 打车车费（年）',
    rowFixedFees: '保险 + 保养 + 停车 / 年租金',
    rowCashTotal: '年均直接现金 + 折旧成本',
    rowTimeCost: '时间机会成本（等车/找车位/取还）',
    rowAnnualTotal: '年均综合总成本',
    rowFiveYearTotal: '5 年持有总成本',
    rowCostPerKm: '折合每公里综合成本',
    recommendedBadge: '推荐最优',
    mileageChartTitle: '按年里程变化的成本交叉对比',
    mileageChartSubtitle: '展示年行驶里程从低到高变化时，买车、打车、租车的年均总成本变化与优劣交叉点',
    mileageAxisLabel: '年行驶里程 (km)',
    annualCostAxisLabel: '年均总成本 (元)',
    currentMileageTag: km => `当前 ${km} km`,
    optimalSegmentsTitle: '按年里程分段最优方案区间',
    segmentRange: (from, to) => (to !== null ? `${from} – ${to} km/年` : `${from} km/年以上`),
    crossoverDetailsTitle: '两两方案交叉临界点',
    crossoverPairLabels: {
      own_vs_ride: '买车 vs 打车',
      own_vs_rental: '买车 vs 租车',
      ride_vs_rental: '打车 vs 租车',
    },
    crossoverAtKm: km => `交叉点：${km} km/年`,
    crossoverAlwaysFirst: first => `全里程「${first}」更省`,
    crossoverAlwaysSecond: second => `全里程「${second}」更省`,
    crossoverParallel: '两条曲线平行（同斜率）',
    fiveYearTitle: '5 年持有累计总成本曲线与资产变化',
    fiveYearSubtitle: '含买车累计净成本（折旧+利息+养车+时间）、买车累计现金流出、车辆残值与剩余贷款本金',
    colYear: '持有年限',
    colOwnNet: '买车累计净成本',
    colOwnCash: '买车累计现金流',
    colResidual: '年末车辆残值',
    colRideCum: '打车累计成本',
    colRentalCum: '租车累计成本',
    yearLabel: y => `第 ${y} 年`,
    qualitativeTitle: '便利性与灵活性定性对比提示',
    qualitativeRows: [
      {
        dimension: '极端天气 / 紧急出行',
        own: '高：随时出发，雨雪天和深夜无需排队加价',
        ride: '中：早晚高峰或暴雨天气可能排队、动态加价',
        rental: '中低：需提前预约取车，临时应急不方便',
      },
      {
        dimension: '日常精力与维护负担',
        own: '较低：需处理年检、保险、保养、洗车及找车位',
        ride: '高：下车即走，零车辆维护与停车烦恼',
        rental: '中：无长期养车负担，但每次需验车与取还',
      },
      {
        dimension: '资金占用与资产流动性',
        own: '低：首付与车价沉淀为折旧资产，流动性差',
        ride: '高：零大额前置支出，资金可自由理财',
        rental: '高：按需付费，无需大额锁死现金流',
      },
      {
        dimension: '长途自驾 / 空间灵活性',
        own: '高：车内可常备儿童座椅、露营等个人物品',
        ride: '低：跨城长途费用高，后备箱空间不可控',
        rental: '高：可按每次出行人数灵活选轿车/SUV/MPV',
      },
    ],
    copySummary: {
      header: '【买车 vs 打车/租车 成本对比结果】',
      best: (name, total) => `最划算方案：${name}（年均总成本 ¥${total}）`,
      ownLine: (total, cash) => `自有私家车：¥${total}/年（不含时间 ¥${cash}/年）`,
      rideLine: (total, cash) => `网约车/打车：¥${total}/年（不含时间 ¥${cash}/年）`,
      rentalLine: (total, cash) => `长租/按天租车：¥${total}/年（不含时间 ¥${cash}/年）`,
      breakevenLine: val => `买车回本里程（vs 打车）：${val}`,
      note: '（结果仅供参考）',
    },
  },
  'en-US': {
    presetsTitle: 'Scenario Presets',
    presetLabels: {
      standard_commute: 'Standard 12k km/yr',
      low_mileage_ride: 'Low Mileage 4k km/yr',
      high_mileage_own: 'High Mileage 26k km/yr',
      occasional_rental: 'Occasional Rental 8k km/yr',
      high_parking_city: 'High Parking ¥2,000/mo',
      ev_commuter: 'EV Commuter 18k km/yr',
    },
    copyResult: 'Copy Summary',
    resetBtn: 'Reset Defaults',
    clearBtn: 'Clear Inputs',
    optionNames: {
      own: 'Own Car',
      ride: 'Ride-Hailing / Taxi',
      rental: 'Car Rental / Leasing',
    },
    optionShort: {
      own: 'Own Car',
      ride: 'Ride-Hailing',
      rental: 'Rental',
    },
    carSectionTitle: '1. Car Price, Financing & Depreciation',
    carPriceLabel: 'Car Purchase Price (¥)',
    downPaymentLabel: 'Down Payment (%)',
    loanYearsLabel: 'Loan Term (Years)',
    loanRateLabel: 'Loan Annual Rate (%)',
    deprRateLabel: 'Annual Depreciation Rate (%)',
    deprPreview: (rate5Y, val5Y) => `5-year residual value: ~${rate5Y}% (~¥${val5Y})`,
    mileageSectionTitle: '2. Mileage, Energy & Ownership Fees',
    annualMileageLabel: 'Annual Mileage (km/yr)',
    powertrainLabel: 'Powertrain',
    powertrainGas: 'Gasoline (L/100km)',
    powertrainEv: 'Electric (kWh/100km)',
    consumptionLabel: pt => (pt === 'gas' ? 'Fuel Consumption (L/100km)' : 'Energy Consumption (kWh/100km)'),
    energyPriceLabel: pt => (pt === 'gas' ? 'Fuel Price (¥/L)' : 'Electricity Price (¥/kWh)'),
    insuranceLabel: 'Annual Insurance (¥/yr)',
    maintenanceLabel: 'Annual Maintenance & Repair (¥/yr)',
    parkingLabel: 'Monthly Parking Fee (¥/mo)',
    rideRentalSectionTitle: '3. Ride-Hailing, Rental & Time Value',
    ridePriceLabel: 'Ride-Hailing Rate (¥/km)',
    monthlyRideTripsLabel: 'Monthly Ride Trips (trips/mo)',
    syncRideMileageLabel: 'Compare ride-hailing on the same annual mileage (uncheck for custom)',
    customRideMileageLabel: 'Custom Monthly Ride Mileage (km/mo)',
    rentalDailyRateLabel: 'Rental Daily Rate (¥/day)',
    monthlyRentalDaysLabel: 'Monthly Rental Days (days/mo)',
    hourlyWageLabel: 'Hourly Wage (¥/hr, for wait & parking search time)',
    timeAssumptionsLabel: 'Time Cost Assumptions (Optional)',
    waitMinutesLabel: 'Ride Wait (min/trip)',
    parkingSearchMinutesLabel: 'Parking Search (min/day)',
    rentalPickupMinutesLabel: 'Rental Pickup/Return (min/mo)',
    errorTitle: 'Please fix the invalid inputs:',
    errors: {
      empty_car_price: 'Car purchase price is required.',
      invalid_car_price: 'Car purchase price must be a valid number.',
      car_price_out_of_range: `Car purchase price must be > 0 and <= ${MAX_CAR_PRICE_YUAN.toLocaleString()}.`,
      empty_down_payment: 'Down payment % is required.',
      invalid_down_payment: 'Down payment % must be a valid number.',
      down_payment_out_of_range: 'Down payment % must be between 0 and 100.',
      empty_loan_years: 'Loan years is required.',
      invalid_loan_years: 'Loan years must be a valid number.',
      loan_years_out_of_range: `Loan years must be between 0 and ${MAX_LOAN_YEARS}.`,
      loan_years_required_for_financing: 'Loan years must be > 0 when down payment < 100%.',
      empty_loan_rate: 'Loan annual rate is required.',
      invalid_loan_rate: 'Loan annual rate must be a valid number.',
      loan_rate_out_of_range: `Loan annual rate must be between 0% and ${MAX_LOAN_RATE_PERCENT}%.`,
      empty_annual_mileage: 'Annual mileage is required.',
      invalid_annual_mileage: 'Annual mileage must be a valid number.',
      annual_mileage_out_of_range: `Annual mileage must be > 0 and <= ${MAX_ANNUAL_MILEAGE_KM.toLocaleString()} km.`,
      empty_consumption: 'Energy consumption is required.',
      invalid_consumption: 'Energy consumption must be a valid number.',
      consumption_out_of_range: `Consumption must be > 0 and <= ${MAX_CONSUMPTION_PER_100KM}.`,
      empty_energy_price: 'Energy unit price is required.',
      invalid_energy_price: 'Energy unit price must be a valid number.',
      energy_price_out_of_range: `Energy price must be between 0 and ${MAX_ENERGY_PRICE_YUAN}.`,
      empty_insurance: 'Annual insurance is required.',
      invalid_insurance: 'Annual insurance must be a valid number.',
      insurance_out_of_range: `Annual insurance must be between 0 and ${MAX_ANNUAL_FEE_YUAN.toLocaleString()}.`,
      empty_maintenance: 'Annual maintenance is required.',
      invalid_maintenance: 'Annual maintenance must be a valid number.',
      maintenance_out_of_range: `Annual maintenance must be between 0 and ${MAX_ANNUAL_FEE_YUAN.toLocaleString()}.`,
      empty_parking: 'Monthly parking fee is required.',
      invalid_parking: 'Monthly parking fee must be a valid number.',
      parking_out_of_range: `Monthly parking must be between 0 and ${MAX_MONTHLY_PARKING_YUAN.toLocaleString()}.`,
      empty_depreciation: 'Annual depreciation rate is required.',
      invalid_depreciation: 'Annual depreciation rate must be a valid number.',
      depreciation_out_of_range: `Depreciation rate must be between 0% and ${MAX_DEPRECIATION_RATE_PERCENT}%.`,
      empty_ride_price: 'Ride-hailing rate per km is required.',
      invalid_ride_price: 'Ride-hailing rate must be a valid number.',
      ride_price_out_of_range: `Ride-hailing rate must be > 0 and <= ${MAX_RIDE_PRICE_PER_KM}.`,
      empty_ride_trips: 'Monthly ride trips is required.',
      invalid_ride_trips: 'Monthly ride trips must be a valid number.',
      ride_trips_out_of_range: `Monthly ride trips must be between 0 and ${MAX_MONTHLY_RIDE_TRIPS}.`,
      empty_custom_ride_mileage: 'Custom monthly ride mileage is required.',
      invalid_custom_ride_mileage: 'Custom monthly ride mileage must be a valid number.',
      custom_ride_mileage_out_of_range: `Custom monthly ride mileage must be between 0 and ${MAX_MONTHLY_RIDE_MILEAGE_KM.toLocaleString()}.`,
      empty_rental_daily_rate: 'Rental daily rate is required.',
      invalid_rental_daily_rate: 'Rental daily rate must be a valid number.',
      rental_daily_rate_out_of_range: `Rental daily rate must be between 0 and ${MAX_RENTAL_DAILY_RATE_YUAN.toLocaleString()}.`,
      empty_rental_days: 'Monthly rental days is required.',
      invalid_rental_days: 'Monthly rental days must be a valid number.',
      rental_days_out_of_range: `Monthly rental days must be between 0 and ${MAX_MONTHLY_RENTAL_DAYS}.`,
      empty_hourly_wage: 'Hourly wage is required.',
      invalid_hourly_wage: 'Hourly wage must be a valid number.',
      hourly_wage_out_of_range: `Hourly wage must be between 0 and ${MAX_HOURLY_WAGE_YUAN.toLocaleString()}.`,
      invalid_wait_minutes: 'Wait time must be a valid number.',
      wait_minutes_out_of_range: `Wait time must be between 0 and ${MAX_WAIT_MINUTES_PER_TRIP} min.`,
      invalid_parking_search_minutes: 'Parking search time must be a valid number.',
      parking_search_minutes_out_of_range: `Parking search time must be between 0 and ${MAX_PARKING_SEARCH_MINUTES_PER_DAY} min.`,
      invalid_rental_pickup_minutes: 'Rental pickup time must be a valid number.',
      rental_pickup_minutes_out_of_range: `Rental pickup time must be between 0 and ${MAX_RENTAL_PICKUP_MINUTES_PER_MONTH} min.`,
    },
    kpiBestTitle: 'Best Value Option',
    kpiBestHint: (cash, time) => `Cash+Depr ¥${cash} + Time ¥${time}/yr`,
    kpiBreakevenTitle: 'Own Car Breakeven (vs Ride)',
    kpiBreakevenKm: km => `${km} km/yr`,
    kpiBreakevenAlways: 'Own Car Always Cheaper',
    kpiBreakevenNever: 'Never Pays Back',
    kpiBreakevenHint: 'Annual mileage above which owning beats ride-hailing',
    kpiResidualTitle: 'Est. 5-Year Residual Value',
    kpiResidualHint: (rate, pmt) => `${rate}% residual · Loan ¥${pmt}/mo`,
    kpiSavingsTitle: 'Annual Savings vs 2nd Best',
    kpiSavingsHint: secondName => `Compared to ${secondName}`,
    recommendationTitle: 'Verdict Summary',
    recommendationSummary: (best, annualTotal, savings, second) =>
      `"${best}" is the most cost-effective at ¥${annualTotal}/yr (including time cost), saving ¥${savings}/yr vs "${second}".`,
    highParkingWarning: (share, monthlyParking) =>
      `High Parking Cost Alert: ¥${monthlyParking}/mo parking accounts for ${share}% of annual car ownership cost, making buying a car unattractive unless mileage is very high.`,
    conclusionTitle: 'Decision Guidelines',
    conclusionBullets: [
      'Low annual mileage & short urban trips: Ride-hailing is usually cheapest and preserves capital liquidity.',
      'High annual mileage & affordable parking (or home EV charger): Owning a car wins thanks to low per-km marginal cost.',
      'Public transit daily + occasional weekend/road trips: Short-term/periodic car rental often beats both owning and ride-hailing.',
    ],
    disclaimer: 'Note: Estimates use static parameters and standard amortizing loans, excluding license plate fees, tickets, or investment return on down payment. Results are for reference only.',
    comparisonTitle: 'Annual & 5-Year Cost Breakdown',
    colMetric: 'Cost Component',
    rowDepreciation: 'Annual Depreciation (5-yr avg)',
    rowInterest: 'Annual Loan Interest (within 5 yrs)',
    rowEnergy: 'Energy / Ride Fares (Annual)',
    rowFixedFees: 'Insurance + Maint. + Parking / Rent',
    rowCashTotal: 'Annual Direct Cash + Depreciation',
    rowTimeCost: 'Time Opportunity Cost',
    rowAnnualTotal: 'Total Annual Cost (incl. Time)',
    rowFiveYearTotal: '5-Year Total Cost',
    rowCostPerKm: 'Effective Cost per km',
    recommendedBadge: 'Best Value',
    mileageChartTitle: 'Cost Crossover by Annual Mileage',
    mileageChartSubtitle: 'Shows how annual total cost scales with mileage and where the optimal option shifts',
    mileageAxisLabel: 'Annual Mileage (km)',
    annualCostAxisLabel: 'Annual Cost (¥)',
    currentMileageTag: km => `Current ${km} km`,
    optimalSegmentsTitle: 'Optimal Option by Mileage Bracket',
    segmentRange: (from, to) => (to !== null ? `${from} – ${to} km/yr` : `${from}+ km/yr`),
    crossoverDetailsTitle: 'Pairwise Crossover Points',
    crossoverPairLabels: {
      own_vs_ride: 'Own Car vs Ride-Hailing',
      own_vs_rental: 'Own Car vs Rental',
      ride_vs_rental: 'Ride-Hailing vs Rental',
    },
    crossoverAtKm: km => `Crosses at ${km} km/yr`,
    crossoverAlwaysFirst: first => `${first} cheaper at all mileages`,
    crossoverAlwaysSecond: second => `${second} cheaper at all mileages`,
    crossoverParallel: 'Parallel lines (equal per-km slope)',
    fiveYearTitle: '5-Year Cumulative Cost Curve & Equity',
    fiveYearSubtitle: 'Includes own car cumulative net cost, cash outflow, remaining resale value, and cumulative ride/rental totals',
    colYear: 'Year',
    colOwnNet: 'Own Car Cum. Net',
    colOwnCash: 'Own Car Cash Outflow',
    colResidual: 'Resale Value',
    colRideCum: 'Ride-Hailing Cum.',
    colRentalCum: 'Rental Cum.',
    yearLabel: y => `Year ${y}`,
    qualitativeTitle: 'Convenience & Flexibility Comparison',
    qualitativeRows: [
      {
        dimension: 'Bad Weather / Emergencies',
        own: 'High: Immediate departure anytime without surge pricing',
        ride: 'Medium: Peak-hour wait times & surge fares in bad weather',
        rental: 'Low-Med: Requires booking and pickup/return planning',
      },
      {
        dimension: 'Maintenance & Parking Hassle',
        own: 'Lower: Inspections, insurance, repairs, and parking search',
        ride: 'High: Door-to-door convenience with zero upkeep',
        rental: 'Medium: No upkeep, though pickup/inspection takes time',
      },
      {
        dimension: 'Capital Liquidity',
        own: 'Low: Down payment and equity locked in a depreciating asset',
        ride: 'High: Pay-as-you-go with full capital flexibility',
        rental: 'High: No large upfront lock-in',
      },
      {
        dimension: 'Road Trips & Cargo Space',
        own: 'High: Keep child seats or gear stored permanently',
        ride: 'Low: Expensive for intercity trips; variable trunk space',
        rental: 'High: Pick sedan/SUV/MPV tailored to each trip',
      },
    ],
    copySummary: {
      header: '[Own Car vs Ride-Hailing / Rental Cost Comparison]',
      best: (name, total) => `Best Option: ${name} (¥${total}/yr)`,
      ownLine: (total, cash) => `Own Car: ¥${total}/yr (excl. time ¥${cash}/yr)`,
      rideLine: (total, cash) => `Ride-Hailing: ¥${total}/yr (excl. time ¥${cash}/yr)`,
      rentalLine: (total, cash) => `Car Rental: ¥${total}/yr (excl. time ¥${cash}/yr)`,
      breakevenLine: val => `Own vs Ride Breakeven Mileage: ${val}`,
      note: '(Results are for reference only)',
    },
  },
  'ja-JP': {
    presetsTitle: '利用シーンプリセット',
    presetLabels: {
      standard_commute: '標準通勤 1.2万km',
      low_mileage_ride: '低走行・配車お得 4000km',
      high_mileage_own: '長距離・マイカー有利 2.6万km',
      occasional_rental: '週末レンタカー 8000km',
      high_parking_city: '都市部高駐車場 2000元/月',
      ev_commuter: 'EVマイカー 1.8万km',
    },
    copyResult: '比較結果をコピー',
    resetBtn: '初期値に戻す',
    clearBtn: '入力クリア',
    optionNames: {
      own: 'マイカー所有',
      ride: '配車アプリ / タクシー',
      rental: 'レンタカー / 長期リース',
    },
    optionShort: {
      own: 'マイカー',
      ride: '配車',
      rental: 'レンタカー',
    },
    carSectionTitle: '1. 車両価格・ローン・減価償却',
    carPriceLabel: '車両購入価格（元）',
    downPaymentLabel: '頭金比率（%）',
    loanYearsLabel: 'ローン年数（年）',
    loanRateLabel: 'ローン年利（%）',
    deprRateLabel: '年間減価償却率（%）',
    deprPreview: (rate5Y, val5Y) => `5年後の推定残価率：約 ${rate5Y}%（約 ¥${val5Y}）`,
    mileageSectionTitle: '2. 年間走行距離・燃費電費・維持費',
    annualMileageLabel: '年間走行距離（km/年）',
    powertrainLabel: 'パワートレイン',
    powertrainGas: 'ガソリン車（L/100km）',
    powertrainEv: 'EV 電気自動車（kWh/100km）',
    consumptionLabel: pt => (pt === 'gas' ? '燃費（L/100km）' : '電費（kWh/100km）'),
    energyPriceLabel: pt => (pt === 'gas' ? 'ガソリン単価（元/L）' : '電気単価（元/kWh）'),
    insuranceLabel: '年間自動車保険料（元/年）',
    maintenanceLabel: '年間整備・車検費（元/年）',
    parkingLabel: '月額駐車場代（元/月）',
    rideRentalSectionTitle: '3. 配車・レンタカー・時間コスト',
    ridePriceLabel: '配車単価（元/km）',
    monthlyRideTripsLabel: '月間配車回数（回/月）',
    syncRideMileageLabel: '年間走行距離と同距離で配車コストを比較（オフで独自距離を指定）',
    customRideMileageLabel: 'カスタム月間配車距離（km/月）',
    rentalDailyRateLabel: 'レンタカー日額料金（元/日）',
    monthlyRentalDaysLabel: '月間レンタル日数（日/月）',
    hourlyWageLabel: '時給換算（元/時・待ち時間や駐車探索コスト用）',
    timeAssumptionsLabel: '時間コスト前提（任意調整）',
    waitMinutesLabel: '配車待ち時間（分/回）',
    parkingSearchMinutesLabel: '駐車場探し時間（分/日）',
    rentalPickupMinutesLabel: '貸出・返却手間（分/月）',
    errorTitle: '入力エラーを確認してください：',
    errors: {
      empty_car_price: '車両購入価格を入力してください。',
      invalid_car_price: '車両購入価格は有効な数値で入力してください。',
      car_price_out_of_range: `車両購入価格は 0 より大きく ${MAX_CAR_PRICE_YUAN.toLocaleString()} 以下にしてください。`,
      empty_down_payment: '頭金比率を入力してください。',
      invalid_down_payment: '頭金比率は有効な数値で入力してください。',
      down_payment_out_of_range: '頭金比率は 0%–100% の範囲で入力してください。',
      empty_loan_years: 'ローン年数を入力してください。',
      invalid_loan_years: 'ローン年数は有効な数値で入力してください。',
      loan_years_out_of_range: `ローン年数は 0–${MAX_LOAN_YEARS} 年の範囲にしてください。`,
      loan_years_required_for_financing: '頭金が 100% 未満の場合、ローン年数は 0 より大きくする必要があります。',
      empty_loan_rate: 'ローン年利を入力してください。',
      invalid_loan_rate: 'ローン年利は有効な数値で入力してください。',
      loan_rate_out_of_range: `ローン年利は 0%–${MAX_LOAN_RATE_PERCENT}% の範囲にしてください。`,
      empty_annual_mileage: '年間走行距離を入力してください。',
      invalid_annual_mileage: '年間走行距離は有効な数値で入力してください。',
      annual_mileage_out_of_range: `年間走行距離は 0 より大きく ${MAX_ANNUAL_MILEAGE_KM.toLocaleString()} km 以下にしてください。`,
      empty_consumption: '燃費・電費を入力してください。',
      invalid_consumption: '燃費・電費は有効な数値で入力してください。',
      consumption_out_of_range: `燃費・電費は 0 より大きく ${MAX_CONSUMPTION_PER_100KM} 以下にしてください。`,
      empty_energy_price: '燃料・電気単価を入力してください。',
      invalid_energy_price: '燃料・電気単価は有効な数値で入力してください。',
      energy_price_out_of_range: `単価は 0–${MAX_ENERGY_PRICE_YUAN} の範囲にしてください。`,
      empty_insurance: '年間保険料を入力してください。',
      invalid_insurance: '年間保険料は有効な数値で入力してください。',
      insurance_out_of_range: `年間保険料は 0–${MAX_ANNUAL_FEE_YUAN.toLocaleString()} の範囲にしてください。`,
      empty_maintenance: '年間整備費を入力してください。',
      invalid_maintenance: '年間整備費は有効な数値で入力してください。',
      maintenance_out_of_range: `年間整備費は 0–${MAX_ANNUAL_FEE_YUAN.toLocaleString()} の範囲にしてください。`,
      empty_parking: '月額駐車場代を入力してください。',
      invalid_parking: '月額駐車場代は有効な数値で入力してください。',
      parking_out_of_range: `月額駐車場代は 0–${MAX_MONTHLY_PARKING_YUAN.toLocaleString()} の範囲にしてください。`,
      empty_depreciation: '年間減価償却率を入力してください。',
      invalid_depreciation: '年間減価償却率は有効な数値で入力してください。',
      depreciation_out_of_range: `減価償却率は 0%–${MAX_DEPRECIATION_RATE_PERCENT}% の範囲にしてください。`,
      empty_ride_price: '配車単価を入力してください。',
      invalid_ride_price: '配車単価は有効な数値で入力してください。',
      ride_price_out_of_range: `配車単価は 0 より大きく ${MAX_RIDE_PRICE_PER_KM} 以下にしてください。`,
      empty_ride_trips: '月間配車回数を入力してください。',
      invalid_ride_trips: '月間配車回数は有効な数値で入力してください。',
      ride_trips_out_of_range: `月間配車回数は 0–${MAX_MONTHLY_RIDE_TRIPS} 回の範囲にしてください。`,
      empty_custom_ride_mileage: 'カスタム月間配車距離を入力してください。',
      invalid_custom_ride_mileage: 'カスタム月間配車距離は有効な数値で入力してください。',
      custom_ride_mileage_out_of_range: `カスタム月間配車距離は 0–${MAX_MONTHLY_RIDE_MILEAGE_KM.toLocaleString()} km の範囲にしてください。`,
      empty_rental_daily_rate: 'レンタカー日額料金を入力してください。',
      invalid_rental_daily_rate: 'レンタカー日額料金は有効な数値で入力してください。',
      rental_daily_rate_out_of_range: `日額料金は 0–${MAX_RENTAL_DAILY_RATE_YUAN.toLocaleString()} の範囲にしてください。`,
      empty_rental_days: '月間レンタル日数を入力してください。',
      invalid_rental_days: '月間レンタル日数は有効な数値で入力してください。',
      rental_days_out_of_range: `月間レンタル日数は 0–${MAX_MONTHLY_RENTAL_DAYS} 日の範囲にしてください。`,
      empty_hourly_wage: '時給を入力してください。',
      invalid_hourly_wage: '時給は有効な数値で入力してください。',
      hourly_wage_out_of_range: `時給は 0–${MAX_HOURLY_WAGE_YUAN.toLocaleString()} の範囲にしてください。`,
      invalid_wait_minutes: '待ち時間は有効な数値で入力してください。',
      wait_minutes_out_of_range: `待ち時間は 0–${MAX_WAIT_MINUTES_PER_TRIP} 分の範囲にしてください。`,
      invalid_parking_search_minutes: '駐車場探し時間は有効な数値で入力してください。',
      parking_search_minutes_out_of_range: `駐車場探し時間は 0–${MAX_PARKING_SEARCH_MINUTES_PER_DAY} 分の範囲にしてください。`,
      invalid_rental_pickup_minutes: '貸出・返却時間は有効な数値で入力してください。',
      rental_pickup_minutes_out_of_range: `貸出・返却時間は 0–${MAX_RENTAL_PICKUP_MINUTES_PER_MONTH} 分の範囲にしてください。`,
    },
    kpiBestTitle: '最もお得な移動手段',
    kpiBestHint: (cash, time) => `現金+償却 ¥${cash} + 時間コスト ¥${time}/年`,
    kpiBreakevenTitle: 'マイカー損益分岐走行距離',
    kpiBreakevenKm: km => `${km} km/年`,
    kpiBreakevenAlways: '全距離でマイカー有利',
    kpiBreakevenNever: 'マイカー回収困難',
    kpiBreakevenHint: 'この年間走行距離を超えると配車より購入がお得',
    kpiResidualTitle: '5年後の推定車両残価',
    kpiResidualHint: (rate, pmt) => `残価率 ${rate}% · ローン月額 ¥${pmt}`,
    kpiSavingsTitle: '2位プランとの年間差額',
    kpiSavingsHint: secondName => `「${secondName}」との比較`,
    recommendationTitle: '総合判定サマリー',
    recommendationSummary: (best, annualTotal, savings, second) =>
      `現在の条件では「${best}」が最も経済的で、年間総コストは ¥${annualTotal}（時間価値含む）、「${second}」より年間約 ¥${savings} 節約できます。`,
    highParkingWarning: (share, monthlyParking) =>
      `高額駐車場警告：月額 ¥${monthlyParking} の駐車場代がマイカー年間コストの ${share}% を占めており、所有の採算が悪化しています。`,
    conclusionTitle: '判断の目安',
    conclusionBullets: [
      '年間走行距離が少なく短距離移動が中心なら、配車アプリが最安で資金流動性も保てます。',
      '走行距離が多く駐車場代が安い場合（特に自宅充電可能なEV）は、マイカー所有が長期的に有利です。',
      '普段は公共交通を使い週末や旅行時だけ車に乗るなら、都度レンタカーが最も高コスパになりやすいです。',
    ],
    disclaimer: '※本計算は静的パラメータと元利均等返済による概算であり、ナンバー取得費・突発修理・頭金の運用機会収益は含みません。結果は参考値としてご利用ください。',
    comparisonTitle: '3方式の年間・5年間コスト詳細比較',
    colMetric: 'コスト項目',
    rowDepreciation: '年間減価償却（5年平均）',
    rowInterest: '年間ローン利息（5年平均）',
    rowEnergy: '燃料・電気代 / 配車運賃（年）',
    rowFixedFees: '保険・整備・駐車場 / レンタル料',
    rowCashTotal: '年間直接支出 + 償却コスト',
    rowTimeCost: '時間機会コスト（待ち・駐車・手続）',
    rowAnnualTotal: '年間総合コスト',
    rowFiveYearTotal: '5年間累計総コスト',
    rowCostPerKm: '1kmあたり実質コスト',
    recommendedBadge: 'おすすめ最安',
    mileageChartTitle: '年間走行距離別のコスト交差グラフ',
    mileageChartSubtitle: '走行距離の増加に伴う3方式の年間コスト推移と優劣の逆転ポイント',
    mileageAxisLabel: '年間走行距離 (km)',
    annualCostAxisLabel: '年間総コスト (元)',
    currentMileageTag: km => `現在 ${km} km`,
    optimalSegmentsTitle: '走行距離帯別の最適プラン区間',
    segmentRange: (from, to) => (to !== null ? `${from} – ${to} km/年` : `${from} km/年以上`),
    crossoverDetailsTitle: '2者間損益分岐点',
    crossoverPairLabels: {
      own_vs_ride: 'マイカー vs 配車',
      own_vs_rental: 'マイカー vs レンタカー',
      ride_vs_rental: '配車 vs レンタカー',
    },
    crossoverAtKm: km => `分岐点：${km} km/年`,
    crossoverAlwaysFirst: first => `全距離で「${first}」が有利`,
    crossoverAlwaysSecond: second => `全距離で「${second}」が有利`,
    crossoverParallel: '平行線（1km単価が同一）',
    fiveYearTitle: '5年間累計総コスト曲線と残価推移',
    fiveYearSubtitle: 'マイカー累計実質コスト・現金支出・車両残価と配車・レンタカー累計コストの比較',
    colYear: '経過年数',
    colOwnNet: 'マイカー累計実質',
    colOwnCash: 'マイカー現金支出',
    colResidual: '年末車両残価',
    colRideCum: '配車累計コスト',
    colRentalCum: 'レンタカー累計',
    yearLabel: y => `${y}年目`,
    qualitativeTitle: '利便性・柔軟性の定性比較',
    qualitativeRows: [
      {
        dimension: '悪天候・緊急時の即応性',
        own: '高：深夜や悪天候でも待たずにすぐ出発可能',
        ride: '中：ピーク時や雨天時は配車待ちや割増料金が発生',
        rental: '低〜中：事前予約と店舗受取が必要で急用に不向き',
      },
      {
        dimension: '維持管理・駐車の負担',
        own: '低め：車検・保険・整備・駐車場探しの手間あり',
        ride: '高：乗り降りだけで維持・駐車の負担ゼロ',
        rental: '中：維持費不要だが毎回の受取・返却手続きあり',
      },
      {
        dimension: '資金拘束と流動性',
        own: '低：頭金と車両価値が償却資産に固定化される',
        ride: '高：使った分だけの従量課金で手元資金が自由',
        rental: '高：まとまった初期投資が不要',
      },
      {
        dimension: '長距離ドライブ・積載性',
        own: '高：チャイルドシートや荷物を常時積載可能',
        ride: '低：長距離は割高で車種・トランク容量も不定',
        rental: '高：人数や用途に応じセダン・SUV・ミニバン選択可',
      },
    ],
    copySummary: {
      header: '【マイカー vs 配車・レンタカー コスト比較結果】',
      best: (name, total) => `最安プラン：${name}（年間総コスト ¥${total}）`,
      ownLine: (total, cash) => `マイカー所有：¥${total}/年（時間コスト除き ¥${cash}/年）`,
      rideLine: (total, cash) => `配車アプリ：¥${total}/年（時間コスト除き ¥${cash}/年）`,
      rentalLine: (total, cash) => `レンタカー：¥${total}/年（時間コスト除き ¥${cash}/年）`,
      breakevenLine: val => `マイカー損益分岐点（vs 配車）：${val}`,
      note: '（結果は参考値です）',
    },
  },
}

const OPTION_COLORS: Record<TransportOptionId, { stroke: string; badge: string; dot: string }> = {
  own: {
    stroke: '#3b82f6',
    badge: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    dot: 'bg-blue-500',
  },
  ride: {
    stroke: '#f59e0b',
    badge: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500',
  },
  rental: {
    stroke: '#10b981',
    badge: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500',
  },
}

export default function OwnCarVsRideHailing() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [input, setInput] = useState<OwnCarVsRideHailingInput>(() =>
    createDefaultOwnCarVsRideHailingInput()
  )

  const updateField = <K extends keyof OwnCarVsRideHailingInput>(
    key: K,
    value: OwnCarVsRideHailingInput[K]
  ) => {
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const handlePowertrainChange = (next: PowertrainType) => {
    setInput(prev => {
      if (prev.powertrain === next) return prev
      return {
        ...prev,
        powertrain: next,
        consumptionPer100Km: next === 'ev' ? '15.0' : '7.5',
        energyUnitPriceYuan: next === 'ev' ? '0.8' : '7.8',
      }
    })
  }

  const applyPreset = (preset: ScenarioPreset) => {
    setInput({ ...preset.input })
  }

  const clearInputs = () => {
    setInput({
      carPurchasePriceYuan: '',
      downPaymentPercent: '',
      loanYears: '',
      loanAnnualRatePercent: '',
      annualMileageKm: '',
      powertrain: 'gas',
      consumptionPer100Km: '',
      energyUnitPriceYuan: '',
      annualInsuranceYuan: '',
      annualMaintenanceYuan: '',
      monthlyParkingYuan: '',
      annualDepreciationRatePercent: '',
      rideHailingPricePerKm: '',
      monthlyRideTrips: '',
      syncRideMileageWithAnnual: true,
      customMonthlyRideMileageKm: '',
      rentalDailyRateYuan: '',
      monthlyRentalDays: '',
      hourlyWageYuan: '',
      rideWaitMinutesPerTrip: '6',
      ownCarParkingSearchMinutesPerDay: '5',
      rentalPickupMinutesPerMonth: '40',
    })
  }

  const outcome = useMemo(() => calculateOwnCarVsRideHailing(input), [input])

  const deprPreview = useMemo(() => {
    const price = Number(input.carPurchasePriceYuan)
    const rate = Number(input.annualDepreciationRatePercent)
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(rate) || rate < 0 || rate > 60) {
      return null
    }
    const residualRatio = Math.pow(1 - rate / 100, 5)
    return {
      rate5Y: (residualRatio * 100).toFixed(1),
      val5Y: formatInt(price * residualRatio),
    }
  }, [input.carPurchasePriceYuan, input.annualDepreciationRatePercent])

  const copyText = useMemo(() => {
    if (!('data' in outcome)) return ''
    const d = outcome.data
    const breakevenStr =
      d.ownVsRideBreakevenStatus === 'reachable' && d.ownVsRideBreakevenKm !== null
        ? ui.kpiBreakevenKm(formatInt(d.ownVsRideBreakevenKm))
        : d.ownVsRideBreakevenStatus === 'always_own'
        ? ui.kpiBreakevenAlways
        : ui.kpiBreakevenNever
    return [
      ui.copySummary.header,
      ui.copySummary.best(ui.optionNames[d.bestOption], formatMoney(d.rankedOptions[0].annualTotalCostYuan)),
      ui.copySummary.ownLine(
        formatMoney(d.ownCar.annualTotalCostYuan),
        formatMoney(d.ownCar.annualCashCostYuan + d.ownCar.annualDepreciationYuan + d.ownCar.annualInterestYuan)
      ),
      ui.copySummary.rideLine(formatMoney(d.rideHailing.annualTotalCostYuan), formatMoney(d.rideHailing.annualCashCostYuan)),
      ui.copySummary.rentalLine(formatMoney(d.rental.annualTotalCostYuan), formatMoney(d.rental.annualCashCostYuan)),
      ui.copySummary.breakevenLine(breakevenStr),
      ui.copySummary.note,
    ].join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {'data' in outcome && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={() => setInput(createDefaultOwnCarVsRideHailingInput())}
                className="btn-secondary btn-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button type="button" onClick={clearInputs} className="btn-ghost btn-sm">
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/40 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetLabels[p.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card 1: Car Purchase & Financing */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Car className="w-4 h-4 text-blue-500" />
              <h2>{ui.carSectionTitle}</h2>
            </div>

            <div>
              <label className="label text-xs">{ui.carPriceLabel}</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={input.carPurchasePriceYuan}
                onChange={e => updateField('carPurchasePriceYuan', e.target.value)}
                className="input-field font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label text-xs">{ui.downPaymentLabel}</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  value={input.downPaymentPercent}
                  onChange={e => updateField('downPaymentPercent', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.loanYearsLabel}</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="1"
                  value={input.loanYears}
                  onChange={e => updateField('loanYears', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['20', '30', '50', '100'].map(pct => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    updateField('downPaymentPercent', pct)
                    if (pct === '100') updateField('loanYears', '0')
                    else if (input.loanYears === '0') updateField('loanYears', '3')
                  }}
                  className={`px-2 py-1 rounded text-xs font-mono transition-colors ${
                    input.downPaymentPercent === pct
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label text-xs">{ui.loanRateLabel}</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="0.1"
                  value={input.loanAnnualRatePercent}
                  onChange={e => updateField('loanAnnualRatePercent', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.deprRateLabel}</label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  step="0.5"
                  value={input.annualDepreciationRatePercent}
                  onChange={e => updateField('annualDepreciationRatePercent', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>

            {deprPreview && (
              <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/60 px-3 py-2 rounded-lg">
                {ui.deprPreview(deprPreview.rate5Y, deprPreview.val5Y)}
              </p>
            )}
          </div>

          {/* Card 2: Mileage, Energy & Ownership Fees */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              {input.powertrain === 'ev' ? (
                <Zap className="w-4 h-4 text-emerald-500" />
              ) : (
                <Fuel className="w-4 h-4 text-orange-500" />
              )}
              <h2>{ui.mileageSectionTitle}</h2>
            </div>

            <div>
              <label className="label text-xs">{ui.annualMileageLabel}</label>
              <input
                type="number"
                min="0"
                step="500"
                value={input.annualMileageKm}
                onChange={e => updateField('annualMileageKm', e.target.value)}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="label text-xs">{ui.powertrainLabel}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePowertrainChange('gas')}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    input.powertrain === 'gas'
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {ui.powertrainGas}
                </button>
                <button
                  type="button"
                  onClick={() => handlePowertrainChange('ev')}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    input.powertrain === 'ev'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {ui.powertrainEv}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label text-xs">{ui.consumptionLabel(input.powertrain)}</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={input.consumptionPer100Km}
                  onChange={e => updateField('consumptionPer100Km', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.energyPriceLabel(input.powertrain)}</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={input.energyUnitPriceYuan}
                  onChange={e => updateField('energyUnitPriceYuan', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="label text-xs">{ui.insuranceLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={input.annualInsuranceYuan}
                  onChange={e => updateField('annualInsuranceYuan', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.maintenanceLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={input.annualMaintenanceYuan}
                  onChange={e => updateField('annualMaintenanceYuan', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.parkingLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={input.monthlyParkingYuan}
                  onChange={e => updateField('monthlyParkingYuan', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Ride-Hailing, Rental & Time Value */}
          <div className="card p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Navigation className="w-4 h-4 text-amber-500" />
              <h2>{ui.rideRentalSectionTitle}</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label text-xs">{ui.ridePriceLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={input.rideHailingPricePerKm}
                  onChange={e => updateField('rideHailingPricePerKm', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.monthlyRideTripsLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={input.monthlyRideTrips}
                  onChange={e => updateField('monthlyRideTrips', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={input.syncRideMileageWithAnnual}
                onChange={e => updateField('syncRideMileageWithAnnual', e.target.checked)}
                className="mt-0.5 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>{ui.syncRideMileageLabel}</span>
            </label>

            {!input.syncRideMileageWithAnnual && (
              <div>
                <label className="label text-xs">{ui.customRideMileageLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={input.customMonthlyRideMileageKm}
                  onChange={e => updateField('customMonthlyRideMileageKm', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label text-xs">{ui.rentalDailyRateLabel}</label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={input.rentalDailyRateYuan}
                  onChange={e => updateField('rentalDailyRateYuan', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="label text-xs">{ui.monthlyRentalDaysLabel}</label>
                <input
                  type="number"
                  min="0"
                  max="31"
                  step="1"
                  value={input.monthlyRentalDays}
                  onChange={e => updateField('monthlyRentalDays', e.target.value)}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div>
              <label className="label text-xs">{ui.hourlyWageLabel}</label>
              <input
                type="number"
                min="0"
                step="5"
                value={input.hourlyWageYuan}
                onChange={e => updateField('hourlyWageYuan', e.target.value)}
                className="input-field font-mono"
              />
            </div>

            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Clock className="w-3.5 h-3.5" />
                <span>{ui.timeAssumptionsLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                    {ui.waitMinutesLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.rideWaitMinutesPerTrip}
                    onChange={e => updateField('rideWaitMinutesPerTrip', e.target.value)}
                    className="input-field font-mono text-xs py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                    {ui.parkingSearchMinutesLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={input.ownCarParkingSearchMinutesPerDay}
                    onChange={e => updateField('ownCarParkingSearchMinutesPerDay', e.target.value)}
                    className="input-field font-mono text-xs py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                    {ui.rentalPickupMinutesLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={input.rentalPickupMinutesPerMonth}
                    onChange={e => updateField('rentalPickupMinutesPerMonth', e.target.value)}
                    className="input-field font-mono text-xs py-1.5"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4" />
              <span>{ui.errorTitle}</span>
            </div>
            <ul className="list-disc list-inside text-xs text-red-600 dark:text-red-300 space-y-1">
              {outcome.errors.map(err => (
                <li key={err.code}>{ui.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results Section */}
        {'data' in outcome && (
          <div className="space-y-6">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4 border-l-4 border-l-brand-500">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiBestTitle}</span>
                  <Award className="w-4 h-4 text-brand-500" />
                </div>
                <div className="mt-1.5 text-xl font-bold text-gray-900 dark:text-gray-100">
                  {ui.optionNames[outcome.data.bestOption]}
                </div>
                <div className="mt-1 text-sm font-mono font-semibold text-brand-600 dark:text-brand-400">
                  ¥{formatMoney(outcome.data.rankedOptions[0].annualTotalCostYuan)} / yr
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiBestHint(
                    formatInt(
                      outcome.data.rankedOptions[0].annualTotalCostYuan -
                        outcome.data.rankedOptions[0].annualTimeCostYuan
                    ),
                    formatInt(outcome.data.rankedOptions[0].annualTimeCostYuan)
                  )}
                </div>
              </div>

              <div className="card p-4 border-l-4 border-l-blue-500">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiBreakevenTitle}</span>
                  <Scale className="w-4 h-4 text-blue-500" />
                </div>
                <div className="mt-1.5 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {outcome.data.ownVsRideBreakevenStatus === 'reachable' &&
                  outcome.data.ownVsRideBreakevenKm !== null
                    ? ui.kpiBreakevenKm(formatInt(outcome.data.ownVsRideBreakevenKm))
                    : outcome.data.ownVsRideBreakevenStatus === 'always_own'
                    ? ui.kpiBreakevenAlways
                    : ui.kpiBreakevenNever}
                </div>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiBreakevenHint}
                </div>
              </div>

              <div className="card p-4 border-l-4 border-l-amber-500">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiResidualTitle}</span>
                  <KeyRound className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-1.5 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatInt(outcome.data.fiveYearResidualValueYuan)}
                </div>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiResidualHint(
                    outcome.data.fiveYearResidualRatePercent.toFixed(1),
                    formatInt(outcome.data.monthlyLoanPaymentYuan)
                  )}
                </div>
              </div>

              <div className="card p-4 border-l-4 border-l-emerald-500">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiSavingsTitle}</span>
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="mt-1.5 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  ¥{formatMoney(outcome.data.annualSavingsVsSecondYuan)}
                </div>
                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiSavingsHint(ui.optionNames[outcome.data.rankedOptions[1].id])}
                </div>
              </div>
            </div>

            {/* Recommendation & Conclusion Banner */}
            <div className="card p-5 space-y-3 bg-gradient-to-br from-brand-50/60 to-white dark:from-brand-950/20 dark:to-gray-900">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <CheckCircle2 className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <h3>{ui.recommendationTitle}</h3>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                {ui.recommendationSummary(
                  ui.optionNames[outcome.data.bestOption],
                  formatMoney(outcome.data.rankedOptions[0].annualTotalCostYuan),
                  formatMoney(outcome.data.annualSavingsVsSecondYuan),
                  ui.optionNames[outcome.data.rankedOptions[1].id]
                )}
              </p>

              {outcome.data.highParkingRatioFlag && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    {ui.highParkingWarning(
                      outcome.data.parkingShareOfOwnCarPercent.toFixed(1),
                      formatInt(Number(input.monthlyParkingYuan))
                    )}
                  </span>
                </div>
              )}

              <div className="pt-1 space-y-1.5">
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.conclusionTitle}
                </div>
                <ul className="text-xs text-gray-600 dark:text-gray-300 space-y-1 list-disc list-inside">
                  {ui.conclusionBullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>

              <div className="flex items-start gap-1.5 text-xs text-gray-500 dark:text-gray-400 pt-1">
                <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>{ui.disclaimer}</span>
              </div>
            </div>

            {/* 3-Way Comparison Table */}
            <div className="card p-5 space-y-4">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">{ui.comparisonTitle}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-left">
                      <th className="py-2.5 pr-4 text-xs font-medium text-gray-500 dark:text-gray-400">
                        {ui.colMetric}
                      </th>
                      {(['own', 'ride', 'rental'] as TransportOptionId[]).map(id => {
                        const isBest = outcome.data.bestOption === id
                        return (
                          <th key={id} className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${OPTION_COLORS[id].dot}`} />
                              <span className="font-semibold text-gray-900 dark:text-gray-100">
                                {ui.optionNames[id]}
                              </span>
                              {isBest && (
                                <span className="badge bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                  {ui.recommendedBadge}
                                </span>
                              )}
                            </div>
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {(
                      [
                        [ui.rowDepreciation, (o: OptionAnnualBreakdown) => `¥${formatMoney(o.annualDepreciationYuan)}`],
                        [ui.rowInterest, (o: OptionAnnualBreakdown) => `¥${formatMoney(o.annualInterestYuan)}`],
                        [ui.rowEnergy, (o: OptionAnnualBreakdown) => `¥${formatMoney(o.annualEnergyYuan)}`],
                        [ui.rowFixedFees, (o: OptionAnnualBreakdown) => `¥${formatMoney(o.annualFixedFeeYuan)}`],
                        [
                          ui.rowCashTotal,
                          (o: OptionAnnualBreakdown) =>
                            `¥${formatMoney(o.annualCashCostYuan + o.annualDepreciationYuan + o.annualInterestYuan)}`,
                        ],
                        [ui.rowTimeCost, (o: OptionAnnualBreakdown) => `¥${formatMoney(o.annualTimeCostYuan)}`],
                      ] as const
                    ).map(([label, getter]) => (
                      <tr key={label}>
                        <td className="py-2.5 pr-4 text-xs text-gray-600 dark:text-gray-300">{label}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs">
                          {getter(outcome.data.ownCar)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs">
                          {getter(outcome.data.rideHailing)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs">
                          {getter(outcome.data.rental)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-gray-50/80 dark:bg-gray-800/40 font-semibold">
                      <td className="py-3 pr-4 text-xs text-gray-900 dark:text-gray-100">
                        {ui.rowAnnualTotal}
                      </td>
                      {(['own', 'ride', 'rental'] as TransportOptionId[]).map(id => {
                        const item =
                          id === 'own'
                            ? outcome.data.ownCar
                            : id === 'ride'
                            ? outcome.data.rideHailing
                            : outcome.data.rental
                        const isBest = outcome.data.bestOption === id
                        return (
                          <td
                            key={id}
                            className={`py-3 px-3 text-right font-mono text-sm ${
                              isBest ? 'text-brand-600 dark:text-brand-400' : 'text-gray-900 dark:text-gray-100'
                            }`}
                          >
                            ¥{formatMoney(item.annualTotalCostYuan)}
                          </td>
                        )
                      })}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-xs text-gray-600 dark:text-gray-300">
                        {ui.rowFiveYearTotal}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">
                        ¥{formatMoney(outcome.data.ownCar.fiveYearTotalCostYuan)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">
                        ¥{formatMoney(outcome.data.rideHailing.fiveYearTotalCostYuan)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">
                        ¥{formatMoney(outcome.data.rental.fiveYearTotalCostYuan)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-xs text-gray-600 dark:text-gray-300">
                        {ui.rowCostPerKm}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">
                        ¥{outcome.data.ownCar.effectiveCostPerKmYuan.toFixed(2)} / km
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">
                        ¥{outcome.data.rideHailing.effectiveCostPerKmYuan.toFixed(2)} / km
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs">
                        ¥{outcome.data.rental.effectiveCostPerKmYuan.toFixed(2)} / km
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mileage Crossover Chart & Optimal Segments */}
            <div className="card p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <LineChart className="w-4 h-4 text-brand-500" />
                  <h3>{ui.mileageChartTitle}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{ui.mileageChartSubtitle}</p>
              </div>

              <MileageCrossoverSvg
                points={outcome.data.mileageCurve}
                currentMileageKm={outcome.data.annualMileageKm}
                breakevenKm={outcome.data.ownVsRideBreakevenKm}
                ui={ui}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                <div className="rounded-lg border border-gray-100 dark:border-gray-800 p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.optimalSegmentsTitle}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {outcome.data.optimalSegments.map((seg, i) => (
                      <div
                        key={i}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${OPTION_COLORS[seg.winner].badge}`}
                      >
                        <span className="font-mono">{ui.segmentRange(formatInt(seg.fromKm), seg.toKm !== null ? formatInt(seg.toKm) : null)}</span>
                        {' → '}
                        <span className="font-semibold">{ui.optionNames[seg.winner]}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-gray-100 dark:border-gray-800 p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {ui.crossoverDetailsTitle}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {outcome.data.crossovers.map(c => {
                      const [firstId, secondId]: [TransportOptionId, TransportOptionId] =
                        c.pair === 'own_vs_ride'
                          ? ['own', 'ride']
                          : c.pair === 'own_vs_rental'
                          ? ['own', 'rental']
                          : ['ride', 'rental']
                      return (
                        <div key={c.pair} className="flex items-center justify-between gap-2">
                          <span className="text-gray-600 dark:text-gray-300">
                            {ui.crossoverPairLabels[c.pair]}
                          </span>
                          <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                            {c.status === 'reachable' && c.breakevenKm !== null
                              ? ui.crossoverAtKm(formatInt(c.breakevenKm))
                              : c.status === 'always_first'
                              ? ui.crossoverAlwaysFirst(ui.optionShort[firstId])
                              : c.status === 'always_second'
                              ? ui.crossoverAlwaysSecond(ui.optionShort[secondId])
                              : ui.crossoverParallel}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* 5-Year Holding Cumulative Curve & Table */}
            <div className="card p-5 space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">{ui.fiveYearTitle}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{ui.fiveYearSubtitle}</p>
              </div>

              <FiveYearCurveSvg points={outcome.data.yearlyCurve} ui={ui} />

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left">{ui.colYear}</th>
                      <th className="py-2 px-3 text-right">{ui.colOwnNet}</th>
                      <th className="py-2 px-3 text-right">{ui.colOwnCash}</th>
                      <th className="py-2 px-3 text-right">{ui.colResidual}</th>
                      <th className="py-2 px-3 text-right">{ui.colRideCum}</th>
                      <th className="py-2 pl-3 text-right">{ui.colRentalCum}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {outcome.data.yearlyCurve.map(row => (
                      <tr key={row.year}>
                        <td className="py-2 pr-3 font-medium text-gray-800 dark:text-gray-200">
                          {ui.yearLabel(row.year)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-blue-600 dark:text-blue-400">
                          ¥{formatMoney(row.ownCarCumulativeNetYuan)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          ¥{formatMoney(row.ownCarCumulativeCashYuan)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          ¥{formatMoney(row.ownCarRemainingValueYuan)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                          ¥{formatMoney(row.rideHailingCumulativeYuan)}
                        </td>
                        <td className="py-2 pl-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          ¥{formatMoney(row.rentalCumulativeYuan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Qualitative Convenience & Flexibility Card */}
            <div className="card p-5 space-y-4">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">{ui.qualitativeTitle}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left w-1/5">{ui.colMetric}</th>
                      <th className="py-2 px-3 text-left w-1/4">{ui.optionNames.own}</th>
                      <th className="py-2 px-3 text-left w-1/4">{ui.optionNames.ride}</th>
                      <th className="py-2 pl-3 text-left w-1/4">{ui.optionNames.rental}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {ui.qualitativeRows.map(row => (
                      <tr key={row.dimension}>
                        <td className="py-2.5 pr-3 font-medium text-gray-800 dark:text-gray-200 align-top">
                          {row.dimension}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300 align-top">{row.own}</td>
                        <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300 align-top">{row.ride}</td>
                        <td className="py-2.5 pl-3 text-gray-600 dark:text-gray-300 align-top">{row.rental}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}

function MileageCrossoverSvg({
  points,
  currentMileageKm,
  breakevenKm,
  ui,
}: {
  points: {
    mileageKm: number
    ownCarAnnualYuan: number
    rideHailingAnnualYuan: number
    rentalAnnualYuan: number
  }[]
  currentMileageKm: number
  breakevenKm: number | null
  ui: UiCopy
}) {
  if (points.length < 2) return null
  const W = 720
  const H = 260
  const pad = { top: 24, right: 24, bottom: 42, left: 68 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const maxX = Math.max(...points.map(p => p.mileageKm), 1)
  const maxY = Math.max(
    ...points.flatMap(p => [p.ownCarAnnualYuan, p.rideHailingAnnualYuan, p.rentalAnnualYuan]),
    1000
  ) * 1.08

  const xPos = (km: number) => pad.left + (km / maxX) * innerW
  const yPos = (val: number) => pad.top + innerH - (val / maxY) * innerH

  const buildPath = (getter: (p: (typeof points)[number]) => number) =>
    points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xPos(p.mileageKm).toFixed(1)} ${yPos(getter(p)).toFixed(1)}`)
      .join(' ')

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => r * maxY)
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(r * maxX))

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {(['own', 'ride', 'rental'] as TransportOptionId[]).map(id => (
          <div key={id} className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
            <span className={`w-3 h-1 rounded-full ${OPTION_COLORS[id].dot}`} />
            <span>{ui.optionNames[id]}</span>
          </div>
        ))}
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[460px] h-auto select-none">
          {yTicks.map((v, i) => (
            <g key={i}>
              <line
                x1={pad.left}
                y1={yPos(v)}
                x2={W - pad.right}
                y2={yPos(v)}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={yPos(v) + 4}
                textAnchor="end"
                className="fill-gray-400 text-[10px] font-mono"
              >
                {v >= 10000 ? `${(v / 10000).toFixed(1)}w` : Math.round(v)}
              </text>
            </g>
          ))}
          {xTicks.map((km, i) => (
            <text
              key={i}
              x={xPos(km)}
              y={H - 18}
              textAnchor="middle"
              className="fill-gray-400 text-[10px] font-mono"
            >
              {km >= 1000 ? `${(km / 1000).toFixed(1)}k` : km}
            </text>
          ))}
          <text
            x={W / 2}
            y={H - 3}
            textAnchor="middle"
            className="fill-gray-400 text-[10px]"
          >
            {ui.mileageAxisLabel}
          </text>

          {/* Current mileage vertical marker */}
          {currentMileageKm <= maxX && (
            <g>
              <line
                x1={xPos(currentMileageKm)}
                y1={pad.top}
                x2={xPos(currentMileageKm)}
                y2={pad.top + innerH}
                stroke="#8b5cf6"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x={Math.min(W - pad.right - 30, Math.max(pad.left + 30, xPos(currentMileageKm)))}
                y={pad.top - 6}
                textAnchor="middle"
                className="fill-violet-500 text-[10px] font-medium"
              >
                {ui.currentMileageTag(formatInt(currentMileageKm))}
              </text>
            </g>
          )}

          {/* Breakeven marker */}
          {breakevenKm !== null && breakevenKm <= maxX && (
            <line
              x1={xPos(breakevenKm)}
              y1={pad.top}
              x2={xPos(breakevenKm)}
              y2={pad.top + innerH}
              stroke="#ef4444"
              strokeWidth="1.2"
              strokeDasharray="2 3"
            />
          )}

          <path d={buildPath(p => p.ownCarAnnualYuan)} fill="none" stroke={OPTION_COLORS.own.stroke} strokeWidth="2.5" />
          <path d={buildPath(p => p.rideHailingAnnualYuan)} fill="none" stroke={OPTION_COLORS.ride.stroke} strokeWidth="2.5" />
          <path d={buildPath(p => p.rentalAnnualYuan)} fill="none" stroke={OPTION_COLORS.rental.stroke} strokeWidth="2.5" />
        </svg>
      </div>
    </div>
  )
}

function FiveYearCurveSvg({
  points,
  ui,
}: {
  points: {
    year: number
    ownCarCumulativeNetYuan: number
    rideHailingCumulativeYuan: number
    rentalCumulativeYuan: number
  }[]
  ui: UiCopy
}) {
  if (points.length === 0) return null
  const W = 720
  const H = 230
  const pad = { top: 20, right: 24, bottom: 32, left: 68 }
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom

  const allPoints = [
    { year: 0, own: 0, ride: 0, rental: 0 },
    ...points.map(p => ({
      year: p.year,
      own: p.ownCarCumulativeNetYuan,
      ride: p.rideHailingCumulativeYuan,
      rental: p.rentalCumulativeYuan,
    })),
  ]

  const maxY = Math.max(...allPoints.flatMap(p => [p.own, p.ride, p.rental]), 1000) * 1.08
  const xPos = (y: number) => pad.left + (y / 5) * innerW
  const yPos = (val: number) => pad.top + innerH - (val / maxY) * innerH

  const buildPath = (key: 'own' | 'ride' | 'rental') =>
    allPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(p.year).toFixed(1)} ${yPos(p[key]).toFixed(1)}`)
      .join(' ')

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => r * maxY)

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[460px] h-auto select-none">
        {yTicks.map((v, i) => (
          <g key={i}>
            <line
              x1={pad.left}
              y1={yPos(v)}
              x2={W - pad.right}
              y2={yPos(v)}
              stroke="currentColor"
              className="text-gray-200 dark:text-gray-800"
              strokeDasharray="3 3"
            />
            <text
              x={pad.left - 8}
              y={yPos(v) + 4}
              textAnchor="end"
              className="fill-gray-400 text-[10px] font-mono"
            >
              {v >= 10000 ? `${(v / 10000).toFixed(1)}w` : Math.round(v)}
            </text>
          </g>
        ))}

        {allPoints.map(p => (
          <text
            key={p.year}
            x={xPos(p.year)}
            y={H - 10}
            textAnchor="middle"
            className="fill-gray-400 text-[10px]"
          >
            {p.year === 0 ? '0' : ui.yearLabel(p.year)}
          </text>
        ))}

        <path d={buildPath('own')} fill="none" stroke={OPTION_COLORS.own.stroke} strokeWidth="2.5" />
        <path d={buildPath('ride')} fill="none" stroke={OPTION_COLORS.ride.stroke} strokeWidth="2.5" />
        <path d={buildPath('rental')} fill="none" stroke={OPTION_COLORS.rental.stroke} strokeWidth="2.5" />

        {allPoints.slice(1).map(p => (
          <g key={p.year}>
            <circle cx={xPos(p.year)} cy={yPos(p.own)} r="3.5" fill={OPTION_COLORS.own.stroke} />
            <circle cx={xPos(p.year)} cy={yPos(p.ride)} r="3.5" fill={OPTION_COLORS.ride.stroke} />
            <circle cx={xPos(p.year)} cy={yPos(p.rental)} r="3.5" fill={OPTION_COLORS.rental.stroke} />
          </g>
        ))}
      </svg>
    </div>
  )
}
