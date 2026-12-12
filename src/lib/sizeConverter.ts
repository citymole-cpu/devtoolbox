export type SizeCategory =
  | 'women_clothing'
  | 'men_clothing'
  | 'kids_clothing'
  | 'women_shoes'
  | 'men_shoes'

export type SizeRegion = 'CN' | 'US' | 'UK' | 'EU' | 'JP'

export type SizeLookupMode = SizeRegion | 'FOOT_CM'

export const SIZE_CATEGORIES: readonly SizeCategory[] = [
  'women_clothing',
  'men_clothing',
  'kids_clothing',
  'women_shoes',
  'men_shoes',
] as const

export const SIZE_REGIONS: readonly SizeRegion[] = ['CN', 'US', 'UK', 'EU', 'JP'] as const

export type SizeConverterErrorCode =
  | 'invalid_category'
  | 'invalid_region'
  | 'empty_input'
  | 'size_not_found'
  | 'foot_length_not_supported'
  | 'invalid_foot_length'
  | 'foot_length_out_of_range'

export interface SizeMeasurements {
  chestOrBustCm?: string
  waistCm?: string
  hipCm?: string
  heightCm?: string
  ageRange?: string
  footCm?: number
  footMm?: number
}

export interface SizeRow {
  id: string
  intlLabel: string
  sizes: Record<SizeRegion, string>
  aliases?: Partial<Record<SizeRegion, readonly string[]>>
  measurements: SizeMeasurements
}

export interface SizeCategorySpec {
  category: SizeCategory
  isShoes: boolean
  minFootCm?: number
  maxFootCm?: number
  rows: readonly SizeRow[]
}

export interface SizeConversionSuccess {
  ok: true
  category: SizeCategory
  lookupMode: SizeLookupMode
  input: string
  matchedRow: SizeRow
  exactMatch: boolean
  footCmInput?: number
}

export interface SizeConversionError {
  ok: false
  error: SizeConverterErrorCode
  category?: SizeCategory
  lookupMode?: SizeLookupMode
  minFootCm?: number
  maxFootCm?: number
}

export type SizeConversionResult = SizeConversionSuccess | SizeConversionError

