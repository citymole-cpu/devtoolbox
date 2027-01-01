/**
 * Pure frontend core utilities for Gyroscope Test (DeviceOrientation / DeviceMotion).
 * Zero external dependencies, zero persistence, safe in Node and browser SSR environments.
 */

export const STANDARD_GRAVITY = 9.80665

export const ALPHA_MIN = 0
export const ALPHA_MAX = 360
export const BETA_MIN = -180
export const BETA_MAX = 180
export const GAMMA_MIN = -90
export const GAMMA_MAX = 90

export const DEFAULT_TILT_DEADZONE_DEG = 5
export const DEFAULT_STILL_THRESHOLD_MS2 = 0.35
export const DEFAULT_ROTATION_STILL_THRESHOLD_DPS = 8
export const DEFAULT_SAMPLE_BUFFER_SIZE = 60
export const MAX_SAMPLE_BUFFER_SIZE = 240
export const DEFAULT_TILT_BALL_RANGE_DEG = 45

export type TiltDirection =
  | 'unknown'
  | 'flat'
  | 'face_down'
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'forward_left'
  | 'forward_right'
  | 'backward_left'
  | 'backward_right'

export type CompassCardinal = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'

export type MotionState = 'unknown' | 'still' | 'gentle' | 'moving' | 'intense'

export interface Vec3 {
  x: number | null
  y: number | null
  z: number | null
}

export interface RawVec3 {
  x?: unknown
  y?: unknown
  z?: unknown
}

export interface RawRotationRate {
  alpha?: unknown
  beta?: unknown
  gamma?: unknown
}

export interface RotationRate {
  alpha: number | null
  beta: number | null
  gamma: number | null
}

export interface OrientationSample {
  timestamp: number
  alpha: number | null
  beta: number | null
  gamma: number | null
  absolute: boolean | null
}

export interface MotionSample {
  timestamp: number
  acceleration: Vec3 | null
  accelerationIncludingGravity: Vec3 | null
  rotationRate: RotationRate | null
  intervalMs: number | null
  linearMagnitude: number | null
  gravityMagnitude: number | null
  effectiveLinearMagnitude: number | null
  rotationRateMagnitude: number | null
}

export interface NumericStats {
  count: number
  mean: number | null
  min: number | null
  max: number | null
  peakAbs: number | null
}

export interface OrientationStats {
  count: number
  alphaMean: number | null
  alphaMin: number | null
  alphaMax: number | null
  beta: NumericStats
  gamma: NumericStats
}

export interface MotionStats {
  count: number
  linearMagnitude: NumericStats
  gravityMagnitude: NumericStats
  rotationRateMagnitude: NumericStats
}

export interface TiltBallPosition {
  x: number
  y: number
  clamped: boolean
}

export interface SensorSupportInfo {
  hasWindow: boolean
  isSecureContext: boolean
  hasDeviceOrientation: boolean
  hasDeviceMotion: boolean
  requiresOrientationPermission: boolean
  requiresMotionPermission: boolean
  requiresPermission: boolean
  isIosHint: boolean
  isMobileHint: boolean
}

export type PermissionOutcome = 'granted' | 'denied' | 'not_required' | 'unsupported' | 'error'

export interface PermissionResult {
  orientation: PermissionOutcome
  motion: PermissionOutcome
  errorMessage?: string
}

export interface SensorReportInput {
  locale: 'zh-CN' | 'en-US' | 'ja-JP'
  timestampIso: string
  support: SensorSupportInfo
  permission: PermissionOutcome | 'idle'
  orientation: OrientationSample | null
  motion: MotionSample | null
  orientationStats: OrientationStats
  motionStats: MotionStats
  tiltDirectionLabel: string
  motionStateLabel: string
  compassLabel: string
  sampleCount: number
}

/**
 * Returns a finite number (converting -0 to 0), or null for any invalid input.
 */
export function sanitizeFiniteNumber(value: unknown): number | null {
  if (typeof value !== 'number') return null
  if (!Number.isFinite(value)) return null
  return Object.is(value, -0) ? 0 : value
}

/**
 * Clamps a numeric value to [min, max]. Returns null if input is invalid.
 */
export function clampFinite(value: unknown, min: number, max: number): number | null {
  const num = sanitizeFiniteNumber(value)
  if (num === null) return null
  if (num < min) return min
  if (num > max) return max
  return num
}

