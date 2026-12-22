export type ScreenReportLang = 'zh-CN' | 'en-US' | 'ja-JP'

export type OrientationKind = 'landscape' | 'portrait' | 'square'

export type DeviceCategory = 'mobile' | 'tablet' | 'laptop' | 'desktop' | 'ultrawide'

export type TailwindBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export interface ScreenEnvironmentLike {
  screen?: {
    width?: number
    height?: number
    availWidth?: number
    availHeight?: number
    colorDepth?: number
    pixelDepth?: number
    orientation?: {
      type?: string
      angle?: number
    } | null
  } | null
  innerWidth?: number
  innerHeight?: number
  outerWidth?: number
  outerHeight?: number
  devicePixelRatio?: number
}

export interface ScreenMetricsInput {
  screenWidth: number
  screenHeight: number
  availWidth: number
  availHeight: number
  viewportWidth: number
  viewportHeight: number
  outerWidth?: number
  outerHeight?: number
  devicePixelRatio: number
  colorDepth: number
  pixelDepth?: number
  orientationType?: string
  orientationAngle?: number
}

export interface ScreenValidationError {
  code:
    | 'INVALID_SCREEN_SIZE'
    | 'INVALID_AVAIL_SIZE'
    | 'INVALID_VIEWPORT_SIZE'
    | 'INVALID_DPR'
    | 'INVALID_COLOR_DEPTH'
  message: string
}

export interface CommonResolutionEntry {
  id: string
  name: string
  shortLabel: string
  width: number
  height: number
  aspectLabel: string
  category: DeviceCategory
  typicalDpr?: number
}

export interface ClosestResolutionMatch {
  entry: CommonResolutionEntry
  exact: boolean
  rotated: boolean
  deltaWidth: number
  deltaHeight: number
  relativeDistance: number
}

export interface ScreenPreset {
  id: string
  label: Record<ScreenReportLang, string>
  input: ScreenMetricsInput
}

export interface ScreenMetrics {
  screenWidth: number
  screenHeight: number
  availWidth: number
  availHeight: number
  viewportWidth: number
  viewportHeight: number
  outerWidth: number
  outerHeight: number
  devicePixelRatio: number
  colorDepth: number
  pixelDepth: number
  orientationType: string
  orientationAngle: number
  orientationKind: OrientationKind
  estimatedPhysicalWidth: number
  estimatedPhysicalHeight: number
  estimatedViewportPhysicalWidth: number
  estimatedViewportPhysicalHeight: number
  screenAspectRatio: string
  screenAspectDecimal: number
  viewportAspectRatio: string
  viewportAspectDecimal: number
  totalLogicalPixels: number
  estimatedTotalPhysicalPixels: number
  viewportBreakpoint: TailwindBreakpoint
  closestResolution: ClosestResolutionMatch | null
}

export type ScreenMetricsResult =
  | { ok: true; data: ScreenMetrics }
  | { ok: false; error: ScreenValidationError }

export const SCREEN_LIMITS = {
  MIN_DIMENSION: 1,
  MAX_DIMENSION: 65536,
  MIN_DPR: 0.1,
  MAX_DPR: 16,
  MIN_COLOR_DEPTH: 1,
  MAX_COLOR_DEPTH: 64,
} as const

