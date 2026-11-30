import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculateHousePurchaseTax,
  type AmountUnit,
  type DeedTaxRuleCode,
  type HousePurchaseTaxErrorCode,
  type IitCalculationMode,
  type PropertyType,
} from '../../lib/housePurchaseTaxCalculator'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Home,
  Info,
  Landmark,
  Percent,
  Receipt,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react'

interface HouseTaxPreset {
  id: string
  amountUnit: AmountUnit
  housePrice: string
  area: string
  propertyType: PropertyType
  isFirstHome: boolean
  holdingYears: string
  isOnlyHome: boolean
  originalPrice: string
  label: Record<Language, string>
}

const HOUSE_TAX_PRESETS: HouseTaxPreset[] = [
  {
    id: 'first-small-3y',
    amountUnit: 'wan',
    housePrice: '300',
    area: '85',
    propertyType: 'ordinary',
    isFirstHome: true,
    holdingYears: '3',
    isOnlyHome: true,
    originalPrice: '210',
    label: {
      'zh-CN': '首套 ≤90㎡ · 满2年 (300万/85㎡)',
      'en-US': '1st Home ≤90m² · 3 yrs (3M)',
      'ja-JP': '1軒目 ≤90㎡・3年 (300万)',
    },
  },
  {
    id: 'first-large-5only',
    amountUnit: 'wan',
    housePrice: '450',
    area: '115',
    propertyType: 'ordinary',
    isFirstHome: true,
    holdingYears: '5',
    isOnlyHome: true,
    originalPrice: '320',
    label: {
      'zh-CN': '首套 >90㎡ · 满五唯一 (450万/115㎡)',
      'en-US': '1st Home >90m² · 5+ yrs & Only (4.5M)',
      'ja-JP': '1軒目 >90㎡・5年唯一 (450万)',
    },
  },
  {
    id: 'second-under2y',
    amountUnit: 'wan',
    housePrice: '400',
    area: '100',
    propertyType: 'ordinary',
    isFirstHome: false,
    holdingYears: '1',
    isOnlyHome: false,
    originalPrice: '360',
    label: {
      'zh-CN': '二套 · 不满2年 (400万/100㎡)',
      'en-US': '2nd Home · <2 yrs (4M)',
      'ja-JP': '2軒目・2年未満 (400万)',
    },
  },
  {
    id: 'non-ordinary',
    amountUnit: 'wan',
    housePrice: '600',
    area: '145',
    propertyType: 'non_ordinary',
    isFirstHome: true,
    holdingYears: '3',
    isOnlyHome: false,
    originalPrice: '420',
    label: {
      'zh-CN': '非普通住宅 · 满2年 (600万/145㎡)',
      'en-US': 'Non-Ordinary · 3 yrs (6M)',
      'ja-JP': '非普通住宅・3年 (600万)',
    },
  },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatWan(valueYuan: number): string {
  const wan = valueYuan / 10_000
  return wan.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatNumberTrim(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return Number.isInteger(value) ? String(value) : Number(value.toFixed(2)).toString()
}

function scaleInputNumber(raw: string, factor: number): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return raw
  const scaled = num * factor
  return Number.isInteger(scaled) ? String(scaled) : String(Number(scaled.toFixed(6)))
}

export default function HousePurchaseTaxCalculator() {
  const { language } = useI18n()

  const defaultPreset = HOUSE_TAX_PRESETS[0]
  const [amountUnit, setAmountUnit] = useState<AmountUnit>(defaultPreset.amountUnit)
  const [housePrice, setHousePrice] = useState<string>(defaultPreset.housePrice)
  const [area, setArea] = useState<string>(defaultPreset.area)
  const [propertyType, setPropertyType] = useState<PropertyType>(defaultPreset.propertyType)
  const [isFirstHome, setIsFirstHome] = useState<boolean>(defaultPreset.isFirstHome)
  const [holdingYears, setHoldingYears] = useState<string>(defaultPreset.holdingYears)
  const [isOnlyHome, setIsOnlyHome] = useState<boolean>(defaultPreset.isOnlyHome)
  const [originalPrice, setOriginalPrice] = useState<string>(defaultPreset.originalPrice)
  const [preferredIitMode, setPreferredIitMode] = useState<IitCalculationMode>('full_1')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        copyResult: 'Copy Result',
        clear: 'Clear',
        inputTitle: 'Property & Transaction Details',
        unitLabel: 'Price Unit',
        unitWan: '×10k CNY (万)',
        unitYuan: 'CNY (元)',
        housePriceLabel: (u: AmountUnit) =>
          u === 'wan' ? 'Total House Price (×10,000 CNY)' : 'Total House Price (CNY)',
        housePricePlaceholder: (u: AmountUnit) => (u === 'wan' ? 'e.g. 300 (= 3,000,000)' : 'e.g. 3000000'),
        areaLabel: 'Building Area (㎡)',
        areaPlaceholder: 'e.g. 85',
        propertyTypeLabel: 'Property Type',
        ordinaryLabel: 'Ordinary Residential',
        ordinaryHint: '1% / 1.5% / 3% deed tax',
        nonOrdinaryLabel: 'Non-Ordinary Residential',
        nonOrdinaryHint: '3% deed tax',
        purchaseStatusLabel: 'Buyer Home Count',
        firstHomeLabel: 'First Home',
        secondHomeLabel: 'Second+ Home',
        holdingYearsLabel: 'Seller Holding Period (Years)',
        holdingYearsPlaceholder: 'e.g. 3',
        holdingQuickOptions: [
          { label: '<2 yrs (1y)', value: '1' },
          { label: '2 yrs', value: '2' },
          { label: '3 yrs', value: '3' },
          { label: '≥5 yrs (5y)', value: '5' },
        ],
        onlyHomeLabel: 'Seller’s Only Family Home',
        onlyHomeYes: 'Yes (Only Home)',
        onlyHomeNo: 'No (Not Only Home)',
        onlyHomeHint: 'IIT is exempt when holding ≥ 5 years AND it is the seller’s only family home.',
        originalPriceLabel: (u: AmountUnit) =>
          u === 'wan'
            ? 'Original Purchase Price (×10,000 CNY, optional)'
            : 'Original Purchase Price (CNY, optional)',
        originalPricePlaceholder: (u: AmountUnit) =>
          u === 'wan' ? 'For 20% gain tax, e.g. 210' : 'For 20% gain tax, e.g. 2100000',
        originalPriceHint: 'Used for 20% capital-gain IIT. Leave empty to calculate 1% full-price IIT only.',
        emptyHint:
          'Enter total house price, building area, and holding years to calculate deed tax, VAT, and individual income tax in real time.',
        kpiTotalTax: 'Total Taxes & Fees',
        kpiTotalCost: 'Total Cost After Tax',
        kpiTaxRatio: 'Tax-to-Price Ratio',
        kpiUnitPrice: (p: string) => `Unit Price ¥${p} / ㎡`,
        kpiWanSub: (w: string) => `≈ ¥${w} ×10k`,
        kpiBreakdownSub: (d: string, v: string, i: string) =>
          `Deed ¥${d} + VAT ¥${v} + IIT ¥${i}`,
        kpiMethodBadge: (m: IitCalculationMode) =>
          m === 'full_1' ? 'Using 1% Full-Price IIT' : 'Using 20% Gain IIT',
        iitActiveSwitchTitle: 'Headline Total IIT Basis',
        iitFull1Label: '1% of Total Price',
        iitDiff20Label: '20% of Gain',
        lowerTag: 'Lower Tax',
        equalTag: 'Equal',
        deedCardTitle: 'Deed Tax',
        deedRules: {
          non_ordinary_3pct: 'Non-ordinary residential: 3% reference rate',
          second_home_3pct: 'Second+ ordinary residential: 3% reference rate',
          first_home_le_90_1pct: 'First ordinary home ≤ 90㎡: 1% reference rate',
          first_home_gt_90_1_5pct: 'First ordinary home > 90㎡: 1.5% reference rate',
        } as Record<DeedTaxRuleCode, string>,
        deedLocalNote: 'Reference rate; actual rate is subject to local tax authority rules.',
        vatCardTitle: 'Value-Added Tax (VAT)',
        vatExemptText: 'Held ≥ 2 years: VAT Exempt (0%)',
        vatTaxableText: 'Held < 2 years: 5% reference rate',
        exemptBadge: 'Exempt',
        iitCardTitle: 'Individual Income Tax (IIT)',
        iitExemptTitle: 'Held ≥ 5 Years & Only Family Home: IIT Exempt (0%)',
        iitExemptDesc: 'Meets the 5-year + sole residence exemption condition.',
        iitNotExemptDesc:
          'Not exempt (requires holding ≥ 5 years and only home). Both 1% full-price and 20% gain methods are compared below:',
        iitFull1Formula: (price: string) => `¥${price} × 1%`,
        iitDiff20Formula: (price: string, orig: string, gain: string) =>
          `max(0, ¥${price} − ¥${orig}) = ¥${gain} × 20%`,
        iitDiff20MissingOrig: 'Enter original purchase price to calculate 20% capital-gain IIT.',
        comparisonTitle: 'Tax & Total Cost Summary',
        colItem: 'Item',
        colFull1: '1% Full-Price IIT Basis',
        colDiff20: '20% Gain IIT Basis',
        colExempt: 'Tax Amount (5+ yrs & Only)',
        rowHousePrice: 'House Price',
        rowDeedTax: 'Deed Tax',
        rowVat: 'VAT',
        rowIit: 'Individual Income Tax',
        rowTotalTax: 'Total Taxes',
        rowTotalCost: 'Total Cost After Tax',
        rowTaxRatio: 'Tax / Price Ratio',
        notProvided: 'Original price not set',
        disclaimer:
          'Calculated using current reference tax rates (e.g., deed tax 1%/1.5%/3%, VAT 5% under 2 years, IIT 1% full or 20% gain). Local preferential thresholds (such as updated 140㎡ deed tax policies or city-specific rules) may vary; always confirm with local tax authorities.',
        errors: {
          empty_house_price: 'Please enter the total house price.',
          invalid_house_price: 'House price must be a valid number.',
          negative_house_price: 'House price cannot be negative.',
          zero_house_price: 'House price must be greater than 0.',
          house_price_out_of_range: 'House price exceeds the supported maximum (1,000,000,000 CNY).',
          empty_area: 'Please enter the building area.',
          invalid_area: 'Building area must be a valid number.',
          negative_area: 'Building area cannot be negative.',
          zero_area: 'Building area must be greater than 0.',
          area_out_of_range: 'Building area exceeds the supported maximum (100,000 ㎡).',
          empty_holding_years: 'Please enter the holding years.',
          invalid_holding_years: 'Holding years must be a valid number.',
          negative_holding_years: 'Holding years cannot be negative.',
          holding_years_out_of_range: 'Holding years cannot exceed 100.',
          invalid_original_price: 'Original purchase price must be a valid number.',
          negative_original_price: 'Original purchase price cannot be negative.',
          original_price_out_of_range: 'Original purchase price exceeds the supported maximum (1,000,000,000 CNY).',
        } as Record<HousePurchaseTaxErrorCode, string>,
        copySummary: (
          price: string,
          areaVal: string,
          propType: string,
          firstHome: string,
          years: string,
          onlyHome: string,
          deedStr: string,
          vatStr: string,
          iitStr: string,
          summaryLines: string[]
        ) =>
          [
            `House Purchase Tax Summary`,
            `Price: ¥${price} | Area: ${areaVal} ㎡ | Type: ${propType} | ${firstHome}`,
            `Holding: ${years} yrs | Only Family Home: ${onlyHome}`,
            `Deed Tax: ${deedStr}`,
            `VAT: ${vatStr}`,
            `IIT: ${iitStr}`,
            ...summaryLines,
          ].join('\n'),
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'よく使うプリセット',
        copyResult: '結果をコピー',
        clear: 'クリア',
        inputTitle: '物件・取引条件の入力',
        unitLabel: '金額単位',
        unitWan: '万単位 (万元)',
        unitYuan: '元単位 (元)',
        housePriceLabel: (u: AmountUnit) =>
          u === 'wan' ? '物件総額（万元）' : '物件総額（元）',
        housePricePlaceholder: (u: AmountUnit) => (u === 'wan' ? '例: 300（300万元）' : '例: 3000000'),
        areaLabel: '延床面積（㎡）',
        areaPlaceholder: '例: 85',
        propertyTypeLabel: '住宅区分',
        ordinaryLabel: '普通住宅',
        ordinaryHint: '契税 1% / 1.5% / 3%',
        nonOrdinaryLabel: '非普通住宅',
        nonOrdinaryHint: '契税 3%',
        purchaseStatusLabel: '購入住宅数（初回/2軒目）',
        firstHomeLabel: '1軒目（初回購入）',
        secondHomeLabel: '2軒目以降',
        holdingYearsLabel: '保有年数（年）',
        holdingYearsPlaceholder: '例: 3',
        holdingQuickOptions: [
          { label: '2年未満 (1年)', value: '1' },
          { label: '2年', value: '2' },
          { label: '3年', value: '3' },
          { label: '5年以上 (5年)', value: '5' },
        ],
        onlyHomeLabel: '売主世帯の唯一住宅か',
        onlyHomeYes: 'はい（唯一住宅）',
        onlyHomeNo: 'いいえ（複数保有）',
        onlyHomeHint: '保有 5年以上かつ世帯唯一住宅（満五唯一）の場合、個人所得税は免除されます。',
        originalPriceLabel: (u: AmountUnit) =>
          u === 'wan' ? '取得原価（万元・任意）' : '取得原価（元・任意）',
        originalPricePlaceholder: (u: AmountUnit) =>
          u === 'wan' ? '差額20%計算用 例: 210' : '差額20%計算用 例: 2100000',
        originalPriceHint: '個人所得税の「差額 20%」計算に使用します。空欄の場合は「全額 1%」のみ算出します。',
        emptyHint:
          '物件総額・延床面積・保有年数を入力すると、契税・増値税・個人所得税がリアルタイムで算出されます。',
        kpiTotalTax: '税費合計',
        kpiTotalCost: '税引後総コスト',
        kpiTaxRatio: '物件価格に対する税率',
        kpiUnitPrice: (p: string) => `㎡単価 ¥${p}/㎡`,
        kpiWanSub: (w: string) => `約 ${w} 万元`,
        kpiBreakdownSub: (d: string, v: string, i: string) =>
          `契税 ¥${d} + 増値税 ¥${v} + 所得税 ¥${i}`,
        kpiMethodBadge: (m: IitCalculationMode) =>
          m === 'full_1' ? '全額 1% 基準で集計中' : '差額 20% 基準で集計中',
        iitActiveSwitchTitle: '合計サマリーの所得税基準',
        iitFull1Label: '全額 1%',
        iitDiff20Label: '差額 20%',
        lowerTag: 'よりお得',
        equalTag: '同額',
        deedCardTitle: '契税（不動産取得税）',
        deedRules: {
          non_ordinary_3pct: '非普通住宅：参考税率 3%',
          second_home_3pct: '2軒目以降（普通住宅）：参考税率 3%',
          first_home_le_90_1pct: '1軒目普通住宅・90㎡以下：参考税率 1%',
          first_home_gt_90_1_5pct: '1軒目普通住宅・90㎡超：参考税率 1.5%',
        } as Record<DeedTaxRuleCode, string>,
        deedLocalNote: '現行の参考税率です。実際の税率は現地税務当局の基準に従います。',
        vatCardTitle: '増値税（付加価値税）',
        vatExemptText: '保有 2年以上：免税（0%）',
        vatTaxableText: '保有 2年未満：参考税率 5%',
        exemptBadge: '免税',
        iitCardTitle: '個人所得税',
        iitExemptTitle: '保有 5年以上かつ唯一住宅（満五唯一）：免税（0%）',
        iitExemptDesc: '満五唯一の免税要件を満たしています。',
        iitNotExemptDesc:
          '免税対象外のため、全額 1% と差額 20% の 2 通りを並列表示します：',
        iitFull1Formula: (price: string) => `¥${price} × 1%`,
        iitDiff20Formula: (price: string, orig: string, gain: string) =>
          `max(0, ¥${price} − ¥${orig}) = ¥${gain} × 20%`,
        iitDiff20MissingOrig: '取得原価を入力すると差額 20% が算出されます。',
        comparisonTitle: '税費・総コスト内訳比較表',
        colItem: '項目',
        colFull1: '全額 1% 口座',
        colDiff20: '差額 20% 口座',
        colExempt: '金額（満五唯一免税）',
        rowHousePrice: '物件総額',
        rowDeedTax: '契税',
        rowVat: '増値税',
        rowIit: '個人所得税',
        rowTotalTax: '税費合計',
        rowTotalCost: '税費込み総コスト',
        rowTaxRatio: '税費割合',
        notProvided: '取得原価未入力',
        disclaimer:
          '現行の参考税率（契税 1%/1.5%/3%、2年未満増値税 5%、個人所得税 全額1%または差額20%）による試算です。地域や最新の優遇措置により異なる場合があるため、実際の申告時は現地税務当局の基準をご確認ください。',
        errors: {
          empty_house_price: '物件総額を入力してください。',
          invalid_house_price: '物件総額は有効な数値を入力してください。',
          negative_house_price: '物件総額に負の数は指定できません。',
          zero_house_price: '物件総額は 0 より大きい値を入力してください。',
          house_price_out_of_range: '物件総額が対応上限（10億元）を超えています。',
          empty_area: '延床面積を入力してください。',
          invalid_area: '延床面積は有効な数値を入力してください。',
          negative_area: '延床面積に負の数は指定できません。',
          zero_area: '延床面積は 0 より大きい値を入力してください。',
          area_out_of_range: '延床面積が対応上限（100,000 ㎡）を超えています。',
          empty_holding_years: '保有年数を入力してください。',
          invalid_holding_years: '保有年数は有効な数値を入力してください。',
          negative_holding_years: '保有年数に負の数は指定できません。',
          holding_years_out_of_range: '保有年数は 100 年以下で入力してください。',
          invalid_original_price: '取得原価は有効な数値を入力してください。',
          negative_original_price: '取得原価に負の数は指定できません。',
          original_price_out_of_range: '取得原価が対応上限（10億元）を超えています。',
        } as Record<HousePurchaseTaxErrorCode, string>,
        copySummary: (
          price: string,
          areaVal: string,
          propType: string,
          firstHome: string,
          years: string,
          onlyHome: string,
          deedStr: string,
          vatStr: string,
          iitStr: string,
          summaryLines: string[]
        ) =>
          [
            `住宅購入税費試算結果`,
            `物件総額: ¥${price} | 面積: ${areaVal} ㎡ | 区分: ${propType} | ${firstHome}`,
            `保有年数: ${years} 年 | 唯一住宅: ${onlyHome}`,
            `契税: ${deedStr}`,
            `増値税: ${vatStr}`,
            `個人所得税: ${iitStr}`,
            ...summaryLines,
          ].join('\n'),
      }
    }

    return {
      presetsTitle: '常用场景预设',
      copyResult: '复制结果',
      clear: '清空',
      inputTitle: '房屋与交易信息',
      unitLabel: '金额单位',
      unitWan: '万元',
      unitYuan: '元',
      housePriceLabel: (u: AmountUnit) =>
        u === 'wan' ? '房屋总价（万元）' : '房屋总价（元）',
      housePricePlaceholder: (u: AmountUnit) => (u === 'wan' ? '例如: 300（即 300 万元）' : '例如: 3000000'),
      areaLabel: '建筑面积（㎡）',
      areaPlaceholder: '例如: 85',
      propertyTypeLabel: '房屋性质',
      ordinaryLabel: '普通住宅',
      ordinaryHint: '契税按 1% / 1.5% / 3%',
      nonOrdinaryLabel: '非普通住宅',
      nonOrdinaryHint: '契税按 3%',
      purchaseStatusLabel: '是否首套房',
      firstHomeLabel: '首套房',
      secondHomeLabel: '二套及以下非首套',
      holdingYearsLabel: '持有年限（年）',
      holdingYearsPlaceholder: '例如: 3',
      holdingQuickOptions: [
        { label: '未满 2 年 (1年)', value: '1' },
        { label: '满 2 年 (2年)', value: '2' },
        { label: '满 2 不满 5 (3年)', value: '3' },
        { label: '满 5 年 (5年)', value: '5' },
      ],
      onlyHomeLabel: '卖方家庭唯一住房',
      onlyHomeYes: '是（家庭唯一）',
      onlyHomeNo: '否（非唯一）',
      onlyHomeHint: '同时满足「持有满 5 年」且「家庭唯一住房」（满五唯一）可免征个人所得税。',
      originalPriceLabel: (u: AmountUnit) =>
        u === 'wan' ? '房屋原值（万元，选填）' : '房屋原值（元，选填）',
      originalPricePlaceholder: (u: AmountUnit) =>
        u === 'wan' ? '用于计算差额 20%，如 210' : '用于计算差额 20%，如 2100000',
      originalPriceHint: '用于计算个人所得税「差额 20%」口径；留空则仅计算「全额 1%」口径。',
      emptyHint:
        '输入房屋总价、建筑面积与持有年限，即可实时计算契税、增值税、个人所得税及税后总成本。',
      kpiTotalTax: '税费合计',
      kpiTotalCost: '税后总成本',
      kpiTaxRatio: '税费占房价比例',
      kpiUnitPrice: (p: string) => `折合单价 ¥${p}/㎡`,
      kpiWanSub: (w: string) => `约 ${w} 万元`,
      kpiBreakdownSub: (d: string, v: string, i: string) =>
        `契税 ¥${d} + 增值税 ¥${v} + 个税 ¥${i}`,
      kpiMethodBadge: (m: IitCalculationMode) =>
        m === 'full_1' ? '当前按全额 1% 口径汇总' : '当前按差额 20% 口径汇总',
      iitActiveSwitchTitle: '汇总看板采用的个税口径',
      iitFull1Label: '全额 1%',
      iitDiff20Label: '差额 20%',
      lowerTag: '税负更低',
      equalTag: '税额相同',
      deedCardTitle: '契税',
      deedRules: {
        non_ordinary_3pct: '非普通住宅：参考税率 3%',
        second_home_3pct: '二套普通住宅：参考税率 3%',
        first_home_le_90_1pct: '首套普通住宅且面积 ≤ 90㎡：参考税率 1%',
        first_home_gt_90_1_5pct: '首套普通住宅且面积 > 90㎡：参考税率 1.5%',
      } as Record<DeedTaxRuleCode, string>,
      deedLocalNote: '按现行参考税率计算，实际执行标准以当地税务部门核定为准。',
      vatCardTitle: '增值税',
      vatExemptText: '持有满 2 年：免征（0%）',
      vatTaxableText: '持有未满 2 年：按 5% 参考计征',
      exemptBadge: '免征',
      iitCardTitle: '个人所得税',
      iitExemptTitle: '满五唯一：免征个人所得税（0%）',
      iitExemptDesc: '已同时满足持有满 5 年且为卖方家庭唯一住房。',
      iitNotExemptDesc:
        '未同时满足满五唯一条件，以下并排对比「全额 1%」与「差额 20%」两种计税口径：',
      iitFull1Formula: (price: string) => `¥${price} × 1%`,
      iitDiff20Formula: (price: string, orig: string, gain: string) =>
        `max(0, ¥${price} − ¥${orig}) = ¥${gain} × 20%`,
      iitDiff20MissingOrig: '未填写房屋原值，填写后可同步计算差额 20% 口径。',
      comparisonTitle: '税费明细与总成本对比表',
      colItem: '费用项目',
      colFull1: '按全额 1% 个税口径',
      colDiff20: '按差额 20% 个税口径',
      colExempt: '税费金额（满五唯一免个税）',
      rowHousePrice: '房屋总价',
      rowDeedTax: '契税',
      rowVat: '增值税',
      rowIit: '个人所得税',
      rowTotalTax: '税费合计',
      rowTotalCost: '税后总成本',
      rowTaxRatio: '税费占房价比例',
      notProvided: '未填写房屋原值',
      disclaimer:
        '本工具按现行常用参考税率试算（契税 1%/1.5%/3%，增值税未满 2 年 5%、满 2 年免征，个税满五唯一免征、否则全额 1% 或差额 20%）。各地具体普通住宅认定、契税优惠面积门槛（如部分地区最新调整标准）及核定征收政策可能存在差异，请以当地税务部门实际标准为准。',
      errors: {
        empty_house_price: '请输入房屋总价。',
        invalid_house_price: '房屋总价必须是有效数字。',
        negative_house_price: '房屋总价不能为负数。',
        zero_house_price: '房屋总价必须大于 0。',
        house_price_out_of_range: '房屋总价超出支持上限（10 亿元）。',
        empty_area: '请输入建筑面积。',
        invalid_area: '建筑面积必须是有效数字。',
        negative_area: '建筑面积不能为负数。',
        zero_area: '建筑面积必须大于 0。',
        area_out_of_range: '建筑面积超出支持上限（100,000 ㎡）。',
        empty_holding_years: '请输入持有年限。',
        invalid_holding_years: '持有年限必须是有效数字。',
        negative_holding_years: '持有年限不能为负数。',
        holding_years_out_of_range: '持有年限不能超过 100 年。',
        invalid_original_price: '房屋原值必须是有效数字。',
        negative_original_price: '房屋原值不能为负数。',
        original_price_out_of_range: '房屋原值超出支持上限（10 亿元）。',
      } as Record<HousePurchaseTaxErrorCode, string>,
      copySummary: (
        price: string,
        areaVal: string,
        propType: string,
        firstHome: string,
        years: string,
        onlyHome: string,
        deedStr: string,
        vatStr: string,
        iitStr: string,
        summaryLines: string[]
      ) =>
        [
          `购房税费试算结果`,
          `房屋总价: ¥${price} | 建筑面积: ${areaVal} ㎡ | 房屋性质: ${propType} | ${firstHome}`,
          `持有年限: ${years} 年 | 家庭唯一住房: ${onlyHome}`,
          `契税: ${deedStr}`,
          `增值税: ${vatStr}`,
          `个人所得税: ${iitStr}`,
          ...summaryLines,
        ].join('\n'),
    }
  }, [language])

  const outcome = useMemo(
    () =>
      calculateHousePurchaseTax({
        housePrice,
        area,
        propertyType,
        isFirstHome,
        holdingYears,
        isOnlyHome,
        originalPrice,
        amountUnit,
      }),
    [housePrice, area, propertyType, isFirstHome, holdingYears, isOnlyHome, originalPrice, amountUnit]
  )

  const hasAnyInput =
    housePrice.trim() !== '' ||
    area.trim() !== '' ||
    holdingYears.trim() !== '' ||
    originalPrice.trim() !== ''

  const handleUnitToggle = (nextUnit: AmountUnit) => {
    if (nextUnit === amountUnit) return
    const factor = nextUnit === 'wan' ? 1 / 10_000 : 10_000
    setHousePrice(prev => scaleInputNumber(prev, factor))
    setOriginalPrice(prev => scaleInputNumber(prev, factor))
    setAmountUnit(nextUnit)
  }

  const applyPreset = (preset: HouseTaxPreset) => {
    setAmountUnit(preset.amountUnit)
    setHousePrice(preset.housePrice)
    setArea(preset.area)
    setPropertyType(preset.propertyType)
    setIsFirstHome(preset.isFirstHome)
    setHoldingYears(preset.holdingYears)
    setIsOnlyHome(preset.isOnlyHome)
    setOriginalPrice(preset.originalPrice)
  }

  const handleClear = () => {
    setHousePrice('')
    setArea('')
    setHoldingYears('')
    setOriginalPrice('')
  }

  const activeSummary = useMemo(() => {
    if (!outcome.ok) return null
    const d = outcome.data
    if (d.iit.exempt || !d.diff20Summary) {
      return d.full1Summary
    }
    return preferredIitMode === 'diff_20' ? d.diff20Summary : d.full1Summary
  }, [outcome, preferredIitMode])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const deedStr = `¥${formatMoney(d.deedTax.amount)} (${formatNumberTrim(d.deedTax.rate * 100)}%, ${ui.deedRules[d.deedTax.rule]})`
    const vatStr = d.vat.exempt
      ? `¥0.00 (${ui.vatExemptText})`
      : `¥${formatMoney(d.vat.amount)} (${formatNumberTrim(d.vat.rate * 100)}%)`

    let iitStr = ''
    const summaryLines: string[] = []
    if (d.iit.exempt) {
      iitStr = `¥0.00 (${ui.iitExemptTitle})`
      summaryLines.push(
        `${ui.rowTotalTax}: ¥${formatMoney(d.full1Summary.totalTax)} | ${ui.rowTotalCost}: ¥${formatMoney(d.full1Summary.totalCostAfterTax)} | ${ui.rowTaxRatio}: ${d.full1Summary.taxRatioPercent.toFixed(2)}%`
      )
    } else if (d.diff20Summary) {
      iitStr = `${ui.iitFull1Label} ¥${formatMoney(d.iit.full1Amount)} / ${ui.iitDiff20Label} ¥${formatMoney(d.iit.diff20Amount ?? 0)}`
      summaryLines.push(
        `[${ui.colFull1}] ${ui.rowTotalTax}: ¥${formatMoney(d.full1Summary.totalTax)} | ${ui.rowTotalCost}: ¥${formatMoney(d.full1Summary.totalCostAfterTax)} | ${ui.rowTaxRatio}: ${d.full1Summary.taxRatioPercent.toFixed(2)}%`
      )
      summaryLines.push(
        `[${ui.colDiff20}] ${ui.rowTotalTax}: ¥${formatMoney(d.diff20Summary.totalTax)} | ${ui.rowTotalCost}: ¥${formatMoney(d.diff20Summary.totalCostAfterTax)} | ${ui.rowTaxRatio}: ${d.diff20Summary.taxRatioPercent.toFixed(2)}%`
      )
    } else {
      iitStr = `${ui.iitFull1Label} ¥${formatMoney(d.iit.full1Amount)} (${ui.notProvided})`
      summaryLines.push(
        `[${ui.colFull1}] ${ui.rowTotalTax}: ¥${formatMoney(d.full1Summary.totalTax)} | ${ui.rowTotalCost}: ¥${formatMoney(d.full1Summary.totalCostAfterTax)} | ${ui.rowTaxRatio}: ${d.full1Summary.taxRatioPercent.toFixed(2)}%`
      )
    }

    return ui.copySummary(
      formatMoney(d.housePriceYuan),
      formatNumberTrim(d.areaSqm),
      d.propertyType === 'ordinary' ? ui.ordinaryLabel : ui.nonOrdinaryLabel,
      d.isFirstHome ? ui.firstHomeLabel : ui.secondHomeLabel,
      formatNumberTrim(d.holdingYears),
      d.isOnlyHome ? ui.onlyHomeYes : ui.onlyHomeNo,
      deedStr,
      vatStr,
      iitStr,
      summaryLines
    )
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action Bar: Presets + Copy & Clear */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}:
            </span>
            {HOUSE_TAX_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyResult}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700"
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
              <Home className="w-4 h-4 text-brand-500" />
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Total House Price */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.housePriceLabel(amountUnit)}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step={amountUnit === 'wan' ? '10' : '10000'}
                min="0"
                value={housePrice}
                onChange={e => setHousePrice(e.target.value)}
                placeholder={ui.housePricePlaceholder(amountUnit)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            {/* Building Area */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.areaLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="1"
                min="0"
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder={ui.areaPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            {/* Original Purchase Price */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.originalPriceLabel(amountUnit)}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step={amountUnit === 'wan' ? '10' : '10000'}
                min="0"
                value={originalPrice}
                onChange={e => setOriginalPrice(e.target.value)}
                placeholder={ui.originalPricePlaceholder(amountUnit)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
              <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                {ui.originalPriceHint}
              </p>
            </div>

            {/* Property Type */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.propertyTypeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPropertyType('ordinary')}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    propertyType === 'ordinary'
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{ui.ordinaryLabel}</div>
                  <div className="text-[11px] opacity-75">{ui.ordinaryHint}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setPropertyType('non_ordinary')}
                  className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                    propertyType === 'non_ordinary'
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{ui.nonOrdinaryLabel}</div>
                  <div className="text-[11px] opacity-75">{ui.nonOrdinaryHint}</div>
                </button>
              </div>
            </div>

            {/* First Home vs Second Home */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.purchaseStatusLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsFirstHome(true)}
                  className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                    isFirstHome
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  {ui.firstHomeLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFirstHome(false)}
                  className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                    !isFirstHome
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/60 text-gray-700 dark:text-gray-300 hover:border-gray-300'
                  }`}
                >
                  {ui.secondHomeLabel}
                </button>
              </div>
            </div>

            {/* Holding Years */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.holdingYearsLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                value={holdingYears}
                onChange={e => setHoldingYears(e.target.value)}
                placeholder={ui.holdingYearsPlaceholder}
                className="w-full px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ui.holdingQuickOptions.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setHoldingYears(opt.value)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      holdingYears.trim() === opt.value
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-brand-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Seller's Only Family Home Toggle */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.onlyHomeLabel}
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.onlyHomeHint}
              </div>
            </div>
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsOnlyHome(true)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  isOnlyHome
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                {ui.onlyHomeYes}
              </button>
              <button
                type="button"
                onClick={() => setIsOnlyHome(false)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  !isOnlyHome
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                {ui.onlyHomeNo}
              </button>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && hasAnyInput && (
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
        {outcome.ok && activeSummary ? (
          <div className="space-y-5">
            {/* Switch active IIT basis when both methods apply */}
            {!outcome.data.iit.exempt && outcome.data.diff20Summary && (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-brand-500" />
                  {ui.iitActiveSwitchTitle}:
                </span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreferredIitMode('full_1')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                      preferredIitMode === 'full_1'
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <span>{ui.iitFull1Label}</span>
                    {outcome.data.iit.lowerMode === 'full_1' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        {ui.lowerTag}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredIitMode('diff_20')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                      preferredIitMode === 'diff_20'
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    <span>{ui.iitDiff20Label}</span>
                    {outcome.data.iit.lowerMode === 'diff_20' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                        {ui.lowerTag}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.kpiTotalTax}</span>
                  </span>
                  {!outcome.data.iit.exempt && outcome.data.diff20Summary && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-medium">
                      {ui.kpiMethodBadge(activeSummary.iitMode)}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-brand-700 dark:text-brand-300">
                  ¥{formatMoney(activeSummary.totalTax)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiWanSub(formatWan(activeSummary.totalTax))} ·{' '}
                  {ui.kpiBreakdownSub(
                    formatMoney(activeSummary.deedTax),
                    formatMoney(activeSummary.vat),
                    formatMoney(activeSummary.iit)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.kpiTotalCost}</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(activeSummary.totalCostAfterTax)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiWanSub(formatWan(activeSummary.totalCostAfterTax))} ·{' '}
                  {ui.kpiUnitPrice(formatMoney(outcome.data.unitPricePerSqm))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-amber-500" />
                  <span>{ui.kpiTaxRatio}</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {activeSummary.taxRatioPercent.toFixed(2)}%
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  ¥{formatMoney(activeSummary.totalTax)} / ¥{formatMoney(outcome.data.housePriceYuan)}
                </div>
              </div>
            </div>

            {/* Tax Details: Deed Tax + VAT */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Deed Tax Card */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-brand-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.deedCardTitle}
                    </h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300">
                    {formatNumberTrim(outcome.data.deedTax.rate * 100)}%
                  </span>
                </div>

                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.deedTax.amount)}
                  <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                    ({ui.kpiWanSub(formatWan(outcome.data.deedTax.amount))})
                  </span>
                </div>

                <div className="text-xs text-gray-600 dark:text-gray-300">
                  {ui.deedRules[outcome.data.deedTax.rule]}
                </div>
                <div className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.deedLocalNote}
                </div>
              </div>

              {/* VAT Card */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.vatCardTitle}
                    </h3>
                  </div>
                  {outcome.data.vat.exempt ? (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      {ui.exemptBadge} (0%)
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                      {formatNumberTrim(outcome.data.vat.rate * 100)}%
                    </span>
                  )}
                </div>

                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.vat.amount)}
                  {!outcome.data.vat.exempt && (
                    <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                      ({ui.kpiWanSub(formatWan(outcome.data.vat.amount))})
                    </span>
                  )}
                </div>

                <div className="text-xs text-gray-600 dark:text-gray-300">
                  {outcome.data.vat.exempt ? ui.vatExemptText : ui.vatTaxableText}
                </div>
              </div>
            </div>

            {/* Individual Income Tax Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-purple-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.iitCardTitle}
                  </h3>
                </div>
                {outcome.data.iit.exempt && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {ui.exemptBadge} (0%)
                  </span>
                )}
              </div>

              {outcome.data.iit.exempt ? (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <div className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                      {ui.iitExemptTitle}
                    </div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {ui.iitExemptDesc}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {ui.iitNotExemptDesc}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full 1% Method */}
                    <div
                      className={`rounded-lg border p-4 space-y-2 ${
                        outcome.data.iit.lowerMode === 'full_1'
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                          {ui.iitFull1Label}
                        </span>
                        {outcome.data.iit.lowerMode === 'full_1' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            {ui.lowerTag}
                          </span>
                        )}
                        {outcome.data.iit.lowerMode === 'equal' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                            {ui.equalTag}
                          </span>
                        )}
                      </div>
                      <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.iit.full1Amount)}
                      </div>
                      <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                        {ui.iitFull1Formula(formatMoney(outcome.data.housePriceYuan))}
                      </div>
                    </div>

                    {/* Diff 20% Method */}
                    <div
                      className={`rounded-lg border p-4 space-y-2 ${
                        outcome.data.iit.lowerMode === 'diff_20'
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                          {ui.iitDiff20Label}
                        </span>
                        {outcome.data.iit.lowerMode === 'diff_20' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                            {ui.lowerTag}
                          </span>
                        )}
                        {outcome.data.iit.lowerMode === 'equal' && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                            {ui.equalTag}
                          </span>
                        )}
                      </div>

                      {outcome.data.iit.diff20Amount !== null &&
                      outcome.data.iit.originalPriceYuan !== null &&
                      outcome.data.iit.priceGain !== null ? (
                        <>
                          <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.iit.diff20Amount)}
                          </div>
                          <div className="text-xs font-mono text-gray-500 dark:text-gray-400 break-all">
                            {ui.iitDiff20Formula(
                              formatMoney(outcome.data.housePriceYuan),
                              formatMoney(outcome.data.iit.originalPriceYuan),
                              formatMoney(outcome.data.iit.priceGain)
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-gray-500 dark:text-gray-400 py-2">
                          {ui.iitDiff20MissingOrig}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Full Side-by-Side Breakdown Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-brand-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTitle}
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium">{ui.colItem}</th>
                      {outcome.data.iit.exempt ? (
                        <th className="py-2.5 pl-3 font-medium text-right">{ui.colExempt}</th>
                      ) : (
                        <>
                          <th className="py-2.5 px-3 font-medium text-right">{ui.colFull1}</th>
                          <th className="py-2.5 pl-3 font-medium text-right">{ui.colDiff20}</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-medium text-gray-700 dark:text-gray-300">
                        {ui.rowHousePrice}
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(outcome.data.housePriceYuan)}
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.housePriceYuan)}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.housePriceYuan)}
                          </td>
                        </>
                      )}
                    </tr>

                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-medium text-gray-700 dark:text-gray-300">
                        {ui.rowDeedTax} ({formatNumberTrim(outcome.data.deedTax.rate * 100)}%)
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(outcome.data.deedTax.amount)}
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.full1Summary.deedTax)}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                            {outcome.data.diff20Summary
                              ? `¥${formatMoney(outcome.data.diff20Summary.deedTax)}`
                              : '—'}
                          </td>
                        </>
                      )}
                    </tr>

                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-medium text-gray-700 dark:text-gray-300">
                        {ui.rowVat} ({formatNumberTrim(outcome.data.vat.rate * 100)}%)
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(outcome.data.vat.amount)}
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.full1Summary.vat)}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                            {outcome.data.diff20Summary
                              ? `¥${formatMoney(outcome.data.diff20Summary.vat)}`
                              : '—'}
                          </td>
                        </>
                      )}
                    </tr>

                    <tr>
                      <td className="py-2.5 pr-3 font-sans font-medium text-gray-700 dark:text-gray-300">
                        {ui.rowIit}
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-emerald-700 dark:text-emerald-300 font-semibold">
                          ¥0.00
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.full1Summary.iit)}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                            {outcome.data.diff20Summary ? (
                              `¥${formatMoney(outcome.data.diff20Summary.iit)}`
                            ) : (
                              <span className="font-sans text-xs text-gray-400">
                                {ui.notProvided}
                              </span>
                            )}
                          </td>
                        </>
                      )}
                    </tr>

                    <tr className="bg-brand-50/40 dark:bg-brand-950/20 font-semibold">
                      <td className="py-2.5 pr-3 font-sans text-brand-800 dark:text-brand-300">
                        {ui.rowTotalTax}
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-brand-700 dark:text-brand-300">
                          ¥{formatMoney(outcome.data.full1Summary.totalTax)}
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-brand-700 dark:text-brand-300">
                            ¥{formatMoney(outcome.data.full1Summary.totalTax)}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-brand-700 dark:text-brand-300">
                            {outcome.data.diff20Summary
                              ? `¥${formatMoney(outcome.data.diff20Summary.totalTax)}`
                              : '—'}
                          </td>
                        </>
                      )}
                    </tr>

                    <tr className="font-semibold">
                      <td className="py-2.5 pr-3 font-sans text-gray-900 dark:text-gray-100">
                        {ui.rowTotalCost}
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(outcome.data.full1Summary.totalCostAfterTax)}
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-gray-900 dark:text-gray-100">
                            ¥{formatMoney(outcome.data.full1Summary.totalCostAfterTax)}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-gray-900 dark:text-gray-100">
                            {outcome.data.diff20Summary
                              ? `¥${formatMoney(outcome.data.diff20Summary.totalCostAfterTax)}`
                              : '—'}
                          </td>
                        </>
                      )}
                    </tr>

                    <tr>
                      <td className="py-2.5 pr-3 font-sans text-gray-600 dark:text-gray-400">
                        {ui.rowTaxRatio}
                      </td>
                      {outcome.data.iit.exempt ? (
                        <td className="py-2.5 pl-3 text-right text-gray-700 dark:text-gray-300">
                          {outcome.data.full1Summary.taxRatioPercent.toFixed(2)}%
                        </td>
                      ) : (
                        <>
                          <td className="py-2.5 px-3 text-right text-gray-700 dark:text-gray-300">
                            {outcome.data.full1Summary.taxRatioPercent.toFixed(2)}%
                          </td>
                          <td className="py-2.5 pl-3 text-right text-gray-700 dark:text-gray-300">
                            {outcome.data.diff20Summary
                              ? `${outcome.data.diff20Summary.taxRatioPercent.toFixed(2)}%`
                              : '—'}
                          </td>
                        </>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-4 text-xs text-gray-500 dark:text-gray-400 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
          <span>{ui.disclaimer}</span>
        </div>
      </div>
    </ToolPage>
  )
}
