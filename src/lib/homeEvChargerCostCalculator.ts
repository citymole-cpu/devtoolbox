export type ChargerType = '7kw' | '11kw' | '21kw'
export type ParkingType = 'owned' | 'rented'

export const MAX_CHARGER_COST = 200_000
export const MAX_UPGRADE_COST = 100_000
export const MAX_PARKING_RENT = 50_000
export const MAX_COORDINATION_FEE = 100_000
export const MAX_SUBSIDY = 200_000
export const MAX_ANNUAL_MILEAGE_KM = 500_000
export const MAX_CONSUMPTION_PER_100KM = 100
export const MAX_UNIT_PRICE = 50

export const CHARGER_TYPE_ORDER: ChargerType[] = ['7kw', '11kw', '21kw']
export const VALLEY_SENSITIVITY_SHARES = [0, 20, 40, 60, 80, 100]

export interface ChargerTypeMeta {
  key: ChargerType
  powerKw: number
  voltageSpec: string
  defaultCostYuan: number
  approxHoursFor60Kwh: string
}

export const CHARGER_TYPE_META: Record<ChargerType, ChargerTypeMeta> = {
  '7kw': {
    key: '7kw',
    powerKw: 7,
    voltageSpec: '220V',
    defaultCostYuan: 2800,
    approxHoursFor60Kwh: '8.5–9.5h',
  },
  '11kw': {
    key: '11kw',
    powerKw: 11,
    voltageSpec: '380V',
    defaultCostYuan: 4500,
    approxHoursFor60Kwh: '5.5–6.5h',
  },
  '21kw': {
    key: '21kw',
    powerKw: 21,
    voltageSpec: '380V',
    defaultCostYuan: 6800,
    approxHoursFor60Kwh: '3.0–5.5h',
  },
}

export interface HomeEvChargerRawInput {
  chargerType: ChargerType
  chargerAndInstallCost: string
  needsCapacityUpgrade: boolean
  capacityUpgradeCost: string
  parkingType: ParkingType
  parkingMonthlyRent: string
  propertyCoordinationFee: string
  governmentSubsidy: string
  annualMileageKm: string
  evConsumptionKwhPer100Km: string
  valleyPrice: string
  flatPrice: string
  peakPrice: string
  valleySharePct: string
  flatSharePct: string
  peakSharePct: string
  publicFastPrice: string
  fuelConsumptionLPer100Km: string
  fuelPricePerLiter: string
}

export type HomeEvChargerErrorCode =
  | 'empty_charger_cost'
  | 'invalid_charger_cost'
  | 'charger_cost_out_of_range'
  | 'empty_upgrade_cost'
  | 'invalid_upgrade_cost'
  | 'upgrade_cost_out_of_range'
  | 'empty_parking_rent'
  | 'invalid_parking_rent'
  | 'parking_rent_out_of_range'
  | 'invalid_coordination_fee'
  | 'coordination_fee_out_of_range'
  | 'invalid_subsidy'
  | 'subsidy_out_of_range'
  | 'empty_annual_mileage'
  | 'invalid_annual_mileage'
  | 'annual_mileage_out_of_range'
  | 'empty_ev_consumption'
  | 'invalid_ev_consumption'
  | 'ev_consumption_out_of_range'
  | 'empty_valley_price'
  | 'invalid_valley_price'
  | 'valley_price_out_of_range'
  | 'empty_flat_price'
  | 'invalid_flat_price'
  | 'flat_price_out_of_range'
  | 'empty_peak_price'
  | 'invalid_peak_price'
  | 'peak_price_out_of_range'
  | 'empty_share'
  | 'invalid_share'
  | 'share_out_of_range'
  | 'share_sum_not_100'
  | 'empty_public_price'
  | 'invalid_public_price'
  | 'public_price_out_of_range'
  | 'empty_fuel_consumption'
  | 'invalid_fuel_consumption'
  | 'fuel_consumption_out_of_range'
  | 'empty_fuel_price'
  | 'invalid_fuel_price'
  | 'fuel_price_out_of_range'

export interface HomeEvChargerError {
  code: HomeEvChargerErrorCode
}

export type PaybackStatus = 'immediate' | 'within_5y' | 'beyond_5y' | 'never'

