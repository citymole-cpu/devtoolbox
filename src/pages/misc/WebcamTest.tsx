import { useCallback, useEffect, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type BrightnessGrade,
  type BrightnessMetrics,
  type FpsStats,
  type FormattedResolution,
  type FormattedWebcamTrackInfo,
  type ResolutionTier,
  type WebcamErrorCode,
  type WebcamResolutionPreset,
  RESOLUTION_PRESETS,
  buildSnapshotFilename,
  classifyWebcamError,
  computeFrameBrightness,
  estimateFpsFromIntervals,
  formatResolution,
  formatWebcamTrackInfo,
  isSecureWebcamContext,
  maskDeviceLabel,
} from '../../lib/webcamTest'
import {
  AlertCircle,
  Camera,
  CameraOff,
  Download,
  FlipHorizontal2,
  Gauge,
  Grid3x3,
  HelpCircle,
  Monitor,
  ShieldCheck,
  Square,
  Sun,
  Trash2,
  Video,
  VideoOff,
} from 'lucide-react'

const FPS_WINDOW_SIZE = 30
const BRIGHTNESS_SAMPLE_INTERVAL_MS = 350
const BRIGHTNESS_CANVAS_W = 64
const BRIGHTNESS_CANVAS_H = 36

interface DeviceOption {
  deviceId: string
  maskedLabel: string
}

interface SnapshotPreview {
  url: string
  filename: string
  resolution: FormattedResolution
  mirrored: boolean
}

