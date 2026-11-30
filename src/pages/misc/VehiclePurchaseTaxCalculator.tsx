import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  QUICK_PRICE_TIERS_WAN,
  calculateVehiclePurchaseTax,
  type AmountUnit,
  type NevPolicyMode,
  type PriceInputMode,
  type VehiclePurchaseTaxErrorCode,
  type VehicleType,
} from '../../lib/vehiclePurchaseTaxCalculator'
import {
  AlertCircle,
  Bike,
  Calculator,
  Car,
  CheckCircle2,
  Info,
  Percent,
  Receipt,
  Scale,
  Sparkles,
  Trash2,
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
  nevPolicyLabel: string
  nevPolicies: Record<NevPolicyMode, { title: string; hint: string }>
  nevDisclaimer: string
  kpiPayableTax: string
  kpiTaxablePrice: string
  kpiLandedTotal: string
  kpiTaxRatio: string
  exemptBadge: string
  partialExemptBadge: string
  yuanSuffix: string
  wanSuffix: string
  taxableHintIncluded: string
  taxableHintExcluded: string
  landedHint: string
  ratioHint: (effectiveRate: number) => string
  breakdownTitle: string
  breakdownRows: {
    taxIncludedPrice: string
    vatIncluded: string
    taxablePrice: string
    statutoryTax: string
    exemption: string
    payableTax: string
    landedTotal: string
    taxRatioIncluded: string
  }
  barVehicleShare: string
  barTaxShare: string
  barExemptSaved: string
  comparisonTitle: string
  comparisonSubtitle: string
  compColType: string
  compColGross: string
  compColExemption: string
  compColPayable: string
  compColLanded: string
  compColRatio: string
  compRowFuel: string
  compRowNevExempt: string
  compRowNevHalf: string
  compRowMotoGt150: string
  compRowMotoLe150: string
  activeTag: string
  policyTitle: string
  policyBullets: string[]
  errors: Record<VehiclePurchaseTaxErrorCode, string>
  copySummary: {
    header: string
    vehicleType: string
    priceMode: string
    taxIncluded: string
    taxablePrice: string
    grossTax: string
    exemption: string
    payableTax: string
    landedTotal: string
    taxRatio: string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常用车价快捷档位',
    tierLabel: wan => `${wan} 万`,
    copyResult: '复制结果',
    clear: '清空',
    inputTitle: '车辆与购置税参数',
    unitLabel: '金额单位',
    unitWan: '万元',
    unitYuan: '元',
    priceLabel: (unit, mode) =>
      `${mode === 'tax_included' ? '含税裸车价（发票价）' : '不含税裸车价'}（${unit === 'wan' ? '万元' : '元'}）`,
    pricePlaceholder: unit => (unit === 'wan' ? '例如：15' : '例如：150000'),
    priceModeLabel: '裸车价输入口径',
    priceModeIncluded: '含税价（÷ 1.13 换算）',
    priceModeIncludedHint: '常见 4S 店报价 / 发票含税价',
    priceModeExcluded: '不含税价（直接计税）',
    priceModeExcludedHint: '发票“不含税价格”栏直接计税',
    vehicleTypeLabel: '车辆类型',
    vehicleTypes: {
      fuel: { title: '燃油汽车', hint: '按计税价 × 10% 征收' },
      nev: { title: '新能源汽车', hint: '参考免征 / 减半政策' },
      motorcycle_gt150: { title: '摩托车（>150cc）', hint: '按计税价 × 10% 征收' },
      motorcycle_le150: { title: '摩托车（≤150cc）', hint: '法定免征车辆购置税' },
    },
    nevPolicyLabel: '新能源参考政策口径',
    nevPolicies: {
      exempt_30k: { title: '全额免征参考（上限 3 万元）', hint: '计税价 ≤ 30 万元全免，超出部分按 10% 缴税' },
      half_15k: { title: '减半征收参考（上限 1.5 万元）', hint: '应纳税额减半且每辆减税不超过 1.5 万元' },
    },
    nevDisclaimer: '注：新能源车免征目录与减免上限随政策年度动态调整，具体以税务部门最新规定为准。',
    kpiPayableTax: '应缴车辆购置税',
    kpiTaxablePrice: '不含税计税价格',
    kpiLandedTotal: '含税落地总价',
    kpiTaxRatio: '购置税占含税车价比例',
    exemptBadge: '全额免税',
    partialExemptBadge: '部分减免',
    yuanSuffix: '元',
    wanSuffix: '万元',
    taxableHintIncluded: '含税价 ÷ 1.13（剔除 13% 增值税）',
    taxableHintExcluded: '按不含税价直接作为计税价格',
    landedHint: '含税裸车价 + 应缴购置税（不含保险/上牌）',
    ratioHint: rate => `占不含税计税价比例：${rate.toFixed(2)}%`,
    breakdownTitle: '计税明细拆解',
    breakdownRows: {
      taxIncludedPrice: '含税裸车价（含 13% 增值税）',
      vatIncluded: '其中：13% 增值税额',
      taxablePrice: '不含税计税价格',
      statutoryTax: '法定 10% 购置税额（计税价 × 10%）',
      exemption: '政策减免额度',
      payableTax: '减免后实际应缴购置税',
      landedTotal: '含税落地总价（含税车价 + 购置税）',
      taxRatioIncluded: '购置税占含税裸车价比例',
    },
    barVehicleShare: '含税裸车价占比',
    barTaxShare: '实缴购置税占比',
    barExemptSaved: '政策减免节省',
    comparisonTitle: '同车价不同车型 / 政策横向对比',
    comparisonSubtitle: '基于当前输入的裸车价格自动换算对比',
    compColType: '车型 / 政策方案',
    compColGross: '法定税额 (10%)',
    compColExemption: '减免额度',
    compColPayable: '实际应缴',
    compColLanded: '含税落地总价',
    compColRatio: '占含税价比例',
    compRowFuel: '燃油汽车（10%）',
    compRowNevExempt: '新能源（免征上限 3 万）',
    compRowNevHalf: '新能源（减半上限 1.5 万）',
    compRowMotoGt150: '摩托车（>150cc · 10%）',
    compRowMotoLe150: '摩托车（≤150cc · 免税）',
    activeTag: '当前方案',
    policyTitle: '车辆购置税计算口径说明',
    policyBullets: [
      '法定税率：根据《中华人民共和国车辆购置税法》，车辆购置税税率为 10%。',
      '计税价格换算：常见报价为含 13% 增值税价格，计税价格 = 含税裸车价 ÷ 1.13；若直接按机动车销售统一发票“不含税价”输入，则含税车价 = 不含税价 × 1.13。',
      '新能源汽车参考政策：按阶段性减免政策展示免税额度与免税后应缴（含免征上限 3 万元参考与减半减税上限 1.5 万元参考），实际申报以税务部门最新规定及工信部免税目录为准。',
      '摩托车口径：排气量超过 150 毫升的摩托车按 10% 征收，排气量 150 毫升及以下依法免征车辆购置税。',
    ],
    errors: {
      empty_price: '请输入裸车价格后再计算。',
      invalid_price: '裸车价格格式无效，请输入合法数字。',
      negative_price: '裸车价格不能为负数，请输入大于 0 的金额。',
      zero_price: '裸车价格不能为 0，请输入大于 0 的金额。',
      price_out_of_range: '裸车价格超出支持范围（最高 1 亿元）。',
    },
    copySummary: {
      header: '车辆购置税计算结果',
      vehicleType: '车辆类型',
      priceMode: '输入口径',
      taxIncluded: '含税裸车价',
      taxablePrice: '不含税计税价格',
      grossTax: '法定 10% 税额',
      exemption: '政策减免额度',
      payableTax: '实际应缴购置税',
      landedTotal: '含税落地总价（不含保险/上牌）',
      taxRatio: '购置税占含税车价比例',
      note: '注：结果按现行参考规则测算，实际以税务部门最新规定为准。',
    },
  },
  'en-US': {
    presetsTitle: 'Quick Price Presets',
    tierLabel: wan => `¥${wan}0k`,
    copyResult: 'Copy Result',
    clear: 'Clear',
    inputTitle: 'Vehicle & Tax Parameters',
    unitLabel: 'Unit',
    unitWan: '×10k CNY',
    unitYuan: 'CNY (¥)',
    priceLabel: (unit, mode) =>
      `${mode === 'tax_included' ? 'Tax-Included Price' : 'Tax-Excluded Price'} (${unit === 'wan' ? '×10k CNY' : 'CNY'})`,
    pricePlaceholder: unit => (unit === 'wan' ? 'e.g. 15' : 'e.g. 150000'),
    priceModeLabel: 'Price Input Basis',
    priceModeIncluded: 'VAT-Included (÷ 1.13)',
    priceModeIncludedHint: 'Standard dealer quote incl. 13% VAT',
    priceModeExcluded: 'VAT-Excluded (Direct)',
    priceModeExcludedHint: 'Net invoice price before 13% VAT',
    vehicleTypeLabel: 'Vehicle Type',
    vehicleTypes: {
      fuel: { title: 'Fuel Passenger Car', hint: 'Taxable price × 10%' },
      nev: { title: 'New Energy Vehicle', hint: 'Reference exemption / half-tax' },
      motorcycle_gt150: { title: 'Motorcycle (>150cc)', hint: 'Taxable price × 10%' },
      motorcycle_le150: { title: 'Motorcycle (≤150cc)', hint: 'Statutory exemption (0%)' },
    },
    nevPolicyLabel: 'NEV Reference Policy',
    nevPolicies: {
      exempt_30k: { title: 'Full Exemption Cap (¥30,000)', hint: 'Tax-free up to ¥300k taxable price; 10% above cap' },
      half_15k: { title: 'Half-Tax Reduction Cap (¥15,000)', hint: '50% tax reduction capped at ¥15,000 per vehicle' },
    },
    nevDisclaimer: 'Note: NEV tax-exemption eligibility and caps follow official policy schedules and are subject to the latest tax authority rules.',
    kpiPayableTax: 'Payable Purchase Tax',
    kpiTaxablePrice: 'Taxable Price (Excl. VAT)',
    kpiLandedTotal: 'Landed Total (Incl. Tax)',
    kpiTaxRatio: 'Tax / Included Price Ratio',
    exemptBadge: 'Tax Exempt',
    partialExemptBadge: 'Partially Exempt',
    yuanSuffix: 'CNY',
    wanSuffix: '×10k CNY',
    taxableHintIncluded: 'Included price ÷ 1.13 (strips 13% VAT)',
    taxableHintExcluded: 'Used directly as taxable base',
    landedHint: 'VAT-included car price + purchase tax (excl. insurance/plate)',
    ratioHint: rate => `Effective rate on taxable base: ${rate.toFixed(2)}%`,
    breakdownTitle: 'Tax Calculation Breakdown',
    breakdownRows: {
      taxIncludedPrice: 'Vehicle Price (Incl. 13% VAT)',
      vatIncluded: 'Included 13% VAT Portion',
      taxablePrice: 'Taxable Price (Excl. VAT)',
      statutoryTax: 'Statutory 10% Tax (Base × 10%)',
      exemption: 'Policy Exemption / Reduction',
      payableTax: 'Final Payable Purchase Tax',
      landedTotal: 'Landed Total (Car Price + Tax)',
      taxRatioIncluded: 'Tax Ratio of Included Price',
    },
    barVehicleShare: 'Vehicle Price Share',
    barTaxShare: 'Payable Tax Share',
    barExemptSaved: 'Policy Tax Saved',
    comparisonTitle: 'Cross-Type & Policy Comparison',
    comparisonSubtitle: 'Side-by-side comparison at the same vehicle price',
    compColType: 'Vehicle / Policy',
    compColGross: 'Gross Tax (10%)',
    compColExemption: 'Exemption',
    compColPayable: 'Payable Tax',
    compColLanded: 'Landed Total',
    compColRatio: 'Tax Ratio',
    compRowFuel: 'Fuel Car (10%)',
    compRowNevExempt: 'NEV (Exempt up to ¥30k)',
    compRowNevHalf: 'NEV (Half-tax up to ¥15k)',
    compRowMotoGt150: 'Motorcycle (>150cc · 10%)',
    compRowMotoLe150: 'Motorcycle (≤150cc · Exempt)',
    activeTag: 'Selected',
    policyTitle: 'Calculation Rules & Disclaimer',
    policyBullets: [
      'Statutory Rate: Under China Vehicle Purchase Tax Law, the standard purchase tax rate is 10%.',
      'VAT Conversion: Dealer quotes usually include 13% VAT, so taxable price = included price ÷ 1.13. Entering the VAT-excluded invoice price uses it directly and derives included price × 1.13.',
      'NEV Reference Policy: Supports both the ¥30,000 full-exemption cap and ¥15,000 half-tax reduction cap; actual eligibility depends on the latest tax authority rules.',
      'Motorcycles: Displacements over 150cc are taxed at 10%, while motorcycles ≤150cc are exempt.',
    ],
    errors: {
      empty_price: 'Please enter a vehicle price to calculate.',
      invalid_price: 'Invalid price format. Please enter a valid number.',
      negative_price: 'Vehicle price cannot be negative.',
      zero_price: 'Vehicle price must be greater than zero.',
      price_out_of_range: 'Vehicle price exceeds the supported limit (100M CNY).',
    },
    copySummary: {
      header: 'Vehicle Purchase Tax Result',
      vehicleType: 'Vehicle Type',
      priceMode: 'Price Basis',
      taxIncluded: 'Tax-Included Price',
      taxablePrice: 'Taxable Price (Excl. VAT)',
      grossTax: 'Gross 10% Tax',
      exemption: 'Policy Exemption',
      payableTax: 'Payable Purchase Tax',
      landedTotal: 'Landed Total (excl. insurance/plate)',
      taxRatio: 'Tax / Included Price Ratio',
      note: 'Note: Calculated under reference rules; subject to the latest tax authority regulations.',
    },
  },
  'ja-JP': {
    presetsTitle: 'よく使う車両価格プリセット',
    tierLabel: wan => `${wan} 万元`,
    copyResult: '結果をコピー',
    clear: 'クリア',
    inputTitle: '車両・購入税パラメータ',
    unitLabel: '単位',
    unitWan: '万元',
    unitYuan: '元',
    priceLabel: (unit, mode) =>
      `${mode === 'tax_included' ? '税込車両価格' : '税抜車両価格'}（${unit === 'wan' ? '万元' : '元'}）`,
    pricePlaceholder: unit => (unit === 'wan' ? '例：15' : '例：150000'),
    priceModeLabel: '入力価格の区分',
    priceModeIncluded: '税込価格（÷ 1.13 換算）',
    priceModeIncludedHint: '増値税13%込みの標準見積・請求額',
    priceModeExcluded: '税抜価格（直接計算）',
    priceModeExcludedHint: '請求書の税抜価格をそのまま課税標準に使用',
    vehicleTypeLabel: '車両区分',
    vehicleTypes: {
      fuel: { title: 'ガソリン車', hint: '課税標準 × 10%' },
      nev: { title: '新エネルギー車 (NEV)', hint: '免税・軽減参考ルール対応' },
      motorcycle_gt150: { title: 'バイク（150cc超）', hint: '課税標準 × 10%' },
      motorcycle_le150: { title: 'バイク（150cc以下）', hint: '法定免税（0%）' },
    },
    nevPolicyLabel: 'NEV 参考優遇ルール',
    nevPolicies: {
      exempt_30k: { title: '全額免税参考（上限 3万元）', hint: '課税標準 30万元以下は全額免税、超過分は10%課税' },
      half_15k: { title: '半減課税参考（軽減上限 1.5万元）', hint: '算出税額を半減（1台あたり軽減上限 1.5万元）' },
    },
    nevDisclaimer: '※ 新エネルギー車の免税対象車種・上限は税務当局の最新規定に準拠します。',
    kpiPayableTax: '納付すべき車両購入税',
    kpiTaxablePrice: '税抜課税標準価格',
    kpiLandedTotal: '税込総支払額',
    kpiTaxRatio: '税込価格に対する税率',
    exemptBadge: '全額免税',
    partialExemptBadge: '一部減免',
    yuanSuffix: '元',
    wanSuffix: '万元',
    taxableHintIncluded: '税込価格 ÷ 1.13（13% 増値税を控除）',
    taxableHintExcluded: '税抜価格をそのまま課税標準に適用',
    landedHint: '税込車両価格 + 納付購入税（保険・登録費用除く）',
    ratioHint: rate => `課税標準に対する実質税率：${rate.toFixed(2)}%`,
    breakdownTitle: '課税内訳',
    breakdownRows: {
      taxIncludedPrice: '税込車両価格（13% 増値税含む）',
      vatIncluded: 'うち 13% 増値税相当額',
      taxablePrice: '税抜課税標準価格',
      statutoryTax: '法定 10% 税額（課税標準 × 10%）',
      exemption: '政策減免額',
      payableTax: '減免後の納付購入税',
      landedTotal: '税込総支払額（車両＋購入税）',
      taxRatioIncluded: '購入税の税込車両価格比率',
    },
    barVehicleShare: '税込車両価格の割合',
    barTaxShare: '実納付税額の割合',
    barExemptSaved: '減免による節税額',
    comparisonTitle: '同価格帯での車種・優遇ルール比較',
    comparisonSubtitle: '現在の入力価格に基づく横並び比較',
    compColType: '車両区分 / ルール',
    compColGross: '法定税額 (10%)',
    compColExemption: '減免額',
    compColPayable: '実納付額',
    compColLanded: '税込総額',
    compColRatio: '税込価格比',
    compRowFuel: 'ガソリン車（10%）',
    compRowNevExempt: 'NEV（免税上限 3万元）',
    compRowNevHalf: 'NEV（半減上限 1.5万元）',
    compRowMotoGt150: 'バイク（150cc超・10%）',
    compRowMotoLe150: 'バイク（150cc以下・免税）',
    activeTag: '選択中',
    policyTitle: '計算ルール・ご注意',
    policyBullets: [
      '法定税率：車両購入税法に基づき、標準税率は 10% です。',
      '税込・税抜換算：店頭価格は 13% の増値税込みが一般的であるため、課税標準 ＝ 税込価格 ÷ 1.13 で算出します。税抜価格入力時は × 1.13 で税込価格を逆算します。',
      '新エネルギー車：免税上限 3 万元・半減軽減上限 1.5 万元の参考ルールに対応していますが、最終的な適用可否は税務当局の最新規定をご確認ください。',
      'バイク：排気量 150cc 超は 10% 課税、150cc 以下は法定免税です。',
    ],
    errors: {
      empty_price: '車両価格を入力してください。',
      invalid_price: '価格の形式が正しくありません。有効な数値を入力してください。',
      negative_price: '車両価格に負の数は指定できません。',
      zero_price: '車両価格は 0 より大きい値を入力してください。',
      price_out_of_range: '車両価格が上限（1億元）を超えています。',
    },
    copySummary: {
      header: '車両購入税 試算結果',
      vehicleType: '車両区分',
      priceMode: '入力区分',
      taxIncluded: '税込車両価格',
      taxablePrice: '税抜課税標準価格',
      grossTax: '法定 10% 税額',
      exemption: '政策減免額',
      payableTax: '納付車両購入税',
      landedTotal: '税込総支払額（保険・登録費除く）',
      taxRatio: '税込価格に対する購入税比率',
      note: '※ 参考ルールに基づく試算です。詳細は税務当局の最新規定をご確認ください。',
    },
  },
}

