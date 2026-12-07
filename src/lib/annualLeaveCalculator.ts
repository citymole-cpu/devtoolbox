/**
 * 中国《职工带薪年休假条例》及《企业职工带薪年休假实施办法》参考计算口径：
 * 1. 法定年休假天数按累计工作年限确定（不限于本单位工龄）：
 *    - 累计工作满 1 年不满 10 年：5 天
 *    - 累计工作满 10 年不满 20 年：10 天
 *    - 累计工作满 20 年：15 天
 *    - 累计工作不满 1 年：0 天（需连续工作满 12 个月以上）
 * 2. 新入职或离职当年折算：
 *    - 当年折算应休天数 = 法定年休假天数 × 当年在职月数 / 12，折算后不足 1 整天的部分不享受年休假（向下取整）
 * 3. 未休年假工资报酬：
 *    - 月工资折算日工资标准：月工资 ÷ 21.75 天
 *    - 未休年假补偿 = 剩余未休天数 × 日工资 × 300%（其中包含正常工作期间的 100% 工资，额外另行支付 200%）
 */

export const MONTHLY_WORKING_DAYS = 21.75
export const UNUSED_COMPENSATION_MULTIPLIER = 3
export const EXTRA_COMPENSATION_MULTIPLIER = 2
export const MAX_WORKING_YEARS = 80
export const MAX_MONTHS_IN_YEAR = 12
export const MAX_TAKEN_DAYS = 365
export const MAX_MONTHLY_SALARY = 100_000_000
export const MAX_DAILY_WAGE = 5_000_000

export type WageInputMode = 'monthly' | 'daily'
export type LeaveTierKey = 'under_1' | 'tier_1_10' | 'tier_10_20' | 'tier_20_plus'

export interface AnnualLeaveInput {
  totalWorkingYears: string
  currentCompanyYears: string
  monthsEmployed: string
  takenDays: string
  wageMode: WageInputMode
  monthlySalary: string
  dailyWage: string
}

export type AnnualLeaveErrorCode =
  | 'invalid_total_years'
  | 'total_years_out_of_range'
  | 'invalid_current_years'
  | 'current_years_out_of_range'
  | 'current_years_exceed_total'
  | 'invalid_months_employed'
  | 'months_employed_out_of_range'
  | 'invalid_taken_days'
  | 'taken_days_out_of_range'
  | 'empty_wage'
  | 'invalid_wage'
  | 'wage_out_of_range'

export interface AnnualLeaveResult {
  totalWorkingYears: number
  currentCompanyYears: number
  monthsEmployed: number
  tierKey: LeaveTierKey
  /** 满年法定应休年假天数（0 / 5 / 10 / 15） */
  fullYearDays: number
  /** 当年在职月数折算前的精确天数（未向下取整） */
  rawProratedDays: number
  /** 向下取整后当年实际应休年假天数 */
  entitledDays: number
  /** 不足 1 天被舍去的零头天数 */
  discardedFractionDays: number
  /** 是否按在职月数进行了折算（monthsEmployed < 12） */
  isProrated: boolean
  /** 当年已休年假天数 */
  takenDays: number
  /** 当年剩余未休年假天数 */
  remainingDays: number
  /** 已休超出应休的天数（未超则为 0） */
  overTakenDays: number
  isOverTaken: boolean
  isUnderOneYear: boolean
  /** 累计工龄满 1 年但本单位工龄不满 1 年 */
  isNewToCompanyWithPriorExp: boolean
  wageMode: WageInputMode
  monthlySalary: number
  dailyWage: number
  rawDailyWage: number
  isZeroWage: boolean
  /** 未休年假补偿总金额（300% 口径 = 未休天数 × 日工资 × 300%） */
  compensationAmount: number
  /** 扣除正常出勤已发 100% 工资后，单位需额外支付的 200% 部分 */
  extraCompensation200: number
}

export type AnnualLeaveOutcome =
  | { ok: true; data: AnnualLeaveResult }
  | { ok: false; errors: AnnualLeaveErrorCode[] }

export interface AnnualLeaveScenarioPreset {
  id: 'new-hire' | 'veteran-10y' | 'mid-year-resign'
  input: AnnualLeaveInput
}

