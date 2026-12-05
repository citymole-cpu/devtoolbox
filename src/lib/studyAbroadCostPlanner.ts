export type CountryId = 'uk' | 'us' | 'au' | 'ca' | 'jp' | 'kr' | 'eu' | 'sg'
export type AccommodationType = 'dorm' | 'shared' | 'studio'
export type LifestyleTier = 'frugal' | 'standard' | 'comfortable'

export interface CountryPreset {
  id: CountryId
  currencyCode: string
  currencySymbol: string
  fxRateToCny: number
  defaultStudyYears: number
  annualTuitionForeign: number
  monthlyLivingByAccommodation: Record<AccommodationType, number>
  oneTimeCostCny: number
  partTimeHourlyWageForeign: number
  visaMaxWeeklyHours: number
}

export const LIFESTYLE_MULTIPLIER: Record<LifestyleTier, number> = {
  frugal: 0.85,
  standard: 1.0,
  comfortable: 1.25,
}

export const COUNTRY_PRESETS: CountryPreset[] = [
  {
    id: 'uk',
    currencyCode: 'GBP',
    currencySymbol: '£',
    fxRateToCny: 9.15,
    defaultStudyYears: 1,
    annualTuitionForeign: 28000,
    monthlyLivingByAccommodation: {
      dorm: 1350,
      shared: 1200,
      studio: 1650,
    },
    oneTimeCostCny: 16000,
    partTimeHourlyWageForeign: 12,
    visaMaxWeeklyHours: 20,
  },
  {
    id: 'us',
    currencyCode: 'USD',
    currencySymbol: '$',
    fxRateToCny: 7.25,
    defaultStudyYears: 2,
    annualTuitionForeign: 45000,
    monthlyLivingByAccommodation: {
      dorm: 1700,
      shared: 1550,
      studio: 2200,
    },
    oneTimeCostCny: 18000,
    partTimeHourlyWageForeign: 16,
    visaMaxWeeklyHours: 20,
  },
  {
    id: 'au',
    currencyCode: 'AUD',
    currencySymbol: 'A$',
    fxRateToCny: 4.75,
    defaultStudyYears: 2,
    annualTuitionForeign: 40000,
    monthlyLivingByAccommodation: {
      dorm: 2000,
      shared: 1750,
      studio: 2450,
    },
    oneTimeCostCny: 15000,
    partTimeHourlyWageForeign: 24,
    visaMaxWeeklyHours: 24,
  },
  {
    id: 'ca',
    currencyCode: 'CAD',
    currencySymbol: 'C$',
    fxRateToCny: 5.25,
    defaultStudyYears: 2,
    annualTuitionForeign: 32000,
    monthlyLivingByAccommodation: {
      dorm: 1550,
      shared: 1350,
      studio: 1950,
    },
    oneTimeCostCny: 16000,
    partTimeHourlyWageForeign: 17,
    visaMaxWeeklyHours: 24,
  },
  {
    id: 'jp',
    currencyCode: 'JPY',
    currencySymbol: '¥',
    fxRateToCny: 0.048,
    defaultStudyYears: 2,
    annualTuitionForeign: 900000,
    monthlyLivingByAccommodation: {
      dorm: 110000,
      shared: 125000,
      studio: 155000,
    },
    oneTimeCostCny: 8000,
    partTimeHourlyWageForeign: 1200,
    visaMaxWeeklyHours: 28,
  },
  {
    id: 'kr',
    currencyCode: 'KRW',
    currencySymbol: '₩',
    fxRateToCny: 0.0052,
    defaultStudyYears: 2,
    annualTuitionForeign: 8500000,
    monthlyLivingByAccommodation: {
      dorm: 950000,
      shared: 1100000,
      studio: 1400000,
    },
    oneTimeCostCny: 7000,
    partTimeHourlyWageForeign: 10500,
    visaMaxWeeklyHours: 20,
  },
  {
    id: 'eu',
    currencyCode: 'EUR',
    currencySymbol: '€',
    fxRateToCny: 7.85,
    defaultStudyYears: 2,
    annualTuitionForeign: 3500,
    monthlyLivingByAccommodation: {
      dorm: 950,
      shared: 1050,
      studio: 1400,
    },
    oneTimeCostCny: 14000,
    partTimeHourlyWageForeign: 13,
    visaMaxWeeklyHours: 20,
  },
  {
    id: 'sg',
    currencyCode: 'SGD',
    currencySymbol: 'S$',
    fxRateToCny: 5.38,
    defaultStudyYears: 1,
    annualTuitionForeign: 38000,
    monthlyLivingByAccommodation: {
      dorm: 1400,
      shared: 1500,
      studio: 2200,
    },
    oneTimeCostCny: 10000,
    partTimeHourlyWageForeign: 14,
    visaMaxWeeklyHours: 16,
  },
]

