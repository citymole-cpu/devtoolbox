export type DotenvReplacementMode = 'empty' | 'placeholder' | 'typed'

export type SecretReason =
  | 'known-prefix'
  | 'high-entropy'
  | 'sensitive-key'
  | 'url-credentials'

export type DotenvErrorCode =
  | 'MISSING_EQUALS'
  | 'INVALID_KEY'
  | 'UNCLOSED_QUOTE'

export interface DotenvOptions {
  mode: DotenvReplacementMode
  preserveInlineComments: boolean
  preserveExportPrefix: boolean
  preserveQuotes: boolean
}

export interface ClearedSecretEntry {
  key: string
  line: number
  reason: SecretReason
  prefixMatched?: string
}

export interface DotenvLineError {
  line: number
  raw: string
  code: DotenvErrorCode
}

export interface DotenvStats {
  totalLines: number
  entryCount: number
  commentCount: number
  blankCount: number
  clearedSecretCount: number
  preservedTypedCount: number
  errorCount: number
}

export interface DotenvResult {
  ok: boolean
  output: string
  errors: DotenvLineError[]
  clearedSecrets: ClearedSecretEntry[]
  stats: DotenvStats
}

export interface DotenvPreset {
  id: string
  mode: DotenvReplacementMode
  content: string
}

export const DEFAULT_DOTENV_OPTIONS: DotenvOptions = {
  mode: 'typed',
  preserveInlineComments: true,
  preserveExportPrefix: true,
  preserveQuotes: true,
}

export const DOTENV_PRESETS: DotenvPreset[] = [
  {
    id: 'fullstack-app',
    mode: 'typed',
    content: [
      '# Application settings',
      'APP_NAME="DevToolBox Demo"',
      'APP_ENV=production',
      'PORT=3000 # HTTP listen port',
      'DEBUG=false',
      'SUPPORT_EMAIL=ops@example.org',
      '',
      '# Database & Cache',
      'DATABASE_URL=postgres://admin:demoPass123@db.internal:5432/app_prod?sslmode=require',
      'REDIS_URL=redis://:cachePass99@redis.internal:6379/0',
      'PUBLIC_API_URL=https://api.example.org/v1?region=us',
      '',
      '# Third-party keys & secrets',
      'export OPENAI_API_KEY=sk-demo-placeholder-987654',
      'GITHUB_TOKEN=ghp_demo1234567890',
      'JWT_SECRET=9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      'SIGNING_SALT=mK9pQ2vX7nR4tL8wB3zF6jH1cY5dA0eG',
      'THEME_COLOR=#3b82f6',
      'CALLBACK_QUERY=mode=strict&ver=2',
    ].join('\n'),
  },
  {
    id: 'docker-export',
    mode: 'placeholder',
    content: [
      '# Exported shell variables',
      'export SERVICE_NAME="billing-worker"',
      'export WORKER_CONCURRENCY=8',
      'export SENTRY_DSN=https://publicKey123@o12345.ingest.sentry.io/67890',
      'export STRIPE_KEY=sk_test_demo_1234567890',
      'export DB_PASSWORD=localDevPassword!',
      'export LOG_LEVEL=info # debug | info | warn | error',
    ].join('\n'),
  },
  {
    id: 'minimal-empty',
    mode: 'empty',
    content: [
      '# Minimal service config',
      'HOST=127.0.0.1',
      'PORT=8080',
      'API_KEY=xoxb-demo-slack-token-1234',
      'WEBHOOK_URL="https://hooks.example.org/notify?token=secretToken42&format=json"',
    ].join('\n'),
  },
]

const VALID_KEY_RE = /^[A-Za-z_][A-Za-z0-9_.-]*$/
const URL_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//
const NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/
const BOOLEAN_RE = /^(?:true|false)$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FILE_PATH_RE = /^(?:\/|[A-Za-z]:\\|\.\.?\/)/
const HEX_SECRET_RE = /^[0-9a-fA-F]{32,}$/
const TOKEN_CHARSET_RE = /^[A-Za-z0-9+/=_-]+$/

const PLACEHOLDER_VALUE_RE =
  /^(?:your_.*_here|<.*>|changeme|change_me|placeholder|replace_me|xxx+|\*+)$/i

