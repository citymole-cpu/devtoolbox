export type CspDirectiveName =
  | 'default-src'
  | 'script-src'
  | 'style-src'
  | 'img-src'
  | 'font-src'
  | 'connect-src'
  | 'frame-ancestors'
  | 'base-uri'
  | 'form-action'
  | 'object-src'

export type CspPresetSource =
  | "'self'"
  | "'none'"
  | "'unsafe-inline'"
  | "'unsafe-eval'"
  | 'data:'
  | 'https:'

export type CspOutputFormat = 'raw' | 'nginx' | 'apache' | 'nextjs'

export type CspPresetId = 'strict' | 'compatible' | 'wordpress'

export type ReferrerPolicyValue =
  | 'strict-origin-when-cross-origin'
  | 'no-referrer'
  | 'same-origin'
  | 'strict-origin'
  | 'origin-when-cross-origin'

export type XFrameOptionsValue = 'DENY' | 'SAMEORIGIN'

export interface CspDirectiveConfig {
  enabled: boolean
  sources: CspPresetSource[]
  customSources: string
}

export interface ExtraSecurityHeadersConfig {
  xContentTypeOptions: boolean
  referrerPolicy: {
    enabled: boolean
    value: ReferrerPolicyValue
  }
  xFrameOptions: {
    enabled: boolean
    value: XFrameOptionsValue
  }
  permissionsPolicy: {
    enabled: boolean
    value: string
  }
  hsts: {
    enabled: boolean
    maxAge: string
    includeSubDomains: boolean
    preload: boolean
  }
}

export interface CspGeneratorInput {
  reportOnly: boolean
  directives: Record<CspDirectiveName, CspDirectiveConfig>
  extraHeaders: ExtraSecurityHeadersConfig
  outputFormat: CspOutputFormat
}

export type CspErrorCode =
  | 'NO_HEADERS_ENABLED'
  | 'DIRECTIVE_EMPTY'
  | 'NONE_CONFLICT'
  | 'SOURCE_CONTAINS_SEMICOLON'
  | 'SOURCE_CONTAINS_COMMA'
  | 'SOURCE_CONTAINS_CONTROL_CHAR'
  | 'SOURCE_UNQUOTED_KEYWORD'
  | 'SOURCE_UNSUPPORTED_SCHEME'
  | 'SOURCE_INVALID_PORT'
  | 'SOURCE_INVALID_FORMAT'
  | 'PERMISSIONS_POLICY_EMPTY'
  | 'PERMISSIONS_POLICY_INVALID'
  | 'HSTS_MAX_AGE_INVALID'

export interface CspValidationError {
  field: CspDirectiveName | 'permissions-policy' | 'hsts' | 'general'
  code: CspErrorCode
  token?: string
}

export interface GeneratedHeaderItem {
  name: string
  value: string
}

export interface CspGeneratorResult {
  valid: boolean
  errors: CspValidationError[]
  warnings: CspWarningCode[]
  headers: GeneratedHeaderItem[]
  cspHeaderName: string | null
  cspHeaderValue: string | null
  output: string
  stats: {
    activeDirectives: number
    totalHeaders: number
    hasUnsafeInline: boolean
    hasUnsafeEval: boolean
  }
}

export type CspWarningCode =
  | 'ENFORCE_MODE_CAUTION'
  | 'UNSAFE_INLINE_ENABLED'
  | 'UNSAFE_EVAL_ENABLED'
  | 'HSTS_HTTPS_ONLY'
  | 'HSTS_PRELOAD_REQUIREMENTS'

export const CSP_DIRECTIVE_ORDER: CspDirectiveName[] = [
  'default-src',
  'script-src',
  'style-src',
  'img-src',
  'font-src',
  'connect-src',
  'frame-ancestors',
  'base-uri',
  'form-action',
  'object-src',
]

export const CSP_SOURCE_OPTIONS: CspPresetSource[] = [
  "'self'",
  "'none'",
  "'unsafe-inline'",
  "'unsafe-eval'",
  'data:',
  'https:',
]

export const REFERRER_POLICY_OPTIONS: ReferrerPolicyValue[] = [
  'strict-origin-when-cross-origin',
  'no-referrer',
  'same-origin',
  'strict-origin',
  'origin-when-cross-origin',
]

