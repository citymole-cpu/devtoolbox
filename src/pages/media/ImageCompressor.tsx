import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardPaste,
  Columns2,
  Download,
  Eraser,
  FileImage,
  Gauge,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCw,
  SlidersHorizontal,
  SplitSquareHorizontal,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import { formatFileSize, generateId } from '../../lib/utils'
import {
  MAX_IMAGE_FILE_SIZE_BYTES,
  MAX_QUALITY_PERCENT,
  MIN_QUALITY_PERCENT,
  calculateTargetDimensions,
  clampQualityPercent,
  compressImageFile,
  computeCompressionMetrics,
  estimateOutputSizeBytes,
  resolveOutputFormat,
  validateImageFile,
  type ImageCompressResult,
  type ImageValidationErrorCode,
  type OutputImageFormat,
} from '../../lib/imageCompressor'

interface QueueItem {
  id: string
  file: File
  originalUrl: string
  status: 'compressing' | 'done' | 'error'
  result?: ImageCompressResult
  compressedUrl?: string
  errorMsg?: string
}

type CompareMode = 'slider' | 'side-by-side'

interface UiCopy {
  privacyBadge: string
  dropTitle: string
  dropSubtitle: string
  dropOverlay: string
  selectFilesBtn: string
  pasteHint: string
  clearAllBtn: string
  downloadAllBtn: string
  downloadingAll: string
  settingsTitle: string
  outputFormatLabel: string
  formatOptions: Record<OutputImageFormat, string>
  qualityLabel: string
  targetSizeLabel: string
  targetSizeEnable: string
  targetSizePlaceholder: string
  targetSizeHint: string
  targetNotReached: string
  pngQualityNotice: string
  maxWidthLabel: string
  maxHeightLabel: string
  dimensionPlaceholder: string
  dimPresetsLabel: string
  dimPresetOriginal: string
  fillWhiteLabel: string
  fillWhiteHint: string
  autoExifLabel: string
  autoExifHint: string
  summaryFiles: string
  summaryOriginal: string
  summaryCompressed: string
  summarySaved: string
  summaryRatio: string
  estimatedBadge: string
  compareTitle: string
  compareSlider: string
  compareSideBySide: string
  originalLabel: string
  compressedLabel: string
  sliderInstruction: string
  queueTitle: string
  statusCompressing: string
  statusDone: string
  statusError: string
  exifBadge: string
  usedQualityLabel: string
  downloadOneBtn: string
  removeOneBtn: string
  addMoreBtn: string
  emptyPreview: string
  validationErrors: Record<ImageValidationErrorCode, string>
  compressFailed: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    privacyBadge: '100% 浏览器本地 Canvas 压缩，图片不上传任何服务器',
    dropTitle: '点击选择、拖拽或 Ctrl+V 粘贴图片（支持批量多张）',
    dropSubtitle: '支持 JPG / PNG / WebP / GIF / BMP / AVIF，单张不超过 20 MB',
    dropOverlay: '松开鼠标以导入图片进行本地压缩',
    selectFilesBtn: '选择图片',
    pasteHint: '支持直接 Ctrl+V / Cmd+V 粘贴剪贴板截图',
    clearAllBtn: '清空列表',
    downloadAllBtn: '全部逐张下载',
    downloadingAll: '正在依次下载...',
    settingsTitle: '压缩与尺寸设置',
    outputFormatLabel: '输出格式',
    formatOptions: {
      auto: '自动（保持原格式）',
      webp: 'WebP（体积最小）',
      jpeg: 'JPEG（通用兼容）',
      png: 'PNG（无损透明）',
    },
    qualityLabel: '压缩质量',
    targetSizeLabel: '按目标体积自动调质',
    targetSizeEnable: '启用目标上限 (KB)',
    targetSizePlaceholder: '例如 200',
    targetSizeHint: '自动二分查找不超过目标体积的最高画质（10–100%）',
    targetNotReached: '即使降至最低质量 10% 仍超出目标体积，建议缩小最大宽高或切换为 WebP/JPEG。',
    pngQualityNotice: 'PNG 为无损格式，质量滑块与按体积调质不会直接减小 PNG 字节，建议改选 WebP / JPEG 或限制最大宽高。',
    maxWidthLabel: '最大宽度 (px)',
    maxHeightLabel: '最大高度 (px)',
    dimensionPlaceholder: '不限制',
    dimPresetsLabel: '快捷尺寸',
    dimPresetOriginal: '原尺寸',
    fillWhiteLabel: '透明背景填充白色',
    fillWhiteHint: 'PNG/WebP 转 JPEG 必填白底；转 WebP 时可选填白底',
    autoExifLabel: '读取 EXIF 方向自动旋转',
    autoExifHint: '自动修正手机竖拍照片横躺问题',
    summaryFiles: '已加载图片',
    summaryOriginal: '原始总体积',
    summaryCompressed: '压缩后总体积',
    summarySaved: '共节省空间',
    summaryRatio: '综合压缩率',
    estimatedBadge: '参考估算',
    compareTitle: '压缩前后对比预览',
    compareSlider: '滑块对比',
    compareSideBySide: '并排对比',
    originalLabel: '原图',
    compressedLabel: '压缩后',
    sliderInstruction: '拖动滑块对比原图与压缩后画质细节',
    queueTitle: '批量压缩队列',
    statusCompressing: '压缩中...',
    statusDone: '已完成',
    statusError: '失败',
    exifBadge: 'EXIF 方向',
    usedQualityLabel: '实际质量',
    downloadOneBtn: '下载',
    removeOneBtn: '移除',
    addMoreBtn: '继续添加图片',
    emptyPreview: '上传或粘贴图片后，可在此实时对比压缩前后的画质与体积变化',
    validationErrors: {
      EMPTY_FILE: '文件为空（0 字节），已跳过',
      UNSUPPORTED_TYPE: '不支持的文件格式（仅支持 JPG/PNG/WebP/GIF/BMP/AVIF），已跳过',
      FILE_TOO_LARGE: '文件超过 20 MB 单张上限，已跳过',
    },
    compressFailed: '图片解码或压缩失败，请检查文件是否损坏。',
  },
  'en-US': {
    privacyBadge: '100% local browser Canvas compression — images never leave your device',
    dropTitle: 'Click to upload, drag & drop, or paste images (batch supported)',
    dropSubtitle: 'Supports JPG / PNG / WebP / GIF / BMP / AVIF · Max 20 MB per image',
    dropOverlay: 'Drop images to compress locally',
    selectFilesBtn: 'Select Images',
    pasteHint: 'Press Ctrl+V / Cmd+V anytime to paste clipboard screenshots',
    clearAllBtn: 'Clear All',
    downloadAllBtn: 'Download All',
    downloadingAll: 'Downloading...',
    settingsTitle: 'Compression & Resize Settings',
    outputFormatLabel: 'Output Format',
    formatOptions: {
      auto: 'Auto (Keep Source)',
      webp: 'WebP (Smallest)',
      jpeg: 'JPEG (Compatible)',
      png: 'PNG (Lossless Alpha)',
    },
    qualityLabel: 'Quality',
    targetSizeLabel: 'Target File Size',
    targetSizeEnable: 'Target cap (KB)',
    targetSizePlaceholder: 'e.g. 200',
    targetSizeHint: 'Binary-searches highest quality (10–100%) within the target size',
    targetNotReached: 'Even at 10% quality the file exceeds target size. Try reducing max dimensions or choosing WebP/JPEG.',
    pngQualityNotice: 'PNG is lossless; quality sliders cannot shrink PNG size directly. Switch to WebP/JPEG or limit max dimensions.',
    maxWidthLabel: 'Max Width (px)',
    maxHeightLabel: 'Max Height (px)',
    dimensionPlaceholder: 'No limit',
    dimPresetsLabel: 'Presets',
    dimPresetOriginal: 'Original',
    fillWhiteLabel: 'Fill transparent background with white',
    fillWhiteHint: 'Always applied for JPEG; optional when exporting WebP',
    autoExifLabel: 'Auto-rotate by EXIF orientation',
    autoExifHint: 'Fixes sideways mobile camera photos automatically',
    summaryFiles: 'Images',
    summaryOriginal: 'Total Original',
    summaryCompressed: 'Total Compressed',
    summarySaved: 'Total Saved',
    summaryRatio: 'Overall Reduction',
    estimatedBadge: 'Est.',
    compareTitle: 'Before / After Preview',
    compareSlider: 'Slider',
    compareSideBySide: 'Side by Side',
    originalLabel: 'Original',
    compressedLabel: 'Compressed',
    sliderInstruction: 'Drag the handle to compare original and compressed image details',
    queueTitle: 'Batch Queue',
    statusCompressing: 'Compressing...',
    statusDone: 'Done',
    statusError: 'Error',
    exifBadge: 'EXIF Orientation',
    usedQualityLabel: 'Quality Used',
    downloadOneBtn: 'Download',
    removeOneBtn: 'Remove',
    addMoreBtn: 'Add More',
    emptyPreview: 'Upload or paste images to inspect before/after quality and size metrics here',
    validationErrors: {
      EMPTY_FILE: 'File is empty (0 B) and was skipped',
      UNSUPPORTED_TYPE: 'Unsupported file type (JPG/PNG/WebP/GIF/BMP/AVIF only), skipped',
      FILE_TOO_LARGE: 'Exceeds the 20 MB per-image limit, skipped',
    },
    compressFailed: 'Failed to decode or compress this image.',
  },
  'ja-JP': {
    privacyBadge: '100% ブラウザ内 Canvas 圧縮 — 画像はサーバーに送信されません',
    dropTitle: 'クリック・ドラッグ＆ドロップ・貼り付けで画像を追加（複数一括対応）',
    dropSubtitle: 'JPG / PNG / WebP / GIF / BMP / AVIF 対応 · 1枚あたり最大 20 MB',
    dropOverlay: 'ドロップしてローカルで画像圧縮を開始',
    selectFilesBtn: '画像を選択',
    pasteHint: 'Ctrl+V / Cmd+V でクリップボードのスクリーンショットも直接貼り付け可能',
    clearAllBtn: 'すべてクリア',
    downloadAllBtn: 'すべて順番に保存',
    downloadingAll: '保存中...',
    settingsTitle: '圧縮・リサイズ設定',
    outputFormatLabel: '出力フォーマット',
    formatOptions: {
      auto: '自動（元形式を維持）',
      webp: 'WebP（高圧縮）',
      jpeg: 'JPEG（汎用互換）',
      png: 'PNG（可逆・透過）',
    },
    qualityLabel: '画質',
    targetSizeLabel: '目標サイズ自動調整',
    targetSizeEnable: '目標上限 (KB)',
    targetSizePlaceholder: '例: 200',
    targetSizeHint: '目標容量以内に収まる最高画質（10–100%）を自動探索します',
    targetNotReached: '最低画質 10% でも目標容量を超えています。最大幅/高さを下げるか WebP/JPEG をお試しください。',
    pngQualityNotice: 'PNG は可逆形式のため画質設定だけでは圧縮されません。WebP/JPEG への変更かリサイズをおすすめします。',
    maxWidthLabel: '最大幅 (px)',
    maxHeightLabel: '最大高さ (px)',
    dimensionPlaceholder: '制限なし',
    dimPresetsLabel: 'プリセット',
    dimPresetOriginal: '原寸',
    fillWhiteLabel: '透過背景を白で塗りつぶす',
    fillWhiteHint: 'JPEG 出力時は自動適用、WebP 出力時は任意選択',
    autoExifLabel: 'EXIF 向き情報を読み取り自動回転',
    autoExifHint: 'スマホ写真の縦横向きズレを自動補正します',
    summaryFiles: '画像数',
    summaryOriginal: '元の合計サイズ',
    summaryCompressed: '圧縮後の合計',
    summarySaved: '削減合計',
    summaryRatio: '総合圧縮率',
    estimatedBadge: '推定',
    compareTitle: '圧縮前後プレビュー',
    compareSlider: 'スライダー比較',
    compareSideBySide: '並べて比較',
    originalLabel: '圧縮前',
    compressedLabel: '圧縮後',
    sliderInstruction: 'スライダーを動かして圧縮前後の画質差を確認できます',
    queueTitle: '一括処理キュー',
    statusCompressing: '圧縮中...',
    statusDone: '完了',
    statusError: 'エラー',
    exifBadge: 'EXIF 向き',
    usedQualityLabel: '適用画質',
    downloadOneBtn: '保存',
    removeOneBtn: '削除',
    addMoreBtn: '画像を追加',
    emptyPreview: '画像を読み込むと、ここで圧縮前後の画質・サイズ比較を確認できます',
    validationErrors: {
      EMPTY_FILE: '空ファイル（0 B）のためスキップしました',
      UNSUPPORTED_TYPE: '非対応のファイル形式（JPG/PNG/WebP/GIF/BMP/AVIF のみ）のためスキップしました',
      FILE_TOO_LARGE: '1枚 20 MB の上限を超えているためスキップしました',
    },
    compressFailed: '画像の読み込みまたは圧縮に失敗しました。',
  },
}

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundColor: '#f8fafc',
  backgroundImage:
    'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
  backgroundSize: '18px 18px',
  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function parsePositiveInt(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.round(n)
}

