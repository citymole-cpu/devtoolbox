import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  Upload,
  Download,
  RotateCcw,
  Type as TypeIcon,
  Image as ImageIcon,
  Sparkles,
  FileCode2,
  FileJson2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react'
import {
  FAVICON_SIZES,
  FAVICON_PRESETS,
  MIN_PADDING_PERCENT,
  MAX_PADDING_PERCENT,
  MIN_BORDER_RADIUS_PERCENT,
  MAX_BORDER_RADIUS_PERCENT,
  computeSquareDrawRect,
  validateTextGlyph,
  normalizeHexColor,
  generateFaviconHtml,
  generateWebManifest,
  buildIcoFromPngs,
  dataUrlToUint8Array,
  isFaviconError,
  type FaviconLanguage,
  type FaviconSizeValue,
  type FaviconCategory,
  type SquareFitMode,
  type FaviconPreset,
} from '../../lib/faviconGenerator'

type SourceMode = 'text' | 'image'
type FontFamilyKey = 'sans' | 'serif' | 'mono'

interface UiText {
  modeText: string
  modeImage: string
  presetsLabel: string
  reset: string
  uploadTitle: string
  uploadHint: string
  replaceImage: string
  sourceSize: string
  fitModeLabel: string
  fitCover: string
  fitContain: string
  transparentBg: string
  bgColorLabel: string
  textLabel: string
  textPlaceholder: string
  textColorLabel: string
  fontFamilyLabel: string
  fontWeightLabel: string
  paddingLabel: string
  radiusLabel: string
  previewSectionTitle: string
  downloadIco: string
  downloadPng: string
  tabPreviewTitle: string
  tabLight: string
  tabDark: string
  codeSectionTitle: string
  pathPrefixLabel: string
  appNameLabel: string
  themeColorLabel: string
  manifestBgLabel: string
  includeIcoLabel: string
  includeManifestLabel: string
  htmlSnippetTitle: string
  manifestTitle: string
  downloadManifest: string
  privacyNote: string
  categoryLabels: Record<FaviconCategory, string>
  errors: {
    invalidImageFile: string
    imageLoadFailed: string
    emptyText: string
    textTooLong: string
    invalidColor: string
    invalidPathPrefix: string
    invalidAppName: string
  }
}