interface LocaleText {
  privacyNote: string
  startTest: string
  stopTest: string
  starting: string
  statusIdle: string
  statusTesting: string
  deviceLabel: string
  defaultDevice: string
  maskedNote: string
  resolutionPresetLabel: string
  presetAuto: string
  mirrorOn: string
  mirrorOff: string
  gridOn: string
  gridOff: string
  captureSnapshot: string
  snapshotTitle: string
  snapshotHint: string
  snapshotEmpty: string
  downloadSnapshot: string
  clearSnapshot: string
  mirroredBadge: string
  previewIdleTitle: string
  previewIdleDesc: string
  metricsTitle: string
  actualResolution: string
  aspectRatio: string
  measuredFps: string
  frameInterval: string
  frameJitter: string
  brightnessLabel: string
  brightnessGrades: Record<BrightnessGrade | 'unknown', string>
  brightnessHints: Record<BrightnessGrade | 'unknown', string>
  tierLabels: Record<ResolutionTier, string>
  diagnosticsTitle: string
  diagReportedFps: string
  diagFacing: string
  diagResizeMode: string
  diagDeviceName: string
  diagDeviceId: string
  diagTrackState: string
  facingLabels: Record<FormattedWebcamTrackInfo['facingMode'], string>
  trackLive: string
  trackInactive: string
  tipsTitle: string
  tips: string[]
  dismissError: string
  snapshotError: string
  errors: Record<WebcamErrorCode, { title: string; desc: string }>
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '本工具完全在浏览器本地运行：零上传、零持久化（不写入 localStorage 或 IndexedDB）。摄像头画面仅在当前页面实时预览，截图仅在你主动点击下载时保存到本地，停止或刷新页面后立即释放。',
    startTest: '开始摄像头测试',
    stopTest: '停止并释放摄像头',
    starting: '正在请求权限…',
    statusIdle: '未开启',
    statusTesting: '检测中',
    deviceLabel: '摄像头设备',
    defaultDevice: '默认摄像头',
    maskedNote: '设备标签与 ID 已自动脱敏展示，仅用于本地排查。',
    resolutionPresetLabel: '期望分辨率',
    presetAuto: '自动',
    mirrorOn: '镜像：开',
    mirrorOff: '镜像：关',
    gridOn: '九宫格：开',
    gridOff: '九宫格：关',
    captureSnapshot: '截图保存',
    snapshotTitle: '本地截图预览',
    snapshotHint: '仅保存在当前标签页内存，点击「下载 PNG」才会保存到你的电脑。',
    snapshotEmpty: '尚未截图。开启摄像头后点击「截图保存」即可捕获当前画面。',
    downloadSnapshot: '下载 PNG',
    clearSnapshot: '清除截图',
    mirroredBadge: '已镜像',
    previewIdleTitle: '点击「开始摄像头测试」启用本地预览',
    previewIdleDesc: '浏览器会弹出摄像头授权提示；画面不会离开你的设备。',
    metricsTitle: '实时画面指标',
    actualResolution: '实际分辨率',
    aspectRatio: '宽高比 / 像素',
    measuredFps: '实测帧率',
    frameInterval: '平均帧间隔',
    frameJitter: '帧抖动',
    brightnessLabel: '画面亮度（Rec.709）',
    brightnessGrades: {
      unknown: '等待画面',
      'very-dark': '过暗',
      dark: '偏暗',
      balanced: '适中',
      bright: '偏亮',
      overexposed: '过曝',
    },
    brightnessHints: {
      unknown: '开启摄像头后自动分析当前画面亮度。',
      'very-dark': '画面非常暗，请检查镜头盖是否打开或增加正面光源。',
      dark: '光线略微不足，可靠近窗口或开启补光灯。',
      balanced: '画面曝光均衡，适合视频会议与录制。',
      bright: '光线较强，若细节发白可适当减弱背景光或补光。',
      overexposed: '画面疑似过曝，请避开强光直射或调整曝光角度。',
    },
    tierLabels: {
      unknown: '未知',
      sd: '标清 SD',
      hd: '高清 HD',
      fhd: '全高清 FHD',
      qhd: '2K QHD',
      uhd: '4K UHD',
    },
    diagnosticsTitle: '设备与轨道诊断',
    diagReportedFps: '设备报告帧率',
    diagFacing: '镜头朝向',
    diagResizeMode: '缩放模式',
    diagDeviceName: '设备名称（脱敏）',
    diagDeviceId: '设备 ID（脱敏）',
    diagTrackState: '轨道状态',
    facingLabels: {
      user: '前置（自拍）',
      environment: '后置',
      left: '左侧',
      right: '右侧',
      unknown: '未知',
    },
    trackLive: '活跃 (live)',
    trackInactive: '未活跃',
    tipsTitle: '常见问题排查',
    tips: [
      '画面黑屏：检查笔记本物理镜头盖、隐私开关或 Fn 摄像头快捷键是否关闭。',
      '提示被占用：关闭其他正在使用摄像头的会议软件、录屏工具或浏览器标签页后重试。',
      '分辨率低于预期：部分浏览器在光线较暗或 USB 带宽受限时会自动降分辨率，可切换预设或改善照明。',
      '无法弹出授权：确保访问地址为 HTTPS 或 localhost，并在浏览器地址栏左侧允许摄像头权限。',
    ],
    dismissError: '关闭提示',
    snapshotError: '当前尚无有效视频画面，请等待画面加载后再截图。',
    errors: {
      'permission-denied': {
        title: '摄像头权限被拒绝',
        desc: '请在浏览器地址栏的站点设置中将「摄像头」改为允许，然后重新点击「开始摄像头测试」。',
      },
      'not-found': {
        title: '未检测到可用摄像头或不支持该分辨率',
        desc: '请确认摄像头已正确连接并被系统识别；若刚切换了 1080p/4K 预设，可改回「自动」后重试。',
      },
      'insecure-context': {
        title: '当前不是安全上下文（非 HTTPS）',
        desc: '现代浏览器仅允许在 HTTPS 页面或 localhost 上访问摄像头。请改用 https:// 地址访问本工具。',
      },
      unsupported: {
        title: '当前浏览器不支持摄像头检测',
        desc: '未检测到 navigator.mediaDevices.getUserMedia 接口。请使用较新版本的 Chrome、Edge、Firefox 或 Safari。',
      },
      busy: {
        title: '摄像头正被其他程序占用或启动失败',
        desc: '请先退出其他占用摄像头的视频会议、聊天软件或浏览器标签页，再重新尝试。',
      },
      generic: {
        title: '无法启动摄像头',
        desc: '发生未知错误，请检查系统隐私设置与浏览器权限后重试。',
      },
    },
  },
  'en-US': {
    privacyNote:
      'Runs 100% locally in your browser: zero uploads and zero persistence (no localStorage or IndexedDB). Video stays strictly on your screen, snapshots are only downloaded when you explicitly click Save, and tracks are released immediately when stopped or refreshed.',
    startTest: 'Start Camera Test',
    stopTest: 'Stop & Release Camera',
    starting: 'Requesting permission…',
    statusIdle: 'Idle',
    statusTesting: 'Live',
    deviceLabel: 'Camera Device',
    defaultDevice: 'Default Camera',
    maskedNote: 'Device labels and IDs are automatically masked for local troubleshooting only.',
    resolutionPresetLabel: 'Target Resolution',
    presetAuto: 'Auto',
    mirrorOn: 'Mirror: On',
    mirrorOff: 'Mirror: Off',
    gridOn: 'Grid: On',
    gridOff: 'Grid: Off',
    captureSnapshot: 'Take Snapshot',
    snapshotTitle: 'Local Snapshot Preview',
    snapshotHint: 'Held in tab memory only. Nothing is saved to disk until you click Download PNG.',
    snapshotEmpty: 'No snapshot yet. Start the camera and click Take Snapshot to capture a frame.',
    downloadSnapshot: 'Download PNG',
    clearSnapshot: 'Clear',
    mirroredBadge: 'Mirrored',
    previewIdleTitle: 'Click "Start Camera Test" to begin local preview',
    previewIdleDesc: 'Your browser will ask for camera permission. Video never leaves your device.',
    metricsTitle: 'Live Video Metrics',
    actualResolution: 'Actual Resolution',
    aspectRatio: 'Aspect Ratio / Pixels',
    measuredFps: 'Measured FPS',
    frameInterval: 'Avg Frame Interval',
    frameJitter: 'Frame Jitter',
    brightnessLabel: 'Frame Brightness (Rec.709)',
    brightnessGrades: {
      unknown: 'Waiting',
      'very-dark': 'Very Dark',
      dark: 'Dim',
      balanced: 'Balanced',
      bright: 'Bright',
      overexposed: 'Overexposed',
    },
    brightnessHints: {
      unknown: 'Luminance is analyzed automatically once video frames arrive.',
      'very-dark': 'The image is very dark. Check your lens shutter or add front lighting.',
      dark: 'Lighting looks dim. Move closer to a window or enable a key light.',
      balanced: 'Exposure is well balanced for video calls and recording.',
      bright: 'The scene is quite bright. Soften direct lights if highlights look washed out.',
      overexposed: 'Highlights may be clipped. Avoid strong backlighting or lower exposure.',
    },
    tierLabels: {
      unknown: 'Unknown',
      sd: 'SD',
      hd: 'HD',
      fhd: 'Full HD',
      qhd: 'QHD (2K)',
      uhd: 'UHD (4K)',
    },
    diagnosticsTitle: 'Device & Track Diagnostics',
    diagReportedFps: 'Reported FPS',
    diagFacing: 'Facing Mode',
    diagResizeMode: 'Resize Mode',
    diagDeviceName: 'Device Name (Masked)',
    diagDeviceId: 'Device ID (Masked)',
    diagTrackState: 'Track State',
    facingLabels: {
      user: 'Front (User)',
      environment: 'Rear (Environment)',
      left: 'Left',
      right: 'Right',
      unknown: 'Unknown',
    },
    trackLive: 'Live',
    trackInactive: 'Inactive',
    tipsTitle: 'Troubleshooting Tips',
    tips: [
      'Black preview: check your laptop shutter, hardware privacy switch, or camera hotkey.',
      'Camera busy: close other conferencing apps, recorders, or browser tabs using the webcam.',
      'Lower resolution than expected: switch the preset back to Auto or improve lighting and USB bandwidth.',
      'No permission prompt: make sure the page is served over HTTPS or localhost and allow Camera in site settings.',
    ],
    dismissError: 'Dismiss',
    snapshotError: 'No video frame is ready yet. Please wait for the preview before taking a snapshot.',
    errors: {
      'permission-denied': {
        title: 'Camera permission denied',
        desc: 'Allow Camera access in your browser site settings (lock icon in the address bar), then try again.',
      },
      'not-found': {
        title: 'No camera found or resolution unsupported',
        desc: 'Make sure your webcam is connected and recognized. If you picked 1080p/4K, try switching back to Auto.',
      },
      'insecure-context': {
        title: 'Insecure context (non-HTTPS)',
        desc: 'Modern browsers only allow camera capture on HTTPS or localhost. Open this tool via https://.',
      },
      unsupported: {
        title: 'Camera API unsupported',
        desc: 'navigator.mediaDevices.getUserMedia is not available here. Try a modern Chrome, Edge, Firefox, or Safari browser.',
      },
      busy: {
        title: 'Camera is busy or failed to start',
        desc: 'Close any other app or browser tab currently accessing the camera and retry.',
      },
      generic: {
        title: 'Could not start camera',
        desc: 'An unexpected error occurred. Check OS privacy permissions and browser settings, then retry.',
      },
    },
  },
  'ja-JP': {
    privacyNote:
      '本ツールはブラウザ内のみで動作します。外部送信・永続保存（localStorage / IndexedDB 書き込み）は一切行いません。映像は現在のタブでのみ表示され、スクリーンショットは「PNG をダウンロード」を押したときだけローカル保存されます。停止または再読込で即座にカメラを解放します。',
    startTest: 'カメラテスト開始',
    stopTest: '停止してカメラを解放',
    starting: '権限をリクエスト中…',
    statusIdle: '待機中',
    statusTesting: 'テスト中',
    deviceLabel: 'カメラデバイス',
    defaultDevice: '既定のカメラ',
    maskedNote: 'デバイス名と ID はローカル診断向けに自動マスクして表示します。',
    resolutionPresetLabel: '希望解像度',
    presetAuto: '自動',
    mirrorOn: 'ミラー：ON',
    mirrorOff: 'ミラー：OFF',
    gridOn: 'グリッド：ON',
    gridOff: 'グリッド：OFF',
    captureSnapshot: 'スナップショット撮影',
    snapshotTitle: 'ローカルスナップショット',
    snapshotHint: 'タブのメモリ内にのみ保持され、「PNG をダウンロード」を押すまで保存されません。',
    snapshotEmpty: 'まだ撮影されていません。カメラ開始後に「スナップショット撮影」を押してください。',
    downloadSnapshot: 'PNG をダウンロード',
    clearSnapshot: '削除',
    mirroredBadge: 'ミラー反転',
    previewIdleTitle: '「カメラテスト開始」を押してプレビューを表示',
    previewIdleDesc: 'ブラウザからカメラ権限の許可を求められます。映像は外部へ送信されません。',
    metricsTitle: 'リアルタイム映像指標',
    actualResolution: '実際の解像度',
    aspectRatio: 'アスペクト比 / 画素数',
    measuredFps: '実測 FPS',
    frameInterval: '平均フレーム間隔',
    frameJitter: 'フレームゆらぎ',
    brightnessLabel: '画面の明るさ（Rec.709）',
    brightnessGrades: {
      unknown: '待機中',
      'very-dark': '非常に暗い',
      dark: 'やや暗い',
      balanced: '適正',
      bright: 'やや明るい',
      overexposed: '白飛び',
    },
    brightnessHints: {
      unknown: '映像フレームが取得されると明るさを自動判定します。',
      'very-dark': '非常に暗いです。レンズカバーや照明をご確認ください。',
      dark: '少し暗めです。窓際へ移動するか正面のライトを補ってください。',
      balanced: '会議や録画に適したバランスの良い露出です。',
      bright: 'やや明るめです。白飛びする場合は照明を少し弱めてください。',
      overexposed: '露出オーバーの可能性があります。逆光や強い直射光を避けてください。',
    },
    tierLabels: {
      unknown: '不明',
      sd: 'SD',
      hd: 'HD',
      fhd: 'フルHD',
      qhd: 'QHD (2K)',
      uhd: 'UHD (4K)',
    },
    diagnosticsTitle: 'デバイス・トラック診断',
    diagReportedFps: '報告フレームレート',
    diagFacing: 'カメラの向き',
    diagResizeMode: 'リサイズモード',
    diagDeviceName: 'デバイス名（マスク済）',
    diagDeviceId: 'デバイス ID（マスク済）',
    diagTrackState: 'トラック状態',
    facingLabels: {
      user: '前面（ユーザー）',
      environment: '背面',
      left: '左',
      right: '右',
      unknown: '不明',
    },
    trackLive: 'アクティブ (live)',
    trackInactive: '非アクティブ',
    tipsTitle: 'トラブルシューティング',
    tips: [
      '映像が真っ暗：物理シャッター、プライバシー保護スイッチ、カメラ無効化キーを確認してください。',
      '使用中でエラー：他のビデオ会議アプリや録画ソフト、別タブを閉じてから再試行してください。',
      '解像度が低い：希望解像度を「自動」に戻すか、照明・USB 接続環境を見直してください。',
      '許可ダイアログが出ない：HTTPS または localhost で開いているか確認し、サイト設定でカメラを許可してください。',
    ],
    dismissError: '閉じる',
    snapshotError: '映像フレームがまだ準備できていません。プレビュー表示後に再試行してください。',
    errors: {
      'permission-denied': {
        title: 'カメラ権限が拒否されました',
        desc: 'ブラウザのサイト設定でカメラへのアクセスを「許可」に変更し、再度テストを開始してください。',
      },
      'not-found': {
        title: 'カメラが見つからないか解像度に未対応です',
        desc: 'カメラが正しく接続されているか確認してください。1080p/4K を選択中の場合は「自動」でお試しください。',
      },
      'insecure-context': {
        title: '安全なコンテキストではありません（非 HTTPS）',
        desc: 'ブラウザは HTTPS または localhost でのみカメラ利用を許可します。https:// の URL から開いてください。',
      },
      unsupported: {
        title: 'カメラ API に未対応です',
        desc: 'navigator.mediaDevices.getUserMedia が利用できません。最新の Chrome / Edge / Firefox / Safari をお試しください。',
      },
      busy: {
        title: 'カメラが使用中または起動に失敗しました',
        desc: '他のアプリやブラウザタブでカメラを使っていないか確認し、終了後に再試行してください。',
      },
      generic: {
        title: 'カメラを開始できませんでした',
        desc: '不明なエラーが発生しました。OS のプライバシー設定とブラウザ権限を確認のうえ再試行してください。',
      },
    },
  },
}