export const COMMON_RESOLUTIONS: readonly CommonResolutionEntry[] = [
  {
    id: 'mobile-se',
    name: 'iPhone SE / Compact Mobile',
    shortLabel: 'Mobile S',
    width: 375,
    height: 667,
    aspectLabel: '9:16',
    category: 'mobile',
    typicalDpr: 2,
  },
  {
    id: 'mobile-standard',
    name: 'iPhone 14 / 15 / 16',
    shortLabel: 'Mobile M',
    width: 390,
    height: 844,
    aspectLabel: '19.5:9',
    category: 'mobile',
    typicalDpr: 3,
  },
  {
    id: 'mobile-android',
    name: 'Android Standard',
    shortLabel: 'Android',
    width: 412,
    height: 915,
    aspectLabel: '20:9',
    category: 'mobile',
    typicalDpr: 2.625,
  },
  {
    id: 'tablet-ipad',
    name: 'iPad (Portrait)',
    shortLabel: 'iPad',
    width: 768,
    height: 1024,
    aspectLabel: '3:4',
    category: 'tablet',
    typicalDpr: 2,
  },
  {
    id: 'tablet-ipad-air',
    name: 'iPad Air / 11" (Landscape)',
    shortLabel: 'Tablet L',
    width: 1180,
    height: 820,
    aspectLabel: '10:7',
    category: 'tablet',
    typicalDpr: 2,
  },
  {
    id: 'hd-720p',
    name: 'HD (720p)',
    shortLabel: 'HD',
    width: 1280,
    height: 720,
    aspectLabel: '16:9',
    category: 'laptop',
    typicalDpr: 1,
  },
  {
    id: 'wxga-1366',
    name: 'WXGA (Laptop)',
    shortLabel: 'WXGA',
    width: 1366,
    height: 768,
    aspectLabel: '16:9',
    category: 'laptop',
    typicalDpr: 1,
  },
  {
    id: 'wxga-plus-1440',
    name: 'WXGA+ (MacBook Air 13")',
    shortLabel: '1440×900',
    width: 1440,
    height: 900,
    aspectLabel: '16:10',
    category: 'laptop',
    typicalDpr: 2,
  },
  {
    id: 'macbook-14',
    name: 'MacBook Pro 14" (Logical)',
    shortLabel: 'MBP 14"',
    width: 1512,
    height: 982,
    aspectLabel: '16:10',
    category: 'laptop',
    typicalDpr: 2,
  },
  {
    id: 'hd-plus-1600',
    name: 'HD+ (900p)',
    shortLabel: 'HD+',
    width: 1600,
    height: 900,
    aspectLabel: '16:9',
    category: 'desktop',
    typicalDpr: 1,
  },
  {
    id: 'fhd-1080p',
    name: 'Full HD (1080p)',
    shortLabel: 'FHD',
    width: 1920,
    height: 1080,
    aspectLabel: '16:9',
    category: 'desktop',
    typicalDpr: 1,
  },
  {
    id: 'wuxga-1200p',
    name: 'WUXGA (1200p)',
    shortLabel: 'WUXGA',
    width: 1920,
    height: 1200,
    aspectLabel: '16:10',
    category: 'desktop',
    typicalDpr: 1,
  },
  {
    id: 'qhd-1440p',
    name: 'QHD / 2K (1440p)',
    shortLabel: 'QHD 2K',
    width: 2560,
    height: 1440,
    aspectLabel: '16:9',
    category: 'desktop',
    typicalDpr: 1,
  },
  {
    id: 'uwqhd-3440',
    name: 'UWQHD Ultrawide',
    shortLabel: 'UWQHD',
    width: 3440,
    height: 1440,
    aspectLabel: '21:9',
    category: 'ultrawide',
    typicalDpr: 1,
  },
  {
    id: 'uhd-4k',
    name: '4K UHD (2160p)',
    shortLabel: '4K UHD',
    width: 3840,
    height: 2160,
    aspectLabel: '16:9',
    category: 'desktop',
    typicalDpr: 1,
  },
  {
    id: 'uhd-5k',
    name: '5K Retina (iMac / Studio Display)',
    shortLabel: '5K',
    width: 5120,
    height: 2880,
    aspectLabel: '16:9',
    category: 'desktop',
    typicalDpr: 2,
  },
  {
    id: 'uhd-8k',
    name: '8K UHD (4320p)',
    shortLabel: '8K UHD',
    width: 7680,
    height: 4320,
    aspectLabel: '16:9',
    category: 'desktop',
    typicalDpr: 2,
  },
] as const