export const MIN_STUDY_YEARS = 0.5
export const MAX_STUDY_YEARS = 8
export const MAX_FOREIGN_AMOUNT = 100_000_000
export const MAX_CNY_AMOUNT = 50_000_000
export const MIN_FX_RATE = 0.0001
export const MAX_FX_RATE = 1000
export const MAX_INFLATION_PCT = 30
export const MAX_PREP_MONTHS = 120
export const MAX_WEEKLY_HOURS = 60
export const MAX_WEEKS_PER_YEAR = 52
export const EMERGENCY_RESERVE_RATE = 0.1

export interface StudyAbroadInput {
  countryId: CountryId
  accommodationType: AccommodationType
  lifestyleTier: LifestyleTier
  studyYears: string
  annualTuitionForeign: string
  monthlyLivingForeign: string
  oneTimeCostCny: string
  exchangeRate: string
  annualInflationRatePct: string
  existingFundsCny: string
  monthlySavingsCny: string
  monthsUntilDeparture: string
  isWorkingPartTime: boolean
  partTimeHourlyWageForeign: string
  partTimeHoursPerWeek: string
  partTimeWeeksPerYear: string
}

export type StudyAbroadErrorCode =
  | 'empty_study_years'
  | 'invalid_study_years'
  | 'study_years_out_of_range'
  | 'empty_tuition'
  | 'invalid_tuition'
  | 'tuition_out_of_range'
  | 'empty_living'
  | 'invalid_living'
  | 'living_out_of_range'
  | 'empty_one_time'
  | 'invalid_one_time'
  | 'one_time_out_of_range'
  | 'empty_exchange_rate'
  | 'invalid_exchange_rate'
  | 'exchange_rate_out_of_range'
  | 'empty_inflation'
  | 'invalid_inflation'
  | 'inflation_out_of_range'
  | 'empty_existing_funds'
  | 'invalid_existing_funds'
  | 'existing_funds_out_of_range'
  | 'empty_monthly_savings'
  | 'invalid_monthly_savings'
  | 'monthly_savings_out_of_range'
  | 'empty_prep_months'
  | 'invalid_prep_months'
  | 'prep_months_out_of_range'
  | 'empty_part_time_wage'
  | 'invalid_part_time_wage'
  | 'part_time_wage_out_of_range'
  | 'empty_part_time_hours'
  | 'invalid_part_time_hours'
  | 'part_time_hours_out_of_range'
  | 'empty_part_time_weeks'
  | 'invalid_part_time_weeks'
  | 'part_time_weeks_out_of_range'

export interface StudyAbroadError {
  code: StudyAbroadErrorCode
}

export interface YearlyCostRow {
  yearNumber: number
  yearFraction: number
  inflationFactor: number
  tuitionForeign: number
  tuitionCny: number
  livingForeign: number
  livingCny: number
  oneTimeCostCny: number
  grossTotalCny: number
  partTimeIncomeForeign: number
  partTimeIncomeCny: number
  netTotalCny: number
  cumulativeGrossCny: number
  cumulativeNetCny: number
}

export interface CountryComparisonItem {
  countryId: CountryId
  currencyCode: string
  currencySymbol: string
  fxRateToCny: number
  annualTuitionForeign: number
  annualTuitionCny: number
  monthlyLivingForeign: number
  monthlyLivingCny: number
  grossTotalCny: number
  partTimeIncomeCny: number
  netTotalCny: number
  diffFromCurrentNetCny: number
  isCurrent: boolean
  isCheapest: boolean
}

export interface FxSensitivityRow {
  deltaPct: number
  adjustedRate: number
  grossTotalCny: number
  netTotalCny: number
  grossDiffCny: number
  netDiffCny: number
  shortfallAtDepartureCny: number
}

