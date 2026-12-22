export type BorderRadiusUnit = 'px' | '%'

export type CornerKey = 'topLeft' | 'topRight' | 'bottomRight' | 'bottomLeft'

export interface CornerValues {
  topLeft: number
  topRight: number
  bottomRight: number
  bottomLeft: number
}

export interface BorderRadiusInput {
  unit: BorderRadiusUnit
  elliptical: boolean
  horizontal: CornerValues
  vertical?: CornerValues
}

export type BorderRadiusErrorCode =
  | 'INVALID_UNIT'
  | 'INVALID_NUMBER'
  | 'NEGATIVE_VALUE'
  | 'EXCEEDS_MAX'

export interface BorderRadiusError {
  code: BorderRadiusErrorCode
  axis?: 'horizontal' | 'vertical'
  corner?: CornerKey
  max?: number
  unit?: BorderRadiusUnit
}

export interface BorderRadiusOutput {
  /** Compact CSS value (with shorthand reduction, e.g. "16px" or "10px 20px / 30px 40px") */
  value: string
  /** Standard CSS declaration, e.g. "border-radius: 16px;" */
  cssDeclaration: string
  /** CSS rule block snippet */
  cssSnippet: string
  /** Individual corner CSS declarations */
  expandedDeclarations: string
  /** Tailwind CSS arbitrary value utility class, e.g. "rounded-[10px_20px]" */
  tailwindClass: string
  /** Whether the output actually uses elliptical "h / v" syntax */
  isEllipticalOutput: boolean
  /** Normalized horizontal values */
  horizontal: CornerValues
  /** Normalized vertical values (equals horizontal when non-elliptical) */
  vertical: CornerValues
  unit: BorderRadiusUnit
}

export type BorderRadiusResult =
  | { ok: true; data: BorderRadiusOutput }
  | { ok: false; error: BorderRadiusError }

export interface BorderRadiusPreset {
  id: string
  unit: BorderRadiusUnit
  elliptical: boolean
  horizontal: CornerValues
  vertical: CornerValues
  previewWidth: number
  previewHeight: number
}

export const CORNER_KEYS: readonly CornerKey[] = [
  'topLeft',
  'topRight',
  'bottomRight',
  'bottomLeft',
] as const

export const MAX_RADIUS_BY_UNIT: Record<BorderRadiusUnit, number> = {
  px: 1000,
  '%': 100,
}

export const SLIDER_MAX_BY_UNIT: Record<BorderRadiusUnit, number> = {
  px: 200,
  '%': 100,
}

export const DEFAULT_BORDER_RADIUS_INPUT: Required<BorderRadiusInput> = {
  unit: 'px',
  elliptical: false,
  horizontal: {
    topLeft: 16,
    topRight: 16,
    bottomRight: 16,
    bottomLeft: 16,
  },
  vertical: {
    topLeft: 16,
    topRight: 16,
    bottomRight: 16,
    bottomLeft: 16,
  },
}