export const SCREEN_PRESETS: readonly ScreenPreset[] = [
  {
    id: 'desktop-1080p',
    label: {
      'zh-CN': '桌面 1080p (1x)',
      'en-US': 'Desktop 1080p (1x)',
      'ja-JP': 'デスクトップ 1080p (1x)',
    },
    input: {
      screenWidth: 1920,
      screenHeight: 1080,
      availWidth: 1920,
      availHeight: 1040,
      viewportWidth: 1440,
      viewportHeight: 900,
      outerWidth: 1456,
      outerHeight: 980,
      devicePixelRatio: 1,
      colorDepth: 24,
      pixelDepth: 24,
      orientationType: 'landscape-primary',
      orientationAngle: 0,
    },
  },
  {
    id: 'macbook-retina',
    label: {
      'zh-CN': 'MacBook 14" Retina (2x)',
      'en-US': 'MacBook 14" Retina (2x)',
      'ja-JP': 'MacBook 14" Retina (2x)',
    },
    input: {
      screenWidth: 1512,
      screenHeight: 982,
      availWidth: 1512,
      availHeight: 944,
      viewportWidth: 1280,
      viewportHeight: 820,
      outerWidth: 1280,
      outerHeight: 900,
      devicePixelRatio: 2,
      colorDepth: 30,
      pixelDepth: 30,
      orientationType: 'landscape-primary',
      orientationAngle: 0,
    },
  },
  {
    id: 'qhd-1440p',
    label: {
      'zh-CN': '2K QHD 显示器 (1.25x)',
      'en-US': '2K QHD Monitor (1.25x)',
      'ja-JP': '2K QHD モニター (1.25x)',
    },
    input: {
      screenWidth: 2560,
      screenHeight: 1440,
      availWidth: 2560,
      availHeight: 1400,
      viewportWidth: 1920,
      viewportHeight: 1080,
      outerWidth: 1936,
      outerHeight: 1160,
      devicePixelRatio: 1.25,
      colorDepth: 24,
      pixelDepth: 24,
      orientationType: 'landscape-primary',
      orientationAngle: 0,
    },
  },
  {
    id: '4k-uhd',
    label: {
      'zh-CN': '4K UHD 桌面 (1.5x)',
      'en-US': '4K UHD Desktop (1.5x)',
      'ja-JP': '4K UHD デスクトップ (1.5x)',
    },
    input: {
      screenWidth: 3840,
      screenHeight: 2160,
      availWidth: 3840,
      availHeight: 2112,
      viewportWidth: 2560,
      viewportHeight: 1320,
      outerWidth: 2576,
      outerHeight: 1400,
      devicePixelRatio: 1.5,
      colorDepth: 24,
      pixelDepth: 24,
      orientationType: 'landscape-primary',
      orientationAngle: 0,
    },
  },
  {
    id: 'iphone-15',
    label: {
      'zh-CN': 'iPhone 15 (3x 竖屏)',
      'en-US': 'iPhone 15 (3x Portrait)',
      'ja-JP': 'iPhone 15 (3x 縦向き)',
    },
    input: {
      screenWidth: 390,
      screenHeight: 844,
      availWidth: 390,
      availHeight: 844,
      viewportWidth: 390,
      viewportHeight: 664,
      outerWidth: 390,
      outerHeight: 844,
      devicePixelRatio: 3,
      colorDepth: 24,
      pixelDepth: 24,
      orientationType: 'portrait-primary',
      orientationAngle: 0,
    },
  },
  {
    id: 'ipad-portrait',
    label: {
      'zh-CN': 'iPad 竖屏 (2x)',
      'en-US': 'iPad Portrait (2x)',
      'ja-JP': 'iPad 縦向き (2x)',
    },
    input: {
      screenWidth: 768,
      screenHeight: 1024,
      availWidth: 768,
      availHeight: 1004,
      viewportWidth: 768,
      viewportHeight: 922,
      outerWidth: 768,
      outerHeight: 1024,
      devicePixelRatio: 2,
      colorDepth: 24,
      pixelDepth: 24,
      orientationType: 'portrait-primary',
      orientationAngle: 0,
    },
  },
] as const

