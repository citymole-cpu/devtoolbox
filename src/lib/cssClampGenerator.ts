export type ClampScenario = 'typography' | 'spacing'
export type ClampUnit = 'rem' | 'px'

export type ClampErrorCode =
  | 'INVALID_NUMBER'
  | 'INVALID_ROOT_FONT_SIZE'
  | 'INVALID_VIEWPORT'
  | 'VIEWPORT_ORDER'
  | 'NEGATIVE_SIZE'
  | 'SIZE_ORDER'

export interface ClampInput {
  minViewport: number
  maxViewport: number
  minSize: number
  maxSize: number
  rootFontSize?: number
  decimals?: number
}

export interface ClampError {
  code: ClampErrorCode
  field?: 'minViewport' | 'maxViewport' | 'minSize' | 'maxSize' | 'rootFontSize'
}

export interface ClampBreakpointRow {
  key: 'min' | 'mid' | 'max'
  viewportPx: number
  rawPx: number
  clampedPx: number
  clampedRem: number
}

export interface ClampCalculation {
  minViewport: number
  maxViewport: number
  minSizePx: number
  maxSizePx: number
  minSizeRem: number
  maxSizeRem: number
  rootFontSize: number
  decimals: number
  /** Linear slope in px per 1px of viewport width */
  slopePerPx: number
  /** Slope in vw units (slopePerPx * 100) */
  slopeVw: number
  /** Y-intercept in px */
  interceptPx: number
  /** Y-intercept in rem */
  interceptRem: number
  /** Preferred expression in rem + vw */
  preferredRem: string
  /** Preferred expression in px + vw */
  preferredPx: string
  /** Full clamp() expression using rem */
  clampRem: string
  /** Full clamp() expression using px */
  clampPx: string
  /** Reference table at min, mid, and max viewport widths */
  breakpoints: ClampBreakpointRow[]
}

export type ClampResult =
  | { ok: true; data: ClampCalculation }
  | { ok: false; error: ClampError }

export interface ClampPreset {
  id: string
  scenario: ClampScenario
  cssProperty: string
  minViewport: number
  maxViewport: number
  minSize: number
  maxSize: number
  rootFontSize: number
}

export const DEFAULT_ROOT_FONT_SIZE = 16
export const DEFAULT_DECIMALS = 4

export const DEFAULT_CLAMP_INPUT: Required<Omit<ClampInput, 'decimals'>> = {
  minViewport: 375,
  maxViewport: 1280,
  minSize: 24,
  maxSize: 48,
  rootFontSize: DEFAULT_ROOT_FONT_SIZE,
}

export const CLAMP_PRESETS: ClampPreset[] = [
  {
    id: 'h1-hero',
    scenario: 'typography',
    cssProperty: 'font-size',
    minViewport: 320,
    maxViewport: 1280,
    minSize: 28,
    maxSize: 56,
    rootFontSize: 16,
  },
  {
    id: 'h2-section',
    scenario: 'typography',
    cssProperty: 'font-size',
    minViewport: 375,
    maxViewport: 1440,
    minSize: 22,
    maxSize: 36,
    rootFontSize: 16,
  },
  {
    id: 'body-fluid',
    scenario: 'typography',
    cssProperty: 'font-size',
    minViewport: 375,
    maxViewport: 1280,
    minSize: 15,
    maxSize: 18,
    rootFontSize: 16,
  },
  {
    id: 'display-title',
    scenario: 'typography',
    cssProperty: 'font-size',
    minViewport: 400,
    maxViewport: 1440,
    minSize: 36,
    maxSize: 72,
    rootFontSize: 16,
  },
  {
    id: 'section-padding',
    scenario: 'spacing',
    cssProperty: 'padding-block',
    minViewport: 375,
    maxViewport: 1440,
    minSize: 32,
    maxSize: 96,
    rootFontSize: 16,
  },
  {
    id: 'container-gap',
    scenario: 'spacing',
    cssProperty: 'gap',
    minViewport: 320,
    maxViewport: 1280,
    minSize: 12,
    maxSize: 32,
    rootFontSize: 16,
  },
  {
    id: 'card-padding',
    scenario: 'spacing',
    cssProperty: 'padding',
    minViewport: 375,
    maxViewport: 1200,
    minSize: 16,
    maxSize: 40,
    rootFontSize: 16,
  },
  {
    id: 'element-margin',
    scenario: 'spacing',
    cssProperty: 'margin-bottom',
    minViewport: 320,
    maxViewport: 1280,
    minSize: 8,
    maxSize: 24,
    rootFontSize: 16,
  },
]