export interface FundingTimelinePoint {
  month: number
  currentPlanFundsCny: number
  recommendedPlanFundsCny: number
  targetNetCny: number
  targetWithEmergencyCny: number
  progressPct: number
}

export type PrepTimeStatus =
  | 'covered'
  | 'on_track'
  | 'insufficient_time_warning'
  | 'insufficient_time_critical'

export interface StudyAbroadResult {
  country: CountryPreset
  studyYears: number
  exchangeRate: number
  annualInflationRatePct: number
  totalTuitionForeign: number
  totalTuitionCny: number
  totalLivingForeign: number
  totalLivingCny: number
  oneTimeCostCny: number
  grossTotalCostCny: number
  emergencyReserveCny: number
  grossTotalWithEmergencyCny: number
  isWorkingPartTime: boolean
  totalPartTimeIncomeForeign: number
  totalPartTimeIncomeCny: number
  netTotalCostCny: number
  netTotalWithEmergencyCny: number
  existingFundsCny: number
  monthlySavingsCny: number
  monthsUntilDeparture: number
  projectedFundsAtDepartureCny: number
  initialFundingGapCny: number
  shortfallAtDepartureCny: number
  surplusAtDepartureCny: number
  requiredMonthlySavingsCny: number
  requiredMonthlyWithEmergencyCny: number
  additionalMonthlyNeededCny: number
  monthsNeededAtCurrentSavings: number | null
  prepStatus: PrepTimeStatus
  isPrepTimeUnderOneYear: boolean
  exceedsVisaHoursLimit: boolean
  visaMaxWeeklyHours: number
  yearlyBreakdown: YearlyCostRow[]
  countryComparisons: CountryComparisonItem[]
  fxSensitivity: FxSensitivityRow[]
  timelinePoints: FundingTimelinePoint[]
  cheapestCountryId: CountryId
}

export function getCountryPreset(countryId: CountryId): CountryPreset {
  return COUNTRY_PRESETS.find(c => c.id === countryId) ?? COUNTRY_PRESETS[0]
}

export function getSuggestedMonthlyLiving(
  countryId: CountryId,
  accommodationType: AccommodationType,
  lifestyleTier: LifestyleTier
): number {
  const preset = getCountryPreset(countryId)
  const base = preset.monthlyLivingByAccommodation[accommodationType]
  const scaled = base * LIFESTYLE_MULTIPLIER[lifestyleTier]
  if (preset.currencyCode === 'JPY' || preset.currencyCode === 'KRW') {
    return Math.round(scaled / 1000) * 1000
  }
  return Math.round(scaled / 10) * 10
}

export function createDefaultStudyAbroadInput(
  countryId: CountryId = 'uk',
  accommodationType: AccommodationType = 'dorm',
  lifestyleTier: LifestyleTier = 'standard'
): StudyAbroadInput {
  const preset = getCountryPreset(countryId)
  return {
    countryId: preset.id,
    accommodationType,
    lifestyleTier,
    studyYears: String(preset.defaultStudyYears),
    annualTuitionForeign: String(preset.annualTuitionForeign),
    monthlyLivingForeign: String(
      getSuggestedMonthlyLiving(preset.id, accommodationType, lifestyleTier)
    ),
    oneTimeCostCny: String(preset.oneTimeCostCny),
    exchangeRate: String(preset.fxRateToCny),
    annualInflationRatePct: '4',
    existingFundsCny: '120000',
    monthlySavingsCny: '10000',
    monthsUntilDeparture: '12',
    isWorkingPartTime: false,
    partTimeHourlyWageForeign: String(preset.partTimeHourlyWageForeign),
    partTimeHoursPerWeek: '15',
    partTimeWeeksPerYear: '40',
  }
}

function parseNumericField(
  raw: string,
  emptyCode: StudyAbroadErrorCode,
  invalidCode: StudyAbroadErrorCode,
  rangeCode: StudyAbroadErrorCode,
  min: number,
  max: number,
  options?: { integer?: boolean; exclusiveMin?: boolean }
): { value: number } | { error: StudyAbroadError } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: { code: emptyCode } }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: { code: invalidCode } }
  }
  if (options?.integer && !Number.isInteger(num)) {
    return { error: { code: invalidCode } }
  }
  const tooLow = options?.exclusiveMin ? num <= min : num < min
  if (tooLow || num > max) {
    return { error: { code: rangeCode } }
  }
  return { value: num }
}

