export const VAT_RATE = 0.13
export const VAT_DIVISOR = 1 + VAT_RATE
export const VEHICLE_TAX_RATE = 0.1
export const NEV_EXEMPT_CAP_YUAN = 30_000
export const MAX_VEHICLE_PRICE_YUAN = 100_000_000
export const MAX_PLATE_FEE_YUAN = 50_000
export const MAX_OTHER_FEE_YUAN = 10_000_000

export const THIRD_PARTY_COVERAGE_MIN_WAN = 5
export const THIRD_PARTY_COVERAGE_MAX_WAN = 1000
export const PASSENGER_COVERAGE_MIN_WAN = 1
export const PASSENGER_COVERAGE_MAX_WAN = 50
export const MEDICAL_COVERAGE_MIN_WAN = 5
export const MEDICAL_COVERAGE_MAX_WAN = 200
export const SCRATCH_COVERAGE_MIN_YUAN = 1000
export const SCRATCH_COVERAGE_MAX_YUAN = 20_000

export const QUICK_PRICE_TIERS_WAN = [10, 15, 20, 30, 50] as const
export const THIRD_PARTY_COVERAGE_PRESETS_WAN = [50, 100, 150, 200, 300, 500] as const
export const PASSENGER_COVERAGE_PRESETS_WAN = [1, 2, 5, 10] as const
export const MEDICAL_COVERAGE_PRESETS_WAN = [10, 20, 50, 100] as const
export const SCRATCH_COVERAGE_PRESETS_YUAN = [2000, 5000, 10_000] as const

export type AmountUnit = 'wan' | 'yuan'
export type PriceInputMode = 'tax_included' | 'tax_excluded'
export type VehicleType = 'fuel' | 'nev' | 'motorcycle'
export type SeatTier = 'under6' | '6plus'
export type InsurancePreset = 'compulsory_only' | 'standard' | 'comprehensive' | 'custom'

export interface CarTotalCostInput {
  price: string
  amountUnit?: AmountUnit
  priceInputMode: PriceInputMode
  vehicleType: VehicleType
  seatTier?: SeatTier
  motorcycleUnder150cc?: boolean
  compulsoryEnabled: boolean
  damageEnabled: boolean
  thirdPartyEnabled: boolean
  thirdPartyCoverageWan: string
  passengerEnabled: boolean
  passengerCoveragePerSeatWan: string
  medicalExtraEnabled: boolean
  medicalExtraCoverageWan: string
  scratchEnabled: boolean
  scratchCoverageYuan: string
  plateFee: string
  otherFee: string
}

export type CarTotalCostErrorCode =
  | 'empty_price'
  | 'invalid_price'
  | 'negative_price'
  | 'zero_price'
  | 'price_out_of_range'
  | 'invalid_third_party_coverage'
  | 'third_party_coverage_out_of_range'
  | 'invalid_passenger_coverage'
  | 'passenger_coverage_out_of_range'
  | 'invalid_medical_coverage'
  | 'medical_coverage_out_of_range'
  | 'invalid_scratch_coverage'
  | 'scratch_coverage_out_of_range'
  | 'invalid_plate_fee'
  | 'negative_plate_fee'
  | 'plate_fee_out_of_range'
  | 'invalid_other_fee'
  | 'negative_other_fee'
  | 'other_fee_out_of_range'

export interface CarTotalCostError {
  code: CarTotalCostErrorCode
}

export interface InsuranceBreakdown {
  compulsoryYuan: number
  damageYuan: number
  thirdPartyYuan: number
  passengerYuan: number
  medicalExtraYuan: number
  scratchYuan: number
  commercialTotalYuan: number
  totalInsuranceYuan: number
}

export interface CarTotalCostResult {
  amountUnit: AmountUnit
  priceInputMode: PriceInputMode
  vehicleType: VehicleType
  seatTier: SeatTier
  inputPriceYuan: number
  taxIncludedPriceYuan: number
  taxablePriceYuan: number
  vatAmountYuan: number
  grossTaxYuan: number
  exemptionAmountYuan: number
  payableTaxYuan: number
  isTaxExempt: boolean
  isTaxPartiallyExempt: boolean
  insurance: InsuranceBreakdown
  plateFeeYuan: number
  otherFeeYuan: number
  extraCostYuan: number
  totalLandedCostYuan: number
  markupPercentOverBareCar: number
  shares: {
    bareCarPercent: number
    purchaseTaxPercent: number
    insurancePercent: number
    feesPercent: number
  }
}

export type CarTotalCostOutcome =
  | { ok: true; data: CarTotalCostResult }
  | { ok: false; errors: CarTotalCostError[] }

