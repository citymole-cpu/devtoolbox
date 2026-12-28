import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_BPM,
  DEFAULT_MASTER_VOLUME,
  DEFAULT_SWING_PERCENT,
  DRUM_PRESETS,
  DRUM_TRACKS,
  MAX_BPM,
  MAX_SWING_PERCENT,
  MIN_BPM,
  MIN_SWING_PERCENT,
  STEP_COUNT,
  type DrumMixerState,
  type DrumPattern,
  type DrumPreset,
  type DrumPresetId,
  type DrumTrackDef,
  type DrumTrackId,
  type StepVelocity,
  bpmToStepDurationMs,
  clampBpm,
  clampSwingPercent,
  clampVolume,
  clearTrackSteps,
  clonePattern,
  countActiveSteps,
  createDefaultMixer,
  createEmptyPattern,
  cycleStepVelocity,
  getPresetById,
  getTrackByKeyCode,
  getTrackDef,
  isTrackAudible,
  reanchorForBpmChange,
  scheduleStepsInWindow,
  setTrackVolume,
  toggleStep,
  toggleTrackMute,
  toggleTrackSolo,
} from '../../lib/drumMachine'
import {
  Drum,
  Eraser,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'

interface DrumLocale {
  play: string
  stop: string
  bpm: string
  stepMs: string
  swing: string
  swingHint: string
  masterVolume: string
  mute: string
  unmute: string
  accentMode: string
  accentModeHint: string
  presets: string
  clearAll: string
  resetPreset: string
  activeHits: string
  beat: string
  step: string
  sequencerTitle: string
  gridLegend: string
  normalHit: string
  accentHit: string
  clearTrack: string
  muteTrack: string
  soloTrack: string
  padsTitle: string
  padsHint: string
  shortcutsHint: string
  privacyNote: string
  audioUnsupported: string
}

const LOCALES: Record<Language, DrumLocale> = {
  'zh-CN': {
    play: '播放',
    stop: '停止',
    bpm: '速度 (BPM)',
    stepMs: '步长',
    swing: '摇摆 (Swing)',
    swingHint: '0% 均分直拍 · 100% 标准三连音摇摆',
    masterVolume: '主音量',
    mute: '静音',
    unmute: '取消静音',
    accentMode: '重音画笔',
    accentModeHint: '开启后点击直接切换重音；也可按住 Shift 或右键循环（关 → 普通 → 重音）',
    presets: '预设节奏型',
    clearAll: '清空网格',
    resetPreset: '恢复预设',
    activeHits: '已激活鼓点',
    beat: '拍',
    step: '步',
    sequencerTitle: '16 步进音序器',
    gridLegend: '点击格子开关鼓点；Shift+点击或右键切换重音',
    normalHit: '普通',
    accentHit: '重音',
    clearTrack: '清空本轨',
    muteTrack: '静音',
    soloTrack: '独奏',
    padsTitle: '鼓垫演奏（键盘 1–8）',
    padsHint: '点击或按数字键 1–8 即可实时触发鼓声',
    shortcutsHint: '快捷键：Space 播放/停止 · 1–8 触发鼓垫 · Shift+点击 / 右键 切换重音',
    privacyNote: '纯前端 Web Audio 实时合成 · 零外部音频 · 零持久化（刷新后不保存，不写入 localStorage）',
    audioUnsupported: '当前浏览器不支持 Web Audio API，仅显示视觉步进指示。',
  },
  'en-US': {
    play: 'Play',
    stop: 'Stop',
    bpm: 'Tempo (BPM)',
    stepMs: 'Step',
    swing: 'Swing',
    swingHint: '0% straight · 100% full triplet swing',
    masterVolume: 'Master',
    mute: 'Mute',
    unmute: 'Unmute',
    accentMode: 'Accent Brush',
    accentModeHint: 'When active, clicks toggle accent hits; or Shift+click / right-click to cycle (Off → Normal → Accent)',
    presets: 'Preset Grooves',
    clearAll: 'Clear Grid',
    resetPreset: 'Reset Preset',
    activeHits: 'Active hits',
    beat: 'Beat',
    step: 'Step',
    sequencerTitle: '16-Step Sequencer',
    gridLegend: 'Click to toggle steps; Shift+click or right-click for accents',
    normalHit: 'Normal',
    accentHit: 'Accent',
    clearTrack: 'Clear track',
    muteTrack: 'Mute',
    soloTrack: 'Solo',
    padsTitle: 'Drum Pads (Keys 1–8)',
    padsHint: 'Click/tap pads or press keys 1–8 to trigger sounds live',
    shortcutsHint: 'Shortcuts: Space Play/Stop · 1–8 Trigger Pads · Shift+Click / Right-Click Accent',
    privacyNote: 'Synthesized live via Web Audio · Zero external audio · No persistence (not saved to localStorage)',
    audioUnsupported: 'Web Audio API is unavailable in this browser; visual playhead only.',
  },
  'ja-JP': {
    play: '再生',
    stop: '停止',
    bpm: 'テンポ (BPM)',
    stepMs: '1ステップ',
    swing: 'スイング',
    swingHint: '0% ストレート · 100% 3連符スイング',
    masterVolume: 'マスター',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    accentMode: 'アクセント入力',
    accentModeHint: 'ON時はアクセントを直接切替。Shift+クリック／右クリックでも循環（OFF→通常→強）',
    presets: 'プリセットパターン',
    clearAll: '全クリア',
    resetPreset: 'プリセットに戻す',
    activeHits: '有効ステップ',
    beat: '拍',
    step: 'ステップ',
    sequencerTitle: '16ステップ・シーケンサー',
    gridLegend: 'クリックでON/OFF、Shift+クリック／右クリックでアクセント切替',
    normalHit: '通常',
    accentHit: 'アクセント',
    clearTrack: 'このトラックを消去',
    muteTrack: 'ミュート',
    soloTrack: 'ソロ',
    padsTitle: 'ドラムパッド（キー 1–8）',
    padsHint: 'クリックまたは数字キー 1–8 でリアルタイム演奏',
    shortcutsHint: 'ショートカット：Space 再生/停止 · 1–8 パッド演奏 · Shift+クリック／右クリック アクセント',
    privacyNote: 'Web Audio によるリアルタイム合成 · 外部音声なし · 保存なし（localStorage 不使用）',
    audioUnsupported: 'このブラウザは Web Audio API に非対応のため、視覚表示のみで動作します。',
  },
}

const LOOKAHEAD_INTERVAL_MS = 25
const SCHEDULE_AHEAD_SEC = 0.12
const INITIAL_PRESET_ID: DrumPresetId = 'classic-rock'

function getTrackLabel(track: DrumTrackDef, language: Language): string {
  if (language === 'en-US') return track.labelEn
  if (language === 'ja-JP') return track.labelJa
  return track.labelZh
}

function getPresetName(preset: DrumPreset, language: Language): string {
  if (language === 'en-US') return preset.nameEn
  if (language === 'ja-JP') return preset.nameJa
  return preset.nameZh
}

function getPresetDesc(preset: DrumPreset, language: Language): string {
  if (language === 'en-US') return preset.descEn
  if (language === 'ja-JP') return preset.descJa
  return preset.descZh
}

function getAudioContextConstructor(): (typeof AudioContext) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 0.6)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