/**
 * Round a floating-point number to at most `decimals` places and normalize -0 to 0.
 */
export function roundTo(value: number, decimals = DEFAULT_DECIMALS): number {
  const safeDecimals = Math.max(0, Math.min(6, Math.trunc(decimals)))
  const factor = 10 ** safeDecimals
  const absRounded = Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor
  const rounded = value < 0 ? -absRounded : absRounded
  return Object.is(rounded, -0) ? 0 : rounded
}

/**
 * Format a numeric value with up to `decimals` decimal places, stripping trailing zeros.
 */
export function formatClampNumber(value: number, decimals = DEFAULT_DECIMALS): string {
  const rounded = roundTo(value, decimals)
  const safeDecimals = Math.max(0, Math.min(6, Math.trunc(decimals)))
  if (Number.isInteger(rounded)) return String(rounded)
  return rounded.toFixed(safeDecimals).replace(/\.?0+$/, '')
}

export function pxToRem(px: number, rootFontSize = DEFAULT_ROOT_FONT_SIZE): number {
  return px / rootFontSize
}

export function remToPx(rem: number, rootFontSize = DEFAULT_ROOT_FONT_SIZE): number {
  return rem * rootFontSize
}

/**
 * Build the middle preferred term `intercept + slopeVw` cleanly.
 * Examples:
 *  - intercept = 1rem, slope = 2.5vw  => "1rem + 2.5vw"
 *  - intercept = -0.5rem, slope = 6vw => "-0.5rem + 6vw"
 *  - intercept = 0rem, slope = 5vw    => "5vw"
 *  - intercept = 1rem, slope = 0vw    => "1rem"
 */
function buildPreferredExpression(
  interceptValue: number,
  interceptUnit: ClampUnit,
  slopeVw: number,
  decimals: number,
): string {
  const roundedIntercept = roundTo(interceptValue, decimals)
  const roundedSlope = roundTo(slopeVw, decimals)

  if (roundedSlope === 0) {
    return `${formatClampNumber(roundedIntercept, decimals)}${interceptUnit}`
  }
  if (roundedIntercept === 0) {
    return `${formatClampNumber(roundedSlope, decimals)}vw`
  }
  const sign = roundedSlope >= 0 ? '+' : '-'
  const absSlope = Math.abs(roundedSlope)
  return `${formatClampNumber(roundedIntercept, decimals)}${interceptUnit} ${sign} ${formatClampNumber(absSlope, decimals)}vw`
}

/**
 * Evaluate the actual clamped size (in px) at any given viewport width (in px).
 */
export function evaluateClampAtViewport(
  calc: Pick<ClampCalculation, 'minSizePx' | 'maxSizePx' | 'slopePerPx' | 'interceptPx'>,
  viewportPx: number,
): { rawPx: number; clampedPx: number; state: 'min' | 'fluid' | 'max' } {
  const rawPx = calc.interceptPx + calc.slopePerPx * viewportPx
  if (rawPx <= calc.minSizePx) {
    return { rawPx, clampedPx: calc.minSizePx, state: 'min' }
  }
  if (rawPx >= calc.maxSizePx) {
    return { rawPx, clampedPx: calc.maxSizePx, state: 'max' }
  }
  return { rawPx, clampedPx: rawPx, state: 'fluid' }
}

/**
 * Validate inputs and compute CSS clamp() fluid sizing expression & breakdown.
 */