export const BORDER_RADIUS_PRESETS: readonly BorderRadiusPreset[] = [
  {
    id: 'soft-card',
    unit: 'px',
    elliptical: false,
    horizontal: { topLeft: 16, topRight: 16, bottomRight: 16, bottomLeft: 16 },
    vertical: { topLeft: 16, topRight: 16, bottomRight: 16, bottomLeft: 16 },
    previewWidth: 240,
    previewHeight: 160,
  },
  {
    id: 'pill',
    unit: 'px',
    elliptical: false,
    horizontal: { topLeft: 999, topRight: 999, bottomRight: 999, bottomLeft: 999 },
    vertical: { topLeft: 999, topRight: 999, bottomRight: 999, bottomLeft: 999 },
    previewWidth: 240,
    previewHeight: 84,
  },
  {
    id: 'circle',
    unit: '%',
    elliptical: false,
    horizontal: { topLeft: 50, topRight: 50, bottomRight: 50, bottomLeft: 50 },
    vertical: { topLeft: 50, topRight: 50, bottomRight: 50, bottomLeft: 50 },
    previewWidth: 180,
    previewHeight: 180,
  },
  {
    id: 'leaf',
    unit: 'px',
    elliptical: false,
    horizontal: { topLeft: 64, topRight: 0, bottomRight: 64, bottomLeft: 0 },
    vertical: { topLeft: 64, topRight: 0, bottomRight: 64, bottomLeft: 0 },
    previewWidth: 200,
    previewHeight: 200,
  },
  {
    id: 'speech-bubble',
    unit: 'px',
    elliptical: false,
    horizontal: { topLeft: 24, topRight: 24, bottomRight: 24, bottomLeft: 4 },
    vertical: { topLeft: 24, topRight: 24, bottomRight: 24, bottomLeft: 4 },
    previewWidth: 240,
    previewHeight: 140,
  },
  {
    id: 'arch',
    unit: '%',
    elliptical: false,
    horizontal: { topLeft: 50, topRight: 50, bottomRight: 0, bottomLeft: 0 },
    vertical: { topLeft: 50, topRight: 50, bottomRight: 0, bottomLeft: 0 },
    previewWidth: 180,
    previewHeight: 220,
  },
  {
    id: 'organic-blob',
    unit: '%',
    elliptical: true,
    horizontal: { topLeft: 30, topRight: 70, bottomRight: 70, bottomLeft: 30 },
    vertical: { topLeft: 30, topRight: 30, bottomRight: 70, bottomLeft: 70 },
    previewWidth: 200,
    previewHeight: 200,
  },
  {
    id: 'pebble',
    unit: '%',
    elliptical: true,
    horizontal: { topLeft: 62, topRight: 38, bottomRight: 46, bottomLeft: 54 },
    vertical: { topLeft: 44, topRight: 58, bottomRight: 42, bottomLeft: 56 },
    previewWidth: 220,
    previewHeight: 180,
  },
] as const

/**
 * Round to at most 2 decimals and normalize -0 to 0.
 */
export function normalizeRadiusNumber(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

/**
 * Format a single corner value with its CSS unit.
 * Uses unitless `0` for zero values per standard CSS best practice.
 */
export function formatRadiusToken(value: number, unit: BorderRadiusUnit): string {
  const normalized = normalizeRadiusNumber(value)
  if (normalized === 0) return '0'
  const text = Number.isInteger(normalized)
    ? String(normalized)
    : normalized.toFixed(2).replace(/\.?0+$/, '')
  return `${text}${unit}`
}

/**
 * Apply standard CSS 1 / 2 / 3 / 4-value shorthand reduction for a 4-corner tuple.
 */
export function formatCornerShorthand(corners: CornerValues, unit: BorderRadiusUnit): string {
  const tl = formatRadiusToken(corners.topLeft, unit)
  const tr = formatRadiusToken(corners.topRight, unit)
  const br = formatRadiusToken(corners.bottomRight, unit)
  const bl = formatRadiusToken(corners.bottomLeft, unit)

  if (tl === tr && tr === br && br === bl) {
    return tl
  }
  if (tl === br && tr === bl) {
    return `${tl} ${tr}`
  }
  if (tr === bl) {
    return `${tl} ${tr} ${br}`
  }
  return `${tl} ${tr} ${br} ${bl}`
}

/**
 * Create a uniform CornerValues object where all four corners share one value.
 */
export function createUniformCorners(value: number): CornerValues {
  return {
    topLeft: value,
    topRight: value,
    bottomRight: value,
    bottomLeft: value,
  }
}

/**
 * Check whether all four corners have the exact same numeric value.
 */
export function areCornersUniform(corners: CornerValues): boolean {
  return (
    corners.topLeft === corners.topRight &&
    corners.topRight === corners.bottomRight &&
    corners.bottomRight === corners.bottomLeft
  )
}

function validateCorners(
  corners: CornerValues | undefined,
  axis: 'horizontal' | 'vertical',
  unit: BorderRadiusUnit,
): BorderRadiusError | null {
  if (!corners || typeof corners !== 'object') {
    return { code: 'INVALID_NUMBER', axis, corner: 'topLeft', unit }
  }
  const max = MAX_RADIUS_BY_UNIT[unit]
  for (const corner of CORNER_KEYS) {
    const val = corners[corner]
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return { code: 'INVALID_NUMBER', axis, corner, unit }
    }
    if (val < 0) {
      return { code: 'NEGATIVE_VALUE', axis, corner, unit }
    }
    if (val > max) {
      return { code: 'EXCEEDS_MAX', axis, corner, max, unit }
    }
  }
  return null
}