function synthesizeDrumHit(
  ctx: AudioContext,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  track: DrumTrackDef,
  timeSec: number,
  gainAmount: number
) {
  const start = Math.max(ctx.currentTime, timeSec)
  const s = track.synth
  const safeGain = Math.max(0.001, Math.min(1.4, gainAmount))

  if (s.kind === 'kick') {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(s.baseFreqHz, start)
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(24, s.endFreqHz ?? 42),
      start + (s.pitchDecaySec ?? 0.085)
    )
    amp.gain.setValueAtTime(safeGain, start)
    amp.gain.exponentialRampToValueAtTime(0.001, start + s.decaySec)
    osc.connect(amp)
    amp.connect(destination)
    osc.start(start)
    osc.stop(start + s.decaySec + 0.03)

    // Subtle click transient for punch
    const click = ctx.createBufferSource()
    const clickFilter = ctx.createBiquadFilter()
    const clickGain = ctx.createGain()
    click.buffer = noiseBuffer
    clickFilter.type = 'lowpass'
    clickFilter.frequency.setValueAtTime(1400, start)
    clickGain.gain.setValueAtTime(safeGain * s.noiseMix, start)
    clickGain.gain.exponentialRampToValueAtTime(0.001, start + 0.025)
    click.connect(clickFilter)
    clickFilter.connect(clickGain)
    clickGain.connect(destination)
    click.start(start)
    click.stop(start + 0.03)
    return
  }

  if (s.kind === 'tom') {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(s.baseFreqHz, start)
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(36, s.endFreqHz ?? 75),
      start + (s.pitchDecaySec ?? 0.11)
    )
    amp.gain.setValueAtTime(safeGain * 0.9, start)
    amp.gain.exponentialRampToValueAtTime(0.001, start + s.decaySec)
    osc.connect(amp)
    amp.connect(destination)
    osc.start(start)
    osc.stop(start + s.decaySec + 0.03)

    const attack = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const attackGain = ctx.createGain()
    attack.buffer = noiseBuffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(s.baseFreqHz * 4, start)
    filter.Q.setValueAtTime(1.1, start)
    attackGain.gain.setValueAtTime(safeGain * s.noiseMix, start)
    attackGain.gain.exponentialRampToValueAtTime(0.001, start + 0.035)
    attack.connect(filter)
    filter.connect(attackGain)
    attackGain.connect(destination)
    attack.start(start)
    attack.stop(start + 0.04)
    return
  }

  if (s.kind === 'snare') {
    // Noise burst
    const noise = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const noiseGain = ctx.createGain()
    noise.buffer = noiseBuffer
    filter.type = s.filterType ?? 'bandpass'
    filter.frequency.setValueAtTime(s.filterFreqHz ?? 1800, start)
    filter.Q.setValueAtTime(s.filterQ ?? 0.9, start)
    noiseGain.gain.setValueAtTime(safeGain * s.noiseMix, start)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, start + s.decaySec)
    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(destination)
    noise.start(start)
    noise.stop(start + s.decaySec + 0.03)

    // Body tone
    const body = ctx.createOscillator()
    const bodyGain = ctx.createGain()
    body.type = 'triangle'
    body.frequency.setValueAtTime(s.baseFreqHz, start)
    body.frequency.exponentialRampToValueAtTime(s.endFreqHz ?? 110, start + (s.pitchDecaySec ?? 0.045))
    bodyGain.gain.setValueAtTime(safeGain * (1 - s.noiseMix + 0.15), start)
    bodyGain.gain.exponentialRampToValueAtTime(0.001, start + 0.11)
    body.connect(bodyGain)
    bodyGain.connect(destination)
    body.start(start)
    body.stop(start + 0.13)
    return
  }

  if (s.kind === 'clap') {
    // Layered short bursts simulating hand clap spread
    const offsets = [0, 0.011, 0.022, 0.034]
    offsets.forEach((offset, idx) => {
      const t = start + offset
      const isTail = idx === offsets.length - 1
      const dur = isTail ? s.decaySec : 0.018
      const noise = ctx.createBufferSource()
      const filter = ctx.createBiquadFilter()
      const amp = ctx.createGain()
      noise.buffer = noiseBuffer
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(s.filterFreqHz ?? 1500, t)
      filter.Q.setValueAtTime(s.filterQ ?? 1.2, t)
      amp.gain.setValueAtTime(safeGain * (isTail ? 0.72 : 0.5), t)
      amp.gain.exponentialRampToValueAtTime(0.001, t + dur)
      noise.connect(filter)
      filter.connect(amp)
      amp.connect(destination)
      noise.start(t)
      noise.stop(t + dur + 0.02)
    })
    return
  }

  if (s.kind === 'hat') {
    const noise = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const amp = ctx.createGain()
    noise.buffer = noiseBuffer
    filter.type = s.filterType ?? 'highpass'
    filter.frequency.setValueAtTime(s.filterFreqHz ?? 7500, start)
    filter.Q.setValueAtTime(s.filterQ ?? 1.0, start)
    amp.gain.setValueAtTime(safeGain * 0.7, start)
    amp.gain.exponentialRampToValueAtTime(0.001, start + s.decaySec)
    noise.connect(filter)
    filter.connect(amp)
    amp.connect(destination)
    noise.start(start)
    noise.stop(start + s.decaySec + 0.03)
    return
  }

  // Rimshot
  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(s.baseFreqHz, start)
  osc.frequency.exponentialRampToValueAtTime(s.endFreqHz ?? 420, start + (s.pitchDecaySec ?? 0.015))
  oscGain.gain.setValueAtTime(safeGain * 0.75, start)
  oscGain.gain.exponentialRampToValueAtTime(0.001, start + s.decaySec)
  osc.connect(oscGain)
  oscGain.connect(destination)
  osc.start(start)
  osc.stop(start + s.decaySec + 0.02)

  const snap = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const snapGain = ctx.createGain()
  snap.buffer = noiseBuffer
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(s.filterFreqHz ?? 2400, start)
  filter.Q.setValueAtTime(s.filterQ ?? 2.0, start)
  snapGain.gain.setValueAtTime(safeGain * s.noiseMix, start)
  snapGain.gain.exponentialRampToValueAtTime(0.001, start + 0.03)
  snap.connect(filter)
  filter.connect(snapGain)
  snapGain.connect(destination)
  snap.start(start)
  snap.stop(start + 0.04)
}