/**
 * Normalizes alpha (Z-axis rotation) into [0, 360).
 */
export function normalizeAlpha(value: unknown): number | null {
  const num = sanitizeFiniteNumber(value)
  if (num === null) return null
  const mod = ((num % ALPHA_MAX) + ALPHA_MAX) % ALPHA_MAX
  // Avoid returning 360 due to floating-point rounding on tiny negative numbers.
  if (mod >= ALPHA_MAX || Math.abs(mod - ALPHA_MAX) < 1e-12) return 0
  return Object.is(mod, -0) ? 0 : mod
}

/**
 * Clamps beta (X-axis front/back tilt) to [-180, 180].
 */
export function clampBeta(value: unknown): number | null {
  return clampFinite(value, BETA_MIN, BETA_MAX)
}

/**
 * Clamps gamma (Y-axis left/right tilt) to [-90, 90].
 */
export function clampGamma(value: unknown): number | null {
  return clampFinite(value, GAMMA_MIN, GAMMA_MAX)
}

/**
 * Converts W3C DeviceOrientation alpha (counter-clockwise from North)
 * to clockwise compass bearing [0, 360) where 0=N, 90=E, 180=S, 270=W.
 */
export function alphaToCompassHeading(alpha: unknown): number | null {
  const norm = normalizeAlpha(alpha)
  if (norm === null) return null
  return normalizeAlpha(ALPHA_MAX - norm)
}

/**
 * Maps a compass heading [0, 360) (clockwise from North) to an 8-point cardinal label.
 */
