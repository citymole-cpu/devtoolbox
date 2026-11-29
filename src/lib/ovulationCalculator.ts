import type { Language } from './i18n'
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
export const MAX_CYCLE_LENGTH = 45
export const LUTEAL_PHASE_DAYS = 14
export const FERTILE_DAYS_BEFORE_OVULATION = 5
export const FERTILE_DAYS_AFTER_OVULATION = 1
export const DEFAULT_MENSTRUAL_DAYS = 5
export const FORECAST_CYCLE_COUNT = 3
export const TYPICAL_MIN_CYCLE_LENGTH = 24
export const TYPICAL_MAX_CYCLE_LENGTH = 35

const MS_PER_DAY = 86_400_000

export type OvulationErrorCode =
  | 'empty_lmp'
  | 'invalid_lmp'
  | 'lmp_in_future'
  | 'invalid_cycle'

export type CyclePhaseId = 'menstrual' | 'follicular' | 'fertile' | 'luteal'

export interface CyclePhaseInfo {
  id: CyclePhaseId
  startDate: ParsedDate | null
  endDate: ParsedDate | null
  startDay: number | null
  endDay: number | null
  dayCount: number
  isCurrent: boolean
  names: Record<Language, string>
  descriptions: Record<Language, string>
}

export interface CycleForecast {
  cycleNumber: number
  periodStartDate: ParsedDate
  fertileStartDate: ParsedDate
  fertileEndDate: ParsedDate
  ovulationDate: ParsedDate
  nextPeriodDate: ParsedDate
  isCurrentCycle: boolean
}

export interface OvulationResult {
  ok: true
  lmp: ParsedDate
  today: ParsedDate
  cycleLength: number
  daysSinceLmp: number
  projectedCyclesElapsed: number
  currentCycleStart: ParsedDate
  dayOfCycle: number // 1-indexed day within current cycle (1..cycleLength)
  ovulationDate: ParsedDate
  fertileStartDate: ParsedDate
  fertileEndDate: ParsedDate
  nextPeriodDate: ParsedDate
  nextOvulationDate: ParsedDate
  daysUntilNextOvulation: number
  daysUntilNextPeriod: number
  isOvulationToday: boolean
  isInFertileWindow: boolean
  isCycleLengthAtypical: boolean
  currentPhase: CyclePhaseId
  cycleProgressPercent: number
  phases: CyclePhaseInfo[]
  forecast: CycleForecast[]
}

export interface OvulationError {
  ok: false
  error: OvulationErrorCode
}

function addDaysUtc(base: ParsedDate, days: number): ParsedDate {
  return fromUtcMs(base.utcMs + days * MS_PER_DAY)
}

/**
 * Parse flexible user date input (YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD) strictly against calendar validity.
 */