const WOMEN_CLOTHING_ROWS: readonly SizeRow[] = [
  {
    id: 'wc-xs',
    intlLabel: 'XS',
    sizes: { CN: '155/80A', US: '2', UK: '6', EU: '34', JP: '5' },
    aliases: {
      CN: ['XS', '155', '155/80A'],
      US: ['0-2', '0', '2', 'XS'],
      UK: ['6', 'XS'],
      EU: ['34', 'XS'],
      JP: ['5', '5号', 'XS'],
    },
    measurements: { chestOrBustCm: '78–82', waistCm: '60–64', hipCm: '86–90', heightCm: '153–158' },
  },
  {
    id: 'wc-s',
    intlLabel: 'S',
    sizes: { CN: '160/84A', US: '4', UK: '8', EU: '36', JP: '7' },
    aliases: {
      CN: ['S', '160', '160/84A'],
      US: ['4', '4-6', 'S'],
      UK: ['8', 'S'],
      EU: ['36', 'S'],
      JP: ['7', '7号', 'S'],
    },
    measurements: { chestOrBustCm: '82–86', waistCm: '64–68', hipCm: '90–94', heightCm: '158–163' },
  },
  {
    id: 'wc-m',
    intlLabel: 'M',
    sizes: { CN: '165/88A', US: '6', UK: '10', EU: '38', JP: '9' },
    aliases: {
      CN: ['M', '165', '165/88A'],
      US: ['6', '6-8', 'M'],
      UK: ['10', 'M'],
      EU: ['38', 'M'],
      JP: ['9', '9号', 'M'],
    },
    measurements: { chestOrBustCm: '86–90', waistCm: '68–72', hipCm: '94–98', heightCm: '163–168' },
  },
  {
    id: 'wc-l',
    intlLabel: 'L',
    sizes: { CN: '170/92A', US: '8', UK: '12', EU: '40', JP: '11' },
    aliases: {
      CN: ['L', '170', '170/92A'],
      US: ['8', '8-10', 'L'],
      UK: ['12', 'L'],
      EU: ['40', 'L'],
      JP: ['11', '11号', 'L'],
    },
    measurements: { chestOrBustCm: '90–94', waistCm: '72–76', hipCm: '98–102', heightCm: '168–173' },
  },
  {
    id: 'wc-xl',
    intlLabel: 'XL',
    sizes: { CN: '175/96A', US: '10', UK: '14', EU: '42', JP: '13' },
    aliases: {
      CN: ['XL', '175', '175/96A'],
      US: ['10', '10-12', 'XL'],
      UK: ['14', 'XL'],
      EU: ['42', 'XL'],
      JP: ['13', '13号', 'XL'],
    },
    measurements: { chestOrBustCm: '94–98', waistCm: '76–80', hipCm: '102–106', heightCm: '173–178' },
  },
  {
    id: 'wc-xxl',
    intlLabel: 'XXL',
    sizes: { CN: '180/100A', US: '12', UK: '16', EU: '44', JP: '15' },
    aliases: {
      CN: ['XXL', '2XL', '180', '180/100A'],
      US: ['12', '12-14', 'XXL', '2XL'],
      UK: ['16', 'XXL', '2XL'],
      EU: ['44', 'XXL', '2XL'],
      JP: ['15', '15号', 'XXL', '2XL'],
    },
    measurements: { chestOrBustCm: '98–104', waistCm: '80–86', hipCm: '106–112', heightCm: '175–180' },
  },
  {
    id: 'wc-3xl',
    intlLabel: '3XL',
    sizes: { CN: '185/104A', US: '14', UK: '18', EU: '46', JP: '17' },
    aliases: {
      CN: ['3XL', 'XXXL', '185', '185/104A'],
      US: ['14', '14-16', '3XL', 'XXXL'],
      UK: ['18', '3XL', 'XXXL'],
      EU: ['46', '3XL', 'XXXL'],
      JP: ['17', '17号', '3XL', 'XXXL'],
    },
    measurements: { chestOrBustCm: '104–110', waistCm: '86–92', hipCm: '112–118', heightCm: '178–183' },
  },
] as const