export function getCompassCardinal(headingDeg: unknown): CompassCardinal | null {
  const norm = normalizeAlpha(headingDeg)
  if (norm === null) return null
  const cardinals: CompassCardinal[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  const index = Math.floor((norm + 22.5) / 45) % 8
  return cardinals[index]
}

/**
 * Sanitizes and normalizes a raw DeviceOrientationEvent-like object.
 * Returns null if all three angle axes are invalid/null.
 */
export function normalizeOrientation(
  raw: { alpha?: unknown; beta?: unknown; gamma?: unknown; absolute?: unknown } | null | undefined,
  timestamp = Date.now(),
): OrientationSample | null {
  if (!raw || typeof raw !== 'object') return null
  const alpha = normalizeAlpha(raw.alpha)
  const beta = clampBeta(raw.beta)
  const gamma = clampGamma(raw.gamma)
  if (alpha === null && beta === null && gamma === null) return null
  const safeTs = sanitizeFiniteNumber(timestamp) ?? 0
  return {
    timestamp: safeTs,
    alpha,
    beta,
    gamma,
    absolute: typeof raw.absolute === 'boolean' ? raw.absolute : null,
  }
}

/**
 * Sanitizes a 3-axis vector. Returns null if the object is missing or all axes are invalid.
 */
export function sanitizeVec3(raw: RawVec3 | null | undefined): Vec3 | null {
  if (!raw || typeof raw !== 'object') return null
  const x = sanitizeFiniteNumber(raw.x)
  const y = sanitizeFiniteNumber(raw.y)
  const z = sanitizeFiniteNumber(raw.z)
  if (x === null && y === null && z === null) return null
  return { x, y, z }
}

/**
 * Sanitizes a rotation rate object (alpha/beta/gamma in deg/s).
 */
export function sanitizeRotationRate(raw: RawRotationRate | null | undefined): RotationRate | null {
  if (!raw || typeof raw !== 'object') return null
  const alpha = sanitizeFiniteNumber(raw.alpha)
  const beta = sanitizeFiniteNumber(raw.beta)
  const gamma = sanitizeFiniteNumber(raw.gamma)
  if (alpha === null && beta === null && gamma === null) return null
  return { alpha, beta, gamma }
}

/**
 * Computes Euclidean magnitude sqrt(x^2 + y^2 + z^2).
 * Returns null if vector is null or any component is non-finite/null.
 */
export function computeVectorMagnitude(vec: Vec3 | null | undefined): number | null {
  if (!vec) return null
  const x = sanitizeFiniteNumber(vec.x)
  const y = sanitizeFiniteNumber(vec.y)
  const z = sanitizeFiniteNumber(vec.z)
  if (x === null || y === null || z === null) return null
  return Math.hypot(x, y, z)
}

/**
 * Computes Euclidean magnitude of a rotation rate object (deg/s).
 */
export function computeRotationRateMagnitude(rate: RotationRate | null | undefined): number | null {
  if (!rate) return null
  const a = sanitizeFiniteNumber(rate.alpha)
  const b = sanitizeFiniteNumber(rate.beta)
  const g = sanitizeFiniteNumber(rate.gamma)
  if (a === null || b === null || g === null) return null
  return Math.hypot(a, b, g)
}

/**
 * Estimates net linear acceleration magnitude from accelerationIncludingGravity
 * by subtracting standard gravity (9.80665 m/s^2).
 */
export function estimateLinearFromGravity(
  gravityMagnitude: unknown,
  gravity = STANDARD_GRAVITY,
): number | null {
  const mag = sanitizeFiniteNumber(gravityMagnitude)
  const g = sanitizeFiniteNumber(gravity)
  if (mag === null || g === null || mag < 0 || g < 0) return null
  return Math.abs(mag - g)
}

/**
 * Sanitizes and normalizes a raw DeviceMotionEvent-like object.
 * Returns null if no valid acceleration or rotationRate data is present.
 */
export function normalizeMotion(
  raw:
    | {
        acceleration?: RawVec3 | null
        accelerationIncludingGravity?: RawVec3 | null
        rotationRate?: RawRotationRate | null
        interval?: unknown
      }
    | null
    | undefined,
  timestamp = Date.now(),
): MotionSample | null {
  if (!raw || typeof raw !== 'object') return null
  const acceleration = sanitizeVec3(raw.acceleration)
  const accelerationIncludingGravity = sanitizeVec3(raw.accelerationIncludingGravity)
  const rotationRate = sanitizeRotationRate(raw.rotationRate)
  if (!acceleration && !accelerationIncludingGravity && !rotationRate) return null

  const linearMagnitude = computeVectorMagnitude(acceleration)
  const gravityMagnitude = computeVectorMagnitude(accelerationIncludingGravity)
  const effectiveLinearMagnitude =
    linearMagnitude !== null ? linearMagnitude : estimateLinearFromGravity(gravityMagnitude)
  const rotationRateMagnitude = computeRotationRateMagnitude(rotationRate)
  const intervalRaw = sanitizeFiniteNumber(raw.interval)
  const intervalMs = intervalRaw !== null && intervalRaw >= 0 ? intervalRaw : null
  const safeTs = sanitizeFiniteNumber(timestamp) ?? 0

  return {
    timestamp: safeTs,
    acceleration,
    accelerationIncludingGravity,
    rotationRate,
    intervalMs,
    linearMagnitude,
    gravityMagnitude,
    effectiveLinearMagnitude,
    rotationRateMagnitude,
  }
}

/**
 * Determines device tilt direction from beta (front/back) and gamma (left/right).
 * Conventions (W3C):
 *   beta > 0  -> tilted forward (top raised toward user)
 *   beta < 0  -> tilted backward (bottom raised)
 *   gamma > 0 -> tilted right
 *   gamma < 0 -> tilted left
 */
export function getTiltDirection(
  beta: unknown,
  gamma: unknown,
  deadzoneDeg = DEFAULT_TILT_DEADZONE_DEG,
): TiltDirection {
  const b = clampBeta(beta)
  const g = clampGamma(gamma)
  if (b === null && g === null) return 'unknown'

  const dzRaw = sanitizeFiniteNumber(deadzoneDeg)
  const dz = dzRaw === null ? DEFAULT_TILT_DEADZONE_DEG : Math.min(Math.max(dzRaw, 0), 45)

  const bv = b ?? 0
  const gv = g ?? 0

  // Device lying face-down (beta near ±180 and gamma relatively flat)
  if (Math.abs(bv) >= 180 - Math.max(dz, 15) && Math.abs(gv) <= Math.max(dz, 20)) {
    return 'face_down'
  }

  const forward = bv > dz
  const backward = bv < -dz
  const right = gv > dz
  const left = gv < -dz

  if (forward && left) return 'forward_left'
  if (forward && right) return 'forward_right'
  if (backward && left) return 'backward_left'
  if (backward && right) return 'backward_right'
  if (forward) return 'forward'
  if (backward) return 'backward'
  if (left) return 'left'
  if (right) return 'right'
  return 'flat'
}

/**
 * Maps beta/gamma angles to normalized spirit-level coordinates in [-1, 1].
 */
export function computeTiltBallPosition(
  beta: unknown,
  gamma: unknown,
  maxDeg = DEFAULT_TILT_BALL_RANGE_DEG,
): TiltBallPosition {
  const b = clampBeta(beta) ?? 0
  const g = clampGamma(gamma) ?? 0
  const rangeRaw = sanitizeFiniteNumber(maxDeg)
  const range = rangeRaw !== null && rangeRaw > 0 ? rangeRaw : DEFAULT_TILT_BALL_RANGE_DEG

  let x = g / range
  let y = b / range
  const mag = Math.hypot(x, y)
  let clamped = false
  if (mag > 1) {
    x /= mag
    y /= mag
    clamped = true
  }
  return {
    x: Object.is(x, -0) ? 0 : x,
    y: Object.is(y, -0) ? 0 : y,
    clamped,
  }
}

/**
 * Classifies whether the device is still or moving based on acceleration and optional rotation rate.
 */
export function classifyMotionState(input: {
  linearMagnitude?: unknown
  gravityMagnitude?: unknown
  rotationRateMagnitude?: unknown
  thresholdMs2?: number
  rotationThresholdDps?: number
}): MotionState {
  const linear = sanitizeFiniteNumber(input.linearMagnitude)
  const gravityMag = sanitizeFiniteNumber(input.gravityMagnitude)
  const effectiveLinear =
    linear !== null && linear >= 0 ? linear : estimateLinearFromGravity(gravityMag)
  const rotRaw = sanitizeFiniteNumber(input.rotationRateMagnitude)
  const rot = rotRaw !== null && rotRaw >= 0 ? rotRaw : null

  if (effectiveLinear === null && rot === null) return 'unknown'

  const thresholdRaw = sanitizeFiniteNumber(input.thresholdMs2)
  const threshold =
    thresholdRaw !== null && thresholdRaw > 0 ? thresholdRaw : DEFAULT_STILL_THRESHOLD_MS2
  const rotThresholdRaw = sanitizeFiniteNumber(input.rotationThresholdDps)
  const rotThreshold =
    rotThresholdRaw !== null && rotThresholdRaw > 0
      ? rotThresholdRaw
      : DEFAULT_ROTATION_STILL_THRESHOLD_DPS

  const accelRatio = effectiveLinear !== null ? effectiveLinear / threshold : 0
  const rotRatio = rot !== null ? rot / rotThreshold : 0
  const score = Math.max(accelRatio, rotRatio)

  if (score < 1) return 'still'
  if (score < 4) return 'gentle'
  if (score < 10) return 'moving'
  return 'intense'
}

/**
 * Appends a sample to a bounded buffer (FIFO), returning a new array without mutating input.
 */
export function appendBoundedSample<T>(
  buffer: readonly T[],
  sample: T,
  maxSize = DEFAULT_SAMPLE_BUFFER_SIZE,
): T[] {
  const rawMax = sanitizeFiniteNumber(maxSize)
  const limit =
    rawMax === null
      ? DEFAULT_SAMPLE_BUFFER_SIZE
      : Math.min(Math.max(Math.floor(rawMax), 1), MAX_SAMPLE_BUFFER_SIZE)
  const next = [...buffer, sample]
  if (next.length <= limit) return next
  return next.slice(next.length - limit)
}

/**
 * Computes count, mean, min, max, and peak absolute value while skipping invalid inputs.
 */
export function computeNumericStats(values: ReadonlyArray<unknown>): NumericStats {
  let count = 0
  let sum = 0
  let min = Infinity
  let max = -Infinity
  let peakAbs = 0

  for (const raw of values) {
    const val = sanitizeFiniteNumber(raw)
    if (val === null) continue
    count += 1
    sum += val
    if (val < min) min = val
    if (val > max) max = val
    const absVal = Math.abs(val)
    if (absVal > peakAbs) peakAbs = absVal
  }

  if (count === 0) {
    return { count: 0, mean: null, min: null, max: null, peakAbs: null }
  }

  return {
    count,
    mean: sum / count,
    min,
    max,
    peakAbs,
  }
}

/**
 * Computes the circular mean of angles in degrees, normalized to [0, 360).
 * Returns null if no valid angles are given or opposing vectors cancel out.
 */
export function computeCircularMeanDeg(angles: ReadonlyArray<unknown>): number | null {
  let sinSum = 0
  let cosSum = 0
  let count = 0

  for (const raw of angles) {
    const deg = normalizeAlpha(raw)
    if (deg === null) continue
    const rad = (deg * Math.PI) / 180
    sinSum += Math.sin(rad)
    cosSum += Math.cos(rad)
    count += 1
  }

  if (count === 0) return null
  if (Math.hypot(sinSum, cosSum) / count < 1e-9) return null
  const meanRad = Math.atan2(sinSum / count, cosSum / count)
  return normalizeAlpha((meanRad * 180) / Math.PI)
}

/**
 * Computes summary statistics across an orientation sample buffer.
 */
export function computeOrientationStats(samples: ReadonlyArray<OrientationSample>): OrientationStats {
  const alphas: number[] = []
  const betas: number[] = []
  const gammas: number[] = []

  for (const s of samples) {
    const a = normalizeAlpha(s.alpha)
    if (a !== null) alphas.push(a)
    const b = clampBeta(s.beta)
    if (b !== null) betas.push(b)
    const g = clampGamma(s.gamma)
    if (g !== null) gammas.push(g)
  }

  const alphaLinear = computeNumericStats(alphas)
  return {
    count: samples.length,
    alphaMean: computeCircularMeanDeg(alphas),
    alphaMin: alphaLinear.min,
    alphaMax: alphaLinear.max,
    beta: computeNumericStats(betas),
    gamma: computeNumericStats(gammas),
  }
}

/**
 * Computes summary statistics across a motion sample buffer.
 */
export function computeMotionStats(samples: ReadonlyArray<MotionSample>): MotionStats {
  return {
    count: samples.length,
    linearMagnitude: computeNumericStats(samples.map(s => s.effectiveLinearMagnitude)),
    gravityMagnitude: computeNumericStats(samples.map(s => s.gravityMagnitude)),
    rotationRateMagnitude: computeNumericStats(samples.map(s => s.rotationRateMagnitude)),
  }
}

/**
 * Detects browser support and iOS-style permission requirements safely in any environment.
 */
export function detectSensorSupport(customWindow?: {
  isSecureContext?: boolean
  DeviceOrientationEvent?: { requestPermission?: unknown }
  DeviceMotionEvent?: { requestPermission?: unknown }
  navigator?: { userAgent?: string; maxTouchPoints?: number }
}): SensorSupportInfo {
  const win =
    customWindow ??
    (typeof window !== 'undefined'
      ? (window as unknown as {
          isSecureContext?: boolean
          DeviceOrientationEvent?: { requestPermission?: unknown }
          DeviceMotionEvent?: { requestPermission?: unknown }
          navigator?: { userAgent?: string; maxTouchPoints?: number }
        })
      : undefined)

  if (!win) {
    return {
      hasWindow: false,
      isSecureContext: false,
      hasDeviceOrientation: false,
      hasDeviceMotion: false,
      requiresOrientationPermission: false,
      requiresMotionPermission: false,
      requiresPermission: false,
      isIosHint: false,
      isMobileHint: false,
    }
  }

  const ua = win.navigator?.userAgent ?? ''
  const maxTouch = typeof win.navigator?.maxTouchPoints === 'number' ? win.navigator.maxTouchPoints : 0
  const isIosHint =
    /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouch > 1)
  const isMobileHint = isIosHint || /Android|Mobile|HarmonyOS/i.test(ua)

  const orientationCtor = win.DeviceOrientationEvent
  const motionCtor = win.DeviceMotionEvent
  const hasDeviceOrientation = typeof orientationCtor !== 'undefined'
  const hasDeviceMotion = typeof motionCtor !== 'undefined'
  const requiresOrientationPermission =
    hasDeviceOrientation && typeof orientationCtor?.requestPermission === 'function'
  const requiresMotionPermission =
    hasDeviceMotion && typeof motionCtor?.requestPermission === 'function'

  return {
    hasWindow: true,
    isSecureContext: win.isSecureContext !== false,
    hasDeviceOrientation,
    hasDeviceMotion,
    requiresOrientationPermission,
    requiresMotionPermission,
    requiresPermission: requiresOrientationPermission || requiresMotionPermission,
    isIosHint,
    isMobileHint,
  }
}

