export type HtmlEntityDirection = 'encode' | 'decode'

export type HtmlEntityEncodeMode = 'special' | 'named' | 'decimal' | 'hex'

export type HtmlEntityStatus = 'empty' | 'ok' | 'ok_with_warnings'

export interface HtmlEntityEncodeOptions {
  mode: HtmlEntityEncodeMode
  encodeNonAscii: boolean
}

export interface InvalidHtmlEntity {
  raw: string
  index: number
  reason: 'unknown_name' | 'invalid_syntax' | 'out_of_range' | 'surrogate' | 'nul_codepoint'
}

export interface HtmlEntityEncodeResult {
  status: 'empty' | 'ok'
  output: string
  stats: {
    inputChars: number
    inputCodePoints: number
    outputChars: number
    encodedCount: number
    namedCount: number
    decimalCount: number
    hexCount: number
  }
}

export interface HtmlEntityDecodeResult {
  status: HtmlEntityStatus
  output: string
  invalidEntities: InvalidHtmlEntity[]
  stats: {
    inputChars: number
    outputChars: number
    outputCodePoints: number
    decodedCount: number
    namedCount: number
    decimalCount: number
    hexCount: number
    invalidCount: number
  }
}

export interface HtmlEntityPreset {
  id: string
  direction: HtmlEntityDirection
  mode?: HtmlEntityEncodeMode
  encodeNonAscii?: boolean
  input: string
}

export interface CommonEntityItem {
  char: string
  named: string
  decimal: string
  hex: string
  labelZh: string
  labelEn: string
  labelJa: string
}

export const DEFAULT_ENCODE_OPTIONS: HtmlEntityEncodeOptions = {
  mode: 'special',
  encodeNonAscii: false,
}

const SPECIAL_CHAR_SET = new Set(['&', '<', '>', '"', "'"])

const SPECIAL_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/**
 * Standard HTML4 / HTML5 named character references (name without `&` and `;` -> string).
 * Covers XML/HTML core entities, Latin-1 symbols & accented letters, punctuation/typography,
 * currency, math, arrows, Greek letters, and common UI symbols.
 */
