export type JwtLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export type JwtSegmentName = 'token' | 'header' | 'payload' | 'signature'

export type JwtErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_SEGMENT_COUNT'
  | 'EMPTY_SEGMENT'
  | 'INVALID_BASE64URL_CHARS'
  | 'INVALID_BASE64URL_LENGTH'
  | 'INVALID_UTF8'
  | 'INVALID_JSON'
  | 'JSON_NOT_OBJECT'

export interface JwtDecodeError {
  code: JwtErrorCode
  segment: JwtSegmentName
  actualCount?: number
  invalidChar?: string
  detail?: string
}

export const STANDARD_CLAIM_KEYS = ['iss', 'sub', 'aud', 'exp', 'nbf', 'iat', 'jti'] as const
export type StandardClaimKey = (typeof STANDARD_CLAIM_KEYS)[number]

export interface StandardClaimMeta {
  key: StandardClaimKey
  isTimestamp: boolean
  label: Record<JwtLanguage, string>
  description: Record<JwtLanguage, string>
}

export const STANDARD_CLAIM_META: Record<StandardClaimKey, StandardClaimMeta> = {
  iss: {
    key: 'iss',
    isTimestamp: false,
    label: {
      'zh-CN': '签发者 (Issuer)',
      'en-US': 'Issuer',
      'ja-JP': '発行者 (Issuer)',
    },
    description: {
      'zh-CN': '标识签发该 JWT 的主体（如认证服务域名或应用 ID）',
      'en-US': 'Principal that issued the JWT (e.g. auth server or app identifier)',
      'ja-JP': 'この JWT を発行した主体（認証サーバーやアプリ ID など）',
    },
  },
  sub: {
    key: 'sub',
    isTimestamp: false,
    label: {
      'zh-CN': '主题 (Subject)',
      'en-US': 'Subject',
      'ja-JP': 'サブジェクト (Subject)',
    },
    description: {
      'zh-CN': '该 JWT 所面向的用户或实体唯一标识',
      'en-US': 'Unique identifier of the user or entity this JWT represents',
      'ja-JP': 'この JWT が対象とするユーザーまたはエンティティの識別子',
    },
  },
  aud: {
    key: 'aud',
    isTimestamp: false,
    label: {
      'zh-CN': '受众 (Audience)',
      'en-US': 'Audience',
      'ja-JP': '対象者 (Audience)',
    },
    description: {
      'zh-CN': '接收并使用该 JWT 的目标服务或客户端（字符串或数组）',
      'en-US': 'Intended recipient(s) of the JWT (string or array of strings)',
      'ja-JP': 'この JWT を受け取る対象のサービスまたはクライアント（文字列または配列）',
    },
  },
  exp: {
    key: 'exp',
    isTimestamp: true,
    label: {
      'zh-CN': '过期时间 (Expiration Time)',
      'en-US': 'Expiration Time',
      'ja-JP': '有効期限 (Expiration Time)',
    },
    description: {
      'zh-CN': '令牌失效的 Unix 秒级时间戳，达到或超过该时间即视为过期',
      'en-US': 'Unix timestamp (seconds) on or after which the JWT must not be accepted',
      'ja-JP': 'トークンが無効になる Unix 秒タイムスタンプ（この時刻以降は期限切れ）',
    },
  },
  nbf: {
    key: 'nbf',
    isTimestamp: true,
    label: {
      'zh-CN': '生效时间 (Not Before)',
      'en-US': 'Not Before',
      'ja-JP': '有効開始時刻 (Not Before)',
    },
    description: {
      'zh-CN': '令牌开始生效的 Unix 秒级时间戳，在此时间之前尚未生效',
      'en-US': 'Unix timestamp (seconds) before which the JWT must not be accepted',
      'ja-JP': 'トークンが有効になる Unix 秒タイムスタンプ（この時刻より前は未発効）',
    },
  },
  iat: {
    key: 'iat',
    isTimestamp: true,
    label: {
      'zh-CN': '签发时间 (Issued At)',
      'en-US': 'Issued At',
      'ja-JP': '発行時刻 (Issued At)',
    },
    description: {
      'zh-CN': '令牌签发时的 Unix 秒级时间戳，可用于计算令牌已存在时长',
      'en-US': 'Unix timestamp (seconds) when the JWT was issued',
      'ja-JP': 'トークンが発行された Unix 秒タイムスタンプ',
    },
  },
  jti: {
    key: 'jti',
    isTimestamp: false,
    label: {
      'zh-CN': '令牌 ID (JWT ID)',
      'en-US': 'JWT ID',
      'ja-JP': 'トークン ID (JWT ID)',
    },
    description: {
      'zh-CN': '该 JWT 的全局唯一标识符，常用于防止重放攻击或吊销追踪',
      'en-US': 'Unique identifier for the JWT, often used to prevent replay attacks',
      'ja-JP': 'JWT の一意識別子。リプレイ攻撃防止や失効管理に利用されます',
    },
  },
}

