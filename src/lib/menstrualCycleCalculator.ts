import {
  formatISODate,
  fromUtcMs,
  getTodayISO,
  getWeekdayLabel,
  parseISODate,
  type ParsedDate,
} from './dateCalculator'

export const DEFAULT_CYCLE_LENGTH = 28
export const MIN_CYCLE_LENGTH = 21
export const MAX_CYCLE_LENGTH = 35

export const DEFAULT_PERIOD_DAYS = 5
export const MIN_PERIOD_DAYS = 2
export const MAX_PERIOD_DAYS = 8

export const LUTEAL_PHASE_DAYS = 14
export const FERTILE_DAYS_BEFORE_OVULATION = 5
export const FERTILE_DAYS_AFTER_OVULATION = 1
export const FORECAST_CYCLE_COUNT = 6

const MS_PER_DAY = 86_400_000

export type MenstrualCycleErrorCode =
  | 'empty_lmp'
  | 'invalid_lmp'
  | 'lmp_in_future'
  | 'invalid_cycle_length'
  | 'invalid_period_days'

export type CycleStatusToday = 'menstrual' | 'fertile' | 'ovulation' | 'follicular' | 'luteal'

export interface MenstrualCycleForecast {
  cycleNumber: number
  periodStartDate: ParsedDate
  periodEndDate: ParsedDate
  fertileStartDate: ParsedDate
  fertileEndDate: ParsedDate
  ovulationDate: ParsedDate
  nextPeriodDate: ParsedDate
  isCurrentCycle: boolean
}

export interface CalendarDayCell {
  iso: string
  year: number
  month: number
  day: number
  dayOfWeek: number // 0 = Sunday .. 6 = Saturday
  inCurrentMonth: boolean
  isToday: boolean
  isLmp: boolean
  isPeriod: boolean
  isFertile: boolean
  isOvulation: boolean
  cycleNumber: number | null
  dayOfCycle: number | null
}

export interface CalendarMonthGrid {
  key: string // YYYY-MM
  year: number
  month: number // 1..12
  weeks: CalendarDayCell[][] // Monday-first rows of 7 cells
}

export interface MenstrualCycleResult {
  ok: true
  lmp: ParsedDate
  today: ParsedDate
  cycleLength: number
  periodDays: number
  daysSinceLmp: number
  projectedCyclesElapsed: number
  currentCycleStart: ParsedDate
  dayOfCycle: number // 1..cycleLength
  daysUntilNextPeriod: number
  daysUntilNextOvulation: number
  nextOvulationDate: ParsedDate
  nextPeriodDate: ParsedDate
  todayStatus: CycleStatusToday
  isTodayPeriod: boolean
  isTodayFertile: boolean
  isTodayOvulation: boolean
  forecast: MenstrualCycleForecast[]
  months: CalendarMonthGrid[]
}

export interface MenstrualCycleError {
  ok: false
  error: MenstrualCycleErrorCode
}

function addDaysUtc(base: ParsedDate, days: number): ParsedDate {
  return fromUtcMs(base.utcMs + days * MS_PER_DAY)
}

/**
 * Strictly parse YYYY-MM-DD (also accepting YYYY/MM/DD or YYYY.MM.DD) against real calendar dates.
 */
export function parseStrictDateInput(input: string): ParsedDate | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(trimmed)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || year > 9999) return null
  return parseISODate(formatISODate(year, month, day))
}

function buildCycleForecastItem(
  cycleNumber: number,
  periodStartDate: ParsedDate,
  cycleLength: number,
  periodDays: number,
  isCurrentCycle: boolean
): MenstrualCycleForecast {
  const periodEndDate = addDaysUtc(periodStartDate, periodDays - 1)
  const nextPeriodDate = addDaysUtc(periodStartDate, cycleLength)
  const ovulationDate = addDaysUtc(nextPeriodDate, -LUTEAL_PHASE_DAYS)
  const fertileStartDate = addDaysUtc(ovulationDate, -FERTILE_DAYS_BEFORE_OVULATION)
  const fertileEndDate = addDaysUtc(ovulationDate, FERTILE_DAYS_AFTER_OVULATION)

  return {
    cycleNumber,
    periodStartDate,
    periodEndDate,
    fertileStartDate,
    fertileEndDate,
    ovulationDate,
    nextPeriodDate,
    isCurrentCycle,
  }
}

