/**
 * Pure client-side helpers for the Vibration Test tool.
 *
 * Uses the W3C Vibration API (`navigator.vibrate`) with strict bounds checking,
 * pattern sanitization, duration/pulse statistics, and compatibility detection.
 * Zero external dependencies, zero storage persistence, zero network calls.
 */

export const MIN_SEGMENT_MS = 1
export const MAX_SEGMENT_MS = 5000
export const MAX_TOTAL_DURATION_MS = 15000
export const MAX_SEGMENTS = 32
export const MAX_HISTORY_ENTRIES = 20

export type PresetId =
  | 'short'
  | 'long'
  | 'double'
  | 'heartbeat'
  | 'triple'
  | 'sos'
  | 'pulse'
  | 'custom'

export interface VibrationPreset {
  id: PresetId
  pattern: number[]
}

export const VIBRATION_PRESETS: readonly VibrationPreset[] = [
  { id: 'short', pattern: [200] },
  { id: 'long', pattern: [800] },
  { id: 'double', pattern: [150, 100, 150] },
  { id: 'heartbeat', pattern: [120, 100, 220, 400, 120, 100, 220] },
  { id: 'triple', pattern: [100, 80, 100, 80, 100] },
  {
    id: 'sos',
    pattern: [
      100, 80, 100, 80, 100, 200,
      300, 80, 300, 80, 300, 200,
      100, 80, 100, 80, 100,
    ],
  },
  { id: 'pulse', pattern: [80, 80, 160, 80, 240, 80, 320] },
] as const

export const DEFAULT_CUSTOM_PATTERN = [200, 100, 300, 100, 200]
export const DEFAULT_CUSTOM_INPUT = DEFAULT_CUSTOM_PATTERN.join(', ')

export interface PatternSegment {
  index: number
  type: 'vibrate' | 'pause'
  durationMs: number
  startMs: number
  endMs: number
}

export interface PatternStats {
  totalDurationMs: number
  vibrateDurationMs: number
  pauseDurationMs: number
  pulseCount: number
  pauseCount: number
  segmentCount: number
  dutyCycle: number
  longestPulseMs: number
  shortestPulseMs: number
  segments: PatternSegment[]
}

export type PatternErrorCode = 'empty' | 'all_invalid' | 'not_array'

export interface PatternValidationResult {
  valid: boolean
  pattern: number[]
  removedCount: number
  clampedCount: number
  truncatedByCount: boolean
  truncatedByDuration: boolean
  invalidTokens: string[]
  error: PatternErrorCode | null
  stats: PatternStats
}

export type UserAgentHint = 'ios' | 'android' | 'desktop' | 'unknown'

export type SupportReasonCode =
  | 'supported'
  | 'no_navigator'
  | 'no_api'
  | 'ios_unsupported'

export interface VibrationSupportInfo {
  supported: boolean
  hasNavigator: boolean
  hasVibrateFn: boolean
  userAgentHint: UserAgentHint
  reasonCode: SupportReasonCode
}

export interface NavigatorLike {
  vibrate?: (pattern: number | number[]) => boolean
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
}

export interface TriggerResult {
  ok: boolean
  supported: boolean
  returnedFalse: boolean
  error: string | null
}

/**
 * Compute total duration, active vibration time, pause time, pulse counts,
 * duty cycle, and segment timeline offsets for a validated vibration pattern.
 *
 * Per the Vibration API specification, even indices (0, 2, 4...) are vibration
 * durations and odd indices (1, 3, 5...) are pause durations in milliseconds.
 */
export function computePatternStats(pattern: readonly number[]): PatternStats {
  let totalDurationMs = 0
  let vibrateDurationMs = 0
  let pauseDurationMs = 0
  let pulseCount = 0
  let pauseCount = 0
  let longestPulseMs = 0
  let shortestPulseMs = Infinity
  const segments: PatternSegment[] = []

  for (let i = 0; i < pattern.length; i++) {
    const raw = pattern[i]
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) continue
    const durationMs = Math.round(raw)
    const isVibrate = i % 2 === 0
    const startMs = totalDurationMs
    const endMs = startMs + durationMs
    totalDurationMs = endMs

    if (isVibrate) {
      vibrateDurationMs += durationMs
      pulseCount += 1
      if (durationMs > longestPulseMs) longestPulseMs = durationMs
      if (durationMs < shortestPulseMs) shortestPulseMs = durationMs
    } else {
      pauseDurationMs += durationMs
      pauseCount += 1
    }

    segments.push({
      index: i,
      type: isVibrate ? 'vibrate' : 'pause',
      durationMs,
      startMs,
      endMs,
    })
  }

  return {
    totalDurationMs,
    vibrateDurationMs,
    pauseDurationMs,
    pulseCount,
    pauseCount,
    segmentCount: segments.length,
    dutyCycle: totalDurationMs > 0 ? vibrateDurationMs / totalDurationMs : 0,
    longestPulseMs,
    shortestPulseMs: pulseCount > 0 ? shortestPulseMs : 0,
    segments,
  }
}

export interface ValidateOptions {
  minSegmentMs?: number
  maxSegmentMs?: number
  maxTotalDurationMs?: number
  maxSegments?: number
}

