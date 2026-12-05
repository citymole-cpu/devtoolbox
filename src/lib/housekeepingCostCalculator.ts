export type HousekeepingOptionId = 'hourly' | 'monthly' | 'nanny' | 'matron'
export type RegularOptionId = 'hourly' | 'monthly' | 'nanny'
export type CityPresetId = 'tier1' | 'tier2' | 'tier3'

export const MAX_AREA_SQM = 2000
export const MAX_WEEKLY_CLEANINGS = 14
export const MAX_HOURS_PER_CLEANING = 24
export const MAX_HOURLY_RATE = 10_000
export const MAX_MONTHLY_FEE = 100_000
export const MAX_NANNY_SALARY = 200_000
export const MAX_BOARD_LODGING = 50_000
export const MAX_MATRON_SALARY = 300_000
export const MAX_MATRON_MONTHS = 12
export const MAX_SELF_CLEAN_HOURS = 100
export const MAX_PERSONAL_WAGE = 50_000
export const MAX_EXTRA_FEE = 100_000
export const MAX_NANNY_EXTRA_HOURS = 60

export interface CityHousekeepingPreset {
  id: CityPresetId
  hourlyWorkerRate: number
  monthlyCleaningFee: number
  liveInNannyMonthlySalary: number
  liveInNannyBoardLodgingMonthly: number
  maternityMatronMonthlySalary: number
  agencyFee: number
  holidayOvertimeFee: number
}

export const CITY_HOUSEKEEPING_PRESETS: Record<CityPresetId, CityHousekeepingPreset> = {
  tier1: {
    id: 'tier1',
    hourlyWorkerRate: 65,
    monthlyCleaningFee: 1280,
    liveInNannyMonthlySalary: 7800,
    liveInNannyBoardLodgingMonthly: 1800,
    maternityMatronMonthlySalary: 18800,
    agencyFee: 2000,
    holidayOvertimeFee: 1500,
  },
  tier2: {
    id: 'tier2',
    hourlyWorkerRate: 50,
    monthlyCleaningFee: 980,
    liveInNannyMonthlySalary: 6000,
    liveInNannyBoardLodgingMonthly: 1400,
    maternityMatronMonthlySalary: 13800,
    agencyFee: 1500,
    holidayOvertimeFee: 1000,
  },
  tier3: {
    id: 'tier3',
    hourlyWorkerRate: 40,
    monthlyCleaningFee: 760,
    liveInNannyMonthlySalary: 4800,
    liveInNannyBoardLodgingMonthly: 1000,
    maternityMatronMonthlySalary: 9800,
    agencyFee: 1000,
    holidayOvertimeFee: 800,
  },
}

export interface HousekeepingInput {
  cityPreset: CityPresetId
  houseAreaSqm: string
  weeklyCleanings: string
  hoursPerCleaning: string
  hourlyWorkerRate: string
  monthlyCleaningFee: string
  liveInNannyMonthlySalary: string
  liveInNannyBoardLodgingMonthly: string
  maternityMatronMonthlySalary: string
  maternityMatronMonths: string
  selfCleanWeeklyHours: string
  personalHourlyWage: string
  agencyFee: string
  holidayOvertimeFee: string
  nannyExtraWeeklyHours: string
  monthlyIncludesAgencyFee: boolean
  matronIncludesHolidayFee: boolean
}