const SENSITIVE_KEY_RE =
  /(?:^|_)(?:SECRET|SECRET_KEY|TOKEN|ACCESS_TOKEN|REFRESH_TOKEN|AUTH_TOKEN|PASSWORD|PASSWD|PWD|DB_PASS|PRIVATE_KEY|API_KEY|APIKEY|ACCESS_KEY|ACCESS_KEY_ID|SECRET_ACCESS_KEY|AUTH_KEY|CLIENT_SECRET|SIGNING_KEY|WEBHOOK_SECRET|ENCRYPTION_KEY|MASTER_KEY|API_SECRET|APP_SECRET|APP_KEY|SESSION_SECRET|JWT_SECRET)$/i

const SENSITIVE_QUERY_PARAM_RE =
  /^(?:password|pass|passwd|pwd|token|secret|api_key|apikey|key|auth|access_token|client_secret|signature|sig)$/i

const KNOWN_SECRET_PREFIXES: Array<{ label: string; regex: RegExp }> = [
  { label: 'sk-', regex: /^sk-[A-Za-z0-9_-]{8,}/ },
  { label: 'sk_live_/sk_test_', regex: /^(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9_-]{8,}/ },
  { label: 'whsec_', regex: /^whsec_[A-Za-z0-9_-]{8,}/ },
  { label: 'ghp_/gho_/github_pat_', regex: /^(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{8,}/ },
  { label: 'glpat-', regex: /^glpat-[A-Za-z0-9_-]{8,}/ },
  { label: 'AKIA/ASIA', regex: /^(?:AKIA|ASIA)[0-9A-Z]{16}$/ },
  { label: 'AIza', regex: /^AIza[0-9A-Za-z_-]{16,}/ },
  { label: 'xox*-', regex: /^xox[baprs]-[A-Za-z0-9-]{8,}/ },
  { label: 'JWT (eyJ...)', regex: /^eyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}/ },
  { label: 'PEM Private Key', regex: /^-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { label: 'npm_/pypi-/hf_/SG./re_', regex: /^(?:npm_[A-Za-z0-9]{12,}|pypi-[A-Za-z0-9_-]{12,}|hf_[A-Za-z0-9]{12,}|SG\.[A-Za-z0-9_-]{12,}|re_[A-Za-z0-9_]{12,})/ },
]

export function shannonEntropy(input: string): number {
  if (!input) return 0
  const freq = new Map<string, number>()
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    freq.set(ch, (freq.get(ch) ?? 0) + 1)
  }
  let entropy = 0
  const len = input.length
  for (const count of freq.values()) {
    const p = count / len
    entropy -= p * Math.log2(p)
  }
  return entropy
}

interface ParsedValueResult {
  ok: true
  value: string
  quote: '"' | "'" | '`' | null
  inlineComment: string
}

interface ParsedValueError {
  ok: false
  code: 'UNCLOSED_QUOTE'
}