export interface ParsedStandardClaim {
  key: StandardClaimKey
  rawValue: unknown
  isTimestamp: boolean
  timestampSeconds: number | null
  isoString: string | null
  isValidTimestamp: boolean
}

export type JwtTimeStatusKind = 'valid' | 'expired' | 'not_yet_valid' | 'no_time_claims'

export interface JwtTimeStatus {
  status: JwtTimeStatusKind
  evaluatedAtMs: number
  expSeconds: number | null
  nbfSeconds: number | null
  iatSeconds: number | null
  remainingSeconds: number | null
  expiredForSeconds: number | null
  validInSeconds: number | null
}

export interface DecodedJwtData {
  rawHeader: string
  rawPayload: string
  rawSignature: string
  hasSignature: boolean
  headerObj: Record<string, unknown>
  payloadObj: Record<string, unknown>
  headerJson: string
  payloadJson: string
  standardClaims: ParsedStandardClaim[]
  timeStatus: JwtTimeStatus
  signatureVerified: false
}

export type JwtDecodeResult =
  | { ok: true; data: DecodedJwtData }
  | { ok: false; error: JwtDecodeError }

const BASE64URL_REGEX = /^[A-Za-z0-9_-]+$/

function findFirstInvalidBase64UrlChar(segment: string): string | undefined {
  for (const ch of segment) {
    if (!/[A-Za-z0-9_-]/.test(ch)) {
      return ch
    }
  }
  return undefined
}

export function base64UrlDecodeBytes(
  segment: string,
  part: JwtSegmentName = 'payload'
): { ok: true; bytes: Uint8Array } | { ok: false; error: JwtDecodeError } {
  if (!segment) {
    return { ok: false, error: { code: 'EMPTY_SEGMENT', segment: part } }
  }

  if (!BASE64URL_REGEX.test(segment)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BASE64URL_CHARS',
        segment: part,
        invalidChar: findFirstInvalidBase64UrlChar(segment),
      },
    }
  }

  if (segment.length % 4 === 1) {
    return { ok: false, error: { code: 'INVALID_BASE64URL_LENGTH', segment: part } }
  }

  const padLen = (4 - (segment.length % 4)) % 4
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen)

  let binary: string
  try {
    binary = atob(base64)
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BASE64URL_CHARS',
        segment: part,
        detail: err instanceof Error ? err.message : String(err),
      },
    }
  }

  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  return { ok: true, bytes }
}

export function base64UrlDecodeUtf8(
  segment: string,
  part: JwtSegmentName = 'payload'
): { ok: true; text: string } | { ok: false; error: JwtDecodeError } {
  const bytesResult = base64UrlDecodeBytes(segment, part)
  if ('error' in bytesResult) return { ok: false, error: bytesResult.error }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytesResult.bytes)
    return { ok: true, text }
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'INVALID_UTF8',
        segment: part,
        detail: err instanceof Error ? err.message : String(err),
      },
    }
  }
}

export function base64UrlEncodeUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function parseJsonObject(
  text: string,
  part: 'header' | 'payload'
): { ok: true; obj: Record<string, unknown> } | { ok: false; error: JwtDecodeError } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'INVALID_JSON',
        segment: part,
        detail: err instanceof Error ? err.message : String(err),
      },
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      error: {
        code: 'JSON_NOT_OBJECT',
        segment: part,
      },
    }
  }

  return { ok: true, obj: parsed as Record<string, unknown> }
}