function isValidPositiveDimension(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= SCREEN_LIMITS.MIN_DIMENSION &&
    value <= SCREEN_LIMITS.MAX_DIMENSION
  )
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) {
    return 1
  }
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

export function formatResolution(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return '—'
  }
  return `${Math.round(width)} × ${Math.round(height)}`
}

export function formatAspectRatio(width: number, height: number): {
  ratio: string
  decimal: number
} {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { ratio: '—', decimal: 0 }
  }
  const w = Math.round(width)
  const h = Math.round(height)
  const decimal = Number((w / h).toFixed(2))
  const divisor = gcd(w, h)
  const rw = w / divisor
  const rh = h / divisor

  // Recognize common near-standard ratios (e.g. 1366x768 -> ~16:9, 3440x1440 -> ~21:9)
  const commonNamed: Array<[number, string]> = [
    [16 / 9, '16:9'],
    [16 / 10, '16:10'],
    [4 / 3, '4:3'],
    [3 / 4, '3:4'],
    [9 / 16, '9:16'],
    [21 / 9, '21:9'],
    [3 / 2, '3:2'],
    [2 / 3, '2:3'],
    [1, '1:1'],
    [19.5 / 9, '19.5:9'],
    [9 / 19.5, '9:19.5'],
    [20 / 9, '20:9'],
    [9 / 20, '9:20'],
  ]

  if (rw <= 25 && rh <= 25) {
    return { ratio: `${rw}:${rh}`, decimal }
  }

  const rawRatio = w / h
  for (const [target, label] of commonNamed) {
    if (Math.abs(rawRatio - target) / target <= 0.015) {
      return { ratio: `≈ ${label}`, decimal }
    }
  }

  return { ratio: `${rw}:${rh}`, decimal }
}

export function formatPixelCount(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return '—'
  }
  const total = Math.round(width) * Math.round(height)
  const megapixels = total / 1_000_000
  const mpText = megapixels >= 1 ? `${megapixels.toFixed(2)} MP` : `${(total / 1000).toFixed(1)} KP`
  return `${mpText} (${total.toLocaleString('en-US')} px)`
}

export function formatDpr(dpr: number): string {
  if (!Number.isFinite(dpr) || dpr <= 0) return '—'
  const rounded = Number(dpr.toFixed(3))
  return `${rounded}x`
}

export function getViewportBreakpoint(viewportWidth: number): TailwindBreakpoint {
  if (!Number.isFinite(viewportWidth) || viewportWidth < 640) return 'xs'
  if (viewportWidth < 768) return 'sm'
  if (viewportWidth < 1024) return 'md'
  if (viewportWidth < 1280) return 'lg'
  if (viewportWidth < 1536) return 'xl'
  return '2xl'
}

export function inferOrientation(
  width: number,
  height: number,
  rawType?: string
): { kind: OrientationKind; type: string } {
  const normalizedType = typeof rawType === 'string' && rawType.trim() ? rawType.trim() : ''
  if (width === height) {
    return { kind: 'square', type: normalizedType || 'square' }
  }
  if (normalizedType.startsWith('portrait')) {
    return { kind: 'portrait', type: normalizedType }
  }
  if (normalizedType.startsWith('landscape')) {
    return { kind: 'landscape', type: normalizedType }
  }
  if (width > height) {
    return { kind: 'landscape', type: normalizedType || 'landscape-primary' }
  }
  return { kind: 'portrait', type: normalizedType || 'portrait-primary' }
}