export const NAMED_ENTITY_TO_CHAR: Record<string, string> = {
  // Core XML / HTML
  amp: '&',
  AMP: '&',
  lt: '<',
  LT: '<',
  gt: '>',
  GT: '>',
  quot: '"',
  QUOT: '"',
  apos: "'",

  // Spaces & formatting
  nbsp: '\u00A0',
  ensp: '\u2002',
  emsp: '\u2003',
  thinsp: '\u2009',
  zwnj: '\u200C',
  zwj: '\u200D',
  lrm: '\u200E',
  rlm: '\u200F',
  shy: '\u00AD',

  // Latin-1 symbols & punctuation
  iexcl: '\u00A1',
  cent: '\u00A2',
  pound: '\u00A3',
  curren: '\u00A4',
  yen: '\u00A5',
  brvbar: '\u00A6',
  sect: '\u00A7',
  uml: '\u00A8',
  copy: '\u00A9',
  COPY: '\u00A9',
  ordf: '\u00AA',
  laquo: '\u00AB',
  not: '\u00AC',
  reg: '\u00AE',
  REG: '\u00AE',
  macr: '\u00AF',
  deg: '\u00B0',
  plusmn: '\u00B1',
  sup2: '\u00B2',
  sup3: '\u00B3',
  acute: '\u00B4',
  micro: '\u00B5',
  para: '\u00B6',
  middot: '\u00B7',
  cedil: '\u00B8',
  sup1: '\u00B9',
  ordm: '\u00BA',
  raquo: '\u00BB',
  frac14: '\u00BC',
  frac12: '\u00BD',
  frac34: '\u00BE',
  iquest: '\u00BF',
  times: '\u00D7',
  divide: '\u00F7',

  // Latin-1 accented letters
  Agrave: '\u00C0',
  Aacute: '\u00C1',
  Acirc: '\u00C2',
  Atilde: '\u00C3',
  Auml: '\u00C4',
  Aring: '\u00C5',
  AElig: '\u00C6',
  Ccedil: '\u00C7',
  Egrave: '\u00C8',
  Eacute: '\u00C9',
  Ecirc: '\u00CA',
  Euml: '\u00CB',
  Igrave: '\u00CC',
  Iacute: '\u00CD',
  Icirc: '\u00CE',
  Iuml: '\u00CF',
  ETH: '\u00D0',
  Ntilde: '\u00D1',
  Ograve: '\u00D2',
  Oacute: '\u00D3',
  Ocirc: '\u00D4',
  Otilde: '\u00D5',
  Ouml: '\u00D6',
  Oslash: '\u00D8',
  Ugrave: '\u00D9',
  Uacute: '\u00DA',
  Ucirc: '\u00DB',
  Uuml: '\u00DC',
  Yacute: '\u00DD',
  THORN: '\u00DE',
  szlig: '\u00DF',
  agrave: '\u00E0',
  aacute: '\u00E1',
  acirc: '\u00E2',
  atilde: '\u00E3',
  auml: '\u00E4',
  aring: '\u00E5',
  aelig: '\u00E6',
  ccedil: '\u00E7',
  egrave: '\u00E8',
  eacute: '\u00E9',
  ecirc: '\u00EA',
  euml: '\u00EB',
  igrave: '\u00EC',
  iacute: '\u00ED',
  icirc: '\u00EE',
  iuml: '\u00EF',
  eth: '\u00F0',
  ntilde: '\u00F1',
  ograve: '\u00F2',
  oacute: '\u00F3',
  ocirc: '\u00F4',
  otilde: '\u00F5',
  ouml: '\u00F6',
  oslash: '\u00F8',
  ugrave: '\u00F9',
  uacute: '\u00FA',
  ucirc: '\u00FB',
  uuml: '\u00FC',
  yacute: '\u00FD',
  thorn: '\u00FE',
  yuml: '\u00FF',
  OElig: '\u0152',
  oelig: '\u0153',
  Scaron: '\u0160',
  scaron: '\u0161',
  Yuml: '\u0178',
  fnof: '\u0192',

  // General punctuation & typography
  ndash: '\u2013',
  mdash: '\u2014',
  lsquo: '\u2018',
  rsquo: '\u2019',
  sbquo: '\u201A',
  ldquo: '\u201C',
  rdquo: '\u201D',
  bdquo: '\u201E',
  dagger: '\u2020',
  Dagger: '\u2021',
  bull: '\u2022',
  hellip: '\u2026',
  permil: '\u2030',
  prime: '\u2032',
  Prime: '\u2033',
  lsaquo: '\u2039',
  rsaquo: '\u203A',
  oline: '\u203E',
  frasl: '\u2044',
  euro: '\u20AC',
  trade: '\u2122',
  TRADE: '\u2122',
  image: '\u2111',
  weierp: '\u2118',
  real: '\u211C',
  alefsym: '\u2135',

  // Arrows
  larr: '\u2190',
  uarr: '\u2191',
  rarr: '\u2192',
  darr: '\u2193',
  harr: '\u2194',
  crarr: '\u21B5',
  lArr: '\u21D0',
  uArr: '\u21D1',
  rArr: '\u21D2',
  dArr: '\u21D3',
  hArr: '\u21D4',

  // Math symbols
  forall: '\u2200',
  part: '\u2202',
  exist: '\u2203',
  empty: '\u2205',
  nabla: '\u2207',
  isin: '\u2208',
  notin: '\u2209',
  ni: '\u220B',
  prod: '\u220F',
  sum: '\u2211',
  minus: '\u2212',
  lowast: '\u2217',
  radic: '\u221A',
  prop: '\u221D',
  infin: '\u221E',
  ang: '\u2220',
  and: '\u2227',
  or: '\u2228',
  cap: '\u2229',
  cup: '\u222A',
  int: '\u222B',
  there4: '\u2234',
  sim: '\u223C',
  cong: '\u2245',
  asymp: '\u2248',
  ne: '\u2260',
  equiv: '\u2261',
  le: '\u2264',
  ge: '\u2265',
  sub: '\u2282',
  sup: '\u2283',
  nsub: '\u2284',
  sube: '\u2286',
  supe: '\u2287',
  oplus: '\u2295',
  otimes: '\u2297',
  perp: '\u22A5',
  sdot: '\u22C5',

  // Greek letters
  Alpha: '\u0391',
  Beta: '\u0392',
  Gamma: '\u0393',
  Delta: '\u0394',
  Epsilon: '\u0395',
  Zeta: '\u0396',
  Eta: '\u0397',
  Theta: '\u0398',
  Iota: '\u0399',
  Kappa: '\u039A',
  Lambda: '\u039B',
  Mu: '\u039C',
  Nu: '\u039D',
  Xi: '\u039E',
  Omicron: '\u039F',
  Pi: '\u03A0',
  Rho: '\u03A1',
  Sigma: '\u03A3',
  Tau: '\u03A4',
  Upsilon: '\u03A5',
  Phi: '\u03A6',
  Chi: '\u03A7',
  Psi: '\u03A8',
  Omega: '\u03A9',
  alpha: '\u03B1',
  beta: '\u03B2',
  gamma: '\u03B3',
  delta: '\u03B4',
  epsilon: '\u03B5',
  zeta: '\u03B6',
  eta: '\u03B7',
  theta: '\u03B8',
  iota: '\u03B9',
  kappa: '\u03BA',
  lambda: '\u03BB',
  mu: '\u03BC',
  nu: '\u03BD',
  xi: '\u03BE',
  omicron: '\u03BF',
  pi: '\u03C0',
  rho: '\u03C1',
  sigmaf: '\u03C2',
  sigma: '\u03C3',
  tau: '\u03C4',
  upsilon: '\u03C5',
  phi: '\u03C6',
  chi: '\u03C7',
  psi: '\u03C8',
  omega: '\u03C9',
  thetasym: '\u03D1',
  upsih: '\u03D2',
  piv: '\u03D6',

  // Misc technical & suits
  lceil: '\u2308',
  rceil: '\u2309',
  lfloor: '\u230A',
  rfloor: '\u230B',
  lang: '\u27E8',
  rang: '\u27E9',
  loz: '\u25CA',
  spades: '\u2660',
  clubs: '\u2663',
  hearts: '\u2665',
  diams: '\u2666',
  check: '\u2713',
  cross: '\u2717',
}

