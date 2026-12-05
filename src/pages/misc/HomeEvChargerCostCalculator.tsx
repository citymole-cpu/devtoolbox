import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CHARGER_TYPE_META,
  CHARGER_TYPE_ORDER,
  HOME_EV_SCENARIO_PRESETS,
  calculateHomeEvChargerCost,
  type ChargerType,
  type HomeEvChargerErrorCode,
  type HomeEvChargerRawInput,
  type ParkingType,
  type PaybackStatus,
  type YearlyCostPoint,
} from '../../lib/homeEvChargerCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BatteryCharging,
  Car,
  CheckCircle2,
  Coins,
  Fuel,
  Info,
  LineChart,
  PlugZap,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react'

const DEFAULT_RAW = HOME_EV_SCENARIO_PRESETS[0].raw

const MILEAGE_CHIPS = ['5000', '10000', '15000', '20000', '30000']
const TOU_SHARE_CHIPS = [
  { id: '100-0-0', valley: '100', flat: '0', peak: '0' },
  { id: '80-15-5', valley: '80', flat: '15', peak: '5' },
  { id: '50-30-20', valley: '50', flat: '30', peak: '20' },
  { id: '20-40-40', valley: '20', flat: '40', peak: '40' },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  if (Math.abs(value) < 0.005) return '0.00'
  const abs = formatMoney(Math.abs(value))
  return value > 0 ? `+${abs}` : `-${abs}`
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

  investmentCardTitle: string
  chargerTypeLabel: string
  chargerTypeNames: Record<ChargerType, string>
  chargerTypeHints: Record<ChargerType, string>
  applyRefPriceBtn: (price: number) => string
  chargerCostLabel: string
  capacityUpgradeLabel: string
  capacityUpgradeYes: string
  capacityUpgradeNo: string
  upgradeCostLabel: string
  parkingTypeLabel: string
  parkingOwned: string
  parkingRented: string
  parkingRentLabel: string
  parkingRentHint: string
  coordinationFeeLabel: string
  subsidyLabel: string

  usageCardTitle: string
  annualMileageLabel: string
  evConsumptionLabel: string
  touPriceTitle: string
  valleyLabel: string
  flatLabel: string
  peakLabel: string
  priceUnit: string
  shareUnit: string
  shareSumLabel: string
  touPresetsLabel: string
  touPresetLabels: Record<string, string>
  publicFastPriceLabel: string
  fuelConsumptionLabel: string
  fuelPriceLabel: string

  kpiNetInvestment: string
  kpiGrossAndSubsidy: (gross: string, subsidy: string) => string
  kpiHomeAnnual: string
  kpiHomeElecDetail: (elec: string, rent: string, avgPrice: string) => string
  kpiPaybackPublic: string
  kpiBreakevenMileage: (cumKm: string, annualKm5y: string) => string
  kpiFiveYearSavings: string
  kpiFiveYearVsFuel: (fuelSaved: string) => string

  paybackImmediate: string
  paybackNever: string
  paybackMonths: (months: number) => string
  paybackStatusLabels: Record<PaybackStatus, string>

  comparisonTitle: string
  modeHome: string
  modePublic: string
  modeFuel: string
  colMode: string
  colCostPerKm: string
  colAnnualEnergy: string
  colAnnualRent: string
  colAnnualTotal: string
  colAnnualSavedVsFuel: string
  colFiveYearTotal: string
  bestAnnualBadge: string
  bestFiveYearBadge: string
  publicVsFuelBannerOk: (saved: string, pct: string) => string
  publicVsFuelBannerWarn: string

  chartTitle: string
  chartSubtitle: string
  yearLabel: (y: number) => string
  colYear: string
  colHomeCum: string
  colPublicCum: string
  colFuelCum: string
  colNetSavedVsPublic: string
  colNetSavedVsFuel: string

  sensitivityTitle: string
  sensitivitySubtitle: string
  colValleyShare: string
  colFlatPeakShare: string
  colWeightedPrice: string
  colHomeElec: string
  colAnnualSavedVsPublic: string
  colPaybackMonths: string
  colFiveYearNetSaved: string
  currentTag: string

  adviceTitle: string
  adviceFastPayback: (months: number) => string
  adviceSlowPayback: (monthsText: string) => string
  adviceValleyBoost: (monthsZero: string, monthsHundred: string) => string
  adviceRentedSpot: string
  adviceOwnedSpot: string
  advicePublicVsFuel: (saved: string) => string
  disclaimer: string

  errorTitle: string
  errors: Record<HomeEvChargerErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见安装与用车场景预设',
    presetLabels: {
      commute_7kw: '通勤 1.5万km (7kW 自有车位)',
      low_mileage_5k: '低里程 5000km + 增容 (回本 > 5年)',
      high_mileage_30k: '高里程 3万km (2年内回本)',
      with_subsidy: '含地方/车企补贴 ¥1,500',
      rented_spot: '租赁车位 ¥150/月 + 协调费',
    },
    resetBtn: '重置示例',
    clearBtn: '清空',
    copyReport: '复制测算报告',

    investmentCardTitle: '充电桩与一次性安装投入',
    chargerTypeLabel: '充电桩类型',
    chargerTypeNames: {
      '7kw': '7kW 交流慢充',
      '11kw': '11kW 交流桩',
      '21kw': '21kW 兼容桩',
    },
    chargerTypeHints: {
      '7kw': '220V 单相电表，家用最普及，60kWh 约 8.5–9.5h 充满',
      '11kw': '380V 三相电表，适合支持 11kW 交流充的车型，约 5.5–6.5h',
      '21kw': '380V 三相电表，向下兼容 7/11kW，约 3–5.5h',
    },
    applyRefPriceBtn: price => `填入参考价 ¥${price}`,
    chargerCostLabel: '桩体与安装总费用 (¥)',
    capacityUpgradeLabel: '是否需要电表增容',
    capacityUpgradeYes: '需要增容',
    capacityUpgradeNo: '无需增容',
    upgradeCostLabel: '电表增容费用 (¥)',
    parkingTypeLabel: '车位情况',
    parkingOwned: '自有车位',
    parkingRented: '租赁车位',
    parkingRentLabel: '租赁车位月租 (¥/月)',
    parkingRentHint: '计入家充年总成本；若无论装桩与否都已租固定车位可填 0',
    coordinationFeeLabel: '物业协调/开孔等一次性费 (¥)',
    subsidyLabel: '政府/车企装桩补贴 (¥)',

    usageCardTitle: '行驶里程、峰谷电价与对比基准',
    annualMileageLabel: '年均行驶里程 (km)',
    evConsumptionLabel: '百公里电耗 (kWh/100km)',
    touPriceTitle: '峰谷分时电价与充电占比',
    valleyLabel: '谷电',
    flatLabel: '平电',
    peakLabel: '峰电',
    priceUnit: '¥/kWh',
    shareUnit: '%',
    shareSumLabel: '占比合计',
    touPresetsLabel: '快捷占比',
    touPresetLabels: {
      '100-0-0': '全谷电 100%',
      '80-15-5': '夜间主力 80/15/5',
      '50-30-20': '混合 50/30/20',
      '20-40-40': '白天较多 20/40/40',
    },
    publicFastPriceLabel: '公共快充单价 (¥/kWh)',
    fuelConsumptionLabel: '原燃油车百公里油耗 (L/100km)',
    fuelPriceLabel: '汽油单价 (¥/L)',

    kpiNetInvestment: '装桩净投入（扣补贴后）',
    kpiGrossAndSubsidy: (gross, subsidy) => `总投入 ¥${gross} - 补贴 ¥${subsidy}`,
    kpiHomeAnnual: '家充年均总成本',
    kpiHomeElecDetail: (elec, rent, avgPrice) =>
      `年电费 ¥${elec}${rent !== '0.00' ? ` + 车位年租 ¥${rent}` : ''} · 加权 ¥${avgPrice}/kWh`,
    kpiPaybackPublic: '回本周期（对比公共快充）',
    kpiBreakevenMileage: (cumKm, annualKm5y) =>
      `累计回本 ${cumKm} km · 5年回本年里程 ≥ ${annualKm5y} km`,
    kpiFiveYearSavings: '5 年累计净省（vs 公共快充）',
    kpiFiveYearVsFuel: fuelSaved => `对比原燃油车 5 年净省 ¥${fuelSaved}`,

    paybackImmediate: '立即可省 (0 个月)',
    paybackNever: '无法回本',
    paybackMonths: months => `${months.toFixed(1)} 个月 (${(months / 12).toFixed(2)} 年)`,
    paybackStatusLabels: {
      immediate: '零净投入 · 立省',
      within_5y: '5 年内可回本',
      beyond_5y: '回本超过 5 年',
      never: '当前参数下无法回本',
    },

    comparisonTitle: '三种方式单公里与年度 / 5 年成本对比',
    modeHome: '家用充电桩',
    modePublic: '公共快充',
    modeFuel: '原燃油车',
    colMode: '补能方式',
    colCostPerKm: '单公里能耗',
    colAnnualEnergy: '年电费 / 油费',
    colAnnualRent: '车位年租',
    colAnnualTotal: '年总使用成本',
    colAnnualSavedVsFuel: '较燃油年省',
    colFiveYearTotal: '5 年累计总成本',
    bestAnnualBadge: '年成本最低',
    bestFiveYearBadge: '5年最划算',
    publicVsFuelBannerOk: (saved, pct) =>
      `即便不装家充，仅用公共快充也比燃油车每年节省 ¥${saved}（约省 ${pct}%）。`,
    publicVsFuelBannerWarn:
      '当前公共快充单价或电耗较高，公共快充能耗成本已接近或高于燃油车。',

    chartTitle: '5 年累计总成本曲线（含装桩净投入）',
    chartSubtitle: '当家用充电桩曲线向下穿越公共快充/燃油曲线时，即达到回本临界点',
    yearLabel: y => `第${y}年`,
    colYear: '年份',
    colHomeCum: '家充累计 (含桩)',
    colPublicCum: '公共快充累计',
    colFuelCum: '燃油车累计',
    colNetSavedVsPublic: '家充较快充净省',
    colNetSavedVsFuel: '家充较燃油净省',

    sensitivityTitle: '谷电占比敏感度分析（对比公共快充）',
    sensitivitySubtitle: '保持总里程与电价不变，观察夜间谷电占比从 0% 提升至 100% 对年电费和回本周期的影响',
    colValleyShare: '谷电占比',
    colFlatPeakShare: '平 / 峰占比',
    colWeightedPrice: '家充加权电价',
    colHomeElec: '家充年电费',
    colAnnualSavedVsPublic: '较快充年省',
    colPaybackMonths: '回本周期',
    colFiveYearNetSaved: '5 年净节省',
    currentTag: '当前附近',

    adviceTitle: '安装决策与省钱建议',
    adviceFastPayback: months =>
      `高里程/低投入优势明显：仅需约 ${months.toFixed(1)} 个月即可收回装桩净投入，家用充电桩长期性价比极高。`,
    adviceSlowPayback: monthsText =>
      `年里程偏低或车位租金/增容成本较高，回本周期较长（${monthsText}）。若每年行驶不足 5 年回本临界里程，可先对比随车充或附近错峰公共快充。`,
    adviceValleyBoost: (monthsZero, monthsHundred) =>
      `善用谷电预约充电：将谷电占比从 0% 提升到 100%，回本周期可从 ${monthsZero} 优化至 ${monthsHundred}，大幅压低单公里电费。`,
    adviceRentedSpot:
      '租赁车位特别提醒：施工前务必与物业及车位业主书面确认允许安装充电桩、租期稳定性，以及退租时的拆桩复原或转租转让条款，避免中途违约无法回本。',
    adviceOwnedSpot:
      '自有车位安装建议：优先向供电局申请独立新能源电表（通常免收基础报装费），并对比车企赠送桩与第三方合规桩的布线米数报价。',
    advicePublicVsFuel: saved =>
      `电车基线优势：当前公共快充相比原燃油车每年仍节省 ¥${saved}，安装家充可在此基础上进一步扩大省钱幅度。`,
    disclaimer:
      '说明：各省市居民分时电价、阶梯电价、电网增容政策、冬季续航衰减及油价波动均存在差异，本测算按稳态均值估算，实际电价请以当地电网与物业收费为准，结果仅供参考。',

    errorTitle: '输入参数有误，请检查以下项目：',
    errors: {
      empty_charger_cost: '请填写桩体与安装费用',
      invalid_charger_cost: '桩体与安装费用格式无效',
      charger_cost_out_of_range: '桩体与安装费用需在 0–200,000 元之间',
      empty_upgrade_cost: '请填写电表增容费用',
      invalid_upgrade_cost: '电表增容费用格式无效',
      upgrade_cost_out_of_range: '电表增容费用需在 0–100,000 元之间',
      empty_parking_rent: '请填写租赁车位月租',
      invalid_parking_rent: '租赁车位月租格式无效',
      parking_rent_out_of_range: '租赁车位月租需在 0–50,000 元之间',
      invalid_coordination_fee: '物业协调费格式无效',
      coordination_fee_out_of_range: '物业协调费需在 0–100,000 元之间',
      invalid_subsidy: '补贴金额格式无效',
      subsidy_out_of_range: '补贴金额需在 0–200,000 元之间',
      empty_annual_mileage: '请填写年均行驶里程',
      invalid_annual_mileage: '年均行驶里程格式无效',
      annual_mileage_out_of_range: '年均行驶里程需在 0–500,000 km 之间',
      empty_ev_consumption: '请填写百公里电耗',
      invalid_ev_consumption: '百公里电耗格式无效',
      ev_consumption_out_of_range: '百公里电耗需在 0–100 kWh/100km 之间（大于 0）',
      empty_valley_price: '请填写谷电单价',
      invalid_valley_price: '谷电单价格式无效',
      valley_price_out_of_range: '谷电单价需在 0–50 元/kWh 之间',
      empty_flat_price: '请填写平电单价',
      invalid_flat_price: '平电单价格式无效',
      flat_price_out_of_range: '平电单价需在 0–50 元/kWh 之间',
      empty_peak_price: '请填写峰电单价',
      invalid_peak_price: '峰电单价格式无效',
      peak_price_out_of_range: '峰电单价需在 0–50 元/kWh 之间',
      empty_share: '请填写完整的谷/平/峰电占比',
      invalid_share: '谷/平/峰电占比格式无效',
      share_out_of_range: '谷/平/峰各项占比需在 0–100% 之间',
      share_sum_not_100: '谷电、平电、峰电三项占比之和必须等于 100%',
      empty_public_price: '请填写公共快充单价',
      invalid_public_price: '公共快充单价格式无效',
      public_price_out_of_range: '公共快充单价需在 0–50 元/kWh 之间',
      empty_fuel_consumption: '请填写原燃油车百公里油耗',
      invalid_fuel_consumption: '百公里油耗格式无效',
      fuel_consumption_out_of_range: '百公里油耗需在 0–100 L/100km 之间（大于 0）',
      empty_fuel_price: '请填写油价',
      invalid_fuel_price: '油价格式无效',
      fuel_price_out_of_range: '油价需在 0–50 元/L 之间',
    },
  },
  'en-US': {
    presetsTitle: 'Common Installation & Driving Scenarios',
    presetLabels: {
      commute_7kw: 'Commute 15k km (7kW Owned Spot)',
      low_mileage_5k: 'Low Mileage 5k km + Upgrade (>5y Payback)',
      high_mileage_30k: 'High Mileage 30k km (<2y Payback)',
      with_subsidy: 'With ¥1,500 Subsidy',
      rented_spot: 'Rented Spot ¥150/mo + Permit Fee',
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',

    investmentCardTitle: 'Charger Hardware & Installation Investment',
    chargerTypeLabel: 'Charger Type',
    chargerTypeNames: {
      '7kw': '7kW AC Slow',
      '11kw': '11kW 3-Phase AC',
      '21kw': '21kW Compatible AC',
    },
    chargerTypeHints: {
      '7kw': '220V single-phase, most common for home use, ~8.5–9.5h for 60kWh',
      '11kw': '380V 3-phase, for 11kW onboard-charger EVs, ~5.5–6.5h',
      '21kw': '380V 3-phase, backward compatible with 7/11kW, ~3–5.5h',
    },
    applyRefPriceBtn: price => `Use Ref ¥${price}`,
    chargerCostLabel: 'Charger & Installation Cost (¥)',
    capacityUpgradeLabel: 'Meter / Capacity Upgrade Needed',
    capacityUpgradeYes: 'Upgrade Needed',
    capacityUpgradeNo: 'No Upgrade',
    upgradeCostLabel: 'Capacity Upgrade Fee (¥)',
    parkingTypeLabel: 'Parking Spot Type',
    parkingOwned: 'Owned Spot',
    parkingRented: 'Rented Spot',
    parkingRentLabel: 'Monthly Spot Rent (¥/mo)',
    parkingRentHint: 'Added to home-charging annual cost; enter 0 if you rent the spot anyway',
    coordinationFeeLabel: 'Property Coordination / Permit Fee (¥)',
    subsidyLabel: 'Government / OEM Subsidy (¥)',

    usageCardTitle: 'Mileage, TOU Tariffs & Baseline Costs',
    annualMileageLabel: 'Annual Driving Mileage (km)',
    evConsumptionLabel: 'EV Consumption (kWh/100km)',
    touPriceTitle: 'Time-of-Use (TOU) Tariffs & Charging Share',
    valleyLabel: 'Off-Peak',
    flatLabel: 'Mid-Peak',
    peakLabel: 'Peak',
    priceUnit: '¥/kWh',
    shareUnit: '%',
    shareSumLabel: 'Total Share',
    touPresetsLabel: 'Quick Split',
    touPresetLabels: {
      '100-0-0': '100% Off-Peak',
      '80-15-5': 'Night 80/15/5',
      '50-30-20': 'Mixed 50/30/20',
      '20-40-40': 'Daytime 20/40/40',
    },
    publicFastPriceLabel: 'Public Fast Charging Price (¥/kWh)',
    fuelConsumptionLabel: 'Baseline ICE Fuel Consumption (L/100km)',
    fuelPriceLabel: 'Gasoline Price (¥/L)',

    kpiNetInvestment: 'Net Upfront Cost (After Subsidy)',
    kpiGrossAndSubsidy: (gross, subsidy) => `Gross ¥${gross} - Subsidy ¥${subsidy}`,
    kpiHomeAnnual: 'Home Charging Annual Total',
    kpiHomeElecDetail: (elec, rent, avgPrice) =>
      `Elec ¥${elec}${rent !== '0.00' ? ` + Rent ¥${rent}` : ''} · Avg ¥${avgPrice}/kWh`,
    kpiPaybackPublic: 'Payback Period (vs Public Fast)',
    kpiBreakevenMileage: (cumKm, annualKm5y) =>
      `Cum. Breakeven ${cumKm} km · 5Y Threshold ≥ ${annualKm5y} km/yr`,
    kpiFiveYearSavings: '5-Year Net Savings (vs Public Fast)',
    kpiFiveYearVsFuel: fuelSaved => `5-Year Net Savings vs Fuel Car: ¥${fuelSaved}`,

    paybackImmediate: 'Immediate (0 mo)',
    paybackNever: 'Never Pays Back',
    paybackMonths: months => `${months.toFixed(1)} mos (${(months / 12).toFixed(2)} yrs)`,
    paybackStatusLabels: {
      immediate: 'Zero Net Cost · Instant Savings',
      within_5y: 'Pays Back Within 5 Years',
      beyond_5y: 'Payback Exceeds 5 Years',
      never: 'Does Not Pay Back Under Current Inputs',
    },

    comparisonTitle: '3-Way Cost Comparison (Home vs Public Fast vs Fuel)',
    modeHome: 'Home Charger',
    modePublic: 'Public Fast',
    modeFuel: 'Fuel Car',
    colMode: 'Option',
    colCostPerKm: 'Energy / km',
    colAnnualEnergy: 'Annual Energy',
    colAnnualRent: 'Annual Spot Rent',
    colAnnualTotal: 'Annual Total',
    colAnnualSavedVsFuel: 'Annual Saved vs Fuel',
    colFiveYearTotal: '5-Year Total Cost',
    bestAnnualBadge: 'Lowest Annual',
    bestFiveYearBadge: 'Lowest 5Y',
    publicVsFuelBannerOk: (saved, pct) =>
      `Even without a home charger, public fast charging still saves ¥${saved}/yr (${pct}%) compared to the fuel car.`,
    publicVsFuelBannerWarn:
      'At the current public fast-charging tariff and consumption, public charging costs near or above the fuel car.',

    chartTitle: '5-Year Cumulative Cost Curve (Incl. Net Charger Cost)',
    chartSubtitle: 'Payback occurs where the Home Charger line crosses below the Public Fast / Fuel lines',
    yearLabel: y => `Y${y}`,
    colYear: 'Year',
    colHomeCum: 'Home Cum. (incl. setup)',
    colPublicCum: 'Public Fast Cum.',
    colFuelCum: 'Fuel Car Cum.',
    colNetSavedVsPublic: 'Net Saved vs Public',
    colNetSavedVsFuel: 'Net Saved vs Fuel',

    sensitivityTitle: 'Off-Peak Share Sensitivity (vs Public Fast)',
    sensitivitySubtitle: 'Impact of increasing off-peak charging share from 0% to 100% on annual electricity and payback',
    colValleyShare: 'Off-Peak Share',
    colFlatPeakShare: 'Mid / Peak',
    colWeightedPrice: 'Weighted Rate',
    colHomeElec: 'Home Elec / yr',
    colAnnualSavedVsPublic: 'Saved vs Public / yr',
    colPaybackMonths: 'Payback',
    colFiveYearNetSaved: '5Y Net Saved',
    currentTag: 'Current',

    adviceTitle: 'Recommendations & Caveats',
    adviceFastPayback: months =>
      `Strong ROI: Net installation cost pays back in ~${months.toFixed(1)} months thanks to high mileage and/or low net setup cost.`,
    adviceSlowPayback: monthsText =>
      `Long payback (${monthsText}) due to low mileage or high parking/upgrade costs. If annual mileage is below the 5-year breakeven threshold, public fast charging may be cheaper over 5 years.`,
    adviceValleyBoost: (monthsZero, monthsHundred) =>
      `Schedule off-peak charging: raising off-peak share from 0% to 100% cuts payback from ${monthsZero} to ${monthsHundred}.`,
    adviceRentedSpot:
      'Rented Spot Warning: Secure written property approval, verify lease stability, and clarify charger removal or transfer terms before installation.',
    adviceOwnedSpot:
      'Owned Spot Tip: Apply for a dedicated EV utility meter to access residential TOU off-peak rates and minimize wiring distance.',
    advicePublicVsFuel: saved =>
      `EV Baseline Advantage: Public fast charging already saves ¥${saved}/yr over fuel; a home charger widens those savings further.`,
    disclaimer:
      'Note: Local utility TOU rates, tiered pricing, meter upgrade policies, seasonal EV consumption, and fuel prices vary. Results are for reference only—verify actual utility and property fees locally.',

    errorTitle: 'Please check the following inputs:',
    errors: {
      empty_charger_cost: 'Please enter charger and installation cost',
      invalid_charger_cost: 'Invalid charger and installation cost',
      charger_cost_out_of_range: 'Charger cost must be between 0 and 200,000',
      empty_upgrade_cost: 'Please enter meter capacity upgrade fee',
      invalid_upgrade_cost: 'Invalid meter capacity upgrade fee',
      upgrade_cost_out_of_range: 'Upgrade fee must be between 0 and 100,000',
      empty_parking_rent: 'Please enter monthly parking rent',
      invalid_parking_rent: 'Invalid monthly parking rent',
      parking_rent_out_of_range: 'Monthly parking rent must be between 0 and 50,000',
      invalid_coordination_fee: 'Invalid property coordination fee',
      coordination_fee_out_of_range: 'Coordination fee must be between 0 and 100,000',
      invalid_subsidy: 'Invalid subsidy amount',
      subsidy_out_of_range: 'Subsidy must be between 0 and 200,000',
      empty_annual_mileage: 'Please enter annual mileage',
      invalid_annual_mileage: 'Invalid annual mileage',
      annual_mileage_out_of_range: 'Annual mileage must be between 0 and 500,000 km',
      empty_ev_consumption: 'Please enter EV consumption per 100km',
      invalid_ev_consumption: 'Invalid EV consumption',
      ev_consumption_out_of_range: 'EV consumption must be > 0 and ≤ 100 kWh/100km',
      empty_valley_price: 'Please enter off-peak electricity price',
      invalid_valley_price: 'Invalid off-peak price',
      valley_price_out_of_range: 'Off-peak price must be between 0 and 50',
      empty_flat_price: 'Please enter mid-peak electricity price',
      invalid_flat_price: 'Invalid mid-peak price',
      flat_price_out_of_range: 'Mid-peak price must be between 0 and 50',
      empty_peak_price: 'Please enter peak electricity price',
      invalid_peak_price: 'Invalid peak price',
      peak_price_out_of_range: 'Peak price must be between 0 and 50',
      empty_share: 'Please enter all TOU percentage shares',
      invalid_share: 'Invalid TOU percentage share',
      share_out_of_range: 'Each TOU share must be between 0% and 100%',
      share_sum_not_100: 'Off-peak, mid-peak, and peak shares must sum to 100%',
      empty_public_price: 'Please enter public fast charging price',
      invalid_public_price: 'Invalid public fast charging price',
      public_price_out_of_range: 'Public fast charging price must be between 0 and 50',
      empty_fuel_consumption: 'Please enter fuel consumption per 100km',
      invalid_fuel_consumption: 'Invalid fuel consumption',
      fuel_consumption_out_of_range: 'Fuel consumption must be > 0 and ≤ 100 L/100km',
      empty_fuel_price: 'Please enter gasoline price',
      invalid_fuel_price: 'Invalid gasoline price',
      fuel_price_out_of_range: 'Gasoline price must be between 0 and 50',
    },
  },
  'ja-JP': {
    presetsTitle: '代表的な設置・走行シナリオ',
    presetLabels: {
      commute_7kw: '通勤 1.5万km (7kW 自宅所有)',
      low_mileage_5k: '低走行 5000km + 増設 (回収 > 5年)',
      high_mileage_30k: '多走行 3万km (2年以内回収)',
      with_subsidy: '補助金 ¥1,500 適用',
      rented_spot: '月極駐車場 ¥150/月 + 調整費',
    },
    resetBtn: 'リセット',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',

    investmentCardTitle: '充電器本体・設置初期費用',
    chargerTypeLabel: '充電器タイプ',
    chargerTypeNames: {
      '7kw': '7kW 普通充電',
      '11kw': '11kW 三相交流',
      '21kw': '21kW 互換交流',
    },
    chargerTypeHints: {
      '7kw': '単相220V、家庭用定番。60kWh を約 8.5–9.5 時間で満充電',
      '11kw': '三相380V、11kW車載充電器対応車種向け、約 5.5–6.5 時間',
      '21kw': '三相380V、7/11kW下位互換あり、約 3–5.5 時間',
    },
    applyRefPriceBtn: price => `参考価格 ¥${price}`,
    chargerCostLabel: '本体・設置工事費 (¥)',
    capacityUpgradeLabel: '電力契約容量の増設',
    capacityUpgradeYes: '増設が必要',
    capacityUpgradeNo: '増設不要',
    upgradeCostLabel: '容量増設費用 (¥)',
    parkingTypeLabel: '駐車スペース種別',
    parkingOwned: '所有区画',
    parkingRented: '賃貸駐車場',
    parkingRentLabel: '駐車場月額賃料 (¥/月)',
    parkingRentHint: '自宅充電の年間コストに加算（設置有無に関わらず借りる場合は 0）',
    coordinationFeeLabel: '管理組合調整・許可等一時費用 (¥)',
    subsidyLabel: '補助金・メーカー支援額 (¥)',

    usageCardTitle: '年間走行距離・時間帯別電気料金・比較基準',
    annualMileageLabel: '年間走行距離 (km)',
    evConsumptionLabel: 'EV電費 (kWh/100km)',
    touPriceTitle: '時間帯別単価と充電割合',
    valleyLabel: '夜間(谷)',
    flatLabel: '通常(平)',
    peakLabel: 'ピーク(峰)',
    priceUnit: '¥/kWh',
    shareUnit: '%',
    shareSumLabel: '割合合計',
    touPresetsLabel: '割合プリセット',
    touPresetLabels: {
      '100-0-0': '夜間100%',
      '80-15-5': '夜間中心 80/15/5',
      '50-30-20': '混合 50/30/20',
      '20-40-40': '昼間多め 20/40/40',
    },
    publicFastPriceLabel: '公共急速充電単価 (¥/kWh)',
    fuelConsumptionLabel: '比較ガソリン車燃費 (L/100km)',
    fuelPriceLabel: 'ガソリン単価 (¥/L)',

    kpiNetInvestment: '実質初期投資額（補助金控除後）',
    kpiGrossAndSubsidy: (gross, subsidy) => `総投資 ¥${gross} - 補助金 ¥${subsidy}`,
    kpiHomeAnnual: '自宅充電 年間総コスト',
    kpiHomeElecDetail: (elec, rent, avgPrice) =>
      `電気代 ¥${elec}${rent !== '0.00' ? ` + 駐車料 ¥${rent}` : ''} · 加重 ¥${avgPrice}/kWh`,
    kpiPaybackPublic: '回収期間（公共急速充電比）',
    kpiBreakevenMileage: (cumKm, annualKm5y) =>
      `累計回収 ${cumKm} km · 5年回収基準 ≥ ${annualKm5y} km/年`,
    kpiFiveYearSavings: '5年間累計純節約（公共急速比）',
    kpiFiveYearVsFuel: fuelSaved => `ガソリン車比 5年累計純節約: ¥${fuelSaved}`,

    paybackImmediate: '即時回収 (0ヶ月)',
    paybackNever: '回収不可',
    paybackMonths: months => `${months.toFixed(1)} ヶ月 (${(months / 12).toFixed(2)} 年)`,
    paybackStatusLabels: {
      immediate: '実質負担ゼロ・即時節約',
      within_5y: '5年以内に回収可能',
      beyond_5y: '回収に5年以上',
      never: '現行条件では回収不可',
    },

    comparisonTitle: '3方式の単価・年間・5年コスト比較',
    modeHome: '自宅充電器',
    modePublic: '公共急速充電',
    modeFuel: 'ガソリン車',
    colMode: '充電・給油方式',
    colCostPerKm: '1kmあたり',
    colAnnualEnergy: '年間電気/燃料代',
    colAnnualRent: '年間駐車料',
    colAnnualTotal: '年間総コスト',
    colAnnualSavedVsFuel: 'ガソリン比年間節約',
    colFiveYearTotal: '5年累計総コスト',
    bestAnnualBadge: '年間最安',
    bestFiveYearBadge: '5年最安',
    publicVsFuelBannerOk: (saved, pct) =>
      `自宅充電器なしでも、公共急速充電のみでガソリン車より年間 ¥${saved}（約 ${pct}%）節約できます。`,
    publicVsFuelBannerWarn:
      '現在の公共急速充電単価・電費では、公共充電のコストがガソリン車に近いか上回っています。',

    chartTitle: '5年間累計総コスト推移（初期投資込み）',
    chartSubtitle: '自宅充電器ラインが公共急速/ガソリン車ラインを下回った時点が損益分岐点です',
    yearLabel: y => `${y}年目`,
    colYear: '年次',
    colHomeCum: '自宅累計(初期込)',
    colPublicCum: '公共急速累計',
    colFuelCum: 'ガソリン累計',
    colNetSavedVsPublic: '公共比純節約',
    colNetSavedVsFuel: 'ガソリン比純節約',

    sensitivityTitle: '夜間(谷)電力割合の感度分析（公共急速比）',
    sensitivitySubtitle: '夜間割合を 0% から 100% に上げた場合の年間電気代と回収期間の変化',
    colValleyShare: '夜間割合',
    colFlatPeakShare: '通常 / ピーク',
    colWeightedPrice: '加重単価',
    colHomeElec: '年間電気代',
    colAnnualSavedVsPublic: '公共比年節約',
    colPaybackMonths: '回収期間',
    colFiveYearNetSaved: '5年純節約',
    currentTag: '現在値付近',

    adviceTitle: '設置判断と節約アドバイス',
    adviceFastPayback: months =>
      `高投資効率：約 ${months.toFixed(1)} ヶ月で初期投資を回収でき、自宅充電のメリットが非常に大きいです。`,
    adviceSlowPayback: monthsText =>
      `年間走行距離が少ないか駐車料・増設費が高いため回収が長期化します（${monthsText}）。5年回収基準距離未満なら公共急速充電との併用も検討してください。`,
    adviceValleyBoost: (monthsZero, monthsHundred) =>
      `タイマー充電活用：夜間電力割合を 0%→100% にすると、回収期間が ${monthsZero} から ${monthsHundred} へ短縮します。`,
    adviceRentedSpot:
      '賃貸駐車場の注意点：工事前に管理会社・オーナーから書面で設置許可を取得し、解約時の原状回復・撤去費用や契約継続条件を必ず確認してください。',
    adviceOwnedSpot:
      '所有区画のヒント：EV専用の時間帯別電力契約・独立メーターを申請し、配線距離を短く抑えることで回収を早められます。',
    advicePublicVsFuel: saved =>
      `EVの基本優位性：公共急速充電だけでもガソリン車より年間 ¥${saved} 安く、自宅充電導入でさらに節約幅が広がります。`,
    disclaimer:
      '注記：地域の電力料金体系、季節別の電費変動、燃料価格、管理規約により実際の費用は異なります。本試算は参考値としてご利用ください。',

    errorTitle: '入力値を確認してください：',
    errors: {
      empty_charger_cost: '充電器・設置費用を入力してください',
      invalid_charger_cost: '充電器・設置費用が無効です',
      charger_cost_out_of_range: '充電器・設置費用は 0〜200,000 の範囲で入力してください',
      empty_upgrade_cost: '増設費用を入力してください',
      invalid_upgrade_cost: '増設費用が無効です',
      upgrade_cost_out_of_range: '増設費用は 0〜100,000 の範囲で入力してください',
      empty_parking_rent: '駐車場月額を入力してください',
      invalid_parking_rent: '駐車場月額が無効です',
      parking_rent_out_of_range: '駐車場月額は 0〜50,000 の範囲で入力してください',
      invalid_coordination_fee: '管理調整費用が無効です',
      coordination_fee_out_of_range: '管理調整費用は 0〜100,000 の範囲で入力してください',
      invalid_subsidy: '補助金額が無効です',
      subsidy_out_of_range: '補助金額は 0〜200,000 の範囲で入力してください',
      empty_annual_mileage: '年間走行距離を入力してください',
      invalid_annual_mileage: '年間走行距離が無効です',
      annual_mileage_out_of_range: '年間走行距離は 0〜500,000 km の範囲で入力してください',
      empty_ev_consumption: '電費を入力してください',
      invalid_ev_consumption: '電費が無効です',
      ev_consumption_out_of_range: '電費は 0 より大きく 100 kWh/100km 以下にしてください',
      empty_valley_price: '夜間(谷)単価を入力してください',
      invalid_valley_price: '夜間(谷)単価が無効です',
      valley_price_out_of_range: '夜間(谷)単価は 0〜50 の範囲で入力してください',
      empty_flat_price: '通常(平)単価を入力してください',
      invalid_flat_price: '通常(平)単価が無効です',
      flat_price_out_of_range: '通常(平)単価は 0〜50 の範囲で入力してください',
      empty_peak_price: 'ピーク(峰)単価を入力してください',
      invalid_peak_price: 'ピーク(峰)単価が無効です',
      peak_price_out_of_range: 'ピーク(峰)単価は 0〜50 の範囲で入力してください',
      empty_share: '時間帯別割合をすべて入力してください',
      invalid_share: '時間帯別割合が無効です',
      share_out_of_range: '各割合は 0〜100% の範囲で入力してください',
      share_sum_not_100: '夜間・通常・ピークの合計割合は 100% である必要があります',
      empty_public_price: '公共急速充電単価を入力してください',
      invalid_public_price: '公共急速充電単価が無効です',
      public_price_out_of_range: '公共急速充電単価は 0〜50 の範囲で入力してください',
      empty_fuel_consumption: '燃費を入力してください',
      invalid_fuel_consumption: '燃費が無効です',
      fuel_consumption_out_of_range: '燃費は 0 より大きく 100 L/100km 以下にしてください',
      empty_fuel_price: 'ガソリン単価を入力してください',
      invalid_fuel_price: 'ガソリン単価が無効です',
      fuel_price_out_of_range: 'ガソリン単価は 0〜50 の範囲で入力してください',
    },
  },
}

