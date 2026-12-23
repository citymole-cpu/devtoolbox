export type CoinFace = 'heads' | 'tails'

export const MIN_FLIP_COUNT = 1
export const MAX_FLIP_COUNT = 1000
export const MAX_HISTORY_DISPLAY = 200
export const DEFAULT_MIN_EXTRA_TURNS = 5

export type RngFn = () => number

export type FlipCountErrorCode =
  | 'empty'
  | 'invalid_number'
  | 'not_integer'
  | 'too_small'
  | 'too_large'

export interface CoinFlipRecord {
  id: string
  face: CoinFace
  sample: number
  timestamp: number
  batchSize?: number
}

export interface StreakInfo {
  face: CoinFace | null
  length: number
}

export interface CoinFlipStats {
  total: number
  heads: number
  tails: number
  headsPercent: number
  tailsPercent: number
  longestHeadsStreak: number
  longestTailsStreak: number
  longestStreak: StreakInfo
  currentStreak: StreakInfo
}

export interface CoinFlipBatchResult {
  records: CoinFlipRecord[]
  stats: CoinFlipStats
}

export type FlipCountValidation =
  | { ok: true; count: number }
  | { ok: false; code: FlipCountErrorCode; message: string }

export interface CoinCopyLabels {
  title: string
  total: string
  heads: string
  tails: string
  headsShort: string
  tailsShort: string
  longestStreak: string
  longestHeadsStreak: string
  longestTailsStreak: string
  currentStreak: string
  sequence: string
  truncatedNote: (shown: number, total: number) => string
}

/**
 * Check whether Web Crypto API (`crypto.getRandomValues`) is available.
 */
export function isCryptoRngAvailable(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  )
}

/**
 * Default RNG producing a uniform 53-bit floating-point number in [0, 1).
 * Uses Web Crypto API when available, falling back to Math.random otherwise.
 */
export function defaultCryptoRng(): number {
  if (isCryptoRngAvailable()) {
    const buf = new Uint32Array(2)
    globalThis.crypto.getRandomValues(buf)
    // Combine top 26 bits + top 27 bits = 53 bits of uniform precision
    const high = buf[0] >>> 6
    const low = buf[1] >>> 5
    return (high * 0x8000000 + low) / 0x20000000000000
  }
  return Math.random()
}

/**
 * Assert that a random sample is a finite number in [0, 1).
 */
export function assertValidSample(sample: number): number {
  if (typeof sample !== 'number' || !Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError(
      `Invalid random sample: expected finite number in [0, 1), received ${String(sample)}`
    )
  }
  return sample
}

/**
 * Determine coin face from a uniform random sample in [0, 1).
 * Boundary rule:
 *   - [0, 0.5)   -> 'heads'
 *   - [0.5, 1)   -> 'tails'
 */
export function judgeCoinFace(sample: number): CoinFace {
  const valid = assertValidSample(sample)
  return valid < 0.5 ? 'heads' : 'tails'
}

/**
 * Validate a flip count string input (from UI form fields).
 */
export function validateFlipCountInput(raw: string): FlipCountValidation {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return {
      ok: false,
      code: 'empty',
      message: `Flip count is required (${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT})`,
    }
  }

  if (!/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      code: 'invalid_number',
      message: `Flip count must be a valid integer between ${MIN_FLIP_COUNT} and ${MAX_FLIP_COUNT}`,
    }
  }

  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return {
      ok: false,
      code: 'invalid_number',
      message: `Flip count must be a finite integer between ${MIN_FLIP_COUNT} and ${MAX_FLIP_COUNT}`,
    }
  }

  if (!Number.isInteger(num)) {
    return {
      ok: false,
      code: 'not_integer',
      message: `Flip count must be an integer (${MIN_FLIP_COUNT}–${MAX_FLIP_COUNT})`,
    }
  }

  if (num < MIN_FLIP_COUNT) {
    return {
      ok: false,
      code: 'too_small',
      message: `Flip count must be at least ${MIN_FLIP_COUNT}`,
    }
  }

  if (num > MAX_FLIP_COUNT) {
    return {
      ok: false,
      code: 'too_large',
      message: `Flip count cannot exceed ${MAX_FLIP_COUNT}`,
    }
  }

  return { ok: true, count: num }
}