/**
 * Reverse map (character -> preferred lowercase canonical named entity).
 * Built once at module load, skipping uppercase alias duplicates (AMP, LT, GT, QUOT, COPY, REG, TRADE).
 */
const UPPERCASE_ALIASES = new Set(['AMP', 'LT', 'GT', 'QUOT', 'COPY', 'REG', 'TRADE'])

const CHAR_TO_NAMED_ENTITY: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const [name, ch] of Object.entries(NAMED_ENTITY_TO_CHAR)) {
    if (UPPERCASE_ALIASES.has(name)) continue
    if (!(ch in map)) {
      map[ch] = `&${name};`
    }
  }
  return map
})()

export const COMMON_ENTITY_REFERENCE: CommonEntityItem[] = [
  { char: '&', named: '&amp;', decimal: '&#38;', hex: '&#x26;', labelZh: '与号', labelEn: 'Ampersand', labelJa: 'アンパサンド' },
  { char: '<', named: '&lt;', decimal: '&#60;', hex: '&#x3C;', labelZh: '小于号', labelEn: 'Less-than', labelJa: '小なり' },
  { char: '>', named: '&gt;', decimal: '&#62;', hex: '&#x3E;', labelZh: '大于号', labelEn: 'Greater-than', labelJa: '大なり' },
  { char: '"', named: '&quot;', decimal: '&#34;', hex: '&#x22;', labelZh: '双引号', labelEn: 'Double quote', labelJa: '二重引用符' },
  { char: "'", named: '&apos;', decimal: '&#39;', hex: '&#x27;', labelZh: '单引号', labelEn: 'Single quote', labelJa: '単一引用符' },
  { char: '\u00A0', named: '&nbsp;', decimal: '&#160;', hex: '&#xA0;', labelZh: '不换行空格', labelEn: 'Non-breaking space', labelJa: '改行なしスペース' },
  { char: '©', named: '&copy;', decimal: '&#169;', hex: '&#xA9;', labelZh: '版权符号', labelEn: 'Copyright', labelJa: '著作権記号' },
  { char: '®', named: '&reg;', decimal: '&#174;', hex: '&#xAE;', labelZh: '注册商标', labelEn: 'Registered', labelJa: '登録商標' },
  { char: '™', named: '&trade;', decimal: '&#8482;', hex: '&#x2122;', labelZh: '商标符号', labelEn: 'Trademark', labelJa: '商標記号' },
  { char: '—', named: '&mdash;', decimal: '&#8212;', hex: '&#x2014;', labelZh: '长破折号', labelEn: 'Em dash', labelJa: '全角ダッシュ' },
  { char: '€', named: '&euro;', decimal: '&#8364;', hex: '&#x20AC;', labelZh: '欧元符号', labelEn: 'Euro sign', labelJa: 'ユーロ記号' },
  { char: '¥', named: '&yen;', decimal: '&#165;', hex: '&#xA5;', labelZh: '日元/人民币符号', labelEn: 'Yen sign', labelJa: '円記号' },
]

