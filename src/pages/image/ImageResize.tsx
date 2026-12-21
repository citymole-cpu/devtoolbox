import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  Upload,
  Download,
  Maximize2,
  Lock,
  Unlock,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react'
import ToolPage from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  IMAGE_RESIZE_PRESETS,
  MAX_DIMENSION,
  MAX_PERCENT,
  MAX_QUALITY,
  MAX_TOTAL_PIXELS,
  MIN_DIMENSION,
  MIN_PERCENT,
  MIN_QUALITY,
  OUTPUT_FORMATS,
  QUICK_PERCENTAGES,
  applyPresetDimensions,
  buildOutputFilename,
  buildResizeSummary,
  computeDimensionsFromHeight,
  computeDimensionsFromPercent,
  computeDimensionsFromWidth,
  computeSizeDeltaPercent,
  formatAspectRatio,
  formatFileSize,
  validateTargetDimensions,
  type ImageResizePreset,
  type OutputImageFormat,
  type PresetFitMode,
  type ResizeValidationErrorCode,
} from '../../lib/imageResizer'

interface OriginalImageInfo {
  width: number
  height: number
  size: number
  name: string
  type: string
}

interface CopyTexts {
  privacyBadge: string
  privacyNote: string
  uploadTitle: string
  uploadSubtitle: string
  dropActive: string
  chooseFile: string
  loadSample: string
  invalidFileError: string
  loadImageError: string
  canvasError: string
  percentSection: string
  percentLabel: string
  dimensionSection: string
  widthLabel: string
  heightLabel: string
  ratioLocked: string
  ratioFree: string
  presetSection: string
  presetFitExact: string
  presetFitContain: string
  presetGroupScreen: string
  presetGroupSocial: string
  presetGroupId: string
  exportSection: string
  pngLossless: string
  qualityLabel: string
  jpegWhiteBgHint: string
  downloadBtn: string
  resetBtn: string
  changeImageBtn: string
  compareTitle: string
  copySummary: string
  originalLabel: string
  targetLabel: string
  scaleLabel: string
  fileSizeLabel: string
  aspectRatioLabel: string
  previewTitle: string
  processingLabel: string
  invalidPreviewHint: string
  errors: Record<ResizeValidationErrorCode, string>
}

