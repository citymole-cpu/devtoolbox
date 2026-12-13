export const MINUTES_PER_DAY = 1440
export const SCHEDULE_DAYS_COUNT = 7
export const DEFAULT_EATING_START_TIME = '12:00'
export const DEFAULT_FIVE_TWO_DAYS: readonly [number, number] = [1, 4] // Monday, Thursday

export type FastingProtocolId = '16_8' | '18_6' | '20_4' | 'omad' | '5_2'

export type FastingPhase = 'eating' | 'fasting'

export type MetabolicStage = 'fed' | 'early_fasting' | 'fat_burning' | 'deep_fasting'

export type FastingErrorCode =
  | 'invalid_protocol'
  | 'empty_eating_start_time'
  | 'invalid_eating_start_time'
  | 'empty_current_time'
  | 'invalid_current_time'
  | 'invalid_reference_date'
  | 'invalid_five_two_days'

export interface ParsedClockTime {
  hours: number
  minutes: number
  totalMinutes: number
  formatted: string
}

export interface FastingProtocolInfo {
  id: FastingProtocolId
  label: string
  kind: 'daily' | 'weekly'
  fastingHours: number
  eatingHours: number
  eatingDaysPerWeek: number
  fastingDaysPerWeek: number
  restrictedKcalFemale?: number
  restrictedKcalMale?: number
}

export const FASTING_PROTOCOLS: Record<FastingProtocolId, FastingProtocolInfo> = {
  '16_8': {
    id: '16_8',
    label: '16:8',
    kind: 'daily',
    fastingHours: 16,
    eatingHours: 8,
    eatingDaysPerWeek: 7,
    fastingDaysPerWeek: 0,
  },
  '18_6': {
    id: '18_6',
    label: '18:6',
    kind: 'daily',
    fastingHours: 18,
    eatingHours: 6,
    eatingDaysPerWeek: 7,
    fastingDaysPerWeek: 0,
  },
  '20_4': {
    id: '20_4',
    label: '20:4',
    kind: 'daily',
    fastingHours: 20,
    eatingHours: 4,
    eatingDaysPerWeek: 7,
    fastingDaysPerWeek: 0,
  },
  omad: {
    id: 'omad',
    label: 'OMAD 23:1',
    kind: 'daily',
    fastingHours: 23,
    eatingHours: 1,
    eatingDaysPerWeek: 7,
    fastingDaysPerWeek: 0,
  },
  '5_2': {
    id: '5_2',
    label: '5:2',
    kind: 'weekly',
    fastingHours: 0,
    eatingHours: 24,
    eatingDaysPerWeek: 5,
    fastingDaysPerWeek: 2,
    restrictedKcalFemale: 500,
    restrictedKcalMale: 600,
  },
}

export const FASTING_PROTOCOL_ORDER: readonly FastingProtocolId[] = [
  '16_8',
  '18_6',
  '20_4',
  'omad',
  '5_2',
] as const

export interface FastingInput {
  protocol: string
  eatingStartTime: string
  currentTime?: string
  referenceDate?: string
  fiveTwoDays?: readonly number[]
  now?: Date
}

export interface FastingDaySchedule {
  dayIndex: number
  dateStr: string
  weekday: number
  isToday: boolean
  dayType: 'daily_trf' | 'regular' | 'restricted'
  eatingStart: string
  eatingEnd: string
  eatingEndNextDay: boolean
  eatingCrossesMidnight: boolean
  fastingStart: string
  fastingEnd: string
  fastingEndNextDay: boolean
  fastingCrossesMidnight: boolean
  eatingHours: number
  fastingHours: number
}

export interface FastingData {
  protocol: FastingProtocolInfo
  eatingStart: ParsedClockTime
  eatingEnd: ParsedClockTime
  eatingEndDayOffset: 0 | 1
  eatingCrossesMidnight: boolean
  fastingStart: ParsedClockTime
  fastingEnd: ParsedClockTime
  fastingEndDayOffset: 0 | 1
  fastingCrossesMidnight: boolean
  currentTime: ParsedClockTime
  referenceDate: string
  currentPhase: FastingPhase
  nextPhase: FastingPhase
  phaseDurationMinutes: number
  elapsedMinutesInPhase: number
  remainingMinutesToNextPhase: number
  phaseProgressPct: number
  nextTransitionTime: ParsedClockTime
  nextTransitionDayOffset: 0 | 1
  fiveTwoDays: readonly [number, number]
  todayFiveTwoType: 'regular' | 'restricted' | null
  hoursSinceEatingEnded: number | null
  metabolicStage: MetabolicStage | null
  schedule7Days: readonly FastingDaySchedule[]
}

