export const MAX_TARGET_INCOME = 100_000_000
export const MAX_WORK_DAYS = 366
export const MAX_HOURS_PER_DAY = 24
export const MIN_BILLABLE_RATE = 5
export const MAX_BILLABLE_RATE = 100
export const MAX_MONTHLY_SOCIAL = 1_000_000
export const MAX_TAX_RATE = 80
export const MAX_ANNUAL_OVERHEAD = 50_000_000
export const MAX_PROJECT_HOURS = 10_000
export const MAX_PROPOSED_QUOTE = 100_000_000
export const MAX_OFF_SEASON_BUFFER = 100
export const MAX_EMPLOYED_MONTHS = 24
export const MAX_BENEFIT_RATE = 100

export const LOW_BILLABLE_RATE_THRESHOLD = 60

export type PricingBasis = 'hourly' | 'daily' | 'project'

export interface FreelanceRateInput {
  targetNetAnnualIncome: string
  workDaysPerYear: string
  hoursPerDay: string
  billableRatePercent: string
  monthlySocialSecurity: string
  taxAndFeeRatePercent: string
  annualOverheadCost: string
  pricingBasis: PricingBasis
  projectEstimatedHours: string
  proposedQuote: string
  offSeasonBufferPercent: string
  employedMonthlySalary: string
  employedMonthsPerYear: string
  employerBenefitRatePercent: string
  employeeSocialRatePercent: string
}

export type FreelanceRateErrorCode =
  | 'empty_target_income'
  | 'invalid_target_income'
  | 'target_income_out_of_range'
  | 'empty_work_days'
  | 'invalid_work_days'
  | 'work_days_out_of_range'
  | 'empty_hours_per_day'
  | 'invalid_hours_per_day'
  | 'hours_per_day_out_of_range'
  | 'empty_billable_rate'
  | 'invalid_billable_rate'
  | 'billable_rate_out_of_range'
  | 'invalid_monthly_social'
  | 'monthly_social_out_of_range'
  | 'invalid_tax_rate'
  | 'tax_rate_out_of_range'
  | 'invalid_annual_overhead'
  | 'annual_overhead_out_of_range'
  | 'empty_project_hours'
  | 'invalid_project_hours'
  | 'project_hours_out_of_range'
  | 'invalid_proposed_quote'
  | 'proposed_quote_out_of_range'
  | 'invalid_off_season_buffer'
  | 'off_season_buffer_out_of_range'
  | 'invalid_employed_salary'
  | 'employed_salary_out_of_range'
  | 'empty_employed_months'
  | 'invalid_employed_months'
  | 'employed_months_out_of_range'
  | 'invalid_employer_benefit_rate'
  | 'employer_benefit_rate_out_of_range'
  | 'invalid_employee_social_rate'
  | 'employee_social_rate_out_of_range'

export interface FreelanceRateError {
  code: FreelanceRateErrorCode
}

export interface SensitivityRow {
  billableRatePercent: number
  isCurrent: boolean
  annualBillableHours: number
  breakevenHourlyRate: number
  breakevenDailyRate: number
  breakevenProjectQuote: number
  optimalHourlyRate: number
  changeVsCurrentPercent: number
}

export interface ProjectQuoteRange {
  estimatedHours: number
  estimatedDays: number
  floorTotal: number
  bufferedTotal: number
  recommendedMin: number
  recommendedMax: number
  optimalTotal: number
  premiumTotal: number
}

export type QuoteHealthStatus = 'none' | 'below_breakeven' | 'below_buffer' | 'healthy'

export interface ProposedQuoteAnalysis {
  hasQuote: boolean
  basis: PricingBasis
  rawQuote: number
  equivalentHourlyRate: number
  equivalentDailyRate: number
  equivalentProjectTotal: number
  gapVsBreakevenHourly: number
  gapVsBreakevenPercent: number
  projectedAnnualGross: number
  projectedAnnualNet: number
  status: QuoteHealthStatus
}

