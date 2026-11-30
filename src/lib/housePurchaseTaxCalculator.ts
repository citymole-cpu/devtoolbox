export const MAX_HOUSE_PRICE_YUAN = 1_000_000_000
export const MAX_BUILDING_AREA_SQM = 100_000
export const MAX_HOLDING_YEARS = 100
export const SMALL_AREA_THRESHOLD_SQM = 90
export const VAT_EXEMPT_YEARS = 2
export const IIT_EXEMPT_YEARS = 5

export const DEED_TAX_RATE_FIRST_SMALL = 0.01
export const DEED_TAX_RATE_FIRST_LARGE = 0.015
export const DEED_TAX_RATE_SECOND = 0.03
export const DEED_TAX_RATE_NON_ORDINARY = 0.03

export const VAT_RATE = 0.05
export const IIT_FULL_RATE = 0.01
export const IIT_DIFF_RATE = 0.2

export type AmountUnit = 'wan' | 'yuan'
export type PropertyType = 'ordinary' | 'non_ordinary'
export type IitCalculationMode = 'full_1' | 'diff_20'

export interface HousePurchaseTaxInput {
  housePrice: string
  area: string
  propertyType: PropertyType
  isFirstHome: boolean
  holdingYears: string
  isOnlyHome: boolean
  originalPrice: string
  amountUnit?: AmountUnit
}

export type HousePurchaseTaxErrorCode =
  | 'empty_house_price'
  | 'invalid_house_price'
  | 'negative_house_price'
  | 'zero_house_price'
  | 'house_price_out_of_range'
  | 'empty_area'
  | 'invalid_area'
  | 'negative_area'
  | 'zero_area'
  | 'area_out_of_range'
  | 'empty_holding_years'
  | 'invalid_holding_years'
  | 'negative_holding_years'
  | 'holding_years_out_of_range'
  | 'invalid_original_price'
  | 'negative_original_price'
  | 'original_price_out_of_range'

export interface HousePurchaseTaxError {
  code: HousePurchaseTaxErrorCode
}

export type DeedTaxRuleCode =
  | 'non_ordinary_3pct'
  | 'second_home_3pct'
  | 'first_home_le_90_1pct'
  | 'first_home_gt_90_1_5pct'

export interface DeedTaxDetail {
  rate: number
  amount: number
  rule: DeedTaxRuleCode
}

export interface VatDetail {
  exempt: boolean
  rate: number
  amount: number
}

export interface IitDetail {
  exempt: boolean
  isFiveYears: boolean
  isOnlyHome: boolean
  originalPriceProvided: boolean
  originalPriceYuan: number | null
  priceGain: number | null
  full1Rate: number
  full1Amount: number
  diff20Rate: number
  diff20Amount: number | null
  lowerMode: 'full_1' | 'diff_20' | 'equal' | null
}

export interface TaxSummaryVariant {
  iitMode: IitCalculationMode
  deedTax: number
  vat: number
  iit: number
  totalTax: number
  totalCostAfterTax: number
  taxRatioPercent: number
}

export interface HousePurchaseTaxResult {
  amountUnit: AmountUnit
  housePriceYuan: number
  areaSqm: number
  unitPricePerSqm: number
  propertyType: PropertyType
  isFirstHome: boolean
  holdingYears: number
  isOnlyHome: boolean
  deedTax: DeedTaxDetail
  vat: VatDetail
  iit: IitDetail
  full1Summary: TaxSummaryVariant
  diff20Summary: TaxSummaryVariant | null
}

export type HousePurchaseTaxOutcome =
  | { ok: true; data: HousePurchaseTaxResult }
  | { ok: false; errors: HousePurchaseTaxError[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

interface NumericFieldRules {
  scale?: number
  allowZero?: boolean
  max: number
  codes: {
    empty?: HousePurchaseTaxErrorCode
    invalid: HousePurchaseTaxErrorCode
    negative: HousePurchaseTaxErrorCode
    zero?: HousePurchaseTaxErrorCode
    outOfRange: HousePurchaseTaxErrorCode
  }
}

function validateNumericField(
  raw: string,
  rules: NumericFieldRules,
  errors: HousePurchaseTaxError[]
): number | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    if (rules.codes.empty) {
      errors.push({ code: rules.codes.empty })
    }
    return null
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    errors.push({ code: rules.codes.invalid })
    return null
  }
  if (num < 0) {
    errors.push({ code: rules.codes.negative })
    return null
  }
  if (!rules.allowZero && num === 0 && rules.codes.zero) {
    errors.push({ code: rules.codes.zero })
    return null
  }
  const scaled = rules.scale ? round2(num * rules.scale) : num
  if (scaled > rules.max) {
    errors.push({ code: rules.codes.outOfRange })
    return null
  }
  return scaled
}

function buildSummaryVariant(
  iitMode: IitCalculationMode,
  housePriceYuan: number,
  deedTax: number,
  vat: number,
  iit: number
): TaxSummaryVariant {
  const totalTax = round2(deedTax + vat + iit)
  const totalCostAfterTax = round2(housePriceYuan + totalTax)
  const taxRatioPercent = round2((totalTax / housePriceYuan) * 100)
  return {
    iitMode,
    deedTax,
    vat,
    iit,
    totalTax,
    totalCostAfterTax,
    taxRatioPercent,
  }
}

