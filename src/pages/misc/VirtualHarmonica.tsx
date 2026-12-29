import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_BPM,
  DEFAULT_VOLUME,
  HARMONICA_KEYS,
  HARMONICA_MELODIES,
  HARMONICA_TONES,
  MAX_BPM,
  MIN_BPM,
  type BreathDirection,
  type ChordAnalysis,
  type HarmonicaKeyId,
  type HarmonicaLabelMode,
  type HarmonicaMelodyId,
  type HarmonicaPlayMode,
  type HarmonicaToneId,
  buildHarmonicaLayout,
  buildKeyboardBindingMap,
  checkMelodyStep,
  clampBpm,
  clampVolume,
  evaluateHarmonicaChord,
  formatFrequency,
  formatHoleNotation,
  getHoleNote,
  getKeyDef,
  getMelodyById,
  resolveActiveHoles,
} from '../../lib/virtualHarmonica'
import {
  ArrowDown,
  ArrowUp,
  Music,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  keyLabel: string
  crossHarpHint: string
  toneLabel: string
  tones: Record<HarmonicaToneId, string>
  playModeLabel: string
  modes: Record<HarmonicaPlayMode, string>
  bendLabel: string
  bendOptions: Record<number, string>
  labelModeTitle: string
  labelModes: Record<HarmonicaLabelMode, string>
  volumeLabel: string
  mute: string
  unmute: string
  stopBtn: string
  blowRow: string
  drawRow: string
  holeHeader: string
  nowPlaying: string
  noActiveNote: string
  chordBadge: string
  intervalBadge: string
  bendBadge: string
  harmonicaHint: string
  scrollHint: string
  bendCountSuffix: string
  melodyTitle: string
  melodyNames: Record<HarmonicaMelodyId, string>
  bpmLabel: string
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
  chartBlow: string
  chartDraw: string
  chartBends: string
  noBend: string
  shortcutTitle: string
  shortcutBlow: string
  shortcutDraw: string
  shortcutKey: string
  shortcutStop: string
  audioUnsupported: string
  freqLabel: string
  midiLabel: string
  pitchClassLabel: string
  solfegeLabel: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯前端 Web Audio 实时合成簧片与气息音色，无外部音频加载、无网络请求、不写入 localStorage（仅本页内存运行）',
    keyLabel: '调性',
    crossHarpHint: '第 2 把位（布鲁斯调）',
    toneLabel: '音色',
    tones: {
      blues: '经典布鲁斯',
      folk: '温暖民谣',
      tremolo: '明亮颤音',
      mellow: '柔和风琴',
    },
    playModeLabel: '演奏模式',
    modes: {
      single: '单音',
      chord: '3 孔和弦',
    },
    bendLabel: '压音深度',
    bendOptions: {
      0: '自然音',
      1: "半音 (-1')",
      2: "全音 (-2'')",
      3: "小三度 (-3''')",
    },
    labelModeTitle: '孔位标注',
    labelModes: {
      note: '音名',
      solfege: '唱名',
      jianpu: '简谱',
      key: '键位',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stopBtn: '止音',
    blowRow: '吹气 (+)',
    drawRow: '吸气 (-)',
    holeHeader: '孔',
    nowPlaying: '当前发声',
    noActiveNote: '按住吹/吸孔位、滑动连奏，或按 1–0（吹）/ Q–P（吸）开始演奏',
    chordBadge: '和弦',
    intervalBadge: '音程',
    bendBadge: '压音',
    harmonicaHint: '十孔布鲁斯口琴（Richter 标准排列）：鼠标/触屏按住可持续发声，左右拖动可滑音连奏；切换到「3 孔和弦」可体验经典吹/吸和弦。',
    scrollHint: '窄屏可左右滑动查看完整 10 孔口琴',
    bendCountSuffix: '级压音',
    melodyTitle: '公版练习旋律',
    melodyNames: {
      'c-major-scale': 'C 大调音阶（基础呼吸练习）',
      'ode-to-joy': '欢乐颂（Ode to Joy）',
      twinkle: '小星星（Twinkle Twinkle）',
      'oh-susanna': '噢，苏珊娜（Oh! Susanna）',
      'when-the-saints': '圣徒行进（When the Saints）',
    },
    bpmLabel: '速度 (BPM)',
    playDemo: '试听示范',
    stopDemo: '停止试听',
    loopLabel: '循环',
    practiceMode: '跟弹提示',
    practiceReset: '重置进度',
    practiceDone: '本曲练习完成！点击重置或选择其他曲目继续。',
    practiceNext: '下一音',
    stepLabel: '步骤',
    chartTitle: '10 孔吹吸音高与压音对照表',
    chartSubtitle: '基于标准 Richter 排列的通用乐理计算（A4 = 440 Hz）；1–6 孔为吸气压音，7–10 孔为吹气压音。',
    chartBlow: '吹 (+)',
    chartDraw: '吸 (-)',
    chartBends: '可用半音压音',
    noBend: '—',
    shortcutTitle: '键盘快捷键',
    shortcutBlow: '1–0：吹奏第 1–10 孔',
    shortcutDraw: 'Q–P：吸奏第 1–10 孔',
    shortcutKey: '[ / ]：切换调性',
    shortcutStop: 'Esc：立即止音',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法发声，但仍可浏览音位与和弦表。',
    freqLabel: '频率',
    midiLabel: 'MIDI',
    pitchClassLabel: '构成音',
    solfegeLabel: '唱名',
  },
  'en-US': {
    privacyNote: 'Real-time Web Audio reed & breath synthesis runs locally in your browser — zero external audio, zero network requests, no localStorage persistence.',
    keyLabel: 'Key',
    crossHarpHint: '2nd Pos. (Cross Harp)',
    toneLabel: 'Tone',
    tones: {
      blues: 'Classic Blues',
      folk: 'Warm Folk',
      tremolo: 'Bright Tremolo',
      mellow: 'Mellow Organ',
    },
    playModeLabel: 'Play Mode',
    modes: {
      single: 'Single Note',
      chord: '3-Hole Chord',
    },
    bendLabel: 'Bend Depth',
    bendOptions: {
      0: 'Natural',
      1: "Half Step (-1')",
      2: "Whole Step (-2'')",
      3: "Minor 3rd (-3''')",
    },
    labelModeTitle: 'Labels',
    labelModes: {
      note: 'Note',
      solfege: 'Solfège',
      jianpu: 'Numbers',
      key: 'Key Hint',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stopBtn: 'Stop',
    blowRow: 'Blow (+)',
    drawRow: 'Draw (-)',
    holeHeader: 'Hole',
    nowPlaying: 'Now Playing',
    noActiveNote: 'Hold any blow/draw pad, glide across holes, or press 1–0 (blow) / Q–P (draw)',
    chordBadge: 'Chord',
    intervalBadge: 'Interval',
    bendBadge: 'Bend',
    harmonicaHint: '10-hole Richter diatonic layout: hold with mouse/touch for sustained tone, drag sideways to glide, or switch to 3-Hole Chord mode for classic blow/draw chords.',
    scrollHint: 'Scroll horizontally on narrow screens to view all 10 holes',
    bendCountSuffix: ' bend(s)',
    melodyTitle: 'Public-Domain Practice Melodies',
    melodyNames: {
      'c-major-scale': 'Major Scale (Basic Breath Exercise)',
      'ode-to-joy': 'Ode to Joy',
      twinkle: 'Twinkle, Twinkle, Little Star',
      'oh-susanna': 'Oh! Susanna',
      'when-the-saints': 'When the Saints Go Marching In',
    },
    bpmLabel: 'Tempo (BPM)',
    playDemo: 'Play Demo',
    stopDemo: 'Stop Demo',
    loopLabel: 'Loop',
    practiceMode: 'Follow Guide',
    practiceReset: 'Reset',
    practiceDone: 'Melody complete! Reset or pick another tune to keep practicing.',
    practiceNext: 'Next',
    stepLabel: 'Step',
    chartTitle: '10-Hole Pitch & Bend Reference Chart',
    chartSubtitle: 'Standard Richter layout (A4 = 440 Hz). Holes 1–6 support draw bends; holes 7–10 support blow bends.',
    chartBlow: 'Blow (+)',
    chartDraw: 'Draw (-)',
    chartBends: 'Chromatic Bends',
    noBend: '—',
    shortcutTitle: 'Keyboard Shortcuts',
    shortcutBlow: '1–0: Blow holes 1–10',
    shortcutDraw: 'Q–P: Draw holes 1–10',
    shortcutKey: '[ / ]: Shift key',
    shortcutStop: 'Esc: Stop all notes',
    audioUnsupported: 'Web Audio API is unavailable in this browser. Sound is disabled, though pitch and bend charts still work.',
    freqLabel: 'Freq',
    midiLabel: 'MIDI',
    pitchClassLabel: 'Notes',
    solfegeLabel: 'Solfège',
  },
  'ja-JP': {
    privacyNote: 'Web Audio API でリードと息の音をリアルタイム合成。外部音源・通信・localStorage 保存なしの完全ローカル動作です。',
    keyLabel: 'キー（調）',
    crossHarpHint: '2nd ポジション（ブルース）',
    toneLabel: '音色',
    tones: {
      blues: 'クラシックブルース',
      folk: 'ウォームフォーク',
      tremolo: 'ブライトトレモロ',
      mellow: 'メロウオルガン',
    },
    playModeLabel: '演奏モード',
    modes: {
      single: '単音',
      chord: '3穴コード',
    },
    bendLabel: 'ベンド深さ',
    bendOptions: {
      0: 'ナチュラル',
      1: "半音 (-1')",
      2: "全音 (-2'')",
      3: "短3度 (-3''')",
    },
    labelModeTitle: '表示ラベル',
    labelModes: {
      note: '音名',
      solfege: '階名',
      jianpu: '数字譜',
      key: 'キー割り当て',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stopBtn: '消音',
    blowRow: '吹き (+)',
    drawRow: '吸い (-)',
    holeHeader: '穴',
    nowPlaying: '発音中',
    noActiveNote: '吹き／吸いの穴を長押し・ドラッグ演奏、または 1–0（吹き）／ Q–P（吸い）キーで演奏できます',
    chordBadge: 'コード',
    intervalBadge: '音程',
    bendBadge: 'ベンド',
    harmonicaHint: '10ホール・リヒター配列：マウス／タッチ長押しで持続音、左右ドラッグでグリッサンド、3穴コードモードで定番の和音も演奏できます。',
    scrollHint: '狭い画面では左右にスクロールして10穴すべてを表示できます',
    bendCountSuffix: 'ベンド',
    melodyTitle: 'パブリックドメイン練習曲',
    melodyNames: {
      'c-major-scale': 'メジャースケール（呼吸基礎）',
      'ode-to-joy': '歓喜の歌（Ode to Joy）',
      twinkle: 'きらきら星',
      'oh-susanna': 'おおスザンナ',
      'when-the-saints': '聖者の行進',
    },
    bpmLabel: 'テンポ (BPM)',
    playDemo: 'デモ再生',
    stopDemo: '停止',
    loopLabel: 'ループ',
    practiceMode: 'ガイド練習',
    practiceReset: 'リセット',
    practiceDone: '練習完了！リセットまたは別の曲を選んで続けてみましょう。',
    practiceNext: '次の音',
    stepLabel: 'ステップ',
    chartTitle: '10ホール音高・ベンド早見表',
    chartSubtitle: '標準リヒター配列（A4 = 440 Hz）。1–6番穴は吸いベンド、7–10番穴は吹きベンドに対応します。',
    chartBlow: '吹き (+)',
    chartDraw: '吸い (-)',
    chartBends: '半音ベンド一覧',
    noBend: '—',
    shortcutTitle: 'キーボード操作',
    shortcutBlow: '1–0：1〜10番穴を吹く',
    shortcutDraw: 'Q–P：1〜10番穴を吸う',
    shortcutKey: '[ / ]：キー変更',
    shortcutStop: 'Esc：全音停止',
    audioUnsupported: 'このブラウザは Web Audio API に非対応のため発音できませんが、音高表とベンド情報は閲覧できます。',
    freqLabel: '周波数',
    midiLabel: 'MIDI',
    pitchClassLabel: '構成音',
    solfegeLabel: '階名',
  },
}

interface ActiveVoice {
  stop: () => void
}

function makeNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.5)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

export default function VirtualHarmonica() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  const [keyId, setKeyId] = useState<HarmonicaKeyId>('C')
  const [toneId, setToneId] = useState<HarmonicaToneId>('blues')
  const [playMode, setPlayMode] = useState<HarmonicaPlayMode>('single')
  const [bendDepth, setBendDepth] = useState<number>(0)
  const [labelMode, setLabelMode] = useState<HarmonicaLabelMode>('note')
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)
  const [audioUnsupported, setAudioUnsupported] = useState<boolean>(false)

  // Active voices keyed by source id (e.g. 'pointer', 'key:Digit4', 'demo')
  const [activeState, setActiveState] = useState<{
    breath: BreathDirection
    holes: number[]
    bend: number
  } | null>(null)
  const [lastAnalysis, setLastAnalysis] = useState<ChordAnalysis | null>(null)

  // Melody practice state
  const [melodyId, setMelodyId] = useState<HarmonicaMelodyId>('ode-to-joy')
  const [bpm, setBpm] = useState<number>(DEFAULT_BPM)
  const [loopDemo, setLoopDemo] = useState<boolean>(false)
  const [practiceEnabled, setPracticeEnabled] = useState<boolean>(true)
  const [practiceIndex, setPracticeIndex] = useState<number>(0)
  const [isPlayingDemo, setIsPlayingDemo] = useState<boolean>(false)
  const [demoStepIndex, setDemoStepIndex] = useState<number | null>(null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const noiseBufferRef = useRef<AudioBuffer | null>(null)
  const voicesRef = useRef<Map<string, ActiveVoice>>(new Map())
  const pointerDownRef = useRef<boolean>(false)
  const activePointerPadRef = useRef<string | null>(null)
  const demoTimerRef = useRef<number | null>(null)
  const demoRunIdRef = useRef<number>(0)

  const layout = useMemo(() => buildHarmonicaLayout(keyId), [keyId])
  const currentKeyDef = useMemo(() => getKeyDef(keyId) ?? HARMONICA_KEYS[5], [keyId])
  const keyBindings = useMemo(() => buildKeyboardBindingMap(), [])
  const currentMelody = useMemo(() => getMelodyById(melodyId) ?? HARMONICA_MELODIES[0], [melodyId])

  const practiceDone = practiceEnabled && practiceIndex >= currentMelody.steps.length
  const nextPracticeStep = practiceEnabled && !practiceDone ? currentMelody.steps[practiceIndex] : null

  const ensureAudio = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      setAudioUnsupported(true)
      return null
    }
    if (!audioCtxRef.current) {
      const ctx = new AudioCtx()
      const master = ctx.createGain()
      master.gain.value = muted ? 0 : clampVolume(volume) * 0.55
      master.connect(ctx.destination)
      audioCtxRef.current = ctx
      masterGainRef.current = master
      noiseBufferRef.current = makeNoiseBuffer(ctx)
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [muted, volume])

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      const target = muted ? 0 : clampVolume(volume) * 0.55
      masterGainRef.current.gain.setTargetAtTime(target, audioCtxRef.current.currentTime, 0.015)
    }
  }, [volume, muted])

  const stopVoice = useCallback((sourceId: string) => {
    const existing = voicesRef.current.get(sourceId)
    if (existing) {
      existing.stop()
      voicesRef.current.delete(sourceId)
    }
  }, [])

  const stopAllVoices = useCallback(() => {
    for (const v of voicesRef.current.values()) {
      v.stop()
    }
    voicesRef.current.clear()
    setActiveState(null)
  }, [])

  const stopDemo = useCallback(() => {
    demoRunIdRef.current += 1
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current)
      demoTimerRef.current = null
    }
    stopVoice('demo')
    setIsPlayingDemo(false)
    setDemoStepIndex(null)
    setActiveState(null)
  }, [stopVoice])

  const startSound = useCallback(
    (
      sourceId: string,
      hole: number,
      breath: BreathDirection,
      options?: { forceSingle?: boolean; explicitBend?: number; silentPracticeAdvance?: boolean },
    ) => {
      stopVoice(sourceId)
      const effectiveMode: HarmonicaPlayMode = options?.forceSingle ? 'single' : playMode
      const holes = resolveActiveHoles(hole, effectiveMode)
      if (holes.length === 0) return

      const appliedBend = holes.length === 1 ? (options?.explicitBend ?? bendDepth) : 0
      const analysis = evaluateHarmonicaChord(holes, breath, keyId, appliedBend)
      if (!analysis) return

      setActiveState({ breath, holes, bend: analysis.notes[0]?.bendSemitones ?? 0 })
      setLastAnalysis(analysis)

      // Advance practice guide if user played the matching note
      if (
        !options?.silentPracticeAdvance &&
        practiceEnabled &&
        !isPlayingDemo &&
        holes.length === 1
      ) {
        const step = currentMelody.steps[practiceIndex]
        const actualBend = analysis.notes[0]?.bendSemitones ?? 0
        if (checkMelodyStep(step, hole, breath, actualBend)) {
          setPracticeIndex(prev => Math.min(prev + 1, currentMelody.steps.length))
        }
      }

      const ctx = ensureAudio()
      const master = masterGainRef.current
      if (!ctx || !master) return

      const tone = HARMONICA_TONES[toneId]
      const now = ctx.currentTime
      const voiceGain = ctx.createGain()
      const perNoteGain = 0.72 / Math.sqrt(analysis.notes.length)
      voiceGain.gain.setValueAtTime(0.0001, now)
      voiceGain.gain.linearRampToValueAtTime(perNoteGain, now + tone.attackSec)

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(tone.warmthCutoffHz, now)
      filter.Q.setValueAtTime(0.9, now)

      voiceGain.connect(filter)
      filter.connect(master)

      // Build reusable additive periodic wave approximating a free reed spectrum
      const real = new Float32Array(tone.harmonics.length + 1)
      const imag = new Float32Array(tone.harmonics.length + 1)
      tone.harmonics.forEach((amp, i) => {
        imag[i + 1] = amp
      })
      const reedWave = ctx.createPeriodicWave(real, imag, { disableNormalization: false })

      const oscillators: OscillatorNode[] = []
      const lfoNodes: OscillatorNode[] = []
      const noiseSources: AudioBufferSourceNode[] = []

      for (const note of analysis.notes) {
        const osc1 = ctx.createOscillator()
        osc1.setPeriodicWave(reedWave)
        osc1.frequency.setValueAtTime(note.frequencyHz, now)

        const osc2 = ctx.createOscillator()
        osc2.setPeriodicWave(reedWave)
        osc2.frequency.setValueAtTime(note.frequencyHz, now)
        osc2.detune.setValueAtTime(tone.reedDetuneCents, now)

        const subGain = ctx.createGain()
        subGain.gain.value = 0.5
        osc1.connect(subGain)
        osc2.connect(subGain)
        subGain.connect(voiceGain)

        if (tone.vibratoCents > 0) {
          const lfo = ctx.createOscillator()
          const lfoGain = ctx.createGain()
          lfo.type = 'sine'
          lfo.frequency.setValueAtTime(tone.vibratoHz, now)
          lfoGain.gain.setValueAtTime(tone.vibratoCents, now)
          lfo.connect(lfoGain)
          lfoGain.connect(osc1.detune)
          lfoGain.connect(osc2.detune)
          lfo.start(now)
          lfoNodes.push(lfo)
        }

        osc1.start(now)
        osc2.start(now)
        oscillators.push(osc1, osc2)
      }

      // Subtle filtered air/breath noise for realistic harmonica feel
      if (noiseBufferRef.current && tone.breathNoiseGain > 0) {
        const noise = ctx.createBufferSource()
        noise.buffer = noiseBufferRef.current
        noise.loop = true
        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(tone.breathFilterHz, now)
        bp.Q.setValueAtTime(1.4, now)
        const nGain = ctx.createGain()
        nGain.gain.value = tone.breathNoiseGain
        noise.connect(bp)
        bp.connect(nGain)
        nGain.connect(voiceGain)
        noise.start(now)
        noiseSources.push(noise)
      }

      let stopped = false
      const stop = () => {
        if (stopped) return
        stopped = true
        const end = ctx.currentTime
        try {
          voiceGain.gain.cancelScheduledValues(end)
          voiceGain.gain.setValueAtTime(Math.max(voiceGain.gain.value, 0.0001), end)
          voiceGain.gain.exponentialRampToValueAtTime(0.0001, end + tone.releaseSec)
        } catch {
          // ignore scheduling race
        }
        const stopAt = end + tone.releaseSec + 0.03
        for (const o of oscillators) {
          try {
            o.stop(stopAt)
          } catch {
            // already stopped
          }
        }
        for (const l of lfoNodes) {
          try {
            l.stop(stopAt)
          } catch {
            // already stopped
          }
        }
        for (const n of noiseSources) {
          try {
            n.stop(stopAt)
          } catch {
            // already stopped
          }
        }
      }

      voicesRef.current.set(sourceId, { stop })
    },
    [
      bendDepth,
      currentMelody.steps,
      ensureAudio,
      isPlayingDemo,
      keyId,
      playMode,
      practiceEnabled,
      practiceIndex,
      stopVoice,
      toneId,
    ],
  )

  const handlePadDown = useCallback(
    (hole: number, breath: BreathDirection, event?: React.PointerEvent<HTMLButtonElement>) => {
      if (event) {
        event.preventDefault()
      }
      pointerDownRef.current = true
      activePointerPadRef.current = `${breath}-${hole}`
      startSound('pointer', hole, breath)
    },
    [startSound],
  )

  const handlePadEnter = useCallback(
    (hole: number, breath: BreathDirection) => {
      if (!pointerDownRef.current) return
      const key = `${breath}-${hole}`
      if (activePointerPadRef.current === key) return
      activePointerPadRef.current = key
      startSound('pointer', hole, breath)
    },
    [startSound],
  )

  const handlePointerRelease = useCallback(() => {
    if (!pointerDownRef.current) return
    pointerDownRef.current = false
    activePointerPadRef.current = null
    stopVoice('pointer')
    if (voicesRef.current.size === 0) {
      setActiveState(null)
    }
  }, [stopVoice])

  useEffect(() => {
    const onUp = () => handlePointerRelease()
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [handlePointerRelease])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.code === 'Escape') {
        e.preventDefault()
        stopDemo()
        stopAllVoices()
        return
      }

      if (e.key === '[' || e.key === ']') {
        e.preventDefault()
        const idx = HARMONICA_KEYS.findIndex(k => k.id === keyId)
        const nextIdx = e.key === ']' ? (idx + 1) % HARMONICA_KEYS.length : (idx - 1 + HARMONICA_KEYS.length) % HARMONICA_KEYS.length
        setKeyId(HARMONICA_KEYS[nextIdx].id)
        return
      }

      const binding = keyBindings.get(e.code)
      if (!binding || e.repeat) return
      e.preventDefault()
      startSound(`key:${e.code}`, binding.hole, binding.breath)
    }

    const onKeyUp = (e: KeyboardEvent) => {
      const binding = keyBindings.get(e.code)
      if (!binding) return
      stopVoice(`key:${e.code}`)
      if (voicesRef.current.size === 0) {
        setActiveState(null)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [keyBindings, keyId, startSound, stopAllVoices, stopDemo, stopVoice])

  // Demo playback scheduler
  const startDemo = useCallback(() => {
    stopDemo()
    const runId = demoRunIdRef.current
    setIsPlayingDemo(true)
    const stepAt = (idx: number) => {
      if (demoRunIdRef.current !== runId) return
      const steps = currentMelody.steps
      if (idx >= steps.length) {
        if (loopDemo) {
          stepAt(0)
          return
        }
        stopVoice('demo')
        setIsPlayingDemo(false)
        setDemoStepIndex(null)
        setActiveState(null)
        return
      }
      const step = steps[idx]
      setDemoStepIndex(idx)
      const beatMs = (60 / clampBpm(bpm)) * 1000
      const durMs = Math.max(120, step.beats * beatMs)
      startSound('demo', step.hole, step.breath, {
        forceSingle: true,
        explicitBend: step.bend ?? 0,
        silentPracticeAdvance: true,
      })
      demoTimerRef.current = window.setTimeout(() => {
        stopVoice('demo')
        if (demoRunIdRef.current !== runId) return
        demoTimerRef.current = window.setTimeout(() => stepAt(idx + 1), 45)
      }, Math.max(80, durMs - 45))
    }
    stepAt(0)
  }, [bpm, currentMelody.steps, loopDemo, startSound, stopDemo, stopVoice])

  // Update default BPM when switching melody
  const handleSelectMelody = useCallback(
    (nextId: HarmonicaMelodyId) => {
      stopDemo()
      setMelodyId(nextId)
      const def = getMelodyById(nextId)
      if (def) setBpm(def.defaultBpm)
      setPracticeIndex(0)
    },
    [stopDemo],
  )

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopDemo()
      stopAllVoices()
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopAllVoices, stopDemo])

  const getPadLabel = useCallback(
    (hole: number, breath: BreathDirection): string => {
      const info = getHoleNote(hole, breath, keyId, breath === 'draw' || hole >= 7 ? bendDepth : 0)
      if (!info) return ''
      switch (labelMode) {
        case 'solfege':
          return info.solfege
        case 'jianpu':
          return info.jianpu
        case 'key':
          return info.keyLabel
        case 'note':
        default:
          return info.noteName
      }
    },
    [bendDepth, keyId, labelMode],
  )

  const previewMelodyStep = useCallback(
    (hole: number, breath: BreathDirection, bend = 0) => {
      startSound('step-preview', hole, breath, {
        forceSingle: true,
        explicitBend: bend,
        silentPracticeAdvance: true,
      })
      window.setTimeout(() => {
        stopVoice('step-preview')
        if (voicesRef.current.size === 0) setActiveState(null)
      }, 360)
    },
    [startSound, stopVoice],
  )

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {audioUnsupported && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Key selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {t.keyLabel}
              </label>
              <select
                value={keyId}
                onChange={e => setKeyId(e.target.value as HarmonicaKeyId)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {HARMONICA_KEYS.map(k => (
                  <option key={k.id} value={k.id}>
                    {k.label} ({t.crossHarpHint}: {k.crossHarpKey})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {t.crossHarpHint}: <span className="font-semibold text-amber-600 dark:text-amber-400">{currentKeyDef.crossHarpKey}</span>
              </p>
            </div>

            {/* Tone selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {t.toneLabel}
              </label>
              <select
                value={toneId}
                onChange={e => setToneId(e.target.value as HarmonicaToneId)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {(Object.keys(HARMONICA_TONES) as HarmonicaToneId[]).map(id => (
                  <option key={id} value={id}>
                    {t.tones[id]}
                  </option>
                ))}
              </select>
            </div>

            {/* Play mode & bend depth */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {t.playModeLabel}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['single', 'chord'] as HarmonicaPlayMode[]).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPlayMode(mode)}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                      playMode === mode
                        ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                        : 'border-gray-300 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    {t.modes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume + Mute + Stop */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-gray-400">
                <span>{t.volumeLabel}</span>
                <span className="font-mono">{muted ? '0%' : `${Math.round(volume * 100)}%`}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted(m => !m)}
                  title={muted ? t.unmute : t.mute}
                  className={`rounded-lg border p-2 transition ${
                    muted
                      ? 'border-rose-400 bg-rose-50 text-rose-600 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                      : 'border-gray-300 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  onChange={e => {
                    const v = Number(e.target.value)
                    setVolume(v)
                    if (v > 0 && muted) setMuted(false)
                  }}
                  className="h-2 flex-1 cursor-pointer accent-blue-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    stopDemo()
                    stopAllVoices()
                  }}
                  className="flex items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <Square className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.stopBtn}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Secondary row: Bend depth & Label mode */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3.5 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-gray-600 dark:text-gray-400">
                {t.bendLabel}:
              </span>
              {[0, 1, 2, 3].map(depth => (
                <button
                  key={depth}
                  type="button"
                  disabled={playMode === 'chord' && depth > 0}
                  onClick={() => setBendDepth(depth)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    bendDepth === depth
                      ? 'border-amber-500 bg-amber-500 text-white'
                      : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {t.bendOptions[depth]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-gray-600 dark:text-gray-400">
                {t.labelModeTitle}:
              </span>
              {(['note', 'solfege', 'jianpu', 'key'] as HarmonicaLabelMode[]).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setLabelMode(mode)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    labelMode === mode
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                  }`}
                >
                  {t.labelModes[mode]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Readout Strip */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-r from-slate-50 via-white to-slate-50 px-4 py-3.5 shadow-sm dark:border-gray-800 dark:from-gray-900 dark:via-gray-900/90 dark:to-gray-900">
          {lastAnalysis ? (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    lastAnalysis.breath === 'blow'
                      ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                  }`}
                >
                  {lastAnalysis.breath === 'blow' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
                  {lastAnalysis.breath === 'blow' ? t.blowRow : t.drawRow}
                </span>
                <span className="font-mono text-lg font-bold text-gray-900 dark:text-white">
                  {lastAnalysis.notes.map(n => n.notation).join(' ')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                {lastAnalysis.chordName && (
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    {lastAnalysis.isSingleNote ? t.nowPlaying : t.chordBadge}: {lastAnalysis.chordName}
                  </span>
                )}
                {!lastAnalysis.chordName && lastAnalysis.intervalLabel && (
                  <span className="rounded-md bg-purple-100 px-2 py-0.5 font-semibold text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">
                    {t.intervalBadge}: {lastAnalysis.intervalLabel}
                  </span>
                )}
                {lastAnalysis.notes[0]?.isBend && (
                  <span className="rounded-md bg-orange-100 px-2 py-0.5 font-semibold text-orange-800 dark:bg-orange-900/40 dark:text-orange-300">
                    {t.bendBadge} -{lastAnalysis.notes[0].bendSemitones} st
                  </span>
                )}
                <span>
                  {t.pitchClassLabel}:{' '}
                  <strong className="font-mono text-gray-900 dark:text-white">
                    {lastAnalysis.notes.map(n => n.noteName).join(' - ')}
                  </strong>
                </span>
                <span>
                  {t.solfegeLabel}:{' '}
                  <strong className="text-gray-900 dark:text-white">
                    {lastAnalysis.notes.map(n => n.solfege).join(' - ')}
                  </strong>
                </span>
                {lastAnalysis.isSingleNote && lastAnalysis.notes[0] && (
                  <>
                    <span>
                      {t.freqLabel}:{' '}
                      <strong className="font-mono text-gray-900 dark:text-white">
                        {formatFrequency(lastAnalysis.notes[0].frequencyHz)}
                      </strong>
                    </span>
                    <span>
                      {t.midiLabel}:{' '}
                      <strong className="font-mono text-gray-900 dark:text-white">
                        {lastAnalysis.notes[0].midi}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <Music className="h-4 w-4 shrink-0" />
              <span>{t.noActiveNote}</span>
            </div>
          )}
        </div>

        {/* Interactive 10-Hole Harmonica Body */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-gray-600 dark:text-gray-400">{t.harmonicaHint}</p>
            <span className="text-[11px] text-gray-400 sm:hidden">{t.scrollHint}</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[660px] rounded-2xl border-2 border-slate-400/70 bg-gradient-to-b from-slate-200 via-slate-100 to-slate-300 p-3 shadow-inner dark:border-slate-600 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800">
              {/* Top cover plate header */}
              <div className="mb-2 flex items-center justify-between px-2 text-[11px] font-semibold tracking-wider text-slate-600 dark:text-slate-300">
                <span>10-HOLE RICHTER · KEY OF {currentKeyDef.label}</span>
                <span>A4 = 440 Hz</span>
              </div>

              {/* Blow Row (+) */}
              <div className="mb-1.5 grid grid-cols-[72px_repeat(10,minmax(0,1fr))] items-stretch gap-1.5">
                <div className="flex flex-col items-center justify-center rounded-lg bg-sky-100/90 px-1.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>{t.blowRow}</span>
                </div>
                {layout.map(({ hole, blow }) => {
                  const isActive = activeState?.breath === 'blow' && activeState.holes.includes(hole)
                  const isPracticeTarget = nextPracticeStep?.breath === 'blow' && nextPracticeStep.hole === hole
                  const isDemoTarget = demoStepIndex !== null && currentMelody.steps[demoStepIndex]?.breath === 'blow' && currentMelody.steps[demoStepIndex]?.hole === hole
                  return (
                    <button
                      key={`blow-${hole}`}
                      type="button"
                      onPointerDown={e => handlePadDown(hole, 'blow', e)}
                      onPointerEnter={() => handlePadEnter(hole, 'blow')}
                      className={`touch-none select-none flex flex-col items-center justify-between rounded-lg border px-1 py-2.5 text-center transition ${
                        isActive
                          ? 'scale-[0.97] border-sky-600 bg-sky-500 text-white shadow-md'
                          : isDemoTarget || isPracticeTarget
                            ? 'border-amber-500 bg-amber-100 text-amber-900 ring-2 ring-amber-400/70 dark:border-amber-400 dark:bg-amber-900/50 dark:text-amber-100'
                            : 'border-sky-200 bg-white/95 text-gray-800 hover:border-sky-400 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800/95 dark:text-gray-100 dark:hover:border-sky-500'
                      }`}
                    >
                      <span className={`text-[10px] font-mono ${isActive ? 'text-sky-100' : 'text-sky-600 dark:text-sky-400'}`}>
                        +{hole}
                      </span>
                      <span className="my-0.5 text-sm font-bold leading-tight">
                        {getPadLabel(hole, 'blow')}
                      </span>
                      <span className={`text-[9px] font-mono ${isActive ? 'text-sky-100' : 'text-gray-400'}`}>
                        {blow.maxBendSemitones > 0 ? `${blow.maxBendSemitones}b` : blow.keyLabel}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Comb / Hole Number Strip */}
              <div className="my-1.5 grid grid-cols-[72px_repeat(10,minmax(0,1fr))] items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-900 via-amber-800 to-amber-900 px-1 py-1.5 text-amber-100 shadow-inner">
                <div className="text-center text-[10px] font-semibold tracking-wide text-amber-200">
                  {t.holeHeader}
                </div>
                {layout.map(({ hole }) => (
                  <div
                    key={`comb-${hole}`}
                    className="mx-auto flex h-7 w-7 items-center justify-center rounded-md border border-amber-500/40 bg-zinc-950 font-mono text-xs font-bold text-amber-300 shadow-inner"
                  >
                    {hole}
                  </div>
                ))}
              </div>

              {/* Draw Row (-) */}
              <div className="mt-1.5 grid grid-cols-[72px_repeat(10,minmax(0,1fr))] items-stretch gap-1.5">
                <div className="flex flex-col items-center justify-center rounded-lg bg-rose-100/90 px-1.5 text-[11px] font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>{t.drawRow}</span>
                </div>
                {layout.map(({ hole, draw }) => {
                  const isActive = activeState?.breath === 'draw' && activeState.holes.includes(hole)
                  const isPracticeTarget = nextPracticeStep?.breath === 'draw' && nextPracticeStep.hole === hole
                  const isDemoTarget = demoStepIndex !== null && currentMelody.steps[demoStepIndex]?.breath === 'draw' && currentMelody.steps[demoStepIndex]?.hole === hole
                  return (
                    <button
                      key={`draw-${hole}`}
                      type="button"
                      onPointerDown={e => handlePadDown(hole, 'draw', e)}
                      onPointerEnter={() => handlePadEnter(hole, 'draw')}
                      className={`touch-none select-none flex flex-col items-center justify-between rounded-lg border px-1 py-2.5 text-center transition ${
                        isActive
                          ? 'scale-[0.97] border-rose-600 bg-rose-500 text-white shadow-md'
                          : isDemoTarget || isPracticeTarget
                            ? 'border-amber-500 bg-amber-100 text-amber-900 ring-2 ring-amber-400/70 dark:border-amber-400 dark:bg-amber-900/50 dark:text-amber-100'
                            : 'border-rose-200 bg-white/95 text-gray-800 hover:border-rose-400 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800/95 dark:text-gray-100 dark:hover:border-rose-500'
                      }`}
                    >
                      <span className={`text-[10px] font-mono ${isActive ? 'text-rose-100' : 'text-rose-600 dark:text-rose-400'}`}>
                        -{hole}
                      </span>
                      <span className="my-0.5 text-sm font-bold leading-tight">
                        {getPadLabel(hole, 'draw')}
                      </span>
                      <span className={`text-[9px] font-mono ${isActive ? 'text-rose-100' : 'text-gray-400'}`}>
                        {draw.maxBendSemitones > 0 ? `${draw.maxBendSemitones}b` : draw.keyLabel}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Shortcut hints */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-gray-600 dark:text-gray-300">{t.shortcutTitle}:</span>
            <span>{t.shortcutBlow}</span>
            <span>{t.shortcutDraw}</span>
            <span>{t.shortcutKey}</span>
            <span>{t.shortcutStop}</span>
          </div>
        </div>

        {/* Public-Domain Practice Melodies */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.melodyTitle}</h2>
              <select
                value={melodyId}
                onChange={e => handleSelectMelody(e.target.value as HarmonicaMelodyId)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              >
                {HARMONICA_MELODIES.map(m => (
                  <option key={m.id} value={m.id}>
                    {t.melodyNames[m.id]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                <span>{t.bpmLabel}:</span>
                <input
                  type="range"
                  min={MIN_BPM}
                  max={MAX_BPM}
                  step={2}
                  value={bpm}
                  onChange={e => setBpm(clampBpm(Number(e.target.value)))}
                  className="h-1.5 w-20 cursor-pointer accent-blue-600"
                />
                <span className="w-8 font-mono text-gray-900 dark:text-gray-100">{bpm}</span>
              </label>

              <button
                type="button"
                onClick={() => setLoopDemo(v => !v)}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  loopDemo
                    ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                    : 'border-gray-300 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                {t.loopLabel}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPracticeEnabled(v => !v)
                  setPracticeIndex(0)
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  practiceEnabled
                    ? 'border-amber-500 bg-amber-50 text-amber-700 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-gray-300 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                {t.practiceMode}
              </button>

              <button
                type="button"
                onClick={() => setPracticeIndex(0)}
                className="flex items-center gap-1 rounded-lg border border-gray-300 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.practiceReset}
              </button>

              <button
                type="button"
                onClick={isPlayingDemo ? stopDemo : startDemo}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
                  isPlayingDemo ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isPlayingDemo ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlayingDemo ? t.stopDemo : t.playDemo}
              </button>
            </div>
          </div>

          {practiceDone && (
            <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              {t.practiceDone}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {currentMelody.steps.map((step, idx) => {
              const notation = formatHoleNotation(step.hole, step.breath, step.bend ?? 0)
              const isCurrentDemo = demoStepIndex === idx
              const isNextPractice = practiceEnabled && !isPlayingDemo && practiceIndex === idx
              const isCompleted = practiceEnabled && !isPlayingDemo && idx < practiceIndex
              return (
                <button
                  key={`${melodyId}-${idx}`}
                  type="button"
                  onClick={() => previewMelodyStep(step.hole, step.breath, step.bend ?? 0)}
                  className={`flex min-w-[46px] flex-col items-center rounded-lg border px-2 py-1.5 text-xs transition ${
                    isCurrentDemo
                      ? 'border-blue-600 bg-blue-600 text-white shadow'
                      : isNextPractice
                        ? 'border-amber-500 bg-amber-100 font-bold text-amber-900 ring-2 ring-amber-400/60 dark:border-amber-400 dark:bg-amber-900/50 dark:text-amber-100'
                        : isCompleted
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : step.breath === 'blow'
                            ? 'border-sky-200 bg-sky-50/70 text-sky-900 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200'
                            : 'border-rose-200 bg-rose-50/70 text-rose-900 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
                  }`}
                >
                  <span className="font-mono text-xs font-bold">{notation}</span>
                  <span className="text-[10px] opacity-75">
                    {getHoleNote(step.hole, step.breath, keyId, step.bend ?? 0)?.pitchClass ?? ''}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 10-Hole Pitch & Bend Reference Chart */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.chartTitle}</h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t.chartSubtitle}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  <th className="px-2 py-2 font-medium">{t.holeHeader}</th>
                  <th className="px-2 py-2 font-medium">{t.chartBlow}</th>
                  <th className="px-2 py-2 font-medium">{t.chartDraw}</th>
                  <th className="px-2 py-2 font-medium">{t.chartBends}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {layout.map(({ hole, blow, draw }) => {
                  const bends = draw.availableBends.length > 0 ? draw.availableBends : blow.availableBends
                  const bendType = draw.availableBends.length > 0 ? '-' : blow.availableBends.length > 0 ? '+' : ''
                  return (
                    <tr key={`row-${hole}`} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                      <td className="px-2 py-2 font-mono font-bold text-gray-900 dark:text-gray-100">#{hole}</td>
                      <td className="px-2 py-2">
                        <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">{blow.noteName}</span>{' '}
                        <span className="text-gray-400">({formatFrequency(blow.frequencyHz)})</span>
                      </td>
                      <td className="px-2 py-2">
                        <span className="font-mono font-semibold text-rose-700 dark:text-rose-300">{draw.noteName}</span>{' '}
                        <span className="text-gray-400">({formatFrequency(draw.frequencyHz)})</span>
                      </td>
                      <td className="px-2 py-2">
                        {bends.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {bends.map(b => (
                              <span
                                key={b.semitones}
                                className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                              >
                                {bendType}
                                {hole}
                                {b.symbol} → {b.noteName}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400">{t.noBend}</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