export interface YearlyCostPoint {
  year: number
  homeCumulativeYuan: number
  publicCumulativeYuan: number
  fuelCumulativeYuan: number
  netSavingsVsPublicYuan: number
  netSavingsVsFuelYuan: number
}

export interface ValleySensitivityRow {
  valleySharePct: number
  flatSharePct: number
  peakSharePct: number
  weightedHomePricePerKwh: number
  homeAnnualElectricityYuan: number
  homeAnnualTotalYuan: number
  annualSavingsVsPublicYuan: number
  paybackMonthsVsPublic: number | null
  fiveYearNetSavingsVsPublicYuan: number
}

export interface HomeEvChargerResult {
  chargerType: ChargerType
  chargerAndInstallCostYuan: number
  needsCapacityUpgrade: boolean
  effectiveUpgradeCostYuan: number
  parkingType: ParkingType
  parkingMonthlyRentYuan: number
  annualParkingRentYuan: number
  propertyCoordinationFeeYuan: number
  grossInitialInvestmentYuan: number
  governmentSubsidyYuan: number
  appliedSubsidyYuan: number
  netInitialInvestmentYuan: number

  annualMileageKm: number
  evConsumptionKwhPer100Km: number
  annualEvKwh: number

  valleyPrice: number
  flatPrice: number
  peakPrice: number
  valleySharePct: number
  flatSharePct: number
  peakSharePct: number
  weightedHomePricePerKwh: number

  publicFastPrice: number
  fuelConsumptionLPer100Km: number
  fuelPricePerLiter: number

  homeEnergyCostPerKmYuan: number
  publicEnergyCostPerKmYuan: number
  fuelEnergyCostPerKmYuan: number

  homeAnnualElectricityYuan: number
  homeAnnualTotalYuan: number
  publicAnnualCostYuan: number
  fuelAnnualCostYuan: number

  annualSavingsVsPublicYuan: number
  annualSavingsVsFuelYuan: number
  publicVsFuelAnnualSavingsYuan: number
  isPublicCheaperThanFuel: boolean

  paybackMonthsVsPublic: number | null
  paybackStatusVsPublic: PaybackStatus
  cumulativeBreakevenKmVsPublic: number | null
  fiveYearBreakevenAnnualKmVsPublic: number | null

  paybackMonthsVsFuel: number | null
  paybackStatusVsFuel: PaybackStatus
  cumulativeBreakevenKmVsFuel: number | null
  fiveYearBreakevenAnnualKmVsFuel: number | null

  cheapestAnnualMode: 'home' | 'public' | 'fuel'
  cheapestFiveYearMode: 'home' | 'public' | 'fuel'
  fiveYearHomeTotalYuan: number
  fiveYearPublicTotalYuan: number
  fiveYearFuelTotalYuan: number
  fiveYearNetSavingsVsPublicYuan: number
  fiveYearNetSavingsVsFuelYuan: number

  yearlySeries: YearlyCostPoint[]
  valleySensitivity: ValleySensitivityRow[]
}

export type HomeEvChargerOutcome =
  | { ok: true; data: HomeEvChargerResult }
  | { ok: false; errors: HomeEvChargerError[] }

export interface HomeEvScenarioPreset {
  id: string
  raw: HomeEvChargerRawInput
}

