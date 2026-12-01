import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MEDICAL_COVERAGE_MAX_WAN,
  MEDICAL_COVERAGE_MIN_WAN,
  MEDICAL_COVERAGE_PRESETS_WAN,
  PASSENGER_COVERAGE_MAX_WAN,
  PASSENGER_COVERAGE_MIN_WAN,
  PASSENGER_COVERAGE_PRESETS_WAN,
  QUICK_PRICE_TIERS_WAN,
  SCRATCH_COVERAGE_MAX_YUAN,
  SCRATCH_COVERAGE_MIN_YUAN,
  SCRATCH_COVERAGE_PRESETS_YUAN,
  THIRD_PARTY_COVERAGE_MAX_WAN,
  THIRD_PARTY_COVERAGE_MIN_WAN,
  THIRD_PARTY_COVERAGE_PRESETS_WAN,
  calculateCarTotalCost,
  getInsurancePresetFields,
  type AmountUnit,
  type CarTotalCostErrorCode,
  type InsurancePreset,
  type PriceInputMode,
  type SeatTier,
  type VehicleType,
} from '../../lib/carTotalCostCalculator'
import {
  AlertCircle,
  Bike,
  Calculator,
  Car,
  CheckCircle2,
  Info,
  Receipt,
  Shield,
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

function scalePriceInput(raw: string, factor: number): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return raw
  const scaled = num * factor
  return Number.isInteger(scaled) ? String(scaled) : String(Number(scaled.toFixed(6)))
}