function computeStudyCostsForParams(params: {
  studyYears: number
  annualTuitionForeign: number
  monthlyLivingForeign: number
  oneTimeCostCny: number
  exchangeRate: number
  annualInflationRatePct: number
  isWorkingPartTime: boolean
  partTimeHourlyWageForeign: number
  partTimeHoursPerWeek: number
  partTimeWeeksPerYear: number
}): {
  yearlyBreakdown: YearlyCostRow[]
  totalTuitionForeign: number
  totalTuitionCny: number
  totalLivingForeign: number
  totalLivingCny: number
  grossTotalCostCny: number
  totalPartTimeIncomeForeign: number
  totalPartTimeIncomeCny: number
  netTotalCostCny: number
  totalForeignBeforePartTime: number
  totalForeignPartTime: number
} {
  const inflationRate = params.annualInflationRatePct / 100
  const yearCount = Math.ceil(params.studyYears)
  const yearlyBreakdown: YearlyCostRow[] = []

  let totalTuitionForeign = 0
  let totalTuitionCny = 0
  let totalLivingForeign = 0
  let totalLivingCny = 0
  let grossTotalCostCny = 0
  let totalPartTimeIncomeForeign = 0
  let totalPartTimeIncomeCny = 0
  let cumulativeGrossCny = 0
  let cumulativeNetCny = 0

  for (let i = 0; i < yearCount; i++) {
    const yearNumber = i + 1
    const remaining = params.studyYears - i
    const yearFraction = remaining >= 1 ? 1 : Number(remaining.toFixed(4))
    const inflationFactor = Math.pow(1 + inflationRate, i)

    const tuitionForeign = params.annualTuitionForeign * yearFraction * inflationFactor
    const tuitionCny = tuitionForeign * params.exchangeRate

    const livingForeign = params.monthlyLivingForeign * 12 * yearFraction * inflationFactor
    const livingCny = livingForeign * params.exchangeRate

    const oneTimeCostCny = i === 0 ? params.oneTimeCostCny : 0
    const grossCny = tuitionCny + livingCny + oneTimeCostCny

    const partTimeIncomeForeign = params.isWorkingPartTime
      ? params.partTimeHourlyWageForeign *
        params.partTimeHoursPerWeek *
        params.partTimeWeeksPerYear *
        yearFraction
      : 0
    const partTimeIncomeCny = partTimeIncomeForeign * params.exchangeRate
    const netCny = Math.max(0, grossCny - partTimeIncomeCny)

    cumulativeGrossCny += grossCny
    cumulativeNetCny += netCny

    totalTuitionForeign += tuitionForeign
    totalTuitionCny += tuitionCny
    totalLivingForeign += livingForeign
    totalLivingCny += livingCny
    grossTotalCostCny += grossCny
    totalPartTimeIncomeForeign += partTimeIncomeForeign
    totalPartTimeIncomeCny += partTimeIncomeCny

    yearlyBreakdown.push({
      yearNumber,
      yearFraction,
      inflationFactor,
      tuitionForeign,
      tuitionCny,
      livingForeign,
      livingCny,
      oneTimeCostCny,
      grossTotalCny: grossCny,
      partTimeIncomeForeign,
      partTimeIncomeCny,
      netTotalCny: netCny,
      cumulativeGrossCny,
      cumulativeNetCny,
    })
  }

  const netTotalCostCny = Math.max(0, grossTotalCostCny - totalPartTimeIncomeCny)

  return {
    yearlyBreakdown,
    totalTuitionForeign,
    totalTuitionCny,
    totalLivingForeign,
    totalLivingCny,
    grossTotalCostCny,
    totalPartTimeIncomeForeign,
    totalPartTimeIncomeCny,
    netTotalCostCny,
    totalForeignBeforePartTime: totalTuitionForeign + totalLivingForeign,
    totalForeignPartTime: totalPartTimeIncomeForeign,
  }
}

