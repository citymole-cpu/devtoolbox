import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalSpelling,
  type FretboardRange,
  type LocateStringMode,
  type NotePoolMode,
  type RangeValidationError,
  type TrainerMode,
  type TrainerQuestion,
  type TrainerState,
  DEFAULT_A4_HZ,
  DEFAULT_MAX_FRET,
  DEFAULT_MIN_FRET,
  DOUBLE_DOT_FRETS,
  MAX_FRET,
  MIN_FRET,
  REFERENCE_A4_PRESETS,
  SINGLE_DOT_FRETS,
  STRINGS_HIGH_TO_LOW,
  createInitialTrainerState,
  formatPitchClass,
  generateQuestion,
  getAllowedPitchClasses,
  getFretNote,
  midiToFreq,
  resetTrainerState,
  submitIdentifyAnswer,
  submitLocateAnswer,
  validateFretboardRange,
} from '../../lib/guitarFretboardTrainer'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Guitar,
  History,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  statCorrect: string
  statStreak: string
  statBest: (n: number) => string
  statAccuracy: string
  resetStats: string
  modeLabel: string
  modeIdentify: string
  modeLocate: string
  modeIdentifyDesc: string
  modeLocateDesc: string
  spellingLabel: string
  spellingSharp: string
  spellingFlat: string
  spellingBoth: string
  notePoolLabel: string
  notePoolNatural: string
  notePoolChromatic: string
  locateStringLabel: string
  locateAnyString: string
  locateSpecificString: string
  fretRangeLabel: string
  fretMinLabel: string
  fretMaxLabel: string
  fretUnit: (n: number) => string
  openFretLabel: string
  stringsLabel: string
  allStrings: string
  bassStrings: string
  trebleStrings: string
  stringChip: (num: number, openName: string) => string
  stringLabelFull: (num: number) => string
  a4Label: string
  volumeLabel: string
  mute: string
  unmute: string
  showAllNotes: string
  hideAllNotes: string
  showAllHint: string
  stageIdentifyTitle: string
  stageLocateTitle: string
  identifyPrompt: (stringNum: number, fret: number) => string
  locatePromptAny: (note: string) => string
  locatePromptSpecific: (note: string, stringNum: number) => string
  playNote: string
  replayNote: string
  nextQuestion: string
  chooseNoteHint: string
  clickFretHint: string
  correctBanner: string
  wrongBanner: string
  correctNoteLabel: string
  yourPickLabel: string
  allPositionsNote: (count: number) => string
  shortcutsHint: string
  audioUnsupported: string
  fretboardTitle: string
  fretboardSubtitle: string
  openColumn: string
  scrollTip: string
  historyTitle: string
  historySubtitle: string
  historyEmpty: string
  historyIdentify: (stringNum: number, fret: number, target: string) => string
  historyLocate: (target: string, stringNum: number | null) => string
  historyClicked: (stringNum: number, fret: number, note: string) => string
  rangeErrors: Record<RangeValidationError, string>
  lastPreviewLabel: string
  enharmonicHint: (other: string) => string
  midiLabel: string
  freqLabel: string
  presetLabels: Record<string, string>
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '纯浏览器本地运行与合成音高，不上传数据，练习记录仅保存在当前页面内存（刷新即清空，不写入 localStorage）。',
    statCorrect: '正确 / 总题',
    statStreak: '当前连对',
    statBest: n => `最佳 ${n}`,
    statAccuracy: '正确率',
    resetStats: '重置统计',
    modeLabel: '练习模式',
    modeIdentify: '看位置选音名',
    modeLocate: '看音名点位置',
    modeIdentifyDesc: '指板上高亮某个弦与品格，选择对应的音名（自动支持等音拼写）。',
    modeLocateDesc: '给出目标音名，在指板的允许范围内点击任意对应位置。',
    spellingLabel: '升降号拼写',
    spellingSharp: '升号 ♯',
    spellingFlat: '降号 ♭',
    spellingBoth: '双拼 ♯/♭',
    notePoolLabel: '音符范围',
    notePoolNatural: '自然音（7 音）',
    notePoolChromatic: '全部十二音',
    locateStringLabel: '找音要求',
    locateAnyString: '任意弦均可',
    locateSpecificString: '指定某一弦',
    fretRangeLabel: '品格范围',
    fretMinLabel: '起始品',
    fretMaxLabel: '结束品',
    fretUnit: n => (n === 0 ? '空弦 (0)' : `${n} 品`),
    openFretLabel: '空弦',
    stringsLabel: '练习弦范围',
    allStrings: '全部 6 弦',
    bassStrings: '低音 6–4 弦',
    trebleStrings: '高音 3–1 弦',
    stringChip: (num, openName) => `${num}弦 ${openName}`,
    stringLabelFull: num => `第 ${num} 弦`,
    a4Label: 'A4 基准',
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    showAllNotes: '显示全部音名',
    hideAllNotes: '隐藏音名提示',
    showAllHint: '作答期间默认隐藏以避免剧透；开启后可随时浏览学习整块指板并点击听音。',
    stageIdentifyTitle: '当前题目 · 认音',
    stageLocateTitle: '当前题目 · 找音',
    identifyPrompt: (s, f) => `第 ${s} 弦 · ${f === 0 ? '空弦 (0 品)' : `第 ${f} 品`} 是什么音？`,
    locatePromptAny: note => `请在指板高亮范围内点击任意「${note}」`,
    locatePromptSpecific: (note, s) => `请在第 ${s} 弦（高亮范围）内点击「${note}」`,
    playNote: '播放目标音',
    replayNote: '重听 (R)',
    nextQuestion: '下一题',
    chooseNoteHint: '点击下方音名按钮作答，也可先播放听音高：',
    clickFretHint: '直接点击下方指板对应弦与品格作答（不在范围内已置灰）：',
    correctBanner: '回答正确！',
    wrongBanner: '再接再厉！',
    correctNoteLabel: '正确音高',
    yourPickLabel: '你的选择',
    allPositionsNote: count => `当前范围内共有 ${count} 个匹配位置，已在指板上高亮。`,
    shortcutsHint: '快捷键：R 重听目标音 · Enter 下一题',
    audioUnsupported: '当前浏览器不支持 Web Audio 音频播放，但仍可正常进行视觉训练。',
    fretboardTitle: '标准调弦吉他指板（E2–A2–D3–G3–B3–E4）',
    fretboardSubtitle: '点击任意格可试听音高；从上至下为 1 弦（高音 e）→ 6 弦（低音 E）。',
    openColumn: '空弦 0',
    scrollTip: '窄屏可左右滑动查看全部品格',
    historyTitle: '本页练习记录',
    historySubtitle: '仅保存最近 20 题于内存，点击播放可重听目标音',
    historyEmpty: '尚未作答。完成第一题后会在此显示记录。',
    historyIdentify: (s, f, target) => `${s}弦${f === 0 ? '空弦' : `${f}品`} → ${target}`,
    historyLocate: (target, s) => (s ? `第 ${s} 弦找 ${target}` : `任意弦找 ${target}`),
    historyClicked: (s, f, note) => `点了 ${s}弦${f === 0 ? '空弦' : `${f}品`}（${note}）`,
    rangeErrors: {
      INVALID_FRET: '品格必须为 0–15 之间的整数，已自动恢复有效范围。',
      FRET_OUT_OF_RANGE: '品格超出 0–15 范围，已自动限制到有效范围。',
      MIN_GREATER_THAN_MAX: '起始品不能大于结束品，已自动为你对调。',
      EMPTY_STRINGS: '请至少选择一根弦，已自动恢复全部 6 弦。',
      INVALID_STRING: '检测到无效弦编号，已自动过滤。',
    },
    lastPreviewLabel: '刚刚试听',
    enharmonicHint: other => `等音 ${other}`,
    midiLabel: 'MIDI',
    freqLabel: '频率',
    presetLabels: {
      '0-5': '0–5 品',
      '0-7': '0–7 品',
      '0-12': '0–12 品',
      '0-15': '0–15 品',
      '5-12': '5–12 品',
    },
  },
  'en-US': {
    privacyNote: 'Runs 100% locally in your browser with synthesized Web Audio. No uploads; progress stays in memory only (cleared on refresh, no localStorage).',
    statCorrect: 'Correct / Total',
    statStreak: 'Streak',
    statBest: n => `Best ${n}`,
    statAccuracy: 'Accuracy',
    resetStats: 'Reset Stats',
    modeLabel: 'Practice Mode',
    modeIdentify: 'Identify Note',
    modeLocate: 'Find on Fretboard',
    modeIdentifyDesc: 'A string & fret position is highlighted—pick the correct note name (enharmonic equivalents match).',
    modeLocateDesc: 'Given a target note name, click a matching position within your active fretboard range.',
    spellingLabel: 'Accidental Spelling',
    spellingSharp: 'Sharps ♯',
    spellingFlat: 'Flats ♭',
    spellingBoth: 'Both ♯/♭',
    notePoolLabel: 'Note Pool',
    notePoolNatural: 'Natural (7)',
    notePoolChromatic: 'Chromatic (12)',
    locateStringLabel: 'Find Rule',
    locateAnyString: 'Any String',
    locateSpecificString: 'Specific String',
    fretRangeLabel: 'Fret Range',
    fretMinLabel: 'From Fret',
    fretMaxLabel: 'To Fret',
    fretUnit: n => (n === 0 ? 'Open (0)' : `Fret ${n}`),
    openFretLabel: 'Open',
    stringsLabel: 'Active Strings',
    allStrings: 'All 6',
    bassStrings: 'Bass 6–4',
    trebleStrings: 'Treble 3–1',
    stringChip: (num, openName) => `S${num} ${openName}`,
    stringLabelFull: num => `String ${num}`,
    a4Label: 'A4 Ref',
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    showAllNotes: 'Show All Notes',
    hideAllNotes: 'Hide Notes',
    showAllHint: 'Hidden during quiz to avoid spoilers; toggle on to study the whole fretboard and audition notes.',
    stageIdentifyTitle: 'Question · Identify',
    stageLocateTitle: 'Question · Locate',
    identifyPrompt: (s, f) => `What note is on String ${s}, ${f === 0 ? 'Open (Fret 0)' : `Fret ${f}`}?`,
    locatePromptAny: note => `Click any "${note}" inside the active fretboard range`,
    locatePromptSpecific: (note, s) => `Click "${note}" on String ${s} (active range)`,
    playNote: 'Play Target',
    replayNote: 'Replay (R)',
    nextQuestion: 'Next Question',
    chooseNoteHint: 'Select the matching note below, or listen to the pitch first:',
    clickFretHint: 'Click directly on the fretboard below (out-of-range cells are dimmed):',
    correctBanner: 'Correct!',
    wrongBanner: 'Not quite—keep practicing!',
    correctNoteLabel: 'Target Pitch',
    yourPickLabel: 'Your Pick',
    allPositionsNote: count => `${count} matching position${count === 1 ? '' : 's'} highlighted on the fretboard.`,
    shortcutsHint: 'Shortcuts: R replay pitch · Enter next question',
    audioUnsupported: 'Web Audio is unavailable in this browser; visual training still works.',
    fretboardTitle: 'Standard Tuning Fretboard (E2–A2–D3–G3–B3–E4)',
    fretboardSubtitle: 'Click any cell to audition its pitch. Top row is 1st string (high e), bottom row is 6th string (low E).',
    openColumn: 'Open 0',
    scrollTip: 'Swipe horizontally on small screens to view all frets',
    historyTitle: 'Session History',
    historySubtitle: 'Last 20 attempts in memory; click play to hear the target note',
    historyEmpty: 'No attempts yet. Your answers will appear here.',
    historyIdentify: (s, f, target) => `S${s} ${f === 0 ? 'Open' : `F${f}`} → ${target}`,
    historyLocate: (target, s) => (s ? `Find ${target} on S${s}` : `Find ${target} (any)`),
    historyClicked: (s, f, note) => `Clicked S${s} ${f === 0 ? 'Open' : `F${f}`} (${note})`,
    rangeErrors: {
      INVALID_FRET: 'Frets must be integers between 0 and 15. Reverted to a safe range.',
      FRET_OUT_OF_RANGE: 'Fret value exceeded 0–15. Clamped to valid bounds.',
      MIN_GREATER_THAN_MAX: 'Start fret cannot exceed end fret. Swapped automatically.',
      EMPTY_STRINGS: 'Select at least one string. Restored all 6 strings.',
      INVALID_STRING: 'Invalid string number detected and filtered out.',
    },
    lastPreviewLabel: 'Last played',
    enharmonicHint: other => `aka ${other}`,
    midiLabel: 'MIDI',
    freqLabel: 'Freq',
    presetLabels: {
      '0-5': 'Frets 0–5',
      '0-7': 'Frets 0–7',
      '0-12': 'Frets 0–12',
      '0-15': 'Frets 0–15',
      '5-12': 'Frets 5–12',
    },
  },
  'ja-JP': {
    privacyNote: 'ブラウザ内で完結し Web Audio でリアルタイム合成。送信なし・履歴はメモリ内のみ（再読込で消去、localStorage 未使用）。',
    statCorrect: '正解 / 問題数',
    statStreak: '連続正解',
    statBest: n => `最高 ${n}`,
    statAccuracy: '正答率',
    resetStats: 'リセット',
    modeLabel: '練習モード',
    modeIdentify: '位置から音名',
    modeLocate: '音名から位置',
    modeIdentifyDesc: '指板上のハイライトされた弦・フレットの音名を答えます（異名同音対応）。',
    modeLocateDesc: '指定された音名に一致する位置を、練習範囲内の指板でクリックします。',
    spellingLabel: '臨時記号表記',
    spellingSharp: 'シャープ ♯',
    spellingFlat: 'フラット ♭',
    spellingBoth: '併記 ♯/♭',
    notePoolLabel: '出題音',
    notePoolNatural: '幹音（7音）',
    notePoolChromatic: '全12音',
    locateStringLabel: '位置指定',
    locateAnyString: 'どの弦でも可',
    locateSpecificString: '弦を指定',
    fretRangeLabel: 'フレット範囲',
    fretMinLabel: '開始',
    fretMaxLabel: '終了',
    fretUnit: n => (n === 0 ? '開放 (0)' : `${n}F`),
    openFretLabel: '開放',
    stringsLabel: '練習する弦',
    allStrings: '全6弦',
    bassStrings: '低音 6–4弦',
    trebleStrings: '高音 3–1弦',
    stringChip: (num, openName) => `${num}弦 ${openName}`,
    stringLabelFull: num => `${num}弦`,
    a4Label: 'A4 基準',
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    showAllNotes: '全音名を表示',
    hideAllNotes: '音名を隠す',
    showAllHint: '解答中はネタバレ防止のため非表示。ON にすると指板全体の学習・試聴ができます。',
    stageIdentifyTitle: '問題 · 音名当て',
    stageLocateTitle: '問題 · 位置当て',
    identifyPrompt: (s, f) => `${s}弦・${f === 0 ? '開放弦 (0F)' : `${f}フレット`} の音名は？`,
    locatePromptAny: note => `ハイライト範囲内で「${note}」の位置をクリックしてください`,
    locatePromptSpecific: (note, s) => `${s}弦（範囲内）の「${note}」をクリックしてください`,
    playNote: '音を再生',
    replayNote: '再再生 (R)',
    nextQuestion: '次の問題',
    chooseNoteHint: '下の音名ボタンで回答してください（音でヒントを得ることもできます）：',
    clickFretHint: '下の指板の該当する弦・フレットをクリックして回答（範囲外は暗表示）：',
    correctBanner: '正解！',
    wrongBanner: '惜しい！もう一度確認しましょう',
    correctNoteLabel: '正解の音高',
    yourPickLabel: 'あなたの回答',
    allPositionsNote: count => `範囲内の該当位置 ${count} か所を指板上にハイライトしました。`,
    shortcutsHint: 'ショートカット：R 再再生 · Enter 次の問題',
    audioUnsupported: 'このブラウザでは Web Audio 再生に対応していませんが、視覚練習はそのまま利用できます。',
    fretboardTitle: 'レギュラーチューニング指板（E2–A2–D3–G3–B3–E4）',
    fretboardSubtitle: '任意のマスをクリックして試聴できます。上が1弦（高音e）、下が6弦（低音E）です。',
    openColumn: '開放 0',
    scrollTip: '狭い画面では横にスクロールして全フレットを表示',
    historyTitle: '練習履歴（メモリ内）',
    historySubtitle: '直近20問を保持・再生ボタンで正解音を聞き直せます',
    historyEmpty: 'まだ回答がありません。回答するとここに表示されます。',
    historyIdentify: (s, f, target) => `${s}弦${f === 0 ? '開放' : `${f}F`} → ${target}`,
    historyLocate: (target, s) => (s ? `${s}弦で ${target}` : `任意の弦で ${target}`),
    historyClicked: (s, f, note) => `${s}弦${f === 0 ? '開放' : `${f}F`}（${note}）を選択`,
    rangeErrors: {
      INVALID_FRET: 'フレットは 0〜15 の整数である必要があります。安全な範囲へ自動修正しました。',
      FRET_OUT_OF_RANGE: 'フレットが 0〜15 の範囲外です。有効範囲内に調整しました。',
      MIN_GREATER_THAN_MAX: '開始フレットが終了を超えているため自動で入れ替えました。',
      EMPTY_STRINGS: '最低1本の弦を選択してください。全6弦に戻しました。',
      INVALID_STRING: '無効な弦番号を除外しました。',
    },
    lastPreviewLabel: '直前の試聴',
    enharmonicHint: other => `異名同音 ${other}`,
    midiLabel: 'MIDI',
    freqLabel: '周波数',
    presetLabels: {
      '0-5': '0–5F',
      '0-7': '0–7F',
      '0-12': '0–12F',
      '0-15': '0–15F',
      '5-12': '5–12F',
    },
  },
}