export default function DrumMachine() {
  const { language } = useI18n()
  const t = LOCALES[language]

  const initialPreset = useMemo(
    () => getPresetById(INITIAL_PRESET_ID) ?? DRUM_PRESETS[0],
    []
  )

  const [presetId, setPresetId] = useState<DrumPresetId>(initialPreset.id)
  const [pattern, setPattern] = useState<DrumPattern>(() => clonePattern(initialPreset.pattern))
  const [mixer, setMixer] = useState<DrumMixerState>(() => createDefaultMixer())
  const [bpm, setBpm] = useState<number>(initialPreset.bpm)
  const [bpmInput, setBpmInput] = useState<string>(String(initialPreset.bpm))
  const [swingPercent, setSwingPercent] = useState<number>(initialPreset.swingPercent)
  const [masterVolume, setMasterVolume] = useState<number>(DEFAULT_MASTER_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)
  const [accentMode, setAccentMode] = useState<boolean>(false)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [currentStep, setCurrentStep] = useState<number>(-1)
  const [activePads, setActivePads] = useState<Partial<Record<DrumTrackId, boolean>>>({})
  const [audioSupported, setAudioSupported] = useState<boolean>(true)

  // Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const noiseBufferRef = useRef<AudioBuffer | null>(null)
  const timerRef = useRef<number | null>(null)
  const uiTimersRef = useRef<number[]>([])
  const padTimersRef = useRef<Partial<Record<DrumTrackId, number>>>({})

  // Scheduler refs kept fresh without restarting interval
  const anchorTimeRef = useRef<number>(0)
  const lastScheduledWindowEndRef = useRef<number>(0)
  const patternRef = useRef<DrumPattern>(pattern)
  const mixerRef = useRef<DrumMixerState>(mixer)
  const bpmRef = useRef<number>(bpm)
  const swingRef = useRef<number>(swingPercent)
  const masterVolumeRef = useRef<number>(masterVolume)
  const mutedRef = useRef<boolean>(muted)
  const isPlayingRef = useRef<boolean>(isPlaying)

  useEffect(() => { patternRef.current = pattern }, [pattern])
  useEffect(() => { mixerRef.current = mixer }, [mixer])
  useEffect(() => { bpmRef.current = bpm }, [bpm])
  useEffect(() => { swingRef.current = swingPercent }, [swingPercent])
  useEffect(() => { masterVolumeRef.current = masterVolume }, [masterVolume])
  useEffect(() => { mutedRef.current = muted }, [muted])
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])

  useEffect(() => {
    setAudioSupported(getAudioContextConstructor() !== null)
  }, [])

  const clearUiTimers = useCallback(() => {
    for (const id of uiTimersRef.current) {
      window.clearTimeout(id)
    }
    uiTimersRef.current = []
  }, [])

  const ensureAudioReady = useCallback((): AudioContext | null => {
    const AudioCtx = getAudioContextConstructor()
    if (!AudioCtx) return null
    if (!audioCtxRef.current) {
      try {
        const ctx = new AudioCtx()
        const compressor = ctx.createDynamicsCompressor()
        compressor.threshold.setValueAtTime(-12, ctx.currentTime)
        compressor.knee.setValueAtTime(18, ctx.currentTime)
        compressor.ratio.setValueAtTime(4, ctx.currentTime)
        compressor.attack.setValueAtTime(0.004, ctx.currentTime)
        compressor.release.setValueAtTime(0.12, ctx.currentTime)

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(1.0, ctx.currentTime)
        compressor.connect(gain)
        gain.connect(ctx.destination)

        audioCtxRef.current = ctx
        masterGainRef.current = compressor as unknown as GainNode
        noiseBufferRef.current = createNoiseBuffer(ctx)
      } catch {
        setAudioSupported(false)
        return null
      }
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }
    return ctx
  }, [])

  const flashPad = useCallback((trackId: DrumTrackId) => {
    const existing = padTimersRef.current[trackId]
    if (existing) window.clearTimeout(existing)
    setActivePads(prev => ({ ...prev, [trackId]: true }))
    padTimersRef.current[trackId] = window.setTimeout(() => {
      setActivePads(prev => ({ ...prev, [trackId]: false }))
    }, 120)
  }, [])

  const triggerTrackNow = useCallback(
    (trackId: DrumTrackId, velocity: Exclude<StepVelocity, 0> = 2) => {
      const track = getTrackDef(trackId)
      if (!track) return
      flashPad(trackId)
      if (mutedRef.current || masterVolumeRef.current <= 0) return
      const ctx = ensureAudioReady()
      if (!ctx || !masterGainRef.current || !noiseBufferRef.current) return
      const trackVol = clampVolume(mixerRef.current[trackId]?.volume ?? track.defaultVolume, track.defaultVolume)
      const velocityScale = velocity === 2 ? 1.0 : 0.72
      const gain = track.synth.defaultGain * trackVol * velocityScale * clampVolume(masterVolumeRef.current)
      synthesizeDrumHit(ctx, masterGainRef.current, noiseBufferRef.current, track, ctx.currentTime, gain)
    },
    [ensureAudioReady, flashPad]
  )

  const stopPlayback = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    clearUiTimers()
    setIsPlaying(false)
    setCurrentStep(-1)
  }, [clearUiTimers])

  const startPlayback = useCallback(() => {
    const ctx = ensureAudioReady()
    const nowSec = ctx ? ctx.currentTime : performance.now() / 1000
    anchorTimeRef.current = nowSec + 0.04
    lastScheduledWindowEndRef.current = anchorTimeRef.current - 0.001
    setIsPlaying(true)

    const tick = () => {
      const currentSec = audioCtxRef.current
        ? audioCtxRef.current.currentTime
        : performance.now() / 1000
      const windowStart = Math.max(anchorTimeRef.current, lastScheduledWindowEndRef.current)
      const windowEnd = currentSec + SCHEDULE_AHEAD_SEC
      if (windowEnd <= windowStart) return

      const events = scheduleStepsInWindow(
        patternRef.current,
        mixerRef.current,
        anchorTimeRef.current,
        bpmRef.current,
        swingRef.current,
        windowStart,
        windowEnd,
        masterVolumeRef.current,
        mutedRef.current
      )
      lastScheduledWindowEndRef.current = windowEnd

      for (const evt of events) {
        if (audioCtxRef.current && masterGainRef.current && noiseBufferRef.current) {
          for (const hit of evt.hits) {
            const track = getTrackDef(hit.trackId)
            if (!track) continue
            synthesizeDrumHit(
              audioCtxRef.current,
              masterGainRef.current,
              noiseBufferRef.current,
              track,
              evt.timeSec,
              hit.gain
            )
          }
        }

        const delayMs = Math.max(0, (evt.timeSec - currentSec) * 1000)
        const timeoutId = window.setTimeout(() => {
          if (!isPlayingRef.current) return
          setCurrentStep(evt.stepIndex)
          for (const hit of evt.hits) {
            flashPad(hit.trackId)
          }
          uiTimersRef.current = uiTimersRef.current.filter(id => id !== timeoutId)
        }, delayMs)
        uiTimersRef.current.push(timeoutId)
      }
    }

    tick()
    timerRef.current = window.setInterval(tick, LOOKAHEAD_INTERVAL_MS)
  }, [ensureAudioReady, flashPad])

  const handleTogglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      stopPlayback()
    } else {
      startPlayback()
    }
  }, [startPlayback, stopPlayback])

  const applyBpm = useCallback((rawBpm: number) => {
    const nextBpm = clampBpm(rawBpm)
    const oldBpm = bpmRef.current
    if (nextBpm !== oldBpm && isPlayingRef.current) {
      const nowSec = audioCtxRef.current
        ? audioCtxRef.current.currentTime
        : performance.now() / 1000
      anchorTimeRef.current = reanchorForBpmChange(nowSec, anchorTimeRef.current, oldBpm, nextBpm)
      lastScheduledWindowEndRef.current = Math.max(anchorTimeRef.current, nowSec)
    }
    setBpm(nextBpm)
    setBpmInput(String(nextBpm))
  }, [])

  const handleSelectPreset = useCallback((preset: DrumPreset) => {
    setPresetId(preset.id)
    setPattern(clonePattern(preset.pattern))
    setSwingPercent(preset.swingPercent)
    applyBpm(preset.bpm)
  }, [applyBpm])

  const handleResetPreset = useCallback(() => {
    const preset = getPresetById(presetId) ?? DRUM_PRESETS[0]
    handleSelectPreset(preset)
  }, [presetId, handleSelectPreset])

  const handleClearGrid = useCallback(() => {
    setPattern(createEmptyPattern())
  }, [])

  const handleStepClick = useCallback(
    (trackId: DrumTrackId, stepIndex: number, shiftKey: boolean) => {
      setPattern(prev => {
        if (shiftKey) {
          return cycleStepVelocity(prev, trackId, stepIndex)
        }
        return toggleStep(prev, trackId, stepIndex, accentMode)
      })
    },
    [accentMode]
  )

  const handleStepContextMenu = useCallback(
    (e: React.MouseEvent, trackId: DrumTrackId, stepIndex: number) => {
      e.preventDefault()
      setPattern(prev => cycleStepVelocity(prev, trackId, stepIndex))
    },
    []
  )

  // Global keyboard shortcuts (Space to play/stop, 1-8 for pads)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        handleTogglePlay()
        return
      }
      if (e.repeat) return
      const track = getTrackByKeyCode(e.code)
      if (track) {
        e.preventDefault()
        triggerTrackNow(track.id, 2)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleTogglePlay, triggerTrackNow])

  // Cleanup timers and audio context on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
      }
      clearUiTimers()
      Object.values(padTimersRef.current).forEach(id => {
        if (id) window.clearTimeout(id)
      })
      if (audioCtxRef.current) {
        void audioCtxRef.current.close()
        audioCtxRef.current = null
      }
    }
  }, [clearUiTimers])

  const stepDurationMs = useMemo(
    () => bpmToStepDurationMs(bpm) ?? bpmToStepDurationMs(DEFAULT_BPM)!,
    [bpm]
  )
  const activeHitCount = useMemo(() => countActiveSteps(pattern), [pattern])
  const hasAnySolo = useMemo(
    () => DRUM_TRACKS.some(track => mixer[track.id]?.solo),
    [mixer]
  )

  return (
    <ToolPage>
      <div className="space-y-5">
        {!audioSupported && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Transport & Controls */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Play + Step counter */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {isPlaying ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                <span>{isPlaying ? t.stop : t.play}</span>
              </button>

              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                <span>
                  {t.beat} {currentStep >= 0 ? Math.floor(currentStep / 4) + 1 : '-'}/4
                </span>
                <span className="text-gray-400">·</span>
                <span>
                  {t.step} {currentStep >= 0 ? currentStep + 1 : '-'}/{STEP_COUNT}
                </span>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                {t.activeHits}: <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">{activeHitCount}</span>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAccentMode(prev => !prev)}
                title={t.accentModeHint}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                  accentMode
                    ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.accentMode}
              </button>

              <button
                type="button"
                onClick={handleResetPreset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.resetPreset}
              </button>

              <button
                type="button"
                onClick={handleClearGrid}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-gray-700 dark:bg-gray-800 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.clearAll}
              </button>
            </div>
          </div>

          {/* Sliders row: BPM, Swing, Master Volume */}
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-gray-100 pt-4 dark:border-gray-800 md:grid-cols-3">
            {/* BPM */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-gray-700 dark:text-gray-300">{t.bpm}</span>
                <span className="font-mono text-gray-500 dark:text-gray-400">
                  {t.stepMs}: {stepDurationMs.toFixed(1)} ms
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="-1 BPM"
                  onClick={() => applyBpm(bpm - 1)}
                  className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={MIN_BPM}
                  max={MAX_BPM}
                  value={bpm}
                  onChange={e => applyBpm(Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-indigo-600 dark:bg-gray-700"
                />
                <button
                  type="button"
                  aria-label="+1 BPM"
                  onClick={() => applyBpm(bpm + 1)}
                  className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={MIN_BPM}
                  max={MAX_BPM}
                  value={bpmInput}
                  onChange={e => {
                    setBpmInput(e.target.value)
                    const num = Number(e.target.value)
                    if (Number.isFinite(num) && num >= MIN_BPM && num <= MAX_BPM) {
                      applyBpm(num)
                    }
                  }}
                  onBlur={() => applyBpm(Number(bpmInput))}
                  className="w-16 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-center font-mono text-sm font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                />
              </div>
            </div>

            {/* Swing */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-gray-700 dark:text-gray-300">{t.swing}</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {swingPercent}%
                </span>
              </div>
              <input
                type="range"
                min={MIN_SWING_PERCENT}
                max={MAX_SWING_PERCENT}
                value={swingPercent}
                onChange={e => setSwingPercent(clampSwingPercent(Number(e.target.value)))}
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-indigo-600 dark:bg-gray-700"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{t.swingHint}</p>
            </div>

            {/* Master Volume */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-gray-700 dark:text-gray-300">{t.masterVolume}</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  {muted ? '0%' : `${Math.round(masterVolume * 100)}%`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMuted(prev => !prev)}
                  title={muted ? t.unmute : t.mute}
                  className={`rounded-lg border p-1.5 transition ${
                    muted
                      ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(masterVolume * 100)}
                  onChange={e => {
                    const vol = clampVolume(Number(e.target.value) / 100)
                    setMasterVolume(vol)
                    if (vol > 0 && muted) setMuted(false)
                  }}
                  className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-indigo-600 dark:bg-gray-700"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Presets */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Drum className="h-4 w-4 text-indigo-500" />
            <span>{t.presets}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {DRUM_PRESETS.map(preset => {
              const selected = preset.id === presetId
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-100'
                      : 'border-gray-200 bg-gray-50/70 text-gray-700 hover:border-gray-300 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-200 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="truncate text-xs font-semibold">{getPresetName(preset, language)}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-gray-500 dark:text-gray-400">
                    {preset.bpm} BPM · {preset.swingPercent}%
                  </div>
                  <div className="mt-1 line-clamp-2 text-[10px] leading-tight text-gray-500 dark:text-gray-400">
                    {getPresetDesc(preset, language)}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* 16-Step Sequencer Grid */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {t.sequencerTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-500 dark:text-gray-400">
              <span>{t.gridLegend}</span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
                {t.normalHit}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500 ring-2 ring-amber-400" />
                {t.accentHit}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[820px] space-y-1.5">
              {/* Step numbers header */}
              <div className="grid grid-cols-[190px_repeat(16,minmax(0,1fr))] items-center gap-1">
                <div className="text-[11px] font-medium text-gray-400" />
                {Array.from({ length: STEP_COUNT }, (_, idx) => {
                  const isBeatStart = idx % 4 === 0
                  const isCurrent = currentStep === idx
                  return (
                    <div
                      key={idx}
                      className={`rounded-md py-1 text-center font-mono text-[11px] font-semibold transition ${
                        isCurrent
                          ? 'bg-indigo-600 text-white'
                          : isBeatStart
                            ? 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'
                            : 'text-gray-400 dark:text-gray-500'
                      }`}
                    >
                      {idx + 1}
                    </div>
                  )
                })}
              </div>

              {/* Track rows */}
              {DRUM_TRACKS.map(track => {
                const trackState = mixer[track.id]
                const audible = isTrackAudible(mixer, track.id)
                const steps = pattern[track.id]
                const dimmed = hasAnySolo && !trackState.solo

                return (
                  <div
                    key={track.id}
                    className={`grid grid-cols-[190px_repeat(16,minmax(0,1fr))] items-center gap-1 transition-opacity ${
                      !audible || dimmed ? 'opacity-55' : 'opacity-100'
                    }`}
                  >
                    {/* Track header */}
                    <div className="flex items-center gap-1.5 pr-1">
                      <button
                        type="button"
                        onClick={() => triggerTrackNow(track.id, 2)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5 text-left transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
                      >
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${track.colorClass}`} />
                        <span className="truncate text-xs font-medium text-gray-800 dark:text-gray-100">
                          {getTrackLabel(track, language)}
                        </span>
                        <span className="ml-auto rounded bg-gray-200 px-1 font-mono text-[10px] text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {track.keyHint}
                        </span>
                      </button>

                      <button
                        type="button"
                        title={t.muteTrack}
                        onClick={() => setMixer(prev => toggleTrackMute(prev, track.id))}
                        className={`h-7 w-6 rounded-md border font-mono text-[10px] font-bold transition ${
                          trackState.muted
                            ? 'border-rose-400 bg-rose-500 text-white'
                            : 'border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800'
                        }`}
                      >
                        M
                      </button>

                      <button
                        type="button"
                        title={t.soloTrack}
                        onClick={() => setMixer(prev => toggleTrackSolo(prev, track.id))}
                        className={`h-7 w-6 rounded-md border font-mono text-[10px] font-bold transition ${
                          trackState.solo
                            ? 'border-amber-400 bg-amber-500 text-white'
                            : 'border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800'
                        }`}
                      >
                        S
                      </button>

                      <button
                        type="button"
                        title={t.clearTrack}
                        onClick={() => setPattern(prev => clearTrackSteps(prev, track.id))}
                        className="flex h-7 w-6 items-center justify-center rounded-md border border-gray-200 text-gray-400 hover:bg-gray-100 hover:text-rose-500 dark:border-gray-700 dark:hover:bg-gray-800"
                      >
                        <Eraser className="h-3 w-3" />
                      </button>
                    </div>

                    {/* 16 Step Buttons */}
                    {steps.map((vel, stepIdx) => {
                      const isBeatGroupOdd = Math.floor(stepIdx / 4) % 2 === 1
                      const isPlayhead = currentStep === stepIdx
                      const isActive = vel > 0
                      const isAccent = vel === 2

                      return (
                        <button
                          key={stepIdx}
                          type="button"
                          aria-label={`${getTrackLabel(track, language)} step ${stepIdx + 1}`}
                          aria-pressed={isActive}
                          onClick={e => handleStepClick(track.id, stepIdx, e.shiftKey)}
                          onContextMenu={e => handleStepContextMenu(e, track.id, stepIdx)}
                          className={`relative flex h-9 items-center justify-center rounded-lg border transition-all ${
                            isActive
                              ? `${track.colorClass} border-transparent text-white shadow-sm ${
                                  isAccent ? 'ring-2 ring-amber-400 ring-offset-1 dark:ring-offset-gray-900' : ''
                                }`
                              : isBeatGroupOdd
                                ? 'border-gray-200 bg-gray-100/80 hover:bg-gray-200/80 dark:border-gray-700/80 dark:bg-gray-800/70 dark:hover:bg-gray-700/70'
                                : 'border-gray-200 bg-gray-50 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900/60 dark:hover:bg-gray-800'
                          } ${isPlayhead ? 'scale-[1.06] ring-2 ring-indigo-500' : ''}`}
                        >
                          {isAccent && (
                            <span className="h-2 w-2 rounded-full bg-white/95 shadow-sm" />
                          )}
                          {vel === 1 && (
                            <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Playable Drum Pads & Track Volumes */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t.padsTitle}</h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">{t.padsHint}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {DRUM_TRACKS.map(track => {
              const isHit = Boolean(activePads[track.id])
              const vol = mixer[track.id]?.volume ?? track.defaultVolume
              return (
                <div key={track.id} className="space-y-1.5">
                  <button
                    type="button"
                    onPointerDown={() => triggerTrackNow(track.id, 2)}
                    className={`flex h-20 w-full flex-col items-center justify-center rounded-xl border-2 transition-all active:scale-95 ${
                      isHit
                        ? `ring-2 ${track.padActiveClass} scale-[0.97]`
                        : 'border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800/80 dark:hover:border-gray-600'
                    }`}
                  >
                    <span className={`mb-1.5 h-2.5 w-2.5 rounded-full ${track.colorClass}`} />
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-100">
                      {getTrackLabel(track, language)}
                    </span>
                    <span className="mt-0.5 rounded bg-gray-200/80 px-1.5 py-0.5 font-mono text-[10px] text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                      {track.keyHint}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 px-0.5">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      aria-label={`${getTrackLabel(track, language)} volume`}
                      value={Math.round(vol * 100)}
                      onChange={e =>
                        setMixer(prev => setTrackVolume(prev, track.id, Number(e.target.value) / 100))
                      }
                      className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-200 accent-indigo-500 dark:bg-gray-700"
                    />
                    <span className="w-7 text-right font-mono text-[10px] text-gray-500 dark:text-gray-400">
                      {Math.round(vol * 100)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Footer hints & privacy disclosure */}
        <div className="flex flex-col gap-1 rounded-xl border border-gray-200/80 bg-gray-50 px-4 py-3 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900/50 dark:text-gray-400 sm:flex-row sm:items-center sm:justify-between">
          <span>{t.shortcutsHint}</span>
          <span>{t.privacyNote}</span>
        </div>
      </div>
    </ToolPage>
  )
}
