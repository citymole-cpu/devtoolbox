import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalPreference,
  type SynthTone,
  MAJOR_KEY_OPTIONS,
  MINOR_KEY_OPTIONS,
  SAMPLE_SONGS,
  buildCapoChart,
  chordToMidiNotes,
  computeCapoShapeKey,
  computeSemitoneDiff,
  midiToFreq,
  transposeSongText,
} from '../../lib/songTransposer'
import {
  ArrowLeftRight,
  Check,
  Copy,
  Guitar,
  Minus,
  Music,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  samplesLabel: string
  sourceKeyLabel: string
  sourceKeyAuto: (detected: string | null) => string
  targetKeyLabel: string
  targetKeyPlaceholder: string
  semitonesLabel: string
  resetShift: string
  spellingLabel: string
  spellingAuto: string
  spellingSharp: string
  spellingFlat: string
  unicodeGlyphs: string
  preserveAlignment: string
  inputTitle: string
  inputPlaceholder: string
  outputTitle: string
  highlightToggle: string
  copyResult: string
  copied: string
  applyOutputToInput: string
  clearInput: string
  formatHint: string
  statsChords: (n: number) => string
  statsUnique: (n: number) => string
  statsSkipped: (n: number) => string
  statsSpelling: (s: string) => string
  detectedPrefix: string
  sharpWord: string
  flatWord: string
  noChordsWarning: string
  uniqueChordsTitle: string
  uniqueChordsHint: string
  // Audio
  audioTitle: string
  toneLabel: string
  tones: Record<SynthTone, string>
  volumeLabel: string
  mute: string
  unmute: string
  stop: string
  playOriginal: string
  playTransposed: string
  playCompare: string
  audioUnsupported: string
  auditionChordLabel: (orig: string, trans: string) => string
  // Capo
  capoTitle: string
  capoSubtitle: string
  capoSoundingKey: string
  capoFretLabel: string
  capoNoCapo: string
  capoShapeResult: (fret: number, shape: string, sounding: string) => string
  capoApplyShapes: string
  capoTableFret: string
  capoTableShape: string
  capoTableFamily: string
  capoTableTag: string
  capoTableAction: string
  capoFriendly: string
  capoStandard: string
  capoApplyRow: string
  // Help
  usageTipsTitle: string
  usageTips: readonly string[]
  majorGroup: string
  minorGroup: string
}

const TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '全部移调计算与 Web Audio 合成均在浏览器本地完成，不上传歌词、不写入 localStorage（关闭或刷新页面后内容不保留）。',
    samplesLabel: '公版示例',
    sourceKeyLabel: '原调（自动识别可覆盖）',
    sourceKeyAuto: d => (d ? `自动识别：${d}` : '自动识别'),
    targetKeyLabel: '目标调',
    targetKeyPlaceholder: '跟随半音偏移',
    semitonesLabel: '半音移调',
    resetShift: '归零',
    spellingLabel: '升降号拼写',
    spellingAuto: '自动',
    spellingSharp: '♯ 升号',
    spellingFlat: '♭ 降号',
    unicodeGlyphs: '使用 ♯/♭ 符号',
    preserveAlignment: '尽量保持歌词对齐',
    inputTitle: '输入歌词 / 和弦谱',
    inputPlaceholder: '粘贴带和弦的文本，支持两种常见格式：\n1) 行上和弦：\nC            F      G\nTwinkle, twinkle, little star\n\n2) 行内方括号：\nShould [F]auld acquaintance [C]be forgot',
    outputTitle: '移调结果',
    highlightToggle: '高亮和弦',
    copyResult: '复制结果',
    copied: '已复制',
    applyOutputToInput: '结果覆盖输入',
    clearInput: '清空',
    formatHint: '支持行上和弦行（自动保留歌词）与 [C] 方括号记法；无法解析的标记（如 [Verse]、[Chorus]、[N.C.]）原样保留。',
    statsChords: n => `已转换 ${n} 处和弦`,
    statsUnique: n => `${n} 个不同和弦`,
    statsSkipped: n => `保留 ${n} 个非和弦方括号`,
    statsSpelling: s => `拼写：${s}`,
    detectedPrefix: '推断调性',
    sharpWord: '升号 (#)',
    flatWord: '降号 (b)',
    noChordsWarning: '未识别到可移调的和弦符号。请检查是否使用大写根音（如 C、F#m7、Bb、C/E）或方括号 [G]。',
    uniqueChordsTitle: '和弦映射（点击任意和弦试听）',
    uniqueChordsHint: '点击左侧播放原和弦，点击右侧播放移调后和弦',
    audioTitle: 'Web Audio 和弦试听',
    toneLabel: '音色',
    tones: { piano: '柔和钢琴', pluck: '拨弦', pad: '温暖合成' },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stop: '停止',
    playOriginal: '试听原主和弦',
    playTransposed: '试听移调后主和弦',
    playCompare: '前后对比播放',
    audioUnsupported: '当前浏览器不支持 Web Audio API，移调与变调夹换算仍可正常使用。',
    auditionChordLabel: (orig, trans) => `当前试听主和弦：${orig} → ${trans}`,
    capoTitle: '变调夹（Capo）品位与实际调性换算',
    capoSubtitle: '实际调性（Concert Pitch）= 指型调（Shape Key）+ 变调夹品位。选择目标实音调，查找最顺手的开放和弦指型。',
    capoSoundingKey: '实际发声调',
    capoFretLabel: '变调夹品位',
    capoNoCapo: '不夹 (0 品)',
    capoShapeResult: (fret, shape, sounding) =>
      fret === 0
        ? `不夹变调夹：直接按 ${shape} 调指型弹奏，发出 ${sounding} 调音高。`
        : `变调夹夹 ${fret} 品：按 ${shape} 调指型弹奏，实际发出 ${sounding} 调音高。`,
    capoApplyShapes: '将此指型移调应用到上方谱面',
    capoTableFret: '品位',
    capoTableShape: '弹奏指型调',
    capoTableFamily: '常用 I–IV–V–vi',
    capoTableTag: '吉他友好度',
    capoTableAction: '操作',
    capoFriendly: '开放和弦友好',
    capoStandard: '常规',
    capoApplyRow: '应用',
    usageTipsTitle: '支持记法与说明',
    usageTips: [
      '支持升降号（# / b / ♯ / ♭）、重升降号、大小三和弦、七和弦（maj7 / m7 / 7 / dim7 / m7b5）、挂留（sus2 / sus4）、加九（add9）、6/9 以及斜杠低音（如 C/E → D/F#）。',
      '行首带段落标签（如 Intro: C G Am F、副歌: G D Em C）也可直接识别移调，不影响下方歌词。',
      '示例曲目均为公版/传统曲目，不包含受版权保护的歌词或他人音频素材。',
    ],
    majorGroup: '大调 (Major)',
    minorGroup: '小调 (Minor)',
  },
  'en-US': {
    privacyNote: 'All transposition and Web Audio synthesis run locally in your browser. No lyrics are uploaded and nothing is written to localStorage (not saved after refresh).',
    samplesLabel: 'Public-Domain Samples',
    sourceKeyLabel: 'Source Key (auto-detected, overridable)',
    sourceKeyAuto: d => (d ? `Auto-detect: ${d}` : 'Auto-detect'),
    targetKeyLabel: 'Target Key',
    targetKeyPlaceholder: 'Follow semitone shift',
    semitonesLabel: 'Semitone Shift',
    resetShift: 'Reset',
    spellingLabel: 'Accidental Spelling',
    spellingAuto: 'Auto',
    spellingSharp: '♯ Sharps',
    spellingFlat: '♭ Flats',
    unicodeGlyphs: 'Use ♯/♭ glyphs',
    preserveAlignment: 'Keep lyric alignment',
    inputTitle: 'Input Lyrics / Chord Sheet',
    inputPlaceholder: 'Paste chords & lyrics in either format:\n1) Chords over lyrics:\nC            F      G\nTwinkle, twinkle, little star\n\n2) Inline bracket chords:\nShould [F]auld acquaintance [C]be forgot',
    outputTitle: 'Transposed Output',
    highlightToggle: 'Highlight chords',
    copyResult: 'Copy result',
    copied: 'Copied',
    applyOutputToInput: 'Replace input',
    clearInput: 'Clear',
    formatHint: 'Supports chord-over-lyric lines (lyrics untouched) and inline [C] brackets; non-chord tags like [Verse], [Chorus], or [N.C.] stay intact.',
    statsChords: n => `${n} chord(s) transposed`,
    statsUnique: n => `${n} unique`,
    statsSkipped: n => `${n} non-chord bracket(s) kept`,
    statsSpelling: s => `Spelling: ${s}`,
    detectedPrefix: 'Detected key',
    sharpWord: 'Sharps (#)',
    flatWord: 'Flats (b)',
    noChordsWarning: 'No parseable chord symbols detected. Use uppercase roots (e.g. C, F#m7, Bb, C/E) or bracket notation like [G].',
    uniqueChordsTitle: 'Chord Map (click any chord to audition)',
    uniqueChordsHint: 'Click to hear original or transposed chord via Web Audio',
    audioTitle: 'Web Audio Chord Audition',
    toneLabel: 'Tone',
    tones: { piano: 'Soft Piano', pluck: 'Pluck', pad: 'Warm Pad' },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stop: 'Stop',
    playOriginal: 'Play original chord',
    playTransposed: 'Play transposed chord',
    playCompare: 'Play A → B compare',
    audioUnsupported: 'Web Audio API is unavailable in this browser; transposition and capo math still work normally.',
    auditionChordLabel: (orig, trans) => `Primary chord audition: ${orig} → ${trans}`,
    capoTitle: 'Capo Fret & Sounding Key Converter',
    capoSubtitle: 'Sounding (concert) key = Played chord shape key + Capo fret. Choose a concert key to find comfortable open-chord shapes.',
    capoSoundingKey: 'Sounding Key',
    capoFretLabel: 'Capo Fret',
    capoNoCapo: 'No capo (0)',
    capoShapeResult: (fret, shape, sounding) =>
      fret === 0
        ? `No capo: play ${shape} shapes to sound in ${sounding}.`
        : `Capo ${fret}: play ${shape} shapes to sound in concert key ${sounding}.`,
    capoApplyShapes: 'Transpose sheet above to these play shapes',
    capoTableFret: 'Fret',
    capoTableShape: 'Play Shape Key',
    capoTableFamily: 'Common I–IV–V–vi',
    capoTableTag: 'Guitar Feel',
    capoTableAction: 'Action',
    capoFriendly: 'Open-chord friendly',
    capoStandard: 'Standard',
    capoApplyRow: 'Apply',
    usageTipsTitle: 'Supported Notation',
    usageTips: [
      'Handles # / b / ♯ / ♭, double accidentals, major/minor triads, sevenths (maj7, m7, 7, dim7, m7b5), sus2/sus4, add9, 6/9, and slash bass chords (e.g. C/E → D/F#).',
      'Section prefixes like "Intro: C G Am F" or "Chorus: G D Em C" are recognized and transposed cleanly while leaving lyrics intact.',
      'Built-in samples are strictly public-domain/traditional tunes with no copyrighted lyrics or external audio assets.',
    ],
    majorGroup: 'Major Keys',
    minorGroup: 'Minor Keys',
  },
  'ja-JP': {
    privacyNote: '移調計算と Web Audio 合成はすべてブラウザ内で完結します。歌詞は送信されず、localStorage への保存も一切ありません（更新すると保持されません）。',
    samplesLabel: 'パブリックドメイン例',
    sourceKeyLabel: '元のキー（自動判定・手動変更可）',
    sourceKeyAuto: d => (d ? `自動判定：${d}` : '自動判定'),
    targetKeyLabel: '目標キー',
    targetKeyPlaceholder: '半音シフトに従う',
    semitonesLabel: '半音移調',
    resetShift: 'リセット',
    spellingLabel: '臨時記号の表記',
    spellingAuto: '自動',
    spellingSharp: '♯ シャープ',
    spellingFlat: '♭ フラット',
    unicodeGlyphs: '♯/♭ 記号を使用',
    preserveAlignment: '歌詞の配置を維持',
    inputTitle: '歌詞・コード譜入力',
    inputPlaceholder: '2つの形式に対応：\n1) 歌詞の上のコード行：\nC            F      G\nTwinkle, twinkle, little star\n\n2) インラインの角括弧：\nShould [F]auld acquaintance [C]be forgot',
    outputTitle: '移調結果',
    highlightToggle: 'コード強調',
    copyResult: '結果をコピー',
    copied: 'コピー済み',
    applyOutputToInput: '入力に反映',
    clearInput: 'クリア',
    formatHint: '歌詞上コード行（歌詞は保持）と [C] ブラケット記法に対応。[Verse]・[Chorus]・[N.C.] などの非コード表記はそのまま残します。',
    statsChords: n => `${n} 箇所のコードを移調`,
    statsUnique: n => `${n} 種類`,
    statsSkipped: n => `非コード括弧 ${n} 件を保持`,
    statsSpelling: s => `表記：${s}`,
    detectedPrefix: '推定キー',
    sharpWord: 'シャープ (#)',
    flatWord: 'フラット (b)',
    noChordsWarning: '移調できるコード記号が見つかりません。大文字のルート音（例：C、F#m7、Bb、C/E）または [G] 形式でご入力ください。',
    uniqueChordsTitle: 'コード対応表（クリックで試聴）',
    uniqueChordsHint: '元コード・移調後コードをクリックして音を確認できます',
    audioTitle: 'Web Audio コード試聴',
    toneLabel: '音色',
    tones: { piano: 'ソフトピアノ', pluck: 'プラック弦', pad: 'ウォームパッド' },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stop: '停止',
    playOriginal: '元の主和音を試聴',
    playTransposed: '移調後の主和音を試聴',
    playCompare: '前後を比較再生',
    audioUnsupported: 'このブラウザでは Web Audio API が利用できません。移調とカポ計算は引き続き利用できます。',
    auditionChordLabel: (orig, trans) => `試聴コード：${orig} → ${trans}`,
    capoTitle: 'カポタスト（Capo）フレット・実音キー換算',
    capoSubtitle: '実音キー = 弾くコードフォームのキー + カポ位置。弾きやすいオープンコードの組み合わせを素早く確認できます。',
    capoSoundingKey: '実音キー',
    capoFretLabel: 'カポ位置',
    capoNoCapo: 'カポなし (0)',
    capoShapeResult: (fret, shape, sounding) =>
      fret === 0
        ? `カポなし：${shape} キーのフォームでそのまま ${sounding} キーが出ます。`
        : `カポ ${fret} フレット：${shape} キーのフォームで弾くと実音は ${sounding} キーになります。`,
    capoApplyShapes: 'このフォーム移調を上の譜面に適用',
    capoTableFret: 'フレット',
    capoTableShape: 'フォームキー',
    capoTableFamily: '定番 I–IV–V–vi',
    capoTableTag: '弾きやすさ',
    capoTableAction: '操作',
    capoFriendly: 'オープンコード向け',
    capoStandard: '標準',
    capoApplyRow: '適用',
    usageTipsTitle: '対応記法',
    usageTips: [
      '# / b / ♯ / ♭、ダブル臨時記号、長短三和音、セブンス（maj7 / m7 / 7 / dim7 / m7b5）、sus2 / sus4、add9、6/9、オンコード（例：C/E → D/F#）に対応。',
      '「Intro: C G Am F」「サビ: G D Em C」のようなセクションラベル付きコード行も歌詞に影響せず移調します。',
      '内蔵サンプルはすべてパブリックドメイン／伝承曲であり、著作権保護された歌詞や外部音源は使用していません。',
    ],
    majorGroup: '長調 (Major)',
    minorGroup: '短調 (Minor)',
  },
}