export const ANNUAL_LEAVE_PRESETS: AnnualLeaveScenarioPreset[] = [
  {
    id: 'new-hire',
    input: {
      totalWorkingYears: '3',
      currentCompanyYears: '0',
      monthsEmployed: '6',
      takenDays: '0',
      wageMode: 'monthly',
      monthlySalary: '10000',
      dailyWage: '459.77',
    },
  },
  {
    id: 'veteran-10y',
    input: {
      totalWorkingYears: '10',
      currentCompanyYears: '5',
      monthsEmployed: '12',
      takenDays: '4',
      wageMode: 'monthly',
      monthlySalary: '18000',
      dailyWage: '827.59',
    },
  },
  {
    id: 'mid-year-resign',
    input: {
      totalWorkingYears: '12',
      currentCompanyYears: '4',
      monthsEmployed: '8',
      takenDays: '3',
      wageMode: 'monthly',
      monthlySalary: '15000',
      dailyWage: '689.66',
    },
  },
]

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function resolveLeaveTier(totalWorkingYears: number): {
  tierKey: LeaveTierKey
  fullYearDays: number
} {
  if (totalWorkingYears < 1) {
    return { tierKey: 'under_1', fullYearDays: 0 }
  }
  if (totalWorkingYears < 10) {
    return { tierKey: 'tier_1_10', fullYearDays: 5 }
  }
  if (totalWorkingYears < 20) {
    return { tierKey: 'tier_10_20', fullYearDays: 10 }
  }
  return { tierKey: 'tier_20_plus', fullYearDays: 15 }
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

export function calculateAnnualLeave(input: AnnualLeaveInput): AnnualLeaveOutcome {
  const errors: AnnualLeaveErrorCode[] = []

  const totalYears = parseFiniteNumber(input.totalWorkingYears)
  if (totalYears === null) {
    errors.push('invalid_total_years')
  } else if (totalYears < 0 || totalYears > MAX_WORKING_YEARS) {
    errors.push('total_years_out_of_range')
  }

  let currentYears = 0
  if (input.currentCompanyYears.trim() !== '') {
    const parsedCurrent = parseFiniteNumber(input.currentCompanyYears)
    if (parsedCurrent === null) {
      errors.push('invalid_current_years')
    } else if (parsedCurrent < 0 || parsedCurrent > MAX_WORKING_YEARS) {
      errors.push('current_years_out_of_range')
    } else {
      currentYears = parsedCurrent
    }
  }

  if (
    totalYears !== null &&
    totalYears >= 0 &&
    totalYears <= MAX_WORKING_YEARS &&
    currentYears > totalYears
  ) {
    errors.push('current_years_exceed_total')
  }

  const monthsEmployed = parseFiniteNumber(input.monthsEmployed)
  if (monthsEmployed === null) {
    errors.push('invalid_months_employed')
  } else if (monthsEmployed < 0 || monthsEmployed > MAX_MONTHS_IN_YEAR) {
    errors.push('months_employed_out_of_range')
  }

  let takenDays = 0
  if (input.takenDays.trim() !== '') {
    const parsedTaken = parseFiniteNumber(input.takenDays)
    if (parsedTaken === null) {
      errors.push('invalid_taken_days')
    } else if (parsedTaken < 0 || parsedTaken > MAX_TAKEN_DAYS) {
      errors.push('taken_days_out_of_range')
    } else {
      takenDays = parsedTaken
    }
  }

  let rawDailyWage = 0
  let monthlySalary = 0
  if (input.wageMode === 'monthly') {
    const parsedMonthly = parseFiniteNumber(input.monthlySalary)
    if (parsedMonthly === null) {
      errors.push(input.monthlySalary.trim() === '' ? 'empty_wage' : 'invalid_wage')
    } else if (parsedMonthly < 0) {
      errors.push('invalid_wage')
    } else if (parsedMonthly > MAX_MONTHLY_SALARY) {
      errors.push('wage_out_of_range')
    } else {
      monthlySalary = round2(parsedMonthly)
      rawDailyWage = parsedMonthly / MONTHLY_WORKING_DAYS
    }
  } else {
    const parsedDaily = parseFiniteNumber(input.dailyWage)
    if (parsedDaily === null) {
      errors.push(input.dailyWage.trim() === '' ? 'empty_wage' : 'invalid_wage')
    } else if (parsedDaily < 0) {
      errors.push('invalid_wage')
    } else if (parsedDaily > MAX_DAILY_WAGE) {
      errors.push('wage_out_of_range')
    } else {
      rawDailyWage = parsedDaily
      monthlySalary = round2(parsedDaily * MONTHLY_WORKING_DAYS)
    }
  }

  if (errors.length > 0 || totalYears === null || monthsEmployed === null) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const { tierKey, fullYearDays } = resolveLeaveTier(totalYears)
  const rawProratedExact = (fullYearDays * monthsEmployed) / 12
  const rawProratedDays = round2(rawProratedExact)
  const entitledDays = Math.floor(Number(rawProratedExact.toFixed(8)))
  const discardedFractionDays = round2(Math.max(0, rawProratedExact - entitledDays))
  const isProrated = monthsEmployed < MAX_MONTHS_IN_YEAR

  const roundedTakenDays = round2(takenDays)
  const isOverTaken = roundedTakenDays > entitledDays
  const remainingDays = isOverTaken ? 0 : round2(entitledDays - roundedTakenDays)
  const overTakenDays = isOverTaken ? round2(roundedTakenDays - entitledDays) : 0

  const dailyWage = round2(rawDailyWage)
  const isZeroWage = rawDailyWage === 0
  const compensationAmount = round2(
    remainingDays * rawDailyWage * UNUSED_COMPENSATION_MULTIPLIER
  )
  const extraCompensation200 = round2(
    remainingDays * rawDailyWage * EXTRA_COMPENSATION_MULTIPLIER
  )

  return {
    ok: true,
    data: {
      totalWorkingYears: round2(totalYears),
      currentCompanyYears: round2(currentYears),
      monthsEmployed: round2(monthsEmployed),
      tierKey,
      fullYearDays,
      rawProratedDays,
      entitledDays,
      discardedFractionDays,
      isProrated,
      takenDays: roundedTakenDays,
      remainingDays,
      overTakenDays,
      isOverTaken,
      isUnderOneYear: totalYears < 1,
      isNewToCompanyWithPriorExp: totalYears >= 1 && currentYears < 1,
      wageMode: input.wageMode,
      monthlySalary,
      dailyWage,
      rawDailyWage,
      isZeroWage,
      compensationAmount,
      extraCompensation200,
    },
  }
}