interface UiCopy {
  presetsTitle: string
  tierLabel: (wan: number) => string
  copyResult: string
  clear: string
  inputTitle: string
  unitLabel: string
  unitWan: string
  unitYuan: string
  priceLabel: (unit: AmountUnit, mode: PriceInputMode) => string
  pricePlaceholder: (unit: AmountUnit) => string
  priceModeLabel: string
  priceModeIncluded: string
  priceModeIncludedHint: string
  priceModeExcluded: string
  priceModeExcludedHint: string
  vehicleTypeLabel: string
  vehicleTypes: Record<VehicleType, { title: string; hint: string }>
  seatTierLabel: string
  seatUnder6: string
  seat6Plus: string
  motorcycleExemptToggle: string
  nevPolicyNote: string
  insuranceSectionTitle: string
  insurancePresetLabel: string
  insurancePresets: Record<Exclude<InsurancePreset, 'custom'>, { title: string; hint: string }>
  customBadge: string
  compulsoryLabel: string
  compulsoryHint: (vehicleType: VehicleType, seatTier: SeatTier) => string
  damageLabel: string
  damageHint: string
  thirdPartyLabel: string
  thirdPartyCoverageLabel: string
  thirdPartyRangeHint: string
  optionalAddonsTitle: string
  passengerLabel: string
  passengerUnitHint: string
  medicalLabel: string
  medicalUnitHint: string
  scratchLabel: string
  scratchUnitHint: string
  feesSectionTitle: string
  plateFeeLabel: string
  plateFeePlaceholder: string
  otherFeeLabel: string
  otherFeePlaceholder: string
  kpiLandedTotal: string
  kpiLandedHint: string
  kpiPurchaseTax: string
  kpiInsuranceTotal: string
  kpiInsuranceHint: (compulsory: number, commercial: number) => string
  kpiMarkupRatio: string
  kpiMarkupHint: (extraYuan: number) => string
  exemptBadge: string
  partialExemptBadge: string
  wanSuffix: string
  compositionTitle: string
  barBareCar: string
  barTax: string
  barInsurance: string
  barFees: string
  breakdownTitle: string
  rows: {
    bareCarIncluded: string
    taxablePrice: string
    grossTax: string
    exemption: string
    payableTax: string
    compulsory: string
    damage: string
    thirdParty: (covWan: string) => string
    passenger: (covWan: string) => string
    medicalExtra: (covWan: string) => string
    scratch: (covYuan: string) => string
    insuranceTotal: string
    plateFee: string
    otherFee: string
    landedTotal: string
    markupPercent: string
  }
  comparisonTitle: string
  comparisonSubtitle: string
  compColType: string
  compColTax: string
  compColInsurance: string
  compColFees: string
  compColLanded: string
  compColMarkup: string
  compColDiff: string
  compRowFuel: string
  compRowNev: string
  compRowMoto: string
  activeTag: string
  policyTitle: string
  policyBullets: string[]
  errors: Record<CarTotalCostErrorCode, string>
  copySummary: {
    header: string
    vehicleType: string
    bareCar: string
    payableTax: string
    insuranceTotal: string
    plateFee: string
    otherFee: string
    landedTotal: string
    markup: string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常用车价快捷档位',
    tierLabel: wan => `${wan} 万`,
    copyResult: '复制结果',
    clear: '清空',
    inputTitle: '车辆与价格参数',
    unitLabel: '金额单位',
    unitWan: '万元',
    unitYuan: '元',
    priceLabel: (unit, mode) =>
      `${mode === 'tax_included' ? '含税裸车价（发票价）' : '不含税裸车价'}（${unit === 'wan' ? '万元' : '元'}）`,
    pricePlaceholder: unit => (unit === 'wan' ? '例如：15' : '例如：150000'),
    priceModeLabel: '裸车价输入口径',
    priceModeIncluded: '含税价（÷ 1.13 计税）',
    priceModeIncludedHint: '常见 4S 店成交报价',
    priceModeExcluded: '不含税价（× 1.13 还原含税价）',
    priceModeExcludedHint: '发票“不含税价格”栏',
    vehicleTypeLabel: '车辆类型',
    vehicleTypes: {
      fuel: { title: '燃油汽车', hint: '购置税按 10% 计征' },
      nev: { title: '新能源汽车', hint: '按现行参考免征口径' },
      motorcycle: { title: '摩托车', hint: '参考 10% 计征（≤150cc 免税）' },
    },
    seatTierLabel: '座位数档位（交强险）',
    seatUnder6: '6 座以下（¥950/年）',
    seat6Plus: '6 座及以上（¥1,100/年）',
    motorcycleExemptToggle: '排气量 ≤ 150cc（依法免征购置税）',
    nevPolicyNote: '注：新能源按现行参考免征口径（单车免税额上限 3 万元）处理，具体以税务部门最新规定为准。',
    insuranceSectionTitle: '保险方案与保额选择',
    insurancePresetLabel: '保险档位预设',
    insurancePresets: {
      compulsory_only: { title: '只买交强险', hint: '仅勾选交强险，不含商业险' },
      standard: { title: '经济实用档', hint: '交强险 + 车损险 + 三者 200 万' },
      comprehensive: { title: '全面保障档', hint: '交强险 + 车损 + 三者 300 万 + 附加险' },
    },
    customBadge: '自定义配置',
    compulsoryLabel: '交强险（必买参考）',
    compulsoryHint: (vt, st) =>
      vt === 'motorcycle'
        ? '摩托车参考保费 ¥400/年'
        : st === '6plus'
        ? '家用 6 座及以上 ¥1,100/年'
        : '家用 6 座以下 ¥950/年',
    damageLabel: '机动车损失险（车损险）',
    damageHint: '按含税车价估算参考保费（约 580 + 车价 × 1.08%）',
    thirdPartyLabel: '第三者责任险（三者险）',
    thirdPartyCoverageLabel: '三者险保额（万元）',
    thirdPartyRangeHint: `支持 ${THIRD_PARTY_COVERAGE_MIN_WAN}–${THIRD_PARTY_COVERAGE_MAX_WAN} 万元`,
    optionalAddonsTitle: '可选商业附加险',
    passengerLabel: '车上人员责任险（座位险）',
    passengerUnitHint: `万元/座（${PASSENGER_COVERAGE_MIN_WAN}–${PASSENGER_COVERAGE_MAX_WAN} 万）`,
    medicalLabel: '医保外医疗费用责任险',
    medicalUnitHint: `万元（${MEDICAL_COVERAGE_MIN_WAN}–${MEDICAL_COVERAGE_MAX_WAN} 万）`,
    scratchLabel: '车身划痕损失险',
    scratchUnitHint: `元（${SCRATCH_COVERAGE_MIN_YUAN}–${SCRATCH_COVERAGE_MAX_YUAN} 元）`,
    feesSectionTitle: '上牌及其他费用',
    plateFeeLabel: '上牌费（元）',
    plateFeePlaceholder: '例如：500',
    otherFeeLabel: '其他费用（元，可选）',
    otherFeePlaceholder: '例如：0（如选装、代办等）',
    kpiLandedTotal: '预估落地总价',
    kpiLandedHint: '含税裸车价 + 购置税 + 保险 + 上牌及其他',
    kpiPurchaseTax: '应缴车辆购置税',
    kpiInsuranceTotal: '保险费用合计',
    kpiInsuranceHint: (c, m) => `交强 ¥${formatMoney(c)} + 商业 ¥${formatMoney(m)}`,
    kpiMarkupRatio: '落地价较裸车价上浮',
    kpiMarkupHint: extra => `多出费用合计：¥${formatMoney(extra)}`,
    exemptBadge: '免征购置税',
    partialExemptBadge: '部分减免',
    wanSuffix: '万元',
    compositionTitle: '落地总价费用构成占比',
    barBareCar: '含税裸车价',
    barTax: '车辆购置税',
    barInsurance: '保险合计',
    barFees: '上牌及其他',
    breakdownTitle: '购车落地费用明细表',
    rows: {
      bareCarIncluded: '含税裸车价（含 13% 增值税）',
      taxablePrice: '不含税计税价格（÷ 1.13）',
      grossTax: '法定 10% 购置税额',
      exemption: '新能源 / 政策免征减免额',
      payableTax: '实际应缴购置税',
      compulsory: '交强险',
      damage: '车损险（参考估算）',
      thirdParty: cov => `第三者责任险（保额 ${cov} 万元）`,
      passenger: cov => `车上人员责任险（${cov} 万元/座）`,
      medicalExtra: cov => `医保外医疗费用责任险（${cov} 万元）`,
      scratch: cov => `车身划痕损失险（${cov} 元）`,
      insuranceTotal: '保险费用合计',
      plateFee: '上牌费',
      otherFee: '其他费用',
      landedTotal: '落地总价',
      markupPercent: '落地价较含税裸车价上浮比例',
    },
    comparisonTitle: '同车价燃油 / 新能源 / 摩托车横向对比',
    comparisonSubtitle: '保持当前裸车价、保险勾选及上牌其他费用完全一致下的对比结果',
    compColType: '车辆类型',
    compColTax: '应缴购置税',
    compColInsurance: '保险合计',
    compColFees: '上牌/其他',
    compColLanded: '落地总价',
    compColMarkup: '上浮比例',
    compColDiff: '相对燃油车差额',
    compRowFuel: '燃油汽车（10% 计征）',
    compRowNev: '新能源汽车（参考免征）',
    compRowMoto: '摩托车（参考口径）',
    activeTag: '当前所选',
    policyTitle: '计算口径与参考说明',
    policyBullets: [
      '购置税口径：法定税率为不含税价 × 10%（含税价需先除以 1.13 剔除 13% 增值税）。新能源汽车按现行参考免征口径（单车免税上限 3 万元，超过部分按 10% 征收）测算，实际以税务部门最新规定为准。',
      '保险费率为参考估算值：交强险首年家用 6 座以下 ¥950、6 座及以上 ¥1,100；商业险随车价、保额、地区及上年出险记录浮动，实际报价以保险公司出单为准。',
      '上牌费与其他费用：车管所自行上牌工本费通常在 ¥120–¥500 左右，4S 店代办上牌或其他选装/服务费用可按实际报价填入。',
    ],
    errors: {
      empty_price: '请输入裸车价格后再计算。',
      invalid_price: '裸车价格格式无效，请输入合法数字。',
      negative_price: '裸车价格不能为负数，请输入大于 0 的金额。',
      zero_price: '裸车价格不能为 0，请输入大于 0 的金额。',
      price_out_of_range: '裸车价格超出支持范围（最高 1 亿元）。',
      invalid_third_party_coverage: '三者险保额格式无效，请输入合法数字。',
      third_party_coverage_out_of_range: `三者险保额越界，请输入 ${THIRD_PARTY_COVERAGE_MIN_WAN}–${THIRD_PARTY_COVERAGE_MAX_WAN} 万元之间的数值。`,
      invalid_passenger_coverage: '车上人员责任险保额格式无效，请输入合法数字。',
      passenger_coverage_out_of_range: `车上人员责任险保额越界，请输入 ${PASSENGER_COVERAGE_MIN_WAN}–${PASSENGER_COVERAGE_MAX_WAN} 万元/座。`,
      invalid_medical_coverage: '医保外医疗费用责任险保额格式无效，请输入合法数字。',
      medical_coverage_out_of_range: `医保外用药险保额越界，请输入 ${MEDICAL_COVERAGE_MIN_WAN}–${MEDICAL_COVERAGE_MAX_WAN} 万元。`,
      invalid_scratch_coverage: '划痕险保额格式无效，请输入合法数字。',
      scratch_coverage_out_of_range: `划痕险保额越界，请输入 ${SCRATCH_COVERAGE_MIN_YUAN}–${SCRATCH_COVERAGE_MAX_YUAN} 元。`,
      invalid_plate_fee: '上牌费格式无效，请输入合法数字。',
      negative_plate_fee: '上牌费不能为负数。',
      plate_fee_out_of_range: '上牌费超出合理范围（0–50,000 元）。',
      invalid_other_fee: '其他费用格式无效，请输入合法数字。',
      negative_other_fee: '其他费用不能为负数。',
      other_fee_out_of_range: '其他费用超出支持范围（最高 1,000 万元）。',
    },
    copySummary: {
      header: '购车落地价计算结果',
      vehicleType: '车辆类型',
      bareCar: '含税裸车价',
      payableTax: '应缴购置税',
      insuranceTotal: '保险费用合计',
      plateFee: '上牌费',
      otherFee: '其他费用',
      landedTotal: '预估落地总价',
      markup: '落地价较裸车价上浮',
      note: '注：购置税与保险按现行参考口径测算，具体以税务部门最新规定及保险公司实际报价为准。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Car Price Presets',
    tierLabel: wan => `¥${wan}0k`,
    copyResult: 'Copy Result',
    clear: 'Clear',
    inputTitle: 'Vehicle & Price Inputs',
    unitLabel: 'Unit',
    unitWan: '×10k CNY',
    unitYuan: 'CNY (¥)',
    priceLabel: (unit, mode) =>
      `${mode === 'tax_included' ? 'Bare Car Price (Incl. VAT)' : 'Bare Car Price (Excl. VAT)'} (${unit === 'wan' ? '×10k CNY' : 'CNY'})`,
    pricePlaceholder: unit => (unit === 'wan' ? 'e.g. 15' : 'e.g. 150000'),
    priceModeLabel: 'Price Input Basis',
    priceModeIncluded: 'VAT-Included (÷ 1.13)',
    priceModeIncludedHint: 'Standard dealer quote incl. 13% VAT',
    priceModeExcluded: 'VAT-Excluded (× 1.13)',
    priceModeExcludedHint: 'Net invoice price before 13% VAT',
    vehicleTypeLabel: 'Vehicle Type',
    vehicleTypes: {
      fuel: { title: 'Fuel Car', hint: '10% purchase tax on taxable base' },
      nev: { title: 'New Energy (NEV)', hint: 'Reference tax exemption policy' },
      motorcycle: { title: 'Motorcycle', hint: '10% tax (>150cc) / exempt (≤150cc)' },
    },
    seatTierLabel: 'Seating Capacity (Compulsory Insurance)',
    seatUnder6: 'Under 6 Seats (¥950/yr)',
    seat6Plus: '6+ Seats (¥1,100/yr)',
    motorcycleExemptToggle: 'Displacement ≤ 150cc (Statutory tax exempt)',
    nevPolicyNote: 'Note: NEV purchase tax follows the reference exemption cap (¥30,000 per vehicle) and is subject to the latest tax authority rules.',
    insuranceSectionTitle: 'Insurance Tier & Coverages',
    insurancePresetLabel: 'Insurance Presets',
    insurancePresets: {
      compulsory_only: { title: 'Compulsory Only', hint: 'Mandatory traffic insurance only' },
      standard: { title: 'Standard Package', hint: 'Compulsory + Damage + ¥2M Third-Party' },
      comprehensive: { title: 'Comprehensive', hint: 'Compulsory + Damage + ¥3M 3rd-Party + Add-ons' },
    },
    customBadge: 'Custom Selection',
    compulsoryLabel: 'Compulsory Traffic Insurance',
    compulsoryHint: (vt, st) =>
      vt === 'motorcycle'
        ? 'Motorcycle reference: ¥400/yr'
        : st === '6plus'
        ? '6+ seats reference: ¥1,100/yr'
        : 'Under 6 seats reference: ¥950/yr',
    damageLabel: 'Vehicle Damage Insurance',
    damageHint: 'Estimated from VAT-included price (~¥580 + 1.08%)',
    thirdPartyLabel: 'Third-Party Liability Insurance',
    thirdPartyCoverageLabel: 'Coverage Limit (×10k CNY)',
    thirdPartyRangeHint: `Range: ${THIRD_PARTY_COVERAGE_MIN_WAN}–${THIRD_PARTY_COVERAGE_MAX_WAN} (×10k CNY)`,
    optionalAddonsTitle: 'Optional Commercial Add-ons',
    passengerLabel: 'Driver & Passenger Seat Liability',
    passengerUnitHint: `×10k CNY/seat (${PASSENGER_COVERAGE_MIN_WAN}–${PASSENGER_COVERAGE_MAX_WAN})`,
    medicalLabel: 'Non-Medicare Medical Expense Rider',
    medicalUnitHint: `×10k CNY (${MEDICAL_COVERAGE_MIN_WAN}–${MEDICAL_COVERAGE_MAX_WAN})`,
    scratchLabel: 'Body Scratch Coverage',
    scratchUnitHint: `CNY (${SCRATCH_COVERAGE_MIN_YUAN}–${SCRATCH_COVERAGE_MAX_YUAN})`,
    feesSectionTitle: 'Registration & Other Fees',
    plateFeeLabel: 'License Plate / Registration Fee (CNY)',
    plateFeePlaceholder: 'e.g. 500',
    otherFeeLabel: 'Other Fees (CNY, Optional)',
    otherFeePlaceholder: 'e.g. 0 (accessories, service fee, etc.)',
    kpiLandedTotal: 'Estimated Total On-Road Cost',
    kpiLandedHint: 'Bare car + purchase tax + insurance + fees',
    kpiPurchaseTax: 'Payable Purchase Tax',
    kpiInsuranceTotal: 'Total Insurance Cost',
    kpiInsuranceHint: (c, m) => `Compulsory ¥${formatMoney(c)} + Commercial ¥${formatMoney(m)}`,
    kpiMarkupRatio: 'Markup Over Bare Car Price',
    kpiMarkupHint: extra => `Total extra cost: ¥${formatMoney(extra)}`,
    exemptBadge: 'Tax Exempt',
    partialExemptBadge: 'Partially Exempt',
    wanSuffix: '×10k CNY',
    compositionTitle: 'On-Road Cost Composition',
    barBareCar: 'Bare Car Price',
    barTax: 'Purchase Tax',
    barInsurance: 'Insurance',
    barFees: 'Plate & Other Fees',
    breakdownTitle: 'Detailed On-Road Cost Breakdown',
    rows: {
      bareCarIncluded: 'Bare Car Price (Incl. 13% VAT)',
      taxablePrice: 'Taxable Price (Excl. VAT)',
      grossTax: 'Gross 10% Purchase Tax',
      exemption: 'NEV / Policy Tax Exemption',
      payableTax: 'Payable Purchase Tax',
      compulsory: 'Compulsory Traffic Insurance',
      damage: 'Vehicle Damage Insurance (Est.)',
      thirdParty: cov => `Third-Party Liability (¥${cov}0k)`,
      passenger: cov => `Seat Liability (¥${cov}0k/seat)`,
      medicalExtra: cov => `Non-Medicare Medical Rider (¥${cov}0k)`,
      scratch: cov => `Scratch Coverage (¥${cov})`,
      insuranceTotal: 'Total Insurance',
      plateFee: 'Registration / Plate Fee',
      otherFee: 'Other Fees',
      landedTotal: 'Total On-Road Cost',
      markupPercent: 'Markup Ratio vs. Bare Car Price',
    },
    comparisonTitle: 'Fuel vs. NEV vs. Motorcycle Comparison',
    comparisonSubtitle: 'Comparing total on-road cost with identical car price, insurance & fees',
    compColType: 'Vehicle Type',
    compColTax: 'Purchase Tax',
    compColInsurance: 'Insurance',
    compColFees: 'Plate/Other',
    compColLanded: 'Total Cost',
    compColMarkup: 'Markup %',
    compColDiff: 'Diff vs. Fuel Car',
    compRowFuel: 'Fuel Car (10% Tax)',
    compRowNev: 'NEV (Reference Exempt)',
    compRowMoto: 'Motorcycle (Reference)',
    activeTag: 'Selected',
    policyTitle: 'Calculation Notes & Disclaimer',
    policyBullets: [
      'Purchase Tax: Calculated as VAT-excluded price × 10% (VAT-included quotes are divided by 1.13). NEV follows the reference ¥30,000 exemption cap; subject to the latest tax authority regulations.',
      'Insurance Estimates: Compulsory traffic insurance is ¥950 (<6 seats) or ¥1,100 (6+ seats) for cars. Commercial premiums vary by vehicle value, coverage, region, and claim history.',
      'Plate & Other Fees: Self-registration typically costs ¥120–¥500; dealer registration or optional packages can be entered as needed.',
    ],
    errors: {
      empty_price: 'Please enter the bare car price to calculate.',
      invalid_price: 'Invalid car price format. Please enter a valid number.',
      negative_price: 'Car price cannot be negative.',
      zero_price: 'Car price must be greater than zero.',
      price_out_of_range: 'Car price exceeds the maximum supported limit (100M CNY).',
      invalid_third_party_coverage: 'Invalid third-party coverage amount.',
      third_party_coverage_out_of_range: `Third-party coverage must be between ${THIRD_PARTY_COVERAGE_MIN_WAN} and ${THIRD_PARTY_COVERAGE_MAX_WAN} (×10k CNY).`,
      invalid_passenger_coverage: 'Invalid seat liability coverage amount.',
      passenger_coverage_out_of_range: `Seat coverage must be between ${PASSENGER_COVERAGE_MIN_WAN} and ${PASSENGER_COVERAGE_MAX_WAN} (×10k CNY/seat).`,
      invalid_medical_coverage: 'Invalid non-medicare medical coverage amount.',
      medical_coverage_out_of_range: `Medical rider coverage must be between ${MEDICAL_COVERAGE_MIN_WAN} and ${MEDICAL_COVERAGE_MAX_WAN} (×10k CNY).`,
      invalid_scratch_coverage: 'Invalid scratch coverage amount.',
      scratch_coverage_out_of_range: `Scratch coverage must be between ${SCRATCH_COVERAGE_MIN_YUAN} and ${SCRATCH_COVERAGE_MAX_YUAN} CNY.`,
      invalid_plate_fee: 'Invalid registration fee format.',
      negative_plate_fee: 'Registration fee cannot be negative.',
      plate_fee_out_of_range: 'Registration fee exceeds the supported range (0–50,000 CNY).',
      invalid_other_fee: 'Invalid other fee format.',
      negative_other_fee: 'Other fee cannot be negative.',
      other_fee_out_of_range: 'Other fee exceeds the supported limit (10M CNY).',
    },
    copySummary: {
      header: 'Car Total On-Road Cost Estimate',
      vehicleType: 'Vehicle Type',
      bareCar: 'Bare Car Price (Incl. VAT)',
      payableTax: 'Payable Purchase Tax',
      insuranceTotal: 'Total Insurance',
      plateFee: 'Registration Fee',
      otherFee: 'Other Fees',
      landedTotal: 'Total On-Road Cost',
      markup: 'Markup Over Bare Car',
      note: 'Note: Reference estimates only; subject to latest tax authority rules and insurer quotes.',
    },
  },
  'ja-JP': {
    presetsTitle: '車両価格プリセット',
    tierLabel: wan => `${wan} 万元`,
    copyResult: '結果をコピー',
    clear: 'クリア',
    inputTitle: '車両・価格パラメータ',
    unitLabel: '単位',
    unitWan: '万元',
    unitYuan: '元',
    priceLabel: (unit, mode) =>
      `${mode === 'tax_included' ? '税込車両本体価格' : '税抜車両本体価格'}（${unit === 'wan' ? '万元' : '元'}）`,
    pricePlaceholder: unit => (unit === 'wan' ? '例：15' : '例：150000'),
    priceModeLabel: '車両価格の入力区分',
    priceModeIncluded: '税込価格（÷ 1.13 課税）',
    priceModeIncludedHint: '増値税13%込みの店頭見積額',
    priceModeExcluded: '税抜価格（× 1.13 税込換算）',
    priceModeExcludedHint: '請求書の税抜本体価格',
    vehicleTypeLabel: '車両区分',
    vehicleTypes: {
      fuel: { title: 'ガソリン車', hint: '課税標準 × 10% 購入税' },
      nev: { title: '新エネルギー車 (NEV)', hint: '現行参考免税ルール適用' },
      motorcycle: { title: 'バイク', hint: '10% 課税（150cc以下免税可）' },
    },
    seatTierLabel: '乗車定員区分（強制保険）',
    seatUnder6: '6人乗り未満（¥950/年）',
    seat6Plus: '6人乗り以上（¥1,100/年）',
    motorcycleExemptToggle: '排気量 150cc 以下（法定免税）',
    nevPolicyNote: '※ NEV購入税は現行の参考免税上限（1台あたり3万元）で試算しています。最終適用は税務当局の最新規定に従います。',
    insuranceSectionTitle: '保険プラン・補償額の設定',
    insurancePresetLabel: '保険パッケージ',
    insurancePresets: {
      compulsory_only: { title: '自賠責（交強険）のみ', hint: '任意保険なし・最低限プラン' },
      standard: { title: '標準プラン', hint: '交強険 + 車両保険 + 対人対物 200万元' },
      comprehensive: { title: '充実プラン', hint: '交強険 + 車両 + 対人対物 300万元 + 特約' },
    },
    customBadge: 'カスタム構成',
    compulsoryLabel: '強制保険（交強険）',
    compulsoryHint: (vt, st) =>
      vt === 'motorcycle'
        ? 'バイク参考保険料 ¥400/年'
        : st === '6plus'
        ? '6人乗り以上 ¥1,100/年'
        : '6人乗り未満 ¥950/年',
    damageLabel: '車両損害保険（車両保険）',
    damageHint: '税込車両価格に基づく参考試算（約580元 + 1.08%）',
    thirdPartyLabel: '第三者賠償責任保険',
    thirdPartyCoverageLabel: '補償上限額（万元）',
    thirdPartyRangeHint: `指定範囲：${THIRD_PARTY_COVERAGE_MIN_WAN}–${THIRD_PARTY_COVERAGE_MAX_WAN} 万元`,
    optionalAddonsTitle: '任意追加特約',
    passengerLabel: '搭乗者傷害責任保険',
    passengerUnitHint: `万元/席（${PASSENGER_COVERAGE_MIN_WAN}–${PASSENGER_COVERAGE_MAX_WAN} 万元）`,
    medicalLabel: '公的医療保険外治療費特約',
    medicalUnitHint: `万元（${MEDICAL_COVERAGE_MIN_WAN}–${MEDICAL_COVERAGE_MAX_WAN} 万元）`,
    scratchLabel: '車体擦り傷補償特約',
    scratchUnitHint: `元（${SCRATCH_COVERAGE_MIN_YUAN}–${SCRATCH_COVERAGE_MAX_YUAN} 元）`,
    feesSectionTitle: '登録費用・その他諸費用',
    plateFeeLabel: 'ナンバー登録費用（元）',
    plateFeePlaceholder: '例：500',
    otherFeeLabel: 'その他費用（元・任意）',
    otherFeePlaceholder: '例：0（オプション・代行手数料など）',
    kpiLandedTotal: '乗り出し総額（概算）',
    kpiLandedHint: '税込本体 + 購入税 + 保険料 + 登録・諸費用',
    kpiPurchaseTax: '車両購入税',
    kpiInsuranceTotal: '保険料合計',
    kpiInsuranceHint: (c, m) => `強制 ¥${formatMoney(c)} + 任意 ¥${formatMoney(m)}`,
    kpiMarkupRatio: '本体価格からの上乗せ率',
    kpiMarkupHint: extra => `諸費用合計：¥${formatMoney(extra)}`,
    exemptBadge: '購入税免税',
    partialExemptBadge: '一部減免',
    wanSuffix: '万元',
    compositionTitle: '乗り出し総額の内訳構成比',
    barBareCar: '税込車両価格',
    barTax: '車両購入税',
    barInsurance: '保険料合計',
    barFees: '登録・その他費用',
    breakdownTitle: '乗り出し費用明細',
    rows: {
      bareCarIncluded: '税込車両本体価格（13% 増値税含む）',
      taxablePrice: '税抜課税標準価格（÷ 1.13）',
      grossTax: '法定 10% 購入税額',
      exemption: 'NEV / 政策減免額',
      payableTax: '実納付車両購入税',
      compulsory: '強制保険（交強険）',
      damage: '車両保険（参考試算）',
      thirdParty: cov => `第三者賠償責任保険（補償 ${cov} 万元）`,
      passenger: cov => `搭乗者傷害責任保険（${cov} 万元/席）`,
      medicalExtra: cov => `公的保険外治療費特約（${cov} 万元）`,
      scratch: cov => `車体擦り傷特約（${cov} 元）`,
      insuranceTotal: '保険料合計',
      plateFee: '登録費用（ナンバー代）',
      otherFee: 'その他諸費用',
      landedTotal: '乗り出し総額',
      markupPercent: '本体価格に対する上乗せ率',
    },
    comparisonTitle: '同価格帯 ガソリン車 / NEV / バイク横並び比較',
    comparisonSubtitle: '同一の車両価格・保険構成・諸費用条件での比較',
    compColType: '車両区分',
    compColTax: '購入税',
    compColInsurance: '保険料',
    compColFees: '登録/他',
    compColLanded: '乗り出し総額',
    compColMarkup: '上乗せ率',
    compColDiff: 'ガソリン車比差額',
    compRowFuel: 'ガソリン車（10% 課税）',
    compRowNev: '新エネルギー車（免税参考）',
    compRowMoto: 'バイク（参考区分）',
    activeTag: '選択中',
    policyTitle: '計算ルール・ご注意',
    policyBullets: [
      '車両購入税：法定税率は税抜価格 × 10%（税込価格は ÷ 1.13 で換算）。新エネルギー車は参考免税上限（3 万元）で計算しており、最新の税務規定に従います。',
      '保険料の試算：強制保険は 6人乗り未満 ¥950・6人乗り以上 ¥1,100 を基準としています。任意保険は車両価格・補償額・地域・等級により変動するため、実際の見積書をご確認ください。',
      '登録費用等：窓口での実費は ¥120〜¥500 程度ですが、販売店代行費用やオプション等がある場合は実額をご入力ください。',
    ],
    errors: {
      empty_price: '車両本体価格を入力してください。',
      invalid_price: '車両価格の形式が正しくありません。有効な数値を入力してください。',
      negative_price: '車両価格に負の数は指定できません。',
      zero_price: '車両価格は 0 より大きい値を入力してください。',
      price_out_of_range: '車両価格が上限（1億元）を超えています。',
      invalid_third_party_coverage: '第三者賠償保険の補償額が無効です。',
      third_party_coverage_out_of_range: `第三者賠償保険の補償額は ${THIRD_PARTY_COVERAGE_MIN_WAN}〜${THIRD_PARTY_COVERAGE_MAX_WAN} 万元の範囲で入力してください。`,
      invalid_passenger_coverage: '搭乗者傷害保険の補償額が無効です。',
      passenger_coverage_out_of_range: `搭乗者傷害保険の補償額は ${PASSENGER_COVERAGE_MIN_WAN}〜${PASSENGER_COVERAGE_MAX_WAN} 万元/席の範囲で入力してください。`,
      invalid_medical_coverage: '公的保険外治療費特約の補償額が無効です。',
      medical_coverage_out_of_range: `公的保険外治療費特約の補償額は ${MEDICAL_COVERAGE_MIN_WAN}〜${MEDICAL_COVERAGE_MAX_WAN} 万元の範囲で入力してください。`,
      invalid_scratch_coverage: '車体擦り傷特約の補償額が無効です。',
      scratch_coverage_out_of_range: `車体擦り傷特約の補償額は ${SCRATCH_COVERAGE_MIN_YUAN}〜${SCRATCH_COVERAGE_MAX_YUAN} 元の範囲で入力してください。`,
      invalid_plate_fee: '登録費用の形式が正しくありません。',
      negative_plate_fee: '登録費用に負の数は指定できません。',
      plate_fee_out_of_range: '登録費用が範囲外です（0〜50,000元）。',
      invalid_other_fee: 'その他費用の形式が正しくありません。',
      negative_other_fee: 'その他費用に負の数は指定できません。',
      other_fee_out_of_range: 'その他費用が上限（1,000万元）を超えています。',
    },
    copySummary: {
      header: '自動車乗り出し総額 試算結果',
      vehicleType: '車両区分',
      bareCar: '税込車両本体価格',
      payableTax: '車両購入税',
      insuranceTotal: '保険料合計',
      plateFee: '登録費用',
      otherFee: 'その他費用',
      landedTotal: '乗り出し総額（概算）',
      markup: '本体価格からの上乗せ率',
      note: '※ 現行参考ルール・参考保険料による試算です。最新の税務規定および保険会社見積りをご確認ください。',
    },
  },
}

const VEHICLE_TYPE_OPTIONS: Array<{ value: VehicleType; icon: typeof Car }> = [
  { value: 'fuel', icon: Car },
  { value: 'nev', icon: Zap },
  { value: 'motorcycle', icon: Bike },
]

export default function CarTotalCostCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [amountUnit, setAmountUnit] = useState<AmountUnit>('wan')
  const [priceInputMode, setPriceInputMode] = useState<PriceInputMode>('tax_included')
  const [vehicleType, setVehicleType] = useState<VehicleType>('fuel')
  const [seatTier, setSeatTier] = useState<SeatTier>('under6')
  const [motorcycleUnder150cc, setMotorcycleUnder150cc] = useState<boolean>(false)
  const [price, setPrice] = useState<string>('15')