const EMPTY_FPS: FpsStats = {
  fps: null,
  avgDeltaMs: null,
  minDeltaMs: null,
  maxDeltaMs: null,
  jitterMs: null,
  validIntervals: 0,
  invalidIntervals: 0,
}

const EMPTY_BRIGHTNESS: BrightnessMetrics = {
  luma: null,
  percent: 0,
  grade: 'unknown',
  validSamples: 0,
  invalidSamples: 0,
}

type VideoWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: (now: number) => void) => number
  cancelVideoFrameCallback?: (handle: number) => void
}

export default function WebcamTest() {
  const { language } = useI18n()
  const text = LOCALES[language]

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const vfcRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number | null>(null)
  const lastVideoCurrentTimeRef = useRef<number>(-1)
  const frameDeltasRef = useRef<number[]>([])
  const lastMetricsPushRef = useRef<number>(0)
  const lastBrightnessSampleRef = useRef<number>(0)
  const snapshotUrlRef = useRef<string | null>(null)
  const isTestingRef = useRef<boolean>(false)

  const [isTesting, setIsTesting] = useState(false)
  const [isRequesting, setIsRequesting] = useState(false)
  const [errorCode, setErrorCode] = useState<WebcamErrorCode | null>(null)
  const [snapshotError, setSnapshotError] = useState<string | null>(null)

  const [devices, setDevices] = useState<DeviceOption[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('')
  const [presetId, setPresetId] = useState<WebcamResolutionPreset['id']>('auto')
  const [mirrored, setMirrored] = useState(true)
  const [showGrid, setShowGrid] = useState(false)

  const [actualResolution, setActualResolution] = useState<FormattedResolution>(() =>
    formatResolution(null, null)
  )
  const [fpsStats, setFpsStats] = useState<FpsStats>(EMPTY_FPS)
  const [brightness, setBrightness] = useState<BrightnessMetrics>(EMPTY_BRIGHTNESS)
  const [trackInfo, setTrackInfo] = useState<FormattedWebcamTrackInfo | null>(null)
  const [snapshot, setSnapshot] = useState<SnapshotPreview | null>(null)

  const revokeSnapshotUrl = useCallback(() => {
    if (snapshotUrlRef.current) {
      URL.revokeObjectURL(snapshotUrlRef.current)
      snapshotUrlRef.current = null
    }
  }, [])

  const cancelFrameLoops = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    const videoEl = videoRef.current as VideoWithFrameCallback | null
    if (vfcRef.current !== null && videoEl?.cancelVideoFrameCallback) {
      try {
        videoEl.cancelVideoFrameCallback(vfcRef.current)
      } catch {
        // Ignore if browser already invalidated callback handle.
      }
    }
    vfcRef.current = null
  }, [])

  const releaseMediaResources = useCallback(() => {
    isTestingRef.current = false
    cancelFrameLoops()
    const stream = streamRef.current
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.onended = null
          track.stop()
        } catch {
          // Ignore track stop errors.
        }
      }
      streamRef.current = null
    }
    const videoEl = videoRef.current
    if (videoEl) {
      videoEl.pause()
      videoEl.srcObject = null
    }
    lastFrameTimeRef.current = null
    lastVideoCurrentTimeRef.current = -1
    frameDeltasRef.current = []
    lastMetricsPushRef.current = 0
    lastBrightnessSampleRef.current = 0
  }, [cancelFrameLoops])

  const stopTest = useCallback(() => {
    releaseMediaResources()
    setIsTesting(false)
    setFpsStats(EMPTY_FPS)
    setBrightness(EMPTY_BRIGHTNESS)
    setActualResolution(formatResolution(null, null))
    setTrackInfo(null)
  }, [releaseMediaResources])

  const refreshDeviceList = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      const videoInputs = list
        .filter(d => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          maskedLabel: maskDeviceLabel(d.label, `${text.defaultDevice} ${idx + 1}`),
        }))
      setDevices(videoInputs)
    } catch {
      // Non-fatal: device switching simply stays on default.
    }
  }, [text.defaultDevice])

  const sampleBrightness = useCallback((videoEl: HTMLVideoElement) => {
    if (videoEl.videoWidth <= 0 || videoEl.videoHeight <= 0) return null
    let canvas = sampleCanvasRef.current
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.width = BRIGHTNESS_CANVAS_W
      canvas.height = BRIGHTNESS_CANVAS_H
      sampleCanvasRef.current = canvas
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    try {
      ctx.drawImage(videoEl, 0, 0, BRIGHTNESS_CANVAS_W, BRIGHTNESS_CANVAS_H)
      const img = ctx.getImageData(0, 0, BRIGHTNESS_CANVAS_W, BRIGHTNESS_CANVAS_H)
      return computeFrameBrightness(img.data, 2)
    } catch {
      return null
    }
  }, [])

  const startMeasurementLoop = useCallback(() => {
    cancelFrameLoops()
    const videoEl = videoRef.current as VideoWithFrameCallback | null
    if (!videoEl) return

    const recordFrameTick = (nowMs: number) => {
      if (!isTestingRef.current) return

      if (lastFrameTimeRef.current !== null) {
        const delta = nowMs - lastFrameTimeRef.current
        if (delta >= 1 && delta <= 5000) {
          const buf = frameDeltasRef.current
          buf.push(delta)
          if (buf.length > FPS_WINDOW_SIZE) {
            buf.shift()
          }
        }
      }
      lastFrameTimeRef.current = nowMs

      if (nowMs - lastMetricsPushRef.current >= 220) {
        lastMetricsPushRef.current = nowMs
        if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
          setActualResolution(formatResolution(videoEl.videoWidth, videoEl.videoHeight))
        }
        if (frameDeltasRef.current.length >= 2) {
          setFpsStats(estimateFpsFromIntervals(frameDeltasRef.current))
        }
      }

      if (nowMs - lastBrightnessSampleRef.current >= BRIGHTNESS_SAMPLE_INTERVAL_MS) {
        lastBrightnessSampleRef.current = nowMs
        const b = sampleBrightness(videoEl)
        if (b) setBrightness(b)
      }
    }

    if (typeof videoEl.requestVideoFrameCallback === 'function') {
      const onVideoFrame = (now: number) => {
        if (!isTestingRef.current) return
        recordFrameTick(now)
        vfcRef.current = videoEl.requestVideoFrameCallback?.(onVideoFrame) ?? null
      }
      vfcRef.current = videoEl.requestVideoFrameCallback(onVideoFrame)
      return
    }

    const onRaf = (now: number) => {
      if (!isTestingRef.current) return
      if (videoEl.readyState >= 2 && videoEl.currentTime !== lastVideoCurrentTimeRef.current) {
        lastVideoCurrentTimeRef.current = videoEl.currentTime
        recordFrameTick(now)
      }
      rafRef.current = requestAnimationFrame(onRaf)
    }
    rafRef.current = requestAnimationFrame(onRaf)
  }, [cancelFrameLoops, sampleBrightness])

  const startTest = useCallback(
    async (overrideDeviceId?: string, overridePresetId?: WebcamResolutionPreset['id']) => {
      setErrorCode(null)
      setSnapshotError(null)

      if (
        !isSecureWebcamContext({
          isSecureContext: window.isSecureContext,
          protocol: window.location.protocol,
          hostname: window.location.hostname,
        })
      ) {
        setErrorCode('insecure-context')
        return
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorCode('unsupported')
        return
      }

      releaseMediaResources()
      setIsRequesting(true)

      const targetDeviceId = overrideDeviceId ?? selectedDeviceId
      const targetPresetId = overridePresetId ?? presetId
      const preset = RESOLUTION_PRESETS.find(p => p.id === targetPresetId) ?? RESOLUTION_PRESETS[0]

      const videoConstraints: MediaTrackConstraints = {}
      if (targetDeviceId) {
        videoConstraints.deviceId = { exact: targetDeviceId }
      }
      if (preset.width && preset.height) {
        videoConstraints.width = { ideal: preset.width }
        videoConstraints.height = { ideal: preset.height }
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: Object.keys(videoConstraints).length > 0 ? videoConstraints : true,
          audio: false,
        })

        streamRef.current = stream
        const videoEl = videoRef.current
        if (!videoEl) {
          releaseMediaResources()
          return
        }

        videoEl.srcObject = stream
        try {
          await videoEl.play()
        } catch {
          // Some browsers resolve play once metadata arrives; keep going safely.
        }

        const track = stream.getVideoTracks()[0]
        const settings = track?.getSettings ? track.getSettings() : {}

        setTrackInfo(
          formatWebcamTrackInfo(
            {
              width: settings.width ?? (videoEl.videoWidth || null),
              height: settings.height ?? (videoEl.videoHeight || null),
              frameRate: settings.frameRate ?? null,
              aspectRatio: settings.aspectRatio ?? null,
              facingMode:
                'facingMode' in settings && typeof settings.facingMode === 'string'
                  ? settings.facingMode
                  : null,
              resizeMode:
                'resizeMode' in settings && typeof settings.resizeMode === 'string'
                  ? settings.resizeMode
                  : null,
              label: track?.label,
              deviceId: settings.deviceId,
              readyState: track?.readyState,
            },
            text.defaultDevice
          )
        )

        if (settings.width && settings.height) {
          setActualResolution(formatResolution(settings.width, settings.height))
        } else if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
          setActualResolution(formatResolution(videoEl.videoWidth, videoEl.videoHeight))
        }

        if (track) {
          track.onended = () => {
            stopTest()
          }
        }

        isTestingRef.current = true
        setIsTesting(true)
        setFpsStats(EMPTY_FPS)
        setBrightness(EMPTY_BRIGHTNESS)
        startMeasurementLoop()
        void refreshDeviceList()
      } catch (err) {
        releaseMediaResources()
        setIsTesting(false)
        setErrorCode(
          classifyWebcamError(err, {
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
      presetId,
      refreshDeviceList,
      releaseMediaResources,
      selectedDeviceId,
      startMeasurementLoop,
      stopTest,
      text.defaultDevice,
    ]
  )

  const handleDeviceChange = useCallback(
    (nextId: string) => {
      setSelectedDeviceId(nextId)
      if (isTestingRef.current) {
        void startTest(nextId, presetId)
      }
    },
    [presetId, startTest]
  )

  const handlePresetChange = useCallback(
    (nextPreset: WebcamResolutionPreset['id']) => {
      setPresetId(nextPreset)
      if (isTestingRef.current) {
        void startTest(selectedDeviceId, nextPreset)
      }
    },
    [selectedDeviceId, startTest]
  )

  const handleCaptureSnapshot = useCallback(() => {
    setSnapshotError(null)
    const videoEl = videoRef.current
    if (!videoEl || !isTestingRef.current || videoEl.videoWidth <= 0 || videoEl.videoHeight <= 0) {
      setSnapshotError(text.snapshotError)
      return
    }

    const w = videoEl.videoWidth
    const h = videoEl.videoHeight
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setSnapshotError(text.snapshotError)
      return
    }

    if (mirrored) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(videoEl, 0, 0, w, h)

    const filename = buildSnapshotFilename(new Date(), w, h)
    canvas.toBlob(blob => {
      if (!blob) {
        setSnapshotError(text.snapshotError)
        return
      }
      revokeSnapshotUrl()
      const url = URL.createObjectURL(blob)
      snapshotUrlRef.current = url
      setSnapshot({
        url,
        filename,
        resolution: formatResolution(w, h),
        mirrored,
      })
    }, 'image/png')
  }, [mirrored, revokeSnapshotUrl, text.snapshotError])

  const handleDownloadSnapshot = useCallback(() => {
    if (!snapshot) return
    const link = document.createElement('a')
    link.href = snapshot.url
    link.download = snapshot.filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [snapshot])

  const handleClearSnapshot = useCallback(() => {
    revokeSnapshotUrl()
    setSnapshot(null)
  }, [revokeSnapshotUrl])

  useEffect(() => {
    return () => {
      releaseMediaResources()
      revokeSnapshotUrl()
    }
  }, [releaseMediaResources, revokeSnapshotUrl])

  const brightnessBadgeClass =
    brightness.grade === 'unknown'
      ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'
      : brightness.grade === 'balanced'
        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
        : brightness.grade === 'very-dark' || brightness.grade === 'overexposed'
          ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800'
          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'

  const brightnessBarClass =
    brightness.grade === 'balanced'
      ? 'bg-emerald-500'
      : brightness.grade === 'very-dark' || brightness.grade === 'overexposed'
        ? 'bg-red-500'
        : 'bg-amber-500'

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy Guarantee */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <p className="leading-relaxed">{text.privacyNote}</p>
        </div>

        {/* Error Alert */}
        {errorCode && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <div>
                <p className="font-semibold">{text.errors[errorCode].title}</p>
                <p className="mt-0.5 text-red-700 dark:text-red-300 leading-relaxed">
                  {text.errors[errorCode].desc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorCode(null)}
              className="text-xs font-medium underline underline-offset-2 flex-shrink-0 hover:opacity-80"
            >
              {text.dismissError}
            </button>
          </div>
        )}

        {/* Controls Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {!isTesting ? (
              <button
                type="button"
                disabled={isRequesting}
                onClick={() => void startTest()}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white transition-colors"
              >
                <Video className="w-4 h-4" />
                <span>{isRequesting ? text.starting : text.startTest}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopTest}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-semibold text-white transition-colors"
              >
                <Square className="w-4 h-4" />
                <span>{text.stopTest}</span>
              </button>
            )}

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                isTesting
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isTesting ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
                }`}
              />
              {isTesting ? text.statusTesting : text.statusIdle}
            </span>

            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <button
                type="button"
                onClick={() => setMirrored(prev => !prev)}
                aria-pressed={mirrored}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  mirrored
                    ? 'border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750'
                }`}
              >
                <FlipHorizontal2 className="w-4 h-4" />
                <span>{mirrored ? text.mirrorOn : text.mirrorOff}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGrid(prev => !prev)}
                aria-pressed={showGrid}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  showGrid
                    ? 'border-brand-300 dark:border-brand-700 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750'
                }`}
              >
                <Grid3x3 className="w-4 h-4" />
                <span>{showGrid ? text.gridOn : text.gridOff}</span>
              </button>

              <button
                type="button"
                disabled={!isTesting}
                onClick={handleCaptureSnapshot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 px-3 py-1.5 text-sm font-medium text-gray-800 dark:text-gray-200 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>{text.captureSnapshot}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-gray-100 dark:border-gray-800">
            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
              <span>{text.deviceLabel}</span>
              <select
                value={selectedDeviceId}
                onChange={e => handleDeviceChange(e.target.value)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">{text.defaultDevice}</option>
                {devices.map(device => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.maskedLabel}
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                {text.maskedNote}
              </span>
            </label>

            <div className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
              <span>{text.resolutionPresetLabel}</span>
              <div className="flex flex-wrap gap-1.5">
                {RESOLUTION_PRESETS.map(preset => {
                  const active = preset.id === presetId
                  const label = preset.id === 'auto' ? text.presetAuto : preset.shortLabel
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetChange(preset.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {snapshotError && (
            <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
              {snapshotError}
            </p>
          )}
        </div>

        {/* Main Grid: Preview + Metrics */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Video Preview Card */}
          <div className="xl:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-3">
            <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-gray-950 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-contain transition-opacity duration-150 ${
                  isTesting ? 'opacity-100' : 'opacity-0'
                } ${mirrored ? '-scale-x-100' : ''}`}
              />

              {/* Rule of Thirds Grid Overlay */}
              {isTesting && showGrid && (
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div key={idx} className="border border-white/30" />
                  ))}
                </div>
              )}

              {/* Live HUD Badges */}
              {isTesting && (
                <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-black/65 backdrop-blur px-2 py-1 text-xs font-mono font-semibold text-white">
                    {actualResolution.label}
                  </span>
                  <span className="rounded-md bg-black/65 backdrop-blur px-2 py-1 text-xs font-mono font-semibold text-emerald-300">
                    {fpsStats.fps !== null ? `${fpsStats.fps.toFixed(1)} FPS` : '— FPS'}
                  </span>
                  {mirrored && (
                    <span className="rounded-md bg-black/65 backdrop-blur px-2 py-1 text-[11px] font-medium text-white/90">
                      {text.mirroredBadge}
                    </span>
                  )}
                </div>
              )}

              {/* Idle Placeholder */}
              {!isTesting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-gray-300">
                  <div className="w-14 h-14 rounded-2xl bg-gray-800/90 border border-gray-700 flex items-center justify-center">
                    {errorCode ? (
                      <VideoOff className="w-7 h-7 text-red-400" />
                    ) : (
                      <CameraOff className="w-7 h-7 text-gray-400" />
                    )}
                  </div>
                  <p className="text-sm font-medium text-white mt-1">{text.previewIdleTitle}</p>
                  <p className="text-xs text-gray-400 max-w-md">{text.previewIdleDesc}</p>
                </div>
              )}
            </div>

            {/* Snapshot Preview Strip */}
            <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/50 p-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {text.snapshotTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{text.snapshotHint}</p>
                </div>
                {snapshot && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadSnapshot}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{text.downloadSnapshot}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSnapshot}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{text.clearSnapshot}</span>
                    </button>
                  </div>
                )}
              </div>

              {snapshot ? (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <img
                    src={snapshot.url}
                    alt={snapshot.filename}
                    className="w-40 aspect-video rounded-md object-cover border border-gray-200 dark:border-gray-700 bg-black flex-shrink-0"
                  />
                  <div className="text-xs text-gray-600 dark:text-gray-300 flex flex-col gap-1 min-w-0">
                    <p className="font-mono text-gray-900 dark:text-gray-100 truncate">
                      {snapshot.filename}
                    </p>
                    <p>
                      {snapshot.resolution.label} ({snapshot.resolution.aspectRatio},{' '}
                      {snapshot.resolution.megapixelsLabel})
                    </p>
                    {snapshot.mirrored && (
                      <span className="inline-flex w-fit rounded border border-gray-200 dark:border-gray-700 px-1.5 py-0.5 text-[11px] bg-white dark:bg-gray-800">
                        {text.mirroredBadge}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-500 dark:text-gray-400">{text.snapshotEmpty}</p>
              )}
            </div>
          </div>

          {/* Metrics & Diagnostics Column */}
          <div className="flex flex-col gap-5">
            {/* Live Metrics Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {text.metricsTitle}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {text.actualResolution}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-gray-900 dark:text-gray-100">
                    {actualResolution.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-brand-600 dark:text-brand-400 font-medium">
                    {text.tierLabels[actualResolution.tier]}
                  </p>
                </div>

                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {text.aspectRatio}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-gray-900 dark:text-gray-100">
                    {actualResolution.aspectRatio}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                    {actualResolution.megapixelsLabel}
                  </p>
                </div>

                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {text.measuredFps}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-gray-900 dark:text-gray-100">
                    {fpsStats.fps !== null ? `${fpsStats.fps.toFixed(1)}` : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                    {text.frameInterval}:{' '}
                    {fpsStats.avgDeltaMs !== null ? `${fpsStats.avgDeltaMs.toFixed(1)} ms` : '—'}
                  </p>
                </div>

                <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {text.frameJitter}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-gray-900 dark:text-gray-100">
                    {fpsStats.jitterMs !== null ? `${fpsStats.jitterMs.toFixed(1)} ms` : '—'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                    {fpsStats.minDeltaMs !== null && fpsStats.maxDeltaMs !== null
                      ? `${fpsStats.minDeltaMs.toFixed(0)}–${fpsStats.maxDeltaMs.toFixed(0)} ms`
                      : '—'}
                  </p>
                </div>
              </div>

              {/* Brightness Gauge */}
              <div className="rounded-lg bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    {text.brightnessLabel}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${brightnessBadgeClass}`}
                  >
                    {text.brightnessGrades[brightness.grade]}
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${brightnessBarClass}`}
                    style={{ width: `${Math.min(100, Math.max(0, brightness.percent))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  <span>{brightness.luma !== null ? `${brightness.luma.toFixed(1)} / 255` : '—'}</span>
                  <span>{brightness.luma !== null ? `${brightness.percent.toFixed(1)}%` : '—'}</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {text.brightnessHints[brightness.grade]}
                </p>
              </div>
            </div>

            {/* Diagnostics Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {text.diagnosticsTitle}
                </h2>
              </div>

              <dl className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-gray-500 dark:text-gray-400">{text.diagReportedFps}</dt>
                  <dd className="font-mono text-gray-900 dark:text-gray-100">
                    {trackInfo?.reportedFps !== null && trackInfo?.reportedFps !== undefined
                      ? `${trackInfo.reportedFps} FPS`
                      : '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-gray-500 dark:text-gray-400">{text.diagFacing}</dt>
                  <dd className="text-gray-900 dark:text-gray-100">
                    {trackInfo ? text.facingLabels[trackInfo.facingMode] : '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-gray-500 dark:text-gray-400">{text.diagResizeMode}</dt>
                  <dd className="font-mono text-gray-900 dark:text-gray-100">
                    {trackInfo?.resizeMode ?? '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-gray-500 dark:text-gray-400">{text.diagDeviceName}</dt>
                  <dd className="text-gray-900 dark:text-gray-100 text-right max-w-[190px] truncate">
                    {trackInfo?.deviceLabel ?? '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-gray-500 dark:text-gray-400">{text.diagDeviceId}</dt>
                  <dd className="font-mono text-gray-900 dark:text-gray-100">
                    {trackInfo?.deviceIdMasked ?? '—'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <dt className="text-gray-500 dark:text-gray-400">{text.diagTrackState}</dt>
                  <dd className="text-gray-900 dark:text-gray-100">
                    {trackInfo
                      ? trackInfo.isLive
                        ? text.trackLive
                        : text.trackInactive
                      : '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Troubleshooting Tips */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2.5">
            <HelpCircle className="w-4 h-4 text-gray-500 dark:text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {text.tipsTitle}
            </h2>
          </div>
          <ul className="list-disc list-inside space-y-1.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            {text.tips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