const DEFAULT_SAMPLE = SAMPLE_SONGS[0]

function getAudioContextCtor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export default function SongTransposer() {
  const { language: lang } = useI18n()
  const t = TEXT[lang]

  const [inputText, setInputText] = useState<string>(DEFAULT_SAMPLE.text)
  const [sourceKeyOverride, setSourceKeyOverride] = useState<string>('')
  const [targetKey, setTargetKey] = useState<string>('')
  const [semitones, setSemitones] = useState<number>(2)
  const [spelling, setSpelling] = useState<AccidentalPreference>('auto')
  const [useUnicodeGlyphs, setUseUnicodeGlyphs] = useState<boolean>(false)
  const [preserveAlignment, setPreserveAlignment] = useState<boolean>(true)
  const [highlightChords, setHighlightChords] = useState<boolean>(true)
  const [copied, setCopied] = useState<boolean>(false)

  // Capo state
  const [capoFret, setCapoFret] = useState<number>(2)
  const [capoSoundingOverride, setCapoSoundingOverride] = useState<string>('')

  // Web Audio state
  const [tone, setTone] = useState<SynthTone>('piano')
  const [volume, setVolume] = useState<number>(0.45)
  const [muted, setMuted] = useState<boolean>(false)
  const [audioSupported] = useState<boolean>(() => getAudioContextCtor() !== null)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const activeNodesRef = useRef<Set<AudioNode>>(new Set())
  const timeoutsRef = useRef<number[]>([])

  const stopAudio = useCallback(() => {
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id)
    }
    timeoutsRef.current = []
    for (const node of activeNodesRef.current) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          ;(node as OscillatorNode).stop()
        }
        node.disconnect()
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeNodesRef.current.clear()
  }, [])

  useEffect(() => {
    return () => {
      stopAudio()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [stopAudio])

  const ensureAudioContext = useCallback((): AudioContext | null => {
    const Ctor = getAudioContextCtor()
    if (!Ctor) return null
    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctor()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const scheduleChordAudio = useCallback(
    (chordSymbol: string, startOffsetSec = 0, durationSec = 1.4) => {
      if (muted || volume <= 0) return
      const ctx = ensureAudioContext()
      if (!ctx) return
      const midiNotes = chordToMidiNotes(chordSymbol, 4)
      if (midiNotes.length === 0) return

      const now = ctx.currentTime + startOffsetSec
      const perVoicePeak = Math.min(0.28, (volume * 0.55) / Math.max(2, midiNotes.length))

      midiNotes.forEach((midi, idx) => {
        const freq = midiToFreq(midi, 440)
        if (freq <= 0) return

        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()

        // Slight strum stagger so chords feel musical
        const noteStart = now + idx * (tone === 'pluck' ? 0.032 : 0.015)

        if (tone === 'piano') {
          osc.type = 'triangle'
          filter.type = 'lowpass'
          filter.frequency.setValueAtTime(Math.min(4200, freq * 5.2), noteStart)
          filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), noteStart + durationSec)
          gain.gain.setValueAtTime(0.0001, noteStart)
          gain.gain.linearRampToValueAtTime(perVoicePeak, noteStart + 0.018)
          gain.gain.exponentialRampToValueAtTime(perVoicePeak * 0.32, noteStart + 0.25)
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + durationSec)
        } else if (tone === 'pluck') {
          osc.type = 'sawtooth'
          filter.type = 'lowpass'
          filter.frequency.setValueAtTime(Math.min(5000, freq * 6.5), noteStart)
          filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.2), noteStart + durationSec * 0.75)
          gain.gain.setValueAtTime(0.0001, noteStart)
          gain.gain.linearRampToValueAtTime(perVoicePeak * 0.9, noteStart + 0.008)
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + durationSec * 0.85)
        } else {
          osc.type = 'sine'
          filter.type = 'lowpass'
          filter.frequency.setValueAtTime(Math.min(2400, freq * 3.5), noteStart)
          gain.gain.setValueAtTime(0.0001, noteStart)
          gain.gain.linearRampToValueAtTime(perVoicePeak * 0.85, noteStart + 0.18)
          gain.gain.setValueAtTime(perVoicePeak * 0.75, noteStart + Math.max(0.25, durationSec * 0.6))
          gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + durationSec * 1.15)
        }

        osc.frequency.setValueAtTime(freq, noteStart)
        osc.connect(filter)
        filter.connect(gain)
        gain.connect(ctx.destination)

        activeNodesRef.current.add(osc)
        activeNodesRef.current.add(gain)
        activeNodesRef.current.add(filter)

        osc.start(noteStart)
        const stopTime = noteStart + durationSec * 1.2 + 0.05
        osc.stop(stopTime)
        osc.onended = () => {
          activeNodesRef.current.delete(osc)
          activeNodesRef.current.delete(gain)
          activeNodesRef.current.delete(filter)
          try {
            osc.disconnect()
            filter.disconnect()
            gain.disconnect()
          } catch {
            // ignore
          }
        }
      })
    },
    [ensureAudioContext, muted, tone, volume],
  )

  const playChord = useCallback(
    (chordSymbol: string) => {
      stopAudio()
      scheduleChordAudio(chordSymbol, 0, 1.35)
    },
    [scheduleChordAudio, stopAudio],
  )

  const result = useMemo(
    () =>
      transposeSongText(inputText, {
        semitones,
        spelling,
        sourceKey: sourceKeyOverride || null,
        targetKey: targetKey || null,
        useUnicodeAccidentals: useUnicodeGlyphs,
        preserveAlignment,
      }),
    [inputText, semitones, spelling, sourceKeyOverride, targetKey, useUnicodeGlyphs, preserveAlignment],
  )

  const detectedSourceName = result.detectedSourceKey?.key.name ?? null
  const effectiveSourceName = sourceKeyOverride || detectedSourceName || 'C'
  const effectiveTargetName = targetKey || result.inferredTargetKey?.name || effectiveSourceName

  const primaryOriginalChord = result.uniqueChords[0]?.original ?? effectiveSourceName
  const primaryTransposedChord = result.uniqueChords[0]?.transposed ?? effectiveTargetName

  const playCompare = useCallback(() => {
    stopAudio()
    scheduleChordAudio(primaryOriginalChord, 0, 1.0)
    scheduleChordAudio(primaryTransposedChord, 1.15, 1.35)
  }, [primaryOriginalChord, primaryTransposedChord, scheduleChordAudio, stopAudio])

  const handleSelectSourceKey = (nextSource: string) => {
    setSourceKeyOverride(nextSource)
    if (targetKey && nextSource) {
      const diff = computeSemitoneDiff(nextSource, targetKey)
      if (diff !== null) setSemitones(diff)
    }
  }

  const handleSelectTargetKey = (nextTarget: string) => {
    setTargetKey(nextTarget)
    if (!nextTarget) return
    const diff = computeSemitoneDiff(effectiveSourceName, nextTarget)
    if (diff !== null) setSemitones(diff)
  }

  const handleStepSemitones = (delta: number) => {
    setTargetKey('')
    setSemitones(prev => {
      const next = prev + delta
      if (next > 11) return next - 12
      if (next < -11) return next + 12
      return next
    })
  }

  const handleSetSemitones = (val: number) => {
    setTargetKey('')
    setSemitones(Math.max(-11, Math.min(11, Math.round(val))))
  }

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_SONGS.find(s => s.id === sampleId)
    if (!sample) return
    setInputText(sample.text)
    setSourceKeyOverride('')
    setTargetKey('')
    setSemitones(2)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = result.output
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
  }

  const capoSoundingKey = capoSoundingOverride || effectiveTargetName
  const capoShape = useMemo(
    () => computeCapoShapeKey(capoSoundingKey, capoFret, spelling),
    [capoSoundingKey, capoFret, spelling],
  )
  const capoChart = useMemo(
    () => buildCapoChart(capoSoundingKey, spelling, useUnicodeGlyphs),
    [capoSoundingKey, spelling, useUnicodeGlyphs],
  )

  const applyCapoTranspose = (shapeKeyName: string) => {
    setTargetKey(shapeKeyName)
    const diff = computeSemitoneDiff(effectiveSourceName, shapeKeyName)
    if (diff !== null) {
      setSemitones(diff)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Sample songs + Controls */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          {/* Samples */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">{t.samplesLabel}:</span>
            {SAMPLE_SONGS.map(sample => (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-indigo-400 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                title={sample.description[lang]}
              >
                {sample.title[lang]}
              </button>
            ))}
          </div>

          {/* Key & Semitone controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Source key */}
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{t.sourceKeyLabel}</span>
              <select
                value={sourceKeyOverride}
                onChange={e => handleSelectSourceKey(e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">{t.sourceKeyAuto(detectedSourceName)}</option>
                <optgroup label={t.majorGroup}>
                  {MAJOR_KEY_OPTIONS.map(k => (
                    <option key={k.name} value={k.name}>{k.name}</option>
                  ))}
                </optgroup>
                <optgroup label={t.minorGroup}>
                  {MINOR_KEY_OPTIONS.map(k => (
                    <option key={k.name} value={k.name}>{k.name}</option>
                  ))}
                </optgroup>
              </select>
            </label>

            {/* Target key */}
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{t.targetKeyLabel}</span>
              <select
                value={targetKey}
                onChange={e => handleSelectTargetKey(e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">
                  {t.targetKeyPlaceholder} ({effectiveTargetName})
                </option>
                <optgroup label={t.majorGroup}>
                  {MAJOR_KEY_OPTIONS.map(k => (
                    <option key={k.name} value={k.name}>{k.name}</option>
                  ))}
                </optgroup>
                <optgroup label={t.minorGroup}>
                  {MINOR_KEY_OPTIONS.map(k => (
                    <option key={k.name} value={k.name}>{k.name}</option>
                  ))}
                </optgroup>
              </select>
            </label>

            {/* Semitone stepper */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{t.semitonesLabel}</span>
                <button
                  type="button"
                  onClick={() => handleSetSemitones(0)}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  <RotateCcw className="w-3 h-3" />
                  {t.resetShift}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStepSemitones(-1)}
                  aria-label="Transpose down 1 semitone"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex-1 text-center font-mono text-base font-semibold py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  {semitones > 0 ? `+${semitones}` : `${semitones}`} st
                </div>
                <button
                  type="button"
                  onClick={() => handleStepSemitones(1)}
                  aria-label="Transpose up 1 semitone"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-100"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Slider + quick buttons + spelling options */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <input
                type="range"
                min={-11}
                max={11}
                step={1}
                value={semitones}
                onChange={e => handleSetSemitones(Number(e.target.value))}
                className="flex-1 accent-indigo-600"
              />
              <div className="hidden sm:flex items-center gap-1">
                {[-5, -2, -1, 0, 1, 2, 5].map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => handleSetSemitones(v)}
                    className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${
                      semitones === v
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-indigo-400'
                    }`}
                  >
                    {v > 0 ? `+${v}` : v}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
                {(['auto', 'sharp', 'flat'] as const).map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSpelling(opt)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      spelling === opt
                        ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                    }`}
                  >
                    {opt === 'auto' ? t.spellingAuto : opt === 'sharp' ? t.spellingSharp : t.spellingFlat}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={useUnicodeGlyphs}
                  onChange={e => setUseUnicodeGlyphs(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                <span>{t.unicodeGlyphs}</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={preserveAlignment}
                  onChange={e => setPreserveAlignment(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                <span>{t.preserveAlignment}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Side-by-side editor & transposed output */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Input pane */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60">
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">{t.inputTitle}</span>
              <button
                type="button"
                onClick={() => setInputText('')}
                className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.clearInput}
              </button>
            </div>
            <textarea
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={t.inputPlaceholder}
              spellCheck={false}
              className="w-full min-h-[300px] flex-1 p-4 font-mono text-sm leading-relaxed bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none resize-y whitespace-pre"
            />
            <div className="px-4 py-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
              {t.formatHint}
            </div>
          </div>

          {/* Output pane */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60">
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                {t.outputTitle}
                <span className="ml-2 text-xs font-mono font-normal text-indigo-600 dark:text-indigo-400">
                  {effectiveSourceName} → {effectiveTargetName}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highlightChords}
                    onChange={e => setHighlightChords(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  <span>{t.highlightToggle}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setInputText(result.output)
                    setSemitones(0)
                    setTargetKey('')
                    setSourceKeyOverride('')
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:border-indigo-400"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  {t.applyOutputToInput}
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.copied : t.copyResult}
                </button>
              </div>
            </div>

            <div className="min-h-[300px] flex-1 p-4 font-mono text-sm leading-relaxed bg-gray-50/40 dark:bg-gray-950 overflow-x-auto">
              {highlightChords ? (
                <div className="space-y-0">
                  {result.lines.map((line, i) => (
                    <div key={i} className="whitespace-pre min-h-[1.5em]">
                      {line.tokens.map((tok, j) =>
                        tok.isChord ? (
                          <span
                            key={j}
                            title={tok.original ? `${tok.original} → ${tok.text}` : undefined}
                            className="font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100/70 dark:bg-indigo-900/40 rounded-[3px] cursor-pointer hover:bg-indigo-200/80 dark:hover:bg-indigo-800/60"
                            onClick={() => playChord(tok.text.replace(/^\[|\]$/g, ''))}
                          >
                            {tok.text}
                          </span>
                        ) : (
                          <span key={j} className="text-gray-800 dark:text-gray-200">
                            {tok.text}
                          </span>
                        ),
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="whitespace-pre text-gray-900 dark:text-gray-100 m-0">{result.output}</pre>
              )}
            </div>

            {/* Stats strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-600 dark:text-gray-400">
              <span>{t.statsChords(result.chordCount)}</span>
              <span>{t.statsUnique(result.uniqueChords.length)}</span>
              {result.skippedBracketCount > 0 && <span>{t.statsSkipped(result.skippedBracketCount)}</span>}
              <span>{t.statsSpelling(result.resolvedSpelling === 'flat' ? t.flatWord : t.sharpWord)}</span>
              {detectedSourceName && (
                <span>
                  {t.detectedPrefix}: <strong className="text-gray-800 dark:text-gray-200">{detectedSourceName}</strong>
                </span>
              )}
            </div>
          </div>
        </div>

        {result.chordCount === 0 && inputText.trim().length > 0 && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
            {t.noChordsWarning}
          </div>
        )}

        {/* Unique chords mapping & quick audition */}
        {result.uniqueChords.length > 0 && (
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
                <Music className="w-4 h-4 text-indigo-500" />
                {t.uniqueChordsTitle}
              </h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">{t.uniqueChordsHint}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {result.uniqueChords.map(item => (
                <div
                  key={item.original}
                  className="inline-flex items-center rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs font-mono"
                >
                  <button
                    type="button"
                    onClick={() => playChord(item.original)}
                    className="px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    title={item.original}
                  >
                    {item.original}
                  </button>
                  <span className="px-1 text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-900">→</span>
                  <button
                    type="button"
                    onClick={() => playChord(item.transposed)}
                    className="px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
                    title={item.transposed}
                  >
                    {item.transposed}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Web Audio audition panel */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-indigo-500" />
                {t.audioTitle}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-mono">
                {t.auditionChordLabel(primaryOriginalChord, primaryTransposedChord)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!audioSupported}
                onClick={() => playChord(primaryOriginalChord)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-100 hover:border-indigo-400 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {t.playOriginal} ({primaryOriginalChord})
              </button>
              <button
                type="button"
                disabled={!audioSupported}
                onClick={() => playChord(primaryTransposedChord)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {t.playTransposed} ({primaryTransposedChord})
              </button>
              <button
                type="button"
                disabled={!audioSupported}
                onClick={playCompare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {t.playCompare}
              </button>
              <button
                type="button"
                onClick={stopAudio}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <Square className="w-3 h-3" />
                {t.stop}
              </button>
            </div>
          </div>

          {!audioSupported ? (
            <p className="text-xs text-amber-700 dark:text-amber-300">{t.audioUnsupported}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-gray-500 dark:text-gray-400">{t.toneLabel}:</span>
                {(['piano', 'pluck', 'pad'] as const).map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTone(opt)}
                    className={`px-2.5 py-1 rounded-md border transition-colors ${
                      tone === opt
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {t.tones[opt]}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted(m => !m)}
                  className="inline-flex items-center gap-1 text-gray-600 dark:text-gray-300 hover:text-indigo-600"
                  aria-label={muted ? t.unmute : t.mute}
                >
                  {muted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
                  <span>{muted ? t.unmute : t.mute}</span>
                </button>
                <span className="text-gray-500 dark:text-gray-400">{t.volumeLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={e => {
                    setMuted(false)
                    setVolume(Number(e.target.value))
                  }}
                  className="w-24 accent-indigo-600"
                />
              </div>
            </div>
          )}
        </div>

        {/* Capo Calculator */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
              <Guitar className="w-4 h-4 text-indigo-500" />
              {t.capoTitle}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.capoSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{t.capoSoundingKey}</span>
              <select
                value={capoSoundingOverride}
                onChange={e => setCapoSoundingOverride(e.target.value)}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">
                  {effectiveTargetName} ({t.targetKeyLabel})
                </option>
                <optgroup label={t.majorGroup}>
                  {MAJOR_KEY_OPTIONS.map(k => (
                    <option key={k.name} value={k.name}>{k.name}</option>
                  ))}
                </optgroup>
                <optgroup label={t.minorGroup}>
                  {MINOR_KEY_OPTIONS.map(k => (
                    <option key={k.name} value={k.name}>{k.name}</option>
                  ))}
                </optgroup>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                {t.capoFretLabel}: <strong className="font-mono">{capoFret === 0 ? t.capoNoCapo : capoFret}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={11}
                step={1}
                value={capoFret}
                onChange={e => setCapoFret(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </label>
          </div>

          {capoShape && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 px-4 py-3 text-sm text-indigo-900 dark:text-indigo-200">
              <span>{t.capoShapeResult(capoFret, capoShape.name, capoSoundingKey)}</span>
              <button
                type="button"
                onClick={() => applyCapoTranspose(capoShape.name)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                {t.capoApplyShapes}
              </button>
            </div>
          )}

          {/* Capo Chart Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-gray-800/70 text-gray-600 dark:text-gray-300">
                <tr>
                  <th className="px-3 py-2 font-medium">{t.capoTableFret}</th>
                  <th className="px-3 py-2 font-medium">{t.capoTableShape}</th>
                  <th className="px-3 py-2 font-medium">{t.capoTableFamily}</th>
                  <th className="px-3 py-2 font-medium">{t.capoTableTag}</th>
                  <th className="px-3 py-2 font-medium text-right">{t.capoTableAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {capoChart.map(row => {
                  const active = row.capoFret === capoFret
                  return (
                    <tr
                      key={row.capoFret}
                      onClick={() => setCapoFret(row.capoFret)}
                      className={`cursor-pointer transition-colors ${
                        active
                          ? 'bg-indigo-50/80 dark:bg-indigo-950/40'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                      }`}
                    >
                      <td className="px-3 py-2 font-mono font-semibold text-gray-800 dark:text-gray-100">
                        {row.capoFret === 0 ? '0' : `Capo ${row.capoFret}`}
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-indigo-700 dark:text-indigo-300">
                        {row.shapeKey.name}
                      </td>
                      <td className="px-3 py-2 font-mono text-gray-600 dark:text-gray-300">
                        {row.sampleProgression.join(' – ')}
                      </td>
                      <td className="px-3 py-2">
                        {row.friendly ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                            {t.capoFriendly}
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500">{t.capoStandard}</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation()
                            setCapoFret(row.capoFret)
                            applyCapoTranspose(row.shapeKey.name)
                          }}
                          className="px-2 py-1 rounded border border-gray-300 dark:border-gray-700 hover:border-indigo-400 text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-300"
                        >
                          {t.capoApplyRow}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Usage tips */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-4 sm:p-5 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {t.usageTipsTitle}
          </h3>
          <ul className="list-disc list-inside space-y-1 text-xs text-gray-600 dark:text-gray-300">
            {t.usageTips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>

      </div>
    </ToolPage>
  )
}
