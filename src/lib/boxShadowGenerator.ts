export interface ShadowLayer {
  id: string
  offsetX: number
  offsetY: number
  blur: number
  spread: number
  color: string
  opacity: number
  inset: boolean
  visible: boolean
}

export interface BoxShadowPreset {
  id: 'soft-drop' | 'hard-shadow' | 'inner-glow' | 'floating-card'
  name: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  description: Record<'zh-CN' | 'en-US' | 'ja-JP', string>
  recommendedSurface: 'light' | 'dark'
  layers: Array<Omit<ShadowLayer, 'id'>>
}

export interface PreviewConfig {
  surface: 'light' | 'dark'
  borderRadius: number
  cardWidth: number
  cardHeight: number
}

export const MIN_SHADOW_LAYERS = 1
export const MAX_SHADOW_LAYERS = 5

export const MIN_OFFSET = -100
export const MAX_OFFSET = 100
export const MIN_BLUR = 0
export const MAX_BLUR = 150
export const MIN_SPREAD = -100
export const MAX_SPREAD = 100
export const MIN_OPACITY = 0
export const MAX_OPACITY = 1

export const MIN_BORDER_RADIUS = 0
export const MAX_BORDER_RADIUS = 64
export const MIN_CARD_WIDTH = 100
export const MAX_CARD_WIDTH = 360
export const MIN_CARD_HEIGHT = 80
export const MAX_CARD_HEIGHT = 280

export const DEFAULT_PREVIEW_CONFIG: PreviewConfig = {
  surface: 'light',
  borderRadius: 16,
  cardWidth: 220,
  cardHeight: 148,
}

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/

export function isValidHexColor(color: string): boolean {
  return HEX_COLOR_RE.test(color.trim())
}