function toValidNumericDate(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  const date = new Date(value * 1000)
  if (Number.isNaN(date.getTime())) return null
  return value
}

export function extractStandardClaims(payloadObj: Record<string, unknown>): ParsedStandardClaim[] {
  const claims: ParsedStandardClaim[] = []
  for (const key of STANDARD_CLAIM_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(payloadObj, key)) continue
    const rawValue = payloadObj[key]
    const isTimestamp = STANDARD_CLAIM_META[key].isTimestamp
    if (isTimestamp) {
      const ts = toValidNumericDate(rawValue)
      claims.push({
        key,
        rawValue,
        isTimestamp: true,
        timestampSeconds: ts,
        isoString: ts !== null ? new Date(ts * 1000).toISOString() : null,
        isValidTimestamp: ts !== null,
      })
    } else {
      claims.push({
        key,
        rawValue,
        isTimestamp: false,
        timestampSeconds: null,
        isoString: null,
        isValidTimestamp: false,
      })
    }
  }
  return claims
}

export function evaluateJwtTimeStatus(
  payloadObj: Record<string, unknown>,
  nowMs: number = Date.now()
): JwtTimeStatus {
  const expSeconds = toValidNumericDate(payloadObj.exp)
  const nbfSeconds = toValidNumericDate(payloadObj.nbf)
  const iatSeconds = toValidNumericDate(payloadObj.iat)
  const nowSec = nowMs / 1000

  if (expSeconds === null && nbfSeconds === null) {
    return {
      status: 'no_time_claims',
      evaluatedAtMs: nowMs,
      expSeconds,
      nbfSeconds,
      iatSeconds,
      remainingSeconds: null,
      expiredForSeconds: null,
      validInSeconds: null,
    }
  }

  if (expSeconds !== null && nowSec >= expSeconds) {
    return {
      status: 'expired',
      evaluatedAtMs: nowMs,
      expSeconds,
      nbfSeconds,
      iatSeconds,
      remainingSeconds: null,
      expiredForSeconds: Math.max(0, Math.floor(nowSec - expSeconds)),
      validInSeconds: null,
    }
  }

  if (nbfSeconds !== null && nowSec < nbfSeconds) {
    return {
      status: 'not_yet_valid',
      evaluatedAtMs: nowMs,
      expSeconds,
      nbfSeconds,
      iatSeconds,
      remainingSeconds: expSeconds !== null ? Math.max(0, Math.floor(expSeconds - nowSec)) : null,
      expiredForSeconds: null,
      validInSeconds: Math.max(1, Math.ceil(nbfSeconds - nowSec)),
    }
  }

  return {
    status: 'valid',
    evaluatedAtMs: nowMs,
    expSeconds,
    nbfSeconds,
    iatSeconds,
    remainingSeconds: expSeconds !== null ? Math.max(0, Math.floor(expSeconds - nowSec)) : null,
    expiredForSeconds: null,
    validInSeconds: null,
  }
}

