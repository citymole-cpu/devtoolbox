import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  Binary,
  Download,
  FileCode2,
  FileText,
  Info,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  BASE64_SAMPLES,
  Base64Error,
  buildDataUri,
  decodeBase64ToBytes,
  decodeBase64ToText,
  encodeBytesToBase64,
  encodeTextToBase64,
  formatByteSize,
  getUtf8ByteLength,
  inferExtension,
  type Base64Direction,
  type Base64ErrorCode,
} from '../../lib/base64Encoder'

type ToolMode = 'text' | 'file'
type FileSubMode = 'encode' | 'decode'

interface UploadedFileState {
  name: string
  mimeType: string
  bytes: Uint8Array
}

const PREVIEW_CHAR_LIMIT = 200_000

export default function Base64Encoder() {
  const { language } = useI18n()

  const [mode, setMode] = useState<ToolMode>('text')

  // Text mode state
  const [direction, setDirection] = useState<Base64Direction>('encode')
  const [urlSafe, setUrlSafe] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [isTextDragging, setIsTextDragging] = useState(false)
  const [textDropError, setTextDropError] = useState<string | null>(null)
  const txtInputRef = useRef<HTMLInputElement | null>(null)

  // File mode state
  const [fileSubMode, setFileSubMode] = useState<FileSubMode>('encode')
  const [uploadedFile, setUploadedFile] = useState<UploadedFileState | null>(null)
  const [includeDataUri, setIncludeDataUri] = useState(false)
  const [fileUrlSafe, setFileUrlSafe] = useState(false)
  const [isFileDragging, setIsFileDragging] = useState(false)
  const anyFileInputRef = useRef<HTMLInputElement | null>(null)

  // File decode state
  const [fileBase64Input, setFileBase64Input] = useState('')
  const [fileDecodeUrlSafe, setFileDecodeUrlSafe] = useState(false)
  const [customFilename, setCustomFilename] = useState('')

  const ui = useMemo(() => {
    const errorMessages = (code: Base64ErrorCode): string => {
      if (language === 'en-US') {
        switch (code) {
          case 'URL_SAFE_CHAR_IN_STANDARD':
            return 'Detected URL-safe characters (- or _). Enable URL-safe mode or check your Base64 input.'
          case 'STANDARD_CHAR_IN_URL_SAFE':
            return 'Detected standard Base64 characters (+ or /). Switch to Standard Base64 mode to decode.'
          case 'INVALID_PADDING':
            return 'Invalid Base64 padding: "=" may only appear at the end of the string.'
          case 'INVALID_LENGTH':
            return 'Invalid Base64 length: check for missing characters or "=" padding.'
          case 'INVALID_DATA_URI':
            return 'Invalid Data URI format. Expected "data:[mediatype];base64,<data>".'
          case 'INVALID_UTF8':
            return 'Decoded bytes are not valid UTF-8 text. Use File Mode to restore binary files.'
          default:
            return 'Invalid Base64 input: contains unsupported characters.'
        }
      }
      if (language === 'ja-JP') {
        switch (code) {
          case 'URL_SAFE_CHAR_IN_STANDARD':
            return 'URL セーフ文字（- または _）が含まれています。URL セーフモードを有効にするか入力を確認してください。'
          case 'STANDARD_CHAR_IN_URL_SAFE':
            return '標準 Base64 文字（+ または /）が含まれています。標準モードに切り替えてください。'
          case 'INVALID_PADDING':
            return 'パディング形式が無効です。"=" は末尾にのみ配置できます。'
          case 'INVALID_LENGTH':
            return 'Base64 文字列の長さが不正です。文字の欠落または "=" パディングを確認してください。'
          case 'INVALID_DATA_URI':
            return 'Data URI の形式が無効です。"data:[mediatype];base64,<data>" 形式で入力してください。'
          case 'INVALID_UTF8':
            return 'デコード結果は有効な UTF-8 テキストではありません。バイナリはファイルモードをご利用ください。'
          default:
            return '無効な Base64 入力です。使用できない文字が含まれています。'
        }
      }
      switch (code) {
        case 'URL_SAFE_CHAR_IN_STANDARD':
          return '检测到 URL 安全字符（- 或 _），请开启“URL 安全模式”或检查输入内容。'
        case 'STANDARD_CHAR_IN_URL_SAFE':
          return '检测到标准 Base64 字符（+ 或 /），请切回“标准 Base64”模式后再解码。'
        case 'INVALID_PADDING':
          return 'Base64 填充符（=）位置不合法，只能出现在字符串末尾。'
        case 'INVALID_LENGTH':
          return 'Base64 字符串长度不合法，请检查是否缺少字符或末尾 "=" 填充。'
        case 'INVALID_DATA_URI':
          return 'Data URI 格式无效，应为 "data:[mediatype];base64,<data>"。'
        case 'INVALID_UTF8':
          return '解码后的字节不是有效的 UTF-8 文本，若为二进制文件请切换到“文件模式”还原下载。'
        default:
          return '非法 Base64 输入：包含无效字符或格式错误。'
      }
    }

    if (language === 'en-US') {
      return {
        errorMessages,
        modeText: 'Text Mode',
        modeFile: 'File Mode',
        encode: 'Encode',
        decode: 'Decode',
        variantLabel: 'Variant:',
        variantStandard: 'Standard Base64',
        variantUrlSafe: 'URL-Safe (- _ no padding)',
        swapBtn: 'Swap',
        samplesLabel: 'Samples:',
        sampleChinese: 'Chinese + Emoji',
        sampleJson: 'JSON Snippet',
        importTxt: 'Import .txt',
        clear: 'Clear',
        textInputLabel: 'Source Text',
        base64InputLabel: 'Base64 Input',
        textOutputLabel: 'UTF-8 Text Output',
        base64OutputLabel: 'Base64 Output',
        textPlaceholder: 'Enter or paste text, or drag & drop a .txt file here...',
        base64Placeholder: 'Paste Base64 string to decode (or drag & drop a .txt file)...',
        outputPlaceholder: 'Conversion result will appear here...',
        dropTxtHint: 'Release to load .txt file',
        txtTypeError: 'Please upload or drop a .txt plain text file.',
        downloadTxt: 'Download .txt',
        bytesLabel: 'bytes',
        charsLabel: 'chars',
        fileSubEncode: 'File → Base64',
        fileSubDecode: 'Base64 → File',
        uploadZoneTitle: 'Click to upload or drag & drop any file here',
        uploadZoneSub: 'Processed 100% locally in your browser — zero server uploads',
        includeDataUri: 'Include Data URI prefix (data:...;base64,)',
        dataUriNote: 'Data URI uses standard Base64 encoding',
        fileNameLabel: 'File Name',
        mimeTypeLabel: 'MIME Type',
        originalSizeLabel: 'Original Size',
        encodedSizeLabel: 'Encoded Size',
        decodedSizeLabel: 'Restored Size',
        overheadLabel: 'Ratio',
        truncatedNotice: (total: number) =>
          `Preview truncated to first ${PREVIEW_CHAR_LIMIT.toLocaleString()} characters (total ${total.toLocaleString()} chars). Copy and Download .txt still use the full output.`,
        fileBase64InputLabel: 'Paste Base64 or Data URI',
        fileBase64Placeholder:
          'Paste raw Base64 or "data:image/png;base64,..." string to restore and download as file...',
        outputFilenameLabel: 'Download Filename',
        outputFilenamePlaceholder: 'e.g. restored.png',
        downloadRestoredFile: 'Download File',
        detectedMimeLabel: 'Detected Type',
        featureHint:
          'Runs purely in your browser using TextEncoder/TextDecoder for lossless UTF-8 (Chinese & Emoji), RFC 4648 Standard & URL-safe (- / _ without padding) variants, plus local file encoding/restoration.',
      }
    }

    if (language === 'ja-JP') {
      return {
        errorMessages,
        modeText: 'テキストモード',
        modeFile: 'ファイルモード',
        encode: 'エンコード',
        decode: 'デコード',
        variantLabel: '形式:',
        variantStandard: '標準 Base64',
        variantUrlSafe: 'URL セーフ (- _ パディングなし)',
        swapBtn: '入出力を入替',
        samplesLabel: 'サンプル:',
        sampleChinese: '中国語 + 絵文字',
        sampleJson: 'JSON スニペット',
        importTxt: '.txt を読込',
        clear: 'クリア',
        textInputLabel: '元のテキスト',
        base64InputLabel: 'Base64 入力',
        textOutputLabel: 'UTF-8 テキスト出力',
        base64OutputLabel: 'Base64 出力',
        textPlaceholder: 'テキストを入力・貼り付け、または .txt ファイルをドロップ...',
        base64Placeholder: 'デコードする Base64 文字列を貼り付け（.txt ドロップ可）...',
        outputPlaceholder: '変換結果がここに表示されます...',
        dropTxtHint: 'ドロップして .txt を読み込む',
        txtTypeError: '.txt 形式のテキストファイルを選択してください。',
        downloadTxt: '.txt を保存',
        bytesLabel: 'バイト',
        charsLabel: '文字',
        fileSubEncode: 'ファイル → Base64',
        fileSubDecode: 'Base64 → ファイル',
        uploadZoneTitle: 'クリックまたはドラッグ＆ドロップでファイルを選択',
        uploadZoneSub: 'ブラウザ内で完結処理 — サーバーへのアップロードはありません',
        includeDataUri: 'Data URI プレフィックスを付与 (data:...;base64,)',
        dataUriNote: 'Data URI 形式は標準 Base64 を使用します',
        fileNameLabel: 'ファイル名',
        mimeTypeLabel: 'MIME タイプ',
        originalSizeLabel: '元のサイズ',
        encodedSizeLabel: 'エンコード後サイズ',
        decodedSizeLabel: '復元後サイズ',
        overheadLabel: '比率',
        truncatedNotice: (total: number) =>
          `プレビューは先頭 ${PREVIEW_CHAR_LIMIT.toLocaleString()} 文字のみ表示しています（全 ${total.toLocaleString()} 文字）。コピーと .txt 保存には全データが使われます。`,
        fileBase64InputLabel: 'Base64 または Data URI を貼り付け',
        fileBase64Placeholder:
          '生の Base64 または "data:image/png;base64,..." を貼り付けてファイルとして復元保存...',
        outputFilenameLabel: '保存ファイル名',
        outputFilenamePlaceholder: '例: restored.png',
        downloadRestoredFile: 'ファイルを保存',
        detectedMimeLabel: '検出タイプ',
        featureHint:
          'TextEncoder/TextDecoder による UTF-8（日本語・中国語・絵文字）完全対応。標準 Base64 と URL セーフ（- / _・パディングなし）、および任意ファイルの双方向変換に対応しています。',
      }
    }

    return {
      errorMessages,
      modeText: '文本模式',
      modeFile: '文件模式',
      encode: '编码',
      decode: '解码',
      variantLabel: '编码变体:',
      variantStandard: '标准 Base64',
      variantUrlSafe: 'URL 安全 (- _ 无填充)',
      swapBtn: '互换输入输出',
      samplesLabel: '示例:',
      sampleChinese: '中文短句',
      sampleJson: 'JSON 片段',
      importTxt: '导入 .txt',
      clear: '清空',
      textInputLabel: '原始文本',
      base64InputLabel: 'Base64 输入',
      textOutputLabel: 'UTF-8 文本结果',
      base64OutputLabel: 'Base64 结果',
      textPlaceholder: '在此输入或粘贴文本，也支持直接拖入 .txt 文件...',
      base64Placeholder: '在此粘贴待解码的 Base64 字符串（也支持拖入 .txt 文件）...',
      outputPlaceholder: '转换结果将实时显示在这里...',
      dropTxtHint: '松开以导入 .txt 文件',
      txtTypeError: '请上传或拖入 .txt 纯文本文件。',
      downloadTxt: '下载 .txt',
      bytesLabel: '字节',
      charsLabel: '字符',
      fileSubEncode: '文件 → Base64',
      fileSubDecode: 'Base64 → 文件',
      uploadZoneTitle: '点击上传或拖入任意文件',
      uploadZoneSub: '纯前端本地读取转换，文件不会上传到任何服务器',
      includeDataUri: '包含 Data URI 前缀 (data:...;base64,)',
      dataUriNote: '开启 Data URI 时按规范使用标准 Base64 编码',
      fileNameLabel: '文件名',
      mimeTypeLabel: 'MIME 类型',
      originalSizeLabel: '原始大小',
      encodedSizeLabel: '编码后大小',
      decodedSizeLabel: '还原后大小',
      overheadLabel: '体积比',
      truncatedNotice: (total: number) =>
        `预览已截断为前 ${PREVIEW_CHAR_LIMIT.toLocaleString()} 个字符（共 ${total.toLocaleString()} 字符），复制与下载 .txt 仍保留完整内容。`,
      fileBase64InputLabel: '粘贴 Base64 或 Data URI',
      fileBase64Placeholder:
        '粘贴纯 Base64 字符串或 "data:image/png;base64,..."，即可还原下载为原始文件...',
      outputFilenameLabel: '保存文件名',
      outputFilenamePlaceholder: '例如 restored.png',
      downloadRestoredFile: '下载还原文件',
      detectedMimeLabel: '识别类型',
      featureHint:
        '纯前端运行：文本模式使用 TextEncoder/TextDecoder 无损处理 UTF-8（中文与 Emoji），支持标准与 URL 安全（- / _ 且无填充）变体；文件模式支持任意文件转 Base64（含 Data URI 开关）及 Base64 还原下载。',
    }
  }, [language])

  // Compute Text Mode conversion
  const textResult = useMemo<{ output: string; error: string | null }>(() => {
    if (!textInput) return { output: '', error: null }
    try {
      if (direction === 'encode') {
        return { output: encodeTextToBase64(textInput, urlSafe), error: null }
      }
      return { output: decodeBase64ToText(textInput, urlSafe), error: null }
    } catch (err) {
      if (err instanceof Base64Error) {
        return { output: '', error: ui.errorMessages(err.code) }
      }
      return {
        output: '',
        error: err instanceof Error ? err.message : ui.errorMessages('INVALID_CHARACTERS'),
      }
    }
  }, [textInput, direction, urlSafe, ui])

  const textInputBytes = useMemo(() => getUtf8ByteLength(textInput), [textInput])
  const textOutputBytes = useMemo(
    () => getUtf8ByteLength(textResult.output),
    [textResult.output]
  )

  // Compute File Encode conversion
  const fileEncodedOutput = useMemo(() => {
    if (!uploadedFile) return ''
    if (includeDataUri) {
      return buildDataUri(uploadedFile.bytes, uploadedFile.mimeType)
    }
    return encodeBytesToBase64(uploadedFile.bytes, fileUrlSafe)
  }, [uploadedFile, includeDataUri, fileUrlSafe])

  const fileEncodedPreview = useMemo(() => {
    if (fileEncodedOutput.length <= PREVIEW_CHAR_LIMIT) return fileEncodedOutput
    return fileEncodedOutput.slice(0, PREVIEW_CHAR_LIMIT)
  }, [fileEncodedOutput])

  // Compute File Decode conversion
  const fileDecodedResult = useMemo<{
    bytes: Uint8Array | null
    mimeType: string | null
    inferredExt: string
    error: string | null
  }>(() => {
    if (!fileBase64Input.trim()) {
      return { bytes: null, mimeType: null, inferredExt: 'bin', error: null }
    }
    try {
      const { bytes, mimeType } = decodeBase64ToBytes(fileBase64Input, {
        urlSafe: fileDecodeUrlSafe,
        allowDataUri: true,
      })
      const inferredExt = inferExtension(bytes, mimeType)
      return { bytes, mimeType, inferredExt, error: null }
    } catch (err) {
      if (err instanceof Base64Error) {
        return { bytes: null, mimeType: null, inferredExt: 'bin', error: ui.errorMessages(err.code) }
      }
      return {
        bytes: null,
        mimeType: null,
        inferredExt: 'bin',
        error: ui.errorMessages('INVALID_CHARACTERS'),
      }
    }
  }, [fileBase64Input, fileDecodeUrlSafe, ui])

  // Text Mode handlers
  const handleLoadTxtFile = async (file: File) => {
    const isTxt =
      file.name.toLowerCase().endsWith('.txt') ||
      file.type === 'text/plain' ||
      file.type === ''
    if (!isTxt) {
      setTextDropError(ui.txtTypeError)
      return
    }
    setTextDropError(null)
    const content = await file.text()
    setTextInput(content)
  }

  const handleTextFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await handleLoadTxtFile(file)
  }

  const handleTextDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsTextDragging(true)
  }

  const handleTextDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsTextDragging(false)
  }

  const handleTextDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsTextDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) await handleLoadTxtFile(file)
  }

  const handleSwapText = () => {
    if (textResult.error) return
    const nextDir: Base64Direction = direction === 'encode' ? 'decode' : 'encode'
    setDirection(nextDir)
    setTextInput(textResult.output)
    setTextDropError(null)
  }

  const handleApplySample = (sampleId: 'chinese' | 'json') => {
    const sample = BASE64_SAMPLES.find(s => s.id === sampleId)
    if (!sample) return
    setDirection('encode')
    setTextInput(sample.text)
    setTextDropError(null)
  }

  const handleDownloadTextOutput = () => {
    if (!textResult.output) return
    const filename = direction === 'encode' ? 'base64-encoded.txt' : 'base64-decoded.txt'
    downloadFile(textResult.output, filename, 'text/plain;charset=utf-8')
  }

  // File Mode handlers
  const handleLoadAnyFile = async (file: File) => {
    const buffer = await file.arrayBuffer()
    setUploadedFile({
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      bytes: new Uint8Array(buffer),
    })
  }

  const handleAnyFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await handleLoadAnyFile(file)
  }

  const handleFileDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsFileDragging(true)
  }

  const handleFileDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsFileDragging(false)
  }

  const handleFileDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsFileDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) await handleLoadAnyFile(file)
  }

  const handleDownloadRestoredFile = () => {
    if (!fileDecodedResult.bytes) return
    const fallbackName = `decoded.${fileDecodedResult.inferredExt}`
    const targetName = customFilename.trim() || fallbackName
    const copy = new Uint8Array(fileDecodedResult.bytes)
    const blob = new Blob([copy], {
      type: fileDecodedResult.mimeType || 'application/octet-stream',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = targetName
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadFileBase64Txt = () => {
    if (!fileEncodedOutput) return
    const baseName = uploadedFile?.name ? `${uploadedFile.name}.base64.txt` : 'file-base64.txt'
    downloadFile(fileEncodedOutput, baseName, 'text/plain;charset=utf-8')
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Mode Switcher */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-1 bg-gray-50 dark:bg-gray-800/70">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                mode === 'text'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>{ui.modeText}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('file')}
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                mode === 'file'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <FileCode2 className="w-4 h-4" />
              <span>{ui.modeFile}</span>
            </button>
          </div>

          {mode === 'text' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.samplesLabel}
              </span>
              <button
                type="button"
                onClick={() => handleApplySample('chinese')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100 dark:hover:bg-brand-900/60 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleChinese}</span>
              </button>
              <button
                type="button"
                onClick={() => handleApplySample('json')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.sampleJson}</span>
              </button>
            </div>
          )}
        </div>

        {/* TEXT MODE */}
        {mode === 'text' && (
          <>
            {/* Text Controls Bar */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {/* Encode / Decode toggle */}
                <div className="inline-flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setDirection('encode')}
                    className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      direction === 'encode'
                        ? 'bg-brand-600 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ui.encode}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection('decode')}
                    className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      direction === 'decode'
                        ? 'bg-brand-600 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ui.decode}
                  </button>
                </div>

                {/* Variant toggle */}
                <div className="inline-flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setUrlSafe(false)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                      !urlSafe
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ui.variantStandard}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUrlSafe(true)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                      urlSafe
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {ui.variantUrlSafe}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={txtInputRef}
                  type="file"
                  accept=".txt,text/plain"
                  onChange={handleTextFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => txtInputRef.current?.click()}
                  className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{ui.importTxt}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSwapText}
                  disabled={!textResult.output || Boolean(textResult.error)}
                  className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700 disabled:opacity-40"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{ui.swapBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTextInput('')
                    setTextDropError(null)
                  }}
                  disabled={!textInput}
                  className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{ui.clear}</span>
                </button>
              </div>
            </div>

            {textDropError && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{textDropError}</span>
              </div>
            )}

            {/* Side-by-side Input / Output */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Input Card */}
              <div
                onDragOver={handleTextDragOver}
                onDragLeave={handleTextDragLeave}
                onDrop={handleTextDrop}
                className={`relative bg-white dark:bg-gray-900 border rounded-xl overflow-hidden flex flex-col transition-colors ${
                  isTextDragging
                    ? 'border-brand-500 ring-2 ring-brand-500/30'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2 bg-gray-50/70 dark:bg-gray-800/40">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {direction === 'encode' ? ui.textInputLabel : ui.base64InputLabel}
                  </span>
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {textInput.length.toLocaleString()} {ui.charsLabel} ·{' '}
                    {textInputBytes.toLocaleString()} {ui.bytesLabel}
                  </span>
                </div>

                <textarea
                  value={textInput}
                  onChange={(e) => {
                    setTextInput(e.target.value)
                    setTextDropError(null)
                  }}
                  placeholder={
                    direction === 'encode' ? ui.textPlaceholder : ui.base64Placeholder
                  }
                  spellCheck={false}
                  className="w-full min-h-[260px] flex-1 p-4 bg-transparent text-sm font-mono text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none resize-y"
                />

                {isTextDragging && (
                  <div className="absolute inset-0 bg-brand-50/90 dark:bg-brand-950/90 flex flex-col items-center justify-center gap-2 pointer-events-none">
                    <Upload className="w-8 h-8 text-brand-600 dark:text-brand-400" />
                    <span className="text-sm font-medium text-brand-700 dark:text-brand-300">
                      {ui.dropTxtHint}
                    </span>
                  </div>
                )}
              </div>

              {/* Output Card */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2 bg-gray-50/70 dark:bg-gray-800/40">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {direction === 'encode' ? ui.base64OutputLabel : ui.textOutputLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {textResult.output.length.toLocaleString()} {ui.charsLabel} ·{' '}
                      {textOutputBytes.toLocaleString()} {ui.bytesLabel}
                    </span>
                    <CopyButton text={textResult.output} />
                    <button
                      type="button"
                      onClick={handleDownloadTextOutput}
                      disabled={!textResult.output}
                      className="btn-ghost btn-sm inline-flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{ui.downloadTxt}</span>
                    </button>
                  </div>
                </div>

                {textResult.error ? (
                  <div className="p-4 flex-1 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300 bg-red-50/60 dark:bg-red-950/20">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{textResult.error}</span>
                  </div>
                ) : (
                  <textarea
                    value={textResult.output}
                    readOnly
                    placeholder={ui.outputPlaceholder}
                    spellCheck={false}
                    className="w-full min-h-[260px] flex-1 p-4 bg-transparent text-sm font-mono text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none resize-y"
                  />
                )}
              </div>
            </div>
          </>
        )}

        {/* FILE MODE */}
        {mode === 'file' && (
          <>
            {/* File Sub-Mode Bar */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setFileSubMode('encode')}
                  className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    fileSubMode === 'encode'
                      ? 'bg-brand-600 text-white'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.fileSubEncode}
                </button>
                <button
                  type="button"
                  onClick={() => setFileSubMode('decode')}
                  className={`px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    fileSubMode === 'decode'
                      ? 'bg-brand-600 text-white'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.fileSubDecode}
                </button>
              </div>

              {fileSubMode === 'encode' ? (
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeDataUri}
                      onChange={(e) => setIncludeDataUri(e.target.checked)}
                      className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{ui.includeDataUri}</span>
                  </label>

                  {includeDataUri ? (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.dataUriNote}
                    </span>
                  ) : (
                    <div className="inline-flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={() => setFileUrlSafe(false)}
                        className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                          !fileUrlSafe
                            ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {ui.variantStandard}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFileUrlSafe(true)}
                        className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                          fileUrlSafe
                            ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {ui.variantUrlSafe}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="inline-flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setFileDecodeUrlSafe(false)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                      !fileDecodeUrlSafe
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.variantStandard}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFileDecodeUrlSafe(true)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                      fileDecodeUrlSafe
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.variantUrlSafe}
                  </button>
                </div>
              )}
            </div>

            {fileSubMode === 'encode' ? (
              <div className="flex flex-col gap-4">
                {/* Upload Zone */}
                <input
                  ref={anyFileInputRef}
                  type="file"
                  onChange={handleAnyFileChange}
                  className="hidden"
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => anyFileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      anyFileInputRef.current?.click()
                    }
                  }}
                  onDragOver={handleFileDragOver}
                  onDragLeave={handleFileDragLeave}
                  onDrop={handleFileDrop}
                  className={`cursor-pointer bg-white dark:bg-gray-900 border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    isFileDragging
                      ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                      : 'border-gray-300 dark:border-gray-700 hover:border-brand-400 dark:hover:border-brand-600'
                  }`}
                >
                  <Upload className="w-8 h-8 mx-auto mb-2 text-brand-500" />
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {ui.uploadZoneTitle}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {ui.uploadZoneSub}
                  </p>
                </div>

                {uploadedFile && (
                  <>
                    {/* Size & Metadata Stats */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.fileNameLabel}
                        </div>
                        <div className="mt-1 text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {uploadedFile.name}
                        </div>
                        <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 truncate">
                          {ui.mimeTypeLabel}: {uploadedFile.mimeType}
                        </div>
                      </div>

                      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.originalSizeLabel}
                        </div>
                        <div className="mt-1 text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                          {formatByteSize(uploadedFile.bytes.length)}
                        </div>
                        <div className="mt-0.5 text-xs font-mono text-gray-500 dark:text-gray-400">
                          {uploadedFile.bytes.length.toLocaleString()} {ui.bytesLabel}
                        </div>
                      </div>

                      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.encodedSizeLabel}
                        </div>
                        <div className="mt-1 text-lg font-semibold font-mono text-brand-600 dark:text-brand-400">
                          {formatByteSize(fileEncodedOutput.length)}
                        </div>
                        <div className="mt-0.5 text-xs font-mono text-gray-500 dark:text-gray-400">
                          {fileEncodedOutput.length.toLocaleString()} {ui.charsLabel}
                        </div>
                      </div>

                      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.overheadLabel}
                        </div>
                        <div className="mt-1 text-lg font-semibold font-mono text-gray-900 dark:text-gray-100">
                          {uploadedFile.bytes.length > 0
                            ? `${((fileEncodedOutput.length / uploadedFile.bytes.length) * 100).toFixed(1)}%`
                            : '0%'}
                        </div>
                        <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          Base64 (~133%)
                        </div>
                      </div>
                    </div>

                    {/* Encoded Output Box */}
                    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2 bg-gray-50/70 dark:bg-gray-800/40">
                        <div className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
                          <Binary className="w-4 h-4 text-brand-500" />
                          <span>{ui.base64OutputLabel}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CopyButton text={fileEncodedOutput} />
                          <button
                            type="button"
                            onClick={handleDownloadFileBase64Txt}
                            disabled={!fileEncodedOutput}
                            className="btn-ghost btn-sm inline-flex items-center gap-1.5"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{ui.downloadTxt}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setUploadedFile(null)}
                            className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-red-600 dark:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{ui.clear}</span>
                          </button>
                        </div>
                      </div>

                      {fileEncodedOutput.length > PREVIEW_CHAR_LIMIT && (
                        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                          {ui.truncatedNotice(fileEncodedOutput.length)}
                        </div>
                      )}

                      <textarea
                        value={fileEncodedPreview}
                        readOnly
                        spellCheck={false}
                        className="w-full min-h-[220px] p-4 bg-transparent text-xs font-mono text-gray-900 dark:text-gray-100 focus:outline-none resize-y break-all"
                      />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2 bg-gray-50/70 dark:bg-gray-800/40">
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {ui.fileBase64InputLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                        {formatByteSize(fileBase64Input.trim().length)} (
                        {fileBase64Input.trim().length.toLocaleString()} {ui.charsLabel})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFileBase64Input('')
                          setCustomFilename('')
                        }}
                        disabled={!fileBase64Input}
                        className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{ui.clear}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={fileBase64Input}
                    onChange={(e) => setFileBase64Input(e.target.value)}
                    placeholder={ui.fileBase64Placeholder}
                    spellCheck={false}
                    className="w-full min-h-[200px] p-4 bg-transparent text-xs font-mono text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none resize-y break-all"
                  />
                </div>

                {fileDecodedResult.error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{fileDecodedResult.error}</span>
                  </div>
                )}

                {fileDecodedResult.bytes && (
                  <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.encodedSizeLabel}
                        </div>
                        <div className="mt-1 text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                          {formatByteSize(fileBase64Input.trim().length)}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.decodedSizeLabel}
                        </div>
                        <div className="mt-1 text-base font-semibold font-mono text-brand-600 dark:text-brand-400">
                          {formatByteSize(fileDecodedResult.bytes.length)} (
                          {fileDecodedResult.bytes.length.toLocaleString()} {ui.bytesLabel})
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.detectedMimeLabel}
                        </div>
                        <div className="mt-1 text-sm font-mono text-gray-900 dark:text-gray-100 truncate">
                          {fileDecodedResult.mimeType || `.${fileDecodedResult.inferredExt}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                          {ui.outputFilenameLabel}
                        </label>
                        <input
                          type="text"
                          value={customFilename}
                          onChange={(e) => setCustomFilename(e.target.value)}
                          placeholder={`decoded.${fileDecodedResult.inferredExt}`}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadRestoredFile}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        <span>{ui.downloadRestoredFile}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Feature Note */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 text-xs text-gray-600 dark:text-gray-400">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-brand-500" />
          <span>{ui.featureHint}</span>
        </div>
      </div>
    </ToolPage>
  )
}