export function findClosestResolution(
  width: number,
  height: number,
  catalog: readonly CommonResolutionEntry[] = COMMON_RESOLUTIONS
): ClosestResolutionMatch | null {
  if (
    !isValidPositiveDimension(width) ||
    !isValidPositiveDimension(height) ||
    catalog.length === 0
  ) {
    return null
  }

  const w = Math.round(width)
  const h = Math.round(height)
  let best: ClosestResolutionMatch | null = null

  for (const entry of catalog) {
    // Direct orientation distance (normalized in log-space so scale & aspect both matter)
    const directDist = Math.hypot(
      Math.log(w / entry.width),
      Math.log(h / entry.height)
    )
    // Rotated orientation distance with a small orientation penalty so exact orientation wins ties
    const rotatedDist =
      Math.hypot(Math.log(w / entry.height), Math.log(h / entry.width)) + 0.08

    const useRotated = rotatedDist < directDist
    const dist = useRotated ? rotatedDist : directDist
    const targetW = useRotated ? entry.height : entry.width
    const targetH = useRotated ? entry.width : entry.height
    const exact = w === targetW && h === targetH

    if (!best || dist < best.relativeDistance) {
      best = {
        entry,
        exact,
        rotated: useRotated,
        deltaWidth: w - targetW,
        deltaHeight: h - targetH,
        relativeDistance: Number(dist.toFixed(6)),
      }
    }
  }

  return best
}

export function readScreenEnvironment(env?: ScreenEnvironmentLike | null): ScreenMetricsInput {
  const source: ScreenEnvironmentLike | undefined =
    env ?? (typeof window !== 'undefined' ? window : undefined)

  const screenWidth = Number(source?.screen?.width ?? 1920)
  const screenHeight = Number(source?.screen?.height ?? 1080)
  const availWidth = Number(source?.screen?.availWidth ?? screenWidth)
  const availHeight = Number(source?.screen?.availHeight ?? screenHeight)
  const viewportWidth = Number(source?.innerWidth ?? availWidth)
  const viewportHeight = Number(source?.innerHeight ?? availHeight)
  const outerWidth = Number(source?.outerWidth ?? viewportWidth)
  const outerHeight = Number(source?.outerHeight ?? viewportHeight)
  const devicePixelRatio = Number(source?.devicePixelRatio ?? 1)
  const colorDepth = Number(source?.screen?.colorDepth ?? 24)
  const pixelDepth = Number(source?.screen?.pixelDepth ?? colorDepth)
  const orientationType = source?.screen?.orientation?.type
  const orientationAngle = Number(source?.screen?.orientation?.angle ?? 0)

  return {
    screenWidth,
    screenHeight,
    availWidth,
    availHeight,
    viewportWidth,
    viewportHeight,
    outerWidth,
    outerHeight,
    devicePixelRatio,
    colorDepth,
    pixelDepth,
    orientationType,
    orientationAngle: Number.isFinite(orientationAngle) ? orientationAngle : 0,
  }
}