export function decodeJwtToken(token: string, nowMs: number = Date.now()): JwtDecodeResult {
  const trimmed = token.trim()
  if (!trimmed) {
    return { ok: false, error: { code: 'EMPTY_INPUT', segment: 'token' } }
  }

  const parts = trimmed.split('.')
  if (parts.length !== 3) {
    return {
      ok: false,
      error: {
        code: 'INVALID_SEGMENT_COUNT',
        segment: 'token',
        actualCount: parts.length,
      },
    }
  }

  const [rawHeader, rawPayload, rawSignature] = parts

  const headerUtf8 = base64UrlDecodeUtf8(rawHeader, 'header')
  if ('error' in headerUtf8) return { ok: false, error: headerUtf8.error }

  const headerParsed = parseJsonObject(headerUtf8.text, 'header')
  if ('error' in headerParsed) return { ok: false, error: headerParsed.error }

  const payloadUtf8 = base64UrlDecodeUtf8(rawPayload, 'payload')
  if ('error' in payloadUtf8) return { ok: false, error: payloadUtf8.error }

  const payloadParsed = parseJsonObject(payloadUtf8.text, 'payload')
  if ('error' in payloadParsed) return { ok: false, error: payloadParsed.error }

  if (rawSignature.length > 0 && !BASE64URL_REGEX.test(rawSignature)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BASE64URL_CHARS',
        segment: 'signature',
        invalidChar: findFirstInvalidBase64UrlChar(rawSignature),
      },
    }
  }

  const standardClaims = extractStandardClaims(payloadParsed.obj)
  const timeStatus = evaluateJwtTimeStatus(payloadParsed.obj, nowMs)

  return {
    ok: true,
    data: {
      rawHeader,
      rawPayload,
      rawSignature,
      hasSignature: rawSignature.length > 0,
      headerObj: headerParsed.obj,
      payloadObj: payloadParsed.obj,
      headerJson: JSON.stringify(headerParsed.obj, null, 2),
      payloadJson: JSON.stringify(payloadParsed.obj, null, 2),
      standardClaims,
      timeStatus,
      signatureVerified: false,
    },
  }
}

const SEGMENT_LABELS: Record<JwtSegmentName, Record<JwtLanguage, string>> = {
  token: { 'zh-CN': '整体结构', 'en-US': 'Token Structure', 'ja-JP': 'トークン全体' },
  header: { 'zh-CN': 'Header（第 1 段）', 'en-US': 'Header (Segment 1)', 'ja-JP': 'Header（第 1 セグメント）' },
  payload: { 'zh-CN': 'Payload（第 2 段）', 'en-US': 'Payload (Segment 2)', 'ja-JP': 'Payload（第 2 セグメント）' },
  signature: { 'zh-CN': 'Signature（第 3 段）', 'en-US': 'Signature (Segment 3)', 'ja-JP': 'Signature（第 3 セグメント）' },
}

export function formatJwtError(error: JwtDecodeError, lang: JwtLanguage): string {
  const seg = SEGMENT_LABELS[error.segment][lang]
  const charHint = error.invalidChar ? ` (${JSON.stringify(error.invalidChar)})` : ''

  switch (error.code) {
    case 'EMPTY_INPUT':
      return lang === 'zh-CN'
        ? '请输入或粘贴 JWT Token。'
        : lang === 'en-US'
          ? 'Please enter or paste a JWT token.'
          : 'JWT トークンを入力または貼り付けてください。'
    case 'INVALID_SEGMENT_COUNT':
      return lang === 'zh-CN'
        ? `${seg}错误：标准 JWT 必须由点号 (.) 分隔的 3 段（Header.Payload.Signature）组成，当前检测到 ${error.actualCount ?? 0} 段。`
        : lang === 'en-US'
          ? `${seg} error: a JWT must have exactly 3 dot-separated segments (Header.Payload.Signature), found ${error.actualCount ?? 0}.`
          : `${seg}エラー：標準的な JWT はドット (.) 区切りの 3 セグメント（Header.Payload.Signature）である必要がありますが、現在 ${error.actualCount ?? 0} セグメントです。`
    case 'EMPTY_SEGMENT':
      return lang === 'zh-CN'
        ? `${seg}不能为空。`
        : lang === 'en-US'
          ? `${seg} cannot be empty.`
          : `${seg}を空にすることはできません。`
    case 'INVALID_BASE64URL_CHARS':
      return lang === 'zh-CN'
        ? `${seg}包含非法 Base64URL 字符${charHint}，仅允许 A-Z、a-z、0-9、- 和 _。`
        : lang === 'en-US'
          ? `${seg} contains invalid Base64URL character${charHint}. Only A-Z, a-z, 0-9, -, and _ are allowed.`
          : `${seg}に無効な Base64URL 文字${charHint}が含まれています（使用可能：A-Z, a-z, 0-9, -, _）。`
    case 'INVALID_BASE64URL_LENGTH':
      return lang === 'zh-CN'
        ? `${seg}的 Base64URL 长度无效（长度模 4 不能为 1），无法正确补齐解码。`
        : lang === 'en-US'
          ? `${seg} has an invalid Base64URL length (length mod 4 cannot be 1).`
          : `${seg}の Base64URL 長さが無効です（長さを 4 で割った余りが 1 になっています）。`
    case 'INVALID_UTF8':
      return lang === 'zh-CN'
        ? `${seg}解码后的字节不是合法的 UTF-8 文本。`
        : lang === 'en-US'
          ? `${seg} decoded bytes are not valid UTF-8 text.`
          : `${seg}のデコード結果が有効な UTF-8 テキストではありません。`
    case 'INVALID_JSON':
      return lang === 'zh-CN'
        ? `${seg}解码后不是合法的 JSON${error.detail ? `：${error.detail}` : ''}。`
        : lang === 'en-US'
          ? `${seg} is not valid JSON${error.detail ? `: ${error.detail}` : ''}.`
          : `${seg}が有効な JSON ではありません${error.detail ? `：${error.detail}` : ''}。`
    case 'JSON_NOT_OBJECT':
      return lang === 'zh-CN'
        ? `${seg}的 JSON 根节点必须是对象（{ ... }）。`
        : lang === 'en-US'
          ? `${seg} JSON root must be an object ({ ... }).`
          : `${seg}の JSON ルートはオブジェクト（{ ... }）である必要があります。`
  }
}

