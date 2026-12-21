export type Lang = 'zh-CN' | 'en-US' | 'ja-JP'

export type StrengthLevel = 'very-weak' | 'weak' | 'fair' | 'strong' | 'very-strong'

export type WeakPatternType =
  | 'common-password'
  | 'digits-only'
  | 'sequential'
  | 'keyboard-sequence'
  | 'repeated'
  | 'date-pattern'

export type CrackScenarioId =
  | 'online-throttled'
  | 'offline-slow-hash'
  | 'offline-fast-hash'
  | 'gpu-cluster'

export type SuggestionCode =
  | 'min-length-12'
  | 'min-length-16'
  | 'add-uppercase'
  | 'add-lowercase'
  | 'add-digits'
  | 'add-symbols'
  | 'avoid-common'
  | 'avoid-digits-only'
  | 'avoid-sequential'
  | 'avoid-keyboard'
  | 'avoid-repeated'
  | 'avoid-date'
  | 'already-strong'

export interface CharacterSetAnalysis {
  hasLower: boolean
  hasUpper: boolean
  hasDigit: boolean
  hasSymbol: boolean
  hasSpace: boolean
  hasUnicode: boolean
  classCount: number
  poolSize: number
}

export interface WeakPatternMatch {
  type: WeakPatternType
  penaltyScore: number
  penaltyBits: number
  matched?: string
}

export interface CrackTimeEstimate {
  id: CrackScenarioId
  guessesPerSecond: number
  log10Seconds: number
  seconds: number
}

export interface RuleCheck {
  id:
    | 'len-8'
    | 'len-12'
    | 'len-16'
    | 'has-upper'
    | 'has-lower'
    | 'has-digit'
    | 'has-symbol'
    | 'no-common'
    | 'no-sequential'
    | 'no-keyboard'
    | 'no-repeated'
    | 'no-date'
  passed: boolean
}

export interface PasswordAnalysis {
  isEmpty: boolean
  length: number
  charset: CharacterSetAnalysis
  rawEntropyBits: number
  effectiveEntropyBits: number
  log10Combinations: number
  combinationsExact: number | null
  score: number
  level: StrengthLevel
  weakPatterns: WeakPatternMatch[]
  crackTimes: CrackTimeEstimate[]
  checks: RuleCheck[]
  suggestions: SuggestionCode[]
}

// 内置常见弱密码小样本词表（小写比对，纯本地离线检测）
export const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  '123456', '123456789', '12345678', '12345', '1234567', '1234567890', '123123',
  '1234', '123', '000000', '111111', '222222', '654321', '666666', '888888',
  '999999', '123321', '112233', '00000000', '11111111', '88888888',
  'password', 'password1', 'password123', 'passw0rd', 'p@ssw0rd', 'p@ssword',
  'passwd', 'pass123', 'pass1234', 'qwerty', 'qwerty123', 'qwertyuiop',
  'qwertz', 'azerty', 'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm',
  'abc123', 'abc123456', 'abcd1234', 'a123456', '123456a', 'aa123456',
  'admin', 'admin123', 'admin1234', 'administrator', 'root', 'root123',
  'toor', 'user', 'guest', 'test', 'test123', 'demo', 'changeme', 'default',
  'letmein', 'welcome', 'welcome1', 'welcome123', 'monkey', 'dragon', 'master',
  'sunshine', 'princess', 'football', 'baseball', 'basketball', 'soccer',
  'iloveyou', 'shadow', 'superman', 'batman', 'michael', 'charlie', 'jessica',
  'ashley', 'daniel', 'jordan', 'freedom', 'whatever', 'trustno1', 'starwars',
  'pokemon', 'computer', 'internet', 'secret', 'matrix', 'qwerty1',
  'woaini', 'woaini1314', '5201314', '1314520', 'woaini520', 'nihao123',
  'qazwsx', '1qaz2wsx', '1q2w3e4r', '1q2w3e4r5t', 'qwe123', 'qweasd', 'zaq12wsx',
  '0987654321', '987654321', '1234qwer', 'qwer1234', 'asdf1234', 'zxcv1234',
  '2020', '2021', '2022', '2023', '2024', '2025', '2026',
])

