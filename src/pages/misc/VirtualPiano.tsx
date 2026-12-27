import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_BASE_OCTAVE,
  DEFAULT_METRONOME_BPM,
  DEFAULT_OCTAVE_COUNT,
  DEMO_MELODIES,
  MAX_BASE_OCTAVE,
  MAX_METRONOME_BPM,
  MIN_BASE_OCTAVE,
  MIN_METRONOME_BPM,
  TONE_PRESETS,
  type DemoMelody,
  type DemoMelodyId,
  type KeyLabelMode,
  type MetronomeState,
  type PianoKeyInfo,
  type RecordingState,
  type ScheduledPlaybackEvent,
  type TonePresetId,
  buildKeyboardCodeMap,
  buildMelodyEvents,
  buildPianoKeys,
  buildPlaybackSchedule,
  clampVolume,
  clearRecording,
  computeMetronomeTick,
  countRecordedNotes,
  createMetronomeState,
  createRecordingState,
  formatFrequency,
  getDuePlaybackEvents,
  getRecordingDurationMs,
  midiToFrequency,
  midiToNoteName,
  recordNoteEvent,
  setMetronomeBeatsPerBar,
  setMetronomeBpm,
  startMetronome,
  startRecording,
  stopMetronome,
  stopRecording,
} from '../../lib/virtualPiano'
import {
  Circle,
  ListMusic,
  Minus,
  Music,
  Pause,
  Piano,
  Play,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  toneLabel: string
  tones: Record<TonePresetId, string>
  sustainLabel: string
  sustainOn: string
  sustainOff: string
  sustainHint: string
  octaveLabel: string
  rangeLabel: string
  rangeTwo: string
  rangeThree: string
  labelsTitle: string
  labelModes: Record<KeyLabelMode, string>
  volumeLabel: string
  mute: string
  unmute: string
  nowPlaying: string
  noActiveNote: string
  keyboardHint: string
  scrollHint: string
  recordTitle: string
  recordBtn: string
  stopRecordBtn: string
  playBtn: string
  stopPlayBtn: string
  clearBtn: string
  tempoLabel: string
  notesCount: string
  durationLabel: string
  statusIdle: string
  statusRecording: string
  statusReady: string
  statusPlaying: string
  emptyRecordingHint: string
  melodiesTitle: string
  melodiesSubtitle: string
  melodies: Record<DemoMelodyId, { title: string; origin: string }>
  playDemo: string
  stopDemo: string
  metronomeTitle: string
  metroStart: string
  metroStop: string
  metroBpm: string
  metroTimeSig: string
  recentTitle: string
  recentEmpty: string
  clearRecent: string
  shortcutTitle: string
  shortcutLower: string
  shortcutUpper: string
  shortcutSustain: string
  shortcutOctave: string
  audioUnsupported: string
  panicBtn: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端 Web Audio 实时合成 · 零网络请求 · 不上传、不保存（不写入 localStorage）',
    toneLabel: '音色',
    tones: {
      grand: '三角钢琴',
      electric: '电钢琴',
      organ: '风琴',
      musicbox: '八音盒',
      synth: '柔和合成器',
    },
    sustainLabel: '延音踏板',
    sustainOn: '已开启',
    sustainOff: '已关闭',
    sustainHint: '可点击切换或按住空格键',
    octaveLabel: '八度范围',
    rangeLabel: '琴键数',
    rangeTwo: '25 键（2 八度）',
    rangeThree: '37 键（3 八度）',
    labelsTitle: '键帽显示',
    labelModes: {
      note: '音名 (C4)',
      shortcut: '键盘 (Q)',
      solfege: '唱名 (Do)',
      none: '隐藏',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '恢复声音',
    nowPlaying: '当前发音',
    noActiveNote: '点击琴键或按电脑键盘开始弹奏',
    keyboardHint: '支持多点触控、鼠标滑奏与电脑键盘（Z–M 低音组，Q–I 高音组）',
    scrollHint: '窄屏可左右滑动查看全部琴键',
    recordTitle: '录制与回放',
    recordBtn: '开始录制',
    stopRecordBtn: '停止录制',
    playBtn: '回放',
    stopPlayBtn: '停止回放',
    clearBtn: '清空',
    tempoLabel: '回放倍速',
    notesCount: '音符',
    durationLabel: '时长',
    statusIdle: '就绪',
    statusRecording: '录制中',
    statusReady: '已录制',
    statusPlaying: '回放中',
    emptyRecordingHint: '点击“开始录制”后弹奏即可记录演奏，所有录音仅保存在当前页面内存中，刷新即清空。',
    melodiesTitle: '内置公版旋律示例',
    melodiesSubtitle: '经典公版旋律与音阶练习，仅用本页合成器实时演绎，不含任何受版权保护音频或曲谱。',
    melodies: {
      twinkle: { title: '小星星', origin: '法国传统民谣（公版）' },
      'ode-to-joy': { title: '欢乐颂', origin: '贝多芬第九交响曲主题（公版）' },
      'frere-jacques': { title: '两只老虎', origin: '法国传统轮唱曲（公版）' },
      'c-major-scale': { title: 'C 大调音阶与琶音', origin: '基础指法练习' },
    },
    playDemo: '试听',
    stopDemo: '停止',
    metronomeTitle: '辅助节拍器',
    metroStart: '启动节拍器',
    metroStop: '停止节拍器',
    metroBpm: 'BPM',
    metroTimeSig: '拍号',
    recentTitle: '最近弹奏',
    recentEmpty: '尚无弹奏记录',
    clearRecent: '清除',
    shortcutTitle: '电脑键盘映射说明',
    shortcutLower: '低八度（白键 Z–M，黑键 S D G H J）',
    shortcutUpper: '中/高八度（白键 Q–I，黑键 2 3 5 6 7；37 键延伸 9 O 0 P）',
    shortcutSustain: '按住 Space 踩住延音踏板',
    shortcutOctave: '按 - / = 下移或上移一个八度',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法合成声音，但仍可查看琴键与键盘映射。',
    panicBtn: '停止所有声音',
  },
  'en-US': {
    privacyNote: '100% browser Web Audio synthesis · Zero network requests · Nothing uploaded or saved (no localStorage)',
    toneLabel: 'Tone',
    tones: {
      grand: 'Grand Piano',
      electric: 'Electric Piano',
      organ: 'Organ',
      musicbox: 'Music Box',
      synth: 'Warm Synth',
    },
    sustainLabel: 'Sustain',
    sustainOn: 'ON',
    sustainOff: 'OFF',
    sustainHint: 'Click to toggle or hold Space',
    octaveLabel: 'Octave',
    rangeLabel: 'Key Range',
    rangeTwo: '25 Keys (2 Oct)',
    rangeThree: '37 Keys (3 Oct)',
    labelsTitle: 'Key Labels',
    labelModes: {
      note: 'Notes (C4)',
      shortcut: 'Keys (Q)',
      solfege: 'Solfege (Do)',
      none: 'None',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    nowPlaying: 'Active',
    noActiveNote: 'Click keys or press your keyboard to play',
    keyboardHint: 'Supports multi-touch, mouse glissando drag, and PC keyboard (Z–M lower, Q–I upper)',
    scrollHint: 'Scroll horizontally on narrow screens to view all keys',
    recordTitle: 'Record & Playback',
    recordBtn: 'Record',
    stopRecordBtn: 'Stop Rec',
    playBtn: 'Play',
    stopPlayBtn: 'Stop',
    clearBtn: 'Clear',
    tempoLabel: 'Speed',
    notesCount: 'Notes',
    durationLabel: 'Length',
    statusIdle: 'Idle',
    statusRecording: 'Recording',
    statusReady: 'Ready',
    statusPlaying: 'Playing',
    emptyRecordingHint: 'Press Record and play to capture your performance. Recordings live in page memory only and clear on refresh.',
    melodiesTitle: 'Public Domain Melodies',
    melodiesSubtitle: 'Classic public-domain tunes and scale practice, synthesized live in real time — no copyrighted samples or scores.',
    melodies: {
      twinkle: { title: 'Twinkle Twinkle Little Star', origin: 'Traditional French melody (Public Domain)' },
      'ode-to-joy': { title: 'Ode to Joy', origin: 'Beethoven Symphony No. 9 theme (Public Domain)' },
      'frere-jacques': { title: 'Frère Jacques', origin: 'Traditional French round (Public Domain)' },
      'c-major-scale': { title: 'C Major Scale & Arpeggio', origin: 'Practice exercise' },
    },
    playDemo: 'Play',
    stopDemo: 'Stop',
    metronomeTitle: 'Practice Metronome',
    metroStart: 'Start',
    metroStop: 'Stop',
    metroBpm: 'BPM',
    metroTimeSig: 'Meter',
    recentTitle: 'Recent Notes',
    recentEmpty: 'No notes played yet',
    clearRecent: 'Clear',
    shortcutTitle: 'Keyboard Mapping Guide',
    shortcutLower: 'Lower octave (white: Z–M, black: S D G H J)',
    shortcutUpper: 'Upper octave (white: Q–I, black: 2 3 5 6 7; 37-key extends to 9 O 0 P)',
    shortcutSustain: 'Hold Space for sustain pedal',
    shortcutOctave: 'Press - / = to shift octave down or up',
    audioUnsupported: 'Web Audio API is not supported in this browser. Sound is unavailable, though the keyboard layout still works.',
    panicBtn: 'Stop All Sound',
  },
  'ja-JP': {
    privacyNote: 'ブラウザ完結 Web Audio リアルタイム合成 · 通信ゼロ · 送信・保存なし（localStorage 未使用）',
    toneLabel: '音色',
    tones: {
      grand: 'グランドピアノ',
      electric: 'エレピ',
      organ: 'オルガン',
      musicbox: 'オルゴール',
      synth: 'ソフトシンセ',
    },
    sustainLabel: 'サステイン',
    sustainOn: 'ON',
    sustainOff: 'OFF',
    sustainHint: 'クリックで切替 / Space 長押し',
    octaveLabel: 'オクターブ',
    rangeLabel: '鍵盤数',
    rangeTwo: '25 鍵（2 オクターブ）',
    rangeThree: '37 鍵（3 オクターブ）',
    labelsTitle: 'ラベル表示',
    labelModes: {
      note: '音名 (C4)',
      shortcut: 'キー (Q)',
      solfege: '階名 (Do)',
      none: '非表示',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    nowPlaying: '発音中',
    noActiveNote: '鍵盤をクリックまたは PC キーボードで演奏できます',
    keyboardHint: 'マルチタッチ・マウスドラッグ・PC キーボード対応（Z–M 低音域 / Q–I 高音域）',
    scrollHint: '画面幅が狭い場合は横にスクロールして全鍵盤を操作できます',
    recordTitle: '録音と再生',
    recordBtn: '録音開始',
    stopRecordBtn: '録音停止',
    playBtn: '再生',
    stopPlayBtn: '停止',
    clearBtn: 'クリア',
    tempoLabel: '再生速度',
    notesCount: '音符数',
    durationLabel: '長さ',
    statusIdle: '待機中',
    statusRecording: '録音中',
    statusReady: '録音済み',
    statusPlaying: '再生中',
    emptyRecordingHint: '「録音開始」を押して演奏を記録できます。録音データはページ内メモリのみに保持され、更新すると消去されます。',
    melodiesTitle: '内蔵パブリックドメイン曲',
    melodiesSubtitle: '著作権切れのクラシック・伝統曲と音階練習。Web Audio でリアルタイム合成しており外部音源は一切使いません。',
    melodies: {
      twinkle: { title: 'きらきら星', origin: 'フランス伝統民謡（パブリックドメイン）' },
      'ode-to-joy': { title: 'よろこびの歌', origin: 'ベートーヴェン交響曲第9番（パブリックドメイン）' },
      'frere-jacques': { title: 'フレール・ジャック', origin: 'フランス伝統輪唱（パブリックドメイン）' },
      'c-major-scale': { title: 'ハ長調スケール＆アルペジオ', origin: '基礎練習' },
    },
    playDemo: '再生',
    stopDemo: '停止',
    metronomeTitle: '練習メトロノーム',
    metroStart: '開始',
    metroStop: '停止',
    metroBpm: 'BPM',
    metroTimeSig: '拍子',
    recentTitle: '直近の演奏音',
    recentEmpty: 'まだ演奏されていません',
    clearRecent: 'クリア',
    shortcutTitle: 'PC キーボード割り当て',
    shortcutLower: '低オクターブ（白鍵 Z–M / 黒鍵 S D G H J）',
    shortcutUpper: '高オクターブ（白鍵 Q–I / 黒鍵 2 3 5 6 7・37鍵は 9 O 0 P）',
    shortcutSustain: 'Space 長押しでサステインペダル',
    shortcutOctave: '- / = でオクターブ上下移動',
    audioUnsupported: 'このブラウザは Web Audio API に対応していないため音声を再生できません。',
    panicBtn: '全音停止',
  },
}

interface ActiveVoice {
  midi: number
  oscillators: OscillatorNode[]
  envGain: GainNode
  filter: BiquadFilterNode
  released: boolean
  sustained: boolean
  cleanupTimer: number | null
}

const TEMPO_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5] as const
const TIME_SIG_OPTIONS = [2, 3, 4, 6] as const
const TONE_OPTIONS: readonly TonePresetId[] = ['grand', 'electric', 'organ', 'musicbox', 'synth']
const LABEL_OPTIONS: readonly KeyLabelMode[] = ['note', 'shortcut', 'solfege', 'none']

function formatDuration(ms: number): string {
  const safe = Number.isFinite(ms) && ms > 0 ? ms : 0
  const totalSec = safe / 1000
  if (totalSec < 60) return `${totalSec.toFixed(1)}s`
  const mins = Math.floor(totalSec / 60)
  const secs = (totalSec % 60).toFixed(1).padStart(4, '0')
  return `${mins}:${secs}`
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

export default function VirtualPiano() {
  const { language } = useI18n()
  const t = LOCALES[language]

  const [tone, setTone] = useState<TonePresetId>('grand')
  const [baseOctave, setBaseOctave] = useState<number>(DEFAULT_BASE_OCTAVE)
  const [octaveCount, setOctaveCount] = useState<number>(DEFAULT_OCTAVE_COUNT)
  const [labelMode, setLabelMode] = useState<KeyLabelMode>('note')
  const [volume, setVolume] = useState<number>(0.75)
  const [muted, setMuted] = useState<boolean>(false)
  const [sustainToggle, setSustainToggle] = useState<boolean>(false)
  const [spaceSustainHeld, setSpaceSustainHeld] = useState<boolean>(false)
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  const [activeMidis, setActiveMidis] = useState<number[]>([])
  const [lastNoteInfo, setLastNoteInfo] = useState<{ midi: number; freq: number } | null>(null)
  const [recentNotes, setRecentNotes] = useState<number[]>([])

  const [recording, setRecording] = useState<RecordingState>(() => createRecordingState())
  const [recordingElapsedMs, setRecordingElapsedMs] = useState<number>(0)
  const [tempoMultiplier, setTempoMultiplier] = useState<number>(1)
  const [playbackSource, setPlaybackSource] = useState<'none' | 'recording' | DemoMelodyId>('none')
  const [playbackProgress, setPlaybackProgress] = useState<number>(0)

  const [metro, setMetro] = useState<MetronomeState>(() => createMetronomeState(DEFAULT_METRONOME_BPM, 4))

  const sustainActive = sustainToggle || spaceSustainHeld

  // Refs for stable event callbacks & audio graph
  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const voicesRef = useRef<Map<number, ActiveVoice[]>>(new Map())
  const activePointersRef = useRef<Map<number, number>>(new Map())
  const activeKeysRef = useRef<Map<string, number>>(new Map())
  const activeMidiCountsRef = useRef<Map<number, number>>(new Map())

  const recordingRef = useRef<RecordingState>(recording)
  recordingRef.current = recording
  const toneRef = useRef<TonePresetId>(tone)
  toneRef.current = tone
  const sustainRef = useRef<boolean>(sustainActive)
  sustainRef.current = sustainActive
  const volumeRef = useRef<number>(volume)
  volumeRef.current = volume
  const mutedRef = useRef<boolean>(muted)
  mutedRef.current = muted

  const metroRef = useRef<MetronomeState>(metro)
  metroRef.current = metro

  const playbackRef = useRef<{
    active: boolean
    schedule: ScheduledPlaybackEvent[]
    cursor: number
    startPerfMs: number
    totalMs: number
    timerId: number | null
    playingMidis: Set<number>
  }>({
    active: false,
    schedule: [],
    cursor: 0,
    startPerfMs: 0,
    totalMs: 0,
    timerId: null,
    playingMidis: new Set(),
  })

  const keys = useMemo(
    () => buildPianoKeys(baseOctave, octaveCount, true),
    [baseOctave, octaveCount]
  )
  const whiteKeys = useMemo(() => keys.filter(k => !k.isBlack), [keys])
  const blackKeys = useMemo(() => keys.filter(k => k.isBlack), [keys])
  const keyCodeMap = useMemo(() => buildKeyboardCodeMap(keys), [keys])

  const whiteKeyCount = whiteKeys.length
  const whiteWidthPct = whiteKeyCount > 0 ? 100 / whiteKeyCount : 100
  const blackWidthPct = whiteWidthPct * 0.62

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current) {
      try {
        const ctx = new AudioCtx()
        const master = ctx.createGain()
        master.gain.value = mutedRef.current ? 0 : clampVolume(volumeRef.current)
        master.connect(ctx.destination)
        audioCtxRef.current = ctx
        masterGainRef.current = master
      } catch {
        setAudioSupported(false)
        return null
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  // Keep master gain synced with volume / mute
  useEffect(() => {
    const ctx = audioCtxRef.current
    const master = masterGainRef.current
    if (ctx && master) {
      const target = muted ? 0 : clampVolume(volume)
      master.gain.setTargetAtTime(target, ctx.currentTime, 0.015)
    }
  }, [volume, muted])

  const removeVoice = useCallback((voice: ActiveVoice) => {
    if (voice.cleanupTimer !== null) {
      window.clearTimeout(voice.cleanupTimer)
      voice.cleanupTimer = null
    }
    for (const osc of voice.oscillators) {
      try {
        osc.stop()
      } catch {
        // already stopped
      }
      try {
        osc.disconnect()
      } catch {
        // ignore
      }
    }
    try {
      voice.filter.disconnect()
      voice.envGain.disconnect()
    } catch {
      // ignore
    }
    const list = voicesRef.current.get(voice.midi)
    if (list) {
      const next = list.filter(v => v !== voice)
      if (next.length > 0) voicesRef.current.set(voice.midi, next)
      else voicesRef.current.delete(voice.midi)
    }
  }, [])

  const releaseVoiceEnvelope = useCallback(
    (voice: ActiveVoice, useSustain: boolean) => {
      if (voice.released) return
      voice.released = true
      voice.sustained = false
      const ctx = audioCtxRef.current
      if (!ctx) {
        removeVoice(voice)
        return
      }
      const preset = TONE_PRESETS[toneRef.current]
      const releaseSec = useSustain ? preset.sustainReleaseSec : preset.releaseSec
      const now = ctx.currentTime
      const param = voice.envGain.gain
      try {
        param.cancelScheduledValues(now)
        const current = Math.max(param.value, 0.0001)
        param.setValueAtTime(current, now)
        param.exponentialRampToValueAtTime(0.0001, now + releaseSec)
      } catch {
        // ignore automation error on closing ctx
      }
      voice.cleanupTimer = window.setTimeout(() => removeVoice(voice), Math.ceil(releaseSec * 1000) + 60)
    },
    [removeVoice]
  )

  const syncActiveMidisUI = useCallback(() => {
    const arr = Array.from(activeMidiCountsRef.current.entries())
      .filter(([, count]) => count > 0)
      .map(([midi]) => midi)
      .sort((a, b) => a - b)
    setActiveMidis(arr)
  }, [])

  const startSynthVoice = useCallback(
    (midi: number, velocity: number = 0.85) => {
      const freq = midiToFrequency(midi)
      if (freq === null) return
      const ctx = ensureAudioContext()
      const master = masterGainRef.current
      if (!ctx || !master) return

      const preset = TONE_PRESETS[toneRef.current]
      const now = ctx.currentTime

      // Limit overlapping identical voices to avoid buildup
      const existing = voicesRef.current.get(midi)
      if (existing && existing.length >= 2) {
        releaseVoiceEnvelope(existing[0], false)
      }

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(preset.filterCutoffHz, now)
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(120, preset.filterDecayCutoffHz),
        now + preset.filterDecaySec
      )
      filter.Q.value = 0.7

      const envGain = ctx.createGain()
      const peakGain = preset.masterGain * Math.max(0.15, Math.min(1, velocity))
      envGain.gain.setValueAtTime(0.0001, now)
      envGain.gain.linearRampToValueAtTime(peakGain, now + preset.attackSec)
      envGain.gain.exponentialRampToValueAtTime(
        Math.max(0.0005, peakGain * preset.sustainLevel),
        now + preset.attackSec + preset.decaySec
      )

      filter.connect(envGain)
      envGain.connect(master)

      const oscillators: OscillatorNode[] = []
      for (const h of preset.harmonics) {
        const osc = ctx.createOscillator()
        osc.type = h.type
        osc.frequency.setValueAtTime(freq * h.ratio, now)
        if (h.detuneCents) osc.detune.setValueAtTime(h.detuneCents, now)

        const harmGain = ctx.createGain()
        harmGain.gain.value = h.gain
        osc.connect(harmGain)
        harmGain.connect(filter)
        osc.start(now)
        oscillators.push(osc)
      }

      const voice: ActiveVoice = {
        midi,
        oscillators,
        envGain,
        filter,
        released: false,
        sustained: false,
        cleanupTimer: null,
      }

      const list = voicesRef.current.get(midi) ?? []
      list.push(voice)
      voicesRef.current.set(midi, list)
    },
    [ensureAudioContext, releaseVoiceEnvelope]
  )

  const triggerNoteOn = useCallback(
    (midi: number, velocity: number = 0.85, shouldRecord: boolean = true) => {
      const freq = midiToFrequency(midi)
      if (freq === null) return

      startSynthVoice(midi, velocity)

      const prevCount = activeMidiCountsRef.current.get(midi) ?? 0
      activeMidiCountsRef.current.set(midi, prevCount + 1)
      syncActiveMidisUI()
      setLastNoteInfo({ midi, freq })
      setRecentNotes(prev => [...prev.slice(-15), midi])

      if (shouldRecord && recordingRef.current.status === 'recording') {
        const next = recordNoteEvent(recordingRef.current, {
          type: 'noteOn',
          midi,
          nowMs: performance.now(),
          velocity,
        })
        recordingRef.current = next
        setRecording(next)
      }
    },
    [startSynthVoice, syncActiveMidisUI]
  )

  const triggerNoteOff = useCallback(
    (midi: number, shouldRecord: boolean = true) => {
      const prevCount = activeMidiCountsRef.current.get(midi) ?? 0
      if (prevCount <= 1) activeMidiCountsRef.current.delete(midi)
      else activeMidiCountsRef.current.set(midi, prevCount - 1)
      syncActiveMidisUI()

      const list = voicesRef.current.get(midi)
      if (list && list.length > 0) {
        const target = list[list.length - 1]
        if (sustainRef.current) {
          target.sustained = true
        } else {
          releaseVoiceEnvelope(target, false)
        }
      }

      if (shouldRecord && recordingRef.current.status === 'recording') {
        const next = recordNoteEvent(recordingRef.current, {
          type: 'noteOff',
          midi,
          nowMs: performance.now(),
          velocity: 0,
        })
        recordingRef.current = next
        setRecording(next)
      }
    },
    [releaseVoiceEnvelope, syncActiveMidisUI]
  )

  // Release sustained voices when sustain pedal turns off
  useEffect(() => {
    if (!sustainActive) {
      for (const list of voicesRef.current.values()) {
        for (const voice of [...list]) {
          if (voice.sustained && !voice.released) {
            releaseVoiceEnvelope(voice, false)
          }
        }
      }
    }
  }, [sustainActive, releaseVoiceEnvelope])

  const stopAllVoices = useCallback(() => {
    for (const list of [...voicesRef.current.values()]) {
      for (const voice of [...list]) {
        releaseVoiceEnvelope(voice, false)
      }
    }
    activeMidiCountsRef.current.clear()
    activePointersRef.current.clear()
    activeKeysRef.current.clear()
    syncActiveMidisUI()
  }, [releaseVoiceEnvelope, syncActiveMidisUI])

  // Stop playback helper
  const stopPlayback = useCallback(() => {
    const pb = playbackRef.current
    if (pb.timerId !== null) {
      window.clearInterval(pb.timerId)
      pb.timerId = null
    }
    if (pb.active) {
      for (const midi of pb.playingMidis) {
        triggerNoteOff(midi, false)
      }
      pb.playingMidis.clear()
    }
    pb.active = false
    pb.schedule = []
    pb.cursor = 0
    pb.totalMs = 0
    setPlaybackSource('none')
    setPlaybackProgress(0)
  }, [triggerNoteOff])

  const startSchedulePlayback = useCallback(
    (
      source: 'recording' | DemoMelodyId,
      events: readonly import('../../lib/virtualPiano').RecordedNoteEvent[],
      tempo: number
    ) => {
      stopPlayback()
      if (recordingRef.current.status === 'recording') {
        const stopped = stopRecording(recordingRef.current, performance.now())
        recordingRef.current = stopped
        setRecording(stopped)
      }

      const schedule = buildPlaybackSchedule(events, tempo)
      if (schedule.length === 0) return

      const totalMs = Math.max(schedule[schedule.length - 1].scheduledMs, 1)
      const pb = playbackRef.current
      pb.active = true
      pb.schedule = schedule
      pb.cursor = 0
      pb.startPerfMs = performance.now()
      pb.totalMs = totalMs
      pb.playingMidis.clear()
      setPlaybackSource(source)
      setPlaybackProgress(0)

      pb.timerId = window.setInterval(() => {
        const elapsed = performance.now() - pb.startPerfMs
        const { dueEvents, nextCursor, done } = getDuePlaybackEvents(pb.schedule, elapsed, pb.cursor)
        pb.cursor = nextCursor

        for (const ev of dueEvents) {
          if (ev.type === 'noteOn') {
            pb.playingMidis.add(ev.midi)
            triggerNoteOn(ev.midi, ev.velocity, false)
          } else {
            pb.playingMidis.delete(ev.midi)
            triggerNoteOff(ev.midi, false)
          }
        }

        setPlaybackProgress(Math.min(1, elapsed / pb.totalMs))

        if (done) {
          if (pb.timerId !== null) {
            window.clearInterval(pb.timerId)
            pb.timerId = null
          }
          for (const midi of pb.playingMidis) {
            triggerNoteOff(midi, false)
          }
          pb.playingMidis.clear()
          pb.active = false
          setPlaybackSource('none')
          setPlaybackProgress(0)
        }
      }, 16)
    },
    [stopPlayback, triggerNoteOn, triggerNoteOff]
  )

  const handleToggleRecord = useCallback(() => {
    if (recordingRef.current.status === 'recording') {
      const next = stopRecording(recordingRef.current, performance.now())
      recordingRef.current = next
      setRecording(next)
      setRecordingElapsedMs(getRecordingDurationMs(next.events))
    } else {
      stopPlayback()
      const next = startRecording(recordingRef.current, performance.now())
      recordingRef.current = next
      setRecording(next)
      setRecordingElapsedMs(0)
    }
  }, [stopPlayback])

  const handlePlayRecording = useCallback(() => {
    if (playbackSource === 'recording') {
      stopPlayback()
      return
    }
    startSchedulePlayback('recording', recordingRef.current.events, tempoMultiplier)
  }, [playbackSource, startSchedulePlayback, stopPlayback, tempoMultiplier])

  const handleClearRecording = useCallback(() => {
    if (playbackSource === 'recording') stopPlayback()
    const next = clearRecording(recordingRef.current)
    recordingRef.current = next
    setRecording(next)
    setRecordingElapsedMs(0)
  }, [playbackSource, stopPlayback])

  const handlePlayDemo = useCallback(
    (melody: DemoMelody) => {
      if (playbackSource === melody.id) {
        stopPlayback()
        return
      }
      const events = buildMelodyEvents(melody)
      startSchedulePlayback(melody.id, events, tempoMultiplier)
    },
    [playbackSource, startSchedulePlayback, stopPlayback, tempoMultiplier]
  )

  // Live recording timer display
  useEffect(() => {
    if (recording.status !== 'recording' || recording.startedAt === null) return
    const startedAt = recording.startedAt
    const id = window.setInterval(() => {
      setRecordingElapsedMs(Math.max(0, performance.now() - startedAt))
    }, 80)
    return () => window.clearInterval(id)
  }, [recording.status, recording.startedAt])

  // Metronome Web Audio tick
  const playMetronomeClick = useCallback(
    (isAccent: boolean) => {
      const ctx = ensureAudioContext()
      const master = masterGainRef.current
      if (!ctx || !master) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(isAccent ? 1180 : 820, now)
      osc.frequency.exponentialRampToValueAtTime(isAccent ? 460 : 320, now + 0.04)
      gain.gain.setValueAtTime(isAccent ? 0.34 : 0.2, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
      osc.connect(gain)
      gain.connect(master)
      osc.start(now)
      osc.stop(now + 0.06)
    },
    [ensureAudioContext]
  )

  useEffect(() => {
    if (!metro.running) return
    const id = window.setInterval(() => {
      const res = computeMetronomeTick(metroRef.current, performance.now())
      if (res.ticked) {
        metroRef.current = res.state
        setMetro(res.state)
        playMetronomeClick(res.isAccent)
      }
    }, 15)
    return () => window.clearInterval(id)
  }, [metro.running, playMetronomeClick])

  const toggleMetronome = useCallback(() => {
    const next = metroRef.current.running
      ? stopMetronome(metroRef.current)
      : startMetronome(metroRef.current)
    metroRef.current = next
    setMetro(next)
  }, [])

  // Physical keyboard handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditableElement(e.target)) return

      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) setSpaceSustainHeld(true)
        return
      }
      if (e.code === 'Minus') {
        e.preventDefault()
        setBaseOctave(o => Math.max(MIN_BASE_OCTAVE, o - 1))
        return
      }
      if (e.code === 'Equal') {
        e.preventDefault()
        setBaseOctave(o => Math.min(MAX_BASE_OCTAVE, o + 1))
        return
      }

      if (e.repeat) return
      const midi = keyCodeMap.get(e.code)
      if (midi === undefined) return
      if (activeKeysRef.current.has(e.code)) return
      e.preventDefault()
      activeKeysRef.current.set(e.code, midi)
      triggerNoteOn(midi, 0.85, true)
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceSustainHeld(false)
        return
      }
      const midi = activeKeysRef.current.get(e.code)
      if (midi === undefined) return
      activeKeysRef.current.delete(e.code)
      triggerNoteOff(midi, true)
    }

    const onBlur = () => {
      setSpaceSustainHeld(false)
      stopAllVoices()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [keyCodeMap, triggerNoteOn, triggerNoteOff, stopAllVoices])

  // Global pointer cleanup in case pointer is released outside keyboard
  useEffect(() => {
    const releasePointer = (e: PointerEvent) => {
      const midi = activePointersRef.current.get(e.pointerId)
      if (midi !== undefined) {
        activePointersRef.current.delete(e.pointerId)
        triggerNoteOff(midi, true)
      }
    }
    window.addEventListener('pointerup', releasePointer)
    window.addEventListener('pointercancel', releasePointer)
    return () => {
      window.removeEventListener('pointerup', releasePointer)
      window.removeEventListener('pointercancel', releasePointer)
    }
  }, [triggerNoteOff])

  // Cleanup AudioContext & timers on unmount
  useEffect(() => {
    return () => {
      const pb = playbackRef.current
      if (pb.timerId !== null) window.clearInterval(pb.timerId)
      for (const list of [...voicesRef.current.values()]) {
        for (const voice of [...list]) {
          if (voice.cleanupTimer !== null) window.clearTimeout(voice.cleanupTimer)
          for (const osc of voice.oscillators) {
            try {
              osc.stop()
              osc.disconnect()
            } catch {
              // ignore
            }
          }
        }
      }
      voicesRef.current.clear()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [])

  const handleKeyPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, midi: number) => {
      e.preventDefault()
      e.stopPropagation()
      const prev = activePointersRef.current.get(e.pointerId)
      if (prev !== undefined && prev !== midi) {
        triggerNoteOff(prev, true)
      }
      activePointersRef.current.set(e.pointerId, midi)
      triggerNoteOn(midi, 0.88, true)
    },
    [triggerNoteOn, triggerNoteOff]
  )

  const handleKeyPointerEnter = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, midi: number) => {
      if (!activePointersRef.current.has(e.pointerId)) return
      const prev = activePointersRef.current.get(e.pointerId)
      if (prev === midi) return
      if (prev !== undefined) triggerNoteOff(prev, true)
      activePointersRef.current.set(e.pointerId, midi)
      triggerNoteOn(midi, 0.84, true)
    },
    [triggerNoteOn, triggerNoteOff]
  )

  const renderKeyLabel = (key: PianoKeyInfo): string | null => {
    if (labelMode === 'none') return null
    if (labelMode === 'note') return key.noteName
    if (labelMode === 'shortcut') return key.keyLabel
    return key.solfege
  }

  const activeMidiSet = useMemo(() => new Set(activeMidis), [activeMidis])
  const recordedNoteCount = useMemo(() => countRecordedNotes(recording.events), [recording.events])
  const recordedDurationMs = useMemo(
    () => (recording.status === 'recording' ? recordingElapsedMs : getRecordingDurationMs(recording.events)),
    [recording.status, recording.events, recordingElapsedMs]
  )

  const firstKeyName = keys[0]?.noteName ?? 'C3'
  const lastKeyName = keys[keys.length - 1]?.noteName ?? 'C5'

  const statusBadge =
    recording.status === 'recording'
      ? { text: t.statusRecording, cls: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' }
      : playbackSource === 'recording'
        ? { text: t.statusPlaying, cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' }
        : recording.events.length > 0
          ? { text: t.statusReady, cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' }
          : { text: t.statusIdle, cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300' }

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / offline note */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{t.privacyNote}</span>
          </div>
          <button
            type="button"
            onClick={stopAllVoices}
            className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-medium text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
          >
            {t.panicBtn}
          </button>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Tone selector */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Piano className="h-3.5 w-3.5" />
                <span>{t.toneLabel}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TONE_OPTIONS.map(presetId => (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => setTone(presetId)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      tone === presetId
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    {t.tones[presetId]}
                  </button>
                ))}
              </div>
            </div>

            {/* Octave & range */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.octaveLabel} · {firstKeyName}–{lastKeyName}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBaseOctave(o => Math.max(MIN_BASE_OCTAVE, o - 1))}
                  disabled={baseOctave <= MIN_BASE_OCTAVE}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  aria-label="Octave down"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[72px] text-center font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {firstKeyName}–{lastKeyName}
                </span>
                <button
                  type="button"
                  onClick={() => setBaseOctave(o => Math.min(MAX_BASE_OCTAVE, o + 1))}
                  disabled={baseOctave >= MAX_BASE_OCTAVE}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  aria-label="Octave up"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="flex gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setOctaveCount(2)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    octaveCount === 2
                      ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {t.rangeTwo}
                </button>
                <button
                  type="button"
                  onClick={() => setOctaveCount(3)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    octaveCount === 3
                      ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {t.rangeThree}
                </button>
              </div>
            </div>

            {/* Sustain & Labels */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{t.sustainLabel}</div>
                  <div className="text-[11px] text-gray-400 dark:text-gray-500">{t.sustainHint}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSustainToggle(v => !v)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    sustainActive
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {sustainActive ? t.sustainOn : t.sustainOff}
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {LABEL_OPTIONS.map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLabelMode(mode)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                      labelMode === mode
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    {t.labelModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume & Now Playing */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
                <span>{t.volumeLabel}</span>
                <span className="font-mono">{muted ? '0%' : `${Math.round(volume * 100)}%`}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted(m => !m)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-50 text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  aria-label={muted ? t.unmute : t.mute}
                >
                  {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  onChange={e => {
                    const val = Number.parseFloat(e.target.value)
                    setVolume(clampVolume(val))
                    if (val > 0 && muted) setMuted(false)
                  }}
                  className="h-2 w-full cursor-pointer accent-indigo-600"
                />
              </div>
              <div className="flex items-center justify-between rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs dark:bg-gray-800/70">
                <span className="text-gray-500 dark:text-gray-400">{t.nowPlaying}</span>
                <span className="truncate font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                  {activeMidis.length > 0
                    ? activeMidis.map(m => midiToNoteName(m)).filter(Boolean).join(' · ')
                    : lastNoteInfo
                      ? `${midiToNoteName(lastNoteInfo.midi) ?? ''} (${formatFrequency(lastNoteInfo.freq, 1)})`
                      : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Piano Keyboard Stage */}
        <div className="rounded-2xl border border-gray-800 bg-gradient-to-b from-gray-900 via-gray-950 to-black p-3 shadow-xl sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-gray-300">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>{t.keyboardHint}</span>
            </div>
            <div className="font-mono text-[11px] text-gray-400">
              {lastNoteInfo
                ? `${midiToNoteName(lastNoteInfo.midi) ?? ''} · MIDI ${lastNoteInfo.midi} · ${formatFrequency(lastNoteInfo.freq)}`
                : t.noActiveNote}
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="relative mx-auto select-none rounded-b-xl rounded-t-md bg-gray-950 shadow-inner"
              style={{
                minWidth: octaveCount === 3 ? '840px' : '620px',
                height: '216px',
                touchAction: 'none',
              }}
            >
              {/* White keys */}
              <div className="flex h-full w-full">
                {whiteKeys.map(key => {
                  const pressed = activeMidiSet.has(key.midi)
                  const label = renderKeyLabel(key)
                  const isMiddleC = key.midi === 60
                  return (
                    <button
                      key={key.midi}
                      type="button"
                      onPointerDown={e => handleKeyPointerDown(e, key.midi)}
                      onPointerEnter={e => handleKeyPointerEnter(e, key.midi)}
                      onContextMenu={e => e.preventDefault()}
                      aria-label={key.noteName}
                      className={`relative flex h-full flex-col items-center justify-end rounded-b-lg border-r border-gray-300 pb-3 transition-transform duration-75 last:border-r-0 ${
                        pressed
                          ? 'translate-y-[2px] bg-gradient-to-b from-indigo-100 via-indigo-200 to-indigo-300 shadow-inner'
                          : 'bg-gradient-to-b from-white via-gray-50 to-gray-100 shadow-[inset_0_-6px_0_rgba(0,0,0,0.08)] hover:from-white hover:to-indigo-50/60'
                      }`}
                      style={{ width: `${whiteWidthPct}%` }}
                    >
                      {isMiddleC && (
                        <span
                          className={`mb-1 h-1.5 w-1.5 rounded-full ${
                            pressed ? 'bg-indigo-600' : 'bg-indigo-400'
                          }`}
                          title="Middle C (C4)"
                        />
                      )}
                      {label && (
                        <span
                          className={`text-[10px] font-semibold leading-none sm:text-[11px] ${
                            pressed ? 'text-indigo-800' : 'text-gray-500'
                          }`}
                        >
                          {label}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Black keys overlay */}
              {blackKeys.map(key => {
                const pressed = activeMidiSet.has(key.midi)
                const label = renderKeyLabel(key)
                const leftPct = (key.whiteIndex + 1) * whiteWidthPct - blackWidthPct / 2
                return (
                  <button
                    key={key.midi}
                    type="button"
                    onPointerDown={e => handleKeyPointerDown(e, key.midi)}
                    onPointerEnter={e => handleKeyPointerEnter(e, key.midi)}
                    onContextMenu={e => e.preventDefault()}
                    aria-label={key.noteName}
                    className={`absolute top-0 z-10 flex h-[61%] flex-col items-center justify-end rounded-b-md border border-black pb-2 transition-transform duration-75 ${
                      pressed
                        ? 'translate-y-[2px] bg-gradient-to-b from-indigo-700 via-indigo-800 to-indigo-900 shadow-inner'
                        : 'bg-gradient-to-b from-gray-700 via-gray-900 to-black shadow-[0_5px_8px_rgba(0,0,0,0.55),inset_0_-4px_0_rgba(255,255,255,0.08)] hover:from-gray-600 hover:to-gray-950'
                    }`}
                    style={{
                      left: `${leftPct}%`,
                      width: `${blackWidthPct}%`,
                    }}
                  >
                    {label && (
                      <span
                        className={`text-[9px] font-medium leading-none ${
                          pressed ? 'text-indigo-200' : 'text-gray-300/80'
                        }`}
                      >
                        {label}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-2 text-center text-[11px] text-gray-500 sm:hidden">
            {t.scrollHint}
          </div>
        </div>

        {/* Recording + Metronome row */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Recorder & Playback */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.recordTitle}</h2>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusBadge.cls}`}>
                  {statusBadge.text}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {t.notesCount}: <strong className="font-mono text-gray-900 dark:text-gray-100">{recordedNoteCount}</strong>
                </span>
                <span>
                  {t.durationLabel}:{' '}
                  <strong className="font-mono text-gray-900 dark:text-gray-100">
                    {formatDuration(recordedDurationMs)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleRecord}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  recording.status === 'recording'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/50'
                }`}
              >
                {recording.status === 'recording' ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    {t.stopRecordBtn}
                  </>
                ) : (
                  <>
                    <Circle className="h-3.5 w-3.5 fill-current" />
                    {t.recordBtn}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePlayRecording}
                disabled={recording.events.length === 0 || recording.status === 'recording'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {playbackSource === 'recording' ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    {t.stopPlayBtn}
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {t.playBtn}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleClearRecording}
                disabled={recording.events.length === 0 && recording.status !== 'recording'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.clearBtn}
              </button>

              <div className="ml-auto flex items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400">{t.tempoLabel}</span>
                {TEMPO_OPTIONS.map(speed => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => setTempoMultiplier(speed)}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition ${
                      tempoMultiplier === speed
                        ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    {speed}×
                  </button>
                ))}
              </div>
            </div>

            {playbackSource !== 'none' && (
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-[width] duration-75"
                  style={{ width: `${Math.round(playbackProgress * 100)}%` }}
                />
              </div>
            )}

            {recording.events.length === 0 && recording.status !== 'recording' && (
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{t.emptyRecordingHint}</p>
            )}

            {/* Recent notes strip */}
            <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
              <div className="mb-1.5 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>{t.recentTitle}</span>
                {recentNotes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRecentNotes([])}
                    className="text-[11px] text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  >
                    {t.clearRecent}
                  </button>
                )}
              </div>
              {recentNotes.length === 0 ? (
                <div className="text-[11px] text-gray-400 dark:text-gray-500">{t.recentEmpty}</div>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {recentNotes.map((midi, idx) => (
                    <span
                      key={`${midi}-${idx}`}
                      className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      {midiToNoteName(midi)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Built-in Practice Metronome */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Music className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.metronomeTitle}</h2>
              </div>
              <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {metro.bpm} {t.metroBpm}
              </span>
            </div>

            <div className="mb-3 flex items-center justify-center gap-2 py-1">
              {Array.from({ length: metro.beatsPerBar }).map((_, idx) => {
                const active = metro.running && metro.currentBeat === idx
                const isFirst = idx === 0
                return (
                  <span
                    key={idx}
                    className={`h-3.5 w-3.5 rounded-full transition-transform ${
                      active
                        ? isFirst
                          ? 'scale-125 bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.7)]'
                          : 'scale-110 bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]'
                        : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                  />
                )
              })}
            </div>

            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = setMetronomeBpm(metroRef.current, metroRef.current.bpm - 5)
                  metroRef.current = next
                  setMetro(next)
                }}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={MIN_METRONOME_BPM}
                max={MAX_METRONOME_BPM}
                value={metro.bpm}
                onChange={e => {
                  const next = setMetronomeBpm(metroRef.current, Number.parseInt(e.target.value, 10))
                  metroRef.current = next
                  setMetro(next)
                }}
                className="h-2 w-full cursor-pointer accent-indigo-600"
              />
              <button
                type="button"
                onClick={() => {
                  const next = setMetronomeBpm(metroRef.current, metroRef.current.bpm + 5)
                  metroRef.current = next
                  setMetro(next)
                }}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.metroTimeSig}</span>
              <div className="flex gap-1">
                {TIME_SIG_OPTIONS.map(beats => (
                  <button
                    key={beats}
                    type="button"
                    onClick={() => {
                      const next = setMetronomeBeatsPerBar(metroRef.current, beats)
                      metroRef.current = next
                      setMetro(next)
                    }}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition ${
                      metro.beatsPerBar === beats
                        ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    {beats}/4
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMetronome}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                metro.running
                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                  : 'bg-gray-900 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white'
              }`}
            >
              {metro.running ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5" />}
              {metro.running ? t.metroStop : t.metroStart}
            </button>
          </div>
        </div>

        {/* Built-in public domain melodies + keyboard shortcut guide */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-1 flex items-center gap-2">
              <ListMusic className="h-4 w-4 text-indigo-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.melodiesTitle}</h2>
            </div>
            <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">{t.melodiesSubtitle}</p>
            <div className="space-y-2">
              {DEMO_MELODIES.map(melody => {
                const meta = t.melodies[melody.id]
                const isPlaying = playbackSource === melody.id
                return (
                  <div
                    key={melody.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ${
                      isPlaying
                        ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/40'
                        : 'border-gray-200/80 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {meta.title}
                      </div>
                      <div className="truncate text-[11px] text-gray-500 dark:text-gray-400">
                        {meta.origin} · {melody.bpm} BPM
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlayDemo(melody)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        isPlaying
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : 'bg-white text-gray-800 shadow-sm ring-1 ring-gray-200 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:ring-gray-700'
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          {t.stopDemo}
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" />
                          {t.playDemo}
                        </>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">{t.shortcutTitle}</h2>
            <ul className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
              <li className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">{t.shortcutLower}</li>
              <li className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">{t.shortcutUpper}</li>
              <li className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">{t.shortcutSustain}</li>
              <li className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800/60">{t.shortcutOctave}</li>
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
