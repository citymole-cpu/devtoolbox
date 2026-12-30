import { useCallback, useEffect, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_MIN_DB,
  type FormattedMicTrackInfo,
  type MicErrorCode,
  type MicLevelGrade,
  type MicLevelMetrics,
  type PeakHoldState,
  buildMonoWavBlob,
  classifyMicError,
  computeMicLevels,
  downsampleWaveform,
  formatDuration,
  formatMicTrackInfo,
  isSecureMicrophoneContext,
  maskDeviceLabel,
  mergeFloat32Chunks,
  updatePeakHold,
} from '../../lib/microphoneTest'
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  HelpCircle,
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'

const MAX_TEST_CLIP_MS = 10_000
const WAVEFORM_PREVIEW_BINS = 72

interface DeviceOption {
  deviceId: string
  maskedLabel: string
}

interface TestClip {
  url: string
  durationMs: number
  sampleRate: number
  peakDb: number
  waveform: number[]
}

interface LocaleText {
  privacyNote: string
  startTest: string
  stopTest: string
  resetPeak: string
  statusIdle: string
  statusTesting: string
  gradeLabels: Record<MicLevelGrade, string>
  gradeHints: Record<MicLevelGrade, string>
  deviceLabel: string
  defaultDevice: string
  maskedNote: string
  constraintsTitle: string
  echoCancellation: string
  noiseSuppression: string
  autoGainControl: string
  rmsLabel: string
  peakLabel: string
  peakHoldLabel: string
  overloadCountLabel: string
  waveformTitle: string
  waveformIdleHint: string
  levelMeterTitle: string
  diagnosticsTitle: string
  diagSampleRate: string
  diagChannels: string
  diagLatency: string
  diagDeviceName: string
  diagDeviceId: string
  diagTrackState: string
  diagProcessing: string
  channelModes: Record<FormattedMicTrackInfo['channelMode'], string>
  trackLive: string
  trackInactive: string
  onLabel: string
  offLabel: string
  unknownLabel: string
  clipSectionTitle: string
  clipSectionDesc: string
  recordClip: string
  stopClip: string
  deleteClip: string
  clipRecording: string
  clipEmpty: string
  clipDuration: string
  clipPeak: string
  tipsTitle: string
  tips: string[]
  dismissError: string
  errors: Record<MicErrorCode, { title: string; desc: string }>
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '本工具完全在浏览器本地运行：零上传、零持久化（不写入 localStorage 或 IndexedDB）。短时回放试听录音仅保存在当前标签页内存中，停止测试、删除或刷新页面后立即释放。',
    startTest: '开始麦克风测试',
    stopTest: '停止测试并释放麦克风',
    resetPeak: '重置峰值',
    statusIdle: '未开启',
    statusTesting: '检测中',
    gradeLabels: {
      silent: '静音',
      normal: '正常',
      overload: '过载',
    },
    gradeHints: {
      silent: '未检测到明显声音，请对着麦克风说话或检查是否被静音。',
      normal: '音量处于健康范围，麦克风工作正常。',
      overload: '输入电平过高可能发生削波失真，建议调低系统输入增益或拉开距离。',
    },
    deviceLabel: '输入设备',
    defaultDevice: '默认麦克风',
    maskedNote: '为保护隐私，设备名称中的硬件 ID、序列号与个人前缀已自动脱敏展示。',
    constraintsTitle: '音频处理选项（修改后自动应用或下次开始生效）',
    echoCancellation: '回声消除',
    noiseSuppression: '降噪抑制',
    autoGainControl: '自动增益',
    rmsLabel: '实时 RMS',
    peakLabel: '当前峰值',
    peakHoldLabel: '峰值保持',
    overloadCountLabel: '过载次数',
    waveformTitle: '实时波形示波',
    waveformIdleHint: '点击「开始麦克风测试」并授权浏览器麦克风权限后，此处将显示实时波形。',
    levelMeterTitle: '实时电平表（dBFS）',
    diagnosticsTitle: '设备与音频参数',
    diagSampleRate: '采样率',
    diagChannels: '声道',
    diagLatency: '输入延迟',
    diagDeviceName: '设备标签（脱敏）',
    diagDeviceId: '设备 ID（脱敏）',
    diagTrackState: '轨道状态',
    diagProcessing: '处理状态',
    channelModes: {
      mono: '单声道 (1 ch)',
      stereo: '双声道 (2 ch)',
      multichannel: '多声道',
      unknown: '--',
    },
    trackLive: '活跃 (live)',
    trackInactive: '未连接',
    onLabel: '开',
    offLabel: '关',
    unknownLabel: '--',
    clipSectionTitle: '短时回放试听（仅内存，最长 10 秒）',
    clipSectionDesc: '录制一小段语音并立即在本地回放，快速确认录音清晰度与是否有杂音。',
    recordClip: '录制试听片段',
    stopClip: '停止录制',
    deleteClip: '清除片段',
    clipRecording: '录制中',
    clipEmpty: '开启麦克风测试后，可点击「录制试听片段」录一小段仅存内存的音频进行回放检查。',
    clipDuration: '时长',
    clipPeak: '片段峰值',
    tipsTitle: '常见问题排查',
    tips: [
      '电平一直是「静音」：确认麦克风物理静音开关已关闭，系统输入设备选对且输入音量未拉至 0%。',
      '频繁出现「过载」：适当远离麦克风说话，或在系统声音设置中将麦克风输入增益调低到 60%–80%。',
      '提示权限被拒绝：点击浏览器地址栏左侧的站点信息图标，将麦克风权限改为「允许」后重试。',
      '非 HTTPS 环境无法使用：浏览器出于安全策略仅允许在 HTTPS 或 localhost 下访问麦克风。',
    ],
    dismissError: '关闭提示',
    errors: {
      'permission-denied': {
        title: '麦克风权限被拒绝',
        desc: '浏览器已阻止本页面访问麦克风。请在地址栏左侧的站点权限设置中允许麦克风访问后重新点击开始测试。',
      },
      'not-found': {
        title: '未检测到麦克风设备',
        desc: '未找到可用的音频输入设备。请确认麦克风已插入或蓝牙已连接，并刷新页面后重试。',
      },
      'insecure-context': {
        title: '当前不是安全连接（非 HTTPS）',
        desc: '浏览器仅允许在 HTTPS 或 localhost 环境下调用麦克风 API，请使用 HTTPS 地址访问本工具。',
      },
      unsupported: {
        title: '当前浏览器不支持麦克风测试',
        desc: '请升级或换用最新版 Chrome、Edge、Firefox 或 Safari 浏览器后再试。',
      },
      busy: {
        title: '麦克风正被占用或无法读取',
        desc: '请关闭正在占用麦克风的视频会议、语音通话或录音应用后重试。',
      },
      generic: {
        title: '无法启动麦克风测试',
        desc: '初始化音频输入流失败，请检查系统音频设置与浏览器权限后重试。',
      },
    },
  },
  'en-US': {
    privacyNote:
      'Runs 100% locally in your browser with zero uploads and zero persistence (no localStorage or IndexedDB). The optional loopback test clip stays strictly in tab memory and is freed immediately when deleted, stopped, or refreshed.',
    startTest: 'Start Microphone Test',
    stopTest: 'Stop & Release Mic',
    resetPeak: 'Reset Peak',
    statusIdle: 'Idle',
    statusTesting: 'Live',
    gradeLabels: {
      silent: 'Silent',
      normal: 'Normal',
      overload: 'Overload',
    },
    gradeHints: {
      silent: 'No noticeable input detected. Try speaking into the mic or check if it is muted.',
      normal: 'Input level looks healthy. Your microphone is working properly.',
      overload: 'Signal is clipping or too hot. Lower your input gain or move slightly farther back.',
    },
    deviceLabel: 'Input Device',
    defaultDevice: 'Default Microphone',
    maskedNote: 'Hardware IDs, serial numbers, and personal prefixes are masked automatically for privacy.',
    constraintsTitle: 'Audio Processing Options (applied next start or on device change)',
    echoCancellation: 'Echo Cancellation',
    noiseSuppression: 'Noise Suppression',
    autoGainControl: 'Auto Gain',
    rmsLabel: 'Live RMS',
    peakLabel: 'Current Peak',
    peakHoldLabel: 'Peak Hold',
    overloadCountLabel: 'Overloads',
    waveformTitle: 'Real-Time Waveform',
    waveformIdleHint: 'Click "Start Microphone Test" and allow access to see your live waveform.',
    levelMeterTitle: 'Live Level Meter (dBFS)',
    diagnosticsTitle: 'Device & Audio Info',
    diagSampleRate: 'Sample Rate',
    diagChannels: 'Channels',
    diagLatency: 'Input Latency',
    diagDeviceName: 'Device Label (Masked)',
    diagDeviceId: 'Device ID (Masked)',
    diagTrackState: 'Track State',
    diagProcessing: 'Processing',
    channelModes: {
      mono: 'Mono (1 ch)',
      stereo: 'Stereo (2 ch)',
      multichannel: 'Multichannel',
      unknown: '--',
    },
    trackLive: 'Live',
    trackInactive: 'Inactive',
    onLabel: 'On',
    offLabel: 'Off',
    unknownLabel: '--',
    clipSectionTitle: 'Quick Playback Test (In-Memory, up to 10s)',
    clipSectionDesc: 'Record a short test clip and play it back locally to verify clarity and background noise.',
    recordClip: 'Record Test Clip',
    stopClip: 'Stop Recording',
    deleteClip: 'Clear Clip',
    clipRecording: 'Recording',
    clipEmpty: 'Start the mic test, then record a brief in-memory clip to hear how your microphone sounds.',
    clipDuration: 'Duration',
    clipPeak: 'Clip Peak',
    tipsTitle: 'Quick Troubleshooting',
    tips: [
      'Always Silent: check physical mute switches, confirm the right input device is selected, and raise system input volume.',
      'Frequent Overload: step back slightly from the microphone or lower OS input gain to around 60%–80%.',
      'Permission Denied: click the site-settings icon in the address bar, set Microphone to Allow, and retry.',
      'Non-HTTPS Warning: browsers restrict microphone capture to HTTPS origins or localhost.',
    ],
    dismissError: 'Dismiss',
    errors: {
      'permission-denied': {
        title: 'Microphone Permission Denied',
        desc: 'Access to the microphone was blocked. Enable Microphone permission in your browser site settings and try again.',
      },
      'not-found': {
        title: 'No Microphone Detected',
        desc: 'No usable audio input device was found. Verify your mic is plugged in or connected via Bluetooth, then retry.',
      },
      'insecure-context': {
        title: 'Insecure Context (HTTPS Required)',
        desc: 'Browsers only allow microphone access over HTTPS or localhost. Please reopen this page over HTTPS.',
      },
      unsupported: {
        title: 'Microphone API Not Supported',
        desc: 'Please use an up-to-date version of Chrome, Edge, Firefox, or Safari.',
      },
      busy: {
        title: 'Microphone Is Busy or Unreadable',
        desc: 'Close any video call, voice chat, or recording app currently using the microphone and try again.',
      },
      generic: {
        title: 'Failed to Start Microphone Test',
        desc: 'Could not initialize audio input. Please check your device settings and browser permissions.',
      },
    },
  },
  'ja-JP': {
    privacyNote:
      '本ツールはすべてブラウザ内でローカル動作します（アップロードなし・localStorage / IndexedDB への保存なし）。試聴用の短時間録音はタブのメモリ内のみに保持され、削除・停止・再読み込みで即座に破棄されます。',
    startTest: 'マイクテストを開始',
    stopTest: '停止してマイクを解放',
    resetPeak: 'ピークをリセット',
    statusIdle: '待機中',
    statusTesting: '計測中',
    gradeLabels: {
      silent: '無音',
      normal: '正常',
      overload: '過大入力',
    },
    gradeHints: {
      silent: '音声入力が検出されていません。マイクに向かって話すか、ミュート状態を確認してください。',
      normal: '適正な音量レベルです。マイクは正常に動作しています。',
      overload: '入力レベルが高すぎます（音割れの可能性）。ゲインを下げるか少し離れて話してください。',
    },
    deviceLabel: '入力デバイス',
    defaultDevice: '既定のマイク',
    maskedNote: 'プライバシー保護のため、デバイス名内のハードウェア ID・シリアル・個人名プレフィックスは自動でマスクされます。',
    constraintsTitle: '音声処理オプション（次回開始時またはデバイス切替時に反映）',
    echoCancellation: 'エコーキャンセル',
    noiseSuppression: 'ノイズ抑制',
    autoGainControl: '自動ゲイン',
    rmsLabel: 'リアルタイム RMS',
    peakLabel: '現在ピーク',
    peakHoldLabel: 'ピークホールド',
    overloadCountLabel: '過大入力回数',
    waveformTitle: 'リアルタイム波形',
    waveformIdleHint: '「マイクテストを開始」をクリックして権限を許可すると、リアルタイム波形が表示されます。',
    levelMeterTitle: 'リアルタイムレベルメーター（dBFS）',
    diagnosticsTitle: 'デバイス・音声情報',
    diagSampleRate: 'サンプリング周波数',
    diagChannels: 'チャンネル',
    diagLatency: '入力レイテンシ',
    diagDeviceName: 'デバイスラベル（マスク済）',
    diagDeviceId: 'デバイス ID（マスク済）',
    diagTrackState: 'トラック状態',
    diagProcessing: '音声処理',
    channelModes: {
      mono: 'モノラル (1 ch)',
      stereo: 'ステレオ (2 ch)',
      multichannel: 'マルチチャンネル',
      unknown: '--',
    },
    trackLive: '稼働中 (live)',
    trackInactive: '未接続',
    onLabel: 'ON',
    offLabel: 'OFF',
    unknownLabel: '--',
    clipSectionTitle: '短時間テスト録音・再生（メモリ内のみ・最大 10 秒）',
    clipSectionDesc: '短い音声をその場で録音・再生して、音質やノイズの有無を確認できます。',
    recordClip: 'テスト録音を開始',
    stopClip: '録音を停止',
    deleteClip: '録音を削除',
    clipRecording: '録音中',
    clipEmpty: 'マイクテストを開始すると、メモリ内のみの短い試聴録音と再生が行えます。',
    clipDuration: '長さ',
    clipPeak: '最大ピーク',
    tipsTitle: 'トラブルシューティング',
    tips: [
      'ずっと無音になる：マイク本体のミュートスイッチ、OS の入力デバイス選択、入力音量を確認してください。',
      '過大入力が頻発する：マイクから少し離れるか、OS の入力ゲインを 60%〜80% 程度に下げてください。',
      '権限が拒否された：アドレスバー左のサイト設定アイコンからマイクを「許可」に変更して再試行してください。',
      '非 HTTPS 環境：セキュリティ制限により、HTTPS または localhost 以外ではマイクを利用できません。',
    ],
    dismissError: '閉じる',
    errors: {
      'permission-denied': {
        title: 'マイクの使用が拒否されました',
        desc: 'ブラウザの設定でマイクアクセスがブロックされています。アドレスバーのサイト設定から許可して再試行してください。',
      },
      'not-found': {
        title: 'マイクが見つかりません',
        desc: '利用可能な音声入力デバイスが検出されませんでした。接続状態を確認してから再試行してください。',
      },
      'insecure-context': {
        title: '安全でない接続（非 HTTPS）',
        desc: 'マイク API は HTTPS または localhost 環境でのみ利用できます。HTTPS でページを開き直してください。',
      },
      unsupported: {
        title: '非対応のブラウザです',
        desc: '最新版の Chrome、Edge、Firefox、または Safari をご利用ください。',
      },
      busy: {
        title: 'マイクが使用中または読み取れません',
        desc: 'マイクを使用している他の通話・会議・録音アプリを閉じてから再試行してください。',
      },
      generic: {
        title: 'マイクテストを開始できませんでした',
        desc: '音声入力の初期化に失敗しました。デバイス設定と権限を確認して再試行してください。',
      },
    },
  },
}

