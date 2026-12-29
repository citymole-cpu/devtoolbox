import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalSpelling,
  type ChordPlayback,
  type Difficulty,
  type EarMode,
  type EarOption,
  type EarQuestion,
  type IntervalPlayback,
  type QuizHistoryItem,
  type QuizState,
  CHORD_DIFFICULTY_CONFIG,
  DEFAULT_A4_HZ,
  DIFFICULTIES,
  EAR_MODES,
  INTERVAL_DIFFICULTY_CONFIG,
  NOTE_DIFFICULTY_CONFIG,
  REFERENCE_A4_PRESETS,
  buildKeyboardKeys,
  createInitialQuizState,
  generateQuestion,
  getChordDef,
  getIntervalDef,
  midiToFreq,
  midiToNoteName,
  pitchClassToName,
  resetQuizState,
  setCurrentQuestion,
  submitAnswer,
} from '../../lib/earTraining'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Ear,
  Flame,
  History,
  Music,
  Piano,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Target,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  statScore: string
  statStreak: string
  statBest: (n: number) => string
  statAccuracy: string
  statAnswered: string
  resetStats: string
  modeLabel: string
  modes: Record<EarMode, string>
  modeHints: Record<EarMode, string>
  difficultyLabel: string
  difficulties: Record<Difficulty, string>
  difficultyDesc: Record<EarMode, Record<Difficulty, string>>
  spellingLabel: string
  spellingSharp: string
  spellingFlat: string
  intervalDirLabel: string
  intervalDirs: Record<IntervalPlayback, string>
  chordPlayLabel: string
  chordPlays: Record<ChordPlayback, string>
  a4Label: string
  volumeLabel: string
  mute: string
  unmute: string
  stageTitle: string
  playQuestion: string
  replayQuestion: string
  stopAudio: string
  playRefA4: string
  nextQuestion: string
  chooseAnswerPrompt: string
  correctBanner: (pts: number) => string
  wrongBanner: string
  answerLabel: string
  yourPickLabel: string
  semitonesUnit: (n: number) => string
  formulaLabel: string
  notesLabel: string
  shortcutsHint: string
  audioUnsupported: string
  pianoTitle: string
  pianoSubtitle: string
  showKeyLabels: string
  hideKeyLabels: string
  octaveShiftLabel: string
  octaveLow: string
  octaveMid: string
  historyTitle: string
  historyEmpty: string
  historySubtitle: string
  replayItem: string
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯浏览器 Web Audio 合成钢琴音色，零外部音频、零上传、零持久化（不写入 localStorage，刷新页面后重置）。',
    statScore: '总得分',
    statStreak: '当前连对',
    statBest: n => `最佳 ${n}`,
    statAccuracy: '正确率',
    statAnswered: '已作答',
    resetStats: '重置计分',
    modeLabel: '练习模式',
    modes: {
      note: '单音辨音名',
      interval: '双音辨音程',
      chord: '三和弦辨性质',
    },
    modeHints: {
      note: '听单个钢琴音，判断其音名（不限八度或按难度提示）',
      interval: '听两个音的关系，判断音程名称与半音跨度',
      chord: '听三和弦音响色彩，区分大/小/减/增三和弦',
    },
    difficultyLabel: '难度分级',
    difficulties: {
      easy: '简单',
      medium: '中等',
      hard: '困难',
    },
    difficultyDesc: {
      note: {
        easy: 'C4–B4 白键（7 音）',
        medium: 'C4–B4 全半音（12 音）',
        hard: 'C3–B5 三八度（12 音）',
      },
      interval: {
        easy: '5 种常用音程（C4–G4 起）',
        medium: '9 种常用音程（C4–A4 起）',
        hard: '全部 12 种音程（C3–C5 起）',
      },
      chord: {
        easy: '大三 / 小三（2 选 1）',
        medium: '大三 / 小三 / 减三（3 选 1）',
        hard: '大 / 小 / 减 / 增（4 选 1）',
      },
    },
    spellingLabel: '升降号',
    spellingSharp: '升号 ♯',
    spellingFlat: '降号 ♭',
    intervalDirLabel: '播音方式',
    intervalDirs: {
      ascending: '上行旋律',
      descending: '下行旋律',
      harmonic: '同时和声',
    },
    chordPlayLabel: '弹奏方式',
    chordPlays: {
      arpeggio: '分解琶音',
      block: '同时齐奏',
    },
    a4Label: '标准音 A4',
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stageTitle: '听音作答',
    playQuestion: '播放题目',
    replayQuestion: '重听 (R)',
    stopAudio: '停止',
    playRefA4: '参考音 A4',
    nextQuestion: '下一题 (Enter)',
    chooseAnswerPrompt: '点击下方选项或按数字键作答：',
    correctBanner: pts => `回答正确！+${pts} 分`,
    wrongBanner: '回答有误，再来听一次对照一下',
    answerLabel: '正确答案',
    yourPickLabel: '你的选择',
    semitonesUnit: n => `${n} 半音`,
    formulaLabel: '构成公式',
    notesLabel: '实际音高',
    shortcutsHint: '快捷键：R 重听 · 1–9 作答 · Enter / Space 下一题',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放合成音频。',
    pianoTitle: '钢琴键盘辅助辨音（练习模式）',
    pianoSubtitle: '随时点击琴键试听对比音高；作答后自动高亮本题实际音符。',
    showKeyLabels: '显示音名',
    hideKeyLabels: '隐藏音名',
    octaveShiftLabel: '音域',
    octaveLow: 'C3–C5',
    octaveMid: 'C4–C6',
    historyTitle: '本轮答题记录',
    historyEmpty: '暂无记录，播放并作答第一题后将在此显示（最多保留 20 条，仅内存）。',
    historySubtitle: '仅保存在当前页面内存',
    replayItem: '重听',
  },
  'en-US': {
    privacyNote: 'Pure browser Web Audio synthesized piano sound. Zero external audio, zero uploads, zero persistence (no localStorage — resets on refresh).',
    statScore: 'Score',
    statStreak: 'Streak',
    statBest: n => `Best ${n}`,
    statAccuracy: 'Accuracy',
    statAnswered: 'Answered',
    resetStats: 'Reset',
    modeLabel: 'Training Mode',
    modes: {
      note: 'Single Note',
      interval: 'Interval',
      chord: 'Triad Quality',
    },
    modeHints: {
      note: 'Listen to a single piano note and identify its pitch name',
      interval: 'Listen to two notes and identify the interval distance',
      chord: 'Listen to a triad and distinguish major, minor, diminished, or augmented',
    },
    difficultyLabel: 'Difficulty',
    difficulties: {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    },
    difficultyDesc: {
      note: {
        easy: 'C4–B4 white keys (7 notes)',
        medium: 'C4–B4 chromatic (12 notes)',
        hard: 'C3–B5 3 octaves (12 notes)',
      },
      interval: {
        easy: '5 core intervals (from C4–G4)',
        medium: '9 common intervals (from C4–A4)',
        hard: 'All 12 intervals (from C3–C5)',
      },
      chord: {
        easy: 'Major / Minor (2 choices)',
        medium: 'Major / Minor / Dim (3 choices)',
        hard: 'Maj / Min / Dim / Aug (4 choices)',
      },
    },
    spellingLabel: 'Accidentals',
    spellingSharp: 'Sharps ♯',
    spellingFlat: 'Flats ♭',
    intervalDirLabel: 'Playback',
    intervalDirs: {
      ascending: 'Ascending',
      descending: 'Descending',
      harmonic: 'Harmonic',
    },
    chordPlayLabel: 'Voicing',
    chordPlays: {
      arpeggio: 'Arpeggio',
      block: 'Block Chord',
    },
    a4Label: 'Ref A4',
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stageTitle: 'Listen & Answer',
    playQuestion: 'Play Question',
    replayQuestion: 'Replay (R)',
    stopAudio: 'Stop',
    playRefA4: 'Ref A4',
    nextQuestion: 'Next (Enter)',
    chooseAnswerPrompt: 'Pick an option below or press number keys:',
    correctBanner: pts => `Correct! +${pts} pts`,
    wrongBanner: 'Not quite — replay to compare the sound',
    answerLabel: 'Correct answer',
    yourPickLabel: 'Your choice',
    semitonesUnit: n => `${n} st`,
    formulaLabel: 'Formula',
    notesLabel: 'Actual notes',
    shortcutsHint: 'Shortcuts: R Replay · 1–9 Answer · Enter / Space Next',
    audioUnsupported: 'Web Audio API is not supported in this browser.',
    pianoTitle: 'Piano Helper Keyboard (Practice Mode)',
    pianoSubtitle: 'Click any key to audition pitches and compare. Question notes highlight after you answer.',
    showKeyLabels: 'Show Labels',
    hideKeyLabels: 'Hide Labels',
    octaveShiftLabel: 'Range',
    octaveLow: 'C3–C5',
    octaveMid: 'C4–C6',
    historyTitle: 'Session History',
    historyEmpty: 'No attempts yet. Answer your first question to log up to 20 recent items in memory.',
    historySubtitle: 'In-memory only',
    replayItem: 'Replay',
  },
  'ja-JP': {
    privacyNote: 'ブラウザ内の Web Audio でピアノ音色をリアルタイム合成。外部音源・通信・localStorage 保存なし（更新でリセット）。',
    statScore: 'スコア',
    statStreak: '連続正解',
    statBest: n => `最高 ${n}`,
    statAccuracy: '正答率',
    statAnswered: '回答数',
    resetStats: 'リセット',
    modeLabel: 'トレーニング種別',
    modes: {
      note: '単音（音名）',
      interval: '音程（2音）',
      chord: '三和音（性質）',
    },
    modeHints: {
      note: '単一のピアノ音を聴いて音名を答えます',
      interval: '2つの音の関係を聴いて音程を判別します',
      chord: '三和音の響きから長・短・減・増を見分けます',
    },
    difficultyLabel: '難易度',
    difficulties: {
      easy: '初級',
      medium: '中級',
      hard: '上級',
    },
    difficultyDesc: {
      note: {
        easy: 'C4–B4 白鍵（7音）',
        medium: 'C4–B4 半音階（12音）',
        hard: 'C3–B5 3オクターブ（12音）',
      },
      interval: {
        easy: '主要 5 音程（C4–G4 起）',
        medium: '定番 9 音程（C4–A4 起）',
        hard: '全 12 音程（C3–C5 起）',
      },
      chord: {
        easy: '長三和音 / 短三和音（2択）',
        medium: '長 / 短 / 減（3択）',
        hard: '長 / 短 / 減 / 増（4択）',
      },
    },
    spellingLabel: '臨時記号',
    spellingSharp: 'シャープ ♯',
    spellingFlat: 'フラット ♭',
    intervalDirLabel: '再生方向',
    intervalDirs: {
      ascending: '上行（順次）',
      descending: '下行（逆順）',
      harmonic: '同時（和声）',
    },
    chordPlayLabel: '弾き方',
    chordPlays: {
      arpeggio: 'アルペジオ',
      block: 'ブロック和音',
    },
    a4Label: '基準音 A4',
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stageTitle: '聴いて回答',
    playQuestion: '問題を再生',
    replayQuestion: 'もう一度聴く (R)',
    stopAudio: '停止',
    playRefA4: '基準音 A4',
    nextQuestion: '次の問題 (Enter)',
    chooseAnswerPrompt: '下の選択肢をクリックするか数字キーで回答：',
    correctBanner: pts => `正解！ +${pts} 点`,
    wrongBanner: '不正解 — もう一度聴いて響きを確認しましょう',
    answerLabel: '正解',
    yourPickLabel: 'あなたの回答',
    semitonesUnit: n => `${n} 半音`,
    formulaLabel: '構成',
    notesLabel: '出題音',
    shortcutsHint: 'ショートカット：R 再再生 · 1–9 回答 · Enter / Space 次へ',
    audioUnsupported: 'このブラウザは Web Audio API に対応していません。',
    pianoTitle: 'ピアノ鍵盤ヘルパー（練習モード）',
    pianoSubtitle: 'いつでも鍵盤をクリックして音高を確認可能。回答後に正解の音がハイライトされます。',
    showKeyLabels: '音名表示',
    hideKeyLabels: '音名非表示',
    octaveShiftLabel: '音域',
    octaveLow: 'C3–C5',
    octaveMid: 'C4–C6',
    historyTitle: '直近の履歴',
    historyEmpty: '履歴はまだありません。回答するとメモリ内に最大 20 件表示されます。',
    historySubtitle: 'メモリ内のみ',
    replayItem: '再再生',
  },
}