export interface EmploymentComparison {
  employedMonthlySalary: number
  employedMonthsPerYear: number
  employedAnnualGross: number
  employerBenefitRatePercent: number
  employerBenefitsAnnual: number
  employedTotalPackage: number
  employeeSocialRatePercent: number
  employeeSocialAnnual: number
  employedEstimatedTax: number
  employedEstimatedNetCash: number
  employedTotalNetWithHousingOrBenefits: number
  freelanceReferenceLabel: 'proposed' | 'optimal'
  freelanceHourlyUsed: number
  freelanceAnnualGross: number
  freelanceAnnualNet: number
  freelanceNetVsEmployedNetCash: number
  freelanceNetVsEmployedTotalPackage: number
  freelanceBeatsEmployedNet: boolean
  freelanceBeatsEmployedPackage: boolean
  equivalentEmployedMonthlySalary: number
}

export interface OffSeasonBufferPlan {
  bufferPercent: number
  bufferedHourlyRate: number
  bufferedDailyRate: number
  bufferedProjectQuote: number
  monthlyLivingAndFixedBurn: number
  recommendedReserve3Months: number
  recommendedReserve6Months: number
  suggestedMonthlyReserveSetAside: number
  maxDryMonthsCoveredByBuffer: number
}

export type AdviceFlag =
  | 'low_billable_rate'
  | 'below_breakeven_quote'
  | 'below_buffer_quote'
  | 'include_tax_and_social'
  | 'beats_employed'
  | 'below_employed'

export interface FreelanceRateResult {
  targetNetAnnualIncome: number
  workDaysPerYear: number
  hoursPerDay: number
  billableRatePercent: number
  monthlySocialSecurity: number
  annualSocialSecurity: number
  taxAndFeeRatePercent: number
  annualOverheadCost: number

  totalAnnualWorkHours: number
  annualBillableHours: number
  billableDaysPerYear: number
  nonBillableHoursPerYear: number

  requiredAnnualGrossRevenue: number
  estimatedAnnualTaxAndFees: number

  breakevenHourlyRate: number
  breakevenDailyRate: number
  optimalHourlyRate: number
  optimalDailyRate: number

  projectRange: ProjectQuoteRange
  proposedAnalysis: ProposedQuoteAnalysis
  sensitivityTable: SensitivityRow[]
  employmentComparison: EmploymentComparison
  offSeasonPlan: OffSeasonBufferPlan
  adviceFlags: AdviceFlag[]
}

export type FreelanceRateOutcome =
  | { ok: true; data: FreelanceRateResult }
  | { ok: false; errors: FreelanceRateError[] }

/** Round a numeric value to 2 decimal places without float drift. */
export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

/** Round a numeric value to 1 decimal place. */
export function round1(value: number): number {
  return Math.round((value + 1e-9) * 10) / 10
}

function parseRequiredBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: FreelanceRateErrorCode
    invalid: FreelanceRateErrorCode
    range: FreelanceRateErrorCode
  },
  requireInteger = false
): { value?: number; error?: FreelanceRateErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: codes.empty }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || (requireInteger && !Number.isInteger(num))) {
    return { error: codes.invalid }
  }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) {
    return { error: codes.range }
  }
  return { value: num }
}

function parseOptionalBounded(
  raw: string,
  defaultValue: number,
  min: number,
  max: number,
  invalidCode: FreelanceRateErrorCode,
  rangeCode: FreelanceRateErrorCode,
  allowMinZero = true
): { value?: number; error?: FreelanceRateErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: defaultValue }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: invalidCode }
  }
  const tooLow = allowMinZero ? num < min : num <= min
  if (tooLow || num > max) {
    return { error: rangeCode }
  }
  return { value: num }
}

/**
 * Simplified annual comprehensive IIT estimator (China 7-bracket table, 60,000 standard deduction).
 */