const COPY: Record<Language, CopyTexts> = {
  'zh-CN': {
    privacyBadge: '100% 本地处理 · 绝不上传',
    privacyNote: '图片缩放与格式导出均在浏览器本地 Canvas 完成，零网络请求、不保存任何用户图片。',
    uploadTitle: '点击或拖拽图片到此处开始调整尺寸',
    uploadSubtitle: '支持 PNG、JPEG、WebP、GIF、BMP 等常见图片格式',
    dropActive: '松开鼠标即可加载图片',
    chooseFile: '选择本地图片',
    loadSample: '加载示例图片',
    invalidFileError: '请选择有效的图片文件（PNG / JPEG / WebP / GIF / BMP 等）。',
    loadImageError: '图片读取失败，请确认文件未损坏后重试。',
    canvasError: '浏览器 Canvas 渲染失败，请尝试缩小目标尺寸后重试。',
    percentSection: '按百分比缩放',
    percentLabel: '缩放比例 (%)',
    dimensionSection: '目标尺寸 (px)',
    widthLabel: '宽度 (W)',
    heightLabel: '高度 (H)',
    ratioLocked: '锁定宽高比',
    ratioFree: '自由比例',
    presetSection: '常见尺寸预设',
    presetFitExact: '精确尺寸',
    presetFitContain: '等比适配',
    presetGroupScreen: '屏幕 / 网页',
    presetGroupSocial: '头像 / 社媒',
    presetGroupId: '证件照常用像素',
    exportSection: '导出格式与质量',
    pngLossless: 'PNG 无损',
    qualityLabel: '压缩质量',
    jpegWhiteBgHint: '导出 JPEG 时透明背景将自动填充白色。',
    downloadBtn: '下载调整后图片',
    resetBtn: '重置为原图尺寸',
    changeImageBtn: '更换图片',
    compareTitle: '原图与目标尺寸对照',
    copySummary: '复制参数',
    originalLabel: '原图',
    targetLabel: '调整后',
    scaleLabel: '缩放比例',
    fileSizeLabel: '文件体积',
    aspectRatioLabel: '宽高比',
    previewTitle: '缩放后实时预览',
    processingLabel: '正在本地渲染...',
    invalidPreviewHint: '请输入有效的目标宽高或缩放比例以生成预览',
    errors: {
      INVALID_SOURCE: '原图尺寸无效，请重新选择图片。',
      INVALID_NUMBER: '请输入有效的数字，不能包含字母、符号或留空。',
      NON_POSITIVE: `尺寸与百分比必须大于 0（最小 ${MIN_DIMENSION} px）。`,
      TOO_LARGE: `单边尺寸超出上限，最大支持 ${MAX_DIMENSION} px。`,
      PIXELS_EXCEEDED: `总像素超出浏览器安全上限（最大 ${(MAX_TOTAL_PIXELS / 1_000_000).toFixed(0)} MP）。`,
      PERCENT_OUT_OF_RANGE: `缩放百分比需在 ${MIN_PERCENT}% 到 ${MAX_PERCENT}% 之间。`,
      INVALID_QUALITY: `压缩质量需在 ${MIN_QUALITY}% 到 ${MAX_QUALITY}% 之间。`,
    },
  },
  'en-US': {
    privacyBadge: '100% Local · Never Uploaded',
    privacyNote: 'All resizing and format conversion run locally via browser Canvas — zero network requests, nothing saved.',
    uploadTitle: 'Click or drag & drop an image to resize',
    uploadSubtitle: 'Supports PNG, JPEG, WebP, GIF, BMP and more',
    dropActive: 'Drop image here to load',
    chooseFile: 'Choose Image',
    loadSample: 'Try Sample Image',
    invalidFileError: 'Please choose a valid image file (PNG, JPEG, WebP, GIF, BMP, etc.).',
    loadImageError: 'Failed to decode the image. Please verify the file is not corrupted.',
    canvasError: 'Browser Canvas rendering failed. Try a smaller target dimension.',
    percentSection: 'Scale by Percentage',
    percentLabel: 'Scale (%)',
    dimensionSection: 'Target Dimensions (px)',
    widthLabel: 'Width (W)',
    heightLabel: 'Height (H)',
    ratioLocked: 'Aspect Locked',
    ratioFree: 'Free Ratio',
    presetSection: 'Common Size Presets',
    presetFitExact: 'Exact Size',
    presetFitContain: 'Fit Aspect',
    presetGroupScreen: 'Screen / Web',
    presetGroupSocial: 'Avatar / Social',
    presetGroupId: 'ID Photo (300 DPI)',
    exportSection: 'Export Format & Quality',
    pngLossless: 'PNG Lossless',
    qualityLabel: 'Quality',
    jpegWhiteBgHint: 'Transparent areas are automatically filled with white when exporting JPEG.',
    downloadBtn: 'Download Resized Image',
    resetBtn: 'Reset to Original',
    changeImageBtn: 'Change Image',
    compareTitle: 'Original vs. Resized Comparison',
    copySummary: 'Copy Info',
    originalLabel: 'Original',
    targetLabel: 'Resized',
    scaleLabel: 'Scale',
    fileSizeLabel: 'File Size',
    aspectRatioLabel: 'Aspect Ratio',
    previewTitle: 'Live Resized Preview',
    processingLabel: 'Rendering locally...',
    invalidPreviewHint: 'Enter valid dimensions or scale percentage to preview',
    errors: {
      INVALID_SOURCE: 'Invalid source image dimensions. Please reload the image.',
      INVALID_NUMBER: 'Please enter a valid number without letters or empty values.',
      NON_POSITIVE: `Dimensions and percentage must be greater than 0 (min ${MIN_DIMENSION} px).`,
      TOO_LARGE: `Dimension exceeds the maximum supported limit of ${MAX_DIMENSION} px.`,
      PIXELS_EXCEEDED: `Total pixel count exceeds the safe browser limit (${(MAX_TOTAL_PIXELS / 1_000_000).toFixed(0)} MP).`,
      PERCENT_OUT_OF_RANGE: `Scale percentage must be between ${MIN_PERCENT}% and ${MAX_PERCENT}%.`,
      INVALID_QUALITY: `Quality must be between ${MIN_QUALITY}% and ${MAX_QUALITY}%.`,
    },
  },
  'ja-JP': {
    privacyBadge: '100% ローカル処理・アップロードなし',
    privacyNote: '画像のリサイズと形式変換はブラウザ内の Canvas で完結します。外部送信や保存は一切行いません。',
    uploadTitle: 'クリックまたはドラッグ＆ドロップで画像を選択',
    uploadSubtitle: 'PNG・JPEG・WebP・GIF・BMP などに対応',
    dropActive: 'ここにドロップして読み込み',
    chooseFile: '画像を選択',
    loadSample: 'サンプル画像を試す',
    invalidFileError: '有効な画像ファイル（PNG / JPEG / WebP / GIF / BMP など）を選択してください。',
    loadImageError: '画像の読み込みに失敗しました。ファイルが破損していないか確認してください。',
    canvasError: 'Canvas の描画に失敗しました。出力サイズを小さくして再試行してください。',
    percentSection: 'パーセンテージで拡大縮小',
    percentLabel: '拡大縮小率 (%)',
    dimensionSection: '出力サイズ (px)',
    widthLabel: '幅 (W)',
    heightLabel: '高さ (H)',
    ratioLocked: '縦横比を固定',
    ratioFree: '自由比率',
    presetSection: 'よく使うサイズプリセット',
    presetFitExact: '指定サイズ',
    presetFitContain: '縦横比維持',
    presetGroupScreen: '画面・Web',
    presetGroupSocial: 'アイコン・SNS',
    presetGroupId: '証明写真 (300 DPI)',
    exportSection: '出力形式と品質',
    pngLossless: 'PNG 可逆',
    qualityLabel: '画質',
    jpegWhiteBgHint: 'JPEG 出力時、透過部分は自動的に白背景で塗りつぶされます。',
    downloadBtn: 'リサイズ画像をダウンロード',
    resetBtn: '元のサイズに戻す',
    changeImageBtn: '別の画像を選択',
    compareTitle: '元画像と出力サイズの比較',
    copySummary: '情報をコピー',
    originalLabel: '元画像',
    targetLabel: '出力後',
    scaleLabel: '倍率',
    fileSizeLabel: 'ファイルサイズ',
    aspectRatioLabel: '縦横比',
    previewTitle: 'リサイズ結果プレビュー',
    processingLabel: 'ローカルで描画中...',
    invalidPreviewHint: '有効な幅・高さまたは倍率を入力するとプレビューが表示されます',
    errors: {
      INVALID_SOURCE: '元画像のサイズが無効です。画像を再選択してください。',
      INVALID_NUMBER: '有効な数値を入力してください（空欄や文字は不可）。',
      NON_POSITIVE: `サイズと倍率は 0 より大きい値を指定してください（最小 ${MIN_DIMENSION} px）。`,
      TOO_LARGE: `1辺の上限は ${MAX_DIMENSION} px です。`,
      PIXELS_EXCEEDED: `総ピクセル数がブラウザの安全上限（${(MAX_TOTAL_PIXELS / 1_000_000).toFixed(0)} MP）を超えています。`,
      PERCENT_OUT_OF_RANGE: `倍率は ${MIN_PERCENT}% 〜 ${MAX_PERCENT}% の範囲で指定してください。`,
      INVALID_QUALITY: `画質は ${MIN_QUALITY}% 〜 ${MAX_QUALITY}% の範囲で指定してください。`,
    },
  },
}