const MEN_CLOTHING_ROWS: readonly SizeRow[] = [
  {
    id: 'mc-xs',
    intlLabel: 'XS',
    sizes: { CN: '165/84A', US: '34', UK: '34', EU: '44', JP: 'XS' },
    aliases: {
      CN: ['XS', '165', '165/84A'],
      US: ['34', 'XS'],
      UK: ['34', 'XS'],
      EU: ['44', 'XS'],
      JP: ['XS'],
    },
    measurements: { chestOrBustCm: '84–88', waistCm: '70–74', heightCm: '163–168' },
  },
  {
    id: 'mc-s',
    intlLabel: 'S',
    sizes: { CN: '170/88A', US: '36', UK: '36', EU: '46', JP: 'S' },
    aliases: {
      CN: ['S', '170', '170/88A'],
      US: ['36', 'S'],
      UK: ['36', 'S'],
      EU: ['46', 'S'],
      JP: ['S'],
    },
    measurements: { chestOrBustCm: '88–92', waistCm: '74–78', heightCm: '168–173' },
  },
  {
    id: 'mc-m',
    intlLabel: 'M',
    sizes: { CN: '175/92A', US: '38', UK: '38', EU: '48', JP: 'M' },
    aliases: {
      CN: ['M', '175', '175/92A'],
      US: ['38', 'M'],
      UK: ['38', 'M'],
      EU: ['48', 'M'],
      JP: ['M'],
    },
    measurements: { chestOrBustCm: '92–96', waistCm: '78–82', heightCm: '173–178' },
  },
  {
    id: 'mc-l',
    intlLabel: 'L',
    sizes: { CN: '180/96A', US: '40', UK: '40', EU: '50', JP: 'L' },
    aliases: {
      CN: ['L', '180', '180/96A'],
      US: ['40', 'L'],
      UK: ['40', 'L'],
      EU: ['50', 'L'],
      JP: ['L'],
    },
    measurements: { chestOrBustCm: '96–100', waistCm: '82–86', heightCm: '178–183' },
  },
  {
    id: 'mc-xl',
    intlLabel: 'XL',
    sizes: { CN: '185/100A', US: '42', UK: '42', EU: '52', JP: 'LL (XL)' },
    aliases: {
      CN: ['XL', '185', '185/100A'],
      US: ['42', 'XL'],
      UK: ['42', 'XL'],
      EU: ['52', 'XL'],
      JP: ['LL', 'XL', 'O', 'LL (XL)'],
    },
    measurements: { chestOrBustCm: '100–104', waistCm: '86–90', heightCm: '183–188' },
  },
  {
    id: 'mc-xxl',
    intlLabel: 'XXL',
    sizes: { CN: '190/104A', US: '44', UK: '44', EU: '54', JP: '3L (XXL)' },
    aliases: {
      CN: ['XXL', '2XL', '190', '190/104A'],
      US: ['44', 'XXL', '2XL'],
      UK: ['44', 'XXL', '2XL'],
      EU: ['54', 'XXL', '2XL'],
      JP: ['3L', 'XXL', '2XL', '3L (XXL)'],
    },
    measurements: { chestOrBustCm: '104–108', waistCm: '90–94', heightCm: '185–190' },
  },
  {
    id: 'mc-3xl',
    intlLabel: '3XL',
    sizes: { CN: '195/108A', US: '46', UK: '46', EU: '56', JP: '4L (3XL)' },
    aliases: {
      CN: ['3XL', 'XXXL', '195', '195/108A'],
      US: ['46', '3XL', 'XXXL'],
      UK: ['46', '3XL', 'XXXL'],
      EU: ['56', '3XL', 'XXXL'],
      JP: ['4L', '3XL', 'XXXL', '4L (3XL)'],
    },
    measurements: { chestOrBustCm: '108–112', waistCm: '94–98', heightCm: '188–193' },
  },
] as const