  const [insurancePreset, setInsurancePreset] = useState<InsurancePreset>('standard')
  const [compulsoryEnabled, setCompulsoryEnabled] = useState<boolean>(true)
  const [damageEnabled, setDamageEnabled] = useState<boolean>(true)
  const [thirdPartyEnabled, setThirdPartyEnabled] = useState<boolean>(true)
  const [thirdPartyCoverageWan, setThirdPartyCoverageWan] = useState<string>('200')
  const [passengerEnabled, setPassengerEnabled] = useState<boolean>(false)
  const [passengerCoveragePerSeatWan, setPassengerCoveragePerSeatWan] = useState<string>('2')
  const [medicalExtraEnabled, setMedicalExtraEnabled] = useState<boolean>(false)
  const [medicalExtraCoverageWan, setMedicalExtraCoverageWan] = useState<string>('20')
  const [scratchEnabled, setScratchEnabled] = useState<boolean>(false)
  const [scratchCoverageYuan, setScratchCoverageYuan] = useState<string>('5000')

  const [plateFee, setPlateFee] = useState<string>('500')
  const [otherFee, setOtherFee] = useState<string>('0')

  const baseInput = useMemo(
    () => ({
      price,
      amountUnit,
      priceInputMode,
      vehicleType,
      seatTier,
      motorcycleUnder150cc,
      compulsoryEnabled,
      damageEnabled,
      thirdPartyEnabled,
      thirdPartyCoverageWan,
      passengerEnabled,
      passengerCoveragePerSeatWan,
      medicalExtraEnabled,
      medicalExtraCoverageWan,
      scratchEnabled,
      scratchCoverageYuan,
      plateFee,
      otherFee,
    }),
    [
      price,
      amountUnit,
      priceInputMode,
      vehicleType,
      seatTier,
      motorcycleUnder150cc,
      compulsoryEnabled,
      damageEnabled,
      thirdPartyEnabled,
      thirdPartyCoverageWan,
      passengerEnabled,
      passengerCoveragePerSeatWan,
      medicalExtraEnabled,
      medicalExtraCoverageWan,
      scratchEnabled,
      scratchCoverageYuan,
      plateFee,
      otherFee,
    ]
  )

