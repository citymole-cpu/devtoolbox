export type RunningPaceMode = 'pace_to_time' | 'time_to_pace' | 'pace_speed'

export type PaceSpeedDirection = 'pace_to_speed' | 'speed_to_pace'

export type RunningPaceErrorCode =
  | 'invalid_pace'
  | 'invalid_distance'
  | 'invalid_time'
  | 'invalid_speed'

export const MIN_DISTANCE_KM = 0.1
export const MAX_DISTANCE_KM = 500
export const MIN_PACE_SECONDS = 60 // 1'00"/km (60 km/h)
export const MAX_PACE_SECONDS = 1800 // 30'00"/km (2 km/h)
export const MIN_SPEED_KMH = 2 // 30'00"/km
export const MAX_SPEED_KMH = 60 // 1'00"/km
export const MIN_TOTAL_TIME_SECONDS = 1
export const MAX_TOTAL_TIME_SECONDS = 360000 // 100 hours
export const MAX_SPLIT_KM = 10

export type DistancePresetId = '5k' | '10k' | 'half_marathon' | 'marathon'

export interface DistancePreset {
  id: DistancePresetId
  distanceKm: number
}

export const DISTANCE_PRESETS: readonly DistancePreset[] = [
  { id: '5k', distanceKm: 5 },
  { id: '10k', distanceKm: 10 },
  { id: 'half_marathon', distanceKm: 21.0975 },
  { id: 'marathon', distanceKm: 42.195 },
] as const

export type PaceZoneId = 'easy' | 'aerobic' | 'race' | 'interval'

export interface PaceZoneDefinition {
  id: PaceZoneId
  minPaceSeconds: number
  maxPaceSeconds: number
  minSpeedKmh: number
  maxSpeedKmh: number
}

export const PACE_ZONES: readonly PaceZoneDefinition[] = [
  {
    id: 'easy',
    minPaceSeconds: 390, // 6'30"/km
    maxPaceSeconds: 480, // 8'00"/km
    minSpeedKmh: 7.5,
    maxSpeedKmh: 9.23,
  },
  {
    id: 'aerobic',
    minPaceSeconds: 315, // 5'15"/km
    maxPaceSeconds: 390, // 6'30"/km
    minSpeedKmh: 9.23,
    maxSpeedKmh: 11.43,
  },
  {
    id: 'race',
    minPaceSeconds: 255, // 4'15"/km
    maxPaceSeconds: 315, // 5'15"/km
    minSpeedKmh: 11.43,
    maxSpeedKmh: 14.12,
  },
  {
    id: 'interval',
    minPaceSeconds: 180, // 3'00"/km
    maxPaceSeconds: 255, // 4'15"/km
    minSpeedKmh: 14.12,
    maxSpeedKmh: 20.0,
  },
] as const

export const QUICK_PACE_REFERENCE_SECONDS: readonly number[] = [
  210, // 3:30
  240, // 4:00
  270, // 4:30
  300, // 5:00
  330, // 5:30
  360, // 6:00
  390, // 6:30
  420, // 7:00
  480, // 8:00
] as const

export interface SplitRow {
  kmLabel: string
  distanceKm: number
  cumulativeSeconds: number
  formattedTime: string
}

export interface RaceProjectionRow {
  id: DistancePresetId
  distanceKm: number
  totalSeconds: number
  formattedTime: string
}

export interface RunningPaceData {
  mode: RunningPaceMode
  distanceKm: number
  paceSecondsPerKm: number
  paceMinutes: number
  paceSeconds: number
  formattedPace: string
  speedKmh: number
  totalTimeSeconds: number
  formattedTotalTime: string
  timeHours: number
  timeMinutes: number
  timeSeconds: number
  splits: SplitRow[]
  raceProjections: RaceProjectionRow[]
  zoneId: PaceZoneId | 'extreme_fast' | 'extreme_slow'
}

export type RunningPaceResult =
  | { ok: true; data: RunningPaceData }
  | { ok: false; error: RunningPaceErrorCode }

export interface RunningPaceRawInput {
  mode: RunningPaceMode
  paceMinutes: string
  paceSeconds: string
  distanceKm: string
  timeHours: string
  timeMinutes: string
  timeSeconds: string
  speedKmh: string
  paceSpeedDirection: PaceSpeedDirection
}

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (!trimmed) return Number.NaN
  return Number(trimmed)
}

