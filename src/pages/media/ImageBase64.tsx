import { useState, useRef, useMemo, useCallback, useEffect } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  Upload,
  Download,
  Image as ImageIcon,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  RotateCcw,
  Sparkles,
  FileCode2,
} from 'lucide-react'
import {
  IMAGE_PRESETS,
  LARGE_FILE_WARNING_BYTES,
  buildOutputFormats,
  calculateSizeMetrics,
  formatFileSize,
  getExtensionFromMime,
  parseImageBase64Input,
  validateImageFile,
  type ImagePreset,
  type ImageValidationErrorCode,
  type Base64ParseErrorCode,
} from '../../lib/imageToBase64'

type Mode = 'img2base' | 'base2img'
type FormatTab = 'dataUri' | 'rawBase64' | 'htmlImg' | 'cssBackground'
type LangKey = 'zh-CN' | 'en-US' | 'ja-JP'

interface LoadedImageMeta {
  name: string
  sizeBytes: number
  mimeType: string
  width: number | null
  height: number | null
  isLargeFile: boolean
}

const UI_TEXT: Record<
  LangKey,
  {
    privacyBanner: string
    tabImg2Base: string
    tabBase2Img: string
    reset: string
    presetsLabel: string
    dropTitle: string
    dropSub: string
    dropActive: string
    pasteHint: string
    changeImage: string
    reading: string
    metaTitle: string
    metaFileName: string
    metaMime: string
    metaDimensions: string
    metaDimensionsUnknown: string
    metaOriginalSize: string
    metaBase64Length: string
    metaDataUriLength: string
    metaExpansion: string
    charsUnit: string
    outputTitle: string
    formatDataUri: string
    formatRawBase64: string
    formatHtmlImg: string
    formatCssBg: string
    copyCurrent: string
    quickCopyAll: string
    altLabel: string
    altPlaceholder: string
    includeDims: string
    outputPlaceholder: string
    largeFileWarning: string
    errEmptyFile: string
    errUnsupportedType: string
    errReadFailed: string
    base2ImgLabel: string
    base2ImgPlaceholder: string
    base2ImgPreviewTitle: string
    base2ImgWaiting: string
    base2ImgLoadError: string
    base2ImgDownload: string
    base2ImgMime: string
    base2ImgEstimatedSize: string
    base2ImgDimensions: string
    parseErrEmpty: string
    parseErrNonImage: string
    parseErrInvalid: string
  }
