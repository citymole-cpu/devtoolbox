import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CENTER_TINE_INDEX,
  DEFAULT_BPM,
  DEFAULT_VOLUME,
  KALIMBA_KEYS,
  KALIMBA_MELODIES,
  KALIMBA_SCALES,
  KALIMBA_TONES,
  MAX_BPM,
  MIN_BPM,
  type KalimbaKeyId,
  type KalimbaLabelMode,
  type KalimbaMelodyId,
  type KalimbaScaleId,
  type KalimbaTine,
  type KalimbaToneId,
  buildKalimbaLayout,
  buildKeyboardBindingMap,
  checkMelodyStep,
  clampBpm,
  clampVolume,
  formatFrequency,
  getKeyDef,
  getMelodyById,
  getMelodyDurationSeconds,
  getScaleDef,
  getScaleNotes,
  getTineIndexForStep,
  transposeKey,
} from '../../lib/virtualKalimba'
import {
  Music,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  keyLabel: string
  scaleLabel: string
  scales: Record<KalimbaScaleId, string>
  toneLabel: string
  tones: Record<KalimbaToneId, string>
  labelModeTitle: string
  labelModes: Record<KalimbaLabelMode, string>
  volumeLabel: string
  mute: string
  unmute: string
  stopBtn: string
  scaleFormulaLabel: string
  scaleNotesLabel: string
  nowPlaying: string
  noActiveNote: string
  kalimbaHint: string
  scrollHint: string
  markedLegend: string
  centerLegend: string
  melodyTitle: string
  melodyNames: Record<KalimbaMelodyId, string>
  bpmLabel: string
  durationLabel: string
  playDemo: string
  stopDemo: string
  loopLabel: string
  practiceMode: string
  practiceReset: string
  practiceDone: string
  practiceNext: string
  stepLabel: string
  chartTitle: string
  chartSubtitle: string
  colTine: string
  colNote: string
  colJianpu: string
  colSolfege: string
  colFreq: string
  colMidi: string
  colKey: string
  sideLeft: string
  sideCenter: string
  sideRight: string
  shortcutTitle: string
  shortcutLeft: string
  shortcutCenter: string
  shortcutRight: string
  shortcutTranspose: string
  shortcutStop: string
  audioUnsupported: string
  freqLabel: string
  midiLabel: string
  solfegeLabel: string
  jianpuLabel: string
  wrongNoteHint: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端 Web Audio 实时合成拨片金属音色与木箱共鸣，无外部音频加载、无网络请求、不写入 localStorage（仅本页内存运行）',
    keyLabel: '调性',
    scaleLabel: '调式音阶',
    scales: {
      major: '大调 (Major)',
      'natural-minor': '自然小调 (Minor)',
      dorian: '多利亚 (Dorian)',
      lydian: '利底亚 (Lydian)',
      mixolydian: '混合利底亚 (Mixolydian)',
      phrygian: '弗里几亚 (Phrygian)',
      'pentatonic-major': '五声大调 (Pentatonic)',
    },
    toneLabel: '音色',
    tones: {
      classic: '经典红木',
      crystal: '清澈水晶',
      warm: '温暖胡桃',
      musicbox: '八音盒',
    },
    labelModeTitle: '音条标注',
    labelModes: {
      note: '音名',
      jianpu: '简谱',
      solfege: '唱名',
      key: '键位',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stopBtn: '止音',
    scaleFormulaLabel: '音程公式',
    scaleNotesLabel: '音阶构成',
    nowPlaying: '当前拨响',
    noActiveNote: '点击、滑拨音条或按键盘开始演奏',
    kalimbaHint: '支持鼠标/触屏点击与左右滑拨刮奏（Glissando）',
    scrollHint: '窄屏可左右滑动查看全部 17 根音条',
    markedLegend: '标识音条（辅助识谱）',
    centerLegend: '中央基准低音',
    melodyTitle: '公版练习旋律',
    melodyNames: {
      'c-major-scale': '大调音阶上下行',
      twinkle: '小星星',
      'ode-to-joy': '欢乐颂',
      'frere-jacques': '两只老虎（高八度适配）',
      'jingle-bells': '铃儿响叮当',
    },
    bpmLabel: '速度 BPM',
    durationLabel: '约',
    playDemo: '试听旋律',
    stopDemo: '停止试听',
    loopLabel: '循环',
    practiceMode: '跟弹模式',
    practiceReset: '重置进度',
    practiceDone: '恭喜！整首旋律已完成跟弹，可继续或切换曲目。',
    practiceNext: '请拨响下一音',
    stepLabel: '进度',
    chartTitle: '17 音音条对照表',
    chartSubtitle: '按琴身从左到右排列，点击任意行可试听',
    colTine: '音条',
    colNote: '音名',
    colJianpu: '简谱',
    colSolfege: '唱名',
    colFreq: '频率',
    colMidi: 'MIDI',
    colKey: '键位',
    sideLeft: '左',
    sideCenter: '中',
    sideRight: '右',
    shortcutTitle: '键盘映射',
    shortcutLeft: '左侧 8 音：1 2 3 4 / Q W E R',
    shortcutCenter: '中央低音：T',
    shortcutRight: '右侧 8 音：Y U I O / 7 8 9 0',
    shortcutTranspose: '升降调：[ / ]',
    shortcutStop: '全部止音：Esc',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法合成声音，但仍可查看音高对照与跟弹提示。',
    freqLabel: '频率',
    midiLabel: 'MIDI',
    solfegeLabel: '唱名',
    jianpuLabel: '简谱',
    wrongNoteHint: '音条不同，请点击高亮的目标音条',
  },
  'en-US': {
    privacyNote: 'Pure client-side Web Audio synthesis for plucked steel tines and wood resonance. Zero external audio, zero network requests, and zero localStorage writes.',
    keyLabel: 'Key',
    scaleLabel: 'Scale / Mode',
    scales: {
      major: 'Major (Ionian)',
      'natural-minor': 'Natural Minor (Aeolian)',
      dorian: 'Dorian',
      lydian: 'Lydian',
      mixolydian: 'Mixolydian',
      phrygian: 'Phrygian',
      'pentatonic-major': 'Major Pentatonic',
    },
    toneLabel: 'Tone',
    tones: {
      classic: 'Classic Mahogany',
      crystal: 'Crystal Clear',
      warm: 'Warm Walnut',
      musicbox: 'Music Box',
    },
    labelModeTitle: 'Tine Labels',
    labelModes: {
      note: 'Notes',
      jianpu: 'Numbers',
      solfege: 'Solfège',
      key: 'Keys',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stopBtn: 'Stop',
    scaleFormulaLabel: 'Intervals',
    scaleNotesLabel: 'Scale Notes',
    nowPlaying: 'Last Plucked',
    noActiveNote: 'Click, drag across tines, or use keyboard keys to play',
    kalimbaHint: 'Supports tap/click and drag-glissando across tines',
    scrollHint: 'Scroll horizontally on narrow screens to view all 17 tines',
    markedLegend: 'Marked guide tines',
    centerLegend: 'Center lowest tine',
    melodyTitle: 'Public-Domain Practice Melodies',
    melodyNames: {
      'c-major-scale': 'Major Scale (Up & Down)',
      twinkle: 'Twinkle Twinkle Little Star',
      'ode-to-joy': 'Ode to Joy',
      'frere-jacques': 'Frère Jacques (Octave Up)',
      'jingle-bells': 'Jingle Bells',
    },
    bpmLabel: 'Tempo BPM',
    durationLabel: '~',
    playDemo: 'Play Demo',
    stopDemo: 'Stop Demo',
    loopLabel: 'Loop',
    practiceMode: 'Follow Guide',
    practiceReset: 'Reset',
    practiceDone: 'Great job! You completed the melody.',
    practiceNext: 'Pluck next',
    stepLabel: 'Progress',
    chartTitle: '17-Key Tine Reference Chart',
    chartSubtitle: 'Ordered left-to-right; click any row to audition',
    colTine: 'Tine',
    colNote: 'Note',
    colJianpu: 'Num',
    colSolfege: 'Solfège',
    colFreq: 'Frequency',
    colMidi: 'MIDI',
    colKey: 'Key',
    sideLeft: 'L',
    sideCenter: 'C',
    sideRight: 'R',
    shortcutTitle: 'Keyboard Mapping',
    shortcutLeft: 'Left 8 tines: 1 2 3 4 / Q W E R',
    shortcutCenter: 'Center tine: T',
    shortcutRight: 'Right 8 tines: Y U I O / 7 8 9 0',
    shortcutTranspose: 'Transpose key: [ / ]',
    shortcutStop: 'Mute ringing: Esc',
    audioUnsupported: 'Web Audio API is unavailable in this browser. Pitch references and visual guides still work.',
    freqLabel: 'Freq',
    midiLabel: 'MIDI',
    solfegeLabel: 'Solfège',
    jianpuLabel: 'Number',
    wrongNoteHint: 'Try the highlighted target tine',
  },
  'ja-JP': {
    privacyNote: 'Web Audio API による純フロントエンド合成（金属タイン＆木胴共鳴）。外部音源・通信・localStorage 保存はありません。',
    keyLabel: 'キー（調）',
    scaleLabel: 'スケール / 旋法',
    scales: {
      major: 'メジャー (Major)',
      'natural-minor': 'ナチュラルマイナー (Minor)',
      dorian: 'ドリアン (Dorian)',
      lydian: 'リディアン (Lydian)',
      mixolydian: 'ミクソリディアン (Mixolydian)',
      phrygian: 'フリジアン (Phrygian)',
      'pentatonic-major': 'メジャーペンタトニック',
    },
    toneLabel: '音色',
    tones: {
      classic: 'クラシック・マホガニー',
      crystal: 'クリスタル・クリア',
      warm: 'ウォーム・ウォルナット',
      musicbox: 'オルゴール',
    },
    labelModeTitle: 'タイン表記',
    labelModes: {
      note: '音名',
      jianpu: '数字譜',
      solfege: '階名',
      key: 'キー',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: '解除',
    stopBtn: '止音',
    scaleFormulaLabel: '音程公式',
    scaleNotesLabel: '構成音',
    nowPlaying: '直近の発音',
    noActiveNote: 'タインをクリック・スライド、またはキーボードで演奏できます',
    kalimbaHint: 'タップ・クリックおよびドラッグのグリッサンド演奏に対応',
    scrollHint: '画面が狭い場合は左右にスクロールして全 17 本を表示できます',
    markedLegend: 'ガイド刻印タイン',
    centerLegend: '中央の最低音タイン',
    melodyTitle: 'パブリックドメイン練習曲',
    melodyNames: {
      'c-major-scale': 'メジャースケール（往復）',
      twinkle: 'きらきら星',
      'ode-to-joy': '歓喜の歌',
      'frere-jacques': 'フレール・ジャック（1オクターブ上）',
      'jingle-bells': 'ジングルベル',
    },
    bpmLabel: 'テンポ BPM',
    durationLabel: '約',
    playDemo: 'デモ再生',
    stopDemo: '停止',
    loopLabel: 'ループ',
    practiceMode: 'ガイド練習',
    practiceReset: 'リセット',
    practiceDone: 'おめでとうございます！最後まで演奏できました。',
    practiceNext: '次の音',
    stepLabel: '進捗',
    chartTitle: '17音タイン早見表',
    chartSubtitle: '左から右の物理配置順・行クリックで試聴できます',
    colTine: '番号',
    colNote: '音名',
    colJianpu: '数字',
    colSolfege: '階名',
    colFreq: '周波数',
    colMidi: 'MIDI',
    colKey: 'キー',
    sideLeft: '左',
    sideCenter: '中',
    sideRight: '右',
    shortcutTitle: 'キーボード割り当て',
    shortcutLeft: '左 8 本：1 2 3 4 / Q W E R',
    shortcutCenter: '中央：T',
    shortcutRight: '右 8 本：Y U I O / 7 8 9 0',
    shortcutTranspose: 'キー移調：[ / ]',
    shortcutStop: '全音停止：Esc',
    audioUnsupported: 'このブラウザは Web Audio API 非対応のため音が出ません。音高表とガイド表示は利用できます。',
    freqLabel: '周波数',
    midiLabel: 'MIDI',
    solfegeLabel: '階名',
    jianpuLabel: '数字',
    wrongNoteHint: 'ハイライトされているタインを弾いてみてください',
  },
}

interface ToneProfile {
  mainType: OscillatorType
  overtoneType: OscillatorType
  overtoneRatio: number
  overtoneGain: number
  overtoneDecay: number
  subRatio: number
  subGain: number
  decay: number
  attack: number
  filterFreq: number
  clickGain: number
}

const TONE_PROFILES: Record<KalimbaToneId, ToneProfile> = {
  classic: {
    mainType: 'sine',
    overtoneType: 'triangle',
    overtoneRatio: 2.98,
    overtoneGain: 0.22,
    overtoneDecay: 0.16,
    subRatio: 2.0,
    subGain: 0.12,
    decay: 2.25,
    attack: 0.004,
    filterFreq: 3200,
    clickGain: 0.16,
  },
  crystal: {
    mainType: 'sine',
    overtoneType: 'sine',
    overtoneRatio: 3.01,
    overtoneGain: 0.34,
    overtoneDecay: 0.52,
    subRatio: 2.0,
    subGain: 0.2,
    decay: 2.8,
    attack: 0.002,
    filterFreq: 6400,
    clickGain: 0.12,
  },
  warm: {
    mainType: 'triangle',
    overtoneType: 'sine',
    overtoneRatio: 2.0,
    overtoneGain: 0.16,
    overtoneDecay: 0.25,
    subRatio: 0.5,
    subGain: 0.08,
    decay: 1.95,
    attack: 0.008,
    filterFreq: 1650,
    clickGain: 0.1,
  },
  musicbox: {
    mainType: 'sine',
    overtoneType: 'sine',
    overtoneRatio: 3.98,
    overtoneGain: 0.28,
    overtoneDecay: 0.72,
    subRatio: 2.0,
    subGain: 0.14,
    decay: 3.1,
    attack: 0.0015,
    filterFreq: 7600,
    clickGain: 0.22,
  },
}

interface ActiveVoice {
  stop: () => void
}

function renderJianpu(digit: string, dots: number) {
  return (
    <span className="inline-flex flex-col items-center leading-none">
      {dots > 0 ? (
        <span className="mb-0.5 flex items-center gap-[2px]" aria-hidden="true">
          {Array.from({ length: dots }).map((_, idx) => (
            <span key={idx} className="h-[3px] w-[3px] rounded-full bg-current" />
          ))}
        </span>
      ) : (
        <span className="mb-0.5 h-[3px]" aria-hidden="true" />
      )}
      <span>{digit}</span>
    </span>
  )
}

export default function VirtualKalimba() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  const [keyId, setKeyId] = useState<KalimbaKeyId>('C')
  const [scaleId, setScaleId] = useState<KalimbaScaleId>('major')
  const [toneId, setToneId] = useState<KalimbaToneId>('classic')
  const [labelMode, setLabelMode] = useState<KalimbaLabelMode>('jianpu')
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)

  const [activeTines, setActiveTines] = useState<Set<number>>(() => new Set())
  const [lastTine, setLastTine] = useState<KalimbaTine | null>(null)
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  // Practice & demo playback
  const [melodyId, setMelodyId] = useState<KalimbaMelodyId>('twinkle')
  const [bpm, setBpm] = useState<number>(DEFAULT_BPM)
  const [loopDemo, setLoopDemo] = useState<boolean>(false)
  const [isDemoPlaying, setIsDemoPlaying] = useState<boolean>(false)
  const [demoNoteIndex, setDemoNoteIndex] = useState<number>(-1)
  const [practiceEnabled, setPracticeEnabled] = useState<boolean>(false)
  const [practiceStep, setPracticeStep] = useState<number>(0)
  const [practiceCompleted, setPracticeCompleted] = useState<boolean>(false)
  const [wrongFlash, setWrongFlash] = useState<boolean>(false)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const activeVoicesRef = useRef<Set<ActiveVoice>>(new Set())
  const activeTimersRef = useRef<Map<number, number>>(new Map())
  const demoTimerRef = useRef<number | null>(null)
  const wrongTimerRef = useRef<number | null>(null)
  const isPointerDownRef = useRef<boolean>(false)
  const lastGlissandoTineRef = useRef<number | null>(null)
  const pressedKeysRef = useRef<Set<string>>(new Set())

  const layout = useMemo(() => buildKalimbaLayout(keyId, scaleId), [keyId, scaleId])
  const keyboardMap = useMemo(() => buildKeyboardBindingMap(), [])
  const currentKeyDef = useMemo(() => getKeyDef(keyId) ?? KALIMBA_KEYS[5], [keyId])
  const currentScaleDef = useMemo(() => getScaleDef(scaleId) ?? KALIMBA_SCALES[0], [scaleId])
  const scaleNotes = useMemo(() => getScaleNotes(keyId, scaleId), [keyId, scaleId])
  const currentMelody = useMemo(() => getMelodyById(melodyId) ?? KALIMBA_MELODIES[0], [melodyId])
  const melodyDurationSec = useMemo(() => getMelodyDurationSeconds(melodyId, bpm), [melodyId, bpm])

  const practiceTargetTineIndex = useMemo(() => {
    if (!practiceEnabled || practiceCompleted) return null
    const note = currentMelody.notes[practiceStep]
    if (!note) return null
    return getTineIndexForStep(note.stepIndex)
  }, [practiceEnabled, practiceCompleted, currentMelody, practiceStep])

  const demoTargetTineIndex = useMemo(() => {
    if (!isDemoPlaying || demoNoteIndex < 0) return null
    const note = currentMelody.notes[demoNoteIndex]
    if (!note) return null
    return getTineIndexForStep(note.stepIndex)
  }, [isDemoPlaying, demoNoteIndex, currentMelody])

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current) {
      try {
        const ctx = new AudioCtx()
        const master = ctx.createGain()
        master.gain.value = muted ? 0 : clampVolume(volume)
        master.connect(ctx.destination)
        audioCtxRef.current = ctx
        masterGainRef.current = master
      } catch {
        setAudioSupported(false)
        return null
      }
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [muted, volume])

  useEffect(() => {
    const master = masterGainRef.current
    const ctx = audioCtxRef.current
    if (master && ctx) {
      const target = muted ? 0 : clampVolume(volume)
      try {
        master.gain.setTargetAtTime(target, ctx.currentTime, 0.015)
      } catch {
        master.gain.value = target
      }
    }
  }, [volume, muted])

  const stopAllVoices = useCallback(() => {
    activeVoicesRef.current.forEach((voice) => {
      try {
        voice.stop()
      } catch {
        // ignore already-stopped nodes
      }
    })
    activeVoicesRef.current.clear()
    activeTimersRef.current.forEach((timerId) => window.clearTimeout(timerId))
    activeTimersRef.current.clear()
    setActiveTines(new Set())
  }, [])

  const stopDemo = useCallback(() => {
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current)
      demoTimerRef.current = null
    }
    setIsDemoPlaying(false)
    setDemoNoteIndex(-1)
  }, [])

  const triggerSound = useCallback(
    (frequency: number, tineTone: KalimbaToneId) => {
      if (!Number.isFinite(frequency) || frequency <= 0) return
      const ctx = ensureAudioContext()
      const master = masterGainRef.current
      if (!ctx || !master) return

      const profile = TONE_PROFILES[tineTone] ?? TONE_PROFILES.classic
      const now = ctx.currentTime
      const decayEnd = now + profile.decay + 0.05

      const voiceGain = ctx.createGain()
      voiceGain.gain.setValueAtTime(0.0001, now)
      voiceGain.gain.linearRampToValueAtTime(0.55, now + profile.attack)
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + profile.decay)

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(10000, profile.filterFreq + frequency * 1.1), now)
      filter.Q.setValueAtTime(0.9, now)

      voiceGain.connect(filter)
      filter.connect(master)

      const nodesToStop: OscillatorNode[] = []

      // Primary tine fundamental
      const mainOsc = ctx.createOscillator()
      mainOsc.type = profile.mainType
      mainOsc.frequency.setValueAtTime(frequency, now)
      mainOsc.connect(voiceGain)
      mainOsc.start(now)
      mainOsc.stop(decayEnd)
      nodesToStop.push(mainOsc)

      // Subtle body harmonic / second partial
      const subOsc = ctx.createOscillator()
      const subGain = ctx.createGain()
      subOsc.type = 'sine'
      subOsc.frequency.setValueAtTime(frequency * profile.subRatio, now)
      subGain.gain.setValueAtTime(profile.subGain, now)
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + profile.decay * 0.45)
      subOsc.connect(subGain)
      subGain.connect(voiceGain)
      subOsc.start(now)
      subOsc.stop(decayEnd)
      nodesToStop.push(subOsc)

      // Metallic tine overtone transient (gives kalimba its signature bell-like pluck)
      const overOsc = ctx.createOscillator()
      const overGain = ctx.createGain()
      overOsc.type = profile.overtoneType
      overOsc.frequency.setValueAtTime(frequency * profile.overtoneRatio, now)
      overGain.gain.setValueAtTime(profile.overtoneGain, now)
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + profile.overtoneDecay)
      overOsc.connect(overGain)
      overGain.connect(voiceGain)
      overOsc.start(now)
      overOsc.stop(now + profile.overtoneDecay + 0.05)
      nodesToStop.push(overOsc)

      // Short thumbnail pluck click transient
      const clickOsc = ctx.createOscillator()
      const clickGain = ctx.createGain()
      clickOsc.type = 'triangle'
      clickOsc.frequency.setValueAtTime(Math.max(900, frequency * 4.5), now)
      clickOsc.frequency.exponentialRampToValueAtTime(Math.max(240, frequency), now + 0.014)
      clickGain.gain.setValueAtTime(profile.clickGain, now)
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022)
      clickOsc.connect(clickGain)
      clickGain.connect(filter)
      clickOsc.start(now)
      clickOsc.stop(now + 0.03)
      nodesToStop.push(clickOsc)

      const voice: ActiveVoice = {
        stop: () => {
          const stopAt = ctx.currentTime
          try {
            voiceGain.gain.cancelScheduledValues(stopAt)
            voiceGain.gain.setValueAtTime(Math.max(0.0001, voiceGain.gain.value), stopAt)
            voiceGain.gain.exponentialRampToValueAtTime(0.0001, stopAt + 0.03)
          } catch {
            // ignore
          }
          nodesToStop.forEach((osc) => {
            try {
              osc.stop(stopAt + 0.04)
            } catch {
              // ignore
            }
          })
        },
      }

      activeVoicesRef.current.add(voice)
      mainOsc.onended = () => {
        activeVoicesRef.current.delete(voice)
        try {
          voiceGain.disconnect()
          filter.disconnect()
        } catch {
          // ignore
        }
      }
    },
    [ensureAudioContext],
  )

  const pluckTine = useCallback(
    (tineIndex: number, fromUser: boolean = true) => {
      const tine = layout[tineIndex]
      if (!tine) return

      triggerSound(tine.frequency, toneId)
      setLastTine(tine)

      setActiveTines((prev) => {
        const next = new Set(prev)
        next.add(tineIndex)
        return next
      })
      const existingTimer = activeTimersRef.current.get(tineIndex)
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer)
      }
      const timerId = window.setTimeout(() => {
        setActiveTines((prev) => {
          if (!prev.has(tineIndex)) return prev
          const next = new Set(prev)
          next.delete(tineIndex)
          return next
        })
        activeTimersRef.current.delete(tineIndex)
      }, 360)
      activeTimersRef.current.set(tineIndex, timerId)

      if (fromUser && practiceEnabled && !practiceCompleted) {
        const res = checkMelodyStep(melodyId, practiceStep, tineIndex)
        if (res.valid) {
          if (res.matched) {
            setWrongFlash(false)
            if (res.completed) {
              setPracticeCompleted(true)
              setPracticeStep(0)
            } else {
              setPracticeStep(res.nextStepIndex)
            }
          } else {
            setWrongFlash(true)
            if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current)
            wrongTimerRef.current = window.setTimeout(() => setWrongFlash(false), 380)
          }
        }
      }
    },
    [layout, triggerSound, toneId, practiceEnabled, practiceCompleted, melodyId, practiceStep],
  )

  // Demo playback scheduler
  const startDemo = useCallback(() => {
    stopDemo()
    const melody = getMelodyById(melodyId)
    if (!melody || melody.notes.length === 0) return

    setIsDemoPlaying(true)
    const safeBpm = clampBpm(bpm)
    const beatMs = (60 / safeBpm) * 1000
    let idx = 0

    const playNext = () => {
      const note = melody.notes[idx]
      if (!note) {
        if (loopDemo) {
          idx = 0
          demoTimerRef.current = window.setTimeout(playNext, beatMs * 0.5)
        } else {
          setIsDemoPlaying(false)
          setDemoNoteIndex(-1)
        }
        return
      }
      setDemoNoteIndex(idx)
      const tineIdx = getTineIndexForStep(note.stepIndex)
      if (tineIdx !== null) {
        pluckTine(tineIdx, false)
      }
      const waitMs = Math.max(80, note.beats * beatMs)
      idx += 1
      if (idx >= melody.notes.length && !loopDemo) {
        demoTimerRef.current = window.setTimeout(() => {
          setIsDemoPlaying(false)
          setDemoNoteIndex(-1)
        }, waitMs)
      } else {
        demoTimerRef.current = window.setTimeout(playNext, waitMs)
      }
    }

    playNext()
  }, [melodyId, bpm, loopDemo, stopDemo, pluckTine])

  // Clear demo/audio on unmount
  useEffect(() => {
    return () => {
      stopDemo()
      stopAllVoices()
      if (wrongTimerRef.current !== null) window.clearTimeout(wrongTimerRef.current)
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopDemo, stopAllVoices])

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (e.key === 'Escape') {
        e.preventDefault()
        stopDemo()
        stopAllVoices()
        return
      }
      if (e.key === '[') {
        e.preventDefault()
        setKeyId((prev) => transposeKey(prev, -1))
        return
      }
      if (e.key === ']') {
        e.preventDefault()
        setKeyId((prev) => transposeKey(prev, 1))
        return
      }

      const code = e.key.toLowerCase()
      if (pressedKeysRef.current.has(code)) return
      const tineIndex = keyboardMap[code]
      if (tineIndex !== undefined) {
        e.preventDefault()
        pressedKeysRef.current.add(code)
        pluckTine(tineIndex, true)
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase())
    }

    const onBlur = () => {
      pressedKeysRef.current.clear()
      isPointerDownRef.current = false
      lastGlissandoTineRef.current = null
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [keyboardMap, pluckTine, stopDemo, stopAllVoices])

  // Pointer release global listener for glissando
  useEffect(() => {
    const endPointer = () => {
      isPointerDownRef.current = false
      lastGlissandoTineRef.current = null
    }
    window.addEventListener('pointerup', endPointer)
    window.addEventListener('pointercancel', endPointer)
    return () => {
      window.removeEventListener('pointerup', endPointer)
      window.removeEventListener('pointercancel', endPointer)
    }
  }, [])

  const handleMelodyChange = (nextId: KalimbaMelodyId) => {
    stopDemo()
    setMelodyId(nextId)
    const def = getMelodyById(nextId)
    if (def) setBpm(def.defaultBpm)
    setPracticeStep(0)
    setPracticeCompleted(false)
    setWrongFlash(false)
  }

  const handlePracticeToggle = () => {
    stopDemo()
    setPracticeEnabled((prev) => {
      const next = !prev
      if (next) {
        setPracticeStep(0)
        setPracticeCompleted(false)
        setWrongFlash(false)
      }
      return next
    })
  }

  const handleResetPractice = () => {
    setPracticeStep(0)
    setPracticeCompleted(false)
    setWrongFlash(false)
  }

  const handleTinePointerDown = (tineIndex: number, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    isPointerDownRef.current = true
    lastGlissandoTineRef.current = tineIndex
    pluckTine(tineIndex, true)
  }

  const handleTinePointerEnter = (tineIndex: number) => {
    if (!isPointerDownRef.current) return
    if (lastGlissandoTineRef.current === tineIndex) return
    lastGlissandoTineRef.current = tineIndex
    pluckTine(tineIndex, true)
  }

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return
    // Enables smooth touch-drag glissando across tines
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const tineAttr = el?.closest('[data-tine-index]')?.getAttribute('data-tine-index')
    if (tineAttr === null || tineAttr === undefined) return
    const idx = Number.parseInt(tineAttr, 10)
    if (Number.isInteger(idx) && idx !== lastGlissandoTineRef.current) {
      lastGlissandoTineRef.current = idx
      pluckTine(idx, true)
    }
  }

  const getPrimaryLabel = (tine: KalimbaTine) => {
    if (labelMode === 'note') return tine.noteName
    if (labelMode === 'jianpu') return renderJianpu(tine.jianpuDigit, tine.jianpuDots)
    if (labelMode === 'solfege') return tine.solfege
    return tine.keyLabel
  }

  const getSecondaryLabel = (tine: KalimbaTine) => {
    if (labelMode === 'note') return renderJianpu(tine.jianpuDigit, tine.jianpuDots)
    if (labelMode === 'jianpu') return tine.noteName
    if (labelMode === 'solfege') return tine.noteName
    return tine.noteName
  }

  const practiceTargetTine =
    practiceTargetTineIndex !== null ? layout[practiceTargetTineIndex] ?? null : null

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {!audioSupported && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {/* Key selector */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.keyLabel} ({currentKeyDef.label} {currentScaleDef.id === 'major' ? 'Maj' : ''})
              </span>
              <select
                value={keyId}
                onChange={(e) => setKeyId(e.target.value as KalimbaKeyId)}
                className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {KALIMBA_KEYS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label} ({k.semitoneOffset >= 0 ? `+${k.semitoneOffset}` : k.semitoneOffset})
                  </option>
                ))}
              </select>
            </label>

            {/* Scale / mode selector */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.scaleLabel}
              </span>
              <select
                value={scaleId}
                onChange={(e) => setScaleId(e.target.value as KalimbaScaleId)}
                className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {KALIMBA_SCALES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t.scales[s.id]}
                  </option>
                ))}
              </select>
            </label>

            {/* Tone selector */}
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.toneLabel}
              </span>
              <select
                value={toneId}
                onChange={(e) => setToneId(e.target.value as KalimbaToneId)}
                className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {KALIMBA_TONES.map((tid) => (
                  <option key={tid} value={tid}>
                    {t.tones[tid]}
                  </option>
                ))}
              </select>
            </label>

            {/* Volume + mute + stop */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.volumeLabel} ({muted ? '0%' : `${Math.round(volume * 100)}%`})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  title={muted ? t.unmute : t.mute}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-gray-50 text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-rose-500" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const next = clampVolume(Number.parseFloat(e.target.value))
                    setVolume(next)
                    if (muted && next > 0) setMuted(false)
                  }}
                  aria-label={t.volumeLabel}
                  className="w-full accent-amber-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    stopDemo()
                    stopAllVoices()
                  }}
                  title={t.stopBtn}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <Square className="h-3 w-3" />
                  {t.stopBtn}
                </button>
              </div>
            </div>
          </div>

          {/* Label mode + scale formula bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.labelModeTitle}:
              </span>
              {(['jianpu', 'note', 'solfege', 'key'] as KalimbaLabelMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setLabelMode(mode)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    labelMode === mode
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  {t.labelModes[mode]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
              <span>
                {t.scaleFormulaLabel}:{' '}
                <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-800 dark:bg-gray-800 dark:text-gray-200">
                  {currentScaleDef.formula}
                </code>
              </span>
              <span className="hidden sm:inline">•</span>
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-0.5">{t.scaleNotesLabel}:</span>
                {scaleNotes.map((n, i) => (
                  <span
                    key={`${n}-${i}`}
                    className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Now playing status readout */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Music className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {t.nowPlaying}
              </div>
              {lastTine ? (
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-lg font-bold text-gray-900 dark:text-gray-100">
                    {lastTine.noteName}
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-300">
                    {t.jianpuLabel}: <strong className="font-mono">{lastTine.jianpuText}</strong>
                  </span>
                  <span className="text-xs text-gray-600 dark:text-gray-300">
                    {t.solfegeLabel}: <strong>{lastTine.solfege}</strong>
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t.freqLabel}: <strong className="font-mono">{formatFrequency(lastTine.frequency)}</strong>
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t.midiLabel}: <strong className="font-mono">{lastTine.midi}</strong>
                  </span>
                </div>
              ) : (
                <div className="text-sm text-gray-500 dark:text-gray-400">{t.noActiveNote}</div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/80" />
              {t.markedLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              {t.centerLegend}
            </span>
          </div>
        </div>

        {/* 17-Key Wooden Kalimba Instrument Body */}
        <div className="overflow-x-auto rounded-2xl border border-amber-900/20 bg-gradient-to-b from-amber-50 via-stone-100 to-amber-50 p-3 shadow-inner dark:border-amber-900/40 dark:from-stone-900 dark:via-stone-950 dark:to-stone-900 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-[11px] text-amber-900/70 dark:text-amber-200/70">
            <span>{t.kalimbaHint}</span>
            <span className="sm:hidden">{t.scrollHint}</span>
          </div>

          <div
            className="relative mx-auto min-w-[680px] max-w-[920px] select-none overflow-hidden rounded-[2rem] border-4 border-[#5c361c] bg-gradient-to-b from-[#9c6137] via-[#7f4b28] to-[#5a3217] px-5 pb-10 pt-5 shadow-[0_18px_40px_rgba(60,30,10,0.4)] touch-none"
            onPointerMove={handleBoardPointerMove}
          >
            {/* Subtle wood grain texture overlays */}
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,220,180,0.08) 0px, rgba(255,220,180,0.08) 2px, transparent 2px, transparent 14px), repeating-linear-gradient(0deg, rgba(20,8,0,0.08) 0px, rgba(20,8,0,0.08) 1px, transparent 1px, transparent 9px)',
              }}
            />

            {/* Top decorative brand-free wood crest */}
            <div className="relative z-10 mb-3 flex items-center justify-between px-2 text-[11px] font-medium tracking-widest text-amber-100/65 uppercase">
              <span>{currentKeyDef.label} · 17-KEY</span>
              <span>{t.scales[scaleId].split(' ')[0]}</span>
            </div>

            {/* Metallic upper bridge / saddle bar */}
            <div className="relative z-10 mx-1 h-4 rounded-t-md border-b-2 border-[#3c210e] bg-gradient-to-b from-[#e9ecef] via-[#b8c0c8] to-[#6d757d] shadow-md">
              {/* Mounting screws */}
              <div className="flex h-full items-center justify-between px-3">
                {[0, 1, 2, 3, 4].map((s) => (
                  <span
                    key={s}
                    className="h-2 w-2 rounded-full border border-gray-600 bg-gray-300 shadow-inner"
                  />
                ))}
              </div>
            </div>

            {/* Wooden pressure spacer bar */}
            <div className="relative z-10 mx-2 h-2.5 rounded-b-sm bg-gradient-to-b from-[#402310] to-[#61381c] shadow-inner" />

            {/* Sound hole positioned behind the tines */}
            <div
              className="pointer-events-none absolute left-1/2 top-[60%] z-0 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-[6px] border-amber-200/35 bg-[#231208] shadow-[inset_0_10px_28px_rgba(0,0,0,0.9)]"
              aria-hidden="true"
            >
              <div className="absolute inset-2 rounded-full border border-amber-100/20" />
            </div>

            {/* 17 Graduated Metal Tines */}
            <div className="relative z-10 -mt-1 flex items-start justify-center gap-[5px] px-1 pt-0.5 sm:gap-[7px]">
              {layout.map((tine) => {
                const isActive = activeTines.has(tine.tineIndex)
                const isTarget =
                  practiceTargetTineIndex === tine.tineIndex ||
                  demoTargetTineIndex === tine.tineIndex
                const isCenter = tine.tineIndex === CENTER_TINE_INDEX
                const heightPx = Math.round(140 + tine.lengthFactor * 165)

                return (
                  <button
                    key={tine.tineIndex}
                    type="button"
                    data-tine-index={tine.tineIndex}
                    onPointerDown={(e) => handleTinePointerDown(tine.tineIndex, e)}
                    onPointerEnter={() => handleTinePointerEnter(tine.tineIndex)}
                    aria-label={`${tine.noteName} (${tine.jianpuText})`}
                    style={{ height: `${heightPx}px` }}
                    className={`group relative flex flex-1 flex-col items-center justify-end rounded-b-[9px] border pb-2.5 pt-2 transition-transform duration-100 focus:outline-none ${
                      isActive
                        ? 'translate-y-[3px] scale-x-[1.03] border-amber-200 bg-gradient-to-b from-amber-100 via-amber-200 to-amber-300 text-amber-950 shadow-[0_0_18px_rgba(251,191,36,0.95)]'
                        : isTarget
                          ? wrongFlash && practiceTargetTineIndex === tine.tineIndex
                            ? 'animate-pulse border-rose-400 bg-gradient-to-b from-rose-100 via-rose-200 to-rose-300 text-rose-950 shadow-[0_0_16px_rgba(244,63,94,0.85)]'
                            : 'border-sky-300 bg-gradient-to-b from-sky-100 via-sky-200 to-sky-300 text-sky-950 shadow-[0_0_18px_rgba(56,189,248,0.9)]'
                          : tine.isMarked
                            ? 'border-emerald-200/80 bg-gradient-to-b from-[#d8e6df] via-[#b8d4c8] to-[#98bfb0] text-emerald-950 shadow-[0_6px_12px_rgba(0,0,0,0.38)] hover:brightness-105'
                            : isCenter
                              ? 'border-amber-200/90 bg-gradient-to-b from-[#f5ede0] via-[#e4d2b4] to-[#cfa974] text-amber-950 shadow-[0_6px_12px_rgba(0,0,0,0.42)] hover:brightness-105'
                              : 'border-slate-300/80 bg-gradient-to-b from-[#f1f5f9] via-[#cbd5e1] to-[#94a3b8] text-slate-900 shadow-[0_6px_12px_rgba(0,0,0,0.38)] hover:brightness-105'
                    }`}
                  >
                    {/* Gloss highlight along steel tine */}
                    <span
                      className="pointer-events-none absolute inset-y-0 left-[22%] w-[18%] bg-white/35"
                      aria-hidden="true"
                    />

                    {/* Subtle guide sticker stripe for marked tines */}
                    {tine.isMarked && !isActive && !isTarget && (
                      <span
                        className="pointer-events-none absolute top-7 h-5 w-full bg-emerald-600/20"
                        aria-hidden="true"
                      />
                    )}

                    {/* Keyboard shortcut badge near top of tine */}
                    <span className="relative z-10 mb-auto mt-1 rounded bg-black/10 px-1 py-0.5 font-mono text-[9px] font-semibold text-current opacity-80">
                      {tine.keyLabel}
                    </span>

                    {/* Primary & secondary engraved labels near pluck tip */}
                    <div className="relative z-10 flex flex-col items-center gap-0.5 leading-none">
                      <span className="font-mono text-xs font-extrabold sm:text-[13px]">
                        {getPrimaryLabel(tine)}
                      </span>
                      <span className="font-mono text-[9px] font-medium opacity-75">
                        {getSecondaryLabel(tine)}
                      </span>
                    </div>

                    {/* Active pulse ring */}
                    {isTarget && !isActive && (
                      <span
                        className="pointer-events-none absolute -bottom-2 h-1.5 w-4/5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,1)]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Public-Domain Practice Melodies Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="h-4 w-4 text-amber-500" />
              {t.melodyTitle}
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {currentMelody.notes.length} notes · {t.durationLabel}{' '}
              {melodyDurationSec.toFixed(1)}s
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <label className="md:col-span-4">
              <span className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.melodyTitle}
              </span>
              <select
                value={melodyId}
                onChange={(e) => handleMelodyChange(e.target.value as KalimbaMelodyId)}
                className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {KALIMBA_MELODIES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {t.melodyNames[m.id]}
                  </option>
                ))}
              </select>
            </label>

            <div className="md:col-span-3">
              <span className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.bpmLabel}: <strong className="font-mono">{bpm}</strong>
              </span>
              <input
                type="range"
                min={MIN_BPM}
                max={MAX_BPM}
                step={2}
                value={bpm}
                onChange={(e) => setBpm(clampBpm(Number.parseInt(e.target.value, 10)))}
                className="w-full accent-amber-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 md:col-span-5 md:justify-end">
              <button
                type="button"
                onClick={isDemoPlaying ? stopDemo : startDemo}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  isDemoPlaying
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-amber-600 text-white hover:bg-amber-700'
                }`}
              >
                {isDemoPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isDemoPlaying ? t.stopDemo : t.playDemo}
              </button>

              <button
                type="button"
                onClick={() => setLoopDemo((l) => !l)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                  loopDemo
                    ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-gray-300 bg-gray-50 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                {t.loopLabel}
              </button>

              <button
                type="button"
                onClick={handlePracticeToggle}
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  practiceEnabled
                    ? 'border-sky-500 bg-sky-600 text-white hover:bg-sky-700'
                    : 'border-gray-300 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {t.practiceMode}
              </button>

              {practiceEnabled && (
                <button
                  type="button"
                  onClick={handleResetPractice}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2.5 py-2 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.practiceReset}
                </button>
              )}
            </div>
          </div>

          {/* Follow-along progress banner */}
          {practiceEnabled && (
            <div
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                practiceCompleted
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : wrongFlash
                    ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
              }`}
            >
              {practiceCompleted ? (
                <span className="font-semibold">{t.practiceDone}</span>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {t.practiceNext}:{' '}
                    {practiceTargetTine && (
                      <strong className="font-mono text-sm">
                        {practiceTargetTine.jianpuText} ({practiceTargetTine.noteName} · Key{' '}
                        {practiceTargetTine.keyLabel})
                      </strong>
                    )}
                    {wrongFlash && <span className="ml-2 font-medium">— {t.wrongNoteHint}</span>}
                  </span>
                  <span className="font-mono">
                    {t.stepLabel}: {practiceStep + 1} / {currentMelody.notes.length}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Melody note strip */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {currentMelody.notes.map((n, idx) => {
              const tineIdx = getTineIndexForStep(n.stepIndex)
              const tine = tineIdx !== null ? layout[tineIdx] : null
              const isCurrentDemo = isDemoPlaying && demoNoteIndex === idx
              const isCurrentPractice = practiceEnabled && !practiceCompleted && practiceStep === idx
              const isPastPractice = practiceEnabled && (practiceCompleted || idx < practiceStep)
              return (
                <button
                  key={`${n.stepIndex}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (tineIdx !== null) pluckTine(tineIdx, false)
                  }}
                  className={`rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                    isCurrentDemo || isCurrentPractice
                      ? 'border-sky-500 bg-sky-600 font-bold text-white shadow-sm'
                      : isPastPractice
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                        : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-amber-400 hover:bg-amber-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-amber-950/40'
                  }`}
                >
                  {tine ? tine.jianpuText : n.stepIndex + 1}
                </button>
              )
            })}
          </div>
        </div>

        {/* Reference Chart + Shortcuts */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {t.chartTitle}
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.chartSubtitle}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    <th className="py-1.5 pr-2 font-medium">{t.colTine}</th>
                    <th className="py-1.5 px-2 font-medium">{t.colNote}</th>
                    <th className="py-1.5 px-2 font-medium">{t.colJianpu}</th>
                    <th className="py-1.5 px-2 font-medium">{t.colSolfege}</th>
                    <th className="py-1.5 px-2 font-medium">{t.colFreq}</th>
                    <th className="py-1.5 px-2 font-medium">{t.colMidi}</th>
                    <th className="py-1.5 pl-2 font-medium">{t.colKey}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                  {layout.map((tine) => {
                    const side =
                      tine.offsetFromCenter < 0
                        ? `${t.sideLeft}${Math.abs(tine.offsetFromCenter)}`
                        : tine.offsetFromCenter === 0
                          ? t.sideCenter
                          : `${t.sideRight}${tine.offsetFromCenter}`
                    return (
                      <tr
                        key={tine.tineIndex}
                        onClick={() => pluckTine(tine.tineIndex, true)}
                        className={`cursor-pointer transition hover:bg-amber-50/70 dark:hover:bg-amber-950/30 ${
                          activeTines.has(tine.tineIndex)
                            ? 'bg-amber-100/80 dark:bg-amber-950/50'
                            : tine.offsetFromCenter === 0
                              ? 'bg-amber-50/40 font-semibold dark:bg-amber-950/20'
                              : ''
                        }`}
                      >
                        <td className="py-1.5 pr-2 font-mono text-gray-600 dark:text-gray-400">
                          #{tine.tineIndex + 1} ({side})
                        </td>
                        <td className="py-1.5 px-2 font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {tine.noteName}
                        </td>
                        <td className="py-1.5 px-2 font-mono text-gray-700 dark:text-gray-300">
                          {tine.jianpuText}
                        </td>
                        <td className="py-1.5 px-2 text-gray-700 dark:text-gray-300">
                          {tine.solfege}
                        </td>
                        <td className="py-1.5 px-2 font-mono text-gray-600 dark:text-gray-400">
                          {formatFrequency(tine.frequency)}
                        </td>
                        <td className="py-1.5 px-2 font-mono text-gray-600 dark:text-gray-400">
                          {tine.midi}
                        </td>
                        <td className="py-1.5 pl-2">
                          <kbd className="rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                            {tine.keyLabel}
                          </kbd>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-gray-100">
              {t.shortcutTitle}
            </h2>
            <ul className="space-y-2 text-xs text-gray-600 dark:text-gray-300">
              <li className="rounded-lg bg-gray-50 px-3 py-2 font-mono dark:bg-gray-800/70">
                {t.shortcutLeft}
              </li>
              <li className="rounded-lg bg-amber-50 px-3 py-2 font-mono font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {t.shortcutCenter}
              </li>
              <li className="rounded-lg bg-gray-50 px-3 py-2 font-mono dark:bg-gray-800/70">
                {t.shortcutRight}
              </li>
              <li className="rounded-lg bg-gray-50 px-3 py-2 font-mono dark:bg-gray-800/70">
                {t.shortcutTranspose}
              </li>
              <li className="rounded-lg bg-gray-50 px-3 py-2 font-mono dark:bg-gray-800/70">
                {t.shortcutStop}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