function estimateAnnualComprehensiveTax(annualGross: number, annualEmployeeSocial: number): number {
  const taxable = Math.max(0, annualGross - 60_000 - annualEmployeeSocial)
  if (taxable <= 0) return 0
  const brackets: ReadonlyArray<{ max: number; rate: number; quick: number }> = [
    { max: 36_000, rate: 0.03, quick: 0 },
    { max: 144_000, rate: 0.1, quick: 2_520 },
    { max: 300_000, rate: 0.2, quick: 16_920 },
    { max: 420_000, rate: 0.25, quick: 31_920 },
    { max: 660_000, rate: 0.3, quick: 52_920 },
    { max: 960_000, rate: 0.35, quick: 85_920 },
    { max: Number.POSITIVE_INFINITY, rate: 0.45, quick: 181_920 },
  ]
  const bracket = brackets.find(b => taxable <= b.max) ?? brackets[brackets.length - 1]
  return round2(Math.max(0, taxable * bracket.rate - bracket.quick))
}

/**
 * Solve the equivalent pre-tax employed monthly salary whose net take-home + employer benefits
 * matches a target total value, using binary search over the progressive tax function.
 */
function solveEquivalentEmployedMonthlySalary(
  targetNetTotal: number,
  monthsPerYear: number,
  employerBenefitRate: number,
  employeeSocialRate: number
): number {
  if (targetNetTotal <= 0 || monthsPerYear <= 0) return 0
  let lo = 0
  let hi = Math.max(targetNetTotal * 3, 1_000_000)
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    const empSocial = mid * employeeSocialRate
    const tax = estimateAnnualComprehensiveTax(mid, empSocial)
    const netPlusEmployer = mid - empSocial - tax + mid * employerBenefitRate
    if (netPlusEmployer < targetNetTotal) {
      lo = mid
    } else {
      hi = mid
    }
  }
  const annualEquivalent = (lo + hi) / 2
  return round2(annualEquivalent / monthsPerYear)
}

/**
 * Validate inputs and calculate freelance breakeven rates, optimal quotes, sensitivity across
 * billable rates, employment package comparison, and off-season fluctuation buffer.
 */