> = {
  'zh-CN': {
    privacyBanner: '纯浏览器本地处理（FileReader）：图片不会上传至任何服务器，也不做持久化保存。',
    tabImg2Base: '图片 ➔ Base64',
    tabBase2Img: 'Base64 ➔ 图片预览下载',
    reset: '重置',
    presetsLabel: '快捷示例',
    dropTitle: '点击或拖拽图片到此处',
    dropSub: '支持 PNG、JPEG、WebP、GIF、SVG 格式',
    dropActive: '松开鼠标即可转换图片',
    pasteHint: '也支持直接 Ctrl+V / ⌘+V 粘贴剪贴板图片',
    changeImage: '更换图片',
    reading: '正在本地读取图片...',
    metaTitle: '图片与体积统计',
    metaFileName: '文件名',
    metaMime: 'MIME 类型',
    metaDimensions: '原图尺寸',
    metaDimensionsUnknown: '检测中 / 矢量',
    metaOriginalSize: '原始大小',
    metaBase64Length: '纯 Base64 长度',
    metaDataUriLength: 'Data URI 长度',
    metaExpansion: '体积膨胀比例',
    charsUnit: '字符',
    outputTitle: '转换结果',
    formatDataUri: 'Data URI',
    formatRawBase64: '纯 Base64',
    formatHtmlImg: 'HTML <img>',
    formatCssBg: 'CSS background-image',
    copyCurrent: '复制当前格式',
    quickCopyAll: '一键复制其他格式：',
    altLabel: 'img alt 属性',
    altPlaceholder: '图片描述文本',
    includeDims: '在 <img> 中附带 width / height',
    outputPlaceholder: '上传本地图片或点击上方快捷示例后，这里将生成对应格式的编码...',
    largeFileWarning:
      '警告：当前图片超过 5 MB。Base64 编码会使体积膨胀约 33%，超大字符串可能导致页面或编辑器卡顿，建议优先压缩图片或使用外链。',
    errEmptyFile: '文件为空（0 字节），无法转换。',
    errUnsupportedType:
      '不支持的文件类型：请上传 PNG、JPEG、WebP、GIF 或 SVG 图片文件，不能上传非图片文件。',
    errReadFailed: '本地读取图片失败，请检查文件是否损坏后重试。',
    base2ImgLabel: '粘贴 Base64 或 Data URI（支持带或不带 data:image/... 前缀）',
    base2ImgPlaceholder: '例如：data:image/png;base64,iVBORw0KGgo... 或纯 Base64 字符串',
    base2ImgPreviewTitle: '图片实时预览',
    base2ImgWaiting: '粘贴有效的 Base64 或点击快捷示例预览图片',
    base2ImgLoadError: 'Base64 格式看似合法，但浏览器无法将其解码为有效图片，请检查内容是否完整。',
    base2ImgDownload: '下载图片到本地',
    base2ImgMime: '识别格式',
    base2ImgEstimatedSize: '估算大小',
    base2ImgDimensions: '渲染尺寸',
    parseErrEmpty: '请输入 Base64 字符串或 Data URI。',
    parseErrNonImage: '仅支持图片类型的 Data URI（data:image/...），检测到非图片类型。',
    parseErrInvalid: 'Base64 格式无效：请检查是否包含非法字符、缺少填充或被截断。',
  },
  'en-US': {
    privacyBanner:
      '100% local in-browser processing (FileReader): your images are never uploaded or stored.',
    tabImg2Base: 'Image → Base64',
    tabBase2Img: 'Base64 → Image Preview',
    reset: 'Reset',
    presetsLabel: 'Quick Samples',
    dropTitle: 'Click or drag & drop an image here',
    dropSub: 'Supports PNG, JPEG, WebP, GIF, and SVG',
    dropActive: 'Release to convert image locally',
    pasteHint: 'You can also paste an image from clipboard (Ctrl+V / ⌘+V)',
    changeImage: 'Replace Image',
    reading: 'Reading image locally...',
    metaTitle: 'Image & Size Metrics',
    metaFileName: 'File Name',
    metaMime: 'MIME Type',
    metaDimensions: 'Dimensions',
    metaDimensionsUnknown: 'Detecting / Vector',
    metaOriginalSize: 'Original Size',
    metaBase64Length: 'Raw Base64 Length',
    metaDataUriLength: 'Data URI Length',
    metaExpansion: 'Size Expansion',
    charsUnit: 'chars',
    outputTitle: 'Converted Output',
    formatDataUri: 'Data URI',
    formatRawBase64: 'Raw Base64',
    formatHtmlImg: 'HTML <img>',
    formatCssBg: 'CSS background-image',
    copyCurrent: 'Copy Current',
    quickCopyAll: 'Quick copy:',
    altLabel: 'img alt attribute',
    altPlaceholder: 'Image description',
    includeDims: 'Include width / height in <img>',
    outputPlaceholder: 'Upload an image or pick a quick sample above to generate Base64 output...',
    largeFileWarning:
      'Warning: This image exceeds 5 MB. Base64 encoding expands payload size by ~33%, which may slow down pages or editors. Consider compressing it first.',
    errEmptyFile: 'The selected file is empty (0 bytes) and cannot be converted.',
    errUnsupportedType:
      'Unsupported file type: please upload a PNG, JPEG, WebP, GIF, or SVG image file.',
    errReadFailed: 'Failed to read the local image file. Please verify the file and try again.',
    base2ImgLabel: 'Paste Base64 or Data URI (with or without data:image/... prefix)',
    base2ImgPlaceholder: 'e.g. data:image/png;base64,iVBORw0KGgo... or raw Base64 string',
    base2ImgPreviewTitle: 'Live Image Preview',
    base2ImgWaiting: 'Paste a valid Base64 string or load a sample to preview',
    base2ImgLoadError:
      'The Base64 syntax looks valid, but the browser could not decode it as an image. Please check if the string is truncated.',
    base2ImgDownload: 'Download Image',
    base2ImgMime: 'Detected Type',
    base2ImgEstimatedSize: 'Estimated Size',
    base2ImgDimensions: 'Rendered Size',
    parseErrEmpty: 'Please enter a Base64 string or Data URI.',
    parseErrNonImage: 'Only image Data URIs (data:image/...) are supported.',
    parseErrInvalid: 'Invalid Base64 string: check for illegal characters, padding, or truncation.',
  },
  'ja-JP': {
    privacyBanner:
      '完全ローカル処理（FileReader）：画像はサーバーに送信されず、保存もされません。',
    tabImg2Base: '画像 → Base64',
    tabBase2Img: 'Base64 → 画像プレビュー',
    reset: 'リセット',
    presetsLabel: 'クイックサンプル',
    dropTitle: 'クリックまたは画像をドラッグ＆ドロップ',
    dropSub: 'PNG・JPEG・WebP・GIF・SVG に対応',
    dropActive: 'ドロップしてローカル変換',
    pasteHint: 'クリップボードからの貼り付け（Ctrl+V / ⌘+V）にも対応',
    changeImage: '画像を変更',
    reading: '画像をローカルで読み込み中...',
    metaTitle: '画像情報・サイズ膨張率',
    metaFileName: 'ファイル名',
    metaMime: 'MIME タイプ',
    metaDimensions: '元画像サイズ',
    metaDimensionsUnknown: '取得中 / ベクター',
    metaOriginalSize: '元ファイルサイズ',
    metaBase64Length: '純粋 Base64 文字数',
    metaDataUriLength: 'Data URI 文字数',
    metaExpansion: 'サイズ膨張率',
    charsUnit: '文字',
    outputTitle: '変換結果',
    formatDataUri: 'Data URI',
    formatRawBase64: '純粋 Base64',
    formatHtmlImg: 'HTML <img>',
    formatCssBg: 'CSS background-image',
    copyCurrent: '現在の形式をコピー',
    quickCopyAll: 'ワンクリックコピー：',
    altLabel: 'img alt 属性',
    altPlaceholder: '画像の説明テキスト',
    includeDims: '<img> に width / height を含める',
    outputPlaceholder: '画像をアップロードするか上のサンプルを選ぶと変換結果が表示されます...',
    largeFileWarning:
      '警告：画像サイズが 5 MB を超えています。Base64 変換によりデータ量は約 33% 増加するため、ページやエディタが重くなる場合があります。',
    errEmptyFile: 'ファイルが空（0 バイト）のため変換できません。',
    errUnsupportedType:
      '非対応のファイル形式です：PNG、JPEG、WebP、GIF、SVG 形式の画像ファイルを選択してください。',
    errReadFailed: 'ローカル画像の読み込みに失敗しました。ファイルを確認して再試行してください。',
    base2ImgLabel: 'Base64 または Data URI を貼り付け（data:image/... 接頭辞あり・なし両対応）',
    base2ImgPlaceholder: '例：data:image/png;base64,iVBORw0KGgo... または純粋な Base64 文字列',
    base2ImgPreviewTitle: 'リアルタイム画像プレビュー',
    base2ImgWaiting: '有効な Base64 文字列を貼り付けるかサンプルを読み込んでください',
    base2ImgLoadError:
      'Base64 の書式は正しいですが、画像としてデコードできませんでした。データ欠損がないか確認してください。',
    base2ImgDownload: '画像をダウンロード',
    base2ImgMime: '判定形式',
    base2ImgEstimatedSize: '推定サイズ',
    base2ImgDimensions: '描画サイズ',
    parseErrEmpty: 'Base64 文字列または Data URI を入力してください。',
    parseErrNonImage: '画像タイプの Data URI（data:image/...）のみ対応しています。',
    parseErrInvalid: '不正な Base64 文字列です。文字種・パディング・欠損を確認してください。',
  },
}