export type HousekeepingErrorCode =
  | 'empty_house_area'
  | 'invalid_house_area'
  | 'house_area_out_of_range'
  | 'empty_weekly_cleanings'
  | 'invalid_weekly_cleanings'
  | 'weekly_cleanings_out_of_range'
  | 'empty_hours_per_cleaning'
  | 'invalid_hours_per_cleaning'
  | 'hours_per_cleaning_out_of_range'
  | 'empty_hourly_rate'
  | 'invalid_hourly_rate'
  | 'hourly_rate_out_of_range'
  | 'empty_monthly_fee'
  | 'invalid_monthly_fee'
  | 'monthly_fee_out_of_range'
  | 'empty_nanny_salary'
  | 'invalid_nanny_salary'
  | 'nanny_salary_out_of_range'
  | 'empty_board_lodging'
  | 'invalid_board_lodging'
  | 'board_lodging_out_of_range'
  | 'empty_matron_salary'
  | 'invalid_matron_salary'
  | 'matron_salary_out_of_range'
  | 'empty_matron_months'
  | 'invalid_matron_months'
  | 'matron_months_out_of_range'
  | 'empty_self_clean_hours'
  | 'invalid_self_clean_hours'
  | 'self_clean_hours_out_of_range'
  | 'empty_personal_wage'
  | 'invalid_personal_wage'
  | 'personal_wage_out_of_range'
  | 'empty_agency_fee'
  | 'invalid_agency_fee'
  | 'agency_fee_out_of_range'
  | 'empty_holiday_fee'
  | 'invalid_holiday_fee'
  | 'holiday_fee_out_of_range'
  | 'empty_nanny_extra_hours'
  | 'invalid_nanny_extra_hours'
  | 'nanny_extra_hours_out_of_range'

export interface HousekeepingError {
  code: HousekeepingErrorCode
}

export interface HousekeepingOptionBreakdown {
  id: HousekeepingOptionId
  serviceMonths: number
  baseServiceCost: number
  boardLodgingCost: number
  agencyCost: number
  holidayCost: number
  annualCashCost: number
  effectiveMonthlyCost: number
  savedWeeklyHours: number
  savedAnnualHours: number
  timeSavedValue: number
  netBenefit: number
  breakevenPersonalWage: number | null
  worthHiring: boolean
}

export interface AreaSensitivityRow {
  areaSqm: number
  isCurrent: boolean
  estimatedHoursPerVisit: number
  hourlyAnnualCost: number
  monthlyAnnualCost: number
  nannyAnnualCost: number
  cheapestRegular: RegularOptionId
  monthlyOvertakesHourly: boolean
}

export interface FrequencySensitivityRow {
  weeklyCleanings: number
  isCurrent: boolean
  hourlyAnnualCost: number
  monthlyAnnualCost: number
  nannyAnnualCost: number
  cheapestRegular: RegularOptionId
  monthlyOvertakesHourly: boolean
}

export interface CrossoverAnalysis {
  breakevenWeeklyCleanings: number | null
  breakevenAreaSqm: number | null
  monthlyOvertakesHourlyNow: boolean
  nannyCheaperThanHourlyNow: boolean
  areaSensitivity: AreaSensitivityRow[]
  frequencySensitivity: FrequencySensitivityRow[]
}

export interface PaybackAnalysis {
  diyWeeklyHours: number
  diyAnnualHours: number
  diyTimeValue: number
  bestRegularOption: RegularOptionId
  bestRegularCashCost: number
  bestRegularTimeSavedValue: number
  bestRegularNetBenefit: number
  bestRegularBreakevenWage: number | null
  lowestBreakevenWageRegular: RegularOptionId | null
  lowestBreakevenWage: number | null
  hiringPaysBack: boolean
  diyMoreCostEffective: boolean
  nannyNetBenefit: number
  nannyBreakevenWage: number | null
}

export interface HousekeepingResult {
  cityPreset: CityPresetId
  houseAreaSqm: number
  weeklyCleanings: number
  hoursPerCleaning: number
  personalHourlyWage: number
  maternityMatronMonths: number
  options: Record<HousekeepingOptionId, HousekeepingOptionBreakdown>
  optionList: HousekeepingOptionBreakdown[]
  cheapestAnnualOption: HousekeepingOptionId
  cheapestRegularOption: RegularOptionId
  highestTimeValueOption: HousekeepingOptionId
  bestNetBenefitOption: HousekeepingOptionId
  bestRegularNetBenefitOption: RegularOptionId
  hourlyVsMonthlyAnnualDiff: number
  crossover: CrossoverAnalysis
  payback: PaybackAnalysis
}