const UI_TEXT: Record<FaviconLanguage, UiText> = {
  'zh-CN': {
    modeText: '文字 / Emoji 生成',
    modeImage: '上传图片生成',
    presetsLabel: '快捷预设',
    reset: '重置',
    uploadTitle: '点击或拖拽上传本地图片',
    uploadHint: '支持 PNG、JPG、WebP、SVG，纯浏览器 Canvas 本地处理，不会上传服务器',
    replaceImage: '更换图片',
    sourceSize: '原图尺寸',
    fitModeLabel: '正方形适配',
    fitCover: '等比裁切填满 (Cover)',
    fitContain: '完整保留居中 (Contain)',
    transparentBg: '透明背景',
    bgColorLabel: '背景颜色',
    textLabel: '图标文字 / Emoji（1–2 个字符）',
    textPlaceholder: '如 DT、🚀、工',
    textColorLabel: '文字颜色',
    fontFamilyLabel: '字体风格',
    fontWeightLabel: '字重',
    paddingLabel: '安全区留白',
    radiusLabel: '圆角比例',
    previewSectionTitle: '多尺寸 Favicon 预览与逐个下载',
    downloadIco: '下载 favicon.ico (16/32/48)',
    downloadPng: '下载 PNG',
    tabPreviewTitle: '浏览器标签页实景预览',
    tabLight: '浅色标签',
    tabDark: '深色标签',
    codeSectionTitle: 'HTML 引用代码与 site.webmanifest',
    pathPrefixLabel: '图标路径前缀',
    appNameLabel: '站点 / 应用名称',
    themeColorLabel: 'Theme Color',
    manifestBgLabel: '启动页背景色',
    includeIcoLabel: '包含 favicon.ico',
    includeManifestLabel: '包含 site.webmanifest',
    htmlSnippetTitle: 'HTML <head> 引用代码',
    manifestTitle: 'site.webmanifest 示例',
    downloadManifest: '下载 manifest',
    privacyNote: '纯前端本地 Canvas 生成 · 零网络请求 · 不保存用户输入与图片',
    categoryLabels: {
      browser: '浏览器',
      apple: 'Apple',
      pwa: 'Android / PWA',
    },
    errors: {
      invalidImageFile: '请选择有效的图片文件（PNG / JPG / WebP / SVG 等）。',
      imageLoadFailed: '图片加载失败，请检查文件是否损坏或更换其他图片。',
      emptyText: '请输入 1–2 个字符或 Emoji，不能为空。',
      textTooLong: '文字最多支持 2 个字符或 Emoji（避免在小尺寸标签页中难以辨认）。',
      invalidColor: '颜色格式无效，请输入 #RGB 或 #RRGGBB 十六进制色值。',
      invalidPathPrefix: '路径前缀不能包含空格、引号、反斜杠或非法协议。',
      invalidAppName: '应用名称不能为空。',
    },
  },
  'en-US': {
    modeText: 'Text / Emoji',
    modeImage: 'Upload Image',
    presetsLabel: 'Presets',
    reset: 'Reset',
    uploadTitle: 'Click or drop a local image here',
    uploadHint: 'Supports PNG, JPG, WebP, SVG — rendered locally via Canvas, never uploaded',
    replaceImage: 'Change Image',
    sourceSize: 'Source Size',
    fitModeLabel: 'Square Fit',
    fitCover: 'Crop to Fill (Cover)',
    fitContain: 'Fit Inside (Contain)',
    transparentBg: 'Transparent BG',
    bgColorLabel: 'Background',
    textLabel: 'Icon Text / Emoji (1–2 chars)',
    textPlaceholder: 'e.g. DT, 🚀, A',
    textColorLabel: 'Text Color',
    fontFamilyLabel: 'Font Family',
    fontWeightLabel: 'Weight',
    paddingLabel: 'Safe-Area Padding',
    radiusLabel: 'Corner Radius',
    previewSectionTitle: 'Multi-Size Previews & Individual Downloads',
    downloadIco: 'Download favicon.ico (16/32/48)',
    downloadPng: 'Download PNG',
    tabPreviewTitle: 'Live Browser Tab Preview',
    tabLight: 'Light Tab',
    tabDark: 'Dark Tab',
    codeSectionTitle: 'HTML Snippet & site.webmanifest',
    pathPrefixLabel: 'Icon Path Prefix',
    appNameLabel: 'Site / App Name',
    themeColorLabel: 'Theme Color',
    manifestBgLabel: 'Splash Background',
    includeIcoLabel: 'Include favicon.ico',
    includeManifestLabel: 'Include site.webmanifest',
    htmlSnippetTitle: 'HTML <head> Snippet',
    manifestTitle: 'site.webmanifest Example',
    downloadManifest: 'Download manifest',
    privacyNote: '100% client-side Canvas rendering · Zero network requests · Nothing saved',
    categoryLabels: {
      browser: 'Browser',
      apple: 'Apple',
      pwa: 'Android / PWA',
    },
    errors: {
      invalidImageFile: 'Please select a valid image file (PNG / JPG / WebP / SVG).',
      imageLoadFailed: 'Failed to decode the image. Please try another file.',
      emptyText: 'Icon text cannot be empty. Enter 1–2 characters or an Emoji.',
      textTooLong: 'Enter at most 2 characters or Emoji so the icon stays legible at 16px.',
      invalidColor: 'Invalid hex color. Use #RGB or #RRGGBB format.',
      invalidPathPrefix: 'Path prefix cannot contain spaces, quotes, backslashes, or unsafe schemes.',
      invalidAppName: 'App name cannot be empty.',
    },
  },
  'ja-JP': {
    modeText: 'テキスト / 絵文字',
    modeImage: '画像アップロード',
    presetsLabel: 'プリセット',
    reset: 'リセット',
    uploadTitle: 'クリックまたはドラッグ＆ドロップで画像を選択',
    uploadHint: 'PNG / JPG / WebP / SVG 対応・ブラウザ内 Canvas で完結（サーバー送信なし）',
    replaceImage: '画像を変更',
    sourceSize: '元画像サイズ',
    fitModeLabel: '正方形フィット',
    fitCover: '中央切り抜き (Cover)',
    fitContain: '全体収める (Contain)',
    transparentBg: '透過背景',
    bgColorLabel: '背景色',
    textLabel: 'アイコン文字 / 絵文字（1〜2文字）',
    textPlaceholder: '例: DT, 🚀, 工',
    textColorLabel: '文字色',
    fontFamilyLabel: 'フォント',
    fontWeightLabel: '太さ',
    paddingLabel: 'セーフエリア余白',
    radiusLabel: '角丸の割合',
    previewSectionTitle: '各サイズプレビュー＆個別ダウンロード',
    downloadIco: 'favicon.ico を保存 (16/32/48)',
    downloadPng: 'PNG 保存',
    tabPreviewTitle: 'ブラウザタブ表示プレビュー',
    tabLight: 'ライトタブ',
    tabDark: 'ダークタブ',
    codeSectionTitle: 'HTML タグ & site.webmanifest',
    pathPrefixLabel: 'アイコンパス接頭辞',
    appNameLabel: 'サイト / アプリ名',
    themeColorLabel: 'Theme Color',
    manifestBgLabel: '起動画面背景色',
    includeIcoLabel: 'favicon.ico を含める',
    includeManifestLabel: 'site.webmanifest を含める',
    htmlSnippetTitle: 'HTML <head> 埋め込みコード',
    manifestTitle: 'site.webmanifest サンプル',
    downloadManifest: 'manifest 保存',
    privacyNote: '完全ローカル Canvas 生成・通信ゼロ・入力内容は保存されません',
    categoryLabels: {
      browser: 'ブラウザ',
      apple: 'Apple',
      pwa: 'Android / PWA',
    },
    errors: {
      invalidImageFile: '有効な画像ファイル（PNG / JPG / WebP / SVG）を選択してください。',
      imageLoadFailed: '画像の読み込みに失敗しました。別のファイルをお試しください。',
      emptyText: '1〜2 文字または絵文字を入力してください。',
      textTooLong: '16px でも視認できるよう、最大 2 文字/絵文字までにしてください。',
      invalidColor: '無効なカラーコードです。#RGB または #RRGGBB 形式で入力してください。',
      invalidPathPrefix: 'パス接頭辞に空白・引用符・バックスラッシュ等は使用できません。',
      invalidAppName: 'アプリ名を入力してください。',
    },
  },
}

