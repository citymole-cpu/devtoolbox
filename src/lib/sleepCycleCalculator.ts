export const SLEEP_CYCLE_MINUTES = 90
export const MINUTES_PER_DAY = 1440
export const DEFAULT_WAKE_TIME = '07:00'
export const DEFAULT_FALL_ASLEEP_MINUTES = 15
export const MIN_FALL_ASLEEP_MINUTES = 0
export const MAX_FALL_ASLEEP_MINUTES = 120
export const MIN_CYCLES = 1
export const MAX_CYCLES = 6

export type SleepCalculatorMode = 'wake-time' | 'sleep-now'

export type CycleRangePreset = '4-6' | '3-6' | '1-6'

export type SleepQualityTier = 'recommended' | 'acceptable' | 'short'

export type SleepCalculatorErrorCode = 'invalid_time' | 'invalid_fall_asleep'

export interface ParsedTime {
  hours: number
  minutes: number
  totalMinutes: number
  formatted: string
}

export interface SleepCycleOption {
  cycles: number
  sleepDurationMinutes: number
  sleepDurationHours: number
  totalInBedMinutes: number
  targetTime: ParsedTime
  sleepStartTime: ParsedTime
  wakeUpTime: ParsedTime
  dayOffset: number
  tier: SleepQualityTier
  isRecommended: boolean
}

export interface SleepCalculatorResult {
  ok: true
  mode: SleepCalculatorMode
  anchorTime: ParsedTime
  fallAsleepMinutes: number
  preset: CycleRangePreset
  options: SleepCycleOption[]
}

export interface SleepCalculatorError {
  ok: false
  error: SleepCalculatorErrorCode
}

export function padTwo(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatMinutesAsHHMM(totalMinutes: number): ParsedTime {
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

export function parseTimeHHMM(input: string): ParsedTime | null {
  const trimmed = input.trim()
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

export function getSleepQualityTier(cycles: number): SleepQualityTier {
  if (cycles >= 5) return 'recommended'
  if (cycles === 4) return 'acceptable'
  return 'short'
}

export function getCyclesForPreset(
  preset: CycleRangePreset,
  mode: SleepCalculatorMode
): number[] {
  let list: number[]
  switch (preset) {
    case '4-6':
      list = [4, 5, 6]
      break
    case '3-6':
      list = [3, 4, 5, 6]
      break
    case '1-6':
      list = [1, 2, 3, 4, 5, 6]
      break
  }
  // In wake-time mode, show earliest bedtime first (6 -> 4)
  // In sleep-now mode, show earliest wake-up time first (4 -> 6)
  return mode === 'wake-time' ? [...list].reverse() : list
}

export function calculateSleepCycles(
  mode: SleepCalculatorMode,
  timeStr: string,
  fallAsleepMinutes: number = DEFAULT_FALL_ASLEEP_MINUTES,
  preset: CycleRangePreset = '4-6'
): SleepCalculatorResult | SleepCalculatorError {
  const anchorTime = parseTimeHHMM(timeStr)
  if (!anchorTime) {
    return { ok: false, error: 'invalid_time' }
  }

  if (
    !Number.isFinite(fallAsleepMinutes) ||
    !Number.isInteger(fallAsleepMinutes) ||
    fallAsleepMinutes < MIN_FALL_ASLEEP_MINUTES ||
    fallAsleepMinutes > MAX_FALL_ASLEEP_MINUTES
  ) {
    return { ok: false, error: 'invalid_fall_asleep' }
  }

  const cycleCounts = getCyclesForPreset(preset, mode)
  const options: SleepCycleOption[] = cycleCounts.map(cycles => {
    const sleepDurationMinutes = cycles * SLEEP_CYCLE_MINUTES
    const totalInBedMinutes = sleepDurationMinutes + fallAsleepMinutes

    if (mode === 'wake-time') {
      const rawBedtime = anchorTime.totalMinutes - sleepDurationMinutes - fallAsleepMinutes
      const dayOffset = Math.floor(rawBedtime / MINUTES_PER_DAY)
      const bedtime = formatMinutesAsHHMM(rawBedtime)
      const sleepStart = formatMinutesAsHHMM(rawBedtime + fallAsleepMinutes)
      return {
        cycles,
        sleepDurationMinutes,
        sleepDurationHours: sleepDurationMinutes / 60,
        totalInBedMinutes,
        targetTime: bedtime,
        sleepStartTime: sleepStart,
        wakeUpTime: anchorTime,
        dayOffset,
        tier: getSleepQualityTier(cycles),
        isRecommended: cycles === 5 || cycles === 6,
      }
    } else {
      const rawWake = anchorTime.totalMinutes + fallAsleepMinutes + sleepDurationMinutes
      const dayOffset = Math.floor(rawWake / MINUTES_PER_DAY)
      const wakeUp = formatMinutesAsHHMM(rawWake)
      const sleepStart = formatMinutesAsHHMM(anchorTime.totalMinutes + fallAsleepMinutes)
      return {
        cycles,
        sleepDurationMinutes,
        sleepDurationHours: sleepDurationMinutes / 60,
        totalInBedMinutes,
        targetTime: wakeUp,
        sleepStartTime: sleepStart,
        wakeUpTime: wakeUp,
        dayOffset,
        tier: getSleepQualityTier(cycles),
        isRecommended: cycles === 5 || cycles === 6,
      }
    }
  })

  return {
    ok: true,
    mode,
    anchorTime,
    fallAsleepMinutes,
    preset,
    options,
  }
}