function parseNonNegativeInt(raw: string): number {
  const n = parseStrictNumber(raw)
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
    return Number.NaN
  }
  return n
}

export function formatDurationHMS(totalSeconds: number): string {
  const rounded = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(rounded / 3600)
  const minutes = Math.floor((rounded % 3600) / 60)
  const seconds = rounded % 60
  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':')
}

export function decomposeDurationHMS(totalSeconds: number): {
  hours: number
  minutes: number
  seconds: number
} {
  const rounded = Math.max(0, Math.round(totalSeconds))
  return {
    hours: Math.floor(rounded / 3600),
    minutes: Math.floor((rounded % 3600) / 60),
    seconds: rounded % 60,
  }
}

export function formatPaceMinSec(paceSecondsPerKm: number): {
  minutes: number
  seconds: number
  formatted: string
} {
  const rounded = Math.max(0, Math.round(paceSecondsPerKm))
  const minutes = Math.floor(rounded / 60)
  const seconds = rounded % 60
  const formatted = `${minutes}'${String(seconds).padStart(2, '0')}"/km`
  return { minutes, seconds, formatted }
}

export function classifyPaceZone(
  paceSecondsPerKm: number
): PaceZoneId | 'extreme_fast' | 'extreme_slow' {
  if (paceSecondsPerKm < 180) return 'extreme_fast'
  if (paceSecondsPerKm <= 255) return 'interval'
  if (paceSecondsPerKm <= 315) return 'race'
  if (paceSecondsPerKm <= 390) return 'aerobic'
  if (paceSecondsPerKm <= 480) return 'easy'
  return 'extreme_slow'
}

export function buildSplits(
  paceSecondsPerKm: number,
  distanceKm: number,
  maxKm: number = MAX_SPLIT_KM
): SplitRow[] {
  const rows: SplitRow[] = []
  const wholeLimit = Math.min(maxKm, Math.floor(distanceKm + 1e-9))

  for (let km = 1; km <= wholeLimit; km++) {
    const cumulativeSeconds = paceSecondsPerKm * km
    rows.push({
      kmLabel: String(km),
      distanceKm: km,
      cumulativeSeconds,
      formattedTime: formatDurationHMS(cumulativeSeconds),
    })
  }

  if (distanceKm < maxKm && distanceKm - wholeLimit > 1e-4) {
    const cumulativeSeconds = paceSecondsPerKm * distanceKm
    rows.push({
      kmLabel: Number(distanceKm.toFixed(4)).toString(),
      distanceKm,
      cumulativeSeconds,
      formattedTime: formatDurationHMS(cumulativeSeconds),
    })
  }

  return rows
}

export function buildRaceProjections(
  paceSecondsPerKm: number
): RaceProjectionRow[] {
  return DISTANCE_PRESETS.map(preset => {
    const totalSeconds = paceSecondsPerKm * preset.distanceKm
    return {
      id: preset.id,
      distanceKm: preset.distanceKm,
      totalSeconds,
      formattedTime: formatDurationHMS(totalSeconds),
    }
  })
}

function buildSuccessData(
  mode: RunningPaceMode,
  distanceKm: number,
  paceSecondsPerKm: number,
  totalTimeSeconds: number
): RunningPaceData {
  const speedKmh = Number((3600 / paceSecondsPerKm).toFixed(2))
  const paceFmt = formatPaceMinSec(paceSecondsPerKm)
  const hms = decomposeDurationHMS(totalTimeSeconds)

  return {
    mode,
    distanceKm: Number(distanceKm.toFixed(4)),
    paceSecondsPerKm: Number(paceSecondsPerKm.toFixed(2)),
    paceMinutes: paceFmt.minutes,
    paceSeconds: paceFmt.seconds,
    formattedPace: paceFmt.formatted,
    speedKmh,
    totalTimeSeconds: Number(totalTimeSeconds.toFixed(2)),
    formattedTotalTime: formatDurationHMS(totalTimeSeconds),
    timeHours: hms.hours,
    timeMinutes: hms.minutes,
    timeSeconds: hms.seconds,
    splits: buildSplits(
      paceSecondsPerKm,
      mode === 'pace_speed' ? MAX_SPLIT_KM : distanceKm
    ),
    raceProjections: buildRaceProjections(paceSecondsPerKm),
    zoneId: classifyPaceZone(paceSecondsPerKm),
  }
}