export const CRACK_SCENARIOS: ReadonlyArray<{
  id: CrackScenarioId
  guessesPerSecond: number
}> = [
  { id: 'online-throttled', guessesPerSecond: 100 / 3600 }, // 100 guesses / hour
  { id: 'offline-slow-hash', guessesPerSecond: 1e4 }, // 10^4 guesses / sec (bcrypt / Argon2)
  { id: 'offline-fast-hash', guessesPerSecond: 1e10 }, // 10^10 guesses / sec (single GPU MD5/SHA)
  { id: 'gpu-cluster', guessesPerSecond: 1e13 }, // 10^13 guesses / sec (GPU cluster)
]

const KEYBOARD_PATTERNS: readonly string[] = [
  '1234567890-=',
  '!@#$%^&*()_+',
  'qwertyuiop[]\\',
  'asdfghjkl;\'',
  'zxcvbnm,./',
  '1qaz2wsx3edc4rfv5tgb6yhn7ujm8ik,9ol.0p;/',
  '1q2w3e4r5t6y7u8i9o0p',
  'qazwsxedcrfvtgbyhnujmikolp',
  'zaq1xsw2cde3vfr4bgt5nhy6mju7',
  '0p;/9ol.8ik,7ujm6yhn5tgb4rfv3edc2wsx1qaz',
]

const LOG10_2 = Math.log10(2)

export function analyzeCharset(password: string): CharacterSetAnalysis {
  const hasLower = /[a-z]/.test(password)
  const hasUpper = /[A-Z]/.test(password)
  const hasDigit = /[0-9]/.test(password)
  const hasSpace = / /.test(password)
  const hasSymbol = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/.test(password)
  const hasUnicode = /[^\x20-\x7E]/.test(password)

  let poolSize = 0
  if (hasLower) poolSize += 26
  if (hasUpper) poolSize += 26
  if (hasDigit) poolSize += 10
  if (hasSymbol) poolSize += 32
  if (hasSpace) poolSize += 1
  if (hasUnicode) poolSize += 100

  const classCount = [
    hasLower,
    hasUpper,
    hasDigit,
    hasSymbol || hasSpace || hasUnicode,
  ].filter(Boolean).length

  return {
    hasLower,
    hasUpper,
    hasDigit,
    hasSymbol: hasSymbol || hasSpace || hasUnicode,
    hasSpace,
    hasUnicode,
    classCount,
    poolSize,
  }
}

export function isCommonWeakPassword(password: string): boolean {
  const lower = password.toLowerCase()
  if (COMMON_PASSWORDS.has(lower)) return true
  // Check common password + 1-2 trailing digits or simple punctuation (e.g. password1!, admin2024)
  const stripped = lower.replace(/[!@#$%^&*?._-]+$/, '').replace(/\d{1,4}$/, '')
  if (stripped.length >= 4 && COMMON_PASSWORDS.has(stripped)) return true
  return false
}

export function findSequentialRun(password: string): string | null {
  const lower = password.toLowerCase()
  let best = ''
  let i = 0

  while (i < lower.length - 2) {
    const a = lower.charCodeAt(i)
    const b = lower.charCodeAt(i + 1)
    const diff = b - a
    const isAlphaNum = (code: number) =>
      (code >= 48 && code <= 57) || (code >= 97 && code <= 122)

    if ((diff === 1 || diff === -1) && isAlphaNum(a) && isAlphaNum(b)) {
      let j = i + 2
      while (
        j < lower.length &&
        isAlphaNum(lower.charCodeAt(j)) &&
        lower.charCodeAt(j) - lower.charCodeAt(j - 1) === diff
      ) {
        j++
      }
      const runLen = j - i
      if (runLen >= 3 && runLen > best.length) {
        best = password.slice(i, j)
      }
      i = j - 1
    } else {
      i++
    }
  }

  return best.length >= 3 ? best : null
}

export function findKeyboardSequence(password: string): string | null {
  const lower = password.toLowerCase()
  if (lower.length < 4) return null

  let best = ''
  for (const pattern of KEYBOARD_PATTERNS) {
    const reversed = pattern.split('').reverse().join('')
    for (const dir of [pattern, reversed]) {
      for (let len = Math.min(lower.length, dir.length); len >= 4; len--) {
        if (len <= best.length) break
        for (let start = 0; start <= lower.length - len; start++) {
          const sub = lower.slice(start, start + len)
          // Avoid double-flagging pure numeric runs like 1234 already caught by sequential,
          // unless it mixes non-digit keyboard keys
          if (/^\d+$/.test(sub)) continue
          if (dir.includes(sub)) {
            best = password.slice(start, start + len)
            break
          }
        }
        if (best.length === len) break
      }
    }
  }

  return best.length >= 4 ? best : null
}

export function findRepeatedPattern(password: string): string | null {
  const charRepeat = password.match(/(.)\1{2,}/)
  if (charRepeat) return charRepeat[0]

  const chunkRepeat = password.match(/(.{2,4})\1{1,}/)
  if (chunkRepeat && chunkRepeat[0].length >= 6) return chunkRepeat[0]

  return null
}

export function findDatePattern(password: string): string | null {
  // YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD
  const sepDate = password.match(
    /(?:19|20)\d{2}[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01])/
  )
  if (sepDate) return sepDate[0]

  // Compact YYYYMMDD
  const compactYmd = password.match(/(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])/)
  if (compactYmd) return compactYmd[0]

  // Compact DDMMYYYY or MMDDYYYY
  const compactDmy = password.match(/(?:0[1-9]|[12]\d|3[01])(?:0[1-9]|1[0-2])(?:19|20)\d{2}/)
  if (compactDmy) return compactDmy[0]

  const compactMdy = password.match(/(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:19|20)\d{2}/)
  if (compactMdy) return compactMdy[0]

  // Standalone 4-digit year (1940-2039)
  const yearMatch = password.match(/(?:19[4-9]\d|20[0-3]\d)/)
  if (yearMatch) return yearMatch[0]

  return null
}

