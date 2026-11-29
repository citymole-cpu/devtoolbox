export type CreditCardErrorCode =
  | 'invalid_amount'
  | 'amount_out_of_range'
  | 'invalid_periods'
  | 'periods_out_of_range'
  | 'invalid_fee_rate'
  | 'fee_rate_out_of_range'

export interface CreditCardInstallmentInput {
  /** Installment principal amount (e.g., in yuan / USD / JPY) */
  amount: number
  /** Number of installment periods (integer, 1..120) */
  periods: number
  /** Per-period fee rate in percentage, e.g. 0.75 for 0.75% per period */
  periodFeeRatePercent: number
}

export interface InstallmentPeriodRow {
  period: number
  payment: number
  principal: number
  fee: number
  remainingPrincipal: number
}

export interface InstallmentComparisonRow {
  periods: number
  monthlyPayment: number
  monthlyFee: number
  totalFee: number
  totalPayment: number
  estimatedAprPercent: number
  estimatedEarPercent: number
}

export interface CreditCardInstallmentSummary {
  amount: number
  periods: number
  periodFeeRatePercent: number
  monthlyPrincipal: number
  monthlyFee: number
  monthlyPayment: number
  totalFee: number
  totalPayment: number
  lumpSumPayment: number
  costDifference: number
  costIncreasePercent: number
  nominalAnnualFeeRatePercent: number
  monthlyIrrPercent: number
  estimatedAprPercent: number
  estimatedEarPercent: number
  schedule: InstallmentPeriodRow[]
  periodComparisons: InstallmentComparisonRow[]
}

export type CreditCardInstallmentResult =
  | { ok: true; data: CreditCardInstallmentSummary }
  | { ok: false; errors: CreditCardErrorCode[] }

export const INSTALLMENT_PERIOD_PRESETS = [3, 6, 9, 12, 18, 24] as const
export const INSTALLMENT_FEE_RATE_PRESETS = [0.6, 0.65, 0.7, 0.75] as const

export const MAX_INSTALLMENT_AMOUNT = 100_000_000 // 1 亿
export const MIN_INSTALLMENT_PERIODS = 1
export const MAX_INSTALLMENT_PERIODS = 120
export const MAX_PERIOD_FEE_RATE_PERCENT = 5

/**
 * Validate credit card installment inputs.
 */
export function validateCreditCardInstallmentInput(
  input: CreditCardInstallmentInput
): CreditCardErrorCode[] {
  const errors: CreditCardErrorCode[] = []

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    errors.push('invalid_amount')
  } else if (input.amount > MAX_INSTALLMENT_AMOUNT) {
    errors.push('amount_out_of_range')
  }

  if (
    !Number.isFinite(input.periods) ||
    !Number.isInteger(input.periods) ||
    input.periods <= 0
  ) {
    errors.push('invalid_periods')
  } else if (
    input.periods < MIN_INSTALLMENT_PERIODS ||
    input.periods > MAX_INSTALLMENT_PERIODS
  ) {
    errors.push('periods_out_of_range')
  }

  if (!Number.isFinite(input.periodFeeRatePercent) || input.periodFeeRatePercent < 0) {
    errors.push('invalid_fee_rate')
  } else if (input.periodFeeRatePercent > MAX_PERIOD_FEE_RATE_PERCENT) {
    errors.push('fee_rate_out_of_range')
  }

  return errors
}

/**
 * Solve per-period IRR `i` such that:
 *   principal = sum_{t=1..periods} monthlyPayment / (1 + i)^t
 * Returns monthly rate as a decimal (e.g., 0.0135 for 1.35%/month).
 */