const KIDS_CLOTHING_ROWS: readonly SizeRow[] = [
  {
    id: 'kc-80',
    intlLabel: '80',
    sizes: { CN: '80', US: '18M', UK: '12-18M', EU: '80', JP: '80' },
    aliases: { CN: ['80/48', '80cm'], US: ['12-18M', '18M'], UK: ['12-18M'], EU: ['80'], JP: ['80', '80cm'] },
    measurements: { heightCm: '75–85', chestOrBustCm: '48–50', ageRange: '12–18M' },
  },
  {
    id: 'kc-90',
    intlLabel: '90',
    sizes: { CN: '90', US: '2T', UK: '1.5-2Y', EU: '92', JP: '90' },
    aliases: { CN: ['90/52', '90cm'], US: ['2T', '2'], UK: ['1.5-2Y', '2Y'], EU: ['92', '86-92'], JP: ['90', '90cm'] },
    measurements: { heightCm: '85–95', chestOrBustCm: '50–52', ageRange: '1.5–2Y' },
  },
  {
    id: 'kc-100',
    intlLabel: '100',
    sizes: { CN: '100', US: '3T', UK: '2-3Y', EU: '98', JP: '100' },
    aliases: { CN: ['100/56', '100cm'], US: ['3T', '3'], UK: ['2-3Y', '3Y'], EU: ['98', '98-104'], JP: ['100', '100cm'] },
    measurements: { heightCm: '95–105', chestOrBustCm: '52–55', ageRange: '2–3Y' },
  },
  {
    id: 'kc-110',
    intlLabel: '110',
    sizes: { CN: '110', US: '5T', UK: '4-5Y', EU: '110', JP: '110' },
    aliases: { CN: ['110/60', '110cm'], US: ['4T', '5T', '5', '4T-5T'], UK: ['3-4Y', '4-5Y'], EU: ['104', '110', '110-116'], JP: ['110', '110cm'] },
    measurements: { heightCm: '105–115', chestOrBustCm: '55–58', ageRange: '4–5Y' },
  },
  {
    id: 'kc-120',
    intlLabel: '120',
    sizes: { CN: '120', US: '6', UK: '6-7Y', EU: '122', JP: '120' },
    aliases: { CN: ['120/64', '120cm'], US: ['6', '6-7', '6X'], UK: ['5-6Y', '6-7Y'], EU: ['122', '122-128'], JP: ['120', '120cm'] },
    measurements: { heightCm: '115–125', chestOrBustCm: '58–62', ageRange: '6–7Y' },
  },
  {
    id: 'kc-130',
    intlLabel: '130',
    sizes: { CN: '130', US: '8', UK: '7-8Y', EU: '128', JP: '130' },
    aliases: { CN: ['130/68', '130cm'], US: ['7', '8', '7-8'], UK: ['7-8Y', '8Y'], EU: ['128', '134'], JP: ['130', '130cm'] },
    measurements: { heightCm: '125–135', chestOrBustCm: '62–66', ageRange: '7–8Y' },
  },
  {
    id: 'kc-140',
    intlLabel: '140',
    sizes: { CN: '140', US: '10', UK: '9-10Y', EU: '140', JP: '140' },
    aliases: { CN: ['140/72', '140cm'], US: ['10', '9-10'], UK: ['9-10Y', '10Y'], EU: ['140', '134-140'], JP: ['140', '140cm'] },
    measurements: { heightCm: '135–145', chestOrBustCm: '66–70', ageRange: '9–10Y' },
  },
  {
    id: 'kc-150',
    intlLabel: '150',
    sizes: { CN: '150', US: '12', UK: '11-12Y', EU: '152', JP: '150' },
    aliases: { CN: ['150/76', '150cm'], US: ['12', '11-12'], UK: ['11-12Y', '12Y'], EU: ['152', '146-152'], JP: ['150', '150cm'] },
    measurements: { heightCm: '145–155', chestOrBustCm: '70–75', ageRange: '11–12Y' },
  },
  {
    id: 'kc-160',
    intlLabel: '160',
    sizes: { CN: '160', US: '14', UK: '13-14Y', EU: '164', JP: '160' },
    aliases: { CN: ['160/80', '160cm'], US: ['14', '13-14'], UK: ['13-14Y', '14Y'], EU: ['164', '158-164'], JP: ['160', '160cm'] },
    measurements: { heightCm: '155–165', chestOrBustCm: '75–80', ageRange: '13–14Y' },
  },
] as const

