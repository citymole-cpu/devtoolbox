import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalPreference,
  DEFAULT_A4_HZ,
  MAX_A4_HZ,
  MAX_FREQ_HZ,
  MAX_MIDI,
  MIN_A4_HZ,
  MIN_FREQ_HZ,
  MIN_MIDI,
  NOTE_DISPLAY_FLAT,
  NOTE_DISPLAY_SHARP,
  QUICK_NOTE_PRESETS,
  REFERENCE_A4_PRESETS,
  SPEED_OF_SOUND_M_S,
  analyzeFrequency,
  buildOctaveTable,
  buildPianoTable,
  formatCents,
  formatFrequency,
  formatNoteName,
  formatWavelength,
  isValidMidiInteger,
  midiToFrequency,
  midiToNoteParts,
  noteNameToMidi,
  parseA4Input,
  parseFrequencyInput,
  parseMidiInput,
  pitchClassOctaveToMidi,
} from '../../lib/noteFrequencyCalculator'
import {
  Check,
  Copy,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

type SynthTone = 'sine' | 'triangle' | 'warm'
type TableMode = 'octave' | 'piano'

interface LocaleText {
  privacyNote: string
  a4Label: string
  a4Hint: string
  a4Error: string
  accidentalLabel: string
  sharpOption: string
  flatOption: string
  noteInputLabel: string
  noteInputPlaceholder: string
  noteError: string
  pitchClassLabel: string
  octaveLabel: string
  midiLabel: string
  midiError: string
  freqLabel: string
  freqError: string
  quickPresetsLabel: string
  shiftOctaveDown: string
  shiftSemiDown: string
  shiftSemiUp: string
  shiftOctaveUp: string
  resetBtn: string
  summaryTitle: string
  nearestNoteLabel: string
  exactMidiLabel: string
  exactFreqLabel: string
  periodLabel: string
  wavelengthLabel: string
  wavelengthAssumption: string
  centsLabel: string
  inTuneLabel: string
  sharpLabel: string
  flatLabel: string
  targetFreqLabel: string
  badgeAudible: string
  badgeOutAudible: string
  badgePiano: string
  badgeOutPiano: string
  badgeMidi: string
  badgeOutMidi: string
  copyFreq: string
  copySummary: string
  copied: string
  audioTitle: string
  toneLabel: string
  toneSine: string
  toneTriangle: string
  toneWarm: string
  volumeLabel: string
  mute: string
  unmute: string
  playOneShot: string
  startSustain: string
  stopSustain: string
  audioUnsupported: string
  tableTitle: string
  tableOctaveTab: (oct: number) => string
  tablePianoTab: string
  tableHint: string
  colNote: string
  colMidi: string
  colFreq: string
  colWavelength: string
  colPeriod: string
  colAction: string
  playRow: string
  formulaNote: string
  middleCTag: string
  a4Tag: string
  outOfMidiNote: string
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端实时计算与 Web Audio 合成试听；零网络请求、零持久化（不写入 localStorage）。',
    a4Label: '参考基准音 A4 (Hz)',
    a4Hint: `支持 ${MIN_A4_HZ}–${MAX_A4_HZ} Hz，默认 440 Hz`,
    a4Error: `请输入 ${MIN_A4_HZ}–${MAX_A4_HZ} 之间的有效频率`,
    accidentalLabel: '升降号拼写',
    sharpOption: '升号 (♯)',
    flatOption: '降号 (♭)',
    noteInputLabel: '音名（科学音高记号）',
    noteInputPlaceholder: '如 A4、C#4、Db4、C-1',
    noteError: '无效音名，支持 C-1 至 G9（例如 A4、C#4、Db4）',
    pitchClassLabel: '音级',
    octaveLabel: '八度',
    midiLabel: 'MIDI 编号',
    midiError: `请输入 ${MIN_MIDI}–${MAX_MIDI} 之间的整数`,
    freqLabel: '频率 (Hz)',
    freqError: `请输入 ${MIN_FREQ_HZ}–${MAX_FREQ_HZ} Hz 之间的有限正数`,
    quickPresetsLabel: '常用音高快捷跳转',
    shiftOctaveDown: '低八度',
    shiftSemiDown: '降半音',
    shiftSemiUp: '升半音',
    shiftOctaveUp: '高八度',
    resetBtn: '重置 A4',
    summaryTitle: '换算与声学分析',
    nearestNoteLabel: '最近音名',
    exactMidiLabel: '精确 MIDI',
    exactFreqLabel: '当前频率',
    periodLabel: '周期 (ms)',
    wavelengthLabel: '波长',
    wavelengthAssumption: `按常温干燥空气（约 20°C）声速 ${SPEED_OF_SOUND_M_S} m/s 估算`,
    centsLabel: '音分偏差 (cents)',
    inTuneLabel: '音准准确',
    sharpLabel: '偏高',
    flatLabel: '偏低',
    targetFreqLabel: '最近标准音频率',
    badgeAudible: '人耳可听 (20–20kHz)',
    badgeOutAudible: '超出常规人耳范围',
    badgePiano: '88 键钢琴音域',
    badgeOutPiano: '超出钢琴音域',
    badgeMidi: 'MIDI 0–127 内',
    badgeOutMidi: '超出 MIDI 0–127',
    copyFreq: '复制频率',
    copySummary: '复制摘要',
    copied: '已复制',
    audioTitle: 'Web Audio 试听',
    toneLabel: '音色',
    toneSine: '正弦波（纯净）',
    toneTriangle: '三角波（柔和）',
    toneWarm: '温暖复合波',
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    playOneShot: '试听短音',
    startSustain: '持续发声',
    stopSustain: '停止发声',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放试听音频。',
    tableTitle: '音高频率对照表',
    tableOctaveTab: oct => `当前八度 (${oct})`,
    tablePianoTab: '88 键钢琴 (A0–C8)',
    tableHint: '点击任意一行即可跳转并试听；所有数值随参考音 A4 实时重算。',
    colNote: '音名',
    colMidi: 'MIDI',
    colFreq: '频率 (Hz)',
    colWavelength: '波长 (343 m/s)',
    colPeriod: '周期 (ms)',
    colAction: '试听',
    playRow: '播放',
    formulaNote: '公式：十二平均律 f = A4 × 2^((MIDI − 69) / 12)，音分 = 1200 × log₂(f / f_ref)，波长 λ = 343 / f（假设声速 343 m/s）。',
    middleCTag: '中央 C',
    a4Tag: '基准音',
    outOfMidiNote: '超出 MIDI 范围',
  },
  'en-US': {
    privacyNote: 'Runs 100% in your browser with real-time Web Audio synthesis. Zero uploads, zero localStorage persistence.',
    a4Label: 'Reference A4 (Hz)',
    a4Hint: `${MIN_A4_HZ}–${MAX_A4_HZ} Hz (default 440 Hz)`,
    a4Error: `Enter a valid frequency between ${MIN_A4_HZ} and ${MAX_A4_HZ} Hz`,
    accidentalLabel: 'Accidental Spelling',
    sharpOption: 'Sharp (♯)',
    flatOption: 'Flat (♭)',
    noteInputLabel: 'Note Name (Scientific Pitch)',
    noteInputPlaceholder: 'e.g. A4, C#4, Db4, C-1',
    noteError: 'Invalid note name. Use C-1 through G9 (e.g. A4, C#4, Db4)',
    pitchClassLabel: 'Note',
    octaveLabel: 'Octave',
    midiLabel: 'MIDI Number',
    midiError: `Enter an integer between ${MIN_MIDI} and ${MAX_MIDI}`,
    freqLabel: 'Frequency (Hz)',
    freqError: `Enter a finite number between ${MIN_FREQ_HZ} and ${MAX_FREQ_HZ} Hz`,
    quickPresetsLabel: 'Quick Note Presets',
    shiftOctaveDown: '−1 Oct',
    shiftSemiDown: '−1 Semi',
    shiftSemiUp: '+1 Semi',
    shiftOctaveUp: '+1 Oct',
    resetBtn: 'Reset A4',
    summaryTitle: 'Conversion & Acoustic Analysis',
    nearestNoteLabel: 'Nearest Note',
    exactMidiLabel: 'Exact MIDI',
    exactFreqLabel: 'Frequency',
    periodLabel: 'Period (ms)',
    wavelengthLabel: 'Wavelength',
    wavelengthAssumption: `Assumes speed of sound = ${SPEED_OF_SOUND_M_S} m/s (~20°C dry air)`,
    centsLabel: 'Cents Deviation',
    inTuneLabel: 'In tune',
    sharpLabel: 'Sharp',
    flatLabel: 'Flat',
    targetFreqLabel: 'Target pitch',
    badgeAudible: 'Audible (20–20kHz)',
    badgeOutAudible: 'Outside audible range',
    badgePiano: '88-key piano range',
    badgeOutPiano: 'Outside piano range',
    badgeMidi: 'MIDI 0–127',
    badgeOutMidi: 'Outside MIDI 0–127',
    copyFreq: 'Copy Hz',
    copySummary: 'Copy Summary',
    copied: 'Copied',
    audioTitle: 'Web Audio Preview',
    toneLabel: 'Waveform',
    toneSine: 'Sine (Pure)',
    toneTriangle: 'Triangle (Soft)',
    toneWarm: 'Warm Harmonic',
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    playOneShot: 'Play Tone',
    startSustain: 'Sustain',
    stopSustain: 'Stop',
    audioUnsupported: 'Web Audio API is unavailable in this browser.',
    tableTitle: 'Pitch Frequency Reference Table',
    tableOctaveTab: oct => `Octave ${oct}`,
    tablePianoTab: '88-Key Piano (A0–C8)',
    tableHint: 'Click any row to load and audition it. Values update dynamically with A4.',
    colNote: 'Note',
    colMidi: 'MIDI',
    colFreq: 'Frequency (Hz)',
    colWavelength: 'Wavelength (343 m/s)',
    colPeriod: 'Period (ms)',
    colAction: 'Play',
    playRow: 'Play',
    formulaNote: '12-TET: f = A4 × 2^((MIDI − 69) / 12) · cents = 1200 × log₂(f / f_ref) · λ = 343 / f (assumes 343 m/s speed of sound).',
    middleCTag: 'Middle C',
    a4Tag: 'Ref A4',
    outOfMidiNote: 'Out of MIDI range',
  },
  'ja-JP': {
    privacyNote: 'ブラウザ完結のリアルタイム計算＆Web Audio 試聴。通信・localStorage 保存はありません。',
    a4Label: '基準音 A4 (Hz)',
    a4Hint: `${MIN_A4_HZ}–${MAX_A4_HZ} Hz（既定 440 Hz）`,
    a4Error: `${MIN_A4_HZ}–${MAX_A4_HZ} Hz の有効な数値を入力してください`,
    accidentalLabel: '臨時記号表記',
    sharpOption: 'シャープ (♯)',
    flatOption: 'フラット (♭)',
    noteInputLabel: '音名（科学式ピッチ表記）',
    noteInputPlaceholder: '例: A4, C#4, Db4, C-1',
    noteError: '無効な音名です。C-1〜G9 の形式で入力してください（例: A4、C#4、Db4）',
    pitchClassLabel: '音名',
    octaveLabel: 'オクターブ',
    midiLabel: 'MIDI 番号',
    midiError: `${MIN_MIDI}–${MAX_MIDI} の整数を入力してください`,
    freqLabel: '周波数 (Hz)',
    freqError: `${MIN_FREQ_HZ}–${MAX_FREQ_HZ} Hz の有限な正数を入力してください`,
    quickPresetsLabel: 'よく使う音高',
    shiftOctaveDown: '−1 Oct',
    shiftSemiDown: '−半音',
    shiftSemiUp: '+半音',
    shiftOctaveUp: '+1 Oct',
    resetBtn: 'A4 に戻す',
    summaryTitle: '変換結果・音響データ',
    nearestNoteLabel: '最も近い音名',
    exactMidiLabel: '精密 MIDI',
    exactFreqLabel: '現在の周波数',
    periodLabel: '周期 (ms)',
    wavelengthLabel: '波長',
    wavelengthAssumption: `音速 ${SPEED_OF_SOUND_M_S} m/s（乾燥空気・約 20°C）として算出`,
    centsLabel: 'セント偏差 (cents)',
    inTuneLabel: '基準通り',
    sharpLabel: '高め',
    flatLabel: '低め',
    targetFreqLabel: '近い基準音',
    badgeAudible: '可聴域 (20–20kHz)',
    badgeOutAudible: '可聴域外',
    badgePiano: '88鍵ピアノ音域',
    badgeOutPiano: 'ピアノ音域外',
    badgeMidi: 'MIDI 0–127',
    badgeOutMidi: 'MIDI 0–127 外',
    copyFreq: 'Hz をコピー',
    copySummary: '要約をコピー',
    copied: 'コピー済み',
    audioTitle: 'Web Audio 試聴',
    toneLabel: '音色',
    toneSine: 'サイン波（純音）',
    toneTriangle: '三角波（柔らかめ）',
    toneWarm: 'ウォーム倍音',
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    playOneShot: '単発試聴',
    startSustain: '持続再生',
    stopSustain: '停止',
    audioUnsupported: 'このブラウザは Web Audio API に対応していません。',
    tableTitle: '音名・周波数リファレンス表',
    tableOctaveTab: oct => `オクターブ ${oct}`,
    tablePianoTab: '88鍵ピアノ (A0–C8)',
    tableHint: '行をクリックするとその音高を読み込んで試聴できます（A4 に連動して再計算）。',
    colNote: '音名',
    colMidi: 'MIDI',
    colFreq: '周波数 (Hz)',
    colWavelength: '波長 (343 m/s)',
    colPeriod: '周期 (ms)',
    colAction: '試聴',
    playRow: '再生',
    formulaNote: '十二平均律: f = A4 × 2^((MIDI − 69) / 12) ・ セント = 1200 × log₂(f / f_ref) ・ 波長 λ = 343 / f（音速 343 m/s 前提）。',
    middleCTag: '中央C',
    a4Tag: '基準音',
    outOfMidiNote: 'MIDI 範囲外',
  },
}

