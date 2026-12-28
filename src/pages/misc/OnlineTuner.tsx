import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_A4_HZ,
  DEFAULT_MIN_RMS,
  DEFAULT_TOLERANCE_CENTS,
  MAX_A4_HZ,
  MAX_GAUGE_CENTS,
  MIN_A4_HZ,
  TUNING_PRESETS,
  type AccidentalStyle,
  type InstrumentGroup,
  type TuningEvaluation,
  type TuningPresetId,
  type TuningStatus,
  centsToGaugeAngle,
  clampA4Hz,
  evaluateTuning,
  formatCents,
  formatFrequency,
  formatPresetStringNote,
  getTuningPreset,
  midiToFrequency,
  midiToNoteInfo,
  rmsToDb,
  detectPitchAutocorrelation,
  updatePitchHistory,
} from '../../lib/onlineTuner'
import {
  AlertTriangle,
  Info,
  Lock,
  Mic,
  MicOff,
  Minus,
  Music,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Square,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react'

type TunerMode = 'mic' | 'reference'
type ToneWave = 'warm' | 'sine' | 'triangle'
type MicErrorKind = 'unsupported' | 'denied' | 'not_found' | 'generic'

interface LocaleText {
  privacyBadge: string
  privacyDetail: string
  modeMic: string
  modeReference: string
  startMic: string
  stopMic: string
  micActive: string
  micStandby: string
  statusIdle: string
  statusListening: string
  statusInTune: string
  statusFlat: string
  statusSharp: string
  flatHint: string
  sharpHint: string
  inTuneHint: string
  targetLabel: string
  detectedFreqLabel: string
  targetFreqLabel: string
  deviationLabel: string
  clarityLabel: string
  signalLabel: string
  centsUnit: string
  hzUnit: string
  presetLabel: string
  presetGroups: Record<InstrumentGroup, string>
  presets: Record<TuningPresetId, string>
  calibrationLabel: string
  toleranceLabel: string
  toleranceStrict: string
  toleranceStandard: string
  toleranceRelaxed: string
  notationLabel: string
  sharpLabel: string
  flatLabel: string
  showSolfege: string
  noiseGateLabel: string
  resetBtn: string
  autoString: string
  lockedBadge: string
  lockHint: string
  stringUnit: (n: number) => string
  playRef: string
  stopRef: string
  droneToggle: string
  waveLabel: string
  waves: Record<ToneWave, string>
  volumeLabel: string
  mute: string
  unmute: string
  octaveLabel: string
  referenceTitle: string
  referenceSubtitle: string
  micErrorTitle: Record<MicErrorKind, string>
  micErrorBody: Record<MicErrorKind, string>
  switchToRefBtn: string
  historyTitle: string
  historyEmpty: string
  clearHistory: string
  guideTitle: string
  guideItems: readonly { title: string; body: string }[]
  noPersistNote: string
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyBadge: '仅本地分析 · 零上传零保存',
    privacyDetail:
      '麦克风音频仅在你的浏览器内存中通过自相关算法实时分析音高，绝不上传、不录音、不保存，也不会写入 localStorage。',
    modeMic: '麦克风调音',
    modeReference: '参考音播放',
    startMic: '开启麦克风调音',
    stopMic: '停止麦克风',
    micActive: '正在监听',
    micStandby: '未开启',
    statusIdle: '点击开启麦克风开始调音',
    statusListening: '等待稳定发声…',
    statusInTune: '音准已到位',
    statusFlat: '音偏低',
    statusSharp: '音偏高',
    flatHint: '请适当拧紧琴弦（提高音高）',
    sharpHint: '请适当放松琴弦（降低音高）',
    inTuneHint: '当前音高处于目标容差范围内',
    targetLabel: '目标音',
    detectedFreqLabel: '实测频率',
    targetFreqLabel: '目标频率',
    deviationLabel: '音分偏差',
    clarityLabel: '清晰度',
    signalLabel: '输入电平',
    centsUnit: '¢',
    hzUnit: 'Hz',
    presetLabel: '乐器与调弦预设',
    presetGroups: {
      chromatic: '通用',
      guitar: '吉他',
      ukulele: '尤克里里',
      violin: '小提琴',
      bass: '贝斯',
      cello: '大提琴',
    },
    presets: {
      chromatic: '十二平均律（自动识别）',
      'guitar-standard': '吉他标准调弦（E-A-D-G-B-E）',
      'guitar-drop-d': '吉他 Drop D（D-A-D-G-B-E）',
      'guitar-eb-standard': '吉他降半音（Eb-Ab-Db-Gb-Bb-Eb）',
      'ukulele-standard': '尤克里里标准（G-C-E-A）',
      'violin-standard': '小提琴标准（G-D-A-E）',
      'bass-4-standard': '四弦贝斯标准（E-A-D-G）',
      'cello-standard': '大提琴标准（C-G-D-A）',
    },
    calibrationLabel: 'A4 基准音高',
    toleranceLabel: '判定容差',
    toleranceStrict: '严格 ±2¢',
    toleranceStandard: '标准 ±5¢',
    toleranceRelaxed: '宽松 ±10¢',
    notationLabel: '变音记号',
    sharpLabel: '升号 ♯',
    flatLabel: '降号 ♭',
    showSolfege: '显示唱名',
    noiseGateLabel: '底噪门限',
    resetBtn: '重置设置',
    autoString: '自动选弦',
    lockedBadge: '已锁定',
    lockHint: '点击弦钮可锁定单弦目标；点击小喇叭播放该弦参考音。',
    stringUnit: n => `${n} 弦`,
    playRef: '播放参考音',
    stopRef: '停止',
    droneToggle: '持续发声（长音）',
    waveLabel: '参考音色',
    waves: {
      warm: '温暖拨弦',
      sine: '纯净正弦',
      triangle: '柔和三角',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    octaveLabel: '八度',
    referenceTitle: '参考音播放 / 听音调弦',
    referenceSubtitle: '无需麦克风权限：点击下方弦钮或音名即可合成标准参考音，可开启持续长音边听边调。',
    micErrorTitle: {
      unsupported: '当前环境不支持麦克风捕获',
      denied: '麦克风权限被拒绝',
      not_found: '未检测到可用麦克风设备',
      generic: '无法启动麦克风',
    },
    micErrorBody: {
      unsupported:
        '请使用现代浏览器并通过 HTTPS 或 localhost 访问。你仍可切换至「参考音播放」模式，用耳朵对照标准音高调弦。',
      denied:
        '浏览器已阻止访问麦克风。请在地址栏左侧的站点权限中允许麦克风后重试，或直接使用「参考音播放」模式听音调弦。',
      not_found:
        '系统未发现可用的音频输入设备。请检查麦克风连接，或改用「参考音播放」模式听音调弦。',
      generic:
        '启动音频输入时发生错误，可能被其他应用占用。请关闭占用程序后重试，或改用「参考音播放」模式。',
    },
    switchToRefBtn: '改用参考音播放模式',
    historyTitle: '近期偏差轨迹（仅本页内存）',
    historyEmpty: '开启麦克风并拨弦后，此处将显示最近 24 次有效音分偏差。',
    clearHistory: '清空',
    guideTitle: '调音小贴士',
    guideItems: [
      {
        title: '什么是音分（cent）？',
        body: '一个半音等于 100 音分。通常偏差落在 ±5¢ 以内即可视为基本调准；演出或录音可选 ±2¢ 严格模式。',
      },
      {
        title: '自下而上微调更稳',
        body: '当音偏高时，可先将琴弦略微放松至目标音以下，再慢慢拧紧到准确位置，这样琴弦张力更稳定、不易跑音。',
      },
      {
        title: '为什么选 A4 = 440 Hz？',
        body: '国际标准音乐会音高为 A4 = 440 Hz。部分乐团或古典合奏使用 442 Hz / 444 Hz，可在上方基准音高处随时微调。',
      },
    ],
    noPersistNote: '本页面所有状态均仅保存在当前内存，刷新后恢复默认，不写入 localStorage 或 Cookie。',
  },
  'en-US': {
    privacyBadge: 'Local-Only Analysis · Zero Uploads',
    privacyDetail:
      'Microphone audio is analyzed strictly in your browser memory via autocorrelation. Nothing is uploaded, recorded, saved, or written to localStorage.',
    modeMic: 'Mic Tuner',
    modeReference: 'Reference Tone',
    startMic: 'Start Microphone Tuner',
    stopMic: 'Stop Microphone',
    micActive: 'Listening',
    micStandby: 'Standby',
    statusIdle: 'Click to enable microphone and start tuning',
    statusListening: 'Waiting for a steady note…',
    statusInTune: 'In Tune',
    statusFlat: 'Flat',
    statusSharp: 'Sharp',
    flatHint: 'Tighten the string slightly (raise pitch)',
    sharpHint: 'Loosen the string slightly (lower pitch)',
    inTuneHint: 'Pitch is within your target tolerance range',
    targetLabel: 'Target',
    detectedFreqLabel: 'Detected',
    targetFreqLabel: 'Target Freq',
    deviationLabel: 'Deviation',
    clarityLabel: 'Clarity',
    signalLabel: 'Input Level',
    centsUnit: '¢',
    hzUnit: 'Hz',
    presetLabel: 'Instrument & Tuning Preset',
    presetGroups: {
      chromatic: 'General',
      guitar: 'Guitar',
      ukulele: 'Ukulele',
      violin: 'Violin',
      bass: 'Bass',
      cello: 'Cello',
    },
    presets: {
      chromatic: 'Chromatic (Auto-detect)',
      'guitar-standard': 'Guitar Standard (E-A-D-G-B-E)',
      'guitar-drop-d': 'Guitar Drop D (D-A-D-G-B-E)',
      'guitar-eb-standard': 'Guitar Half-Step Down (Eb-Ab-Db-Gb-Bb-Eb)',
      'ukulele-standard': 'Ukulele Standard (G-C-E-A)',
      'violin-standard': 'Violin Standard (G-D-A-E)',
      'bass-4-standard': '4-String Bass Standard (E-A-D-G)',
      'cello-standard': 'Cello Standard (C-G-D-A)',
    },
    calibrationLabel: 'A4 Reference Pitch',
    toleranceLabel: 'Tolerance',
    toleranceStrict: 'Strict ±2¢',
    toleranceStandard: 'Standard ±5¢',
    toleranceRelaxed: 'Relaxed ±10¢',
    notationLabel: 'Accidentals',
    sharpLabel: 'Sharps ♯',
    flatLabel: 'Flats ♭',
    showSolfege: 'Show solfege',
    noiseGateLabel: 'Noise Gate',
    resetBtn: 'Reset',
    autoString: 'Auto string',
    lockedBadge: 'Locked',
    lockHint: 'Click a string peg to lock it as target; click the speaker button to hear its reference tone.',
    stringUnit: n => `String ${n}`,
    playRef: 'Play tone',
    stopRef: 'Stop',
    droneToggle: 'Continuous drone',
    waveLabel: 'Tone timbre',
    waves: {
      warm: 'Warm Pluck',
      sine: 'Pure Sine',
      triangle: 'Soft Triangle',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    octaveLabel: 'Octave',
    referenceTitle: 'Reference Tone Playback / Tune by Ear',
    referenceSubtitle: 'No microphone required: click any string or note below to hear a synthesized pitch, with optional continuous drone.',
    micErrorTitle: {
      unsupported: 'Microphone API not available',
      denied: 'Microphone permission denied',
      not_found: 'No microphone detected',
      generic: 'Could not start microphone',
    },
    micErrorBody: {
      unsupported:
        'Please use a modern browser over HTTPS or localhost. You can still use Reference Tone mode below to tune by ear.',
      denied:
        'Microphone access was blocked. Allow microphone permission in your browser site settings and retry, or switch to Reference Tone mode.',
      not_found:
        'No audio input device was found. Check your microphone connection or switch to Reference Tone mode.',
      generic:
        'An error occurred while opening the microphone (it may be in use by another app). Retry or switch to Reference Tone mode.',
    },
    switchToRefBtn: 'Switch to Reference Tone Mode',
    historyTitle: 'Recent Deviation Trail (in-memory only)',
    historyEmpty: 'Enable the microphone and play a note to see the last 24 valid cents readings.',
    clearHistory: 'Clear',
    guideTitle: 'Tuning Tips',
    guideItems: [
      {
        title: 'What are cents?',
        body: 'One semitone equals 100 cents. Within ±5¢ sounds well in tune for everyday playing; use ±2¢ for studio precision.',
      },
      {
        title: 'Tune up to pitch',
        body: 'If a string is sharp, detune slightly below the target and tighten up into pitch so tension stays stable.',
      },
      {
        title: 'A4 calibration',
        body: 'Modern concert pitch is A4 = 440 Hz. Adjust smoothly between 415–466 Hz for orchestras or alternative standards.',
      },
    ],
    noPersistNote: 'All state lives only in memory for this page session — refreshing resets defaults with zero localStorage or cookies.',
  },
  'ja-JP': {
    privacyBadge: 'ローカル解析のみ・送信/保存なし',
    privacyDetail:
      'マイク音声はブラウザ内のメモリ上で自己相関法によりリアルタイム解析されます。外部への送信・録音・保存、および localStorage 書き込みは一切行いません。',
    modeMic: 'マイクチューナー',
    modeReference: '基準音再生',
    startMic: 'マイクチューナーを開始',
    stopMic: 'マイクを停止',
    micActive: '計測中',
    micStandby: '待機中',
    statusIdle: 'マイクを開始してチューニングしましょう',
    statusListening: '安定した音を待っています…',
    statusInTune: 'チューニング合致',
    statusFlat: '低い（フラット）',
    statusSharp: '高い（シャープ）',
    flatHint: 'ペグを少し巻いて音を高くしてください',
    sharpHint: 'ペグを少し緩めて音を低くしてください',
    inTuneHint: '目標の許容範囲内に収まっています',
    targetLabel: '目標音',
    detectedFreqLabel: '検出周波数',
    targetFreqLabel: '目標周波数',
    deviationLabel: 'セント誤差',
    clarityLabel: '明瞭度',
    signalLabel: '入力レベル',
    centsUnit: '¢',
    hzUnit: 'Hz',
    presetLabel: '楽器・チューニングプリセット',
    presetGroups: {
      chromatic: '汎用',
      guitar: 'ギター',
      ukulele: 'ウクレレ',
      violin: 'バイオリン',
      bass: 'ベース',
      cello: 'チェロ',
    },
    presets: {
      chromatic: 'クロマチック（自動検出）',
      'guitar-standard': 'ギター標準（E-A-D-G-B-E）',
      'guitar-drop-d': 'ギター Drop D（D-A-D-G-B-E）',
      'guitar-eb-standard': 'ギター半音下げ（Eb-Ab-Db-Gb-Bb-Eb）',
      'ukulele-standard': 'ウクレレ標準（G-C-E-A）',
      'violin-standard': 'バイオリン標準（G-D-A-E）',
      'bass-4-standard': '4弦ベース標準（E-A-D-G）',
      'cello-standard': 'チェロ標準（C-G-D-A）',
    },
    calibrationLabel: 'A4 基準ピッチ',
    toleranceLabel: '許容誤差',
    toleranceStrict: '厳密 ±2¢',
    toleranceStandard: '標準 ±5¢',
    toleranceRelaxed: '緩め ±10¢',
    notationLabel: '臨時記号',
    sharpLabel: 'シャープ ♯',
    flatLabel: 'フラット ♭',
    showSolfege: '階名を表示',
    noiseGateLabel: 'ノイズゲート',
    resetBtn: 'リセット',
    autoString: '自動弦選択',
    lockedBadge: '固定中',
    lockHint: '弦ボタンで目標弦を固定できます。スピーカーアイコンで基準音を再生します。',
    stringUnit: n => `${n} 弦`,
    playRef: '基準音を再生',
    stopRef: '停止',
    droneToggle: '持続音（ドローン）',
    waveLabel: '音色',
    waves: {
      warm: 'ウォーム',
      sine: 'サイン波',
      triangle: '三角波',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    octaveLabel: 'オクターブ',
    referenceTitle: '基準音再生 / 耳でチューニング',
    referenceSubtitle: 'マイク権限は不要です。下の弦や音名をクリックすると合成基準音が鳴ります（持続音モード対応）。',
    micErrorTitle: {
      unsupported: 'マイク API が利用できません',
      denied: 'マイク権限が拒否されました',
      not_found: 'マイクデバイスが見つかりません',
      generic: 'マイクを開始できませんでした',
    },
    micErrorBody: {
      unsupported:
        'HTTPS または localhost 上のモダンブラウザでご利用ください。下の「基準音再生」モードならマイクなしで合わせられます。',
      denied:
        'ブラウザでマイクへのアクセスがブロックされています。サイト設定から許可して再試行するか、「基準音再生」モードをご利用ください。',
      not_found:
        '音声入力デバイスが見つかりませんでした。接続をご確認のうえ、「基準音再生」モードをご利用ください。',
      generic:
        'マイク起動中にエラーが発生しました（他アプリが使用中の可能性があります）。再試行するか「基準音再生」モードをご利用ください。',
    },
    switchToRefBtn: '基準音再生モードへ切替',
    historyTitle: '直近の偏差グラフ（メモリ内のみ）',
    historyEmpty: 'マイクを開始して音を鳴らすと、直近 24 件のセント偏差が表示されます。',
    clearHistory: 'クリア',
    guideTitle: 'チューニングのヒント',
    guideItems: [
      {
        title: 'セント（cent）とは？',
        body: '半音 1 つが 100 セントです。通常は ±5¢ 以内なら十分に調和し、録音時などは ±2¢ がおすすめです。',
      },
      {
        title: '低い音から上げながら合わせる',
        body: '高すぎる場合は一度少し下げてから巻き上げると、弦の張力が安定して狂いにくくなります。',
      },
      {
        title: 'A4 キャリブレーション',
        body: '標準ピッチは A4 = 440 Hz です。合奏に合わせて 415〜466 Hz の範囲で柔軟に調整できます。',
      },
    ],
    noPersistNote: 'すべての状態はこのページのメモリ上のみに保持され、リロードで初期化されます（localStorage・Cookie 不使用）。',
  },
}

const A4_QUICK_PRESETS = [432, 440, 442, 444] as const
const TOLERANCE_OPTIONS = [2, 5, 10] as const
const CHROMATIC_OCTAVES = [2, 3, 4, 5, 6] as const
const MAX_TRAIL_LENGTH = 24
const DETECT_INTERVAL_MS = 55

function classifyMicError(err: unknown): MicErrorKind {
  if (!err || typeof err !== 'object') return 'generic'
  const name = 'name' in err ? String((err as { name?: unknown }).name) : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'denied'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
    return 'not_found'
  }
  return 'generic'
}

function PitchGauge({
  cents,
  status,
  toleranceCents,
  active,
  labels,
}: {
  cents: number | null
  status: TuningStatus
  toleranceCents: number
  active: boolean
  labels: LocaleText
}) {
  const angle = active && cents !== null ? centsToGaugeAngle(cents, MAX_GAUGE_CENTS, 58) : 0
  const ticks = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50]
  const cx = 160
  const cy = 152
  const r = 114

  const polar = (degFromTop: number, radius: number) => {
    const rad = ((degFromTop - 90) * Math.PI) / 180
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    }
  }

  const arcPath = (startDeg: number, endDeg: number, radius: number) => {
    const s = polar(startDeg, radius)
    const e = polar(endDeg, radius)
    const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`
  }

  const tolAngle = Math.max(2, (toleranceCents / MAX_GAUGE_CENTS) * 58)

  const needleColor =
    status === 'in_tune'
      ? '#10b981'
      : status === 'flat'
        ? '#f59e0b'
        : status === 'sharp'
          ? '#ef4444'
          : '#64748b'

  const statusText = !active
    ? labels.statusIdle
    : status === 'in_tune'
      ? labels.statusInTune
      : status === 'flat'
        ? labels.statusFlat
        : status === 'sharp'
          ? labels.statusSharp
          : labels.statusListening

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 320 182"
        className="w-full max-w-[380px] select-none overflow-visible"
        role="img"
        aria-label={`${statusText} ${cents !== null ? `${formatCents(cents)} cents` : ''}`}
      >
        {/* Background track */}
        <path
          d={arcPath(-58, 58, r)}
          fill="none"
          stroke="currentColor"
          strokeWidth="14"
          strokeLinecap="round"
          className="text-gray-200 dark:text-gray-800"
        />
        {/* Flat band */}
        <path
          d={arcPath(-58, -tolAngle, r)}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="10"
          strokeOpacity="0.28"
          strokeLinecap="round"
        />
        {/* Sharp band */}
        <path
          d={arcPath(tolAngle, 58, r)}
          fill="none"
          stroke="#ef4444"
          strokeWidth="10"
          strokeOpacity="0.28"
          strokeLinecap="round"
        />
        {/* In-tune green zone */}
        <path
          d={arcPath(-tolAngle, tolAngle, r)}
          fill="none"
          stroke="#10b981"
          strokeWidth="14"
          strokeOpacity={status === 'in_tune' ? 0.95 : 0.65}
          strokeLinecap="round"
        />

        {/* Tick marks */}
        {ticks.map(t => {
          const deg = (t / MAX_GAUGE_CENTS) * 58
          const isMajor = t === 0 || Math.abs(t) === 25 || Math.abs(t) === 50 || Math.abs(t) === 10 || Math.abs(t) === 20
          const outer = polar(deg, t === 0 ? r + 15 : r + 10)
          const inner = polar(deg, isMajor ? r - 12 : r - 7)
          const textPos = polar(deg, r + 26)
          const showLabel = t === -50 || t === -20 || t === 0 || t === 20 || t === 50
          return (
            <g key={t}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="currentColor"
                strokeWidth={t === 0 ? 3 : isMajor ? 2 : 1.2}
                strokeLinecap="round"
                className={
                  t === 0
                    ? 'text-emerald-500'
                    : 'text-gray-400 dark:text-gray-500'
                }
              />
              {showLabel && (
                <text
                  x={textPos.x}
                  y={textPos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`text-[10px] font-mono fill-current ${
                    t === 0
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {t > 0 ? `+${t}` : t}
                </text>
              )}
            </g>
          )
        })}

        {/* Flat / Sharp corner signs */}
        <text
          x="36"
          y="150"
          textAnchor="middle"
          className="text-lg font-serif font-bold fill-amber-500"
        >
          ♭
        </text>
        <text
          x="284"
          y="150"
          textAnchor="middle"
          className="text-lg font-serif font-bold fill-rose-500"
        >
          ♯
        </text>

        {/* Needle */}
        <g
          style={{
            transform: `rotate(${angle}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: active && cents !== null ? 'transform 90ms ease-out' : 'transform 280ms ease-out',
          }}
        >
          <polygon
            points={`${cx - 3.5},${cy} ${cx + 3.5},${cy} ${cx},${cy - r + 4}`}
            fill={needleColor}
            opacity={active && cents !== null ? 1 : 0.4}
          />
        </g>

        {/* Center pivot */}
        <circle
          cx={cx}
          cy={cy}
          r="9"
          fill={needleColor}
          className="transition-colors duration-150"
        />
        <circle cx={cx} cy={cy} r="3.5" fill="#ffffff" />
      </svg>
    </div>
  )
}

export default function OnlineTuner() {
  const { language } = useI18n()
  const t = TEXT[language] ?? TEXT['en-US']

  // UI & tuning configuration (pure in-memory state, zero localStorage)
  const [mode, setMode] = useState<TunerMode>('mic')
  const [presetId, setPresetId] = useState<TuningPresetId>('guitar-standard')
  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [toleranceCents, setToleranceCents] = useState<number>(DEFAULT_TOLERANCE_CENTS)
  const [accidental, setAccidental] = useState<AccidentalStyle>('sharp')
  const [showSolfege, setShowSolfege] = useState<boolean>(true)
  const [noiseGate, setNoiseGate] = useState<number>(DEFAULT_MIN_RMS)
  const [lockedStringNumber, setLockedStringNumber] = useState<number | null>(null)

  // Microphone live state
  const [micActive, setMicActive] = useState<boolean>(false)
  const [micError, setMicError] = useState<MicErrorKind | null>(null)
  const [evaluation, setEvaluation] = useState<TuningEvaluation | null>(null)
  const [clarity, setClarity] = useState<number>(0)
  const [rmsLevel, setRmsLevel] = useState<number>(0)
  const [trail, setTrail] = useState<number[]>([])

  // Reference tone playback state
  const [wave, setWave] = useState<ToneWave>('warm')
  const [droneMode, setDroneMode] = useState<boolean>(false)
  const [volume, setVolume] = useState<number>(0.45)
  const [muted, setMuted] = useState<boolean>(false)
  const [activeRefMidi, setActiveRefMidi] = useState<number | null>(null)
  const [chromaticOctave, setChromaticOctave] = useState<number>(4)

  // Refs for Web Audio lifecycle
  const micCtxRef = useRef<AudioContext | null>(null)
  const micStreamRef = useRef<MediaStream | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const micBufRef = useRef<Float32Array<ArrayBuffer> | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastDetectRef = useRef<number>(0)
  const historyRef = useRef<number[]>([])
  const silentFramesRef = useRef<number>(0)

  const refCtxRef = useRef<AudioContext | null>(null)
  const refNodesRef = useRef<{
    master: GainNode
    oscs: OscillatorNode[]
    stopTimer: number | null
  } | null>(null)

  // Latest settings ref for the animation loop without re-subscribing mic stream
  const settingsRef = useRef({
    presetId,
    a4Hz,
    toleranceCents,
    accidental,
    noiseGate,
    lockedStringNumber,
  })
  settingsRef.current = {
    presetId,
    a4Hz,
    toleranceCents,
    accidental,
    noiseGate,
    lockedStringNumber,
  }

  const preset = useMemo(() => getTuningPreset(presetId), [presetId])

  const stopReferenceTone = useCallback(() => {
    const active = refNodesRef.current
    if (!active) return
    if (active.stopTimer !== null) {
      window.clearTimeout(active.stopTimer)
    }
    const ctx = refCtxRef.current
    if (ctx) {
      try {
        const now = ctx.currentTime
        active.master.gain.cancelScheduledValues(now)
        active.master.gain.setValueAtTime(Math.max(active.master.gain.value, 0.0001), now)
        active.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)
        const oscs = active.oscs
        window.setTimeout(() => {
          for (const o of oscs) {
            try {
              o.stop()
              o.disconnect()
            } catch {
              // ignore already stopped nodes
            }
          }
          try {
            active.master.disconnect()
          } catch {
            // ignore
          }
        }, 120)
      } catch {
        // ignore audio errors during teardown
      }
    }
    refNodesRef.current = null
    setActiveRefMidi(null)
  }, [])

  const playReferenceMidi = useCallback(
    (midi: number) => {
      const freq = midiToFrequency(midi, a4Hz)
      if (freq === null) return

      // If clicking the currently playing drone note, toggle it off.
      if (droneMode && activeRefMidi === midi) {
        stopReferenceTone()
        return
      }

      stopReferenceTone()

      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        if (!AudioCtx) return
        if (!refCtxRef.current || refCtxRef.current.state === 'closed') {
          refCtxRef.current = new AudioCtx()
        }
        const ctx = refCtxRef.current
        if (ctx.state === 'suspended') {
          void ctx.resume()
        }

        const now = ctx.currentTime
        const gainLevel = muted ? 0 : Math.max(0, Math.min(1, volume)) * 0.35
        const master = ctx.createGain()
        master.gain.setValueAtTime(0.0001, now)
        master.gain.linearRampToValueAtTime(Math.max(0.0001, gainLevel), now + 0.025)

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(4800, freq * 6), now)
        filter.Q.value = 0.7
        filter.connect(master)
        master.connect(ctx.destination)

        const oscs: OscillatorNode[] = []
        if (wave === 'warm') {
          const partials: Array<{ mult: number; type: OscillatorType; amp: number }> = [
            { mult: 1, type: 'triangle', amp: 0.7 },
            { mult: 2, type: 'sine', amp: 0.22 },
            { mult: 3, type: 'sine', amp: 0.08 },
          ]
          for (const p of partials) {
            const osc = ctx.createOscillator()
            const g = ctx.createGain()
            osc.type = p.type
            osc.frequency.setValueAtTime(freq * p.mult, now)
            g.gain.setValueAtTime(p.amp, now)
            osc.connect(g)
            g.connect(filter)
            osc.start(now)
            oscs.push(osc)
          }
        } else {
          const osc = ctx.createOscillator()
          osc.type = wave
          osc.frequency.setValueAtTime(freq, now)
          osc.connect(filter)
          osc.start(now)
          oscs.push(osc)
        }

        let stopTimer: number | null = null
        if (!droneMode) {
          const duration = 2.4
          master.gain.exponentialRampToValueAtTime(0.0001, now + duration)
          stopTimer = window.setTimeout(() => {
            for (const o of oscs) {
              try {
                o.stop()
                o.disconnect()
              } catch {
                // ignore
              }
            }
            try {
              master.disconnect()
            } catch {
              // ignore
            }
            if (refNodesRef.current?.stopTimer === stopTimer) {
              refNodesRef.current = null
              setActiveRefMidi(null)
            }
          }, duration * 1000 + 80)
        }

        refNodesRef.current = { master, oscs, stopTimer }
        setActiveRefMidi(midi)
      } catch {
        setActiveRefMidi(null)
      }
    },
    [a4Hz, activeRefMidi, droneMode, muted, stopReferenceTone, volume, wave],
  )

  // Live volume update if drone is playing
  useEffect(() => {
    const active = refNodesRef.current
    const ctx = refCtxRef.current
    if (active && ctx && droneMode) {
      const targetGain = muted ? 0.0001 : Math.max(0.0001, Math.min(1, volume) * 0.35)
      try {
        active.master.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.03)
      } catch {
        // ignore
      }
    }
  }, [volume, muted, droneMode])

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop()
      }
      micStreamRef.current = null
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect()
      } catch {
        // ignore
      }
      analyserRef.current = null
    }
    if (micCtxRef.current) {
      const ctx = micCtxRef.current
      micCtxRef.current = null
      void ctx.close().catch(() => undefined)
    }
    micBufRef.current = null
    historyRef.current = []
    silentFramesRef.current = 0
    setMicActive(false)
    setEvaluation(null)
    setClarity(0)
    setRmsLevel(0)
  }, [])

  const startMic = useCallback(async () => {
    setMicError(null)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('unsupported')
      return
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setMicError('unsupported')
      return
    }

    stopMic()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      const ctx = new AudioCtx()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 4096
      analyser.smoothingTimeConstant = 0
      source.connect(analyser)

      micStreamRef.current = stream
      micCtxRef.current = ctx
      analyserRef.current = analyser
      micBufRef.current = new Float32Array(analyser.fftSize)
      historyRef.current = []
      silentFramesRef.current = 0
      lastDetectRef.current = 0
      setMicActive(true)

      const loop = (now: number) => {
        const an = analyserRef.current
        const buf = micBufRef.current
        const audioCtx = micCtxRef.current
        if (!an || !buf || !audioCtx) return

        if (now - lastDetectRef.current >= DETECT_INTERVAL_MS) {
          lastDetectRef.current = now
          an.getFloatTimeDomainData(buf)
          const cfg = settingsRef.current
          const activePreset = getTuningPreset(cfg.presetId)

          // Narrow frequency bounds for preset instruments to reduce false triggers & CPU load.
          let minFreq = 27.5
          let maxFreq = 2093
          if (activePreset.strings.length > 0) {
            const minMidi = Math.min(...activePreset.strings.map(s => s.midi))
            const maxMidi = Math.max(...activePreset.strings.map(s => s.midi))
            const lowF = midiToFrequency(Math.max(12, minMidi - 7), cfg.a4Hz)
            const highF = midiToFrequency(Math.min(115, maxMidi + 7), cfg.a4Hz)
            if (lowF !== null) minFreq = lowF
            if (highF !== null) maxFreq = highF
          }

          const result = detectPitchAutocorrelation(buf, audioCtx.sampleRate, {
            minFreq,
            maxFreq,
            minRms: cfg.noiseGate,
            minClarity: 0.72,
          })

          setRmsLevel(result.rms)
          setClarity(result.clarity)

          if (result.frequency !== null) {
            silentFramesRef.current = 0
            const next = updatePitchHistory(historyRef.current, result.frequency, 5)
            historyRef.current = next.history
            if (next.smoothedFrequency !== null) {
              const ev = evaluateTuning(next.smoothedFrequency, activePreset, {
                a4Hz: cfg.a4Hz,
                toleranceCents: cfg.toleranceCents,
                accidental: cfg.accidental,
                lockedStringNumber: cfg.lockedStringNumber,
              })
              if (ev) {
                setEvaluation(ev)
                setTrail(prev => [...prev.slice(-(MAX_TRAIL_LENGTH - 1)), ev.cents])
              }
            }
          } else {
            silentFramesRef.current += 1
            if (silentFramesRef.current > 10) {
              historyRef.current = []
              setEvaluation(null)
            }
          }
        }
        rafRef.current = window.requestAnimationFrame(loop)
      }

      rafRef.current = window.requestAnimationFrame(loop)
    } catch (err) {
      stopMic()
      setMicError(classifyMicError(err))
    }
  }, [stopMic])

  // Stop microphone & audio contexts on unmount
  useEffect(() => {
    return () => {
      stopMic()
      stopReferenceTone()
      if (refCtxRef.current) {
        void refCtxRef.current.close().catch(() => undefined)
        refCtxRef.current = null
      }
    }
  }, [stopMic, stopReferenceTone])

  // Re-evaluate locked string validity when changing preset
  const handlePresetChange = (nextId: TuningPresetId) => {
    setPresetId(nextId)
    setLockedStringNumber(null)
    stopReferenceTone()
  }

  const handleModeChange = (nextMode: TunerMode) => {
    setMode(nextMode)
    if (nextMode === 'reference' && micActive) {
      stopMic()
    }
  }

  const handleReset = () => {
    stopMic()
    stopReferenceTone()
    setPresetId('guitar-standard')
    setA4Hz(DEFAULT_A4_HZ)
    setToleranceCents(DEFAULT_TOLERANCE_CENTS)
    setAccidental('sharp')
    setShowSolfege(true)
    setNoiseGate(DEFAULT_MIN_RMS)
    setLockedStringNumber(null)
    setMicError(null)
    setTrail([])
    setWave('warm')
    setDroneMode(false)
    setVolume(0.45)
    setMuted(false)
    setChromaticOctave(4)
  }

  const currentStatus: TuningStatus = !micActive
    ? 'idle'
    : evaluation
      ? evaluation.status
      : 'idle'

  const statusBadgeClass =
    currentStatus === 'in_tune'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
      : currentStatus === 'flat'
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800'
        : currentStatus === 'sharp'
          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'

  const noteColorClass =
    currentStatus === 'in_tune'
      ? 'text-emerald-600 dark:text-emerald-400'
      : currentStatus === 'flat'
        ? 'text-amber-600 dark:text-amber-400'
        : currentStatus === 'sharp'
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-gray-900 dark:text-gray-100'

  const dbLevel = rmsToDb(rmsLevel)
  const levelPercent = Math.max(0, Math.min(100, ((dbLevel + 60) / 60) * 100))

  const chromaticNotes = useMemo(() => {
    const startMidi = (chromaticOctave + 1) * 12 // C of chosen octave
    return Array.from({ length: 12 }, (_, i) => {
      const midi = startMidi + i
      const info = midiToNoteInfo(midi, accidental)
      const freq = midiToFrequency(midi, a4Hz)
      return {
        midi,
        noteName: info?.noteName ?? '',
        pitchClass: info?.pitchClass ?? '',
        solfege: info?.solfege ?? '',
        freq,
      }
    })
  }, [chromaticOctave, accidental, a4Hz])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5 max-w-5xl mx-auto">
        {/* Privacy banner */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/80 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0">
            <span className="font-semibold mr-2">{t.privacyBadge}</span>
            <span className="text-emerald-700/90 dark:text-emerald-300/90">{t.privacyDetail}</span>
          </div>
        </div>

        {/* Mode tabs + Instrument selector */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 self-start">
              <button
                type="button"
                onClick={() => handleModeChange('mic')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  mode === 'mic'
                    ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                <Mic className="w-4 h-4" />
                <span>{t.modeMic}</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('reference')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  mode === 'reference'
                    ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                <Music className="w-4 h-4" />
                <span>{t.modeReference}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="tuner-preset" className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.presetLabel}
              </label>
              <select
                id="tuner-preset"
                value={presetId}
                onChange={e => handlePresetChange(e.target.value as TuningPresetId)}
                className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {TUNING_PRESETS.map(p => (
                  <option key={p.id} value={p.id}>
                    {t.presets[p.id]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                title={t.resetBtn}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.resetBtn}</span>
              </button>
            </div>
          </div>

          {/* Quick preset pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {TUNING_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                  presetId === p.id
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                {t.presetGroups[p.group]}
                {p.id === 'guitar-drop-d' ? ' (Drop D)' : p.id === 'guitar-eb-standard' ? ' (Eb)' : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Microphone error alert */}
        {micError && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-amber-900 dark:text-amber-200">
                  {t.micErrorTitle[micError]}
                </p>
                <p className="mt-0.5 text-amber-800/90 dark:text-amber-300/90">
                  {t.micErrorBody[micError]}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setMicError(null)
                handleModeChange('reference')
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium flex-shrink-0 transition-colors"
            >
              <Music className="w-4 h-4" />
              <span>{t.switchToRefBtn}</span>
            </button>
          </div>
        )}

        {/* Main Tuner Card (Microphone Mode) */}
        {mode === 'mic' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm flex flex-col items-center">
              {/* Top status + toggle button */}
              <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusBadgeClass}`}>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      micActive
                        ? currentStatus === 'in_tune'
                          ? 'bg-emerald-500 animate-pulse'
                          : currentStatus === 'flat'
                            ? 'bg-amber-500'
                            : currentStatus === 'sharp'
                              ? 'bg-rose-500'
                              : 'bg-brand-500 animate-pulse'
                        : 'bg-gray-400'
                    }`}
                  />
                  {micActive ? t.micActive : t.micStandby}
                </span>

                <button
                  type="button"
                  onClick={micActive ? stopMic : () => void startMic()}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors ${
                    micActive
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-brand-600 hover:bg-brand-700 text-white'
                  }`}
                >
                  {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{micActive ? t.stopMic : t.startMic}</span>
                </button>
              </div>

              {/* Pitch Gauge */}
              <PitchGauge
                cents={evaluation?.cents ?? null}
                status={currentStatus}
                toleranceCents={toleranceCents}
                active={micActive}
                labels={t}
              />

              {/* Big Note Readout */}
              <div className="text-center -mt-2">
                <div className="flex items-baseline justify-center gap-2">
                  <span className={`text-6xl sm:text-7xl font-bold font-mono tracking-tight transition-colors ${noteColorClass}`}>
                    {evaluation ? evaluation.targetPitchClass : '--'}
                  </span>
                  {evaluation && (
                    <span className="text-2xl sm:text-3xl font-mono text-gray-500 dark:text-gray-400">
                      {evaluation.targetOctave}
                    </span>
                  )}
                </div>
                {showSolfege && evaluation && (
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
                    {evaluation.targetSolfege}
                    {evaluation.stringNumber !== null && (
                      <span className="ml-2 inline-flex items-center rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs">
                        {t.stringUnit(evaluation.stringNumber)}
                      </span>
                    )}
                  </p>
                )}

                <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {!micActive
                    ? t.statusIdle
                    : !evaluation
                      ? t.statusListening
                      : evaluation.status === 'in_tune'
                        ? t.inTuneHint
                        : evaluation.status === 'flat'
                          ? t.flatHint
                          : t.sharpHint}
                </p>
              </div>

              {/* Readout metrics */}
              <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-3 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t.detectedFreqLabel}</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {evaluation ? `${formatFrequency(evaluation.frequency, 1)}` : '--'}
                    <span className="text-xs font-normal text-gray-500 ml-0.5">{t.hzUnit}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-3 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t.targetFreqLabel}</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {evaluation ? `${formatFrequency(evaluation.targetFrequency, 1)}` : '--'}
                    <span className="text-xs font-normal text-gray-500 ml-0.5">{t.hzUnit}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-3 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t.deviationLabel}</div>
                  <div className={`mt-1 font-mono text-lg font-semibold ${noteColorClass}`}>
                    {evaluation ? `${formatCents(evaluation.cents, 1)}` : '--'}
                    <span className="text-xs font-normal text-gray-500 ml-0.5">{t.centsUnit}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-3 text-center">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t.clarityLabel}</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {micActive && clarity > 0 ? `${Math.round(clarity * 100)}%` : '--'}
                  </div>
                </div>
              </div>

              {/* Input level meter */}
              <div className="w-full mt-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{t.signalLabel}</span>
                  <span className="font-mono">{micActive ? `${dbLevel.toFixed(0)} dBFS` : '--'}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-75 ${
                      levelPercent > 85 ? 'bg-rose-500' : levelPercent > 50 ? 'bg-emerald-500' : 'bg-brand-500'
                    }`}
                    style={{ width: `${micActive ? levelPercent : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Side panel: Deviation Trail + Calibration Controls */}
            <div className="flex flex-col gap-5">
              {/* Deviation trail */}
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {t.historyTitle}
                  </h2>
                  {trail.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTrail([])}
                      className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                    >
                      {t.clearHistory}
                    </button>
                  )}
                </div>
                {trail.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400 py-5 text-center">
                    {t.historyEmpty}
                  </p>
                ) : (
                  <div className="relative h-24 rounded-lg bg-gray-50 dark:bg-gray-800/60 px-2 flex items-center justify-end gap-1 overflow-hidden">
                    <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-emerald-400/70" />
                    {trail.map((c, idx) => {
                      const clamped = Math.max(-50, Math.min(50, c))
                      const pct = (Math.abs(clamped) / 50) * 44
                      const isIn = Math.abs(c) <= toleranceCents
                      const isSharp = c > toleranceCents
                      return (
                        <div key={idx} className="relative flex-1 h-full flex items-center justify-center max-w-[14px]">
                          <div
                            className={`absolute w-2 rounded-full ${
                              isIn ? 'bg-emerald-500' : isSharp ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                            style={{
                              height: `${Math.max(6, pct)}%`,
                              bottom: clamped >= 0 ? '50%' : undefined,
                              top: clamped < 0 ? '50%' : undefined,
                            }}
                            title={`${formatCents(c, 1)}¢`}
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Tuning settings */}
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
                {/* A4 calibration */}
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                    <span>{t.calibrationLabel}</span>
                    <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                      {a4Hz.toFixed(1)} {t.hzUnit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setA4Hz(v => clampA4Hz(v - 1))}
                      className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                      aria-label="-1 Hz"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={MIN_A4_HZ}
                      max={MAX_A4_HZ}
                      step={0.5}
                      value={a4Hz}
                      onChange={e => setA4Hz(clampA4Hz(Number(e.target.value)))}
                      className="flex-1 accent-brand-600"
                    />
                    <button
                      type="button"
                      onClick={() => setA4Hz(v => clampA4Hz(v + 1))}
                      className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                      aria-label="+1 Hz"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    {A4_QUICK_PRESETS.map(hz => (
                      <button
                        key={hz}
                        type="button"
                        onClick={() => setA4Hz(hz)}
                        className={`flex-1 py-1 rounded-md text-xs font-mono border transition-colors ${
                          Math.abs(a4Hz - hz) < 0.05
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-semibold'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {hz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tolerance */}
                <div>
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                    {t.toleranceLabel}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TOLERANCE_OPTIONS.map(tol => (
                      <button
                        key={tol}
                        type="button"
                        onClick={() => setToleranceCents(tol)}
                        className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          toleranceCents === tol
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {tol === 2 ? t.toleranceStrict : tol === 5 ? t.toleranceStandard : t.toleranceRelaxed}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Accidentals & Solfege */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setAccidental('sharp')}
                      className={`px-2.5 py-1.5 font-medium ${
                        accidental === 'sharp'
                          ? 'bg-brand-600 text-white'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {t.sharpLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccidental('flat')}
                      className={`px-2.5 py-1.5 font-medium ${
                        accidental === 'flat'
                          ? 'bg-brand-600 text-white'
                          : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {t.flatLabel}
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showSolfege}
                      onChange={e => setShowSolfege(e.target.checked)}
                      className="rounded accent-brand-600"
                    />
                    <span>{t.showSolfege}</span>
                  </label>
                </div>

                {/* Noise Gate */}
                <div>
                  <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-1">
                    <span>{t.noiseGateLabel}</span>
                    <span className="font-mono">{rmsToDb(noiseGate).toFixed(0)} dBFS</span>
                  </div>
                  <input
                    type="range"
                    min={0.003}
                    max={0.08}
                    step={0.001}
                    value={noiseGate}
                    onChange={e => setNoiseGate(Number(e.target.value))}
                    className="w-full accent-brand-600"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Strings / Reference Tone Panel (always shown for both modes!) */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {mode === 'reference' ? t.referenceTitle : t.presets[presetId]}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {mode === 'reference' ? t.referenceSubtitle : preset.strings.length > 0 ? t.lockHint : t.referenceSubtitle}
              </p>
            </div>

            {/* Audio controls */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                {(['warm', 'sine', 'triangle'] as ToneWave[]).map(w => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      stopReferenceTone()
                      setWave(w)
                    }}
                    className={`px-2.5 py-1.5 font-medium transition-colors ${
                      wave === w
                        ? 'bg-brand-600 text-white'
                        : 'bg-white dark:bg-gray-950 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {t.waves[w]}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={droneMode}
                  onChange={e => {
                    stopReferenceTone()
                    setDroneMode(e.target.checked)
                  }}
                  className="rounded accent-brand-600"
                />
                <span>{t.droneToggle}</span>
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMuted(m => !m)}
                  className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300"
                  title={muted ? t.unmute : t.mute}
                  aria-label={muted ? t.unmute : t.mute}
                >
                  {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={e => setVolume(Number(e.target.value))}
                  aria-label={t.volumeLabel}
                  className="w-20 accent-brand-600"
                />
              </div>

              {activeRefMidi !== null && (
                <button
                  type="button"
                  onClick={stopReferenceTone}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>{t.stopRef}</span>
                </button>
              )}
            </div>
          </div>

          {preset.strings.length > 0 ? (
            <>
              {mode === 'mic' && lockedStringNumber !== null && (
                <div className="mb-3 flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 px-2.5 py-1 border border-brand-200 dark:border-brand-800">
                    <Lock className="w-3 h-3" />
                    {t.lockedBadge}: {t.stringUnit(lockedStringNumber)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLockedStringNumber(null)}
                    className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 underline"
                  >
                    <Unlock className="w-3 h-3" />
                    <span>{t.autoString}</span>
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {preset.strings.map(str => {
                  const info = formatPresetStringNote(str, accidental)
                  const targetFreq = midiToFrequency(str.midi, a4Hz)
                  const isPlaying = activeRefMidi === str.midi
                  const isLocked = lockedStringNumber === str.stringNumber
                  const isMatched =
                    micActive && evaluation?.stringNumber === str.stringNumber
                  const isInTune = isMatched && evaluation?.status === 'in_tune'

                  return (
                    <div
                      key={str.stringNumber}
                      className={`rounded-xl border p-3 flex flex-col items-center gap-2 transition-all ${
                        isInTune
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 shadow-sm'
                          : isMatched
                            ? 'border-amber-400 bg-amber-50/70 dark:bg-amber-950/30'
                            : isLocked
                              ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40'
                              : isPlaying
                                ? 'border-brand-400 bg-brand-50/50 dark:bg-brand-950/30'
                                : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (mode === 'mic') {
                            setLockedStringNumber(prev =>
                              prev === str.stringNumber ? null : str.stringNumber,
                            )
                          } else {
                            playReferenceMidi(str.midi)
                          }
                        }}
                        className="w-full flex flex-col items-center text-center focus:outline-none"
                      >
                        <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1">
                          {t.stringUnit(str.stringNumber)}
                          {isLocked && mode === 'mic' && <Lock className="w-3 h-3 text-brand-600 dark:text-brand-400" />}
                        </span>
                        <span className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                          {info.pitchClass}
                          <span className="text-sm font-normal text-gray-500">{info.octave}</span>
                        </span>
                        {showSolfege && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">{info.solfege}</span>
                        )}
                        <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                          {formatFrequency(targetFreq, 1)} {t.hzUnit}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => playReferenceMidi(str.midi)}
                        className={`w-full inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                          isPlaying
                            ? 'bg-brand-600 text-white'
                            : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400'
                        }`}
                      >
                        {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                        <span>{isPlaying ? t.stopRef : t.playRef}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-gray-600 dark:text-gray-300">{t.octaveLabel}:</span>
                <div className="inline-flex gap-1">
                  {CHROMATIC_OCTAVES.map(oct => (
                    <button
                      key={oct}
                      type="button"
                      onClick={() => {
                        stopReferenceTone()
                        setChromaticOctave(oct)
                      }}
                      className={`px-2.5 py-1 rounded-md border font-mono transition-colors ${
                        chromaticOctave === oct
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      C{oct}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {chromaticNotes.map(n => {
                  const isPlaying = activeRefMidi === n.midi
                  const isSharp = n.pitchClass.includes('#') || n.pitchClass.includes('b')
                  return (
                    <button
                      key={n.midi}
                      type="button"
                      onClick={() => playReferenceMidi(n.midi)}
                      className={`rounded-xl border p-3 flex flex-col items-center gap-0.5 transition-all ${
                        isPlaying
                          ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                          : isSharp
                            ? 'border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 hover:border-brand-400'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 hover:border-brand-400'
                      }`}
                    >
                      <span className="text-lg font-bold font-mono">{n.noteName}</span>
                      {showSolfege && (
                        <span className={`text-xs ${isPlaying ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'}`}>
                          {n.solfege}
                        </span>
                      )}
                      <span className={`text-[11px] font-mono ${isPlaying ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'}`}>
                        {formatFrequency(n.freq, 1)} {t.hzUnit}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Guide / FAQ Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.guideTitle}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-400">
            {t.guideItems.map(item => (
              <div key={item.title} className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200/80 dark:border-gray-800 p-3.5">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">{item.title}</h3>
                <p className="leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-gray-500 dark:text-gray-500 text-center">
            {t.noPersistNote}
          </p>
        </div>
      </div>
    </ToolPage>
  )
}
