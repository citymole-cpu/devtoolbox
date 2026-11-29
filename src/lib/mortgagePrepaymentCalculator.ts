export type RepaymentMethod = 'equal-payment' | 'equal-principal'
export type PrepaymentStrategy = 'shorten-term' | 'reduce-payment'

export type MortgagePrepaymentErrorCode =
  | 'invalid_amount'
  | 'amount_out_of_range'
  | 'invalid_rate'
  | 'rate_out_of_range'
  | 'invalid_total_months'
  | 'total_months_out_of_range'
  | 'invalid_paid_months'
  | 'paid_months_exceeds_total'
  | 'invalid_prepay_amount'
  | 'prepay_exceeds_remaining'

export interface MortgagePrepaymentInput {
  /** Total loan principal in yuan (元) */
  principalYuan: number
  /** Annual interest rate in percentage, e.g. 3.5 for 3.5% */
  annualRatePercent: number
  /** Total loan term in months (integer, 1..600) */
  totalMonths: number
  /** Number of months already paid (integer, 0..totalMonths - 1) */
  paidMonths: number
  /** Prepayment principal amount in yuan (元) */
  prepayAmountYuan: number
  /** Original repayment method */
  method: RepaymentMethod
  /** Post-prepayment adjustment strategy */
  strategy: PrepaymentStrategy
  /** Prepayment year-month in 'YYYY-MM' format for maturity date calculation */
  prepayYearMonth?: string
}

export interface ScheduleRow {
  month: number
  payment: number
  principal: number
  interest: number
  remainingPrincipal: number
}

export interface StrategyOutcome {
  strategy: PrepaymentStrategy
  paidOffEarly: boolean
  newRemainingMonths: number
  newTotalMonths: number
  monthsShortened: number
  newNextMonthPayment: number
  newLastMonthPayment: number
  newMonthlyDecrease: number
  monthlyPaymentReduced: number
  newRemainingInterest: number
  newTotalInterest: number
  interestSaved: number
  newTotalPaymentWithPrepay: number
  newMaturityYearMonth: string
  remainingSchedule: ScheduleRow[]
}

export interface MortgagePrepaymentSummary {
  method: RepaymentMethod
  strategy: PrepaymentStrategy
  principalYuan: number
  annualRatePercent: number
  totalMonths: number
  paidMonths: number
  originalRemainingMonths: number
  monthlyRate: number
  prepayYearMonth: string
  originalMaturityYearMonth: string
  /** Original monthly payment before prepayment (fixed for equal-payment; month k+1 for equal-principal) */
  originalNextMonthPayment: number
  originalFirstMonthPayment: number
  originalLastMonthPayment: number
  originalMonthlyDecrease: number
  paidPrincipalSoFar: number
  paidInterestSoFar: number
  remainingPrincipalBeforePrepay: number
  prepayAmountYuan: number
  remainingPrincipalAfterPrepay: number
  originalRemainingInterest: number
  originalTotalInterest: number
  originalTotalPayment: number
  /** Active strategy outcome */
  active: StrategyOutcome
  /** Both strategies computed for quick comparison */
  shortenTerm: StrategyOutcome
  reducePayment: StrategyOutcome
}

export type MortgagePrepaymentCalcResult =
  | { ok: true; data: MortgagePrepaymentSummary }
  | {
      ok: false
      errors: MortgagePrepaymentErrorCode[]
      remainingPrincipalBeforePrepay?: number
      totalMonths?: number
    }

export const MAX_PRINCIPAL_YUAN = 1_000_000_000 // 10 亿元
export const MAX_ANNUAL_RATE_PERCENT = 100
export const MIN_TOTAL_MONTHS = 1
export const MAX_TOTAL_MONTHS = 600 // 50 年

const EPSILON = 1e-4