export function parseFlexibleDate(input: string): ParsedDate | null {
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

function buildCycleDates(periodStart: ParsedDate, cycleLength: number) {
  const nextPeriodDate = addDaysUtc(periodStart, cycleLength)
  const ovulationOffset = cycleLength - LUTEAL_PHASE_DAYS
  const ovulationDate = addDaysUtc(periodStart, ovulationOffset)
  const fertileStartDate = addDaysUtc(ovulationDate, -FERTILE_DAYS_BEFORE_OVULATION)
  const fertileEndDate = addDaysUtc(ovulationDate, FERTILE_DAYS_AFTER_OVULATION)

  return {
    periodStartDate: periodStart,
    fertileStartDate,
    fertileEndDate,
    ovulationDate,
    nextPeriodDate,
  }
}

export function calculateOvulation(
  lmpStr: string,
  cycleLength: number = DEFAULT_CYCLE_LENGTH,
  todayStr?: string
): OvulationResult | OvulationError {
  if (!lmpStr.trim()) {
    return { ok: false, error: 'empty_lmp' }
  }

  const lmp = parseFlexibleDate(lmpStr)
  if (!lmp) {
    return { ok: false, error: 'invalid_lmp' }
  }

  if (
    !Number.isFinite(cycleLength) ||
    !Number.isInteger(cycleLength) ||
    cycleLength < MIN_CYCLE_LENGTH ||
    cycleLength > MAX_CYCLE_LENGTH
  ) {
    return { ok: false, error: 'invalid_cycle' }
  }

  const resolvedTodayStr = todayStr?.trim() ? todayStr : getTodayISO()
  const today = parseFlexibleDate(resolvedTodayStr) ?? parseISODate(getTodayISO())!

  if (lmp.utcMs > today.utcMs) {
    return { ok: false, error: 'lmp_in_future' }
  }

  const daysSinceLmp = Math.round((today.utcMs - lmp.utcMs) / MS_PER_DAY)
  const projectedCyclesElapsed = Math.floor(daysSinceLmp / cycleLength)
  const offsetInCycle = daysSinceLmp % cycleLength // 0 .. cycleLength - 1
  const dayOfCycle = offsetInCycle + 1 // 1 .. cycleLength

  const currentCycleStart = addDaysUtc(lmp, projectedCyclesElapsed * cycleLength)
  const currentCycle = buildCycleDates(currentCycleStart, cycleLength)

  const ovulationOffset = cycleLength - LUTEAL_PHASE_DAYS
  const fertileStartOffset = ovulationOffset - FERTILE_DAYS_BEFORE_OVULATION
  const fertileEndOffset = ovulationOffset + FERTILE_DAYS_AFTER_OVULATION

  // Determine current phase (fertile window takes precedence if short cycle overlaps menstrual days)
  let currentPhase: CyclePhaseId
  if (offsetInCycle >= fertileStartOffset && offsetInCycle <= fertileEndOffset) {
    currentPhase = 'fertile'
  } else if (offsetInCycle < DEFAULT_MENSTRUAL_DAYS) {
    currentPhase = 'menstrual'
  } else if (offsetInCycle < fertileStartOffset) {
    currentPhase = 'follicular'
  } else {
    currentPhase = 'luteal'
  }

  const isOvulationToday = offsetInCycle === ovulationOffset
  const isInFertileWindow = currentPhase === 'fertile'

  // Next ovulation date & countdown
  const nextCycleStart = addDaysUtc(currentCycleStart, cycleLength)
  const nextCycle = buildCycleDates(nextCycleStart, cycleLength)
  const nextOvulationDate =
    today.utcMs <= currentCycle.ovulationDate.utcMs
      ? currentCycle.ovulationDate
      : nextCycle.ovulationDate

  const daysUntilNextOvulation = Math.round((nextOvulationDate.utcMs - today.utcMs) / MS_PER_DAY)
  const daysUntilNextPeriod = Math.round(
    (currentCycle.nextPeriodDate.utcMs - today.utcMs) / MS_PER_DAY
  )

  const cycleProgressPercent = Math.min(
    100,
    Math.max(0, Number(((dayOfCycle / cycleLength) * 100).toFixed(1)))
  )

  const isCycleLengthAtypical =
    cycleLength < TYPICAL_MIN_CYCLE_LENGTH || cycleLength > TYPICAL_MAX_CYCLE_LENGTH

  // Build 4 phase summaries for the current cycle
  const menstrualEndOffset = Math.min(DEFAULT_MENSTRUAL_DAYS - 1, fertileStartOffset - 1)
  const hasMenstrual = menstrualEndOffset >= 0
  const follicularStartOffset = menstrualEndOffset + 1
  const follicularEndOffset = fertileStartOffset - 1
  const hasFollicular = follicularStartOffset <= follicularEndOffset
  const lutealStartOffset = fertileEndOffset + 1
  const lutealEndOffset = cycleLength - 1

  const phases: CyclePhaseInfo[] = [
    {
      id: 'menstrual',
      startDate: hasMenstrual ? currentCycleStart : null,
      endDate: hasMenstrual ? addDaysUtc(currentCycleStart, menstrualEndOffset) : null,
      startDay: hasMenstrual ? 1 : null,
      endDay: hasMenstrual ? menstrualEndOffset + 1 : null,
      dayCount: hasMenstrual ? menstrualEndOffset + 1 : 0,
      isCurrent: currentPhase === 'menstrual',
      names: {
        'zh-CN': '月经期',
        'en-US': 'Menstrual Phase',
        'ja-JP': '月経期',
      },
      descriptions: {
        'zh-CN': '子宫内膜脱落出血，受孕概率较低，注意休息与保暖。',
        'en-US': 'Menstrual bleeding occurs; conception probability is low.',
        'ja-JP': '月経が起こる期間です。妊娠の可能性は低い時期です。',
      },
    },
    {
      id: 'follicular',
      startDate: hasFollicular ? addDaysUtc(currentCycleStart, follicularStartOffset) : null,
      endDate: hasFollicular ? addDaysUtc(currentCycleStart, follicularEndOffset) : null,
      startDay: hasFollicular ? follicularStartOffset + 1 : null,
      endDay: hasFollicular ? follicularEndOffset + 1 : null,
      dayCount: hasFollicular ? follicularEndOffset - follicularStartOffset + 1 : 0,
      isCurrent: currentPhase === 'follicular',
      names: {
        'zh-CN': '卵泡期',
        'en-US': 'Follicular Phase',
        'ja-JP': '卵胞期',
      },
      descriptions: {
        'zh-CN': '卵泡逐步发育成熟，雌激素水平上升，逐步接近易孕窗口。',
        'en-US': 'Follicles mature and estrogen rises as your body prepares for ovulation.',
        'ja-JP': '卵胞が発育しエストロゲンが増加して排卵に向けて準備が進みます。',
      },
    },
    {
      id: 'fertile',
      startDate: currentCycle.fertileStartDate,
      endDate: currentCycle.fertileEndDate,
      startDay: fertileStartOffset + 1,
      endDay: fertileEndOffset + 1,
      dayCount: fertileEndOffset - fertileStartOffset + 1,
      isCurrent: currentPhase === 'fertile',
      names: {
        'zh-CN': '易孕期（含排卵日）',
        'en-US': 'Fertile Window (incl. Ovulation)',
        'ja-JP': '妊娠しやすい時期（排卵日含む）',
      },
      descriptions: {
        'zh-CN': '排卵日前 5 天至后 1 天受孕几率最高，备孕可结合排卵试纸提高准确度。',
        'en-US': 'Highest conception chance (5 days before to 1 day after ovulation).',
        'ja-JP': '排卵日の5日前〜1日後が最も妊娠しやすい期間です。排卵検査薬の併用も有効です。',
      },
    },
    {
      id: 'luteal',
      startDate: addDaysUtc(currentCycleStart, lutealStartOffset),
      endDate: addDaysUtc(currentCycleStart, lutealEndOffset),
      startDay: lutealStartOffset + 1,
      endDay: lutealEndOffset + 1,
      dayCount: lutealEndOffset - lutealStartOffset + 1,
      isCurrent: currentPhase === 'luteal',
      names: {
        'zh-CN': '黄体期',
        'en-US': 'Luteal Phase',
        'ja-JP': '黄体期',
      },
      descriptions: {
        'zh-CN': '排卵后黄体分泌孕激素，若未受孕将在本阶段结束后迎来下次月经。',
        'en-US': 'Progesterone rises after ovulation; next period follows if implantation does not occur.',
        'ja-JP': '排卵後に黄体ホルモンが増加し、妊娠が成立しない場合は次の月経を迎えます。',
      },
    },
  ]

  // Build 3-cycle forecast starting from current cycle
  const forecast: CycleForecast[] = Array.from({ length: FORECAST_CYCLE_COUNT }, (_, idx) => {
    const start = addDaysUtc(currentCycleStart, idx * cycleLength)
    const dates = buildCycleDates(start, cycleLength)
    return {
      cycleNumber: idx + 1,
      ...dates,
      isCurrentCycle: idx === 0,
    }
  })

  return {
    ok: true,
    lmp,
    today,
    cycleLength,
    daysSinceLmp,
    projectedCyclesElapsed,
    currentCycleStart,
    dayOfCycle,
    ovulationDate: currentCycle.ovulationDate,
    fertileStartDate: currentCycle.fertileStartDate,
    fertileEndDate: currentCycle.fertileEndDate,
    nextPeriodDate: currentCycle.nextPeriodDate,
    nextOvulationDate,
    daysUntilNextOvulation,
    daysUntilNextPeriod,
    isOvulationToday,
    isInFertileWindow,
    isCycleLengthAtypical,
    currentPhase,
    cycleProgressPercent,
    phases,
    forecast,
  }
}

export { getTodayISO, getWeekdayLabel }