/** Round monetary or percentage values to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

function parseNonNegativeNumber(
  raw: string,
  emptyDefault: number
): { value?: number; error?: 'invalid' | 'negative' } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: emptyDefault }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: 'invalid' }
  }
  if (num < 0) {
    return { error: 'negative' }
  }
  return { value: num }
}

function parsePriceYuan(
  raw: string,
  amountUnit: AmountUnit
): { yuan?: number; error?: CarTotalCostErrorCode } {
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
  const yuan = round2(num * (amountUnit === 'wan' ? 10_000 : 1))
  if (yuan > MAX_VEHICLE_PRICE_YUAN) {
    return { error: 'price_out_of_range' }
  }
  return { yuan }
}

function parseCoverageInRange(
  raw: string,
  min: number,
  max: number,
  invalidCode: CarTotalCostErrorCode,
  rangeCode: CarTotalCostErrorCode
): { value?: number; error?: CarTotalCostErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: invalidCode }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: invalidCode }
  }
  if (num < min || num > max) {
    return { error: rangeCode }
  }
  return { value: num }
}

const THIRD_PARTY_CURVE: ReadonlyArray<readonly [number, number]> = [
  [5, 550],
  [50, 1150],
  [100, 1500],
  [150, 1750],
  [200, 1980],
  [300, 2350],
  [500, 2950],
  [1000, 4200],
]

/** Estimate reference third-party liability premium by piecewise linear interpolation. */
export function estimateThirdPartyPremium(coverageWan: number, vehicleType: VehicleType): number {
  let premium = THIRD_PARTY_CURVE[THIRD_PARTY_CURVE.length - 1][1]
  for (let i = 0; i < THIRD_PARTY_CURVE.length - 1; i++) {
    const [x0, y0] = THIRD_PARTY_CURVE[i]
    const [x1, y1] = THIRD_PARTY_CURVE[i + 1]
    if (coverageWan <= x1) {
      const ratio = (coverageWan - x0) / (x1 - x0)
      premium = y0 + ratio * (y1 - y0)
      break
    }
  }
  const factor = vehicleType === 'motorcycle' ? 0.45 : 1
  return round2(premium * factor)
}

/** Calculate reference compulsory traffic insurance premium. */
export function estimateCompulsoryPremium(vehicleType: VehicleType, seatTier: SeatTier): number {
  if (vehicleType === 'motorcycle') {
    return 400
  }
  return seatTier === '6plus' ? 1100 : 950
}

/** Calculate reference vehicle damage insurance premium from tax-included price. */
export function estimateDamagePremium(taxIncludedPriceYuan: number, vehicleType: VehicleType): number {
  if (vehicleType === 'motorcycle') {
    return round2(220 + taxIncludedPriceYuan * 0.01)
  }
  return round2(580 + taxIncludedPriceYuan * 0.0108)
}

function computePurchaseTax(
  taxablePriceYuan: number,
  vehicleType: VehicleType,
  motorcycleUnder150cc: boolean
): { grossTaxYuan: number; exemptionAmountYuan: number; payableTaxYuan: number } {
  const grossTaxYuan = round2(taxablePriceYuan * VEHICLE_TAX_RATE)
  if (vehicleType === 'nev') {
    const exemptionAmountYuan = round2(Math.min(grossTaxYuan, NEV_EXEMPT_CAP_YUAN))
    return {
      grossTaxYuan,
      exemptionAmountYuan,
      payableTaxYuan: round2(Math.max(0, grossTaxYuan - exemptionAmountYuan)),
    }
  }
  if (vehicleType === 'motorcycle' && motorcycleUnder150cc) {
    return {
      grossTaxYuan,
      exemptionAmountYuan: grossTaxYuan,
      payableTaxYuan: 0,
    }
  }
  return {
    grossTaxYuan,
    exemptionAmountYuan: 0,
    payableTaxYuan: grossTaxYuan,
  }
}

/** Build a preset configuration for common insurance tiers. */
export function getInsurancePresetFields(
  preset: Exclude<InsurancePreset, 'custom'>
): Pick<
  CarTotalCostInput,
  | 'compulsoryEnabled'
  | 'damageEnabled'
  | 'thirdPartyEnabled'
  | 'thirdPartyCoverageWan'
  | 'passengerEnabled'
  | 'passengerCoveragePerSeatWan'
  | 'medicalExtraEnabled'
  | 'medicalExtraCoverageWan'
  | 'scratchEnabled'
  | 'scratchCoverageYuan'