function validatePaceInputs(
  minutesRaw: string,
  secondsRaw: string
): number | null {
  const mins = parseNonNegativeInt(minutesRaw)
  const secs = parseNonNegativeInt(secondsRaw)
  if (Number.isNaN(mins) || Number.isNaN(secs) || secs >= 60) {
    return null
  }
  const total = mins * 60 + secs
  if (total < MIN_PACE_SECONDS || total > MAX_PACE_SECONDS) {
    return null
  }
  return total
}

function validateDistanceInput(distanceRaw: string): number | null {
  const dist = parseStrictNumber(distanceRaw)
  if (
    !Number.isFinite(dist) ||
    dist < MIN_DISTANCE_KM ||
    dist > MAX_DISTANCE_KM
  ) {
    return null
  }
  return dist
}

export function calculateRunningPace(
  raw: RunningPaceRawInput
): RunningPaceResult {
  if (raw.mode === 'pace_to_time') {
    const paceSecondsPerKm = validatePaceInputs(raw.paceMinutes, raw.paceSeconds)
    if (paceSecondsPerKm === null) {
      return { ok: false, error: 'invalid_pace' }
    }
    const distanceKm = validateDistanceInput(raw.distanceKm)
    if (distanceKm === null) {
      return { ok: false, error: 'invalid_distance' }
    }
    const totalTimeSeconds = paceSecondsPerKm * distanceKm
    return {
      ok: true,
      data: buildSuccessData(
        raw.mode,
        distanceKm,
        paceSecondsPerKm,
        totalTimeSeconds
      ),
    }
  }

  if (raw.mode === 'time_to_pace') {
    const distanceKm = validateDistanceInput(raw.distanceKm)
    if (distanceKm === null) {
      return { ok: false, error: 'invalid_distance' }
    }
    const hours = parseNonNegativeInt(raw.timeHours)
    const minutes = parseNonNegativeInt(raw.timeMinutes)
    const seconds = parseNonNegativeInt(raw.timeSeconds)
    if (
      Number.isNaN(hours) ||
      Number.isNaN(minutes) ||
      Number.isNaN(seconds) ||
      minutes >= 60 ||
      seconds >= 60
    ) {
      return { ok: false, error: 'invalid_time' }
    }
    const totalTimeSeconds = hours * 3600 + minutes * 60 + seconds
    if (
      totalTimeSeconds < MIN_TOTAL_TIME_SECONDS ||
      totalTimeSeconds > MAX_TOTAL_TIME_SECONDS
    ) {
      return { ok: false, error: 'invalid_time' }
    }
    const paceSecondsPerKm = totalTimeSeconds / distanceKm
    if (
      paceSecondsPerKm < MIN_PACE_SECONDS ||
      paceSecondsPerKm > MAX_PACE_SECONDS
    ) {
      return { ok: false, error: 'invalid_pace' }
    }
    return {
      ok: true,
      data: buildSuccessData(
        raw.mode,
        distanceKm,
        paceSecondsPerKm,
        totalTimeSeconds
      ),
    }
  }

  // pace_speed mode
  if (raw.paceSpeedDirection === 'pace_to_speed') {
    const paceSecondsPerKm = validatePaceInputs(raw.paceMinutes, raw.paceSeconds)
    if (paceSecondsPerKm === null) {
      return { ok: false, error: 'invalid_pace' }
    }
    const defaultDistance = 10
    return {
      ok: true,
      data: buildSuccessData(
        raw.mode,
        defaultDistance,
        paceSecondsPerKm,
        paceSecondsPerKm * defaultDistance
      ),
    }
  }

  const speedKmh = parseStrictNumber(raw.speedKmh)
  if (
    !Number.isFinite(speedKmh) ||
    speedKmh < MIN_SPEED_KMH ||
    speedKmh > MAX_SPEED_KMH
  ) {
    return { ok: false, error: 'invalid_speed' }
  }
  const paceSecondsPerKm = 3600 / speedKmh
  const defaultDistance = 10
  return {
    ok: true,
    data: buildSuccessData(
      raw.mode,
      defaultDistance,
      paceSecondsPerKm,
      paceSecondsPerKm * defaultDistance
    ),
  }
}