const WOMEN_SHOES_ROWS: readonly SizeRow[] = [
  { id: 'ws-220', intlLabel: '22.0 cm', sizes: { CN: '34', US: '5', UK: '2.5', EU: '35', JP: '22.0' }, aliases: { JP: ['22', '22.0', '220'] }, measurements: { footCm: 22.0, footMm: 220 } },
  { id: 'ws-225', intlLabel: '22.5 cm', sizes: { CN: '35', US: '5.5', UK: '3', EU: '35.5', JP: '22.5' }, aliases: { JP: ['22.5', '225'] }, measurements: { footCm: 22.5, footMm: 225 } },
  { id: 'ws-230', intlLabel: '23.0 cm', sizes: { CN: '36', US: '6', UK: '3.5', EU: '36', JP: '23.0' }, aliases: { JP: ['23', '23.0', '230'] }, measurements: { footCm: 23.0, footMm: 230 } },
  { id: 'ws-235', intlLabel: '23.5 cm', sizes: { CN: '37', US: '6.5', UK: '4', EU: '37', JP: '23.5' }, aliases: { JP: ['23.5', '235'] }, measurements: { footCm: 23.5, footMm: 235 } },
  { id: 'ws-240', intlLabel: '24.0 cm', sizes: { CN: '38', US: '7', UK: '4.5', EU: '38', JP: '24.0' }, aliases: { JP: ['24', '24.0', '240'] }, measurements: { footCm: 24.0, footMm: 240 } },
  { id: 'ws-245', intlLabel: '24.5 cm', sizes: { CN: '39', US: '7.5', UK: '5', EU: '38.5', JP: '24.5' }, aliases: { JP: ['24.5', '245'] }, measurements: { footCm: 24.5, footMm: 245 } },
  { id: 'ws-250', intlLabel: '25.0 cm', sizes: { CN: '40', US: '8', UK: '5.5', EU: '39', JP: '25.0' }, aliases: { JP: ['25', '25.0', '250'] }, measurements: { footCm: 25.0, footMm: 250 } },
  { id: 'ws-255', intlLabel: '25.5 cm', sizes: { CN: '41', US: '8.5', UK: '6', EU: '40', JP: '25.5' }, aliases: { JP: ['25.5', '255'] }, measurements: { footCm: 25.5, footMm: 255 } },
  { id: 'ws-260', intlLabel: '26.0 cm', sizes: { CN: '42', US: '9', UK: '6.5', EU: '40.5', JP: '26.0' }, aliases: { JP: ['26', '26.0', '260'] }, measurements: { footCm: 26.0, footMm: 260 } },
  { id: 'ws-265', intlLabel: '26.5 cm', sizes: { CN: '43', US: '9.5', UK: '7', EU: '41', JP: '26.5' }, aliases: { JP: ['26.5', '265'] }, measurements: { footCm: 26.5, footMm: 265 } },
  { id: 'ws-270', intlLabel: '27.0 cm', sizes: { CN: '44', US: '10', UK: '7.5', EU: '42', JP: '27.0' }, aliases: { JP: ['27', '27.0', '270'] }, measurements: { footCm: 27.0, footMm: 270 } },
  { id: 'ws-275', intlLabel: '27.5 cm', sizes: { CN: '45', US: '10.5', UK: '8', EU: '42.5', JP: '27.5' }, aliases: { JP: ['27.5', '275'] }, measurements: { footCm: 27.5, footMm: 275 } },
  { id: 'ws-280', intlLabel: '28.0 cm', sizes: { CN: '46', US: '11', UK: '8.5', EU: '43', JP: '28.0' }, aliases: { JP: ['28', '28.0', '280'] }, measurements: { footCm: 28.0, footMm: 280 } },
] as const

const MEN_SHOES_ROWS: readonly SizeRow[] = [
  { id: 'ms-240', intlLabel: '24.0 cm', sizes: { CN: '38', US: '6', UK: '5.5', EU: '38.5', JP: '24.0' }, aliases: { JP: ['24', '24.0', '240'] }, measurements: { footCm: 24.0, footMm: 240 } },
  { id: 'ms-245', intlLabel: '24.5 cm', sizes: { CN: '39', US: '6.5', UK: '6', EU: '39', JP: '24.5' }, aliases: { JP: ['24.5', '245'] }, measurements: { footCm: 24.5, footMm: 245 } },
  { id: 'ms-250', intlLabel: '25.0 cm', sizes: { CN: '40', US: '7', UK: '6.5', EU: '40', JP: '25.0' }, aliases: { JP: ['25', '25.0', '250'] }, measurements: { footCm: 25.0, footMm: 250 } },
  { id: 'ms-255', intlLabel: '25.5 cm', sizes: { CN: '41', US: '7.5', UK: '7', EU: '40.5', JP: '25.5' }, aliases: { JP: ['25.5', '255'] }, measurements: { footCm: 25.5, footMm: 255 } },
  { id: 'ms-260', intlLabel: '26.0 cm', sizes: { CN: '42', US: '8', UK: '7.5', EU: '41', JP: '26.0' }, aliases: { JP: ['26', '26.0', '260'] }, measurements: { footCm: 26.0, footMm: 260 } },
  { id: 'ms-265', intlLabel: '26.5 cm', sizes: { CN: '43', US: '8.5', UK: '8', EU: '42', JP: '26.5' }, aliases: { JP: ['26.5', '265'] }, measurements: { footCm: 26.5, footMm: 265 } },
  { id: 'ms-270', intlLabel: '27.0 cm', sizes: { CN: '44', US: '9', UK: '8.5', EU: '42.5', JP: '27.0' }, aliases: { JP: ['27', '27.0', '270'] }, measurements: { footCm: 27.0, footMm: 270 } },
  { id: 'ms-275', intlLabel: '27.5 cm', sizes: { CN: '45', US: '9.5', UK: '9', EU: '43', JP: '27.5' }, aliases: { JP: ['27.5', '275'] }, measurements: { footCm: 27.5, footMm: 275 } },
  { id: 'ms-280', intlLabel: '28.0 cm', sizes: { CN: '46', US: '10', UK: '9.5', EU: '44', JP: '28.0' }, aliases: { JP: ['28', '28.0', '280'] }, measurements: { footCm: 28.0, footMm: 280 } },
  { id: 'ms-285', intlLabel: '28.5 cm', sizes: { CN: '47', US: '10.5', UK: '10', EU: '44.5', JP: '28.5' }, aliases: { JP: ['28.5', '285'] }, measurements: { footCm: 28.5, footMm: 285 } },
  { id: 'ms-290', intlLabel: '29.0 cm', sizes: { CN: '48', US: '11', UK: '10.5', EU: '45', JP: '29.0' }, aliases: { JP: ['29', '29.0', '290'] }, measurements: { footCm: 29.0, footMm: 290 } },
  { id: 'ms-295', intlLabel: '29.5 cm', sizes: { CN: '49', US: '11.5', UK: '11', EU: '45.5', JP: '29.5' }, aliases: { JP: ['29.5', '295'] }, measurements: { footCm: 29.5, footMm: 295 } },
  { id: 'ms-300', intlLabel: '30.0 cm', sizes: { CN: '50', US: '12', UK: '11.5', EU: '46', JP: '30.0' }, aliases: { JP: ['30', '30.0', '300'] }, measurements: { footCm: 30.0, footMm: 300 } },
] as const