export function calculateHousePurchaseTax(
  input: HousePurchaseTaxInput
): HousePurchaseTaxOutcome {
  const errors: HousePurchaseTaxError[] = []
  const amountUnit: AmountUnit = input.amountUnit ?? 'yuan'
  const unitMultiplier = amountUnit === 'wan' ? 10_000 : 1

  const housePriceYuan = validateNumericField(
    input.housePrice,
    {
      scale: unitMultiplier,
      allowZero: false,
      max: MAX_HOUSE_PRICE_YUAN,
      codes: {
        empty: 'empty_house_price',
        invalid: 'invalid_house_price',
        negative: 'negative_house_price',
        zero: 'zero_house_price',
        outOfRange: 'house_price_out_of_range',
      },
    },
    errors
  )

  const areaSqm = validateNumericField(
    input.area,
    {
      allowZero: false,
      max: MAX_BUILDING_AREA_SQM,
      codes: {
        empty: 'empty_area',
        invalid: 'invalid_area',
        negative: 'negative_area',
        zero: 'zero_area',
        outOfRange: 'area_out_of_range',
      },
    },
    errors
  )

  const holdingYears = validateNumericField(
    input.holdingYears,
    {
      allowZero: true,
      max: MAX_HOLDING_YEARS,
      codes: {
        empty: 'empty_holding_years',
        invalid: 'invalid_holding_years',
        negative: 'negative_holding_years',
        outOfRange: 'holding_years_out_of_range',
      },
    },
    errors
  )

  const originalPriceYuan = validateNumericField(
    input.originalPrice,
    {
      scale: unitMultiplier,
      allowZero: true,
      max: MAX_HOUSE_PRICE_YUAN,
      codes: {
        invalid: 'invalid_original_price',
        negative: 'negative_original_price',
        outOfRange: 'original_price_out_of_range',
      },
    },
    errors
  )

  if (errors.length > 0 || housePriceYuan === null || areaSqm === null || holdingYears === null) {
    return { ok: false, errors }
  }

  // Deed tax calculation (契税)
  let deedRate: number
  let deedRule: DeedTaxRuleCode
  if (input.propertyType === 'non_ordinary') {
    deedRate = DEED_TAX_RATE_NON_ORDINARY
    deedRule = 'non_ordinary_3pct'
  } else if (!input.isFirstHome) {
    deedRate = DEED_TAX_RATE_SECOND
    deedRule = 'second_home_3pct'
  } else if (areaSqm <= SMALL_AREA_THRESHOLD_SQM) {
    deedRate = DEED_TAX_RATE_FIRST_SMALL
    deedRule = 'first_home_le_90_1pct'
  } else {
    deedRate = DEED_TAX_RATE_FIRST_LARGE
    deedRule = 'first_home_gt_90_1_5pct'
  }
  const deedTaxAmount = round2(housePriceYuan * deedRate)

  // VAT calculation (增值税: 满 2 年免征，未满 2 年按 5% 参考计)
  const vatExempt = holdingYears >= VAT_EXEMPT_YEARS
  const vatRate = vatExempt ? 0 : VAT_RATE
  const vatAmount = vatExempt ? 0 : round2(housePriceYuan * vatRate)

  // Individual Income Tax calculation (个人所得税: 满五唯一免征，否则按差额 20% 或全额 1%)
  const isFiveYears = holdingYears >= IIT_EXEMPT_YEARS
  const iitExempt = isFiveYears && input.isOnlyHome
  const priceGain =
    originalPriceYuan !== null ? round2(Math.max(0, housePriceYuan - originalPriceYuan)) : null

  const full1Amount = iitExempt ? 0 : round2(housePriceYuan * IIT_FULL_RATE)
  const diff20Amount = iitExempt
    ? 0
    : priceGain !== null
      ? round2(priceGain * IIT_DIFF_RATE)
      : null

  let lowerMode: IitDetail['lowerMode'] = null
  if (!iitExempt && diff20Amount !== null) {
    if (Math.abs(diff20Amount - full1Amount) < 0.005) {
      lowerMode = 'equal'
    } else if (diff20Amount < full1Amount) {
      lowerMode = 'diff_20'
    } else {
      lowerMode = 'full_1'
    }
  }

  const full1Summary = buildSummaryVariant(
    'full_1',
    housePriceYuan,
    deedTaxAmount,
    vatAmount,
    full1Amount
  )

  const diff20Summary =
    diff20Amount !== null
      ? buildSummaryVariant('diff_20', housePriceYuan, deedTaxAmount, vatAmount, diff20Amount)
      : null

  return {
    ok: true,
    data: {
      amountUnit,
      housePriceYuan,
      areaSqm,
      unitPricePerSqm: round2(housePriceYuan / areaSqm),
      propertyType: input.propertyType,
      isFirstHome: input.isFirstHome,
      holdingYears,
      isOnlyHome: input.isOnlyHome,
      deedTax: {
        rate: deedRate,
        amount: deedTaxAmount,
        rule: deedRule,
      },
      vat: {
        exempt: vatExempt,
        rate: vatRate,
        amount: vatAmount,
      },
      iit: {
        exempt: iitExempt,
        isFiveYears,
        isOnlyHome: input.isOnlyHome,
        originalPriceProvided: originalPriceYuan !== null,
        originalPriceYuan,
        priceGain,
        full1Rate: iitExempt ? 0 : IIT_FULL_RATE,
        full1Amount,
        diff20Rate: iitExempt ? 0 : IIT_DIFF_RATE,
        diff20Amount,
        lowerMode,
      },
      full1Summary,
      diff20Summary,
    },
  }
}
