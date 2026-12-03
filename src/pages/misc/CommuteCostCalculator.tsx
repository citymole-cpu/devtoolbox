import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_BIKE_AMORTIZATION_MONTHS,
  MAX_BIKE_MONTHLY_FEE_YUAN,
  MAX_BIKE_PURCHASE_YUAN,
  MAX_BIKE_SPEED_KMH,
  MAX_CAR_TRANSIT_SPEED_KMH,
  MAX_COMMUTE_DAYS_PER_MONTH,
  MAX_CONSUMPTION_PER_100KM,
  MAX_ONE_WAY_DISTANCE_KM,
  MAX_PARKING_MONTHLY_YUAN,
  MAX_TOLL_ONE_WAY_YUAN,
  MAX_TRANSIT_MONTHLY_PASS_YUAN,
  MAX_TRANSIT_SINGLE_FARE_YUAN,
  MAX_UNIT_PRICE_YUAN,
  MIN_BIKE_AMORTIZATION_MONTHS,
  MIN_SPEED_KMH,
  calculateCommuteCosts,
  type CarPowertrain,
  type CommuteCostErrorCode,
  type CommuteCostResult,
  type CommuteModeId,
  type TransitBillingMode,
} from '../../lib/commuteCostCalculator'
import {
  AlertCircle,
  BarChart3,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Info,
  RotateCcw,
  Route,
  Scale,
  Sparkles,
  TrainFront,
  Trash2,
} from 'lucide-react'

interface CommutePreset {
  id: string
  oneWayDistanceKm: string
  commuteDaysPerMonth: string
  carPowertrain: CarPowertrain
  carConsumptionPer100Km: string
  carEnergyUnitPriceYuan: string
  carParkingMonthlyYuan: string
  carTollOneWayYuan: string
  carSpeedKmh: string
  transitBillingMode: TransitBillingMode
  transitSingleFareYuan: string
  transitMonthlyPassYuan: string
  transitSpeedKmh: string
  bikePurchasePriceYuan: string
  bikeAmortizationMonths: string
  bikeMonthlyChargeYuan: string
  bikeMonthlyMaintenanceYuan: string
  bikeSpeedKmh: string
  label: Record<Language, string>
}

const DEFAULT_PRESET: CommutePreset = {
  id: 'standard-20km',
  oneWayDistanceKm: '20',
  commuteDaysPerMonth: '22',
  carPowertrain: 'gas',
  carConsumptionPer100Km: '8.0',
  carEnergyUnitPriceYuan: '8.00',
  carParkingMonthlyYuan: '600',
  carTollOneWayYuan: '0',
  carSpeedKmh: '30',
  transitBillingMode: 'single',
  transitSingleFareYuan: '6',
  transitMonthlyPassYuan: '200',
  transitSpeedKmh: '28',
  bikePurchasePriceYuan: '2500',
  bikeAmortizationMonths: '36',
  bikeMonthlyChargeYuan: '15',
  bikeMonthlyMaintenanceYuan: '20',
  bikeSpeedKmh: '18',
  label: {
    'zh-CN': '常规通勤 20km / 22天',
    'en-US': 'Standard 20km / 22 days',
    'ja-JP': '標準通勤 20km / 22日',
  },
}

const PRESETS: CommutePreset[] = [
  DEFAULT_PRESET,
  {
    id: 'short-2km',
    oneWayDistanceKm: '2',
    commuteDaysPerMonth: '22',
    carPowertrain: 'gas',
    carConsumptionPer100Km: '9.0',
    carEnergyUnitPriceYuan: '8.00',
    carParkingMonthlyYuan: '400',
    carTollOneWayYuan: '0',
    carSpeedKmh: '20',
    transitBillingMode: 'single',
    transitSingleFareYuan: '2',
    transitMonthlyPassYuan: '100',
    transitSpeedKmh: '16',
    bikePurchasePriceYuan: '800',
    bikeAmortizationMonths: '24',
    bikeMonthlyChargeYuan: '0',
    bikeMonthlyMaintenanceYuan: '10',
    bikeSpeedKmh: '15',
    label: {
      'zh-CN': '短途 2km (骑行划算)',
      'en-US': 'Short 2km (Bike Wins)',
      'ja-JP': '短距離 2km (自転車有利)',
    },
  },
  {
    id: 'subway-pass',
    oneWayDistanceKm: '18',
    commuteDaysPerMonth: '22',
    carPowertrain: 'gas',
    carConsumptionPer100Km: '8.0',
    carEnergyUnitPriceYuan: '8.00',
    carParkingMonthlyYuan: '800',
    carTollOneWayYuan: '5',
    carSpeedKmh: '28',
    transitBillingMode: 'monthly_pass',
    transitSingleFareYuan: '6',
    transitMonthlyPassYuan: '180',
    transitSpeedKmh: '32',
    bikePurchasePriceYuan: '3000',
    bikeAmortizationMonths: '36',
    bikeMonthlyChargeYuan: '20',
    bikeMonthlyMaintenanceYuan: '25',
    bikeSpeedKmh: '18',
    label: {
      'zh-CN': '地铁月卡 18km',
      'en-US': 'Subway Pass 18km',
      'ja-JP': '定期券利用 18km',
    },
  },
  {
    id: 'high-parking',
    oneWayDistanceKm: '12',
    commuteDaysPerMonth: '22',
    carPowertrain: 'gas',
    carConsumptionPer100Km: '8.5',
    carEnergyUnitPriceYuan: '8.00',
    carParkingMonthlyYuan: '1800',
    carTollOneWayYuan: '10',
    carSpeedKmh: '24',
    transitBillingMode: 'single',
    transitSingleFareYuan: '5',
    transitMonthlyPassYuan: '180',
    transitSpeedKmh: '28',
    bikePurchasePriceYuan: '2500',
    bikeAmortizationMonths: '36',
    bikeMonthlyChargeYuan: '15',
    bikeMonthlyMaintenanceYuan: '20',
    bikeSpeedKmh: '18',
    label: {
      'zh-CN': '高停车费商圈 (开车贵)',
      'en-US': 'High Parking CBD',
      'ja-JP': '高額駐車場エリア',
    },
  },
  {
    id: 'ev-commute',
    oneWayDistanceKm: '25',
    commuteDaysPerMonth: '22',
    carPowertrain: 'ev',
    carConsumptionPer100Km: '15.0',
    carEnergyUnitPriceYuan: '0.65',
    carParkingMonthlyYuan: '400',
    carTollOneWayYuan: '0',
    carSpeedKmh: '35',
    transitBillingMode: 'single',
    transitSingleFareYuan: '7',
    transitMonthlyPassYuan: '240',
    transitSpeedKmh: '30',
    bikePurchasePriceYuan: '3200',
    bikeAmortizationMonths: '36',
    bikeMonthlyChargeYuan: '25',
    bikeMonthlyMaintenanceYuan: '25',
    bikeSpeedKmh: '20',
    label: {
      'zh-CN': '纯电车长途 25km',
      'en-US': 'EV Long Commute 25km',
      'ja-JP': 'EV 長距離 25km',
    },
  },
]

const DISTANCE_CHIPS = ['2', '5', '10', '20', '30']
const DAYS_CHIPS = ['0', '10', '20', '22', '26']
const PARKING_CHIPS = ['0', '300', '600', '1500']
const SINGLE_FARE_CHIPS = ['2', '4', '6', '8']
const PASS_CHIPS = ['100', '150', '200', '300']
const BIKE_PRICE_CHIPS = ['0', '1500', '2500', '4000']
const BIKE_MONTHS_CHIPS = ['12', '24', '36', '48']

interface UiCopy {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyResult: string
  basicCardTitle: string
  distanceLabel: string
  distanceUnit: string
  daysLabel: string
  daysUnit: string
  monthlyDistSummary: (monthlyKm: string, annualKm: string) => string

  carCardTitle: string
  powertrainGas: string
  powertrainEv: string
  gasConsumptionLabel: string
  evConsumptionLabel: string
  gasPriceLabel: string
  evPriceLabel: string
  parkingLabel: string
  tollOneWayLabel: string
  speedLabel: string
  speedUnit: string
  yuanUnit: string
  yuanPerMonth: string
  yuanPerYear: string
  yuanPerKm: string
  yuanPerTrip: string
  monthsUnit: string
  minutesUnit: string
  hoursUnit: string

  transitCardTitle: string
  billingSingle: string
  billingMonthlyPass: string
  singleFareLabel: string
  monthlyPassLabel: string

  bikeCardTitle: string
  bikePriceLabel: string
  bikeAmortLabel: string
  bikeChargeLabel: string
  bikeMaintLabel: string

  modeNames: Record<CommuteModeId, string>
  badgeCheapest: string
  badgeFastest: string
  badgeMostExpensive: string
  badgeTie: string

