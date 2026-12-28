import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_PARAGRAPH_GAP_MS,
  RECOGNITION_LANGUAGES,
  buildExportFilename,
  commitInterimSegment,
  computeTranscriptStats,
  createInitialMergeState,
  extractRecognitionResults,
  formatDuration,
  formatParagraphs,
  generateSrtExport,
  generateTxtExport,
  getDefaultRecognitionLang,
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  mergeTranscriptBatch,
  normalizeSegmentText,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionLike,
  type TranscriptMergeState,
  type TranscriptSegment,
} from '../../lib/speechToText'
import {
  AlertTriangle,
  AlignLeft,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  Globe,
  Info,
  Mic,
  MicOff,
  Pencil,
  ShieldCheck,
  Sparkles,
  Square,
  Subtitles,
  Trash2,
} from 'lucide-react'

type RecognitionStatus = 'idle' | 'starting' | 'listening' | 'stopped' | 'error'
type ViewMode = 'paragraphs' | 'timeline'
type CopyTarget = 'txt' | 'srt' | null
type ErrorKind =
  | 'not-allowed'
  | 'service-not-allowed'
  | 'audio-capture'
  | 'no-speech'
  | 'network'
  | 'aborted'
  | 'unknown'

interface LocaleText {
  unsupportedTitle: string
  unsupportedDesc: string
  serviceNoticeTitle: string
  serviceNoticeBody: string
  zeroPersistBadge: string
  startBtn: string
  stopBtn: string
  clearBtn: string
  statusLabels: Record<RecognitionStatus, string>
  errorMessages: Record<ErrorKind, string>
  languageLabel: string
  optionsTitle: string
  continuousLabel: string
  interimLabel: string
  punctuationLabel: string
  appendPeriodLabel: string
  includeTimestampsLabel: string
  paragraphGapLabel: string
  gapUnit: (sec: string) => string
  transcriptTitle: string
  viewParagraphs: string
  viewTimeline: string
  liveInterimLabel: string
  emptyTitle: string
  emptyHint: string
  copyTxt: string
  copySrt: string
  copied: string
  downloadTxt: string
  downloadSrt: string
  statsWords: (n: number) => string
  statsChars: (n: number) => string
  statsSegments: (n: number) => string
  statsDuration: (s: string) => string
  editSegment: string
  deleteSegment: string
  saveEdit: string
  cancelEdit: string
  srtPreviewTitle: string
  srtPreviewEmpty: string
  noPersistNote: string
  guideTitle: string
  guideItems: readonly { title: string; body: string }[]
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    unsupportedTitle: '当前浏览器不支持语音识别（Web Speech Recognition API）',
    unsupportedDesc:
      '你当前的浏览器或运行环境未提供 SpeechRecognition / webkitSpeechRecognition 接口。建议使用支持该接口的桌面或移动端现代浏览器打开本页面。',
    serviceNoticeTitle: '识别服务与隐私说明',
    serviceNoticeBody:
      '本工具通过浏览器原生语音识别接口工作；实际语音识别由浏览器提供的识别服务完成（部分浏览器会将音频发送至其云端服务进行转写），并非纯本地离线识别。除浏览器自身识别服务外，本工具不发起任何自有网络请求、不上传转写文本到第三方服务器，且零持久化（不写入 localStorage）。',
    zeroPersistBadge: '零自有请求 · 零持久化',
    startBtn: '开始识别',
    stopBtn: '停止识别',
    clearBtn: '清空内容',
    statusLabels: {
      idle: '就绪',
      starting: '正在启动麦克风...',
      listening: '正在聆听并实时转写...',
      stopped: '已停止',
      error: '识别出错',
    },
    errorMessages: {
      'not-allowed': '麦克风权限被拒绝，请在浏览器地址栏或系统设置中允许访问麦克风后重试。',
      'service-not-allowed': '当前环境禁止使用浏览器语音识别服务（例如非 HTTPS 页面或策略限制）。',
      'audio-capture': '未检测到可用麦克风设备，请检查输入设备连接是否正常。',
      'no-speech': '暂时未检测到语音输入，请靠近麦克风说话或检查输入音量。',
      network: '浏览器语音识别服务网络连接失败，请检查网络后重试。',
      aborted: '语音识别已被中断。',
      unknown: '语音识别出现未知错误，请重试或切换浏览器。',
    },
    languageLabel: '识别语言',
    optionsTitle: '转写与导出设置',
    continuousLabel: '连续识别模式（自动保持聆听）',
    interimLabel: '实时显示临时识别结果',
    punctuationLabel: '自动清理标点与空格',
    appendPeriodLabel: '句末自动补全标点',
    includeTimestampsLabel: 'TXT 导出包含时间戳',
    paragraphGapLabel: '自动分段停顿阈值',
    gapUnit: sec => `${sec} 秒`,
    transcriptTitle: '转写结果',
    viewParagraphs: '段落视图',
    viewTimeline: '时间轴视图',
    liveInterimLabel: '实时识别中',
    emptyTitle: '尚未开始转写',
    emptyHint: '选择识别语言后点击「开始识别」，对着麦克风说话即可实时看到文字转写。',
    copyTxt: '复制 TXT',
    copySrt: '复制 SRT',
    copied: '已复制',
    downloadTxt: '下载 TXT',
    downloadSrt: '下载 SRT',
    statsWords: n => `${n} 词/字`,
    statsChars: n => `${n} 字符`,
    statsSegments: n => `${n} 片段`,
    statsDuration: s => `时长 ${s}`,
    editSegment: '编辑',
    deleteSegment: '删除',
    saveEdit: '保存',
    cancelEdit: '取消',
    srtPreviewTitle: 'SRT 字幕预览',
    srtPreviewEmpty: '完成至少一条有效转写片段后，这里会实时生成可导出的 SRT 时间轴字幕。',
    noPersistNote: '所有转写内容仅保存在当前页面内存中，刷新或关闭页面后自动清除，不会写入 localStorage。',
    guideTitle: '使用提示',
    guideItems: [
      {
        title: '语言切换',
        body: '开始前选择对应口语的识别语言（中文/英语/日语），识别准确率会显著提升。',
      },
      {
        title: '停顿分段与去重',
        body: '系统会自动分离临时结果与已确认片段，合并重复片段并按停顿时长自动划分段落。',
      },
      {
        title: '校对与导出',
        body: '切换到「时间轴视图」可直接修订识别错字或删除多余片段，再一键复制或下载 TXT / SRT 文件。',
      },
    ],
  },
  'en-US': {
    unsupportedTitle: 'Speech Recognition is not supported in this browser',
    unsupportedDesc:
      'Your current browser or environment does not expose the SpeechRecognition / webkitSpeechRecognition API. Please try a modern desktop or mobile browser that supports browser speech recognition.',
    serviceNoticeTitle: 'Recognition Service & Privacy Notice',
    serviceNoticeBody:
      'This tool uses the browser native Speech Recognition API. Actual transcription is performed by the browser’s speech recognition service (which may send audio to the browser vendor’s servers), NOT purely offline local processing. Aside from the browser’s own service, this tool makes zero tool-owned network requests, never uploads transcripts to our servers, and performs zero persistence (no localStorage).',
    zeroPersistBadge: 'Zero Tool Requests · No Storage',
    startBtn: 'Start Listening',
    stopBtn: 'Stop Listening',
    clearBtn: 'Clear',
    statusLabels: {
      idle: 'Ready',
      starting: 'Starting microphone...',
      listening: 'Listening & transcribing...',
      stopped: 'Stopped',
      error: 'Recognition error',
    },
    errorMessages: {
      'not-allowed': 'Microphone permission was denied. Please allow microphone access in browser/system settings and try again.',
      'service-not-allowed': 'Browser speech recognition service is disallowed in this context (e.g. non-HTTPS page or browser policy).',
      'audio-capture': 'No working microphone device was detected. Please check your audio input device.',
      'no-speech': 'No speech detected yet. Speak closer to the microphone or check input volume.',
      network: 'Network error from the browser speech recognition service. Check your connection and retry.',
      aborted: 'Speech recognition was aborted.',
      unknown: 'An unexpected speech recognition error occurred. Please try again.',
    },
    languageLabel: 'Recognition Language',
    optionsTitle: 'Transcript & Export Options',
    continuousLabel: 'Continuous mode (keep listening)',
    interimLabel: 'Show live interim results',
    punctuationLabel: 'Clean up punctuation & spacing',
    appendPeriodLabel: 'Auto-append ending punctuation',
    includeTimestampsLabel: 'Include timestamps in TXT export',
    paragraphGapLabel: 'Paragraph pause threshold',
    gapUnit: sec => `${sec}s`,
    transcriptTitle: 'Transcript',
    viewParagraphs: 'Paragraphs',
    viewTimeline: 'Timeline',
    liveInterimLabel: 'Interim',
    emptyTitle: 'No transcript yet',
    emptyHint: 'Pick a language and click "Start Listening", then speak into your microphone for real-time transcription.',
    copyTxt: 'Copy TXT',
    copySrt: 'Copy SRT',
    copied: 'Copied',
    downloadTxt: 'Download TXT',
    downloadSrt: 'Download SRT',
    statsWords: n => `${n} words`,
    statsChars: n => `${n} chars`,
    statsSegments: n => `${n} segments`,
    statsDuration: s => `Duration ${s}`,
    editSegment: 'Edit',
    deleteSegment: 'Delete',
    saveEdit: 'Save',
    cancelEdit: 'Cancel',
    srtPreviewTitle: 'SRT Subtitle Preview',
    srtPreviewEmpty: 'Once at least one valid final segment is captured, an exportable SRT timeline preview appears here.',
    noPersistNote: 'Transcripts live strictly in page memory and are cleared on refresh or close — nothing is saved to localStorage.',
    guideTitle: 'Tips',
    guideItems: [
      {
        title: 'Choose the right language',
        body: 'Select the spoken language (Chinese / English / Japanese) before starting for better recognition accuracy.',
      },
      {
        title: 'Automatic dedup & paragraphs',
        body: 'Interim text stays separate from finalized segments. Duplicate emissions are merged and paragraphs split on pauses.',
      },
      {
        title: 'Edit & export',
        body: 'Switch to Timeline view to tweak typos or remove segments before copying or downloading TXT / SRT.',
      },
    ],
  },
  'ja-JP': {
    unsupportedTitle: 'お使いのブラウザは音声認識（Web Speech Recognition API）に対応していません',
    unsupportedDesc:
      '現在のブラウザ環境では SpeechRecognition / webkitSpeechRecognition が利用できません。音声認識に対応した最新のデスクトップまたはモバイルブラウザでお試しください。',
    serviceNoticeTitle: '音声認識サービスとプライバシーに関する注意',
    serviceNoticeBody:
      '本ツールはブラウザ内蔵の音声認識 API を使用します。実際の音声認識処理はブラウザが提供するサービスによって行われるため（一部のブラウザでは音声データがブラウザ提供元のサーバーへ送信されます）、完全なローカル・オフライン認識ではありません。ブラウザ自体の認識処理を除き、当ツールによる独自通信やサーバー保存は一切行わず、localStorage 等への永続化も行いません。',
    zeroPersistBadge: '独自通信なし · 保存なし',
    startBtn: '認識開始',
    stopBtn: '停止',
    clearBtn: 'クリア',
    statusLabels: {
      idle: '待機中',
      starting: 'マイクを起動中...',
      listening: '音声を認識中...',
      stopped: '停止しました',
      error: '認識エラー',
    },
    errorMessages: {
      'not-allowed': 'マイクの使用が拒否されました。ブラウザまたはシステム設定でマイクの権限を許可してください。',
      'service-not-allowed': 'この環境ではブラウザの音声認識サービスが許可されていません（非 HTTPS やポリシー制限など）。',
      'audio-capture': '利用可能なマイクが見つかりません。入力デバイスの接続を確認してください。',
      'no-speech': '音声が検出されませんでした。マイクに近づいて話すか入力音量を確認してください。',
      network: 'ブラウザ音声認識サービスのネットワークエラーが発生しました。接続を確認して再試行してください。',
      aborted: '音声認識が中断されました。',
      unknown: '音声認識中に予期しないエラーが発生しました。再試行してください。',
    },
    languageLabel: '認識言語',
    optionsTitle: '文字起こし・書き出し設定',
    continuousLabel: '連続認識モード（聞き取りを継続）',
    interimLabel: '途中の認識結果をリアルタイム表示',
    punctuationLabel: '句読点・空白を自動整形',
    appendPeriodLabel: '文末の句読点を自動補完',
    includeTimestampsLabel: 'TXT 書き出しにタイムスタンプを含める',
    paragraphGapLabel: '段落分割の無音間隔',
    gapUnit: sec => `${sec}秒`,
    transcriptTitle: '文字起こし結果',
    viewParagraphs: '段落表示',
    viewTimeline: 'タイムライン表示',
    liveInterimLabel: '認識中（確定前）',
    emptyTitle: 'まだ文字起こし結果がありません',
    emptyHint: '言語を選択して「認識開始」を押し、マイクに向かって話すとリアルタイムに文字へ変換されます。',
    copyTxt: 'TXT をコピー',
    copySrt: 'SRT をコピー',
    copied: 'コピー済み',
    downloadTxt: 'TXT を保存',
    downloadSrt: 'SRT を保存',
    statsWords: n => `${n} 語`,
    statsChars: n => `${n} 文字`,
    statsSegments: n => `${n} 区間`,
    statsDuration: s => `時間 ${s}`,
    editSegment: '編集',
    deleteSegment: '削除',
    saveEdit: '保存',
    cancelEdit: 'キャンセル',
    srtPreviewTitle: 'SRT 字幕プレビュー',
    srtPreviewEmpty: '確定した文字起こし区間が1件以上あると、書き出し可能な SRT 字幕がここに表示されます。',
    noPersistNote: '文字起こし内容は現在のページメモリ内のみに保持され、更新や閉じる操作で消去されます（localStorage 保存なし）。',
    guideTitle: '使い方のヒント',
    guideItems: [
      {
        title: '言語の選択',
        body: '開始前に話す言語（中国語・英語・日本語）を選択すると認識精度が向上します。',
      },
      {
        title: '重複除去と段落分け',
        body: '確定前テキストと確定区間を分離し、重複の統合や無音間隔での自動段落分割を行います。',
      },
      {
        title: '編集と書き出し',
        body: 'タイムライン表示で誤字を修正・不要区間を削除してから、TXT / SRT をコピーまたは保存できます。',
      },
    ],
  },
}

