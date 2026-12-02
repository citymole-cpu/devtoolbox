import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_ANNUAL_DIFF_YUAN,
  MAX_ANNUAL_MILEAGE_KM,
  MAX_CONSUMPTION_PER_100KM,
  MAX_HOLDING_YEARS,
  MAX_PRICE_DIFF_YUAN,
  MAX_UNIT_PRICE_YUAN,
  MIN_HOLDING_YEARS,
  calculateGasVsEvCost,
  type GasVsEvErrorCode,
  type YearlyComparisonPoint,
} from '../../lib/gasVsEvCostCalculator'
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Fuel,
  Info,
  LineChart,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  gasConsumption: string
  gasPrice: string
  evConsumption: string
  homePrice: string
  publicPrice: string
  homeShare: string
  annualMileage: string
  priceDiff: string
  maintDiff: string
  insDiff: string
  holdingYears: string
  label: Record<Language, string>
}

const DEFAULT_PRESET: ScenarioPreset = {
  id: 'commute-15k',
  gasConsumption: '8.0',
  gasPrice: '8.00',
  evConsumption: '15.0',
  homePrice: '0.60',
  publicPrice: '1.50',
  homeShare: '100',
  annualMileage: '15000',
  priceDiff: '20000',
  maintDiff: '1000',
  insDiff: '1000',
  holdingYears: '8',
  label: {
    'zh-CN': '通勤 1.5万km (家用桩)',
    'en-US': 'Commute 15k km (Home Charge)',
    'ja-JP': '通勤 1.5万km (自宅充電)',
  },
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  DEFAULT_PRESET,
  {
    id: 'low-mileage-5k',
    gasConsumption: '8.0',
    gasPrice: '8.00',
    evConsumption: '15.0',
    homePrice: '0.60',
    publicPrice: '1.50',
    homeShare: '80',
    annualMileage: '5000',
    priceDiff: '30000',
    maintDiff: '800',
    insDiff: '1200',
    holdingYears: '10',
    label: {
      'zh-CN': '低里程 5000km (回本慢)',
      'en-US': 'Low Mileage 5k km (Long Payback)',
      'ja-JP': '低走行 5000km (回収長期)',
    },
  },
  {
    id: 'public-charging',
    gasConsumption: '7.5',
    gasPrice: '7.80',
    evConsumption: '16.5',
    homePrice: '0.60',
    publicPrice: '1.80',
    homeShare: '0',
    annualMileage: '15000',
    priceDiff: '20000',
    maintDiff: '1000',
    insDiff: '1000',
    holdingYears: '8',
    label: {
      'zh-CN': '全公共快充 (高电价)',
      'en-US': '100% Public Fast Charge',
      'ja-JP': '100% 公共急速充電',
    },
  },
  {
    id: 'same-price',
    gasConsumption: '8.0',
    gasPrice: '8.00',
    evConsumption: '15.0',
    homePrice: '0.60',
    publicPrice: '1.50',
    homeShare: '80',
    annualMileage: '12000',
    priceDiff: '0',
    maintDiff: '1000',
    insDiff: '800',
    holdingYears: '8',
    label: {
      'zh-CN': '油电同价 (购车差价 0)',
      'en-US': 'Same Purchase Price (0 Gap)',
      'ja-JP': '同価格帯 (車両価格差 0)',
    },
  },
  {
    id: 'high-mileage-35k',
    gasConsumption: '8.5',
    gasPrice: '8.00',
    evConsumption: '16.0',
    homePrice: '0.55',
    publicPrice: '1.40',
    homeShare: '60',
    annualMileage: '35000',
    priceDiff: '25000',
    maintDiff: '1500',
    insDiff: '1200',
    holdingYears: '6',
    label: {
      'zh-CN': '高里程 3.5万km (电车极省)',
      'en-US': 'High Mileage 35k km',
      'ja-JP': '多走行 3.5万km',
    },
  },
]

const GAS_PRICE_CHIPS = [
  { label: '92# 7.5', value: '7.50' },
  { label: '95# 8.0', value: '8.00' },
  { label: '98# 8.8', value: '8.80' },
]

const MILEAGE_CHIPS = ['0', '5000', '10000', '15000', '20000', '30000']
const PRICE_DIFF_CHIPS = ['0', '10000', '20000', '30000', '50000']
const HOLDING_YEARS_CHIPS = ['3', '5', '8', '10', '15']