export function getCurrentYearMonth(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function addMonthsToYearMonth(yearMonth: string, monthsToAdd: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim())
  if (!match) return ''
  const year = Number(match[1])
  const month = Number(match[2])
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return ''
  }
  const total = year * 12 + (month - 1) + monthsToAdd
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`
}

function buildOriginalSchedule(
  principalYuan: number,
  monthlyRate: number,
  totalMonths: number,
  method: RepaymentMethod
): {
  schedule: ScheduleRow[]
  firstMonthPayment: number
  lastMonthPayment: number
  monthlyDecrease: number
  totalInterest: number
  totalPayment: number
} {
  const schedule: ScheduleRow[] = []
  let totalInterest = 0
  let totalPayment = 0
  let firstMonthPayment = 0
  let lastMonthPayment = 0
  let monthlyDecrease = 0

  if (method === 'equal-payment') {
    const monthlyPayment =
      monthlyRate === 0
        ? principalYuan / totalMonths
        : (principalYuan * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) /
          (Math.pow(1 + monthlyRate, totalMonths) - 1)

    let remaining = principalYuan
    for (let m = 1; m <= totalMonths; m++) {
      const interest = remaining * monthlyRate
      const principal = m === totalMonths ? remaining : monthlyPayment - interest
      const payment = principal + interest
      remaining = m === totalMonths ? 0 : Math.max(0, remaining - principal)
      totalInterest += interest
      totalPayment += payment
      schedule.push({
        month: m,
        payment,
        principal,
        interest,
        remainingPrincipal: remaining,
      })
    }
    firstMonthPayment = schedule[0].payment
    lastMonthPayment = schedule[schedule.length - 1].payment
    monthlyDecrease = 0
  } else {
    const monthlyPrincipal = principalYuan / totalMonths
    monthlyDecrease = monthlyPrincipal * monthlyRate

    let remaining = principalYuan
    for (let m = 1; m <= totalMonths; m++) {
      const interest = remaining * monthlyRate
      const principal = m === totalMonths ? remaining : monthlyPrincipal
      const payment = principal + interest
      remaining = m === totalMonths ? 0 : Math.max(0, remaining - principal)
      totalInterest += interest
      totalPayment += payment
      schedule.push({
        month: m,
        payment,
        principal,
        interest,
        remainingPrincipal: remaining,
      })
    }
    firstMonthPayment = schedule[0].payment
    lastMonthPayment = schedule[schedule.length - 1].payment
  }

  return {
    schedule,
    firstMonthPayment,
    lastMonthPayment,
    monthlyDecrease,
    totalInterest,
    totalPayment,
  }
}

function computeStrategyOutcome(params: {
  strategy: PrepaymentStrategy
  method: RepaymentMethod
  principalYuan: number
  totalMonths: number
  paidMonths: number
  monthlyRate: number
  prepayYearMonth: string
  paidPrincipalSoFar: number
  paidInterestSoFar: number
  prepayAmountYuan: number
  remainingAfterPrepay: number
  originalTotalInterest: number
  originalNextMonthPayment: number
  originalFixedPayment: number
}): StrategyOutcome {
  const {
    strategy,
    method,
    principalYuan,
    totalMonths,
    paidMonths,
    monthlyRate,
    prepayYearMonth,
    paidPrincipalSoFar,
    paidInterestSoFar,
    prepayAmountYuan,
    remainingAfterPrepay,
    originalTotalInterest,
    originalNextMonthPayment,
    originalFixedPayment,
  } = params

  const originalRemainingMonths = totalMonths - paidMonths

  if (remainingAfterPrepay <= EPSILON) {
    const newTotalInterest = paidInterestSoFar
    const interestSaved = Math.max(0, originalTotalInterest - newTotalInterest)
    return {
      strategy,
      paidOffEarly: true,
      newRemainingMonths: 0,
      newTotalMonths: paidMonths,
      monthsShortened: originalRemainingMonths,
      newNextMonthPayment: 0,
      newLastMonthPayment: 0,
      newMonthlyDecrease: 0,
      monthlyPaymentReduced: originalNextMonthPayment,
      newRemainingInterest: 0,
      newTotalInterest,
      interestSaved,
      newTotalPaymentWithPrepay: paidPrincipalSoFar + paidInterestSoFar + prepayAmountYuan,
      newMaturityYearMonth: prepayYearMonth,
      remainingSchedule: [],
    }
  }

  const remainingSchedule: ScheduleRow[] = []
  let newRemainingInterest = 0
  let rem = remainingAfterPrepay

  if (strategy === 'shorten-term') {
    if (method === 'equal-payment') {
      const maxSteps = originalRemainingMonths + 12
      let step = 0
      while (rem > EPSILON && step < maxSteps) {
        step += 1
        const interest = rem * monthlyRate
        let principal = originalFixedPayment - interest
        let payment = originalFixedPayment
        if (rem + interest <= originalFixedPayment + EPSILON) {
          principal = rem
          payment = principal + interest
          rem = 0
        } else {
          rem = Math.max(0, rem - principal)
        }
        newRemainingInterest += interest
        remainingSchedule.push({
          month: paidMonths + step,
          payment,
          principal,
          interest,
          remainingPrincipal: rem,
        })
      }
    } else {
      const monthlyPrincipal = principalYuan / totalMonths
      const maxSteps = originalRemainingMonths + 12
      let step = 0
      while (rem > EPSILON && step < maxSteps) {
        step += 1
        const interest = rem * monthlyRate
        const principal = rem <= monthlyPrincipal + EPSILON ? rem : monthlyPrincipal
        const payment = principal + interest
        rem = rem <= monthlyPrincipal + EPSILON ? 0 : Math.max(0, rem - principal)
        newRemainingInterest += interest
        remainingSchedule.push({
          month: paidMonths + step,
          payment,
          principal,
          interest,
          remainingPrincipal: rem,
        })
      }
    }
  } else {
    // reduce-payment: keep remaining term unchanged
    if (method === 'equal-payment') {
      const newMonthlyPayment =
        monthlyRate === 0
          ? remainingAfterPrepay / originalRemainingMonths
          : (remainingAfterPrepay *
              monthlyRate *
              Math.pow(1 + monthlyRate, originalRemainingMonths)) /
            (Math.pow(1 + monthlyRate, originalRemainingMonths) - 1)

      for (let step = 1; step <= originalRemainingMonths; step++) {
        const interest = rem * monthlyRate
        const principal =
          step === originalRemainingMonths ? rem : newMonthlyPayment - interest
        const payment = principal + interest
        rem = step === originalRemainingMonths ? 0 : Math.max(0, rem - principal)
        newRemainingInterest += interest
        remainingSchedule.push({
          month: paidMonths + step,
          payment,
          principal,
          interest,
          remainingPrincipal: rem,
        })
      }
    } else {
      const newMonthlyPrincipal = remainingAfterPrepay / originalRemainingMonths
      for (let step = 1; step <= originalRemainingMonths; step++) {
        const interest = rem * monthlyRate
        const principal = step === originalRemainingMonths ? rem : newMonthlyPrincipal
        const payment = principal + interest
        rem = step === originalRemainingMonths ? 0 : Math.max(0, rem - principal)
        newRemainingInterest += interest
        remainingSchedule.push({
          month: paidMonths + step,
          payment,
          principal,
          interest,
          remainingPrincipal: rem,
        })
      }
    }
  }

  const newRemainingMonths = remainingSchedule.length
  const newTotalMonths = paidMonths + newRemainingMonths
  const monthsShortened = Math.max(0, totalMonths - newTotalMonths)
  const newNextMonthPayment = remainingSchedule[0]?.payment ?? 0
  const newLastMonthPayment = remainingSchedule[remainingSchedule.length - 1]?.payment ?? 0
  const newMonthlyDecrease =
    method === 'equal-principal' && remainingSchedule.length > 1
      ? remainingSchedule[0].payment - remainingSchedule[1].payment
      : 0
  const monthlyPaymentReduced = Math.max(0, originalNextMonthPayment - newNextMonthPayment)
  const newTotalInterest = paidInterestSoFar + newRemainingInterest
  const interestSaved = Math.max(0, originalTotalInterest - newTotalInterest)
  const newTotalPaymentWithPrepay =
    paidPrincipalSoFar + paidInterestSoFar + prepayAmountYuan + remainingAfterPrepay + newRemainingInterest

  return {
    strategy,
    paidOffEarly: false,
    newRemainingMonths,
    newTotalMonths,
    monthsShortened,
    newNextMonthPayment,
    newLastMonthPayment,
    newMonthlyDecrease,
    monthlyPaymentReduced,
    newRemainingInterest,
    newTotalInterest,
    interestSaved,
    newTotalPaymentWithPrepay,
    newMaturityYearMonth: addMonthsToYearMonth(prepayYearMonth, newRemainingMonths),
    remainingSchedule,
  }
}

export function calculateMortgagePrepayment(
  input: MortgagePrepaymentInput
): MortgagePrepaymentCalcResult {
  const errors: MortgagePrepaymentErrorCode[] = []

  const loanValid =
    Number.isFinite(input.principalYuan) &&
    input.principalYuan > 0 &&
    input.principalYuan <= MAX_PRINCIPAL_YUAN &&
    Number.isFinite(input.annualRatePercent) &&
    input.annualRatePercent >= 0 &&
    input.annualRatePercent <= MAX_ANNUAL_RATE_PERCENT &&
    Number.isFinite(input.totalMonths) &&
    Number.isInteger(input.totalMonths) &&
    input.totalMonths >= MIN_TOTAL_MONTHS &&
    input.totalMonths <= MAX_TOTAL_MONTHS

  if (!Number.isFinite(input.principalYuan) || input.principalYuan <= 0) {
    errors.push('invalid_amount')
  } else if (input.principalYuan > MAX_PRINCIPAL_YUAN) {
    errors.push('amount_out_of_range')
  }

  if (!Number.isFinite(input.annualRatePercent) || input.annualRatePercent < 0) {
    errors.push('invalid_rate')
  } else if (input.annualRatePercent > MAX_ANNUAL_RATE_PERCENT) {
    errors.push('rate_out_of_range')
  }

  const totalMonthsValid =
    Number.isFinite(input.totalMonths) &&
    Number.isInteger(input.totalMonths) &&
    input.totalMonths >= MIN_TOTAL_MONTHS &&
    input.totalMonths <= MAX_TOTAL_MONTHS

  if (!Number.isFinite(input.totalMonths) || !Number.isInteger(input.totalMonths) || input.totalMonths <= 0) {
    errors.push('invalid_total_months')
  } else if (input.totalMonths < MIN_TOTAL_MONTHS || input.totalMonths > MAX_TOTAL_MONTHS) {
    errors.push('total_months_out_of_range')
  }

  if (!Number.isFinite(input.paidMonths) || !Number.isInteger(input.paidMonths) || input.paidMonths < 0) {
    errors.push('invalid_paid_months')
  } else if (totalMonthsValid && input.paidMonths >= input.totalMonths) {
    errors.push('paid_months_exceeds_total')
  }

  if (!Number.isFinite(input.prepayAmountYuan) || input.prepayAmountYuan <= 0) {
    errors.push('invalid_prepay_amount')
  }

  let remainingBeforePrepay: number | undefined

  if (
    loanValid &&
    Number.isFinite(input.paidMonths) &&
    Number.isInteger(input.paidMonths) &&
    input.paidMonths >= 0 &&
    input.paidMonths < input.totalMonths
  ) {
    const monthlyRate = input.annualRatePercent / 100 / 12
    const orig = buildOriginalSchedule(
      input.principalYuan,
      monthlyRate,
      input.totalMonths,
      input.method
    )
    remainingBeforePrepay =
      input.paidMonths === 0
        ? input.principalYuan
        : orig.schedule[input.paidMonths - 1].remainingPrincipal

    if (
      Number.isFinite(input.prepayAmountYuan) &&
      input.prepayAmountYuan > 0 &&
      input.prepayAmountYuan > remainingBeforePrepay + EPSILON
    ) {
      errors.push('prepay_exceeds_remaining')
    }
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      remainingPrincipalBeforePrepay: remainingBeforePrepay,
      totalMonths: totalMonthsValid ? input.totalMonths : undefined,
    }
  }

  const monthlyRate = input.annualRatePercent / 100 / 12
  const orig = buildOriginalSchedule(
    input.principalYuan,
    monthlyRate,
    input.totalMonths,
    input.method
  )

  let paidPrincipalSoFar = 0
  let paidInterestSoFar = 0
  for (let i = 0; i < input.paidMonths; i++) {
    paidPrincipalSoFar += orig.schedule[i].principal
    paidInterestSoFar += orig.schedule[i].interest
  }

  const remainingPrincipalBeforePrepay =
    input.paidMonths === 0
      ? input.principalYuan
      : orig.schedule[input.paidMonths - 1].remainingPrincipal

  const effectivePrepayYuan = Math.min(input.prepayAmountYuan, remainingPrincipalBeforePrepay)
  const remainingPrincipalAfterPrepay = Math.max(
    0,
    remainingPrincipalBeforePrepay - effectivePrepayYuan
  )

  const originalRemainingInterest = Math.max(0, orig.totalInterest - paidInterestSoFar)
  const originalNextMonthPayment = orig.schedule[input.paidMonths].payment
  const prepayYearMonth =
    input.prepayYearMonth && /^\d{4}-\d{2}$/.test(input.prepayYearMonth)
      ? input.prepayYearMonth
      : getCurrentYearMonth()
  const originalRemainingMonths = input.totalMonths - input.paidMonths
  const originalMaturityYearMonth = addMonthsToYearMonth(prepayYearMonth, originalRemainingMonths)

  const commonParams = {
    method: input.method,
    principalYuan: input.principalYuan,
    totalMonths: input.totalMonths,
    paidMonths: input.paidMonths,
    monthlyRate,
    prepayYearMonth,
    paidPrincipalSoFar,
    paidInterestSoFar,
    prepayAmountYuan: effectivePrepayYuan,
    remainingAfterPrepay: remainingPrincipalAfterPrepay,
    originalTotalInterest: orig.totalInterest,
    originalNextMonthPayment,
    originalFixedPayment: orig.firstMonthPayment,
  }

  const shortenTerm = computeStrategyOutcome({
    ...commonParams,
    strategy: 'shorten-term',
  })
  const reducePayment = computeStrategyOutcome({
    ...commonParams,
    strategy: 'reduce-payment',
  })
  const active = input.strategy === 'shorten-term' ? shortenTerm : reducePayment

  return {
    ok: true,
    data: {
      method: input.method,
      strategy: input.strategy,
      principalYuan: input.principalYuan,
      annualRatePercent: input.annualRatePercent,
      totalMonths: input.totalMonths,
      paidMonths: input.paidMonths,
      originalRemainingMonths,
      monthlyRate,
      prepayYearMonth,
      originalMaturityYearMonth,
      originalNextMonthPayment,
      originalFirstMonthPayment: orig.firstMonthPayment,
      originalLastMonthPayment: orig.lastMonthPayment,
      originalMonthlyDecrease: orig.monthlyDecrease,
      paidPrincipalSoFar,
      paidInterestSoFar,
      remainingPrincipalBeforePrepay,
      prepayAmountYuan: effectivePrepayYuan,
      remainingPrincipalAfterPrepay,
      originalRemainingInterest,
      originalTotalInterest: orig.totalInterest,
      originalTotalPayment: orig.totalPayment,
      active,
      shortenTerm,
      reducePayment,
    },
  }
}
