export const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz'
export const NUMBER_CHARS = '0123456789'
export const SYMBOL_CHARS = '!@#$%^&*()_+-=[]{}|;:,.<>?'
export const AMBIGUOUS_CHARS = new Set(['0', 'O', 'o', '1', 'l', 'I'])

export const MIN_PASSWORD_LENGTH = 4
export const MAX_PASSWORD_LENGTH = 64
export const DEFAULT_PASSWORD_LENGTH = 16
export const MIN_BATCH_COUNT = 1
export const MAX_BATCH_COUNT = 10

export type StrengthLevel = 'weak' | 'medium' | 'strong' | 'very_strong'

export type PasswordErrorCode = 'NO_CHARSET_SELECTED' | 'INSUFFICIENT_UNIQUE_CHARS'

export interface PasswordGeneratorOptions {
  length: number
  uppercase: boolean
  lowercase: boolean
  numbers: boolean
  symbols: boolean
  excludeAmbiguous: boolean
  excludeDuplicates: boolean
  count: number
}

export interface CrackTimeInfo {
  seconds: number
  tier:
    | 'instant'
    | 'seconds'
    | 'minutes'
    | 'hours'
    | 'days'
    | 'years'
    | 'millennia'
    | 'millions_years'
    | 'billions_years'
  value: number
}

export interface PasswordStrengthReport {
  level: StrengthLevel
  score: number // 0 - 100
  entropyBits: number
  poolSize: number
  crackTime: CrackTimeInfo
}

export interface GeneratedPasswordItem {
  password: string
  strength: PasswordStrengthReport
}

export interface PasswordGenerationResult {
  items: GeneratedPasswordItem[]
  poolSize: number
  maxUniqueLength: number
  error: PasswordErrorCode | null
}

export type PresetId = 'strong-16' | 'memorable-12' | 'pin-6'

export interface PasswordPreset {
  id: PresetId
  options: PasswordGeneratorOptions
}

export const DEFAULT_OPTIONS: PasswordGeneratorOptions = {
  length: DEFAULT_PASSWORD_LENGTH,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false,
  excludeDuplicates: false,
  count: 1,
}

export const PASSWORD_PRESETS: PasswordPreset[] = [
  {
    id: 'strong-16',
    options: {
      length: 16,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: false,
      excludeDuplicates: false,
      count: 1,
    },
  },
  {
    id: 'memorable-12',
    options: {
      length: 12,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: false,
      excludeAmbiguous: true,
      excludeDuplicates: false,
      count: 1,
    },
  },
  {
    id: 'pin-6',
    options: {
      length: 6,
      uppercase: false,
      lowercase: false,
      numbers: true,
      symbols: false,
      excludeAmbiguous: false,
      excludeDuplicates: false,
      count: 1,
    },
  },
]

/**
 * Unbiased cryptographic random integer in [0, max).
 * Uses rejection sampling on crypto.getRandomValues (never Math.random).
 */