export function analyzePassword(password: string): PasswordAnalysis {
  if (!password) {
    return {
      isEmpty: true,
      length: 0,
      charset: {
        hasLower: false,
        hasUpper: false,
        hasDigit: false,
        hasSymbol: false,
        hasSpace: false,
        hasUnicode: false,
        classCount: 0,
        poolSize: 0,
      },
      rawEntropyBits: 0,
      effectiveEntropyBits: 0,
      log10Combinations: 0,
      combinationsExact: 0,
      score: 0,
      level: 'very-weak',
      weakPatterns: [],
      crackTimes: [],
      checks: [],
      suggestions: [],
    }
  }

  const length = password.length
  const charset = analyzeCharset(password)
  const rawEntropyBits =
    charset.poolSize > 0 ? Math.round(length * Math.log2(charset.poolSize) * 10) / 10 : 0
  const log10Combinations =
    charset.poolSize > 0 ? length * Math.log10(charset.poolSize) : 0
  const combinationsExact =
    log10Combinations <= 15 && charset.poolSize > 0
      ? Math.round(Math.pow(charset.poolSize, length))
      : null

  const isCommon = isCommonWeakPassword(password)
  const isDigitsOnly = /^\d+$/.test(password)
  const sequentialMatch = findSequentialRun(password)
  const keyboardMatch = findKeyboardSequence(password)
  const repeatedMatch = findRepeatedPattern(password)
  const dateMatch = findDatePattern(password)

  const weakPatterns: WeakPatternMatch[] = []
  let effectiveEntropyBits = rawEntropyBits

  if (isCommon) {
    const penaltyBits = Math.max(0, Math.round((effectiveEntropyBits - 10) * 10) / 10)
    weakPatterns.push({
      type: 'common-password',
      penaltyScore: 50,
      penaltyBits,
      matched: password,
    })
    effectiveEntropyBits = Math.min(effectiveEntropyBits, 10)
  }

  if (isDigitsOnly) {
    const penaltyBits = Math.round(Math.min(effectiveEntropyBits * 0.25, 12) * 10) / 10
    weakPatterns.push({
      type: 'digits-only',
      penaltyScore: 15,
      penaltyBits,
    })
    effectiveEntropyBits = Math.max(0, effectiveEntropyBits - penaltyBits)
  }

  if (sequentialMatch) {
    const penaltyBits = Math.round(Math.min(sequentialMatch.length * 3, 18) * 10) / 10
    weakPatterns.push({
      type: 'sequential',
      penaltyScore: 12,
      penaltyBits,
      matched: sequentialMatch,
    })
    effectiveEntropyBits = Math.max(0, effectiveEntropyBits - penaltyBits)
  }

  if (keyboardMatch) {
    const penaltyBits = Math.round(Math.min(keyboardMatch.length * 3.5, 22) * 10) / 10
    weakPatterns.push({
      type: 'keyboard-sequence',
      penaltyScore: 15,
      penaltyBits,
      matched: keyboardMatch,
    })
    effectiveEntropyBits = Math.max(0, effectiveEntropyBits - penaltyBits)
  }

  if (repeatedMatch) {
    const penaltyBits = Math.round(Math.min(repeatedMatch.length * 3, 18) * 10) / 10
    weakPatterns.push({
      type: 'repeated',
      penaltyScore: 12,
      penaltyBits,
      matched: repeatedMatch,
    })
    effectiveEntropyBits = Math.max(0, effectiveEntropyBits - penaltyBits)
  }

  if (dateMatch) {
    const penaltyBits = Math.round(Math.min(dateMatch.length * 2.5, 16) * 10) / 10
    weakPatterns.push({
      type: 'date-pattern',
      penaltyScore: 10,
      penaltyBits,
      matched: dateMatch,
    })
    effectiveEntropyBits = Math.max(0, effectiveEntropyBits - penaltyBits)
  }

  effectiveEntropyBits = Math.round(effectiveEntropyBits * 10) / 10

  // Score calculation (0 - 100)
  let score = 0
  score += Math.min(length * 3, 36) // up to 36 pts for length (12+ chars)
  if (length >= 16) score += 6
  score += charset.classCount * 8 // up to 32 pts for character diversity
  score += Math.min(Math.round(effectiveEntropyBits / 3.5), 26) // up to 26 pts for entropy

  for (const wp of weakPatterns) {
    if (wp.type !== 'common-password') {
      score -= wp.penaltyScore
    }
  }
  if (isCommon) {
    score = Math.min(score, 12)
  }
  if (length < 6) {
    score = Math.min(score, 25)
  }
  score = Math.max(0, Math.min(100, Math.round(score)))

  const level: StrengthLevel =
    score < 20
      ? 'very-weak'
      : score < 40
        ? 'weak'
        : score < 60
          ? 'fair'
          : score < 80
            ? 'strong'
            : 'very-strong'

  // Crack time estimation across 4 speed tiers using effective entropy
  // Average guesses = 0.5 * 2^H = 2^(H - 1)
  const log10AvgGuesses = Math.max(0, effectiveEntropyBits - 1) * LOG10_2
  const crackTimes: CrackTimeEstimate[] = CRACK_SCENARIOS.map(scenario => {
    const log10Seconds = log10AvgGuesses - Math.log10(scenario.guessesPerSecond)
    const seconds = log10Seconds > 300 ? Number.POSITIVE_INFINITY : Math.pow(10, log10Seconds)
    return {
      id: scenario.id,
      guessesPerSecond: scenario.guessesPerSecond,
      log10Seconds,
      seconds,
    }
  })

  const checks: RuleCheck[] = [
    { id: 'len-8', passed: length >= 8 },
    { id: 'len-12', passed: length >= 12 },
    { id: 'len-16', passed: length >= 16 },
    { id: 'has-upper', passed: charset.hasUpper },
    { id: 'has-lower', passed: charset.hasLower },
    { id: 'has-digit', passed: charset.hasDigit },
    { id: 'has-symbol', passed: charset.hasSymbol },
    { id: 'no-common', passed: !isCommon },
    { id: 'no-sequential', passed: !sequentialMatch },
    { id: 'no-keyboard', passed: !keyboardMatch },
    { id: 'no-repeated', passed: !repeatedMatch },
    { id: 'no-date', passed: !dateMatch },
  ]

  const suggestions: SuggestionCode[] = []
  if (isCommon) suggestions.push('avoid-common')
  if (isDigitsOnly) suggestions.push('avoid-digits-only')
  if (length < 12) {
    suggestions.push('min-length-12')
  } else if (length < 16) {
    suggestions.push('min-length-16')
  }
  if (!charset.hasUpper) suggestions.push('add-uppercase')
  if (!charset.hasLower) suggestions.push('add-lowercase')
  if (!charset.hasDigit) suggestions.push('add-digits')
  if (!charset.hasSymbol) suggestions.push('add-symbols')
  if (sequentialMatch) suggestions.push('avoid-sequential')
  if (keyboardMatch) suggestions.push('avoid-keyboard')
  if (repeatedMatch) suggestions.push('avoid-repeated')
  if (dateMatch) suggestions.push('avoid-date')
  if (suggestions.length === 0) suggestions.push('already-strong')

  return {
    isEmpty: false,
    length,
    charset,
    rawEntropyBits,
    effectiveEntropyBits,
    log10Combinations,
    combinationsExact,
    score,
    level,
    weakPatterns,
    crackTimes,
    checks,
    suggestions,
  }
}

