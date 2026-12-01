/**
 * 中国《劳动法》第四十四条加班工资参考计算口径：
 * - 月计薪天数：21.75 天，日计薪小时：8 小时，月标准计薪工时：174 小时
 * - 平时延长工作时间（1.5 倍）：小时工资 × 平时加班小时 × 1.5
 * - 休息日加班（2 倍）：未安排补休时为 小时工资 × 休息日加班小时 × 2；安排调休补休时不计入加班费
 * - 法定节假日加班（3 倍）：小时工资 × 法定节假日加班小时 × 3（不可用调休替代）
 */

export const MONTHLY_WORKING_DAYS = 21.75
export const DAILY_WORKING_HOURS = 8
export const MONTHLY_WORKING_HOURS = MONTHLY_WORKING_DAYS * DAILY_WORKING_HOURS // 174

export const WEEKDAY_MULTIPLIER = 1.5
export const WEEKEND_MULTIPLIER = 2
export const HOLIDAY_MULTIPLIER = 3

export const MAX_MONTHLY_SALARY = 100_000_000
export const MAX_HOURLY_WAGE = 1_000_000
export const MAX_OVERTIME_HOURS = 744

export type WageInputMode = 'monthly' | 'hourly'

export interface OvertimePayInput {
  wageMode: WageInputMode
  monthlySalary: string
  hourlyWage: string
  weekdayHours: string
  weekendHours: string
  holidayHours: string
  compLeaveWeekend: boolean
}

export type OvertimePayErrorCode =
  | 'invalid_monthly_salary'
  | 'monthly_salary_out_of_range'
  | 'invalid_hourly_wage'
  | 'hourly_wage_out_of_range'
  | 'invalid_weekday_hours'
  | 'weekday_hours_out_of_range'
  | 'invalid_weekend_hours'
  | 'weekend_hours_out_of_range'
  | 'invalid_holiday_hours'
  | 'holiday_hours_out_of_range'

export interface OvertimePayResult {
  wageMode: WageInputMode
  /** 月工资基数（按小时输入时为 小时工资 × 21.75 × 8 折算） */
  baseMonthlySalary: number
  /** 四舍五入后的小时工资（用于展示） */
  hourlyWage: number
  /** 未舍入的小时工资（用于精确乘法） */
  rawHourlyWage: number
  weekdayHours: number
  weekendHours: number
  holidayHours: number
  compLeaveWeekend: boolean
  /** 休息日调休抵扣小时数（仅开启调休抵扣时非零） */
  compLeaveHours: number
  weekdayPay: number
  weekendPay: number
  holidayPay: number
  /** 若未选调休时休息日应得加班费（供参考对比） */
  weekendOffsetPay: number
  totalOvertimePay: number
  totalOvertimeHours: number
  paidOvertimeHours: number
  /** 折算标准工时（平时×1.5 + 休息日×2[未调休] + 法定×3） */
  equivalentPaidHours: number
  /** 本月应发工资（月工资 + 加班费） */
  totalGrossPay: number
  /** 加班费占本月应发工资比例（%） */
  overtimeRatioPercent: number
}

export type OvertimePayOutcome =
  | { ok: true; data: OvertimePayResult }
  | { ok: false; errors: OvertimePayErrorCode[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseOptionalHours(
  raw: string,
  invalidCode: OvertimePayErrorCode,
  rangeCode: OvertimePayErrorCode,
  errors: OvertimePayErrorCode[]
): number {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed)
  if (!Number.isFinite(num) || num < 0) {
    errors.push(invalidCode)
    return 0
  }
  if (num > MAX_OVERTIME_HOURS) {
    errors.push(rangeCode)
    return 0
  }
  return num
}

export function calculateOvertimePay(input: OvertimePayInput): OvertimePayOutcome {
  const errors: OvertimePayErrorCode[] = []

  let rawHourlyWage = 0
  let baseMonthlySalary = 0

  if (input.wageMode === 'monthly') {
    const monthly = parseFiniteNumber(input.monthlySalary)
    if (monthly === null || monthly <= 0) {
      errors.push('invalid_monthly_salary')
    } else if (monthly > MAX_MONTHLY_SALARY) {
      errors.push('monthly_salary_out_of_range')
    } else {
      rawHourlyWage = monthly / MONTHLY_WORKING_HOURS
      baseMonthlySalary = round2(monthly)
    }
  } else {
    const hourly = parseFiniteNumber(input.hourlyWage)
    if (hourly === null || hourly <= 0) {
      errors.push('invalid_hourly_wage')
    } else if (hourly > MAX_HOURLY_WAGE) {
      errors.push('hourly_wage_out_of_range')
    } else {
      rawHourlyWage = hourly
      baseMonthlySalary = round2(hourly * MONTHLY_WORKING_HOURS)
    }
  }

  const weekdayHours = parseOptionalHours(
    input.weekdayHours,
    'invalid_weekday_hours',
    'weekday_hours_out_of_range',
    errors
  )
  const weekendHours = parseOptionalHours(
    input.weekendHours,
    'invalid_weekend_hours',
    'weekend_hours_out_of_range',
    errors
  )
  const holidayHours = parseOptionalHours(
    input.holidayHours,
    'invalid_holiday_hours',
    'holiday_hours_out_of_range',
    errors
  )

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] }
  }

  const weekdayPay = round2(rawHourlyWage * weekdayHours * WEEKDAY_MULTIPLIER)
  const weekendOffsetPay = round2(rawHourlyWage * weekendHours * WEEKEND_MULTIPLIER)
  const weekendPay = input.compLeaveWeekend ? 0 : weekendOffsetPay
  const compLeaveHours = input.compLeaveWeekend ? round2(weekendHours) : 0
  const holidayPay = round2(rawHourlyWage * holidayHours * HOLIDAY_MULTIPLIER)

  const totalOvertimePay = round2(weekdayPay + weekendPay + holidayPay)
  const totalGrossPay = round2(baseMonthlySalary + totalOvertimePay)
  const totalOvertimeHours = round2(weekdayHours + weekendHours + holidayHours)
  const paidOvertimeHours = round2(
    weekdayHours + (input.compLeaveWeekend ? 0 : weekendHours) + holidayHours
  )
  const equivalentPaidHours = round2(
    weekdayHours * WEEKDAY_MULTIPLIER +
      (input.compLeaveWeekend ? 0 : weekendHours * WEEKEND_MULTIPLIER) +
      holidayHours * HOLIDAY_MULTIPLIER
  )
  const overtimeRatioPercent =
    totalGrossPay > 0 ? round2((totalOvertimePay / totalGrossPay) * 100) : 0

  return {
    ok: true,
    data: {
      wageMode: input.wageMode,
      baseMonthlySalary,
      hourlyWage: round2(rawHourlyWage),
      rawHourlyWage,
      weekdayHours: round2(weekdayHours),
      weekendHours: round2(weekendHours),
      holidayHours: round2(holidayHours),
      compLeaveWeekend: input.compLeaveWeekend,
      compLeaveHours,
      weekdayPay,
      weekendPay,
      holidayPay,
      weekendOffsetPay,
      totalOvertimePay,
      totalOvertimeHours,
      paidOvertimeHours,
      equivalentPaidHours,
      totalGrossPay,
      overtimeRatioPercent,
    },
  }
}