export default function ImageCompressor() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [items, setItems] = useState<QueueItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [compareMode, setCompareMode] = useState<CompareMode>('slider')
  const [sliderPos, setSliderPos] = useState<number>(50)

  const [format, setFormat] = useState<OutputImageFormat>('webp')
  const [quality, setQuality] = useState<number>(80)
  const [targetSizeEnabled, setTargetSizeEnabled] = useState<boolean>(false)
  const [targetSizeKbInput, setTargetSizeKbInput] = useState<string>('200')
  const [maxWidthInput, setMaxWidthInput] = useState<string>('')
  const [maxHeightInput, setMaxHeightInput] = useState<string>('')
  const [fillWhiteBackground, setFillWhiteBackground] = useState<boolean>(false)
  const [autoRotateExif, setAutoRotateExif] = useState<boolean>(true)

  const [errors, setErrors] = useState<string[]>([])
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [isDownloadingAll, setIsDownloadingAll] = useState<boolean>(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef<number>(0)
  const itemsRef = useRef<QueueItem[]>([])
  const compressionEpochRef = useRef<number>(0)

  itemsRef.current = items

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.originalUrl)
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
      }
    }
  }, [])

  const parsedMaxWidth = useMemo(() => parsePositiveInt(maxWidthInput), [maxWidthInput])
  const parsedMaxHeight = useMemo(() => parsePositiveInt(maxHeightInput), [maxHeightInput])
  const parsedTargetKb = useMemo(
    () => (targetSizeEnabled ? parsePositiveInt(targetSizeKbInput) : null),
    [targetSizeEnabled, targetSizeKbInput]
  )

  const compressOptions = useMemo(
    () => ({
      format,
      quality: clampQualityPercent(quality),
      targetSizeKb: parsedTargetKb,
      maxWidth: parsedMaxWidth,
      maxHeight: parsedMaxHeight,
      fillWhiteBackground,
      autoRotateExif,
    }),
    [format, quality, parsedTargetKb, parsedMaxWidth, parsedMaxHeight, fillWhiteBackground, autoRotateExif]
  )

  const runCompressionForItems = useCallback(
    async (targetItems: QueueItem[], opts: typeof compressOptions, epoch: number) => {
      for (const item of targetItems) {
        if (compressionEpochRef.current !== epoch) return
        try {
          const result = await compressImageFile(item.file, opts)
          if (compressionEpochRef.current !== epoch) return
          const nextCompressedUrl = URL.createObjectURL(result.blob)
          setItems(prev =>
            prev.map(cur => {
              if (cur.id !== item.id) return cur
              if (cur.compressedUrl) URL.revokeObjectURL(cur.compressedUrl)
              return {
                ...cur,
                status: 'done',
                result,
                compressedUrl: nextCompressedUrl,
                errorMsg: undefined,
              }
            })
          )
        } catch {
          if (compressionEpochRef.current !== epoch) return
          setItems(prev =>
            prev.map(cur =>
              cur.id === item.id
                ? {
                    ...cur,
                    status: 'error',
                    errorMsg: ui.compressFailed,
                  }
                : cur
            )
          )
        }
      }
    },
    [ui.compressFailed]
  )

  // Re-compress all queued items when settings change (debounced slightly for smooth slider drag)
  useEffect(() => {
    if (itemsRef.current.length === 0) return
    const epoch = ++compressionEpochRef.current
    const timer = window.setTimeout(() => {
      const snapshot = itemsRef.current
      if (snapshot.length === 0 || compressionEpochRef.current !== epoch) return
      setItems(prev => prev.map(item => ({ ...item, status: 'compressing' })))
      void runCompressionForItems(snapshot, compressOptions, epoch)
    }, 140)

    return () => window.clearTimeout(timer)
  }, [compressOptions, runCompressionForItems])

  const ingestFiles = useCallback(
    (incoming: FileList | File[]) => {
      const fileArray = Array.from(incoming)
      if (fileArray.length === 0) return

      const nextErrors: string[] = []
      const accepted: QueueItem[] = []

      for (const file of fileArray) {
        const validation = validateImageFile({
          name: file.name || 'pasted-image.png',
          type: file.type,
          size: file.size,
        })
        if ('code' in validation) {
          const sizeLabel =
            validation.code === 'FILE_TOO_LARGE'
              ? ` (${formatFileSize(validation.actualSizeBytes)} > ${formatFileSize(MAX_IMAGE_FILE_SIZE_BYTES)})`
              : ''
          nextErrors.push(`${file.name || 'image'}: ${ui.validationErrors[validation.code]}${sizeLabel}`)
          continue
        }

        accepted.push({
          id: generateId(6),
          file,
          originalUrl: URL.createObjectURL(file),
          status: 'compressing',
        })
      }

      setErrors(nextErrors)
      if (accepted.length === 0) return

      const epoch = ++compressionEpochRef.current
      setItems(prev => {
        const updated = [...prev, ...accepted]
        return updated
      })
      setSelectedId(prev => prev ?? accepted[0].id)

      // Compress newly added items + ensure any existing items remain up to date
      const allToProcess = [...itemsRef.current, ...accepted]
      void runCompressionForItems(allToProcess, compressOptions, epoch)
    },
    [compressOptions, runCompressionForItems, ui.validationErrors]
  )

  // Clipboard paste support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return
      }
      const clipboardItems = e.clipboardData?.items
      if (!clipboardItems) return

      const pastedFiles: File[] = []
      for (const item of Array.from(clipboardItems)) {
        if (item.kind === 'file') {
          const f = item.getAsFile()
          if (f) {
            const normalizedName = f.name && f.name !== 'image.png'
              ? f.name
              : `pasted-${Date.now()}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`
            pastedFiles.push(
              f.name === normalizedName ? f : new File([f], normalizedName, { type: f.type })
            )
          }
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault()
        ingestFiles(pastedFiles)
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [ingestFiles])

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    if (e.dataTransfer.files?.length) {
      ingestFiles(e.dataTransfer.files)
    }
  }

  const handleRemoveItem = (id: string) => {
    setItems(prev => {
      const target = prev.find(i => i.id === id)
      if (target) {
        URL.revokeObjectURL(target.originalUrl)
        if (target.compressedUrl) URL.revokeObjectURL(target.compressedUrl)
      }
      const remaining = prev.filter(i => i.id !== id)
      if (selectedId === id) {
        setSelectedId(remaining[0]?.id ?? null)
      }
      return remaining
    })
  }

  const handleClearAll = () => {
    ++compressionEpochRef.current
    for (const item of items) {
      URL.revokeObjectURL(item.originalUrl)
      if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
    }
    setItems([])
    setSelectedId(null)
    setErrors([])
  }

  const handleDownloadAll = async () => {
    const completed = items.filter(i => i.status === 'done' && i.result)
    if (completed.length === 0 || isDownloadingAll) return
    setIsDownloadingAll(true)
    try {
      for (let idx = 0; idx < completed.length; idx++) {
        const res = completed[idx].result!
        triggerBlobDownload(res.blob, res.fileName)
        if (idx < completed.length - 1) {
          await new Promise(r => window.setTimeout(r, 180))
        }
      }
    } finally {
      setIsDownloadingAll(false)
    }
  }

  const selectedItem = useMemo(
    () => items.find(i => i.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  )

  const summary = useMemo(() => {
    const doneItems = items.filter(i => i.status === 'done' && i.result)
    const totalOriginal = doneItems.reduce((sum, i) => sum + (i.result?.originalSize ?? 0), 0)
    const totalCompressed = doneItems.reduce((sum, i) => sum + (i.result?.compressedSize ?? 0), 0)
    const metrics = computeCompressionMetrics(totalOriginal, totalCompressed)
    return {
      totalCount: items.length,
      doneCount: doneItems.length,
      ...metrics,
    }
  }, [items])

  const selectedEstimatedBytes = useMemo(() => {
    if (!selectedItem?.result) return null
    const fmt = resolveOutputFormat(selectedItem.file.type, format)
    const dims = calculateTargetDimensions(
      selectedItem.result.originalWidth,
      selectedItem.result.originalHeight,
      parsedMaxWidth,
      parsedMaxHeight
    )
    return estimateOutputSizeBytes({
      width: dims.width,
      height: dims.height,
      format: fmt.format,
      qualityPercent: quality,
      originalWidth: selectedItem.result.originalWidth,
      originalHeight: selectedItem.result.originalHeight,
      originalSizeBytes: selectedItem.result.originalSize,
    })
  }, [selectedItem, format, parsedMaxWidth, parsedMaxHeight, quality])

  const isPngSelectedOutput = useMemo(() => {
    if (format === 'png') return true
    if (format === 'auto' && selectedItem) {
      return resolveOutputFormat(selectedItem.file.type, 'auto').format === 'png'
    }
    return false
  }, [format, selectedItem])

  return (
    <ToolPage>
      <div
        className="flex flex-col gap-6 relative"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDragging && (
          <div className="fixed inset-0 z-50 bg-brand-600/15 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
            <div className="bg-white dark:bg-gray-900 border-2 border-dashed border-brand-500 rounded-2xl px-10 py-8 shadow-2xl flex flex-col items-center gap-3">
              <Upload className="w-10 h-10 text-brand-500 animate-bounce" />
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100">{ui.dropOverlay}</p>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif"
          className="hidden"
          onChange={e => {
            if (e.target.files?.length) {
              ingestFiles(e.target.files)
            }
            e.target.value = ''
          }}
        />

        {/* Upload / Dropzone Bar */}
        <div
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              fileInputRef.current?.click()
            }
          }}
          className={`card border-2 border-dashed cursor-pointer transition-colors ${
            items.length === 0
              ? 'p-10 hover:border-brand-500 flex flex-col items-center justify-center text-center gap-3'
              : 'p-4 hover:border-brand-500 flex flex-wrap items-center justify-between gap-4'
          }`}
        >
          {items.length === 0 ? (
            <>
              <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400">
                <Upload className="w-8 h-8" />
              </div>
              <div className="text-base font-semibold text-gray-900 dark:text-gray-100">{ui.dropTitle}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.dropSubtitle}</div>
              <div className="inline-flex flex-wrap items-center justify-center gap-2 mt-1">
                <span className="btn-primary btn-sm pointer-events-none">
                  <ImageIcon className="w-3.5 h-3.5" />
                  {ui.selectFilesBtn}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300">
                  <ClipboardPaste className="w-3.5 h-3.5 text-brand-500" />
                  {ui.pasteHint}
                </span>
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                {ui.privacyBadge}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{ui.dropTitle}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.dropSubtitle}</div>
                </div>
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                onClick={e => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary btn-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {ui.addMoreBtn}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadAll()}
                  disabled={summary.doneCount === 0 || isDownloadingAll}
                  className="btn-primary btn-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isDownloadingAll ? ui.downloadingAll : `${ui.downloadAllBtn} (${summary.doneCount})`}
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="btn-ghost btn-sm text-gray-500"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  {ui.clearAllBtn}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Validation / Processing Errors */}
        {errors.length > 0 && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex flex-col gap-1">
            {errors.map((err, i) => (
              <div key={i} className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}

        {/* Settings Card */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-brand-500" />
              <h2 className="text-sm font-semibold">{ui.settingsTitle}</h2>
            </div>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 hidden sm:inline">
              {ui.privacyBadge}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Output Format */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {ui.outputFormatLabel}
              </label>
              <select
                value={format}
                onChange={e => setFormat(e.target.value as OutputImageFormat)}
                className="select-field w-full"
              >
                {(['webp', 'jpeg', 'png', 'auto'] as OutputImageFormat[]).map(fmt => (
                  <option key={fmt} value={fmt}>
                    {ui.formatOptions[fmt]}
                  </option>
                ))}
              </select>
            </div>

            {/* Quality Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-600 dark:text-gray-300">
                <span>{ui.qualityLabel}</span>
                <span className="font-mono text-brand-600 dark:text-brand-400">{quality}%</span>
              </div>
              <input
                type="range"
                min={MIN_QUALITY_PERCENT}
                max={MAX_QUALITY_PERCENT}
                step={1}
                value={quality}
                onChange={e => setQuality(Number(e.target.value))}
                className="w-full accent-brand-600 cursor-pointer mt-1.5"
              />
              <div className="flex justify-between text-[11px] text-gray-400 font-mono">
                <span>10%</span>
                <span>55%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Target File Size */}
            <div className="flex flex-col gap-1.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={targetSizeEnabled}
                  onChange={e => setTargetSizeEnabled(e.target.checked)}
                  className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.targetSizeEnable}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={20480}
                  disabled={!targetSizeEnabled}
                  value={targetSizeKbInput}
                  onChange={e => setTargetSizeKbInput(e.target.value)}
                  placeholder={ui.targetSizePlaceholder}
                  className="input-field font-mono disabled:opacity-50"
                />
                <span className="text-xs text-gray-500 font-mono">KB</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-snug">{ui.targetSizeHint}</p>
            </div>

            {/* Max Dimensions */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-1">
                <Maximize2 className="w-3.5 h-3.5 text-brand-500" />
                {ui.maxWidthLabel} / {ui.maxHeightLabel}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={16}
                  max={16384}
                  value={maxWidthInput}
                  onChange={e => setMaxWidthInput(e.target.value)}
                  placeholder={ui.dimensionPlaceholder}
                  aria-label={ui.maxWidthLabel}
                  className="input-field font-mono text-xs"
                />
                <input
                  type="number"
                  min={16}
                  max={16384}
                  value={maxHeightInput}
                  onChange={e => setMaxHeightInput(e.target.value)}
                  placeholder={ui.dimensionPlaceholder}
                  aria-label={ui.maxHeightLabel}
                  className="input-field font-mono text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                <span className="text-[11px] text-gray-400">{ui.dimPresetsLabel}:</span>
                <button
                  type="button"
                  onClick={() => {
                    setMaxWidthInput('')
                    setMaxHeightInput('')
                  }}
                  className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-[11px]"
                >
                  {ui.dimPresetOriginal}
                </button>
                {[1920, 1280, 800].map(px => (
                  <button
                    key={px}
                    type="button"
                    onClick={() => {
                      setMaxWidthInput(String(px))
                      setMaxHeightInput(String(px))
                    }}
                    className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-[11px] font-mono"
                  >
                    {px}px
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Extra Toggles */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-x-6 gap-y-2 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={fillWhiteBackground}
                onChange={e => setFillWhiteBackground(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span className="font-medium">{ui.fillWhiteLabel}</span>
              <span className="text-gray-400 hidden sm:inline">({ui.fillWhiteHint})</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoRotateExif}
                onChange={e => setAutoRotateExif(e.target.checked)}
                className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span className="font-medium">{ui.autoExifLabel}</span>
              <span className="text-gray-400 hidden sm:inline">({ui.autoExifHint})</span>
            </label>
          </div>

          {isPngSelectedOutput && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{ui.pngQualityNotice}</span>
            </div>
          )}
        </div>

        {/* Summary Metrics */}
        {items.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="card px-4 py-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summaryFiles}</div>
              <div className="text-lg font-mono font-bold mt-0.5">
                {summary.doneCount}/{summary.totalCount}
              </div>
            </div>
            <div className="card px-4 py-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summaryOriginal}</div>
              <div className="text-lg font-mono font-bold mt-0.5">
                {formatFileSize(summary.originalSize)}
              </div>
            </div>
            <div className="card px-4 py-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summaryCompressed}</div>
              <div className="text-lg font-mono font-bold text-brand-600 dark:text-brand-400 mt-0.5">
                {formatFileSize(summary.compressedSize)}
              </div>
            </div>
            <div className="card px-4 py-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.summarySaved}</div>
              <div
                className={`text-lg font-mono font-bold mt-0.5 ${
                  summary.savedBytes >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                }`}
              >
                {summary.savedBytes >= 0
                  ? `-${formatFileSize(summary.savedBytes)}`
                  : `+${formatFileSize(-summary.savedBytes)}`}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
              <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5" />
                {ui.summaryRatio}
              </div>
              <div className="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {summary.compressionRatio > 0 ? `-${summary.compressionRatio}%` : `${summary.compressionRatio}%`}
              </div>
            </div>
          </div>
        )}

        {/* Comparison Preview + Batch Queue */}
        {selectedItem ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left / Main: Visual Comparison */}
            <div className="lg:col-span-8 card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Minimize2 className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <h3 className="text-sm font-semibold truncate">{ui.compareTitle}</h3>
                  <span className="text-xs text-gray-400 truncate max-w-[180px]" title={selectedItem.file.name}>
                    {selectedItem.file.name}
                  </span>
                </div>

                <div className="inline-flex rounded-lg border p-0.5 bg-gray-50 dark:bg-gray-800/70">
                  <button
                    type="button"
                    onClick={() => setCompareMode('slider')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      compareMode === 'slider'
                        ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <SplitSquareHorizontal className="w-3.5 h-3.5" />
                    {ui.compareSlider}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode('side-by-side')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      compareMode === 'side-by-side'
                        ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    {ui.compareSideBySide}
                  </button>
                </div>
              </div>

              {/* Metadata Pills */}
              {selectedItem.result && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                    {selectedItem.result.originalWidth}×{selectedItem.result.originalHeight} →{' '}
                    <strong>
                      {selectedItem.result.outputWidth}×{selectedItem.result.outputHeight}
                    </strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                    {formatFileSize(selectedItem.result.originalSize)} →{' '}
                    <strong className="text-brand-600 dark:text-brand-400">
                      {formatFileSize(selectedItem.result.compressedSize)}
                    </strong>
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full font-mono font-semibold ${
                      selectedItem.result.isSmaller
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {selectedItem.result.compressionRatio >= 0
                      ? `-${selectedItem.result.compressionRatio}%`
                      : `+${Math.abs(selectedItem.result.compressionRatio)}%`}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 font-mono">
                    {ui.usedQualityLabel}: <strong>{selectedItem.result.usedQuality}%</strong>
                  </span>
                  {selectedItem.result.orientation !== 1 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-mono">
                      <RotateCw className="w-3 h-3" />
                      {ui.exifBadge} #{selectedItem.result.orientation}
                    </span>
                  )}
                  {selectedEstimatedBytes !== null && (
                    <span className="px-2 py-1 rounded-full bg-gray-50 dark:bg-gray-800/60 text-gray-500 font-mono">
                      {ui.estimatedBadge} {formatFileSize(selectedEstimatedBytes)}
                    </span>
                  )}
                </div>
              )}

              {selectedItem.result && parsedTargetKb && !selectedItem.result.reachedTargetSize && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{ui.targetNotReached}</span>
                </div>
              )}

              {/* Preview Stage */}
              {compareMode === 'slider' ? (
                <div className="flex flex-col gap-2">
                  <div
                    className="relative w-full h-[360px] sm:h-[420px] rounded-xl border overflow-hidden select-none"
                    style={CHECKERBOARD_STYLE}
                  >
                    {/* Base layer: Compressed */}
                    {selectedItem.compressedUrl ? (
                      <img
                        src={selectedItem.compressedUrl}
                        alt={ui.compressedLabel}
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                        <Loader2 className="w-6 h-6 animate-spin" />
                      </div>
                    )}

                    {/* Clipped overlay: Original */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
                      }}
                    >
                      <img
                        src={selectedItem.originalUrl}
                        alt={ui.originalLabel}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {/* Divider Line & Handle */}
                    <div
                      className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)] pointer-events-none"
                      style={{ left: `${sliderPos}%` }}
                    >
                      <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 shadow-md flex items-center justify-center text-gray-700 dark:text-gray-200">
                        <ArrowLeftRight className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Corner Labels */}
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/65 text-white text-[11px] font-medium pointer-events-none">
                      {ui.originalLabel} · {formatFileSize(selectedItem.file.size)}
                    </span>
                    {selectedItem.result && (
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-brand-600/90 text-white text-[11px] font-medium pointer-events-none">
                        {ui.compressedLabel} · {formatFileSize(selectedItem.result.compressedSize)}
                      </span>
                    )}

                    {/* Invisible full-area range input for accessible drag & keyboard */}
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sliderPos}
                      onChange={e => setSliderPos(Number(e.target.value))}
                      aria-label={ui.compareSlider}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                    />
                  </div>
                  <p className="text-center text-[11px] text-gray-400">{ui.sliderInstruction}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{ui.originalLabel}</span>
                      <span className="font-mono text-gray-500">
                        {formatFileSize(selectedItem.file.size)}
                      </span>
                    </div>
                    <div
                      className="h-72 rounded-xl border overflow-hidden flex items-center justify-center p-2"
                      style={CHECKERBOARD_STYLE}
                    >
                      <img
                        src={selectedItem.originalUrl}
                        alt={ui.originalLabel}
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{ui.compressedLabel}</span>
                      <span className="font-mono text-brand-600 dark:text-brand-400">
                        {selectedItem.result ? formatFileSize(selectedItem.result.compressedSize) : '—'}
                      </span>
                    </div>
                    <div
                      className="h-72 rounded-xl border overflow-hidden flex items-center justify-center p-2"
                      style={CHECKERBOARD_STYLE}
                    >
                      {selectedItem.compressedUrl ? (
                        <img
                          src={selectedItem.compressedUrl}
                          alt={ui.compressedLabel}
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>
              )}

              {selectedItem.result && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(selectedItem.result!.blob, selectedItem.result!.fileName)}
                    className="btn-primary btn-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {ui.downloadOneBtn} {selectedItem.result.fileName}
                  </button>
                </div>
              )}
            </div>

            {/* Right: Batch Queue List */}
            <div className="lg:col-span-4 card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <FileImage className="w-4 h-4 text-brand-500" />
                  {ui.queueTitle} ({items.length})
                </h3>
              </div>

              <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto pr-1">
                {items.map(item => {
                  const isSelected = selectedItem?.id === item.id
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`rounded-xl border p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                          : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                      }`}
                    >
                      <img
                        src={item.compressedUrl || item.originalUrl}
                        alt={item.file.name}
                        className="w-12 h-12 rounded-lg object-cover border flex-shrink-0 bg-gray-100 dark:bg-gray-800"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate" title={item.file.name}>
                          {item.file.name}
                        </div>
                        {item.status === 'compressing' && (
                          <div className="text-[11px] text-brand-600 dark:text-brand-400 flex items-center gap-1 mt-0.5">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            {ui.statusCompressing}
                          </div>
                        )}
                        {item.status === 'error' && (
                          <div className="text-[11px] text-red-600 dark:text-red-400 truncate mt-0.5">
                            {item.errorMsg || ui.statusError}
                          </div>
                        )}
                        {item.status === 'done' && item.result && (
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono mt-0.5">
                            <span className="text-gray-500">
                              {formatFileSize(item.result.originalSize)} →{' '}
                              <strong className="text-gray-900 dark:text-gray-100">
                                {formatFileSize(item.result.compressedSize)}
                              </strong>
                            </span>
                            <span
                              className={
                                item.result.isSmaller
                                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {item.result.compressionRatio >= 0
                                ? `-${item.result.compressionRatio}%`
                                : `+${Math.abs(item.result.compressionRatio)}%`}
                            </span>
                          </div>
                        )}
                        {item.status === 'done' && item.result && (
                          <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1.5 mt-0.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            <span>
                              {item.result.outputWidth}×{item.result.outputHeight} · {item.result.format.toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>

                      <div
                        className="flex flex-col gap-1 flex-shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        {item.status === 'done' && item.result && (
                          <button
                            type="button"
                            onClick={() => triggerBlobDownload(item.result!.blob, item.result!.fileName)}
                            title={ui.downloadOneBtn}
                            aria-label={ui.downloadOneBtn}
                            className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-100 dark:hover:bg-brand-950/60 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          title={ui.removeOneBtn}
                          aria-label={ui.removeOneBtn}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="card p-8 text-center text-xs text-gray-400 dark:text-gray-500">
            {ui.emptyPreview}
          </div>
        )}
      </div>
    </ToolPage>
  )
}