export function calculateFreelanceRates(input: FreelanceRateInput): FreelanceRateOutcome {
  const errors: FreelanceRateError[] = []

  const targetIncomeRes = parseRequiredBounded(
    input.targetNetAnnualIncome,
    0,
    MAX_TARGET_INCOME,
    false,
    {
      empty: 'empty_target_income',
      invalid: 'invalid_target_income',
      range: 'target_income_out_of_range',
    }
  )
  if (targetIncomeRes.error) errors.push({ code: targetIncomeRes.error })

  const workDaysRes = parseRequiredBounded(
    input.workDaysPerYear,
    0,
    MAX_WORK_DAYS,
    false,
    {
      empty: 'empty_work_days',
      invalid: 'invalid_work_days',
      range: 'work_days_out_of_range',
    }
  )
  if (workDaysRes.error) errors.push({ code: workDaysRes.error })

  const hoursPerDayRes = parseRequiredBounded(
    input.hoursPerDay,
    0,
    MAX_HOURS_PER_DAY,
    false,
    {
      empty: 'empty_hours_per_day',
      invalid: 'invalid_hours_per_day',
      range: 'hours_per_day_out_of_range',
    }
  )
  if (hoursPerDayRes.error) errors.push({ code: hoursPerDayRes.error })

  const billableRes = parseRequiredBounded(
    input.billableRatePercent,
    MIN_BILLABLE_RATE,
    MAX_BILLABLE_RATE,
    true,
    {
      empty: 'empty_billable_rate',
      invalid: 'invalid_billable_rate',
      range: 'billable_rate_out_of_range',
    }
  )
  if (billableRes.error) errors.push({ code: billableRes.error })

  const monthlySocialRes = parseOptionalBounded(
    input.monthlySocialSecurity,
    0,
    0,
    MAX_MONTHLY_SOCIAL,
    'invalid_monthly_social',
    'monthly_social_out_of_range'
  )
  if (monthlySocialRes.error) errors.push({ code: monthlySocialRes.error })

  const taxRateRes = parseOptionalBounded(
    input.taxAndFeeRatePercent,
    0,
    0,
    MAX_TAX_RATE,
    'invalid_tax_rate',
    'tax_rate_out_of_range'
  )
  if (taxRateRes.error) errors.push({ code: taxRateRes.error })

  const overheadRes = parseOptionalBounded(
    input.annualOverheadCost,
    0,
    0,
    MAX_ANNUAL_OVERHEAD,
    'invalid_annual_overhead',
    'annual_overhead_out_of_range'
  )
  if (overheadRes.error) errors.push({ code: overheadRes.error })

  const projectHoursRes = parseRequiredBounded(
    input.projectEstimatedHours,
    0,
    MAX_PROJECT_HOURS,
    false,
    {
      empty: 'empty_project_hours',
      invalid: 'invalid_project_hours',
      range: 'project_hours_out_of_range',
    }
  )
  if (projectHoursRes.error) errors.push({ code: projectHoursRes.error })

  let hasProposedQuote = false
  let parsedProposedQuote = 0
  if (input.proposedQuote.trim() !== '') {
    hasProposedQuote = true
    const propRes = parseOptionalBounded(
      input.proposedQuote,
      0,
      0,
      MAX_PROPOSED_QUOTE,
      'invalid_proposed_quote',
      'proposed_quote_out_of_range',
      false
    )
    if (propRes.error) {
      errors.push({ code: propRes.error })
    } else if (propRes.value !== undefined) {
      parsedProposedQuote = propRes.value
    }
  }

  const bufferRes = parseOptionalBounded(
    input.offSeasonBufferPercent,
    15,
    0,
    MAX_OFF_SEASON_BUFFER,
    'invalid_off_season_buffer',
    'off_season_buffer_out_of_range'
  )
  if (bufferRes.error) errors.push({ code: bufferRes.error })

  const employedSalaryRes = parseOptionalBounded(
    input.employedMonthlySalary,
    0,
    0,
    MAX_TARGET_INCOME,
    'invalid_employed_salary',
    'employed_salary_out_of_range'
  )
  if (employedSalaryRes.error) errors.push({ code: employedSalaryRes.error })

  const employedMonthsRes = parseRequiredBounded(
    input.employedMonthsPerYear,
    1,
    MAX_EMPLOYED_MONTHS,
    true,
    {
      empty: 'empty_employed_months',
      invalid: 'invalid_employed_months',
      range: 'employed_months_out_of_range',
    }
  )
  if (employedMonthsRes.error) errors.push({ code: employedMonthsRes.error })

  const employerBenefitRes = parseOptionalBounded(
    input.employerBenefitRatePercent,
    30,
    0,
    MAX_BENEFIT_RATE,
    'invalid_employer_benefit_rate',
    'employer_benefit_rate_out_of_range'
  )
  if (employerBenefitRes.error) errors.push({ code: employerBenefitRes.error })

  const employeeSocialRes = parseOptionalBounded(
    input.employeeSocialRatePercent,
    18,
    0,
    MAX_TAX_RATE,
    'invalid_employee_social_rate',
    'employee_social_rate_out_of_range'
  )
  if (employeeSocialRes.error) errors.push({ code: employeeSocialRes.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const targetNetAnnualIncome = round2(targetIncomeRes.value!)
  const workDaysPerYear = round1(workDaysRes.value!)
  const hoursPerDay = round1(hoursPerDayRes.value!)
  const billableRatePercent = round1(billableRes.value!)
  const billableRatio = billableRatePercent / 100
  const monthlySocialSecurity = round2(monthlySocialRes.value!)
  const annualSocialSecurity = round2(monthlySocialSecurity * 12)
  const taxAndFeeRatePercent = round1(taxRateRes.value!)
  const taxRatio = taxAndFeeRatePercent / 100
  const annualOverheadCost = round2(overheadRes.value!)
  const projectEstimatedHours = round1(projectHoursRes.value!)
  const offSeasonBufferPercent = round1(bufferRes.value!)
  const bufferMultiplier = 1 + offSeasonBufferPercent / 100

  // Total hours vs billable hours
  const totalAnnualWorkHours = round1(workDaysPerYear * hoursPerDay)
  const annualBillableHours = round1(totalAnnualWorkHours * billableRatio)
  const billableDaysPerYear = round1(workDaysPerYear * billableRatio)
  const nonBillableHoursPerYear = round1(totalAnnualWorkHours - annualBillableHours)

  // Required pre-tax gross revenue to clear target net + social + overhead after tax/fees
  const totalNetAndFixedCosts = targetNetAnnualIncome + annualSocialSecurity + annualOverheadCost
  const requiredAnnualGrossRevenue = round2(totalNetAndFixedCosts / (1 - taxRatio))
  const estimatedAnnualTaxAndFees = round2(requiredAnnualGrossRevenue * taxRatio)

  // Core rates
  const breakevenHourlyRaw = requiredAnnualGrossRevenue / annualBillableHours
  const breakevenHourlyRate = round2(breakevenHourlyRaw)
  const breakevenDailyRate = round2(breakevenHourlyRaw * hoursPerDay)

  // Off-season buffer & optimal quote (+15% negotiation / scope-creep margin above buffered floor)
  const optimalMarginMultiplier = 1.15
  const bufferedHourlyRaw = breakevenHourlyRaw * bufferMultiplier
  const bufferedHourlyRate = round2(bufferedHourlyRaw)
  const bufferedDailyRate = round2(bufferedHourlyRaw * hoursPerDay)
  const bufferedProjectQuote = round2(bufferedHourlyRaw * projectEstimatedHours)

  const optimalHourlyRaw = bufferedHourlyRaw * optimalMarginMultiplier
  const optimalHourlyRate = round2(optimalHourlyRaw)
  const optimalDailyRate = round2(optimalHourlyRaw * hoursPerDay)

  const floorProject = round2(breakevenHourlyRaw * projectEstimatedHours)
  const optimalProject = round2(optimalHourlyRaw * projectEstimatedHours)
  const projectRange: ProjectQuoteRange = {
    estimatedHours: projectEstimatedHours,
    estimatedDays: round1(projectEstimatedHours / hoursPerDay),
    floorTotal: floorProject,
    bufferedTotal: bufferedProjectQuote,
    recommendedMin: bufferedProjectQuote,
    recommendedMax: round2(optimalProject * 1.15),
    optimalTotal: optimalProject,
    premiumTotal: round2(breakevenHourlyRaw * projectEstimatedHours * (bufferMultiplier + 0.35)),
  }

  // Proposed quote evaluation
  let equivalentHourly = 0
  if (hasProposedQuote) {
    if (input.pricingBasis === 'hourly') {
      equivalentHourly = parsedProposedQuote
    } else if (input.pricingBasis === 'daily') {
      equivalentHourly = parsedProposedQuote / hoursPerDay
    } else {
      equivalentHourly = parsedProposedQuote / projectEstimatedHours
    }
  }

  const eqHourlyRounded = round2(equivalentHourly)
  const eqDailyRounded = round2(equivalentHourly * hoursPerDay)
  const eqProjectRounded = round2(equivalentHourly * projectEstimatedHours)
  const projectedAnnualGross = hasProposedQuote ? round2(equivalentHourly * annualBillableHours) : 0
  const projectedAnnualNet = hasProposedQuote
    ? round2(projectedAnnualGross * (1 - taxRatio) - annualSocialSecurity - annualOverheadCost)
    : 0

  let quoteStatus: QuoteHealthStatus = 'none'
  if (hasProposedQuote) {
    if (equivalentHourly < breakevenHourlyRaw - 1e-6) {
      quoteStatus = 'below_breakeven'
    } else if (equivalentHourly < bufferedHourlyRaw - 1e-6) {
      quoteStatus = 'below_buffer'
    } else {
      quoteStatus = 'healthy'
    }
  }

  const gapVsBreakevenHourly = hasProposedQuote ? round2(equivalentHourly - breakevenHourlyRaw) : 0
  const gapVsBreakevenPercent =
    hasProposedQuote && breakevenHourlyRaw > 0
      ? round1(((equivalentHourly - breakevenHourlyRaw) / breakevenHourlyRaw) * 100)
      : 0

  const proposedAnalysis: ProposedQuoteAnalysis = {
    hasQuote: hasProposedQuote,
    basis: input.pricingBasis,
    rawQuote: round2(parsedProposedQuote),
    equivalentHourlyRate: eqHourlyRounded,
    equivalentDailyRate: eqDailyRounded,
    equivalentProjectTotal: eqProjectRounded,
    gapVsBreakevenHourly,
    gapVsBreakevenPercent,
    projectedAnnualGross,
    projectedAnnualNet,
    status: quoteStatus,
  }

  // Sensitivity across billable rates
  const baseRates = [40, 50, 60, 70, 80, 90]
  const rateSet = Array.from(new Set([...baseRates, billableRatePercent])).sort((a, b) => a - b)
  const sensitivityTable: SensitivityRow[] = rateSet.map(ratePct => {
    const billHours = round1(totalAnnualWorkHours * (ratePct / 100))
    const hr = requiredAnnualGrossRevenue / billHours
    const dr = hr * hoursPerDay
    const pq = hr * projectEstimatedHours
    const optHr = hr * bufferMultiplier * optimalMarginMultiplier
    const changePct = round1(((hr - breakevenHourlyRaw) / breakevenHourlyRaw) * 100)
    return {
      billableRatePercent: ratePct,
      isCurrent: Math.abs(ratePct - billableRatePercent) < 0.01,
      annualBillableHours: billHours,
      breakevenHourlyRate: round2(hr),
      breakevenDailyRate: round2(dr),
      breakevenProjectQuote: round2(pq),
      optimalHourlyRate: round2(optHr),
      changeVsCurrentPercent: changePct,
    }
  })

  // Employment comparison (with employer social insurance / benefits conversion)
  const employedMonthlySalary = round2(employedSalaryRes.value!)
  const employedMonthsPerYear = round1(employedMonthsRes.value!)
  const employerBenefitRatePercent = round1(employerBenefitRes.value!)
  const employeeSocialRatePercent = round1(employeeSocialRes.value!)

  const employedAnnualGross = round2(employedMonthlySalary * employedMonthsPerYear)
  const employerBenefitsAnnual = round2(employedAnnualGross * (employerBenefitRatePercent / 100))
  const employedTotalPackage = round2(employedAnnualGross + employerBenefitsAnnual)
  const employeeSocialAnnual = round2(employedAnnualGross * (employeeSocialRatePercent / 100))
  const employedEstimatedTax = estimateAnnualComprehensiveTax(employedAnnualGross, employeeSocialAnnual)
  const employedEstimatedNetCash = round2(
    Math.max(0, employedAnnualGross - employeeSocialAnnual - employedEstimatedTax)
  )
  const employedTotalNetWithHousingOrBenefits = round2(
    employedEstimatedNetCash + employerBenefitsAnnual
  )

  const useProposedForCompare = hasProposedQuote
  const compareHourly = useProposedForCompare ? equivalentHourly : optimalHourlyRaw
  const freelanceAnnualGross = round2(compareHourly * annualBillableHours)
  const freelanceAnnualNet = round2(
    freelanceAnnualGross * (1 - taxRatio) - annualSocialSecurity - annualOverheadCost
  )

  const freelanceNetVsEmployedNetCash = round2(freelanceAnnualNet - employedEstimatedNetCash)
  const freelanceNetVsEmployedTotalPackage = round2(
    freelanceAnnualNet - employedTotalNetWithHousingOrBenefits
  )
  const equivalentEmployedMonthlySalary = solveEquivalentEmployedMonthlySalary(
    freelanceAnnualNet,
    employedMonthsPerYear,
    employerBenefitRatePercent / 100,
    employeeSocialRatePercent / 100
  )

  const employmentComparison: EmploymentComparison = {
    employedMonthlySalary,
    employedMonthsPerYear,
    employedAnnualGross,
    employerBenefitRatePercent,
    employerBenefitsAnnual,
    employedTotalPackage,
    employeeSocialRatePercent,
    employeeSocialAnnual,
    employedEstimatedTax,
    employedEstimatedNetCash,
    employedTotalNetWithHousingOrBenefits,
    freelanceReferenceLabel: useProposedForCompare ? 'proposed' : 'optimal',
    freelanceHourlyUsed: round2(compareHourly),
    freelanceAnnualGross,
    freelanceAnnualNet,
    freelanceNetVsEmployedNetCash,
    freelanceNetVsEmployedTotalPackage,
    freelanceBeatsEmployedNet: freelanceAnnualNet >= employedEstimatedNetCash,
    freelanceBeatsEmployedPackage: freelanceAnnualNet >= employedTotalNetWithHousingOrBenefits,
    equivalentEmployedMonthlySalary,
  }

  // Off-season fluctuation buffer plan
  const monthlyFixedBurn = round2(
    targetNetAnnualIncome / 12 + monthlySocialSecurity + annualOverheadCost / 12
  )
  const monthlyBareFixed = round2(monthlySocialSecurity + annualOverheadCost / 12)
  const recommendedReserve3Months = round2(monthlyFixedBurn * 3)
  const recommendedReserve6Months = round2(monthlyFixedBurn * 6)
  const suggestedMonthlyReserveSetAside = round2(
    (requiredAnnualGrossRevenue * (offSeasonBufferPercent / 100)) / 12
  )
  const annualBufferCash = round2(
    (bufferedHourlyRaw - breakevenHourlyRaw) * annualBillableHours * (1 - taxRatio)
  )
  const maxDryMonthsCoveredByBuffer =
    monthlyFixedBurn > 0 ? round1(annualBufferCash / monthlyFixedBurn) : 0

  const offSeasonPlan: OffSeasonBufferPlan = {
    bufferPercent: offSeasonBufferPercent,
    bufferedHourlyRate,
    bufferedDailyRate,
    bufferedProjectQuote,
    monthlyLivingAndFixedBurn: monthlyFixedBurn > 0 ? monthlyFixedBurn : monthlyBareFixed,
    recommendedReserve3Months,
    recommendedReserve6Months,
    suggestedMonthlyReserveSetAside,
    maxDryMonthsCoveredByBuffer,
  }

  // Advice flags
  const adviceFlags: AdviceFlag[] = ['include_tax_and_social']
  if (billableRatePercent < LOW_BILLABLE_RATE_THRESHOLD) {
    adviceFlags.push('low_billable_rate')
  }
  if (quoteStatus === 'below_breakeven') {
    adviceFlags.push('below_breakeven_quote')
  } else if (quoteStatus === 'below_buffer') {
    adviceFlags.push('below_buffer_quote')
  }
  if (employedAnnualGross > 0) {
    adviceFlags.push(employmentComparison.freelanceBeatsEmployedPackage ? 'beats_employed' : 'below_employed')
  }

  return {
    ok: true,
    data: {
      targetNetAnnualIncome,
      workDaysPerYear,
      hoursPerDay,
      billableRatePercent,
      monthlySocialSecurity,
      annualSocialSecurity,
      taxAndFeeRatePercent,
      annualOverheadCost,
      totalAnnualWorkHours,
      annualBillableHours,
      billableDaysPerYear,
      nonBillableHoursPerYear,
      requiredAnnualGrossRevenue,
      estimatedAnnualTaxAndFees,
      breakevenHourlyRate,
      breakevenDailyRate,
      optimalHourlyRate,
      optimalDailyRate,
      projectRange,
      proposedAnalysis,
      sensitivityTable,
      employmentComparison,
      offSeasonPlan,
      adviceFlags,
    },
  }
}