interface ActiveSynth {
  osc: OscillatorNode
  osc2?: OscillatorNode
  gain: GainNode
}

export default function NoteFrequencyCalculator() {
  const { language } = useI18n()
  const t = TEXT[language] ?? TEXT['zh-CN']

  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [a4Input, setA4Input] = useState<string>(String(DEFAULT_A4_HZ))
  const [a4Error, setA4Error] = useState<boolean>(false)

  const [accidental, setAccidental] = useState<AccidentalPreference>('sharp')
  const [freqHz, setFreqHz] = useState<number>(DEFAULT_A4_HZ)
  const [freqInput, setFreqInput] = useState<string>(formatFrequency(DEFAULT_A4_HZ))
  const [freqError, setFreqError] = useState<boolean>(false)

  const [midiInput, setMidiInput] = useState<string>('69')
  const [midiError, setMidiError] = useState<boolean>(false)

  const [noteInput, setNoteInput] = useState<string>('A4')
  const [noteError, setNoteError] = useState<boolean>(false)

  const [tableMode, setTableMode] = useState<TableMode>('octave')
  const [copiedKey, setCopiedKey] = useState<'freq' | 'summary' | null>(null)

  // Audio state
  const [tone, setTone] = useState<SynthTone>('sine')
  const [volume, setVolume] = useState<number>(0.25)
  const [muted, setMuted] = useState<boolean>(false)
  const [isSustaining, setIsSustaining] = useState<boolean>(false)
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const sustainRef = useRef<ActiveSynth | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const analysis = useMemo(() => analyzeFrequency(freqHz, a4Hz), [freqHz, a4Hz])

  const selectedOctave = useMemo(() => {
    if (!analysis) return 4
    return Math.max(-1, Math.min(9, analysis.nearestNote.octave))
  }, [analysis])

  const tableRows = useMemo(
    () => (tableMode === 'octave' ? buildOctaveTable(selectedOctave, a4Hz) : buildPianoTable(a4Hz)),
    [tableMode, selectedOctave, a4Hz]
  )

  const syncFromMidi = useCallback(
    (midi: number, refA4: number = a4Hz, pref: AccidentalPreference = accidental) => {
      if (!isValidMidiInteger(midi)) return
      const freq = midiToFrequency(midi, refA4)
      const parts = midiToNoteParts(midi)
      if (freq === null || !parts) return
      setFreqHz(freq)
      setFreqInput(formatFrequency(freq))
      setFreqError(false)
      setMidiInput(String(midi))
      setMidiError(false)
      setNoteInput(formatNoteName(parts, pref, false))
      setNoteError(false)
    },
    [a4Hz, accidental]
  )

  // Ensure Web Audio context lazily on user gesture.
  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const Ctx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) {
      setAudioSupported(false)
      return null
    }
    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctx()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    return ctx
  }, [])

  const stopSustain = useCallback(() => {
    const active = sustainRef.current
    const ctx = audioCtxRef.current
    if (active && ctx) {
      const now = ctx.currentTime
      try {
        active.gain.gain.cancelScheduledValues(now)
        active.gain.gain.setTargetAtTime(0.0001, now, 0.025)
        active.osc.stop(now + 0.12)
        active.osc2?.stop(now + 0.12)
      } catch {
        // oscillator may already be stopped
      }
    }
    sustainRef.current = null
    setIsSustaining(false)
  }, [])

  const playOneShot = useCallback(
    (targetHz: number) => {
      if (muted || !Number.isFinite(targetHz) || targetHz <= 0) return
      const ctx = ensureAudioContext()
      if (!ctx) return
      const now = ctx.currentTime
      const peak = Math.max(0.01, Math.min(0.6, volume))

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(peak * 0.6, now + 0.25)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9)
      gain.connect(ctx.destination)

      const osc = ctx.createOscillator()
      osc.type = tone === 'triangle' ? 'triangle' : 'sine'
      osc.frequency.setValueAtTime(Math.min(20000, Math.max(10, targetHz)), now)
      osc.connect(gain)
      osc.start(now)
      osc.stop(now + 0.95)

      if (tone === 'warm') {
        const osc2 = ctx.createOscillator()
        const hGain = ctx.createGain()
        osc2.type = 'triangle'
        osc2.frequency.setValueAtTime(Math.min(20000, Math.max(20, targetHz * 2)), now)
        hGain.gain.setValueAtTime(0.22, now)
        osc2.connect(hGain)
        hGain.connect(gain)
        osc2.start(now)
        osc2.stop(now + 0.95)
      }
    },
    [ensureAudioContext, muted, tone, volume]
  )

  const toggleSustain = useCallback(() => {
    if (isSustaining) {
      stopSustain()
      return
    }
    if (muted || !Number.isFinite(freqHz) || freqHz <= 0) return
    const ctx = ensureAudioContext()
    if (!ctx) return

    const now = ctx.currentTime
    const peak = Math.max(0.01, Math.min(0.55, volume))
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.04)
    gain.connect(ctx.destination)

    const osc = ctx.createOscillator()
    osc.type = tone === 'triangle' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(Math.min(20000, Math.max(10, freqHz)), now)
    osc.connect(gain)
    osc.start(now)

    let osc2: OscillatorNode | undefined
    if (tone === 'warm') {
      osc2 = ctx.createOscillator()
      const hGain = ctx.createGain()
      osc2.type = 'triangle'
      osc2.frequency.setValueAtTime(Math.min(20000, Math.max(20, freqHz * 2)), now)
      hGain.gain.setValueAtTime(0.22, now)
      osc2.connect(hGain)
      hGain.connect(gain)
      osc2.start(now)
    }

    sustainRef.current = { osc, osc2, gain }
    setIsSustaining(true)
  }, [ensureAudioContext, freqHz, isSustaining, muted, stopSustain, tone, volume])

  // Smoothly update sustaining oscillator when frequency, volume, mute, or tone changes.
  useEffect(() => {
    const active = sustainRef.current
    const ctx = audioCtxRef.current
    if (!active || !ctx) return
    const now = ctx.currentTime
    const clampedFreq = Math.min(20000, Math.max(10, freqHz))
    active.osc.frequency.setTargetAtTime(clampedFreq, now, 0.015)
    active.osc2?.frequency.setTargetAtTime(Math.min(20000, clampedFreq * 2), now, 0.015)
    active.gain.gain.setTargetAtTime(muted ? 0.0001 : Math.max(0.01, Math.min(0.55, volume)), now, 0.02)
  }, [freqHz, volume, muted])

  useEffect(() => {
    // Recreate sustain voice cleanly if waveform changes while playing.
    if (isSustaining) {
      stopSustain()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      const active = sustainRef.current
      if (active) {
        try {
          active.osc.stop()
          active.osc2?.stop()
        } catch {
          // ignore
        }
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close()
        audioCtxRef.current = null
      }
    }
  }, [])

  // Handlers
  const applyA4 = (nextA4: number) => {
    setA4Hz(nextA4)
    setA4Input(String(nextA4))
    setA4Error(false)
    // Preserve current MIDI pitch when A4 changes so e.g. C4 shifts when A4 -> 442.
    const midiVal = parseMidiInput(midiInput)
    if (midiVal !== null) {
      const nextFreq = midiToFrequency(midiVal, nextA4)
      if (nextFreq !== null) {
        setFreqHz(nextFreq)
        setFreqInput(formatFrequency(nextFreq))
        setFreqError(false)
      }
    }
  }

  const handleA4InputChange = (raw: string) => {
    setA4Input(raw)
    const parsed = parseA4Input(raw)
    if (parsed === null) {
      setA4Error(true)
      return
    }
    setA4Error(false)
    setA4Hz(parsed)
    const midiVal = parseMidiInput(midiInput)
    if (midiVal !== null) {
      const nextFreq = midiToFrequency(midiVal, parsed)
      if (nextFreq !== null) {
        setFreqHz(nextFreq)
        setFreqInput(formatFrequency(nextFreq))
        setFreqError(false)
      }
    }
  }

  const handleAccidentalChange = (pref: AccidentalPreference) => {
    setAccidental(pref)
    const midiVal = parseMidiInput(midiInput)
    if (midiVal !== null) {
      const parts = midiToNoteParts(midiVal)
      if (parts) {
        setNoteInput(formatNoteName(parts, pref, false))
        setNoteError(false)
      }
    }
  }

  const handleNoteInputChange = (raw: string) => {
    setNoteInput(raw)
    const midi = noteNameToMidi(raw)
    if (midi === null) {
      setNoteError(true)
      return
    }
    setNoteError(false)
    const freq = midiToFrequency(midi, a4Hz)
    if (freq !== null) {
      setFreqHz(freq)
      setFreqInput(formatFrequency(freq))
      setFreqError(false)
      setMidiInput(String(midi))
      setMidiError(false)
    }
  }

  const handleMidiInputChange = (raw: string) => {
    setMidiInput(raw)
    const midi = parseMidiInput(raw)
    if (midi === null) {
      setMidiError(true)
      return
    }
    setMidiError(false)
    syncFromMidi(midi, a4Hz, accidental)
  }

  const handleFreqInputChange = (raw: string) => {
    setFreqInput(raw)
    const parsed = parseFrequencyInput(raw)
    if (parsed === null) {
      setFreqError(true)
      return
    }
    setFreqError(false)
    setFreqHz(parsed)
    const next = analyzeFrequency(parsed, a4Hz)
    if (next && next.nearestNote.inMidiRange) {
      setMidiInput(String(next.nearestNote.midi))
      setMidiError(false)
      setNoteInput(formatNoteName(next.nearestNote, accidental, false))
      setNoteError(false)
    }
  }

  const handleShiftMidi = (delta: number) => {
    const baseMidi = analysis ? Math.round(analysis.nearestNote.exactMidi) : 69
    const clamped = Math.max(MIN_MIDI, Math.min(MAX_MIDI, baseMidi + delta))
    syncFromMidi(clamped, a4Hz, accidental)
  }

  const handleSelectPitchClassOrOctave = (nextPc: number, nextOct: number) => {
    const midi = pitchClassOctaveToMidi(nextPc, nextOct)
    if (midi === null) return
    syncFromMidi(midi, a4Hz, accidental)
  }

  const handleCopy = async (kind: 'freq' | 'summary') => {
    if (!analysis) return
    const wl = formatWavelength(analysis.wavelengthM)
    const text =
      kind === 'freq'
        ? `${formatFrequency(analysis.frequencyHz)} Hz`
        : `${formatNoteName(analysis.nearestNote, accidental)} | MIDI ${analysis.nearestNote.exactMidi.toFixed(2)} | ${formatFrequency(analysis.frequencyHz)} Hz | ${formatCents(analysis.nearestNote.cents)} | λ ${wl.value} ${wl.unit} (${SPEED_OF_SOUND_M_S} m/s) | A4=${a4Hz} Hz`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(kind)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 1600)
    } catch {
      // Clipboard may be blocked in insecure contexts; ignore silently.
    }
  }

  const noteDisplayList = accidental === 'flat' ? NOTE_DISPLAY_FLAT : NOTE_DISPLAY_SHARP
  const currentPc = analysis ? analysis.nearestNote.pitchClass : 9
  const currentOct = analysis ? Math.max(-1, Math.min(9, analysis.nearestNote.octave)) : 4
  const currentMidiForControls = analysis ? Math.max(MIN_MIDI, Math.min(MAX_MIDI, Math.round(analysis.nearestNote.exactMidi))) : 69

  const cents = analysis ? analysis.nearestNote.cents : 0
  const inTune = Math.abs(cents) <= 2
  const meterPercent = Math.max(0, Math.min(100, ((cents + 50) / 100) * 100))
  const wavelengthFmt = analysis ? formatWavelength(analysis.wavelengthM) : { value: '—', unit: 'm' as const }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Reference A4 & accidental controls */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 mb-2">
                <label htmlFor="nfc-a4" className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {t.a4Label}
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">{t.a4Hint}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {REFERENCE_A4_PRESETS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyA4(preset)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-mono border transition-colors ${
                      Math.abs(a4Hz - preset) < 1e-6 && !a4Error
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                <input
                  id="nfc-a4"
                  type="number"
                  step="0.1"
                  min={MIN_A4_HZ}
                  max={MAX_A4_HZ}
                  value={a4Input}
                  onChange={e => handleA4InputChange(e.target.value)}
                  className={`w-24 px-3 py-1.5 rounded-lg border text-sm font-mono bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                    a4Error
                      ? 'border-red-400 dark:border-red-500'
                      : 'border-gray-300 dark:border-gray-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => applyA4(DEFAULT_A4_HZ)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.resetBtn}
                </button>
              </div>
              {a4Error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{t.a4Error}</p>}
            </div>

            <div>
              <div className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                {t.accidentalLabel}
              </div>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
                <button
                  type="button"
                  onClick={() => handleAccidentalChange('sharp')}
                  className={`px-3 py-1 rounded-md text-sm transition-colors ${
                    accidental === 'sharp'
                      ? 'bg-white dark:bg-gray-900 shadow-sm font-medium text-brand-600 dark:text-brand-400'
                      : 'text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {t.sharpOption}
                </button>
                <button
                  type="button"
                  onClick={() => handleAccidentalChange('flat')}
                  className={`px-3 py-1 rounded-md text-sm transition-colors ${
                    accidental === 'flat'
                      ? 'bg-white dark:bg-gray-900 shadow-sm font-medium text-brand-600 dark:text-brand-400'
                      : 'text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {t.flatOption}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bidirectional Converter Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Note Name Card */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
            <label htmlFor="nfc-note" className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {t.noteInputLabel}
            </label>
            <input
              id="nfc-note"
              type="text"
              value={noteInput}
              onChange={e => handleNoteInputChange(e.target.value)}
              placeholder={t.noteInputPlaceholder}
              className={`w-full px-3 py-2 rounded-lg border text-lg font-mono bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                noteError
                  ? 'border-red-400 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-700'
              }`}
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">{t.pitchClassLabel}</span>
                <select
                  value={currentPc}
                  onChange={e => handleSelectPitchClassOrOctave(Number(e.target.value), currentOct)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm"
                >
                  {noteDisplayList.map((label, pc) => {
                    const valid = pitchClassOctaveToMidi(pc, currentOct) !== null
                    return (
                      <option key={pc} value={pc} disabled={!valid}>
                        {label}
                      </option>
                    )
                  })}
                </select>
              </div>
              <div>
                <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">{t.octaveLabel}</span>
                <select
                  value={currentOct}
                  onChange={e => {
                    const nextOct = Number(e.target.value)
                    const nextPc = pitchClassOctaveToMidi(currentPc, nextOct) !== null ? currentPc : 0
                    handleSelectPitchClassOrOctave(nextPc, nextOct)
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono"
                >
                  {[-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(oct => (
                    <option key={oct} value={oct}>
                      {oct}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {noteError && <p className="text-xs text-red-600 dark:text-red-400">{t.noteError}</p>}
          </div>

          {/* MIDI Number Card */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
            <label htmlFor="nfc-midi" className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {t.midiLabel}
            </label>
            <input
              id="nfc-midi"
              type="number"
              min={MIN_MIDI}
              max={MAX_MIDI}
              step={1}
              value={midiInput}
              onChange={e => handleMidiInputChange(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-lg font-mono bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                midiError
                  ? 'border-red-400 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-700'
              }`}
            />
            <div className="flex flex-col gap-2">
              <input
                type="range"
                min={MIN_MIDI}
                max={MAX_MIDI}
                step={1}
                value={currentMidiForControls}
                onChange={e => syncFromMidi(Number(e.target.value), a4Hz, accidental)}
                aria-label={t.midiLabel}
                className="w-full accent-brand-600"
              />
              <div className="flex justify-between text-[11px] font-mono text-gray-400">
                <span>0 (C-1)</span>
                <span>60 (C4)</span>
                <span>69 (A4)</span>
                <span>127 (G9)</span>
              </div>
            </div>
            {midiError && <p className="text-xs text-red-600 dark:text-red-400">{t.midiError}</p>}
          </div>

          {/* Frequency Card */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
            <label htmlFor="nfc-freq" className="text-sm font-medium text-gray-700 dark:text-gray-200">
              {t.freqLabel}
            </label>
            <input
              id="nfc-freq"
              type="number"
              min={MIN_FREQ_HZ}
              max={MAX_FREQ_HZ}
              step="any"
              value={freqInput}
              onChange={e => handleFreqInputChange(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border text-lg font-mono bg-white dark:bg-gray-950 focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                freqError
                  ? 'border-red-400 dark:border-red-500'
                  : 'border-gray-300 dark:border-gray-700'
              }`}
            />
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => handleShiftMidi(-12)}
                className="px-2 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 transition-colors"
              >
                {t.shiftOctaveDown}
              </button>
              <button
                type="button"
                onClick={() => handleShiftMidi(-1)}
                className="px-2 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 transition-colors"
              >
                {t.shiftSemiDown}
              </button>
              <button
                type="button"
                onClick={() => handleShiftMidi(1)}
                className="px-2 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 transition-colors"
              >
                {t.shiftSemiUp}
              </button>
              <button
                type="button"
                onClick={() => handleShiftMidi(12)}
                className="px-2 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 transition-colors"
              >
                {t.shiftOctaveUp}
              </button>
            </div>
            {freqError && <p className="text-xs text-red-600 dark:text-red-400">{t.freqError}</p>}
          </div>
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{t.quickPresetsLabel}:</span>
          {QUICK_NOTE_PRESETS.map(p => {
            const pFreq = midiToFrequency(p.midi, a4Hz)
            const active = analysis && analysis.nearestNote.midi === p.midi && Math.abs(analysis.nearestNote.cents) < 0.1
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  syncFromMidi(p.midi, a4Hz, accidental)
                  if (pFreq !== null) playOneShot(pFreq)
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                }`}
              >
                {p.label}
                {pFreq !== null && (
                  <span className="ml-1 opacity-70">{pFreq >= 100 ? pFreq.toFixed(1) : pFreq.toFixed(2)}</span>
                )}
              </button>
            )
          })}
        </div>

        {/* Result Summary & Cents Meter */}
        {analysis && (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t.summaryTitle}</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy('freq')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  {copiedKey === 'freq' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'freq' ? t.copied : t.copyFreq}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy('summary')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  {copiedKey === 'summary' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'summary' ? t.copied : t.copySummary}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.nearestNoteLabel}</div>
                <div className="mt-1 text-2xl font-bold font-mono text-brand-600 dark:text-brand-400">
                  {formatNoteName(analysis.nearestNote, accidental)}
                </div>
                {analysis.nearestNote.isAccidental && (
                  <div className="mt-0.5 text-xs font-mono text-gray-500 dark:text-gray-400">
                    = {formatNoteName(analysis.nearestNote, accidental === 'sharp' ? 'flat' : 'sharp')}
                  </div>
                )}
                {!analysis.nearestNote.inMidiRange && (
                  <div className="mt-0.5 text-[11px] text-amber-600 dark:text-amber-400">{t.outOfMidiNote}</div>
                )}
              </div>

              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.exactFreqLabel}</div>
                <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatFrequency(analysis.frequencyHz)} <span className="text-sm font-normal text-gray-500">Hz</span>
                </div>
                <div className="mt-0.5 text-xs font-mono text-gray-500 dark:text-gray-400">
                  {t.periodLabel}: {analysis.periodMs.toFixed(3)} ms
                </div>
              </div>

              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.exactMidiLabel}</div>
                <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {analysis.nearestNote.exactMidi.toFixed(2)}
                </div>
                <div className="mt-0.5 text-xs font-mono text-gray-500 dark:text-gray-400">
                  {t.targetFreqLabel}: {formatFrequency(analysis.nearestNote.targetFrequencyHz)} Hz
                </div>
              </div>

              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3.5">
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.wavelengthLabel}</div>
                <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {wavelengthFmt.value} <span className="text-sm font-normal text-gray-500">{wavelengthFmt.unit}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">{t.wavelengthAssumption}</div>
              </div>
            </div>

            {/* Cents Deviation Meter */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-gray-700 dark:text-gray-200">{t.centsLabel}</span>
                <span
                  className={`font-mono font-semibold ${
                    inTune
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : Math.abs(cents) <= 10
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatCents(cents)} ·{' '}
                  {inTune ? t.inTuneLabel : cents > 0 ? t.sharpLabel : t.flatLabel}
                </span>
              </div>
              <div className="relative h-4 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                <div className="absolute inset-y-0 left-1/2 w-0.5 bg-gray-500 dark:bg-gray-400 -translate-x-1/2" />
                <div
                  className={`absolute top-1 bottom-1 w-3 rounded-full -translate-x-1/2 transition-all duration-150 ${
                    inTune ? 'bg-emerald-500' : Math.abs(cents) <= 10 ? 'bg-amber-500' : 'bg-rose-500'
                  }`}
                  style={{ left: `${meterPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-gray-400">
                <span>−50¢</span>
                <span>−25¢</span>
                <span>0¢</span>
                <span>+25¢</span>
                <span>+50¢</span>
              </div>
            </div>

            {/* Range Badges */}
            <div className="flex flex-wrap gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  analysis.nearestNote.inAudibleRange
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                }`}
              >
                {analysis.nearestNote.inAudibleRange ? t.badgeAudible : t.badgeOutAudible}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  analysis.nearestNote.inPianoRange
                    ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                    : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                {analysis.nearestNote.inPianoRange ? t.badgePiano : t.badgeOutPiano}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  analysis.nearestNote.inMidiRange
                    ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                }`}
              >
                {analysis.nearestNote.inMidiRange ? t.badgeMidi : t.badgeOutMidi}
              </span>
            </div>
          </div>
        )}

        {/* Web Audio Preview Controls */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t.audioTitle}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => playOneShot(freqHz)}
                disabled={muted || !audioSupported}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                <Play className="w-4 h-4" />
                {t.playOneShot}
              </button>
              <button
                type="button"
                onClick={toggleSustain}
                disabled={(!isSustaining && muted) || !audioSupported}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  isSustaining
                    ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                    : 'border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50'
                }`}
              >
                {isSustaining ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isSustaining ? t.stopSustain : t.startSustain}
              </button>
            </div>
          </div>

          {!audioSupported && (
            <p className="text-sm text-amber-600 dark:text-amber-400">{t.audioUnsupported}</p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.toneLabel}</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
                {(['sine', 'triangle', 'warm'] as SynthTone[]).map(option => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTone(option)}
                    className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                      tone === option
                        ? 'bg-white dark:bg-gray-900 shadow-sm font-medium text-brand-600 dark:text-brand-400'
                        : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {option === 'sine' ? t.toneSine : option === 'triangle' ? t.toneTriangle : t.toneWarm}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:ml-auto">
              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                aria-label={muted ? t.unmute : t.mute}
                className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.volumeLabel}</span>
              <input
                type="range"
                min={0.02}
                max={0.5}
                step={0.01}
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                className="w-28 accent-brand-600"
              />
              <span className="w-9 text-right text-xs font-mono text-gray-500">{Math.round(volume * 200)}%</span>
            </div>
          </div>
        </div>

        {/* Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t.tableTitle}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.tableHint}</p>
            </div>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
              <button
                type="button"
                onClick={() => setTableMode('octave')}
                className={`px-3 py-1 rounded-md text-xs transition-colors ${
                  tableMode === 'octave'
                    ? 'bg-white dark:bg-gray-900 shadow-sm font-medium text-brand-600 dark:text-brand-400'
                    : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                {t.tableOctaveTab(selectedOctave)}
              </button>
              <button
                type="button"
                onClick={() => setTableMode('piano')}
                className={`px-3 py-1 rounded-md text-xs transition-colors ${
                  tableMode === 'piano'
                    ? 'bg-white dark:bg-gray-900 shadow-sm font-medium text-brand-600 dark:text-brand-400'
                    : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                {t.tablePianoTab}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-800">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800 text-xs text-gray-600 dark:text-gray-300">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">{t.colNote}</th>
                  <th className="text-right px-3 py-2 font-medium">{t.colMidi}</th>
                  <th className="text-right px-3 py-2 font-medium">{t.colFreq}</th>
                  <th className="text-right px-3 py-2 font-medium">{t.colWavelength}</th>
                  <th className="text-right px-3 py-2 font-medium">{t.colPeriod}</th>
                  <th className="text-center px-3 py-2 font-medium">{t.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                {tableRows.map(row => {
                  const selected = analysis && analysis.nearestNote.midi === row.midi
                  const wl = formatWavelength(row.wavelengthM)
                  return (
                    <tr
                      key={row.midi}
                      onClick={() => {
                        syncFromMidi(row.midi, a4Hz, accidental)
                        playOneShot(row.frequencyHz)
                      }}
                      className={`cursor-pointer transition-colors ${
                        selected
                          ? 'bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
                      }`}
                    >
                      <td className="px-3 py-2">
                        <span>{formatNoteName(row, accidental)}</span>
                        {row.isAccidental && (
                          <span className="ml-1.5 text-xs font-normal text-gray-400">
                            / {formatNoteName(row, accidental === 'sharp' ? 'flat' : 'sharp')}
                          </span>
                        )}
                        {row.isMiddleC && (
                          <span className="ml-2 font-sans text-[10px] px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300">
                            {t.middleCTag}
                          </span>
                        )}
                        {row.isA4 && (
                          <span className="ml-2 font-sans text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                            {t.a4Tag}
                          </span>
                        )}
                      </td>
                      <td className="text-right px-3 py-2">{row.midi}</td>
                      <td className="text-right px-3 py-2">{formatFrequency(row.frequencyHz)}</td>
                      <td className="text-right px-3 py-2">
                        {wl.value} {wl.unit}
                      </td>
                      <td className="text-right px-3 py-2">{row.periodMs.toFixed(3)}</td>
                      <td className="text-center px-3 py-2">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation()
                            syncFromMidi(row.midi, a4Hz, accidental)
                            playOneShot(row.frequencyHz)
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-sans border border-gray-200 dark:border-gray-700 hover:border-brand-400"
                        >
                          <Play className="w-3 h-3" />
                          {t.playRow}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Formula note */}
        <p className="text-xs text-gray-500 dark:text-gray-400 px-1">{t.formulaNote}</p>
      </div>
    </ToolPage>
  )
}