export function analyzeScreenMetrics(input: ScreenMetricsInput): ScreenMetricsResult {
  if (
    !isValidPositiveDimension(input.screenWidth) ||
    !isValidPositiveDimension(input.screenHeight)
  ) {
    return {
      ok: false,
      error: {
        code: 'INVALID_SCREEN_SIZE',
        message: 'Screen width and height must be positive finite numbers (1–65536).',
      },
    }
  }

  if (
    !isValidPositiveDimension(input.availWidth) ||
    !isValidPositiveDimension(input.availHeight)
  ) {
    return {
      ok: false,
      error: {
        code: 'INVALID_AVAIL_SIZE',
        message: 'Available screen width and height must be positive finite numbers (1–65536).',
      },
    }
  }

  if (
    !isValidPositiveDimension(input.viewportWidth) ||
    !isValidPositiveDimension(input.viewportHeight)
  ) {
    return {
      ok: false,
      error: {
        code: 'INVALID_VIEWPORT_SIZE',
        message: 'Viewport width and height must be positive finite numbers (1–65536).',
      },
    }
  }

  if (
    typeof input.devicePixelRatio !== 'number' ||
    !Number.isFinite(input.devicePixelRatio) ||
    input.devicePixelRatio < SCREEN_LIMITS.MIN_DPR ||
    input.devicePixelRatio > SCREEN_LIMITS.MAX_DPR
  ) {
    return {
      ok: false,
      error: {
        code: 'INVALID_DPR',
        message: 'Device Pixel Ratio (DPR) must be between 0.1 and 16.',
      },
    }
  }

  if (
    typeof input.colorDepth !== 'number' ||
    !Number.isFinite(input.colorDepth) ||
    input.colorDepth < SCREEN_LIMITS.MIN_COLOR_DEPTH ||
    input.colorDepth > SCREEN_LIMITS.MAX_COLOR_DEPTH
  ) {
    return {
      ok: false,
      error: {
        code: 'INVALID_COLOR_DEPTH',
        message: 'Color depth must be between 1 and 64 bits.',
      },
    }
  }

  const screenWidth = Math.round(input.screenWidth)
  const screenHeight = Math.round(input.screenHeight)
  const availWidth = Math.round(input.availWidth)
  const availHeight = Math.round(input.availHeight)
  const viewportWidth = Math.round(input.viewportWidth)
  const viewportHeight = Math.round(input.viewportHeight)
  const outerWidth =
    typeof input.outerWidth === 'number' && isValidPositiveDimension(input.outerWidth)
      ? Math.round(input.outerWidth)
      : viewportWidth
  const outerHeight =
    typeof input.outerHeight === 'number' && isValidPositiveDimension(input.outerHeight)
      ? Math.round(input.outerHeight)
      : viewportHeight

  const dpr = Number(input.devicePixelRatio.toFixed(4))
  const colorDepth = Math.round(input.colorDepth)
  const pixelDepth =
    typeof input.pixelDepth === 'number' &&
    Number.isFinite(input.pixelDepth) &&
    input.pixelDepth >= SCREEN_LIMITS.MIN_COLOR_DEPTH &&
    input.pixelDepth <= SCREEN_LIMITS.MAX_COLOR_DEPTH
      ? Math.round(input.pixelDepth)
      : colorDepth

  const orientation = inferOrientation(screenWidth, screenHeight, input.orientationType)
  const orientationAngle =
    typeof input.orientationAngle === 'number' && Number.isFinite(input.orientationAngle)
      ? ((Math.round(input.orientationAngle) % 360) + 360) % 360
      : 0

  const estimatedPhysicalWidth = Math.round(screenWidth * dpr)
  const estimatedPhysicalHeight = Math.round(screenHeight * dpr)
  const estimatedViewportPhysicalWidth = Math.round(viewportWidth * dpr)
  const estimatedViewportPhysicalHeight = Math.round(viewportHeight * dpr)

  const screenAspect = formatAspectRatio(screenWidth, screenHeight)
  const viewportAspect = formatAspectRatio(viewportWidth, viewportHeight)
  const closestResolution = findClosestResolution(screenWidth, screenHeight)

  return {
    ok: true,
    data: {
      screenWidth,
      screenHeight,
      availWidth,
      availHeight,
      viewportWidth,
      viewportHeight,
      outerWidth,
      outerHeight,
      devicePixelRatio: dpr,
      colorDepth,
      pixelDepth,
      orientationType: orientation.type,
      orientationAngle,
      orientationKind: orientation.kind,
      estimatedPhysicalWidth,
      estimatedPhysicalHeight,
      estimatedViewportPhysicalWidth,
      estimatedViewportPhysicalHeight,
      screenAspectRatio: screenAspect.ratio,
      screenAspectDecimal: screenAspect.decimal,
      viewportAspectRatio: viewportAspect.ratio,
      viewportAspectDecimal: viewportAspect.decimal,
      totalLogicalPixels: screenWidth * screenHeight,
      estimatedTotalPhysicalPixels: estimatedPhysicalWidth * estimatedPhysicalHeight,
      viewportBreakpoint: getViewportBreakpoint(viewportWidth),
      closestResolution,
    },
  }
}