export function formatJwtTimestamp(unixSeconds: number, lang: JwtLanguage): string {
  const date = new Date(unixSeconds * 1000)
  if (Number.isNaN(date.getTime())) return String(unixSeconds)
  try {
    return new Intl.DateTimeFormat(lang, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    }).format(date)
  } catch {
    return date.toISOString()
  }
}

export function formatDuration(totalSeconds: number, lang: JwtLanguage): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const days = Math.floor(safe / 86400)
  const hours = Math.floor((safe % 86400) / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60

  const parts: string[] = []
  if (lang === 'zh-CN') {
    if (days > 0) parts.push(`${days} 天`)
    if (hours > 0) parts.push(`${hours} 小时`)
    if (minutes > 0) parts.push(`${minutes} 分钟`)
    if (seconds > 0 || parts.length === 0) parts.push(`${seconds} 秒`)
    return parts.join(' ')
  }
  if (lang === 'ja-JP') {
    if (days > 0) parts.push(`${days}日`)
    if (hours > 0) parts.push(`${hours}時間`)
    if (minutes > 0) parts.push(`${minutes}分`)
    if (seconds > 0 || parts.length === 0) parts.push(`${seconds}秒`)
    return parts.join(' ')
  }
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`)
  return parts.join(' ')
}

export function createFakeSampleJwt(
  variant: 'valid' | 'expired' | 'not_yet_valid' = 'valid',
  nowMs: number = Date.now()
): string {
  const nowSec = Math.floor(nowMs / 1000)
  const header = {
    alg: 'HS256',
    typ: 'JWT',
    kid: 'demo-key-2026',
  }

  let iat = nowSec - 600
  let nbf = nowSec - 300
  let exp = nowSec + 7200

  if (variant === 'expired') {
    iat = nowSec - 7200
    nbf = nowSec - 7200
    exp = nowSec - 1800
  } else if (variant === 'not_yet_valid') {
    iat = nowSec
    nbf = nowSec + 1800
    exp = nowSec + 7200
  }

  const payload = {
    iss: 'demo-auth.devtoolbox.local',
    sub: 'demo-user-1001',
    aud: ['devtoolbox-web', 'demo-api'],
    name: '测试用户（假示例）',
    role: 'developer',
    iat,
    nbf,
    exp,
    jti: `fake-jti-${variant}-demo`,
  }

  const headerPart = base64UrlEncodeUtf8(JSON.stringify(header))
  const payloadPart = base64UrlEncodeUtf8(JSON.stringify(payload))
  const fakeSignature = 'fake_signature_demo_only_not_verified'
  return `${headerPart}.${payloadPart}.${fakeSignature}`
}