  const outcome = useMemo(() => calculateCarTotalCost(baseInput), [baseInput])

  const comparisons = useMemo(() => {
    if (!outcome.ok) return []
    const rows: Array<{ type: VehicleType; label: string }> = [
      { type: 'fuel', label: ui.compRowFuel },
      { type: 'nev', label: ui.compRowNev },
      { type: 'motorcycle', label: ui.compRowMoto },
    ]
    const computed = rows
      .map(row => {
        const res = calculateCarTotalCost({ ...baseInput, vehicleType: row.type })
        return res.ok ? { ...row, data: res.data, isActive: row.type === vehicleType } : null
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)

    const fuelTotal = computed.find(c => c.type === 'fuel')?.data.totalLandedCostYuan ?? 0
    return computed.map(item => ({
      ...item,
      diffVsFuel: item.data.totalLandedCostYuan - fuelTotal,
    }))
  }, [outcome.ok, baseInput, vehicleType, ui])

  const handleUnitToggle = (nextUnit: AmountUnit) => {
    if (nextUnit === amountUnit) return
    const factor = nextUnit === 'yuan' ? 10_000 : 1 / 10_000
    setPrice(prev => scalePriceInput(prev, factor))
    setAmountUnit(nextUnit)
  }

  const handleQuickTier = (wan: number) => {
    setPrice(amountUnit === 'wan' ? String(wan) : String(wan * 10_000))
  }

  const applyInsurancePreset = (preset: Exclude<InsurancePreset, 'custom'>) => {
    const cfg = getInsurancePresetFields(preset)
    setInsurancePreset(preset)
    setCompulsoryEnabled(cfg.compulsoryEnabled)
    setDamageEnabled(cfg.damageEnabled)
    setThirdPartyEnabled(cfg.thirdPartyEnabled)
    setThirdPartyCoverageWan(cfg.thirdPartyCoverageWan)
    setPassengerEnabled(cfg.passengerEnabled)
    setPassengerCoveragePerSeatWan(cfg.passengerCoveragePerSeatWan)
    setMedicalExtraEnabled(cfg.medicalExtraEnabled)
    setMedicalExtraCoverageWan(cfg.medicalExtraCoverageWan)
    setScratchEnabled(cfg.scratchEnabled)
    setScratchCoverageYuan(cfg.scratchCoverageYuan)
  }

  const handleClear = () => {
    setPrice('')
    setPlateFee('')
    setOtherFee('')
  }

  const activeTierWan = useMemo(() => {
    const num = Number(price.trim())
    if (!Number.isFinite(num) || num <= 0) return null
    const wan = amountUnit === 'wan' ? num : num / 10_000
    return QUICK_PRICE_TIERS_WAN.find(t => Math.abs(t - wan) < 1e-6) ?? null
  }, [price, amountUnit])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return [
      ui.copySummary.header,
      `${ui.copySummary.vehicleType}: ${ui.vehicleTypes[d.vehicleType].title}`,
      `${ui.copySummary.bareCar}: ¥${formatMoney(d.taxIncludedPriceYuan)} (${formatWan(d.taxIncludedPriceYuan)} ${ui.wanSuffix})`,
      `${ui.copySummary.payableTax}: ¥${formatMoney(d.payableTaxYuan)}`,
      `${ui.copySummary.insuranceTotal}: ¥${formatMoney(d.insurance.totalInsuranceYuan)}`,
      `${ui.copySummary.plateFee}: ¥${formatMoney(d.plateFeeYuan)}`,
      `${ui.copySummary.otherFee}: ¥${formatMoney(d.otherFeeYuan)}`,
      `${ui.copySummary.landedTotal}: ¥${formatMoney(d.totalLandedCostYuan)} (${formatWan(d.totalLandedCostYuan)} ${ui.wanSuffix})`,
      `${ui.copySummary.markup}: +${d.markupPercentOverBareCar.toFixed(2)}%`,
      ui.copySummary.note,
    ].join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Quick Price Tiers & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}:
            </span>
            {QUICK_PRICE_TIERS_WAN.map(wan => (
              <button
                key={wan}
                type="button"
                onClick={() => handleQuickTier(wan)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  activeTierWan === wan
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-600'
                }`}
              >
                {ui.tierLabel(wan)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <CopyButton text={copyText} label={ui.copyResult} />
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Vehicle & Price Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-brand-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-1">
              <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 px-1.5">
                {ui.unitLabel}:
              </span>
              <button
                type="button"
                onClick={() => handleUnitToggle('wan')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  amountUnit === 'wan'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {ui.unitWan}
              </button>
              <button
                type="button"
                onClick={() => handleUnitToggle('yuan')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  amountUnit === 'yuan'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {ui.unitYuan}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.priceLabel(amountUnit, priceInputMode)}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={price}
                onChange={e => setPrice(e.target.value)}
                placeholder={ui.pricePlaceholder(amountUnit)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.priceModeLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPriceInputMode('tax_included')}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    priceInputMode === 'tax_included'
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{ui.priceModeIncluded}</div>
                  <div className="text-[11px] opacity-75 mt-0.5">{ui.priceModeIncludedHint}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setPriceInputMode('tax_excluded')}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    priceInputMode === 'tax_excluded'
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{ui.priceModeExcluded}</div>
                  <div className="text-[11px] opacity-75 mt-0.5">{ui.priceModeExcludedHint}</div>
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
              {ui.vehicleTypeLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {VEHICLE_TYPE_OPTIONS.map(opt => {
                const Icon = opt.icon
                const active = vehicleType === opt.value
                const copy = ui.vehicleTypes[opt.value]
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setVehicleType(opt.value)}
                    className={`px-3.5 py-2.5 rounded-lg border text-left transition-colors flex items-start gap-2.5 ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">{copy.title}</div>
                      <div className="text-[11px] opacity-75 mt-0.5">{copy.hint}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {vehicleType !== 'motorcycle' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.seatTierLabel}:
                </span>
                <button
                  type="button"
                  onClick={() => setSeatTier('under6')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    seatTier === 'under6'
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {ui.seatUnder6}
                </button>
                <button
                  type="button"
                  onClick={() => setSeatTier('6plus')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    seatTier === '6plus'
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {ui.seat6Plus}
                </button>
              </div>

              {vehicleType === 'nev' && (
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  {ui.nevPolicyNote}
                </span>
              )}
            </div>
          ) : (
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={motorcycleUnder150cc}
                  onChange={e => setMotorcycleUnder150cc(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.motorcycleExemptToggle}</span>
              </label>
            </div>
          )}
        </div>

        {/* Insurance & Fees Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.insuranceSectionTitle}
              </h2>
            </div>
            {insurancePreset === 'custom' && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {ui.customBadge}
              </span>
            )}
          </div>

          {/* Insurance Presets */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
              {ui.insurancePresetLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(['compulsory_only', 'standard', 'comprehensive'] as const).map(preset => {
                const active = insurancePreset === preset
                const copy = ui.insurancePresets[preset]
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyInsurancePreset(preset)}
                    className={`px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{copy.title}</div>
                    <div className="text-[11px] opacity-75 mt-0.5">{copy.hint}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Individual Insurance Toggles & Coverage */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Compulsory */}
            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 cursor-pointer">
              <input
                type="checkbox"
                checked={compulsoryEnabled}
                onChange={e => {
                  setCompulsoryEnabled(e.target.checked)
                  setInsurancePreset('custom')
                }}
                className="mt-0.5 rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <div>
                <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  {ui.compulsoryLabel}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.compulsoryHint(vehicleType, seatTier)}
                </div>
              </div>
            </label>

            {/* Damage */}
            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 cursor-pointer">
              <input
                type="checkbox"
                checked={damageEnabled}
                onChange={e => {
                  setDamageEnabled(e.target.checked)
                  setInsurancePreset('custom')
                }}
                className="mt-0.5 rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <div>
                <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  {ui.damageLabel}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.damageHint}
                </div>
              </div>
            </label>
          </div>

          {/* Third-Party Liability */}
          <div className="p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 space-y-3">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={thirdPartyEnabled}
                onChange={e => {
                  setThirdPartyEnabled(e.target.checked)
                  setInsurancePreset('custom')
                }}
                className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                {ui.thirdPartyLabel}
              </span>
            </label>

            {thirdPartyEnabled && (
              <div className="flex flex-wrap items-center gap-3 pl-6">
                <div className="flex flex-wrap items-center gap-1.5">
                  {THIRD_PARTY_COVERAGE_PRESETS_WAN.map(cov => (
                    <button
                      key={cov}
                      type="button"
                      onClick={() => {
                        setThirdPartyCoverageWan(String(cov))
                        setInsurancePreset('custom')
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-mono border transition-colors ${
                        Number(thirdPartyCoverageWan) === cov
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {cov}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.thirdPartyCoverageLabel}:
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={thirdPartyCoverageWan}
                    onChange={e => {
                      setThirdPartyCoverageWan(e.target.value)
                      setInsurancePreset('custom')
                    }}
                    className="w-24 px-2.5 py-1 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  />
                  <span className="text-[11px] text-gray-400">{ui.thirdPartyRangeHint}</span>
                </div>
              </div>
            )}
          </div>

          {/* Optional Add-ons */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
              {ui.optionalAddonsTitle}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Passenger Seat */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 space-y-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={passengerEnabled}
                    onChange={e => {
                      setPassengerEnabled(e.target.checked)
                      setInsurancePreset('custom')
                    }}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.passengerLabel}
                  </span>
                </label>
                {passengerEnabled && (
                  <div className="space-y-1.5 pl-6">
                    <div className="flex flex-wrap gap-1">
                      {PASSENGER_COVERAGE_PRESETS_WAN.map(cov => (
                        <button
                          key={cov}
                          type="button"
                          onClick={() => {
                            setPassengerCoveragePerSeatWan(String(cov))
                            setInsurancePreset('custom')
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                            Number(passengerCoveragePerSeatWan) === cov
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {cov}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={passengerCoveragePerSeatWan}
                        onChange={e => {
                          setPassengerCoveragePerSeatWan(e.target.value)
                          setInsurancePreset('custom')
                        }}
                        className="w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-900 dark:text-gray-100"
                      />
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.passengerUnitHint}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Non-Medicare Medical */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 space-y-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={medicalExtraEnabled}
                    onChange={e => {
                      setMedicalExtraEnabled(e.target.checked)
                      setInsurancePreset('custom')
                    }}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.medicalLabel}
                  </span>
                </label>
                {medicalExtraEnabled && (
                  <div className="space-y-1.5 pl-6">
                    <div className="flex flex-wrap gap-1">
                      {MEDICAL_COVERAGE_PRESETS_WAN.map(cov => (
                        <button
                          key={cov}
                          type="button"
                          onClick={() => {
                            setMedicalExtraCoverageWan(String(cov))
                            setInsurancePreset('custom')
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                            Number(medicalExtraCoverageWan) === cov
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {cov}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={medicalExtraCoverageWan}
                        onChange={e => {
                          setMedicalExtraCoverageWan(e.target.value)
                          setInsurancePreset('custom')
                        }}
                        className="w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-900 dark:text-gray-100"
                      />
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.medicalUnitHint}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Scratch */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 space-y-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scratchEnabled}
                    onChange={e => {
                      setScratchEnabled(e.target.checked)
                      setInsurancePreset('custom')
                    }}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {ui.scratchLabel}
                  </span>
                </label>
                {scratchEnabled && (
                  <div className="space-y-1.5 pl-6">
                    <div className="flex flex-wrap gap-1">
                      {SCRATCH_COVERAGE_PRESETS_YUAN.map(cov => (
                        <button
                          key={cov}
                          type="button"
                          onClick={() => {
                            setScratchCoverageYuan(String(cov))
                            setInsurancePreset('custom')
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono border ${
                            Number(scratchCoverageYuan) === cov
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          {cov}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={scratchCoverageYuan}
                        onChange={e => {
                          setScratchCoverageYuan(e.target.value)
                          setInsurancePreset('custom')
                        }}
                        className="w-24 px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-900 dark:text-gray-100"
                      />
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.scratchUnitHint}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Plate & Other Fees */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
              {ui.feesSectionTitle}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.plateFeeLabel}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={plateFee}
                  onChange={e => setPlateFee(e.target.value)}
                  placeholder={ui.plateFeePlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                  {ui.otherFeeLabel}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={otherFee}
                  onChange={e => setOtherFee(e.target.value)}
                  placeholder={ui.otherFeePlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 space-y-1.5">
            {outcome.errors.map((err, i) => (
              <div key={`${err.code}-${i}`} className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{ui.errors[err.code]}</span>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {outcome.ok && (
          <div className="space-y-5">
            {/* Primary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Total Landed Cost */}
              <div className="rounded-xl border border-brand-200 dark:border-brand-800 bg-gradient-to-br from-brand-50/80 to-white dark:from-brand-950/40 dark:to-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    {ui.kpiLandedTotal}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-brand-500" />
                </div>
                <div className="font-mono text-2xl font-bold text-brand-700 dark:text-brand-300">
                  ¥{formatMoney(outcome.data.totalLandedCostYuan)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  ≈ {formatWan(outcome.data.totalLandedCostYuan)} {ui.wanSuffix}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiLandedHint}
                </div>
              </div>

              {/* Purchase Tax */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.kpiPurchaseTax}
                  </span>
                  {outcome.data.isTaxExempt ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                      {ui.exemptBadge}
                    </span>
                  ) : outcome.data.isTaxPartiallyExempt ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
                      {ui.partialExemptBadge}
                    </span>
                  ) : (
                    <Receipt className="w-4 h-4 text-amber-500" />
                  )}
                </div>
                <div className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.payableTaxYuan)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {outcome.data.exemptionAmountYuan > 0
                    ? `-¥${formatMoney(outcome.data.exemptionAmountYuan)}`
                    : `10% (${formatWan(outcome.data.payableTaxYuan)} ${ui.wanSuffix})`}
                </div>
              </div>

              {/* Total Insurance */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.kpiInsuranceTotal}
                  </span>
                  <Shield className="w-4 h-4 text-violet-500" />
                </div>
                <div className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.insurance.totalInsuranceYuan)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiInsuranceHint(
                    outcome.data.insurance.compulsoryYuan,
                    outcome.data.insurance.commercialTotalYuan
                  )}
                </div>
              </div>

              {/* Markup Ratio */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.kpiMarkupRatio}
                  </span>
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  +{outcome.data.markupPercentOverBareCar.toFixed(2)}%
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiMarkupHint(outcome.data.extraCostYuan)}
                </div>
              </div>
            </div>

            {/* Cost Composition Stacked Bar & Breakdown */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.compositionTitle}
              </h3>

              <div className="space-y-2.5">
                <div className="h-3.5 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  <div
                    className="bg-sky-500 transition-all"
                    style={{ width: `${outcome.data.shares.bareCarPercent}%` }}
                  />
                  {outcome.data.payableTaxYuan > 0 && (
                    <div
                      className="bg-amber-500 transition-all"
                      style={{ width: `${outcome.data.shares.purchaseTaxPercent}%` }}
                    />
                  )}
                  {outcome.data.insurance.totalInsuranceYuan > 0 && (
                    <div
                      className="bg-violet-500 transition-all"
                      style={{ width: `${outcome.data.shares.insurancePercent}%` }}
                    />
                  )}
                  {outcome.data.plateFeeYuan + outcome.data.otherFeeYuan > 0 && (
                    <div
                      className="bg-emerald-500 transition-all"
                      style={{ width: `${outcome.data.shares.feesPercent}%` }}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                    {ui.barBareCar}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {outcome.data.shares.bareCarPercent.toFixed(2)}%
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                    {ui.barTax}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {outcome.data.shares.purchaseTaxPercent.toFixed(2)}%
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-violet-500" />
                    {ui.barInsurance}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {outcome.data.shares.insurancePercent.toFixed(2)}%
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    {ui.barFees}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {outcome.data.shares.feesPercent.toFixed(2)}%
                    </strong>
                  </span>
                </div>
              </div>

              <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 pt-2">
                {ui.breakdownTitle}
              </h4>

              <div className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">{ui.rows.bareCarIncluded}</span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.taxIncludedPriceYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">{ui.rows.taxablePrice}</span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    ¥{formatMoney(outcome.data.taxablePriceYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">{ui.rows.grossTax}</span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    ¥{formatMoney(outcome.data.grossTaxYuan)}
                  </span>
                </div>
                {outcome.data.exemptionAmountYuan > 0 && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">{ui.rows.exemption}</span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      -¥{formatMoney(outcome.data.exemptionAmountYuan)}
                    </span>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {ui.rows.payableTax}
                  </span>
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                    ¥{formatMoney(outcome.data.payableTaxYuan)}
                  </span>
                </div>

                {compulsoryEnabled && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">{ui.rows.compulsory}</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.insurance.compulsoryYuan)}
                    </span>
                  </div>
                )}
                {damageEnabled && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">{ui.rows.damage}</span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.insurance.damageYuan)}
                    </span>
                  </div>
                )}
                {thirdPartyEnabled && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      {ui.rows.thirdParty(thirdPartyCoverageWan)}
                    </span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.insurance.thirdPartyYuan)}
                    </span>
                  </div>
                )}
                {passengerEnabled && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      {ui.rows.passenger(passengerCoveragePerSeatWan)}
                    </span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.insurance.passengerYuan)}
                    </span>
                  </div>
                )}
                {medicalExtraEnabled && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      {ui.rows.medicalExtra(medicalExtraCoverageWan)}
                    </span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.insurance.medicalExtraYuan)}
                    </span>
                  </div>
                )}
                {scratchEnabled && (
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-gray-600 dark:text-gray-400">
                      {ui.rows.scratch(scratchCoverageYuan)}
                    </span>
                    <span className="font-mono text-gray-700 dark:text-gray-300">
                      ¥{formatMoney(outcome.data.insurance.scratchYuan)}
                    </span>
                  </div>
                )}
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    {ui.rows.insuranceTotal}
                  </span>
                  <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
                    ¥{formatMoney(outcome.data.insurance.totalInsuranceYuan)}
                  </span>
                </div>

                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">{ui.rows.plateFee}</span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    ¥{formatMoney(outcome.data.plateFeeYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">{ui.rows.otherFee}</span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    ¥{formatMoney(outcome.data.otherFeeYuan)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="font-bold text-gray-900 dark:text-gray-100">
                    {ui.rows.landedTotal}
                  </span>
                  <span className="font-mono text-base font-bold text-brand-600 dark:text-brand-400">
                    ¥{formatMoney(outcome.data.totalLandedCostYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">{ui.rows.markupPercent}</span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    +{outcome.data.markupPercentOverBareCar.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Fuel vs NEV Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.comparisonSubtitle}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.compColType}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColTax}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColInsurance}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColFees}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColLanded}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColMarkup}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.compColDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {comparisons.map(row => (
                      <tr
                        key={row.type}
                        className={
                          row.isActive
                            ? 'bg-brand-50/60 dark:bg-brand-950/30 font-semibold'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                        }
                      >
                        <td className="py-2.5 pr-3 text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          <span>{row.label}</span>
                          {row.isActive && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300">
                              {ui.activeTag}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                          ¥{formatMoney(row.data.payableTaxYuan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          ¥{formatMoney(row.data.insurance.totalInsuranceYuan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                          ¥{formatMoney(row.data.plateFeeYuan + row.data.otherFeeYuan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(row.data.totalLandedCostYuan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          +{row.data.markupPercentOverBareCar.toFixed(2)}%
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-right font-mono ${
                            row.diffVsFuel < 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : row.diffVsFuel > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {row.diffVsFuel === 0
                            ? '—'
                            : `${row.diffVsFuel < 0 ? '-' : '+'}¥${formatMoney(
                                Math.abs(row.diffVsFuel)
                              )}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Policy Notes */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{ui.policyTitle}</span>
          </div>
          <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
            {ui.policyBullets.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