export const SIZE_CHART_SPECS: Record<SizeCategory, SizeCategorySpec> = {
  women_clothing: {
    category: 'women_clothing',
    isShoes: false,
    rows: WOMEN_CLOTHING_ROWS,
  },
  men_clothing: {
    category: 'men_clothing',
    isShoes: false,
    rows: MEN_CLOTHING_ROWS,
  },
  kids_clothing: {
    category: 'kids_clothing',
    isShoes: false,
    rows: KIDS_CLOTHING_ROWS,
  },
  women_shoes: {
    category: 'women_shoes',
    isShoes: true,
    minFootCm: 22.0,
    maxFootCm: 28.0,
    rows: WOMEN_SHOES_ROWS,
  },
  men_shoes: {
    category: 'men_shoes',
    isShoes: true,
    minFootCm: 24.0,
    maxFootCm: 30.0,
    rows: MEN_SHOES_ROWS,
  },
}

const STRICT_NUMERIC_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)$/

function normalizeToken(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toUpperCase()
}

function stripRegionPrefix(token: string, region: SizeRegion): string {
  const prefixRe = new RegExp(`^${region}\\s*[:\\-]?\\s*`, 'i')
  return token.replace(prefixRe, '').trim()
}

function matchesNumericValue(candidate: string, target: string): boolean {
  if (!STRICT_NUMERIC_RE.test(candidate) || !STRICT_NUMERIC_RE.test(target)) {
    return false
  }
  return Number(candidate) === Number(target)
}

export function isValidCategory(category: string): category is SizeCategory {
  return SIZE_CATEGORIES.includes(category as SizeCategory)
}

export function isValidRegion(region: string): region is SizeRegion {
  return SIZE_REGIONS.includes(region as SizeRegion)
}

export function getSizeChart(category: SizeCategory): SizeCategorySpec {
  return SIZE_CHART_SPECS[category]
}

export function getRegionOptions(category: SizeCategory, region: SizeRegion): string[] {
  return SIZE_CHART_SPECS[category].rows.map(row => row.sizes[region])
}