interface VehicleTypeOption {
  value: VehicleType
  icon: typeof Car
}

const VEHICLE_TYPE_OPTIONS: VehicleTypeOption[] = [
  { value: 'fuel', icon: Car },
  { value: 'nev', icon: Zap },
  { value: 'motorcycle_gt150', icon: Bike },
  { value: 'motorcycle_le150', icon: Bike },
]

export default function VehiclePurchaseTaxCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [amountUnit, setAmountUnit] = useState<AmountUnit>('wan')
  const [priceInputMode, setPriceInputMode] = useState<PriceInputMode>('tax_included')
  const [vehicleType, setVehicleType] = useState<VehicleType>('fuel')
  const [nevPolicyMode, setNevPolicyMode] = useState<NevPolicyMode>('exempt_30k')
  const [price, setPrice] = useState<string>('15')

  const outcome = useMemo(
    () =>
      calculateVehiclePurchaseTax({
        price,
        amountUnit,
        priceInputMode,
        vehicleType,
        nevPolicyMode,
      }),
    [price, amountUnit, priceInputMode, vehicleType, nevPolicyMode]
  )

  const comparisons = useMemo(() => {
    if (!outcome.ok) return []
    const scenarios: Array<{
      id: string
      label: string
      type: VehicleType
      policy: NevPolicyMode
      isActive: boolean
    }> = [
      {
        id: 'fuel',
        label: ui.compRowFuel,
        type: 'fuel',
        policy: 'exempt_30k',
        isActive: vehicleType === 'fuel',
      },
      {
        id: 'nev-exempt',
        label: ui.compRowNevExempt,
        type: 'nev',
        policy: 'exempt_30k',
        isActive: vehicleType === 'nev' && nevPolicyMode === 'exempt_30k',
      },
      {
        id: 'nev-half',
        label: ui.compRowNevHalf,
        type: 'nev',
        policy: 'half_15k',
        isActive: vehicleType === 'nev' && nevPolicyMode === 'half_15k',
      },
      {
        id: 'moto-gt150',
        label: ui.compRowMotoGt150,
        type: 'motorcycle_gt150',
        policy: 'exempt_30k',
        isActive: vehicleType === 'motorcycle_gt150',
      },
      {
        id: 'moto-le150',
        label: ui.compRowMotoLe150,
        type: 'motorcycle_le150',
        policy: 'exempt_30k',
        isActive: vehicleType === 'motorcycle_le150',
      },
    ]

    return scenarios
      .map(item => {
        const res = calculateVehiclePurchaseTax({
          price,
          amountUnit,
          priceInputMode,
          vehicleType: item.type,
          nevPolicyMode: item.policy,
        })
        return res.ok ? { ...item, data: res.data } : null
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
  }, [outcome.ok, price, amountUnit, priceInputMode, vehicleType, nevPolicyMode, ui])

  const handleUnitToggle = (nextUnit: AmountUnit) => {
    if (nextUnit === amountUnit) return
    const factor = nextUnit === 'yuan' ? 10_000 : 1 / 10_000
    setPrice(prev => scalePriceInput(prev, factor))
    setAmountUnit(nextUnit)
  }

  const handleQuickTier = (wan: number) => {
    setPrice(amountUnit === 'wan' ? String(wan) : String(wan * 10_000))
  }

  const handleClear = () => {
    setPrice('')
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const typeTitle = ui.vehicleTypes[d.vehicleType].title
    const modeTitle =
      d.priceInputMode === 'tax_included' ? ui.priceModeIncluded : ui.priceModeExcluded
    const lines = [
      ui.copySummary.header,
      `${ui.copySummary.vehicleType}: ${typeTitle}`,
      `${ui.copySummary.priceMode}: ${modeTitle}`,
      `${ui.copySummary.taxIncluded}: ¥${formatMoney(d.taxIncludedPriceYuan)} (${formatWan(d.taxIncludedPriceYuan)} ${ui.wanSuffix})`,
      `${ui.copySummary.taxablePrice}: ¥${formatMoney(d.taxablePriceYuan)}`,
      `${ui.copySummary.grossTax}: ¥${formatMoney(d.grossTaxYuan)}`,
    ]
    if (d.exemptionAmountYuan > 0) {
      lines.push(`${ui.copySummary.exemption}: -¥${formatMoney(d.exemptionAmountYuan)}`)
    }
    lines.push(
      `${ui.copySummary.payableTax}: ¥${formatMoney(d.payableTaxYuan)} (${formatWan(d.payableTaxYuan)} ${ui.wanSuffix})`,
      `${ui.copySummary.landedTotal}: ¥${formatMoney(d.totalLandedPriceYuan)} (${formatWan(d.totalLandedPriceYuan)} ${ui.wanSuffix})`,
      `${ui.copySummary.taxRatio}: ${d.taxRatioOfIncludedPercent.toFixed(2)}%`,
      ui.copySummary.note
    )
    return lines.join('\n')
  }, [outcome, ui])

  const activeTierWan = useMemo(() => {
    const num = Number(price.trim())
    if (!Number.isFinite(num) || num <= 0) return null
    const wan = amountUnit === 'wan' ? num : num / 10_000
    return QUICK_PRICE_TIERS_WAN.find(t => Math.abs(t - wan) < 1e-6) ?? null
  }, [price, amountUnit])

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

        {/* Main Input Card */}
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
            {/* Price Input */}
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

            {/* Price Input Mode */}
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

          {/* Vehicle Type */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
              {ui.vehicleTypeLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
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

          {/* NEV Policy Phase Selector */}
          {vehicleType === 'nev' && (
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  {ui.nevPolicyLabel}
                </label>
                <span className="text-[11px] text-amber-600 dark:text-amber-400">
                  {ui.nevDisclaimer}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['exempt_30k', 'half_15k'] as const).map(mode => {
                  const active = nevPolicyMode === mode
                  const copy = ui.nevPolicies[mode]
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setNevPolicyMode(mode)}
                      className={`px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-xs font-semibold">{copy.title}</div>
                      <div className="text-[11px] opacity-80 mt-0.5">{copy.hint}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Validation Error */}
        {'errors' in outcome && price.trim().length > 0 && (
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
              {/* Payable Purchase Tax */}
              <div className="rounded-xl border border-brand-200 dark:border-brand-800 bg-gradient-to-br from-brand-50/80 to-white dark:from-brand-950/40 dark:to-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    {ui.kpiPayableTax}
                  </span>
                  {outcome.data.isFullyExempt ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                      {ui.exemptBadge}
                    </span>
                  ) : outcome.data.isPartiallyExempt ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
                      {ui.partialExemptBadge}
                    </span>
                  ) : (
                    <Receipt className="w-4 h-4 text-brand-500" />
                  )}
                </div>
                <div className="font-mono text-2xl font-bold text-brand-700 dark:text-brand-300">
                  ¥{formatMoney(outcome.data.payableTaxYuan)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  ≈ {formatWan(outcome.data.payableTaxYuan)} {ui.wanSuffix}
                </div>
              </div>

              {/* Taxable Price */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.kpiTaxablePrice}
                  </span>
                  <Scale className="w-4 h-4 text-sky-500" />
                </div>
                <div className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.taxablePriceYuan)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {outcome.data.priceInputMode === 'tax_included'
                    ? ui.taxableHintIncluded
                    : ui.taxableHintExcluded}
                </div>
              </div>

              {/* Landed Total */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.kpiLandedTotal}
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.totalLandedPriceYuan)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.landedHint}
                </div>
              </div>

              {/* Tax Ratio */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.kpiTaxRatio}
                  </span>
                  <Percent className="w-4 h-4 text-violet-500" />
                </div>
                <div className="font-mono text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {outcome.data.taxRatioOfIncludedPercent.toFixed(2)}%
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.ratioHint(outcome.data.effectiveTaxRatePercent)}
                </div>
              </div>
            </div>

            {/* Breakdown & Visual Bar */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.breakdownTitle}
              </h3>

              {/* Stacked Composition Bar */}
              <div className="space-y-2">
                <div className="h-3 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  <div
                    className="bg-sky-500 transition-all"
                    style={{
                      width: `${
                        outcome.data.totalLandedPriceYuan > 0
                          ? (outcome.data.taxIncludedPriceYuan / outcome.data.totalLandedPriceYuan) * 100
                          : 100
                      }%`,
                    }}
                  />
                  {outcome.data.payableTaxYuan > 0 && (
                    <div
                      className="bg-brand-500 transition-all"
                      style={{
                        width: `${
                          (outcome.data.payableTaxYuan / outcome.data.totalLandedPriceYuan) * 100
                        }%`,
                      }}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                    {ui.barVehicleShare}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {(
                        (outcome.data.taxIncludedPriceYuan / outcome.data.totalLandedPriceYuan) *
                        100
                      ).toFixed(2)}
                      %
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-brand-500" />
                    {ui.barTaxShare}:{' '}
                    <strong className="font-mono text-gray-900 dark:text-gray-100">
                      {(
                        (outcome.data.payableTaxYuan / outcome.data.totalLandedPriceYuan) *
                        100
                      ).toFixed(2)}
                      %
                    </strong>
                  </span>
                  {outcome.data.exemptionAmountYuan > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                      {ui.barExemptSaved}:{' '}
                      <strong className="font-mono">
                        ¥{formatMoney(outcome.data.exemptionAmountYuan)}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ui.breakdownRows.taxIncludedPrice}
                  </span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.taxIncludedPriceYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ui.breakdownRows.vatIncluded}
                  </span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    ¥{formatMoney(outcome.data.vatAmountYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ui.breakdownRows.taxablePrice}
                  </span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.taxablePriceYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ui.breakdownRows.statutoryTax}
                  </span>
                  <span className="font-mono text-gray-700 dark:text-gray-300">
                    ¥{formatMoney(outcome.data.grossTaxYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ui.breakdownRows.exemption}
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      outcome.data.exemptionAmountYuan > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {outcome.data.exemptionAmountYuan > 0
                      ? `-¥${formatMoney(outcome.data.exemptionAmountYuan)}`
                      : '¥0.00'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {ui.breakdownRows.payableTax}
                  </span>
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                    ¥{formatMoney(outcome.data.payableTaxYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {ui.breakdownRows.landedTotal}
                  </span>
                  <span className="font-mono font-bold text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.totalLandedPriceYuan)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-600 dark:text-gray-400">
                    {ui.breakdownRows.taxRatioIncluded}
                  </span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {outcome.data.taxRatioOfIncludedPercent.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Side-by-side Scenario Comparison */}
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
                      <th className="py-2 px-3 font-medium text-right">{ui.compColGross}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColExemption}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColPayable}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.compColLanded}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.compColRatio}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {comparisons.map(row => (
                      <tr
                        key={row.id}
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
                        <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          ¥{formatMoney(row.data.grossTaxYuan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          {row.data.exemptionAmountYuan > 0
                            ? `-¥${formatMoney(row.data.exemptionAmountYuan)}`
                            : '¥0.00'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-brand-600 dark:text-brand-400">
                          ¥{formatMoney(row.data.payableTaxYuan)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(row.data.totalLandedPriceYuan)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {row.data.taxRatioOfIncludedPercent.toFixed(2)}%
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
