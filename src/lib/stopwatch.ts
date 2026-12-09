export interface LapRecord {
  lapNumber: number
  lapTimeMs: number
  totalTimeMs: number
}

export interface StopwatchState {
  elapsedBeforeRunMs: number
  startedAtMs: number | null
  laps: LapRecord[]
}

export interface StopwatchTimeParts {
  hours: string
  minutes: string
  seconds: string
  centiseconds: string
  showHours: boolean
  formatted: string
}

export interface LapAnalysis {
  fastestLapNumber: number | null
  slowestLapNumber: number | null
  fastestLapNumbers: number[]
  slowestLapNumbers: number[]
  minLapMs: number | null
  maxLapMs: number | null
  averageLapMs: number | null
}

export interface LapCopyLabels {
  lapHeader: string
  lapTimeHeader: string
  totalTimeHeader: string
  fastestTag: string
  slowestTag: string
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function createStopwatchState(): StopwatchState {
  return {
    elapsedBeforeRunMs: 0,
    startedAtMs: null,
    laps: [],
  }
}

export function isStopwatchRunning(state: StopwatchState): boolean {
  return state.startedAtMs !== null
}

export function getElapsedMs(state: StopwatchState, nowMs: number): number {
  const base = Number.isFinite(state.elapsedBeforeRunMs) ? Math.max(0, state.elapsedBeforeRunMs) : 0
  if (state.startedAtMs === null) {
    return base
  }
  const delta = Number.isFinite(nowMs) ? Math.max(0, nowMs - state.startedAtMs) : 0
  return base + delta
}

export function startStopwatch(state: StopwatchState, nowMs: number): StopwatchState {
  if (state.startedAtMs !== null) {
    return state
  }
  return {
    ...state,
    startedAtMs: nowMs,
  }
}

export function pauseStopwatch(state: StopwatchState, nowMs: number): StopwatchState {
  if (state.startedAtMs === null) {
    return state
  }
  return {
    ...state,
    elapsedBeforeRunMs: getElapsedMs(state, nowMs),
    startedAtMs: null,
  }
}

export function toggleStopwatch(state: StopwatchState, nowMs: number): StopwatchState {
  return state.startedAtMs === null
    ? startStopwatch(state, nowMs)
    : pauseStopwatch(state, nowMs)
}

export function resetStopwatch(): StopwatchState {
  return createStopwatchState()
}

export function recordLap(state: StopwatchState, nowMs: number): StopwatchState {
  const totalTimeMs = getElapsedMs(state, nowMs)
  const prevTotalMs = state.laps.length > 0 ? state.laps[state.laps.length - 1].totalTimeMs : 0
  const lapTimeMs = Math.max(0, totalTimeMs - prevTotalMs)
  const nextLap: LapRecord = {
    lapNumber: state.laps.length + 1,
    lapTimeMs,
    totalTimeMs,
  }
  return {
    ...state,
    laps: [...state.laps, nextLap],
  }
}

export function clearLaps(state: StopwatchState): StopwatchState {
  if (state.laps.length === 0) return state
  return {
    ...state,
    laps: [],
  }
}

export function formatStopwatchParts(ms: number): StopwatchTimeParts {
  const safeMs = Number.isFinite(ms) && ms > 0 ? ms : 0
  // Truncate to 10ms centiseconds first so display components never disagree at boundaries (e.g., 59999ms -> 00:59.99)
  const totalCentiseconds = Math.floor(safeMs / 10)
  const centiseconds = totalCentiseconds % 100
  const totalSeconds = Math.floor(totalCentiseconds / 100)
  const seconds = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const minutes = totalMinutes % 60
  const hours = Math.floor(totalMinutes / 60)

  const showHours = hours > 0
  const hoursStr = pad2(hours)
  const minutesStr = pad2(minutes)
  const secondsStr = pad2(seconds)
  const centisecondsStr = pad2(centiseconds)

  const formatted = showHours
    ? `${hoursStr}:${minutesStr}:${secondsStr}.${centisecondsStr}`
    : `${minutesStr}:${secondsStr}.${centisecondsStr}`

  return {
    hours: hoursStr,
    minutes: minutesStr,
    seconds: secondsStr,
    centiseconds: centisecondsStr,
    showHours,
    formatted,
  }
}

export function formatStopwatchTime(ms: number): string {
  return formatStopwatchParts(ms).formatted
}

export function analyzeLaps(laps: LapRecord[]): LapAnalysis {
  if (laps.length === 0) {
    return {
      fastestLapNumber: null,
      slowestLapNumber: null,
      fastestLapNumbers: [],
      slowestLapNumbers: [],
      minLapMs: null,
      maxLapMs: null,
      averageLapMs: null,
    }
  }

  let minLapMs = laps[0].lapTimeMs
  let maxLapMs = laps[0].lapTimeMs
  let sumLapMs = 0

  for (const lap of laps) {
    if (lap.lapTimeMs < minLapMs) minLapMs = lap.lapTimeMs
    if (lap.lapTimeMs > maxLapMs) maxLapMs = lap.lapTimeMs
    sumLapMs += lap.lapTimeMs
  }

  const averageLapMs = sumLapMs / laps.length

  if (laps.length < 2 || minLapMs === maxLapMs) {
    return {
      fastestLapNumber: null,
      slowestLapNumber: null,
      fastestLapNumbers: [],
      slowestLapNumbers: [],
      minLapMs,
      maxLapMs,
      averageLapMs,
    }
  }

  const fastestLapNumbers = laps
    .filter(lap => lap.lapTimeMs === minLapMs)
    .map(lap => lap.lapNumber)
  const slowestLapNumbers = laps
    .filter(lap => lap.lapTimeMs === maxLapMs)
    .map(lap => lap.lapNumber)

  return {
    fastestLapNumber: fastestLapNumbers[0] ?? null,
    slowestLapNumber: slowestLapNumbers[0] ?? null,
    fastestLapNumbers,
    slowestLapNumbers,
    minLapMs,
    maxLapMs,
    averageLapMs,
  }
}

export function formatLapsText(
  laps: LapRecord[],
  labels: LapCopyLabels,
  newestFirst = true
): string {
  if (laps.length === 0) return ''
  const analysis = analyzeLaps(laps)
  const fastestSet = new Set(analysis.fastestLapNumbers)
  const slowestSet = new Set(analysis.slowestLapNumbers)

  const ordered = newestFirst ? [...laps].reverse() : laps
  const header = `${labels.lapHeader}\t${labels.lapTimeHeader}\t${labels.totalTimeHeader}`
  const rows = ordered.map(lap => {
    const tags: string[] = []
    if (fastestSet.has(lap.lapNumber)) tags.push(labels.fastestTag)
    if (slowestSet.has(lap.lapNumber)) tags.push(labels.slowestTag)
    const suffix = tags.length > 0 ? `\t[${tags.join(', ')}]` : ''
    return `#${String(lap.lapNumber).padStart(2, '0')}\t${formatStopwatchTime(lap.lapTimeMs)}\t${formatStopwatchTime(lap.totalTimeMs)}${suffix}`
  })

  return [header, ...rows].join('\n')
}
