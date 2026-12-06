import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  EV_PURCHASE_PRESETS,
  HOLDING_YEARS,
  calculateEvPurchaseCostComparison,
  type BreakevenStatus,
  type EvPurchaseCostRawInput,
  type EvPurchaseErrorCode,
  type PowertrainType,
  type SensitivityTier,
  type YearlyCostPoint,
} from '../../lib/evPurchaseCostComparison'
import {
  AlertCircle,
  BatteryCharging,
  Car,
  CheckCircle2,
  Fuel,
  Gauge,
  Info,
  LineChart,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'

const DEFAULT_RAW = EV_PURCHASE_PRESETS[0].raw

const MILEAGE_CHIPS = ['5000', '10000', '15000', '20000', '30000']
const FUEL_PRICE_CHIPS = ['7.20', '7.80', '8.30', '8.90']

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatWan(value: number): string {
  return (value / 10_000).toFixed(2)
}

function formatKm(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, string>
  resetBtn: string
  clearBtn: string
  copyReport: string

  powertrainNames: Record<PowertrainType, string>
  powertrainShort: Record<PowertrainType, string>

  usageCardTitle: string
  annualMileageLabel: string
  kmPerYearUnit: string
  fuelPriceLabel: string
  yuanPerLiterUnit: string
  homeElecPriceLabel: string
  publicElecPriceLabel: string
  yuanPerKwhUnit: string
  homeChargeShareLabel: string
  homeSharePreview: (homePct: number, pubPct: number, blended: string) => string

  vehicleCardsTitle: string
  purchasePriceLabel: string
  taxAndRegLabel: string
  nationalSubsidyLabel: string
  localSubsidyLabel: string
  iceNoSubsidyHint: string
  annualInsuranceLabel: string
  annualMaintenanceLabel: string
  bevElecConsLabel: string
  phevElecConsLabel: string
  phevFuelConsLabel: string
  phevElecShareLabel: string
  iceFuelConsLabel: string
  residualRateLabel: string
  residualRateHint: string
  yuanUnit: string
  kwhPer100KmUnit: string
  lPer100KmUnit: string

  validationTitle: string
  errors: Record<EvPurchaseErrorCode, string>

  conclusionTitle: string
  conclusionWinner: (winnerName: string, runnerUpName: string, savings: string, worstName: string, savingsWorst: string) => string
  conclusionBreakeven: (
    status: BreakevenStatus,
    annualKm: number | null,
    totalKm: number | null,
    currentDiff: number
  ) => string
  adviceTitle: string
  adviceBullets: string[]

  kpi5YrNet: (name: string) => string
  kpiPerKmSub: (perKm: string | null, energyPerKm: string) => string
  kpiRankBadge: (rank: number) => string
  kpiBreakevenTitle: string
  kpiBreakevenImmediate: string
  kpiBreakevenNever: string
  kpiBreakevenKmYear: (km: string) => string
  kpiBreakevenSub: (totalKm: string | null, status: BreakevenStatus) => string

  breakdownTitle: string
  colItem: string
  rowPurchasePrice: string
  rowTaxAndReg: string
  rowSubsidy: string
  rowNetUpfront: string
  row5YrEnergy: string
  row5YrInsurance: string
  row5YrMaintenance: string
  row5YrCashOutflow: string
  row5YrResidual: string
  row5YrNetTco: string
  rowEnergyPerKm: string
  rowTcoPerKm: string
  perKmBarTitle: string

  chartTitle: string
  chartSubtitleCash: string
  chartSubtitleNet: string
  chartModeCash: string
  chartModeNet: string
  chartYAxisLabel: string
  chartYearTick: (year: number) => string
  yearlyTableTitle: string
  colYear: string
  rowFinalNetTco: string

  sensitivityTitle: string
  sensitivitySubtitle: string
  tierLabels: Record<SensitivityTier, string>
  colTier: string
  colTotal5YrKm: string
  colRanking: string
  colWinner: string
  colBevVsIce: string
  bevSaves: (val: string) => string
  iceSaves: (val: string) => string

  disclaimerTitle: string
  disclaimerBullets: string[]
  naText: string
  copyLines: {
    header: string
    mileage: string
    winner: string
    tco5Yr: string
    perKm: string
    breakeven: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见车型对比预设',
    presetLabels: {
      'family-150k': '15万级家用主流 (低/中/高里程分化)',
      'commute-100k': '10万级代步 (高补贴纯电)',
      'suv-250k': '25万级中大型 SUV',
      'public-charge-only': '无家充桩全公共快充',
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制对比摘要',

    powertrainNames: {
      bev: '纯电车 (BEV)',
      phev: '插电混动 (PHEV)',
      ice: '燃油车 (ICE)',
    },
    powertrainShort: {
      bev: '纯电',
      phev: '插混',
      ice: '燃油',
    },

    usageCardTitle: '行驶里程与公共能源单价',
    annualMileageLabel: '年均行驶里程 (km)',
    kmPerYearUnit: 'km / 年',
    fuelPriceLabel: '汽油单价 (元/L)',
    yuanPerLiterUnit: '元 / 升',
    homeElecPriceLabel: '家用充电电价 (元/kWh)',
    publicElecPriceLabel: '公共快充电价 (元/kWh)',
    yuanPerKwhUnit: '元 / 度',
    homeChargeShareLabel: '家充占比 (%)',
    homeSharePreview: (homePct, pubPct, blended) =>
      `家充 ${homePct}% + 快充 ${pubPct}% → 综合电价 ${blended} 元/度`,

    vehicleCardsTitle: '三类动力车型购车与持有参数',
    purchasePriceLabel: '裸车价 (元)',
    taxAndRegLabel: '购置税与上牌费 (元)',
    nationalSubsidyLabel: '国家补贴 (元)',
    localSubsidyLabel: '地方补贴 (元)',
    iceNoSubsidyHint: '燃油车不享受新能源购车补贴（固定为 0 元）',
    annualInsuranceLabel: '年均保险费 (元/年)',
    annualMaintenanceLabel: '年均保养费 (元/年)',
    bevElecConsLabel: '百公里电耗 (kWh/100km)',
    phevElecConsLabel: '纯电工况电耗 (kWh/100km)',
    phevFuelConsLabel: '混动亏电油耗 (L/100km)',
    phevElecShareLabel: '插混纯电行驶占比 (%)',
    iceFuelConsLabel: '百公里油耗 (L/100km)',
    residualRateLabel: '5 年后残值率 (%)',
    residualRateHint: '按裸车价 × 残值率估算第 5 年残值',
    yuanUnit: '元',
    kwhPer100KmUnit: '度/100km',
    lPer100KmUnit: 'L/100km',

    validationTitle: '请检查输入参数',
    errors: {
      empty_annual_mileage: '请输入年均行驶里程。',
      invalid_annual_mileage: '年均行驶里程必须是有效数字。',
      annual_mileage_out_of_range: '年均行驶里程需在 0 至 500,000 km 之间。',
      empty_home_elec_price: '请输入家用充电电价。',
      invalid_home_elec_price: '家用充电电价必须是有效数字。',
      home_elec_price_out_of_range: '家用充电电价需在 0 至 100 元/度之间。',
      empty_public_elec_price: '请输入公共快充电价。',
      invalid_public_elec_price: '公共快充电价必须是有效数字。',
      public_elec_price_out_of_range: '公共快充电价需在 0 至 100 元/度之间。',
      invalid_home_charge_share: '家充占比必须是有效数字。',
      home_charge_share_out_of_range: '家充占比需在 0% 至 100% 之间。',
      empty_fuel_price: '请输入汽油单价。',
      invalid_fuel_price: '汽油单价必须是有效数字。',
      fuel_price_out_of_range: '汽油单价需在 0 至 100 元/L 之间。',

      empty_bev_price: '请输入纯电车裸车价。',
      invalid_bev_price: '纯电车裸车价必须是有效数字。',
      bev_price_out_of_range: '纯电车裸车价需大于 0 且不超过 2,000 万。',
      invalid_bev_tax_reg: '纯电购置税与上牌费必须是有效数字。',
      bev_tax_reg_out_of_range: '纯电购置税与上牌费不能为负且不超过 500 万。',
      invalid_bev_national_subsidy: '纯电国家补贴必须是有效数字。',
      bev_national_subsidy_out_of_range: '纯电国家补贴需在 0 至 200 万之间。',
      invalid_bev_local_subsidy: '纯电地方补贴必须是有效数字。',
      bev_local_subsidy_out_of_range: '纯电地方补贴需在 0 至 200 万之间。',
      invalid_bev_insurance: '纯电年均保险费必须是有效数字。',
      bev_insurance_out_of_range: '纯电年均保险费需在 0 至 100 万之间。',
      invalid_bev_maintenance: '纯电年均保养费必须是有效数字。',
      bev_maintenance_out_of_range: '纯电年均保养费需在 0 至 100 万之间。',
      empty_bev_elec_consumption: '请输入纯电百公里电耗。',
      invalid_bev_elec_consumption: '纯电百公里电耗必须是有效数字。',
      bev_elec_consumption_out_of_range: '纯电百公里电耗需大于 0 且不超过 100。',
      invalid_bev_residual_rate: '纯电 5 年残值率必须是有效数字。',
      bev_residual_rate_out_of_range: '纯电 5 年残值率需在 0% 至 100% 之间。',

      empty_phev_price: '请输入插混车裸车价。',
      invalid_phev_price: '插混车裸车价必须是有效数字。',
      phev_price_out_of_range: '插混车裸车价需大于 0 且不超过 2,000 万。',
      invalid_phev_tax_reg: '插混购置税与上牌费必须是有效数字。',
      phev_tax_reg_out_of_range: '插混购置税与上牌费不能为负且不超过 500 万。',
      invalid_phev_national_subsidy: '插混国家补贴必须是有效数字。',
      phev_national_subsidy_out_of_range: '插混国家补贴需在 0 至 200 万之间。',
      invalid_phev_local_subsidy: '插混地方补贴必须是有效数字。',
      phev_local_subsidy_out_of_range: '插混地方补贴需在 0 至 200 万之间。',
      invalid_phev_insurance: '插混年均保险费必须是有效数字。',
      phev_insurance_out_of_range: '插混年均保险费需在 0 至 100 万之间。',
      invalid_phev_maintenance: '插混年均保养费必须是有效数字。',
      phev_maintenance_out_of_range: '插混年均保养费需在 0 至 100 万之间。',
      empty_phev_elec_consumption: '请输入插混纯电工况电耗。',
      invalid_phev_elec_consumption: '插混纯电工况电耗必须是有效数字。',
      phev_elec_consumption_out_of_range: '插混纯电工况电耗需在 0 至 100 之间。',
      empty_phev_fuel_consumption: '请输入插混亏电百公里油耗。',
      invalid_phev_fuel_consumption: '插混亏电百公里油耗必须是有效数字。',
      phev_fuel_consumption_out_of_range: '插混亏电百公里油耗需在 0 至 100 之间。',
      invalid_phev_elec_share: '插混纯电行驶占比必须是有效数字。',
      phev_elec_share_out_of_range: '插混纯电行驶占比需在 0% 至 100% 之间。',
      invalid_phev_residual_rate: '插混 5 年残值率必须是有效数字。',
      phev_residual_rate_out_of_range: '插混 5 年残值率需在 0% 至 100% 之间。',

      empty_ice_price: '请输入燃油车裸车价。',
      invalid_ice_price: '燃油车裸车价必须是有效数字。',
      ice_price_out_of_range: '燃油车裸车价需大于 0 且不超过 2,000 万。',
      invalid_ice_tax_reg: '燃油购置税与上牌费必须是有效数字。',
      ice_tax_reg_out_of_range: '燃油购置税与上牌费不能为负且不超过 500 万。',
      invalid_ice_insurance: '燃油年均保险费必须是有效数字。',
      ice_insurance_out_of_range: '燃油年均保险费需在 0 至 100 万之间。',
      invalid_ice_maintenance: '燃油年均保养费必须是有效数字。',
      ice_maintenance_out_of_range: '燃油年均保养费需在 0 至 100 万之间。',
      empty_ice_fuel_consumption: '请输入燃油百公里油耗。',
      invalid_ice_fuel_consumption: '燃油百公里油耗必须是有效数字。',
      ice_fuel_consumption_out_of_range: '燃油百公里油耗需大于 0 且不超过 100。',
      invalid_ice_residual_rate: '燃油 5 年残值率必须是有效数字。',
      ice_residual_rate_out_of_range: '燃油 5 年残值率需在 0% 至 100% 之间。',
    },

    conclusionTitle: '5 年持有总成本结论与选购建议',
    conclusionWinner: (winnerName, runnerUpName, savings, worstName, savingsWorst) =>
      `当前参数下，5 年净持有成本最低为【${winnerName}】，比第二名（${runnerUpName}）省 ${savings} 元，比第三名（${worstName}）省 ${savingsWorst} 元。`,
    conclusionBreakeven: (status, annualKm, totalKm, currentDiff) => {
      if (status === 'bev_always_cheaper') {
        return `纯电 vs 燃油回本临界点：纯电 5 年固定净成本已低于或等于燃油且能源更省，任意里程下纯电均更划算（当前 5 年净省 ${formatMoney(currentDiff)} 元）。`
      }
      if (status === 'crossover_bev_wins_high' && annualKm !== null && totalKm !== null) {
        const diffText =
          currentDiff >= 0
            ? `当前已超过临界点，纯电 5 年反超省 ${formatMoney(currentDiff)} 元`
            : `当前低于临界点，燃油 5 年更省 ${formatMoney(Math.abs(currentDiff))} 元`
        return `纯电相对燃油回本临界点：年均 ${formatKm(annualKm)} km（5 年累计 ${formatKm(totalKm)} km），超过该里程纯电总成本反超燃油；${diffText}。`
      }
      if (status === 'crossover_ice_wins_high' && annualKm !== null && totalKm !== null) {
        return `纯电与燃油临界点：年均 ${formatKm(annualKm)} km（5 年 ${formatKm(totalKm)} km），低于该里程纯电占优，超过后燃油能源优势反超。`
      }
      if (status === 'equal') {
        return '当前参数下纯电与燃油 5 年固定成本与每公里能源成本完全相等。'
      }
      return `当前参数下纯电能源单价优势不足以抵消固定净成本差，5 年内燃油始终比纯电更省（当前燃油省 ${formatMoney(Math.abs(currentDiff))} 元）。`
    },
    adviceTitle: '购车决策要点',
    adviceBullets: [
      '年里程偏低时（如 5,000–8,000 km/年），能源差价有限，优先看裸车价、购置税与补贴后的净落地价及残值率。',
      '年里程较高时（如 15,000+ km/年），能源差价会迅速放大，家用桩电价与百公里能耗是决定 5 年总成本的关键。',
      '新能源补贴或购置税优惠退坡前，务必先核对「裸车价 + 税费 − 实际可拿补贴」净价，避免被高标价稀释优惠。',
    ],

    kpi5YrNet: name => `${name} · 5 年净总成本`,
    kpiPerKmSub: (perKm, energyPerKm) =>
      perKm ? `综合 ${perKm} 元/km · 能源 ${energyPerKm} 元/km` : `能源 ${energyPerKm} 元/km`,
    kpiRankBadge: rank => `第 ${rank} 名`,
    kpiBreakevenTitle: '纯电 vs 燃油回本里程临界点',
    kpiBreakevenImmediate: '0 km（纯电全程占优）',
    kpiBreakevenNever: '5 年内无法回本',
    kpiBreakevenKmYear: km => `${km} km/年`,
    kpiBreakevenSub: (totalKm, status) => {
      if (status === 'bev_always_cheaper') return '固定净成本 + 能源均不劣于燃油'
      if (status === 'ice_always_cheaper') return '当前电价/车价差下燃油全程更省'
      if (totalKm) return `5 年累计约 ${totalKm} km 处打平`
      return '纯电与燃油成本相当'
    },

    breakdownTitle: '5 年总持有成本构成明细（购车 + 税费 − 补贴 + 能源 + 保险 + 保养 − 残值）',
    colItem: '费用项目',
    rowPurchasePrice: '(+) 裸车价',
    rowTaxAndReg: '(+) 购置税与上牌费',
    rowSubsidy: '(−) 国家与地方补贴',
    rowNetUpfront: '(=) 净购车初始投入 (第 0 年)',
    row5YrEnergy: '(+) 5 年能源总费用',
    row5YrInsurance: '(+) 5 年保险费用',
    row5YrMaintenance: '(+) 5 年保养费用',
    row5YrCashOutflow: '(=) 5 年累计支出（未扣残值）',
    row5YrResidual: '(−) 5 年后预估残值',
    row5YrNetTco: '(=) 5 年总持有净成本',
    rowEnergyPerKm: '单公里能源成本',
    rowTcoPerKm: '单公里综合净成本',
    perKmBarTitle: '单公里综合成本与 5 年净成本对比',

    chartTitle: '0–5 年累计成本曲线',
    chartSubtitleCash: '第 0 年净购车投入 + 逐年累计能源、保险、保养支出（万元）',
    chartSubtitleNet: '累计支出按年线性摊销 5 年残值后的净持有成本走势（第 5 年等于 5 年总净成本，万元）',
    chartModeCash: '累计现金支出',
    chartModeNet: '含残值摊销净成本',
    chartYAxisLabel: '累计成本（万元）',
    chartYearTick: y => `第 ${y} 年`,
    yearlyTableTitle: '0–5 年逐年累计成本明细（元）',
    colYear: '年份',
    rowFinalNetTco: '第 5 年净总成本（扣残值）',

    sensitivityTitle: '年均行驶里程敏感度分析（低 / 中 / 高里程排序变化）',
    sensitivitySubtitle: '保持购车、补贴、油电价与残值参数不变，观察不同年里程下三类车 5 年净成本及排名反转',
    tierLabels: {
      low: '低里程 (5,000 km/年)',
      low_mid: '中低里程 (10,000 km/年)',
      medium: '中等里程 (15,000 km/年)',
      med_high: '中高里程 (20,000 km/年)',
      high: '高里程 (30,000 km/年)',
    },
    colTier: '年里程档位',
    colTotal5YrKm: '5 年总里程',
    colRanking: '成本由低到高排序',
    colWinner: '最优方案',
    colBevVsIce: '纯电相对燃油',
    bevSaves: val => `纯电省 ${val}`,
    iceSaves: val => `燃油省 ${val}`,

    disclaimerTitle: '口径说明与免责声明',
    disclaimerBullets: [
      '各地新能源地方补贴、以旧换新政策、购置税免征/减半上限及峰谷电价存在差异，结果仅供参考。',
      '5 年后残值按「裸车价 × 残值率」估算；若设残值率为 0%，则 5 年总净成本严格等于 5 年累计现金支出。',
      '插混车型按「纯电行驶占比 × 电耗 + 亏电行驶占比 × 油耗」计算综合能源费用；未计入资金机会成本与停车违章费。',
    ],
    naText: '—',
    copyLines: {
      header: '【新能源车 vs 插混 vs 燃油车 5 年购车总成本对比】',
      mileage: '年均行驶里程',
      winner: '5 年净成本最优',
      tco5Yr: '5 年净成本明细',
      perKm: '单公里综合成本',
      breakeven: '纯电 vs 燃油回本临界点',
    },
  },
  'en-US': {
    presetsTitle: 'Vehicle Tier Presets',
    presetLabels: {
      'family-150k': '¥150k Family Mainstream (Mileage Crossover)',
      'commute-100k': '¥100k City Commuter (High NEV Subsidy)',
      'suv-250k': '¥250k Mid-Large SUV',
      'public-charge-only': '100% Public Fast Charging',
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Summary',

    powertrainNames: {
      bev: 'Pure EV (BEV)',
      phev: 'Plug-in Hybrid (PHEV)',
      ice: 'Gasoline (ICE)',
    },
    powertrainShort: {
      bev: 'BEV',
      phev: 'PHEV',
      ice: 'ICE',
    },

    usageCardTitle: 'Annual Mileage & Energy Rates',
    annualMileageLabel: 'Annual Mileage (km)',
    kmPerYearUnit: 'km / yr',
    fuelPriceLabel: 'Gasoline Price (¥/L)',
    yuanPerLiterUnit: '¥ / L',
    homeElecPriceLabel: 'Home Charging Rate (¥/kWh)',
    publicElecPriceLabel: 'Public Fast Charging Rate (¥/kWh)',
    yuanPerKwhUnit: '¥ / kWh',
    homeChargeShareLabel: 'Home Charging Share (%)',
    homeSharePreview: (homePct, pubPct, blended) =>
      `Home ${homePct}% + Public ${pubPct}% → Blended ¥${blended}/kWh`,

    vehicleCardsTitle: '3-Powertrain Purchase & Ownership Parameters',
    purchasePriceLabel: 'Vehicle MSRP / Price (¥)',
    taxAndRegLabel: 'Purchase Tax & Registration (¥)',
    nationalSubsidyLabel: 'National Subsidy (¥)',
    localSubsidyLabel: 'Local Subsidy (¥)',
    iceNoSubsidyHint: 'ICE vehicles do not qualify for NEV subsidies (fixed at ¥0)',
    annualInsuranceLabel: 'Annual Insurance (¥/yr)',
    annualMaintenanceLabel: 'Annual Maintenance (¥/yr)',
    bevElecConsLabel: 'Electricity Use (kWh/100km)',
    phevElecConsLabel: 'EV-Mode Electricity (kWh/100km)',
    phevFuelConsLabel: 'Hybrid Fuel Use (L/100km)',
    phevElecShareLabel: 'PHEV Electric Driving Share (%)',
    iceFuelConsLabel: 'Fuel Consumption (L/100km)',
    residualRateLabel: '5-Year Residual Rate (%)',
    residualRateHint: 'Estimated 5-year resale value = Vehicle Price × Residual %',
    yuanUnit: '¥',
    kwhPer100KmUnit: 'kWh/100km',
    lPer100KmUnit: 'L/100km',

    validationTitle: 'Please check your inputs',
    errors: {
      empty_annual_mileage: 'Please enter annual mileage.',
      invalid_annual_mileage: 'Annual mileage must be a valid number.',
      annual_mileage_out_of_range: 'Annual mileage must be between 0 and 500,000 km.',
      empty_home_elec_price: 'Please enter home charging rate.',
      invalid_home_elec_price: 'Home charging rate must be a valid number.',
      home_elec_price_out_of_range: 'Home charging rate must be between 0 and 100.',
      empty_public_elec_price: 'Please enter public charging rate.',
      invalid_public_elec_price: 'Public charging rate must be a valid number.',
      public_elec_price_out_of_range: 'Public charging rate must be between 0 and 100.',
      invalid_home_charge_share: 'Home charging share must be a valid number.',
      home_charge_share_out_of_range: 'Home charging share must be between 0% and 100%.',
      empty_fuel_price: 'Please enter gasoline price.',
      invalid_fuel_price: 'Gasoline price must be a valid number.',
      fuel_price_out_of_range: 'Gasoline price must be between 0 and 100.',

      empty_bev_price: 'Please enter BEV purchase price.',
      invalid_bev_price: 'BEV purchase price must be a valid number.',
      bev_price_out_of_range: 'BEV price must be > 0 and ≤ 20,000,000.',
      invalid_bev_tax_reg: 'BEV tax & registration must be a valid number.',
      bev_tax_reg_out_of_range: 'BEV tax & registration must be between 0 and 5,000,000.',
      invalid_bev_national_subsidy: 'BEV national subsidy must be a valid number.',
      bev_national_subsidy_out_of_range: 'BEV national subsidy must be between 0 and 2,000,000.',
      invalid_bev_local_subsidy: 'BEV local subsidy must be a valid number.',
      bev_local_subsidy_out_of_range: 'BEV local subsidy must be between 0 and 2,000,000.',
      invalid_bev_insurance: 'BEV annual insurance must be a valid number.',
      bev_insurance_out_of_range: 'BEV annual insurance must be between 0 and 1,000,000.',
      invalid_bev_maintenance: 'BEV annual maintenance must be a valid number.',
      bev_maintenance_out_of_range: 'BEV annual maintenance must be between 0 and 1,000,000.',
      empty_bev_elec_consumption: 'Please enter BEV electricity consumption.',
      invalid_bev_elec_consumption: 'BEV electricity consumption must be a valid number.',
      bev_elec_consumption_out_of_range: 'BEV electricity consumption must be > 0 and ≤ 100.',
      invalid_bev_residual_rate: 'BEV residual rate must be a valid number.',
      bev_residual_rate_out_of_range: 'BEV residual rate must be between 0% and 100%.',

      empty_phev_price: 'Please enter PHEV purchase price.',
      invalid_phev_price: 'PHEV purchase price must be a valid number.',
      phev_price_out_of_range: 'PHEV price must be > 0 and ≤ 20,000,000.',
      invalid_phev_tax_reg: 'PHEV tax & registration must be a valid number.',
      phev_tax_reg_out_of_range: 'PHEV tax & registration must be between 0 and 5,000,000.',
      invalid_phev_national_subsidy: 'PHEV national subsidy must be a valid number.',
      phev_national_subsidy_out_of_range: 'PHEV national subsidy must be between 0 and 2,000,000.',
      invalid_phev_local_subsidy: 'PHEV local subsidy must be a valid number.',
      phev_local_subsidy_out_of_range: 'PHEV local subsidy must be between 0 and 2,000,000.',
      invalid_phev_insurance: 'PHEV annual insurance must be a valid number.',
      phev_insurance_out_of_range: 'PHEV annual insurance must be between 0 and 1,000,000.',
      invalid_phev_maintenance: 'PHEV annual maintenance must be a valid number.',
      phev_maintenance_out_of_range: 'PHEV annual maintenance must be between 0 and 1,000,000.',
      empty_phev_elec_consumption: 'Please enter PHEV electric consumption.',
      invalid_phev_elec_consumption: 'PHEV electric consumption must be a valid number.',
      phev_elec_consumption_out_of_range: 'PHEV electric consumption must be between 0 and 100.',
      empty_phev_fuel_consumption: 'Please enter PHEV hybrid fuel consumption.',
      invalid_phev_fuel_consumption: 'PHEV fuel consumption must be a valid number.',
      phev_fuel_consumption_out_of_range: 'PHEV fuel consumption must be between 0 and 100.',
      invalid_phev_elec_share: 'PHEV EV-mode share must be a valid number.',
      phev_elec_share_out_of_range: 'PHEV EV-mode share must be between 0% and 100%.',
      invalid_phev_residual_rate: 'PHEV residual rate must be a valid number.',
      phev_residual_rate_out_of_range: 'PHEV residual rate must be between 0% and 100%.',

      empty_ice_price: 'Please enter ICE purchase price.',
      invalid_ice_price: 'ICE purchase price must be a valid number.',
      ice_price_out_of_range: 'ICE price must be > 0 and ≤ 20,000,000.',
      invalid_ice_tax_reg: 'ICE tax & registration must be a valid number.',
      ice_tax_reg_out_of_range: 'ICE tax & registration must be between 0 and 5,000,000.',
      invalid_ice_insurance: 'ICE annual insurance must be a valid number.',
      ice_insurance_out_of_range: 'ICE annual insurance must be between 0 and 1,000,000.',
      invalid_ice_maintenance: 'ICE annual maintenance must be a valid number.',
      ice_maintenance_out_of_range: 'ICE annual maintenance must be between 0 and 1,000,000.',
      empty_ice_fuel_consumption: 'Please enter ICE fuel consumption.',
      invalid_ice_fuel_consumption: 'ICE fuel consumption must be a valid number.',
      ice_fuel_consumption_out_of_range: 'ICE fuel consumption must be > 0 and ≤ 100.',
      invalid_ice_residual_rate: 'ICE residual rate must be a valid number.',
      ice_residual_rate_out_of_range: 'ICE residual rate must be between 0% and 100%.',
    },

    conclusionTitle: '5-Year TCO Verdict & Buying Advice',
    conclusionWinner: (winnerName, runnerUpName, savings, worstName, savingsWorst) =>
      `Lowest 5-year net TCO: ${winnerName} — saves ¥${savings} vs. #2 (${runnerUpName}) and ¥${savingsWorst} vs. #3 (${worstName}).`,
    conclusionBreakeven: (status, annualKm, totalKm, currentDiff) => {
      if (status === 'bev_always_cheaper') {
        return `BEV vs. ICE breakeven: BEV already has lower or equal fixed net costs and lower energy cost per km, winning at any mileage (saves ¥${formatMoney(currentDiff)} over 5 years).`
      }
      if (status === 'crossover_bev_wins_high' && annualKm !== null && totalKm !== null) {
        const diffText =
          currentDiff >= 0
            ? `Currently above breakeven: BEV saves ¥${formatMoney(currentDiff)} over 5 years`
            : `Currently below breakeven: ICE saves ¥${formatMoney(Math.abs(currentDiff))} over 5 years`
        return `BEV vs. ICE breakeven threshold: ${formatKm(annualKm)} km/yr (${formatKm(totalKm)} km over 5 years). Above this mileage, BEV overtakes ICE; ${diffText}.`
      }
      if (status === 'crossover_ice_wins_high' && annualKm !== null && totalKm !== null) {
        return `BEV vs. ICE crossover: ${formatKm(annualKm)} km/yr (${formatKm(totalKm)} km over 5 years). BEV wins below this threshold; ICE wins above it.`
      }
      if (status === 'equal') {
        return 'BEV and ICE have identical 5-year fixed costs and energy costs per km under current inputs.'
      }
      return `BEV energy savings cannot offset its higher fixed net cost within 5 years; ICE remains cheaper (saves ¥${formatMoney(Math.abs(currentDiff))}).`
    },
    adviceTitle: 'Key Decision Guidelines',
    adviceBullets: [
      'Low annual mileage (e.g., 5,000–8,000 km/yr): Energy savings are modest — prioritize vehicle price, tax exemptions, subsidies, and 5-year resale value.',
      'High annual mileage (e.g., 15,000+ km/yr): Energy cost gaps compound quickly — home charging availability and per-100km efficiency dominate 5-year TCO.',
      'Before subsidies phase out, always calculate the net upfront price (MSRP + Tax − Verified Subsidies) rather than comparing sticker prices alone.',
    ],

    kpi5YrNet: name => `${name} · 5-Yr Net TCO`,
    kpiPerKmSub: (perKm, energyPerKm) =>
      perKm ? `Total ¥${perKm}/km · Energy ¥${energyPerKm}/km` : `Energy ¥${energyPerKm}/km`,
    kpiRankBadge: rank => `#${rank}`,
    kpiBreakevenTitle: 'BEV vs. ICE Breakeven Mileage',
    kpiBreakevenImmediate: '0 km (BEV Always Lower)',
    kpiBreakevenNever: 'No Payback in 5 Yrs',
    kpiBreakevenKmYear: km => `${km} km/yr`,
    kpiBreakevenSub: (totalKm, status) => {
      if (status === 'bev_always_cheaper') return 'BEV leads in both fixed & energy costs'
      if (status === 'ice_always_cheaper') return 'ICE stays cheaper at current price/rate gap'
      if (totalKm) return `Breaks even at ${totalKm} km total (5 yrs)`
      return 'Identical cost profile'
    },

    breakdownTitle: '5-Year TCO Breakdown (Price + Tax − Subsidy + Energy + Insurance + Maint. − Residual)',
    colItem: 'Cost Component',
    rowPurchasePrice: '(+) Vehicle Price',
    rowTaxAndReg: '(+) Tax & Registration',
    rowSubsidy: '(−) National & Local Subsidies',
    rowNetUpfront: '(=) Net Upfront Outlay (Year 0)',
    row5YrEnergy: '(+) 5-Year Energy Cost',
    row5YrInsurance: '(+) 5-Year Insurance',
    row5YrMaintenance: '(+) 5-Year Maintenance',
    row5YrCashOutflow: '(=) 5-Yr Cumulative Outflow (Excl. Residual)',
    row5YrResidual: '(−) 5-Year Residual Value',
    row5YrNetTco: '(=) 5-Year Net TCO',
    rowEnergyPerKm: 'Energy Cost / km',
    rowTcoPerKm: 'Net TCO / km',
    perKmBarTitle: 'Net TCO per km & 5-Year TCO Comparison',

    chartTitle: '0–5 Year Cumulative Cost Curve',
    chartSubtitleCash: 'Year 0 net upfront outlay + cumulative annual energy, insurance & maintenance (10k ¥)',
    chartSubtitleNet: 'Cumulative outflow with 5-year residual value linearly amortized (Year 5 = Net TCO, 10k ¥)',
    chartModeCash: 'Cumulative Outflow',
    chartModeNet: 'Net Holding (With Residual)',
    chartYAxisLabel: 'Cumulative Cost (10k ¥)',
    chartYearTick: y => `Yr ${y}`,
    yearlyTableTitle: 'Year 0–5 Cumulative Cost Table (¥)',
    colYear: 'Year',
    rowFinalNetTco: 'Year 5 Net TCO (After Residual)',

    sensitivityTitle: 'Annual Mileage Sensitivity (Low / Medium / High Ranking Shifts)',
    sensitivitySubtitle: '5-year net TCO and powertrain ranking across mileage tiers with all other parameters held constant',
    tierLabels: {
      low: 'Low (5,000 km/yr)',
      low_mid: 'Low-Med (10,000 km/yr)',
      medium: 'Medium (15,000 km/yr)',
      med_high: 'Med-High (20,000 km/yr)',
      high: 'High (30,000 km/yr)',
    },
    colTier: 'Mileage Tier',
    colTotal5YrKm: '5-Yr Mileage',
    colRanking: 'Ranking (Lowest → Highest)',
    colWinner: 'Best Choice',
    colBevVsIce: 'BEV vs. ICE',
    bevSaves: val => `BEV saves ¥${val}`,
    iceSaves: val => `ICE saves ¥${val}`,

    disclaimerTitle: 'Notes & Disclaimer',
    disclaimerBullets: [
      'Regional subsidies, NEV purchase tax exemptions, electricity tariffs, and resale depreciation vary significantly by city and model; results are for reference only.',
      '5-year residual value is calculated as Vehicle Price × Residual %. When residual rate is set to 0%, 5-year net TCO equals 5-year cumulative expenditure.',
      'PHEV energy cost blends EV-mode electricity consumption and hybrid-mode fuel consumption according to your electric driving share.',
    ],
    naText: '—',
    copyLines: {
      header: '[EV vs PHEV vs ICE 5-Year Purchase & Ownership Cost Comparison]',
      mileage: 'Annual Mileage',
      winner: '5-Year Net TCO Winner',
      tco5Yr: '5-Year Net TCO',
      perKm: 'Net Cost per km',
      breakeven: 'BEV vs ICE Breakeven',
    },
  },
  'ja-JP': {
    presetsTitle: '車両クラス別プリセット',
    presetLabels: {
      'family-150k': '15万元クラス家庭用 (走行距離で逆転)',
      'commute-100k': '10万元クラス通勤用 (補助金厚め)',
      'suv-250k': '25万元クラス中型・大型SUV',
      'public-charge-only': '自宅充電なし・公共急速充電のみ',
    },
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: '比較サマリーをコピー',

    powertrainNames: {
      bev: '電気自動車 (BEV)',
      phev: 'プラグインハイブリッド (PHEV)',
      ice: 'ガソリン車 (ICE)',
    },
    powertrainShort: {
      bev: 'BEV',
      phev: 'PHEV',
      ice: 'ガソリン',
    },

    usageCardTitle: '年間走行距離とエネルギー単価',
    annualMileageLabel: '年間走行距離 (km)',
    kmPerYearUnit: 'km / 年',
    fuelPriceLabel: 'ガソリン単価 (元/L)',
    yuanPerLiterUnit: '元 / L',
    homeElecPriceLabel: '自宅充電単価 (元/kWh)',
    publicElecPriceLabel: '公共急速充電単価 (元/kWh)',
    yuanPerKwhUnit: '元 / kWh',
    homeChargeShareLabel: '自宅充電の割合 (%)',
    homeSharePreview: (homePct, pubPct, blended) =>
      `自宅 ${homePct}% + 公共 ${pubPct}% → 加重電気代 ${blended} 元/kWh`,

    vehicleCardsTitle: '3方式の車両購入・維持パラメータ',
    purchasePriceLabel: '車両本体価格 (元)',
    taxAndRegLabel: '取得税・登録諸費用 (元)',
    nationalSubsidyLabel: '国の補助金 (元)',
    localSubsidyLabel: '地方補助金 (元)',
    iceNoSubsidyHint: 'ガソリン車は新エネルギー補助金対象外（0 元固定）',
    annualInsuranceLabel: '年間保険料 (元/年)',
    annualMaintenanceLabel: '年間整備・点検費 (元/年)',
    bevElecConsLabel: '電費 (kWh/100km)',
    phevElecConsLabel: 'EV走行時電費 (kWh/100km)',
    phevFuelConsLabel: 'HV走行時燃費 (L/100km)',
    phevElecShareLabel: 'PHEV 電気走行割合 (%)',
    iceFuelConsLabel: '燃費 (L/100km)',
    residualRateLabel: '5年後残価率 (%)',
    residualRateHint: '車両本体価格 × 残価率で5年後残存価値を算出',
    yuanUnit: '元',
    kwhPer100KmUnit: 'kWh/100km',
    lPer100KmUnit: 'L/100km',

    validationTitle: '入力内容を確認してください',
    errors: {
      empty_annual_mileage: '年間走行距離を入力してください。',
      invalid_annual_mileage: '年間走行距離は有効な数値で入力してください。',
      annual_mileage_out_of_range: '年間走行距離は 0〜500,000 km の範囲で入力してください。',
      empty_home_elec_price: '自宅充電単価を入力してください。',
      invalid_home_elec_price: '自宅充電単価は有効な数値で入力してください。',
      home_elec_price_out_of_range: '自宅充電単価は 0〜100 の範囲で入力してください。',
      empty_public_elec_price: '公共急速充電単価を入力してください。',
      invalid_public_elec_price: '公共急速充電単価は有効な数値で入力してください。',
      public_elec_price_out_of_range: '公共急速充電単価は 0〜100 の範囲で入力してください。',
      invalid_home_charge_share: '自宅充電割合は有効な数値で入力してください。',
      home_charge_share_out_of_range: '自宅充電割合は 0%〜100% の範囲で入力してください。',
      empty_fuel_price: 'ガソリン単価を入力してください。',
      invalid_fuel_price: 'ガソリン単価は有効な数値で入力してください。',
      fuel_price_out_of_range: 'ガソリン単価は 0〜100 の範囲で入力してください。',

      empty_bev_price: 'BEV 車両価格を入力してください。',
      invalid_bev_price: 'BEV 車両価格は有効な数値で入力してください。',
      bev_price_out_of_range: 'BEV 車両価格は 0 超〜2,000万の範囲で入力してください。',
      invalid_bev_tax_reg: 'BEV 税・諸費用は有効な数値で入力してください。',
      bev_tax_reg_out_of_range: 'BEV 税・諸費用は 0〜500万の範囲で入力してください。',
      invalid_bev_national_subsidy: 'BEV 国補助金は有効な数値で入力してください。',
      bev_national_subsidy_out_of_range: 'BEV 国補助金は 0〜200万の範囲で入力してください。',
      invalid_bev_local_subsidy: 'BEV 地方補助金は有効な数値で入力してください。',
      bev_local_subsidy_out_of_range: 'BEV 地方補助金は 0〜200万の範囲で入力してください。',
      invalid_bev_insurance: 'BEV 年間保険料は有効な数値で入力してください。',
      bev_insurance_out_of_range: 'BEV 年間保険料は 0〜100万の範囲で入力してください。',
      invalid_bev_maintenance: 'BEV 年間整備費は有効な数値で入力してください。',
      bev_maintenance_out_of_range: 'BEV 年間整備費は 0〜100万の範囲で入力してください。',
      empty_bev_elec_consumption: 'BEV 電費を入力してください。',
      invalid_bev_elec_consumption: 'BEV 電費は有効な数値で入力してください。',
      bev_elec_consumption_out_of_range: 'BEV 電費は 0 超〜100 の範囲で入力してください。',
      invalid_bev_residual_rate: 'BEV 残価率は有効な数値で入力してください。',
      bev_residual_rate_out_of_range: 'BEV 残価率は 0%〜100% の範囲で入力してください。',

      empty_phev_price: 'PHEV 車両価格を入力してください。',
      invalid_phev_price: 'PHEV 車両価格は有効な数値で入力してください。',
      phev_price_out_of_range: 'PHEV 車両価格は 0 超〜2,000万の範囲で入力してください。',
      invalid_phev_tax_reg: 'PHEV 税・諸費用は有効な数値で入力してください。',
      phev_tax_reg_out_of_range: 'PHEV 税・諸費用は 0〜500万の範囲で入力してください。',
      invalid_phev_national_subsidy: 'PHEV 国補助金は有効な数値で入力してください。',
      phev_national_subsidy_out_of_range: 'PHEV 国補助金は 0〜200万の範囲で入力してください。',
      invalid_phev_local_subsidy: 'PHEV 地方補助金は有効な数値で入力してください。',
      phev_local_subsidy_out_of_range: 'PHEV 地方補助金は 0〜200万の範囲で入力してください。',
      invalid_phev_insurance: 'PHEV 年間保険料は有効な数値で入力してください。',
      phev_insurance_out_of_range: 'PHEV 年間保険料は 0〜100万の範囲で入力してください。',
      invalid_phev_maintenance: 'PHEV 年間整備費は有効な数値で入力してください。',
      phev_maintenance_out_of_range: 'PHEV 年間整備費は 0〜100万の範囲で入力してください。',
      empty_phev_elec_consumption: 'PHEV 電費を入力してください。',
      invalid_phev_elec_consumption: 'PHEV 電費は有効な数値で入力してください。',
      phev_elec_consumption_out_of_range: 'PHEV 電費は 0〜100 の範囲で入力してください。',
      empty_phev_fuel_consumption: 'PHEV 燃費を入力してください。',
      invalid_phev_fuel_consumption: 'PHEV 燃費は有効な数値で入力してください。',
      phev_fuel_consumption_out_of_range: 'PHEV 燃費は 0〜100 の範囲で入力してください。',
      invalid_phev_elec_share: 'PHEV 電気走行割合は有効な数値で入力してください。',
      phev_elec_share_out_of_range: 'PHEV 電気走行割合は 0%〜100% の範囲で入力してください。',
      invalid_phev_residual_rate: 'PHEV 残価率は有効な数値で入力してください。',
      phev_residual_rate_out_of_range: 'PHEV 残価率は 0%〜100% の範囲で入力してください。',

      empty_ice_price: 'ガソリン車価格を入力してください。',
      invalid_ice_price: 'ガソリン車価格は有効な数値で入力してください。',
      ice_price_out_of_range: 'ガソリン車価格は 0 超〜2,000万の範囲で入力してください。',
      invalid_ice_tax_reg: 'ガソリン車税・諸費用は有効な数値で入力してください。',
      ice_tax_reg_out_of_range: 'ガソリン車税・諸費用は 0〜500万の範囲で入力してください。',
      invalid_ice_insurance: 'ガソリン車年間保険料は有効な数値で入力してください。',
      ice_insurance_out_of_range: 'ガソリン車年間保険料は 0〜100万の範囲で入力してください。',
      invalid_ice_maintenance: 'ガソリン車年間整備費は有効な数値で入力してください。',
      ice_maintenance_out_of_range: 'ガソリン車年間整備費は 0〜100万の範囲で入力してください。',
      empty_ice_fuel_consumption: 'ガソリン車燃費を入力してください。',
      invalid_ice_fuel_consumption: 'ガソリン車燃費は有効な数値で入力してください。',
      ice_fuel_consumption_out_of_range: 'ガソリン車燃費は 0 超〜100 の範囲で入力してください。',
      invalid_ice_residual_rate: 'ガソリン車残価率は有効な数値で入力してください。',
      ice_residual_rate_out_of_range: 'ガソリン車残価率は 0%〜100% の範囲で入力してください。',
    },

    conclusionTitle: '5年間総保有コスト（TCO）判定と購入アドバイス',
    conclusionWinner: (winnerName, runnerUpName, savings, worstName, savingsWorst) =>
      `現在の条件では【${winnerName}】の5年間実質総コストが最安です（2位 ${runnerUpName} より ${savings} 元、3位 ${worstName} より ${savingsWorst} 元お得）。`,
    conclusionBreakeven: (status, annualKm, totalKm, currentDiff) => {
      if (status === 'bev_always_cheaper') {
        return `BEV 対 ガソリン車 損益分岐点：BEV の5年間固定純コストは既にガソリン車以下でエネルギー費も安いため、走行距離を問わず BEV が有利です（5年間で ${formatMoney(currentDiff)} 元節約）。`
      }
      if (status === 'crossover_bev_wins_high' && annualKm !== null && totalKm !== null) {
        const diffText =
          currentDiff >= 0
            ? `現在は分岐点を超えており、BEV が5年間で ${formatMoney(currentDiff)} 元お得`
            : `現在は分岐点未満のため、ガソリン車が5年間で ${formatMoney(Math.abs(currentDiff))} 元お得`
        return `BEV 対 ガソリン車 損益分岐走行距離：年平均 ${formatKm(annualKm)} km（5年累計 ${formatKm(totalKm)} km）。これを超えると BEV が逆転します（${diffText}）。`
      }
      if (status === 'crossover_ice_wins_high' && annualKm !== null && totalKm !== null) {
        return `BEV 対 ガソリン車 交差距離：年平均 ${formatKm(annualKm)} km（5年 ${formatKm(totalKm)} km）。これ未満は BEV、超えるとガソリン車が有利です。`
      }
      if (status === 'equal') {
        return '現在の条件では BEV とガソリン車の5年間固定コスト・kmあたりエネルギー費が同一です。'
      }
      return `現在の単価差では5年間でエネルギー差額が固定コスト差を回収できず、ガソリン車が終始有利です（現在 ${formatMoney(Math.abs(currentDiff))} 元節約）。`
    },
    adviceTitle: '意思決定のポイント',
    adviceBullets: [
      '年間走行距離が少ない場合（5,000〜8,000 km/年など）はエネルギー差額が小さいため、車両本体価格・税軽減・補助金・残価率を優先して比較してください。',
      '年間走行距離が多い場合（15,000+ km/年など）はエネルギー単価差が効いてくるため、自宅充電環境と電費/燃費が5年総コストを左右します。',
      '補助金縮小・終了前は、定価ではなく「本体価格＋税諸費用−実質補助金」の正味購入額で比較することが重要です。',
    ],

    kpi5YrNet: name => `${name} · 5年実質総コスト`,
    kpiPerKmSub: (perKm, energyPerKm) =>
      perKm ? `総合 ${perKm} 元/km · 燃料電力 ${energyPerKm} 元/km` : `燃料電力 ${energyPerKm} 元/km`,
    kpiRankBadge: rank => `${rank}位`,
    kpiBreakevenTitle: 'BEV 対 ガソリン車 損益分岐点',
    kpiBreakevenImmediate: '0 km（全距離 BEV 有利）',
    kpiBreakevenNever: '5年以内の逆転なし',
    kpiBreakevenKmYear: km => `${km} km/年`,
    kpiBreakevenSub: (totalKm, status) => {
      if (status === 'bev_always_cheaper') return '固定コスト・エネルギー費とも優位'
      if (status === 'ice_always_cheaper') return '現在の価格/単価差ではガソリン車有利'
      if (totalKm) return `5年累計 ${totalKm} km で損益分岐`
      return '同等条件'
    },

    breakdownTitle: '5年間総保有コスト内訳（車両＋税諸費用−補助金＋エネルギー＋保険＋整備−残価）',
    colItem: '項目',
    rowPurchasePrice: '(+) 車両本体価格',
    rowTaxAndReg: '(+) 取得税・登録諸費用',
    rowSubsidy: '(−) 国・地方補助金合計',
    rowNetUpfront: '(=) 正味初期購入支出 (0年目)',
    row5YrEnergy: '(+) 5年間エネルギー費',
    row5YrInsurance: '(+) 5年間保険料',
    row5YrMaintenance: '(+) 5年間整備費',
    row5YrCashOutflow: '(=) 5年間累計支出（残価控除前）',
    row5YrResidual: '(−) 5年後残存価値',
    row5YrNetTco: '(=) 5年間実質総コスト (TCO)',
    rowEnergyPerKm: 'kmあたりエネルギー費',
    rowTcoPerKm: 'kmあたり総合実質コスト',
    perKmBarTitle: 'kmあたり総合コスト・5年実質総コスト比較',

    chartTitle: '0〜5年 累計コスト推移グラフ',
    chartSubtitleCash: '初期正味支出＋年ごとの累計エネルギー・保険・整備費（万元）',
    chartSubtitleNet: '5年後残価を毎年均等控除した実質保有コスト推移（5年目は実質TCOに一致、万元）',
    chartModeCash: '累計キャッシュ支出',
    chartModeNet: '残価控除実質コスト',
    chartYAxisLabel: '累計コスト（万元）',
    chartYearTick: y => `${y}年目`,
    yearlyTableTitle: '0〜5年 年別累計コスト一覧（元）',
    colYear: '年次',
    rowFinalNetTco: '5年目実質TCO（残価控除後）',

    sensitivityTitle: '年間走行距離感度分析（低・中・高走行での順位変化）',
    sensitivitySubtitle: '車両価格・補助金・単価条件を固定し、年間走行距離別の5年実質総コストと順位変化を比較',
    tierLabels: {
      low: '低走行 (5,000 km/年)',
      low_mid: '中低走行 (10,000 km/年)',
      medium: '中走行 (15,000 km/年)',
      med_high: '中高走行 (20,000 km/年)',
      high: '高走行 (30,000 km/年)',
    },
    colTier: '走行距離区分',
    colTotal5YrKm: '5年総走行',
    colRanking: 'コスト順位（安→高）',
    colWinner: '最安選択',
    colBevVsIce: 'BEV 対 ガソリン差額',
    bevSaves: val => `BEVが ${val} 安い`,
    iceSaves: val => `ガソリンが ${val} 安い`,

    disclaimerTitle: '前提条件と免責事項',
    disclaimerBullets: [
      '地域の補助金・取得税減免制度・電気料金・保険料率・中古車相場は地域や車種によって異なるため、試算結果は参考値です。',
      '5年後残価は「車両本体価格 × 残価率」で算出します。残価率を 0% に設定した場合、5年実質総コストは5年累計キャッシュ支出と完全に一致します。',
      'PHEV のエネルギー費は、設定した電気走行割合に応じて EV 電費と HV 燃費を加重計算しています。',
    ],
    naText: '—',
    copyLines: {
      header: '【BEV vs PHEV vs ガソリン車 5年間購入・保有コスト比較】',
      mileage: '年間走行距離',
      winner: '5年実質TCO最安',
      tco5Yr: '5年実質TCO比較',
      perKm: 'kmあたり総合コスト',
      breakeven: 'BEV 対 ガソリン損益分岐',
    },
  },
}

const POWERTRAIN_ORDER: PowertrainType[] = ['bev', 'phev', 'ice']

const POWERTRAIN_STYLES: Record<
  PowertrainType,
  {
    border: string
    badge: string
    text: string
    bar: string
    stroke: string
  }
> = {
  bev: {
    border: 'border-emerald-200 dark:border-emerald-900/60',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    text: 'text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
    stroke: '#10b981',
  },
  phev: {
    border: 'border-indigo-200 dark:border-indigo-900/60',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    text: 'text-indigo-600 dark:text-indigo-400',
    bar: 'bg-indigo-500',
    stroke: '#6366f1',
  },
  ice: {
    border: 'border-orange-200 dark:border-orange-900/60',
    badge: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
    text: 'text-orange-600 dark:text-orange-400',
    bar: 'bg-orange-500',
    stroke: '#f97316',
  },
}

export default function EvPurchaseCostComparison() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [form, setForm] = useState<EvPurchaseCostRawInput>(DEFAULT_RAW)
  const [activePresetId, setActivePresetId] = useState<string>(EV_PURCHASE_PRESETS[0].id)
  const [chartMode, setChartMode] = useState<'cash' | 'net'>('cash')

  const updateField = (key: keyof EvPurchaseCostRawInput, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }))
    setActivePresetId('')
  }

  const applyPreset = (id: string) => {
    const preset = EV_PURCHASE_PRESETS.find(p => p.id === id)
    if (!preset) return
    setForm({ ...preset.raw })
    setActivePresetId(id)
  }

  const resetDefaults = () => {
    setForm({ ...DEFAULT_RAW })
    setActivePresetId(EV_PURCHASE_PRESETS[0].id)
  }

  const clearInputs = () => {
    setForm({
      annualMileageKm: '',
      homeElectricityPrice: '',
      publicElectricityPrice: '',
      homeChargeSharePercent: '75',
      fuelPricePerLiter: '',

      bevPriceYuan: '',
      bevTaxAndRegYuan: '',
      bevNationalSubsidyYuan: '',
      bevLocalSubsidyYuan: '',
      bevAnnualInsuranceYuan: '',
      bevAnnualMaintenanceYuan: '',
      bevElecConsumptionKwhPer100Km: '',
      bevResidualRatePercent: '',

      phevPriceYuan: '',
      phevTaxAndRegYuan: '',
      phevNationalSubsidyYuan: '',
      phevLocalSubsidyYuan: '',
      phevAnnualInsuranceYuan: '',
      phevAnnualMaintenanceYuan: '',
      phevElecConsumptionKwhPer100Km: '',
      phevFuelConsumptionLPer100Km: '',
      phevElecSharePercent: '65',
      phevResidualRatePercent: '',

      icePriceYuan: '',
      iceTaxAndRegYuan: '',
      iceAnnualInsuranceYuan: '',
      iceAnnualMaintenanceYuan: '',
      iceFuelConsumptionLPer100Km: '',
      iceResidualRatePercent: '',
    })
    setActivePresetId('')
  }

  const outcome = useMemo(() => calculateEvPurchaseCostComparison(form), [form])

  const blendedElecPreview = useMemo(() => {
    const h = Number(form.homeElectricityPrice)
    const p = Number(form.publicElectricityPrice)
    const s = Number(form.homeChargeSharePercent)
    if (!Number.isFinite(h) || !Number.isFinite(p) || !Number.isFinite(s)) return null
    const clampedShare = Math.min(100, Math.max(0, s))
    const blended = (clampedShare / 100) * h + (1 - clampedShare / 100) * p
    return {
      homePct: Math.round(clampedShare),
      pubPct: Math.round(100 - clampedShare),
      blended: blended.toFixed(3),
    }
  }, [form.homeElectricityPrice, form.publicElectricityPrice, form.homeChargeSharePercent])

  const copyText = useMemo(() => {
    if (!('data' in outcome)) return ''
    const d = outcome.data
    const lines = [
      ui.copyLines.header,
      `${ui.copyLines.mileage}: ${formatKm(d.annualMileageKm)} ${ui.kmPerYearUnit}`,
      `${ui.copyLines.winner}: ${ui.powertrainNames[d.winner]}`,
      `${ui.copyLines.tco5Yr}: ${POWERTRAIN_ORDER.map(
        t => `${ui.powertrainShort[t]} ${formatMoney(d.vehicles[t].total5YrNetCostYuan)} ${ui.yuanUnit}`
      ).join(' | ')}`,
      `${ui.copyLines.perKm}: ${POWERTRAIN_ORDER.map(t => {
        const v = d.vehicles[t].netCostPerKmYuan
        return `${ui.powertrainShort[t]} ${v !== null ? `${v.toFixed(3)} ${ui.yuanUnit}/km` : ui.naText}`
      }).join(' | ')}`,
      `${ui.copyLines.breakeven}: ${
        d.breakevenBevVsIce.status === 'bev_always_cheaper'
          ? ui.kpiBreakevenImmediate
          : d.breakevenBevVsIce.breakevenAnnualKm !== null
          ? ui.kpiBreakevenKmYear(formatKm(d.breakevenBevVsIce.breakevenAnnualKm))
          : ui.kpiBreakevenNever
      }`,
    ]
    return lines.join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Preset & Action Bar */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              {ui.presetsTitle}:
            </span>
            {EV_PURCHASE_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  activePresetId === p.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {ui.presetLabels[p.id]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.resetBtn}
            </button>
            <button
              type="button"
              onClick={clearInputs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {ui.clearBtn}
            </button>
            {'data' in outcome && <CopyButton text={copyText} label={ui.copyReport} />}
          </div>
        </div>

        {/* Common Usage & Energy Price Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
          <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
            <Gauge className="w-4 h-4 text-blue-500" />
            <h2>{ui.usageCardTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.annualMileageLabel}
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={form.annualMileageKm}
                onChange={e => updateField('annualMileageKm', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {MILEAGE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateField('annualMileageKm', v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      form.annualMileageKm === v
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {Number(v) / 1000}k
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.fuelPriceLabel}
              </label>
              <input
                type="number"
                min="0"
                step="0.05"
                value={form.fuelPricePerLiter}
                onChange={e => updateField('fuelPricePerLiter', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {FUEL_PRICE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateField('fuelPricePerLiter', v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      form.fuelPricePerLiter === v
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.homeElecPriceLabel}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.homeElectricityPrice}
                onChange={e => updateField('homeElectricityPrice', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <span className="mt-1 block text-[11px] text-gray-400">{ui.yuanPerKwhUnit}</span>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.publicElecPriceLabel}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.publicElectricityPrice}
                onChange={e => updateField('publicElectricityPrice', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <span className="mt-1 block text-[11px] text-gray-400">{ui.yuanPerKwhUnit}</span>
            </div>
          </div>

          {/* Home vs Public Fast Charge Slider */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.homeChargeShareLabel}
              </label>
              {blendedElecPreview && (
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  {ui.homeSharePreview(
                    blendedElecPreview.homePct,
                    blendedElecPreview.pubPct,
                    blendedElecPreview.blended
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
                  Number.isFinite(Number(form.homeChargeSharePercent))
                    ? Math.min(100, Math.max(0, Number(form.homeChargeSharePercent)))
                    : 75
                }
                onChange={e => updateField('homeChargeSharePercent', e.target.value)}
                className="flex-1 accent-emerald-500"
              />
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={form.homeChargeSharePercent}
                onChange={e => updateField('homeChargeSharePercent', e.target.value)}
                className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-xs text-right"
              />
            </div>
          </div>
        </div>

        {/* Three Powertrain Input Cards */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
            <Car className="w-4 h-4 text-emerald-500" />
            <h2>{ui.vehicleCardsTitle}</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* BEV Card */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-gray-900 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <Zap className="w-4 h-4 text-emerald-500" />
                  <h3>{ui.powertrainNames.bev}</h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  BEV
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumberField
                  label={ui.purchasePriceLabel}
                  value={form.bevPriceYuan}
                  step="1000"
                  onChange={v => updateField('bevPriceYuan', v)}
                />
                <NumberField
                  label={ui.taxAndRegLabel}
                  value={form.bevTaxAndRegYuan}
                  step="100"
                  onChange={v => updateField('bevTaxAndRegYuan', v)}
                />
                <NumberField
                  label={ui.nationalSubsidyLabel}
                  value={form.bevNationalSubsidyYuan}
                  step="500"
                  onChange={v => updateField('bevNationalSubsidyYuan', v)}
                />
                <NumberField
                  label={ui.localSubsidyLabel}
                  value={form.bevLocalSubsidyYuan}
                  step="500"
                  onChange={v => updateField('bevLocalSubsidyYuan', v)}
                />
                <NumberField
                  label={ui.annualInsuranceLabel}
                  value={form.bevAnnualInsuranceYuan}
                  step="100"
                  onChange={v => updateField('bevAnnualInsuranceYuan', v)}
                />
                <NumberField
                  label={ui.annualMaintenanceLabel}
                  value={form.bevAnnualMaintenanceYuan}
                  step="100"
                  onChange={v => updateField('bevAnnualMaintenanceYuan', v)}
                />
                <NumberField
                  label={ui.bevElecConsLabel}
                  value={form.bevElecConsumptionKwhPer100Km}
                  step="0.1"
                  hint={ui.kwhPer100KmUnit}
                  onChange={v => updateField('bevElecConsumptionKwhPer100Km', v)}
                />
                <NumberField
                  label={ui.residualRateLabel}
                  value={form.bevResidualRatePercent}
                  step="1"
                  max="100"
                  hint={ui.residualRateHint}
                  onChange={v => updateField('bevResidualRatePercent', v)}
                />
              </div>
            </div>

            {/* PHEV Card */}
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-white dark:bg-gray-900 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <BatteryCharging className="w-4 h-4 text-indigo-500" />
                  <h3>{ui.powertrainNames.phev}</h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  PHEV
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumberField
                  label={ui.purchasePriceLabel}
                  value={form.phevPriceYuan}
                  step="1000"
                  onChange={v => updateField('phevPriceYuan', v)}
                />
                <NumberField
                  label={ui.taxAndRegLabel}
                  value={form.phevTaxAndRegYuan}
                  step="100"
                  onChange={v => updateField('phevTaxAndRegYuan', v)}
                />
                <NumberField
                  label={ui.nationalSubsidyLabel}
                  value={form.phevNationalSubsidyYuan}
                  step="500"
                  onChange={v => updateField('phevNationalSubsidyYuan', v)}
                />
                <NumberField
                  label={ui.localSubsidyLabel}
                  value={form.phevLocalSubsidyYuan}
                  step="500"
                  onChange={v => updateField('phevLocalSubsidyYuan', v)}
                />
                <NumberField
                  label={ui.annualInsuranceLabel}
                  value={form.phevAnnualInsuranceYuan}
                  step="100"
                  onChange={v => updateField('phevAnnualInsuranceYuan', v)}
                />
                <NumberField
                  label={ui.annualMaintenanceLabel}
                  value={form.phevAnnualMaintenanceYuan}
                  step="100"
                  onChange={v => updateField('phevAnnualMaintenanceYuan', v)}
                />
                <NumberField
                  label={ui.phevElecConsLabel}
                  value={form.phevElecConsumptionKwhPer100Km}
                  step="0.1"
                  hint={ui.kwhPer100KmUnit}
                  onChange={v => updateField('phevElecConsumptionKwhPer100Km', v)}
                />
                <NumberField
                  label={ui.phevFuelConsLabel}
                  value={form.phevFuelConsumptionLPer100Km}
                  step="0.1"
                  hint={ui.lPer100KmUnit}
                  onChange={v => updateField('phevFuelConsumptionLPer100Km', v)}
                />
                <NumberField
                  label={ui.phevElecShareLabel}
                  value={form.phevElecSharePercent}
                  step="5"
                  max="100"
                  onChange={v => updateField('phevElecSharePercent', v)}
                />
                <NumberField
                  label={ui.residualRateLabel}
                  value={form.phevResidualRatePercent}
                  step="1"
                  max="100"
                  hint={ui.residualRateHint}
                  onChange={v => updateField('phevResidualRatePercent', v)}
                />
              </div>
            </div>

            {/* ICE Card */}
            <div className="rounded-xl border border-orange-200 dark:border-orange-900/50 bg-white dark:bg-gray-900 p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <Fuel className="w-4 h-4 text-orange-500" />
                  <h3>{ui.powertrainNames.ice}</h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300">
                  ICE
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumberField
                  label={ui.purchasePriceLabel}
                  value={form.icePriceYuan}
                  step="1000"
                  onChange={v => updateField('icePriceYuan', v)}
                />
                <NumberField
                  label={ui.taxAndRegLabel}
                  value={form.iceTaxAndRegYuan}
                  step="100"
                  onChange={v => updateField('iceTaxAndRegYuan', v)}
                />
                <div className="sm:col-span-2 rounded-lg bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200/70 dark:border-orange-900/40 px-3 py-2 text-xs text-orange-700 dark:text-orange-300">
                  {ui.iceNoSubsidyHint}
                </div>
                <NumberField
                  label={ui.annualInsuranceLabel}
                  value={form.iceAnnualInsuranceYuan}
                  step="100"
                  onChange={v => updateField('iceAnnualInsuranceYuan', v)}
                />
                <NumberField
                  label={ui.annualMaintenanceLabel}
                  value={form.iceAnnualMaintenanceYuan}
                  step="100"
                  onChange={v => updateField('iceAnnualMaintenanceYuan', v)}
                />
                <NumberField
                  label={ui.iceFuelConsLabel}
                  value={form.iceFuelConsumptionLPer100Km}
                  step="0.1"
                  hint={ui.lPer100KmUnit}
                  onChange={v => updateField('iceFuelConsumptionLPer100Km', v)}
                />
                <NumberField
                  label={ui.residualRateLabel}
                  value={form.iceResidualRatePercent}
                  step="1"
                  max="100"
                  hint={ui.residualRateHint}
                  onChange={v => updateField('iceResidualRatePercent', v)}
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
            {/* Conclusion Banner & Advice */}
            <div
              className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                outcome.data.winner === 'bev'
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-950 dark:text-emerald-100'
                  : outcome.data.winner === 'phev'
                  ? 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/20 text-indigo-950 dark:text-indigo-100'
                  : 'border-orange-200 dark:border-orange-900/60 bg-orange-50/60 dark:bg-orange-950/20 text-orange-950 dark:text-orange-100'
              }`}
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
                <div className="space-y-1.5 text-sm">
                  <div className="font-semibold text-base">{ui.conclusionTitle}</div>
                  <p className="font-medium">
                    {ui.conclusionWinner(
                      ui.powertrainNames[outcome.data.winner],
                      ui.powertrainShort[outcome.data.runnerUp],
                      formatMoney(outcome.data.savingsVsRunnerUpYuan),
                      ui.powertrainShort[outcome.data.ranking[2]],
                      formatMoney(outcome.data.savingsVsWorstYuan)
                    )}
                  </p>
                  <p className="text-xs sm:text-sm opacity-90">
                    {ui.conclusionBreakeven(
                      outcome.data.breakevenBevVsIce.status,
                      outcome.data.breakevenBevVsIce.breakevenAnnualKm,
                      outcome.data.breakevenBevVsIce.breakeven5YrTotalKm,
                      outcome.data.breakevenBevVsIce.current5YrSavingsBevVsIceYuan
                    )}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-current/10 text-xs sm:text-sm space-y-1">
                <div className="font-semibold">{ui.adviceTitle}:</div>
                <ul className="list-disc pl-5 space-y-0.5 opacity-90">
                  {ui.adviceBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {POWERTRAIN_ORDER.map(type => {
                const v = outcome.data.vehicles[type]
                const rank = outcome.data.ranking.indexOf(type) + 1
                const st = POWERTRAIN_STYLES[type]
                return (
                  <div
                    key={type}
                    className={`rounded-xl border bg-white dark:bg-gray-900 p-4 ${
                      rank === 1 ? `${st.border} ring-1 ring-current/10` : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.kpi5YrNet(ui.powertrainShort[type])}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${st.badge}`}>
                        {ui.kpiRankBadge(rank)}
                      </span>
                    </div>
                    <div className={`mt-1.5 text-xl font-bold font-mono ${st.text}`}>
                      {formatMoney(v.total5YrNetCostYuan)}{' '}
                      <span className="text-xs font-normal">{ui.yuanUnit}</span>
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {ui.kpiPerKmSub(
                        v.netCostPerKmYuan !== null ? v.netCostPerKmYuan.toFixed(3) : null,
                        v.energyCostPerKmYuan.toFixed(3)
                      )}
                    </div>
                  </div>
                )
              })}

              {/* KPI 4: Breakeven Mileage */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiBreakevenTitle}
                </div>
                <div className="mt-1.5 text-xl font-bold font-mono text-blue-600 dark:text-blue-400">
                  {outcome.data.breakevenBevVsIce.status === 'bev_always_cheaper'
                    ? ui.kpiBreakevenImmediate
                    : outcome.data.breakevenBevVsIce.breakevenAnnualKm !== null
                    ? ui.kpiBreakevenKmYear(
                        formatKm(outcome.data.breakevenBevVsIce.breakevenAnnualKm)
                      )
                    : ui.kpiBreakevenNever}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiBreakevenSub(
                    outcome.data.breakevenBevVsIce.breakeven5YrTotalKm !== null
                      ? formatKm(outcome.data.breakevenBevVsIce.breakeven5YrTotalKm)
                      : null,
                    outcome.data.breakevenBevVsIce.status
                  )}
                </div>
              </div>
            </div>

            {/* 5-Year TCO Breakdown Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-500" />
                <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  {ui.breakdownTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colItem}</th>
                      {POWERTRAIN_ORDER.map(t => (
                        <th key={t} className={`px-4 py-2.5 text-right font-semibold ${POWERTRAIN_STYLES[t].text}`}>
                          {ui.powertrainNames[t]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    <BreakdownRow
                      label={ui.rowPurchasePrice}
                      vals={POWERTRAIN_ORDER.map(t => formatMoney(outcome.data.vehicles[t].purchasePriceYuan))}
                    />
                    <BreakdownRow
                      label={ui.rowTaxAndReg}
                      vals={POWERTRAIN_ORDER.map(t => formatMoney(outcome.data.vehicles[t].taxAndRegYuan))}
                    />
                    <BreakdownRow
                      label={ui.rowSubsidy}
                      vals={POWERTRAIN_ORDER.map(t =>
                        outcome.data.vehicles[t].subsidyTotalYuan > 0
                          ? `-${formatMoney(outcome.data.vehicles[t].subsidyTotalYuan)}`
                          : '0.00'
                      )}
                      accent="text-emerald-600 dark:text-emerald-400"
                    />
                    <BreakdownRow
                      label={ui.rowNetUpfront}
                      vals={POWERTRAIN_ORDER.map(t => formatMoney(outcome.data.vehicles[t].netUpfrontYuan))}
                      bold
                    />
                    <BreakdownRow
                      label={ui.row5YrEnergy}
                      vals={POWERTRAIN_ORDER.map(t => formatMoney(outcome.data.vehicles[t].fiveYearEnergyYuan))}
                    />
                    <BreakdownRow
                      label={ui.row5YrInsurance}
                      vals={POWERTRAIN_ORDER.map(t => formatMoney(outcome.data.vehicles[t].fiveYearInsuranceYuan))}
                    />
                    <BreakdownRow
                      label={ui.row5YrMaintenance}
                      vals={POWERTRAIN_ORDER.map(t => formatMoney(outcome.data.vehicles[t].fiveYearMaintenanceYuan))}
                    />
                    <BreakdownRow
                      label={ui.row5YrCashOutflow}
                      vals={POWERTRAIN_ORDER.map(t =>
                        formatMoney(outcome.data.vehicles[t].cumulativeExpenditure5YrYuan)
                      )}
                      bold
                    />
                    <BreakdownRow
                      label={ui.row5YrResidual}
                      vals={POWERTRAIN_ORDER.map(t =>
                        outcome.data.vehicles[t].residualValue5YrYuan > 0
                          ? `-${formatMoney(outcome.data.vehicles[t].residualValue5YrYuan)} (${outcome.data.vehicles[t].residualRatePercent}%)`
                          : '0.00 (0%)'
                      )}
                      accent="text-blue-600 dark:text-blue-400"
                    />
                    <tr className="bg-gray-50/90 dark:bg-gray-800/50 font-semibold">
                      <td className="px-4 py-3 font-sans text-gray-900 dark:text-gray-100">
                        {ui.row5YrNetTco}
                      </td>
                      {POWERTRAIN_ORDER.map(t => (
                        <td key={t} className={`px-4 py-3 text-right ${POWERTRAIN_STYLES[t].text}`}>
                          {formatMoney(outcome.data.vehicles[t].total5YrNetCostYuan)}
                        </td>
                      ))}
                    </tr>
                    <BreakdownRow
                      label={ui.rowEnergyPerKm}
                      vals={POWERTRAIN_ORDER.map(t =>
                        `${outcome.data.vehicles[t].energyCostPerKmYuan.toFixed(3)} ${ui.yuanUnit}/km`
                      )}
                    />
                    <BreakdownRow
                      label={ui.rowTcoPerKm}
                      vals={POWERTRAIN_ORDER.map(t => {
                        const v = outcome.data.vehicles[t].netCostPerKmYuan
                        return v !== null ? `${v.toFixed(3)} ${ui.yuanUnit}/km` : ui.naText
                      })}
                      bold
                    />
                  </tbody>
                </table>
              </div>

              {/* Per-km & 5-Year Visual Bars */}
              <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-800 space-y-3">
                <div className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                  {ui.perKmBarTitle}
                </div>
                <div className="space-y-2.5">
                  {(() => {
                    const maxCost = Math.max(
                      ...POWERTRAIN_ORDER.map(t => outcome.data.vehicles[t].total5YrNetCostYuan),
                      1
                    )
                    return POWERTRAIN_ORDER.map(t => {
                      const v = outcome.data.vehicles[t]
                      const pct = Math.max(4, Math.min(100, (v.total5YrNetCostYuan / maxCost) * 100))
                      const st = POWERTRAIN_STYLES[t]
                      return (
                        <div key={t} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                              {ui.powertrainNames[t]}
                            </span>
                            <span className="font-mono text-gray-600 dark:text-gray-300">
                              {formatMoney(v.total5YrNetCostYuan)} {ui.yuanUnit}
                              {v.netCostPerKmYuan !== null &&
                                ` (${v.netCostPerKmYuan.toFixed(3)} ${ui.yuanUnit}/km)`}
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${st.bar}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>
            </div>

            {/* 0–5 Year Cumulative Curve & Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                    <LineChart className="w-4 h-4 text-emerald-500" />
                    <h3>{ui.chartTitle}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {chartMode === 'cash' ? ui.chartSubtitleCash : ui.chartSubtitleNet}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setChartMode('cash')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                        chartMode === 'cash'
                          ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.chartModeCash}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('net')}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                        chartMode === 'net'
                          ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.chartModeNet}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                {POWERTRAIN_ORDER.map(t => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-3 h-0.5 inline-block rounded"
                      style={{ backgroundColor: POWERTRAIN_STYLES[t].stroke }}
                    />
                    <span className="text-gray-600 dark:text-gray-300">
                      {ui.powertrainNames[t]}
                    </span>
                  </span>
                ))}
              </div>

              <ThreeWayCumulativeSvgChart
                series={outcome.data.yearlyCurve}
                mode={chartMode}
                yAxisLabel={ui.chartYAxisLabel}
                yearTick={ui.chartYearTick}
              />

              {/* 0-5 Year Table */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
                <div className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                  {ui.yearlyTableTitle}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">{ui.colYear}</th>
                        {POWERTRAIN_ORDER.map(t => (
                          <th key={t} className={`px-3 py-2 text-right font-medium ${POWERTRAIN_STYLES[t].text}`}>
                            {ui.powertrainShort[t]}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                      {outcome.data.yearlyCurve.map(pt => (
                        <tr key={pt.year} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                          <td className="px-3 py-2 font-sans text-gray-700 dark:text-gray-300">
                            {ui.chartYearTick(pt.year)}
                          </td>
                          <td className="px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">
                            {formatMoney(
                              chartMode === 'cash' ? pt.bevCumulativeCashYuan : pt.bevNetHoldingYuan
                            )}
                          </td>
                          <td className="px-3 py-2 text-right text-indigo-600 dark:text-indigo-400">
                            {formatMoney(
                              chartMode === 'cash'
                                ? pt.phevCumulativeCashYuan
                                : pt.phevNetHoldingYuan
                            )}
                          </td>
                          <td className="px-3 py-2 text-right text-orange-600 dark:text-orange-400">
                            {formatMoney(
                              chartMode === 'cash' ? pt.iceCumulativeCashYuan : pt.iceNetHoldingYuan
                            )}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-gray-50/80 dark:bg-gray-800/40 font-semibold">
                        <td className="px-3 py-2 font-sans text-gray-900 dark:text-gray-100">
                          {ui.rowFinalNetTco}
                        </td>
                        {POWERTRAIN_ORDER.map(t => (
                          <td key={t} className={`px-3 py-2 text-right ${POWERTRAIN_STYLES[t].text}`}>
                            {formatMoney(outcome.data.vehicles[t].total5YrNetCostYuan)}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Annual Mileage Sensitivity Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-2 font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  <Gauge className="w-4 h-4 text-blue-500" />
                  <h3>{ui.sensitivityTitle}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.sensitivitySubtitle}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colTier}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colTotal5YrKm}</th>
                      <th className="px-4 py-2.5 text-right font-medium text-emerald-600 dark:text-emerald-400">
                        {ui.powertrainShort.bev}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium text-indigo-600 dark:text-indigo-400">
                        {ui.powertrainShort.phev}
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium text-orange-600 dark:text-orange-400">
                        {ui.powertrainShort.ice}
                      </th>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colRanking}</th>
                      <th className="px-4 py-2.5 text-center font-medium">{ui.colWinner}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colBevVsIce}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    {outcome.data.sensitivityRows.map(row => {
                      const isCurrent = Math.abs(row.annualMileageKm - outcome.data.annualMileageKm) < 1
                      return (
                        <tr
                          key={row.tier}
                          className={
                            isCurrent
                              ? 'bg-blue-50/50 dark:bg-blue-950/20'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="px-4 py-2.5 font-sans font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                            {ui.tierLabels[row.tier]}
                          </td>
                          <td className="px-4 py-2.5 text-right text-gray-600 dark:text-gray-300">
                            {formatKm(row.fiveYearTotalKm)} km
                          </td>
                          <td className="px-4 py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                            {formatWan(row.bev5YrNetCostYuan)}w
                          </td>
                          <td className="px-4 py-2.5 text-right text-indigo-600 dark:text-indigo-400">
                            {formatWan(row.phev5YrNetCostYuan)}w
                          </td>
                          <td className="px-4 py-2.5 text-right text-orange-600 dark:text-orange-400">
                            {formatWan(row.ice5YrNetCostYuan)}w
                          </td>
                          <td className="px-4 py-2.5 font-sans text-xs whitespace-nowrap">
                            {row.ranking.map(t => ui.powertrainShort[t]).join(' < ')}
                          </td>
                          <td className="px-4 py-2.5 text-center font-sans">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                                POWERTRAIN_STYLES[row.winner].badge
                              }`}
                            >
                              {ui.powertrainShort[row.winner]}
                            </span>
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right font-sans text-xs whitespace-nowrap ${
                              row.bevVsIceDiffYuan >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-orange-600 dark:text-orange-400'
                            }`}
                          >
                            {row.bevVsIceDiffYuan >= 0
                              ? ui.bevSaves(formatMoney(row.bevVsIceDiffYuan))
                              : ui.iceSaves(formatMoney(Math.abs(row.bevVsIceDiffYuan)))}
                          </td>
                        </tr>
                      )
                    })}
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

function NumberField({
  label,
  value,
  onChange,
  step = '1',
  min = '0',
  max,
  hint,
}: {
  label: string
  value: string
  onChange: (val: string) => void
  step?: string
  min?: string
  max?: string
  hint?: string
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
        {label}
      </label>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
      />
      {hint && <span className="mt-0.5 block text-[11px] text-gray-400">{hint}</span>}
    </div>
  )
}

function BreakdownRow({
  label,
  vals,
  bold,
  accent,
}: {
  label: string
  vals: string[]
  bold?: boolean
  accent?: string
}) {
  return (
    <tr className={bold ? 'bg-gray-50/50 dark:bg-gray-800/30 font-semibold' : ''}>
      <td className="px-4 py-2 font-sans text-gray-700 dark:text-gray-300">{label}</td>
      {vals.map((v, idx) => (
        <td key={idx} className={`px-4 py-2 text-right ${accent ?? 'text-gray-800 dark:text-gray-200'}`}>
          {v}
        </td>
      ))}
    </tr>
  )
}

function ThreeWayCumulativeSvgChart({
  series,
  mode,
  yAxisLabel,
  yearTick,
}: {
  series: YearlyCostPoint[]
  mode: 'cash' | 'net'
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

  const getVals = (pt: YearlyCostPoint) =>
    mode === 'cash'
      ? [
          pt.bevCumulativeCashYuan / 10_000,
          pt.phevCumulativeCashYuan / 10_000,
          pt.iceCumulativeCashYuan / 10_000,
        ]
      : [
          pt.bevNetHoldingYuan / 10_000,
          pt.phevNetHoldingYuan / 10_000,
          pt.iceNetHoldingYuan / 10_000,
        ]

  const allValuesWan = series.flatMap(getVals)
  const rawMin = Math.min(...allValuesWan, 0)
  const rawMax = Math.max(...allValuesWan, 1)
  const yMin = rawMin < 0 ? Math.floor(rawMin * 2) / 2 : 0
  const yMax = Math.ceil(rawMax * 1.08 * 2) / 2
  const span = Math.max(0.5, yMax - yMin)

  const toY = (valWan: number) => padTop + ((yMax - valWan) / span) * innerH
  const toX = (year: number) => padLeft + (year / HOLDING_YEARS) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    ratio => Math.round((yMin + ratio * span) * 100) / 100
  )

  const bevPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(getVals(s)[0]).toFixed(1)}`)
    .join(' ')
  const phevPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(getVals(s)[1]).toFixed(1)}`)
    .join(' ')
  const icePoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(getVals(s)[2]).toFixed(1)}`)
    .join(' ')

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

        {series.map(s => (
          <text
            key={s.year}
            x={toX(s.year)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearTick(s.year)}
          </text>
        ))}

        <polyline
          fill="none"
          stroke={POWERTRAIN_STYLES.bev.stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={bevPoints}
        />
        <polyline
          fill="none"
          stroke={POWERTRAIN_STYLES.phev.stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={phevPoints}
        />
        <polyline
          fill="none"
          stroke={POWERTRAIN_STYLES.ice.stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={icePoints}
        />

        {series.map(s => {
          const [b, p, ic] = getVals(s)
          const x = toX(s.year)
          return (
            <g key={s.year}>
              <circle cx={x} cy={toY(b)} r={3.5} fill={POWERTRAIN_STYLES.bev.stroke} />
              <circle cx={x} cy={toY(p)} r={3.5} fill={POWERTRAIN_STYLES.phev.stroke} />
              <circle cx={x} cy={toY(ic)} r={3.5} fill={POWERTRAIN_STYLES.ice.stroke} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
