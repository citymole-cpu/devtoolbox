export type UtmErrorCode =
  | 'EMPTY_URL'
  | 'INVALID_URL'
  | 'UNSUPPORTED_PROTOCOL'
  | 'MISSING_REQUIRED_FIELDS'

export type UtmRequiredKey = 'utm_source' | 'utm_medium' | 'utm_campaign'
export type UtmOptionalKey = 'utm_term' | 'utm_content'
export type UtmParamKey = UtmRequiredKey | UtmOptionalKey
export type SpaceEncoding = 'percent' | 'plus'

export interface UtmInput {
  url: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_term?: string
  utm_content?: string
}

export interface UtmBuildOptions {
  /** Space encoding strategy: 'percent' encodes spaces as %20 (RFC 3986, default); 'plus' encodes spaces as '+' (application/x-www-form-urlencoded). */
  spaceEncoding?: SpaceEncoding
  /** When true, convert UTM parameter values to lowercase (helpful for case-sensitive analytics like GA4). Default: false. */
  lowercaseValues?: boolean
}

export interface UtmParamBreakdown {
  key: string
  value: string
  encodedKey: string
  encodedValue: string
  origin: 'existing' | 'utm'
  required: boolean
}

export interface UtmBuildSuccess {
  ok: true
  finalUrl: string
  baseUrl: string
  queryString: string
  fragment: string
  spaceEncoding: SpaceEncoding
  params: UtmParamBreakdown[]
  existingParamCount: number
  utmParamCount: number
  overriddenKeys: UtmParamKey[]
}

export interface UtmBuildFailure {
  ok: false
  code: UtmErrorCode
  missingFields?: UtmRequiredKey[]
  detail?: string
}

export type UtmBuildResult = UtmBuildSuccess | UtmBuildFailure

export interface UtmChannelPreset {
  id: string
  source: string
  medium: string
}

export interface UtmFullExample {
  id: string
  input: UtmInput
}

export const UTM_REQUIRED_KEYS: readonly UtmRequiredKey[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
] as const

export const UTM_ALL_KEYS: readonly UtmParamKey[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const

export const UTM_CHANNEL_PRESETS: readonly UtmChannelPreset[] = [
  { id: 'google-cpc', source: 'google', medium: 'cpc' },
  { id: 'newsletter-email', source: 'newsletter', medium: 'email' },
  { id: 'twitter-social', source: 'twitter', medium: 'social' },
  { id: 'wechat-social', source: 'wechat', medium: 'social' },
  { id: 'github-referral', source: 'github', medium: 'referral' },
  { id: 'producthunt-referral', source: 'producthunt', medium: 'referral' },
] as const

export const UTM_FULL_EXAMPLES: readonly UtmFullExample[] = [
  {
    id: 'google-ads',
    input: {
      url: 'https://zapbits.xyz/tools/net/utm-builder?ref=docs#pricing',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'spring_sale_2026',
      utm_term: 'utm builder',
      utm_content: 'hero_cta',
    },
  },
  {
    id: 'newsletter',
    input: {
      url: 'https://example.com/blog/release-notes?lang=zh#highlights',
      utm_source: 'newsletter',
      utm_medium: 'email',
      utm_campaign: 'weekly_digest_12',
      utm_term: '',
      utm_content: 'top_banner',
    },
  },
  {
    id: 'social-launch',
    input: {
      url: 'https://example.com/product/launch',
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'v2_launch',
      utm_term: 'developer tools',
      utm_content: 'pinned_thread',
    },
  },
] as const

/**
 * Encode a query key or value consistently according to the chosen space encoding:
 * - 'percent' (default): RFC 3986 percent-encoding via encodeURIComponent (spaces -> %20)
 * - 'plus': application/x-www-form-urlencoded style (spaces -> +)
 */
export function encodeQueryComponent(
  value: string,
  spaceEncoding: SpaceEncoding = 'percent',
): string {
  const encoded = encodeURIComponent(value)
  return spaceEncoding === 'plus' ? encoded.replace(/%20/g, '+') : encoded
}

export function buildUtmUrl(
  input: UtmInput,
  options: UtmBuildOptions = {},
): UtmBuildResult {
  const spaceEncoding: SpaceEncoding = options.spaceEncoding ?? 'percent'
  const lowercaseValues = options.lowercaseValues ?? false

  const rawUrl = (input.url ?? '').trim()
  if (!rawUrl) {
    return {
      ok: false,
      code: 'EMPTY_URL',
    }
  }

  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return {
      ok: false,
      code: 'INVALID_URL',
      detail: rawUrl,
    }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      code: 'UNSUPPORTED_PROTOCOL',
      detail: parsed.protocol,
    }
  }

  if (!parsed.hostname) {
    return {
      ok: false,
      code: 'INVALID_URL',
      detail: rawUrl,
    }
  }

  const normalizeUtmValue = (raw?: string): string => {
    const trimmed = (raw ?? '').trim()
    return lowercaseValues ? trimmed.toLowerCase() : trimmed
  }

  const utmValues: Record<UtmParamKey, string> = {
    utm_source: normalizeUtmValue(input.utm_source),
    utm_medium: normalizeUtmValue(input.utm_medium),
    utm_campaign: normalizeUtmValue(input.utm_campaign),
    utm_term: normalizeUtmValue(input.utm_term),
    utm_content: normalizeUtmValue(input.utm_content),
  }

  const missingFields = UTM_REQUIRED_KEYS.filter((k) => !utmValues[k])
  if (missingFields.length > 0) {
    return {
      ok: false,
      code: 'MISSING_REQUIRED_FIELDS',
      missingFields,
    }
  }

  const activeUtmKeys = new Set<UtmParamKey>(
    UTM_ALL_KEYS.filter((k) => utmValues[k].length > 0),
  )

  const params: UtmParamBreakdown[] = []
  const overriddenSet = new Set<UtmParamKey>()

  // Preserve existing non-overridden query params in original order
  for (const [key, value] of parsed.searchParams.entries()) {
    if (activeUtmKeys.has(key as UtmParamKey)) {
      overriddenSet.add(key as UtmParamKey)
      continue
    }
    params.push({
      key,
      value,
      encodedKey: encodeQueryComponent(key, spaceEncoding),
      encodedValue: encodeQueryComponent(value, spaceEncoding),
      origin: 'existing',
      required: false,
    })
  }

  const existingParamCount = params.length

  // Append active UTM params in canonical order
  let utmParamCount = 0
  for (const key of UTM_ALL_KEYS) {
    const value = utmValues[key]
    if (!value) continue
    utmParamCount += 1
    params.push({
      key,
      value,
      encodedKey: encodeQueryComponent(key, spaceEncoding),
      encodedValue: encodeQueryComponent(value, spaceEncoding),
      origin: 'utm',
      required: (UTM_REQUIRED_KEYS as readonly string[]).includes(key),
    })
  }

  // Reconstruct base URL without query or hash
  const baseObj = new URL(parsed.href)
  baseObj.search = ''
  baseObj.hash = ''
  const baseUrl = baseObj.toString()

  const queryString = params
    .map((p) => `${p.encodedKey}=${p.encodedValue}`)
    .join('&')
  const fragment = parsed.hash // includes leading '#' when present, or ''
  const finalUrl = `${baseUrl}${queryString ? `?${queryString}` : ''}${fragment}`

  return {
    ok: true,
    finalUrl,
    baseUrl,
    queryString,
    fragment,
    spaceEncoding,
    params,
    existingParamCount,
    utmParamCount,
    overriddenKeys: UTM_ALL_KEYS.filter((k) => overriddenSet.has(k)),
  }
}