export type HousekeepingOutcome =
  | { ok: true; data: HousekeepingResult }
  | { ok: false; errors: HousekeepingError[] }

/** Build default input values for a given city tier preset. */
export function createDefaultHousekeepingInput(cityPreset: CityPresetId = 'tier2'): HousekeepingInput {
  const preset = CITY_HOUSEKEEPING_PRESETS[cityPreset]
  return {
    cityPreset,
    houseAreaSqm: '75',
    weeklyCleanings: '1',
    hoursPerCleaning: '2.5',
    hourlyWorkerRate: String(preset.hourlyWorkerRate),
    monthlyCleaningFee: String(preset.monthlyCleaningFee),
    liveInNannyMonthlySalary: String(preset.liveInNannyMonthlySalary),
    liveInNannyBoardLodgingMonthly: String(preset.liveInNannyBoardLodgingMonthly),
    maternityMatronMonthlySalary: String(preset.maternityMatronMonthlySalary),
    maternityMatronMonths: '1.5',
    selfCleanWeeklyHours: '4',
    personalHourlyWage: '80',
    agencyFee: String(preset.agencyFee),
    holidayOvertimeFee: String(preset.holidayOvertimeFee),
    nannyExtraWeeklyHours: '12',
    monthlyIncludesAgencyFee: false,
    matronIncludesHolidayFee: false,
  }
}

export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

export function round1(value: number): number {
  return Math.round((value + 1e-9) * 10) / 10
}

function parseBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: HousekeepingErrorCode
    invalid: HousekeepingErrorCode
    range: HousekeepingErrorCode
  }
): { value?: number; error?: HousekeepingErrorCode } {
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

/** Suggest reasonable cleaning hours per visit based on house area (used as helper in UI). */
export function suggestHoursForArea(areaSqm: number): number {
  if (!Number.isFinite(areaSqm) || areaSqm <= 0) return 2
  return Math.max(1.5, Math.min(8, round1(areaSqm / 30)))
}

function pickCheapestRegular(
  hourlyCost: number,
  monthlyCost: number,
  nannyCost: number
): RegularOptionId {
  if (hourlyCost <= monthlyCost && hourlyCost <= nannyCost) return 'hourly'
  if (monthlyCost <= nannyCost) return 'monthly'
  return 'nanny'
}

/** Validate inputs and compute full housekeeping cost comparison, time value, and crossover metrics. */
export function calculateHousekeepingCosts(input: HousekeepingInput): HousekeepingOutcome {
  const errors: HousekeepingError[] = []

  const area = parseBounded(input.houseAreaSqm, 0, MAX_AREA_SQM, false, {
    empty: 'empty_house_area',
    invalid: 'invalid_house_area',
    range: 'house_area_out_of_range',
  })
  if (area.error) errors.push({ code: area.error })

  const weekly = parseBounded(input.weeklyCleanings, 0, MAX_WEEKLY_CLEANINGS, false, {
    empty: 'empty_weekly_cleanings',
    invalid: 'invalid_weekly_cleanings',
    range: 'weekly_cleanings_out_of_range',
  })
  if (weekly.error) errors.push({ code: weekly.error })

  const hours = parseBounded(input.hoursPerCleaning, 0, MAX_HOURS_PER_CLEANING, false, {
    empty: 'empty_hours_per_cleaning',
    invalid: 'invalid_hours_per_cleaning',
    range: 'hours_per_cleaning_out_of_range',
  })
  if (hours.error) errors.push({ code: hours.error })

  const hourlyRate = parseBounded(input.hourlyWorkerRate, 0, MAX_HOURLY_RATE, false, {
    empty: 'empty_hourly_rate',
    invalid: 'invalid_hourly_rate',
    range: 'hourly_rate_out_of_range',
  })
  if (hourlyRate.error) errors.push({ code: hourlyRate.error })

  const monthlyFee = parseBounded(input.monthlyCleaningFee, 0, MAX_MONTHLY_FEE, false, {
    empty: 'empty_monthly_fee',
    invalid: 'invalid_monthly_fee',
    range: 'monthly_fee_out_of_range',
  })
  if (monthlyFee.error) errors.push({ code: monthlyFee.error })

  const nannySalary = parseBounded(input.liveInNannyMonthlySalary, 0, MAX_NANNY_SALARY, false, {
    empty: 'empty_nanny_salary',
    invalid: 'invalid_nanny_salary',
    range: 'nanny_salary_out_of_range',
  })
  if (nannySalary.error) errors.push({ code: nannySalary.error })

  const boardLodging = parseBounded(input.liveInNannyBoardLodgingMonthly, 0, MAX_BOARD_LODGING, true, {
    empty: 'empty_board_lodging',
    invalid: 'invalid_board_lodging',
    range: 'board_lodging_out_of_range',
  })
  if (boardLodging.error) errors.push({ code: boardLodging.error })

  const matronSalary = parseBounded(input.maternityMatronMonthlySalary, 0, MAX_MATRON_SALARY, false, {
    empty: 'empty_matron_salary',
    invalid: 'invalid_matron_salary',
    range: 'matron_salary_out_of_range',
  })
  if (matronSalary.error) errors.push({ code: matronSalary.error })

  const matronMonths = parseBounded(input.maternityMatronMonths, 0, MAX_MATRON_MONTHS, false, {
    empty: 'empty_matron_months',
    invalid: 'invalid_matron_months',
    range: 'matron_months_out_of_range',
  })
  if (matronMonths.error) errors.push({ code: matronMonths.error })

  const selfHours = parseBounded(input.selfCleanWeeklyHours, 0, MAX_SELF_CLEAN_HOURS, true, {
    empty: 'empty_self_clean_hours',
    invalid: 'invalid_self_clean_hours',
    range: 'self_clean_hours_out_of_range',
  })
  if (selfHours.error) errors.push({ code: selfHours.error })

  const personalWage = parseBounded(input.personalHourlyWage, 0, MAX_PERSONAL_WAGE, true, {
    empty: 'empty_personal_wage',
    invalid: 'invalid_personal_wage',
    range: 'personal_wage_out_of_range',
  })
  if (personalWage.error) errors.push({ code: personalWage.error })

  const agency = parseBounded(input.agencyFee, 0, MAX_EXTRA_FEE, true, {
    empty: 'empty_agency_fee',
    invalid: 'invalid_agency_fee',
    range: 'agency_fee_out_of_range',
  })
  if (agency.error) errors.push({ code: agency.error })

  const holiday = parseBounded(input.holidayOvertimeFee, 0, MAX_EXTRA_FEE, true, {
    empty: 'empty_holiday_fee',
    invalid: 'invalid_holiday_fee',
    range: 'holiday_fee_out_of_range',
  })
  if (holiday.error) errors.push({ code: holiday.error })

  const nannyExtra = parseBounded(input.nannyExtraWeeklyHours, 0, MAX_NANNY_EXTRA_HOURS, true, {
    empty: 'empty_nanny_extra_hours',
    invalid: 'invalid_nanny_extra_hours',
    range: 'nanny_extra_hours_out_of_range',
  })
  if (nannyExtra.error) errors.push({ code: nannyExtra.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const areaSqm = area.value!
  const wkClean = weekly.value!
  const hrsVisit = hours.value!
  const hRate = hourlyRate.value!
  const mFee = monthlyFee.value!
  const nSalary = nannySalary.value!
  const nBoard = boardLodging.value!
  const matSalary = matronSalary.value!
  const matMonths = matronMonths.value!
  const selfWkHrs = selfHours.value!
  const pWage = personalWage.value!
  const agFee = agency.value!
  const holFee = holiday.value!
  const nExtraHrs = nannyExtra.value!

  // 1. Hourly Worker
  const hourlyBase = round2(wkClean * 52 * hrsVisit * hRate)
  const hourlyCash = round2(hourlyBase + holFee)
  const hourlySavedWk = round1(Math.min(selfWkHrs, wkClean * hrsVisit))
  const hourlySavedYr = round1(hourlySavedWk * 52)
  const hourlyTimeVal = round2(hourlySavedYr * pWage)
  const hourlyNet = round2(hourlyTimeVal - hourlyCash)
  const hourlyBreakevenWage = hourlySavedYr > 0 ? round2(hourlyCash / hourlySavedYr) : null

  const hourly: HousekeepingOptionBreakdown = {
    id: 'hourly',
    serviceMonths: 12,
    baseServiceCost: hourlyBase,
    boardLodgingCost: 0,
    agencyCost: 0,
    holidayCost: round2(holFee),
    annualCashCost: hourlyCash,
    effectiveMonthlyCost: round2(hourlyCash / 12),
    savedWeeklyHours: hourlySavedWk,
    savedAnnualHours: hourlySavedYr,
    timeSavedValue: hourlyTimeVal,
    netBenefit: hourlyNet,
    breakevenPersonalWage: hourlyBreakevenWage,
    worthHiring: hourlyNet > 0,
  }

  // 2. Monthly Cleaning Package
  const monthlyBase = round2(mFee * 12)
  const monthlyAgency = input.monthlyIncludesAgencyFee ? round2(agFee) : 0
  const monthlyCash = round2(monthlyBase + monthlyAgency + holFee)
  const monthlySavedWk = round1(selfWkHrs)
  const monthlySavedYr = round1(monthlySavedWk * 52)
  const monthlyTimeVal = round2(monthlySavedYr * pWage)
  const monthlyNet = round2(monthlyTimeVal - monthlyCash)
  const monthlyBreakevenWage = monthlySavedYr > 0 ? round2(monthlyCash / monthlySavedYr) : null

  const monthly: HousekeepingOptionBreakdown = {
    id: 'monthly',
    serviceMonths: 12,
    baseServiceCost: monthlyBase,
    boardLodgingCost: 0,
    agencyCost: monthlyAgency,
    holidayCost: round2(holFee),
    annualCashCost: monthlyCash,
    effectiveMonthlyCost: round2(monthlyCash / 12),
    savedWeeklyHours: monthlySavedWk,
    savedAnnualHours: monthlySavedYr,
    timeSavedValue: monthlyTimeVal,
    netBenefit: monthlyNet,
    breakevenPersonalWage: monthlyBreakevenWage,
    worthHiring: monthlyNet > 0,
  }

  // 3. Live-in Nanny
  const nannyBase = round2(nSalary * 12)
  const nannyBoard = round2(nBoard * 12)
  const nannyCash = round2(nannyBase + nannyBoard + agFee + holFee)
  const nannySavedWk = round1(selfWkHrs + nExtraHrs)
  const nannySavedYr = round1(nannySavedWk * 52)
  const nannyTimeVal = round2(nannySavedYr * pWage)
  const nannyNet = round2(nannyTimeVal - nannyCash)
  const nannyBreakevenWage = nannySavedYr > 0 ? round2(nannyCash / nannySavedYr) : null

  const nanny: HousekeepingOptionBreakdown = {
    id: 'nanny',
    serviceMonths: 12,
    baseServiceCost: nannyBase,
    boardLodgingCost: nannyBoard,
    agencyCost: round2(agFee),
    holidayCost: round2(holFee),
    annualCashCost: nannyCash,
    effectiveMonthlyCost: round2(nannyCash / 12),
    savedWeeklyHours: nannySavedWk,
    savedAnnualHours: nannySavedYr,
    timeSavedValue: nannyTimeVal,
    netBenefit: nannyNet,
    breakevenPersonalWage: nannyBreakevenWage,
    worthHiring: nannyNet > 0,
  }

  // 4. Maternity Matron (staged postpartum care over matMonths)
  const matronBase = round2(matSalary * matMonths)
  const matronHol = input.matronIncludesHolidayFee ? round2(holFee) : 0
  const matronCash = round2(matronBase + agFee + matronHol)
  const matronSavedWk = round1(selfWkHrs + Math.max(nExtraHrs, 16))
  const matronServiceWeeks = (matMonths * 52) / 12
  const matronSavedYr = round1(matronSavedWk * matronServiceWeeks)
  const matronTimeVal = round2(matronSavedYr * pWage)
  const matronNet = round2(matronTimeVal - matronCash)
  const matronBreakevenWage = matronSavedYr > 0 ? round2(matronCash / matronSavedYr) : null

  const matron: HousekeepingOptionBreakdown = {
    id: 'matron',
    serviceMonths: round1(matMonths),
    baseServiceCost: matronBase,
    boardLodgingCost: 0,
    agencyCost: round2(agFee),
    holidayCost: matronHol,
    annualCashCost: matronCash,
    effectiveMonthlyCost: round2(matronCash / matMonths),
    savedWeeklyHours: matronSavedWk,
    savedAnnualHours: matronSavedYr,
    timeSavedValue: matronTimeVal,
    netBenefit: matronNet,
    breakevenPersonalWage: matronBreakevenWage,
    worthHiring: matronNet > 0,
  }

  const optionList = [hourly, monthly, nanny, matron]
  const regularList = [hourly, monthly, nanny]
  const options: Record<HousekeepingOptionId, HousekeepingOptionBreakdown> = {
    hourly,
    monthly,
    nanny,
    matron,
  }

  const cheapestAnnualOption = [...optionList].sort(
    (a, b) => a.annualCashCost - b.annualCashCost
  )[0].id
  const cheapestRegularOption = [...regularList].sort(
    (a, b) => a.annualCashCost - b.annualCashCost
  )[0].id as RegularOptionId
  const highestTimeValueOption = [...optionList].sort(
    (a, b) => b.timeSavedValue - a.timeSavedValue
  )[0].id
  const bestNetBenefitOption = [...optionList].sort(
    (a, b) => b.netBenefit - a.netBenefit
  )[0].id
  const bestRegularNetBenefitOption = [...regularList].sort(
    (a, b) => b.netBenefit - a.netBenefit
  )[0].id as RegularOptionId

  // Crossover Analysis:
  // Weekly cleanings threshold where hourly annual cost == monthly annual cost:
  // wk * 52 * hrsVisit * hRate + holFee = monthlyCash => wk = (monthlyCash - holFee) / (52 * hrsVisit * hRate)
  const weeklyCostSlope = 52 * hrsVisit * hRate
  const monthlyMinusHourlyFixed = monthlyCash - holFee
  const breakevenWeeklyCleanings =
    weeklyCostSlope > 0 && monthlyMinusHourlyFixed > 0
      ? round2(monthlyMinusHourlyFixed / weeklyCostSlope)
      : null

  // Area threshold (assuming cleaning hours scale proportionally with house area at current pace):
  // area_x * (hourlyBase / areaSqm) + holFee = monthlyCash => area_x = areaSqm * (monthlyCash - holFee) / hourlyBase
  const breakevenAreaSqm =
    hourlyBase > 0 && monthlyMinusHourlyFixed > 0
      ? round1((areaSqm * monthlyMinusHourlyFixed) / hourlyBase)
      : null

  const areaPoints = Array.from(new Set([50, 80, 100, 120, 150, 200, round1(areaSqm)])).sort(
    (a, b) => a - b
  )
  const areaSensitivity: AreaSensitivityRow[] = areaPoints.map(targetArea => {
    const scaledHours = Math.max(1, round1(hrsVisit * (targetArea / areaSqm)))
    const hCost = round2(wkClean * 52 * scaledHours * hRate + holFee)
    return {
      areaSqm: targetArea,
      isCurrent: Math.abs(targetArea - areaSqm) < 0.05,
      estimatedHoursPerVisit: scaledHours,
      hourlyAnnualCost: hCost,
      monthlyAnnualCost: monthlyCash,
      nannyAnnualCost: nannyCash,
      cheapestRegular: pickCheapestRegular(hCost, monthlyCash, nannyCash),
      monthlyOvertakesHourly: monthlyCash < hCost,
    }
  })

  const freqPoints = Array.from(new Set([0.5, 1, 2, 3, 4, 5, 7, round2(wkClean)])).sort(
    (a, b) => a - b
  )
  const frequencySensitivity: FrequencySensitivityRow[] = freqPoints.map(freq => {
    const hCost = round2(freq * 52 * hrsVisit * hRate + holFee)
    return {
      weeklyCleanings: freq,
      isCurrent: Math.abs(freq - wkClean) < 0.01,
      hourlyAnnualCost: hCost,
      monthlyAnnualCost: monthlyCash,
      nannyAnnualCost: nannyCash,
      cheapestRegular: pickCheapestRegular(hCost, monthlyCash, nannyCash),
      monthlyOvertakesHourly: monthlyCash < hCost,
    }
  })

  // Payback analysis vs DIY
  const diyAnnualHours = round1(selfWkHrs * 52)
  const diyTimeValue = round2(diyAnnualHours * pWage)
  const bestRegNet = options[bestRegularNetBenefitOption]
  const regularWithBreakeven = regularList
    .filter(o => o.breakevenPersonalWage !== null)
    .sort((a, b) => a.breakevenPersonalWage! - b.breakevenPersonalWage!)
  const lowestReg = regularWithBreakeven.length > 0 ? regularWithBreakeven[0] : null
  const hiringPaysBack = bestRegNet.netBenefit > 0

  return {
    ok: true,
    data: {
      cityPreset: input.cityPreset,
      houseAreaSqm: areaSqm,
      weeklyCleanings: wkClean,
      hoursPerCleaning: hrsVisit,
      personalHourlyWage: pWage,
      maternityMatronMonths: matMonths,
      options,
      optionList,
      cheapestAnnualOption,
      cheapestRegularOption,
      highestTimeValueOption,
      bestNetBenefitOption,
      bestRegularNetBenefitOption,
      hourlyVsMonthlyAnnualDiff: round2(hourlyCash - monthlyCash),
      crossover: {
        breakevenWeeklyCleanings,
        breakevenAreaSqm,
        monthlyOvertakesHourlyNow: monthlyCash < hourlyCash,
        nannyCheaperThanHourlyNow: nannyCash < hourlyCash,
        areaSensitivity,
        frequencySensitivity,
      },
      payback: {
        diyWeeklyHours: selfWkHrs,
        diyAnnualHours,
        diyTimeValue,
        bestRegularOption: bestRegularNetBenefitOption,
        bestRegularCashCost: bestRegNet.annualCashCost,
        bestRegularTimeSavedValue: bestRegNet.timeSavedValue,
        bestRegularNetBenefit: bestRegNet.netBenefit,
        bestRegularBreakevenWage: bestRegNet.breakevenPersonalWage,
        lowestBreakevenWageRegular: (lowestReg?.id as RegularOptionId) ?? null,
        lowestBreakevenWage: lowestReg?.breakevenPersonalWage ?? null,
        hiringPaysBack,
        diyMoreCostEffective: !hiringPaysBack,
        nannyNetBenefit: nanny.netBenefit,
        nannyBreakevenWage: nanny.breakevenPersonalWage,
      },
    },
  }
}