export const HOME_EV_SCENARIO_PRESETS: HomeEvScenarioPreset[] = [
  {
    id: 'commute_7kw',
    raw: {
      chargerType: '7kw',
      chargerAndInstallCost: '2800',
      needsCapacityUpgrade: false,
      capacityUpgradeCost: '1500',
      parkingType: 'owned',
      parkingMonthlyRent: '0',
      propertyCoordinationFee: '0',
      governmentSubsidy: '0',
      annualMileageKm: '15000',
      evConsumptionKwhPer100Km: '15.0',
      valleyPrice: '0.30',
      flatPrice: '0.55',
      peakPrice: '0.85',
      valleySharePct: '80',
      flatSharePct: '15',
      peakSharePct: '5',
      publicFastPrice: '1.50',
      fuelConsumptionLPer100Km: '8.0',
      fuelPricePerLiter: '7.80',
    },
  },
  {
    id: 'low_mileage_5k',
    raw: {
      chargerType: '11kw',
      chargerAndInstallCost: '4500',
      needsCapacityUpgrade: true,
      capacityUpgradeCost: '2000',
      parkingType: 'owned',
      parkingMonthlyRent: '0',
      propertyCoordinationFee: '300',
      governmentSubsidy: '0',
      annualMileageKm: '5000',
      evConsumptionKwhPer100Km: '15.0',
      valleyPrice: '0.32',
      flatPrice: '0.58',
      peakPrice: '0.88',
      valleySharePct: '70',
      flatSharePct: '20',
      peakSharePct: '10',
      publicFastPrice: '1.35',
      fuelConsumptionLPer100Km: '7.8',
      fuelPricePerLiter: '7.80',
    },
  },
  {
    id: 'high_mileage_30k',
    raw: {
      chargerType: '7kw',
      chargerAndInstallCost: '2600',
      needsCapacityUpgrade: false,
      capacityUpgradeCost: '1500',
      parkingType: 'owned',
      parkingMonthlyRent: '0',
      propertyCoordinationFee: '0',
      governmentSubsidy: '0',
      annualMileageKm: '30000',
      evConsumptionKwhPer100Km: '16.0',
      valleyPrice: '0.30',
      flatPrice: '0.55',
      peakPrice: '0.85',
      valleySharePct: '85',
      flatSharePct: '10',
      peakSharePct: '5',
      publicFastPrice: '1.55',
      fuelConsumptionLPer100Km: '8.5',
      fuelPricePerLiter: '8.00',
    },
  },
  {
    id: 'with_subsidy',
    raw: {
      chargerType: '7kw',
      chargerAndInstallCost: '3000',
      needsCapacityUpgrade: false,
      capacityUpgradeCost: '1500',
      parkingType: 'owned',
      parkingMonthlyRent: '0',
      propertyCoordinationFee: '0',
      governmentSubsidy: '1500',
      annualMileageKm: '15000',
      evConsumptionKwhPer100Km: '15.0',
      valleyPrice: '0.30',
      flatPrice: '0.55',
      peakPrice: '0.85',
      valleySharePct: '80',
      flatSharePct: '15',
      peakSharePct: '5',
      publicFastPrice: '1.50',
      fuelConsumptionLPer100Km: '8.0',
      fuelPricePerLiter: '7.80',
    },
  },
  {
    id: 'rented_spot',
    raw: {
      chargerType: '7kw',
      chargerAndInstallCost: '2800',
      needsCapacityUpgrade: false,
      capacityUpgradeCost: '1500',
      parkingType: 'rented',
      parkingMonthlyRent: '150',
      propertyCoordinationFee: '500',
      governmentSubsidy: '0',
      annualMileageKm: '20000',
      evConsumptionKwhPer100Km: '15.5',
      valleyPrice: '0.30',
      flatPrice: '0.55',
      peakPrice: '0.85',
      valleySharePct: '80',
      flatSharePct: '15',
      peakSharePct: '5',
      publicFastPrice: '1.60',
      fuelConsumptionLPer100Km: '8.2',
      fuelPricePerLiter: '7.90',
    },
  },
]

export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

export function round4(value: number): number {
  return Math.round((value + 1e-11) * 10_000) / 10_000
}

function parseRequiredBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: HomeEvChargerErrorCode
    invalid: HomeEvChargerErrorCode
    range: HomeEvChargerErrorCode
  }
): { value?: number; error?: HomeEvChargerErrorCode } {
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

function parseOptionalNonNegative(
  raw: string,
  max: number,
  codes: {
    invalid: HomeEvChargerErrorCode
    range: HomeEvChargerErrorCode
  }
): { value?: number; error?: HomeEvChargerErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: 0 }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: codes.invalid }
  }
  if (num < 0 || num > max) {
    return { error: codes.range }
  }
  return { value: num }
}