function emptyStats(): PatternStats {
  return computePatternStats([])
}

/**
 * Validate and sanitize a numeric vibration sequence.
 *
 * - Drops NaN, Infinity, -Infinity, non-numeric, zero, and negative entries.
 * - Rounds valid positive values to integer milliseconds and clamps each segment
 *   to [minSegmentMs, maxSegmentMs].
 * - Truncates excess segments beyond maxSegments.
 * - Enforces maxTotalDurationMs by trimming the segment that crosses the cap and
 *   dropping subsequent segments.
 */
export function validatePattern(
  input: unknown,
  options: ValidateOptions = {},
): PatternValidationResult {
  const minSegmentMs = Math.max(1, Math.round(options.minSegmentMs ?? MIN_SEGMENT_MS))
  const maxSegmentMs = Math.max(minSegmentMs, Math.round(options.maxSegmentMs ?? MAX_SEGMENT_MS))
  const maxTotalDurationMs = Math.max(
    minSegmentMs,
    Math.round(options.maxTotalDurationMs ?? MAX_TOTAL_DURATION_MS),
  )
  const maxSegments = Math.max(1, Math.round(options.maxSegments ?? MAX_SEGMENTS))

  if (!Array.isArray(input)) {
    return {
      valid: false,
      pattern: [],
      removedCount: 0,
      clampedCount: 0,
      truncatedByCount: false,
      truncatedByDuration: false,
      invalidTokens: [],
      error: 'not_array',
      stats: emptyStats(),
    }
  }

  if (input.length === 0) {
    return {
      valid: false,
      pattern: [],
      removedCount: 0,
      clampedCount: 0,
      truncatedByCount: false,
      truncatedByDuration: false,
      invalidTokens: [],
      error: 'empty',
      stats: emptyStats(),
    }
  }

  const pattern: number[] = []
  const invalidTokens: string[] = []
  let removedCount = 0
  let clampedCount = 0
  let truncatedByCount = false
  let truncatedByDuration = false
  let runningTotal = 0

  for (let i = 0; i < input.length; i++) {
    const raw = input[i]
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
      removedCount += 1
      invalidTokens.push(String(raw))
      continue
    }

    if (pattern.length >= maxSegments) {
      truncatedByCount = true
      break
    }

    let ms = Math.round(raw)
    if (ms < minSegmentMs) {
      ms = minSegmentMs
      clampedCount += 1
    } else if (ms > maxSegmentMs) {
      ms = maxSegmentMs
      clampedCount += 1
    }

    if (runningTotal >= maxTotalDurationMs) {
      truncatedByDuration = true
      break
    }

    if (runningTotal + ms > maxTotalDurationMs) {
      const remaining = maxTotalDurationMs - runningTotal
      if (remaining >= minSegmentMs) {
        pattern.push(remaining)
        runningTotal += remaining
      }
      truncatedByDuration = true
      break
    }

    pattern.push(ms)
    runningTotal += ms
  }

  if (pattern.length === 0) {
    return {
      valid: false,
      pattern: [],
      removedCount,
      clampedCount,
      truncatedByCount,
      truncatedByDuration,
      invalidTokens,
      error: 'all_invalid',
      stats: emptyStats(),
    }
  }

  return {
    valid: true,
    pattern,
    removedCount,
    clampedCount,
    truncatedByCount,
    truncatedByDuration,
    invalidTokens,
    error: null,
    stats: computePatternStats(pattern),
  }
}

/**
 * Parse a user-entered pattern string (comma, Chinese comma, semicolon, or
 * whitespace separated millisecond durations) and validate the resulting sequence.
 */
export function parsePatternInput(
  rawText: string,
  options: ValidateOptions = {},
): PatternValidationResult {
  const trimmed = rawText.trim()
  if (!trimmed) {
    return {
      valid: false,
      pattern: [],
      removedCount: 0,
      clampedCount: 0,
      truncatedByCount: false,
      truncatedByDuration: false,
      invalidTokens: [],
      error: 'empty',
      stats: emptyStats(),
    }
  }

  const tokens = trimmed.split(/[,，;；\s]+/).filter(Boolean)
  if (tokens.length === 0) {
    return {
      valid: false,
      pattern: [],
      removedCount: 0,
      clampedCount: 0,
      truncatedByCount: false,
      truncatedByDuration: false,
      invalidTokens: [],
      error: 'empty',
      stats: emptyStats(),
    }
  }

  const parsed: unknown[] = []
  const nonNumericTokens: string[] = []
  for (const token of tokens) {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) {
      nonNumericTokens.push(token)
      parsed.push(NaN)
      continue
    }
    const num = Number(token)
    if (!Number.isFinite(num) || num <= 0) {
      nonNumericTokens.push(token)
      parsed.push(num)
      continue
    }
    parsed.push(num)
  }

  const result = validatePattern(parsed, options)
  if (nonNumericTokens.length > 0) {
    result.invalidTokens = nonNumericTokens
  }
  return result
}