const FONT_FAMILIES: Record<FontFamilyKey, string> = {
  sans: '"Inter", system-ui, -apple-system, "Segoe UI", "PingFang SC", "Hiragino Sans", sans-serif',
  serif: 'Georgia, "Times New Roman", "Songti SC", "Yu Mincho", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
}

const QUICK_BG_COLORS = [
  '#2563EB',
  '#0F172A',
  '#059669',
  '#DC2626',
  '#7C3AED',
  '#F59E0B',
  '#EC4899',
  '#FFFFFF',
]

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  if (radius === 0) {
    ctx.rect(x, y, w, h)
  } else {
    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + w - radius, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
    ctx.lineTo(x + w, y + h - radius)
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
    ctx.lineTo(x + radius, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
    ctx.lineTo(x, y + radius)
    ctx.quadraticCurveTo(x, y, x + radius, y)
  }
  ctx.closePath()
}

const DEFAULT_PRESET = FAVICON_PRESETS[0]

export default function FaviconGen() {
  const { language } = useI18n()
  const lang: FaviconLanguage =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const ui = UI_TEXT[lang]

  const [mode, setMode] = useState<SourceMode>('text')

  // Text / Emoji mode state
  const [glyphInput, setGlyphInput] = useState<string>(DEFAULT_PRESET.text)
  const [bgColor, setBgColor] = useState<string>(DEFAULT_PRESET.bgColor)
  const [textColor, setTextColor] = useState<string>(DEFAULT_PRESET.textColor)
  const [fontFamily, setFontFamily] = useState<FontFamilyKey>('sans')
  const [fontWeight, setFontWeight] = useState<'600' | '700' | '800'>(DEFAULT_PRESET.fontWeight)

  // Image mode state
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [sourceMeta, setSourceMeta] = useState<{
    name: string
    width: number
    height: number
  } | null>(null)
  const [fitMode, setFitMode] = useState<SquareFitMode>('cover')
  const [useTransparentBg, setUseTransparentBg] = useState<boolean>(true)
  const [imageBgColor, setImageBgColor] = useState<string>('#FFFFFF')
  const [imageError, setImageError] = useState<string>('')
  const [isDragging, setIsDragging] = useState<boolean>(false)

  // Shared geometry state
  const [paddingPercent, setPaddingPercent] = useState<number>(DEFAULT_PRESET.paddingPercent)
  const [borderRadiusPercent, setBorderRadiusPercent] = useState<number>(
    DEFAULT_PRESET.borderRadiusPercent
  )

  // Code / Manifest options
  const [pathPrefix, setPathPrefix] = useState<string>('/')
  const [appName, setAppName] = useState<string>(DEFAULT_PRESET.appName)
  const [themeColor, setThemeColor] = useState<string>(DEFAULT_PRESET.bgColor)
  const [manifestBgColor, setManifestBgColor] = useState<string>('#FFFFFF')
  const [includeIco, setIncludeIco] = useState<boolean>(true)
  const [includeManifest, setIncludeManifest] = useState<boolean>(true)

  // Generated data URLs per size
  const [icons, setIcons] = useState<Partial<Record<FaviconSizeValue, string>>>({})

  const fileInputRef = useRef<HTMLInputElement>(null)

  const textValidation = useMemo(() => validateTextGlyph(glyphInput), [glyphInput])
  const bgValidation = useMemo(
    () =>
      mode === 'text'
        ? normalizeHexColor(bgColor, false)
        : normalizeHexColor(useTransparentBg ? 'transparent' : imageBgColor, true),
    [mode, bgColor, useTransparentBg, imageBgColor]
  )
  const textColorValidation = useMemo(
    () => normalizeHexColor(textColor, false),
    [textColor]
  )

  const inputError = useMemo(() => {
    if (mode === 'text') {
      if (isFaviconError(textValidation)) {
        return textValidation.code === 'EMPTY_TEXT'
          ? ui.errors.emptyText
          : ui.errors.textTooLong
      }
      if (isFaviconError(bgValidation) || isFaviconError(textColorValidation)) {
        return ui.errors.invalidColor
      }
      return ''
    }
    if (imageError) return imageError
    if (isFaviconError(bgValidation)) return ui.errors.invalidColor
    return ''
  }, [mode, textValidation, bgValidation, textColorValidation, imageError, ui.errors])

  const renderAllSizes = useCallback(() => {
    if (mode === 'text') {
      if (!textValidation.ok || !bgValidation.ok || !textColorValidation.ok) {
        setIcons({})
        return
      }
      const nextIcons: Partial<Record<FaviconSizeValue, string>> = {}
      const glyph = textValidation.text
      const isTwoChars = textValidation.graphemeCount >= 2

      for (const spec of FAVICON_SIZES) {
        const size = spec.size
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) continue

        const radiusPx = (size * borderRadiusPercent) / 100
        ctx.save()
        drawRoundedRectPath(ctx, 0, 0, size, size, radiusPx)
        ctx.clip()

        ctx.fillStyle = bgValidation.value
        ctx.fillRect(0, 0, size, size)

        const safeSize = size * (1 - (paddingPercent * 2) / 100)
        const fontSize = Math.max(8, Math.round(safeSize * (isTwoChars ? 0.56 : 0.72)))
        ctx.fillStyle = textColorValidation.value
        ctx.font = `${fontWeight} ${fontSize}px ${FONT_FAMILIES[fontFamily]}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(glyph, size / 2, size / 2 + size * 0.03)
        ctx.restore()

        nextIcons[size] = canvas.toDataURL('image/png')
      }
      setIcons(nextIcons)
      return
    }

    if (!sourceImage || !bgValidation.ok) {
      setIcons({})
      return
    }

    const srcW = sourceImage.naturalWidth || sourceImage.width
    const srcH = sourceImage.naturalHeight || sourceImage.height
    const nextIcons: Partial<Record<FaviconSizeValue, string>> = {}

    for (const spec of FAVICON_SIZES) {
      const rect = computeSquareDrawRect({
        sourceWidth: srcW,
        sourceHeight: srcH,
        targetSize: spec.size,
        fitMode,
        paddingPercent,
        borderRadiusPercent,
      })
      if (!rect.ok) continue

      const canvas = document.createElement('canvas')
      canvas.width = spec.size
      canvas.height = spec.size
      const ctx = canvas.getContext('2d')
      if (!ctx) continue

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'

      ctx.save()
      drawRoundedRectPath(ctx, 0, 0, spec.size, spec.size, rect.borderRadiusPx)
      ctx.clip()

      if (bgValidation.value !== 'transparent') {
        ctx.fillStyle = bgValidation.value
        ctx.fillRect(0, 0, spec.size, spec.size)
      }

      ctx.drawImage(
        sourceImage,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        rect.dx,
        rect.dy,
        rect.dw,
        rect.dh
      )
      ctx.restore()

      nextIcons[spec.size] = canvas.toDataURL('image/png')
    }
    setIcons(nextIcons)
  }, [
    mode,
    textValidation,
    bgValidation,
    textColorValidation,
    fontFamily,
    fontWeight,
    paddingPercent,
    borderRadiusPercent,
    sourceImage,
    fitMode,
  ])

  useEffect(() => {
    renderAllSizes()
  }, [renderAllSizes])

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|svg|gif|bmp|ico)$/i.test(file.name)) {
        setImageError(ui.errors.invalidImageFile)
        return
      }
      setImageError('')
      const reader = new FileReader()
      reader.onload = e => {
        const dataUrl = e.target?.result
        if (typeof dataUrl !== 'string') {
          setImageError(ui.errors.imageLoadFailed)
          return
        }
        const img = new Image()
        img.onload = () => {
          setSourceImage(img)
          setSourceMeta({
            name: file.name,
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
          })
          setMode('image')
        }
        img.onerror = () => {
          setImageError(ui.errors.imageLoadFailed)
        }
        img.src = dataUrl
      }
      reader.onerror = () => {
        setImageError(ui.errors.imageLoadFailed)
      }
      reader.readAsDataURL(file)
    },
    [ui.errors.invalidImageFile, ui.errors.imageLoadFailed]
  )

  const applyPreset = (preset: FaviconPreset) => {
    setMode('text')
    setGlyphInput(preset.text)
    setBgColor(preset.bgColor)
    setTextColor(preset.textColor)
    setBorderRadiusPercent(preset.borderRadiusPercent)
    setPaddingPercent(preset.paddingPercent)
    setFontWeight(preset.fontWeight)
    setAppName(preset.appName)
    setThemeColor(preset.bgColor)
    setImageError('')
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
    setFontFamily('sans')
    setSourceImage(null)
    setSourceMeta(null)
    setFitMode('cover')
    setUseTransparentBg(true)
    setImageBgColor('#FFFFFF')
    setPathPrefix('/')
    setManifestBgColor('#FFFFFF')
    setIncludeIco(true)
    setIncludeManifest(true)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const downloadPng = (size: FaviconSizeValue, filename: string) => {
    const url = icons[size]
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
  }

  const downloadIco = () => {
    const icoSpecs = FAVICON_SIZES.filter(s => s.includeInIco)
    const frames = icoSpecs
      .map(s => {
        const url = icons[s.size]
        if (!url) return null
        return { size: s.size, pngBytes: dataUrlToUint8Array(url) }
      })
      .filter((f): f is { size: FaviconSizeValue; pngBytes: Uint8Array } => f !== null)

    const icoRes = buildIcoFromPngs(frames)
    if (isFaviconError(icoRes)) return
    const blob = new Blob([icoRes.bytes.slice().buffer], { type: 'image/x-icon' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'favicon.ico'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const htmlResult = useMemo(
    () =>
      generateFaviconHtml({
        pathPrefix,
        themeColor,
        includeIco,
        includeManifest,
      }),
    [pathPrefix, themeColor, includeIco, includeManifest]
  )

  const manifestResult = useMemo(
    () =>
      generateWebManifest({
        appName,
        pathPrefix,
        themeColor,
        backgroundColor: manifestBgColor,
      }),
    [appName, pathPrefix, themeColor, manifestBgColor]
  )

  const codeError = useMemo(() => {
    const err = isFaviconError(htmlResult)
      ? htmlResult
      : isFaviconError(manifestResult)
        ? manifestResult
        : null
    if (!err) return ''
    switch (err.code) {
      case 'INVALID_PATH_PREFIX':
        return ui.errors.invalidPathPrefix
      case 'INVALID_COLOR':
        return ui.errors.invalidColor
      case 'INVALID_APP_NAME':
        return ui.errors.invalidAppName
      default:
        return err.message
    }
  }, [htmlResult, manifestResult, ui.errors])

  const downloadManifestFile = () => {
    if (!manifestResult.ok) return
    const blob = new Blob([manifestResult.json], { type: 'application/manifest+json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'site.webmanifest'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const hasIcons = Boolean(icons[16] && icons[32] && icons[512])

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top bar: Mode switch + Presets + Reset */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={
                mode === 'text'
                  ? 'btn-primary btn-sm inline-flex items-center gap-1.5'
                  : 'btn-secondary btn-sm inline-flex items-center gap-1.5'
              }
            >
              <TypeIcon className="w-4 h-4" />
              <span>{ui.modeText}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('image')}
              className={
                mode === 'image'
                  ? 'btn-primary btn-sm inline-flex items-center gap-1.5'
                  : 'btn-secondary btn-sm inline-flex items-center gap-1.5'
              }
            >
              <ImageIcon className="w-4 h-4" />
              <span>{ui.modeImage}</span>
            </button>

            <span className="hidden sm:inline-block h-5 w-px bg-gray-200 dark:bg-gray-800 mx-1" />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1 mr-0.5">
                <Sparkles className="w-3.5 h-3.5" />
                {ui.presetsLabel}:
              </span>
              {FAVICON_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="btn-ghost btn-sm text-xs border border-gray-200 dark:border-gray-800 inline-flex items-center gap-1.5"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-sm inline-flex items-center justify-center text-[9px] font-bold"
                    style={{ backgroundColor: preset.bgColor, color: preset.textColor }}
                  >
                    {preset.text.slice(0, 1)}
                  </span>
                  <span>{preset.labels[lang]}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{ui.reset}</span>
          </button>
        </div>

        {/* Configuration + Live Browser Tab Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Source Config */}
          <div className="lg:col-span-7 card p-5 flex flex-col gap-5">
            {mode === 'text' ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      {ui.textLabel}
                    </span>
                    <input
                      type="text"
                      value={glyphInput}
                      onChange={e => setGlyphInput(e.target.value)}
                      placeholder={ui.textPlaceholder}
                      className="input text-base font-semibold"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                        {ui.fontFamilyLabel}
                      </span>
                      <select
                        value={fontFamily}
                        onChange={e => setFontFamily(e.target.value as FontFamilyKey)}
                        className="input text-sm"
                      >
                        <option value="sans">Sans-serif</option>
                        <option value="serif">Serif</option>
                        <option value="mono">Monospace</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                        {ui.fontWeightLabel}
                      </span>
                      <select
                        value={fontWeight}
                        onChange={e => setFontWeight(e.target.value as '600' | '700' | '800')}
                        className="input text-sm"
                      >
                        <option value="600">600</option>
                        <option value="700">700</option>
                        <option value="800">800</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      {ui.bgColorLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={bgValidation.ok ? bgValidation.value : '#2563EB'}
                        onChange={e => {
                          setBgColor(e.target.value.toUpperCase())
                          setThemeColor(e.target.value.toUpperCase())
                        }}
                        className="w-10 h-9 rounded border border-gray-200 dark:border-gray-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={bgColor}
                        onChange={e => setBgColor(e.target.value)}
                        className="input font-mono text-sm flex-1"
                        placeholder="#2563EB"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_BG_COLORS.map(hex => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setBgColor(hex)
                            setThemeColor(hex)
                            if (hex === '#FFFFFF') setTextColor('#0F172A')
                          }}
                          title={hex}
                          className="w-5 h-5 rounded-full border border-gray-300 dark:border-gray-600 transition-transform hover:scale-110"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      {ui.textColorLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={textColorValidation.ok ? textColorValidation.value : '#FFFFFF'}
                        onChange={e => setTextColor(e.target.value.toUpperCase())}
                        className="w-10 h-9 rounded border border-gray-200 dark:border-gray-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={textColor}
                        onChange={e => setTextColor(e.target.value)}
                        className="input font-mono text-sm flex-1"
                        placeholder="#FFFFFF"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files?.[0]
                    if (f) handleFile(f)
                  }}
                  className="hidden"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => {
                    e.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={e => {
                    e.preventDefault()
                    setIsDragging(false)
                    const f = e.dataTransfer.files?.[0]
                    if (f) handleFile(f)
                  }}
                  className={`p-6 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30'
                      : 'border-gray-300 dark:border-gray-700 hover:border-brand-500'
                  }`}
                >
                  <div className="p-3 bg-brand-50 dark:bg-brand-950/40 rounded-full text-brand-600 dark:text-brand-400">
                    <Upload className="w-6 h-6" />
                  </div>
                  <span className="font-semibold text-sm text-center">
                    {sourceMeta ? sourceMeta.name : ui.uploadTitle}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 text-center">
                    {sourceMeta
                      ? `${ui.sourceSize}: ${sourceMeta.width} × ${sourceMeta.height} px`
                      : ui.uploadHint}
                  </span>
                  {sourceMeta && (
                    <span className="mt-1 text-xs font-medium text-brand-600 dark:text-brand-400">
                      {ui.replaceImage}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                      {ui.fitModeLabel}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFitMode('cover')}
                        className={
                          fitMode === 'cover'
                            ? 'btn-primary btn-sm text-xs'
                            : 'btn-secondary btn-sm text-xs'
                        }
                      >
                        {ui.fitCover}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFitMode('contain')}
                        className={
                          fitMode === 'contain'
                            ? 'btn-primary btn-sm text-xs'
                            : 'btn-secondary btn-sm text-xs'
                        }
                      >
                        {ui.fitContain}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                        {ui.bgColorLabel}
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useTransparentBg}
                          onChange={e => setUseTransparentBg(e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        {ui.transparentBg}
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        disabled={useTransparentBg}
                        value={
                          normalizeHexColor(imageBgColor).ok
                            ? (normalizeHexColor(imageBgColor) as { ok: true; value: string }).value
                            : '#FFFFFF'
                        }
                        onChange={e => setImageBgColor(e.target.value.toUpperCase())}
                        className="w-10 h-9 rounded border border-gray-200 dark:border-gray-700 cursor-pointer disabled:opacity-40"
                      />
                      <input
                        type="text"
                        disabled={useTransparentBg}
                        value={useTransparentBg ? 'transparent' : imageBgColor}
                        onChange={e => setImageBgColor(e.target.value)}
                        className="input font-mono text-sm flex-1 disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Shared sliders: Safe-area padding & Corner radius */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-600 dark:text-gray-300">
                    {ui.paddingLabel}
                  </span>
                  <span className="font-mono text-gray-500">{paddingPercent}%</span>
                </div>
                <input
                  type="range"
                  min={MIN_PADDING_PERCENT}
                  max={MAX_PADDING_PERCENT}
                  value={paddingPercent}
                  onChange={e => setPaddingPercent(Number(e.target.value))}
                  className="accent-brand-600"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gray-600 dark:text-gray-300">
                    {ui.radiusLabel}
                  </span>
                  <span className="font-mono text-gray-500">{borderRadiusPercent}%</span>
                </div>
                <input
                  type="range"
                  min={MIN_BORDER_RADIUS_PERCENT}
                  max={MAX_BORDER_RADIUS_PERCENT}
                  value={borderRadiusPercent}
                  onChange={e => setBorderRadiusPercent(Number(e.target.value))}
                  className="accent-brand-600"
                />
              </label>
            </div>

            {inputError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{inputError}</span>
              </div>
            )}
          </div>

          {/* Right: Live Browser Tab & Large Preview */}
          <div className="lg:col-span-5 card p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{ui.tabPreviewTitle}</span>
                <span className="text-xs font-mono text-gray-400">16px · 180px</span>
              </div>

              {/* Light & Dark Browser Tab Mockups */}
              <div className="flex flex-col gap-2.5">
                <div className="rounded-xl border border-gray-200 bg-gray-100 p-2.5">
                  <div className="text-[11px] text-gray-500 mb-1.5">{ui.tabLight}</div>
                  <div className="inline-flex items-center gap-2 bg-white text-gray-800 px-3 py-1.5 rounded-t-lg border border-b-0 border-gray-200 shadow-sm max-w-full">
                    {icons[16] ? (
                      <img src={icons[16]} alt="16x16" className="w-4 h-4 flex-shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded bg-gray-200 inline-block flex-shrink-0" />
                    )}
                    <span className="text-xs font-medium truncate max-w-[180px]">
                      {appName || 'DevToolBox'}
                    </span>
                    <span className="text-gray-400 text-xs ml-2">×</span>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-800 bg-gray-950 p-2.5">
                  <div className="text-[11px] text-gray-400 mb-1.5">{ui.tabDark}</div>
                  <div className="inline-flex items-center gap-2 bg-gray-800 text-gray-100 px-3 py-1.5 rounded-t-lg border border-b-0 border-gray-700 max-w-full">
                    {icons[16] ? (
                      <img src={icons[16]} alt="16x16 dark" className="w-4 h-4 flex-shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded bg-gray-700 inline-block flex-shrink-0" />
                    )}
                    <span className="text-xs font-medium truncate max-w-[180px]">
                      {appName || 'DevToolBox'}
                    </span>
                    <span className="text-gray-500 text-xs ml-2">×</span>
                  </div>
                </div>
              </div>

              {/* Hero 180px preview */}
              <div className="flex items-center gap-4 pt-1">
                <div
                  className="w-20 h-20 rounded-2xl border border-gray-200 dark:border-gray-800 flex items-center justify-center p-2 flex-shrink-0"
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                    backgroundSize: '12px 12px',
                    backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
                  }}
                >
                  {icons[180] ? (
                    <img
                      src={icons[180]}
                      alt="180x180 preview"
                      className="w-16 h-16 object-contain"
                    />
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </div>
                <div className="flex flex-col gap-2 flex-1 min-w-0">
                  <button
                    type="button"
                    disabled={!hasIcons}
                    onClick={downloadIco}
                    className="btn-primary btn-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadIco}</span>
                  </button>
                  <p className="text-xs text-gray-500 dark:text-gray-400 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                    <span>{ui.privacyNote}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* All 6 Sizes Preview & Individual Download Grid */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{ui.previewSectionTitle}</h2>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              16 · 32 · 48 · 180 · 192 · 512 px
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FAVICON_SIZES.map(spec => {
              const previewDisplayPx = Math.min(spec.size, 72)
              return (
                <div
                  key={spec.size}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex flex-col justify-between gap-3 bg-gray-50/70 dark:bg-gray-900/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-mono font-bold">
                          {spec.size} × {spec.size}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-medium">
                          {ui.categoryLabels[spec.category]}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-gray-700 dark:text-gray-200 mt-1">
                        {spec.labels[lang]}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-gray-400 truncate">
                      {spec.filename}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div
                      className="w-20 h-20 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center flex-shrink-0"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                        backgroundSize: '10px 10px',
                        backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
                      }}
                    >
                      {icons[spec.size] ? (
                        <img
                          src={icons[spec.size]}
                          alt={`${spec.size}x${spec.size}`}
                          style={{
                            width: previewDisplayPx,
                            height: previewDisplayPx,
                            imageRendering: spec.size <= 32 ? 'pixelated' : 'auto',
                          }}
                        />
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      {spec.usages[lang]}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!icons[spec.size]}
                    onClick={() => downloadPng(spec.size, spec.filename)}
                    className="btn-secondary btn-sm text-xs w-full inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {ui.downloadPng} ({spec.filename})
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* HTML & site.webmanifest Generator */}
        <div className="card p-5 flex flex-col gap-5">
          <h2 className="text-base font-semibold">{ui.codeSectionTitle}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {ui.pathPrefixLabel}
              </span>
              <input
                type="text"
                value={pathPrefix}
                onChange={e => setPathPrefix(e.target.value)}
                placeholder="/"
                className="input font-mono text-sm"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {ui.appNameLabel}
              </span>
              <input
                type="text"
                value={appName}
                onChange={e => setAppName(e.target.value)}
                placeholder="DevToolBox"
                className="input text-sm"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {ui.themeColorLabel}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={
                    normalizeHexColor(themeColor).ok
                      ? (normalizeHexColor(themeColor) as { ok: true; value: string }).value
                      : '#2563EB'
                  }
                  onChange={e => setThemeColor(e.target.value.toUpperCase())}
                  className="w-9 h-9 rounded border border-gray-200 dark:border-gray-700 cursor-pointer"
                />
                <input
                  type="text"
                  value={themeColor}
                  onChange={e => setThemeColor(e.target.value)}
                  className="input font-mono text-sm flex-1"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {ui.manifestBgLabel}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={
                    normalizeHexColor(manifestBgColor).ok
                      ? (normalizeHexColor(manifestBgColor) as { ok: true; value: string }).value
                      : '#FFFFFF'
                  }
                  onChange={e => setManifestBgColor(e.target.value.toUpperCase())}
                  className="w-9 h-9 rounded border border-gray-200 dark:border-gray-700 cursor-pointer"
                />
                <input
                  type="text"
                  value={manifestBgColor}
                  onChange={e => setManifestBgColor(e.target.value)}
                  className="input font-mono text-sm flex-1"
                />
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-300">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeIco}
                onChange={e => setIncludeIco(e.target.checked)}
                className="rounded border-gray-300"
              />
              {ui.includeIcoLabel}
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeManifest}
                onChange={e => setIncludeManifest(e.target.checked)}
                className="rounded border-gray-300"
              />
              {ui.includeManifestLabel}
            </label>
          </div>

          {codeError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{codeError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 inline-flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5" />
                  {ui.htmlSnippetTitle}
                </span>
                <CopyButton text={htmlResult.ok ? htmlResult.html : ''} />
              </div>
              <textarea
                value={htmlResult.ok ? htmlResult.html : ''}
                readOnly
                rows={8}
                className="editor-area text-xs font-mono resize-none"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 inline-flex items-center gap-1.5">
                  <FileJson2 className="w-3.5 h-3.5" />
                  {ui.manifestTitle}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!manifestResult.ok}
                    onClick={downloadManifestFile}
                    className="btn-ghost btn-sm text-xs inline-flex items-center gap-1 disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadManifest}</span>
                  </button>
                  <CopyButton text={manifestResult.ok ? manifestResult.json : ''} />
                </div>
              </div>
              <textarea
                value={manifestResult.ok ? manifestResult.json : ''}
                readOnly
                rows={8}
                className="editor-area text-xs font-mono resize-none"
              />
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