export function calculateClamp(input: ClampInput): ClampResult {
  const rootFontSize = input.rootFontSize ?? DEFAULT_ROOT_FONT_SIZE
  const decimals = input.decimals ?? DEFAULT_DECIMALS

  const numericFields: Array<[ClampError['field'], number]> = [
    ['minViewport', input.minViewport],
    ['maxViewport', input.maxViewport],
    ['minSize', input.minSize],
    ['maxSize', input.maxSize],
    ['rootFontSize', rootFontSize],
  ]

  for (const [field, val] of numericFields) {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return { ok: false, error: { code: 'INVALID_NUMBER', field } }
    }
  }

  if (rootFontSize <= 0) {
    return { ok: false, error: { code: 'INVALID_ROOT_FONT_SIZE', field: 'rootFontSize' } }
  }

  if (input.minViewport <= 0) {
    return { ok: false, error: { code: 'INVALID_VIEWPORT', field: 'minViewport' } }
  }

  if (input.maxViewport <= 0) {
    return { ok: false, error: { code: 'INVALID_VIEWPORT', field: 'maxViewport' } }
  }

  if (input.minViewport >= input.maxViewport) {
    return { ok: false, error: { code: 'VIEWPORT_ORDER', field: 'maxViewport' } }
  }

  if (input.minSize < 0) {
    return { ok: false, error: { code: 'NEGATIVE_SIZE', field: 'minSize' } }
  }

  if (input.maxSize < 0) {
    return { ok: false, error: { code: 'NEGATIVE_SIZE', field: 'maxSize' } }
  }

  if (input.minSize > input.maxSize) {
    return { ok: false, error: { code: 'SIZE_ORDER', field: 'maxSize' } }
  }

  const viewportSpan = input.maxViewport - input.minViewport
  const sizeSpan = input.maxSize - input.minSize

  const slopePerPx = sizeSpan / viewportSpan
  const slopeVw = slopePerPx * 100
  const interceptPx = input.minSize - slopePerPx * input.minViewport
  const interceptRem = pxToRem(interceptPx, rootFontSize)

  const minSizeRem = pxToRem(input.minSize, rootFontSize)
  const maxSizeRem = pxToRem(input.maxSize, rootFontSize)

  const preferredRem = buildPreferredExpression(interceptRem, 'rem', slopeVw, decimals)
  const preferredPx = buildPreferredExpression(interceptPx, 'px', slopeVw, decimals)

  const clampRem = `clamp(${formatClampNumber(minSizeRem, decimals)}rem, ${preferredRem}, ${formatClampNumber(maxSizeRem, decimals)}rem)`
  const clampPx = `clamp(${formatClampNumber(input.minSize, decimals)}px, ${preferredPx}, ${formatClampNumber(input.maxSize, decimals)}px)`

  const midViewport = (input.minViewport + input.maxViewport) / 2
  const sampleViewports: Array<{ key: 'min' | 'mid' | 'max'; viewportPx: number }> = [
    { key: 'min', viewportPx: input.minViewport },
    { key: 'mid', viewportPx: midViewport },
    { key: 'max', viewportPx: input.maxViewport },
  ]

  const breakpoints: ClampBreakpointRow[] = sampleViewports.map(({ key, viewportPx }) => {
    const rawPx = interceptPx + slopePerPx * viewportPx
    const clampedPx = Math.min(input.maxSize, Math.max(input.minSize, rawPx))
    return {
      key,
      viewportPx: roundTo(viewportPx, 2),
      rawPx: roundTo(rawPx, 2),
      clampedPx: roundTo(clampedPx, 2),
      clampedRem: roundTo(pxToRem(clampedPx, rootFontSize), decimals),
    }
  })

  return {
    ok: true,
    data: {
      minViewport: input.minViewport,
      maxViewport: input.maxViewport,
      minSizePx: input.minSize,
      maxSizePx: input.maxSize,
      minSizeRem: roundTo(minSizeRem, decimals),
      maxSizeRem: roundTo(maxSizeRem, decimals),
      rootFontSize,
      decimals,
      slopePerPx: roundTo(slopePerPx, 6),
      slopeVw: roundTo(slopeVw, decimals),
      interceptPx: roundTo(interceptPx, decimals),
      interceptRem: roundTo(interceptRem, decimals),
      preferredRem,
      preferredPx,
      clampRem,
      clampPx,
      breakpoints,
    },
  }
}

/**
 * Format CSS declaration snippet for a given property name.
 */
export function buildCssSnippet(cssProperty: string, clampExpression: string): string {
  const prop = cssProperty.trim() || 'font-size'
  return `${prop}: ${clampExpression};`
}
