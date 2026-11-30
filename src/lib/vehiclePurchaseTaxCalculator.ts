export const VAT_RATE = 0.13
export const VAT_DIVISOR = 1 + VAT_RATE
export const VEHICLE_TAX_RATE = 0.1
export const NEV_EXEMPT_CAP_YUAN = 30_000
export const NEV_HALF_CAP_YUAN = 15_000
export const MAX_VEHICLE_PRICE_YUAN = 100_000_000
export const QUICK_PRICE_TIERS_WAN = [10, 15, 20, 30, 50] as const

export type AmountUnit = 'wan' | 'yuan'
export type PriceInputMode = 'tax_included' | 'tax_excluded'
export type VehicleType = 'fuel' | 'nev' | 'motorcycle_gt150' | 'motorcycle_le150'
export type NevPolicyMode = 'exempt_30k' | 'half_15k'

export interface VehiclePurchaseTaxInput {
  price: string
  amountUnit?: AmountUnit
  priceInputMode: PriceInputMode
  vehicleType: VehicleType
  nevPolicyMode?: NevPolicyMode
}

export type VehiclePurchaseTaxErrorCode =
  | 'empty_price'
  | 'invalid_price'
  | 'negative_price'
  | 'zero_price'
  | 'price_out_of_range'

export interface VehiclePurchaseTaxError {
  code: VehiclePurchaseTaxErrorCode
}

export interface VehiclePurchaseTaxResult {
  amountUnit: AmountUnit
  priceInputMode: PriceInputMode
  vehicleType: VehicleType
  nevPolicyMode: NevPolicyMode
  inputPriceYuan: number
  taxIncludedPriceYuan: number
  taxablePriceYuan: number
  vatAmountYuan: number
  statutoryRate: number
  grossTaxYuan: number
  exemptionCapYuan: number | null
  exemptionAmountYuan: number
  payableTaxYuan: number
  totalLandedPriceYuan: number
  taxRatioOfIncludedPercent: number
  effectiveTaxRatePercent: number
  isFullyExempt: boolean
  isPartiallyExempt: boolean
}

export type VehiclePurchaseTaxOutcome =
  | { ok: true; data: VehiclePurchaseTaxResult }
  | { ok: false; errors: VehiclePurchaseTaxError[] }

/** Round monetary or percentage values to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

function parsePriceYuan(raw: string, amountUnit: AmountUnit): { yuan?: number; error?: VehiclePurchaseTaxErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: 'empty_price' }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: 'invalid_price' }
  }
  if (num < 0) {
    return { error: 'negative_price' }
  }
  if (num === 0) {
    return { error: 'zero_price' }
  }
  const scale = amountUnit === 'wan' ? 10_000 : 1
  const yuan = round2(num * scale)
  if (yuan > MAX_VEHICLE_PRICE_YUAN) {
    return { error: 'price_out_of_range' }
  }
  return { yuan }
}

interface TaxComputation {
  exemptionCapYuan: number | null
  exemptionAmountYuan: number
  payableTaxYuan: number
}

function computeTaxByVehicleType(
  grossTaxYuan: number,
  vehicleType: VehicleType,
  nevPolicyMode: NevPolicyMode
): TaxComputation {
  if (vehicleType === 'nev') {
    if (nevPolicyMode === 'exempt_30k') {
      const exemptionAmountYuan = round2(Math.min(grossTaxYuan, NEV_EXEMPT_CAP_YUAN))
      return {
        exemptionCapYuan: NEV_EXEMPT_CAP_YUAN,
        exemptionAmountYuan,
        payableTaxYuan: round2(Math.max(0, grossTaxYuan - exemptionAmountYuan)),
      }
    }
    const halfTaxReduction = round2(grossTaxYuan * 0.5)
    const exemptionAmountYuan = round2(Math.min(halfTaxReduction, NEV_HALF_CAP_YUAN))
    return {
      exemptionCapYuan: NEV_HALF_CAP_YUAN,
      exemptionAmountYuan,
      payableTaxYuan: round2(Math.max(0, grossTaxYuan - exemptionAmountYuan)),
    }
  }

  if (vehicleType === 'motorcycle_le150') {
    return {
      exemptionCapYuan: null,
      exemptionAmountYuan: grossTaxYuan,
      payableTaxYuan: 0,
    }
  }

  return {
    exemptionCapYuan: null,
    exemptionAmountYuan: 0,
    payableTaxYuan: grossTaxYuan,
  }
}

/** Calculate vehicle purchase tax, tax-included/excluded breakdown, and landed price. */
export function calculateVehiclePurchaseTax(
  input: VehiclePurchaseTaxInput
): VehiclePurchaseTaxOutcome {
  const amountUnit: AmountUnit = input.amountUnit ?? 'wan'
  const nevPolicyMode: NevPolicyMode = input.nevPolicyMode ?? 'exempt_30k'
  const parsed = parsePriceYuan(input.price, amountUnit)

  if (parsed.error || parsed.yuan === undefined) {
    return {
      ok: false,
      errors: [{ code: parsed.error ?? 'invalid_price' }],
    }
  }

  const inputPriceYuan = parsed.yuan
  const taxIncludedPriceYuan =
    input.priceInputMode === 'tax_included'
      ? inputPriceYuan
      : round2(inputPriceYuan * VAT_DIVISOR)
  const taxablePriceYuan =
    input.priceInputMode === 'tax_excluded'
      ? inputPriceYuan
      : round2(inputPriceYuan / VAT_DIVISOR)
  const vatAmountYuan = round2(taxIncludedPriceYuan - taxablePriceYuan)

  const grossTaxYuan = round2(taxablePriceYuan * VEHICLE_TAX_RATE)
  const { exemptionCapYuan, exemptionAmountYuan, payableTaxYuan } = computeTaxByVehicleType(
    grossTaxYuan,
    input.vehicleType,
    nevPolicyMode
  )

  const totalLandedPriceYuan = round2(taxIncludedPriceYuan + payableTaxYuan)
  const taxRatioOfIncludedPercent =
    taxIncludedPriceYuan > 0 ? round2((payableTaxYuan / taxIncludedPriceYuan) * 100) : 0
  const effectiveTaxRatePercent =
    taxablePriceYuan > 0 ? round2((payableTaxYuan / taxablePriceYuan) * 100) : 0

  return {
    ok: true,
    data: {
      amountUnit,
      priceInputMode: input.priceInputMode,
      vehicleType: input.vehicleType,
      nevPolicyMode,
      inputPriceYuan,
      taxIncludedPriceYuan,
      taxablePriceYuan,
      vatAmountYuan,
      statutoryRate: VEHICLE_TAX_RATE,
      grossTaxYuan,
      exemptionCapYuan,
      exemptionAmountYuan,
      payableTaxYuan,
      totalLandedPriceYuan,
      taxRatioOfIncludedPercent,
      effectiveTaxRatePercent,
      isFullyExempt: payableTaxYuan === 0 && grossTaxYuan > 0,
      isPartiallyExempt: exemptionAmountYuan > 0 && payableTaxYuan > 0,
    },
  }
}