export const HTML_ENTITY_PRESETS: HtmlEntityPreset[] = [
  {
    id: 'html-snippet',
    direction: 'encode',
    mode: 'special',
    encodeNonAscii: false,
    input: `<a href="https://example.com?a=1&b=2" title='Hello "World"'>Click & View</a>`,
  },
  {
    id: 'symbols-named',
    direction: 'encode',
    mode: 'named',
    encodeNonAscii: false,
    input: `© 2026 DevToolBox™ — Price: €19.99 / ¥128 → 100% × Safe & Fast`,
  },
  {
    id: 'emoji-unicode',
    direction: 'encode',
    mode: 'hex',
    encodeNonAscii: true,
    input: `<div>你好世界 🚀✨ 日本語テスト</div>`,
  },
  {
    id: 'mixed-decode',
    direction: 'decode',
    input: `&lt;div class=&quot;card&quot;&gt;&copy; 2026 &#20320;&#22909; &#x1F680; &mdash; A &amp; B&lt;/div&gt;`,
  },
  {
    id: 'invalid-decode',
    direction: 'decode',
    input: `Valid: &lt;ok&gt; &#x1F389; | Invalid: &notarealentity; &#9999999; &#xD800; &#0; &#xZZ; | Bare: A & B`,
  },
]

function countCodePoints(str: string): number {
  let count = 0
  for (const _ of str) {
    count++
  }
  return count
}

function toHexEntity(codePoint: number): string {
  return `&#x${codePoint.toString(16).toUpperCase()};`
}

function toDecimalEntity(codePoint: number): string {
  return `&#${codePoint};`
}

/**
 * Encode plain text / HTML into HTML entities.
 * Iterates by Unicode code point (`for...of`) so surrogate pairs and Emoji are encoded accurately.
 */
export function encodeHtmlEntities(
  input: string,
  options: Partial<HtmlEntityEncodeOptions> = {}
): HtmlEntityEncodeResult {
  const mode: HtmlEntityEncodeMode = options.mode ?? DEFAULT_ENCODE_OPTIONS.mode
  const encodeNonAscii: boolean = options.encodeNonAscii ?? DEFAULT_ENCODE_OPTIONS.encodeNonAscii

  if (input.length === 0) {
    return {
      status: 'empty',
      output: '',
      stats: {
        inputChars: 0,
        inputCodePoints: 0,
        outputChars: 0,
        encodedCount: 0,
        namedCount: 0,
        decimalCount: 0,
        hexCount: 0,
      },
    }
  }

  let output = ''
  let inputCodePoints = 0
  let encodedCount = 0
  let namedCount = 0
  let decimalCount = 0
  let hexCount = 0

  for (const ch of input) {
    inputCodePoints++
    const cp = ch.codePointAt(0)!
    const isSpecial = SPECIAL_CHAR_SET.has(ch)
    const isNonAscii = cp > 127

    if (mode === 'special') {
      if (isSpecial) {
        const escaped = SPECIAL_ESCAPE_MAP[ch]
        output += escaped
        encodedCount++
        if (escaped.startsWith('&#')) {
          decimalCount++
        } else {
          namedCount++
        }
      } else if (encodeNonAscii && isNonAscii) {
        output += toDecimalEntity(cp)
        encodedCount++
        decimalCount++
      } else {
        output += ch
      }
      continue
    }

    if (mode === 'named') {
      const named = CHAR_TO_NAMED_ENTITY[ch]
      if (named) {
        output += named
        encodedCount++
        namedCount++
      } else if (encodeNonAscii && isNonAscii) {
        output += toDecimalEntity(cp)
        encodedCount++
        decimalCount++
      } else {
        output += ch
      }
      continue
    }

    if (mode === 'decimal') {
      if (isSpecial || (encodeNonAscii && isNonAscii)) {
        output += toDecimalEntity(cp)
        encodedCount++
        decimalCount++
      } else {
        output += ch
      }
      continue
    }

    // mode === 'hex'
    if (isSpecial || (encodeNonAscii && isNonAscii)) {
      output += toHexEntity(cp)
      encodedCount++
      hexCount++
    } else {
      output += ch
    }
  }

  return {
    status: 'ok',
    output,
    stats: {
      inputChars: input.length,
      inputCodePoints,
      outputChars: output.length,
      encodedCount,
      namedCount,
      decimalCount,
      hexCount,
    },
  }
}