/**
 * Assert that a numeric flip count is an integer within [MIN_FLIP_COUNT, MAX_FLIP_COUNT].
 * Throws RangeError with a descriptive message on invalid input.
 */
export function assertValidFlipCount(count: number): number {
  if (typeof count !== 'number' || !Number.isFinite(count)) {
    throw new RangeError(
      `Invalid flip count: expected integer in [${MIN_FLIP_COUNT}, ${MAX_FLIP_COUNT}], received ${String(count)}`
    )
  }
  if (!Number.isInteger(count)) {
    throw new RangeError(
      `Invalid flip count: expected an integer, received ${String(count)}`
    )
  }
  if (count < MIN_FLIP_COUNT || count > MAX_FLIP_COUNT) {
    throw new RangeError(
      `Invalid flip count: must be between ${MIN_FLIP_COUNT} and ${MAX_FLIP_COUNT}, received ${count}`
    )
  }
  return count
}

let fallbackCounter = 0

function createFlipId(timestamp: number, index?: number): string {
  fallbackCounter = (fallbackCounter + 1) % 0xffffff
  const suffix = fallbackCounter.toString(36).padStart(4, '0')
  return index === undefined ? `${timestamp}-${suffix}` : `${timestamp}-${index}-${suffix}`
}

/**
 * Execute a single coin flip using an injectable RNG function.
 */
export function flipCoinOnce(
  rng: RngFn = defaultCryptoRng,
  options: { now?: number; id?: string; batchSize?: number } = {}
): CoinFlipRecord {
  if (typeof rng !== 'function') {
    throw new TypeError('RNG must be a function returning a number in [0, 1)')
  }
  const sample = assertValidSample(rng())
  const face = judgeCoinFace(sample)
  const timestamp = options.now ?? Date.now()
  const id = options.id ?? createFlipId(timestamp)

  const record: CoinFlipRecord = {
    id,
    face,
    sample,
    timestamp,
  }
  if (options.batchSize !== undefined) {
    record.batchSize = options.batchSize
  }
  return record
}

/**
 * Execute N coin flips (1 <= N <= 1000) and compute batch statistics.
 * Throws RangeError if `count` is invalid.
 */
export function flipCoinBatch(
  count: number,
  rng: RngFn = defaultCryptoRng,
  options: { now?: number; idPrefix?: string } = {}
): CoinFlipBatchResult {
  const validCount = assertValidFlipCount(count)
  if (typeof rng !== 'function') {
    throw new TypeError('RNG must be a function returning a number in [0, 1)')
  }

  const timestamp = options.now ?? Date.now()
  const records: CoinFlipRecord[] = []

  for (let i = 0; i < validCount; i++) {
    const id = options.idPrefix
      ? `${options.idPrefix}-${i}`
      : createFlipId(timestamp, i)
    records.push(
      flipCoinOnce(rng, {
        now: timestamp,
        id,
        batchSize: validCount > 1 ? validCount : undefined,
      })
    )
  }

  return {
    records,
    stats: computeCoinFlipStats(records),
  }
}

/**
 * Compute statistics and streak information from a chronological sequence of faces
 * (oldest first, newest last).
 */
export function computeCoinFlipStatsFromFaces(faces: readonly CoinFace[]): CoinFlipStats {
  const total = faces.length
  if (total === 0) {
    return {
      total: 0,
      heads: 0,
      tails: 0,
      headsPercent: 0,
      tailsPercent: 0,
      longestHeadsStreak: 0,
      longestTailsStreak: 0,
      longestStreak: { face: null, length: 0 },
      currentStreak: { face: null, length: 0 },
    }
  }

  let heads = 0
  let tails = 0
  let longestHeadsStreak = 0
  let longestTailsStreak = 0
  let longestFace: CoinFace | null = null
  let longestLen = 0

  let runFace: CoinFace | null = null
  let runLen = 0

  for (const face of faces) {
    if (face === 'heads') {
      heads += 1
    } else {
      tails += 1
    }

    if (face === runFace) {
      runLen += 1
    } else {
      runFace = face
      runLen = 1
    }

    if (face === 'heads' && runLen > longestHeadsStreak) {
      longestHeadsStreak = runLen
    } else if (face === 'tails' && runLen > longestTailsStreak) {
      longestTailsStreak = runLen
    }

    if (runLen > longestLen) {
      longestLen = runLen
      longestFace = face
    }
  }

  const headsPercent = (heads / total) * 100
  const tailsPercent = (tails / total) * 100

  return {
    total,
    heads,
    tails,
    headsPercent,
    tailsPercent,
    longestHeadsStreak,
    longestTailsStreak,
    longestStreak: { face: longestFace, length: longestLen },
    currentStreak: { face: runFace, length: runLen },
  }
}