export function normalizeHexColor(color: string): string {
  const trimmed = color.trim()
  if (!HEX_COLOR_RE.test(trimmed)) return '#000000'
  if (trimmed.length === 4) {
    const r = trimmed[1]
    const g = trimmed[2]
    const b = trimmed[3]
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return trimmed.toUpperCase()
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.max(min, Math.min(max, value))
}

export function roundOpacity(opacity: number): number {
  const clamped = clampNumber(opacity, MIN_OPACITY, MAX_OPACITY)
  return Math.round(clamped * 100) / 100
}

export function hexToRgba(hex: string, opacity: number): string {
  const normalized = normalizeHexColor(hex).slice(1)
  const r = parseInt(normalized.slice(0, 2), 16)
  const g = parseInt(normalized.slice(2, 4), 16)
  const b = parseInt(normalized.slice(4, 6), 16)
  const alpha = roundOpacity(opacity)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function createDefaultShadowLayer(
  id: string,
  overrides: Partial<Omit<ShadowLayer, 'id'>> = {},
): ShadowLayer {
  return {
    id,
    offsetX: 0,
    offsetY: 12,
    blur: 24,
    spread: -4,
    color: '#0F172A',
    opacity: 0.16,
    inset: false,
    visible: true,
    ...overrides,
  }
}

export function formatShadowLayer(layer: ShadowLayer): string {
  const x = Math.round(clampNumber(layer.offsetX, MIN_OFFSET, MAX_OFFSET))
  const y = Math.round(clampNumber(layer.offsetY, MIN_OFFSET, MAX_OFFSET))
  const blur = Math.round(clampNumber(layer.blur, MIN_BLUR, MAX_BLUR))
  const spread = Math.round(clampNumber(layer.spread, MIN_SPREAD, MAX_SPREAD))
  const rgba = hexToRgba(layer.color, layer.opacity)
  return `${layer.inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px ${rgba}`
}

export function buildBoxShadowValue(layers: readonly ShadowLayer[]): string {
  const visibleLayers = layers.filter(layer => layer.visible)
  if (visibleLayers.length === 0) return 'none'
  return visibleLayers.map(formatShadowLayer).join(', ')
}

export function generateBoxShadowProperty(layers: readonly ShadowLayer[]): string {
  const visibleLayers = layers.filter(layer => layer.visible)
  if (visibleLayers.length === 0) {
    return 'box-shadow: none;'
  }
  if (visibleLayers.length === 1) {
    return `box-shadow: ${formatShadowLayer(visibleLayers[0])};`
  }
  const formatted = visibleLayers.map(formatShadowLayer).join(',\n  ')
  return `box-shadow:\n  ${formatted};`
}

export function generateBoxShadowSnippet(
  layers: readonly ShadowLayer[],
  options: {
    selector?: string
    borderRadius?: number
    includeBorderRadius?: boolean
  } = {},
): string {
  const selector = options.selector?.trim() || '.shadow-box'
  const visibleLayers = layers.filter(layer => layer.visible)
  const shadowValue =
    visibleLayers.length === 0
      ? 'none'
      : visibleLayers.length === 1
        ? formatShadowLayer(visibleLayers[0])
        : `\n    ${visibleLayers.map(formatShadowLayer).join(',\n    ')}`

  const lines = [`${selector} {`, `  box-shadow:${shadowValue.startsWith('\n') ? shadowValue : ` ${shadowValue}`};`]

  if (options.includeBorderRadius && typeof options.borderRadius === 'number') {
    const radius = Math.round(clampNumber(options.borderRadius, MIN_BORDER_RADIUS, MAX_BORDER_RADIUS))
    lines.push(`  border-radius: ${radius}px;`)
  }

  lines.push('}')
  return lines.join('\n')
}

export function addShadowLayer(
  layers: readonly ShadowLayer[],
  id: string,
): ShadowLayer[] {
  if (layers.length >= MAX_SHADOW_LAYERS) return [...layers]
  const step = layers.length
  return [
    ...layers,
    createDefaultShadowLayer(id, {
      offsetX: 0,
      offsetY: 6 + step * 4,
      blur: 14 + step * 8,
      spread: step > 0 ? -2 : 0,
      opacity: Math.max(0.06, Math.round((0.18 - step * 0.025) * 100) / 100),
    }),
  ]
}

export function removeShadowLayer(
  layers: readonly ShadowLayer[],
  id: string,
): ShadowLayer[] {
  if (layers.length <= MIN_SHADOW_LAYERS) return [...layers]
  return layers.filter(layer => layer.id !== id)
}

export function moveShadowLayer(
  layers: readonly ShadowLayer[],
  index: number,
  direction: 'up' | 'down',
): ShadowLayer[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1
  if (
    index < 0 ||
    index >= layers.length ||
    targetIndex < 0 ||
    targetIndex >= layers.length
  ) {
    return [...layers]
  }
  const next = [...layers]
  const [moved] = next.splice(index, 1)
  next.splice(targetIndex, 0, moved)
  return next
}

export function toggleShadowLayerVisibility(
  layers: readonly ShadowLayer[],
  id: string,
): ShadowLayer[] {
  return layers.map(layer => (layer.id === id ? { ...layer, visible: !layer.visible } : layer))
}

export const BOX_SHADOW_PRESETS: readonly BoxShadowPreset[] = [
  {
    id: 'soft-drop',
    name: {
      'zh-CN': '柔和投影',
      'en-US': 'Soft Drop Shadow',
      'ja-JP': 'ソフトドロップシャドウ',
    },
    description: {
      'zh-CN': '自然扩散的双层柔光投影，适合通用卡片与弹窗',
      'en-US': 'Natural dual-layer ambient shadow for cards and dialogs',
      'ja-JP': 'カードやモーダルに最適な自然な2層ソフトシャドウ',
    },
    recommendedSurface: 'light',
    layers: [
      {
        offsetX: 0,
        offsetY: 10,
        blur: 25,
        spread: -5,
        color: '#0F172A',
        opacity: 0.12,
        inset: false,
        visible: true,
      },
      {
        offsetX: 0,
        offsetY: 4,
        blur: 10,
        spread: -4,
        color: '#0F172A',
        opacity: 0.08,
        inset: false,
        visible: true,
      },
    ],
  },
  {
    id: 'hard-shadow',
    name: {
      'zh-CN': '硬阴影',
      'en-US': 'Hard Shadow',
      'ja-JP': 'ハードシャドウ',
    },
    description: {
      'zh-CN': '零模糊锐利偏移，新粗野主义（Neo-Brutalism）复古质感',
      'en-US': 'Zero-blur crisp offset for Neo-Brutalism UI cards',
      'ja-JP': 'ぼかしゼロのシャープな立体影（ネオブルータリズム向け）',
    },
    recommendedSurface: 'light',
    layers: [
      {
        offsetX: 6,
        offsetY: 6,
        blur: 0,
        spread: 0,
        color: '#0F172A',
        opacity: 0.9,
        inset: false,
        visible: true,
      },
    ],
  },
  {
    id: 'inner-glow',
    name: {
      'zh-CN': '内发光',
      'en-US': 'Inner Glow',
      'ja-JP': 'インナーグロー',
    },
    description: {
      'zh-CN': '双层 inset 内发光叠加，呈现通透边缘光晕与凹陷深度',
      'en-US': 'Layered inset glow creating luminous inner depth',
      'ja-JP': '2層の inset で柔らかな内側発光と奥行きを演出',
    },
    recommendedSurface: 'dark',
    layers: [
      {
        offsetX: 0,
        offsetY: 0,
        blur: 22,
        spread: 2,
        color: '#38BDF8',
        opacity: 0.45,
        inset: true,
        visible: true,
      },
      {
        offsetX: 0,
        offsetY: 2,
        blur: 8,
        spread: 0,
        color: '#818CF8',
        opacity: 0.35,
        inset: true,
        visible: true,
      },
    ],
  },
  {
    id: 'floating-card',
    name: {
      'zh-CN': '悬浮卡片',
      'en-US': 'Floating Card',
      'ja-JP': 'フローティングカード',
    },
    description: {
      'zh-CN': '3 层高程阴影叠加，模拟强悬浮立体层次与微弱彩色漫反射',
      'en-US': 'Three-layer elevated shadow with subtle tinted ambient reflection',
      'ja-JP': '3層構造で強い浮遊感と淡い色の環境光を表現',
    },
    recommendedSurface: 'light',
    layers: [
      {
        offsetX: 0,
        offsetY: 24,
        blur: 48,
        spread: -12,
        color: '#0F172A',
        opacity: 0.22,
        inset: false,
        visible: true,
      },
      {
        offsetX: 0,
        offsetY: 12,
        blur: 24,
        spread: -8,
        color: '#3B82F6',
        opacity: 0.16,
        inset: false,
        visible: true,
      },
      {
        offsetX: 0,
        offsetY: 2,
        blur: 6,
        spread: 0,
        color: '#0F172A',
        opacity: 0.06,
        inset: false,
        visible: true,
      },
    ],
  },
] as const

export function applyBoxShadowPreset(
  preset: BoxShadowPreset,
  createId: (index: number) => string,
): ShadowLayer[] {
  return preset.layers.map((layer, index) => ({
    ...layer,
    id: createId(index),
  }))
}