/**
 * Decode mixed HTML entities (named, decimal numeric, hexadecimal numeric) back to text.
 * - Preserves invalid / unknown entities verbatim and records them in `invalidEntities`.
 * - Leaves bare ampersands (e.g. `A & B` or URL query strings `a=1&b=2`) untouched without false warnings.
 */
const ENTITY_TOKEN_REGEX = /&(?:#[xX]([0-9a-fA-F]+)|#([0-9]+)|#([^;\s&]*)|([a-zA-Z][a-zA-Z0-9]*));/g

export function decodeHtmlEntities(input: string): HtmlEntityDecodeResult {
  if (input.length === 0) {
    return {
      status: 'empty',
      output: '',
      invalidEntities: [],
      stats: {
        inputChars: 0,
        outputChars: 0,
        outputCodePoints: 0,
        decodedCount: 0,
        namedCount: 0,
        decimalCount: 0,
        hexCount: 0,
        invalidCount: 0,
      },
    }
  }

  const invalidEntities: InvalidHtmlEntity[] = []
  let decodedCount = 0
  let namedCount = 0
  let decimalCount = 0
  let hexCount = 0

  const output = input.replace(
    ENTITY_TOKEN_REGEX,
    (
      match: string,
      hexDigits: string | undefined,
      decDigits: string | undefined,
      malformedNumeric: string | undefined,
      namedKey: string | undefined,
      offset: number
    ) => {
      if (hexDigits !== undefined) {
        const cp = Number.parseInt(hexDigits, 16)
        if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) {
          invalidEntities.push({ raw: match, index: offset, reason: 'out_of_range' })
          return match
        }
        if (cp === 0) {
          invalidEntities.push({ raw: match, index: offset, reason: 'nul_codepoint' })
          return match
        }
        if (cp >= 0xd800 && cp <= 0xdfff) {
          invalidEntities.push({ raw: match, index: offset, reason: 'surrogate' })
          return match
        }
        decodedCount++
        hexCount++
        return String.fromCodePoint(cp)
      }

      if (decDigits !== undefined) {
        const cp = Number.parseInt(decDigits, 10)
        if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) {
          invalidEntities.push({ raw: match, index: offset, reason: 'out_of_range' })
          return match
        }
        if (cp === 0) {
          invalidEntities.push({ raw: match, index: offset, reason: 'nul_codepoint' })
          return match
        }
        if (cp >= 0xd800 && cp <= 0xdfff) {
          invalidEntities.push({ raw: match, index: offset, reason: 'surrogate' })
          return match
        }
        decodedCount++
        decimalCount++
        return String.fromCodePoint(cp)
      }

      if (malformedNumeric !== undefined) {
        invalidEntities.push({ raw: match, index: offset, reason: 'invalid_syntax' })
        return match
      }

      if (namedKey !== undefined) {
        const mapped = Object.prototype.hasOwnProperty.call(NAMED_ENTITY_TO_CHAR, namedKey)
          ? NAMED_ENTITY_TO_CHAR[namedKey]
          : undefined
        if (mapped !== undefined) {
          decodedCount++
          namedCount++
          return mapped
        }
        invalidEntities.push({ raw: match, index: offset, reason: 'unknown_name' })
        return match
      }

      return match
    }
  )

  return {
    status: invalidEntities.length > 0 ? 'ok_with_warnings' : 'ok',
    output,
    invalidEntities,
    stats: {
      inputChars: input.length,
      outputChars: output.length,
      outputCodePoints: countCodePoints(output),
      decodedCount,
      namedCount,
      decimalCount,
      hexCount,
      invalidCount: invalidEntities.length,
    },
  }
}