function getValidationErrorMessage(code: ImageValidationErrorCode | null, text: (typeof UI_TEXT)[LangKey]) {
  if (code === 'EMPTY_FILE') return text.errEmptyFile
  if (code === 'UNSUPPORTED_TYPE') return text.errUnsupportedType
  return null
}

function getParseErrorMessage(code: Base64ParseErrorCode | null, text: (typeof UI_TEXT)[LangKey]) {
  if (code === 'EMPTY_INPUT') return text.parseErrEmpty
  if (code === 'NON_IMAGE_DATA_URI') return text.parseErrNonImage
  if (code === 'INVALID_BASE64') return text.parseErrInvalid
  return null
}

export default function ImageBase64() {
  const { language } = useI18n()
  const lang: LangKey = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const text = UI_TEXT[lang]

  const [mode, setMode] = useState<Mode>('img2base')
  const [formatTab, setFormatTab] = useState<FormatTab>('dataUri')
  const [isDragging, setIsDragging] = useState(false)
  const [isReading, setIsReading] = useState(false)

  // Image -> Base64 state
  const [dataUri, setDataUri] = useState('')
  const [meta, setMeta] = useState<LoadedImageMeta | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [altText, setAltText] = useState('image')
  const [includeDimensions, setIncludeDimensions] = useState(true)

  // Base64 -> Image state
  const [base64Input, setBase64Input] = useState('')
  const [decodedDims, setDecodedDims] = useState<{ width: number; height: number } | null>(null)
  const [decodeImgError, setDecodeImgError] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const probeImageDimensions = useCallback((src: string, onResolved: (w: number, h: number) => void) => {
    const img = new Image()
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        onResolved(img.naturalWidth, img.naturalHeight)
      }
    }
    img.src = src
  }, [])

  const processFile = useCallback(
    (file: File) => {
      setUploadError(null)
      const check = validateImageFile({ name: file.name, type: file.type, size: file.size })
      if (!check.valid || !check.mimeType) {
        setUploadError(getValidationErrorMessage(check.errorCode, text))
        return
      }

      setIsReading(true)
      const reader = new FileReader()
      reader.onload = e => {
        const result = typeof e.target?.result === 'string' ? e.target.result : ''
        setIsReading(false)
        if (!result) {
          setUploadError(text.errReadFailed)
          return
        }

        const cleanName = file.name.replace(/\.[^.]+$/, '') || 'image'
        setAltText(cleanName)
        setDataUri(result)
        setMeta({
          name: file.name,
          sizeBytes: file.size,
          mimeType: check.mimeType!,
          width: null,
          height: null,
          isLargeFile: check.isLargeFile,
        })

        probeImageDimensions(result, (w, h) => {
          setMeta(prev => (prev ? { ...prev, width: w, height: h } : prev))
        })
      }
      reader.onerror = () => {
        setIsReading(false)
        setUploadError(text.errReadFailed)
      }
      reader.readAsDataURL(file)
    },
    [probeImageDimensions, text],
  )

  // 支持在图片转 Base64 模式下直接粘贴图片
  useEffect(() => {
    if (mode !== 'img2base') return
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile()
          if (file) {
            e.preventDefault()
            processFile(file)
            break
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [mode, processFile])

  const handleLoadPreset = (preset: ImagePreset) => {
    if (mode === 'img2base') {
      setUploadError(null)
      setDataUri(preset.dataUri)
      setAltText(preset.fileName.replace(/\.[^.]+$/, ''))
      setMeta({
        name: preset.fileName,
        sizeBytes: preset.sizeBytes,
        mimeType: preset.mimeType,
        width: preset.width,
        height: preset.height,
        isLargeFile: preset.sizeBytes > LARGE_FILE_WARNING_BYTES,
      })
    } else {
      setBase64Input(preset.dataUri)
      setDecodedDims(null)
      setDecodeImgError(false)
    }
  }

  const handleReset = () => {
    if (mode === 'img2base') {
      setDataUri('')
      setMeta(null)
      setUploadError(null)
      setAltText('image')
      setFormatTab('dataUri')
      if (fileInputRef.current) fileInputRef.current.value = ''
    } else {
      setBase64Input('')
      setDecodedDims(null)
      setDecodeImgError(false)
    }
  }

  const formats = useMemo(() => {
    if (!dataUri) return null
    return buildOutputFormats(dataUri, {
      alt: altText,
      width: meta?.width ?? null,
      height: meta?.height ?? null,
      includeDimensions,
    })
  }, [dataUri, altText, meta?.width, meta?.height, includeDimensions])

  const metrics = useMemo(() => {
    if (!formats || !meta) return null
    return calculateSizeMetrics(meta.sizeBytes, formats.rawBase64.length, formats.dataUri.length)
  }, [formats, meta])

  const activeOutputText = useMemo(() => {
    if (!formats) return ''
    return formats[formatTab]
  }, [formats, formatTab])

  const parsedInput = useMemo(() => {
    if (!base64Input.trim()) return null
    return parseImageBase64Input(base64Input)
  }, [base64Input])

  const handleDownloadDecodedImage = () => {
    if (!parsedInput?.valid) return
    const ext = getExtensionFromMime(parsedInput.mimeType)
    const a = document.createElement('a')
    a.href = parsedInput.dataUri
    a.download = `decoded-image.${ext}`
    a.click()
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy notice */}
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm">
          <ShieldCheck className="w-4 h-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{text.privacyBanner}</span>
        </div>

        {/* Mode switch + presets + reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('img2base')}
              className={`btn btn-sm ${mode === 'img2base' ? 'btn-primary' : 'btn-secondary'}`}
            >
              {text.tabImg2Base}
            </button>
            <button
              type="button"
              onClick={() => setMode('base2img')}
              className={`btn btn-sm ${mode === 'base2img' ? 'btn-primary' : 'btn-secondary'}`}
            >
              {text.tabBase2Img}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5" />
              {text.presetsLabel}:
            </span>
            {IMAGE_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset)}
                className="btn-secondary btn-sm text-xs"
              >
                {preset.name[lang]}
              </button>
            ))}
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{text.reset}</span>
            </button>
          </div>
        </div>

        {mode === 'img2base' ? (
          <div className="flex flex-col gap-5">
            {/* Error banner */}
            {uploadError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Large file warning */}
            {meta?.isLargeFile && (
              <div
                role="status"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-sm"
              >
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{text.largeFileWarning}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Dropzone & Preview & Metrics */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`card p-6 flex flex-col items-center justify-center border-dashed border-2 transition-colors ${
                    isDragging
                      ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30'
                      : 'border-gray-300 dark:border-gray-700 hover:border-brand-500'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.svg"
                    onChange={e => {
                      const f = e.target.files?.[0]
                      if (f) processFile(f)
                      e.target.value = ''
                    }}
                    className="hidden"
                  />

                  {isReading ? (
                    <div className="py-12 text-sm text-gray-500">{text.reading}</div>
                  ) : dataUri ? (
                    <div className="flex flex-col items-center gap-3 w-full">
                      <div
                        className="w-full flex items-center justify-center p-4 rounded-xl border border-gray-200 dark:border-gray-800 min-h-[180px]"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)',
                          backgroundSize: '16px 16px',
                          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                        }}
                      >
                        <img
                          src={dataUri}
                          alt={altText || 'Preview'}
                          className="max-h-56 max-w-full object-contain rounded shadow-sm"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{text.changeImage}</span>
                      </button>
                    </div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          fileInputRef.current?.click()
                        }
                      }}
                      className="flex flex-col items-center gap-3 cursor-pointer py-8 text-center w-full"
                    >
                      <div className="p-4 bg-brand-50 dark:bg-brand-950/40 rounded-full text-brand-600 dark:text-brand-400">
                        <Upload className="w-8 h-8" />
                      </div>
                      <div className="text-sm font-semibold">
                        {isDragging ? text.dropActive : text.dropTitle}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{text.dropSub}</div>
                      <div className="text-xs text-gray-400 dark:text-gray-500">
                        {text.pasteHint}
                      </div>
                    </div>
                  )}
                </div>

                {/* Metrics Card */}
                {meta && metrics && (
                  <div className="card p-4 flex flex-col gap-3">
                    <div className="text-sm font-semibold">{text.metaTitle}</div>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                        <div className="text-gray-500 dark:text-gray-400">{text.metaFileName}</div>
                        <div className="font-mono font-medium mt-0.5 truncate" title={meta.name}>
                          {meta.name}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                        <div className="text-gray-500 dark:text-gray-400">{text.metaMime}</div>
                        <div className="font-mono font-medium mt-0.5">{meta.mimeType}</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                        <div className="text-gray-500 dark:text-gray-400">{text.metaDimensions}</div>
                        <div className="font-mono font-medium mt-0.5">
                          {meta.width && meta.height
                            ? `${meta.width} × ${meta.height} px`
                            : text.metaDimensionsUnknown}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                        <div className="text-gray-500 dark:text-gray-400">
                          {text.metaOriginalSize}
                        </div>
                        <div className="font-mono font-medium mt-0.5">
                          {formatFileSize(metrics.originalBytes)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                        <div className="text-gray-500 dark:text-gray-400">
                          {text.metaBase64Length}
                        </div>
                        <div className="font-mono font-medium mt-0.5">
                          {metrics.rawBase64Length.toLocaleString()} {text.charsUnit}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                        <div className="text-gray-500 dark:text-gray-400">
                          {text.metaDataUriLength}
                        </div>
                        <div className="font-mono font-medium mt-0.5">
                          {metrics.dataUriLength.toLocaleString()} {text.charsUnit}
                        </div>
                      </div>
                      <div className="col-span-2 p-2.5 rounded-lg bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-900 flex items-center justify-between">
                        <span className="text-gray-600 dark:text-gray-300">
                          {text.metaExpansion}
                        </span>
                        <span className="font-mono font-semibold text-brand-700 dark:text-brand-300">
                          +{metrics.expansionPercent.toFixed(1)}% ({metrics.ratio.toFixed(2)}×)
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Output Formats */}
              <div className="lg:col-span-7 card p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <FileCode2 className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <span>{text.outputTitle}</span>
                  </div>
                  <CopyButton text={activeOutputText} label={text.copyCurrent} />
                </div>

                {/* 4 Format Tabs */}
                <div className="flex flex-wrap gap-1.5 border-b border-gray-200 dark:border-gray-800 pb-3">
                  {(
                    [
                      ['dataUri', text.formatDataUri],
                      ['rawBase64', text.formatRawBase64],
                      ['htmlImg', text.formatHtmlImg],
                      ['cssBackground', text.formatCssBg],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormatTab(key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        formatTab === key
                          ? 'bg-brand-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* HTML options when htmlImg tab is active */}
                {formatTab === 'htmlImg' && (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-2">
                      <span className="text-gray-500 dark:text-gray-400">{text.altLabel}:</span>
                      <input
                        type="text"
                        value={altText}
                        onChange={e => setAltText(e.target.value)}
                        placeholder={text.altPlaceholder}
                        className="input py-1 px-2 text-xs w-40"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-600 dark:text-gray-300">
                      <input
                        type="checkbox"
                        checked={includeDimensions}
                        onChange={e => setIncludeDimensions(e.target.checked)}
                        className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span>{text.includeDims}</span>
                    </label>
                  </div>
                )}

                <textarea
                  value={activeOutputText}
                  readOnly
                  placeholder={text.outputPlaceholder}
                  rows={12}
                  className="editor-area resize-y text-xs font-mono leading-relaxed"
                />

                {/* One-click copy bar for all 4 formats */}
                {formats && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {text.quickCopyAll}
                    </span>
                    <CopyButton text={formats.rawBase64} label={text.formatRawBase64} />
                    <CopyButton text={formats.dataUri} label={text.formatDataUri} />
                    <CopyButton text={formats.htmlImg} label={text.formatHtmlImg} />
                    <CopyButton text={formats.cssBackground} label={text.formatCssBg} />
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Base64 -> Image mode */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="card p-5 flex flex-col gap-3">
              <label className="text-sm font-semibold">{text.base2ImgLabel}</label>
              <textarea
                value={base64Input}
                onChange={e => {
                  setBase64Input(e.target.value)
                  setDecodedDims(null)
                  setDecodeImgError(false)
                }}
                placeholder={text.base2ImgPlaceholder}
                rows={13}
                className="editor-area text-xs font-mono resize-y"
              />
              {parsedInput && !parsedInput.valid && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{getParseErrorMessage(parsedInput.errorCode, text)}</span>
                </div>
              )}
            </div>

            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{text.base2ImgPreviewTitle}</span>
                {parsedInput?.valid && (
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {parsedInput.mimeType} · {formatFileSize(parsedInput.estimatedBytes)}
                  </span>
                )}
              </div>

              <div
                className="w-full flex items-center justify-center min-h-[240px] rounded-xl border border-gray-200 dark:border-gray-800 p-4"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.16) 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              >
                {parsedInput?.valid && !decodeImgError ? (
                  <img
                    src={parsedInput.dataUri}
                    alt="Base64 Preview"
                    onLoad={e => {
                      const img = e.currentTarget
                      setDecodedDims({ width: img.naturalWidth, height: img.naturalHeight })
                    }}
                    onError={() => setDecodeImgError(true)}
                    className="max-h-64 max-w-full object-contain rounded shadow-sm"
                  />
                ) : decodeImgError ? (
                  <div className="flex flex-col items-center text-red-500 gap-2 text-center px-4">
                    <AlertCircle className="w-8 h-8" />
                    <span className="text-xs">{text.base2ImgLoadError}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-gray-400 gap-2 text-center">
                    <ImageIcon className="w-10 h-10 opacity-40" />
                    <span className="text-xs">{text.base2ImgWaiting}</span>
                  </div>
                )}
              </div>

              {parsedInput?.valid && !decodeImgError && (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500">{text.base2ImgMime}</div>
                    <div className="font-mono font-medium mt-0.5">{parsedInput.mimeType}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500">{text.base2ImgEstimatedSize}</div>
                    <div className="font-mono font-medium mt-0.5">
                      {formatFileSize(parsedInput.estimatedBytes)}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500">{text.base2ImgDimensions}</div>
                    <div className="font-mono font-medium mt-0.5">
                      {decodedDims ? `${decodedDims.width} × ${decodedDims.height}` : '—'}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleDownloadDecodedImage}
                disabled={!parsedInput?.valid || decodeImgError}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{text.base2ImgDownload}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