const EMPTY_LEVELS: MicLevelMetrics = computeMicLevels([])
const EMPTY_PEAK_HOLD: PeakHoldState = {
  peak: 0,
  holdUntilMs: 0,
  peakDb: DEFAULT_MIN_DB,
  peakPercent: 0,
}

const DB_MARKS = [-60, -40, -20, -12, -6, -1, 0]

export default function MicrophoneTest() {
  const { language } = useI18n()
  const text = LOCALES[language]

  const [isTesting, setIsTesting] = useState(false)
  const [isRequesting, setIsRequesting] = useState(false)
  const [errorCode, setErrorCode] = useState<MicErrorCode | null>(null)
  const [levels, setLevels] = useState<MicLevelMetrics>(EMPTY_LEVELS)
  const [peakHold, setPeakHold] = useState<PeakHoldState>(EMPTY_PEAK_HOLD)
  const [overloadCount, setOverloadCount] = useState(0)
  const [trackInfo, setTrackInfo] = useState<FormattedMicTrackInfo>(() =>
    formatMicTrackInfo(null, text.defaultDevice)
  )
  const [devices, setDevices] = useState<DeviceOption[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('')

  const [echoCancellation, setEchoCancellation] = useState(true)
  const [noiseSuppression, setNoiseSuppression] = useState(true)
  const [autoGainControl, setAutoGainControl] = useState(true)

  const [isRecordingClip, setIsRecordingClip] = useState(false)
  const [clipElapsedMs, setClipElapsedMs] = useState(0)
  const [testClip, setTestClip] = useState<TestClip | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const muteGainRef = useRef<GainNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number>(0)
  const lastUiUpdateRef = useRef<number>(0)
  const peakHoldRef = useRef<PeakHoldState>(EMPTY_PEAK_HOLD)
  const wasOverloadRef = useRef(false)
  const timeDataRef = useRef<Float32Array<ArrayBuffer> | null>(null)

  const isRecordingClipRef = useRef(false)
  const clipChunksRef = useRef<Float32Array[]>([])
  const clipSampleRateRef = useRef(48000)
  const clipStartTimeRef = useRef(0)
  const clipUrlRef = useRef<string | null>(null)
  const stopClipRef = useRef<() => void>(() => {})

  const revokeClipUrl = useCallback(() => {
    if (clipUrlRef.current) {
      URL.revokeObjectURL(clipUrlRef.current)
      clipUrlRef.current = null
    }
  }, [])

  const clearWaveformCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const width = canvas.width
    const height = canvas.height
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'
    ctx.lineWidth = Math.max(1, window.devicePixelRatio || 1)
    ctx.beginPath()
    ctx.moveTo(0, height / 2)
    ctx.lineTo(width, height / 2)
    ctx.stroke()
  }, [])

  const finalizeClip = useCallback(() => {
    if (!isRecordingClipRef.current) return
    isRecordingClipRef.current = false
    setIsRecordingClip(false)

    const chunks = clipChunksRef.current
    clipChunksRef.current = []
    if (chunks.length === 0) {
      setClipElapsedMs(0)
      return
    }

    const merged = mergeFloat32Chunks(chunks)
    if (merged.length === 0) {
      setClipElapsedMs(0)
      return
    }

    const sr = clipSampleRateRef.current > 0 ? clipSampleRateRef.current : 48000
    const durationMs = (merged.length / sr) * 1000
    const clipMetrics = computeMicLevels(merged)
    const waveform = downsampleWaveform(merged, WAVEFORM_PREVIEW_BINS)
    const blob = buildMonoWavBlob(merged, sr)
    const url = URL.createObjectURL(blob)

    revokeClipUrl()
    clipUrlRef.current = url
    setClipElapsedMs(durationMs)
    setTestClip({
      url,
      durationMs,
      sampleRate: sr,
      peakDb: clipMetrics.peakDb,
      waveform,
    })
  }, [revokeClipUrl])

  useEffect(() => {
    stopClipRef.current = finalizeClip
  }, [finalizeClip])

  const releaseMediaResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (isRecordingClipRef.current) {
      stopClipRef.current()
    }
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null
      try {
        processorRef.current.disconnect()
      } catch {
        // Ignore already disconnected node
      }
      processorRef.current = null
    }
    if (muteGainRef.current) {
      try {
        muteGainRef.current.disconnect()
      } catch {
        // Ignore
      }
      muteGainRef.current = null
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect()
      } catch {
        // Ignore
      }
      sourceRef.current = null
    }
    analyserRef.current = null
    timeDataRef.current = null

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop()
        } catch {
          // Ignore
        }
      }
      streamRef.current = null
    }

    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current
      audioCtxRef.current = null
      ctx.close().catch(() => {
        // Ignore close errors during teardown
      })
    }
  }, [])

  const stopTest = useCallback(() => {
    releaseMediaResources()
    setIsTesting(false)
    setLevels(EMPTY_LEVELS)
    setTrackInfo(prev => ({ ...prev, isLive: false }))
    wasOverloadRef.current = false
    clearWaveformCanvas()
  }, [clearWaveformCanvas, releaseMediaResources])

  const refreshDeviceList = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      const audioInputs = all
        .filter(d => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          maskedLabel: maskDeviceLabel(
            d.label,
            `${text.defaultDevice} #${idx + 1}`
          ),
        }))
      setDevices(audioInputs)
    } catch {
      // Ignore enumerateDevices errors
    }
  }, [text.defaultDevice])

  const drawWaveform = useCallback((samples: Float32Array, grade: MicLevelGrade) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const rect = canvas.getBoundingClientRect()
    const targetW = Math.max(1, Math.round(rect.width * dpr))
    const targetH = Math.max(1, Math.round(rect.height * dpr))
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    const width = canvas.width
    const height = canvas.height
    const midY = height / 2

    ctx.clearRect(0, 0, width, height)

    // Subtle center baseline and guide lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'
    ctx.lineWidth = Math.max(1, dpr)
    ctx.beginPath()
    ctx.moveTo(0, height * 0.25)
    ctx.lineTo(width, height * 0.25)
    ctx.moveTo(0, midY)
    ctx.lineTo(width, midY)
    ctx.moveTo(0, height * 0.75)
    ctx.lineTo(width, height * 0.75)
    ctx.stroke()

    // Live waveform path
    const strokeColor =
      grade === 'overload' ? '#ef4444' : grade === 'normal' ? '#10b981' : '#64748b'
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 2 * dpr
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.beginPath()

    const step = width / Math.max(1, samples.length - 1)
    for (let i = 0; i < samples.length; i += 1) {
      const val = Number.isFinite(samples[i]) ? Math.max(-1, Math.min(1, samples[i])) : 0
      const x = i * step
      const y = midY - val * (height * 0.44)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }, [])

  const startLoop = useCallback(() => {
    lastFrameTimeRef.current = performance.now()
    lastUiUpdateRef.current = 0

    const tick = (now: number) => {
      const analyser = analyserRef.current
      const buffer = timeDataRef.current
      if (!analyser || !buffer) return

      const elapsed = Math.max(0, now - lastFrameTimeRef.current)
      lastFrameTimeRef.current = now

      analyser.getFloatTimeDomainData(buffer)
      const metrics = computeMicLevels(buffer)
      const nextHold = updatePeakHold(peakHoldRef.current, metrics.peak, now, elapsed)
      peakHoldRef.current = nextHold

      drawWaveform(buffer, metrics.level)

      if (metrics.isClipping && !wasOverloadRef.current) {
        setOverloadCount(prev => prev + 1)
      }
      wasOverloadRef.current = metrics.isClipping

      if (now - lastUiUpdateRef.current >= 50) {
        lastUiUpdateRef.current = now
        setLevels(metrics)
        setPeakHold(nextHold)
        if (isRecordingClipRef.current) {
          const recElapsed = performance.now() - clipStartTimeRef.current
          setClipElapsedMs(Math.min(MAX_TEST_CLIP_MS, recElapsed))
          if (recElapsed >= MAX_TEST_CLIP_MS) {
            stopClipRef.current()
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [drawWaveform])

  const startTest = useCallback(
    async (overrideDeviceId?: string) => {
      setErrorCode(null)

      const secureCtx = isSecureMicrophoneContext({
        isSecureContext: window.isSecureContext,
        protocol: window.location.protocol,
        hostname: window.location.hostname,
      })
      if (!secureCtx) {
        setErrorCode('insecure-context')
        return
      }
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setErrorCode('unsupported')
        return
      }

      setIsRequesting(true)
      releaseMediaResources()

      try {
        const deviceIdToUse = overrideDeviceId ?? selectedDeviceId
        const audioConstraints: MediaTrackConstraints = {
          echoCancellation,
          noiseSuppression,
          autoGainControl,
          ...(deviceIdToUse ? { deviceId: { exact: deviceIdToUse } } : {}),
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints })
        streamRef.current = stream

        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioContextCtor) {
          releaseMediaResources()
          setErrorCode('unsupported')
          return
        }

        const audioCtx = new AudioContextCtor()
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume()
        }
        audioCtxRef.current = audioCtx
        clipSampleRateRef.current = audioCtx.sampleRate || 48000

        const source = audioCtx.createMediaStreamSource(stream)
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 2048
        analyser.smoothingTimeConstant = 0.25

        // ScriptProcessorNode captures raw mono PCM strictly into memory for short playback clip
        const processor = audioCtx.createScriptProcessor(2048, 1, 1)
        const muteGain = audioCtx.createGain()
        muteGain.gain.value = 0

        processor.onaudioprocess = event => {
          if (!isRecordingClipRef.current) return
          const input = event.inputBuffer.getChannelData(0)
          clipChunksRef.current.push(new Float32Array(input))
        }

        source.connect(analyser)
        source.connect(processor)
        processor.connect(muteGain)
        muteGain.connect(audioCtx.destination)

        sourceRef.current = source
        analyserRef.current = analyser
        processorRef.current = processor
        muteGainRef.current = muteGain
        timeDataRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4))

        const track = stream.getAudioTracks()[0]
        const settings = track?.getSettings ? track.getSettings() : {}
        const latency =
          'latency' in settings && typeof settings.latency === 'number'
            ? settings.latency
            : null

        setTrackInfo(
          formatMicTrackInfo(
            {
              sampleRate: settings.sampleRate ?? audioCtx.sampleRate,
              channelCount: settings.channelCount ?? 1,
              latency,
              echoCancellation: settings.echoCancellation,
              noiseSuppression: settings.noiseSuppression,
              autoGainControl: settings.autoGainControl,
              label: track?.label,
              deviceId: settings.deviceId,
              readyState: track?.readyState,
            },
            text.defaultDevice
          )
        )

        if (track) {
          track.onended = () => {
            stopTest()
          }
        }

        peakHoldRef.current = EMPTY_PEAK_HOLD
        setPeakHold(EMPTY_PEAK_HOLD)
        setOverloadCount(0)
        wasOverloadRef.current = false
        setIsTesting(true)
        startLoop()
        void refreshDeviceList()
      } catch (err) {
        releaseMediaResources()
        setIsTesting(false)
        setErrorCode(
          classifyMicError(err, {
            isSecureContext: window.isSecureContext,
            protocol: window.location.protocol,
            hostname: window.location.hostname,
          })
        )
      } finally {
        setIsRequesting(false)
      }
    },
    [
      autoGainControl,
      echoCancellation,
      noiseSuppression,
      refreshDeviceList,
      releaseMediaResources,
      selectedDeviceId,
      startLoop,
      stopTest,
      text.defaultDevice,
    ]
  )

  const handleToggleClip = useCallback(() => {
    if (!isTesting) return
    if (isRecordingClipRef.current) {
      finalizeClip()
      return
    }
    clipChunksRef.current = []
    clipStartTimeRef.current = performance.now()
    setClipElapsedMs(0)
    isRecordingClipRef.current = true
    setIsRecordingClip(true)
  }, [finalizeClip, isTesting])

  const handleDeleteClip = useCallback(() => {
    revokeClipUrl()
    setTestClip(null)
    setClipElapsedMs(0)
  }, [revokeClipUrl])

  const handleResetPeak = useCallback(() => {
    peakHoldRef.current = EMPTY_PEAK_HOLD
    setPeakHold(EMPTY_PEAK_HOLD)
    setOverloadCount(0)
    wasOverloadRef.current = false
  }, [])

  const handleDeviceChange = useCallback(
    (nextId: string) => {
      setSelectedDeviceId(nextId)
      if (isTesting) {
        void startTest(nextId)
      }
    },
    [isTesting, startTest]
  )

  useEffect(() => {
    clearWaveformCanvas()
    return () => {
      releaseMediaResources()
      revokeClipUrl()
    }
  }, [clearWaveformCanvas, releaseMediaResources, revokeClipUrl])

  const formatDb = (db: number) => (db <= DEFAULT_MIN_DB ? `-∞ dB` : `${db.toFixed(1)} dB`)

  const gradeBadgeClass =
    !isTesting
      ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'
      : levels.level === 'overload'
        ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800'
        : levels.level === 'normal'
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'

  const renderBool = (val: boolean | null) =>
    val === null ? text.unknownLabel : val ? text.onLabel : text.offLabel

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy Guarantee */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <p className="leading-relaxed">{text.privacyNote}</p>
        </div>

        {/* Error Banner */}
        {errorCode && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-900 dark:text-red-200"
          >
            <div className="flex items-start gap-3 min-w-0">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div className="min-w-0">
                <p className="font-semibold">{text.errors[errorCode].title}</p>
                <p className="mt-0.5 text-red-800/90 dark:text-red-200/90 leading-relaxed">
                  {text.errors[errorCode].desc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorCode(null)}
              className="text-xs font-medium px-2.5 py-1 rounded-md border border-red-300 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors flex-shrink-0"
            >
              {text.dismissError}
            </button>
          </div>
        )}

        {/* Controls Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {!isTesting ? (
                <button
                  type="button"
                  disabled={isRequesting}
                  onClick={() => void startTest()}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium px-5 py-2.5 transition-colors shadow-sm"
                >
                  <Mic className="w-4 h-4" />
                  <span>{text.startTest}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopTest}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium px-5 py-2.5 transition-colors shadow-sm"
                >
                  <MicOff className="w-4 h-4" />
                  <span>{text.stopTest}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleResetPeak}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium px-3.5 py-2.5 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{text.resetPeak}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${gradeBadgeClass}`}
              >
                {isTesting ? (
                  levels.level === 'normal' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : levels.level === 'overload' ? (
                    <AlertCircle className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )
                ) : (
                  <Circle className="w-3 h-3" />
                )}
                <span>{isTesting ? `${text.statusTesting} · ${text.gradeLabels[levels.level]}` : text.statusIdle}</span>
              </span>
            </div>
          </div>

          {isTesting && (
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              {text.gradeHints[levels.level]}
            </p>
          )}

          {/* Device selector & audio constraints */}
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mic-device-select"
                className="text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {text.deviceLabel}
              </label>
              <select
                id="mic-device-select"
                value={selectedDeviceId}
                onChange={e => handleDeviceChange(e.target.value)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">{text.defaultDevice}</option>
                {devices.map(dev => (
                  <option key={dev.deviceId} value={dev.deviceId}>
                    {dev.maskedLabel}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 dark:text-gray-400">{text.maskedNote}</p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {text.constraintsTitle}
              </span>
              <div className="flex flex-wrap gap-3 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={echoCancellation}
                    onChange={e => setEchoCancellation(e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{text.echoCancellation}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={noiseSuppression}
                    onChange={e => setNoiseSuppression(e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{text.noiseSuppression}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoGainControl}
                    onChange={e => setAutoGainControl(e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{text.autoGainControl}</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* Live Waveform & Level Meter */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col gap-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.rmsLabel}</div>
              <div className="mt-1 text-lg font-mono font-semibold text-gray-900 dark:text-gray-100">
                {formatDb(levels.rmsDb)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.peakLabel}</div>
              <div className="mt-1 text-lg font-mono font-semibold text-gray-900 dark:text-gray-100">
                {formatDb(levels.peakDb)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.peakHoldLabel}</div>
              <div className="mt-1 text-lg font-mono font-semibold text-brand-600 dark:text-brand-400">
                {formatDb(peakHold.peakDb)}
              </div>
            </div>
            <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-3">
              <div className="text-xs text-gray-500 dark:text-gray-400">{text.overloadCountLabel}</div>
              <div
                className={`mt-1 text-lg font-mono font-semibold ${
                  overloadCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-gray-100'
                }`}
              >
                {overloadCount}
              </div>
            </div>
          </div>

          {/* Level Meter Bar */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" />
                {text.levelMeterTitle}
              </span>
              <span className="font-mono">
                {isTesting ? text.gradeLabels[levels.level] : text.statusIdle}
              </span>
            </div>

            <div className="relative h-6 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${levels.meterPercent}%`,
                  background:
                    levels.level === 'overload'
                      ? 'linear-gradient(90deg, #10b981 0%, #f59e0b 65%, #ef4444 100%)'
                      : levels.level === 'normal'
                        ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)'
                        : '#94a3b8',
                }}
              />
              {/* Peak Hold marker */}
              {peakHold.peakPercent > 0 && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-gray-900 dark:bg-white shadow"
                  style={{ left: `calc(${Math.min(99.5, peakHold.peakPercent)}% - 2px)` }}
                  title={`${text.peakHoldLabel}: ${formatDb(peakHold.peakDb)}`}
                />
              )}
            </div>

            {/* dBFS tick labels */}
            <div className="relative h-4 text-[10px] font-mono text-gray-500 dark:text-gray-400">
              {DB_MARKS.map(mark => {
                const pct = ((mark - DEFAULT_MIN_DB) / (0 - DEFAULT_MIN_DB)) * 100
                const align =
                  pct <= 2 ? 'left-0' : pct >= 98 ? 'right-0' : '-translate-x-1/2'
                return (
                  <span
                    key={mark}
                    className={`absolute top-0 ${align}`}
                    style={pct <= 2 || pct >= 98 ? undefined : { left: `${pct}%` }}
                  >
                    {mark}
                  </span>
                )
              })}
            </div>
          </div>

          {/* Oscilloscope Canvas */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <Waves className="w-4 h-4" />
                {text.waveformTitle}
              </span>
            </div>
            <div className="relative rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 overflow-hidden h-36">
              <canvas ref={canvasRef} className="w-full h-full block" />
              {!isTesting && (
                <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-gray-500 dark:text-gray-400 pointer-events-none">
                  {text.waveformIdleHint}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Playback Test Clip & Diagnostics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Short Loopback Clip */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col gap-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {text.clipSectionTitle}
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {text.clipSectionDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!isTesting}
                onClick={handleToggleClip}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                  isRecordingClip
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-gray-900 hover:bg-gray-800 dark:bg-gray-100 dark:hover:bg-white dark:text-gray-900 text-white'
                }`}
              >
                {isRecordingClip ? <Square className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5 fill-current" />}
                <span>
                  {isRecordingClip
                    ? `${text.stopClip} (${formatDuration(clipElapsedMs)})`
                    : text.recordClip}
                </span>
              </button>

              {testClip && (
                <button
                  type="button"
                  onClick={handleDeleteClip}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{text.deleteClip}</span>
                </button>
              )}

              {isRecordingClip && (
                <span className="text-xs font-mono text-red-600 dark:text-red-400 animate-pulse">
                  {text.clipRecording} · {formatDuration(clipElapsedMs)} / {formatDuration(MAX_TEST_CLIP_MS, false)}
                </span>
              )}
            </div>

            {testClip ? (
              <div className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 p-3 flex flex-col gap-3">
                {/* Mini waveform bars */}
                <div className="flex items-center gap-[2px] h-12 px-1">
                  {testClip.waveform.map((amp, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-full bg-brand-500/80 dark:bg-brand-400/80"
                      style={{ height: `${Math.max(8, Math.round(amp * 100))}%` }}
                    />
                  ))}
                </div>

                <audio controls src={testClip.url} className="w-full h-10" />

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-gray-500 dark:text-gray-400">
                  <span>
                    {text.clipDuration}: {formatDuration(testClip.durationMs)}
                  </span>
                  <span>
                    {text.clipPeak}: {formatDb(testClip.peakDb)}
                  </span>
                  <span>{testClip.sampleRate} Hz · WAV</span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-4 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {text.clipEmpty}
              </div>
            )}
          </section>

          {/* Device Diagnostics */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col gap-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {text.diagnosticsTitle}
            </h2>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagSampleRate}</dt>
                <dd className="mt-0.5 font-mono font-medium text-gray-900 dark:text-gray-100">
                  {trackInfo.sampleRateLabel}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagChannels}</dt>
                <dd className="mt-0.5 font-medium text-gray-900 dark:text-gray-100">
                  {trackInfo.channelCount !== null && trackInfo.channelCount > 2
                    ? `${text.channelModes.multichannel} (${trackInfo.channelCount} ch)`
                    : text.channelModes[trackInfo.channelMode]}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagLatency}</dt>
                <dd className="mt-0.5 font-mono font-medium text-gray-900 dark:text-gray-100">
                  {trackInfo.latencyMs !== null ? `${trackInfo.latencyMs} ms` : text.unknownLabel}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagTrackState}</dt>
                <dd className="mt-0.5 font-medium text-gray-900 dark:text-gray-100">
                  {trackInfo.isLive ? text.trackLive : text.trackInactive}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5 sm:col-span-2">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagDeviceName}</dt>
                <dd className="mt-0.5 font-medium text-gray-900 dark:text-gray-100 break-words">
                  {trackInfo.hasRawLabel ? trackInfo.deviceLabel : text.unknownLabel}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagDeviceId}</dt>
                <dd className="mt-0.5 font-mono font-medium text-gray-900 dark:text-gray-100">
                  {trackInfo.deviceIdMasked}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950/50 border border-gray-100 dark:border-gray-800 px-3 py-2.5">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{text.diagProcessing}</dt>
                <dd className="mt-0.5 text-xs font-mono text-gray-900 dark:text-gray-100">
                  EC: {renderBool(trackInfo.echoCancellation)} · NS:{' '}
                  {renderBool(trackInfo.noiseSuppression)} · AGC:{' '}
                  {renderBool(trackInfo.autoGainControl)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Troubleshooting Tips */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{text.tipsTitle}</span>
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-gray-600 dark:text-gray-300 list-disc list-inside leading-relaxed">
            {text.tips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </section>
      </div>
    </ToolPage>
  )
}