const FRET_PRESETS: readonly { key: string; min: number; max: number }[] = [
  { key: '0-5', min: 0, max: 5 },
  { key: '0-7', min: 0, max: 7 },
  { key: '0-12', min: 0, max: 12 },
  { key: '0-15', min: 0, max: 15 },
  { key: '5-12', min: 5, max: 12 },
]

const ALL_FRETS: readonly number[] = Array.from({ length: MAX_FRET - MIN_FRET + 1 }, (_, i) => MIN_FRET + i)

interface PreviewInfo {
  stringNumber: number
  fret: number
  midi: number
  label: string
  freqHz: number
}

export default function GuitarFretboardTrainer() {
  const { language } = useI18n()
  const txt = LOCALE_TEXT[language] ?? LOCALE_TEXT['zh-CN']

  const [mode, setMode] = useState<TrainerMode>('identify')
  const [spelling, setSpelling] = useState<AccidentalSpelling>('sharp')
  const [notePool, setNotePool] = useState<NotePoolMode>('natural')
  const [locateStringMode, setLocateStringMode] = useState<LocateStringMode>('any')
  const [range, setRange] = useState<FretboardRange>({
    minFret: DEFAULT_MIN_FRET,
    maxFret: DEFAULT_MAX_FRET,
    strings: [6, 5, 4, 3, 2, 1],
  })
  const [rangeWarning, setRangeWarning] = useState<RangeValidationError | null>(null)
  const [referenceA4, setReferenceA4] = useState<number>(DEFAULT_A4_HZ)
  const [volume, setVolume] = useState<number>(0.7)
  const [muted, setMuted] = useState<boolean>(false)
  const [showAllNotes, setShowAllNotes] = useState<boolean>(false)
  const [audioSupported, setAudioSupported] = useState<boolean>(true)
  const [lastPreview, setLastPreview] = useState<PreviewInfo | null>(null)

  const [trainerState, setTrainerState] = useState<TrainerState>(() => createInitialTrainerState())
  const questionCounterRef = useRef<number>(1)
  const [question, setQuestion] = useState<TrainerQuestion | null>(() =>
    generateQuestion(1, {
      mode: 'identify',
      notePool: 'natural',
      locateStringMode: 'any',
      range: { minFret: DEFAULT_MIN_FRET, maxFret: DEFAULT_MAX_FRET, strings: [6, 5, 4, 3, 2, 1] },
    }),
  )

  const audioCtxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) setAudioSupported(false)
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [])

  const playGuitarMidi = useCallback(
    (midi: number, durationSec = 1.15) => {
      if (muted || volume <= 0.001) return
      const freq = midiToFreq(midi, referenceA4)
      if (!freq || !Number.isFinite(freq)) return

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) {
        setAudioSupported(false)
        return
      }
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx()
      }
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }

      const now = ctx.currentTime
      const master = ctx.createGain()
      const peakGain = Math.min(0.42, volume * 0.42)
      master.gain.setValueAtTime(0.0001, now)
      master.gain.linearRampToValueAtTime(peakGain, now + 0.008)
      master.gain.exponentialRampToValueAtTime(peakGain * 0.42, now + 0.14)
      master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

      // Plucked string low-pass filter envelope (bright attack -> warm decay)
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.Q.setValueAtTime(1.1, now)
      filter.frequency.setValueAtTime(Math.min(7200, freq * 8.5), now)
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.1), now + durationSec * 0.85)

      // Fundamental (triangle) + warm 2nd harmonic (sawtooth soft layer)
      const osc1 = ctx.createOscillator()
      osc1.type = 'triangle'
      osc1.frequency.setValueAtTime(freq, now)

      const osc2 = ctx.createOscillator()
      osc2.type = 'sawtooth'
      osc2.frequency.setValueAtTime(freq, now)
      const g2 = ctx.createGain()
      g2.gain.setValueAtTime(0.28, now)

      const osc3 = ctx.createOscillator()
      osc3.type = 'sine'
      osc3.frequency.setValueAtTime(freq * 2, now)
      const g3 = ctx.createGain()
      g3.gain.setValueAtTime(0.14, now)

      osc1.connect(filter)
      osc2.connect(g2)
      g2.connect(filter)
      osc3.connect(g3)
      g3.connect(filter)

      // Short subtle pick attack transient noise burst
      const noiseLen = Math.floor(ctx.sampleRate * 0.018)
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate)
      const data = noiseBuf.getChannelData(0)
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / noiseLen)
      }
      const noise = ctx.createBufferSource()
      noise.buffer = noiseBuf
      const noiseGain = ctx.createGain()
      noiseGain.gain.setValueAtTime(0.18, now)
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018)
      noise.connect(noiseGain)
      noiseGain.connect(filter)

      filter.connect(master)
      master.connect(ctx.destination)

      osc1.start(now)
      osc2.start(now)
      osc3.start(now)
      noise.start(now)

      osc1.stop(now + durationSec + 0.03)
      osc2.stop(now + durationSec + 0.03)
      osc3.stop(now + durationSec + 0.03)
      noise.stop(now + 0.025)
    },
    [muted, referenceA4, volume],
  )

  const createNextQuestion = useCallback(
    (
      overrides?: Partial<{
        mode: TrainerMode
        notePool: NotePoolMode
        locateStringMode: LocateStringMode
        range: FretboardRange
      }>,
      autoPlay = false,
    ) => {
      const nextMode = overrides?.mode ?? mode
      const nextPool = overrides?.notePool ?? notePool
      const nextLocateMode = overrides?.locateStringMode ?? locateStringMode
      const nextRange = overrides?.range ?? range
      questionCounterRef.current += 1
      const nextQ = generateQuestion(
        questionCounterRef.current,
        { mode: nextMode, notePool: nextPool, locateStringMode: nextLocateMode, range: nextRange },
        question?.dedupeKey ?? null,
      )
      setQuestion(nextQ)
      if (autoPlay && nextQ) {
        playGuitarMidi(nextQ.referenceMidi)
      }
    },
    [locateStringMode, mode, notePool, playGuitarMidi, question?.dedupeKey, range],
  )

  const answered = question !== null && trainerState.lastResult?.questionId === question.id
  const lastResult = answered ? trainerState.lastResult : null

  const applyRangeChange = useCallback(
    (nextRaw: FretboardRange) => {
      const check = validateFretboardRange(nextRaw)
      setRangeWarning(check.valid ? null : check.error)
      setRange(check.normalized)
      createNextQuestion({ range: check.normalized })
    },
    [createNextQuestion],
  )

  const handleModeChange = useCallback(
    (nextMode: TrainerMode) => {
      if (nextMode === mode) return
      setMode(nextMode)
      createNextQuestion({ mode: nextMode })
    },
    [createNextQuestion, mode],
  )

  const handleNotePoolChange = useCallback(
    (nextPool: NotePoolMode) => {
      if (nextPool === notePool) return
      setNotePool(nextPool)
      createNextQuestion({ notePool: nextPool })
    },
    [createNextQuestion, notePool],
  )

  const handleLocateStringModeChange = useCallback(
    (nextLocateMode: LocateStringMode) => {
      if (nextLocateMode === locateStringMode) return
      setLocateStringMode(nextLocateMode)
      createNextQuestion({ locateStringMode: nextLocateMode })
    },
    [createNextQuestion, locateStringMode],
  )

  const handleToggleString = useCallback(
    (stringNumber: number) => {
      const exists = range.strings.includes(stringNumber)
      if (exists && range.strings.length === 1) return // keep at least 1 string
      const nextStrings = exists
        ? range.strings.filter(s => s !== stringNumber)
        : [...range.strings, stringNumber].sort((a, b) => b - a)
      applyRangeChange({ ...range, strings: nextStrings })
    },
    [applyRangeChange, range],
  )

  const handleIdentifySubmit = useCallback(
    (pitchClass: number) => {
      if (!question || question.mode !== 'identify' || answered) return
      const nextState = submitIdentifyAnswer(trainerState, question, pitchClass)
      if (!nextState) return
      setTrainerState(nextState)
      playGuitarMidi(question.referenceMidi)
    },
    [answered, playGuitarMidi, question, trainerState],
  )

  const handleCellClick = useCallback(
    (stringNumber: number, fret: number) => {
      const note = getFretNote(stringNumber, fret, spelling, referenceA4)
      if (!note) return
      playGuitarMidi(note.midi)
      setLastPreview({
        stringNumber,
        fret,
        midi: note.midi,
        label: note.fullLabel,
        freqHz: note.frequencyHz,
      })

      if (question && question.mode === 'locate' && !answered) {
        const nextState = submitLocateAnswer(trainerState, question, stringNumber, fret, range)
        if (nextState) {
          setTrainerState(nextState)
        }
      }
    },
    [answered, playGuitarMidi, question, range, referenceA4, spelling, trainerState],
  )

  // Keyboard shortcuts: R replay target pitch, Enter next question (after answered)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return
      }
      if (e.key === 'r' || e.key === 'R') {
        if (question) {
          e.preventDefault()
          playGuitarMidi(question.referenceMidi)
        }
      } else if (e.key === 'Enter' && answered) {
        e.preventDefault()
        createNextQuestion(undefined, true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [answered, createNextQuestion, playGuitarMidi, question])

  const answerOptions = useMemo(() => getAllowedPitchClasses(notePool), [notePool])

  const activeStringSet = useMemo(() => new Set(range.strings), [range.strings])

  const validPositionSet = useMemo(() => {
    const set = new Set<string>()
    if (!question) return set
    for (const p of question.validPositions) {
      set.add(`${p.stringNumber}:${p.fret}`)
    }
    return set
  }, [question])

  const targetNoteLabel = question ? formatPitchClass(question.targetPitchClass, spelling, true) : ''
  const targetNoteFullInfo = useMemo(() => {
    if (!question || question.targetString === null || question.targetFret === null) return null
    return getFretNote(question.targetString, question.targetFret, spelling, referenceA4)
  }, [question, referenceA4, spelling])

  const targetEnharmonicAlt = useMemo(() => {
    if (!question) return null
    const s = formatPitchClass(question.targetPitchClass, 'sharp', true)
    const f = formatPitchClass(question.targetPitchClass, 'flat', true)
    if (s === f) return null
    if (spelling === 'sharp') return f
    if (spelling === 'flat') return s
    return null
  }, [question, spelling])

  const currentFreq = question ? midiToFreq(question.referenceMidi, referenceA4) : null

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{txt.privacyNote}</span>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statCorrect}</div>
              <div className="text-xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {trainerState.correct} / {trainerState.total}
              </div>
            </div>
            <Target className="w-5 h-5 text-brand-500 opacity-80" />
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statStreak}</div>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {trainerState.streak}
                </span>
                <span className="text-[11px] text-gray-400">{txt.statBest(trainerState.bestStreak)}</span>
              </div>
            </div>
            <Flame className="w-5 h-5 text-amber-500 opacity-80" />
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{txt.statAccuracy}</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {trainerState.total > 0 ? `${trainerState.accuracy.toFixed(1)}%` : '—'}
              </div>
            </div>
            <Award className="w-5 h-5 text-emerald-500 opacity-80" />
          </div>

          <button
            type="button"
            onClick={() => {
              setTrainerState(resetTrainerState())
              createNextQuestion()
            }}
            className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/80 px-4 py-3 flex items-center justify-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{txt.resetStats}</span>
          </button>
        </div>

        {/* Settings Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Mode */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.modeLabel}</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleModeChange('identify')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    mode === 'identify'
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {txt.modeIdentify}
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('locate')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    mode === 'locate'
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {txt.modeLocate}
                </button>
              </div>
              <p className="text-[11px] text-gray-400 leading-snug">
                {mode === 'identify' ? txt.modeIdentifyDesc : txt.modeLocateDesc}
              </p>
            </div>

            {/* Spelling */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.spellingLabel}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['sharp', 'flat', 'both'] as const).map(sp => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpelling(sp)}
                    className={`px-2 py-2 rounded-lg text-xs font-medium border transition-colors ${
                      spelling === sp
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {sp === 'sharp' ? txt.spellingSharp : sp === 'flat' ? txt.spellingFlat : txt.spellingBoth}
                  </button>
                ))}
              </div>
            </div>

            {/* Note Pool */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.notePoolLabel}</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleNotePoolChange('natural')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    notePool === 'natural'
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {txt.notePoolNatural}
                </button>
                <button
                  type="button"
                  onClick={() => handleNotePoolChange('chromatic')}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    notePool === 'chromatic'
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {txt.notePoolChromatic}
                </button>
              </div>
            </div>

            {/* Locate string rule / Audio Ref */}
            <div className="space-y-1.5">
              {mode === 'locate' ? (
                <>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.locateStringLabel}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLocateStringModeChange('any')}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        locateStringMode === 'any'
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                      }`}
                    >
                      {txt.locateAnyString}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLocateStringModeChange('specific')}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        locateStringMode === 'specific'
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                      }`}
                    >
                      {txt.locateSpecificString}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.a4Label}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {REFERENCE_A4_PRESETS.map(hz => (
                      <button
                        key={hz}
                        type="button"
                        onClick={() => setReferenceA4(hz)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-mono border transition-colors ${
                          referenceA4 === hz
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                        }`}
                      >
                        {hz}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 pt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Fret range */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.fretRangeLabel}</span>
                <div className="flex flex-wrap gap-1">
                  {FRET_PRESETS.map(p => {
                    const active = range.minFret === p.min && range.maxFret === p.max
                    return (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => applyRangeChange({ ...range, minFret: p.min, maxFret: p.max })}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                        }`}
                      >
                        {txt.presetLabels[p.key]}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                  <span>{txt.fretMinLabel}</span>
                  <select
                    value={range.minFret}
                    onChange={e => applyRangeChange({ ...range, minFret: Number(e.target.value) })}
                    className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-xs font-mono"
                  >
                    {ALL_FRETS.map(f => (
                      <option key={f} value={f}>
                        {txt.fretUnit(f)}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="text-gray-400">—</span>
                <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                  <span>{txt.fretMaxLabel}</span>
                  <select
                    value={range.maxFret}
                    onChange={e => applyRangeChange({ ...range, maxFret: Number(e.target.value) })}
                    className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-xs font-mono"
                  >
                    {ALL_FRETS.map(f => (
                      <option key={f} value={f}>
                        {txt.fretUnit(f)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {rangeWarning && (
                <p className="text-xs text-amber-600 dark:text-amber-400">{txt.rangeErrors[rangeWarning]}</p>
              )}
            </div>

            {/* String filter */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{txt.stringsLabel}</span>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => applyRangeChange({ ...range, strings: [6, 5, 4, 3, 2, 1] })}
                    className="px-2 py-0.5 rounded text-[11px] border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-brand-400"
                  >
                    {txt.allStrings}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRangeChange({ ...range, strings: [6, 5, 4] })}
                    className="px-2 py-0.5 rounded text-[11px] border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-brand-400"
                  >
                    {txt.bassStrings}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRangeChange({ ...range, strings: [3, 2, 1] })}
                    className="px-2 py-0.5 rounded text-[11px] border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-brand-400"
                  >
                    {txt.trebleStrings}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[6, 5, 4, 3, 2, 1].map(sn => {
                  const spec = STRINGS_HIGH_TO_LOW.find(s => s.stringNumber === sn)!
                  const isActive = activeStringSet.has(sn)
                  return (
                    <button
                      key={sn}
                      type="button"
                      onClick={() => handleToggleString(sn)}
                      aria-pressed={isActive}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                        isActive
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-amber-400'
                      }`}
                    >
                      {txt.stringChip(sn, spec.openName)}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Audio + Study View Bar */}
          <div className="border-t border-gray-100 dark:border-gray-800 pt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5 text-brand-500" />}
                <span>{muted ? txt.unmute : txt.mute}</span>
              </button>
              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <span>{txt.volumeLabel}</span>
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
                  className="w-24 accent-brand-600"
                />
              </label>
              {mode === 'locate' && (
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <span>{txt.a4Label}:</span>
                  {REFERENCE_A4_PRESETS.map(hz => (
                    <button
                      key={hz}
                      type="button"
                      onClick={() => setReferenceA4(hz)}
                      className={`px-2 py-0.5 rounded font-mono border text-[11px] ${
                        referenceA4 === hz
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {hz}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllNotes(v => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  showAllNotes
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {showAllNotes ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showAllNotes ? txt.hideAllNotes : txt.showAllNotes}</span>
              </button>
            </div>
          </div>
          {!audioSupported && (
            <p className="text-xs text-amber-600 dark:text-amber-400">{txt.audioUnsupported}</p>
          )}
        </div>

        {/* Question Stage */}
        {question && (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400">
                  <Guitar className="w-4 h-4" />
                  <span>{question.mode === 'identify' ? txt.stageIdentifyTitle : txt.stageLocateTitle}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                  {question.mode === 'identify'
                    ? txt.identifyPrompt(question.targetString!, question.targetFret!)
                    : question.targetString !== null
                      ? txt.locatePromptSpecific(targetNoteLabel, question.targetString)
                      : txt.locatePromptAny(targetNoteLabel)}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => playGuitarMidi(question.referenceMidi)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>{answered ? txt.replayNote : txt.playNote}</span>
                </button>
                <button
                  type="button"
                  onClick={() => createNextQuestion(undefined, false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm font-medium text-gray-800 dark:text-gray-100 transition-colors"
                >
                  <span>{txt.nextQuestion}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Identify Mode Answer Buttons */}
            {question.mode === 'identify' ? (
              <div className="space-y-2">
                <p className="text-xs text-gray-500 dark:text-gray-400">{txt.chooseNoteHint}</p>
                <div
                  className={`grid gap-2 ${
                    answerOptions.length === 7
                      ? 'grid-cols-4 sm:grid-cols-7'
                      : 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-12'
                  }`}
                >
                  {answerOptions.map(pc => {
                    const label = formatPitchClass(pc, spelling, true)
                    const isTarget = pc === question.targetPitchClass
                    const isPicked = lastResult?.selectedPitchClass === pc
                    let cls =
                      'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/40'
                    if (answered) {
                      if (isTarget) {
                        cls = 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                      } else if (isPicked && !isTarget) {
                        cls = 'border-red-500 bg-red-500 text-white shadow-sm'
                      } else {
                        cls = 'border-gray-200 dark:border-gray-800 bg-gray-100/60 dark:bg-gray-800/40 text-gray-400'
                      }
                    }
                    return (
                      <button
                        key={pc}
                        type="button"
                        disabled={answered}
                        onClick={() => handleIdentifySubmit(pc)}
                        className={`py-2.5 px-2 rounded-lg border font-mono font-semibold text-sm sm:text-base transition-colors ${cls} disabled:cursor-default`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-gray-400">{txt.clickFretHint}</p>
            )}

            {/* Instant Feedback Banner */}
            {lastResult && (
              <div
                className={`rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm ${
                  lastResult.isCorrect
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                    : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-100'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {lastResult.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-600 dark:text-red-400" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      {lastResult.isCorrect ? txt.correctBanner : txt.wrongBanner}
                    </div>
                    <div className="text-xs flex flex-wrap items-center gap-x-3 gap-y-1 opacity-90">
                      <span>
                        {txt.correctNoteLabel}:{' '}
                        <strong className="font-mono">
                          {targetNoteFullInfo ? targetNoteFullInfo.fullLabel : targetNoteLabel}
                        </strong>
                        {targetEnharmonicAlt && ` (${txt.enharmonicHint(targetEnharmonicAlt)})`}
                      </span>
                      {currentFreq !== null && (
                        <span className="font-mono">
                          {txt.freqLabel}: {currentFreq.toFixed(1)} Hz · {txt.midiLabel} {question.referenceMidi}
                        </span>
                      )}
                      {!lastResult.isCorrect && (
                        <span>
                          {txt.yourPickLabel}:{' '}
                          <strong className="font-mono">
                            {question.mode === 'locate' && lastResult.selectedString !== null && lastResult.selectedFret !== null
                              ? `${txt.stringLabelFull(lastResult.selectedString)} · ${
                                  lastResult.selectedFret === 0 ? txt.openFretLabel : `${lastResult.selectedFret}F`
                                } (${formatPitchClass(lastResult.selectedPitchClass, spelling, true)})`
                              : formatPitchClass(lastResult.selectedPitchClass, spelling, true)}
                          </strong>
                        </span>
                      )}
                      {question.mode === 'locate' && (
                        <span>{txt.allPositionsNote(question.validPositions.length)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-400">
              <span>{txt.shortcutsHint}</span>
              {lastPreview && (
                <span className="font-mono">
                  {txt.lastPreviewLabel}: {txt.stringLabelFull(lastPreview.stringNumber)} ·{' '}
                  {lastPreview.fret === 0 ? txt.openFretLabel : `${lastPreview.fret}F`} ·{' '}
                  <strong>{lastPreview.label}</strong> ({lastPreview.freqHz.toFixed(1)} Hz)
                </span>
              )}
            </div>
          </div>
        )}

        {/* Interactive Visual Fretboard */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-gray-100">
                {txt.fretboardTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">{txt.fretboardSubtitle}</p>
            </div>
            <span className="text-[11px] text-gray-400">{showAllNotes ? txt.showAllNotes : txt.showAllHint}</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[920px] select-none">
              {/* Top fret numbers */}
              <div className="flex items-center mb-1">
                <div className="w-12 flex-shrink-0" />
                {ALL_FRETS.map(fret => {
                  const inRange = fret >= range.minFret && fret <= range.maxFret
                  const isMarker = SINGLE_DOT_FRETS.includes(fret) || DOUBLE_DOT_FRETS.includes(fret)
                  return (
                    <div
                      key={fret}
                      className={`text-center font-mono text-[11px] py-0.5 ${
                        fret === 0 ? 'w-[60px] flex-shrink-0 pr-1.5' : 'flex-1 min-w-[52px]'
                      } ${
                        inRange
                          ? isMarker
                            ? 'font-bold text-amber-600 dark:text-amber-400'
                            : 'font-semibold text-gray-700 dark:text-gray-200'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    >
                      {fret === 0 ? txt.openColumn : fret}
                    </div>
                  )
                })}
              </div>

              {/* Fretboard wooden body */}
              <div className="rounded-lg overflow-hidden border border-amber-900/40 dark:border-amber-950 bg-gradient-to-b from-amber-900 via-[#5a3921] to-amber-950 shadow-inner relative">
                {STRINGS_HIGH_TO_LOW.map((spec, rowIdx) => {
                  const stringInRange = activeStringSet.has(spec.stringNumber)
                  return (
                    <div key={spec.stringNumber} className="flex items-stretch h-11 relative">
                      {/* String label gutter */}
                      <div
                        className={`w-12 flex-shrink-0 flex flex-col items-center justify-center border-r border-black/30 text-[10px] font-mono leading-tight z-10 ${
                          stringInRange
                            ? 'bg-gray-900/90 text-amber-200'
                            : 'bg-gray-900/95 text-gray-500'
                        }`}
                      >
                        <span className="font-bold">{spec.stringNumber}</span>
                        <span>
                          {spec.openName}
                          {spec.openOctave}
                        </span>
                      </div>

                      {/* Frets 0..15 */}
                      {ALL_FRETS.map(fret => {
                        const cellKey = `${spec.stringNumber}:${fret}`
                        const inRange = stringInRange && fret >= range.minFret && fret <= range.maxFret
                        const note = getFretNote(spec.stringNumber, fret, spelling, referenceA4)!

                        const isIdentifyTarget =
                          question?.mode === 'identify' &&
                          question.targetString === spec.stringNumber &&
                          question.targetFret === fret

                        const isLocateValidPos =
                          question?.mode === 'locate' && answered && validPositionSet.has(cellKey)

                        const isWrongClick =
                          answered &&
                          lastResult !== null &&
                          !lastResult.isCorrect &&
                          question?.mode === 'locate' &&
                          lastResult.selectedString === spec.stringNumber &&
                          lastResult.selectedFret === fret

                        const isCorrectClick =
                          answered &&
                          lastResult !== null &&
                          lastResult.isCorrect &&
                          question?.mode === 'locate' &&
                          lastResult.selectedString === spec.stringNumber &&
                          lastResult.selectedFret === fret

                        const showSingleDot =
                          rowIdx === 2 && SINGLE_DOT_FRETS.includes(fret)
                        const showDoubleDotTop = rowIdx === 1 && DOUBLE_DOT_FRETS.includes(fret)
                        const showDoubleDotBottom = rowIdx === 4 && DOUBLE_DOT_FRETS.includes(fret)

                        // Badge visibility logic
                        let badgeClass = ''
                        let badgeText = ''

                        if (isIdentifyTarget) {
                          if (answered) {
                            badgeClass = lastResult?.isCorrect
                              ? 'bg-emerald-500 text-white ring-2 ring-emerald-200 shadow-lg scale-105'
                              : 'bg-amber-500 text-white ring-2 ring-amber-200 shadow-lg scale-105'
                            badgeText = note.label
                          } else {
                            badgeClass = 'bg-brand-500 text-white ring-2 ring-white shadow-lg animate-pulse scale-110'
                            badgeText = '?'
                          }
                        } else if (isWrongClick) {
                          badgeClass = 'bg-red-500 text-white ring-2 ring-red-200 shadow-lg scale-105'
                          badgeText = note.label
                        } else if (isCorrectClick || isLocateValidPos) {
                          badgeClass = 'bg-emerald-500 text-white ring-2 ring-emerald-200 shadow-md scale-105'
                          badgeText = note.label
                        } else if (showAllNotes) {
                          badgeClass = inRange
                            ? 'bg-amber-100/95 text-gray-900 border border-amber-300 shadow-sm'
                            : 'bg-gray-800/75 text-gray-400 border border-gray-600/50'
                          badgeText = note.label
                        }

                        // Highlight locate target string gently when specific-string mode is active
                        const isSpecificLocateString =
                          question?.mode === 'locate' &&
                          question.targetString === spec.stringNumber &&
                          inRange &&
                          !answered

                        return (
                          <button
                            key={fret}
                            type="button"
                            onClick={() => handleCellClick(spec.stringNumber, fret)}
                            title={`${txt.stringLabelFull(spec.stringNumber)} · ${
                              fret === 0 ? txt.openFretLabel : `${fret}F`
                            }${answered || showAllNotes ? ` · ${note.fullLabel} (${note.frequencyHz.toFixed(1)} Hz)` : ''}`}
                            className={`relative flex items-center justify-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
                              fret === 0
                                ? 'w-[60px] flex-shrink-0 bg-stone-800/90 border-r-[5px] border-stone-200 dark:border-stone-300'
                                : 'flex-1 min-w-[52px] border-r-2 border-stone-300/60'
                            } ${
                              !inRange
                                ? 'bg-black/45 opacity-45 hover:opacity-75'
                                : isSpecificLocateString
                                  ? 'bg-brand-500/20 hover:bg-brand-400/35'
                                  : 'hover:bg-white/10'
                            } transition-colors`}
                          >
                            {/* Fret inlay marker dots (rendered behind string) */}
                            {showSingleDot && (
                              <span className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-100/75 shadow-inner z-0" />
                            )}
                            {showDoubleDotTop && (
                              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-100/75 shadow-inner z-0" />
                            )}
                            {showDoubleDotBottom && (
                              <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-100/75 shadow-inner z-0" />
                            )}

                            {/* Realistic guitar string line */}
                            <span
                              className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 z-[1]"
                              style={{
                                height: `${spec.gaugePx}px`,
                                background: spec.wound
                                  ? 'linear-gradient(180deg, #f3e2c7 0%, #c6a076 45%, #7c5b37 100%)'
                                  : 'linear-gradient(180deg, #ffffff 0%, #d4d4d8 60%, #71717a 100%)',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.45)',
                              }}
                            />

                            {/* Note badge */}
                            {badgeText ? (
                              <span
                                className={`relative z-10 min-w-[28px] h-7 px-1.5 rounded-full flex items-center justify-center font-mono font-bold text-[11px] leading-none transition-transform ${badgeClass}`}
                              >
                                {badgeText}
                              </span>
                            ) : (
                              <span className="relative z-10 w-6 h-6 rounded-full bg-white/0 group-hover:bg-white/25 border border-transparent group-hover:border-white/60 transition-colors" />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </div>

              {/* Bottom fret numbers mirror */}
              <div className="flex items-center mt-1">
                <div className="w-12 flex-shrink-0" />
                {ALL_FRETS.map(fret => {
                  const isMarker = SINGLE_DOT_FRETS.includes(fret) || DOUBLE_DOT_FRETS.includes(fret)
                  return (
                    <div
                      key={fret}
                      className={`text-center font-mono text-[10px] ${
                        fret === 0 ? 'w-[60px] flex-shrink-0 pr-1.5' : 'flex-1 min-w-[52px]'
                      } ${isMarker ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-gray-400'}`}
                    >
                      {isMarker ? (DOUBLE_DOT_FRETS.includes(fret) ? '••' : '•') : ''}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-gray-400 sm:hidden">{txt.scrollTip}</p>
        </div>

        {/* Session History */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
              <History className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span>{txt.historyTitle}</span>
            </div>
            <span className="text-xs text-gray-400">{txt.historySubtitle}</span>
          </div>

          {trainerState.history.length === 0 ? (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 py-1">{txt.historyEmpty}</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {trainerState.history.map(item => {
                const targetName = formatPitchClass(item.targetPitchClass, spelling, true)
                const pickName = formatPitchClass(item.selectedPitchClass, spelling, true)
                return (
                  <div
                    key={item.questionId}
                    className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
                      )}
                      <div className="truncate">
                        <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                          {item.mode === 'identify'
                            ? txt.historyIdentify(item.targetString!, item.targetFret!, targetName)
                            : txt.historyLocate(targetName, item.targetString)}
                        </span>
                        {!item.isCorrect && (
                          <span className="ml-2 text-xs text-red-500 dark:text-red-400 font-mono">
                            {item.mode === 'locate' && item.selectedString !== null && item.selectedFret !== null
                              ? txt.historyClicked(item.selectedString, item.selectedFret, pickName)
                              : `${txt.yourPickLabel}: ${pickName}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => playGuitarMidi(item.referenceMidi)}
                      title={txt.playNote}
                      className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 flex-shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" />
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