/**
 * Compute statistics from chronological CoinFlipRecord[] (oldest first, newest last).
 */
export function computeCoinFlipStats(records: readonly CoinFlipRecord[]): CoinFlipStats {
  return computeCoinFlipStatsFromFaces(records.map(r => r.face))
}

/**
 * Compute the next CSS `rotateY(...)` angle (in degrees) so the coin always spins
 * forward smoothly and settles cleanly on the target face:
 *   - 0 deg (mod 360)   -> 'heads'
 *   - 180 deg (mod 360) -> 'tails'
 */
export function computeNextCoinRotation(
  currentDeg: number,
  targetFace: CoinFace,
  minExtraTurns: number = DEFAULT_MIN_EXTRA_TURNS
): number {
  const safeCurrent = Number.isFinite(currentDeg) ? currentDeg : 0
  const turns =
    Number.isFinite(minExtraTurns) && minExtraTurns >= 1 ? Math.floor(minExtraTurns) : 1
  const targetMod = targetFace === 'heads' ? 0 : 180

  const base = safeCurrent + turns * 360
  const normalizedBase = ((base % 360) + 360) % 360
  const delta = (targetMod - normalizedBase + 360) % 360
  return base + delta
}

/**
 * Determine which coin face is facing the viewer for a given `rotateY` degree angle.
 * Expects exact multiples of 180 deg (or rounds to nearest 180 deg face).
 */
export function getDisplayedFaceFromRotation(deg: number): CoinFace {
  const normalized = ((deg % 360) + 360) % 360
  return normalized >= 90 && normalized < 270 ? 'tails' : 'heads'
}

/**
 * Format timestamp as HH:MM:SS local time.
 */
export function formatTimestamp(timestamp: number): string {
  const d = new Date(timestamp)
  if (Number.isNaN(d.getTime())) return ''
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

/**
 * Format compact sequence string (newest last, chronological order).
 */
export function formatSequenceText(
  records: readonly CoinFlipRecord[],
  headsShort: string,
  tailsShort: string,
  maxItems: number = 200
): { text: string; truncated: boolean } {
  const truncated = records.length > maxItems
  const slice = truncated ? records.slice(records.length - maxItems) : records
  const sep = headsShort.length === 1 && tailsShort.length === 1 ? ' ' : ', '
  const text = slice.map(r => (r.face === 'heads' ? headsShort : tailsShort)).join(sep)
  return { text, truncated }
}

/**
 * Format full coin flip statistics and sequence for copying to clipboard.
 */
export function formatCoinFlipSummary(
  stats: CoinFlipStats,
  records: readonly CoinFlipRecord[],
  labels: CoinCopyLabels,
  maxSequenceItems: number = 200
): string {
  if (stats.total === 0) return ''

  const faceLabel = (face: CoinFace | null) =>
    face === 'heads' ? labels.heads : face === 'tails' ? labels.tails : '-'

  const seq = formatSequenceText(
    records,
    labels.headsShort,
    labels.tailsShort,
    maxSequenceItems
  )

  const lines = [
    labels.title,
    `${labels.total}: ${stats.total}`,
    `${labels.heads}: ${stats.heads} (${stats.headsPercent.toFixed(1)}%)`,
    `${labels.tails}: ${stats.tails} (${stats.tailsPercent.toFixed(1)}%)`,
    `${labels.longestStreak}: ${stats.longestStreak.length} (${faceLabel(stats.longestStreak.face)})`,
    `${labels.longestHeadsStreak}: ${stats.longestHeadsStreak}`,
    `${labels.longestTailsStreak}: ${stats.longestTailsStreak}`,
    `${labels.currentStreak}: ${stats.currentStreak.length} (${faceLabel(stats.currentStreak.face)})`,
    `${labels.sequence}: ${seq.text}`,
  ]

  if (seq.truncated) {
    lines.push(labels.truncatedNote(maxSequenceItems, records.length))
  }

  return lines.join('\n')
}