export function classifyUserAgent(nav?: NavigatorLike | null): UserAgentHint {
  if (!nav) return 'unknown'
  const ua = (nav.userAgent ?? '').toLowerCase()
  const platform = (nav.platform ?? '').toLowerCase()
  const touchPoints = nav.maxTouchPoints ?? 0

  if (
    /iphone|ipad|ipod/.test(ua) ||
    (platform === 'macintel' && touchPoints > 1)
  ) {
    return 'ios'
  }
  if (/android/.test(ua)) {
    return 'android'
  }
  if (/windows|macintosh|mac os x|linux|cros|x11/.test(ua)) {
    return 'desktop'
  }
  return 'unknown'
}

/**
 * Detect whether the current environment exposes the Vibration API.
 * Accepts an optional navigator-like object for unit testing.
 */
export function detectVibrationSupport(
  nav?: NavigatorLike | null,
): VibrationSupportInfo {
  const target =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as NavigatorLike)
        : null

  if (!target) {
    return {
      supported: false,
      hasNavigator: false,
      hasVibrateFn: false,
      userAgentHint: 'unknown',
      reasonCode: 'no_navigator',
    }
  }

  const userAgentHint = classifyUserAgent(target)
  const hasVibrateFn = typeof target.vibrate === 'function'

  if (!hasVibrateFn) {
    return {
      supported: false,
      hasNavigator: true,
      hasVibrateFn: false,
      userAgentHint,
      reasonCode: userAgentHint === 'ios' ? 'ios_unsupported' : 'no_api',
    }
  }

  return {
    supported: true,
    hasNavigator: true,
    hasVibrateFn: true,
    userAgentHint,
    reasonCode: 'supported',
  }
}

/**
 * Safely trigger a vibration pattern via `navigator.vibrate`.
 */
export function triggerVibration(
  pattern: readonly number[],
  nav?: NavigatorLike | null,
): TriggerResult {
  const support = detectVibrationSupport(nav)
  if (!support.supported) {
    return {
      ok: false,
      supported: false,
      returnedFalse: false,
      error: support.reasonCode,
    }
  }

  const target =
    nav !== undefined
      ? nav
      : (navigator as unknown as NavigatorLike)

  const validated = validatePattern([...pattern])
  if (!validated.valid) {
    return {
      ok: false,
      supported: true,
      returnedFalse: false,
      error: validated.error,
    }
  }

  try {
    const arg = validated.pattern.length === 1 ? validated.pattern[0] : validated.pattern
    const ok = target.vibrate!(arg)
    return {
      ok: ok !== false,
      supported: true,
      returnedFalse: ok === false,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      supported: true,
      returnedFalse: false,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

/**
 * Stop any ongoing vibration immediately by calling `navigator.vibrate(0)`.
 */
export function stopVibration(nav?: NavigatorLike | null): boolean {
  const support = detectVibrationSupport(nav)
  if (!support.supported) return false
  const target =
    nav !== undefined
      ? nav
      : (navigator as unknown as NavigatorLike)
  try {
    return target.vibrate!(0) !== false
  } catch {
    return false
  }
}

export function getPresetPattern(id: Exclude<PresetId, 'custom'>): number[] {
  const found = VIBRATION_PRESETS.find((p) => p.id === id)
  return found ? [...found.pattern] : [200]
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0 ms'
  if (ms >= 1000) {
    const seconds = ms / 1000
    const formatted = Number.isInteger(seconds)
      ? String(seconds)
      : seconds.toFixed(2).replace(/\.?0+$/, '')
    return `${formatted} s (${Math.round(ms)} ms)`
  }
  return `${Math.round(ms)} ms`
}

export function formatPatternString(pattern: readonly number[]): string {
  return pattern.join(', ')
}

export interface HistoryEntry {
  id: number
  presetId: PresetId
  pattern: number[]
  totalDurationMs: number
  pulseCount: number
  timestamp: string
  status: 'ok' | 'returned_false' | 'unsupported' | 'error'
}

export function formatTestReport(
  support: VibrationSupportInfo,
  totalTests: number,
  activePattern: readonly number[],
  history: readonly HistoryEntry[],
): string {
  const stats = computePatternStats(activePattern)
  const lines = [
    'DevToolBox - Vibration Test Report',
    `Vibration API Supported: ${support.supported ? 'Yes' : 'No'} (${support.reasonCode})`,
    `Device Hint: ${support.userAgentHint}`,
    `Session Tests Run: ${totalTests}`,
    `Current Pattern (ms): [${activePattern.join(', ')}]`,
    `Total Duration: ${stats.totalDurationMs} ms | Vibrate: ${stats.vibrateDurationMs} ms | Pause: ${stats.pauseDurationMs} ms | Pulses: ${stats.pulseCount} | Duty Cycle: ${(stats.dutyCycle * 100).toFixed(1)}%`,
  ]
  if (history.length > 0) {
    lines.push('Recent Runs (in-memory only):')
    for (const entry of history.slice(0, 10)) {
      lines.push(
        `  #${entry.id} [${entry.timestamp}] ${entry.presetId} (${entry.pattern.join(', ')}) — ${entry.totalDurationMs} ms — ${entry.status}`,
      )
    }
  }
  return lines.join('\n')
}