function parseRawValue(rawValuePart: string): ParsedValueResult | ParsedValueError {
  const trimmedStart = rawValuePart.trimStart()
  if (trimmedStart.length === 0) {
    return { ok: true, value: '', quote: null, inlineComment: '' }
  }

  const firstChar = trimmedStart[0]
  if (firstChar === '"' || firstChar === "'" || firstChar === '`') {
    const quote = firstChar
    let closeIdx = -1
    for (let i = 1; i < trimmedStart.length; i++) {
      const ch = trimmedStart[i]
      if (quote === '"' && ch === '\\') {
        i++
        continue
      }
      if (ch === quote) {
        closeIdx = i
        break
      }
    }

    if (closeIdx === -1) {
      return { ok: false, code: 'UNCLOSED_QUOTE' }
    }

    const value = trimmedStart.slice(1, closeIdx)
    const afterQuote = trimmedStart.slice(closeIdx + 1)
    const afterTrimmed = afterQuote.trim()

    if (afterTrimmed.length === 0) {
      return { ok: true, value, quote, inlineComment: '' }
    }
    if (afterTrimmed.startsWith('#')) {
      return { ok: true, value, quote, inlineComment: afterQuote }
    }
    // Non-comment trailing content after closing quote is malformed
    return { ok: false, code: 'UNCLOSED_QUOTE' }
  }

  // Unquoted value: inline comment starts at whitespace followed by '#'
  const commentMatch = trimmedStart.match(/([ \t]+#.*)$/)
  if (commentMatch && commentMatch.index !== undefined) {
    const value = trimmedStart.slice(0, commentMatch.index).trimEnd()
    const inlineComment = commentMatch[1]
    return { ok: true, value, quote: null, inlineComment }
  }

  return { ok: true, value: trimmedStart.trimEnd(), quote: null, inlineComment: '' }
}

interface SanitizedUrlResult {
  isUrl: boolean
  sanitizedUrl: string
  hadCredentials: boolean
}

export function sanitizeUrlValue(value: string): SanitizedUrlResult {
  if (!URL_SCHEME_RE.test(value)) {
    return { isUrl: false, sanitizedUrl: value, hadCredentials: false }
  }

  try {
    const parsed = new URL(value)
    let hadCredentials = false

    if (parsed.username !== '' || parsed.password !== '') {
      hadCredentials = true
      parsed.username = ''
      parsed.password = ''
    }

    if (parsed.search) {
      const params = new URLSearchParams(parsed.search)
      const nextPairs: string[] = []
      let mutatedQuery = false

      for (const [k, v] of params.entries()) {
        if (SENSITIVE_QUERY_PARAM_RE.test(k) && v.length > 0) {
          hadCredentials = true
          mutatedQuery = true
          nextPairs.push(`${encodeURIComponent(k)}=`)
        } else {
          nextPairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        }
      }

      if (mutatedQuery) {
        parsed.search = ''
        const baseWithoutSearch = parsed.toString()
        const hashIdx = baseWithoutSearch.indexOf('#')
        const queryString = `?${nextPairs.join('&')}`
        const rebuilt =
          hashIdx >= 0
            ? `${baseWithoutSearch.slice(0, hashIdx)}${queryString}${baseWithoutSearch.slice(hashIdx)}`
            : `${baseWithoutSearch}${queryString}`
        return { isUrl: true, sanitizedUrl: rebuilt, hadCredentials }
      }
    }

    // Preserve absence of trailing slash when original URL had no path slash after host
    let result = parsed.toString()
    if (!value.endsWith('/') && result.endsWith('/') && parsed.pathname === '/' && !parsed.search && !parsed.hash) {
      result = result.slice(0, -1)
    }

    return { isUrl: true, sanitizedUrl: result, hadCredentials }
  } catch {
    return { isUrl: false, sanitizedUrl: value, hadCredentials: false }
  }
}

interface SecretDetectionResult {
  isSecret: boolean
  reason?: Exclude<SecretReason, 'url-credentials'>
  prefixMatched?: string
}

export function detectSuspectedSecret(key: string, value: string, isUrl: boolean): SecretDetectionResult {
  if (!value) {
    return { isSecret: false }
  }

  // 1. Known secret token prefixes (always checked)
  for (const item of KNOWN_SECRET_PREFIXES) {
    if (item.regex.test(value)) {
      return { isSecret: true, reason: 'known-prefix', prefixMatched: item.label }
    }
  }

  // 2. High-entropy / long random string (skip URLs, emails, paths, pure numbers)
  if (
    !isUrl &&
    !/\s/.test(value) &&
    !EMAIL_RE.test(value) &&
    !FILE_PATH_RE.test(value) &&
    !NUMBER_RE.test(value) &&
    !PLACEHOLDER_VALUE_RE.test(value)
  ) {
    if (HEX_SECRET_RE.test(value)) {
      return { isSecret: true, reason: 'high-entropy' }
    }

    if (value.length >= 20 && TOKEN_CHARSET_RE.test(value)) {
      let classes = 0
      if (/[a-z]/.test(value)) classes++
      if (/[A-Z]/.test(value)) classes++
      if (/[0-9]/.test(value)) classes++
      if (/[+/=_-]/.test(value)) classes++

      const entropy = shannonEntropy(value)
      if ((classes >= 3 && entropy >= 3.2) || (classes >= 2 && value.length >= 28 && entropy >= 3.4)) {
        return { isSecret: true, reason: 'high-entropy' }
      }
    }
  }

  // 3. Sensitive key name with non-placeholder value (non-URL)
  if (!isUrl && SENSITIVE_KEY_RE.test(key) && !PLACEHOLDER_VALUE_RE.test(value)) {
    return { isSecret: true, reason: 'sensitive-key' }
  }

  return { isSecret: false }
}

function makePlaceholder(key: string): string {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return `your_${normalized || 'value'}_here`
}

function formatWithQuote(
  value: string,
  originalQuote: '"' | "'" | '`' | null,
  preserveQuotes: boolean
): string {
  if (value === '') {
    return ''
  }
  if (preserveQuotes && originalQuote) {
    return `${originalQuote}${value}${originalQuote}`
  }
  return value
}

export function generateDotenvExample(
  input: string,
  partialOptions: Partial<DotenvOptions> = {}
): DotenvResult {
  const options: DotenvOptions = {
    ...DEFAULT_DOTENV_OPTIONS,
    ...partialOptions,
  }

  if (input.length === 0) {
    return {
      ok: true,
      output: '',
      errors: [],
      clearedSecrets: [],
      stats: {
        totalLines: 0,
        entryCount: 0,
        commentCount: 0,
        blankCount: 0,
        clearedSecretCount: 0,
        preservedTypedCount: 0,
        errorCount: 0,
      },
    }
  }

  const lines = input.split(/\r?\n/)
  const outputLines: string[] = []
  const errors: DotenvLineError[] = []
  const clearedSecrets: ClearedSecretEntry[] = []

  let entryCount = 0
  let commentCount = 0
  let blankCount = 0
  let preservedTypedCount = 0

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1
    const raw = lines[idx]

    if (/^\s*$/.test(raw)) {
      blankCount++
      outputLines.push(raw)
      continue
    }

    if (/^\s*#/.test(raw)) {
      commentCount++
      outputLines.push(raw)
      continue
    }

    const leadingMatch = raw.match(/^(\s*)(.*)$/)
    const leadingWs = leadingMatch ? leadingMatch[1] : ''
    let body = leadingMatch ? leadingMatch[2] : raw

    let exportPrefix = ''
    const exportMatch = body.match(/^(export\s+)(.*)$/)
    if (exportMatch) {
      exportPrefix = exportMatch[1]
      body = exportMatch[2]
    }

    const eqIndex = body.indexOf('=')
    if (eqIndex === -1) {
      errors.push({ line: lineNum, raw, code: 'MISSING_EQUALS' })
      continue
    }

    const key = body.slice(0, eqIndex).trim()
    if (!VALID_KEY_RE.test(key)) {
      errors.push({ line: lineNum, raw, code: 'INVALID_KEY' })
      continue
    }

    const rawValuePart = body.slice(eqIndex + 1)
    const parsedVal = parseRawValue(rawValuePart)
    if (!parsedVal.ok) {
      errors.push({ line: lineNum, raw, code: 'UNCLOSED_QUOTE' })
      continue
    }

    entryCount++
    const { value, quote, inlineComment } = parsedVal
    const urlInfo = sanitizeUrlValue(value)
    const secretInfo = detectSuspectedSecret(key, value, urlInfo.isUrl)

    let outValue = ''

    if (secretInfo.isSecret && secretInfo.reason) {
      // Suspected secrets MUST always be cleared regardless of mode
      outValue = ''
      clearedSecrets.push({
        key,
        line: lineNum,
        reason: secretInfo.reason,
        prefixMatched: secretInfo.prefixMatched,
      })
    } else if (urlInfo.isUrl && urlInfo.hadCredentials) {
      clearedSecrets.push({
        key,
        line: lineNum,
        reason: 'url-credentials',
      })
      if (options.mode === 'typed') {
        outValue = formatWithQuote(urlInfo.sanitizedUrl, quote, options.preserveQuotes)
        preservedTypedCount++
      } else {
        // In empty or placeholder mode, clear URLs containing credentials to avoid any leak
        outValue = ''
      }
    } else if (options.mode === 'empty') {
      outValue = ''
    } else if (options.mode === 'placeholder') {
      outValue = value === '' ? '' : formatWithQuote(makePlaceholder(key), quote, options.preserveQuotes)
    } else {
      // mode === 'typed'
      if (value === '') {
        outValue = ''
      } else if (urlInfo.isUrl) {
        outValue = formatWithQuote(urlInfo.sanitizedUrl, quote, options.preserveQuotes)
        preservedTypedCount++
      } else if (NUMBER_RE.test(value)) {
        outValue = formatWithQuote(value, quote, options.preserveQuotes)
        preservedTypedCount++
      } else if (BOOLEAN_RE.test(value)) {
        outValue = formatWithQuote(value, quote, options.preserveQuotes)
        preservedTypedCount++
      } else if (EMAIL_RE.test(value)) {
        outValue = formatWithQuote('user@example.com', quote, options.preserveQuotes)
        preservedTypedCount++
      } else {
        outValue = formatWithQuote(makePlaceholder(key), quote, options.preserveQuotes)
      }
    }

    const prefixOut = options.preserveExportPrefix ? exportPrefix : ''
    const commentOut = options.preserveInlineComments ? inlineComment : ''
    outputLines.push(`${leadingWs}${prefixOut}${key}=${outValue}${commentOut}`)
  }

  const ok = errors.length === 0

  return {
    ok,
    output: ok ? outputLines.join('\n') : '',
    errors,
    clearedSecrets,
    stats: {
      totalLines: lines.length,
      entryCount,
      commentCount,
      blankCount,
      clearedSecretCount: clearedSecrets.length,
      preservedTypedCount,
      errorCount: errors.length,
    },
  }
}
