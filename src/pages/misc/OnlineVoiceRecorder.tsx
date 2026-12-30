import { useCallback, useEffect, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type RecorderAction,
  type RecorderState,
  buildRecordingFileName,
  buildWavBlob,
  canPerformAction,
  computeRmsLevel,
  downsampleWaveform,
  estimateWavByteSize,
  formatDuration,
  formatFileSize,
  mergeFloat32Chunks,
  transitionRecorderState,
} from '../../lib/onlineVoiceRecorder'
import {
  AlertCircle,
  Download,
  Info,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react'

type ChannelMode = 1 | 2

type ErrorCode =
  | 'unsupported'
  | 'permission-denied'
  | 'not-found'
  | 'busy'
  | 'empty'
  | 'generic'

interface RecordingItem {
  id: string
  fileName: string
  url: string
  durationMs: number
  byteSize: number
  sampleRate: number
  channels: ChannelMode
  createdAt: Date
  waveform: number[]
  mimeType: string
  formatLabel: string
}

interface LocaleText {
  privacyNote: string
  stateLabels: Record<RecorderState, string>
  start: string
  startNew: string
  pause: string
  resume: string
  stopAndSave: string
  reset: string
  estSizeLabel: string
  levelLabel: string
  peakLabel: string
  clipping: string
  settingsTitle: string
  channelsLabel: string
  mono: string
  stereo: string
  echoCancellation: string
  noiseSuppression: string
  autoGainControl: string
  formatInfo: string
  actualRateLabel: string
  pendingRate: string
  waveformHint: string
  recordingsTitle: string
  recordingsEmpty: string
  clearAll: string
  download: string
  deleteItem: string
  durationLabel: string
  sizeLabel: string
  channelsShort: (n: ChannelMode) => string
  shortcutsHint: string
  dismissError: string
  errors: Record<ErrorCode, { title: string; desc: string }>
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '录音仅在当前浏览器标签页内存中处理与保存，绝不上传至任何服务器，也不会写入 localStorage 或 IndexedDB；刷新或关闭页面后临时录音将被清空。',
    stateLabels: {
      idle: '就绪',
      recording: '录音中',
      paused: '已暂停',
      stopped: '已停止',
    },
    start: '开始录音',
    startNew: '开始新录音',
    pause: '暂停',
    resume: '继续',
    stopAndSave: '停止并保存',
    reset: '重置',
    estSizeLabel: '预计体积',
    levelLabel: '输入电平',
    peakLabel: '峰值',
    clipping: '过载',
    settingsTitle: '录音参数（开始前可调整）',
    channelsLabel: '声道数',
    mono: '单声道（人声推荐，体积更小）',
    stereo: '双声道（立体声）',
    echoCancellation: '回声消除',
    noiseSuppression: '降噪抑制',
    autoGainControl: '自动增益',
    formatInfo: '输出格式：WAV（16-bit PCM 无损未压缩，跨浏览器直接回放与下载）',
    actualRateLabel: '当前采样率',
    pendingRate: '开始录音后显示实际采样率',
    waveformHint: '点击「开始录音」并允许麦克风权限后，此处将显示实时波形与电平。',
    recordingsTitle: '本次录音列表（仅内存）',
    recordingsEmpty: '暂无录音。停止录音后会自动保存到此处，支持在线回放、WAV 下载与删除。',
    clearAll: '清空全部',
    download: '下载 WAV',
    deleteItem: '删除',
    durationLabel: '时长',
    sizeLabel: '大小',
    channelsShort: n => (n === 1 ? '单声道' : '双声道'),
    shortcutsHint: '快捷键：R 开始 / 停止录音，P 暂停 / 继续',
    dismissError: '关闭提示',
    errors: {
      unsupported: {
        title: '当前环境不支持麦克风录音',
        desc: '请使用新版 Chrome、Edge、Firefox 或 Safari，并确保通过 HTTPS 或 localhost 访问本页面。',
      },
      'permission-denied': {
        title: '麦克风权限被拒绝',
        desc: '请在浏览器地址栏左侧点击站点权限图标，允许本页面使用麦克风后重试。',
      },
      'not-found': {
        title: '未检测到可用的麦克风设备',
        desc: '请检查麦克风是否已正确连接并被系统识别，然后重新点击「开始录音」。',
      },
      busy: {
        title: '麦克风正被其他程序占用或无法读取',
        desc: '请关闭正在使用麦克风的通话/录音软件，或切换系统默认输入设备后再试。',
      },
      empty: {
        title: '未采集到有效音频',
        desc: '本次录音时长过短或没有捕获到音频采样，未生成文件。',
      },
      generic: {
        title: '录音初始化失败',
        desc: '无法启动浏览器音频采集，请检查设备与权限设置后重试。',
      },
    },
  },
  'en-US': {
    privacyNote:
      'Recordings stay strictly in this browser tab’s memory. Audio is never uploaded to any server and never written to localStorage or IndexedDB. Refreshing or closing the page clears all recordings.',
    stateLabels: {
      idle: 'Ready',
      recording: 'Recording',
      paused: 'Paused',
      stopped: 'Stopped',
    },
    start: 'Start Recording',
    startNew: 'New Recording',
    pause: 'Pause',
    resume: 'Resume',
    stopAndSave: 'Stop & Save',
    reset: 'Reset',
    estSizeLabel: 'Est. Size',
    levelLabel: 'Input Level',
    peakLabel: 'Peak',
    clipping: 'CLIP',
    settingsTitle: 'Recording Settings (adjust before starting)',
    channelsLabel: 'Channels',
    mono: 'Mono (recommended for voice)',
    stereo: 'Stereo',
    echoCancellation: 'Echo Cancellation',
    noiseSuppression: 'Noise Suppression',
    autoGainControl: 'Auto Gain Control',
    formatInfo: 'Output format: WAV (16-bit PCM uncompressed, honestly labeled & ready to play or download)',
    actualRateLabel: 'Actual Sample Rate',
    pendingRate: 'Shown once recording starts',
    waveformHint: 'Click "Start Recording" and allow microphone access to see the live waveform and level meter.',
    recordingsTitle: 'Recordings (In-Memory Only)',
    recordingsEmpty: 'No recordings yet. Stop a recording to review it here with playback, WAV download, and delete.',
    clearAll: 'Clear All',
    download: 'Download WAV',
    deleteItem: 'Delete',
    durationLabel: 'Duration',
    sizeLabel: 'Size',
    channelsShort: n => (n === 1 ? 'Mono' : 'Stereo'),
    shortcutsHint: 'Shortcuts: R to start/stop, P to pause/resume',
    dismissError: 'Dismiss',
    errors: {
      unsupported: {
        title: 'Microphone recording is not supported here',
        desc: 'Use a modern Chrome, Edge, Firefox, or Safari browser over HTTPS or localhost.',
      },
      'permission-denied': {
        title: 'Microphone permission denied',
        desc: 'Click the site permissions icon in your browser address bar, allow microphone access, and try again.',
      },
      'not-found': {
        title: 'No microphone found',
        desc: 'Connect a microphone or verify your system input device settings, then try again.',
      },
      busy: {
        title: 'Microphone is busy or unreadable',
        desc: 'Close other apps using the microphone or switch the default input device and retry.',
      },
      empty: {
        title: 'No audio was captured',
        desc: 'The recording was too short or contained no audio samples, so no file was saved.',
      },
      generic: {
        title: 'Could not start recording',
        desc: 'Unable to initialize browser audio capture. Please check your device and permissions.',
      },
    },
  },
  'ja-JP': {
    privacyNote:
      '録音データはこのブラウザタブのメモリ内のみで処理・保存されます。サーバーへの送信や localStorage・IndexedDB への保存は一切行いません。ページを再読み込みまたは閉じると録音は消去されます。',
    stateLabels: {
      idle: '待機中',
      recording: '録音中',
      paused: '一時停止',
      stopped: '停止',
    },
    start: '録音開始',
    startNew: '新規録音',
    pause: '一時停止',
    resume: '再開',
    stopAndSave: '停止して保存',
    reset: 'リセット',
    estSizeLabel: '推定サイズ',
    levelLabel: '入力レベル',
    peakLabel: 'ピーク',
    clipping: '過大入力',
    settingsTitle: '録音設定（開始前に変更可能）',
    channelsLabel: 'チャンネル',
    mono: 'モノラル（音声推奨・軽量）',
    stereo: 'ステレオ',
    echoCancellation: 'エコーキャンセル',
    noiseSuppression: 'ノイズ抑制',
    autoGainControl: '自動ゲイン制御',
    formatInfo: '出力形式：WAV（16-bit PCM 非圧縮、ブラウザ上でそのまま再生・ダウンロード可能）',
    actualRateLabel: '実測サンプルレート',
    pendingRate: '録音開始後に表示されます',
    waveformHint: '「録音開始」を押してマイクへのアクセスを許可すると、ここにリアルタイム波形とレベルが表示されます。',
    recordingsTitle: '録音リスト（メモリ内のみ）',
    recordingsEmpty: '録音データはまだありません。録音を停止するとここに追加され、再生・WAV ダウンロード・削除ができます。',
    clearAll: 'すべて削除',
    download: 'WAV 保存',
    deleteItem: '削除',
    durationLabel: '長さ',
    sizeLabel: 'サイズ',
    channelsShort: n => (n === 1 ? 'モノラル' : 'ステレオ'),
    shortcutsHint: 'ショートカット：R で開始/停止、P で一時停止/再開',
    dismissError: '閉じる',
    errors: {
      unsupported: {
        title: 'この環境ではマイク録音に対応していません',
        desc: '最新の Chrome・Edge・Firefox・Safari を HTTPS または localhost で開いてください。',
      },
      'permission-denied': {
        title: 'マイクの使用許可が拒否されました',
        desc: 'アドレスバー左のサイト設定アイコンからマイクを許可して、もう一度お試しください。',
      },
      'not-found': {
        title: 'マイクが見つかりません',
        desc: 'マイクが正しく接続され、OS の入力デバイスとして認識されているか確認してください。',
      },
      busy: {
        title: 'マイクが使用中か読み取れません',
        desc: 'マイクを使っている他のアプリを終了するか、入力デバイスを切り替えて再試行してください。',
      },
      empty: {
        title: '有効な音声が録音されませんでした',
        desc: '録音時間が短すぎるか音声データが取得できなかったため、ファイルは作成されませんでした。',
      },
      generic: {
        title: '録音の初期化に失敗しました',
        desc: 'ブラウザの音声キャプチャを開始できませんでした。機器と権限を確認してください。',
      },
    },
  },
}