> {
  if (preset === 'compulsory_only') {
    return {
      compulsoryEnabled: true,
      damageEnabled: false,
      thirdPartyEnabled: false,
      thirdPartyCoverageWan: '200',
      passengerEnabled: false,
      passengerCoveragePerSeatWan: '2',
      medicalExtraEnabled: false,
      medicalExtraCoverageWan: '20',
      scratchEnabled: false,
      scratchCoverageYuan: '5000',
    }
  }
  if (preset === 'standard') {
    return {
      compulsoryEnabled: true,
      damageEnabled: true,
      thirdPartyEnabled: true,
      thirdPartyCoverageWan: '200',
      passengerEnabled: false,
      passengerCoveragePerSeatWan: '2',
      medicalExtraEnabled: false,
      medicalExtraCoverageWan: '20',
      scratchEnabled: false,
      scratchCoverageYuan: '5000',
    }
  }
  return {
    compulsoryEnabled: true,
    damageEnabled: true,
    thirdPartyEnabled: true,
    thirdPartyCoverageWan: '300',
    passengerEnabled: true,
    passengerCoveragePerSeatWan: '5',
    medicalExtraEnabled: true,
    medicalExtraCoverageWan: '50',
    scratchEnabled: true,
    scratchCoverageYuan: '5000',
  }
}