interface DayMark {
  isPeriod: boolean
  isFertile: boolean
  isOvulation: boolean
  cycleNumber: number
  dayOfCycle: number
}

function buildDayMarkMap(
  forecast: MenstrualCycleForecast[],
  cycleLength: number
): Map<string, DayMark> {
  const map = new Map<string, DayMark>()

  for (const cycle of forecast) {
    for (let offset = 0; offset < cycleLength; offset++) {
      const date = addDaysUtc(cycle.periodStartDate, offset)
      const ms = date.utcMs
      const isPeriod = ms >= cycle.periodStartDate.utcMs && ms <= cycle.periodEndDate.utcMs
      const isFertile = ms >= cycle.fertileStartDate.utcMs && ms <= cycle.fertileEndDate.utcMs
      const isOvulation = ms === cycle.ovulationDate.utcMs

      const existing = map.get(date.iso)
      if (existing) {
        existing.isPeriod = existing.isPeriod || isPeriod
        existing.isFertile = existing.isFertile || isFertile
        existing.isOvulation = existing.isOvulation || isOvulation
      } else {
        map.set(date.iso, {
          isPeriod,
          isFertile,
          isOvulation,
          cycleNumber: cycle.cycleNumber,
          dayOfCycle: offset + 1,
        })
      }
    }
  }

  return map
}

function buildMonthGrids(
  startDate: ParsedDate,
  endDate: ParsedDate,
  todayIso: string,
  lmpIso: string,
  dayMarks: Map<string, DayMark>
): CalendarMonthGrid[] {
  const months: CalendarMonthGrid[] = []
  let cursorYear = startDate.year
  let cursorMonth = startDate.month

  while (
    cursorYear < endDate.year ||
    (cursorYear === endDate.year && cursorMonth <= endDate.month)
  ) {
    const firstOfMonth = parseISODate(formatISODate(cursorYear, cursorMonth, 1))!
    const daysInMonth = new Date(Date.UTC(cursorYear, cursorMonth, 0)).getUTCDate()
    const lastOfMonth = parseISODate(formatISODate(cursorYear, cursorMonth, daysInMonth))!

    // Monday-first offset: Mon=0, Tue=1, ..., Sun=6
    const leadingDays = (firstOfMonth.dayOfWeek + 6) % 7
    const trailingDays = (7 - ((lastOfMonth.dayOfWeek + 6) % 7) - 1 + 7) % 7
    const totalCells = leadingDays + daysInMonth + trailingDays
    const gridStartMs = firstOfMonth.utcMs - leadingDays * MS_PER_DAY

    const weeks: CalendarDayCell[][] = []
    for (let i = 0; i < totalCells; i += 7) {
      const week: CalendarDayCell[] = []
      for (let d = 0; d < 7; d++) {
        const cellDate = fromUtcMs(gridStartMs + (i + d) * MS_PER_DAY)
        const mark = dayMarks.get(cellDate.iso)
        week.push({
          iso: cellDate.iso,
          year: cellDate.year,
          month: cellDate.month,
          day: cellDate.day,
          dayOfWeek: cellDate.dayOfWeek,
          inCurrentMonth: cellDate.year === cursorYear && cellDate.month === cursorMonth,
          isToday: cellDate.iso === todayIso,
          isLmp: cellDate.iso === lmpIso,
          isPeriod: mark?.isPeriod ?? false,
          isFertile: mark?.isFertile ?? false,
          isOvulation: mark?.isOvulation ?? false,
          cycleNumber: mark?.cycleNumber ?? null,
          dayOfCycle: mark?.dayOfCycle ?? null,
        })
      }
      weeks.push(week)
    }

    months.push({
      key: `${String(cursorYear).padStart(4, '0')}-${String(cursorMonth).padStart(2, '0')}`,
      year: cursorYear,
      month: cursorMonth,
      weeks,
    })

    cursorMonth += 1
    if (cursorMonth > 12) {
      cursorMonth = 1
      cursorYear += 1
    }
  }

  return months
}