export function formatCombinations(
  log10Combinations: number,
  exact: number | null,
  lang: Lang
): string {
  if (log10Combinations <= 0) return '0'
  if (exact !== null && exact < 1e9) {
    return exact.toLocaleString(lang === 'zh-CN' ? 'zh-CN' : lang === 'ja-JP' ? 'ja-JP' : 'en-US')
  }
  const exp = Math.floor(log10Combinations)
  const mantissa = Math.pow(10, log10Combinations - exp)
  return `${mantissa.toFixed(2)} × 10^${exp}`
}

export function formatCrackTime(log10Seconds: number, lang: Lang): string {
  if (!Number.isFinite(log10Seconds)) {
    return lang === 'zh-CN'
      ? '超过宇宙年龄'
      : lang === 'ja-JP'
        ? '宇宙の年齢以上'
        : 'Longer than the age of the universe'
  }

  // < 1 millisecond
  if (log10Seconds < -3) {
    return lang === 'zh-CN' ? '瞬间（< 1 毫秒）' : lang === 'ja-JP' ? '一瞬（1ミリ秒未満）' : 'Instant (< 1 ms)'
  }

  // < 1 second
  if (log10Seconds < 0) {
    return lang === 'zh-CN' ? '不到 1 秒' : lang === 'ja-JP' ? '1 秒未満' : '< 1 second'
  }

  // > 10^15 years (log10(31557600) ≈ 7.499, so log10Seconds > 22.5)
  if (log10Seconds > 22.5) {
    return lang === 'zh-CN'
      ? '超过宇宙年龄'
      : lang === 'ja-JP'
        ? '宇宙の年齢以上'
        : 'Longer than the age of the universe'
  }

  const seconds = Math.pow(10, log10Seconds)

  if (seconds < 60) {
    const n = Math.max(1, Math.round(seconds))
    return lang === 'zh-CN' ? `约 ${n} 秒` : lang === 'ja-JP' ? `約 ${n} 秒` : `~${n} sec`
  }

  const minutes = seconds / 60
  if (minutes < 60) {
    const n = Math.round(minutes)
    return lang === 'zh-CN' ? `约 ${n} 分钟` : lang === 'ja-JP' ? `約 ${n} 分` : `~${n} min`
  }

  const hours = minutes / 60
  if (hours < 24) {
    const n = Math.round(hours)
    return lang === 'zh-CN' ? `约 ${n} 小时` : lang === 'ja-JP' ? `約 ${n} 時間` : `~${n} hr`
  }

  const days = hours / 24
  if (days < 30) {
    const n = Math.round(days)
    return lang === 'zh-CN' ? `约 ${n} 天` : lang === 'ja-JP' ? `約 ${n} 日` : `~${n} days`
  }

  const months = days / 30.4375
  if (months < 12) {
    const n = Math.round(months)
    return lang === 'zh-CN' ? `约 ${n} 个月` : lang === 'ja-JP' ? `約 ${n} か月` : `~${n} months`
  }

  const years = days / 365.25
  if (years < 1000) {
    const n = Math.round(years)
    return lang === 'zh-CN' ? `约 ${n} 年` : lang === 'ja-JP' ? `約 ${n} 年` : `~${n} years`
  }

  if (years < 1e6) {
    const n = (years / 1e3).toFixed(1)
    return lang === 'zh-CN' ? `约 ${n} 千年` : lang === 'ja-JP' ? `約 ${n} 千年` : `~${n} thousand years`
  }

  if (years < 1e9) {
    const n = (years / 1e6).toFixed(1)
    return lang === 'zh-CN' ? `约 ${n} 百万年` : lang === 'ja-JP' ? `約 ${n} 百万年` : `~${n} million years`
  }

  if (years < 1e12) {
    const n = (years / 1e9).toFixed(1)
    return lang === 'zh-CN' ? `约 ${n} 十亿年` : lang === 'ja-JP' ? `約 ${n} 十億年` : `~${n} billion years`
  }

  const n = (years / 1e12).toFixed(1)
  return lang === 'zh-CN' ? `约 ${n} 万亿年` : lang === 'ja-JP' ? `約 ${n} 兆年` : `~${n} trillion years`
}