const GAP_PRESETS = [1500, 2500, 4000] as const

function classifyError(errorCode: string | undefined): ErrorKind {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
    case 'audio-capture':
    case 'no-speech':
    case 'network':
    case 'aborted':
      return errorCode
    default:
      return 'unknown'
  }
}

export default function SpeechToText() {
  const { language } = useI18n()
  const ui = TEXT[language] ?? TEXT['zh-CN']

  const supported = useMemo(() => isSpeechRecognitionSupported(), [])

  const [recognitionLang, setRecognitionLang] = useState<string>(() =>
    getDefaultRecognitionLang(language)
  )
  const [continuous, setContinuous] = useState<boolean>(true)
  const [showInterim, setShowInterim] = useState<boolean>(true)
  const [applyPunctuation, setApplyPunctuation] = useState<boolean>(true)
  const [appendEndPunctuation, setAppendEndPunctuation] = useState<boolean>(false)
  const [includeTimestamps, setIncludeTimestamps] = useState<boolean>(false)
  const [paragraphGapMs, setParagraphGapMs] = useState<number>(DEFAULT_PARAGRAPH_GAP_MS)
  const [viewMode, setViewMode] = useState<ViewMode>('paragraphs')

  const [mergeState, setMergeState] = useState<TranscriptMergeState>(() =>
    createInitialMergeState()
  )
  const [status, setStatus] = useState<RecognitionStatus>('idle')
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null)
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState<string>('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const wantListeningRef = useRef<boolean>(false)
  const sessionStartWallRef = useRef<number>(0)
  const sessionOffsetMsRef = useRef<number>(0)
  const restartTimerRef = useRef<number | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const fatalErrorRef = useRef<boolean>(false)

  const clearTimers = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current)
      restartTimerRef.current = null
    }
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
  }, [])

  const getElapsedMs = useCallback((): number => {
    const running = sessionStartWallRef.current > 0 ? Date.now() - sessionStartWallRef.current : 0
    return Math.max(0, sessionOffsetMsRef.current + running)
  }, [])

  const stopInstance = useCallback(
    (abort = false) => {
      wantListeningRef.current = false
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current)
        restartTimerRef.current = null
      }
      const instance = recognitionRef.current
      recognitionRef.current = null
      if (instance) {
        instance.onstart = null
        instance.onend = null
        instance.onerror = null
        instance.onresult = null
        try {
          if (abort) {
            instance.abort()
          } else {
            instance.stop()
          }
        } catch {
          // Ignore browser state exceptions when stopping an already-stopped instance.
        }
      }
      if (sessionStartWallRef.current > 0) {
        sessionOffsetMsRef.current += Math.max(0, Date.now() - sessionStartWallRef.current)
        sessionStartWallRef.current = 0
      }
    },
    []
  )

  const startRecognitionSession = useCallback(
    (langOverride?: string) => {
      const Ctor = getSpeechRecognitionConstructor()
      if (!Ctor) return

      fatalErrorRef.current = false
      const targetLang = langOverride ?? recognitionLang

      const instance = new Ctor()
      instance.lang = targetLang
      instance.continuous = continuous
      instance.interimResults = showInterim
      instance.maxAlternatives = 1

      instance.onstart = () => {
        if (sessionStartWallRef.current === 0) {
          sessionStartWallRef.current = Date.now()
        }
        setErrorKind(null)
        setStatus('listening')
      }

      instance.onresult = (event: SpeechRecognitionEventLike) => {
        const nowMs = getElapsedMs()
        const { resultIndex, items } = extractRecognitionResults(event)
        setMergeState(prev =>
          mergeTranscriptBatch(prev, items, resultIndex, nowMs, targetLang)
        )
      }

      instance.onerror = (event: SpeechRecognitionErrorEventLike) => {
        const kind = classifyError(event?.error)
        if (kind === 'no-speech' && wantListeningRef.current && continuous) {
          // Soft notice while continuing to listen.
          setErrorKind('no-speech')
          return
        }
        if (kind === 'aborted' && !wantListeningRef.current) {
          return
        }
        setErrorKind(kind)
        if (
          kind === 'not-allowed' ||
          kind === 'service-not-allowed' ||
          kind === 'audio-capture' ||
          kind === 'network'
        ) {
          fatalErrorRef.current = true
          wantListeningRef.current = false
          setStatus('error')
        }
      }

      instance.onend = () => {
        recognitionRef.current = null
        if (sessionStartWallRef.current > 0) {
          sessionOffsetMsRef.current += Math.max(0, Date.now() - sessionStartWallRef.current)
          sessionStartWallRef.current = 0
        }
        const nowMs = sessionOffsetMsRef.current
        setMergeState(prev => commitInterimSegment(prev, nowMs, targetLang))

        if (wantListeningRef.current && continuous && !fatalErrorRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null
            if (wantListeningRef.current && !fatalErrorRef.current) {
              startRecognitionSession(targetLang)
            }
          }, 250)
          return
        }

        if (!fatalErrorRef.current) {
          setStatus('stopped')
        }
      }

      recognitionRef.current = instance
      setStatus('starting')
      try {
        instance.start()
      } catch {
        recognitionRef.current = null
        fatalErrorRef.current = true
        wantListeningRef.current = false
        setErrorKind('unknown')
        setStatus('error')
      }
    },
    [recognitionLang, continuous, showInterim, getElapsedMs]
  )

  const handleStart = useCallback(() => {
    if (!supported) return
    stopInstance(true)
    setErrorKind(null)
    wantListeningRef.current = true
    startRecognitionSession()
  }, [supported, stopInstance, startRecognitionSession])

  const handleStop = useCallback(() => {
    const nowMs = getElapsedMs()
    stopInstance(false)
    setMergeState(prev => commitInterimSegment(prev, nowMs, recognitionLang))
    setStatus('stopped')
  }, [getElapsedMs, stopInstance, recognitionLang])

  const handleClear = useCallback(() => {
    stopInstance(true)
    sessionOffsetMsRef.current = 0
    sessionStartWallRef.current = 0
    setMergeState(createInitialMergeState())
    setErrorKind(null)
    setEditingId(null)
    setEditingText('')
    setCopiedTarget(null)
    setStatus('idle')
  }, [stopInstance])

  // Ensure recognition stops cleanly on unmount.
  useEffect(() => {
    return () => {
      stopInstance(true)
      clearTimers()
    }
  }, [stopInstance, clearTimers])

  const finals = mergeState.finals
  const interimText = showInterim ? mergeState.interim : ''

  const paragraphs = useMemo(
    () =>
      formatParagraphs(finals, {
        lang: recognitionLang,
        paragraphGapMs,
        applyPunctuation,
        appendEndPunctuation,
      }),
    [finals, recognitionLang, paragraphGapMs, applyPunctuation, appendEndPunctuation]
  )

  const txtOutput = useMemo(
    () =>
      generateTxtExport(finals, {
        lang: recognitionLang,
        paragraphGapMs,
        applyPunctuation,
        appendEndPunctuation,
        includeTimestamps,
        interimText: '',
      }),
    [finals, recognitionLang, paragraphGapMs, applyPunctuation, appendEndPunctuation, includeTimestamps]
  )

  const srtOutput = useMemo(
    () =>
      generateSrtExport(finals, {
        lang: recognitionLang,
        applyPunctuation,
        appendEndPunctuation,
      }),
    [finals, recognitionLang, applyPunctuation, appendEndPunctuation]
  )

  const stats = useMemo(
    () => computeTranscriptStats(finals, interimText),
    [finals, interimText]
  )

  const handleCopy = useCallback(
    async (target: 'txt' | 'srt') => {
      const content = target === 'txt' ? txtOutput : srtOutput
      if (!content) return
      try {
        await navigator.clipboard.writeText(content)
      } catch {
        const ta = document.createElement('textarea')
        ta.value = content
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiedTarget(target)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedTarget(null)
        copyTimerRef.current = null
      }, 1800)
    },
    [txtOutput, srtOutput]
  )

  const handleDownload = useCallback(
    (ext: 'txt' | 'srt') => {
      const content = ext === 'txt' ? txtOutput : srtOutput
      if (!content) return
      const mime = ext === 'txt' ? 'text/plain;charset=utf-8' : 'application/x-subrip;charset=utf-8'
      const blob = new Blob([content], { type: mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = buildExportFilename(ext)
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    },
    [txtOutput, srtOutput]
  )

  const handleStartEdit = useCallback((seg: TranscriptSegment) => {
    setEditingId(seg.id)
    setEditingText(seg.text)
  }, [])

  const handleSaveEdit = useCallback(() => {
    if (!editingId) return
    const cleaned = normalizeSegmentText(editingText)
    setMergeState(prev => {
      const nextFinals = cleaned
        ? prev.finals.map(seg => (seg.id === editingId ? { ...seg, text: cleaned } : seg))
        : prev.finals.filter(seg => seg.id !== editingId)
      return { ...prev, finals: nextFinals }
    })
    setEditingId(null)
    setEditingText('')
  }, [editingId, editingText])

  const handleDeleteSegment = useCallback((id: string) => {
    setMergeState(prev => ({
      ...prev,
      finals: prev.finals.filter(seg => seg.id !== id),
    }))
    if (editingId === id) {
      setEditingId(null)
      setEditingText('')
    }
  }, [editingId])

  const isListening = status === 'starting' || status === 'listening'
  const hasOutput = finals.length > 0

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Unsupported browser fallback notice */}
        {!supported && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
          >
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">{ui.unsupportedTitle}</p>
              <p className="text-amber-800 dark:text-amber-300">{ui.unsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Honest browser-service disclosure + zero persistence badge */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 p-4 rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200">
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{ui.serviceNoticeTitle}</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <ShieldCheck className="w-3 h-3" />
                {ui.zeroPersistBadge}
              </span>
            </div>
            <p className="text-blue-800/90 dark:text-blue-300/90">{ui.serviceNoticeBody}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: controls + live transcript */}
          <div className="lg:col-span-8 space-y-4">
            {/* Control bar card */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {!isListening ? (
                    <button
                      type="button"
                      onClick={handleStart}
                      disabled={!supported}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Mic className="w-4 h-4" />
                      <span>{ui.startBtn}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStop}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-600 hover:bg-red-700 text-white transition-colors"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>{ui.stopBtn}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={!hasOutput && !interimText && !isListening}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-red-300 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{ui.clearBtn}</span>
                  </button>
                </div>

                {/* Live status pill */}
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                    status === 'listening'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : status === 'starting'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        : status === 'error'
                          ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {status === 'listening' && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                  {status === 'error' && <MicOff className="w-3.5 h-3.5" />}
                  <span>{ui.statusLabels[status]}</span>
                </div>
              </div>

              {/* Error alert */}
              {errorKind && (
                <div
                  role="alert"
                  className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs sm:text-sm ${
                    errorKind === 'no-speech'
                      ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                      : 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{ui.errorMessages[errorKind]}</span>
                </div>
              )}

              {/* Export & view mode bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-950/60">
                  <button
                    type="button"
                    onClick={() => setViewMode('paragraphs')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      viewMode === 'paragraphs'
                        ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                    <span>{ui.viewParagraphs}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('timeline')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      viewMode === 'timeline'
                        ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{ui.viewTimeline}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy('txt')}
                    disabled={!txtOutput}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    {copiedTarget === 'txt' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedTarget === 'txt' ? ui.copied : ui.copyTxt}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload('txt')}
                    disabled={!txtOutput}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadTxt}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy('srt')}
                    disabled={!srtOutput}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    {copiedTarget === 'srt' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Subtitles className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedTarget === 'srt' ? ui.copied : ui.copySrt}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload('srt')}
                    disabled={!srtOutput}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadSrt}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Transcript display card */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.transcriptTitle}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  <span>{ui.statsWords(stats.words)}</span>
                  <span>·</span>
                  <span>{ui.statsChars(stats.chars)}</span>
                  <span>·</span>
                  <span>{ui.statsSegments(stats.segments)}</span>
                  <span>·</span>
                  <span>{ui.statsDuration(stats.durationFormatted)}</span>
                </div>
              </div>

              {/* Live interim banner */}
              {interimText && (
                <div className="p-3 rounded-lg border border-dashed border-brand-300 dark:border-brand-700 bg-brand-50/60 dark:bg-brand-950/30 text-sm text-brand-900 dark:text-brand-200">
                  <span className="inline-flex items-center gap-1 mr-2 px-1.5 py-0.5 rounded text-[11px] font-medium bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300">
                    <Sparkles className="w-3 h-3" />
                    {ui.liveInterimLabel}
                  </span>
                  <span className="italic">{interimText}</span>
                </div>
              )}

              {/* Content body */}
              <div className="min-h-[220px] max-h-[460px] overflow-y-auto rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-4">
                {!hasOutput && !interimText ? (
                  <div className="h-[188px] flex flex-col items-center justify-center text-center gap-2 text-gray-400 dark:text-gray-500">
                    <Mic className="w-8 h-8 opacity-40" />
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {ui.emptyTitle}
                    </p>
                    <p className="text-xs max-w-md">{ui.emptyHint}</p>
                  </div>
                ) : viewMode === 'paragraphs' ? (
                  <div className="space-y-3 text-sm leading-relaxed text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words">
                    {paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {finals.map((seg, idx) => {
                      const isEditing = editingId === seg.id
                      return (
                        <div
                          key={seg.id}
                          className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <span className="font-mono">
                              #{idx + 1} · {formatDuration(seg.startMs)} – {formatDuration(seg.endMs)}
                            </span>
                            {!isEditing && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(seg)}
                                  className="inline-flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>{ui.editSegment}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSegment(seg.id)}
                                  className="inline-flex items-center gap-1 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>{ui.deleteSegment}</span>
                                </button>
                              </div>
                            )}
                          </div>
                          {isEditing ? (
                            <div className="space-y-2">
                              <textarea
                                value={editingText}
                                onChange={e => setEditingText(e.target.value)}
                                rows={2}
                                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-brand-600 hover:bg-brand-700 text-white"
                                >
                                  {ui.saveEdit}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(null)
                                    setEditingText('')
                                  }}
                                  className="px-2.5 py-1 rounded-md text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                                >
                                  {ui.cancelEdit}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-900 dark:text-gray-100 break-words">
                              {seg.text}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* SRT Preview card */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-2.5">
              <div className="flex items-center gap-2">
                <Subtitles className="w-4 h-4 text-brand-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.srtPreviewTitle}
                </h2>
              </div>
              {srtOutput ? (
                <pre className="max-h-48 overflow-auto rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3 text-xs font-mono leading-relaxed text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {srtOutput}
                </pre>
              ) : (
                <p className="text-xs text-gray-400 dark:text-gray-500">{ui.srtPreviewEmpty}</p>
              )}
            </div>
          </div>

          {/* Right: settings & tips */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.optionsTitle}
              </h2>

              {/* Language selector */}
              <div className="space-y-1.5">
                <label
                  htmlFor="stt-lang"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{ui.languageLabel}</span>
                </label>
                <select
                  id="stt-lang"
                  value={recognitionLang}
                  onChange={e => setRecognitionLang(e.target.value)}
                  disabled={isListening}
                  className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950/60 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 disabled:opacity-60"
                >
                  {RECOGNITION_LANGUAGES.map(opt => (
                    <option key={opt.code} value={opt.code}>
                      {opt.labels[language] ?? opt.nativeName} ({opt.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Checkboxes */}
              <div className="space-y-2.5 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={continuous}
                    onChange={e => setContinuous(e.target.checked)}
                    disabled={isListening}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.continuousLabel}</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInterim}
                    onChange={e => setShowInterim(e.target.checked)}
                    disabled={isListening}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.interimLabel}</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyPunctuation}
                    onChange={e => setApplyPunctuation(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.punctuationLabel}</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appendEndPunctuation}
                    onChange={e => setAppendEndPunctuation(e.target.checked)}
                    disabled={!applyPunctuation}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500 disabled:opacity-40"
                  />
                  <span className={!applyPunctuation ? 'opacity-50' : ''}>
                    {ui.appendPeriodLabel}
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTimestamps}
                    onChange={e => setIncludeTimestamps(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.includeTimestampsLabel}</span>
                </label>
              </div>

              {/* Paragraph gap selector */}
              <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
                <span className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.paragraphGapLabel}
                </span>
                <div className="flex gap-1.5">
                  {GAP_PRESETS.map(ms => {
                    const active = paragraphGapMs === ms
                    return (
                      <button
                        key={ms}
                        type="button"
                        onClick={() => setParagraphGapMs(ms)}
                        className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        {ui.gapUnit((ms / 1000).toFixed(1))}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Tips card */}
            <div className="p-4 sm:p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.guideTitle}
              </h2>
              <ul className="space-y-2.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                {ui.guideItems.map(item => (
                  <li key={item.title} className="space-y-0.5">
                    <p className="font-medium text-gray-800 dark:text-gray-200">{item.title}</p>
                    <p>{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Zero persistence reminder */}
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 text-xs text-gray-600 dark:text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
              <span>{ui.noPersistNote}</span>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