export function calculateMenstrualCycles(
  lmpStr: string,
  cycleLength: number = DEFAULT_CYCLE_LENGTH,
  periodDays: number = DEFAULT_PERIOD_DAYS,
  todayStr?: string
): MenstrualCycleResult | MenstrualCycleError {
  if (!lmpStr.trim()) {
    return { ok: false, error: 'empty_lmp' }
  }

  const lmp = parseStrictDateInput(lmpStr)
  if (!lmp) {
    return { ok: false, error: 'invalid_lmp' }
  }

  if (
    !Number.isFinite(cycleLength) ||
    !Number.isInteger(cycleLength) ||
    cycleLength < MIN_CYCLE_LENGTH ||
    cycleLength > MAX_CYCLE_LENGTH
  ) {
    return { ok: false, error: 'invalid_cycle_length' }
  }

  if (
    !Number.isFinite(periodDays) ||
    !Number.isInteger(periodDays) ||
    periodDays < MIN_PERIOD_DAYS ||
    periodDays > MAX_PERIOD_DAYS
  ) {
    return { ok: false, error: 'invalid_period_days' }
  }

  let today: ParsedDate
  if (todayStr !== undefined) {
    const parsedToday = parseStrictDateInput(todayStr)
    if (!parsedToday) {
      return { ok: false, error: 'invalid_lmp' }
    }
    today = parsedToday
  } else {
    today = parseISODate(getTodayISO())!
  }

  if (lmp.utcMs > today.utcMs) {
    return { ok: false, error: 'lmp_in_future' }
  }

  const daysSinceLmp = Math.round((today.utcMs - lmp.utcMs) / MS_PER_DAY)
  const projectedCyclesElapsed = Math.floor(daysSinceLmp / cycleLength)
  const offsetInCycle = daysSinceLmp % cycleLength
  const dayOfCycle = offsetInCycle + 1

  const currentCycleStart = addDaysUtc(lmp, projectedCyclesElapsed * cycleLength)

  const forecast: MenstrualCycleForecast[] = Array.from(
    { length: FORECAST_CYCLE_COUNT },
    (_, index) => {
      const periodStart = addDaysUtc(currentCycleStart, index * cycleLength)
      return buildCycleForecastItem(
        index + 1,
        periodStart,
        cycleLength,
        periodDays,
        index === 0
      )
    }
  )

  const currentCycle = forecast[0]
  const nextCycle = forecast[1]

  const isTodayPeriod =
    today.utcMs >= currentCycle.periodStartDate.utcMs &&
    today.utcMs <= currentCycle.periodEndDate.utcMs
  const isTodayFertile =
    today.utcMs >= currentCycle.fertileStartDate.utcMs &&
    today.utcMs <= currentCycle.fertileEndDate.utcMs
  const isTodayOvulation = today.utcMs === currentCycle.ovulationDate.utcMs

  let todayStatus: CycleStatusToday
  if (isTodayOvulation) {
    todayStatus = 'ovulation'
  } else if (isTodayFertile) {
    todayStatus = 'fertile'
  } else if (isTodayPeriod) {
    todayStatus = 'menstrual'
  } else if (today.utcMs < currentCycle.fertileStartDate.utcMs) {
    todayStatus = 'follicular'
  } else {
    todayStatus = 'luteal'
  }

  const nextOvulationDate =
    today.utcMs <= currentCycle.ovulationDate.utcMs
      ? currentCycle.ovulationDate
      : nextCycle.ovulationDate
  const daysUntilNextOvulation = Math.round((nextOvulationDate.utcMs - today.utcMs) / MS_PER_DAY)
  const daysUntilNextPeriod = Math.round(
    (currentCycle.nextPeriodDate.utcMs - today.utcMs) / MS_PER_DAY
  )

  const dayMarks = buildDayMarkMap(forecast, cycleLength)
  const lastCoveredDate = addDaysUtc(forecast[forecast.length - 1].nextPeriodDate, -1)
  const months = buildMonthGrids(
    currentCycleStart,
    lastCoveredDate,
    today.iso,
    lmp.iso,
    dayMarks
  )

  return {
    ok: true,
    lmp,
    today,
    cycleLength,
    periodDays,
    daysSinceLmp,
    projectedCyclesElapsed,
    currentCycleStart,
    dayOfCycle,
    daysUntilNextPeriod,
    daysUntilNextOvulation,
    nextOvulationDate,
    nextPeriodDate: currentCycle.nextPeriodDate,
    todayStatus,
    isTodayPeriod,
    isTodayFertile,
    isTodayOvulation,
    forecast,
    months,
  }
}

export { getTodayISO, getWeekdayLabel }