  validationTitle: string
  errors: Record<CommuteCostErrorCode, string>

  conclusionTitle: string
  conclusionSingleWinner: (mode: string, monthlySaveSecond: string, annualSaveSecond: string) => string
  conclusionTieWinner: (modes: string, monthlyCost: string) => string
  conclusionVsCar: (mode: string, monthlySaveCar: string, annualSaveCar: string) => string
  conclusionZeroDays: string

  kpiMonthlyLabel: string
  kpiAnnualLabel: string
  kpiOneWayTimeLabel: string
  kpiMonthlyHoursLabel: string
  kpiPerKmLabel: string

  carVsTransitTitle: string
  carVsTransitTransitCheaper: (monthly: string, annual: string) => string
  carVsTransitCarCheaper: (monthly: string, annual: string) => string
  carVsTransitTie: string
  carVsTransitCarLabel: string
  carVsTransitTransitLabel: string
  carVsTransitDiffLabel: string

  chartTitle: string
  chartSubtitle: string
  chartYAxisLabel: string
  chartEmptyZero: string

  tableTitle: string
  colItem: string
  rowEnergyOrFare: string
  rowParkingOrMaint: string
  rowTollOrAmort: string
  rowMonthlyTotal: string
  rowAnnualTotal: string
  rowOneWayTime: string
  rowMonthlyTime: string

  bikeLongDistanceTip: (km: number, mins: string) => string

  disclaimerTitle: string
  disclaimerBullets: string[]