export function cryptoRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError('max must be a positive integer')
  }
  if (max === 1) return 0
  const maxUint32 = 0x100000000
  const limit = Math.floor(maxUint32 / max) * max
  const buf = new Uint32Array(1)
  while (true) {
    crypto.getRandomValues(buf)
    const value = buf[0]
    if (value < limit) {
      return value % max
    }
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function clampLength(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_PASSWORD_LENGTH
  return Math.min(MAX_PASSWORD_LENGTH, Math.max(MIN_PASSWORD_LENGTH, Math.round(value)))
}

export function clampCount(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(MAX_BATCH_COUNT, Math.max(MIN_BATCH_COUNT, Math.round(value)))
}

function filterChars(chars: string, excludeAmbiguous: boolean): string[] {
  const list = chars.split('')
  return excludeAmbiguous ? list.filter(c => !AMBIGUOUS_CHARS.has(c)) : list
}

export function buildCharacterSets(options: Pick<
  PasswordGeneratorOptions,
  'uppercase' | 'lowercase' | 'numbers' | 'symbols' | 'excludeAmbiguous'
>): { sets: string[][]; pool: string[] } {
  const sets: string[][] = []
  if (options.uppercase) sets.push(filterChars(UPPERCASE_CHARS, options.excludeAmbiguous))
  if (options.lowercase) sets.push(filterChars(LOWERCASE_CHARS, options.excludeAmbiguous))
  if (options.numbers) sets.push(filterChars(NUMBER_CHARS, options.excludeAmbiguous))
  if (options.symbols) sets.push(filterChars(SYMBOL_CHARS, options.excludeAmbiguous))

  const nonEmptySets = sets.filter(s => s.length > 0)
  const pool = Array.from(new Set(nonEmptySets.flat()))
  return { sets: nonEmptySets, pool }
}

export function estimateCrackTime(entropyBits: number): CrackTimeInfo {
  if (entropyBits <= 0) {
    return { seconds: 0, tier: 'instant', value: 0 }
  }
  // 10^10 guesses/sec, average crack time = 2^(entropy - 1) / 10^10
  const log10Seconds = (entropyBits - 1) * Math.LOG10E * Math.LN2 - 10
  if (log10Seconds > 20) {
    return { seconds: Number.POSITIVE_INFINITY, tier: 'billions_years', value: 1e11 }
  }
  const seconds = Math.pow(2, entropyBits - 1) / 1e10
  if (seconds < 1) {
    return { seconds, tier: 'instant', value: seconds }
  }
  if (seconds < 60) {
    return { seconds, tier: 'seconds', value: Math.round(seconds) }
  }
  const minutes = seconds / 60
  if (minutes < 60) {
    return { seconds, tier: 'minutes', value: Math.round(minutes) }
  }
  const hours = minutes / 60
  if (hours < 24) {
    return { seconds, tier: 'hours', value: Math.round(hours) }
  }
  const days = hours / 24
  if (days < 365) {
    return { seconds, tier: 'days', value: Math.round(days) }
  }
  const years = days / 365
  if (years < 1000) {
    return { seconds, tier: 'years', value: Math.round(years) }
  }
  if (years < 1e6) {
    return { seconds, tier: 'millennia', value: Number((years / 1000).toFixed(1)) }
  }
  if (years < 1e9) {
    return { seconds, tier: 'millions_years', value: Number((years / 1e6).toFixed(1)) }
  }
  return { seconds, tier: 'billions_years', value: Number((years / 1e9).toFixed(1)) }
}

export function evaluatePasswordStrength(
  password: string,
  poolSizeOverride?: number,
  excludeDuplicates = false
): PasswordStrengthReport {
  const len = password.length
  let inferredPool = 0
  if (/[A-Z]/.test(password)) inferredPool += UPPERCASE_CHARS.length
  if (/[a-z]/.test(password)) inferredPool += LOWERCASE_CHARS.length
  if (/[0-9]/.test(password)) inferredPool += NUMBER_CHARS.length
  if (/[^A-Za-z0-9]/.test(password)) inferredPool += SYMBOL_CHARS.length

  const poolSize = poolSizeOverride && poolSizeOverride > 0 ? poolSizeOverride : inferredPool

  let entropyBits = 0
  if (poolSize > 0 && len > 0) {
    if (excludeDuplicates && len <= poolSize) {
      for (let i = 0; i < len; i++) {
        entropyBits += Math.log2(poolSize - i)
      }
    } else {
      entropyBits = len * Math.log2(poolSize)
    }
  }
  entropyBits = Number(entropyBits.toFixed(1))

  let level: StrengthLevel
  if (entropyBits < 36) {
    level = 'weak'
  } else if (entropyBits < 60) {
    level = 'medium'
  } else if (entropyBits < 80) {
    level = 'strong'
  } else {
    level = 'very_strong'
  }

  // Normalized 0..100 score (128 bits => 100)
  const score = Math.min(100, Math.max(len > 0 ? 8 : 0, Math.round((entropyBits / 110) * 100)))
  const crackTime = estimateCrackTime(entropyBits)

  return {
    level,
    score,
    entropyBits,
    poolSize,
    crackTime,
  }
}

function generateOnePassword(
  length: number,
  sets: string[][],
  pool: string[],
  excludeDuplicates: boolean
): string {
  const chars: string[] = []
  const used = new Set<string>()

  // Guarantee at least one character from each enabled set when length permits
  const shuffledSets = shuffleArray(sets)
  for (const set of shuffledSets) {
    if (chars.length >= length) break
    const candidates = excludeDuplicates ? set.filter(c => !used.has(c)) : set
    if (candidates.length === 0) continue
    const picked = candidates[cryptoRandomInt(candidates.length)]
    chars.push(picked)
    if (excludeDuplicates) used.add(picked)
  }

  if (excludeDuplicates) {
    let remainingPool = pool.filter(c => !used.has(c))
    while (chars.length < length && remainingPool.length > 0) {
      const idx = cryptoRandomInt(remainingPool.length)
      const picked = remainingPool[idx]
      chars.push(picked)
      used.add(picked)
      remainingPool = remainingPool.filter(c => c !== picked)
    }
  } else {
    while (chars.length < length) {
      chars.push(pool[cryptoRandomInt(pool.length)])
    }
  }

  return shuffleArray(chars).join('')
}

export function generatePasswords(rawOptions: PasswordGeneratorOptions): PasswordGenerationResult {
  const length = clampLength(rawOptions.length)
  const count = clampCount(rawOptions.count)
  const { sets, pool } = buildCharacterSets(rawOptions)

  if (sets.length === 0 || pool.length === 0) {
    return {
      items: [],
      poolSize: 0,
      maxUniqueLength: 0,
      error: 'NO_CHARSET_SELECTED',
    }
  }

  if (rawOptions.excludeDuplicates && length > pool.length) {
    return {
      items: [],
      poolSize: pool.length,
      maxUniqueLength: pool.length,
      error: 'INSUFFICIENT_UNIQUE_CHARS',
    }
  }

  const items: GeneratedPasswordItem[] = []
  const seenPasswords = new Set<string>()

  for (let i = 0; i < count; i++) {
    let pwd = generateOnePassword(length, sets, pool, rawOptions.excludeDuplicates)
    let attempts = 0
    while (seenPasswords.has(pwd) && attempts < 25) {
      pwd = generateOnePassword(length, sets, pool, rawOptions.excludeDuplicates)
      attempts++
    }
    seenPasswords.add(pwd)
    items.push({
      password: pwd,
      strength: evaluatePasswordStrength(pwd, pool.length, rawOptions.excludeDuplicates),
    })
  }

  return {
    items,
    poolSize: pool.length,
    maxUniqueLength: pool.length,
    error: null,
  }
}