function createSampleImageBlob(): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 1000
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      reject(new Error('Canvas context unavailable'))
      return
    }

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
    grad.addColorStop(0, '#0f172a')
    grad.addColorStop(0.5, '#1d4ed8')
    grad.addColorStop(1, '#06b6d4')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Subtle geometric grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.lineWidth = 2
    for (let x = 0; x <= canvas.width; x += 100) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
      ctx.stroke()
    }
    for (let y = 0; y <= canvas.height; y += 100) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(canvas.width, y)
      ctx.stroke()
    }

    // Center card & rings
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.beginPath()
    ctx.arc(420, 500, 220, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)'
    ctx.beginPath()
    ctx.arc(1180, 380, 170, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 64px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('DevToolBox Sample Image', canvas.width / 2, 460)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.font = '500 36px JetBrains Mono, monospace'
    ctx.fillText('1600 × 1000 px · 16:10 · Local Canvas', canvas.width / 2, 540)

    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to generate sample PNG'))
    }, 'image/png')
  })
}

export default function ImageResize() {
  const { language } = useI18n()
  const copy = COPY[language] ?? COPY['zh-CN']

  const [origInfo, setOrigInfo] = useState<OriginalImageInfo | null>(null)
  const [widthInput, setWidthInput] = useState<string>('')
  const [heightInput, setHeightInput] = useState<string>('')
  const [percentInput, setPercentInput] = useState<string>('100')
  const [validWidth, setValidWidth] = useState<number>(0)
  const [validHeight, setValidHeight] = useState<number>(0)
  const [lockRatio, setLockRatio] = useState<boolean>(true)
  const [presetFitMode, setPresetFitMode] = useState<PresetFitMode>('exact')
  const [format, setFormat] = useState<OutputImageFormat>('image/png')
  const [quality, setQuality] = useState<number>(90)
  const [resizedUrl, setResizedUrl] = useState<string | null>(null)
  const [resizedSize, setResizedSize] = useState<number>(0)
  const [isProcessing, setIsProcessing] = useState<boolean>(false)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const imgElementRef = useRef<HTMLImageElement | null>(null)
  const sourceObjectUrlRef = useRef<string | null>(null)
  const resizedObjectUrlRef = useRef<string | null>(null)

  const revokeSourceUrl = useCallback(() => {
    if (sourceObjectUrlRef.current) {
      URL.revokeObjectURL(sourceObjectUrlRef.current)
      sourceObjectUrlRef.current = null
    }
  }, [])

  const revokeResizedUrl = useCallback(() => {
    if (resizedObjectUrlRef.current) {
      URL.revokeObjectURL(resizedObjectUrlRef.current)
      resizedObjectUrlRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      revokeSourceUrl()
      revokeResizedUrl()
    }
  }, [revokeSourceUrl, revokeResizedUrl])

  const loadImageFromBlob = useCallback(
    (blob: Blob, name: string, type: string) => {
      setUploadError(null)
      setErrorMsg(null)
      const url = URL.createObjectURL(blob)
      const img = new Image()
      img.onload = () => {
        revokeSourceUrl()
        sourceObjectUrlRef.current = url
        imgElementRef.current = img
        const w = img.naturalWidth
        const h = img.naturalHeight
        setOrigInfo({
          width: w,
          height: h,
          size: blob.size,
          name,
          type,
        })
        setWidthInput(String(w))
        setHeightInput(String(h))
        setPercentInput('100')
        setValidWidth(w)
        setValidHeight(h)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        setUploadError(copy.loadImageError)
      }
      img.src = url
    },
    [copy.loadImageError, revokeSourceUrl],
  )

  const handleFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return
      if (!file.type.startsWith('image/')) {
        setUploadError(copy.invalidFileError)
        return
      }
      loadImageFromBlob(file, file.name, file.type)
    },
    [copy.invalidFileError, loadImageFromBlob],
  )

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0])
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleLoadSample = async () => {
    try {
      const blob = await createSampleImageBlob()
      loadImageFromBlob(blob, 'sample-1600x1000.png', 'image/png')
    } catch {
      setUploadError(copy.canvasError)
    }
  }

  const handleWidthInputChange = (raw: string) => {
    setWidthInput(raw)
    if (!origInfo) return
    const res = computeDimensionsFromWidth(origInfo.width, origInfo.height, raw, lockRatio, heightInput)
    if ('code' in res) {
      setErrorMsg(copy.errors[res.code])
      return
    }
    setErrorMsg(null)
    if (lockRatio) {
      setHeightInput(String(res.height))
    }
    setPercentInput(String(res.percentAvg))
    setValidWidth(res.width)
    setValidHeight(res.height)
  }

  const handleHeightInputChange = (raw: string) => {
    setHeightInput(raw)
    if (!origInfo) return
    const res = computeDimensionsFromHeight(origInfo.width, origInfo.height, raw, lockRatio, widthInput)
    if ('code' in res) {
      setErrorMsg(copy.errors[res.code])
      return
    }
    setErrorMsg(null)
    if (lockRatio) {
      setWidthInput(String(res.width))
    }
    setPercentInput(String(res.percentAvg))
    setValidWidth(res.width)
    setValidHeight(res.height)
  }

  const handlePercentInputChange = (raw: string) => {
    setPercentInput(raw)
    if (!origInfo) return
    const res = computeDimensionsFromPercent(origInfo.width, origInfo.height, raw)
    if ('code' in res) {
      setErrorMsg(copy.errors[res.code])
      return
    }
    setErrorMsg(null)
    setWidthInput(String(res.width))
    setHeightInput(String(res.height))
    setValidWidth(res.width)
    setValidHeight(res.height)
  }

  const handleQuickPercent = (pct: number) => {
    if (!origInfo) return
    setPercentInput(String(pct))
    const res = computeDimensionsFromPercent(origInfo.width, origInfo.height, pct)
    if ('code' in res) {
      setErrorMsg(copy.errors[res.code])
      return
    }
    setErrorMsg(null)
    setWidthInput(String(res.width))
    setHeightInput(String(res.height))
    setValidWidth(res.width)
    setValidHeight(res.height)
  }

  const handleApplyPreset = (preset: ImageResizePreset) => {
    if (!origInfo) return
    const res = applyPresetDimensions(
      origInfo.width,
      origInfo.height,
      preset.width,
      preset.height,
      presetFitMode,
    )
    if ('code' in res) {
      setErrorMsg(copy.errors[res.code])
      return
    }
    setErrorMsg(null)
    if (presetFitMode === 'exact') {
      setLockRatio(false)
    }
    setWidthInput(String(res.width))
    setHeightInput(String(res.height))
    setPercentInput(String(res.percentAvg))
    setValidWidth(res.width)
    setValidHeight(res.height)
  }

  const handleToggleLockRatio = () => {
    const nextLocked = !lockRatio
    setLockRatio(nextLocked)
    if (nextLocked && origInfo) {
      const res = computeDimensionsFromWidth(origInfo.width, origInfo.height, widthInput, true, heightInput)
      if (res.ok) {
        setErrorMsg(null)
        setHeightInput(String(res.height))
        setPercentInput(String(res.percentAvg))
        setValidWidth(res.width)
        setValidHeight(res.height)
      }
    }
  }

  const handleReset = () => {
    if (!origInfo) return
    setErrorMsg(null)
    setLockRatio(true)
    setWidthInput(String(origInfo.width))
    setHeightInput(String(origInfo.height))
    setPercentInput('100')
    setValidWidth(origInfo.width)
    setValidHeight(origInfo.height)
    setFormat('image/png')
    setQuality(90)
  }

  const handleClearImage = () => {
    revokeSourceUrl()
    revokeResizedUrl()
    imgElementRef.current = null
    setOrigInfo(null)
    setResizedUrl(null)
    setResizedSize(0)
    setWidthInput('')
    setHeightInput('')
    setPercentInput('100')
    setValidWidth(0)
    setValidHeight(0)
    setErrorMsg(null)
    setUploadError(null)
  }

  // Render resized image via local Canvas
  useEffect(() => {
    if (!imgElementRef.current || !origInfo || errorMsg) return
    const check = validateTargetDimensions(validWidth, validHeight, origInfo.width, origInfo.height)
    if (!check.ok) return

    let cancelled = false
    setIsProcessing(true)

    const timer = setTimeout(() => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = check.width
        canvas.height = check.height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          if (!cancelled) {
            setErrorMsg(copy.canvasError)
            setIsProcessing(false)
          }
          return
        }

        if (format === 'image/jpeg') {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, check.width, check.height)
        }

        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(imgElementRef.current!, 0, 0, check.width, check.height)

        canvas.toBlob(
          (blob) => {
            if (cancelled) return
            if (blob) {
              const nextUrl = URL.createObjectURL(blob)
              revokeResizedUrl()
              resizedObjectUrlRef.current = nextUrl
              setResizedUrl(nextUrl)
              setResizedSize(blob.size)
            } else {
              setErrorMsg(copy.canvasError)
            }
            setIsProcessing(false)
          },
          format,
          format === 'image/png' ? undefined : quality / 100,
        )
      } catch {
        if (!cancelled) {
          setErrorMsg(copy.canvasError)
          setIsProcessing(false)
        }
      }
    }, 120)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [origInfo, validWidth, validHeight, format, quality, errorMsg, copy.canvasError, revokeResizedUrl])

  const handleDownload = () => {
    if (!resizedUrl || !origInfo || errorMsg || isProcessing) return
    const a = document.createElement('a')
    a.href = resizedUrl
    a.download = buildOutputFilename(origInfo.name, validWidth, validHeight, format)
    a.click()
  }

  const sizeDelta = useMemo(() => {
    if (!origInfo || resizedSize <= 0) return null
    return computeSizeDeltaPercent(origInfo.size, resizedSize)
  }, [origInfo, resizedSize])

  const summaryText = useMemo(() => {
    if (!origInfo || validWidth <= 0 || validHeight <= 0 || errorMsg) return ''
    return buildResizeSummary({
      fileName: origInfo.name,
      origWidth: origInfo.width,
      origHeight: origInfo.height,
      origSize: origInfo.size,
      targetWidth: validWidth,
      targetHeight: validHeight,
      targetSize: resizedSize,
      format,
      quality,
    })
  }, [origInfo, validWidth, validHeight, resizedSize, format, quality, errorMsg])

  const presetGroups = useMemo(
    () => [
      {
        key: 'screen' as const,
        label: copy.presetGroupScreen,
        items: IMAGE_RESIZE_PRESETS.filter((p) => p.category === 'screen'),
      },
      {
        key: 'social' as const,
        label: copy.presetGroupSocial,
        items: IMAGE_RESIZE_PRESETS.filter((p) => p.category === 'social'),
      },
      {
        key: 'id-photo' as const,
        label: copy.presetGroupId,
        items: IMAGE_RESIZE_PRESETS.filter((p) => p.category === 'id-photo'),
      },
    ],
    [copy.presetGroupScreen, copy.presetGroupSocial, copy.presetGroupId],
  )

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Local privacy banner */}
        <div className="flex flex-wrap items-center gap-2.5 px-4 py-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300">
          <span className="inline-flex items-center gap-1.5 font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        {/* Hidden shared file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {uploadError && (
          <div
            role="alert"
            className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {!origInfo ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`border-2 border-dashed rounded-2xl p-10 sm:p-14 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                : 'border-gray-300 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-400 bg-gray-50/70 dark:bg-gray-900/50'
            }`}
          >
            <Maximize2 className="w-12 h-12 mx-auto text-gray-400 mb-3" />
            <p className="text-base font-semibold text-gray-800 dark:text-gray-200">
              {isDragging ? copy.dropActive : copy.uploadTitle}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">{copy.uploadSubtitle}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  fileInputRef.current?.click()
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
              >
                <Upload className="w-4 h-4" />
                {copy.chooseFile}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  void handleLoadSample()
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                {copy.loadSample}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left control panel */}
            <div className="lg:col-span-5 space-y-5 bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800">
              {/* Target dimensions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {copy.dimensionSection}
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleLockRatio}
                    className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                      lockRatio
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300'
                        : 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {lockRatio ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    <span>{lockRatio ? copy.ratioLocked : copy.ratioFree}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
                      {copy.widthLabel}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={widthInput}
                      onChange={(e) => handleWidthInputChange(e.target.value)}
                      aria-invalid={Boolean(errorMsg)}
                      className={`w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-950 border rounded-lg focus:outline-none font-mono ${
                        errorMsg
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-gray-200 dark:border-gray-700 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">
                      {copy.heightLabel}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={heightInput}
                      onChange={(e) => handleHeightInputChange(e.target.value)}
                      aria-invalid={Boolean(errorMsg)}
                      className={`w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-950 border rounded-lg focus:outline-none font-mono ${
                        errorMsg
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-gray-200 dark:border-gray-700 focus:border-blue-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Percentage scale */}
              <div className="space-y-2.5 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {copy.percentSection}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-500 dark:text-gray-400">{copy.percentLabel}</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={percentInput}
                      onChange={(e) => handlePercentInputChange(e.target.value)}
                      className="w-20 px-2 py-1 text-xs text-right bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {QUICK_PERCENTAGES.map((pct) => {
                    const active = percentInput === String(pct) && !errorMsg
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleQuickPercent(pct)}
                        className={`px-2 py-1.5 text-xs rounded-lg border font-medium transition-colors ${
                          active
                            ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300'
                            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {pct}%
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Validation error alert */}
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Common presets */}
              <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {copy.presetSection}
                  </span>
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-950 text-xs">
                    <button
                      type="button"
                      onClick={() => setPresetFitMode('exact')}
                      className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                        presetFitMode === 'exact'
                          ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {copy.presetFitExact}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPresetFitMode('contain')}
                      className={`px-2 py-0.5 rounded-md font-medium transition-colors ${
                        presetFitMode === 'contain'
                          ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {copy.presetFitContain}
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {presetGroups.map((group) => (
                    <div key={group.key} className="space-y-1.5">
                      <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                        {group.label}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {group.items.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className="px-2 py-1.5 text-left rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                          >
                            <div className="text-[11px] font-medium text-gray-800 dark:text-gray-200 truncate">
                              {preset.labels[language] ?? preset.labels['zh-CN']}
                            </div>
                            <div className="text-[10px] font-mono text-gray-500 dark:text-gray-400">
                              {preset.width}×{preset.height}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Export format & quality */}
              <div className="space-y-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                <label className="text-sm font-semibold text-gray-800 dark:text-gray-200 block">
                  {copy.exportSection}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {OUTPUT_FORMATS.map((f) => (
                    <button
                      key={f.mime}
                      type="button"
                      onClick={() => setFormat(f.mime)}
                      className={`px-2 py-1.5 text-xs rounded-lg border font-medium transition-colors ${
                        format === f.mime
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-700 dark:text-blue-300'
                          : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {f.mime === 'image/png' ? copy.pngLossless : f.label}
                    </button>
                  ))}
                </div>

                {format !== 'image/png' && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span>{copy.qualityLabel}</span>
                      <span className="font-mono font-medium text-gray-700 dark:text-gray-200">{quality}%</span>
                    </div>
                    <input
                      type="range"
                      min={MIN_QUALITY}
                      max={MAX_QUALITY}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                    {format === 'image/jpeg' && (
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">{copy.jpegWhiteBgHint}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!resizedUrl || isProcessing || Boolean(errorMsg)}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download className="w-4 h-4" />
                  {copy.downloadBtn}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="py-2 px-3 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {copy.resetBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    className="py-2 px-3 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {copy.changeImageBtn}
                  </button>
                </div>
              </div>
            </div>

            {/* Right comparison & preview */}
            <div className="lg:col-span-7 space-y-5">
              {/* Comparison card */}
              <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />
                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">
                      {copy.compareTitle}
                    </span>
                    <span className="text-xs text-gray-400 truncate hidden sm:inline">
                      ({origInfo.name})
                    </span>
                  </div>
                  <CopyButton text={summaryText} label={copy.copySummary} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-950/70 border border-gray-200/70 dark:border-gray-800 space-y-1.5 text-xs">
                    <div className="font-semibold text-gray-500 dark:text-gray-400">{copy.originalLabel}</div>
                    <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                      {origInfo.width} × {origInfo.height} px
                    </div>
                    <div className="flex items-center justify-between text-gray-500 dark:text-gray-400">
                      <span>{copy.aspectRatioLabel}: {formatAspectRatio(origInfo.width, origInfo.height)}</span>
                      <span className="font-mono">{formatFileSize(origInfo.size)}</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/70 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-blue-700 dark:text-blue-300">{copy.targetLabel}</span>
                      {!errorMsg && (
                        <span className="font-mono text-blue-600 dark:text-blue-400">
                          {copy.scaleLabel}: {percentInput}%
                        </span>
                      )}
                    </div>
                    <div className="text-base font-bold font-mono text-blue-700 dark:text-blue-300">
                      {errorMsg ? '—' : `${validWidth} × ${validHeight} px`}
                    </div>
                    <div className="flex items-center justify-between text-blue-700/80 dark:text-blue-300/80">
                      <span>
                        {copy.aspectRatioLabel}: {errorMsg ? '—' : formatAspectRatio(validWidth, validHeight)}
                      </span>
                      <span className="font-mono">
                        {errorMsg || isProcessing ? '—' : formatFileSize(resizedSize)}
                        {!errorMsg && !isProcessing && sizeDelta !== null && (
                          <span className="ml-1">
                            ({sizeDelta > 0 ? `+${sizeDelta}%` : `${sizeDelta}%`})
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Preview box (also accepts drag-and-drop to swap image) */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`bg-gray-100 dark:bg-gray-900/70 p-4 rounded-2xl border flex flex-col items-center justify-center min-h-[380px] relative overflow-hidden transition-colors ${
                  isDragging
                    ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="w-full flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-3">
                  <span className="font-semibold uppercase tracking-wider">{copy.previewTitle}</span>
                  {isProcessing && (
                    <span className="text-blue-600 dark:text-blue-400 font-medium">{copy.processingLabel}</span>
                  )}
                </div>

                {errorMsg ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400 px-6">
                    <AlertCircle className="w-8 h-8 text-red-400 mb-2" />
                    <p>{copy.invalidPreviewHint}</p>
                  </div>
                ) : resizedUrl ? (
                  <div className="flex-1 w-full flex items-center justify-center p-2">
                    <img
                      src={resizedUrl}
                      alt={copy.previewTitle}
                      className="max-h-[420px] max-w-full object-contain rounded-lg shadow-md border border-gray-200 dark:border-gray-700 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:14px_14px] dark:bg-[radial-gradient(#334155_1px,transparent_1px)]"
                    />
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <Maximize2 className="w-10 h-10 text-gray-400 animate-pulse" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