interface UiCopy {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyResult: string
  gasCardTitle: string
  gasConsumptionLabel: string
  gasConsumptionUnit: string
  gasPriceLabel: string
  gasPriceUnit: string
  evCardTitle: string
  evConsumptionLabel: string
  evConsumptionUnit: string
  homePriceLabel: string
  publicPriceLabel: string
  elecPriceUnit: string
  homeShareLabel: string
  homeShareMixHint: (homePct: number, publicPct: number, blended: string) => string
  homeSharePresets: Array<{ value: string; label: string }>
  usageCardTitle: string
  annualMileageLabel: string
  mileageUnit: string
  priceDiffLabel: string
  priceDiffHint: string
  maintDiffLabel: string
  maintDiffHint: string
  insDiffLabel: string
  insDiffHint: string
  holdingYearsLabel: string
  yearsUnit: string
  yuanUnit: string
  yuanPerYear: string
  yuanPerKm: string
  validationTitle: string
  errors: Record<GasVsEvErrorCode, string>
  conclusionTitle: string
  conclusionEvWins: (years: number, diff: string) => string
  conclusionGasWins: (years: number, diff: string) => string
  conclusionTie: (years: number) => string
  conclusionBreakevenMileage: (km: string, years: number) => string
  conclusionNoEnergyAdvantage: string
  conclusionPaybackImmediate: string
  conclusionPaybackYears: (years: string) => string
  conclusionPaybackNever: string
  kpiGasAnnual: string
  kpiEvAnnual: string
  kpiAnnualSavings: string
  kpiPayback: string
  kpiEnergySub: (energy: string, perKm: string) => string
  kpiEnergySavedSub: (energyDiff: string) => string
  kpiPaybackImmediateVal: string
  kpiPaybackNeverVal: string
  kpiPaybackYearsVal: (y: string) => string
  kpiPaybackSubWithin: (holding: number) => string
  kpiPaybackSubBeyond: (holding: number) => string
  kpiPaybackSubZeroGap: string
  kpiPaybackSubNever: string
  holdingSectionTitle: (years: number) => string
  gasBreakdownTitle: string
  evBreakdownTitle: string
  rowAnnualEnergy: string
  rowMaintAdj: string
  rowInsAdj: string
  rowAnnualTotal: string
  rowUpfrontDiff: string
  rowHoldingTotal: (years: number) => string
  chartTitle: string
  chartSubtitle: string
  chartLegendGas: string
  chartLegendEv: string
  chartLegendPayback: (years: string) => string
  chartYAxisLabel: string
  chartYearTick: (y: number) => string
  tableTitle: string
  tableShowAll: string
  tableCollapse: string
  colYear: string
  colGasCum: string
  colEvCum: string
  colNetSaved: string
  disclaimerTitle: string
  disclaimerBullets: string[]
  copySummary: {
    header: string
    inputsLine: (km: string, holding: number, priceDiff: string) => string
    gasAnnual: string
    evAnnual: string
    annualSaved: string
    payback: string
    holdingTotal: (years: number) => string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '典型用车场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空输入',
    copyResult: '复制对比结果',
    gasCardTitle: '燃油车参数',
    gasConsumptionLabel: '百公里油耗',
    gasConsumptionUnit: 'L/100km',
    gasPriceLabel: '汽油单价',
    gasPriceUnit: '元/L',
    evCardTitle: '电动车参数',
    evConsumptionLabel: '百公里电耗',
    evConsumptionUnit: 'kWh/100km',
    homePriceLabel: '家用充电电价',
    publicPriceLabel: '公共充电电价',
    elecPriceUnit: '元/度',
    homeShareLabel: '家充占比（%）',
    homeShareMixHint: (homePct, publicPct, blended) =>
      `家充 ${homePct}% + 公充 ${publicPct}% → 综合电价 ${blended} 元/度`,
    homeSharePresets: [
      { value: '100', label: '100% 家充' },
      { value: '80', label: '80% 家充' },
      { value: '50', label: '50/50 混合' },
      { value: '0', label: '100% 公充' },
    ],
    usageCardTitle: '里程、购车差价与持有年限',
    annualMileageLabel: '年行驶里程（km）',
    mileageUnit: 'km/年',
    priceDiffLabel: '两车购车价差（电车 − 油车，元）',
    priceDiffHint: '电车比同级油车多花的购车款；同价填 0',
    maintDiffLabel: '年保养费用差（油车 − 电车，元/年）',
    maintDiffHint: '正数表示油车每年保养更贵（省下的费用计入电车优势）；可留空',
    insDiffLabel: '年保险差额（电车 − 油车，元/年，可选）',
    insDiffHint: '电车每年比油车多出的保费；留空默认按 0 计',
    holdingYearsLabel: '计划持有对比年限（年）',
    yearsUnit: '年',
    yuanUnit: '元',
    yuanPerYear: '元/年',
    yuanPerKm: '元/km',
    validationTitle: '请检查以下输入参数',
    errors: {
      empty_gas_consumption: '请输入油车百公里油耗。',
      invalid_gas_consumption: '油车百公里油耗必须为有效数字。',
      gas_consumption_out_of_range: `油车百公里油耗需大于 0 且不超过 ${MAX_CONSUMPTION_PER_100KM} L/100km。`,
      empty_gas_price: '请输入汽油单价。',
      invalid_gas_price: '汽油单价必须为有效数字。',
      gas_price_out_of_range: `汽油单价需在 0 至 ${MAX_UNIT_PRICE_YUAN} 元/L 之间。`,
      empty_ev_consumption: '请输入电车百公里电耗。',
      invalid_ev_consumption: '电车百公里电耗必须为有效数字。',
      ev_consumption_out_of_range: `电车百公里电耗需大于 0 且不超过 ${MAX_CONSUMPTION_PER_100KM} kWh/100km。`,
      empty_home_price: '家充占比大于 0% 时，请输入家用充电电价。',
      invalid_home_price: '家用充电电价必须为有效数字。',
      home_price_out_of_range: `家用充电电价需在 0 至 ${MAX_UNIT_PRICE_YUAN} 元/度之间。`,
      empty_public_price: '使用公共充电时，请输入公共充电电价。',
      invalid_public_price: '公共充电电价必须为有效数字。',
      public_price_out_of_range: `公共充电电价需在 0 至 ${MAX_UNIT_PRICE_YUAN} 元/度之间。`,
      invalid_home_share: '家充占比必须为有效数字。',
      home_share_out_of_range: '家充占比需在 0% 至 100% 之间。',
      empty_annual_mileage: '请输入年行驶里程（允许填 0）。',
      invalid_annual_mileage: '年行驶里程必须为有效数字。',
      annual_mileage_out_of_range: `年行驶里程需在 0 至 ${MAX_ANNUAL_MILEAGE_KM.toLocaleString('en-US')} km 之间。`,
      invalid_purchase_price_diff: '购车价差必须为有效数字。',
      negative_purchase_price_diff: '购车价差不能为负数（同价请填 0）。',
      purchase_price_diff_out_of_range: `购车价差不能超过 ${MAX_PRICE_DIFF_YUAN.toLocaleString('en-US')} 元。`,
      invalid_maintenance_diff: '年保养费用差必须为有效数字。',
      maintenance_diff_out_of_range: `年保养费用差绝对值不能超过 ${MAX_ANNUAL_DIFF_YUAN.toLocaleString('en-US')} 元/年。`,
      invalid_insurance_diff: '年保险差额必须为有效数字。',
      insurance_diff_out_of_range: `年保险差额绝对值不能超过 ${MAX_ANNUAL_DIFF_YUAN.toLocaleString('en-US')} 元/年。`,
      invalid_holding_years: '持有年限必须为整数。',
      holding_years_out_of_range: `持有年限需在 ${MIN_HOLDING_YEARS} 至 ${MAX_HOLDING_YEARS} 年之间。`,
    },
    conclusionTitle: '综合对比结论与建议',
    conclusionEvWins: (years, diff) => `持有 ${years} 年整体看：电动车更划算，累计净省约 ${diff} 元。`,
    conclusionGasWins: (years, diff) => `持有 ${years} 年整体看：燃油车更划算，电动车总支出多出约 ${diff} 元。`,
    conclusionTie: years => `持有 ${years} 年整体看：油车与电车累计总成本基本持平。`,
    conclusionBreakevenMileage: (km, years) =>
      `按 ${years} 年摊销购车价差测算，年行驶里程超过 ${km} km 时电动车总成本更低。`,
    conclusionNoEnergyAdvantage:
      '当前输入油价/电价下，电车每公里能源费用不低于油车，仅靠里程无法带来电费节省。',
    conclusionPaybackImmediate: '购车无差价，电动车从第 1 天起即具备成本优势。',
    conclusionPaybackYears: years => `按当前每年节省额计算，约 ${years} 年可省回购车差价。`,
    conclusionPaybackNever: '按当前参数，电动车每年使用成本未低于油车，无法靠使用节省回本。',
    kpiGasAnnual: '油车年度使用成本',
    kpiEvAnnual: '电车年度使用成本',
    kpiAnnualSavings: '电车每年净节省',
    kpiPayback: '购车价差回本年限',
    kpiEnergySub: (energy, perKm) => `年能源费 ${energy} 元（${perKm} 元/km）`,
    kpiEnergySavedSub: energyDiff => `其中能源差额：${energyDiff} 元/年`,
    kpiPaybackImmediateVal: '0 年（立省）',
    kpiPaybackNeverVal: '无法回本',
    kpiPaybackYearsVal: y => `${y} 年`,
    kpiPaybackSubWithin: holding => `在计划持有 ${holding} 年内即可回本`,
    kpiPaybackSubBeyond: holding => `超出当前 ${holding} 年持有周期`,
    kpiPaybackSubZeroGap: '购车价差为 0，无回本压力',
    kpiPaybackSubNever: '年节省金额 ≤ 0，无法收回差价',
    holdingSectionTitle: years => `持有 ${years} 年总成本与分项对比`,
    gasBreakdownTitle: '燃油车支出明细',
    evBreakdownTitle: '电动车支出明细',
    rowAnnualEnergy: '年度能源费用（油费/电费）',
    rowMaintAdj: '保养差额计入',
    rowInsAdj: '保险差额计入',
    rowAnnualTotal: '年度使用成本合计',
    rowUpfrontDiff: '购车价差（一次性）',
    rowHoldingTotal: years => `持有 ${years} 年累计总成本`,
    chartTitle: '逐年累计成本对比折线图',
    chartSubtitle: '第 0 年含购车价差起点，两条线交叉点即为回本年限',
    chartLegendGas: '燃油车累计成本',
    chartLegendEv: '电动车累计成本（含价差）',
    chartLegendPayback: y => `回本点（约 ${y} 年）`,
    chartYAxisLabel: '累计成本（万元）',
    chartYearTick: y => `第${y}年`,
    tableTitle: '逐年累计成本明细表',
    tableShowAll: '展开全部年份',
    tableCollapse: '收起部分年份',
    colYear: '持有年限',
    colGasCum: '油车累计（元）',
    colEvCum: '电车累计（元）',
    colNetSaved: '电车净省（元）',
    disclaimerTitle: '重要说明与口径提示',
    disclaimerBullets: [
      '油价与电价均为当前用户输入值，实际费用以各地实时油价、峰谷分时电价及充电桩服务费为准。',
      '本测算未计入电池衰减更换成本、二手车残值差异、车船税/牌照指标、停车费及过路费等隐性因素，结果仅供参考。',
    ],
    copySummary: {
      header: '油车 vs 电车使用成本对比',
      inputsLine: (km, holding, priceDiff) =>
        `年里程 ${km} km | 持有 ${holding} 年 | 购车价差 ${priceDiff} 元`,
      gasAnnual: '油车年使用成本',
      evAnnual: '电车年使用成本',
      annualSaved: '每年节省金额',
      payback: '价差回本年限',
      holdingTotal: years => `${years} 年总成本对比`,
      note: '注：油价/电价为当前输入值，未计入电池衰减与车辆残值，仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Driving Scenarios',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyResult: 'Copy Result',
    gasCardTitle: 'Gasoline Car Inputs',
    gasConsumptionLabel: 'Fuel Consumption',
    gasConsumptionUnit: 'L/100km',
    gasPriceLabel: 'Fuel Price',
    gasPriceUnit: '¥/L',
    evCardTitle: 'Electric Vehicle (EV) Inputs',
    evConsumptionLabel: 'Energy Consumption',
    evConsumptionUnit: 'kWh/100km',
    homePriceLabel: 'Home Charging Price',
    publicPriceLabel: 'Public Charging Price',
    elecPriceUnit: '¥/kWh',
    homeShareLabel: 'Home Charging Share (%)',
    homeShareMixHint: (homePct, publicPct, blended) =>
      `${homePct}% Home + ${publicPct}% Public → Blended ¥${blended}/kWh`,
    homeSharePresets: [
      { value: '100', label: '100% Home' },
      { value: '80', label: '80% Home' },
      { value: '50', label: '50/50 Mix' },
      { value: '0', label: '100% Public' },
    ],
    usageCardTitle: 'Mileage, Price Gap & Holding Period',
    annualMileageLabel: 'Annual Mileage (km)',
    mileageUnit: 'km/yr',
    priceDiffLabel: 'Purchase Price Gap (EV − Gas, ¥)',
    priceDiffHint: 'Extra upfront cost for EV; enter 0 if same price',
    maintDiffLabel: 'Annual Maintenance Diff (Gas − EV, ¥/yr)',
    maintDiffHint: 'Positive = Gas maintenance costs more per year; optional',
    insDiffLabel: 'Annual Insurance Diff (EV − Gas, ¥/yr, optional)',
    insDiffHint: 'Extra annual insurance for EV; leave blank for 0',
    holdingYearsLabel: 'Holding Horizon (years)',
    yearsUnit: 'yrs',
    yuanUnit: '¥',
    yuanPerYear: '¥/yr',
    yuanPerKm: '¥/km',
    validationTitle: 'Please check your inputs',
    errors: {
      empty_gas_consumption: 'Please enter gas car fuel consumption (L/100km).',
      invalid_gas_consumption: 'Fuel consumption must be a valid number.',
      gas_consumption_out_of_range: `Fuel consumption must be > 0 and <= ${MAX_CONSUMPTION_PER_100KM} L/100km.`,
      empty_gas_price: 'Please enter the fuel price.',
      invalid_gas_price: 'Fuel price must be a valid number.',
      gas_price_out_of_range: `Fuel price must be between 0 and ${MAX_UNIT_PRICE_YUAN}.`,
      empty_ev_consumption: 'Please enter EV energy consumption (kWh/100km).',
      invalid_ev_consumption: 'EV consumption must be a valid number.',
      ev_consumption_out_of_range: `EV consumption must be > 0 and <= ${MAX_CONSUMPTION_PER_100KM} kWh/100km.`,
      empty_home_price: 'Please enter home charging price when home share > 0%.',
      invalid_home_price: 'Home charging price must be a valid number.',
      home_price_out_of_range: `Home charging price must be between 0 and ${MAX_UNIT_PRICE_YUAN}.`,
      empty_public_price: 'Please enter public charging price when public share > 0%.',
      invalid_public_price: 'Public charging price must be a valid number.',
      public_price_out_of_range: `Public charging price must be between 0 and ${MAX_UNIT_PRICE_YUAN}.`,
      invalid_home_share: 'Home charging share must be a valid number.',
      home_share_out_of_range: 'Home charging share must be between 0% and 100%.',
      empty_annual_mileage: 'Please enter annual mileage (0 is allowed).',
      invalid_annual_mileage: 'Annual mileage must be a valid number.',
      annual_mileage_out_of_range: `Annual mileage must be between 0 and ${MAX_ANNUAL_MILEAGE_KM.toLocaleString('en-US')} km.`,
      invalid_purchase_price_diff: 'Purchase price difference must be a valid number.',
      negative_purchase_price_diff: 'Purchase price difference cannot be negative (use 0 for parity).',
      purchase_price_diff_out_of_range: `Purchase price difference cannot exceed ${MAX_PRICE_DIFF_YUAN.toLocaleString('en-US')}.`,
      invalid_maintenance_diff: 'Annual maintenance difference must be a valid number.',
      maintenance_diff_out_of_range: `Maintenance difference must stay within ±${MAX_ANNUAL_DIFF_YUAN.toLocaleString('en-US')}.`,
      invalid_insurance_diff: 'Annual insurance difference must be a valid number.',
      insurance_diff_out_of_range: `Insurance difference must stay within ±${MAX_ANNUAL_DIFF_YUAN.toLocaleString('en-US')}.`,
      invalid_holding_years: 'Holding horizon must be a whole number of years.',
      holding_years_out_of_range: `Holding horizon must be between ${MIN_HOLDING_YEARS} and ${MAX_HOLDING_YEARS} years.`,
    },
    conclusionTitle: 'Summary & Recommendation',
    conclusionEvWins: (years, diff) => `Over ${years} years: EV is cheaper, saving ¥${diff} in total.`,
    conclusionGasWins: (years, diff) => `Over ${years} years: Gas car is cheaper by ¥${diff} in total.`,
    conclusionTie: years => `Over ${years} years: Gas and EV total costs break even.`,
    conclusionBreakevenMileage: (km, years) =>
      `Amortizing the price gap over ${years} years, EV becomes more economical above ${km} km/year.`,
    conclusionNoEnergyAdvantage:
      'At the current fuel/electricity rates, EV energy cost per km is not lower than gas.',
    conclusionPaybackImmediate: 'With zero purchase price gap, the EV saves from day one.',
    conclusionPaybackYears: years => `At current annual savings, the price gap pays back in ~${years} years.`,
    conclusionPaybackNever: 'Annual operating savings are not positive, so the upfront price gap will not pay back.',
    kpiGasAnnual: 'Gas Annual Operating Cost',
    kpiEvAnnual: 'EV Annual Operating Cost',
    kpiAnnualSavings: 'Annual Net Savings (EV)',
    kpiPayback: 'Price Gap Payback',
    kpiEnergySub: (energy, perKm) => `Energy ¥${energy}/yr (¥${perKm}/km)`,
    kpiEnergySavedSub: energyDiff => `Energy diff: ¥${energyDiff}/yr`,
    kpiPaybackImmediateVal: '0 yrs (Immediate)',
    kpiPaybackNeverVal: 'Never',
    kpiPaybackYearsVal: y => `${y} yrs`,
    kpiPaybackSubWithin: holding => `Pays back within ${holding}-year horizon`,
    kpiPaybackSubBeyond: holding => `Exceeds ${holding}-year horizon`,
    kpiPaybackSubZeroGap: 'No upfront price gap to recover',
    kpiPaybackSubNever: 'Annual savings ≤ 0',
    holdingSectionTitle: years => `${years}-Year Cumulative Cost Breakdown`,
    gasBreakdownTitle: 'Gasoline Car Breakdown',
    evBreakdownTitle: 'Electric Vehicle Breakdown',
    rowAnnualEnergy: 'Annual Energy Cost',
    rowMaintAdj: 'Maintenance Diff Adjustment',
    rowInsAdj: 'Insurance Diff Adjustment',
    rowAnnualTotal: 'Annual Operating Cost',
    rowUpfrontDiff: 'Upfront Purchase Price Gap',
    rowHoldingTotal: years => `${years}-Year Cumulative Total`,
    chartTitle: 'Cumulative Cost Comparison Chart',
    chartSubtitle: 'Year 0 includes the upfront price gap; line intersection marks payback',
    chartLegendGas: 'Gas Car Cumulative',
    chartLegendEv: 'EV Cumulative (incl. Gap)',
    chartLegendPayback: y => `Payback (~${y} yrs)`,
    chartYAxisLabel: 'Cumulative Cost (10k ¥)',
    chartYearTick: y => `Yr ${y}`,
    tableTitle: 'Year-by-Year Cumulative Cost Table',
    tableShowAll: 'Show All Years',
    tableCollapse: 'Collapse',
    colYear: 'Year',
    colGasCum: 'Gas Cumulative',
    colEvCum: 'EV Cumulative',
    colNetSaved: 'EV Net Saved',
    disclaimerTitle: 'Notes & Assumptions',
    disclaimerBullets: [
      'Fuel and electricity prices reflect your current inputs; actual rates vary by region, TOU tariffs, and station fees.',
      'Battery degradation, resale/residual value, registration taxes, parking, and tolls are excluded. For reference only.',
    ],
    copySummary: {
      header: 'Gas vs. EV Cost Comparison',
      inputsLine: (km, holding, priceDiff) =>
        `Annual ${km} km | Horizon ${holding} yrs | Price Gap ¥${priceDiff}`,
      gasAnnual: 'Gas Annual Cost',
      evAnnual: 'EV Annual Cost',
      annualSaved: 'Annual Savings (EV)',
      payback: 'Payback Period',
      holdingTotal: years => `${years}-Year Total`,
      note: 'Note: Uses current input prices; excludes battery degradation & residual value.',
    },
  },
  'ja-JP': {
    presetsTitle: '典型的な利用シナリオ',
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    copyResult: '結果をコピー',
    gasCardTitle: 'ガソリン車パラメータ',
    gasConsumptionLabel: '燃費 (L/100km)',
    gasConsumptionUnit: 'L/100km',
    gasPriceLabel: 'ガソリン単価',
    gasPriceUnit: '元/L',
    evCardTitle: '電気自動車 (EV) パラメータ',
    evConsumptionLabel: '電費 (kWh/100km)',
    evConsumptionUnit: 'kWh/100km',
    homePriceLabel: '自宅充電単価',
    publicPriceLabel: '公共充電単価',
    elecPriceUnit: '元/kWh',
    homeShareLabel: '自宅充電割合 (%)',
    homeShareMixHint: (homePct, publicPct, blended) =>
      `自宅 ${homePct}% + 公共 ${publicPct}% → 平均単価 ${blended} 元/kWh`,
    homeSharePresets: [
      { value: '100', label: '100% 自宅' },
      { value: '80', label: '80% 自宅' },
      { value: '50', label: '50/50 混合' },
      { value: '0', label: '100% 公共' },
    ],
    usageCardTitle: '年間走行距離・車両価格差・保有年数',
    annualMileageLabel: '年間走行距離 (km)',
    mileageUnit: 'km/年',
    priceDiffLabel: '車両価格差 (EV − ガソリン, 元)',
    priceDiffHint: 'EV の初期購入上乗せ額（同額なら 0）',
    maintDiffLabel: '年間整備費差 (ガソリン − EV, 元/年)',
    maintDiffHint: '正の値はガソリン車の整備費が高い分（任意）',
    insDiffLabel: '年間保険料差 (EV − ガソリン, 元/年, 任意)',
    insDiffHint: 'EV の保険料上乗せ分（空欄は 0）',
    holdingYearsLabel: '保有期間 (年)',
    yearsUnit: '年',
    yuanUnit: '元',
    yuanPerYear: '元/年',
    yuanPerKm: '元/km',
    validationTitle: '入力内容を確認してください',
    errors: {
      empty_gas_consumption: 'ガソリン車の燃費を入力してください。',
      invalid_gas_consumption: '燃費は有効な数値で入力してください。',
      gas_consumption_out_of_range: `燃費は 0 超〜${MAX_CONSUMPTION_PER_100KM} L/100km で入力してください。`,
      empty_gas_price: 'ガソリン単価を入力してください。',
      invalid_gas_price: 'ガソリン単価は有効な数値で入力してください。',
      gas_price_out_of_range: `ガソリン単価は 0〜${MAX_UNIT_PRICE_YUAN} の範囲で入力してください。`,
      empty_ev_consumption: 'EV の電費を入力してください。',
      invalid_ev_consumption: '電費は有効な数値で入力してください。',
      ev_consumption_out_of_range: `電費は 0 超〜${MAX_CONSUMPTION_PER_100KM} kWh/100km で入力してください。`,
      empty_home_price: '自宅充電割合が 0% 超の場合、自宅充電単価を入力してください。',
      invalid_home_price: '自宅充電単価は有効な数値で入力してください。',
      home_price_out_of_range: `自宅充電単価は 0〜${MAX_UNIT_PRICE_YUAN} の範囲で入力してください。`,
      empty_public_price: '公共充電を利用する場合、公共充電単価を入力してください。',
      invalid_public_price: '公共充電単価は有効な数値で入力してください。',
      public_price_out_of_range: `公共充電単価は 0〜${MAX_UNIT_PRICE_YUAN} の範囲で入力してください。`,
      invalid_home_share: '自宅充電割合は有効な数値で入力してください。',
      home_share_out_of_range: '自宅充電割合は 0%〜100% で入力してください。',
      empty_annual_mileage: '年間走行距離を入力してください（0 も可）。',
      invalid_annual_mileage: '年間走行距離は有効な数値で入力してください。',
      annual_mileage_out_of_range: `年間走行距離は 0〜${MAX_ANNUAL_MILEAGE_KM.toLocaleString('en-US')} km で入力してください。`,
      invalid_purchase_price_diff: '車両価格差は有効な数値で入力してください。',
      negative_purchase_price_diff: '車両価格差は 0 以上で入力してください。',
      purchase_price_diff_out_of_range: `車両価格差は ${MAX_PRICE_DIFF_YUAN.toLocaleString('en-US')} 以下にしてください。`,
      invalid_maintenance_diff: '年間整備費差は有効な数値で入力してください。',
      maintenance_diff_out_of_range: `年間整備費差は ±${MAX_ANNUAL_DIFF_YUAN.toLocaleString('en-US')} 以内にしてください。`,
      invalid_insurance_diff: '年間保険料差は有効な数値で入力してください。',
      insurance_diff_out_of_range: `年間保険料差は ±${MAX_ANNUAL_DIFF_YUAN.toLocaleString('en-US')} 以内にしてください。`,
      invalid_holding_years: '保有年数は整数で入力してください。',
      holding_years_out_of_range: `保有年数は ${MIN_HOLDING_YEARS}〜${MAX_HOLDING_YEARS} 年で入力してください。`,
    },
    conclusionTitle: '総合比較とアドバイス',
    conclusionEvWins: (years, diff) => `${years} 年間の総コストでは EV が有利（累計約 ${diff} 元節約）。`,
    conclusionGasWins: (years, diff) => `${years} 年間の総コストではガソリン車が有利（差額約 ${diff} 元）。`,
    conclusionTie: years => `${years} 年間の総コストはほぼ同水準です。`,
    conclusionBreakevenMileage: (km, years) =>
      `${years} 年で価格差を償却する場合、年間走行距離 ${km} km 以上で EV が有利になります。`,
    conclusionNoEnergyAdvantage:
      '現在の燃料・電気単価では EV の 1km あたりエネルギー費がガソリン車以下になりません。',
    conclusionPaybackImmediate: '車両価格差が 0 のため、購入初日から EV が経済的です。',
    conclusionPaybackYears: years => `現在の年間節約額では約 ${years} 年で価格差を回収できます。`,
    conclusionPaybackNever: '年間維持費が削減されないため、価格差を回収できません。',
    kpiGasAnnual: 'ガソリン車 年間維持費',
    kpiEvAnnual: 'EV 年間維持費',
    kpiAnnualSavings: 'EV 年間純節約額',
    kpiPayback: '価格差回収年数',
    kpiEnergySub: (energy, perKm) => `年間エネルギー費 ${energy} 元 (${perKm} 元/km)`,
    kpiEnergySavedSub: energyDiff => `うちエネルギー費差: ${energyDiff} 元/年`,
    kpiPaybackImmediateVal: '0 年（即時）',
    kpiPaybackNeverVal: '回収不可',
    kpiPaybackYearsVal: y => `${y} 年`,
    kpiPaybackSubWithin: holding => `保有 ${holding} 年以内に回収可能`,
    kpiPaybackSubBeyond: holding => `保有 ${holding} 年を超過`,
    kpiPaybackSubZeroGap: '車両価格差 0 のため回収不要',
    kpiPaybackSubNever: '年間節約額 ≤ 0',
    holdingSectionTitle: years => `${years} 年間 総コスト内訳比較`,
    gasBreakdownTitle: 'ガソリン車 内訳',
    evBreakdownTitle: '電気自動車 (EV) 内訳',
    rowAnnualEnergy: '年間エネルギー費',
    rowMaintAdj: '整備費差額の加算',
    rowInsAdj: '保険料差額の加算',
    rowAnnualTotal: '年間維持費合計',
    rowUpfrontDiff: '車両購入価格差',
    rowHoldingTotal: years => `${years} 年累計総コスト`,
    chartTitle: '年次累計コスト推移グラフ',
    chartSubtitle: '0年目に車両価格差を含み、交点が損益分岐（回収）年数です',
    chartLegendGas: 'ガソリン車 累計',
    chartLegendEv: 'EV 累計（価格差込）',
    chartLegendPayback: y => `回収点 (約 ${y} 年)`,
    chartYAxisLabel: '累計コスト (万元)',
    chartYearTick: y => `${y}年`,
    tableTitle: '年次累計コスト明細表',
    tableShowAll: 'すべて表示',
    tableCollapse: '折りたたむ',
    colYear: '経過年',
    colGasCum: 'ガソリン累計',
    colEvCum: 'EV 累計',
    colNetSaved: 'EV 純節約額',
    disclaimerTitle: '注意事項',
    disclaimerBullets: [
      'ガソリン単価・電気単価は現在の入力値に基づく試算であり、実際の料金は地域・時間帯・充電サービス料により異なります。',
      'バッテリー劣化・交換費用、下取り残存価額、税金・駐車場・高速料金は含まれておらず、参考目安としてご利用ください。',
    ],
    copySummary: {
      header: 'ガソリン車 vs EV コスト比較',
      inputsLine: (km, holding, priceDiff) =>
        `年間 ${km} km | 保有 ${holding} 年 | 価格差 ${priceDiff} 元`,
      gasAnnual: 'ガソリン車 年間コスト',
      evAnnual: 'EV 年間コスト',
      annualSaved: '年間節約額',
      payback: '回収年数',
      holdingTotal: years => `${years} 年総コスト比較`,
      note: '注：入力単価に基づく参考値であり、バッテリー劣化や残価は含みません。',
    },
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatWan(valueYuan: number): string {
  return (valueYuan / 10_000).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function GasVsEvCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [gasConsumption, setGasConsumption] = useState(DEFAULT_PRESET.gasConsumption)
  const [gasPrice, setGasPrice] = useState(DEFAULT_PRESET.gasPrice)
  const [evConsumption, setEvConsumption] = useState(DEFAULT_PRESET.evConsumption)
  const [homePrice, setHomePrice] = useState(DEFAULT_PRESET.homePrice)
  const [publicPrice, setPublicPrice] = useState(DEFAULT_PRESET.publicPrice)
  const [homeShare, setHomeShare] = useState(DEFAULT_PRESET.homeShare)
  const [annualMileage, setAnnualMileage] = useState(DEFAULT_PRESET.annualMileage)
  const [priceDiff, setPriceDiff] = useState(DEFAULT_PRESET.priceDiff)
  const [maintDiff, setMaintDiff] = useState(DEFAULT_PRESET.maintDiff)
  const [insDiff, setInsDiff] = useState(DEFAULT_PRESET.insDiff)
  const [holdingYears, setHoldingYears] = useState(DEFAULT_PRESET.holdingYears)
  const [showAllRows, setShowAllRows] = useState(false)

  const applyPreset = (p: ScenarioPreset) => {
    setGasConsumption(p.gasConsumption)
    setGasPrice(p.gasPrice)
    setEvConsumption(p.evConsumption)
    setHomePrice(p.homePrice)
    setPublicPrice(p.publicPrice)
    setHomeShare(p.homeShare)
    setAnnualMileage(p.annualMileage)
    setPriceDiff(p.priceDiff)
    setMaintDiff(p.maintDiff)
    setInsDiff(p.insDiff)
    setHoldingYears(p.holdingYears)
  }

  const clearAll = () => {
    setGasConsumption('')
    setGasPrice('')
    setEvConsumption('')
    setHomePrice('')
    setPublicPrice('')
    setHomeShare('100')
    setAnnualMileage('')
    setPriceDiff('0')
    setMaintDiff('')
    setInsDiff('')
    setHoldingYears('8')
  }

  const outcome = useMemo(
    () =>
      calculateGasVsEvCost({
        gasConsumptionLPer100Km: gasConsumption,
        gasPricePerLiter: gasPrice,
        evConsumptionKwhPer100Km: evConsumption,
        homeElectricityPrice: homePrice,
        publicElectricityPrice: publicPrice,
        homeChargeSharePercent: homeShare,
        annualMileageKm: annualMileage,
        purchasePriceDiffYuan: priceDiff,
        annualMaintenanceDiffYuan: maintDiff,
        annualInsuranceDiffYuan: insDiff,
        holdingYears,
      }),
    [
      gasConsumption,
      gasPrice,
      evConsumption,
      homePrice,
      publicPrice,
      homeShare,
      annualMileage,
      priceDiff,
      maintDiff,
      insDiff,
      holdingYears,
    ]
  )

  const blendedPreview = useMemo(() => {
    const share = homeShare.trim() === '' ? 100 : Number(homeShare)
    const h = Number(homePrice)
    const p = Number(publicPrice)
    if (!Number.isFinite(share) || share < 0 || share > 100) return null
    const safeH = Number.isFinite(h) && h >= 0 ? h : 0
    const safeP = Number.isFinite(p) && p >= 0 ? p : 0
    const blended = safeH * (share / 100) + safeP * (1 - share / 100)
    return {
      homePct: Math.round(share),
      publicPct: Math.round(100 - share),
      blended: blended.toFixed(2),
    }
  }, [homeShare, homePrice, publicPrice])

  const displayedRows = useMemo(() => {
    if (!('data' in outcome)) return []
    const rows = outcome.data.yearlySeries
    if (showAllRows || rows.length <= 12) return rows
    return [...rows.slice(0, 8), rows[rows.length - 1]]
  }, [outcome, showAllRows])

  const copyText = useMemo(() => {
    if (!('data' in outcome)) return ''
    const d = outcome.data
    const paybackStr =
      d.paybackStatus === 'immediate'
        ? ui.kpiPaybackImmediateVal
        : d.paybackYears !== null
        ? ui.kpiPaybackYearsVal(d.paybackYears.toFixed(2))
        : ui.kpiPaybackNeverVal
    return [
      ui.copySummary.header,
      ui.copySummary.inputsLine(
        d.annualMileageKm.toLocaleString('en-US'),
        d.holdingYears,
        formatMoney(d.purchasePriceDiffYuan)
      ),
      `${ui.copySummary.gasAnnual}: ¥${formatMoney(d.gasAnnualOperatingYuan)}`,
      `${ui.copySummary.evAnnual}: ¥${formatMoney(d.evAnnualOperatingYuan)}`,
      `${ui.copySummary.annualSaved}: ¥${formatMoney(d.annualTotalSavingsYuan)}`,
      `${ui.copySummary.payback}: ${paybackStr}`,
      `${ui.copySummary.holdingTotal(d.holdingYears)}: Gas ¥${formatMoney(
        d.gasHoldingTotalYuan
      )} vs EV ¥${formatMoney(d.evHoldingTotalYuan)}`,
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
            {SCENARIO_PRESETS.map(p => (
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

        {/* Inputs Grid: Gas vs EV */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Gas Car */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Fuel className="w-4 h-4 text-orange-500" />
              <h2>{ui.gasCardTitle}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.gasConsumptionLabel} ({ui.gasConsumptionUnit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={gasConsumption}
                  onChange={e => setGasConsumption(e.target.value)}
                  placeholder="8.0"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.gasPriceLabel} ({ui.gasPriceUnit})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={gasPrice}
                  onChange={e => setGasPrice(e.target.value)}
                  placeholder="8.00"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {GAS_PRICE_CHIPS.map(c => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setGasPrice(c.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                    gasPrice === c.value
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* EV */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Zap className="w-4 h-4 text-emerald-500" />
              <h2>{ui.evCardTitle}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.evConsumptionLabel}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={evConsumption}
                  onChange={e => setEvConsumption(e.target.value)}
                  placeholder="15.0"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <span className="mt-1 block text-[11px] text-gray-400">{ui.evConsumptionUnit}</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.homePriceLabel}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={homePrice}
                  onChange={e => setHomePrice(e.target.value)}
                  placeholder="0.60"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <span className="mt-1 block text-[11px] text-gray-400">{ui.elecPriceUnit}</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.publicPriceLabel}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={publicPrice}
                  onChange={e => setPublicPrice(e.target.value)}
                  placeholder="1.50"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <span className="mt-1 block text-[11px] text-gray-400">{ui.elecPriceUnit}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.homeShareLabel}
                </label>
                {blendedPreview && (
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    {ui.homeShareMixHint(
                      blendedPreview.homePct,
                      blendedPreview.publicPct,
                      blendedPreview.blended
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={
                    Number.isFinite(Number(homeShare))
                      ? Math.min(100, Math.max(0, Number(homeShare)))
                      : 100
                  }
                  onChange={e => setHomeShare(e.target.value)}
                  className="flex-1 accent-emerald-500"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={homeShare}
                  onChange={e => setHomeShare(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-xs text-right"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ui.homeSharePresets.map(item => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setHomeShare(item.value)}
                    className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                      homeShare === item.value
                        ? 'bg-emerald-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Usage & Difference Inputs */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
            <Car className="w-4 h-4 text-blue-500" />
            <h2>{ui.usageCardTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.annualMileageLabel}
              </label>
              <input
                type="number"
                step="500"
                min="0"
                value={annualMileage}
                onChange={e => setAnnualMileage(e.target.value)}
                placeholder="15000"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {MILEAGE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAnnualMileage(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      annualMileage === v
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v === '0' ? '0' : `${Number(v) / 1000}k`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.priceDiffLabel}
              </label>
              <input
                type="number"
                step="1000"
                min="0"
                value={priceDiff}
                onChange={e => setPriceDiff(e.target.value)}
                placeholder="20000"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {PRICE_DIFF_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setPriceDiff(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      priceDiff === v
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v === '0' ? '0' : `${Number(v) / 10000}w`}
                  </button>
                ))}
              </div>
              <span className="mt-1 block text-[11px] text-gray-400">{ui.priceDiffHint}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.holdingYearsLabel}
              </label>
              <input
                type="number"
                step="1"
                min={MIN_HOLDING_YEARS}
                max={MAX_HOLDING_YEARS}
                value={holdingYears}
                onChange={e => setHoldingYears(e.target.value)}
                placeholder="8"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {HOLDING_YEARS_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setHoldingYears(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      holdingYears === v
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}
                    {ui.yearsUnit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.maintDiffLabel}
              </label>
              <input
                type="number"
                step="100"
                value={maintDiff}
                onChange={e => setMaintDiff(e.target.value)}
                placeholder="1000"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <span className="mt-1 block text-[11px] text-gray-400">{ui.maintDiffHint}</span>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.insDiffLabel}
              </label>
              <input
                type="number"
                step="100"
                value={insDiff}
                onChange={e => setInsDiff(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <span className="mt-1 block text-[11px] text-gray-400">{ui.insDiffHint}</span>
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
            <div
              className={`rounded-xl border p-4 flex items-start gap-3 ${
                outcome.data.holdingWinner === 'ev'
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100'
                  : outcome.data.holdingWinner === 'gas'
                  ? 'border-orange-200 dark:border-orange-900/60 bg-orange-50/60 dark:bg-orange-950/20 text-orange-900 dark:text-orange-100'
                  : 'border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 text-blue-900 dark:text-blue-100'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
              <div className="space-y-1 text-sm">
                <div className="font-semibold">{ui.conclusionTitle}</div>
                <p>
                  {outcome.data.holdingWinner === 'ev'
                    ? ui.conclusionEvWins(
                        outcome.data.holdingYears,
                        formatMoney(outcome.data.holdingNetSavingsYuan)
                      )
                    : outcome.data.holdingWinner === 'gas'
                    ? ui.conclusionGasWins(
                        outcome.data.holdingYears,
                        formatMoney(Math.abs(outcome.data.holdingNetSavingsYuan))
                      )
                    : ui.conclusionTie(outcome.data.holdingYears)}
                </p>
                <p className="text-xs sm:text-sm opacity-90">
                  {outcome.data.paybackStatus === 'immediate'
                    ? ui.conclusionPaybackImmediate
                    : outcome.data.paybackYears !== null
                    ? ui.conclusionPaybackYears(outcome.data.paybackYears.toFixed(2))
                    : ui.conclusionPaybackNever}{' '}
                  {outcome.data.holdingBreakevenMileageKm !== null
                    ? ui.conclusionBreakevenMileage(
                        outcome.data.holdingBreakevenMileageKm.toLocaleString('en-US'),
                        outcome.data.holdingYears
                      )
                    : ui.conclusionNoEnergyAdvantage}
                </p>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiGasAnnual}</div>
                <div className="mt-1 text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  {formatMoney(outcome.data.gasAnnualOperatingYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanPerYear}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiEnergySub(
                    formatMoney(outcome.data.gasAnnualEnergyYuan),
                    outcome.data.gasCostPerKmYuan.toFixed(3)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiEvAnnual}</div>
                <div className="mt-1 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(outcome.data.evAnnualOperatingYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanPerYear}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiEnergySub(
                    formatMoney(outcome.data.evAnnualEnergyYuan),
                    outcome.data.evCostPerKmYuan.toFixed(3)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualSavings}
                </div>
                <div
                  className={`mt-1 text-xl font-bold font-mono ${
                    outcome.data.annualTotalSavingsYuan >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-orange-600 dark:text-orange-400'
                  }`}
                >
                  {outcome.data.annualTotalSavingsYuan >= 0 ? '+' : ''}
                  {formatMoney(outcome.data.annualTotalSavingsYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanPerYear}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiEnergySavedSub(
                    `${outcome.data.annualEnergySavingsYuan >= 0 ? '+' : ''}${formatMoney(
                      outcome.data.annualEnergySavingsYuan
                    )}`
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiPayback}</div>
                <div className="mt-1 text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
                  {outcome.data.paybackStatus === 'immediate'
                    ? ui.kpiPaybackImmediateVal
                    : outcome.data.paybackYears !== null
                    ? ui.kpiPaybackYearsVal(outcome.data.paybackYears.toFixed(2))
                    : ui.kpiPaybackNeverVal}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {outcome.data.paybackStatus === 'immediate'
                    ? ui.kpiPaybackSubZeroGap
                    : outcome.data.paybackStatus === 'within_holding'
                    ? ui.kpiPaybackSubWithin(outcome.data.holdingYears)
                    : outcome.data.paybackStatus === 'beyond_holding'
                    ? ui.kpiPaybackSubBeyond(outcome.data.holdingYears)
                    : ui.kpiPaybackSubNever}
                </div>
              </div>
            </div>

            {/* Side-by-Side Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Scale className="w-4 h-4 text-blue-500" />
                <h3>{ui.holdingSectionTitle(outcome.data.holdingYears)}</h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Gas Breakdown */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    <Fuel className="w-4 h-4 text-orange-500" />
                    <h4>{ui.gasBreakdownTitle}</h4>
                  </div>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowAnnualEnergy}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(outcome.data.gasAnnualEnergyYuan)} {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowMaintAdj}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(Math.max(0, outcome.data.annualMaintenanceDiffYuan))}{' '}
                        {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowInsAdj}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(Math.max(0, -outcome.data.annualInsuranceDiffYuan))}{' '}
                        {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
                      <dt className="text-gray-700 dark:text-gray-300 font-medium">
                        {ui.rowAnnualTotal}
                      </dt>
                      <dd className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                        {formatMoney(outcome.data.gasAnnualOperatingYuan)} {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowUpfrontDiff}</dt>
                      <dd className="font-mono font-medium">0.00 {ui.yuanUnit}</dd>
                    </div>
                    <div className="pt-2.5 border-t border-gray-200 dark:border-gray-800 flex justify-between gap-4 font-semibold">
                      <dt>{ui.rowHoldingTotal(outcome.data.holdingYears)}</dt>
                      <dd className="font-mono text-orange-600 dark:text-orange-400">
                        {formatMoney(outcome.data.gasHoldingTotalYuan)} {ui.yuanUnit}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* EV Breakdown */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100 mb-4">
                    <Zap className="w-4 h-4 text-emerald-500" />
                    <h4>{ui.evBreakdownTitle}</h4>
                  </div>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowAnnualEnergy}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(outcome.data.evAnnualEnergyYuan)} {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowMaintAdj}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(Math.max(0, -outcome.data.annualMaintenanceDiffYuan))}{' '}
                        {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowInsAdj}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(Math.max(0, outcome.data.annualInsuranceDiffYuan))}{' '}
                        {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
                      <dt className="text-gray-700 dark:text-gray-300 font-medium">
                        {ui.rowAnnualTotal}
                      </dt>
                      <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatMoney(outcome.data.evAnnualOperatingYuan)} {ui.yuanPerYear}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-600 dark:text-gray-400">{ui.rowUpfrontDiff}</dt>
                      <dd className="font-mono font-medium">
                        {formatMoney(outcome.data.purchasePriceDiffYuan)} {ui.yuanUnit}
                      </dd>
                    </div>
                    <div className="pt-2.5 border-t border-gray-200 dark:border-gray-800 flex justify-between gap-4 font-semibold">
                      <dt>{ui.rowHoldingTotal(outcome.data.holdingYears)}</dt>
                      <dd className="font-mono text-emerald-600 dark:text-emerald-400">
                        {formatMoney(outcome.data.evHoldingTotalYuan)} {ui.yuanUnit}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>

            {/* Line Chart */}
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
                    <span className="text-gray-600 dark:text-gray-300">{ui.chartLegendGas}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block rounded" />
                    <span className="text-gray-600 dark:text-gray-300">{ui.chartLegendEv}</span>
                  </span>
                  {outcome.data.paybackYears !== null &&
                    outcome.data.paybackYears > 0 &&
                    outcome.data.paybackYears <= outcome.data.holdingYears && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 h-0.5 border-t-2 border-dashed border-blue-500 inline-block" />
                        <span className="text-blue-600 dark:text-blue-400">
                          {ui.chartLegendPayback(outcome.data.paybackYears.toFixed(2))}
                        </span>
                      </span>
                    )}
                </div>
              </div>

              <GasVsEvSvgChart
                series={outcome.data.yearlySeries}
                paybackYears={outcome.data.paybackYears}
                holdingYears={outcome.data.holdingYears}
                yAxisLabel={ui.chartYAxisLabel}
                yearTick={ui.chartYearTick}
              />
            </div>

            {/* Year-by-Year Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h3>
                {outcome.data.yearlySeries.length > 12 && (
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
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colGasCum}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colEvCum}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colNetSaved}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    {displayedRows.map(row => (
                      <tr key={row.year} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                        <td className="px-4 py-2 font-sans text-gray-700 dark:text-gray-300">
                          {ui.chartYearTick(row.year)}
                        </td>
                        <td className="px-4 py-2 text-right text-orange-600 dark:text-orange-400">
                          {formatMoney(row.gasCumulativeYuan)}
                        </td>
                        <td className="px-4 py-2 text-right text-emerald-600 dark:text-emerald-400">
                          {formatMoney(row.evCumulativeYuan)}
                        </td>
                        <td
                          className={`px-4 py-2 text-right ${
                            row.cumulativeNetSavingsYuan >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-orange-600 dark:text-orange-400'
                          }`}
                        >
                          {row.cumulativeNetSavingsYuan >= 0 ? '+' : ''}
                          {formatMoney(row.cumulativeNetSavingsYuan)}
                        </td>
                      </tr>
                    ))}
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

function GasVsEvSvgChart({
  series,
  paybackYears,
  holdingYears,
  yAxisLabel,
  yearTick,
}: {
  series: YearlyComparisonPoint[]
  paybackYears: number | null
  holdingYears: number
  yAxisLabel: string
  yearTick: (y: number) => string
}) {
  const width = 680
  const height = 260
  const padLeft = 64
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const allValuesWan = series.flatMap(s => [
    s.gasCumulativeYuan / 10_000,
    s.evCumulativeYuan / 10_000,
  ])
  const rawMax = Math.max(...allValuesWan, 1)
  const yMax = Math.ceil((rawMax * 1.08) * 2) / 2
  const span = Math.max(0.5, yMax)

  const count = series.length
  const toY = (valWan: number) => padTop + ((yMax - valWan) / span) * innerH
  const toX = (year: number) =>
    holdingYears <= 0 ? padLeft : padLeft + (year / holdingYears) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round(ratio * span * 100) / 100)

  const gasPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(s.gasCumulativeYuan / 10_000).toFixed(1)}`)
    .join(' ')
  const evPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(s.evCumulativeYuan / 10_000).toFixed(1)}`)
    .join(' ')

  const xTickIndices = useMemo(() => {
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
  }, [count, series])

  const showPaybackLine =
    paybackYears !== null && paybackYears > 0 && paybackYears <= holdingYears

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {/* Grid lines & Y labels */}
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

        {/* Payback vertical guide */}
        {showPaybackLine && paybackYears !== null && (
          <line
            x1={toX(paybackYears)}
            y1={padTop}
            x2={toX(paybackYears)}
            y2={padTop + innerH}
            stroke="#3b82f6"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {/* X axis ticks */}
        {xTickIndices.map(idx => (
          <text
            key={idx}
            x={toX(series[idx].year)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearTick(series[idx].year)}
          </text>
        ))}

        {/* Lines */}
        <polyline
          fill="none"
          stroke="#f97316"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={gasPoints}
        />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={evPoints}
        />

        {/* Points */}
        {series.map(s => (
          <g key={s.year}>
            <circle
              cx={toX(s.year)}
              cy={toY(s.gasCumulativeYuan / 10_000)}
              r={count > 20 ? 2.2 : 3.2}
              fill="#f97316"
            />
            <circle
              cx={toX(s.year)}
              cy={toY(s.evCumulativeYuan / 10_000)}
              r={count > 20 ? 2.2 : 3.2}
              fill="#10b981"
            />
          </g>
        ))}
      </svg>
    </div>
  )
}