  copySummary: {
    header: string
    routeLine: (km: number, days: number, monthlyKm: string) => string
    monthlyAnnualLine: (mode: string, m: string, y: string, mins: string) => string
    winnerLine: string
    carVsTransitLine: string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见通勤场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyResult: '复制对比结果',
    basicCardTitle: '基础通勤参数',
    distanceLabel: '单程通勤距离（km）',
    distanceUnit: 'km',
    daysLabel: '每月通勤天数（天）',
    daysUnit: '天',
    monthlyDistSummary: (monthlyKm, annualKm) =>
      `往返里程：每月约 ${monthlyKm} km · 每年约 ${annualKm} km`,

    carCardTitle: '开车通勤',
    powertrainGas: '燃油车',
    powertrainEv: '电动车',
    gasConsumptionLabel: '百公里油耗（L/100km）',
    evConsumptionLabel: '百公里电耗（kWh/100km）',
    gasPriceLabel: '汽油单价（元/L）',
    evPriceLabel: '充电电价（元/度）',
    parkingLabel: '每月停车费（元/月）',
    tollOneWayLabel: '单程过路费（元/次）',
    speedLabel: '平均时速（km/h）',
    speedUnit: 'km/h',
    yuanUnit: '元',
    yuanPerMonth: '元/月',
    yuanPerYear: '元/年',
    yuanPerKm: '元/km',
    yuanPerTrip: '元/次',
    monthsUnit: '个月',
    minutesUnit: '分钟',
    hoursUnit: '小时',

    transitCardTitle: '地铁 / 公交',
    billingSingle: '按单程票价',
    billingMonthlyPass: '按月卡计费',
    singleFareLabel: '单程票价（元/次）',
    monthlyPassLabel: '月卡价格（元/月）',

    bikeCardTitle: '骑行 / 电动车',
    bikePriceLabel: '购车价格（元，已有可填 0）',
    bikeAmortLabel: '购车分摊月数（月）',
    bikeChargeLabel: '每月充电费（元/月）',
    bikeMaintLabel: '每月保养/耗材费（元/月）',

    modeNames: {
      car: '开车',
      transit: '地铁/公交',
      bike: '骑行/电动车',
    },
    badgeCheapest: '最省钱',
    badgeFastest: '耗时最短',
    badgeMostExpensive: '成本最高',
    badgeTie: '并列最低',

    validationTitle: '请检查以下输入参数',
    errors: {
      empty_distance: '请输入单程通勤距离。',
      invalid_distance: '单程通勤距离必须为有效数字。',
      distance_out_of_range: `单程通勤距离需大于 0 且不超过 ${MAX_ONE_WAY_DISTANCE_KM} km。`,
      empty_days: '请输入每月通勤天数（允许填 0）。',
      invalid_days: '每月通勤天数必须为整数。',
      days_out_of_range: `每月通勤天数需在 0 至 ${MAX_COMMUTE_DAYS_PER_MONTH} 天之间。`,
      empty_car_consumption: '请输入开车百公里油耗或电耗。',
      invalid_car_consumption: '百公里能耗必须为有效数字。',
      car_consumption_out_of_range: `百公里能耗需大于 0 且不超过 ${MAX_CONSUMPTION_PER_100KM}。`,
      empty_car_energy_price: '请输入油价或电价。',
      invalid_car_energy_price: '油价或电价必须为有效数字。',
      car_energy_price_out_of_range: `油价或电价需在 0 至 ${MAX_UNIT_PRICE_YUAN} 元之间。`,
      invalid_car_parking: '每月停车费必须为有效数字。',
      car_parking_out_of_range: `每月停车费需在 0 至 ${MAX_PARKING_MONTHLY_YUAN.toLocaleString('en-US')} 元之间。`,
      invalid_car_toll: '单程过路费必须为有效数字。',
      car_toll_out_of_range: `单程过路费需在 0 至 ${MAX_TOLL_ONE_WAY_YUAN.toLocaleString('en-US')} 元之间。`,
      empty_car_speed: '请输入开车平均时速。',
      invalid_car_speed: '开车平均时速必须为有效数字。',
      car_speed_out_of_range: `开车平均时速需在 ${MIN_SPEED_KMH} 至 ${MAX_CAR_TRANSIT_SPEED_KMH} km/h 之间。`,
      empty_transit_single_fare: '请输入地铁/公交单程票价。',
      invalid_transit_single_fare: '单程票价必须为有效数字。',
      transit_single_fare_out_of_range: `单程票价需在 0 至 ${MAX_TRANSIT_SINGLE_FARE_YUAN} 元之间。`,
      empty_transit_monthly_pass: '请输入地铁/公交月卡价格。',
      invalid_transit_monthly_pass: '月卡价格必须为有效数字。',
      transit_monthly_pass_out_of_range: `月卡价格需在 0 至 ${MAX_TRANSIT_MONTHLY_PASS_YUAN.toLocaleString('en-US')} 元之间。`,
      empty_transit_speed: '请输入地铁/公交平均时速。',
      invalid_transit_speed: '地铁/公交平均时速必须为有效数字。',
      transit_speed_out_of_range: `地铁/公交平均时速需在 ${MIN_SPEED_KMH} 至 ${MAX_CAR_TRANSIT_SPEED_KMH} km/h 之间。`,
      invalid_bike_purchase: '骑行/电动车购车价必须为有效数字。',
      bike_purchase_out_of_range: `购车价需在 0 至 ${MAX_BIKE_PURCHASE_YUAN.toLocaleString('en-US')} 元之间。`,
      empty_bike_amortization: '请输入购车分摊月数。',
      invalid_bike_amortization: '分摊月数必须为整数。',
      bike_amortization_out_of_range: `分摊月数需在 ${MIN_BIKE_AMORTIZATION_MONTHS} 至 ${MAX_BIKE_AMORTIZATION_MONTHS} 个月之间。`,
      invalid_bike_charge: '每月充电费必须为有效数字。',
      bike_charge_out_of_range: `每月充电费需在 0 至 ${MAX_BIKE_MONTHLY_FEE_YUAN.toLocaleString('en-US')} 元之间。`,
      invalid_bike_maintenance: '每月保养费必须为有效数字。',
      bike_maintenance_out_of_range: `每月保养费需在 0 至 ${MAX_BIKE_MONTHLY_FEE_YUAN.toLocaleString('en-US')} 元之间。`,
      empty_bike_speed: '请输入骑行/电动车平均时速。',
      invalid_bike_speed: '骑行/电动车平均时速必须为有效数字。',
      bike_speed_out_of_range: `骑行/电动车平均时速需在 ${MIN_SPEED_KMH} 至 ${MAX_BIKE_SPEED_KMH} km/h 之间。`,
    },

    conclusionTitle: '通勤方案对比结论与建议',
    conclusionSingleWinner: (mode, monthlySaveSecond, annualSaveSecond) =>
      `最省钱方式：${mode}，比次省钱方案每月再省 ${monthlySaveSecond} 元（每年省 ${annualSaveSecond} 元）。`,
    conclusionTieWinner: (modes, monthlyCost) =>
      `最省钱方式并列：${modes}，月度成本均为 ${monthlyCost} 元。`,
    conclusionVsCar: (mode, monthlySaveCar, annualSaveCar) =>
      `相比开车，选择「${mode}」每月可节省 ${monthlySaveCar} 元，每年节省 ${annualSaveCar} 元。`,
    conclusionZeroDays:
      '当前每月通勤天数为 0 天：按次/按里程计费的油电费、过路费、单程票及电动车充电费已自动计为 0 元；包月固定成本（如月停车费、地铁月卡、购车分摊与保养）仍按填写值统计。',

    kpiMonthlyLabel: '月度成本',
    kpiAnnualLabel: '年度成本',
    kpiOneWayTimeLabel: '单程耗时估算',
    kpiMonthlyHoursLabel: '月累计通勤时长',
    kpiPerKmLabel: '折合每公里',

    carVsTransitTitle: '开车 vs 公共交通（地铁/公交）差额对比',
    carVsTransitTransitCheaper: (monthly, annual) =>
      `公共交通更省钱：每月比开车省 ${monthly} 元（每年省 ${annual} 元）`,
    carVsTransitCarCheaper: (monthly, annual) =>
      `开车更省钱：每月比公共交通省 ${monthly} 元（每年省 ${annual} 元）`,
    carVsTransitTie: '开车与公共交通月度及年度成本持平。',
    carVsTransitCarLabel: '开车月度 / 年度',
    carVsTransitTransitLabel: '公共交通月度 / 年度',
    carVsTransitDiffLabel: '差额（开车 − 公共交通）',

    chartTitle: '三种通勤方式年度成本对比柱状图',
    chartSubtitle: '按每月总成本 × 12 个月计算年度通勤总支出',
    chartYAxisLabel: '年度成本（元）',
    chartEmptyZero: '当前三种方式年度成本均为 0 元',

    tableTitle: '三种方式成本与耗时明细表',
    colItem: '对比项目',
    rowEnergyOrFare: '能源费 / 车票费（月）',
    rowParkingOrMaint: '停车费 / 保养费（月）',
    rowTollOrAmort: '过路费 / 购车分摊（月）',
    rowMonthlyTotal: '月度总成本',
    rowAnnualTotal: '年度总成本',
    rowOneWayTime: '单程耗时估算',
    rowMonthlyTime: '每月累计耗时',

    bikeLongDistanceTip: (km, mins) =>
      `提示：单程 ${km} km 骑行/电动车单程约需 ${mins} 分钟，长距离建议结合天气与续航评估或搭配地铁接驳。`,

    disclaimerTitle: '重要说明与口径提示',
    disclaimerBullets: [
      '油价、电价、票价及过路费均为当前用户输入值，实际费用以各地实时价格及调价政策为准。',
      '停车费受小区、写字楼及商圈时段影响较大，请以实际收费标准为准。',
      '本计算未计入车辆折旧、车险、违章、年检保养等固定隐性支出，单程耗时仅按平均时速估算，结果仅供参考。',
    ],

    copySummary: {
      header: '通勤成本对比报告',
      routeLine: (km, days, monthlyKm) =>
        `单程 ${km} km | 每月 ${days} 天 | 月往返 ${monthlyKm} km`,
      monthlyAnnualLine: (mode, m, y, mins) =>
        `${mode}：${m} 元/月（${y} 元/年），单程约 ${mins} 分钟`,
      winnerLine: '最省钱结论',
      carVsTransitLine: '开车 vs 公共交通',
      note: '注：油价电价为当前输入值，停车费以实际为准，结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Common Commute Presets',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyResult: 'Copy Result',
    basicCardTitle: 'Core Commute Parameters',
    distanceLabel: 'One-Way Distance (km)',
    distanceUnit: 'km',
    daysLabel: 'Commute Days / Month',
    daysUnit: 'days',
    monthlyDistSummary: (monthlyKm, annualKm) =>
      `Round-trip mileage: ${monthlyKm} km/mo · ${annualKm} km/yr`,

    carCardTitle: 'Driving (Car)',
    powertrainGas: 'Gasoline',
    powertrainEv: 'Electric (EV)',
    gasConsumptionLabel: 'Fuel Consumption (L/100km)',
    evConsumptionLabel: 'EV Consumption (kWh/100km)',
    gasPriceLabel: 'Fuel Price (¥/L)',
    evPriceLabel: 'Charging Price (¥/kWh)',
    parkingLabel: 'Monthly Parking Fee (¥/mo)',
    tollOneWayLabel: 'One-Way Toll Fee (¥/trip)',
    speedLabel: 'Average Speed (km/h)',
    speedUnit: 'km/h',
    yuanUnit: '¥',
    yuanPerMonth: '¥/mo',
    yuanPerYear: '¥/yr',
    yuanPerKm: '¥/km',
    yuanPerTrip: '¥/trip',
    monthsUnit: 'mos',
    minutesUnit: 'min',
    hoursUnit: 'hrs',

    transitCardTitle: 'Subway / Bus',
    billingSingle: 'Single Ticket',
    billingMonthlyPass: 'Monthly Pass',
    singleFareLabel: 'Single Fare (¥/trip)',
    monthlyPassLabel: 'Monthly Pass Price (¥/mo)',

    bikeCardTitle: 'Cycling / E-bike',
    bikePriceLabel: 'Purchase Price (¥, 0 if owned)',
    bikeAmortLabel: 'Amortization Period (months)',
    bikeChargeLabel: 'Monthly Charging Fee (¥/mo)',
    bikeMaintLabel: 'Monthly Maintenance (¥/mo)',

    modeNames: {
      car: 'Driving',
      transit: 'Subway / Bus',
      bike: 'Bike / E-bike',
    },
    badgeCheapest: 'Cheapest',
    badgeFastest: 'Fastest',
    badgeMostExpensive: 'Most Expensive',
    badgeTie: 'Tied Lowest',

    validationTitle: 'Please check your inputs',
    errors: {
      empty_distance: 'Please enter the one-way commute distance.',
      invalid_distance: 'One-way distance must be a valid number.',
      distance_out_of_range: `One-way distance must be > 0 and <= ${MAX_ONE_WAY_DISTANCE_KM} km.`,
      empty_days: 'Please enter commute days per month (0 is allowed).',
      invalid_days: 'Commute days per month must be an integer.',
      days_out_of_range: `Commute days must be between 0 and ${MAX_COMMUTE_DAYS_PER_MONTH}.`,
      empty_car_consumption: 'Please enter car energy/fuel consumption.',
      invalid_car_consumption: 'Car consumption must be a valid number.',
      car_consumption_out_of_range: `Car consumption must be > 0 and <= ${MAX_CONSUMPTION_PER_100KM}.`,
      empty_car_energy_price: 'Please enter fuel or electricity price.',
      invalid_car_energy_price: 'Fuel or electricity price must be a valid number.',
      car_energy_price_out_of_range: `Fuel/electricity price must be between 0 and ${MAX_UNIT_PRICE_YUAN}.`,
      invalid_car_parking: 'Monthly parking fee must be a valid number.',
      car_parking_out_of_range: `Monthly parking fee must be between 0 and ${MAX_PARKING_MONTHLY_YUAN.toLocaleString('en-US')}.`,
      invalid_car_toll: 'One-way toll fee must be a valid number.',
      car_toll_out_of_range: `One-way toll fee must be between 0 and ${MAX_TOLL_ONE_WAY_YUAN.toLocaleString('en-US')}.`,
      empty_car_speed: 'Please enter average driving speed.',
      invalid_car_speed: 'Driving speed must be a valid number.',
      car_speed_out_of_range: `Driving speed must be between ${MIN_SPEED_KMH} and ${MAX_CAR_TRANSIT_SPEED_KMH} km/h.`,
      empty_transit_single_fare: 'Please enter single transit ticket fare.',
      invalid_transit_single_fare: 'Single ticket fare must be a valid number.',
      transit_single_fare_out_of_range: `Single fare must be between 0 and ${MAX_TRANSIT_SINGLE_FARE_YUAN}.`,
      empty_transit_monthly_pass: 'Please enter transit monthly pass price.',
      invalid_transit_monthly_pass: 'Monthly pass price must be a valid number.',
      transit_monthly_pass_out_of_range: `Monthly pass price must be between 0 and ${MAX_TRANSIT_MONTHLY_PASS_YUAN.toLocaleString('en-US')}.`,
      empty_transit_speed: 'Please enter average transit speed.',
      invalid_transit_speed: 'Transit speed must be a valid number.',
      transit_speed_out_of_range: `Transit speed must be between ${MIN_SPEED_KMH} and ${MAX_CAR_TRANSIT_SPEED_KMH} km/h.`,
      invalid_bike_purchase: 'Bike/E-bike purchase price must be a valid number.',
      bike_purchase_out_of_range: `Purchase price must be between 0 and ${MAX_BIKE_PURCHASE_YUAN.toLocaleString('en-US')}.`,
      empty_bike_amortization: 'Please enter amortization period in months.',
      invalid_bike_amortization: 'Amortization months must be an integer.',
      bike_amortization_out_of_range: `Amortization months must be between ${MIN_BIKE_AMORTIZATION_MONTHS} and ${MAX_BIKE_AMORTIZATION_MONTHS}.`,
      invalid_bike_charge: 'Monthly charging fee must be a valid number.',
      bike_charge_out_of_range: `Monthly charging fee must be between 0 and ${MAX_BIKE_MONTHLY_FEE_YUAN.toLocaleString('en-US')}.`,
      invalid_bike_maintenance: 'Monthly maintenance fee must be a valid number.',
      bike_maintenance_out_of_range: `Monthly maintenance fee must be between 0 and ${MAX_BIKE_MONTHLY_FEE_YUAN.toLocaleString('en-US')}.`,
      empty_bike_speed: 'Please enter average cycling/e-bike speed.',
      invalid_bike_speed: 'Cycling speed must be a valid number.',
      bike_speed_out_of_range: `Cycling speed must be between ${MIN_SPEED_KMH} and ${MAX_BIKE_SPEED_KMH} km/h.`,
    },

    conclusionTitle: 'Commute Recommendation & Summary',
    conclusionSingleWinner: (mode, monthlySaveSecond, annualSaveSecond) =>
      `Cheapest Option: ${mode} — saves ¥${monthlySaveSecond}/mo (¥${annualSaveSecond}/yr) vs. the runner-up.`,
    conclusionTieWinner: (modes, monthlyCost) =>
      `Tied Cheapest Options: ${modes} at ¥${monthlyCost}/mo.`,
    conclusionVsCar: (mode, monthlySaveCar, annualSaveCar) =>
      `Compared with driving, ${mode} saves ¥${monthlySaveCar}/mo (¥${annualSaveCar}/yr).`,
    conclusionZeroDays:
      '0 commute days selected: trip-based energy, tolls, single fares, and e-bike charging are set to ¥0; fixed monthly items (monthly parking, transit pass, amortization, maintenance) still apply as entered.',

    kpiMonthlyLabel: 'Monthly Cost',
    kpiAnnualLabel: 'Annual Cost',
    kpiOneWayTimeLabel: 'Est. One-Way Time',
    kpiMonthlyHoursLabel: 'Monthly Travel Time',
    kpiPerKmLabel: 'Cost per km',

    carVsTransitTitle: 'Driving vs. Public Transit Difference',
    carVsTransitTransitCheaper: (monthly, annual) =>
      `Public Transit is cheaper: saves ¥${monthly}/mo (¥${annual}/yr) vs. driving`,
    carVsTransitCarCheaper: (monthly, annual) =>
      `Driving is cheaper: saves ¥${monthly}/mo (¥${annual}/yr) vs. public transit`,
    carVsTransitTie: 'Driving and public transit cost the same per month and year.',
    carVsTransitCarLabel: 'Driving (Mo / Yr)',
    carVsTransitTransitLabel: 'Public Transit (Mo / Yr)',
    carVsTransitDiffLabel: 'Difference (Driving − Transit)',

    chartTitle: 'Annual Cost Comparison Bar Chart (3 Modes)',
    chartSubtitle: 'Calculated as monthly total cost × 12 months',
    chartYAxisLabel: 'Annual Cost (¥)',
    chartEmptyZero: 'Annual cost is ¥0 across all three modes',

    tableTitle: 'Cost & Time Breakdown Table',
    colItem: 'Metric',
    rowEnergyOrFare: 'Energy / Fare (Monthly)',
    rowParkingOrMaint: 'Parking / Maintenance (Monthly)',
    rowTollOrAmort: 'Tolls / Purchase Amortization (Monthly)',
    rowMonthlyTotal: 'Monthly Total',
    rowAnnualTotal: 'Annual Total',
    rowOneWayTime: 'Est. One-Way Time',
    rowMonthlyTime: 'Monthly Commute Time',

    bikeLongDistanceTip: (km, mins) =>
      `Tip: A ${km} km one-way ride takes about ${mins} min. Consider battery range, weather, or combining with subway.`,

    disclaimerTitle: 'Notes & Assumptions',
    disclaimerBullets: [
      'Fuel, electricity, transit fares, and tolls reflect your current input values; check local real-time pricing.',
      'Parking fees vary widely by neighborhood and office lot — verify actual local rates.',
      'Vehicle depreciation, insurance, repairs, and inspection fees are excluded; travel times are estimates based on average speed and are for reference only.',
    ],

    copySummary: {
      header: 'Commute Cost Comparison',
      routeLine: (km, days, monthlyKm) =>
        `One-way ${km} km | ${days} days/mo | ${monthlyKm} km/mo`,
      monthlyAnnualLine: (mode, m, y, mins) =>
        `${mode}: ¥${m}/mo (¥${y}/yr), ~${mins} min one-way`,
      winnerLine: 'Best Option',
      carVsTransitLine: 'Driving vs. Transit',
      note: 'Note: Fuel/electricity prices are user inputs; parking rates vary locally; for reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: '定番通勤シナリオ',
    resetBtn: 'デフォルトに戻す',
    clearBtn: 'クリア',
    copyResult: '結果をコピー',
    basicCardTitle: '基本通勤パラメータ',
    distanceLabel: '片道距離（km）',
    distanceUnit: 'km',
    daysLabel: '月間通勤日数（日）',
    daysUnit: '日',
    monthlyDistSummary: (monthlyKm, annualKm) =>
      `往復走行距離：月約 ${monthlyKm} km · 年約 ${annualKm} km`,

    carCardTitle: 'マイカー通勤',
    powertrainGas: 'ガソリン車',
    powertrainEv: '電気自動車 (EV)',
    gasConsumptionLabel: '燃費（L/100km）',
    evConsumptionLabel: '電費（kWh/100km）',
    gasPriceLabel: 'ガソリン単価（元/L）',
    evPriceLabel: '充電単価（元/kWh）',
    parkingLabel: '月極駐車場代（元/月）',
    tollOneWayLabel: '片道高速・有料道路代（元/回）',
    speedLabel: '平均時速（km/h）',
    speedUnit: 'km/h',
    yuanUnit: '元',
    yuanPerMonth: '元/月',
    yuanPerYear: '元/年',
    yuanPerKm: '元/km',
    yuanPerTrip: '元/回',
    monthsUnit: 'ヶ月',
    minutesUnit: '分',
    hoursUnit: '時間',

    transitCardTitle: '地下鉄 / バス',
    billingSingle: '片道切符',
    billingMonthlyPass: '定期券（月額）',
    singleFareLabel: '片道運賃（元/回）',
    monthlyPassLabel: '定期券価格（元/月）',

    bikeCardTitle: '自転車 / 電動バイク',
    bikePriceLabel: '車両購入価格（元・所有済は0）',
    bikeAmortLabel: '償却月数（ヶ月）',
    bikeChargeLabel: '月間充電費（元/月）',
    bikeMaintLabel: '月間メンテナンス費（元/月）',

    modeNames: {
      car: 'マイカー',
      transit: '地下鉄/バス',
      bike: '自転車/電動バイク',
    },
    badgeCheapest: '最安',
    badgeFastest: '最短時間',
    badgeMostExpensive: '最高額',
    badgeTie: '同率最安',

    validationTitle: '入力値を確認してください',
    errors: {
      empty_distance: '片道距離を入力してください。',
      invalid_distance: '片道距離は有効な数値で入力してください。',
      distance_out_of_range: `片道距離は 0 より大きく ${MAX_ONE_WAY_DISTANCE_KM} km 以下にしてください。`,
      empty_days: '月間通勤日数を入力してください（0 も可）。',
      invalid_days: '月間通勤日数は整数で入力してください。',
      days_out_of_range: `月間通勤日数は 0 〜 ${MAX_COMMUTE_DAYS_PER_MONTH} 日の範囲で入力してください。`,
      empty_car_consumption: '車の燃費または電費を入力してください。',
      invalid_car_consumption: '車の燃費・電費は有効な数値で入力してください。',
      car_consumption_out_of_range: `車の燃費・電費は 0 より大きく ${MAX_CONSUMPTION_PER_100KM} 以下にしてください。`,
      empty_car_energy_price: '燃料単価または充電単価を入力してください。',
      invalid_car_energy_price: '燃料・充電単価は有効な数値で入力してください。',
      car_energy_price_out_of_range: `燃料・充電単価は 0 〜 ${MAX_UNIT_PRICE_YUAN} の範囲で入力してください。`,
      invalid_car_parking: '月間駐車場代は有効な数値で入力してください。',
      car_parking_out_of_range: `月間駐車場代は 0 〜 ${MAX_PARKING_MONTHLY_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      invalid_car_toll: '片道通行料は有効な数値で入力してください。',
      car_toll_out_of_range: `片道通行料は 0 〜 ${MAX_TOLL_ONE_WAY_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      empty_car_speed: '車の平均時速を入力してください。',
      invalid_car_speed: '車の平均時速は有効な数値で入力してください。',
      car_speed_out_of_range: `車の平均時速は ${MIN_SPEED_KMH} 〜 ${MAX_CAR_TRANSIT_SPEED_KMH} km/h の範囲で入力してください。`,
      empty_transit_single_fare: '片道運賃を入力してください。',
      invalid_transit_single_fare: '片道運賃は有効な数値で入力してください。',
      transit_single_fare_out_of_range: `片道運賃は 0 〜 ${MAX_TRANSIT_SINGLE_FARE_YUAN} の範囲で入力してください。`,
      empty_transit_monthly_pass: '定期券価格を入力してください。',
      invalid_transit_monthly_pass: '定期券価格は有効な数値で入力してください。',
      transit_monthly_pass_out_of_range: `定期券価格は 0 〜 ${MAX_TRANSIT_MONTHLY_PASS_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      empty_transit_speed: '公共交通の平均時速を入力してください。',
      invalid_transit_speed: '公共交通の平均時速は有効な数値で入力してください。',
      transit_speed_out_of_range: `公共交通の平均時速は ${MIN_SPEED_KMH} 〜 ${MAX_CAR_TRANSIT_SPEED_KMH} km/h の範囲で入力してください。`,
      invalid_bike_purchase: '車両購入価格は有効な数値で入力してください。',
      bike_purchase_out_of_range: `車両購入価格は 0 〜 ${MAX_BIKE_PURCHASE_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      empty_bike_amortization: '償却月数を入力してください。',
      invalid_bike_amortization: '償却月数は整数で入力してください。',
      bike_amortization_out_of_range: `償却月数は ${MIN_BIKE_AMORTIZATION_MONTHS} 〜 ${MAX_BIKE_AMORTIZATION_MONTHS} ヶ月の範囲で入力してください。`,
      invalid_bike_charge: '月間充電費は有効な数値で入力してください。',
      bike_charge_out_of_range: `月間充電費は 0 〜 ${MAX_BIKE_MONTHLY_FEE_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      invalid_bike_maintenance: '月間メンテナンス費は有効な数値で入力してください。',
      bike_maintenance_out_of_range: `月間メンテナンス費は 0 〜 ${MAX_BIKE_MONTHLY_FEE_YUAN.toLocaleString('en-US')} の範囲で入力してください。`,
      empty_bike_speed: '自転車/電動バイクの平均時速を入力してください。',
      invalid_bike_speed: '自転車/電動バイクの平均時速は有効な数値で入力してください。',
      bike_speed_out_of_range: `自転車/電動バイクの平均時速は ${MIN_SPEED_KMH} 〜 ${MAX_BIKE_SPEED_KMH} km/h の範囲で入力してください。`,
    },

    conclusionTitle: '通勤コスト比較の結論と提案',
    conclusionSingleWinner: (mode, monthlySaveSecond, annualSaveSecond) =>
      `最安手段：${mode}（2位より月 ${monthlySaveSecond} 元 / 年 ${annualSaveSecond} 元お得）`,
    conclusionTieWinner: (modes, monthlyCost) =>
      `最安タイ：${modes}（いずれも月 ${monthlyCost} 元）`,
    conclusionVsCar: (mode, monthlySaveCar, annualSaveCar) =>
      `マイカーと比較すると、${mode}は月 ${monthlySaveCar} 元（年 ${annualSaveCar} 元）節約できます。`,
    conclusionZeroDays:
      '通勤日数が 0 日のため、距離・回数連動の燃料/充電費・通行料・片道運賃は 0 元になります。月額固定費（駐車場代・定期券・車両償却・維持費）は入力値どおり計上されます。',

    kpiMonthlyLabel: '月額コスト',
    kpiAnnualLabel: '年額コスト',
    kpiOneWayTimeLabel: '片道所要時間（目安）',
    kpiMonthlyHoursLabel: '月間累計時間',
    kpiPerKmLabel: '1km あたり',

    carVsTransitTitle: 'マイカー vs 公共交通機関の差額比較',
    carVsTransitTransitCheaper: (monthly, annual) =>
      `公共交通の方がお得：マイカーより月 ${monthly} 元（年 ${annual} 元）節約`,
    carVsTransitCarCheaper: (monthly, annual) =>
      `マイカーの方がお得：公共交通より月 ${monthly} 元（年 ${annual} 元）節約`,
    carVsTransitTie: 'マイカーと公共交通の月額・年額コストは同額です。',
    carVsTransitCarLabel: 'マイカー（月額 / 年額）',
    carVsTransitTransitLabel: '公共交通（月額 / 年額）',
    carVsTransitDiffLabel: '差額（マイカー − 公共交通）',

    chartTitle: '3手段の年間コスト比較棒グラフ',
    chartSubtitle: '月額総コスト × 12 ヶ月で年間支出を算出',
    chartYAxisLabel: '年間コスト（元）',
    chartEmptyZero: '3手段の年間コストはいずれも 0 元です',

    tableTitle: 'コスト・所要時間 詳細比較表',
    colItem: '項目',
    rowEnergyOrFare: '燃料・電気代 / 運賃（月）',
    rowParkingOrMaint: '駐車場代 / 維持費（月）',
    rowTollOrAmort: '通行料 / 購入費按分（月）',
    rowMonthlyTotal: '月額合計',
    rowAnnualTotal: '年額合計',
    rowOneWayTime: '片道所要時間',
    rowMonthlyTime: '月間累計時間',

    bikeLongDistanceTip: (km, mins) =>
      `ヒント：片道 ${km} km の自転車/電動バイク移動は約 ${mins} 分かかります。天候や航続距離もあわせてご検討ください。`,

    disclaimerTitle: 'ご注意・計算基準',
    disclaimerBullets: [
      'ガソリン・電気・運賃・通行料の単価は現在の入力値に基づきます。実際の最新料金をご確認ください。',
      '駐車場代はエリアや時間帯により大きく異なるため、実際の契約料金を基準としてください。',
      '車両の減価償却・自動車保険・車検整備費などは含まれておらず、所要時間は平均時速からの概算です。参考値としてご利用ください。',
    ],

    copySummary: {
      header: '通勤コスト比較レポート',
      routeLine: (km, days, monthlyKm) =>
        `片道 ${km} km | 月 ${days} 日 | 月往復 ${monthlyKm} km`,
      monthlyAnnualLine: (mode, m, y, mins) =>
        `${mode}：${m} 元/月（${y} 元/年）、片道約 ${mins} 分`,
      winnerLine: '最安手段',
      carVsTransitLine: 'マイカー vs 公共交通',
      note: '注：燃料・電気単価は現在の入力値、駐車場代は実費基準、参考値です。',
    },
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function CommuteCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [oneWayDistanceKm, setOneWayDistanceKm] = useState(DEFAULT_PRESET.oneWayDistanceKm)
  const [commuteDaysPerMonth, setCommuteDaysPerMonth] = useState(DEFAULT_PRESET.commuteDaysPerMonth)
  const [carPowertrain, setCarPowertrain] = useState<CarPowertrain>(DEFAULT_PRESET.carPowertrain)
  const [carConsumptionPer100Km, setCarConsumptionPer100Km] = useState(
    DEFAULT_PRESET.carConsumptionPer100Km
  )
  const [carEnergyUnitPriceYuan, setCarEnergyUnitPriceYuan] = useState(
    DEFAULT_PRESET.carEnergyUnitPriceYuan
  )
  const [carParkingMonthlyYuan, setCarParkingMonthlyYuan] = useState(
    DEFAULT_PRESET.carParkingMonthlyYuan
  )
  const [carTollOneWayYuan, setCarTollOneWayYuan] = useState(DEFAULT_PRESET.carTollOneWayYuan)
  const [carSpeedKmh, setCarSpeedKmh] = useState(DEFAULT_PRESET.carSpeedKmh)

  const [transitBillingMode, setTransitBillingMode] = useState<TransitBillingMode>(
    DEFAULT_PRESET.transitBillingMode
  )
  const [transitSingleFareYuan, setTransitSingleFareYuan] = useState(
    DEFAULT_PRESET.transitSingleFareYuan
  )
  const [transitMonthlyPassYuan, setTransitMonthlyPassYuan] = useState(
    DEFAULT_PRESET.transitMonthlyPassYuan
  )
  const [transitSpeedKmh, setTransitSpeedKmh] = useState(DEFAULT_PRESET.transitSpeedKmh)

  const [bikePurchasePriceYuan, setBikePurchasePriceYuan] = useState(
    DEFAULT_PRESET.bikePurchasePriceYuan
  )
  const [bikeAmortizationMonths, setBikeAmortizationMonths] = useState(
    DEFAULT_PRESET.bikeAmortizationMonths
  )
  const [bikeMonthlyChargeYuan, setBikeMonthlyChargeYuan] = useState(
    DEFAULT_PRESET.bikeMonthlyChargeYuan
  )
  const [bikeMonthlyMaintenanceYuan, setBikeMonthlyMaintenanceYuan] = useState(
    DEFAULT_PRESET.bikeMonthlyMaintenanceYuan
  )
  const [bikeSpeedKmh, setBikeSpeedKmh] = useState(DEFAULT_PRESET.bikeSpeedKmh)

  const outcome = useMemo(
    () =>
      calculateCommuteCosts({
        oneWayDistanceKm,
        commuteDaysPerMonth,
        carPowertrain,
        carConsumptionPer100Km,
        carEnergyUnitPriceYuan,
        carParkingMonthlyYuan,
        carTollOneWayYuan,
        carSpeedKmh,
        transitBillingMode,
        transitSingleFareYuan,
        transitMonthlyPassYuan,
        transitSpeedKmh,
        bikePurchasePriceYuan,
        bikeAmortizationMonths,
        bikeMonthlyChargeYuan,
        bikeMonthlyMaintenanceYuan,
        bikeSpeedKmh,
      }),
    [
      oneWayDistanceKm,
      commuteDaysPerMonth,
      carPowertrain,
      carConsumptionPer100Km,
      carEnergyUnitPriceYuan,
      carParkingMonthlyYuan,
      carTollOneWayYuan,
      carSpeedKmh,
      transitBillingMode,
      transitSingleFareYuan,
      transitMonthlyPassYuan,
      transitSpeedKmh,
      bikePurchasePriceYuan,
      bikeAmortizationMonths,
      bikeMonthlyChargeYuan,
      bikeMonthlyMaintenanceYuan,
      bikeSpeedKmh,
    ]
  )

  const applyPreset = (p: CommutePreset) => {
    setOneWayDistanceKm(p.oneWayDistanceKm)
    setCommuteDaysPerMonth(p.commuteDaysPerMonth)
    setCarPowertrain(p.carPowertrain)
    setCarConsumptionPer100Km(p.carConsumptionPer100Km)
    setCarEnergyUnitPriceYuan(p.carEnergyUnitPriceYuan)
    setCarParkingMonthlyYuan(p.carParkingMonthlyYuan)
    setCarTollOneWayYuan(p.carTollOneWayYuan)
    setCarSpeedKmh(p.carSpeedKmh)
    setTransitBillingMode(p.transitBillingMode)
    setTransitSingleFareYuan(p.transitSingleFareYuan)
    setTransitMonthlyPassYuan(p.transitMonthlyPassYuan)
    setTransitSpeedKmh(p.transitSpeedKmh)
    setBikePurchasePriceYuan(p.bikePurchasePriceYuan)
    setBikeAmortizationMonths(p.bikeAmortizationMonths)
    setBikeMonthlyChargeYuan(p.bikeMonthlyChargeYuan)
    setBikeMonthlyMaintenanceYuan(p.bikeMonthlyMaintenanceYuan)
    setBikeSpeedKmh(p.bikeSpeedKmh)
  }

  const handlePowertrainSwitch = (next: CarPowertrain) => {
    if (next === carPowertrain) return
    setCarPowertrain(next)
    if (next === 'ev') {
      if (
        carConsumptionPer100Km === '8.0' ||
        carConsumptionPer100Km === '8.5' ||
        carConsumptionPer100Km === '9.0'
      ) {
        setCarConsumptionPer100Km('15.0')
      }
      if (carEnergyUnitPriceYuan === '8.00') {
        setCarEnergyUnitPriceYuan('0.65')
      }
    } else {
      if (carConsumptionPer100Km === '15.0') {
        setCarConsumptionPer100Km('8.0')
      }
      if (carEnergyUnitPriceYuan === '0.65') {
        setCarEnergyUnitPriceYuan('8.00')
      }
    }
  }

  const clearAll = () => {
    setOneWayDistanceKm('')
    setCommuteDaysPerMonth('')
    setCarConsumptionPer100Km('')
    setCarEnergyUnitPriceYuan('')
    setCarParkingMonthlyYuan('')
    setCarTollOneWayYuan('')
    setCarSpeedKmh('')
    setTransitSingleFareYuan('')
    setTransitMonthlyPassYuan('')
    setTransitSpeedKmh('')
    setBikePurchasePriceYuan('')
    setBikeAmortizationMonths('')
    setBikeMonthlyChargeYuan('')
    setBikeMonthlyMaintenanceYuan('')
    setBikeSpeedKmh('')
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d: CommuteCostResult = outcome.data
    const cheapestLabel =
      d.cheapestMode !== 'tie'
        ? ui.modeNames[d.cheapestMode]
        : d.cheapestModes.map(m => ui.modeNames[m]).join(' / ')
    const winnerDetail =
      d.cheapestMode !== 'tie'
        ? ui.conclusionSingleWinner(
            cheapestLabel,
            formatMoney(d.monthlySavingsVsSecondBestYuan),
            formatMoney(d.annualSavingsVsSecondBestYuan)
          )
        : ui.conclusionTieWinner(
            cheapestLabel,
            formatMoney(d[d.cheapestModes[0]].monthlyCostYuan)
          )
    const cvtDetail =
      d.carVsTransit.cheaperSide === 'transit'
        ? ui.carVsTransitTransitCheaper(
            formatMoney(d.carVsTransit.monthlySavingsYuan),
            formatMoney(d.carVsTransit.annualSavingsYuan)
          )
        : d.carVsTransit.cheaperSide === 'car'
        ? ui.carVsTransitCarCheaper(
            formatMoney(d.carVsTransit.monthlySavingsYuan),
            formatMoney(d.carVsTransit.annualSavingsYuan)
          )
        : ui.carVsTransitTie

    return [
      ui.copySummary.header,
      ui.copySummary.routeLine(
        d.oneWayDistanceKm,
        d.commuteDaysPerMonth,
        d.monthlyDistanceKm.toLocaleString('en-US')
      ),
      ui.copySummary.monthlyAnnualLine(
        ui.modeNames.car,
        formatMoney(d.car.monthlyCostYuan),
        formatMoney(d.car.annualCostYuan),
        d.car.oneWayMinutes.toFixed(1)
      ),
      ui.copySummary.monthlyAnnualLine(
        ui.modeNames.transit,
        formatMoney(d.transit.monthlyCostYuan),
        formatMoney(d.transit.annualCostYuan),
        d.transit.oneWayMinutes.toFixed(1)
      ),
      ui.copySummary.monthlyAnnualLine(
        ui.modeNames.bike,
        formatMoney(d.bike.monthlyCostYuan),
        formatMoney(d.bike.annualCostYuan),
        d.bike.oneWayMinutes.toFixed(1)
      ),
      `${ui.copySummary.winnerLine}: ${winnerDetail}`,
      `${ui.copySummary.carVsTransitLine}: ${cvtDetail}`,
      ui.copySummary.note,
    ].join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-950/40 dark:hover:text-orange-400 transition-colors"
              >
                {p.label[language]}
              </button>
            ))}
          </div>
        </div>

        {/* Core Distance & Days */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Route className="w-4 h-4 text-orange-500" />
              <h2>{ui.basicCardTitle}</h2>
            </div>
            {outcome.ok && (
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                {ui.monthlyDistSummary(
                  outcome.data.monthlyDistanceKm.toLocaleString('en-US'),
                  outcome.data.annualDistanceKm.toLocaleString('en-US')
                )}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.distanceLabel}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={oneWayDistanceKm}
                onChange={e => setOneWayDistanceKm(e.target.value)}
                placeholder="20"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {DISTANCE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setOneWayDistanceKm(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      oneWayDistanceKm === v
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v} {ui.distanceUnit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.daysLabel}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                max={MAX_COMMUTE_DAYS_PER_MONTH}
                value={commuteDaysPerMonth}
                onChange={e => setCommuteDaysPerMonth(e.target.value)}
                placeholder="22"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {DAYS_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCommuteDaysPerMonth(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      commuteDaysPerMonth === v
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v} {ui.daysUnit}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 3 Mode Input Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. Car */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Car className="w-4 h-4 text-orange-500" />
                <h2>{ui.carCardTitle}</h2>
              </div>
              <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => handlePowertrainSwitch('gas')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    carPowertrain === 'gas'
                      ? 'bg-white dark:bg-gray-900 text-orange-600 dark:text-orange-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {ui.powertrainGas}
                </button>
                <button
                  type="button"
                  onClick={() => handlePowertrainSwitch('ev')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    carPowertrain === 'ev'
                      ? 'bg-white dark:bg-gray-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {ui.powertrainEv}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {carPowertrain === 'gas' ? ui.gasConsumptionLabel : ui.evConsumptionLabel}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={carConsumptionPer100Km}
                  onChange={e => setCarConsumptionPer100Km(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {carPowertrain === 'gas' ? ui.gasPriceLabel : ui.evPriceLabel}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={carEnergyUnitPriceYuan}
                  onChange={e => setCarEnergyUnitPriceYuan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.parkingLabel}
              </label>
              <input
                type="number"
                step="50"
                min="0"
                value={carParkingMonthlyYuan}
                onChange={e => setCarParkingMonthlyYuan(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {PARKING_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCarParkingMonthlyYuan(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      carParkingMonthlyYuan === v
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.tollOneWayLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={carTollOneWayYuan}
                  onChange={e => setCarTollOneWayYuan(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.speedLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min={MIN_SPEED_KMH}
                  max={MAX_CAR_TRANSIT_SPEED_KMH}
                  value={carSpeedKmh}
                  onChange={e => setCarSpeedKmh(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>
            </div>
          </div>

          {/* 2. Public Transit */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <TrainFront className="w-4 h-4 text-blue-500" />
                <h2>{ui.transitCardTitle}</h2>
              </div>
              <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTransitBillingMode('single')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    transitBillingMode === 'single'
                      ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {ui.billingSingle}
                </button>
                <button
                  type="button"
                  onClick={() => setTransitBillingMode('monthly_pass')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    transitBillingMode === 'monthly_pass'
                      ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {ui.billingMonthlyPass}
                </button>
              </div>
            </div>

            {transitBillingMode === 'single' ? (
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.singleFareLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={transitSingleFareYuan}
                  onChange={e => setTransitSingleFareYuan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {SINGLE_FARE_CHIPS.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTransitSingleFareYuan(v)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        transitSingleFareYuan === v
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.monthlyPassLabel}
                </label>
                <input
                  type="number"
                  step="10"
                  min="0"
                  value={transitMonthlyPassYuan}
                  onChange={e => setTransitMonthlyPassYuan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {PASS_CHIPS.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setTransitMonthlyPassYuan(v)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        transitMonthlyPassYuan === v
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.speedLabel}
              </label>
              <input
                type="number"
                step="1"
                min={MIN_SPEED_KMH}
                max={MAX_CAR_TRANSIT_SPEED_KMH}
                value={transitSpeedKmh}
                onChange={e => setTransitSpeedKmh(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
          </div>

          {/* 3. Bike / E-bike */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Bike className="w-4 h-4 text-emerald-500" />
              <h2>{ui.bikeCardTitle}</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.bikePriceLabel}
              </label>
              <input
                type="number"
                step="100"
                min="0"
                value={bikePurchasePriceYuan}
                onChange={e => setBikePurchasePriceYuan(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {BIKE_PRICE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBikePurchasePriceYuan(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      bikePurchasePriceYuan === v
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {ui.bikeAmortLabel}
              </label>
              <input
                type="number"
                step="1"
                min={MIN_BIKE_AMORTIZATION_MONTHS}
                max={MAX_BIKE_AMORTIZATION_MONTHS}
                value={bikeAmortizationMonths}
                onChange={e => setBikeAmortizationMonths(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {BIKE_MONTHS_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBikeAmortizationMonths(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      bikeAmortizationMonths === v
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}
                    {ui.monthsUnit}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.bikeChargeLabel}
                </label>
                <input
                  type="number"
                  step="5"
                  min="0"
                  value={bikeMonthlyChargeYuan}
                  onChange={e => setBikeMonthlyChargeYuan(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.bikeMaintLabel}
                </label>
                <input
                  type="number"
                  step="5"
                  min="0"
                  value={bikeMonthlyMaintenanceYuan}
                  onChange={e => setBikeMonthlyMaintenanceYuan(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.speedLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min={MIN_SPEED_KMH}
                  max={MAX_BIKE_SPEED_KMH}
                  value={bikeSpeedKmh}
                  onChange={e => setBikeSpeedKmh(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>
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
            {/* Conclusion Banner */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="space-y-1 text-sm">
                <div className="font-semibold">{ui.conclusionTitle}</div>
                <p>
                  {outcome.data.cheapestMode !== 'tie'
                    ? ui.conclusionSingleWinner(
                        ui.modeNames[outcome.data.cheapestMode],
                        formatMoney(outcome.data.monthlySavingsVsSecondBestYuan),
                        formatMoney(outcome.data.annualSavingsVsSecondBestYuan)
                      )
                    : ui.conclusionTieWinner(
                        outcome.data.cheapestModes.map(m => ui.modeNames[m]).join(' / '),
                        formatMoney(outcome.data[outcome.data.cheapestModes[0]].monthlyCostYuan)
                      )}
                </p>
                {!outcome.data.cheapestModes.includes('car') && (
                  <p className="text-xs sm:text-sm opacity-90">
                    {ui.conclusionVsCar(
                      outcome.data.cheapestModes.map(m => ui.modeNames[m]).join(' / '),
                      formatMoney(outcome.data.monthlySavingsVsCarYuan),
                      formatMoney(outcome.data.annualSavingsVsCarYuan)
                    )}
                  </p>
                )}
                {outcome.data.commuteDaysPerMonth === 0 && (
                  <p className="text-xs opacity-85">{ui.conclusionZeroDays}</p>
                )}
                {outcome.data.oneWayDistanceKm > 15 && (
                  <p className="text-xs opacity-85">
                    {ui.bikeLongDistanceTip(
                      outcome.data.oneWayDistanceKm,
                      outcome.data.bike.oneWayMinutes.toFixed(1)
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* 3 Mode Summary KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  {
                    id: 'car' as const,
                    icon: Car,
                    accentText: 'text-orange-600 dark:text-orange-400',
                    data: outcome.data.car,
                  },
                  {
                    id: 'transit' as const,
                    icon: TrainFront,
                    accentText: 'text-blue-600 dark:text-blue-400',
                    data: outcome.data.transit,
                  },
                  {
                    id: 'bike' as const,
                    icon: Bike,
                    accentText: 'text-emerald-600 dark:text-emerald-400',
                    data: outcome.data.bike,
                  },
                ] as const
              ).map(item => {
                const Icon = item.icon
                const isCheapest = outcome.data.cheapestModes.includes(item.id)
                const isFastest = outcome.data.fastestModes.includes(item.id)
                const isMostExpensive =
                  outcome.data.mostExpensiveModes.includes(item.id) &&
                  outcome.data.mostExpensiveModes.length < 3
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white dark:bg-gray-900 p-5 space-y-3 ${
                      isCheapest
                        ? 'border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-500/20'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                        <Icon className={`w-4 h-4 ${item.accentText}`} />
                        <span>{ui.modeNames[item.id]}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {isCheapest && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            {outcome.data.cheapestMode === 'tie' ? ui.badgeTie : ui.badgeCheapest}
                          </span>
                        )}
                        {isFastest && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                            {ui.badgeFastest}
                          </span>
                        )}
                        {isMostExpensive && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300">
                            {ui.badgeMostExpensive}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.kpiMonthlyLabel}
                        </div>
                        <div className={`mt-0.5 text-xl font-bold font-mono ${item.accentText}`}>
                          {formatMoney(item.data.monthlyCostYuan)}{' '}
                          <span className="text-xs font-normal">{ui.yuanPerMonth}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.kpiAnnualLabel}
                        </div>
                        <div className="mt-0.5 text-lg font-semibold font-mono text-gray-800 dark:text-gray-200">
                          {formatMoney(item.data.annualCostYuan)}{' '}
                          <span className="text-xs font-normal">{ui.yuanPerYear}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {ui.kpiOneWayTimeLabel}:{' '}
                        <strong className="font-mono text-gray-700 dark:text-gray-200">
                          {item.data.oneWayMinutes.toFixed(1)} {ui.minutesUnit}
                        </strong>
                      </span>
                      <span className="font-mono">
                        {item.data.costPerKmYuan !== null
                          ? `${item.data.costPerKmYuan.toFixed(2)} ${ui.yuanPerKm}`
                          : '—'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Car vs Public Transit Difference Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Scale className="w-4 h-4 text-blue-500" />
                <h3>{ui.carVsTransitTitle}</h3>
              </div>

              <div className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {outcome.data.carVsTransit.cheaperSide === 'transit'
                  ? ui.carVsTransitTransitCheaper(
                      formatMoney(outcome.data.carVsTransit.monthlySavingsYuan),
                      formatMoney(outcome.data.carVsTransit.annualSavingsYuan)
                    )
                  : outcome.data.carVsTransit.cheaperSide === 'car'
                  ? ui.carVsTransitCarCheaper(
                      formatMoney(outcome.data.carVsTransit.monthlySavingsYuan),
                      formatMoney(outcome.data.carVsTransit.annualSavingsYuan)
                    )
                  : ui.carVsTransitTie}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 p-3 border border-gray-100 dark:border-gray-800">
                  <div className="text-gray-500 dark:text-gray-400 text-xs">
                    {ui.carVsTransitCarLabel}
                  </div>
                  <div className="mt-1 font-mono font-semibold text-orange-600 dark:text-orange-400">
                    {formatMoney(outcome.data.car.monthlyCostYuan)} /{' '}
                    {formatMoney(outcome.data.car.annualCostYuan)} {ui.yuanUnit}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 p-3 border border-gray-100 dark:border-gray-800">
                  <div className="text-gray-500 dark:text-gray-400 text-xs">
                    {ui.carVsTransitTransitLabel}
                  </div>
                  <div className="mt-1 font-mono font-semibold text-blue-600 dark:text-blue-400">
                    {formatMoney(outcome.data.transit.monthlyCostYuan)} /{' '}
                    {formatMoney(outcome.data.transit.annualCostYuan)} {ui.yuanUnit}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 p-3 border border-gray-100 dark:border-gray-800">
                  <div className="text-gray-500 dark:text-gray-400 text-xs">
                    {ui.carVsTransitDiffLabel}
                  </div>
                  <div
                    className={`mt-1 font-mono font-semibold ${
                      outcome.data.carVsTransit.monthlyDiffYuan > 0
                        ? 'text-blue-600 dark:text-blue-400'
                        : outcome.data.carVsTransit.monthlyDiffYuan < 0
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {outcome.data.carVsTransit.monthlyDiffYuan > 0 ? '+' : ''}
                    {formatMoney(outcome.data.carVsTransit.monthlyDiffYuan)} /{' '}
                    {outcome.data.carVsTransit.annualDiffYuan > 0 ? '+' : ''}
                    {formatMoney(outcome.data.carVsTransit.annualDiffYuan)} {ui.yuanUnit}
                  </div>
                </div>
              </div>
            </div>

            {/* Annual Cost Bar Chart */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <BarChart3 className="w-4 h-4 text-orange-500" />
                  <h3>{ui.chartTitle}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.chartSubtitle}
                </p>
              </div>

              <AnnualCostBarChart
                items={[
                  {
                    id: 'car',
                    label: ui.modeNames.car,
                    value: outcome.data.car.annualCostYuan,
                    color: '#f97316',
                  },
                  {
                    id: 'transit',
                    label: ui.modeNames.transit,
                    value: outcome.data.transit.annualCostYuan,
                    color: '#3b82f6',
                  },
                  {
                    id: 'bike',
                    label: ui.modeNames.bike,
                    value: outcome.data.bike.annualCostYuan,
                    color: '#10b981',
                  },
                ]}
                yuanUnit={ui.yuanUnit}
                yAxisLabel={ui.chartYAxisLabel}
                emptyZeroText={ui.chartEmptyZero}
              />
            </div>

            {/* Detailed Breakdown Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800">
                <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colItem}</th>
                      <th className="px-4 py-2.5 text-right font-medium text-orange-600 dark:text-orange-400">
                        {ui.modeNames.car}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium text-blue-600 dark:text-blue-400">
                        {ui.modeNames.transit}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium text-emerald-600 dark:text-emerald-400">
                        {ui.modeNames.bike}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    <tr className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.rowEnergyOrFare}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.car.energyMonthlyYuan)} {ui.yuanUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.transit.fareMonthlyYuan)} {ui.yuanUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.bike.chargingMonthlyYuan)} {ui.yuanUnit}
                      </td>
                    </tr>
                    <tr className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.rowParkingOrMaint}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.car.parkingMonthlyYuan)} {ui.yuanUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-400">0.00 {ui.yuanUnit}</td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.bike.maintenanceMonthlyYuan)} {ui.yuanUnit}
                      </td>
                    </tr>
                    <tr className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.rowTollOrAmort}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.car.tollMonthlyYuan)} {ui.yuanUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right text-gray-400">0.00 {ui.yuanUnit}</td>
                      <td className="px-4 py-2.5 text-right">
                        {formatMoney(outcome.data.bike.amortizationMonthlyYuan)} {ui.yuanUnit}
                      </td>
                    </tr>
                    <tr className="bg-gray-50/60 dark:bg-gray-800/30 font-semibold">
                      <td className="px-4 py-2.5 font-sans text-gray-900 dark:text-gray-100">
                        {ui.rowMonthlyTotal}
                      </td>
                      <td className="px-4 py-2.5 text-right text-orange-600 dark:text-orange-400">
                        {formatMoney(outcome.data.car.monthlyCostYuan)} {ui.yuanPerMonth}
                      </td>
                      <td className="px-4 py-2.5 text-right text-blue-600 dark:text-blue-400">
                        {formatMoney(outcome.data.transit.monthlyCostYuan)} {ui.yuanPerMonth}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        {formatMoney(outcome.data.bike.monthlyCostYuan)} {ui.yuanPerMonth}
                      </td>
                    </tr>
                    <tr className="bg-gray-50/60 dark:bg-gray-800/30 font-semibold">
                      <td className="px-4 py-2.5 font-sans text-gray-900 dark:text-gray-100">
                        {ui.rowAnnualTotal}
                      </td>
                      <td className="px-4 py-2.5 text-right text-orange-600 dark:text-orange-400">
                        {formatMoney(outcome.data.car.annualCostYuan)} {ui.yuanPerYear}
                      </td>
                      <td className="px-4 py-2.5 text-right text-blue-600 dark:text-blue-400">
                        {formatMoney(outcome.data.transit.annualCostYuan)} {ui.yuanPerYear}
                      </td>
                      <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                        {formatMoney(outcome.data.bike.annualCostYuan)} {ui.yuanPerYear}
                      </td>
                    </tr>
                    <tr className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.rowOneWayTime}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {outcome.data.car.oneWayMinutes.toFixed(1)} {ui.minutesUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {outcome.data.transit.oneWayMinutes.toFixed(1)} {ui.minutesUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {outcome.data.bike.oneWayMinutes.toFixed(1)} {ui.minutesUnit}
                      </td>
                    </tr>
                    <tr className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-2.5 font-sans text-gray-700 dark:text-gray-300">
                        {ui.rowMonthlyTime}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {outcome.data.car.monthlyHours.toFixed(1)} {ui.hoursUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {outcome.data.transit.monthlyHours.toFixed(1)} {ui.hoursUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {outcome.data.bike.monthlyHours.toFixed(1)} {ui.hoursUnit}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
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

function AnnualCostBarChart({
  items,
  yuanUnit,
  yAxisLabel,
  emptyZeroText,
}: {
  items: Array<{ id: string; label: string; value: number; color: string }>
  yuanUnit: string
  yAxisLabel: string
  emptyZeroText: string
}) {
  const maxValue = Math.max(...items.map(i => i.value), 0)
  if (maxValue <= 0) {
    return (
      <div className="py-8 text-center text-xs sm:text-sm text-gray-500 dark:text-gray-400">
        {emptyZeroText}
      </div>
    )
  }

  const width = 640
  const height = 250
  const padLeft = 68
  const padRight = 24
  const padTop = 28
  const padBottom = 38
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const yMax = Math.ceil((maxValue * 1.15) / 100) * 100
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(r * yMax))
  const toY = (v: number) => padTop + ((yMax - v) / yMax) * innerH

  const slotW = innerW / items.length
  const barW = Math.min(84, slotW * 0.48)

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[320px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {ticks.map((tick, idx) => {
          const y = toY(tick)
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
                {tick.toLocaleString('en-US')}
              </text>
            </g>
          )
        })}

        {items.map((item, idx) => {
          const centerX = padLeft + slotW * (idx + 0.5)
          const x = centerX - barW / 2
          const y = toY(item.value)
          const h = Math.max(2, padTop + innerH - y)
          return (
            <g key={item.id}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={6}
                fill={item.color}
                opacity={0.9}
              />
              <text
                x={centerX}
                y={y - 7}
                textAnchor="middle"
                className="fill-gray-700 dark:fill-gray-200 text-[11px] font-mono font-semibold"
              >
                {formatMoney(item.value)} {yuanUnit}
              </text>
              <text
                x={centerX}
                y={height - 12}
                textAnchor="middle"
                className="fill-gray-600 dark:fill-gray-300 text-[12px] font-medium"
              >
                {item.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
