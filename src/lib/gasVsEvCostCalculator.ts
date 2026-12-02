export const MAX_CONSUMPTION_PER_100KM = 100
export const MAX_UNIT_PRICE_YUAN = 100
export const MAX_ANNUAL_MILEAGE_KM = 500_000
export const MAX_PRICE_DIFF_YUAN = 10_000_000
export const MAX_ANNUAL_DIFF_YUAN = 500_000
export const MIN_HOLDING_YEARS = 1
export const MAX_HOLDING_YEARS = 30

export interface GasVsEvInput {
  gasConsumptionLPer100Km: string
  gasPricePerLiter: string
  evConsumptionKwhPer100Km: string
  homeElectricityPrice: string
  publicElectricityPrice: string
  homeChargeSharePercent: string
  annualMileageKm: string
  purchasePriceDiffYuan: string
  annualMaintenanceDiffYuan: string
  annualInsuranceDiffYuan: string
  holdingYears: string
}

export type GasVsEvErrorCode =
  | 'empty_gas_consumption'
  | 'invalid_gas_consumption'
  | 'gas_consumption_out_of_range'
  | 'empty_gas_price'
  | 'invalid_gas_price'
  | 'gas_price_out_of_range'
  | 'empty_ev_consumption'
  | 'invalid_ev_consumption'
  | 'ev_consumption_out_of_range'
  | 'empty_home_price'
  | 'invalid_home_price'
  | 'home_price_out_of_range'
  | 'empty_public_price'
  | 'invalid_public_price'
  | 'public_price_out_of_range'
  | 'invalid_home_share'
  | 'home_share_out_of_range'
  | 'empty_annual_mileage'
  | 'invalid_annual_mileage'
  | 'annual_mileage_out_of_range'
  | 'invalid_purchase_price_diff'
  | 'negative_purchase_price_diff'
  | 'purchase_price_diff_out_of_range'
  | 'invalid_maintenance_diff'
  | 'maintenance_diff_out_of_range'
  | 'invalid_insurance_diff'
  | 'insurance_diff_out_of_range'
  | 'invalid_holding_years'
  | 'holding_years_out_of_range'

export interface GasVsEvError {
  code: GasVsEvErrorCode
}

export interface YearlyComparisonPoint {
  year: number
  gasCumulativeYuan: number
  evCumulativeYuan: number
  cumulativeNetSavingsYuan: number
}

export type PaybackStatus =
  | 'immediate'
  | 'within_holding'
  | 'beyond_holding'
  | 'never'

export interface GasVsEvResult {
  gasConsumptionLPer100Km: number
  gasPricePerLiter: number
  evConsumptionKwhPer100Km: number
  homeElectricityPrice: number
  publicElectricityPrice: number
  homeChargeSharePercent: number
  effectiveEvPricePerKwh: number
  annualMileageKm: number
  purchasePriceDiffYuan: number
  annualMaintenanceDiffYuan: number
  annualInsuranceDiffYuan: number
  holdingYears: number

  gasAnnualEnergyYuan: number
  evAnnualEnergyYuan: number
  annualEnergySavingsYuan: number

  gasCostPerKmYuan: number
  evCostPerKmYuan: number
  energySavingsPerKmYuan: number

  gasAnnualOperatingYuan: number
  evAnnualOperatingYuan: number
  annualTotalSavingsYuan: number

  paybackYears: number | null
  paybackStatus: PaybackStatus

  gasHoldingTotalYuan: number
  evHoldingTotalYuan: number
  holdingNetSavingsYuan: number
  holdingWinner: 'ev' | 'gas' | 'tie'

  annualBreakevenMileageKm: number | null
  holdingBreakevenMileageKm: number | null
  yearlySeries: YearlyComparisonPoint[]
}

export type GasVsEvOutcome =
  | { ok: true; data: GasVsEvResult }
  | { ok: false; errors: GasVsEvError[] }

/** Round a numeric value to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

/** Round a numeric value to 4 decimal places for per-km metrics. */
export function round4(value: number): number {
  return Math.round((value + 1e-11) * 10_000) / 10_000
}

function parseRequiredBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: GasVsEvErrorCode
    invalid: GasVsEvErrorCode
    range: GasVsEvErrorCode
  }
): { value?: number; error?: GasVsEvErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: codes.empty }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: codes.invalid }
  }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) {
    return { error: codes.range }
  }
  return { value: num }
}

function parseOptionalSigned(
  raw: string,
  defaultValue: number,
  min: number,
  max: number,
  invalidCode: GasVsEvErrorCode,
  rangeCode: GasVsEvErrorCode
): { value?: number; error?: GasVsEvErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: defaultValue }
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

/**
 * Compare annual and N-year cumulative ownership costs between a gasoline car and an EV.
 *
 * Conventions:
 * - `purchasePriceDiffYuan >= 0`: extra upfront purchase cost of EV over gas car.
 * - `annualMaintenanceDiffYuan`: annual maintenance cost of gas car minus EV (positive means EV saves maintenance).
 * - `annualInsuranceDiffYuan`: annual insurance cost of EV minus gas car (positive means EV costs more to insure).
 */
export function calculateGasVsEvCost(input: GasVsEvInput): GasVsEvOutcome {
  const errors: GasVsEvError[] = []

  const gasCons = parseRequiredBounded(
    input.gasConsumptionLPer100Km,
    0,
    MAX_CONSUMPTION_PER_100KM,
    false,
    {
      empty: 'empty_gas_consumption',
      invalid: 'invalid_gas_consumption',
      range: 'gas_consumption_out_of_range',
    }
  )
  if (gasCons.error) errors.push({ code: gasCons.error })

  const gasPrice = parseRequiredBounded(
    input.gasPricePerLiter,
    0,
    MAX_UNIT_PRICE_YUAN,
    true,
    {
      empty: 'empty_gas_price',
      invalid: 'invalid_gas_price',
      range: 'gas_price_out_of_range',
    }
  )
  if (gasPrice.error) errors.push({ code: gasPrice.error })

  const evCons = parseRequiredBounded(
    input.evConsumptionKwhPer100Km,
    0,
    MAX_CONSUMPTION_PER_100KM,
    false,
    {
      empty: 'empty_ev_consumption',
      invalid: 'invalid_ev_consumption',
      range: 'ev_consumption_out_of_range',
    }
  )
  if (evCons.error) errors.push({ code: evCons.error })

  const homeShareTrimmed = input.homeChargeSharePercent.trim()
  let homeShareValue: number | undefined
  if (!homeShareTrimmed) {
    homeShareValue = 100
  } else {
    const num = Number(homeShareTrimmed)
    if (!Number.isFinite(num)) {
      errors.push({ code: 'invalid_home_share' })
    } else if (num < 0 || num > 100) {
      errors.push({ code: 'home_share_out_of_range' })
    } else {
      homeShareValue = num
    }
  }

  const homePrice = parseRequiredBounded(
    input.homeElectricityPrice,
    0,
    MAX_UNIT_PRICE_YUAN,
    true,
    {
      empty: 'empty_home_price',
      invalid: 'invalid_home_price',
      range: 'home_price_out_of_range',
    }
  )
  if (homePrice.error && (homeShareValue === undefined || homeShareValue > 0)) {
    errors.push({ code: homePrice.error })
  }

  const publicPrice = parseRequiredBounded(
    input.publicElectricityPrice,
    0,
    MAX_UNIT_PRICE_YUAN,
    true,
    {
      empty: 'empty_public_price',
      invalid: 'invalid_public_price',
      range: 'public_price_out_of_range',
    }
  )
  if (publicPrice.error && (homeShareValue === undefined || homeShareValue < 100)) {
    errors.push({ code: publicPrice.error })
  }

  const mileage = parseRequiredBounded(
    input.annualMileageKm,
    0,
    MAX_ANNUAL_MILEAGE_KM,
    true,
    {
      empty: 'empty_annual_mileage',
      invalid: 'invalid_annual_mileage',
      range: 'annual_mileage_out_of_range',
    }
  )
  if (mileage.error) errors.push({ code: mileage.error })

  const priceDiffTrimmed = input.purchasePriceDiffYuan.trim()
  let priceDiffValue: number | undefined
  if (!priceDiffTrimmed) {
    priceDiffValue = 0
  } else {
    const num = Number(priceDiffTrimmed)
    if (!Number.isFinite(num)) {
      errors.push({ code: 'invalid_purchase_price_diff' })
    } else if (num < 0) {
      errors.push({ code: 'negative_purchase_price_diff' })
    } else if (num > MAX_PRICE_DIFF_YUAN) {
      errors.push({ code: 'purchase_price_diff_out_of_range' })
    } else {
      priceDiffValue = num
    }
  }

  const maintDiff = parseOptionalSigned(
    input.annualMaintenanceDiffYuan,
    0,
    -MAX_ANNUAL_DIFF_YUAN,
    MAX_ANNUAL_DIFF_YUAN,
    'invalid_maintenance_diff',
    'maintenance_diff_out_of_range'
  )
  if (maintDiff.error) errors.push({ code: maintDiff.error })

  const insDiff = parseOptionalSigned(
    input.annualInsuranceDiffYuan,
    0,
    -MAX_ANNUAL_DIFF_YUAN,
    MAX_ANNUAL_DIFF_YUAN,
    'invalid_insurance_diff',
    'insurance_diff_out_of_range'
  )
  if (insDiff.error) errors.push({ code: insDiff.error })

  const yearsTrimmed = input.holdingYears.trim()
  let holdingYearsValue: number | undefined
  if (!yearsTrimmed) {
    errors.push({ code: 'invalid_holding_years' })
  } else {
    const num = Number(yearsTrimmed)
    if (!Number.isFinite(num) || !Number.isInteger(num)) {
      errors.push({ code: 'invalid_holding_years' })
    } else if (num < MIN_HOLDING_YEARS || num > MAX_HOLDING_YEARS) {
      errors.push({ code: 'holding_years_out_of_range' })
    } else {
      holdingYearsValue = num
    }
  }

  if (
    errors.length > 0 ||
    gasCons.value === undefined ||
    gasPrice.value === undefined ||
    evCons.value === undefined ||
    homeShareValue === undefined ||
    mileage.value === undefined ||
    priceDiffValue === undefined ||
    maintDiff.value === undefined ||
    insDiff.value === undefined ||
    holdingYearsValue === undefined
  ) {
    return { ok: false, errors }
  }

  const resolvedHomePrice = homePrice.value ?? 0
  const resolvedPublicPrice = publicPrice.value ?? 0
  const homeRatio = homeShareValue / 100
  const effectiveEvPricePerKwh = round4(
    resolvedHomePrice * homeRatio + resolvedPublicPrice * (1 - homeRatio)
  )

  const gasCostPerKmYuan = round4((gasCons.value * gasPrice.value) / 100)
  const evCostPerKmYuan = round4((evCons.value * effectiveEvPricePerKwh) / 100)
  const energySavingsPerKmYuan = round4(gasCostPerKmYuan - evCostPerKmYuan)

  const gasAnnualEnergyYuan = round2((mileage.value / 100) * gasCons.value * gasPrice.value)
  const evAnnualEnergyYuan = round2(
    (mileage.value / 100) * evCons.value * effectiveEvPricePerKwh
  )
  const annualEnergySavingsYuan = round2(gasAnnualEnergyYuan - evAnnualEnergyYuan)

  // Attribute positive maintenance savings to gas side and extra insurance to EV side
  // so `gasAnnualOperatingYuan - evAnnualOperatingYuan === annualTotalSavingsYuan`.
  const gasAnnualOperatingYuan = round2(
    gasAnnualEnergyYuan + Math.max(0, maintDiff.value) + Math.max(0, -insDiff.value)
  )
  const evAnnualOperatingYuan = round2(
    evAnnualEnergyYuan + Math.max(0, -maintDiff.value) + Math.max(0, insDiff.value)
  )
  const annualTotalSavingsYuan = round2(gasAnnualOperatingYuan - evAnnualOperatingYuan)

  let paybackYears: number | null = null
  let paybackStatus: PaybackStatus = 'never'

  if (priceDiffValue === 0) {
    if (annualTotalSavingsYuan >= 0) {
      paybackYears = 0
      paybackStatus = 'immediate'
    } else {
      paybackYears = null
      paybackStatus = 'never'
    }
  } else if (annualTotalSavingsYuan > 0) {
    paybackYears = round2(priceDiffValue / annualTotalSavingsYuan)
    paybackStatus = paybackYears <= holdingYearsValue ? 'within_holding' : 'beyond_holding'
  } else {
    paybackYears = null
    paybackStatus = 'never'
  }

  const yearlySeries: YearlyComparisonPoint[] = []
  for (let year = 0; year <= holdingYearsValue; year++) {
    const gasCum = round2(year * gasAnnualOperatingYuan)
    const evCum = round2(priceDiffValue + year * evAnnualOperatingYuan)
    yearlySeries.push({
      year,
      gasCumulativeYuan: gasCum,
      evCumulativeYuan: evCum,
      cumulativeNetSavingsYuan: round2(gasCum - evCum),
    })
  }

  const lastPoint = yearlySeries[yearlySeries.length - 1]
  const gasHoldingTotalYuan = lastPoint.gasCumulativeYuan
  const evHoldingTotalYuan = lastPoint.evCumulativeYuan
  const holdingNetSavingsYuan = lastPoint.cumulativeNetSavingsYuan

  const holdingWinner: 'ev' | 'gas' | 'tie' =
    Math.abs(holdingNetSavingsYuan) < 0.01
      ? 'tie'
      : holdingNetSavingsYuan > 0
      ? 'ev'
      : 'gas'

  const rawSavingsPerKm =
    (gasCons.value * gasPrice.value - evCons.value * effectiveEvPricePerKwh) / 100
  let annualBreakevenMileageKm: number | null = null
  let holdingBreakevenMileageKm: number | null = null

  if (rawSavingsPerKm > 1e-9) {
    const annualFixedDiff = insDiff.value - maintDiff.value
    annualBreakevenMileageKm = Math.max(0, Math.ceil(annualFixedDiff / rawSavingsPerKm))
    const amortizedFixedDiff = priceDiffValue / holdingYearsValue + annualFixedDiff
    holdingBreakevenMileageKm = Math.max(0, Math.ceil(amortizedFixedDiff / rawSavingsPerKm))
  } else {
    // Energy cost per km is not lower for EV; check if non-energy savings alone make EV cheaper
    if (maintDiff.value - insDiff.value > 0) {
      annualBreakevenMileageKm = 0
    }
    if (maintDiff.value - insDiff.value > priceDiffValue / holdingYearsValue) {
      holdingBreakevenMileageKm = 0
    }
  }

  return {
    ok: true,
    data: {
      gasConsumptionLPer100Km: gasCons.value,
      gasPricePerLiter: gasPrice.value,
      evConsumptionKwhPer100Km: evCons.value,
      homeElectricityPrice: resolvedHomePrice,
      publicElectricityPrice: resolvedPublicPrice,
      homeChargeSharePercent: homeShareValue,
      effectiveEvPricePerKwh,
      annualMileageKm: mileage.value,
      purchasePriceDiffYuan: round2(priceDiffValue),
      annualMaintenanceDiffYuan: round2(maintDiff.value),
      annualInsuranceDiffYuan: round2(insDiff.value),
      holdingYears: holdingYearsValue,
      gasAnnualEnergyYuan,
      evAnnualEnergyYuan,
      annualEnergySavingsYuan,
      gasCostPerKmYuan,
      evCostPerKmYuan,
      energySavingsPerKmYuan,
      gasAnnualOperatingYuan,
      evAnnualOperatingYuan,
      annualTotalSavingsYuan,
      paybackYears,
      paybackStatus,
      gasHoldingTotalYuan,
      evHoldingTotalYuan,
      holdingNetSavingsYuan,
      holdingWinner,
      annualBreakevenMileageKm,
      holdingBreakevenMileageKm,
      yearlySeries,
    },
  }
}