function classifyMediaError(err: unknown): ErrorCode {
  if (!err || typeof err !== 'object') return 'generic'
  const name = 'name' in err ? String((err as { name?: unknown }).name) : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'permission-denied'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'not-found'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return 'busy'
  }
  return 'generic'
}

function formatClockTime(date: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, '0')
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
}

const BUFFER_SIZE = 4096
const WAVEFORM_BINS = 64

export function OnlineVoiceRecorder() {
  const { language } = useI18n()
  const copy = LOCALES[language] ?? LOCALES['zh-CN']

  const [recorderState, setRecorderState] = useState<RecorderState>('idle')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [levelDb, setLevelDb] = useState(-60)
  const [levelRms, setLevelRms] = useState(0)
  const [levelPeak, setLevelPeak] = useState(0)
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null)
  const [errorDetail, setErrorDetail] = useState<string>('')
  const [channelMode, setChannelMode] = useState<ChannelMode>(1)
  const [echoCancellation, setEchoCancellation] = useState(true)
  const [noiseSuppression, setNoiseSuppression] = useState(true)
  const [autoGainControl, setAutoGainControl] = useState(true)
  const [actualSampleRate, setActualSampleRate] = useState<number | null>(null)
  const [recordings, setRecordings] = useState<RecordingItem[]>([])

  // Refs for audio graph and accurate state access inside callbacks
  const stateRef = useRef<RecorderState>('idle')
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const zeroGainRef = useRef<GainNode | null>(null)
  const channelChunksRef = useRef<Float32Array[][]>([[]])
  const captureChannelsRef = useRef<ChannelMode>(1)
  const sampleRateRef = useRef<number>(48000)

  const accumulatedMsRef = useRef<number>(0)
  const segmentStartPerfRef = useRef<number>(0)
  const timerRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const recordingsRef = useRef<RecordingItem[]>([])
  const recordingSeqRef = useRef<number>(0)
  const isStartingRef = useRef<boolean>(false)

  useEffect(() => {
    recordingsRef.current = recordings
  }, [recordings])

  const dispatchTransition = useCallback((action: RecorderAction): RecorderState | null => {
    const result = transitionRecorderState(stateRef.current, action)
    if (result.error) return null
    stateRef.current = result.state
    setRecorderState(result.state)
    return result.state
  }, [])

  const stopTimerAndRaf = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const midY = canvas.height / 2
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, midY)
    ctx.lineTo(canvas.width, midY)
    ctx.stroke()
  }, [])

  const teardownAudio = useCallback(() => {
    stopTimerAndRaf()

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null
      try {
        processorRef.current.disconnect()
      } catch {
        // ignore disconnect errors
      }
      processorRef.current = null
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect()
      } catch {
        // ignore
      }
      sourceRef.current = null
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect()
      } catch {
        // ignore
      }
      analyserRef.current = null
    }
    if (zeroGainRef.current) {
      try {
        zeroGainRef.current.disconnect()
      } catch {
        // ignore
      }
      zeroGainRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        try {
          track.stop()
        } catch {
          // ignore
        }
      })
      streamRef.current = null
    }
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current
      audioCtxRef.current = null
      ctx.close().catch(() => {
        // ignore close errors
      })
    }
  }, [stopTimerAndRaf])

  const drawFrame = useCallback(() => {
    const analyser = analyserRef.current
    const canvas = canvasRef.current
    if (!analyser || !canvas) return

    const currentState = stateRef.current
    if (currentState !== 'recording' && currentState !== 'paused') {
      return
    }

    const buf = new Float32Array(analyser.fftSize)
    analyser.getFloatTimeDomainData(buf)

    const metrics =
      currentState === 'recording' ? computeRmsLevel(buf) : { rms: 0, peak: 0, db: -60 }
    setLevelRms(metrics.rms)
    setLevelPeak(metrics.peak)
    setLevelDb(metrics.db)

    // Resize backing store smoothly for sharp rendering
    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    const targetW = Math.max(1, Math.round(rect.width * dpr))
    const targetH = Math.max(1, Math.round(rect.height * dpr))
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    const ctx = canvas.getContext('2d')
    if (ctx) {
      const w = canvas.width
      const h = canvas.height
      const midY = h / 2
      ctx.clearRect(0, 0, w, h)

      // Subtle center guide line
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'
      ctx.lineWidth = Math.max(1, dpr)
      ctx.beginPath()
      ctx.moveTo(0, midY)
      ctx.lineTo(w, midY)
      ctx.stroke()

      // Waveform line
      ctx.strokeStyle = currentState === 'recording' ? '#ef4444' : '#f59e0b'
      ctx.lineWidth = Math.max(1.5, 2 * dpr)
      ctx.lineJoin = 'round'
      ctx.beginPath()

      const step = w / Math.max(1, buf.length - 1)
      for (let i = 0; i < buf.length; i += 1) {
        const x = i * step
        const sample = currentState === 'recording' ? buf[i] : 0
        const y = midY - Math.max(-1, Math.min(1, sample)) * (midY * 0.85)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }

    rafRef.current = window.requestAnimationFrame(drawFrame)
  }, [])

  const startTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
    }
    timerRef.current = window.setInterval(() => {
      if (stateRef.current === 'recording') {
        const elapsed =
          accumulatedMsRef.current + Math.max(0, performance.now() - segmentStartPerfRef.current)
        setElapsedMs(elapsed)
      }
    }, 80)
  }, [])

  const handleStart = useCallback(async () => {
    if (isStartingRef.current || !canPerformAction(stateRef.current, 'start')) return
    setErrorCode(null)
    setErrorDetail('')

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setErrorCode('unsupported')
      return
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setErrorCode('unsupported')
      return
    }

    isStartingRef.current = true
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: { ideal: channelMode },
          echoCancellation,
          noiseSuppression,
          autoGainControl,
        },
      })

      const ctx = new AudioCtx()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0.75

      const requestedChannels: ChannelMode = channelMode
      const processor = ctx.createScriptProcessor(BUFFER_SIZE, requestedChannels, requestedChannels)
      const zeroGain = ctx.createGain()
      zeroGain.gain.value = 0

      const buffers: Float32Array[][] = Array.from({ length: requestedChannels }, () => [])
      channelChunksRef.current = buffers
      captureChannelsRef.current = requestedChannels
      sampleRateRef.current = ctx.sampleRate
      setActualSampleRate(ctx.sampleRate)

      processor.onaudioprocess = event => {
        if (stateRef.current !== 'recording') return
        const input = event.inputBuffer
        const available = input.numberOfChannels
        for (let ch = 0; ch < requestedChannels; ch += 1) {
          const sourceChannel = Math.min(ch, Math.max(0, available - 1))
          const data = input.getChannelData(sourceChannel)
          buffers[ch].push(new Float32Array(data))
        }
      }

      source.connect(analyser)
      source.connect(processor)
      processor.connect(zeroGain)
      zeroGain.connect(ctx.destination)

      streamRef.current = stream
      audioCtxRef.current = ctx
      sourceRef.current = source
      analyserRef.current = analyser
      processorRef.current = processor
      zeroGainRef.current = zeroGain

      accumulatedMsRef.current = 0
      segmentStartPerfRef.current = performance.now()
      setElapsedMs(0)
      setLevelRms(0)
      setLevelPeak(0)
      setLevelDb(-60)

      dispatchTransition('start')
      startTimer()
      rafRef.current = window.requestAnimationFrame(drawFrame)
    } catch (err) {
      teardownAudio()
      setErrorCode(classifyMediaError(err))
      setErrorDetail(err instanceof Error ? err.message : String(err))
    } finally {
      isStartingRef.current = false
    }
  }, [
    autoGainControl,
    channelMode,
    dispatchTransition,
    drawFrame,
    echoCancellation,
    noiseSuppression,
    startTimer,
    teardownAudio,
  ])

  const handlePause = useCallback(() => {
    if (!canPerformAction(stateRef.current, 'pause')) return
    accumulatedMsRef.current += Math.max(0, performance.now() - segmentStartPerfRef.current)
    setElapsedMs(accumulatedMsRef.current)
    setLevelRms(0)
    setLevelPeak(0)
    setLevelDb(-60)
    dispatchTransition('pause')
  }, [dispatchTransition])

  const handleResume = useCallback(() => {
    if (!canPerformAction(stateRef.current, 'resume')) return
    segmentStartPerfRef.current = performance.now()
    dispatchTransition('resume')
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {
        // ignore
      })
    }
  }, [dispatchTransition])

  const handleStop = useCallback(() => {
    if (!canPerformAction(stateRef.current, 'stop')) return

    if (stateRef.current === 'recording') {
      accumulatedMsRef.current += Math.max(0, performance.now() - segmentStartPerfRef.current)
    }

    const capturedDuration = accumulatedMsRef.current
    const numChannels = captureChannelsRef.current
    const sampleRate = sampleRateRef.current
    const rawChunks = channelChunksRef.current

    dispatchTransition('stop')
    teardownAudio()

    setElapsedMs(capturedDuration)
    setLevelRms(0)
    setLevelPeak(0)
    setLevelDb(-60)
    clearCanvas()

    const mergedChannels = rawChunks.map(chunks => mergeFloat32Chunks(chunks))
    channelChunksRef.current = [[]]

    const frameCount = mergedChannels[0]?.length ?? 0
    if (frameCount === 0) {
      setErrorCode('empty')
      setErrorDetail('')
      return
    }

    const blob = buildWavBlob(mergedChannels, sampleRate)
    const url = URL.createObjectURL(blob)
    const now = new Date()
    recordingSeqRef.current += 1
    const fileName = buildRecordingFileName(now, { extension: 'wav' })
    const exactDurationMs = (frameCount / sampleRate) * 1000
    const waveform = downsampleWaveform(mergedChannels[0], WAVEFORM_BINS)

    const item: RecordingItem = {
      id: `rec-${Date.now()}-${recordingSeqRef.current}`,
      fileName,
      url,
      durationMs: exactDurationMs > 0 ? exactDurationMs : capturedDuration,
      byteSize: blob.size,
      sampleRate,
      channels: numChannels,
      createdAt: now,
      waveform,
      mimeType: 'audio/wav',
      formatLabel: 'WAV (16-bit PCM)',
    }

    setRecordings(prev => [item, ...prev])
  }, [clearCanvas, dispatchTransition, teardownAudio])

  const handleReset = useCallback(() => {
    if (!canPerformAction(stateRef.current, 'reset')) return
    dispatchTransition('reset')
    accumulatedMsRef.current = 0
    setElapsedMs(0)
    setLevelRms(0)
    setLevelPeak(0)
    setLevelDb(-60)
    setErrorCode(null)
    setErrorDetail('')
    clearCanvas()
  }, [clearCanvas, dispatchTransition])

  const handleDeleteRecording = useCallback((id: string) => {
    setRecordings(prev => {
      const target = prev.find(r => r.id === id)
      if (target) {
        URL.revokeObjectURL(target.url)
      }
      return prev.filter(r => r.id !== id)
    })
  }, [])

  const handleClearAll = useCallback(() => {
    setRecordings(prev => {
      prev.forEach(r => URL.revokeObjectURL(r.url))
      return []
    })
  }, [])

  // Keyboard shortcuts: R (start/stop), P (pause/resume)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      const key = event.key.toLowerCase()
      if (key === 'r') {
        event.preventDefault()
        if (stateRef.current === 'recording' || stateRef.current === 'paused') {
          handleStop()
        } else {
          void handleStart()
        }
      } else if (key === 'p') {
        if (stateRef.current === 'recording') {
          event.preventDefault()
          handlePause()
        } else if (stateRef.current === 'paused') {
          event.preventDefault()
          handleResume()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handlePause, handleResume, handleStart, handleStop])

  // Draw initial idle baseline and clean up everything on unmount
  useEffect(() => {
    clearCanvas()
    return () => {
      teardownAudio()
      recordingsRef.current.forEach(r => URL.revokeObjectURL(r.url))
    }
  }, [clearCanvas, teardownAudio])

  const isBusy = recorderState === 'recording' || recorderState === 'paused'
  const isClipping = recorderState === 'recording' && levelPeak >= 0.98
  const estBytes = estimateWavByteSize(
    elapsedMs,
    actualSampleRate ?? 48000,
    isBusy ? captureChannelsRef.current : channelMode
  )
  const levelPercent = Math.min(100, Math.max(0, Math.round(levelRms * 140)))
  const peakPercent = Math.min(100, Math.max(0, Math.round(levelPeak * 100)))

  const stateBadgeClass =
    recorderState === 'recording'
      ? 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800'
      : recorderState === 'paused'
        ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
        : recorderState === 'stopped'
          ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
          : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy notice */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <p className="leading-relaxed">{copy.privacyNote}</p>
        </div>

        {/* Friendly error banner */}
        {errorCode && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div className="min-w-0">
                <p className="font-semibold">{copy.errors[errorCode].title}</p>
                <p className="mt-0.5 text-red-800 dark:text-red-300">{copy.errors[errorCode].desc}</p>
                {errorDetail && (
                  <p className="mt-1 font-mono text-xs text-red-700/80 dark:text-red-400/80 break-all">
                    {errorDetail}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setErrorCode(null)
                setErrorDetail('')
              }}
              className="px-2.5 py-1 rounded-md border border-red-200 dark:border-red-800 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/40 flex-shrink-0 transition-colors"
            >
              {copy.dismissError}
            </button>
          </div>
        )}

        {/* Main recorder card */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {/* Status row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${stateBadgeClass}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  recorderState === 'recording'
                    ? 'bg-red-500 animate-pulse'
                    : recorderState === 'paused'
                      ? 'bg-amber-500'
                      : recorderState === 'stopped'
                        ? 'bg-emerald-500'
                        : 'bg-gray-400'
                }`}
              />
              {copy.stateLabels[recorderState]}
            </span>

            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 font-mono">
              <span>
                {copy.estSizeLabel}: {formatFileSize(estBytes)}
              </span>
              <span>
                {copy.actualRateLabel}:{' '}
                {actualSampleRate ? `${(actualSampleRate / 1000).toFixed(1)} kHz` : copy.pendingRate}
              </span>
            </div>
          </div>

          {/* Timer */}
          <div className="mt-5 text-center">
            <div className="font-mono text-5xl sm:text-6xl font-bold tracking-tight text-gray-900 dark:text-gray-50 tabular-nums">
              {formatDuration(elapsedMs, { showTenths: true })}
            </div>
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">{copy.shortcutsHint}</p>
          </div>

          {/* Waveform canvas */}
          <div className="mt-6 relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950/70">
            <canvas ref={canvasRef} className="block w-full h-32 sm:h-36" />
            {!isBusy && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-gray-500 dark:text-gray-400">
                {copy.waveformHint}
              </div>
            )}
          </div>

          {/* Level meter */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1.5">
              <span className="font-medium">{copy.levelLabel}</span>
              <div className="flex items-center gap-2 font-mono">
                {isClipping && (
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {copy.clipping}
                  </span>
                )}
                <span>{levelDb.toFixed(1)} dB</span>
                <span className="text-gray-400 dark:text-gray-500">
                  {copy.peakLabel}: {peakPercent}%
                </span>
              </div>
            </div>
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
              <div
                className={`h-full transition-[width] duration-75 ${
                  isClipping
                    ? 'bg-red-500'
                    : levelPercent > 75
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${levelPercent}%` }}
              />
              {peakPercent > 0 && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-gray-900/70 dark:bg-white/80"
                  style={{ left: `calc(${Math.min(99.5, peakPercent)}% - 1px)` }}
                />
              )}
            </div>
          </div>

          {/* Transport controls */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {canPerformAction(recorderState, 'start') && (
              <button
                type="button"
                onClick={() => void handleStart()}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 active:bg-red-800 transition-colors"
              >
                <Mic className="w-4 h-4" />
                <span>{recorderState === 'stopped' ? copy.startNew : copy.start}</span>
              </button>
            )}

            {canPerformAction(recorderState, 'pause') && (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950 transition-colors"
              >
                <Pause className="w-4 h-4" />
                <span>{copy.pause}</span>
              </button>
            )}

            {canPerformAction(recorderState, 'resume') && (
              <button
                type="button"
                onClick={handleResume}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>{copy.resume}</span>
              </button>
            )}

            {canPerformAction(recorderState, 'stop') && (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white transition-colors"
              >
                <Square className="w-4 h-4" />
                <span>{copy.stopAndSave}</span>
              </button>
            )}

            {recorderState === 'stopped' && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{copy.reset}</span>
              </button>
            )}
          </div>
        </section>

        {/* Settings card */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {copy.settingsTitle}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <Info className="w-3.5 h-3.5" />
              {copy.formatInfo}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ovr-channels"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5"
              >
                {copy.channelsLabel}
              </label>
              <select
                id="ovr-channels"
                value={channelMode}
                disabled={isBusy}
                onChange={e => setChannelMode(Number(e.target.value) === 2 ? 2 : 1)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              >
                <option value={1}>{copy.mono}</option>
                <option value={2}>{copy.stereo}</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 md:pt-5">
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={echoCancellation}
                  disabled={isBusy}
                  onChange={e => setEchoCancellation(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                />
                <span>{copy.echoCancellation}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noiseSuppression}
                  disabled={isBusy}
                  onChange={e => setNoiseSuppression(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                />
                <span>{copy.noiseSuppression}</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGainControl}
                  disabled={isBusy}
                  onChange={e => setAutoGainControl(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500 disabled:opacity-60"
                />
                <span>{copy.autoGainControl}</span>
              </label>
            </div>
          </div>
        </section>

        {/* Recordings list */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {copy.recordingsTitle}{' '}
              <span className="ml-1 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {recordings.length}
              </span>
            </h2>
            {recordings.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-red-600 hover:border-red-200 dark:border-gray-700 dark:text-gray-400 dark:hover:text-red-400 dark:hover:border-red-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{copy.clearAll}</span>
              </button>
            )}
          </div>

          {recordings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
              {copy.recordingsEmpty}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {recordings.map(item => (
                <article
                  key={item.id}
                  className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-950/50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {item.fileName}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 font-medium text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
                          {item.formatLabel}
                        </span>
                        <span className="font-mono">
                          {(item.sampleRate / 1000).toFixed(1)} kHz · {copy.channelsShort(item.channels)}
                        </span>
                        <span className="font-mono">
                          {copy.durationLabel}: {formatDuration(item.durationMs, { showTenths: true })}
                        </span>
                        <span className="font-mono">
                          {copy.sizeLabel}: {formatFileSize(item.byteSize)}
                        </span>
                        <span className="font-mono text-gray-400 dark:text-gray-500">
                          {formatClockTime(item.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <a
                        href={item.url}
                        download={item.fileName}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{copy.download}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecording(item.id)}
                        aria-label={copy.deleteItem}
                        title={copy.deleteItem}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:text-red-600 hover:border-red-200 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:text-red-400 dark:hover:border-red-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{copy.deleteItem}</span>
                      </button>
                    </div>
                  </div>

                  {/* Mini waveform preview */}
                  <div
                    className="mt-3 flex items-center gap-[2px] h-9 px-2 rounded-lg bg-white/80 border border-gray-200/80 dark:bg-gray-900/70 dark:border-gray-800"
                    aria-hidden="true"
                  >
                    {item.waveform.map((amp, idx) => (
                      <div
                        key={idx}
                        className="flex-1 rounded-full bg-brand-500/75 dark:bg-brand-400/75 min-w-[2px]"
                        style={{ height: `${Math.max(8, Math.round(amp * 100))}%` }}
                      />
                    ))}
                  </div>

                  {/* Playback */}
                  <div className="mt-3">
                    <audio controls preload="metadata" src={item.url} className="w-full h-10" />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </ToolPage>
  )
}

export default OnlineVoiceRecorder