/**
 * Formats a finite number with fixed decimal digits, or an em dash if null/invalid.
 */
export function formatMetric(value: number | null | undefined, digits = 1): string {
  const num = sanitizeFiniteNumber(value)
  if (num === null) return '—'
  const formatted = num.toFixed(digits)
  // Avoid "-0.0" display artifacts.
  return /^-0(\.0+)?$/.test(formatted) ? formatted.slice(1) : formatted
}

/**
 * Formats a vec3 metric line for text reports.
 */
function formatVec3Report(vec: Vec3 | null, digits = 2): string {
  if (!vec) return '—'
  return `X=${formatMetric(vec.x, digits)}, Y=${formatMetric(vec.y, digits)}, Z=${formatMetric(vec.z, digits)}`
}

/**
 * Generates a concise plain-text sensor report suitable for clipboard copy.
 */
export function formatSensorReport(input: SensorReportInput): string {
  const { locale } = input
  const o = input.orientation
  const m = input.motion
  const os = input.orientationStats
  const ms = input.motionStats

  if (locale === 'en-US') {
    return [
      '=== DevToolBox Gyroscope & Orientation Sensor Report ===',
      `Time: ${input.timestampIso}`,
      `Secure Context (HTTPS): ${input.support.isSecureContext ? 'Yes' : 'No'}`,
      `DeviceOrientation API: ${input.support.hasDeviceOrientation ? 'Available' : 'Unavailable'}`,
      `DeviceMotion API: ${input.support.hasDeviceMotion ? 'Available' : 'Unavailable'}`,
      `Permission Status: ${input.permission}`,
      `Samples Buffered: ${input.sampleCount}`,
      `Tilt Direction: ${input.tiltDirectionLabel}`,
      `Motion State: ${input.motionStateLabel}`,
      `Orientation (deg): alpha=${formatMetric(o?.alpha, 1)}, beta=${formatMetric(o?.beta, 1)}, gamma=${formatMetric(o?.gamma, 1)} | compass=${input.compassLabel}`,
      `Orientation Mean/Peak: alpha_mean=${formatMetric(os.alphaMean, 1)}°, beta_mean=${formatMetric(os.beta.mean, 1)}° (peak ${formatMetric(os.beta.peakAbs, 1)}°), gamma_mean=${formatMetric(os.gamma.mean, 1)}° (peak ${formatMetric(os.gamma.peakAbs, 1)}°)`,
      `Linear Acceleration (m/s^2): ${formatVec3Report(m?.acceleration ?? null, 2)} | |a|=${formatMetric(m?.effectiveLinearMagnitude, 2)} (mean ${formatMetric(ms.linearMagnitude.mean, 2)}, peak ${formatMetric(ms.linearMagnitude.max, 2)})`,
      `Accel incl. Gravity (m/s^2): ${formatVec3Report(m?.accelerationIncludingGravity ?? null, 2)} | |g|=${formatMetric(m?.gravityMagnitude, 2)} (mean ${formatMetric(ms.gravityMagnitude.mean, 2)}, peak ${formatMetric(ms.gravityMagnitude.max, 2)})`,
      `Rotation Rate (deg/s): alpha=${formatMetric(m?.rotationRate?.alpha, 1)}, beta=${formatMetric(m?.rotationRate?.beta, 1)}, gamma=${formatMetric(m?.rotationRate?.gamma, 1)} | peak=${formatMetric(ms.rotationRateMagnitude.max, 1)}`,
      'Privacy: Local browser memory only. Zero uploads, zero localStorage persistence.',
    ].join('\n')
  }

  if (locale === 'ja-JP') {
    return [
      '=== DevToolBox ジャイロスコープ・方向センサーレポート ===',
      `時刻: ${input.timestampIso}`,
      `セキュアコンテキスト (HTTPS): ${input.support.isSecureContext ? 'はい' : 'いいえ'}`,
      `DeviceOrientation API: ${input.support.hasDeviceOrientation ? '利用可能' : '未対応'}`,
      `DeviceMotion API: ${input.support.hasDeviceMotion ? '利用可能' : '未対応'}`,
      `権限状態: ${input.permission}`,
      `バッファ件数: ${input.sampleCount}`,
      `傾き方向: ${input.tiltDirectionLabel}`,
      `動作状態: ${input.motionStateLabel}`,
      `姿勢角 (度): alpha=${formatMetric(o?.alpha, 1)}, beta=${formatMetric(o?.beta, 1)}, gamma=${formatMetric(o?.gamma, 1)} | 方位=${input.compassLabel}`,
      `姿勢角 平均/ピーク: alpha平均=${formatMetric(os.alphaMean, 1)}°, beta平均=${formatMetric(os.beta.mean, 1)}° (ピーク ${formatMetric(os.beta.peakAbs, 1)}°), gamma平均=${formatMetric(os.gamma.mean, 1)}° (ピーク ${formatMetric(os.gamma.peakAbs, 1)}°)`,
      `線形加速度 (m/s^2): ${formatVec3Report(m?.acceleration ?? null, 2)} | |a|=${formatMetric(m?.effectiveLinearMagnitude, 2)} (平均 ${formatMetric(ms.linearMagnitude.mean, 2)}, 最大 ${formatMetric(ms.linearMagnitude.max, 2)})`,
      `重力込み加速度 (m/s^2): ${formatVec3Report(m?.accelerationIncludingGravity ?? null, 2)} | |g|=${formatMetric(m?.gravityMagnitude, 2)} (平均 ${formatMetric(ms.gravityMagnitude.mean, 2)}, 最大 ${formatMetric(ms.gravityMagnitude.max, 2)})`,
      `角速度 (deg/s): alpha=${formatMetric(m?.rotationRate?.alpha, 1)}, beta=${formatMetric(m?.rotationRate?.beta, 1)}, gamma=${formatMetric(m?.rotationRate?.gamma, 1)} | 最大=${formatMetric(ms.rotationRateMagnitude.max, 1)}`,
      'プライバシー: ブラウザのメモリ内のみで処理。外部送信・localStorage 保存なし。',
    ].join('\n')
  }

  return [
    '=== DevToolBox 陀螺仪与方向传感器测试报告 ===',
    `时间: ${input.timestampIso}`,
    `安全上下文 (HTTPS): ${input.support.isSecureContext ? '是' : '否'}`,
    `DeviceOrientation API: ${input.support.hasDeviceOrientation ? '可用' : '不可用'}`,
    `DeviceMotion API: ${input.support.hasDeviceMotion ? '可用' : '不可用'}`,
    `授权状态: ${input.permission}`,
    `缓冲采样数: ${input.sampleCount}`,
    `倾斜方向: ${input.tiltDirectionLabel}`,
    `运动状态: ${input.motionStateLabel}`,
    `三轴角度 (度): alpha=${formatMetric(o?.alpha, 1)}, beta=${formatMetric(o?.beta, 1)}, gamma=${formatMetric(o?.gamma, 1)} | 罗盘=${input.compassLabel}`,
    `角度均值/峰值: alpha均值=${formatMetric(os.alphaMean, 1)}°, beta均值=${formatMetric(os.beta.mean, 1)}° (峰值 ${formatMetric(os.beta.peakAbs, 1)}°), gamma均值=${formatMetric(os.gamma.mean, 1)}° (峰值 ${formatMetric(os.gamma.peakAbs, 1)}°)`,
    `线性加速度 (m/s^2): ${formatVec3Report(m?.acceleration ?? null, 2)} | |a|=${formatMetric(m?.effectiveLinearMagnitude, 2)} (均值 ${formatMetric(ms.linearMagnitude.mean, 2)}, 峰值 ${formatMetric(ms.linearMagnitude.max, 2)})`,
    `含重力加速度 (m/s^2): ${formatVec3Report(m?.accelerationIncludingGravity ?? null, 2)} | |g|=${formatMetric(m?.gravityMagnitude, 2)} (均值 ${formatMetric(ms.gravityMagnitude.mean, 2)}, 峰值 ${formatMetric(ms.gravityMagnitude.max, 2)})`,
    `角速度 (deg/s): alpha=${formatMetric(m?.rotationRate?.alpha, 1)}, beta=${formatMetric(m?.rotationRate?.beta, 1)}, gamma=${formatMetric(m?.rotationRate?.gamma, 1)} | 峰值=${formatMetric(ms.rotationRateMagnitude.max, 1)}`,
    '隐私说明: 仅在当前页面内存中临时处理，不写入 localStorage，不上传任何数据。',
  ].join('\n')
}