export function convertByFootLength(
  category: SizeCategory,
  footLengthInput: string | number,
): SizeConversionResult {
  if (!isValidCategory(category)) {
    return { ok: false, error: 'invalid_category' }
  }
  const spec = SIZE_CHART_SPECS[category]
  if (!spec.isShoes || spec.minFootCm === undefined || spec.maxFootCm === undefined) {
    return {
      ok: false,
      error: 'foot_length_not_supported',
      category,
      lookupMode: 'FOOT_CM',
    }
  }

  const raw = typeof footLengthInput === 'number' ? String(footLengthInput) : footLengthInput
  const trimmed = raw.trim()
  if (!trimmed) {
    return {
      ok: false,
      error: 'empty_input',
      category,
      lookupMode: 'FOOT_CM',
      minFootCm: spec.minFootCm,
      maxFootCm: spec.maxFootCm,
    }
  }

  const withoutUnit = trimmed.replace(/\s*cm$/i, '').trim()
  if (!STRICT_NUMERIC_RE.test(withoutUnit)) {
    return {
      ok: false,
      error: 'invalid_foot_length',
      category,
      lookupMode: 'FOOT_CM',
      minFootCm: spec.minFootCm,
      maxFootCm: spec.maxFootCm,
    }
  }

  const footCm = Number(withoutUnit)
  if (!Number.isFinite(footCm) || footCm <= 0) {
    return {
      ok: false,
      error: 'invalid_foot_length',
      category,
      lookupMode: 'FOOT_CM',
      minFootCm: spec.minFootCm,
      maxFootCm: spec.maxFootCm,
    }
  }

  if (footCm < spec.minFootCm || footCm > spec.maxFootCm) {
    return {
      ok: false,
      error: 'foot_length_out_of_range',
      category,
      lookupMode: 'FOOT_CM',
      minFootCm: spec.minFootCm,
      maxFootCm: spec.maxFootCm,
    }
  }

  const exactRow = spec.rows.find(row => row.measurements.footCm === footCm)
  if (exactRow) {
    return {
      ok: true,
      category,
      lookupMode: 'FOOT_CM',
      input: trimmed,
      matchedRow: exactRow,
      exactMatch: true,
      footCmInput: footCm,
    }
  }

  // Round up to the smallest size >= footCm so shoes do not fit too tightly.
  const recommendedRow =
    spec.rows.find(row => (row.measurements.footCm ?? Infinity) >= footCm) ??
    spec.rows[spec.rows.length - 1]

  return {
    ok: true,
    category,
    lookupMode: 'FOOT_CM',
    input: trimmed,
    matchedRow: recommendedRow,
    exactMatch: false,
    footCmInput: footCm,
  }
}

export function convertSize(
  category: SizeCategory,
  lookupMode: SizeLookupMode,
  input: string,
): SizeConversionResult {
  if (!isValidCategory(category)) {
    return { ok: false, error: 'invalid_category' }
  }

  if (lookupMode === 'FOOT_CM') {
    return convertByFootLength(category, input)
  }

  if (!isValidRegion(lookupMode)) {
    return { ok: false, error: 'invalid_region', category }
  }

  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, error: 'empty_input', category, lookupMode }
  }

  const spec = SIZE_CHART_SPECS[category]
  const normalized = stripRegionPrefix(normalizeToken(trimmed), lookupMode)
  if (!normalized) {
    return { ok: false, error: 'empty_input', category, lookupMode }
  }

  // 1. Exact canonical value match (or numeric equivalence, e.g. "24" === "24.0")
  const exactRow = spec.rows.find(row => {
    const target = normalizeToken(row.sizes[lookupMode])
    return target === normalized || matchesNumericValue(normalized, target)
  })
  if (exactRow) {
    return {
      ok: true,
      category,
      lookupMode,
      input: trimmed,
      matchedRow: exactRow,
      exactMatch: true,
    }
  }

  // 2. Alias match (e.g. "M" -> "165/88A" in CN women's clothing, or "245" -> "24.5" in JP shoes)
  const aliasRow = spec.rows.find(row => {
    const aliases = row.aliases?.[lookupMode] ?? []
    return aliases.some(alias => {
      const normAlias = normalizeToken(alias)
      return normAlias === normalized || matchesNumericValue(normalized, normAlias)
    })
  })
  if (aliasRow) {
    return {
      ok: true,
      category,
      lookupMode,
      input: trimmed,
      matchedRow: aliasRow,
      exactMatch: true,
    }
  }

  return {
    ok: false,
    error: 'size_not_found',
    category,
    lookupMode,
  }
}