function computePaybackMetrics(
  netInvestment: number,
  annualSavings: number,
  annualMileageKm: number,
  annualParkingRent: number,
  energySavingsPerKm: number
): {
  paybackMonths: number | null
  paybackStatus: PaybackStatus
  cumulativeBreakevenKm: number | null
  fiveYearBreakevenAnnualKm: number | null
} {
  let paybackMonths: number | null = null
  let paybackStatus: PaybackStatus = 'never'

  if (netInvestment <= 0 && annualSavings >= 0) {
    paybackMonths = 0
    paybackStatus = 'immediate'
  } else if (annualSavings > 0) {
    const months = (netInvestment / annualSavings) * 12
    paybackMonths = round2(months)
    paybackStatus = months <= 60 ? 'within_5y' : 'beyond_5y'
  }

  let cumulativeBreakevenKm: number | null = null
  if (paybackMonths !== null) {
    if (paybackMonths === 0) {
      cumulativeBreakevenKm = 0
    } else if (annualMileageKm > 0) {
      const exactYears = netInvestment / annualSavings
      cumulativeBreakevenKm = round2(annualMileageKm * exactYears)
    }
  } else if (annualParkingRent === 0 && energySavingsPerKm > 0 && netInvestment > 0) {
    cumulativeBreakevenKm = round2(netInvestment / energySavingsPerKm)
  }

  let fiveYearBreakevenAnnualKm: number | null = null
  if (energySavingsPerKm > 0) {
    const requiredAnnualKm = (netInvestment / 5 + annualParkingRent) / energySavingsPerKm
    fiveYearBreakevenAnnualKm = round2(Math.max(0, requiredAnnualKm))
  }

  return {
    paybackMonths,
    paybackStatus,
    cumulativeBreakevenKm,
    fiveYearBreakevenAnnualKm,
  }
}