function getOptionLabel(opt: EarOption, lang: Language): string {
  if (lang === 'en-US') return opt.labelEn
  if (lang === 'ja-JP') return opt.labelJa
  return opt.labelZh
}

function getAnswerDisplay(
  mode: EarMode,
  answerId: string,
  midis: number[],
  spelling: AccidentalSpelling,
  lang: Language,
): { title: string; hint: string; formula?: string } {
  if (mode === 'note') {
    const midi = midis[0]
    const name = midi !== undefined ? midiToNoteName(midi, spelling, true) ?? '' : ''
    return { title: name, hint: '' }
  }
  if (mode === 'interval') {
    const def = getIntervalDef(answerId)
    if (!def) return { title: answerId, hint: '' }
    const title = lang === 'en-US' ? `${def.nameEn} (${def.short})` : lang === 'ja-JP' ? `${def.nameJa} (${def.short})` : `${def.nameZh} (${def.short})`
    const hint = lang === 'en-US' ? def.hintEn : lang === 'ja-JP' ? def.hintJa : def.hintZh
    return { title, hint, formula: `${def.semitones} ${lang === 'en-US' ? 'semitones' : lang === 'ja-JP' ? '半音' : '半音'}` }
  }
  const def = getChordDef(answerId)
  if (!def) return { title: answerId, hint: '' }
  const rootName = midis[0] !== undefined ? midiToNoteName(midis[0], spelling, true)?.replace(/\d+$/, '') ?? '' : ''
  const title =
    lang === 'en-US'
      ? `${rootName}${def.symbolSuffix} · ${def.nameEn}`
      : lang === 'ja-JP'
        ? `${rootName}${def.symbolSuffix} · ${def.nameJa}`
        : `${rootName}${def.symbolSuffix} · ${def.nameZh}`
  const hint = lang === 'en-US' ? def.hintEn : lang === 'ja-JP' ? def.hintJa : def.hintZh
  return { title, hint, formula: def.formula }
}