export function solveMonthlyIrr(
  principal: number,
  monthlyPayment: number,
  periods: number
): number {
  if (
    !Number.isFinite(principal) ||
    !Number.isFinite(monthlyPayment) ||
    !Number.isFinite(periods) ||
    principal <= 0 ||
    periods <= 0 ||
    monthlyPayment * periods <= principal
  ) {
    return 0
  }

  if (periods === 1) {
    return monthlyPayment / principal - 1
  }

  const pvAtRate = (r: number): number => {
    if (r <= 0) return monthlyPayment * periods
    return (monthlyPayment * (1 - Math.pow(1 + r, -periods))) / r
  }

  let lo = 0
  let hi = 0.05
  while (pvAtRate(hi) > principal && hi < 100) {
    hi *= 2
  }

  for (let iter = 0; iter < 80; iter++) {
    const mid = (lo + hi) / 2
    if (pvAtRate(mid) > principal) {
      lo = mid
    } else {
      hi = mid
    }
  }

  return (lo + hi) / 2
}

function computeCoreMetrics(
  amount: number,
  periods: number,
  periodFeeRatePercent: number
) {
  const feeRate = periodFeeRatePercent / 100
  const monthlyPrincipal = amount / periods
  const monthlyFee = amount * feeRate
  const monthlyPayment = monthlyPrincipal + monthlyFee
  const totalFee = monthlyFee * periods
  const totalPayment = amount + totalFee

  const monthlyIrr = solveMonthlyIrr(amount, monthlyPayment, periods)
  const monthlyIrrPercent = monthlyIrr * 100
  // Standard bank-disclosed annualized IRR (IRR * 12) and compounded effective annual rate (EAR)
  const estimatedAprPercent = monthlyIrr * 12 * 100
  const estimatedEarPercent = (Math.pow(1 + monthlyIrr, 12) - 1) * 100

  return {
    monthlyPrincipal,
    monthlyFee,
    monthlyPayment,
    totalFee,
    totalPayment,
    monthlyIrrPercent,
    estimatedAprPercent,
    estimatedEarPercent,
  }
}

/**
 * Calculate credit card installment payments, fees, IRR annualized estimate,
 * lump-sum comparison, and full schedule.
 */
export function calculateCreditCardInstallment(
  input: CreditCardInstallmentInput
): CreditCardInstallmentResult {
  const errors = validateCreditCardInstallmentInput(input)
  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const { amount, periods, periodFeeRatePercent } = input
  const core = computeCoreMetrics(amount, periods, periodFeeRatePercent)

  const schedule: InstallmentPeriodRow[] = []
  for (let p = 1; p <= periods; p++) {
    const remaining = Math.max(0, amount - core.monthlyPrincipal * p)
    schedule.push({
      period: p,
      payment: core.monthlyPayment,
      principal: core.monthlyPrincipal,
      fee: core.monthlyFee,
      remainingPrincipal: p === periods ? 0 : remaining,
    })
  }

  const periodComparisons: InstallmentComparisonRow[] = INSTALLMENT_PERIOD_PRESETS.map(
    p => {
      const m = computeCoreMetrics(amount, p, periodFeeRatePercent)
      return {
        periods: p,
        monthlyPayment: m.monthlyPayment,
        monthlyFee: m.monthlyFee,
        totalFee: m.totalFee,
        totalPayment: m.totalPayment,
        estimatedAprPercent: m.estimatedAprPercent,
        estimatedEarPercent: m.estimatedEarPercent,
      }
    }
  )

  return {
    ok: true,
    data: {
      amount,
      periods,
      periodFeeRatePercent,
      monthlyPrincipal: core.monthlyPrincipal,
      monthlyFee: core.monthlyFee,
      monthlyPayment: core.monthlyPayment,
      totalFee: core.totalFee,
      totalPayment: core.totalPayment,
      lumpSumPayment: amount,
      costDifference: core.totalFee,
      costIncreasePercent: (core.totalFee / amount) * 100,
      nominalAnnualFeeRatePercent: periodFeeRatePercent * 12,
      monthlyIrrPercent: core.monthlyIrrPercent,
      estimatedAprPercent: core.estimatedAprPercent,
      estimatedEarPercent: core.estimatedEarPercent,
      schedule,
      periodComparisons,
    },
  }
}
