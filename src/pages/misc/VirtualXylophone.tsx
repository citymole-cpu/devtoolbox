import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_TEMPO_MULTIPLIER,
  LABEL_OPTIONS,
  LAYOUT_OPTIONS,
  MAX_TEMPO_MULTIPLIER,
  MIN_TEMPO_MULTIPLIER,
  PUBLIC_DOMAIN_MELODIES,
  TONE_OPTIONS,
  TONE_PRESETS,
  type FollowAlongState,
  type MelodyId,
  type PlaybackState,
  type XylophoneBarInfo,
  type XylophoneLabelMode,
  type XylophoneLayoutMode,
  type XylophoneToneId,
  buildKeyboardCodeMap,
  buildMelodySchedule,
  buildXylophoneBars,
  clampTempoMultiplier,
  clampVolume,
  createFollowAlongState,
  createPlaybackState,
  evaluateFollowAlongHit,
  formatFrequency,
  getBarDisplayLabel,
  getExpectedFollowNote,
  getFollowAlongAccuracy,
  getMelodyById,
  midiToNoteName,
  resolveLayoutForMelody,
  startFollowAlong,
  startPlayback,
  stopFollowAlong,
  stopPlayback,
  tickPlayback,
} from '../../lib/virtualXylophone'
import {
  CheckCircle2,
  ListMusic,
  Music,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  layoutLabel: string
  layouts: Record<XylophoneLayoutMode, string>
  toneLabel: string
  tones: Record<XylophoneToneId, string>
  labelModeTitle: string
  labelModes: Record<XylophoneLabelMode, string>
  volumeLabel: string
  mute: string
  unmute: string
  stopAll: string
  nowPlaying: string
  noActiveNote: string
  glissandoHint: string
  scrollHint: string
  autoSwitchedLayout: string
  melodiesTitle: string
  melodiesSubtitle: string
  melodies: Record<MelodyId, { title: string; origin: string }>
  listenBtn: string
  stopBtn: string
  followBtn: string
  stopFollowBtn: string
  loopLabel: string
  tempoLabel: string
  notesUnit: string
  followActiveBanner: string
  followTargetLabel: string
  followProgress: string
  followAccuracy: string
  followStreak: string
  followMistakes: string
  followCorrectFeedback: string
  followWrongFeedback: string
  followCompletedTitle: string
  followCompletedDesc: string
  followReplayBtn: string
  followNextBtn: string
  recentTitle: string
  recentEmpty: string
  clearRecent: string
  shortcutTitle: string
  shortcutUpper: string
  shortcutLower: string
  shortcutSharps: string
  audioUnsupported: string
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '纯前端 Web Audio 实时合成木琴音色，零外部音频、零网络请求、零持久化（不写入 localStorage，刷新即清空）。',
    layoutLabel: '琴键布局',
    layouts: {
      'diatonic-8': '8 键彩虹（C5–C6）',
      'diatonic-15': '15 键自然音（C4–C6）',
      'chromatic-13': '13 键半音（C5–C6）',
      'chromatic-25': '25 键全音域（C4–C6）',
    },
    toneLabel: '琴槌音色',
    tones: {
      rosewood: '红木木琴',
      marimba: '马林巴琴',
      glockenspiel: '铝片钟琴',
      toy: '彩虹童琴',
    },
    labelModeTitle: '琴键标注',
    labelModes: {
      note: '音名',
      solfege: '唱名',
      jianpu: '简谱',
      shortcut: '键位',
      none: '隐藏',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stopAll: '止音',
    nowPlaying: '当前音符',
    noActiveNote: '点击、滑奏或按键盘敲击木琴',
    glissandoHint: '支持鼠标/触屏滑动连奏（刮奏）与电脑键盘同时敲击。',
    scrollHint: '小屏可左右滑动琴键区域查看全部音条。',
    autoSwitchedLayout: '该曲目包含低音或更多音高，已自动切换至「15 键自然音」。',
    melodiesTitle: '公版儿歌试听与跟弹',
    melodiesSubtitle: '精选公版经典旋律，支持调速试听、循环播放与逐步跟弹高亮提示。',
    melodies: {
      twinkle: { title: '小星星', origin: '法国公版儿歌' },
      'frere-jacques': { title: '两只老虎', origin: '法国公版童谣' },
      'ode-to-joy': { title: '欢乐颂', origin: '贝多芬（公版）' },
      'london-bridge': { title: '伦敦桥', origin: '英国公版童谣' },
      'c-major-scale': { title: 'C 大调音阶', origin: '基础练习（上下行）' },
    },
    listenBtn: '试听',
    stopBtn: '停止',
    followBtn: '跟弹',
    stopFollowBtn: '退出跟弹',
    loopLabel: '循环',
    tempoLabel: '速度',
    notesUnit: '音符',
    followActiveBanner: '跟弹模式进行中：请敲击高亮闪烁的琴键',
    followTargetLabel: '请敲击',
    followProgress: '进度',
    followAccuracy: '准确率',
    followStreak: '连击',
    followMistakes: '失误',
    followCorrectFeedback: '敲击正确！',
    followWrongFeedback: '音高不对，再试试高亮琴键',
    followCompletedTitle: '恭喜完成本曲跟弹！',
    followCompletedDesc: '你可以再练一次，或切换下一首公版旋律继续挑战。',
    followReplayBtn: '再弹一次',
    followNextBtn: '下一首',
    recentTitle: '最近敲击（仅内存）',
    recentEmpty: '暂无记录，敲击任意琴键后会在此显示最近 24 个音符。',
    clearRecent: '清空',
    shortcutTitle: '电脑键盘映射',
    shortcutUpper: '高音区（C5–C6）：Q W E R T Y U I',
    shortcutLower: '低音区（C4–B4）：Z X C V B N M',
    shortcutSharps: '半音键（黑条）：高音 2 3 / 5 6 7，低音 S D / G H J',
    audioUnsupported: '当前浏览器不支持 Web Audio API，无法播放合成音效，但仍可交互查看音名与跟弹提示。',
  },
  'en-US': {
    privacyNote:
      'Real-time Web Audio xylophone synthesis running locally in your browser. Zero external audio, zero uploads, zero persistence (no localStorage).',
    layoutLabel: 'Bar Layout',
    layouts: {
      'diatonic-8': '8 Bars (C5–C6)',
      'diatonic-15': '15 Bars (C4–C6)',
      'chromatic-13': '13 Chromatic (C5–C6)',
      'chromatic-25': '25 Chromatic (C4–C6)',
    },
    toneLabel: 'Mallet Tone',
    tones: {
      rosewood: 'Rosewood',
      marimba: 'Marimba',
      glockenspiel: 'Glockenspiel',
      toy: 'Rainbow Toy',
    },
    labelModeTitle: 'Bar Labels',
    labelModes: {
      note: 'Note',
      solfege: 'Solfège',
      jianpu: 'Number',
      shortcut: 'Key',
      none: 'None',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stopAll: 'Stop Sound',
    nowPlaying: 'Now Playing',
    noActiveNote: 'Tap, swipe across bars, or press keys to play',
    glissandoHint: 'Supports mouse/touch glissando sliding and polyphonic keyboard playing.',
    scrollHint: 'Scroll horizontally on narrow screens to reach all bars.',
    autoSwitchedLayout: 'Switched to 15 Bars (C4–C6) so every note in this song fits comfortably.',
    melodiesTitle: 'Public-Domain Songs & Follow-Along',
    melodiesSubtitle: 'Listen at custom speeds, loop sections, or follow highlighted bars note by note.',
    melodies: {
      twinkle: { title: 'Twinkle Twinkle Little Star', origin: 'French Folk (Public Domain)' },
      'frere-jacques': { title: 'Frère Jacques', origin: 'French Folk (Public Domain)' },
      'ode-to-joy': { title: 'Ode to Joy', origin: 'Beethoven (Public Domain)' },
      'london-bridge': { title: 'London Bridge', origin: 'English Folk (Public Domain)' },
      'c-major-scale': { title: 'C Major Scale', origin: 'Up & Down Exercise' },
    },
    listenBtn: 'Listen',
    stopBtn: 'Stop',
    followBtn: 'Follow Along',
    stopFollowBtn: 'Exit Practice',
    loopLabel: 'Loop',
    tempoLabel: 'Speed',
    notesUnit: 'notes',
    followActiveBanner: 'Follow-Along active: strike the glowing highlighted bar',
    followTargetLabel: 'Next Note',
    followProgress: 'Progress',
    followAccuracy: 'Accuracy',
    followStreak: 'Streak',
    followMistakes: 'Misses',
    followCorrectFeedback: 'Nice hit!',
    followWrongFeedback: 'Different pitch — try the highlighted bar',
    followCompletedTitle: 'Melody complete!',
    followCompletedDesc: 'Replay to beat your accuracy or move on to the next public-domain tune.',
    followReplayBtn: 'Replay',
    followNextBtn: 'Next Song',
    recentTitle: 'Recent Hits (In-Memory)',
    recentEmpty: 'No notes yet. Your last 24 strikes appear here temporarily.',
    clearRecent: 'Clear',
    shortcutTitle: 'Keyboard Mapping',
    shortcutUpper: 'Upper (C5–C6): Q W E R T Y U I',
    shortcutLower: 'Lower (C4–B4): Z X C V B N M',
    shortcutSharps: 'Accidentals: Upper 2 3 / 5 6 7, Lower S D / G H J',
    audioUnsupported: 'Web Audio API is unavailable in this browser. Audio is muted, while bar visuals and follow-along hints remain usable.',
  },
  'ja-JP': {
    privacyNote:
      'ブラウザ内の Web Audio API でリアルタイムに木琴の音色を合成します。外部音声・通信・保存なし（localStorage 不使用）。',
    layoutLabel: '音板レイアウト',
    layouts: {
      'diatonic-8': '8鍵レインボー（C5–C6）',
      'diatonic-15': '15鍵自然音（C4–C6）',
      'chromatic-13': '13鍵半音付き（C5–C6）',
      'chromatic-25': '25鍵フル音域（C4–C6）',
    },
    toneLabel: 'マレット音色',
    tones: {
      rosewood: 'ローズウッド木琴',
      marimba: 'マリンバ',
      glockenspiel: '鉄琴（グロッケン）',
      toy: 'レインボートイ',
    },
    labelModeTitle: '音板ラベル',
    labelModes: {
      note: '音名',
      solfege: '階名',
      jianpu: '数字譜',
      shortcut: 'キー',
      none: '非表示',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stopAll: '消音',
    nowPlaying: '現在の音',
    noActiveNote: 'クリック・スワイプ・キーボードで演奏できます',
    glissandoHint: 'マウス／タッチのグリッサンド奏法や同時押しに対応しています。',
    scrollHint: '画面が狭い場合は左右にスクロールして音板を表示してください。',
    autoSwitchedLayout: 'この曲の音域に合わせ、15鍵レイアウト（C4–C6）に自動切替しました。',
    melodiesTitle: 'パブリックドメイン曲 試聴＆ガイド演奏',
    melodiesSubtitle: '速度変更・ループ試聴や、光る音板を順番に叩くガイド演奏ができます。',
    melodies: {
      twinkle: { title: 'きらきら星', origin: 'フランス民謡（パブリックドメイン）' },
      'frere-jacques': { title: 'フレール・ジャック', origin: 'フランス民謡（パブリックドメイン）' },
      'ode-to-joy': { title: 'よろこびの歌', origin: 'ベートーヴェン（パブリックドメイン）' },
      'london-bridge': { title: 'ロンドン橋', origin: 'イギリス民謡（パブリックドメイン）' },
      'c-major-scale': { title: 'ハ長調音階', origin: '基礎練習（上行・下行）' },
    },
    listenBtn: '試聴',
    stopBtn: '停止',
    followBtn: 'ガイド演奏',
    stopFollowBtn: '終了',
    loopLabel: 'ループ',
    tempoLabel: '速度',
    notesUnit: '音',
    followActiveBanner: 'ガイド演奏中：光っている音板を叩いてください',
    followTargetLabel: '次の音',
    followProgress: '進捗',
    followAccuracy: '正答率',
    followStreak: '連続',
    followMistakes: 'ミス',
    followCorrectFeedback: 'ナイス！',
    followWrongFeedback: '音程が違います。光っている音板をどうぞ',
    followCompletedTitle: '演奏完了！お疲れさまでした',
    followCompletedDesc: 'もう一度練習するか、次の曲に挑戦してみましょう。',
    followReplayBtn: 'もう一回',
    followNextBtn: '次の曲',
    recentTitle: '最近の演奏（メモリのみ）',
    recentEmpty: 'まだ記録がありません。直近 24 音が一時的に表示されます。',
    clearRecent: 'クリア',
    shortcutTitle: 'キーボード割り当て',
    shortcutUpper: '高音域（C5–C6）：Q W E R T Y U I',
    shortcutLower: '低音域（C4–B4）：Z X C V B N M',
    shortcutSharps: '半音（上段バー）：高音 2 3 / 5 6 7、低音 S D / G H J',
    audioUnsupported: 'このブラウザは Web Audio API に対応していないため音は出ませんが、視覚ガイドは利用できます。',
  },
}

interface RecentHit {
  uid: number
  midi: number
  noteName: string
  colorHex: string
}

interface ActiveVoice {
  stop: () => void
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export default function VirtualXylophone() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  const [layoutMode, setLayoutMode] = useState<XylophoneLayoutMode>('diatonic-8')
  const [toneId, setToneId] = useState<XylophoneToneId>('rosewood')
  const [labelMode, setLabelMode] = useState<XylophoneLabelMode>('note')
  const [volume, setVolume] = useState<number>(0.78)
  const [muted, setMuted] = useState<boolean>(false)
  const [tempoMultiplier, setTempoMultiplier] = useState<number>(DEFAULT_TEMPO_MULTIPLIER)
  const [loopEnabled, setLoopEnabled] = useState<boolean>(false)
  const [selectedMelodyId, setSelectedMelodyId] = useState<MelodyId>('twinkle')
  const [layoutNotice, setLayoutNotice] = useState<boolean>(false)
  const [audioUnsupported, setAudioUnsupported] = useState<boolean>(false)

  const [activeMidis, setActiveMidis] = useState<Set<number>>(() => new Set())
  const [lastPlayedBar, setLastPlayedBar] = useState<XylophoneBarInfo | null>(null)
  const [recentHits, setRecentHits] = useState<RecentHit[]>([])
  const [playback, setPlayback] = useState<PlaybackState>(() => createPlaybackState())
  const [followAlong, setFollowAlong] = useState<FollowAlongState>(() => createFollowAlongState())
  const [playbackProgressPct, setPlaybackProgressPct] = useState<number>(0)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const noiseBufferRef = useRef<AudioBuffer | null>(null)
  const activeVoicesRef = useRef<Set<ActiveVoice>>(new Set())
  const barFlashTimersRef = useRef<Map<number, number>>(new Map())
  const pressedKeysRef = useRef<Set<string>>(new Set())
  const activePointersRef = useRef<Map<number, number>>(new Map())
  const recentUidRef = useRef<number>(1)
  const playbackRef = useRef<PlaybackState>(playback)
  const followRef = useRef<FollowAlongState>(followAlong)
  const toneRef = useRef<XylophoneToneId>(toneId)
  const volumeRef = useRef<number>(volume)
  const mutedRef = useRef<boolean>(muted)
  const barsRef = useRef<XylophoneBarInfo[]>([])

  playbackRef.current = playback
  followRef.current = followAlong
  toneRef.current = toneId
  volumeRef.current = volume
  mutedRef.current = muted

  const bars = useMemo(() => buildXylophoneBars(layoutMode), [layoutMode])
  barsRef.current = bars

  const naturalBars = useMemo(() => bars.filter((b) => !b.isSharp), [bars])
  const sharpBars = useMemo(() => bars.filter((b) => b.isSharp), [bars])
  const barByMidi = useMemo(() => {
    const map = new Map<number, XylophoneBarInfo>()
    for (const bar of bars) map.set(bar.midi, bar)
    return map
  }, [bars])
  const keyCodeMap = useMemo(() => buildKeyboardCodeMap(bars), [bars])

  const selectedMelody = useMemo(
    () => getMelodyById(selectedMelodyId) ?? PUBLIC_DOMAIN_MELODIES[0],
    [selectedMelodyId]
  )

  const activePlaybackMelody = useMemo(
    () => (playback.melodyId ? getMelodyById(playback.melodyId) : null),
    [playback.melodyId]
  )

  const activeFollowMelody = useMemo(
    () => (followAlong.melodyId ? getMelodyById(followAlong.melodyId) : null),
    [followAlong.melodyId]
  )

  const expectedFollowNote = useMemo(
    () => getExpectedFollowNote(followAlong),
    [followAlong]
  )

  const targetMidi = useMemo(() => {
    if (followAlong.status === 'active' && expectedFollowNote) {
      return expectedFollowNote.midi
    }
    if (playback.status === 'playing' && activePlaybackMelody && playback.activeEventIndex !== null) {
      return activePlaybackMelody.notes[playback.activeEventIndex]?.midi ?? null
    }
    return null
  }, [followAlong.status, expectedFollowNote, playback.status, activePlaybackMelody, playback.activeEventIndex])

  useEffect(() => {
    if (!getAudioContextConstructor()) {
      setAudioUnsupported(true)
    }
  }, [])

  const ensureAudioContext = useCallback((): AudioContext | null => {
    const Ctor = getAudioContextConstructor()
    if (!Ctor) {
      setAudioUnsupported(true)
      return null
    }
    if (!audioCtxRef.current) {
      const ctx = new Ctor()
      const master = ctx.createGain()
      master.gain.value = mutedRef.current ? 0 : clampVolume(volumeRef.current)
      master.connect(ctx.destination)
      audioCtxRef.current = ctx
      masterGainRef.current = master

      // Pre-generate a short reusable white-noise buffer for mallet attack clicks.
      const len = Math.max(1, Math.floor(ctx.sampleRate * 0.08))
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < len; i += 1) {
        data[i] = Math.random() * 2 - 1
      }
      noiseBufferRef.current = buffer
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      const target = muted ? 0 : clampVolume(volume)
      masterGainRef.current.gain.setTargetAtTime(target, audioCtxRef.current.currentTime, 0.015)
    }
  }, [volume, muted])

  const stopAllVoices = useCallback(() => {
    for (const voice of activeVoicesRef.current) {
      try {
        voice.stop()
      } catch {
        // Ignore already stopped audio nodes
      }
    }
    activeVoicesRef.current.clear()
    for (const timer of barFlashTimersRef.current.values()) {
      window.clearTimeout(timer)
    }
    barFlashTimersRef.current.clear()
    setActiveMidis(new Set())
  }, [])

  const playToneForMidi = useCallback(
    (midi: number, velocity: number = 1) => {
      const ctx = ensureAudioContext()
      const master = masterGainRef.current
      if (!ctx || !master) return

      const freq = 440 * Math.pow(2, (midi - 69) / 12)
      if (!Number.isFinite(freq) || freq <= 0) return

      const preset = TONE_PRESETS[toneRef.current]
      const now = ctx.currentTime
      const vel = Math.max(0.2, Math.min(1, velocity))

      const voiceFilter = ctx.createBiquadFilter()
      voiceFilter.type = 'lowpass'
      voiceFilter.frequency.setValueAtTime(
        Math.min(preset.filterCutoffHz, Math.max(1200, freq * 8)),
        now
      )

      const voiceGain = ctx.createGain()
      voiceGain.gain.setValueAtTime(preset.masterGain * vel, now)
      voiceFilter.connect(voiceGain)
      voiceGain.connect(master)

      const nodesToStop: AudioScheduledSourceNode[] = []
      let maxStopTime = now + preset.decaySec + 0.08

      // Harmonic partials (bar overtones)
      for (const h of preset.harmonics) {
        const osc = ctx.createOscillator()
        osc.type = h.type
        osc.frequency.setValueAtTime(freq * h.ratio, now)

        const g = ctx.createGain()
        const partialDecay = Math.max(0.06, preset.decaySec * h.decayScale)
        const stopAt = now + preset.attackSec + partialDecay + 0.05
        if (stopAt > maxStopTime) maxStopTime = stopAt

        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(h.gain, now + preset.attackSec)
        g.gain.exponentialRampToValueAtTime(0.0001, now + preset.attackSec + partialDecay)

        osc.connect(g)
        g.connect(voiceFilter)
        osc.start(now)
        osc.stop(stopAt)
        nodesToStop.push(osc)
      }

      // Mallet wooden/metallic impact transient (bandpass noise burst)
      if (noiseBufferRef.current && preset.malletNoiseGain > 0) {
        const noise = ctx.createBufferSource()
        noise.buffer = noiseBufferRef.current

        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(preset.malletNoiseFreqHz, now)
        bp.Q.setValueAtTime(preset.malletNoiseQ, now)

        const ng = ctx.createGain()
        ng.gain.setValueAtTime(preset.malletNoiseGain * vel, now)
        ng.gain.exponentialRampToValueAtTime(0.0001, now + preset.malletNoiseDurSec)

        noise.connect(bp)
        bp.connect(ng)
        ng.connect(voiceFilter)
        noise.start(now)
        noise.stop(now + preset.malletNoiseDurSec + 0.01)
        nodesToStop.push(noise)
      }

      // Keep active voices bounded
      if (activeVoicesRef.current.size >= 24) {
        const oldest = activeVoicesRef.current.values().next().value
        if (oldest) {
          oldest.stop()
          activeVoicesRef.current.delete(oldest)
        }
      }

      let cleaned = false
      const cleanup = () => {
        if (cleaned) return
        cleaned = true
        activeVoicesRef.current.delete(voice)
        try {
          voiceFilter.disconnect()
          voiceGain.disconnect()
        } catch {
          // ignore
        }
      }

      const voice: ActiveVoice = {
        stop: () => {
          const tNow = ctx.currentTime
          try {
            voiceGain.gain.cancelScheduledValues(tNow)
            voiceGain.gain.setTargetAtTime(0.0001, tNow, 0.015)
            for (const n of nodesToStop) {
              n.stop(tNow + 0.06)
            }
          } catch {
            // ignore
          }
          cleanup()
        },
      }
      activeVoicesRef.current.add(voice)

      const delayMs = Math.max(80, Math.ceil((maxStopTime - now) * 1000) + 40)
      window.setTimeout(cleanup, delayMs)
    },
    [ensureAudioContext]
  )

  const flashBar = useCallback((midi: number, durationMs: number = 260) => {
    const existing = barFlashTimersRef.current.get(midi)
    if (existing !== undefined) {
      window.clearTimeout(existing)
    }
    setActiveMidis((prev) => {
      const next = new Set(prev)
      next.add(midi)
      return next
    })
    const timer = window.setTimeout(() => {
      barFlashTimersRef.current.delete(midi)
      setActiveMidis((prev) => {
        if (!prev.has(midi)) return prev
        const next = new Set(prev)
        next.delete(midi)
        return next
      })
    }, durationMs)
    barFlashTimersRef.current.set(midi, timer)
  }, [])

  const strikeBar = useCallback(
    (midi: number, source: 'user' | 'playback' = 'user', velocity: number = 1) => {
      playToneForMidi(midi, velocity)
      flashBar(midi, source === 'playback' ? 320 : 240)

      const bar = barsRef.current.find((b) => b.midi === midi) ?? null
      if (bar) {
        setLastPlayedBar(bar)
      }

      if (source === 'user') {
        const noteName = bar?.noteName ?? midiToNoteName(midi) ?? '?'
        const colorHex = bar?.colorHex ?? '#64748b'
        const uid = recentUidRef.current++
        setRecentHits((prev) => [{ uid, midi, noteName, colorHex }, ...prev].slice(0, 24))

        if (followRef.current.status === 'active') {
          const outcome = evaluateFollowAlongHit(followRef.current, midi, performance.now())
          setFollowAlong(outcome.state)
        }
      }
    },
    [playToneForMidi, flashBar]
  )

  // Playback scheduler loop
  useEffect(() => {
    if (playback.status !== 'playing') {
      setPlaybackProgressPct(0)
      return
    }
    const timer = window.setInterval(() => {
      const current = playbackRef.current
      if (current.status !== 'playing') return
      const now = performance.now()
      const res = tickPlayback(current, now)
      if (!res.valid) return

      for (const ev of res.dueEvents) {
        strikeBar(ev.midi, 'playback', 0.92)
      }

      setPlayback(res.state)
      if (res.state.status === 'playing' && res.state.melodyId) {
        const mel = getMelodyById(res.state.melodyId)
        const sched = buildMelodySchedule(mel, res.state.tempoMultiplier)
        if (sched && sched.totalDurationMs > 0) {
          const elapsed = Math.max(0, now - res.state.startMs)
          setPlaybackProgressPct(Math.min(100, (elapsed / sched.totalDurationMs) * 100))
        }
      } else {
        setPlaybackProgressPct(res.completed ? 100 : 0)
      }
    }, 20)

    return () => window.clearInterval(timer)
  }, [playback.status, strikeBar])

  // Keyboard bindings (polyphonic, ignores form inputs & modifiers)
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false
      const tag = target.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditable(e.target)) return
      if (e.repeat || pressedKeysRef.current.has(e.code)) return
      const bar = keyCodeMap.get(e.code)
      if (!bar) return
      e.preventDefault()
      pressedKeysRef.current.add(e.code)
      strikeBar(bar.midi, 'user', 0.95)
    }

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.code)
    }

    const onBlur = () => {
      pressedKeysRef.current.clear()
      activePointersRef.current.clear()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [keyCodeMap, strikeBar])

  // Clean up audio & timers on unmount
  useEffect(() => {
    return () => {
      for (const timer of barFlashTimersRef.current.values()) {
        window.clearTimeout(timer)
      }
      barFlashTimersRef.current.clear()
      for (const voice of activeVoicesRef.current) {
        try {
          voice.stop()
        } catch {
          // ignore
        }
      }
      activeVoicesRef.current.clear()
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {})
        audioCtxRef.current = null
      }
    }
  }, [])

  const ensureLayoutForSong = useCallback(
    (melodyId: MelodyId) => {
      const melody = getMelodyById(melodyId)
      if (!melody) return
      const recommended = resolveLayoutForMelody(melody, layoutMode)
      if (recommended !== layoutMode) {
        setLayoutMode(recommended)
        setLayoutNotice(true)
      } else {
        setLayoutNotice(false)
      }
    },
    [layoutMode]
  )

  const handleStartListen = useCallback(
    (melodyId: MelodyId) => {
      ensureAudioContext()
      setSelectedMelodyId(melodyId)
      ensureLayoutForSong(melodyId)
      if (followRef.current.status !== 'idle') {
        setFollowAlong(stopFollowAlong())
      }
      setPlaybackProgressPct(0)
      setPlayback(
        startPlayback(createPlaybackState(), melodyId, performance.now(), tempoMultiplier, loopEnabled)
      )
    },
    [ensureAudioContext, ensureLayoutForSong, tempoMultiplier, loopEnabled]
  )

  const handleStopListen = useCallback(() => {
    setPlayback((prev) => stopPlayback(prev))
    setPlaybackProgressPct(0)
  }, [])

  const handleStartFollow = useCallback(
    (melodyId: MelodyId) => {
      ensureAudioContext()
      setSelectedMelodyId(melodyId)
      ensureLayoutForSong(melodyId)
      if (playbackRef.current.status === 'playing') {
        setPlayback((prev) => stopPlayback(prev))
        setPlaybackProgressPct(0)
      }
      setFollowAlong(startFollowAlong(createFollowAlongState(), melodyId, performance.now()))
    },
    [ensureAudioContext, ensureLayoutForSong]
  )

  const handleStopFollow = useCallback(() => {
    setFollowAlong(stopFollowAlong())
  }, [])

  const handleNextFollowSong = useCallback(() => {
    const idx = PUBLIC_DOMAIN_MELODIES.findIndex((m) => m.id === (followAlong.melodyId ?? selectedMelodyId))
    const next = PUBLIC_DOMAIN_MELODIES[(idx + 1) % PUBLIC_DOMAIN_MELODIES.length]
    handleStartFollow(next.id)
  }, [followAlong.melodyId, selectedMelodyId, handleStartFollow])

  const handleTempoChange = useCallback((value: number) => {
    const nextTempo = clampTempoMultiplier(value)
    setTempoMultiplier(nextTempo)
    setPlayback((prev) =>
      prev.status === 'playing' && prev.melodyId
        ? startPlayback(prev, prev.melodyId, performance.now(), nextTempo, prev.loop)
        : { ...prev, tempoMultiplier: nextTempo }
    )
  }, [])

  const handleLoopToggle = useCallback(() => {
    setLoopEnabled((prev) => {
      const next = !prev
      setPlayback((pb) => ({ ...pb, loop: next }))
      return next
    })
  }, [])

  // Pointer handlers supporting press + glissando slide across bars
  const resolveMidiFromPoint = (clientX: number, clientY: number): number | null => {
    const el = document.elementFromPoint(clientX, clientY)
    const barEl = el?.closest('[data-bar-midi]') as HTMLElement | null
    if (!barEl) return null
    const raw = barEl.getAttribute('data-bar-midi')
    if (!raw) return null
    const midi = Number.parseInt(raw, 10)
    return Number.isInteger(midi) ? midi : null
  }

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const midi = resolveMidiFromPoint(e.clientX, e.clientY)
      if (midi === null) return
      e.preventDefault()
      activePointersRef.current.set(e.pointerId, midi)
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Some synthetic events cannot capture pointers
      }
      strikeBar(midi, 'user', 1)
    },
    [strikeBar]
  )

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!activePointersRef.current.has(e.pointerId)) return
      const midi = resolveMidiFromPoint(e.clientX, e.clientY)
      if (midi === null) {
        activePointersRef.current.set(e.pointerId, -1)
        return
      }
      const prevMidi = activePointersRef.current.get(e.pointerId)
      if (prevMidi !== midi) {
        activePointersRef.current.set(e.pointerId, midi)
        strikeBar(midi, 'user', 0.9)
      }
    },
    [strikeBar]
  )

  const handleStagePointerEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId)
  }, [])

  const isTwoOctave = layoutMode === 'diatonic-15' || layoutMode === 'chromatic-25'
  const showSharps = layoutMode === 'chromatic-13' || layoutMode === 'chromatic-25'
  const stageMinWidthPx = isTwoOctave ? 780 : 540
  const maxBarHeightPx = isTwoOctave ? 248 : 264
  const naturalCount = naturalBars.length
  const followAccuracy = getFollowAlongAccuracy(followAlong)

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy / Zero-persistence Banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{t.privacyNote}</span>
        </div>

        {audioUnsupported && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-sm text-amber-800 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Controls Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Layout selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.layoutLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {LAYOUT_OPTIONS.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setLayoutMode(mode)
                      setLayoutNotice(false)
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      layoutMode === mode
                        ? 'bg-brand-600 border-brand-600 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {t.layouts[mode]}
                  </button>
                ))}
              </div>
            </div>

            {/* Tone selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.toneLabel}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TONE_OPTIONS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setToneId(id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      toneId === id
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {t.tones[id]}
                  </button>
                ))}
              </div>
            </div>

            {/* Label selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {t.labelModeTitle}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {LABEL_OPTIONS.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLabelMode(mode)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      labelMode === mode
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {t.labelModes[mode]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Volume + Active Readout Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? t.unmute : t.mute}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  muted
                    ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{muted ? t.unmute : t.mute}</span>
              </button>

              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                <span>{t.volumeLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => {
                    const v = clampVolume(Number.parseFloat(e.target.value))
                    setVolume(v)
                    if (v > 0 && muted) setMuted(false)
                  }}
                  className="w-24 sm:w-32 accent-brand-600"
                />
                <span className="font-mono w-9 text-right">{Math.round(volume * 100)}%</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  handleStopListen()
                  stopAllVoices()
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Square className="w-3 h-3" />
                <span>{t.stopAll}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <Music className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span className="text-gray-500 dark:text-gray-400">{t.nowPlaying}:</span>
              {lastPlayedBar ? (
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: lastPlayedBar.colorHex }}
                  />
                  {lastPlayedBar.noteName}
                  <span className="text-gray-400 font-normal">({lastPlayedBar.solfege})</span>
                  <span className="text-gray-500 dark:text-gray-400 font-normal">
                    {formatFrequency(lastPlayedBar.frequency)}
                  </span>
                </span>
              ) : (
                <span className="text-gray-400 dark:text-gray-500">{t.noActiveNote}</span>
              )}
            </div>
          </div>
        </div>

        {/* Auto-switch layout hint */}
        {layoutNotice && (
          <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2 text-xs text-blue-800 dark:text-blue-200">
            {t.autoSwitchedLayout}
          </div>
        )}

        {/* Follow-Along Active Banner */}
        {followAlong.status === 'active' && activeFollowMelody && expectedFollowNote && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-900 dark:text-amber-100">
                <Sparkles className="w-4 h-4 text-amber-500" />
                {t.melodies[activeFollowMelody.id].title}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-gray-900 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-amber-800 dark:text-amber-200">
                <span>{t.followTargetLabel}:</span>
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: barByMidi.get(expectedFollowNote.midi)?.colorHex ?? '#f59e0b' }}
                />
                <span className="font-mono">{expectedFollowNote.noteName}</span>
                <span>({expectedFollowNote.solfege})</span>
                {barByMidi.get(expectedFollowNote.midi)?.shortcutLabel && (
                  <kbd className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 font-mono text-[10px]">
                    {barByMidi.get(expectedFollowNote.midi)?.shortcutLabel}
                  </kbd>
                )}
              </span>
              {followAlong.lastResult && (
                <span
                  className={`text-xs font-medium ${
                    followAlong.lastResult === 'correct'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {followAlong.lastResult === 'correct'
                    ? t.followCorrectFeedback
                    : t.followWrongFeedback}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-700 dark:text-gray-300">
              <span>
                {t.followProgress}:{' '}
                <strong className="font-mono">
                  {followAlong.currentIndex}/{followAlong.totalNotes}
                </strong>
              </span>
              <span>
                {t.followAccuracy}: <strong className="font-mono">{followAccuracy}%</strong>
              </span>
              <span>
                {t.followStreak}: <strong className="font-mono">{followAlong.streak}</strong>
              </span>
              <span>
                {t.followMistakes}: <strong className="font-mono">{followAlong.mistakeCount}</strong>
              </span>
              <button
                type="button"
                onClick={handleStopFollow}
                className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-medium"
              >
                {t.stopFollowBtn}
              </button>
            </div>

            {/* Upcoming Note Ribbon */}
            <div className="w-full flex items-center gap-1.5 overflow-x-auto pb-1 pt-1">
              {activeFollowMelody.notes
                .slice(Math.max(0, followAlong.currentIndex - 2), followAlong.currentIndex + 10)
                .map((note, offset) => {
                  const absoluteIdx = Math.max(0, followAlong.currentIndex - 2) + offset
                  const isCurrent = absoluteIdx === followAlong.currentIndex
                  const isDone = absoluteIdx < followAlong.currentIndex
                  const bar = barByMidi.get(note.midi)
                  return (
                    <span
                      key={absoluteIdx}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-mono flex-shrink-0 transition-all border ${
                        isCurrent
                          ? 'scale-105 bg-amber-500 text-white border-amber-600 shadow-sm font-bold'
                          : isDone
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 opacity-75'
                            : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      {!isCurrent && bar && (
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: bar.colorHex }}
                        />
                      )}
                      {midiToNoteName(note.midi)}
                    </span>
                  )
                })}
            </div>
          </div>
        )}

        {/* Follow-Along Completed Banner */}
        {followAlong.status === 'completed' && activeFollowMelody && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
                  {t.followCompletedTitle} — {t.melodies[activeFollowMelody.id].title}
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {t.followCompletedDesc} ({t.followAccuracy}: {followAccuracy}% · {t.followStreak}:{' '}
                  {followAlong.maxStreak} · {t.followMistakes}: {followAlong.mistakeCount})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStartFollow(activeFollowMelody.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-gray-900 text-xs font-medium text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.followReplayBtn}
              </button>
              <button
                type="button"
                onClick={handleNextFollowSong}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
              >
                <Play className="w-3.5 h-3.5" />
                {t.followNextBtn}
              </button>
            </div>
          </div>
        )}

        {/* Rainbow Xylophone Interactive Stage */}
        <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/40 bg-gradient-to-b from-amber-50/90 via-orange-50/50 to-amber-100/70 dark:from-gray-900 dark:via-gray-900 dark:to-gray-950 p-4 sm:p-6 shadow-inner">
          <div className="overflow-x-auto pb-2">
            <div
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerEnd}
              onPointerCancel={handleStagePointerEnd}
              className="relative mx-auto select-none"
              style={{
                minWidth: `${stageMinWidthPx}px`,
                touchAction: 'none',
              }}
            >
              {/* Wooden Frame Rails behind the bars */}
              <div className="pointer-events-none absolute inset-x-2 top-[28%] h-4 rounded-full bg-gradient-to-b from-amber-700 to-amber-900 dark:from-amber-800 dark:to-amber-950 shadow-md" />
              <div className="pointer-events-none absolute inset-x-2 bottom-[22%] h-4 rounded-full bg-gradient-to-b from-amber-700 to-amber-900 dark:from-amber-800 dark:to-amber-950 shadow-md" />

              {/* Raised Sharp/Accidental Bars (Chromatic modes only) */}
              {showSharps && (
                <div
                  className="relative mb-3"
                  style={{ height: isTwoOctave ? '96px' : '106px' }}
                >
                  {sharpBars.map((bar) => {
                    const isActive = activeMidis.has(bar.midi)
                    const isTarget = targetMidi === bar.midi
                    const widthPct = (100 / naturalCount) * 0.62
                    const leftPct = ((bar.naturalIndex + 1) / naturalCount) * 100 - widthPct / 2
                    const label = getBarDisplayLabel(bar, labelMode)

                    return (
                      <button
                        key={bar.id}
                        type="button"
                        data-bar-midi={bar.midi}
                        aria-label={`${bar.noteName} ${bar.solfege}`}
                        className={`absolute bottom-0 flex flex-col items-center justify-between py-2 rounded-xl text-white border shadow-md transition-transform duration-75 cursor-pointer ${
                          isActive
                            ? 'translate-y-1 scale-[0.97] brightness-125 ring-2 ring-white/90'
                            : isTarget
                              ? 'ring-4 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.9)] -translate-y-0.5 animate-pulse'
                              : 'hover:brightness-110'
                        }`}
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          height: `${Math.round((isTwoOctave ? 88 : 98) * (0.72 + bar.lengthRatio * 0.28))}px`,
                          background: `linear-gradient(180deg, #475569 0%, ${bar.colorHex} 35%, ${bar.colorDarkHex} 100%)`,
                          borderColor: isTarget ? '#fbbf24' : '#0f172a',
                        }}
                      >
                        <span className="w-2 h-2 rounded-full bg-gradient-to-br from-slate-200 to-slate-500 shadow-inner border border-slate-700" />
                        <span className="text-[11px] font-bold tracking-tight drop-shadow-sm truncate max-w-full px-0.5">
                          {label}
                        </span>
                        <span className="w-2 h-2 rounded-full bg-gradient-to-br from-slate-200 to-slate-500 shadow-inner border border-slate-700" />
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Main Rainbow Natural Bars (Tapered length left -> right) */}
              <div
                className="relative flex items-center justify-between gap-2 sm:gap-2.5 px-1"
                style={{ height: `${maxBarHeightPx + 18}px` }}
              >
                {naturalBars.map((bar) => {
                  const isActive = activeMidis.has(bar.midi)
                  const isTarget = targetMidi === bar.midi
                  const heightPx = Math.round(maxBarHeightPx * bar.lengthRatio)
                  const label = getBarDisplayLabel(bar, labelMode)

                  return (
                    <button
                      key={bar.id}
                      type="button"
                      data-bar-midi={bar.midi}
                      aria-label={`${bar.noteName} ${bar.solfege}`}
                      className={`relative flex-1 flex flex-col items-center justify-between py-3.5 px-1 rounded-2xl text-white transition-transform duration-75 cursor-pointer border-b-4 ${
                        isActive
                          ? 'scale-[0.95] translate-y-1 brightness-110 ring-4 ring-white/90 shadow-lg'
                          : isTarget
                            ? 'scale-[1.03] ring-4 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.95)]'
                            : 'shadow-md hover:brightness-105'
                      }`}
                      style={{
                        height: `${heightPx}px`,
                        background: `linear-gradient(180deg, ${bar.colorHex} 0%, ${bar.colorHex} 72%, ${bar.colorDarkHex} 100%)`,
                        borderBottomColor: bar.colorDarkHex,
                      }}
                    >
                      {/* Top mounting rivet */}
                      <span className="w-3 h-3 rounded-full bg-gradient-to-br from-gray-100 via-gray-300 to-gray-500 shadow-inner border border-black/25 flex-shrink-0" />

                      {/* Center label + target dot */}
                      <div className="flex flex-col items-center gap-0.5 pointer-events-none">
                        {isTarget && (
                          <span className="mb-1 px-1.5 py-0.5 rounded-full bg-white text-amber-700 text-[10px] font-bold shadow animate-bounce">
                            ▼
                          </span>
                        )}
                        {label && (
                          <span
                            className={`font-bold drop-shadow-sm tracking-tight leading-none ${
                              isTwoOctave ? 'text-xs sm:text-sm' : 'text-sm sm:text-lg'
                            }`}
                          >
                            {label}
                          </span>
                        )}
                        {labelMode !== 'shortcut' && labelMode !== 'none' && bar.shortcutLabel && (
                          <span className="text-[10px] font-mono opacity-80 mt-0.5">
                            {bar.shortcutLabel}
                          </span>
                        )}
                      </div>

                      {/* Bottom mounting rivet */}
                      <span className="w-3 h-3 rounded-full bg-gradient-to-br from-gray-100 via-gray-300 to-gray-500 shadow-inner border border-black/25 flex-shrink-0" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span>{t.glissandoHint}</span>
            <span className="sm:hidden">{t.scrollHint}</span>
          </div>
        </div>

        {/* Public-Domain Songs & Follow-Along Card */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                {t.melodiesTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.melodiesSubtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                <span>{t.tempoLabel}</span>
                <input
                  type="range"
                  min={MIN_TEMPO_MULTIPLIER}
                  max={MAX_TEMPO_MULTIPLIER}
                  step={0.05}
                  value={tempoMultiplier}
                  onChange={(e) => handleTempoChange(Number.parseFloat(e.target.value))}
                  className="w-24 accent-brand-600"
                />
                <span className="font-mono w-10 text-right">{tempoMultiplier.toFixed(2)}×</span>
              </label>
              <button
                type="button"
                onClick={handleLoopToggle}
                aria-pressed={loopEnabled}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
                  loopEnabled
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                {t.loopLabel}
              </button>
            </div>
          </div>

          {/* Active Playback Progress Bar */}
          {playback.status === 'playing' && activePlaybackMelody && (
            <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
              <span className="font-medium truncate max-w-[180px]">
                {t.melodies[activePlaybackMelody.id].title}
              </span>
              <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-500 transition-all duration-100"
                  style={{ width: `${playbackProgressPct}%` }}
                />
              </div>
              <span className="font-mono w-10 text-right">{Math.round(playbackProgressPct)}%</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {PUBLIC_DOMAIN_MELODIES.map((melody) => {
              const meta = t.melodies[melody.id]
              const isListening = playback.status === 'playing' && playback.melodyId === melody.id
              const isFollowing = followAlong.status === 'active' && followAlong.melodyId === melody.id
              const isSelected = selectedMelody.id === melody.id

              return (
                <div
                  key={melody.id}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    isListening || isFollowing
                      ? 'border-brand-400 dark:border-brand-600 bg-brand-50/40 dark:bg-brand-950/20'
                      : isSelected
                        ? 'border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/30'
                        : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {meta.title}
                      </h3>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 flex-shrink-0">
                        {melody.bpm} BPM
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {meta.origin} · {melody.notes.length} {t.notesUnit}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        isListening ? handleStopListen() : handleStartListen(melody.id)
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        isListening
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'bg-brand-600 text-white hover:bg-brand-700'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <Square className="w-3.5 h-3.5" />
                          {t.stopBtn}
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          {t.listenBtn}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isFollowing ? handleStopFollow() : handleStartFollow(melody.id)
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        isFollowing
                          ? 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600'
                          : 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isFollowing ? t.stopFollowBtn : t.followBtn}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Bottom Info Row: Recent Hits + Shortcuts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {t.recentTitle}
              </h3>
              {recentHits.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRecentHits([])}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t.clearRecent}
                </button>
              )}
            </div>
            {recentHits.length === 0 ? (
              <p className="text-xs text-gray-400 dark:text-gray-500">{t.recentEmpty}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {recentHits.map((hit) => (
                  <span
                    key={hit.uid}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-medium text-white shadow-sm"
                    style={{ backgroundColor: hit.colorHex }}
                  >
                    {hit.noteName}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-1.5 text-xs text-gray-600 dark:text-gray-300">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">
              {t.shortcutTitle}
            </h3>
            <p className="font-mono">{t.shortcutUpper}</p>
            <p className="font-mono">{t.shortcutLower}</p>
            <p className="font-mono text-gray-500 dark:text-gray-400">{t.shortcutSharps}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