function buildExpandedDeclarations(
  horizontal: CornerValues,
  vertical: CornerValues,
  unit: BorderRadiusUnit,
  isEllipticalOutput: boolean,
): string {
  const props: Array<[string, CornerKey]> = [
    ['border-top-left-radius', 'topLeft'],
    ['border-top-right-radius', 'topRight'],
    ['border-bottom-right-radius', 'bottomRight'],
    ['border-bottom-left-radius', 'bottomLeft'],
  ]

  return props
    .map(([prop, key]) => {
      const h = formatRadiusToken(horizontal[key], unit)
      const v = formatRadiusToken(vertical[key], unit)
      if (!isEllipticalOutput || h === v) {
        return `${prop}: ${h};`
      }
      return `${prop}: ${h} ${v};`
    })
    .join('\n')
}

/**
 * Build Tailwind CSS arbitrary value utility class from a CSS border-radius value.
 * Examples:
 *  - "16px" => "rounded-[16px]"
 *  - "10px 20px" => "rounded-[10px_20px]"
 *  - "30% 70% 70% 30% / 30% 30% 70% 70%" => "rounded-[30%_70%_70%_30%/30%_30%_70%_70%]"
 */
export function buildTailwindBorderRadiusClass(cssValue: string): string {
  const compact = cssValue.trim().replace(/\s*\/\s*/g, '/').replace(/\s+/g, '_')
  return `rounded-[${compact}]`
}

/**
 * Validate inputs and generate CSS border-radius declarations & Tailwind class.
 */
export function generateBorderRadius(input: BorderRadiusInput): BorderRadiusResult {
  if (input.unit !== 'px' && input.unit !== '%') {
    return { ok: false, error: { code: 'INVALID_UNIT' } }
  }

  const hErr = validateCorners(input.horizontal, 'horizontal', input.unit)
  if (hErr) return { ok: false, error: hErr }

  const verticalInput = input.elliptical ? input.vertical : input.horizontal
  const vErr = validateCorners(verticalInput, 'vertical', input.unit)
  if (vErr) return { ok: false, error: vErr }

  const horizontal: CornerValues = {
    topLeft: normalizeRadiusNumber(input.horizontal.topLeft),
    topRight: normalizeRadiusNumber(input.horizontal.topRight),
    bottomRight: normalizeRadiusNumber(input.horizontal.bottomRight),
    bottomLeft: normalizeRadiusNumber(input.horizontal.bottomLeft),
  }

  const rawVertical = verticalInput!
  const vertical: CornerValues = input.elliptical
    ? {
        topLeft: normalizeRadiusNumber(rawVertical.topLeft),
        topRight: normalizeRadiusNumber(rawVertical.topRight),
        bottomRight: normalizeRadiusNumber(rawVertical.bottomRight),
        bottomLeft: normalizeRadiusNumber(rawVertical.bottomLeft),
      }
    : { ...horizontal }

  const hShorthand = formatCornerShorthand(horizontal, input.unit)
  const vShorthand = formatCornerShorthand(vertical, input.unit)

  const isEllipticalOutput = input.elliptical && hShorthand !== vShorthand
  const value = isEllipticalOutput ? `${hShorthand} / ${vShorthand}` : hShorthand
  const cssDeclaration = `border-radius: ${value};`
  const cssSnippet = `.rounded-box {\n  border-radius: ${value};\n}`
  const expandedDeclarations = buildExpandedDeclarations(
    horizontal,
    vertical,
    input.unit,
    isEllipticalOutput,
  )
  const tailwindClass = buildTailwindBorderRadiusClass(value)

  return {
    ok: true,
    data: {
      value,
      cssDeclaration,
      cssSnippet,
      expandedDeclarations,
      tailwindClass,
      isEllipticalOutput,
      horizontal,
      vertical,
      unit: input.unit,
    },
  }
}