export type FastingResult =
  | { ok: true; data: FastingData }
  | { ok: false; error: FastingErrorCode }

function padTwo(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatMinutesAsHHMM(totalMinutes: number): ParsedClockTime {
  const wrapped = ((totalMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const hours = Math.floor(wrapped / 60)
  const minutes = wrapped % 60
  return {
    hours,
    minutes,
    totalMinutes: wrapped,
    formatted: `${padTwo(hours)}:${padTwo(minutes)}`,
  }
}

export function parseTimeHHMM(raw: string): ParsedClockTime | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null
  }
  return {
    hours,
    minutes,
    totalMinutes: hours * 60 + minutes,
    formatted: `${padTwo(hours)}:${padTwo(minutes)}`,
  }
}

export function getCurrentTimeHHMM(now: Date = new Date()): string {
  return `${padTwo(now.getHours())}:${padTwo(now.getMinutes())}`
}

export function formatLocalDateYYYYMMDD(date: Date = new Date()): string {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`
}

export function parseDateYYYYMMDD(raw: string): { year: number; month: number; day: number; formatted: string } | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null
  }
  const probe = new Date(year, month - 1, day)
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null
  }
  return {
    year,
    month,
    day,
    formatted: `${year}-${padTwo(month)}-${padTwo(day)}`,
  }
}

function addDaysToParsedDate(
  base: { year: number; month: number; day: number },
  offset: number
): { dateStr: string; weekday: number } {
  const d = new Date(base.year, base.month - 1, base.day + offset)
  return {
    dateStr: formatLocalDateYYYYMMDD(d),
    weekday: d.getDay(),
  }
}

export function isFastingProtocolId(value: string): value is FastingProtocolId {
  return value === '16_8' || value === '18_6' || value === '20_4' || value === 'omad' || value === '5_2'
}

export function splitDurationMinutes(totalMinutes: number): { hours: number; minutes: number } {
  const safe = Math.max(0, Math.round(totalMinutes))
  return {
    hours: Math.floor(safe / 60),
    minutes: safe % 60,
  }
}

function getMetabolicStage(phase: FastingPhase, elapsedMinutesInFasting: number): MetabolicStage {
  if (phase === 'eating') return 'fed'
  const hours = elapsedMinutesInFasting / 60
  if (hours < 4) return 'fed'
  if (hours < 12) return 'early_fasting'
  if (hours < 18) return 'fat_burning'
  return 'deep_fasting'
}

function validateFiveTwoDays(rawDays?: readonly number[]): readonly [number, number] | null {
  if (rawDays === undefined) return DEFAULT_FIVE_TWO_DAYS
  if (!Array.isArray(rawDays) || rawDays.length !== 2) return null
  const [a, b] = rawDays
  if (
    !Number.isInteger(a) ||
    !Number.isInteger(b) ||
    a < 0 ||
    a > 6 ||
    b < 0 ||
    b > 6 ||
    a === b
  ) {
    return null
  }
  return a < b ? [a, b] : [b, a]
}

export function calculateIntermittentFasting(input: FastingInput): FastingResult {
  if (!isFastingProtocolId(input.protocol)) {
    return { ok: false, error: 'invalid_protocol' }
  }
  const protocol = FASTING_PROTOCOLS[input.protocol]

  if (typeof input.eatingStartTime !== 'string' || !input.eatingStartTime.trim()) {
    return { ok: false, error: 'empty_eating_start_time' }
  }
  const eatingStart = parseTimeHHMM(input.eatingStartTime)
  if (!eatingStart) {
    return { ok: false, error: 'invalid_eating_start_time' }
  }

  const now = input.now ?? new Date()

  let currentTime: ParsedClockTime
  if (input.currentTime !== undefined) {
    if (typeof input.currentTime !== 'string' || !input.currentTime.trim()) {
      return { ok: false, error: 'empty_current_time' }
    }
    const parsed = parseTimeHHMM(input.currentTime)
    if (!parsed) {
      return { ok: false, error: 'invalid_current_time' }
    }
    currentTime = parsed
  } else {
    currentTime = parseTimeHHMM(getCurrentTimeHHMM(now))!
  }

  const baseDateStr =
    input.referenceDate !== undefined ? input.referenceDate : formatLocalDateYYYYMMDD(now)
  const parsedDate = parseDateYYYYMMDD(baseDateStr)
  if (!parsedDate) {
    return { ok: false, error: 'invalid_reference_date' }
  }

  const fiveTwoDays = validateFiveTwoDays(input.fiveTwoDays)
  if (!fiveTwoDays) {
    return { ok: false, error: 'invalid_five_two_days' }
  }

  if (protocol.kind === 'weekly') {
    const eatingEnd = formatMinutesAsHHMM(eatingStart.totalMinutes + 8 * 60)
    const schedule7Days: FastingDaySchedule[] = []
    for (let i = 0; i < SCHEDULE_DAYS_COUNT; i++) {
      const { dateStr, weekday } = addDaysToParsedDate(parsedDate, i)
      const isRestricted = fiveTwoDays.includes(weekday)
      schedule7Days.push({
        dayIndex: i,
        dateStr,
        weekday,
        isToday: i === 0,
        dayType: isRestricted ? 'restricted' : 'regular',
        eatingStart: '00:00',
        eatingEnd: '00:00',
        eatingEndNextDay: true,
        eatingCrossesMidnight: false,
        fastingStart: '00:00',
        fastingEnd: '00:00',
        fastingEndNextDay: true,
        fastingCrossesMidnight: false,
        eatingHours: isRestricted ? 0 : 24,
        fastingHours: isRestricted ? 24 : 0,
      })
    }

    const todayRestricted = schedule7Days[0].dayType === 'restricted'
    const currentPhase: FastingPhase = todayRestricted ? 'fasting' : 'eating'
    const nextDayRestricted = schedule7Days[1].dayType === 'restricted'
    const nextPhase: FastingPhase = nextDayRestricted ? 'fasting' : 'eating'
    const elapsedMinutesInPhase = currentTime.totalMinutes
    const remainingMinutesToNextPhase = MINUTES_PER_DAY - currentTime.totalMinutes
    const phaseProgressPct = Math.round((elapsedMinutesInPhase / MINUTES_PER_DAY) * 1000) / 10
    const nextTransitionTime = formatMinutesAsHHMM(0)

    return {
      ok: true,
      data: {
        protocol,
        eatingStart,
        eatingEnd,
        eatingEndDayOffset: eatingStart.totalMinutes + 8 * 60 >= MINUTES_PER_DAY ? 1 : 0,
        eatingCrossesMidnight: eatingStart.totalMinutes + 8 * 60 > MINUTES_PER_DAY,
        fastingStart: eatingEnd,
        fastingEnd: eatingStart,
        fastingEndDayOffset: 1,
        fastingCrossesMidnight: false,
        currentTime,
        referenceDate: parsedDate.formatted,
        currentPhase,
        nextPhase,
        phaseDurationMinutes: MINUTES_PER_DAY,
        elapsedMinutesInPhase,
        remainingMinutesToNextPhase,
        phaseProgressPct,
        nextTransitionTime,
        nextTransitionDayOffset: 1,
        fiveTwoDays,
        todayFiveTwoType: todayRestricted ? 'restricted' : 'regular',
        hoursSinceEatingEnded: null,
        metabolicStage: null,
        schedule7Days,
      },
    }
  }

  // Daily Time-Restricted Feeding (16:8, 18:6, 20:4, OMAD 23:1)
  const eatingDurationMinutes = protocol.eatingHours * 60
  const fastingDurationMinutes = protocol.fastingHours * 60

  const rawEatingEnd = eatingStart.totalMinutes + eatingDurationMinutes
  const eatingEnd = formatMinutesAsHHMM(rawEatingEnd)
  const eatingEndDayOffset: 0 | 1 = rawEatingEnd >= MINUTES_PER_DAY ? 1 : 0
  const eatingCrossesMidnight = rawEatingEnd > MINUTES_PER_DAY

  const fastingStart = eatingEnd
  const fastingEnd = eatingStart
  const rawFastingEnd = fastingStart.totalMinutes + fastingDurationMinutes
  const fastingEndDayOffset: 0 | 1 = rawFastingEnd >= MINUTES_PER_DAY ? 1 : 0
  const fastingCrossesMidnight = rawFastingEnd > MINUTES_PER_DAY

  // Modular elapsed minutes from eating window start in [0, 1439]
  const elapsedFromEatingStart =
    (currentTime.totalMinutes - eatingStart.totalMinutes + MINUTES_PER_DAY) % MINUTES_PER_DAY

  let currentPhase: FastingPhase
  let nextPhase: FastingPhase
  let phaseDurationMinutes: number
  let elapsedMinutesInPhase: number
  let remainingMinutesToNextPhase: number
  let nextTransitionTime: ParsedClockTime

  if (elapsedFromEatingStart < eatingDurationMinutes) {
    currentPhase = 'eating'
    nextPhase = 'fasting'
    phaseDurationMinutes = eatingDurationMinutes
    elapsedMinutesInPhase = elapsedFromEatingStart
    remainingMinutesToNextPhase = eatingDurationMinutes - elapsedFromEatingStart
    nextTransitionTime = eatingEnd
  } else {
    currentPhase = 'fasting'
    nextPhase = 'eating'
    phaseDurationMinutes = fastingDurationMinutes
    elapsedMinutesInPhase = elapsedFromEatingStart - eatingDurationMinutes
    remainingMinutesToNextPhase = MINUTES_PER_DAY - elapsedFromEatingStart
    nextTransitionTime = eatingStart
  }

  const phaseProgressPct = Math.round((elapsedMinutesInPhase / phaseDurationMinutes) * 1000) / 10
  const nextTransitionDayOffset: 0 | 1 =
    currentTime.totalMinutes + remainingMinutesToNextPhase >= MINUTES_PER_DAY ? 1 : 0

  const hoursSinceEatingEnded =
    currentPhase === 'fasting' ? Math.round((elapsedMinutesInPhase / 60) * 10) / 10 : 0
  const metabolicStage = getMetabolicStage(
    currentPhase,
    currentPhase === 'fasting' ? elapsedMinutesInPhase : 0
  )

  const schedule7Days: FastingDaySchedule[] = []
  for (let i = 0; i < SCHEDULE_DAYS_COUNT; i++) {
    const { dateStr, weekday } = addDaysToParsedDate(parsedDate, i)
    schedule7Days.push({
      dayIndex: i,
      dateStr,
      weekday,
      isToday: i === 0,
      dayType: 'daily_trf',
      eatingStart: eatingStart.formatted,
      eatingEnd: eatingEnd.formatted,
      eatingEndNextDay: eatingEndDayOffset === 1,
      eatingCrossesMidnight,
      fastingStart: fastingStart.formatted,
      fastingEnd: fastingEnd.formatted,
      fastingEndNextDay: fastingEndDayOffset === 1,
      fastingCrossesMidnight,
      eatingHours: protocol.eatingHours,
      fastingHours: protocol.fastingHours,
    })
  }

  return {
    ok: true,
    data: {
      protocol,
      eatingStart,
      eatingEnd,
      eatingEndDayOffset,
      eatingCrossesMidnight,
      fastingStart,
      fastingEnd,
      fastingEndDayOffset,
      fastingCrossesMidnight,
      currentTime,
      referenceDate: parsedDate.formatted,
      currentPhase,
      nextPhase,
      phaseDurationMinutes,
      elapsedMinutesInPhase,
      remainingMinutesToNextPhase,
      phaseProgressPct,
      nextTransitionTime,
      nextTransitionDayOffset,
      fiveTwoDays,
      todayFiveTwoType: null,
      hoursSinceEatingEnded,
      metabolicStage,
      schedule7Days,
    },
  }
}