function CumulativeCostChart({
  series,
  ui,
}: {
  series: YearlyCostPoint[]
  ui: UiCopy
}) {
  const width = 640
  const height = 250
  const padL = 62
  const padR = 24
  const padT = 20
  const padB = 34
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const maxY = Math.max(
    1,
    ...series.flatMap(p => [
      p.homeCumulativeYuan,
      p.publicCumulativeYuan,
      p.fuelCumulativeYuan,
    ])
  )

  const xFor = (idx: number) => padL + (idx / (series.length - 1)) * plotW
  const yFor = (val: number) => padT + plotH - (val / maxY) * plotH

  const buildPath = (getter: (p: YearlyCostPoint) => number) =>
    series
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)},${yFor(getter(p)).toFixed(1)}`)
      .join(' ')

  const homePath = buildPath(p => p.homeCumulativeYuan)
  const publicPath = buildPath(p => p.publicCumulativeYuan)
  const fuelPath = buildPath(p => p.fuelCumulativeYuan)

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
            {p.year === 0 ? '0' : ui.yearLabel(p.year)}
          </text>
        ))}

        <path
          d={fuelPath}
          fill="none"
          stroke="#f97316"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d={publicPath}
          fill="none"
          stroke="#3b82f6"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <path
          d={homePath}
          fill="none"
          stroke="#10b981"
          strokeWidth={3}
          strokeLinecap="round"
        />

        {series.map((p, idx) => (
          <g key={p.year}>
            <circle cx={xFor(idx)} cy={yFor(p.fuelCumulativeYuan)} r={3.5} fill="#f97316" />
            <circle cx={xFor(idx)} cy={yFor(p.publicCumulativeYuan)} r={3.5} fill="#3b82f6" />
            <circle cx={xFor(idx)} cy={yFor(p.homeCumulativeYuan)} r={4} fill="#10b981" />
          </g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-5 text-xs text-gray-600 dark:text-gray-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
          {ui.modeHome}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-blue-500 inline-block" />
          {ui.modePublic}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-orange-500 inline-block" />
          {ui.modeFuel}
        </span>
      </div>
    </div>
  )
}

export default function HomeEvChargerCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [raw, setRaw] = useState<HomeEvChargerRawInput>(DEFAULT_RAW)

  const updateField = <K extends keyof HomeEvChargerRawInput>(
    key: K,
    value: HomeEvChargerRawInput[K]
  ) => {
    setRaw(prev => ({ ...prev, [key]: value }))
  }

  const applyPreset = (presetRaw: HomeEvChargerRawInput) => {
    setRaw({ ...presetRaw })
  }

  const clearAll = () => {
    setRaw({
      chargerType: '7kw',
      chargerAndInstallCost: '',
      needsCapacityUpgrade: false,
      capacityUpgradeCost: '0',
      parkingType: 'owned',
      parkingMonthlyRent: '0',
      propertyCoordinationFee: '0',
      governmentSubsidy: '0',
      annualMileageKm: '',
      evConsumptionKwhPer100Km: '',
      valleyPrice: '',
      flatPrice: '',
      peakPrice: '',
      valleySharePct: '',
      flatSharePct: '',
      peakSharePct: '',
      publicFastPrice: '',
      fuelConsumptionLPer100Km: '',
      fuelPricePerLiter: '',
    })
  }

  const shareSum = useMemo(() => {
    const v = Number(raw.valleySharePct)
    const f = Number(raw.flatSharePct)
    const p = Number(raw.peakSharePct)
    if (!Number.isFinite(v) || !Number.isFinite(f) || !Number.isFinite(p)) return null
    return Math.round((v + f + p) * 100) / 100
  }, [raw.valleySharePct, raw.flatSharePct, raw.peakSharePct])

  const outcome = useMemo(() => calculateHomeEvChargerCost(raw), [raw])

  const formatPaybackText = (months: number | null): string => {
    if (months === null) return ui.paybackNever
    if (months === 0) return ui.paybackImmediate
    return ui.paybackMonths(months)
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return [
      `[${ui.chargerTypeNames[d.chargerType]}]`,
      `${ui.kpiNetInvestment}: ¥${formatMoney(d.netInitialInvestmentYuan)} (${ui.kpiGrossAndSubsidy(
        formatMoney(d.grossInitialInvestmentYuan),
        formatMoney(d.appliedSubsidyYuan)
      )})`,
      `${ui.modeHome}: ¥${formatMoney(d.homeAnnualTotalYuan)}/yr (Elec ¥${formatMoney(
        d.homeAnnualElectricityYuan
      )}/yr)`,
      `${ui.modePublic}: ¥${formatMoney(d.publicAnnualCostYuan)}/yr`,
      `${ui.modeFuel}: ¥${formatMoney(d.fuelAnnualCostYuan)}/yr`,
      `${ui.kpiPaybackPublic}: ${formatPaybackText(d.paybackMonthsVsPublic)}`,
      `${ui.kpiFiveYearSavings}: ¥${formatSignedMoney(d.fiveYearNetSavingsVsPublicYuan)}`,
      ui.disclaimer,
    ].join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_RAW)}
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
            {HOME_EV_SCENARIO_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.raw)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400 transition-colors"
              >
                {ui.presetLabels[p.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Input Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 1: Charger & Installation */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <PlugZap className="w-4 h-4 text-emerald-500" />
              <h2>{ui.investmentCardTitle}</h2>
            </div>

            {/* Charger Type */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.chargerTypeLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CHARGER_TYPE_ORDER.map(ct => {
                  const active = raw.chargerType === ct
                  return (
                    <button
                      key={ct}
                      type="button"
                      onClick={() => updateField('chargerType', ct)}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors text-left ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <div className="font-semibold">{ui.chargerTypeNames[ct]}</div>
                      <div className="text-[11px] opacity-75 font-mono">
                        {CHARGER_TYPE_META[ct].voltageSpec}
                      </div>
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                {ui.chargerTypeHints[raw.chargerType]}
              </p>
            </div>

            {/* Cost & Subsidy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.chargerCostLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        'chargerAndInstallCost',
                        String(CHARGER_TYPE_META[raw.chargerType].defaultCostYuan)
                      )
                    }
                    className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {ui.applyRefPriceBtn(CHARGER_TYPE_META[raw.chargerType].defaultCostYuan)}
                  </button>
                </div>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={raw.chargerAndInstallCost}
                  onChange={e => updateField('chargerAndInstallCost', e.target.value)}
                  placeholder="2800"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.subsidyLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={raw.governmentSubsidy}
                  onChange={e => updateField('governmentSubsidy', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            {/* Meter Capacity Upgrade */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.capacityUpgradeLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[false, true].map(need => (
                    <button
                      key={String(need)}
                      type="button"
                      onClick={() => updateField('needsCapacityUpgrade', need)}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                        raw.needsCapacityUpgrade === need
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {need ? ui.capacityUpgradeYes : ui.capacityUpgradeNo}
                    </button>
                  ))}
                </div>
              </div>

              {raw.needsCapacityUpgrade && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.upgradeCostLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={raw.capacityUpgradeCost}
                    onChange={e => updateField('capacityUpgradeCost', e.target.value)}
                    placeholder="1500"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              )}
            </div>

            {/* Parking Type & Coordination Fee */}
            <div className="space-y-3 pt-1 border-t border-gray-100 dark:border-gray-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.parkingTypeLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['owned', 'rented'] as ParkingType[]).map(pt => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => updateField('parkingType', pt)}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                          raw.parkingType === pt
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {pt === 'owned' ? ui.parkingOwned : ui.parkingRented}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.coordinationFeeLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={raw.propertyCoordinationFee}
                    onChange={e => updateField('propertyCoordinationFee', e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              {raw.parkingType === 'rented' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                    {ui.parkingRentLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    value={raw.parkingMonthlyRent}
                    onChange={e => updateField('parkingMonthlyRent', e.target.value)}
                    placeholder="150"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.parkingRentHint}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Mileage, TOU & Comparison Baselines */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <BatteryCharging className="w-4 h-4 text-blue-500" />
              <h2>{ui.usageCardTitle}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.annualMileageLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={raw.annualMileageKm}
                  onChange={e => updateField('annualMileageKm', e.target.value)}
                  placeholder="15000"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {MILEAGE_CHIPS.map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateField('annualMileageKm', m)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                        raw.annualMileageKm === m
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {Number(m) / 1000}k
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.evConsumptionLabel}
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={raw.evConsumptionKwhPer100Km}
                  onChange={e => updateField('evConsumptionKwhPer100Km', e.target.value)}
                  placeholder="15.0"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            {/* TOU Electricity Tariffs */}
            <div className="rounded-lg bg-gray-50 dark:bg-gray-950/60 border border-gray-200 dark:border-gray-800 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                  {ui.touPriceTitle}
                </span>
                <span
                  className={`text-xs font-mono ${
                    shareSum !== null && Math.abs(shareSum - 100) <= 0.05
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400 font-semibold'
                  }`}
                >
                  {ui.shareSumLabel}: {shareSum ?? '--'}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="block text-gray-500 dark:text-gray-400 mb-1">
                    {ui.valleyLabel} ({ui.priceUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={raw.valleyPrice}
                    onChange={e => updateField('valleyPrice', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 dark:text-gray-400 mb-1">
                    {ui.flatLabel} ({ui.priceUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={raw.flatPrice}
                    onChange={e => updateField('flatPrice', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 dark:text-gray-400 mb-1">
                    {ui.peakLabel} ({ui.priceUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={raw.peakPrice}
                    onChange={e => updateField('peakPrice', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-gray-500 dark:text-gray-400 mb-1">
                    {ui.valleyLabel} ({ui.shareUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={raw.valleySharePct}
                    onChange={e => updateField('valleySharePct', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 dark:text-gray-400 mb-1">
                    {ui.flatLabel} ({ui.shareUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={raw.flatSharePct}
                    onChange={e => updateField('flatSharePct', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 dark:text-gray-400 mb-1">
                    {ui.peakLabel} ({ui.shareUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={raw.peakSharePct}
                    onChange={e => updateField('peakSharePct', e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-gray-500 dark:text-gray-400 mr-1">
                  {ui.touPresetsLabel}:
                </span>
                {TOU_SHARE_CHIPS.map(chip => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() =>
                      setRaw(prev => ({
                        ...prev,
                        valleySharePct: chip.valley,
                        flatSharePct: chip.flat,
                        peakSharePct: chip.peak,
                      }))
                    }
                    className="px-2 py-0.5 rounded text-[11px] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-blue-400"
                  >
                    {ui.touPresetLabels[chip.id]}
                  </button>
                ))}
              </div>
            </div>

            {/* Public Fast Charge & Fuel Car */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.publicFastPriceLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.05"
                  value={raw.publicFastPrice}
                  onChange={e => updateField('publicFastPrice', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.fuelConsumptionLabel}
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={raw.fuelConsumptionLPer100Km}
                  onChange={e => updateField('fuelConsumptionLPer100Km', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.fuelPriceLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={raw.fuelPricePerLiter}
                  onChange={e => updateField('fuelPricePerLiter', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>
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
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>{ui.kpiNetInvestment}</span>
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.netInitialInvestmentYuan)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiGrossAndSubsidy(
                    formatMoney(outcome.data.grossInitialInvestmentYuan),
                    formatMoney(outcome.data.appliedSubsidyYuan)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <Zap className="w-4 h-4" />
                  <span>{ui.kpiHomeAnnual}</span>
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.homeAnnualTotalYuan)}
                </div>
                <div className="text-xs text-emerald-700/80 dark:text-emerald-400/80 font-mono">
                  {ui.kpiHomeElecDetail(
                    formatMoney(outcome.data.homeAnnualElectricityYuan),
                    formatMoney(outcome.data.annualParkingRentYuan),
                    outcome.data.weightedHomePricePerKwh.toFixed(3)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Scale className="w-4 h-4 text-blue-500" />
                  <span>{ui.kpiPaybackPublic}</span>
                </div>
                <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatPaybackText(outcome.data.paybackMonthsVsPublic)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-medium mr-1.5 ${
                      outcome.data.paybackStatusVsPublic === 'immediate' ||
                      outcome.data.paybackStatusVsPublic === 'within_5y'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {ui.paybackStatusLabels[outcome.data.paybackStatusVsPublic]}
                  </span>
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiBreakevenMileage(
                    outcome.data.cumulativeBreakevenKmVsPublic !== null
                      ? formatKm(outcome.data.cumulativeBreakevenKmVsPublic)
                      : '--',
                    outcome.data.fiveYearBreakevenAnnualKmVsPublic !== null
                      ? formatKm(outcome.data.fiveYearBreakevenAnnualKmVsPublic)
                      : '--'
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>{ui.kpiFiveYearSavings}</span>
                </div>
                <div
                  className={`text-2xl font-bold font-mono ${
                    outcome.data.fiveYearNetSavingsVsPublicYuan >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  ¥{formatSignedMoney(outcome.data.fiveYearNetSavingsVsPublicYuan)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiFiveYearVsFuel(
                    formatSignedMoney(outcome.data.fiveYearNetSavingsVsFuelYuan)
                  )}
                </div>
              </div>
            </div>

            {/* 3-Way Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Car className="w-4 h-4 text-emerald-500" />
                <h2>{ui.comparisonTitle}</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMode}</th>
                      <th className="py-2 px-3 font-medium">{ui.colCostPerKm}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualEnergy}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualRent}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualTotal}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualSavedVsFuel}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colFiveYearTotal}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono text-xs sm:text-sm">
                    {[
                      {
                        key: 'home' as const,
                        label: ui.modeHome,
                        perKm: outcome.data.homeEnergyCostPerKmYuan,
                        energy: outcome.data.homeAnnualElectricityYuan,
                        rent: outcome.data.annualParkingRentYuan,
                        annualTotal: outcome.data.homeAnnualTotalYuan,
                        savedVsFuel: outcome.data.annualSavingsVsFuelYuan,
                        fiveYearTotal: outcome.data.fiveYearHomeTotalYuan,
                      },
                      {
                        key: 'public' as const,
                        label: ui.modePublic,
                        perKm: outcome.data.publicEnergyCostPerKmYuan,
                        energy: outcome.data.publicAnnualCostYuan,
                        rent: 0,
                        annualTotal: outcome.data.publicAnnualCostYuan,
                        savedVsFuel: outcome.data.publicVsFuelAnnualSavingsYuan,
                        fiveYearTotal: outcome.data.fiveYearPublicTotalYuan,
                      },
                      {
                        key: 'fuel' as const,
                        label: ui.modeFuel,
                        perKm: outcome.data.fuelEnergyCostPerKmYuan,
                        energy: outcome.data.fuelAnnualCostYuan,
                        rent: 0,
                        annualTotal: outcome.data.fuelAnnualCostYuan,
                        savedVsFuel: 0,
                        fiveYearTotal: outcome.data.fiveYearFuelTotalYuan,
                      },
                    ].map(row => (
                      <tr key={row.key} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                        <td className="py-2.5 pr-3 font-sans font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{row.label}</span>
                            {outcome.data.cheapestAnnualMode === row.key && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                {ui.bestAnnualBadge}
                              </span>
                            )}
                            {outcome.data.cheapestFiveYearMode === row.key && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                {ui.bestFiveYearBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">¥{row.perKm.toFixed(3)}</td>
                        <td className="py-2.5 px-3">¥{formatMoney(row.energy)}</td>
                        <td className="py-2.5 px-3">¥{formatMoney(row.rent)}</td>
                        <td className="py-2.5 px-3 font-semibold">
                          ¥{formatMoney(row.annualTotal)}
                        </td>
                        <td
                          className={`py-2.5 px-3 ${
                            row.savedVsFuel > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : row.savedVsFuel < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-gray-400'
                          }`}
                        >
                          {row.key === 'fuel' ? '--' : `¥${formatSignedMoney(row.savedVsFuel)}`}
                        </td>
                        <td className="py-2.5 pl-3 font-semibold">
                          ¥{formatMoney(row.fiveYearTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div
                className={`rounded-lg px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                  outcome.data.isPublicCheaperThanFuel
                    ? 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                    : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Fuel className="w-4 h-4 shrink-0" />
                <span>
                  {outcome.data.isPublicCheaperThanFuel
                    ? ui.publicVsFuelBannerOk(
                        formatMoney(outcome.data.publicVsFuelAnnualSavingsYuan),
                        outcome.data.fuelAnnualCostYuan > 0
                          ? (
                              (outcome.data.publicVsFuelAnnualSavingsYuan /
                                outcome.data.fuelAnnualCostYuan) *
                              100
                            ).toFixed(1)
                          : '0.0'
                      )
                    : ui.publicVsFuelBannerWarn}
                </span>
              </div>
            </div>

            {/* 5-Year Cumulative Curve + Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <LineChart className="w-4 h-4 text-emerald-500" />
                  <h2>{ui.chartTitle}</h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.chartSubtitle}
                </p>
              </div>

              <CumulativeCostChart series={outcome.data.yearlySeries} ui={ui} />

              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs text-left border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 font-sans">
                      <th className="py-2 pr-3 font-medium">{ui.colYear}</th>
                      <th className="py-2 px-3 font-medium">{ui.colHomeCum}</th>
                      <th className="py-2 px-3 font-medium">{ui.colPublicCum}</th>
                      <th className="py-2 px-3 font-medium">{ui.colFuelCum}</th>
                      <th className="py-2 px-3 font-medium">{ui.colNetSavedVsPublic}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colNetSavedVsFuel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {outcome.data.yearlySeries.map(pt => (
                      <tr key={pt.year}>
                        <td className="py-2 pr-3 font-sans font-medium">
                          {pt.year === 0 ? '0' : ui.yearLabel(pt.year)}
                        </td>
                        <td className="py-2 px-3">¥{formatMoney(pt.homeCumulativeYuan)}</td>
                        <td className="py-2 px-3">¥{formatMoney(pt.publicCumulativeYuan)}</td>
                        <td className="py-2 px-3">¥{formatMoney(pt.fuelCumulativeYuan)}</td>
                        <td
                          className={`py-2 px-3 font-semibold ${
                            pt.netSavingsVsPublicYuan >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          ¥{formatSignedMoney(pt.netSavingsVsPublicYuan)}
                        </td>
                        <td
                          className={`py-2 pl-3 font-semibold ${
                            pt.netSavingsVsFuelYuan >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          ¥{formatSignedMoney(pt.netSavingsVsFuelYuan)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Valley Sensitivity Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                  {ui.sensitivityTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.sensitivitySubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 font-sans">
                      <th className="py-2 pr-3 font-medium">{ui.colValleyShare}</th>
                      <th className="py-2 px-3 font-medium">{ui.colFlatPeakShare}</th>
                      <th className="py-2 px-3 font-medium">{ui.colWeightedPrice}</th>
                      <th className="py-2 px-3 font-medium">{ui.colHomeElec}</th>
                      <th className="py-2 px-3 font-medium">{ui.colAnnualSavedVsPublic}</th>
                      <th className="py-2 px-3 font-medium">{ui.colPaybackMonths}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colFiveYearNetSaved}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {outcome.data.valleySensitivity.map(row => {
                      const isNearCurrent =
                        Math.abs(row.valleySharePct - outcome.data.valleySharePct) <= 10
                      return (
                        <tr
                          key={row.valleySharePct}
                          className={
                            isNearCurrent
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/20'
                              : undefined
                          }
                        >
                          <td className="py-2 pr-3 font-semibold">
                            {row.valleySharePct}%
                            {isNearCurrent && (
                              <span className="ml-1.5 font-sans text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                                {ui.currentTag}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-gray-500 dark:text-gray-400">
                            {row.flatSharePct}% / {row.peakSharePct}%
                          </td>
                          <td className="py-2 px-3">¥{row.weightedHomePricePerKwh.toFixed(3)}</td>
                          <td className="py-2 px-3">
                            ¥{formatMoney(row.homeAnnualElectricityYuan)}
                          </td>
                          <td
                            className={`py-2 px-3 ${
                              row.annualSavingsVsPublicYuan >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            ¥{formatSignedMoney(row.annualSavingsVsPublicYuan)}
                          </td>
                          <td className="py-2 px-3">
                            {formatPaybackText(row.paybackMonthsVsPublic)}
                          </td>
                          <td
                            className={`py-2 pl-3 font-semibold ${
                              row.fiveYearNetSavingsVsPublicYuan >= 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            ¥{formatSignedMoney(row.fiveYearNetSavingsVsPublicYuan)}
                          </td>
                        </tr>
                      )
                    })}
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
                {outcome.data.paybackMonthsVsPublic !== null &&
                outcome.data.paybackMonthsVsPublic <= 24 ? (
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{ui.adviceFastPayback(outcome.data.paybackMonthsVsPublic)}</span>
                  </li>
                ) : (
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      {ui.adviceSlowPayback(
                        formatPaybackText(outcome.data.paybackMonthsVsPublic)
                      )}
                    </span>
                  </li>
                )}

                <li className="flex items-start gap-2">
                  <Zap className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    {ui.adviceValleyBoost(
                      formatPaybackText(
                        outcome.data.valleySensitivity[0].paybackMonthsVsPublic
                      ),
                      formatPaybackText(
                        outcome.data.valleySensitivity[
                          outcome.data.valleySensitivity.length - 1
                        ].paybackMonthsVsPublic
                      )
                    )}
                  </span>
                </li>

                <li className="flex items-start gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      outcome.data.parkingType === 'rented'
                        ? 'text-amber-500'
                        : 'text-blue-500'
                    }`}
                  />
                  <span>
                    {outcome.data.parkingType === 'rented'
                      ? ui.adviceRentedSpot
                      : ui.adviceOwnedSpot}
                  </span>
                </li>

                {outcome.data.isPublicCheaperThanFuel && (
                  <li className="flex items-start gap-2">
                    <Fuel className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <span>
                      {ui.advicePublicVsFuel(
                        formatMoney(outcome.data.publicVsFuelAnnualSavingsYuan)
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
