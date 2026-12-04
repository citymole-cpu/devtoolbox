import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CAR_INSURANCE_PRESETS,
  NEV_COMMERCIAL_MULTIPLIER,
  PASSENGER_TIERS_WAN,
  QUICK_PRICE_TIERS_WAN,
  SCRATCH_TIERS_YUAN,
  THIRD_PARTY_TIERS_WAN,
  calculateCarInsurance,
  type AmountUnit,
  type CarInsuranceErrorCode,
  type CarInsurancePreset,
  type CarInsuranceRawInput,
  type CarInsuranceResult,
  type CityTier,
  type CoverageKey,
  type PassengerCoveragePerSeatWan,
  type ScratchCoverageYuan,
  type ThirdPartyCoverageWan,
  type VehiclePowerType,
} from '../../lib/carInsuranceCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Car,
  CheckCircle2,
  Fuel,
  Info,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react'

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

function formatFactor(factor: number): string {
  return `${factor.toFixed(2)}×`
}

function scaleInputPrice(raw: string, factor: number): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return raw
  const scaled = num * factor
  return Number.isInteger(scaled) ? String(scaled) : String(Number(scaled.toFixed(4)))
}

const COVERAGE_COLORS: Record<CoverageKey, string> = {
  compulsory: '#0ea5e9',
  damage: '#6366f1',
  thirdParty: '#10b981',
  passenger: '#f59e0b',
  theft: '#8b5cf6',
  scratch: '#ec4899',
  deductibleWaiver: '#64748b',
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copySummary: string
  inputTitle: string
  unitLabel: string
  unitWan: string
  unitYuan: string
  purchasePriceLabel: (unit: AmountUnit) => string
  purchasePricePlaceholder: (unit: AmountUnit) => string
  priceTierLabel: (wan: number) => string
  vehicleTypeLabel: string
  vehicleTypes: Record<VehiclePowerType, { title: string; hint: string }>
  vehicleAgeLabel: string
  vehicleAgeHint: string
  seatCountLabel: string
  seatCountHint: string
  ownerAgeLabel: string
  drivingYearsLabel: string
  claimFreeYearsLabel: string
  claimsLastYearLabel: string
  claimFreeResetBanner: string
  cityTierLabel: string
  cityTiers: Record<CityTier, { title: string; hint: string }>
  coverageTitle: string
  selectAllBtn: string
  selectBasicBtn: string
  clearCovBtn: string
  coverageNames: Record<CoverageKey, { title: string; desc: string }>
  thirdPartyTierLabel: string
  thirdPartyTierUnit: (wan: number) => string
  passengerTierLabel: string
  passengerTierUnit: (wan: number) => string
  scratchTierLabel: string
  scratchTierUnit: (yuan: number) => string
  kpiTotalTitle: string
  kpiTotalSub: (monthly: string) => string
  kpiCompulsoryTitle: string
  kpiCompulsorySub: (base: string, factor: string) => string
  kpiCommercialTitle: string
  kpiCommercialSub: (factor: string) => string
  kpiActualValueTitle: string
  kpiActualValueSub: (depPct: string) => string
  factorStripTitle: string
  factorLabels: {
    compulsory: string
    ncd: string
    claimSurcharge: string
    city: string
    driver: string
    powerType: string
    combined: string
  }
  breakdownTitle: string
  breakdownSub: string
  colCoverage: string
  colBase: string
  colFinal: string
  colShare: string
  disabledTag: string
  thirdPartyCompareTitle: string
  thirdPartyCompareSub: string
  colCoverageTier: string
  colThirdPartyPremium: string
  colTotalAnnual: string
  colDiff100: string
  currentTag: string
  recommendedTag: string
  nevCompareTitle: string
  nevCompareSub: string
  fuelLabel: string
  nevLabel: string
  nevDiffSummary: (diff: string, pct: string) => string
  nevEqualCompulsoryNote: string
  claimForecastTitle: string
  claimForecastSub: string
  colClaimsScenario: string
  colCompulsoryFactor: string
  colCommercialFactor: string
  colProjectedTotal: string
  colDiffNoClaim: string
  claimScenarioLabel: (count: 0 | 1 | 2 | 3) => string
  adviceTitle: string
  adviceClaimTitle: string
  adviceClaimBody: (incYuan: string, incPct: string, claims: number) => string
  adviceThirdPartyTitle: string
  adviceThirdPartyMissing: string
  adviceThirdPartyLow: (diff100to200: string) => string
  adviceThirdPartyGood: string
  adviceWaiverTitle: string
  adviceWaiverEnabled: (waiverYuan: string) => string
  adviceWaiverDisabled: string
  adviceOldCarTitle: string
  adviceOldCarBody: (age: number, valWan: string, ratioPct: string) => string
  adviceScratchOverAge: string
  adviceTheftOverlap: string
  disclaimer: string
  errorTitle: string
  errors: Record<CarInsuranceErrorCode, string>
  summaryHeader: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '典型投保场景',
    presetLabels: {
      new_car_full: { title: '新车首年全险', subtitle: '20万 · 0年车龄 · 全险' },
      three_year_ncd: { title: '3年未出险续保', subtitle: '20万 · 交强7折 · 商业6折' },
      one_claim_hike: { title: '出险1次次年上浮', subtitle: '失折扣+自主定价上浮' },
      basic_liability: { title: '仅交强险+三者险', subtitle: '6年车龄 · 高性价比方案' },
      old_car_depreciated: { title: '10年老旧车折旧', subtitle: '残值折旧 · 车损占残值评估' },
      nev_new_car: { title: '新能源新车', subtitle: '25万电车 · 一线城市300万三者' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copySummary: '复制估算清单',
    inputTitle: '车辆、车主与出险信息',
    unitLabel: '金额单位',
    unitWan: '万元',
    unitYuan: '元',
    purchasePriceLabel: unit => `车辆新车购置价（${unit === 'wan' ? '万元' : '元'}）`,
    purchasePricePlaceholder: unit => (unit === 'wan' ? '例如 20' : '例如 200000'),
    priceTierLabel: wan => `${wan}万`,
    vehicleTypeLabel: '动力类型',
    vehicleTypes: {
      fuel: { title: '燃油车 / 混动', hint: '传统车险费率基准' },
      nev: { title: '纯电 / 新能源车', hint: `商业险约上浮 ${Math.round((NEV_COMMERCIAL_MULTIPLIER - 1) * 100)}%（含三电系统风险）` },
    },
    vehicleAgeLabel: '车龄（年）',
    vehicleAgeHint: '0 表示新车首年，按年折旧 7.2% 估算车辆实际价值',
    seatCountLabel: '座位数（座）',
    seatCountHint: '<6座交强险基准 ¥950；≥6座基准 ¥1,100',
    ownerAgeLabel: '车主年龄（岁）',
    drivingYearsLabel: '驾龄（年）',
    claimFreeYearsLabel: '连续未出险年数',
    claimsLastYearLabel: '上年出险次数',
    claimFreeResetBanner: '上年出险次数 ≥ 1 次，连续未出险优惠年数已自动清零。',
    cityTierLabel: '所在城市档位',
    cityTiers: {
      tier1: { title: '一线 / 高拥堵城市', hint: '系数 1.08×（北上广深等）' },
      tier2: { title: '新一线 / 二线城市', hint: '系数 0.95×（省会及重点城市）' },
      tier3: { title: '三四线及县域城市', hint: '系数 0.85×（赔付成本较低）' },
    },
    coverageTitle: '险种选择（可多选）',
    selectAllBtn: '全选险种',
    selectBasicBtn: '仅交强+三者',
    clearCovBtn: '全不选',
    coverageNames: {
      compulsory: { title: '交强险', desc: '国家法定强制险，赔付第三方人身伤亡与财产损失' },
      damage: { title: '车损险', desc: '按车辆折旧后实际价值投保，赔付本车碰撞/自然灾害等损失' },
      thirdParty: { title: '第三者责任险', desc: '交强险超额部分的补充，强烈建议 200 万起' },
      passenger: { title: '车上人员责任险', desc: '按座位数投保，保障车内司机与乘客意外伤亡' },
      theft: { title: '盗抢险（参考分项）', desc: '2020 综改后已并入车损险；勾选可单列参考保费' },
      scratch: { title: '车身划痕险', desc: '赔付无明显碰撞痕迹的车身油漆划痕，通常限 3 年内新车' },
      deductibleWaiver: { title: '不计免赔特约', desc: '约占商业主险 15%，消除事故责任免赔率（综改后多数已并入主险）' },
    },
    thirdPartyTierLabel: '三者险保额档位',
    thirdPartyTierUnit: wan => `${wan}万`,
    passengerTierLabel: '每座保额',
    passengerTierUnit: wan => `${wan}万/座`,
    scratchTierLabel: '划痕险保额',
    scratchTierUnit: yuan => `¥${yuan.toLocaleString('en-US')}`,
    kpiTotalTitle: '预计年保费总计',
    kpiTotalSub: monthly => `折合月均约 ¥${monthly}/月`,
    kpiCompulsoryTitle: '交强险保费',
    kpiCompulsorySub: (base, factor) => `基准 ¥${base} × 浮动系数 ${factor}`,
    kpiCommercialTitle: '商业险合计',
    kpiCommercialSub: factor => `综合商业险系数 ${factor}`,
    kpiActualValueTitle: '车辆折旧后实际价值',
    kpiActualValueSub: depPct => `累计参考折旧 ${depPct}%（残值保底 20%）`,
    factorStripTitle: '保费计算系数明细',
    factorLabels: {
      compulsory: '交强险浮动',
      ncd: '商业险 NCD',
      claimSurcharge: '出险上浮',
      city: '城市系数',
      driver: '车主/驾龄',
      powerType: '动力系数',
      combined: '商业综合系数',
    },
    breakdownTitle: '各险种保费构成明细',
    breakdownSub: '按所选险种与浮动系数逐项测算',
    colCoverage: '险种',
    colBase: '参考基准保费',
    colFinal: '预估保费',
    colShare: '占比',
    disabledTag: '未投保',
    thirdPartyCompareTitle: '第三者责任险不同保额对比（100 万 / 200 万 / 300 万）',
    thirdPartyCompareSub: '保额翻倍往往仅多花两三百元，高保额性价比显著更高',
    colCoverageTier: '三者险保额',
    colThirdPartyPremium: '三者险预估保费',
    colTotalAnnual: '对应年总保费',
    colDiff100: '较 100 万保额差额',
    currentTag: '当前选择',
    recommendedTag: '性价比推荐',
    nevCompareTitle: '新能源车 vs 燃油车保费差异提示',
    nevCompareSub: '同车价与同保障条件下的跨动力类型对比',
    fuelLabel: '燃油车方案',
    nevLabel: '新能源车方案',
    nevDiffSummary: (diff, pct) => `同等条件下新能源车预计多支出 ¥${diff}/年（约 +${pct}%）`,
    nevEqualCompulsoryNote: '交强险全国统一基准，油车与新能源车相同；差异主要来自新能源专属商业险费率（电池/电控维修赔付率较高）。',
    claimForecastTitle: '出险次数对次年保费影响预测',
    claimForecastSub: '小额刮蹭走保险 vs 自费修车的保费盈亏参考',
    colClaimsScenario: '当年出险情况',
    colCompulsoryFactor: '交强险系数',
    colCommercialFactor: '商业险 NCD×上浮',
    colProjectedTotal: '次年预估总保费',
    colDiffNoClaim: '较未出险增加',
    claimScenarioLabel: count =>
      count === 0 ? '0 次出险（连续优惠）' : count === 3 ? '3 次及以上出险' : `出险 ${count} 次`,
    adviceTitle: '投保结论与实用建议',
    adviceClaimTitle: '出险对次年保费的影响提醒',
    adviceClaimBody: (incYuan, incPct, claims) =>
      claims > 0
        ? `当前已计入 ${claims} 次出险影响（取消未出险折扣并触发自主定价上浮）。若当年保持 0 出险，次年总保费可比出险 1 次少约 ¥${incYuan}（降幅参考 ${incPct}%）。小额剐蹭维修费若低于该增幅，建议优先考虑自费处理。`
        : `若本保单年度发生 1 次出险，次年续保保费预计将比“无出险续保”多出约 ¥${incYuan}/年（上浮约 ${incPct}%），且连续未出险年数将清零。建议小额损失（如千元以内自费可解决的刮擦）权衡后再报案。`,
    adviceThirdPartyTitle: '第三者责任险保额建议',
    adviceThirdPartyMissing:
      '您当前未勾选第三者责任险。交强险财产赔付上限仅 2,000 元、死亡伤残上限 18 万元，面对豪车碰撞或人伤事故存在巨大敞口，强烈建议至少补充 200 万–300 万三者险。',
    adviceThirdPartyLow: diff100to200 =>
      `当前三者险保额低于 200 万。从 100 万升至 200 万保额，年保费仅增加约 ¥${diff100to200}，即可把第三者人身/豪车赔付上限翻倍，建议优先选择 200 万或 300 万档位。`,
    adviceThirdPartyGood:
      '当前三者险保额已达 200 万及以上，对一线/二线城市常见豪车及人伤事故具备较充分的抗风险能力。',
    adviceWaiverTitle: '不计免赔性价比与综改提示',
    adviceWaiverEnabled: waiverYuan =>
      `当前已包含不计免赔参考项（约 ¥${waiverYuan}/年，占商业主险 15%）。在传统条款下，主险通常存在 5%–20% 的绝对/按责免赔，一次中等事故免赔额即可超过此附加费用，性价比很高；2020 年车险综改后不计免赔已普遍并入车损险与三者险主险，实际报价通常不再单独列支。`,
    adviceWaiverDisabled:
      '当前未勾选不计免赔参考项。若按未并入主险的传统附加险口径，发生有责事故时车主需自负 5%–20% 赔款；实际投保时请确认保单主险是否已自动包含不计免赔责任。',
    adviceOldCarTitle: '老旧车车损险折旧评估',
    adviceOldCarBody: (age, valWan, ratioPct) =>
      `该车辆车龄已达 ${age} 年，车损险保额已按折旧下调至约 ${valWan} 万元，当前车损险保费约占车辆残值的 ${ratioPct}%。若车辆残值较低且驾驶习惯良好，可对比评估“仅交强险 + 200 万/300 万三者险”的经济性。`,
    adviceScratchOverAge:
      '注意：当前车龄已超过 3 年，多数保险公司对 3 年以上旧车不再承保车身划痕险，实际核保可能无法单独购买。',
    adviceTheftOverlap:
      '提示：2020 年车险综改后全车盗抢险已并入新版车损险责任范围；此处将两项同时勾选会做分项叠加估算，实际投保车损险时无需重复购买盗抢险。',
    disclaimer:
      '免责声明：本工具基于国内车险通用费率模型、交强险全国基准及常见商业险 NCD / 自主定价区间进行参考估算。各地区与各保险公司（人保、平安、太保等）的实际核保系数、违章记录联动及促销政策存在差异，最终保费请以保险公司实际出单报价为准。',
    errorTitle: '输入参数有误，请检查后重试：',
    errors: {
      empty_price: '请输入车辆购置价',
      invalid_price: '车辆购置价必须为有效数字',
      negative_price: '车辆购置价不能为负数',
      zero_price: '车辆购置价必须大于 0',
      price_out_of_range: '车辆购置价超出合理范围（上限 1 亿元）',
      empty_vehicle_age: '请输入车龄',
      invalid_vehicle_age: '车龄必须为有效数字',
      vehicle_age_out_of_range: '车龄需在 0–30 年之间',
      empty_seat_count: '请输入座位数',
      invalid_seat_count: '座位数必须为整数',
      seat_count_out_of_range: '家用车座位数需在 2–9 座之间',
      empty_owner_age: '请输入车主年龄',
      invalid_owner_age: '车主年龄必须为整数',
      owner_age_out_of_range: '车主年龄需在 18–75 岁之间',
      empty_driving_years: '请输入驾龄',
      invalid_driving_years: '驾龄必须为整数',
      driving_years_out_of_range: '驾龄需在 0–57 年之间',
      driving_years_exceeds_age: '驾龄不能大于“车主年龄 - 18”',
      empty_claim_free_years: '请输入连续未出险年数',
      invalid_claim_free_years: '连续未出险年数必须为整数',
      claim_free_years_out_of_range: '连续未出险年数需在 0–20 年之间',
      empty_claims: '请输入上年出险次数',
      invalid_claims: '上年出险次数必须为整数',
      claims_out_of_range: '上年出险次数需在 0–20 次之间',
      no_coverage_selected: '请至少选择一项保险险种',
      deductible_waiver_needs_commercial: '不计免赔需搭配至少一项商业主险（车损/三者/座位等）使用',
    },
    summaryHeader: '车险保费参考估算摘要',
  },
  'en-US': {
    presetsTitle: 'Quick Scenarios',
    presetLabels: {
      new_car_full: { title: 'New Car Full Cover', subtitle: '¥200k · Age 0 · Full' },
      three_year_ncd: { title: '3-Yr Claim-Free Renewal', subtitle: '¥200k · Max NCD' },
      one_claim_hike: { title: '1 Claim Renewal Hike', subtitle: 'Lost NCD + surcharge' },
      basic_liability: { title: 'Compulsory + Third-Party', subtitle: 'Age 6 · Liability only' },
      old_car_depreciated: { title: '10-Yr Depreciated Car', subtitle: 'Residual value check' },
      nev_new_car: { title: 'New EV Plan', subtitle: '¥250k EV · Tier-1 · 3M TPL' },
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copySummary: 'Copy Summary',
    inputTitle: 'Vehicle, Driver & Claim Profile',
    unitLabel: 'Price Unit',
    unitWan: '10k CNY',
    unitYuan: 'CNY',
    purchasePriceLabel: unit => `New Car Purchase Price (${unit === 'wan' ? '10k CNY' : 'CNY'})`,
    purchasePricePlaceholder: unit => (unit === 'wan' ? 'e.g. 20' : 'e.g. 200000'),
    priceTierLabel: wan => `${wan * 10}k`,
    vehicleTypeLabel: 'Powertrain Type',
    vehicleTypes: {
      fuel: { title: 'ICE / Hybrid', hint: 'Standard commercial baseline' },
      nev: {
        title: 'BEV / New Energy',
        hint: `~+${Math.round((NEV_COMMERCIAL_MULTIPLIER - 1) * 100)}% commercial uplift (battery & EV parts)`,
      },
    },
    vehicleAgeLabel: 'Vehicle Age (years)',
    vehicleAgeHint: '0 = brand new; 7.2% annual depreciation applied to damage/theft cover',
    seatCountLabel: 'Seats',
    seatCountHint: '<6 seats compulsory base ¥950; ≥6 seats base ¥1,100',
    ownerAgeLabel: 'Owner Age',
    drivingYearsLabel: 'Driving Experience (yrs)',
    claimFreeYearsLabel: 'Claim-Free Years',
    claimsLastYearLabel: 'Claims Last Year',
    claimFreeResetBanner: 'Claims ≥ 1 last year automatically resets the claim-free discount streak to 0.',
    cityTierLabel: 'City Tier',
    cityTiers: {
      tier1: { title: 'Tier-1 / High Congestion', hint: '1.08× factor' },
      tier2: { title: 'New Tier-1 / Tier-2', hint: '0.95× factor' },
      tier3: { title: 'Tier-3 / County', hint: '0.85× factor' },
    },
    coverageTitle: 'Coverage Selection (Multi-select)',
    selectAllBtn: 'Select All',
    selectBasicBtn: 'Compulsory + TPL',
    clearCovBtn: 'Unselect All',
    coverageNames: {
      compulsory: { title: 'Compulsory Liability (交强险)', desc: 'Mandatory statutory third-party injury & property cover' },
      damage: { title: 'Vehicle Damage (车损险)', desc: 'Priced on depreciated vehicle value for own-car damage' },
      thirdParty: { title: 'Third-Party Liability (三者险)', desc: 'Covers excess liability beyond compulsory limits' },
      passenger: { title: 'Passenger Liability (座位险)', desc: 'Per-seat injury protection for driver and passengers' },
      theft: { title: 'Theft Cover (盗抢险)', desc: 'Bundled into Damage since 2020 reform; shown itemized if checked' },
      scratch: { title: 'Scratch Cover (划痕险)', desc: 'Minor paint scratches; typically limited to cars ≤ 3 years old' },
      deductibleWaiver: { title: 'Deductible Waiver (不计免赔)', desc: '~15% of commercial lines (mostly bundled post-2020 reform)' },
    },
    thirdPartyTierLabel: 'Third-Party Liability Limit',
    thirdPartyTierUnit: wan => `${wan / 100}M CNY`,
    passengerTierLabel: 'Per-Seat Limit',
    passengerTierUnit: wan => `${wan * 10}k/seat`,
    scratchTierLabel: 'Scratch Limit',
    scratchTierUnit: yuan => `¥${yuan.toLocaleString('en-US')}`,
    kpiTotalTitle: 'Estimated Annual Total',
    kpiTotalSub: monthly => `≈ ¥${monthly} / month`,
    kpiCompulsoryTitle: 'Compulsory Insurance',
    kpiCompulsorySub: (base, factor) => `Base ¥${base} × Factor ${factor}`,
    kpiCommercialTitle: 'Commercial Subtotal',
    kpiCommercialSub: factor => `Combined commercial factor ${factor}`,
    kpiActualValueTitle: 'Depreciated Vehicle Value',
    kpiActualValueSub: depPct => `Cumulative depreciation ${depPct}% (20% floor)`,
    factorStripTitle: 'Pricing Multipliers',
    factorLabels: {
      compulsory: 'Compulsory NCD',
      ncd: 'Commercial NCD',
      claimSurcharge: 'Claim Uplift',
      city: 'City Tier',
      driver: 'Driver Profile',
      powerType: 'Powertrain',
      combined: 'Commercial Combined',
    },
    breakdownTitle: 'Itemized Premium Breakdown',
    breakdownSub: 'Calculated from base rates and active risk factors',
    colCoverage: 'Coverage',
    colBase: 'Base Rate',
    colFinal: 'Estimated Premium',
    colShare: 'Share',
    disabledTag: 'Not Selected',
    thirdPartyCompareTitle: 'Third-Party Liability Comparison (1M / 2M / 3M CNY)',
    thirdPartyCompareSub: 'Doubling liability coverage usually adds only a small incremental premium',
    colCoverageTier: 'TPL Limit',
    colThirdPartyPremium: 'TPL Premium',
    colTotalAnnual: 'Annual Total',
    colDiff100: 'vs. 1M CNY',
    currentTag: 'Selected',
    recommendedTag: 'Best Value',
    nevCompareTitle: 'NEV vs. Fuel Car Premium Comparison',
    nevCompareSub: 'Identical vehicle price, driver profile, and coverage selection',
    fuelLabel: 'Fuel / Hybrid',
    nevLabel: 'New Energy (EV)',
    nevDiffSummary: (diff, pct) => `NEV costs ~¥${diff}/yr more (+${pct}%) under identical conditions`,
    nevEqualCompulsoryNote: 'Compulsory insurance is identical; the difference stems from higher commercial loss rates for EV batteries and electronics.',
    claimForecastTitle: 'Next-Year Claim Impact Forecast',
    claimForecastSub: 'Compare renewal cost after 0, 1, 2, or 3 claims',
    colClaimsScenario: 'Claim Scenario',
    colCompulsoryFactor: 'Compulsory Factor',
    colCommercialFactor: 'Commercial NCD×Uplift',
    colProjectedTotal: 'Projected Total',
    colDiffNoClaim: 'vs. 0 Claims',
    claimScenarioLabel: count => (count === 0 ? '0 Claims (Discount)' : count === 3 ? '3+ Claims' : `${count} Claim(s)`),
    adviceTitle: 'Recommendations & Warnings',
    adviceClaimTitle: 'Claim Impact on Next Renewal',
    adviceClaimBody: (incYuan, incPct, claims) =>
      claims > 0
        ? `${claims} claim(s) already applied. Staying claim-free next year saves ~¥${incYuan} (-${incPct}%) compared with 1 claim. Pay minor scrapes out-of-pocket if repair cost is below that gap.`
        : `Filing 1 claim this year is projected to raise next year's total by ~¥${incYuan} (+${incPct}%) and reset your claim-free streak. Self-pay minor repairs below this threshold.`,
    adviceThirdPartyTitle: 'Third-Party Liability Sizing',
    adviceThirdPartyMissing:
      'Third-Party Liability is currently disabled. Compulsory cover caps at ¥2,000 property / ¥180k injury, leaving severe exposure. Enable at least 2M–3M CNY TPL.',
    adviceThirdPartyLow: diff100to200 =>
      `Your TPL limit is under 2M CNY. Upgrading from 1M to 2M adds only ~¥${diff100to200}/yr while doubling protection.`,
    adviceThirdPartyGood: 'Your TPL limit of ≥ 2M CNY provides solid coverage for urban collisions and injury claims.',
    adviceWaiverTitle: 'Deductible Waiver Value Note',
    adviceWaiverEnabled: waiverYuan =>
      `Waiver adds ~¥${waiverYuan}/yr (15% of commercial lines). Under legacy terms with 5%–20% deductibles, one moderate claim exceeds this cost; post-2020 reform, most insurers bundle it directly into Damage & TPL.`,
    adviceWaiverDisabled:
      'Waiver is unchecked. Under legacy unbundled policies, at-fault claims carry 5%–20% out-of-pocket deductibles. Verify if your insurer already bundles it into base coverage.',
    adviceOldCarTitle: 'Older Vehicle Depreciation Check',
    adviceOldCarBody: (age, valWan, ratioPct) =>
      `At ${age} years old, insured vehicle value has depreciated to ¥${valWan}0k, making Damage cover ${ratioPct}% of car value. Evaluate whether Compulsory + TPL alone is more economical.`,
    adviceScratchOverAge: 'Note: Vehicles older than 3 years are rarely eligible for standalone scratch insurance.',
    adviceTheftOverlap: 'Note: Since the 2020 reform, Theft is bundled inside Vehicle Damage; selecting both adds an itemized reference estimate.',
    disclaimer:
      'Disclaimer: Estimates follow standard Chinese auto insurance pricing guidelines for reference only. Actual quotes vary by insurer, region, traffic violations, and underwriting promotions.',
    errorTitle: 'Please fix the following input issues:',
    errors: {
      empty_price: 'Enter the vehicle purchase price',
      invalid_price: 'Purchase price must be a valid number',
      negative_price: 'Purchase price cannot be negative',
      zero_price: 'Purchase price must be greater than 0',
      price_out_of_range: 'Purchase price exceeds 100M CNY limit',
      empty_vehicle_age: 'Enter vehicle age',
      invalid_vehicle_age: 'Vehicle age must be a valid number',
      vehicle_age_out_of_range: 'Vehicle age must be between 0 and 30 years',
      empty_seat_count: 'Enter seat count',
      invalid_seat_count: 'Seat count must be an integer',
      seat_count_out_of_range: 'Seat count must be between 2 and 9',
      empty_owner_age: 'Enter owner age',
      invalid_owner_age: 'Owner age must be an integer',
      owner_age_out_of_range: 'Owner age must be between 18 and 75',
      empty_driving_years: 'Enter driving years',
      invalid_driving_years: 'Driving years must be an integer',
      driving_years_out_of_range: 'Driving years must be between 0 and 57',
      driving_years_exceeds_age: 'Driving years cannot exceed (Owner Age - 18)',
      empty_claim_free_years: 'Enter claim-free years',
      invalid_claim_free_years: 'Claim-free years must be an integer',
      claim_free_years_out_of_range: 'Claim-free years must be between 0 and 20',
      empty_claims: 'Enter claims count last year',
      invalid_claims: 'Claims count must be an integer',
      claims_out_of_range: 'Claims count must be between 0 and 20',
      no_coverage_selected: 'Select at least one insurance coverage',
      deductible_waiver_needs_commercial: 'Deductible waiver requires at least one main commercial coverage',
    },
    summaryHeader: 'Car Insurance Premium Estimate Summary',
  },
  'ja-JP': {
    presetsTitle: 'モデルケース',
    presetLabels: {
      new_car_full: { title: '新車初年度フルカバー', subtitle: '20万元・0年・フル補償' },
      three_year_ncd: { title: '3年無事故継続割引', subtitle: '20万元・無事故割引適用' },
      one_claim_hike: { title: '1回事故後の翌年割増', subtitle: '割引喪失＋料率上昇' },
      basic_liability: { title: '強制保険＋対人のみ', subtitle: '6年車・賠償重視プラン' },
      old_car_depreciated: { title: '10年経過車の減価試算', subtitle: '残価低下・車両保険比較' },
      nev_new_car: { title: 'EV新車プラン', subtitle: '25万元EV・1級都市・300万' },
    },
    resetBtn: '初期化',
    clearBtn: 'クリア',
    copySummary: '試算結果をコピー',
    inputTitle: '車両・契約者・事故履歴',
    unitLabel: '金額単位',
    unitWan: '万元',
    unitYuan: '元',
    purchasePriceLabel: unit => `新車購入価格（${unit === 'wan' ? '万元' : '元'}）`,
    purchasePricePlaceholder: unit => (unit === 'wan' ? '例: 20' : '例: 200000'),
    priceTierLabel: wan => `${wan}万元`,
    vehicleTypeLabel: '動力タイプ',
    vehicleTypes: {
      fuel: { title: 'ガソリン / HV車', hint: '標準的な任意保険料率' },
      nev: {
        title: 'EV / 新エネルギー車',
        hint: `任意保険が約+${Math.round((NEV_COMMERCIAL_MULTIPLIER - 1) * 100)}%（バッテリー修理費反映）`,
      },
    },
    vehicleAgeLabel: '経過年数（年）',
    vehicleAgeHint: '0は新車初年度。年7.2%減価（最低残価20%）で車両保険を算出',
    seatCountLabel: '乗車定員（名）',
    seatCountHint: '6名未満 強制基準 ¥950 / 6名以上 ¥1,100',
    ownerAgeLabel: '契約者年齢（歳）',
    drivingYearsLabel: '運転歴（年）',
    claimFreeYearsLabel: '連続無事故年数',
    claimsLastYearLabel: '前年事故回数',
    claimFreeResetBanner: '前年事故が1回以上あるため、連続無事故年数は0年にリセットされます。',
    cityTierLabel: '都市ランク',
    cityTiers: {
      tier1: { title: '一線・混雑都市', hint: '係数 1.08×' },
      tier2: { title: '新一線・二線都市', hint: '係数 0.95×' },
      tier3: { title: '三四線・地方都市', hint: '係数 0.85×' },
    },
    coverageTitle: '補償内容の選択（複数選択可）',
    selectAllBtn: 'すべて選択',
    selectBasicBtn: '強制＋対人のみ',
    clearCovBtn: 'すべて解除',
    coverageNames: {
      compulsory: { title: '強制保険（交強険）', desc: '法定強制加入。対人・対物の基礎賠償を補償' },
      damage: { title: '車両保険（車損険）', desc: '減価後車両価額に基づき自車損害を補償' },
      thirdParty: { title: '対人・対物賠償（三者険）', desc: '強制保険超過分を補償。200万〜300万元推奨' },
      passenger: { title: '搭乗者傷害（座位険）', desc: '乗車定員に応じて運転者・同乗者を補償' },
      theft: { title: '盗難保険（参考内訳）', desc: '2020年改革後は車両保険に統合。選択時は参考額を表示' },
      scratch: { title: '擦り傷特約（劃痕険）', desc: '衝突痕のない塗装傷を補償（概ね3年以内向け）' },
      deductibleWaiver: { title: '免責ゼロ特約（不計免賠）', desc: '任意主保険の約15%（2020年改革後は主に主契約統合）' },
    },
    thirdPartyTierLabel: '第三者賠償の上限',
    thirdPartyTierUnit: wan => `${wan}万元`,
    passengerTierLabel: '1席あたり補償額',
    passengerTierUnit: wan => `${wan}万元/席`,
    scratchTierLabel: '擦り傷補償上限',
    scratchTierUnit: yuan => `¥${yuan.toLocaleString('en-US')}`,
    kpiTotalTitle: '年間保険料合計（目安）',
    kpiTotalSub: monthly => `月額換算 約 ¥${monthly}/月`,
    kpiCompulsoryTitle: '強制保険料',
    kpiCompulsorySub: (base, factor) => `基準 ¥${base} × 変動係数 ${factor}`,
    kpiCommercialTitle: '任意保険合計',
    kpiCommercialSub: factor => `任意保険総合係数 ${factor}`,
    kpiActualValueTitle: '減価後車両価額',
    kpiActualValueSub: depPct => `累計減価 ${depPct}%（下限残価 20%）`,
    factorStripTitle: '適用係数内訳',
    factorLabels: {
      compulsory: '強制変動',
      ncd: '無事故NCD',
      claimSurcharge: '事故割増',
      city: '都市係数',
      driver: '年齢/運転歴',
      powerType: '動力係数',
      combined: '任意総合係数',
    },
    breakdownTitle: '補償種別ごとの保険料内訳',
    breakdownSub: '基準料率と各種係数を反映した試算結果',
    colCoverage: '補償項目',
    colBase: '基準保険料',
    colFinal: '試算保険料',
    colShare: '構成比',
    disabledTag: '未加入',
    thirdPartyCompareTitle: '第三者賠償 補償額別比較（100万 / 200万 / 300万元）',
    thirdPartyCompareSub: '少額の追加保険料で賠償上限を倍増できるため高補償額が有利です',
    colCoverageTier: '賠償上限',
    colThirdPartyPremium: '三者険保険料',
    colTotalAnnual: '年間合計',
    colDiff100: '100万元比差額',
    currentTag: '選択中',
    recommendedTag: 'おすすめ',
    nevCompareTitle: 'EV vs ガソリン車 保険料比較',
    nevCompareSub: '同一車両価格・運転者条件・補償内容での比較',
    fuelLabel: 'ガソリン / HV車',
    nevLabel: 'EV / 新エネルギー車',
    nevDiffSummary: (diff, pct) => `同条件でEVは年間約 ¥${diff}（+${pct}%）高くなります`,
    nevEqualCompulsoryNote: '強制保険は同額ですが、EVはバッテリー修理費等の損害率を反映し任意保険料率が高めになります。',
    claimForecastTitle: '事故回数別の翌年保険料予測',
    claimForecastSub: '保険利用と自費修理の損益分岐点の目安',
    colClaimsScenario: '当年事故回数',
    colCompulsoryFactor: '強制係数',
    colCommercialFactor: 'NCD×事故割増',
    colProjectedTotal: '翌年試算合計',
    colDiffNoClaim: '無事故比増額',
    claimScenarioLabel: count => (count === 0 ? '無事故（割引継続）' : count === 3 ? '3回以上事故' : `事故 ${count} 回`),
    adviceTitle: '試算結果に基づくアドバイス',
    adviceClaimTitle: '事故による翌年保険料への影響',
    adviceClaimBody: (incYuan, incPct, claims) =>
      claims > 0
        ? `${claims}回の事故影響が反映済みです。無事故を継続すると1回事故時より年間約 ¥${incYuan}（${incPct}%）安くなります。少額修理は自費も検討してください。`
        : `1回事故で保険を使うと、翌年保険料は無事故継続比で約 ¥${incYuan}（+${incPct}%）増加し、無事故年数もリセットされます。少額損傷は自費修理と比較してください。`,
    adviceThirdPartyTitle: '第三者賠償の補償額アドバイス',
    adviceThirdPartyMissing:
      '現在、第三者賠償が未選択です。強制保険のみでは高額賠償に対応できないため、200万〜300万元の加入を強く推奨します。',
    adviceThirdPartyLow: diff100to200 =>
      `補償額が200万元未満です。100万元から200万元への増額は年間約 ¥${diff100to200} の差額で補償を倍増できます。`,
    adviceThirdPartyGood: '200万元以上の補償額となっており、都市部での対人・高級車事故にも十分な備えです。',
    adviceWaiverTitle: '免責ゼロ特約の費用対効果',
    adviceWaiverEnabled: waiverYuan =>
      `免責ゼロ特約は約 ¥${waiverYuan}/年（任意主保険の15%）です。1回の有責事故での自己負担額より安価になりやすく有効です（2020年改革後は主契約統合が一般的）。`,
    adviceWaiverDisabled:
      '免責ゼロ特約は未選択です。旧基準では有責事故時に5%〜20%の自己負担が生じるため、実際の見積りで主契約包含か確認してください。',
    adviceOldCarTitle: '経過年数による車両保険の妥当性',
    adviceOldCarBody: (age, valWan, ratioPct) =>
      `車齢${age}年で減価後価額は約${valWan}万元、車両保険料は残価の${ratioPct}%です。強制保険＋対人対物のみへの見直しもご検討ください。`,
    adviceScratchOverAge: '注意：車齢3年超の車両は、擦り傷特約の単独引受対象外となる場合が多いです。',
    adviceTheftOverlap: '注記：2020年改革後は盗難補償が車両保険に統合されているため、両方選択すると参考値が合算表示されます。',
    disclaimer:
      '免責事項：本試算は一般的な中国自動車保険の料率モデルに基づく参考値です。実際の保険料は保険会社・地域・違反歴・キャンペーン等により異なります。',
    errorTitle: '入力内容を確認してください：',
    errors: {
      empty_price: '車両購入価格を入力してください',
      invalid_price: '車両購入価格は有効な数値で入力してください',
      negative_price: '車両購入価格は0以上で入力してください',
      zero_price: '車両購入価格は0より大きい値を入力してください',
      price_out_of_range: '車両購入価格が上限（1億元）を超えています',
      empty_vehicle_age: '車齢を入力してください',
      invalid_vehicle_age: '車齢は有効な数値で入力してください',
      vehicle_age_out_of_range: '車齢は0〜30年の範囲で入力してください',
      empty_seat_count: '乗車定員を入力してください',
      invalid_seat_count: '乗車定員は整数で入力してください',
      seat_count_out_of_range: '乗車定員は2〜9名の範囲で入力してください',
      empty_owner_age: '契約者年齢を入力してください',
      invalid_owner_age: '契約者年齢は整数で入力してください',
      owner_age_out_of_range: '契約者年齢は18〜75歳の範囲で入力してください',
      empty_driving_years: '運転歴を入力してください',
      invalid_driving_years: '運転歴は整数で入力してください',
      driving_years_out_of_range: '運転歴は0〜57年の範囲で入力してください',
      driving_years_exceeds_age: '運転歴は「契約者年齢 - 18」以下にしてください',
      empty_claim_free_years: '連続無事故年数を入力してください',
      invalid_claim_free_years: '連続無事故年数は整数で入力してください',
      claim_free_years_out_of_range: '連続無事故年数は0〜20年の範囲で入力してください',
      empty_claims: '前年事故回数を入力してください',
      invalid_claims: '前年事故回数は整数で入力してください',
      claims_out_of_range: '前年事故回数は0〜20回の範囲で入力してください',
      no_coverage_selected: '少なくとも1つの補償項目を選択してください',
      deductible_waiver_needs_commercial: '免責ゼロ特約には少なくとも1つの任意主契約が必要です',
    },
    summaryHeader: '自動車保険料 試算サマリー',
  },
}

function buildInitialState(preset: CarInsurancePreset, unit: AmountUnit = 'wan'): CarInsuranceRawInput {
  return {
    purchasePrice: unit === 'wan' ? String(preset.purchasePriceWan) : String(preset.purchasePriceWan * 10_000),
    amountUnit: unit,
    vehicleType: preset.vehicleType,
    vehicleAgeYears: String(preset.vehicleAgeYears),
    seatCount: String(preset.seatCount),
    ownerAge: String(preset.ownerAge),
    drivingYears: String(preset.drivingYears),
    claimFreeYears: String(preset.claimFreeYears),
    claimsLastYear: String(preset.claimsLastYear),
    cityTier: preset.cityTier,
    compulsoryEnabled: preset.compulsoryEnabled,
    damageEnabled: preset.damageEnabled,
    thirdPartyEnabled: preset.thirdPartyEnabled,
    thirdPartyCoverageWan: preset.thirdPartyCoverageWan,
    passengerEnabled: preset.passengerEnabled,
    passengerCoveragePerSeatWan: preset.passengerCoveragePerSeatWan,
    theftEnabled: preset.theftEnabled,
    scratchEnabled: preset.scratchEnabled,
    scratchCoverageYuan: preset.scratchCoverageYuan,
    deductibleWaiverEnabled: preset.deductibleWaiverEnabled,
  }
}

export default function CarInsuranceCalculator() {
  const { language } = useI18n()
  const copy = UI_COPY[language]

  const [form, setForm] = useState<CarInsuranceRawInput>(() =>
    buildInitialState(CAR_INSURANCE_PRESETS[0], 'wan')
  )
  const [activePresetId, setActivePresetId] = useState<string>(CAR_INSURANCE_PRESETS[0].id)

  const outcome = useMemo(() => calculateCarInsurance(form), [form])
  const result: CarInsuranceResult | null = outcome.ok ? outcome.data : null

  const updateField = <K extends keyof CarInsuranceRawInput>(key: K, value: CarInsuranceRawInput[K]) => {
    setActivePresetId('')
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const applyPreset = (preset: CarInsurancePreset) => {
    setForm(buildInitialState(preset, form.amountUnit))
    setActivePresetId(preset.id)
  }

  const handleUnitChange = (nextUnit: AmountUnit) => {
    if (nextUnit === form.amountUnit) return
    const factor = nextUnit === 'yuan' ? 10_000 : 1 / 10_000
    setForm(prev => ({
      ...prev,
      amountUnit: nextUnit,
      purchasePrice: scaleInputPrice(prev.purchasePrice, factor),
    }))
  }

  const handleReset = () => {
    const first = CAR_INSURANCE_PRESETS[0]
    setForm(buildInitialState(first, 'wan'))
    setActivePresetId(first.id)
  }

  const handleClear = () => {
    setActivePresetId('')
    setForm(prev => ({
      ...prev,
      purchasePrice: '',
      vehicleAgeYears: '0',
      claimFreeYears: '0',
      claimsLastYear: '0',
    }))
  }

  const setQuickCoverageMode = (mode: 'all' | 'basic' | 'none') => {
    setActivePresetId('')
    if (mode === 'all') {
      setForm(prev => ({
        ...prev,
        compulsoryEnabled: true,
        damageEnabled: true,
        thirdPartyEnabled: true,
        passengerEnabled: true,
        theftEnabled: true,
        scratchEnabled: true,
        deductibleWaiverEnabled: true,
      }))
    } else if (mode === 'basic') {
      setForm(prev => ({
        ...prev,
        compulsoryEnabled: true,
        damageEnabled: false,
        thirdPartyEnabled: true,
        passengerEnabled: false,
        theftEnabled: false,
        scratchEnabled: false,
        deductibleWaiverEnabled: false,
      }))
    } else {
      setForm(prev => ({
        ...prev,
        compulsoryEnabled: false,
        damageEnabled: false,
        thirdPartyEnabled: false,
        passengerEnabled: false,
        theftEnabled: false,
        scratchEnabled: false,
        deductibleWaiverEnabled: false,
      }))
    }
  }

  const summaryText = useMemo(() => {
    if (!result) return ''
    const lines = [
      copy.summaryHeader,
      `${copy.kpiTotalTitle}: ¥${formatMoney(result.totalAnnualPremiumYuan)} (${copy.kpiTotalSub(formatMoney(result.monthlyEquivalentYuan))})`,
      `${copy.kpiCompulsoryTitle}: ¥${formatMoney(result.compulsoryPremiumYuan)} (${formatFactor(result.compulsoryFactor)})`,
      `${copy.kpiCommercialTitle}: ¥${formatMoney(result.commercialTotalYuan)} (${formatFactor(result.commercialCombinedFactor)})`,
      `${copy.kpiActualValueTitle}: ¥${formatMoney(result.actualVehicleValueYuan)}`,
      ...result.coverages
        .filter(item => item.enabled)
        .map(item => `- ${copy.coverageNames[item.key].title}: ¥${formatMoney(item.finalPremiumYuan)} (${item.sharePercent}%)`),
    ]
    return lines.join('\n')
  }, [result, copy])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Preset Scenarios & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{copy.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {result && <CopyButton text={summaryText} label={copy.copySummary} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {copy.clearBtn}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {CAR_INSURANCE_PRESETS.map(preset => {
              const label = copy.presetLabels[preset.id]
              const active = activePresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left rounded-lg border p-2.5 transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 bg-gray-50/50 dark:bg-gray-950/30'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Vehicle & Driver Parameters */}
          <div className="lg:col-span-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Car className="w-4 h-4 text-brand-500" />
                <span>{copy.inputTitle}</span>
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
                {(['wan', 'yuan'] as const).map(unit => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => handleUnitChange(unit)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      form.amountUnit === unit
                        ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {unit === 'wan' ? copy.unitWan : copy.unitYuan}
                  </button>
                ))}
              </div>
            </div>

            {/* Purchase Price + Quick Price Tiers */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {copy.purchasePriceLabel(form.amountUnit)}
              </label>
              <input
                type="number"
                min="0"
                step={form.amountUnit === 'wan' ? '0.5' : '1000'}
                value={form.purchasePrice}
                onChange={e => updateField('purchasePrice', e.target.value)}
                placeholder={copy.purchasePricePlaceholder(form.amountUnit)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {QUICK_PRICE_TIERS_WAN.map(wan => (
                  <button
                    key={wan}
                    type="button"
                    onClick={() =>
                      updateField(
                        'purchasePrice',
                        form.amountUnit === 'wan' ? String(wan) : String(wan * 10_000)
                      )
                    }
                    className="px-2.5 py-1 rounded-md text-xs border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {copy.priceTierLabel(wan)}
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle Power Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {copy.vehicleTypeLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['fuel', 'nev'] as const).map(vt => {
                  const active = form.vehicleType === vt
                  return (
                    <button
                      key={vt}
                      type="button"
                      onClick={() => updateField('vehicleType', vt)}
                      className={`flex items-start gap-2.5 p-3 rounded-lg border text-left transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      {vt === 'fuel' ? (
                        <Fuel className="w-4 h-4 mt-0.5 text-amber-500 shrink-0" />
                      ) : (
                        <Zap className="w-4 h-4 mt-0.5 text-emerald-500 shrink-0" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {copy.vehicleTypes[vt].title}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {copy.vehicleTypes[vt].hint}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Age & Seats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {copy.vehicleAgeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="1"
                  value={form.vehicleAgeYears}
                  onChange={e => updateField('vehicleAgeYears', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{copy.vehicleAgeHint}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {copy.seatCountLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="2"
                    max="9"
                    step="1"
                    value={form.seatCount}
                    onChange={e => updateField('seatCount', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {[5, 7].map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateField('seatCount', String(s))}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium shrink-0 transition-colors ${
                        form.seatCount === String(s)
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{copy.seatCountHint}</p>
              </div>
            </div>

            {/* Owner Age & Driving Years */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {copy.ownerAgeLabel}
                </label>
                <input
                  type="number"
                  min="18"
                  max="75"
                  step="1"
                  value={form.ownerAge}
                  onChange={e => updateField('ownerAge', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {copy.drivingYearsLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  max="57"
                  step="1"
                  value={form.drivingYears}
                  onChange={e => updateField('drivingYears', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Claim-Free Years & Claims Last Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {copy.claimFreeYearsLabel}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="1"
                    value={form.claimFreeYears}
                    onChange={e => updateField('claimFreeYears', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {[0, 1, 2, 3].map(y => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setActivePresetId('')
                        setForm(prev => ({
                          ...prev,
                          claimFreeYears: String(y),
                          claimsLastYear: y > 0 ? '0' : prev.claimsLastYear,
                        }))
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium shrink-0 ${
                        form.claimFreeYears === String(y)
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {y === 3 ? '3+' : y}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  {copy.claimsLastYearLabel}
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="1"
                    value={form.claimsLastYear}
                    onChange={e => updateField('claimsLastYear', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {[0, 1, 2, 3].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateField('claimsLastYear', String(c))}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium shrink-0 ${
                        form.claimsLastYear === String(c)
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {result?.claimFreeResetByClaims && (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                <Info className="w-4 h-4 shrink-0" />
                <span>{copy.claimFreeResetBanner}</span>
              </div>
            )}

            {/* City Tier */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {copy.cityTierLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['tier1', 'tier2', 'tier3'] as const).map(tier => {
                  const active = form.cityTier === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => updateField('cityTier', tier)}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {copy.cityTiers[tier].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {copy.cityTiers[tier].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right: Coverage Selection */}
          <div className="lg:col-span-6 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Shield className="w-4 h-4 text-brand-500" />
                <span>{copy.coverageTitle}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuickCoverageMode('all')}
                  className="px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  {copy.selectAllBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickCoverageMode('basic')}
                  className="px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  {copy.selectBasicBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setQuickCoverageMode('none')}
                  className="px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  {copy.clearCovBtn}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {/* Compulsory */}
              <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.compulsoryEnabled}
                  onChange={e => updateField('compulsoryEnabled', e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {copy.coverageNames.compulsory.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.coverageNames.compulsory.desc}
                  </div>
                </div>
              </label>

              {/* Vehicle Damage */}
              <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.damageEnabled}
                  onChange={e => updateField('damageEnabled', e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {copy.coverageNames.damage.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.coverageNames.damage.desc}
                  </div>
                </div>
              </label>

              {/* Third-Party Liability + Coverage Tier */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.thirdPartyEnabled}
                    onChange={e => updateField('thirdPartyEnabled', e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {copy.coverageNames.thirdParty.title}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {copy.coverageNames.thirdParty.desc}
                    </div>
                  </div>
                </label>
                {form.thirdPartyEnabled && (
                  <div className="pl-7">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      {copy.thirdPartyTierLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {THIRD_PARTY_TIERS_WAN.map((wan: ThirdPartyCoverageWan) => (
                        <button
                          key={wan}
                          type="button"
                          onClick={() => updateField('thirdPartyCoverageWan', wan)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            form.thirdPartyCoverageWan === wan
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                              : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-300'
                          }`}
                        >
                          {copy.thirdPartyTierUnit(wan)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Passenger Liability + Per-Seat Tier */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.passengerEnabled}
                    onChange={e => updateField('passengerEnabled', e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {copy.coverageNames.passenger.title}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {copy.coverageNames.passenger.desc}
                    </div>
                  </div>
                </label>
                {form.passengerEnabled && (
                  <div className="pl-7">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      {copy.passengerTierLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PASSENGER_TIERS_WAN.map((wan: PassengerCoveragePerSeatWan) => (
                        <button
                          key={wan}
                          type="button"
                          onClick={() => updateField('passengerCoveragePerSeatWan', wan)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            form.passengerCoveragePerSeatWan === wan
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                              : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-300'
                          }`}
                        >
                          {copy.passengerTierUnit(wan)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Theft */}
              <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.theftEnabled}
                  onChange={e => updateField('theftEnabled', e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {copy.coverageNames.theft.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.coverageNames.theft.desc}
                  </div>
                </div>
              </label>

              {/* Scratch + Tier */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.scratchEnabled}
                    onChange={e => updateField('scratchEnabled', e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {copy.coverageNames.scratch.title}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {copy.coverageNames.scratch.desc}
                    </div>
                  </div>
                </label>
                {form.scratchEnabled && (
                  <div className="pl-7">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      {copy.scratchTierLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SCRATCH_TIERS_YUAN.map((yuan: ScratchCoverageYuan) => (
                        <button
                          key={yuan}
                          type="button"
                          onClick={() => updateField('scratchCoverageYuan', yuan)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                            form.scratchCoverageYuan === yuan
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400'
                              : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-300'
                          }`}
                        >
                          {copy.scratchTierUnit(yuan)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Deductible Waiver */}
              <label className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.deductibleWaiverEnabled}
                  onChange={e => updateField('deductibleWaiverEnabled', e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {copy.coverageNames.deductibleWaiver.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.coverageNames.deductibleWaiver.desc}
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {!outcome.ok && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
            <div className="flex items-center gap-2 font-semibold mb-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{copy.errorTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-1">
              {outcome.errors.map((err, idx) => (
                <li key={`${err.code}-${idx}`}>{copy.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-xl border border-brand-200 dark:border-brand-900 bg-brand-50/60 dark:bg-brand-950/20 p-4">
                <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
                  {copy.kpiTotalTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-1 tabular-nums">
                  ¥{formatMoney(result.totalAnnualPremiumYuan)}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  {copy.kpiTotalSub(formatMoney(result.monthlyEquivalentYuan))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {copy.kpiCompulsoryTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-1 tabular-nums">
                  ¥{formatMoney(result.compulsoryPremiumYuan)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {copy.kpiCompulsorySub(
                    formatMoney(result.compulsoryBaseYuan),
                    formatFactor(result.compulsoryFactor)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {copy.kpiCommercialTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-1 tabular-nums">
                  ¥{formatMoney(result.commercialTotalYuan)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {copy.kpiCommercialSub(formatFactor(result.commercialCombinedFactor))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {copy.kpiActualValueTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-50 mt-1 tabular-nums">
                  ¥{formatMoney(result.actualVehicleValueYuan)}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {copy.kpiActualValueSub(String(Math.round(result.depreciationRate * 1000) / 10))}
                </div>
              </div>
            </div>

            {/* Factor Strip */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                {copy.factorStripTitle}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {[
                  { label: copy.factorLabels.compulsory, val: formatFactor(result.compulsoryFactor) },
                  { label: copy.factorLabels.ncd, val: formatFactor(result.commercialNcdFactor) },
                  { label: copy.factorLabels.claimSurcharge, val: formatFactor(result.commercialClaimSurchargeFactor) },
                  { label: copy.factorLabels.city, val: formatFactor(result.cityFactor) },
                  { label: copy.factorLabels.driver, val: formatFactor(result.driverFactor) },
                  { label: copy.factorLabels.powerType, val: formatFactor(result.vehicleTypeFactor) },
                  { label: copy.factorLabels.combined, val: formatFactor(result.commercialCombinedFactor), highlight: true },
                ].map(item => (
                  <div
                    key={item.label}
                    className={`rounded-lg border px-3 py-2 ${
                      item.highlight
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/50 dark:bg-brand-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/30'
                    }`}
                  >
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{item.label}</div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5 tabular-nums">
                      {item.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Coverage Breakdown Table + Stacked Share Bar */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {copy.breakdownTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{copy.breakdownSub}</p>
              </div>

              {/* Stacked Composition Bar */}
              {result.totalAnnualPremiumYuan > 0 && (
                <div className="space-y-2">
                  <div className="h-4 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                    {result.coverages
                      .filter(c => c.enabled && c.finalPremiumYuan > 0)
                      .map(c => (
                        <div
                          key={c.key}
                          style={{
                            width: `${c.sharePercent}%`,
                            backgroundColor: COVERAGE_COLORS[c.key],
                          }}
                          title={`${copy.coverageNames[c.key].title}: ${c.sharePercent}%`}
                        />
                      ))}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-600 dark:text-gray-400">
                    {result.coverages
                      .filter(c => c.enabled && c.finalPremiumYuan > 0)
                      .map(c => (
                        <span key={c.key} className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: COVERAGE_COLORS[c.key] }}
                          />
                          <span>
                            {copy.coverageNames[c.key].title} ({c.sharePercent}%)
                          </span>
                        </span>
                      ))}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{copy.colCoverage}</th>
                      <th className="py-2 px-4 font-medium text-right">{copy.colBase}</th>
                      <th className="py-2 px-4 font-medium text-right">{copy.colFinal}</th>
                      <th className="py-2 pl-4 font-medium text-right">{copy.colShare}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {result.coverages.map(item => (
                      <tr key={item.key} className={!item.enabled ? 'opacity-50' : ''}>
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: COVERAGE_COLORS[item.key] }}
                            />
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {copy.coverageNames[item.key].title}
                            </span>
                            {!item.enabled && (
                              <span className="text-[11px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">
                                {copy.disabledTag}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-gray-600 dark:text-gray-400">
                          ¥{formatMoney(item.basePremiumYuan)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(item.finalPremiumYuan)}
                        </td>
                        <td className="py-2.5 pl-4 text-right tabular-nums text-gray-600 dark:text-gray-400">
                          {item.sharePercent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Third-Party Comparison & NEV vs Fuel Comparison */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* 100万/200万/300万 Third Party Liability Comparison */}
              <div className="xl:col-span-7 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {copy.thirdPartyCompareTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.thirdPartyCompareSub}
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{copy.colCoverageTier}</th>
                        <th className="py-2 px-3 font-medium text-right">{copy.colThirdPartyPremium}</th>
                        <th className="py-2 px-3 font-medium text-right">{copy.colTotalAnnual}</th>
                        <th className="py-2 pl-3 font-medium text-right">{copy.colDiff100}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                      {result.thirdPartyComparisons.map(row => (
                        <tr
                          key={row.coverageWan}
                          className={
                            row.isSelected ? 'bg-brand-50/50 dark:bg-brand-950/20' : ''
                          }
                        >
                          <td className="py-2.5 pr-3 font-medium text-gray-900 dark:text-gray-100">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{copy.thirdPartyTierUnit(row.coverageWan)}</span>
                              {row.isSelected && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                  {copy.currentTag}
                                </span>
                              )}
                              {row.coverageWan === 200 && (
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                                  {copy.recommendedTag}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums">
                            ¥{formatMoney(row.thirdPartyPremiumYuan)}
                          </td>
                          <td className="py-2.5 px-3 text-right tabular-nums font-semibold">
                            ¥{formatMoney(row.totalAnnualPremiumYuan)}
                          </td>
                          <td className="py-2.5 pl-3 text-right tabular-nums text-amber-600 dark:text-amber-400">
                            {row.diffVs100WanYuan === 0 ? '—' : `+¥${formatMoney(row.diffVs100WanYuan)}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* NEV vs Fuel Comparison */}
              <div className="xl:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {copy.nevCompareTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {copy.nevCompareSub}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`rounded-lg border p-3 ${
                      result.vehicleType === 'fuel'
                        ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/20'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                      <Fuel className="w-3.5 h-3.5 text-amber-500" />
                      <span>{copy.fuelLabel}</span>
                    </div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1 tabular-nums">
                      ¥{formatMoney(result.fuelVsNev.fuelTotalYuan)}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                      {copy.kpiCommercialTitle}: ¥{formatMoney(result.fuelVsNev.fuelCommercialYuan)}
                    </div>
                  </div>

                  <div
                    className={`rounded-lg border p-3 ${
                      result.vehicleType === 'nev'
                        ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/20'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                      <Zap className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{copy.nevLabel}</span>
                    </div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1 tabular-nums">
                      ¥{formatMoney(result.fuelVsNev.nevTotalYuan)}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                      {copy.kpiCommercialTitle}: ¥{formatMoney(result.fuelVsNev.nevCommercialYuan)}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 p-3 text-xs text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="font-semibold">
                    {copy.nevDiffSummary(
                      formatMoney(result.fuelVsNev.diffYuan),
                      String(result.fuelVsNev.diffPercent)
                    )}
                  </div>
                  <p className="text-emerald-800/90 dark:text-emerald-300/90">
                    {copy.nevEqualCompulsoryNote}
                  </p>
                </div>
              </div>
            </div>

            {/* Next-Year Claim Impact Forecast */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-500" />
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {copy.claimForecastTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{copy.claimForecastSub}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{copy.colClaimsScenario}</th>
                      <th className="py-2 px-4 font-medium text-right">{copy.colCompulsoryFactor}</th>
                      <th className="py-2 px-4 font-medium text-right">{copy.colCommercialFactor}</th>
                      <th className="py-2 px-4 font-medium text-right">{copy.colProjectedTotal}</th>
                      <th className="py-2 pl-4 font-medium text-right">{copy.colDiffNoClaim}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {result.claimForecast.map(row => (
                      <tr
                        key={row.claimsCount}
                        className={row.isCurrent ? 'bg-brand-50/50 dark:bg-brand-950/20' : ''}
                      >
                        <td className="py-2.5 pr-4 font-medium text-gray-900 dark:text-gray-100">
                          {copy.claimScenarioLabel(row.claimsCount)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">
                          {formatFactor(row.compulsoryFactor)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">
                          {formatFactor(row.commercialFactor)}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                          ¥{formatMoney(row.totalAnnualPremiumYuan)}
                        </td>
                        <td className="py-2.5 pl-4 text-right tabular-nums text-rose-600 dark:text-rose-400">
                          {row.diffVsNoClaimYuan === 0
                            ? '—'
                            : `+¥${formatMoney(row.diffVsNoClaimYuan)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Advice & Disclaimer */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <ShieldCheck className="w-4 h-4 text-brand-500" />
                <span>{copy.adviceTitle}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 space-y-1">
                  <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{copy.adviceClaimTitle}</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {copy.adviceClaimBody(
                      formatMoney(result.diagnostics.oneClaimNextYearIncreaseYuan),
                      String(result.diagnostics.oneClaimNextYearIncreasePct),
                      result.claimsLastYear
                    )}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 space-y-1">
                  <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{copy.adviceThirdPartyTitle}</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {result.diagnostics.missingThirdPartyWarning
                      ? copy.adviceThirdPartyMissing
                      : result.diagnostics.lowThirdPartyWarning
                        ? copy.adviceThirdPartyLow(
                            formatMoney(
                              (result.thirdPartyComparisons[1]?.diffVs100WanYuan ?? 0)
                            )
                          )
                        : copy.adviceThirdPartyGood}
                  </p>
                </div>

                <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-3.5 space-y-1">
                  <div className="font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-brand-500 shrink-0" />
                    <span>{copy.adviceWaiverTitle}</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {form.deductibleWaiverEnabled
                      ? copy.adviceWaiverEnabled(formatMoney(result.deductibleWaiverYuan))
                      : copy.adviceWaiverDisabled}
                  </p>
                </div>

                {result.diagnostics.isOldCar && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 space-y-1">
                    <div className="font-semibold text-amber-900 dark:text-amber-200">
                      {copy.adviceOldCarTitle}
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                      {copy.adviceOldCarBody(
                        result.vehicleAgeYears,
                        formatWan(result.actualVehicleValueYuan),
                        String(result.diagnostics.damageToValueRatioPct)
                      )}
                    </p>
                  </div>
                )}
              </div>

              {result.diagnostics.scratchOverAgeWarning && (
                <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
                  {copy.adviceScratchOverAge}
                </div>
              )}

              {result.diagnostics.theftOverlapNote && (
                <div className="text-xs text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 rounded-lg px-3 py-2">
                  {copy.adviceTheftOverlap}
                </div>
              )}

              <div className="text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
                {copy.disclaimer}
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