export function calculateStudyAbroadPlan(
  input: StudyAbroadInput
): { result: StudyAbroadResult } | { error: StudyAbroadError } {
  const studyYearsParsed = parseNumericField(
    input.studyYears,
    'empty_study_years',
    'invalid_study_years',
    'study_years_out_of_range',
    MIN_STUDY_YEARS,
    MAX_STUDY_YEARS
  )
  if ('error' in studyYearsParsed) return studyYearsParsed

  const tuitionParsed = parseNumericField(
    input.annualTuitionForeign,
    'empty_tuition',
    'invalid_tuition',
    'tuition_out_of_range',
    0,
    MAX_FOREIGN_AMOUNT
  )
  if ('error' in tuitionParsed) return tuitionParsed

  const livingParsed = parseNumericField(
    input.monthlyLivingForeign,
    'empty_living',
    'invalid_living',
    'living_out_of_range',
    0,
    MAX_FOREIGN_AMOUNT
  )
  if ('error' in livingParsed) return livingParsed

  const oneTimeParsed = parseNumericField(
    input.oneTimeCostCny,
    'empty_one_time',
    'invalid_one_time',
    'one_time_out_of_range',
    0,
    MAX_CNY_AMOUNT
  )
  if ('error' in oneTimeParsed) return oneTimeParsed

  const fxParsed = parseNumericField(
    input.exchangeRate,
    'empty_exchange_rate',
    'invalid_exchange_rate',
    'exchange_rate_out_of_range',
    MIN_FX_RATE,
    MAX_FX_RATE
  )
  if ('error' in fxParsed) return fxParsed

  const inflationParsed = parseNumericField(
    input.annualInflationRatePct,
    'empty_inflation',
    'invalid_inflation',
    'inflation_out_of_range',
    0,
    MAX_INFLATION_PCT
  )
  if ('error' in inflationParsed) return inflationParsed

  const existingParsed = parseNumericField(
    input.existingFundsCny,
    'empty_existing_funds',
    'invalid_existing_funds',
    'existing_funds_out_of_range',
    0,
    MAX_CNY_AMOUNT
  )
  if ('error' in existingParsed) return existingParsed

  const monthlySavingsParsed = parseNumericField(
    input.monthlySavingsCny,
    'empty_monthly_savings',
    'invalid_monthly_savings',
    'monthly_savings_out_of_range',
    0,
    MAX_CNY_AMOUNT
  )
  if ('error' in monthlySavingsParsed) return monthlySavingsParsed

  const prepMonthsParsed = parseNumericField(
    input.monthsUntilDeparture,
    'empty_prep_months',
    'invalid_prep_months',
    'prep_months_out_of_range',
    0,
    MAX_PREP_MONTHS,
    { integer: true }
  )
  if ('error' in prepMonthsParsed) return prepMonthsParsed

  let partTimeWage = 0
  let partTimeHours = 0
  let partTimeWeeks = 0
  if (input.isWorkingPartTime) {
    const wageParsed = parseNumericField(
      input.partTimeHourlyWageForeign,
      'empty_part_time_wage',
      'invalid_part_time_wage',
      'part_time_wage_out_of_range',
      0,
      MAX_FOREIGN_AMOUNT
    )
    if ('error' in wageParsed) return wageParsed
    partTimeWage = wageParsed.value

    const hoursParsed = parseNumericField(
      input.partTimeHoursPerWeek,
      'empty_part_time_hours',
      'invalid_part_time_hours',
      'part_time_hours_out_of_range',
      0,
      MAX_WEEKLY_HOURS
    )
    if ('error' in hoursParsed) return hoursParsed
    partTimeHours = hoursParsed.value

    const weeksParsed = parseNumericField(
      input.partTimeWeeksPerYear,
      'empty_part_time_weeks',
      'invalid_part_time_weeks',
      'part_time_weeks_out_of_range',
      0,
      MAX_WEEKS_PER_YEAR
    )
    if ('error' in weeksParsed) return weeksParsed
    partTimeWeeks = weeksParsed.value
  }

  const country = getCountryPreset(input.countryId)
  const studyYears = studyYearsParsed.value
  const exchangeRate = fxParsed.value
  const annualInflationRatePct = inflationParsed.value
  const oneTimeCostCny = oneTimeParsed.value
  const existingFundsCny = existingParsed.value
  const monthlySavingsCny = monthlySavingsParsed.value
  const monthsUntilDeparture = prepMonthsParsed.value

  const core = computeStudyCostsForParams({
    studyYears,
    annualTuitionForeign: tuitionParsed.value,
    monthlyLivingForeign: livingParsed.value,
    oneTimeCostCny,
    exchangeRate,
    annualInflationRatePct,
    isWorkingPartTime: input.isWorkingPartTime,
    partTimeHourlyWageForeign: partTimeWage,
    partTimeHoursPerWeek: partTimeHours,
    partTimeWeeksPerYear: partTimeWeeks,
  })

  const emergencyReserveCny = core.grossTotalCostCny * EMERGENCY_RESERVE_RATE
  const grossTotalWithEmergencyCny = core.grossTotalCostCny + emergencyReserveCny
  const netTotalWithEmergencyCny = core.netTotalCostCny + emergencyReserveCny

  const projectedFundsAtDepartureCny =
    existingFundsCny + monthlySavingsCny * monthsUntilDeparture
  const initialFundingGapCny = Math.max(0, core.netTotalCostCny - existingFundsCny)
  const shortfallAtDepartureCny = Math.max(
    0,
    core.netTotalCostCny - projectedFundsAtDepartureCny
  )
  const surplusAtDepartureCny = Math.max(
    0,
    projectedFundsAtDepartureCny - core.netTotalCostCny
  )

  const requiredMonthlySavingsCny =
    initialFundingGapCny === 0
      ? 0
      : monthsUntilDeparture > 0
      ? initialFundingGapCny / monthsUntilDeparture
      : initialFundingGapCny

  const initialGapWithEmergency = Math.max(0, netTotalWithEmergencyCny - existingFundsCny)
  const requiredMonthlyWithEmergencyCny =
    initialGapWithEmergency === 0
      ? 0
      : monthsUntilDeparture > 0
      ? initialGapWithEmergency / monthsUntilDeparture
      : initialGapWithEmergency

  const additionalMonthlyNeededCny =
    monthsUntilDeparture > 0
      ? Math.max(0, requiredMonthlySavingsCny - monthlySavingsCny)
      : shortfallAtDepartureCny

  const monthsNeededAtCurrentSavings =
    initialFundingGapCny === 0
      ? 0
      : monthlySavingsCny > 0
      ? Math.ceil(initialFundingGapCny / monthlySavingsCny)
      : null

  let prepStatus: PrepTimeStatus
  if (initialFundingGapCny === 0) {
    prepStatus = 'covered'
  } else if (shortfallAtDepartureCny <= 0.01) {
    prepStatus = 'on_track'
  } else if (monthsUntilDeparture < 6) {
    prepStatus = 'insufficient_time_critical'
  } else {
    prepStatus = 'insufficient_time_warning'
  }

  const isPrepTimeUnderOneYear = monthsUntilDeparture < 12 && initialFundingGapCny > 0
  const exceedsVisaHoursLimit =
    input.isWorkingPartTime && partTimeHours > country.visaMaxWeeklyHours

  // 汇率波动敏感度 (-10%, -5%, 0%, +5%, +10%)
  const fxDeltas = [-0.1, -0.05, 0, 0.05, 0.1]
  const fxSensitivity: FxSensitivityRow[] = fxDeltas.map(deltaPct => {
    const adjustedRate = exchangeRate * (1 + deltaPct)
    const grossTotalCny = core.totalForeignBeforePartTime * adjustedRate + oneTimeCostCny
    const partTimeCny = core.totalForeignPartTime * adjustedRate
    const netTotalCny = Math.max(0, grossTotalCny - partTimeCny)
    return {
      deltaPct,
      adjustedRate,
      grossTotalCny,
      netTotalCny,
      grossDiffCny: grossTotalCny - core.grossTotalCostCny,
      netDiffCny: netTotalCny - core.netTotalCostCny,
      shortfallAtDepartureCny: Math.max(0, netTotalCny - projectedFundsAtDepartureCny),
    }
  })

  // 国家对比表（保持当前学制年数、住宿方式、生活方式、通胀率与是否打工设置）
  const rawComparisons = COUNTRY_PRESETS.map(preset => {
    const isCurrent = preset.id === country.id
    const presetTuition = isCurrent ? tuitionParsed.value : preset.annualTuitionForeign
    const presetLiving = isCurrent
      ? livingParsed.value
      : getSuggestedMonthlyLiving(preset.id, input.accommodationType, input.lifestyleTier)
    const presetOneTime = isCurrent ? oneTimeCostCny : preset.oneTimeCostCny
    const presetFx = isCurrent ? exchangeRate : preset.fxRateToCny
    const presetWage = isCurrent ? partTimeWage : preset.partTimeHourlyWageForeign

    const compCore = computeStudyCostsForParams({
      studyYears,
      annualTuitionForeign: presetTuition,
      monthlyLivingForeign: presetLiving,
      oneTimeCostCny: presetOneTime,
      exchangeRate: presetFx,
      annualInflationRatePct,
      isWorkingPartTime: input.isWorkingPartTime,
      partTimeHourlyWageForeign: presetWage,
      partTimeHoursPerWeek: partTimeHours,
      partTimeWeeksPerYear: partTimeWeeks,
    })

    return {
      countryId: preset.id,
      currencyCode: preset.currencyCode,
      currencySymbol: preset.currencySymbol,
      fxRateToCny: presetFx,
      annualTuitionForeign: presetTuition,
      annualTuitionCny: presetTuition * presetFx,
      monthlyLivingForeign: presetLiving,
      monthlyLivingCny: presetLiving * presetFx,
      grossTotalCny: compCore.grossTotalCostCny,
      partTimeIncomeCny: compCore.totalPartTimeIncomeCny,
      netTotalCny: compCore.netTotalCostCny,
      diffFromCurrentNetCny: compCore.netTotalCostCny - core.netTotalCostCny,
      isCurrent,
    }
  })

  let cheapestCountryId: CountryId = rawComparisons[0].countryId
  let minNet = rawComparisons[0].netTotalCny
  for (const item of rawComparisons) {
    if (item.netTotalCny < minNet) {
      minNet = item.netTotalCny
      cheapestCountryId = item.countryId
    }
  }

  const countryComparisons: CountryComparisonItem[] = rawComparisons.map(item => ({
    ...item,
    isCheapest: item.countryId === cheapestCountryId,
  }))

  // 资金准备时间线（按月推进）
  const timelinePoints: FundingTimelinePoint[] = []
  const timelineMonths = monthsUntilDeparture
  for (let m = 0; m <= timelineMonths; m++) {
    const currentPlanFundsCny = existingFundsCny + monthlySavingsCny * m
    const recommendedPlanFundsCny =
      monthsUntilDeparture > 0
        ? existingFundsCny + requiredMonthlySavingsCny * m
        : existingFundsCny
    const progressPct =
      core.netTotalCostCny > 0
        ? Math.min(100, (currentPlanFundsCny / core.netTotalCostCny) * 100)
        : 100
    timelinePoints.push({
      month: m,
      currentPlanFundsCny,
      recommendedPlanFundsCny,
      targetNetCny: core.netTotalCostCny,
      targetWithEmergencyCny: netTotalWithEmergencyCny,
      progressPct,
    })
  }

  return {
    result: {
      country,
      studyYears,
      exchangeRate,
      annualInflationRatePct,
      totalTuitionForeign: core.totalTuitionForeign,
      totalTuitionCny: core.totalTuitionCny,
      totalLivingForeign: core.totalLivingForeign,
      totalLivingCny: core.totalLivingCny,
      oneTimeCostCny,
      grossTotalCostCny: core.grossTotalCostCny,
      emergencyReserveCny,
      grossTotalWithEmergencyCny,
      isWorkingPartTime: input.isWorkingPartTime,
      totalPartTimeIncomeForeign: core.totalPartTimeIncomeForeign,
      totalPartTimeIncomeCny: core.totalPartTimeIncomeCny,
      netTotalCostCny: core.netTotalCostCny,
      netTotalWithEmergencyCny,
      existingFundsCny,
      monthlySavingsCny,
      monthsUntilDeparture,
      projectedFundsAtDepartureCny,
      initialFundingGapCny,
      shortfallAtDepartureCny,
      surplusAtDepartureCny,
      requiredMonthlySavingsCny,
      requiredMonthlyWithEmergencyCny,
      additionalMonthlyNeededCny,
      monthsNeededAtCurrentSavings,
      prepStatus,
      isPrepTimeUnderOneYear,
      exceedsVisaHoursLimit,
      visaMaxWeeklyHours: country.visaMaxWeeklyHours,
      yearlyBreakdown: core.yearlyBreakdown,
      countryComparisons,
      fxSensitivity,
      timelinePoints,
      cheapestCountryId,
    },
  }
}