const OPTION_SHORTCUTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=']

export default function EarTraining() {
  const { language } = useI18n()
  const txt = LOCALE_TEXT[language]

  const [mode, setMode] = useState<EarMode>('note')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [spelling, setSpelling] = useState<AccidentalSpelling>('sharp')
  const [intervalDirection, setIntervalDirection] = useState<IntervalPlayback>('ascending')
  const [chordPlayback, setChordPlayback] = useState<ChordPlayback>('arpeggio')
  const [referenceA4, setReferenceA4] = useState<number>(DEFAULT_A4_HZ)
  const [volume, setVolume] = useState<number>(0.75)
  const [muted, setMuted] = useState<boolean>(false)
  const [showKeyLabels, setShowKeyLabels] = useState<boolean>(true)
  const [pianoRange, setPianoRange] = useState<'low' | 'mid'>('low')
  const [activeKeyMidis, setActiveKeyMidis] = useState<number[]>([])
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [quizState, setQuizState] = useState<QuizState>(() => createInitialQuizState())

  const seqRef = useRef(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timersRef = useRef<number[]>([])
  const activeNodesRef = useRef<AudioNode[]>([])

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    for (const node of activeNodesRef.current) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          ;(node as OscillatorNode).stop()
        }
        node.disconnect()
      } catch {
        // ignore already-stopped nodes
      }
    }
    activeNodesRef.current = []
    setIsPlaying(false)
    setActiveKeyMidis([])
  }, [])

  useEffect(() => {
    return () => {
      clearScheduled()
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [clearScheduled])

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) {
      setAudioError(txt.audioUnsupported)
      return null
    }
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new Ctx()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    setAudioError(null)
    return audioCtxRef.current
  }, [txt.audioUnsupported])

  // Synthesize a warm piano-like voice purely via Web Audio API.
  const triggerPianoNote = useCallback(
    (ctx: AudioContext, freq: number, startOffsetSec: number, durationSec: number, gainScale: number = 1) => {
      if (muted || volume <= 0) return
      const t0 = ctx.currentTime + Math.max(0, startOffsetSec)
      const peakGain = Math.min(0.45, volume * 0.28 * gainScale)

      const masterGain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(Math.min(4800, freq * 7.5), t0)
      filter.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 2.1), t0 + durationSec)
      filter.Q.setValueAtTime(0.8, t0)

      masterGain.gain.setValueAtTime(0.0001, t0)
      masterGain.gain.linearRampToValueAtTime(peakGain, t0 + 0.012)
      masterGain.gain.exponentialRampToValueAtTime(peakGain * 0.42, t0 + Math.min(0.18, durationSec * 0.35))
      masterGain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec)

      // Layered harmonics (fundamental + 2nd + soft 3rd + faint 4th)
      const partials: Array<{ mult: number; amp: number; type: OscillatorType }> = [
        { mult: 1, amp: 1.0, type: 'triangle' },
        { mult: 2, amp: 0.38, type: 'sine' },
        { mult: 3, amp: 0.14, type: 'sine' },
        { mult: 4, amp: 0.06, type: 'sine' },
      ]

      filter.connect(masterGain)
      masterGain.connect(ctx.destination)
      activeNodesRef.current.push(filter, masterGain)

      for (const p of partials) {
        const osc = ctx.createOscillator()
        const pGain = ctx.createGain()
        osc.type = p.type
        osc.frequency.setValueAtTime(freq * p.mult, t0)
        // Tiny realistic piano harmonic detune
        osc.detune.setValueAtTime(p.mult > 1 ? p.mult * 0.8 : 0, t0)
        pGain.gain.setValueAtTime(p.amp, t0)
        osc.connect(pGain)
        pGain.connect(filter)
        osc.start(t0)
        osc.stop(t0 + durationSec + 0.04)
        activeNodesRef.current.push(osc, pGain)
      }
    },
    [muted, volume],
  )

  const playMidis = useCallback(
    (
      midis: number[],
      style: 'single' | 'ascending' | 'descending' | 'harmonic' | 'arpeggio' | 'block',
      highlightKeys: boolean = false,
    ) => {
      clearScheduled()
      const ctx = getAudioContext()
      if (!ctx || midis.length === 0) return

      setIsPlaying(true)
      let totalMs = 1100

      if (style === 'single' || midis.length === 1) {
        const m = midis[0]
        const f = midiToFreq(m, referenceA4)
        if (f !== null) {
          triggerPianoNote(ctx, f, 0, 1.15, 1)
          if (highlightKeys) setActiveKeyMidis([m])
        }
        totalMs = 1150
      } else if (style === 'harmonic' || style === 'block') {
        const scale = midis.length >= 3 ? 0.68 : 0.82
        midis.forEach(m => {
          const f = midiToFreq(m, referenceA4)
          if (f !== null) triggerPianoNote(ctx, f, 0, 1.45, scale)
        })
        if (highlightKeys) setActiveKeyMidis(midis)
        totalMs = 1450
      } else if (style === 'arpeggio') {
        const step = 0.24
        midis.forEach((m, idx) => {
          const f = midiToFreq(m, referenceA4)
          if (f !== null) triggerPianoNote(ctx, f, idx * step, 1.25, 0.78)
          if (highlightKeys) {
            const tid = window.setTimeout(() => {
              setActiveKeyMidis(prev => (prev.includes(m) ? prev : [...prev, m]))
            }, idx * step * 1000)
            timersRef.current.push(tid)
          }
        })
        totalMs = (midis.length * step + 1.15) * 1000
      } else {
        // ascending or descending sequential
        const step = 0.56
        midis.forEach((m, idx) => {
          const f = midiToFreq(m, referenceA4)
          if (f !== null) triggerPianoNote(ctx, f, idx * step, 0.88, 0.95)
          if (highlightKeys) {
            const tid = window.setTimeout(() => {
              setActiveKeyMidis([m])
            }, idx * step * 1000)
            timersRef.current.push(tid)
          }
        })
        totalMs = (midis.length * step + 0.75) * 1000
      }

      const endTimer = window.setTimeout(() => {
        setIsPlaying(false)
        setActiveKeyMidis([])
      }, totalMs)
      timersRef.current.push(endTimer)
    },
    [clearScheduled, getAudioContext, referenceA4, triggerPianoNote],
  )

  const playQuestionAudio = useCallback(
    (q: EarQuestion | null, revealKeys: boolean) => {
      if (!q) return
      if (q.mode === 'note') {
        playMidis(q.midis, 'single', revealKeys)
      } else if (q.mode === 'interval') {
        playMidis(q.midis, q.intervalDirection ?? 'ascending', revealKeys)
      } else {
        playMidis(q.midis, q.chordPlayback ?? 'arpeggio', revealKeys)
      }
    },
    [playMidis],
  )

  const playHistoryAudio = useCallback(
    (item: QuizHistoryItem) => {
      if (item.mode === 'note') playMidis(item.midis, 'single', true)
      else if (item.mode === 'interval') playMidis(item.midis, item.intervalDirection ?? 'ascending', true)
      else playMidis(item.midis, item.chordPlayback ?? 'arpeggio', true)
    },
    [playMidis],
  )

  const makeNextQuestion = useCallback(
    (
      nextMode: EarMode,
      nextDiff: Difficulty,
      nextSpelling: AccidentalSpelling,
      nextIntDir: IntervalPlayback,
      nextChordPlay: ChordPlayback,
      nextA4: number,
      avoidAnswerId?: string,
    ): EarQuestion | null => {
      seqRef.current += 1
      return generateQuestion(nextMode, nextDiff, {
        spelling: nextSpelling,
        intervalDirection: nextIntDir,
        chordPlayback: nextChordPlay,
        referenceA4: nextA4,
        avoidAnswerId,
        questionSeq: seqRef.current,
      })
    },
    [],
  )

  // Initialize first question silently on mount (no autoplay until user clicks).
  useEffect(() => {
    const initial = makeNextQuestion('note', 'easy', 'sharp', 'ascending', 'arpeggio', DEFAULT_A4_HZ)
    if (initial) {
      setQuizState(prev => setCurrentQuestion(prev, initial))
    }
  }, [makeNextQuestion])

  const loadAndPlayNext = useCallback(
    (
      overrides?: Partial<{
        mode: EarMode
        difficulty: Difficulty
        spelling: AccidentalSpelling
        intervalDirection: IntervalPlayback
        chordPlayback: ChordPlayback
        referenceA4: number
        autoPlay: boolean
      }>,
    ) => {
      const m = overrides?.mode ?? mode
      const d = overrides?.difficulty ?? difficulty
      const sp = overrides?.spelling ?? spelling
      const iDir = overrides?.intervalDirection ?? intervalDirection
      const cPlay = overrides?.chordPlayback ?? chordPlayback
      const a4 = overrides?.referenceA4 ?? referenceA4
      const autoPlay = overrides?.autoPlay ?? true

      const prevAnswer = quizState.currentQuestion?.mode === m ? quizState.currentQuestion.answerId : undefined
      const q = makeNextQuestion(m, d, sp, iDir, cPlay, a4, prevAnswer)
      if (!q) return
      setQuizState(prev => setCurrentQuestion(prev, q))
      if (autoPlay) {
        playQuestionAudio(q, false)
      }
    },
    [mode, difficulty, spelling, intervalDirection, chordPlayback, referenceA4, quizState.currentQuestion, makeNextQuestion, playQuestionAudio],
  )

  const handleModeChange = (nextMode: EarMode) => {
    if (nextMode === mode) return
    clearScheduled()
    setMode(nextMode)
    loadAndPlayNext({ mode: nextMode, autoPlay: false })
  }

  const handleDifficultyChange = (nextDiff: Difficulty) => {
    if (nextDiff === difficulty) return
    clearScheduled()
    setDifficulty(nextDiff)
    loadAndPlayNext({ difficulty: nextDiff, autoPlay: false })
  }

  const handleSpellingChange = (nextSpelling: AccidentalSpelling) => {
    setSpelling(nextSpelling)
    // Rebuild current question options/labels in place if it's the note mode and unanswered
    setQuizState(prev => {
      const q = prev.currentQuestion
      if (!q) return prev
      const newRootName = midiToNoteName(q.rootMidi, nextSpelling, true) ?? q.rootName
      if (q.mode === 'note') {
        const cfg = NOTE_DIFFICULTY_CONFIG[q.difficulty]
        const rebuilt = generateQuestion('note', q.difficulty, {
          spelling: nextSpelling,
          referenceA4,
          questionSeq: seqRef.current,
          rng: () => 0,
        })
        if (!rebuilt) return prev
        // Preserve exact MIDI and answerId of current question
        const fixedOpts = cfg.pitchClasses.map(pc => {
          const match = rebuilt.options.find(o => o.id === String(pc))
          return match ?? { id: String(pc), labelZh: String(pc), labelEn: String(pc), labelJa: String(pc) }
        })
        return { ...prev, currentQuestion: { ...q, rootName: newRootName, options: fixedOpts } }
      }
      return { ...prev, currentQuestion: { ...q, rootName: newRootName } }
    })
  }

  const handleIntervalDirChange = (nextDir: IntervalPlayback) => {
    setIntervalDirection(nextDir)
    setQuizState(prev => {
      const q = prev.currentQuestion
      if (!q || q.mode !== 'interval') return prev
      const low = Math.min(...q.midis)
      const high = Math.max(...q.midis)
      const nextMidis = nextDir === 'descending' ? [high, low] : [low, high]
      const f0 = midiToFreq(nextMidis[0], referenceA4)
      const f1 = midiToFreq(nextMidis[1], referenceA4)
      if (f0 === null || f1 === null) return prev
      return {
        ...prev,
        currentQuestion: {
          ...q,
          midis: nextMidis,
          frequencies: [f0, f1],
          intervalDirection: nextDir,
        },
      }
    })
  }

  const handleChordPlayChange = (nextPlay: ChordPlayback) => {
    setChordPlayback(nextPlay)
    setQuizState(prev => {
      const q = prev.currentQuestion
      if (!q || q.mode !== 'chord') return prev
      return {
        ...prev,
        currentQuestion: {
          ...q,
          chordPlayback: nextPlay,
        },
      }
    })
  }

  const handleA4Change = (nextA4: number) => {
    setReferenceA4(nextA4)
    setQuizState(prev => {
      const q = prev.currentQuestion
      if (!q) return prev
      const freqs = q.midis.map(m => midiToFreq(m, nextA4))
      if (freqs.some(f => f === null)) return prev
      return { ...prev, currentQuestion: { ...q, frequencies: freqs as number[] } }
    })
  }

  const handleAnswer = useCallback(
    (optionId: string) => {
      setQuizState(prev => {
        const next = submitAnswer(prev, optionId)
        return next
      })
    },
    [],
  )

  const handleReset = () => {
    clearScheduled()
    const fresh = resetQuizState()
    const q = makeNextQuestion(mode, difficulty, spelling, intervalDirection, chordPlayback, referenceA4)
    setQuizState(q ? setCurrentQuestion(fresh, q) : fresh)
  }

  const handlePlayPianoKey = (midi: number) => {
    const ctx = getAudioContext()
    if (!ctx) return
    const f = midiToFreq(midi, referenceA4)
    if (f === null) return
    triggerPianoNote(ctx, f, 0, 1.0, 0.92)
    setActiveKeyMidis(prev => (prev.includes(midi) ? prev : [...prev, midi]))
    const tid = window.setTimeout(() => {
      setActiveKeyMidis(prev => prev.filter(x => x !== midi))
    }, 360)
    timersRef.current.push(tid)
  }

  // Keyboard shortcuts: R replay, 1-9/0/- option, Enter/Space next after answer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      const q = quizState.currentQuestion
      if (!q) return

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        playQuestionAudio(q, quizState.selectedAnswerId !== null)
        return
      }

      if ((e.key === 'Enter' || e.key === ' ') && quizState.selectedAnswerId !== null) {
        e.preventDefault()
        loadAndPlayNext({ autoPlay: true })
        return
      }

      if (quizState.selectedAnswerId === null) {
        const idx = OPTION_SHORTCUTS.indexOf(e.key)
        if (idx >= 0 && idx < q.options.length) {
          e.preventDefault()
          handleAnswer(q.options[idx].id)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [quizState.currentQuestion, quizState.selectedAnswerId, playQuestionAudio, loadAndPlayNext, handleAnswer])

  const currentQuestion = quizState.currentQuestion
  const isAnswered = quizState.selectedAnswerId !== null
  const revealedMidis = useMemo(() => {
    if (!isAnswered || !currentQuestion) return new Set<number>()
    return new Set(currentQuestion.midis)
  }, [isAnswered, currentQuestion])

  const pianoKeys = useMemo(
    () => (pianoRange === 'low' ? buildKeyboardKeys(48, 72) : buildKeyboardKeys(60, 84)),
    [pianoRange],
  )
  const whiteKeys = useMemo(() => pianoKeys.filter(k => !k.isBlack), [pianoKeys])
  const blackKeys = useMemo(() => pianoKeys.filter(k => k.isBlack), [pianoKeys])
  const whiteCount = whiteKeys.length

  const answerInfo = useMemo(() => {
    if (!currentQuestion || !isAnswered) return null
    return getAnswerDisplay(currentQuestion.mode, currentQuestion.answerId, currentQuestion.midis, spelling, language)
  }, [currentQuestion, isAnswered, spelling, language])

  const currentConfigSummary = useMemo(() => {
    if (mode === 'note') {
      const cfg = NOTE_DIFFICULTY_CONFIG[difficulty]
      return `${midiToNoteName(cfg.minMidi, spelling, true)}–${midiToNoteName(cfg.maxMidi, spelling, true)}`
    }
    if (mode === 'interval') {
      const cfg = INTERVAL_DIFFICULTY_CONFIG[difficulty]
      return `${cfg.intervalIds.length}`
    }
    const cfg = CHORD_DIFFICULTY_CONFIG[difficulty]
    return `${cfg.chordQualities.length}`
  }, [mode, difficulty, spelling])

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{txt.privacyNote}</span>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statScore}</div>
              <div className="text-xl font-bold tabular-nums">{quizState.score}</div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statStreak}</div>
              <div className="text-xl font-bold tabular-nums flex items-baseline gap-2">
                <span>{quizState.streak}</span>
                <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                  {txt.statBest(quizState.bestStreak)}
                </span>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statAccuracy}</div>
              <div className="text-xl font-bold tabular-nums">{quizState.accuracy.toFixed(1)}%</div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statAnswered}</div>
              <div className="text-xl font-bold tabular-nums">
                {quizState.correct} / {quizState.answered}
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{txt.resetStats}</span>
            </button>
          </div>
        </div>

        {/* Mode & Difficulty Settings Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Mode Tabs */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {txt.modeLabel}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {EAR_MODES.map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeChange(m)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                      mode === m
                        ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    {txt.modes[m]}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{txt.modeHints[mode]}</p>
            </div>

            {/* Difficulty Tabs */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center justify-between">
                <span>{txt.difficultyLabel}</span>
                <span className="font-mono text-[11px] normal-case text-gray-400">{currentConfigSummary}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDifficultyChange(d)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                      difficulty === d
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-200 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    {txt.difficulties[d]}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{txt.difficultyDesc[mode][difficulty]}</p>
            </div>
          </div>

          {/* Secondary options bar */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs sm:text-sm">
            {/* Accidental Spelling */}
            <div className="flex items-center gap-2">
              <span className="text-gray-500 dark:text-gray-400">{txt.spellingLabel}:</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                {(['sharp', 'flat'] as AccidentalSpelling[]).map(sp => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => handleSpellingChange(sp)}
                    className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                      spelling === sp
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {sp === 'sharp' ? txt.spellingSharp : txt.spellingFlat}
                  </button>
                ))}
              </div>
            </div>

            {/* Interval Direction */}
            {mode === 'interval' && (
              <div className="flex items-center gap-2">
                <span className="text-gray-500 dark:text-gray-400">{txt.intervalDirLabel}:</span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {(['ascending', 'descending', 'harmonic'] as IntervalPlayback[]).map(dir => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => handleIntervalDirChange(dir)}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                        intervalDirection === dir
                          ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {txt.intervalDirs[dir]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chord Playback */}
            {mode === 'chord' && (
              <div className="flex items-center gap-2">
                <span className="text-gray-500 dark:text-gray-400">{txt.chordPlayLabel}:</span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {(['arpeggio', 'block'] as ChordPlayback[]).map(cp => (
                    <button
                      key={cp}
                      type="button"
                      onClick={() => handleChordPlayChange(cp)}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                        chordPlayback === cp
                          ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {txt.chordPlays[cp]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Reference A4 */}
            <label className="flex items-center gap-2">
              <span className="text-gray-500 dark:text-gray-400">{txt.a4Label}:</span>
              <select
                value={referenceA4}
                onChange={e => handleA4Change(Number(e.target.value))}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-xs font-mono"
              >
                {REFERENCE_A4_PRESETS.map(hz => (
                  <option key={hz} value={hz}>
                    {hz} Hz
                  </option>
                ))}
              </select>
            </label>

            {/* Volume + Mute */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                aria-label={muted ? txt.unmute : txt.mute}
                title={muted ? txt.unmute : txt.mute}
                className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={e => {
                  const v = Number(e.target.value)
                  setVolume(v)
                  if (v > 0 && muted) setMuted(false)
                }}
                aria-label={txt.volumeLabel}
                className="w-24 accent-brand-600"
              />
            </div>
          </div>
        </div>

        {/* Quiz Stage */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Ear className={`w-5 h-5 text-brand-600 dark:text-brand-400 ${isPlaying ? 'animate-pulse' : ''}`} />
              <h2 className="text-base sm:text-lg font-semibold">{txt.stageTitle}</h2>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">{txt.shortcutsHint}</span>
          </div>

          {audioError && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-300">
              {audioError}
            </div>
          )}

          {/* Playback Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => playQuestionAudio(currentQuestion, isAnswered)}
              disabled={!currentQuestion}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold shadow-sm transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAnswered ? txt.replayQuestion : txt.playQuestion}</span>
            </button>

            {isPlaying && (
              <button
                type="button"
                onClick={clearScheduled}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Square className="w-4 h-4" />
                <span>{txt.stopAudio}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => playMidis([69], 'single', false)}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-medium transition-colors"
            >
              <Music className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span>{txt.playRefA4} ({referenceA4} Hz)</span>
            </button>

            <button
              type="button"
              onClick={() => loadAndPlayNext({ autoPlay: true })}
              className={`ml-auto inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-sm font-semibold transition-colors ${
                isAnswered
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                  : 'border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200'
              }`}
            >
              <span>{txt.nextQuestion}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Options Grid */}
          <div className="space-y-2">
            <div className="text-xs text-gray-500 dark:text-gray-400">{txt.chooseAnswerPrompt}</div>
            <div
              className={`grid gap-2.5 ${
                mode === 'note'
                  ? difficulty === 'easy'
                    ? 'grid-cols-4 sm:grid-cols-7'
                    : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6'
                  : mode === 'chord'
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
              }`}
            >
              {currentQuestion?.options.map((opt, idx) => {
                const isSelected = quizState.selectedAnswerId === opt.id
                const isCorrectOpt = currentQuestion.answerId === opt.id
                let styleClass =
                  'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-900 dark:text-gray-100 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-brand-50/60 dark:hover:bg-brand-950/30'
                if (isAnswered) {
                  if (isCorrectOpt) {
                    styleClass =
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 ring-2 ring-emerald-500/30'
                  } else if (isSelected && !isCorrectOpt) {
                    styleClass =
                      'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 ring-2 ring-red-400/20'
                  } else {
                    styleClass =
                      'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-400 dark:text-gray-500 opacity-70'
                  }
                }
                const shortcut = OPTION_SHORTCUTS[idx]
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleAnswer(opt.id)}
                    className={`relative flex flex-col items-center justify-center rounded-xl border px-3 py-3.5 text-center transition-all disabled:cursor-default ${styleClass}`}
                  >
                    {shortcut && (
                      <span className="absolute top-1.5 left-2 text-[10px] font-mono text-gray-400 dark:text-gray-500">
                        {shortcut}
                      </span>
                    )}
                    <span className="text-sm sm:text-base font-bold leading-snug">{getOptionLabel(opt, language)}</span>
                    {opt.subLabel && (
                      <span className="mt-0.5 text-[11px] font-mono opacity-75">{opt.subLabel}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Feedback banner */}
          {isAnswered && currentQuestion && answerInfo && (
            <div
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between ${
                quizState.lastResult === 'correct'
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-100'
                  : 'border-red-300 dark:border-red-800 bg-red-50/80 dark:bg-red-950/35 text-red-900 dark:text-red-100'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {quizState.lastResult === 'correct' ? (
                  <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-600 dark:text-red-400" />
                )}
                <div className="space-y-1 text-sm">
                  <div className="font-bold">
                    {quizState.lastResult === 'correct'
                      ? txt.correctBanner(quizState.lastPointsEarned)
                      : txt.wrongBanner}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm opacity-90">
                    <span>
                      <strong>{txt.answerLabel}:</strong> {answerInfo.title}
                    </span>
                    {answerInfo.formula && (
                      <span>
                        <strong>{txt.formulaLabel}:</strong> <span className="font-mono">{answerInfo.formula}</span>
                      </span>
                    )}
                    <span>
                      <strong>{txt.notesLabel}:</strong>{' '}
                      <span className="font-mono">
                        {currentQuestion.midis
                          .map(m => {
                            const name = midiToNoteName(m, spelling, true) ?? ''
                            const hz = midiToFreq(m, referenceA4)
                            return hz !== null ? `${name} (${hz.toFixed(1)}Hz)` : name
                          })
                          .join(' · ')}
                      </span>
                    </span>
                  </div>
                  {answerInfo.hint && <div className="text-xs opacity-80">{answerInfo.hint}</div>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => playQuestionAudio(currentQuestion, true)}
                className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-current/25 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 flex-shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{txt.replayItem}</span>
              </button>
            </div>
          )}
        </div>

        {/* Interactive Piano Helper */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 font-semibold text-sm sm:text-base">
                <Piano className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span>{txt.pianoTitle}</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{txt.pianoSubtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                {(['low', 'mid'] as const).map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPianoRange(r)}
                    className={`px-2.5 py-1 text-xs font-mono transition-colors ${
                      pianoRange === r
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {r === 'low' ? txt.octaveLow : txt.octaveMid}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowKeyLabels(v => !v)}
                className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {showKeyLabels ? txt.hideKeyLabels : txt.showKeyLabels}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="relative h-36 select-none min-w-[540px] rounded-lg overflow-hidden border border-gray-300 dark:border-gray-700 bg-gray-200 dark:bg-gray-800"
              role="group"
              aria-label={txt.pianoTitle}
            >
              {/* White keys */}
              <div className="flex h-full w-full">
                {whiteKeys.map(k => {
                  const isActive = activeKeyMidis.includes(k.midi)
                  const isRevealed = revealedMidis.has(k.midi)
                  const label = spelling === 'flat' ? k.nameFlat : k.nameSharp
                  return (
                    <button
                      key={k.midi}
                      type="button"
                      onClick={() => handlePlayPianoKey(k.midi)}
                      title={`${label} (${midiToFreq(k.midi, referenceA4)?.toFixed(1) ?? ''} Hz)`}
                      className={`relative flex-1 h-full border-r last:border-r-0 border-gray-300 dark:border-gray-600 flex flex-col justify-end items-center pb-2 text-[10px] font-mono transition-colors ${
                        isActive
                          ? 'bg-brand-200 dark:bg-brand-700 text-brand-950 dark:text-white'
                          : isRevealed
                            ? 'bg-emerald-200 dark:bg-emerald-700 text-emerald-950 dark:text-white'
                            : 'bg-white dark:bg-gray-100 hover:bg-gray-100 dark:hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      {showKeyLabels && (
                        <span className="leading-none">{k.pitchClass === 0 ? label : label.replace(/\d+$/, '')}</span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Black keys */}
              {blackKeys.map(k => {
                const isActive = activeKeyMidis.includes(k.midi)
                const isRevealed = revealedMidis.has(k.midi)
                const label = spelling === 'flat' ? k.nameFlat : k.nameSharp
                const widthPct = (100 / whiteCount) * 0.62
                const leftPct = ((k.whiteIndex + 1) / whiteCount) * 100 - widthPct / 2
                return (
                  <button
                    key={k.midi}
                    type="button"
                    onClick={() => handlePlayPianoKey(k.midi)}
                    title={`${label} (${midiToFreq(k.midi, referenceA4)?.toFixed(1) ?? ''} Hz)`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute top-0 h-[60%] z-10 rounded-b-md border border-gray-900 flex flex-col justify-end items-center pb-1.5 text-[9px] font-mono transition-colors shadow ${
                      isActive
                        ? 'bg-brand-500 text-white'
                        : isRevealed
                          ? 'bg-emerald-500 text-white'
                          : 'bg-gray-900 hover:bg-gray-700 text-gray-200'
                    }`}
                  >
                    {showKeyLabels && <span className="leading-none">{label.replace(/\d+$/, '')}</span>}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Session History */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm sm:text-base">
              <History className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span>{txt.historyTitle}</span>
            </div>
            <span className="text-xs text-gray-400">{txt.historySubtitle}</span>
          </div>

          {quizState.history.length === 0 ? (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 py-2">{txt.historyEmpty}</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {quizState.history.map(item => {
                const info = getAnswerDisplay(item.mode, item.answerId, item.midis, spelling, language)
                const pickInfo = getAnswerDisplay(item.mode, item.selectedAnswerId, item.midis, spelling, language)
                return (
                  <div key={item.questionId} className="py-2.5 flex items-center gap-3 text-xs sm:text-sm">
                    {item.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
                    )}
                    <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[11px] font-medium flex-shrink-0">
                      {txt.modes[item.mode]}
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-[11px] flex-shrink-0">
                      {txt.difficulties[item.difficulty]}
                    </span>
                    <span className="font-medium truncate">{info.title}</span>
                    {!item.isCorrect && (
                      <span className="text-xs text-red-500 dark:text-red-400 truncate hidden sm:inline">
                        ({txt.yourPickLabel}:{' '}
                        {item.mode === 'note'
                          ? (pitchClassToName(Number(item.selectedAnswerId), spelling, true) ?? item.selectedAnswerId)
                          : pickInfo.title})
                      </span>
                    )}
                    <span className="ml-auto font-mono text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                      {item.isCorrect ? `+${item.pointsEarned}` : '0'}
                    </span>
                    <button
                      type="button"
                      onClick={() => playHistoryAudio(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-xs hover:bg-gray-50 dark:hover:bg-gray-800 flex-shrink-0"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span className="hidden sm:inline">{txt.replayItem}</span>
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