export function calculateHomeEvChargerCost(
  input: HomeEvChargerRawInput
): HomeEvChargerOutcome {
  const errors: HomeEvChargerError[] = []

  const chargerCostRes = parseRequiredBounded(
    input.chargerAndInstallCost,
    0,
    MAX_CHARGER_COST,
    true,
    {
      empty: 'empty_charger_cost',
      invalid: 'invalid_charger_cost',
      range: 'charger_cost_out_of_range',
    }
  )
  if (chargerCostRes.error) errors.push({ code: chargerCostRes.error })

  let upgradeCost = 0
  if (input.needsCapacityUpgrade) {
    const upgradeRes = parseRequiredBounded(
      input.capacityUpgradeCost,
      0,
      MAX_UPGRADE_COST,
      true,
      {
        empty: 'empty_upgrade_cost',
        invalid: 'invalid_upgrade_cost',
        range: 'upgrade_cost_out_of_range',
      }
    )
    if (upgradeRes.error) errors.push({ code: upgradeRes.error })
    else upgradeCost = upgradeRes.value ?? 0
  }

  let parkingMonthlyRent = 0
  if (input.parkingType === 'rented') {
    const rentRes = parseRequiredBounded(
      input.parkingMonthlyRent,
      0,
      MAX_PARKING_RENT,
      true,
      {
        empty: 'empty_parking_rent',
        invalid: 'invalid_parking_rent',
        range: 'parking_rent_out_of_range',
      }
    )
    if (rentRes.error) errors.push({ code: rentRes.error })
    else parkingMonthlyRent = rentRes.value ?? 0
  }

  const coordFeeRes = parseOptionalNonNegative(
    input.propertyCoordinationFee,
    MAX_COORDINATION_FEE,
    {
      invalid: 'invalid_coordination_fee',
      range: 'coordination_fee_out_of_range',
    }
  )
  if (coordFeeRes.error) errors.push({ code: coordFeeRes.error })

  const subsidyRes = parseOptionalNonNegative(input.governmentSubsidy, MAX_SUBSIDY, {
    invalid: 'invalid_subsidy',
    range: 'subsidy_out_of_range',
  })
  if (subsidyRes.error) errors.push({ code: subsidyRes.error })

  const mileageRes = parseRequiredBounded(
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
  if (mileageRes.error) errors.push({ code: mileageRes.error })

  const evConsRes = parseRequiredBounded(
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
  if (evConsRes.error) errors.push({ code: evConsRes.error })

  const valleyPriceRes = parseRequiredBounded(input.valleyPrice, 0, MAX_UNIT_PRICE, true, {
    empty: 'empty_valley_price',
    invalid: 'invalid_valley_price',
    range: 'valley_price_out_of_range',
  })
  if (valleyPriceRes.error) errors.push({ code: valleyPriceRes.error })

  const flatPriceRes = parseRequiredBounded(input.flatPrice, 0, MAX_UNIT_PRICE, true, {
    empty: 'empty_flat_price',
    invalid: 'invalid_flat_price',
    range: 'flat_price_out_of_range',
  })
  if (flatPriceRes.error) errors.push({ code: flatPriceRes.error })

  const peakPriceRes = parseRequiredBounded(input.peakPrice, 0, MAX_UNIT_PRICE, true, {
    empty: 'empty_peak_price',
    invalid: 'invalid_peak_price',
    range: 'peak_price_out_of_range',
  })
  if (peakPriceRes.error) errors.push({ code: peakPriceRes.error })

  const valleyShareRes = parseRequiredBounded(input.valleySharePct, 0, 100, true, {
    empty: 'empty_share',
    invalid: 'invalid_share',
    range: 'share_out_of_range',
  })
  const flatShareRes = parseRequiredBounded(input.flatSharePct, 0, 100, true, {
    empty: 'empty_share',
    invalid: 'invalid_share',
    range: 'share_out_of_range',
  })
  const peakShareRes = parseRequiredBounded(input.peakSharePct, 0, 100, true, {
    empty: 'empty_share',
    invalid: 'invalid_share',
    range: 'share_out_of_range',
  })

  const shareError = valleyShareRes.error ?? flatShareRes.error ?? peakShareRes.error
  if (shareError) {
    errors.push({ code: shareError })
  } else {
    const sum =
      (valleyShareRes.value ?? 0) +
      (flatShareRes.value ?? 0) +
      (peakShareRes.value ?? 0)
    if (Math.abs(sum - 100) > 0.05) {
      errors.push({ code: 'share_sum_not_100' })
    }
  }

  const publicPriceRes = parseRequiredBounded(
    input.publicFastPrice,
    0,
    MAX_UNIT_PRICE,
    true,
    {
      empty: 'empty_public_price',
      invalid: 'invalid_public_price',
      range: 'public_price_out_of_range',
    }
  )
  if (publicPriceRes.error) errors.push({ code: publicPriceRes.error })

  const fuelConsRes = parseRequiredBounded(
    input.fuelConsumptionLPer100Km,
    0,
    MAX_CONSUMPTION_PER_100KM,
    false,
    {
      empty: 'empty_fuel_consumption',
      invalid: 'invalid_fuel_consumption',
      range: 'fuel_consumption_out_of_range',
    }
  )
  if (fuelConsRes.error) errors.push({ code: fuelConsRes.error })

  const fuelPriceRes = parseRequiredBounded(
    input.fuelPricePerLiter,
    0,
    MAX_UNIT_PRICE,
    true,
    {
      empty: 'empty_fuel_price',
      invalid: 'invalid_fuel_price',
      range: 'fuel_price_out_of_range',
    }
  )
  if (fuelPriceRes.error) errors.push({ code: fuelPriceRes.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const chargerAndInstallCostYuan = chargerCostRes.value!
  const propertyCoordinationFeeYuan = coordFeeRes.value!
  const governmentSubsidyYuan = subsidyRes.value!
  const annualMileageKm = mileageRes.value!
  const evConsumptionKwhPer100Km = evConsRes.value!
  const valleyPrice = valleyPriceRes.value!
  const flatPrice = flatPriceRes.value!
  const peakPrice = peakPriceRes.value!
  const valleySharePct = valleyShareRes.value!
  const flatSharePct = flatShareRes.value!
  const peakSharePct = peakShareRes.value!
  const publicFastPrice = publicPriceRes.value!
  const fuelConsumptionLPer100Km = fuelConsRes.value!
  const fuelPricePerLiter = fuelPriceRes.value!

  const grossInitialInvestmentYuan = round2(
    chargerAndInstallCostYuan + upgradeCost + propertyCoordinationFeeYuan
  )
  const appliedSubsidyYuan = round2(
    Math.min(grossInitialInvestmentYuan, governmentSubsidyYuan)
  )
  const netInitialInvestmentYuan = round2(
    Math.max(0, grossInitialInvestmentYuan - governmentSubsidyYuan)
  )

  const annualParkingRentYuan = round2(parkingMonthlyRent * 12)
  const annualEvKwh = round2((annualMileageKm / 100) * evConsumptionKwhPer100Km)

  const weightedHomePriceRaw =
    (valleyPrice * valleySharePct +
      flatPrice * flatSharePct +
      peakPrice * peakSharePct) /
    100
  const weightedHomePricePerKwh = round4(weightedHomePriceRaw)

  const homeEnergyCostPerKmRaw =
    (evConsumptionKwhPer100Km / 100) * weightedHomePriceRaw
  const publicEnergyCostPerKmRaw =
    (evConsumptionKwhPer100Km / 100) * publicFastPrice
  const fuelEnergyCostPerKmRaw =
    (fuelConsumptionLPer100Km / 100) * fuelPricePerLiter

  const homeAnnualElectricityRaw =
    (annualMileageKm / 100) * evConsumptionKwhPer100Km * weightedHomePriceRaw
  const homeAnnualTotalRaw = homeAnnualElectricityRaw + annualParkingRentYuan
  const publicAnnualCostRaw =
    (annualMileageKm / 100) * evConsumptionKwhPer100Km * publicFastPrice
  const fuelAnnualCostRaw =
    (annualMileageKm / 100) * fuelConsumptionLPer100Km * fuelPricePerLiter

  const homeAnnualElectricityYuan = round2(homeAnnualElectricityRaw)
  const homeAnnualTotalYuan = round2(homeAnnualTotalRaw)
  const publicAnnualCostYuan = round2(publicAnnualCostRaw)
  const fuelAnnualCostYuan = round2(fuelAnnualCostRaw)

  const annualSavingsVsPublicRaw = publicAnnualCostRaw - homeAnnualTotalRaw
  const annualSavingsVsFuelRaw = fuelAnnualCostRaw - homeAnnualTotalRaw
  const publicVsFuelAnnualSavingsYuan = round2(
    fuelAnnualCostRaw - publicAnnualCostRaw
  )

  const paybackVsPublic = computePaybackMetrics(
    netInitialInvestmentYuan,
    annualSavingsVsPublicRaw,
    annualMileageKm,
    annualParkingRentYuan,
    publicEnergyCostPerKmRaw - homeEnergyCostPerKmRaw
  )

  const paybackVsFuel = computePaybackMetrics(
    netInitialInvestmentYuan,
    annualSavingsVsFuelRaw,
    annualMileageKm,
    annualParkingRentYuan,
    fuelEnergyCostPerKmRaw - homeEnergyCostPerKmRaw
  )

  const yearlySeries: YearlyCostPoint[] = []
  for (let year = 0; year <= 5; year += 1) {
    const homeCum = round2(netInitialInvestmentYuan + homeAnnualTotalRaw * year)
    const publicCum = round2(publicAnnualCostRaw * year)
    const fuelCum = round2(fuelAnnualCostRaw * year)
    yearlySeries.push({
      year,
      homeCumulativeYuan: homeCum,
      publicCumulativeYuan: publicCum,
      fuelCumulativeYuan: fuelCum,
      netSavingsVsPublicYuan: round2(publicCum - homeCum),
      netSavingsVsFuelYuan: round2(fuelCum - homeCum),
    })
  }

  const fiveYearPoint = yearlySeries[5]
  const fiveYearHomeTotalYuan = fiveYearPoint.homeCumulativeYuan
  const fiveYearPublicTotalYuan = fiveYearPoint.publicCumulativeYuan
  const fiveYearFuelTotalYuan = fiveYearPoint.fuelCumulativeYuan

  const annualCandidates: Array<{ mode: 'home' | 'public' | 'fuel'; cost: number }> = [
    { mode: 'home', cost: homeAnnualTotalYuan },
    { mode: 'public', cost: publicAnnualCostYuan },
    { mode: 'fuel', cost: fuelAnnualCostYuan },
  ]
  annualCandidates.sort((a, b) => a.cost - b.cost)

  const fiveYearCandidates: Array<{ mode: 'home' | 'public' | 'fuel'; cost: number }> = [
    { mode: 'home', cost: fiveYearHomeTotalYuan },
    { mode: 'public', cost: fiveYearPublicTotalYuan },
    { mode: 'fuel', cost: fiveYearFuelTotalYuan },
  ]
  fiveYearCandidates.sort((a, b) => a.cost - b.cost)

  const nonValleySum = flatSharePct + peakSharePct
  const flatRatio = nonValleySum > 0 ? flatSharePct / nonValleySum : 1

  const valleySensitivity: ValleySensitivityRow[] = VALLEY_SENSITIVITY_SHARES.map(
    vShare => {
      const remaining = 100 - vShare
      const fShare = round2(remaining * flatRatio)
      const actualPShare = nonValleySum > 0 ? round2(remaining - fShare) : 0
      const actualFShare = nonValleySum > 0 ? fShare : remaining
      const wPriceRaw =
        (valleyPrice * vShare + flatPrice * actualFShare + peakPrice * actualPShare) /
        100
      const homeElecRaw =
        (annualMileageKm / 100) * evConsumptionKwhPer100Km * wPriceRaw
      const homeTotalRaw = homeElecRaw + annualParkingRentYuan
      const annualSavingsRaw = publicAnnualCostRaw - homeTotalRaw
      const rowPayback =
        netInitialInvestmentYuan <= 0 && annualSavingsRaw >= 0
          ? 0
          : annualSavingsRaw > 0
            ? round2((netInitialInvestmentYuan / annualSavingsRaw) * 12)
            : null
      const fiveYrSavings = round2(
        publicAnnualCostRaw * 5 - (netInitialInvestmentYuan + homeTotalRaw * 5)
      )

      return {
        valleySharePct: vShare,
        flatSharePct: actualFShare,
        peakSharePct: actualPShare,
        weightedHomePricePerKwh: round4(wPriceRaw),
        homeAnnualElectricityYuan: round2(homeElecRaw),
        homeAnnualTotalYuan: round2(homeTotalRaw),
        annualSavingsVsPublicYuan: round2(annualSavingsRaw),
        paybackMonthsVsPublic: rowPayback,
        fiveYearNetSavingsVsPublicYuan: fiveYrSavings,
      }
    }
  )

  return {
    ok: true,
    data: {
      chargerType: input.chargerType,
      chargerAndInstallCostYuan,
      needsCapacityUpgrade: input.needsCapacityUpgrade,
      effectiveUpgradeCostYuan: round2(upgradeCost),
      parkingType: input.parkingType,
      parkingMonthlyRentYuan: round2(parkingMonthlyRent),
      annualParkingRentYuan,
      propertyCoordinationFeeYuan,
      grossInitialInvestmentYuan,
      governmentSubsidyYuan,
      appliedSubsidyYuan,
      netInitialInvestmentYuan,

      annualMileageKm,
      evConsumptionKwhPer100Km,
      annualEvKwh,

      valleyPrice,
      flatPrice,
      peakPrice,
      valleySharePct,
      flatSharePct,
      peakSharePct,
      weightedHomePricePerKwh,

      publicFastPrice,
      fuelConsumptionLPer100Km,
      fuelPricePerLiter,

      homeEnergyCostPerKmYuan: round4(homeEnergyCostPerKmRaw),
      publicEnergyCostPerKmYuan: round4(publicEnergyCostPerKmRaw),
      fuelEnergyCostPerKmYuan: round4(fuelEnergyCostPerKmRaw),

      homeAnnualElectricityYuan,
      homeAnnualTotalYuan,
      publicAnnualCostYuan,
      fuelAnnualCostYuan,

      annualSavingsVsPublicYuan: round2(annualSavingsVsPublicRaw),
      annualSavingsVsFuelYuan: round2(annualSavingsVsFuelRaw),
      publicVsFuelAnnualSavingsYuan,
      isPublicCheaperThanFuel: publicAnnualCostYuan < fuelAnnualCostYuan,

      paybackMonthsVsPublic: paybackVsPublic.paybackMonths,
      paybackStatusVsPublic: paybackVsPublic.paybackStatus,
      cumulativeBreakevenKmVsPublic: paybackVsPublic.cumulativeBreakevenKm,
      fiveYearBreakevenAnnualKmVsPublic: paybackVsPublic.fiveYearBreakevenAnnualKm,

      paybackMonthsVsFuel: paybackVsFuel.paybackMonths,
      paybackStatusVsFuel: paybackVsFuel.paybackStatus,
      cumulativeBreakevenKmVsFuel: paybackVsFuel.cumulativeBreakevenKm,
      fiveYearBreakevenAnnualKmVsFuel: paybackVsFuel.fiveYearBreakevenAnnualKm,

      cheapestAnnualMode: annualCandidates[0].mode,
      cheapestFiveYearMode: fiveYearCandidates[0].mode,
      fiveYearHomeTotalYuan,
      fiveYearPublicTotalYuan,
      fiveYearFuelTotalYuan,
      fiveYearNetSavingsVsPublicYuan: fiveYearPoint.netSavingsVsPublicYuan,
      fiveYearNetSavingsVsFuelYuan: fiveYearPoint.netSavingsVsFuelYuan,

      yearlySeries,
      valleySensitivity,
    },
  }
}