export const X_FRAME_OPTIONS_VALUES: XFrameOptionsValue[] = ['DENY', 'SAMEORIGIN']

const QUOTED_KEYWORDS = new Set([
  "'self'",
  "'none'",
  "'unsafe-inline'",
  "'unsafe-eval'",
  "'strict-dynamic'",
  "'unsafe-hashes'",
  "'report-sample'",
  "'wasm-unsafe-eval'",
])

const UNQUOTED_KEYWORDS = new Set([
  'self',
  'none',
  'unsafe-inline',
  'unsafe-eval',
  'strict-dynamic',
  'unsafe-hashes',
  'report-sample',
  'wasm-unsafe-eval',
])

const ALLOWED_SCHEME_SOURCES = new Set([
  'https:',
  'http:',
  'data:',
  'blob:',
  'mediastream:',
  'filesystem:',
  'ws:',
  'wss:',
])

const NONCE_REGEX = /^'nonce-[A-Za-z0-9+/_-]+={0,2}'$/
const HASH_REGEX = /^'sha(256|384|512)-[A-Za-z0-9+/_-]+={0,2}'$/
const HOST_SCHEME_REGEX = /^(https?|wss?):\/\//i
const SCHEME_ONLY_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:$/
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/
const DNS_LABEL_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/

function isValidIpv4(host: string): boolean {
  const parts = host.split('.')
  if (parts.length !== 4) return false
  return parts.every(part => {
    if (!/^\d{1,3}$/.test(part)) return false
    if (part.length > 1 && part.startsWith('0')) return false
    const num = Number(part)
    return num >= 0 && num <= 255
  })
}

function isValidHost(host: string, hasSchemeOrPort: boolean): boolean {
  if (!host) return false
  if (host === '*') return hasSchemeOrPort
  if (host.toLowerCase() === 'localhost') return true
  if (isValidIpv4(host)) return true

  let domain = host
  if (domain.startsWith('*.')) {
    domain = domain.slice(2)
    if (!domain) return false
  }
  if (domain.includes('*')) return false
  if (domain.length > 253) return false

  const labels = domain.split('.')
  if (labels.length < 2) return false
  return labels.every(label => DNS_LABEL_REGEX.test(label))
}

export function validateCspSourceToken(
  token: string
): { valid: true } | { valid: false; code: CspErrorCode } {
  if (!token || CONTROL_CHAR_REGEX.test(token)) {
    return { valid: false, code: 'SOURCE_CONTAINS_CONTROL_CHAR' }
  }
  if (token.includes(';')) {
    return { valid: false, code: 'SOURCE_CONTAINS_SEMICOLON' }
  }
  if (token.includes(',')) {
    return { valid: false, code: 'SOURCE_CONTAINS_COMMA' }
  }
  if (/\s/.test(token)) {
    return { valid: false, code: 'SOURCE_INVALID_FORMAT' }
  }

  const lower = token.toLowerCase()
  if (QUOTED_KEYWORDS.has(lower)) {
    return { valid: true }
  }
  if (NONCE_REGEX.test(token) || HASH_REGEX.test(token)) {
    return { valid: true }
  }
  if (UNQUOTED_KEYWORDS.has(lower)) {
    return { valid: false, code: 'SOURCE_UNQUOTED_KEYWORD' }
  }
  if (token === '*') {
    return { valid: true }
  }

  if (SCHEME_ONLY_REGEX.test(token)) {
    if (ALLOWED_SCHEME_SOURCES.has(lower)) {
      return { valid: true }
    }
    return { valid: false, code: 'SOURCE_UNSUPPORTED_SCHEME' }
  }

  if (token.includes("'") || token.includes('"')) {
    return { valid: false, code: 'SOURCE_INVALID_FORMAT' }
  }

  let rest = token
  let hasScheme = false
  if (rest.includes('://')) {
    const schemeMatch = rest.match(HOST_SCHEME_REGEX)
    if (!schemeMatch) {
      return { valid: false, code: 'SOURCE_UNSUPPORTED_SCHEME' }
    }
    hasScheme = true
    rest = rest.slice(schemeMatch[0].length)
  }

  const slashIdx = rest.indexOf('/')
  let hostPort = rest
  let pathPart = ''
  if (slashIdx !== -1) {
    hostPort = rest.slice(0, slashIdx)
    pathPart = rest.slice(slashIdx)
  }

  if (pathPart) {
    if (pathPart.includes('?') || pathPart.includes('#') || CONTROL_CHAR_REGEX.test(pathPart)) {
      return { valid: false, code: 'SOURCE_INVALID_FORMAT' }
    }
  }

  if (!hostPort || hostPort.includes('@')) {
    return { valid: false, code: 'SOURCE_INVALID_FORMAT' }
  }

  let host = hostPort
  let hasPort = false
  const colonIdx = hostPort.lastIndexOf(':')
  if (colonIdx !== -1) {
    host = hostPort.slice(0, colonIdx)
    const portStr = hostPort.slice(colonIdx + 1)
    hasPort = true
    if (portStr !== '*') {
      if (!/^[1-9]\d{0,4}$/.test(portStr)) {
        return { valid: false, code: 'SOURCE_INVALID_PORT' }
      }
      const portNum = Number(portStr)
      if (portNum < 1 || portNum > 65535) {
        return { valid: false, code: 'SOURCE_INVALID_PORT' }
      }
    }
  }

  if (!isValidHost(host, hasScheme || hasPort)) {
    return { valid: false, code: 'SOURCE_INVALID_FORMAT' }
  }

  return { valid: true }
}