/** Calculate full on-the-road car total cost including tax, insurance, plate and other fees. */
export function calculateCarTotalCost(input: CarTotalCostInput): CarTotalCostOutcome {
  const amountUnit: AmountUnit = input.amountUnit ?? 'wan'
  const seatTier: SeatTier = input.seatTier ?? 'under6'
  const motorcycleUnder150cc = input.motorcycleUnder150cc ?? false
  const errors: CarTotalCostError[] = []

  const priceParsed = parsePriceYuan(input.price, amountUnit)
  if (priceParsed.error || priceParsed.yuan === undefined) {
    errors.push({ code: priceParsed.error ?? 'invalid_price' })
  }

  let thirdPartyCoverageWan = 0
  if (input.thirdPartyEnabled) {
    const tpParsed = parseCoverageInRange(
      input.thirdPartyCoverageWan,
      THIRD_PARTY_COVERAGE_MIN_WAN,
      THIRD_PARTY_COVERAGE_MAX_WAN,
      'invalid_third_party_coverage',
      'third_party_coverage_out_of_range'
    )
    if (tpParsed.error || tpParsed.value === undefined) {
      errors.push({ code: tpParsed.error ?? 'invalid_third_party_coverage' })
    } else {
      thirdPartyCoverageWan = tpParsed.value
    }
  }

  let passengerCoveragePerSeatWan = 0
  if (input.passengerEnabled) {
    const pParsed = parseCoverageInRange(
      input.passengerCoveragePerSeatWan,
      PASSENGER_COVERAGE_MIN_WAN,
      PASSENGER_COVERAGE_MAX_WAN,
      'invalid_passenger_coverage',
      'passenger_coverage_out_of_range'
    )
    if (pParsed.error || pParsed.value === undefined) {
      errors.push({ code: pParsed.error ?? 'invalid_passenger_coverage' })
    } else {
      passengerCoveragePerSeatWan = pParsed.value
    }
  }

  let medicalExtraCoverageWan = 0
  if (input.medicalExtraEnabled) {
    const mParsed = parseCoverageInRange(
      input.medicalExtraCoverageWan,
      MEDICAL_COVERAGE_MIN_WAN,
      MEDICAL_COVERAGE_MAX_WAN,
      'invalid_medical_coverage',
      'medical_coverage_out_of_range'
    )
    if (mParsed.error || mParsed.value === undefined) {
      errors.push({ code: mParsed.error ?? 'invalid_medical_coverage' })
    } else {
      medicalExtraCoverageWan = mParsed.value
    }
  }

  let scratchCoverageYuan = 0
  if (input.scratchEnabled) {
    const sParsed = parseCoverageInRange(
      input.scratchCoverageYuan,
      SCRATCH_COVERAGE_MIN_YUAN,
      SCRATCH_COVERAGE_MAX_YUAN,
      'invalid_scratch_coverage',
      'scratch_coverage_out_of_range'
    )
    if (sParsed.error || sParsed.value === undefined) {
      errors.push({ code: sParsed.error ?? 'invalid_scratch_coverage' })
    } else {
      scratchCoverageYuan = sParsed.value
    }
  }

  const plateParsed = parseNonNegativeNumber(input.plateFee, 0)
  let plateFeeYuan = 0
  if (plateParsed.error === 'invalid') {
    errors.push({ code: 'invalid_plate_fee' })
  } else if (plateParsed.error === 'negative') {
    errors.push({ code: 'negative_plate_fee' })
  } else if (plateParsed.value !== undefined) {
    plateFeeYuan = round2(plateParsed.value)
    if (plateFeeYuan > MAX_PLATE_FEE_YUAN) {
      errors.push({ code: 'plate_fee_out_of_range' })
    }
  }

  const otherParsed = parseNonNegativeNumber(input.otherFee, 0)
  let otherFeeYuan = 0
  if (otherParsed.error === 'invalid') {
    errors.push({ code: 'invalid_other_fee' })
  } else if (otherParsed.error === 'negative') {
    errors.push({ code: 'negative_other_fee' })
  } else if (otherParsed.value !== undefined) {
    otherFeeYuan = round2(otherParsed.value)
    if (otherFeeYuan > MAX_OTHER_FEE_YUAN) {
      errors.push({ code: 'other_fee_out_of_range' })
    }
  }

  if (errors.length > 0 || priceParsed.yuan === undefined) {
    return { ok: false, errors }
  }

  const inputPriceYuan = priceParsed.yuan
  const taxIncludedPriceYuan =
    input.priceInputMode === 'tax_included'
      ? inputPriceYuan
      : round2(inputPriceYuan * VAT_DIVISOR)
  const taxablePriceYuan =
    input.priceInputMode === 'tax_excluded'
      ? inputPriceYuan
      : round2(inputPriceYuan / VAT_DIVISOR)
  const vatAmountYuan = round2(taxIncludedPriceYuan - taxablePriceYuan)

  const { grossTaxYuan, exemptionAmountYuan, payableTaxYuan } = computePurchaseTax(
    taxablePriceYuan,
    input.vehicleType,
    motorcycleUnder150cc
  )

  const compulsoryYuan = input.compulsoryEnabled
    ? estimateCompulsoryPremium(input.vehicleType, seatTier)
    : 0
  const damageYuan = input.damageEnabled
    ? estimateDamagePremium(taxIncludedPriceYuan, input.vehicleType)
    : 0
  const thirdPartyYuan = input.thirdPartyEnabled
    ? estimateThirdPartyPremium(thirdPartyCoverageWan, input.vehicleType)
    : 0
  const seatCount = input.vehicleType === 'motorcycle' ? 2 : seatTier === '6plus' ? 7 : 5
  const passengerYuan = input.passengerEnabled
    ? round2(passengerCoveragePerSeatWan * seatCount * 36)
    : 0
  const medicalExtraYuan = input.medicalExtraEnabled
    ? round2(40 + medicalExtraCoverageWan * 1.5)
    : 0
  const scratchYuan = input.scratchEnabled
    ? round2(120 + scratchCoverageYuan * 0.045)
    : 0

  const commercialTotalYuan = round2(
    damageYuan + thirdPartyYuan + passengerYuan + medicalExtraYuan + scratchYuan
  )
  const totalInsuranceYuan = round2(compulsoryYuan + commercialTotalYuan)

  const totalLandedCostYuan = round2(
    taxIncludedPriceYuan + payableTaxYuan + totalInsuranceYuan + plateFeeYuan + otherFeeYuan
  )
  const extraCostYuan = round2(totalLandedCostYuan - taxIncludedPriceYuan)
  const markupPercentOverBareCar =
    taxIncludedPriceYuan > 0 ? round2((extraCostYuan / taxIncludedPriceYuan) * 100) : 0

  const bareCarPercent =
    totalLandedCostYuan > 0 ? round2((taxIncludedPriceYuan / totalLandedCostYuan) * 100) : 100
  const purchaseTaxPercent =
    totalLandedCostYuan > 0 ? round2((payableTaxYuan / totalLandedCostYuan) * 100) : 0
  const insurancePercent =
    totalLandedCostYuan > 0 ? round2((totalInsuranceYuan / totalLandedCostYuan) * 100) : 0
  const feesPercent = round2(
    Math.max(0, 100 - bareCarPercent - purchaseTaxPercent - insurancePercent)
  )

  return {
    ok: true,
    data: {
      amountUnit,
      priceInputMode: input.priceInputMode,
      vehicleType: input.vehicleType,
      seatTier,
      inputPriceYuan,
      taxIncludedPriceYuan,
      taxablePriceYuan,
      vatAmountYuan,
      grossTaxYuan,
      exemptionAmountYuan,
      payableTaxYuan,
      isTaxExempt: payableTaxYuan === 0 && grossTaxYuan > 0,
      isTaxPartiallyExempt: exemptionAmountYuan > 0 && payableTaxYuan > 0,
      insurance: {
        compulsoryYuan,
        damageYuan,
        thirdPartyYuan,
        passengerYuan,
        medicalExtraYuan,
        scratchYuan,
        commercialTotalYuan,
        totalInsuranceYuan,
      },
      plateFeeYuan,
      otherFeeYuan,
      extraCostYuan,
      totalLandedCostYuan,
      markupPercentOverBareCar,
      shares: {
        bareCarPercent,
        purchaseTaxPercent,
        insurancePercent,
        feesPercent,
      },
    },
  }
}