export function formatScreenReport(
  metrics: ScreenMetrics,
  lang: ScreenReportLang = 'zh-CN'
): string {
  const screenRes = formatResolution(metrics.screenWidth, metrics.screenHeight)
  const availRes = formatResolution(metrics.availWidth, metrics.availHeight)
  const viewportRes = formatResolution(metrics.viewportWidth, metrics.viewportHeight)
  const outerRes = formatResolution(metrics.outerWidth, metrics.outerHeight)
  const physicalRes = formatResolution(
    metrics.estimatedPhysicalWidth,
    metrics.estimatedPhysicalHeight
  )
  const closestText = metrics.closestResolution
    ? `${metrics.closestResolution.entry.name} (${formatResolution(
        metrics.closestResolution.entry.width,
        metrics.closestResolution.entry.height
      )})`
    : '—'

  if (lang === 'en-US') {
    return [
      `Screen Resolution: ${screenRes} px (${metrics.screenAspectRatio})`,
      `Estimated Physical Pixels: ${physicalRes} px (screen × DPR ${formatDpr(metrics.devicePixelRatio)}, estimate)`,
      `Available Screen: ${availRes} px`,
      `Browser Viewport (inner): ${viewportRes} px (Breakpoint: ${metrics.viewportBreakpoint})`,
      `Browser Window (outer): ${outerRes} px`,
      `Device Pixel Ratio (DPR): ${formatDpr(metrics.devicePixelRatio)}`,
      `Color Depth / Pixel Depth: ${metrics.colorDepth}-bit / ${metrics.pixelDepth}-bit`,
      `Orientation: ${metrics.orientationType} (${metrics.orientationAngle}°)`,
      `Closest Standard Resolution: ${closestText}`,
    ].join('\n')
  }

  if (lang === 'ja-JP') {
    return [
      `画面解像度: ${screenRes} px (${metrics.screenAspectRatio})`,
      `物理ピクセル（推定）: ${physicalRes} px (論理ピクセル × DPR ${formatDpr(metrics.devicePixelRatio)})`,
      `利用可能領域: ${availRes} px`,
      `ビューポート (inner): ${viewportRes} px (ブレークポイント: ${metrics.viewportBreakpoint})`,
      `ウィンドウ外寸 (outer): ${outerRes} px`,
      `デバイスピクセル比 (DPR): ${formatDpr(metrics.devicePixelRatio)}`,
      `色深度 / ピクセル深度: ${metrics.colorDepth}-bit / ${metrics.pixelDepth}-bit`,
      `画面の向き: ${metrics.orientationType} (${metrics.orientationAngle}°)`,
      `最も近い標準解像度: ${closestText}`,
    ].join('\n')
  }

  return [
    `屏幕分辨率（逻辑像素）: ${screenRes} px (${metrics.screenAspectRatio})`,
    `物理像素（估算）: ${physicalRes} px（逻辑像素 × DPR ${formatDpr(metrics.devicePixelRatio)}，受系统缩放与浏览器缩放影响）`,
    `可用屏幕区域: ${availRes} px`,
    `浏览器视口 (inner): ${viewportRes} px（响应式断点: ${metrics.viewportBreakpoint}）`,
    `浏览器窗口 (outer): ${outerRes} px`,
    `设备像素比 (DPR): ${formatDpr(metrics.devicePixelRatio)}`,
    `色深 / 像素深度: ${metrics.colorDepth}-bit / ${metrics.pixelDepth}-bit`,
    `屏幕方向: ${metrics.orientationType} (${metrics.orientationAngle}°)`,
    `最接近常见分辨率: ${closestText}`,
  ].join('\n')
}