function createDirective(
  enabled: boolean,
  sources: CspPresetSource[],
  customSources = ''
): CspDirectiveConfig {
  return { enabled, sources: [...sources], customSources }
}

export function createPresetInput(
  preset: CspPresetId,
  outputFormat: CspOutputFormat = 'raw',
  reportOnly = true
): CspGeneratorInput {
  if (preset === 'strict') {
    return {
      reportOnly,
      outputFormat,
      directives: {
        'default-src': createDirective(true, ["'none'"]),
        'script-src': createDirective(true, ["'self'"]),
        'style-src': createDirective(true, ["'self'"]),
        'img-src': createDirective(true, ["'self'", 'data:']),
        'font-src': createDirective(true, ["'self'"]),
        'connect-src': createDirective(true, ["'self'"]),
        'frame-ancestors': createDirective(true, ["'none'"]),
        'base-uri': createDirective(true, ["'self'"]),
        'form-action': createDirective(true, ["'self'"]),
        'object-src': createDirective(true, ["'none'"]),
      },
      extraHeaders: {
        xContentTypeOptions: true,
        referrerPolicy: { enabled: true, value: 'strict-origin-when-cross-origin' },
        xFrameOptions: { enabled: true, value: 'DENY' },
        permissionsPolicy: {
          enabled: true,
          value: 'camera=(), microphone=(), geolocation=()',
        },
        hsts: {
          enabled: true,
          maxAge: '31536000',
          includeSubDomains: true,
          preload: false,
        },
      },
    }
  }

  if (preset === 'compatible') {
    return {
      reportOnly,
      outputFormat,
      directives: {
        'default-src': createDirective(true, ["'self'"]),
        'script-src': createDirective(true, ["'self'", "'unsafe-inline'"]),
        'style-src': createDirective(true, ["'self'", "'unsafe-inline'"]),
        'img-src': createDirective(true, ["'self'", 'data:', 'https:']),
        'font-src': createDirective(true, ["'self'", 'data:', 'https:']),
        'connect-src': createDirective(true, ["'self'", 'https:']),
        'frame-ancestors': createDirective(true, ["'self'"]),
        'base-uri': createDirective(true, ["'self'"]),
        'form-action': createDirective(true, ["'self'"]),
        'object-src': createDirective(true, ["'none'"]),
      },
      extraHeaders: {
        xContentTypeOptions: true,
        referrerPolicy: { enabled: true, value: 'strict-origin-when-cross-origin' },
        xFrameOptions: { enabled: true, value: 'SAMEORIGIN' },
        permissionsPolicy: {
          enabled: true,
          value: 'camera=(), microphone=(), geolocation=()',
        },
        hsts: {
          enabled: true,
          maxAge: '31536000',
          includeSubDomains: true,
          preload: false,
        },
      },
    }
  }

  // wordpress
  return {
    reportOnly,
    outputFormat,
    directives: {
      'default-src': createDirective(true, ["'self'"]),
      'script-src': createDirective(true, ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https:']),
      'style-src': createDirective(
        true,
        ["'self'", "'unsafe-inline'"],
        'https://fonts.googleapis.com'
      ),
      'img-src': createDirective(
        true,
        ["'self'", 'data:', 'https:'],
        'blob: https://secure.gravatar.com'
      ),
      'font-src': createDirective(true, ["'self'", 'data:'], 'https://fonts.gstatic.com'),
      'connect-src': createDirective(true, ["'self'", 'https:']),
      'frame-ancestors': createDirective(true, ["'self'"]),
      'base-uri': createDirective(true, ["'self'"]),
      'form-action': createDirective(true, ["'self'"]),
      'object-src': createDirective(true, ["'none'"]),
    },
    extraHeaders: {
      xContentTypeOptions: true,
      referrerPolicy: { enabled: true, value: 'strict-origin-when-cross-origin' },
      xFrameOptions: { enabled: true, value: 'SAMEORIGIN' },
      permissionsPolicy: {
        enabled: true,
        value: 'camera=(), microphone=(), geolocation=()',
      },
      hsts: {
        enabled: false,
        maxAge: '31536000',
        includeSubDomains: false,
        preload: false,
      },
    },
  }
}

export const DEFAULT_CSP_INPUT: CspGeneratorInput = createPresetInput('strict', 'raw', true)

function escapeDoubleQuoted(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function formatSecurityHeaders(
  headers: GeneratedHeaderItem[],
  format: CspOutputFormat
): string {
  if (headers.length === 0) return ''

  if (format === 'raw') {
    return headers.map(h => `${h.name}: ${h.value}`).join('\n')
  }

  if (format === 'nginx') {
    return headers
      .map(h => `add_header ${h.name} "${escapeDoubleQuoted(h.value)}" always;`)
      .join('\n')
  }

  if (format === 'apache') {
    return headers
      .map(h => `Header always set ${h.name} "${escapeDoubleQuoted(h.value)}"`)
      .join('\n')
  }

  // nextjs
  const headerEntries = headers
    .map(
      h =>
        `          {\n            key: ${JSON.stringify(h.name)},\n            value: ${JSON.stringify(h.value)},\n          },`
    )
    .join('\n')

  return `// next.config.js / next.config.mjs\nconst nextConfig = {\n  async headers() {\n    return [\n      {\n        source: '/(.*)',\n        headers: [\n${headerEntries}\n        ],\n      },\n    ]\n  },\n}\n\nmodule.exports = nextConfig`
}

export function generateCspHeaders(input: CspGeneratorInput): CspGeneratorResult {
  const errors: CspValidationError[] = []
  const warnings: CspWarningCode[] = []
  const cspParts: string[] = []
  let hasUnsafeInline = false
  let hasUnsafeEval = false

  for (const directive of CSP_DIRECTIVE_ORDER) {
    const cfg = input.directives[directive]
    if (!cfg || !cfg.enabled) continue

    const customTokens = cfg.customSources
      .trim()
      .split(/\s+/)
      .filter(Boolean)

    for (const token of customTokens) {
      const check = validateCspSourceToken(token)
      if (!check.valid && 'code' in check) {
        errors.push({
          field: directive,
          code: check.code,
          token,
        })
      }
    }

    const merged: string[] = []
    const seen = new Set<string>()
    for (const src of [...cfg.sources, ...customTokens]) {
      const key = QUOTED_KEYWORDS.has(src.toLowerCase()) ? src.toLowerCase() : src
      if (!seen.has(key)) {
        seen.add(key)
        merged.push(src)
      }
    }

    if (merged.length === 0) {
      errors.push({ field: directive, code: 'DIRECTIVE_EMPTY' })
      continue
    }

    const hasNone = merged.some(s => s.toLowerCase() === "'none'")
    if (hasNone && merged.length > 1) {
      errors.push({ field: directive, code: 'NONE_CONFLICT' })
      continue
    }

    if (merged.some(s => s.toLowerCase() === "'unsafe-inline'")) {
      hasUnsafeInline = true
    }
    if (merged.some(s => s.toLowerCase() === "'unsafe-eval'")) {
      hasUnsafeEval = true
    }

    cspParts.push(`${directive} ${merged.join(' ')}`)
  }

  const headers: GeneratedHeaderItem[] = []
  let cspHeaderName: string | null = null
  let cspHeaderValue: string | null = null

  if (cspParts.length > 0) {
    cspHeaderName = input.reportOnly
      ? 'Content-Security-Policy-Report-Only'
      : 'Content-Security-Policy'
    cspHeaderValue = cspParts.join('; ')
    headers.push({ name: cspHeaderName, value: cspHeaderValue })
  }

  const extra = input.extraHeaders
  if (extra.xContentTypeOptions) {
    headers.push({ name: 'X-Content-Type-Options', value: 'nosniff' })
  }

  if (extra.referrerPolicy.enabled) {
    headers.push({ name: 'Referrer-Policy', value: extra.referrerPolicy.value })
  }

  if (extra.xFrameOptions.enabled) {
    headers.push({ name: 'X-Frame-Options', value: extra.xFrameOptions.value })
  }

  if (extra.permissionsPolicy.enabled) {
    const val = extra.permissionsPolicy.value.trim()
    if (!val) {
      errors.push({ field: 'permissions-policy', code: 'PERMISSIONS_POLICY_EMPTY' })
    } else if (CONTROL_CHAR_REGEX.test(val) || val.includes(';')) {
      errors.push({ field: 'permissions-policy', code: 'PERMISSIONS_POLICY_INVALID' })
    } else {
      headers.push({ name: 'Permissions-Policy', value: val })
    }
  }

  if (extra.hsts.enabled) {
    const rawMaxAge = extra.hsts.maxAge.trim()
    if (!/^\d+$/.test(rawMaxAge)) {
      errors.push({ field: 'hsts', code: 'HSTS_MAX_AGE_INVALID' })
    } else {
      const maxAgeNum = Number(rawMaxAge)
      if (!Number.isSafeInteger(maxAgeNum) || maxAgeNum < 0 || maxAgeNum > 315360000) {
        errors.push({ field: 'hsts', code: 'HSTS_MAX_AGE_INVALID' })
      } else {
        const hstsParts = [`max-age=${maxAgeNum}`]
        if (extra.hsts.includeSubDomains) hstsParts.push('includeSubDomains')
        if (extra.hsts.preload) hstsParts.push('preload')
        headers.push({ name: 'Strict-Transport-Security', value: hstsParts.join('; ') })
        warnings.push('HSTS_HTTPS_ONLY')
        if (extra.hsts.preload && (!extra.hsts.includeSubDomains || maxAgeNum < 31536000)) {
          warnings.push('HSTS_PRELOAD_REQUIREMENTS')
        }
      }
    }
  }

  if (errors.length === 0 && headers.length === 0) {
    errors.push({ field: 'general', code: 'NO_HEADERS_ENABLED' })
  }

  if (cspParts.length > 0 && !input.reportOnly) {
    warnings.push('ENFORCE_MODE_CAUTION')
  }
  if (hasUnsafeInline) {
    warnings.push('UNSAFE_INLINE_ENABLED')
  }
  if (hasUnsafeEval) {
    warnings.push('UNSAFE_EVAL_ENABLED')
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      headers: [],
      cspHeaderName: null,
      cspHeaderValue: null,
      output: '',
      stats: {
        activeDirectives: cspParts.length,
        totalHeaders: 0,
        hasUnsafeInline,
        hasUnsafeEval,
      },
    }
  }

  return {
    valid: true,
    errors: [],
    warnings,
    headers,
    cspHeaderName,
    cspHeaderValue,
    output: formatSecurityHeaders(headers, input.outputFormat),
    stats: {
      activeDirectives: cspParts.length,
      totalHeaders: headers.length,
      hasUnsafeInline,
      hasUnsafeEval,
    },
  }
}
