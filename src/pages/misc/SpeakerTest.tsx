import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_PAN_DURATION_SEC,
  DEFAULT_PAN_FREQUENCY_HZ,
  DEFAULT_PHASE_FREQUENCY_HZ,
  DEFAULT_SWEEP_DURATION_SEC,
  DEFAULT_TEST_FREQUENCY_HZ,
  DEFAULT_VOLUME,
  FREQUENCY_BANDS,
  FREQUENCY_PRESETS,
  MAX_FREQUENCY_HZ,
  MAX_PAN_DURATION_SEC,
  MAX_SWEEP_DURATION_SEC,
  MIN_FREQUENCY_HZ,
  MIN_PAN_DURATION_SEC,
  MIN_SWEEP_DURATION_SEC,
  SAFE_VOLUME_WARNING_THRESHOLD,
  type FrequencyBandKey,
  type PanSweepDirection,
  type PhasePolarity,
  type StereoChannel,
  type SweepDirection,
  type TestToneStep,
  type ToneWaveform,
  buildLogSweepPoints,
  calculateChannelGains,
  calculateStereoPanGains,
  clampBalance,
  clampFrequency,
  clampGain,
  clampPanDuration,
  clampSweepDuration,
  formatFrequency,
  frequencyToSlider,
  gainToDb,
  generateBandCheckSequence,
  generateChannelSequence,
  getFrequencyBand,
  getPanPositionAtProgress,
  getRightPhaseMultiplier,
  getSweepFrequencyAtTime,
  isWebAudioSupported,
  normalizeSweepConfig,
  sliderToFrequency,
} from '../../lib/speakerTest'
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Headphones,
  HelpCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react'

type PlaybackMode = 'idle' | 'tone' | 'channel-seq' | 'band-seq' | 'sweep' | 'pan-sweep' | 'phase'

type CheckItemKey = 'left' | 'right' | 'stereo' | 'phase' | 'pan' | 'bass' | 'treble' | 'clean'

interface AudioRig {
  ctx: AudioContext
  osc: OscillatorNode
  leftGain: GainNode
  rightGain: GainNode
  rightPhaseGain: GainNode
  merger: ChannelMergerNode
}

interface LocaleText {
  privacyNote: string
  unsupportedTitle: string
  unsupportedDesc: string
  safetyTitle: string
  safetyNote: string
  highVolumeTitle: string
  highVolumeDesc: string
  statusIdle: string
  statusPlayingTone: string
  statusPlayingChannelSeq: string
  statusPlayingBandSeq: string
  statusPlayingSweep: string
  statusPlayingPanSweep: string
  statusPlayingPhase: string
  headphoneSectionTitle: string
  headphoneSectionDesc: string
  phaseTitle: string
  phaseDesc: string
  phaseInBtn: string
  phaseOutBtn: string
  phaseInBadge: string
  phaseOutBadge: string
  phaseTip: string
  panSweepTitle: string
  panSweepDesc: string
  panDurationLabel: string
  panDirectionLabel: string
  panDirPingPong: string
  panDirLtr: string
  panDirRtl: string
  panStartBtn: string
  panStopBtn: string
  panPositionLabel: string
  panLeftShort: string
  panCenterShort: string
  panRightShort: string
  leftChannel: string
  rightChannel: string
  bothChannels: string
  stopAll: string
  masterVolume: string
  mute: string
  unmute: string
  balanceLabel: string
  balanceLeft: string
  balanceCenter: string
  balanceRight: string
  resetBalance: string
  waveformLabel: string
  waveformSine: string
  waveformTriangle: string
  channelSectionTitle: string
  channelSectionDesc: string
  playLeft: string
  playRight: string
  playBoth: string
  playAutoSequence: string
  seqStepLabel: string
  sweepSectionTitle: string
  sweepSectionDesc: string
  sweepStartHz: string
  sweepEndHz: string
  sweepDuration: string
  sweepDirection: string
  sweepUp: string
  sweepDown: string
  sweepStartBtn: string
  sweepStopBtn: string
  sweepProgress: string
  bandCheckBtn: string
  toneSectionTitle: string
  toneSectionDesc: string
  customFreqLabel: string
  playToneBtn: string
  updateFreqHint: string
  currentOutput: string
  activeFreq: string
  activeBand: string
  activeChannels: string
  outputDb: string
  outputMuted: string
  secondsUnit: string
  checklistTitle: string
  checklistDesc: string
  checklistReset: string
  checklistItems: Record<CheckItemKey, string>
  bandNames: Record<FrequencyBandKey, string>
  bandDescs: Record<FrequencyBandKey, string>
  tipsTitle: string
  tips: string[]
  channelNames: Record<StereoChannel, string>
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '本工具完全在浏览器本地通过 Web Audio API 实时合成测试音：零外部音频素材、零上传、零持久化（不写入 localStorage 或 IndexedDB）。',
    unsupportedTitle: '当前浏览器不支持 Web Audio API',
    unsupportedDesc: '请升级或改用最新版 Chrome、Edge、Firefox 或 Safari 后再进行扬声器与耳机测试。',
    safetyTitle: '听力与设备安全提示',
    safetyNote:
      '开始测试前请先将系统音量与页面音量调至较低水平（建议 20%–40%），避免高音量纯音或高频扫频损伤听力或耳机单元。',
    highVolumeTitle: '当前音量偏高，请注意保护听力',
    highVolumeDesc: '输出音量已达到 70% 或以上。佩戴入耳式耳机时请尤为谨慎，若感到不适请立即停止。',
    statusIdle: '待机中',
    statusPlayingTone: '单频测试中',
    statusPlayingChannelSeq: '声道轮询中',
    statusPlayingBandSeq: '频段轮询中',
    statusPlayingSweep: '对数扫频中',
    statusPlayingPanSweep: '声像平移中',
    statusPlayingPhase: '相位极性测试中',
    headphoneSectionTitle: '耳机声像平移与相位极性检测',
    headphoneSectionDesc: '专为耳机/入耳式耳塞设计的进阶检查：确认左右单元相位是否一致、声像平移是否顺滑居中。',
    phaseTitle: '相位极性测试（同相 / 反相）',
    phaseDesc: '切换右声道 180° 反相。正常耳机在“同相”下声音紧实集中于头中，“反相”下会变空洞发散。',
    phaseInBtn: '播放同相 In-Phase',
    phaseOutBtn: '播放反相 Out-of-Phase',
    phaseInBadge: '同相 0°',
    phaseOutBadge: '反相 180°',
    phaseTip: '提示：切换时保持音量适中。若“反相”听起来反而更居中，可能存在线材/单元反接。',
    panSweepTitle: '左右声像平移测试（L ↔ R）',
    panSweepDesc: '采用等功率平移曲线让测试音在左、中、右之间平滑移动，检查有无偏音或断点。',
    panDurationLabel: '平移时长',
    panDirectionLabel: '移动方向',
    panDirPingPong: 'L → R → L 往返',
    panDirLtr: '左 → 右',
    panDirRtl: '右 → 左',
    panStartBtn: '开始平移',
    panStopBtn: '停止平移',
    panPositionLabel: '当前声像位置',
    panLeftShort: '左 L',
    panCenterShort: '中 C',
    panRightShort: '右 R',
    leftChannel: '左声道 L',
    rightChannel: '右声道 R',
    bothChannels: '双声道 L+R',
    stopAll: '立即停止',
    masterVolume: '主音量',
    mute: '静音',
    unmute: '取消静音',
    balanceLabel: '双声道平衡',
    balanceLeft: '偏左',
    balanceCenter: '居中',
    balanceRight: '偏右',
    resetBalance: '归中',
    waveformLabel: '波形',
    waveformSine: '正弦波 Sine（推荐）',
    waveformTriangle: '三角波 Triangle（低音更明显）',
    channelSectionTitle: '左右声道测试',
    channelSectionDesc: '快速确认耳机或音箱的左右声道是否接反、是否单边无声或偏音。',
    playLeft: '测试左声道',
    playRight: '测试右声道',
    playBoth: '测试双声道',
    playAutoSequence: '自动轮询 L → R → 双声道',
    seqStepLabel: '当前步骤',
    sweepSectionTitle: '对数扫频测试（20 Hz – 20 kHz）',
    sweepSectionDesc: '平滑遍历人耳可听频段，用于检查单元频响是否连贯、有无破音、共振或杂音。',
    sweepStartHz: '起始频率 (Hz)',
    sweepEndHz: '结束频率 (Hz)',
    sweepDuration: '扫频时长',
    sweepDirection: '方向',
    sweepUp: '低 → 高',
    sweepDown: '高 → 低',
    sweepStartBtn: '开始扫频',
    sweepStopBtn: '停止扫频',
    sweepProgress: '扫频进度',
    bandCheckBtn: '7 频段依次试听',
    toneSectionTitle: '频点听感测试',
    toneSectionDesc: '点击常用频点按钮或拖动对数滑块，精细检查超低音、人声中频与极高频表现。',
    customFreqLabel: '自定义频率',
    playToneBtn: '播放当前频率',
    updateFreqHint: '播放中可直接拖动滑块或点击频点实时切换频率。',
    currentOutput: '当前输出状态',
    activeFreq: '输出频率',
    activeBand: '所属频段',
    activeChannels: '激活声道',
    outputDb: '输出电平',
    outputMuted: '已静音',
    secondsUnit: '秒',
    checklistTitle: '快速自检清单（仅本次页面内存）',
    checklistDesc: '逐项测试并手动勾选确认，刷新页面后自动清空。',
    checklistReset: '重置清单',
    checklistItems: {
      left: '左声道 L 清晰发声',
      right: '右声道 R 清晰发声',
      stereo: '双声道居中、无明显偏音',
      phase: '同相声像集中，反相明显发散',
      pan: 'L ↔ R 平移过程顺滑、音量均匀',
      bass: '低频（40–120 Hz）饱满无破音',
      treble: '高频（8–16 kHz）细腻不刺耳',
      clean: '全频段扫频无共振/咔哒杂音',
    },
    bandNames: {
      'sub-bass': '超低频 Sub-bass',
      bass: '低频 Bass',
      'low-mid': '中低频 Low-mid',
      midrange: '中频 Midrange',
      'upper-mid': '中高频 Upper-mid',
      presence: '临场频 Presence',
      brilliance: '极高频 Brilliance',
    },
    bandDescs: {
      'sub-bass': '20–60 Hz · 震动与氛围感，小尺寸扬声器可能听不清属正常现象',
      bass: '60–250 Hz · 鼓点、贝斯厚度与声音温暖度',
      'low-mid': '250–500 Hz · 乐器基频与声音饱满度',
      midrange: '500 Hz–2 kHz · 人声主体与对话清晰度',
      'upper-mid': '2–4 kHz · 细节穿透力与咬字清晰感',
      presence: '4–6 kHz · 乐器泛音与声场定位感',
      brilliance: '6–20 kHz · 空气感与细节延伸，成年人听觉上限因年龄而异',
    },
    tipsTitle: '常见问题与排查建议',
    tips: [
      '左右声道颠倒？请检查耳机 L/R 佩戴方向、音箱摆放或音频线左右插孔。',
      '20–40 Hz 几乎听不到？笔记本/手机内置扬声器物理尺寸有限，建议换耳机或带低音炮音箱测试。',
      '高频 16–20 kHz 听不见？多数成年人对 15 kHz 以上敏感度自然下降，同时部分蓝牙编码会截断极高频。',
      '完全无声？请确认未开启静音、系统输出设备已选中当前耳机/音箱，且浏览器标签页未被静音。',
    ],
    channelNames: {
      left: '左声道 L',
      right: '右声道 R',
      both: '双声道 L+R',
    },
  },
  'en-US': {
    privacyNote:
      'All test tones are synthesized locally via the Web Audio API: zero external audio files, zero uploads, and zero persistence (no localStorage or IndexedDB writes).',
    unsupportedTitle: 'Web Audio API Not Supported',
    unsupportedDesc:
      'Please upgrade or switch to a modern version of Chrome, Edge, Firefox, or Safari to run the speaker and headphone test.',
    safetyTitle: 'Hearing & Hardware Safety',
    safetyNote:
      'Start at a low system and page volume (20%–40% recommended) to protect your hearing and avoid stressing headphones or speaker drivers.',
    highVolumeTitle: 'High Volume Warning',
    highVolumeDesc:
      'Output volume is at or above 70%. Use extra caution with in-ear headphones and stop immediately if you feel any discomfort.',
    statusIdle: 'Idle',
    statusPlayingTone: 'Playing Tone',
    statusPlayingChannelSeq: 'Channel Sequence',
    statusPlayingBandSeq: 'Band Check',
    statusPlayingSweep: 'Log Sweep',
    statusPlayingPanSweep: 'Pan Sweep',
    statusPlayingPhase: 'Phase Test',
    headphoneSectionTitle: 'Headphone Soundstage & Phase Check',
    headphoneSectionDesc:
      'Advanced checks for headphones and earphones: verify driver polarity consistency and smooth stereo centering.',
    phaseTitle: 'Phase / Polarity Test (In-Phase vs Out-of-Phase)',
    phaseDesc:
      'Inverts the right channel by 180°. In-phase audio should focus tightly in the center of your head; out-of-phase sounds wide and hollow.',
    phaseInBtn: 'Play In-Phase',
    phaseOutBtn: 'Play Out-of-Phase',
    phaseInBadge: 'In-Phase 0°',
    phaseOutBadge: 'Out-of-Phase 180°',
    phaseTip: 'Tip: Keep volume moderate. If out-of-phase sounds more centered, wiring or a driver may be reversed.',
    panSweepTitle: 'Stereo Pan Sweep (L ↔ R)',
    panSweepDesc:
      'Uses an equal-power panning curve to glide a test tone smoothly across left, center, and right to expose imbalance or dropouts.',
    panDurationLabel: 'Pan Duration',
    panDirectionLabel: 'Pan Direction',
    panDirPingPong: 'L → R → L Loop',
    panDirLtr: 'Left → Right',
    panDirRtl: 'Right → Left',
    panStartBtn: 'Start Pan Sweep',
    panStopBtn: 'Stop Pan Sweep',
    panPositionLabel: 'Current Pan Position',
    panLeftShort: 'L',
    panCenterShort: 'C',
    panRightShort: 'R',
    leftChannel: 'Left L',
    rightChannel: 'Right R',
    bothChannels: 'Stereo L+R',
    stopAll: 'Stop All',
    masterVolume: 'Master Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    balanceLabel: 'Stereo Balance',
    balanceLeft: 'Left',
    balanceCenter: 'Center',
    balanceRight: 'Right',
    resetBalance: 'Center',
    waveformLabel: 'Waveform',
    waveformSine: 'Sine (Recommended)',
    waveformTriangle: 'Triangle (Audible Bass Harmonics)',
    channelSectionTitle: 'Left / Right Channel Test',
    channelSectionDesc: 'Verify channel routing, swapped headphones, dead sides, or volume imbalance.',
    playLeft: 'Test Left',
    playRight: 'Test Right',
    playBoth: 'Test Both',
    playAutoSequence: 'Auto L → R → Both',
    seqStepLabel: 'Step',
    sweepSectionTitle: 'Logarithmic Sweep (20 Hz – 20 kHz)',
    sweepSectionDesc:
      'Smoothly glide across the audible spectrum to inspect continuity, buzzing, distortion, or resonances.',
    sweepStartHz: 'Start Frequency (Hz)',
    sweepEndHz: 'End Frequency (Hz)',
    sweepDuration: 'Duration',
    sweepDirection: 'Direction',
    sweepUp: 'Low → High',
    sweepDown: 'High → Low',
    sweepStartBtn: 'Start Sweep',
    sweepStopBtn: 'Stop Sweep',
    sweepProgress: 'Sweep Progress',
    bandCheckBtn: 'Play 7-Band Check',
    toneSectionTitle: 'Frequency Point Test',
    toneSectionDesc:
      'Click preset points or drag the logarithmic slider to test sub-bass, vocal mids, and upper treble.',
    customFreqLabel: 'Custom Frequency',
    playToneBtn: 'Play Tone',
    updateFreqHint: 'While playing, drag the slider or click presets to switch frequency live.',
    currentOutput: 'Current Output',
    activeFreq: 'Frequency',
    activeBand: 'Band',
    activeChannels: 'Active Channel',
    outputDb: 'Output Level',
    outputMuted: 'Muted',
    secondsUnit: 's',
    checklistTitle: 'Quick Checklist (In-Memory Only)',
    checklistDesc: 'Manually tick each item as you test; resets automatically when you refresh.',
    checklistReset: 'Reset',
    checklistItems: {
      left: 'Left channel (L) is clear',
      right: 'Right channel (R) is clear',
      stereo: 'Stereo image is centered',
      phase: 'In-phase is focused; out-of-phase sounds wide/hollow',
      pan: 'L ↔ R pan sweep moves smoothly with even loudness',
      bass: 'Bass (40–120 Hz) is clean without distortion',
      treble: 'Treble (8–16 kHz) is clear and smooth',
      clean: 'Sweep has no rattling or buzzing',
    },
    bandNames: {
      'sub-bass': 'Sub-bass',
      bass: 'Bass',
      'low-mid': 'Low-mid',
      midrange: 'Midrange',
      'upper-mid': 'Upper-mid',
      presence: 'Presence',
      brilliance: 'Brilliance / Treble',
    },
    bandDescs: {
      'sub-bass': '20–60 Hz · Rumble & weight; small laptop/phone speakers naturally roll off here',
      bass: '60–250 Hz · Kick punch, bass warmth, and fullness',
      'low-mid': '250–500 Hz · Fundamental body of instruments',
      midrange: '500 Hz–2 kHz · Primary vocals and speech clarity',
      'upper-mid': '2–4 kHz · Presence, definition, and articulation',
      presence: '4–6 kHz · Harmonics and imaging cues',
      brilliance: '6–20 kHz · Air and sparkle; upper hearing limit varies naturally with age',
    },
    tipsTitle: 'Troubleshooting Tips',
    tips: [
      'Channels swapped? Double-check headphone L/R orientation, speaker placement, or audio cables.',
      'Cannot hear 20–40 Hz? Compact built-in speakers lack sub-bass extension; try headphones or a subwoofer.',
      'Cannot hear 16–20 kHz? Natural age-related roll-off and some Bluetooth codecs limit ultra-high frequencies.',
      'No sound at all? Check system mute, tab mute, and ensure the correct output device is selected.',
    ],
    channelNames: {
      left: 'Left L',
      right: 'Right R',
      both: 'Stereo L+R',
    },
  },
  'ja-JP': {
    privacyNote:
      '本ツールは Web Audio API によりブラウザ内でテスト音をリアルタイム合成します。外部音源・送信・保存（localStorage / IndexedDB）は一切ありません。',
    unsupportedTitle: 'Web Audio API に非対応のブラウザです',
    unsupportedDesc:
      '最新版の Chrome、Edge、Firefox、または Safari をご利用の上、スピーカー・ヘッドホンテストを実行してください。',
    safetyTitle: '聴覚・機器保護のご注意',
    safetyNote:
      '開始前に OS および本ページの音量を低め（20%〜40% 推奨）に下げ、大音量の純音や高周波スイープによる耳や機器への負担を避けてください。',
    highVolumeTitle: '音量が高めに設定されています',
    highVolumeDesc:
      '出力音量が 70% 以上です。イヤホン装着時は特に注意し、違和感を覚えたら直ちに停止してください。',
    statusIdle: '待機中',
    statusPlayingTone: '単音テスト中',
    statusPlayingChannelSeq: 'チャンネル順次再生',
    statusPlayingBandSeq: '帯域チェック中',
    statusPlayingSweep: '対数スイープ中',
    statusPlayingPanSweep: 'パンスイープ中',
    statusPlayingPhase: '位相テスト中',
    headphoneSectionTitle: 'ヘッドホン定位・位相チェック',
    headphoneSectionDesc:
      'ヘッドホン／イヤホン向けの追加診断：左右ドライバーの位相一致や、定位移動の滑らかさを確認できます。',
    phaseTitle: '位相・極性テスト（同相 / 逆相）',
    phaseDesc:
      '右チャンネルを 180° 反転させて再生します。正常なら同相は頭の中央に締まって聞こえ、逆相は広がって中抜けに聞こえます。',
    phaseInBtn: '同相を再生 In-Phase',
    phaseOutBtn: '逆相を再生 Out-of-Phase',
    phaseInBadge: '同相 0°',
    phaseOutBadge: '逆相 180°',
    phaseTip: 'ヒント：適度な音量でお試しください。逆相の方が中央に聞こえる場合は配線やユニットの極性反転が疑われます。',
    panSweepTitle: '左右パンスイープ（L ↔ R）',
    panSweepDesc:
      '等パワーパン曲線でテスト音を左・中央・右へ滑らかに移動し、偏りや音量ムラ・途切れを確認します。',
    panDurationLabel: '移動時間',
    panDirectionLabel: '移動方向',
    panDirPingPong: 'L → R → L 往復',
    panDirLtr: '左 → 右',
    panDirRtl: '右 → 左',
    panStartBtn: 'パンスイープ開始',
    panStopBtn: 'パンスイープ停止',
    panPositionLabel: '現在の定位',
    panLeftShort: '左 L',
    panCenterShort: '中央 C',
    panRightShort: '右 R',
    leftChannel: '左 L',
    rightChannel: '右 R',
    bothChannels: 'ステレオ L+R',
    stopAll: '今すぐ停止',
    masterVolume: 'マスター音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    balanceLabel: '左右バランス',
    balanceLeft: '左寄り',
    balanceCenter: '中央',
    balanceRight: '右寄り',
    resetBalance: '中央へ',
    waveformLabel: '波形',
    waveformSine: 'サイン波 Sine（推奨）',
    waveformTriangle: '三角波 Triangle（低音確認向け）',
    channelSectionTitle: '左右チャンネルテスト',
    channelSectionDesc: 'イヤホンやスピーカーの左右逆接続、片側無音、音量バランスの偏りを確認できます。',
    playLeft: '左をテスト',
    playRight: '右をテスト',
    playBoth: '両方をテスト',
    playAutoSequence: '自動 L → R → 両方',
    seqStepLabel: 'ステップ',
    sweepSectionTitle: '対数スイープテスト（20 Hz – 20 kHz）',
    sweepSectionDesc: '可聴域を滑らかに掃引し、帯域のつながり、音割れ、ビビり、共振ノイズを確認します。',
    sweepStartHz: '開始周波数 (Hz)',
    sweepEndHz: '終了周波数 (Hz)',
    sweepDuration: 'スイープ時間',
    sweepDirection: '方向',
    sweepUp: '低 → 高',
    sweepDown: '高 → 低',
    sweepStartBtn: 'スイープ開始',
    sweepStopBtn: 'スイープ停止',
    sweepProgress: '進行状況',
    bandCheckBtn: '7 帯域チェック再生',
    toneSectionTitle: '周波数ポイントテスト',
    toneSectionDesc: 'プリセットボタンや対数スライダーで、重低音・中音域・超高音域を個別に確認します。',
    customFreqLabel: 'カスタム周波数',
    playToneBtn: 'この周波数を再生',
    updateFreqHint: '再生中にスライダーやプリセットを選ぶとリアルタイムで切り替わります。',
    currentOutput: '現在の出力状態',
    activeFreq: '出力周波数',
    activeBand: '周波数帯域',
    activeChannels: '出力チャンネル',
    outputDb: '出力レベル',
    outputMuted: 'ミュート中',
    secondsUnit: '秒',
    checklistTitle: '簡易チェックリスト（メモリ内のみ）',
    checklistDesc: '確認できた項目にチェックを入れられます。ページ更新でリセットされます。',
    checklistReset: 'リセット',
    checklistItems: {
      left: '左チャンネル (L) が正常に鳴る',
      right: '右チャンネル (R) が正常に鳴る',
      stereo: '中央定位が自然で偏りがない',
      phase: '同相は中央に集中し、逆相は広がって聞こえる',
      pan: 'L ↔ R のパン移動が滑らかで音量が均一',
      bass: '低音 (40–120 Hz) に音割れがない',
      treble: '高音 (8–16 kHz) がクリアに聞こえる',
      clean: 'スイープ時にビビり・ノイズがない',
    },
    bandNames: {
      'sub-bass': '重低音 Sub-bass',
      bass: '低音 Bass',
      'low-mid': '中低音 Low-mid',
      midrange: '中音 Midrange',
      'upper-mid': '中高音 Upper-mid',
      presence: 'プレゼンス Presence',
      brilliance: '超高音 Brilliance',
    },
    bandDescs: {
      'sub-bass': '20–60 Hz · 振動感や空気感。小型スピーカーでは再生しにくいのが一般的です',
      bass: '60–250 Hz · ベースやドラムの厚み・温かみ',
      'low-mid': '250–500 Hz · 楽器の基音と豊かな鳴り',
      midrange: '500 Hz–2 kHz · ボーカルや会話の芯と明瞭度',
      'upper-mid': '2–4 kHz · 音の輪郭と抜けの良さ',
      presence: '4–6 kHz · 倍音と定位感',
      brilliance: '6–20 kHz · きらびやかさ。可聴上限は年齢により個人差があります',
    },
    tipsTitle: 'トラブルシューティング',
    tips: [
      '左右が逆の場合：イヤホン装着方向、スピーカー配置、ケーブルの L/R 接続を確認してください。',
      '20–40 Hz が聞こえない場合：ノート PC やスマホの内蔵スピーカーの物理限界です。ヘッドホン等でお試しください。',
      '16–20 kHz が聞こえない場合：年齢による自然な可聴域低下や、一部 Bluetooth コーデックの帯域制限が影響します。',
      '全く音が出ない場合：ミュート設定、タブの消音、OS の出力デバイス選択を確認してください。',
    ],
    channelNames: {
      left: '左 L',
      right: '右 R',
      both: 'ステレオ L+R',
    },
  },
}

const DEFAULT_CHECKLIST: Record<CheckItemKey, boolean> = {
  left: false,
  right: false,
  stereo: false,
  phase: false,
  pan: false,
  bass: false,
  treble: false,
  clean: false,
}

const RAMP_TC_SEC = 0.02

export default function SpeakerTest() {
  const { language } = useI18n()
  const t = LOCALES[language] || LOCALES['zh-CN']

  const supported = useMemo(() => isWebAudioSupported(), [])

  const [mode, setMode] = useState<PlaybackMode>('idle')
  const [selectedChannel, setSelectedChannel] = useState<StereoChannel>('both')
  const [frequencyHz, setFrequencyHz] = useState<number>(DEFAULT_TEST_FREQUENCY_HZ)
  const [displayFreqHz, setDisplayFreqHz] = useState<number>(DEFAULT_TEST_FREQUENCY_HZ)
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME)
  const [muted, setMuted] = useState<boolean>(false)
  const [balance, setBalance] = useState<number>(0)
  const [waveform, setWaveform] = useState<ToneWaveform>('sine')

  const [sweepStartHz, setSweepStartHz] = useState<number>(MIN_FREQUENCY_HZ)
  const [sweepEndHz, setSweepEndHz] = useState<number>(MAX_FREQUENCY_HZ)
  const [sweepDurationSec, setSweepDurationSec] = useState<number>(DEFAULT_SWEEP_DURATION_SEC)
  const [sweepDirection, setSweepDirection] = useState<SweepDirection>('up')
  const [sweepProgress, setSweepProgress] = useState<number>(0)

  const [phasePolarity, setPhasePolarity] = useState<PhasePolarity>('in-phase')
  const [panDurationSec, setPanDurationSec] = useState<number>(DEFAULT_PAN_DURATION_SEC)
  const [panDirection, setPanDirection] = useState<PanSweepDirection>('ping-pong')
  const [panPosition, setPanPosition] = useState<number>(0)
  const [panProgress, setPanProgress] = useState<number>(0)

  const [sequenceIndex, setSequenceIndex] = useState<number>(0)
  const [sequenceTotal, setSequenceTotal] = useState<number>(0)

  const [checklist, setChecklist] = useState<Record<CheckItemKey, boolean>>(DEFAULT_CHECKLIST)

  const audioCtxRef = useRef<AudioContext | null>(null)
  const rigRef = useRef<AudioRig | null>(null)
  const timersRef = useRef<number[]>([])
  const rafRef = useRef<number | null>(null)
  const sweepMetaRef = useRef<{ startedAtMs: number; config: ReturnType<typeof normalizeSweepConfig> } | null>(null)
  const panMetaRef = useRef<{ startedAtMs: number; durationSec: number; direction: PanSweepDirection } | null>(null)
  const volumeRef = useRef<number>(volume)
  const mutedRef = useRef<boolean>(muted)
  volumeRef.current = volume
  mutedRef.current = muted

  const gains = useMemo(
    () =>
      mode === 'pan-sweep'
        ? calculateStereoPanGains(panPosition, volume, { muted })
        : calculateChannelGains(selectedChannel, volume, { muted, balance }),
    [mode, panPosition, selectedChannel, volume, muted, balance]
  )

  const sweepConfig = useMemo(
    () =>
      normalizeSweepConfig({
        startHz: sweepStartHz,
        endHz: sweepEndHz,
        durationSec: sweepDurationSec,
        direction: sweepDirection,
        channel: selectedChannel,
        waveform,
      }),
    [sweepStartHz, sweepEndHz, sweepDurationSec, sweepDirection, selectedChannel, waveform]
  )

  const sweepCurvePoints = useMemo(() => buildLogSweepPoints(sweepConfig, 48), [sweepConfig])

  const activeBand = useMemo(() => getFrequencyBand(displayFreqHz), [displayFreqHz])
  const isPlaying = mode !== 'idle'
  const leftActive = isPlaying && !muted && gains.left > 0.001
  const rightActive = isPlaying && !muted && gains.right > 0.001

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id)
    }
    timersRef.current = []
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    sweepMetaRef.current = null
    panMetaRef.current = null
  }, [])

  const stopAudioRig = useCallback((immediate = false) => {
    const rig = rigRef.current
    rigRef.current = null
    if (!rig) return
    const { ctx, osc, leftGain, rightGain, rightPhaseGain, merger } = rig
    try {
      const now = ctx.currentTime
      leftGain.gain.cancelScheduledValues(now)
      rightGain.gain.cancelScheduledValues(now)
      if (immediate || ctx.state === 'closed') {
        try {
          osc.stop()
        } catch {
          // Oscillator already stopped
        }
        osc.disconnect()
        leftGain.disconnect()
        rightGain.disconnect()
        rightPhaseGain.disconnect()
        merger.disconnect()
      } else {
        leftGain.gain.setTargetAtTime(0, now, 0.015)
        rightGain.gain.setTargetAtTime(0, now, 0.015)
        osc.stop(now + 0.08)
        window.setTimeout(() => {
          try {
            osc.disconnect()
            leftGain.disconnect()
            rightGain.disconnect()
            rightPhaseGain.disconnect()
            merger.disconnect()
          } catch {
            // Safe cleanup
          }
        }, 120)
      }
    } catch {
      // Safe cleanup
    }
  }, [])

  const stopAll = useCallback(() => {
    clearScheduled()
    stopAudioRig(false)
    setMode('idle')
    setSweepProgress(0)
    setPanProgress(0)
    setPanPosition(0)
    setSequenceIndex(0)
    setSequenceTotal(0)
    setDisplayFreqHz(frequencyHz)
  }, [clearScheduled, stopAudioRig, frequencyHz])

  const getOrCreateContext = useCallback((): AudioContext | null => {
    if (!supported) return null
    const win = window as unknown as {
      AudioContext?: typeof AudioContext
      webkitAudioContext?: typeof AudioContext
    }
    const Ctor = win.AudioContext || win.webkitAudioContext
    if (!Ctor) return null

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new Ctor()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    return ctx
  }, [supported])

  const startRig = useCallback(
    (params: {
      channel: StereoChannel
      freqHz: number
      waveform: ToneWaveform
      targetVolume?: number
      targetMuted?: boolean
      targetBalance?: number
      targetPhase?: PhasePolarity
    }): AudioRig | null => {
      const ctx = getOrCreateContext()
      if (!ctx) return null
      stopAudioRig(true)

      const safeFreq = clampFrequency(params.freqHz, DEFAULT_TEST_FREQUENCY_HZ)
      const g = calculateChannelGains(params.channel, params.targetVolume ?? volume, {
        muted: params.targetMuted ?? muted,
        balance: params.targetBalance ?? balance,
      })

      const osc = ctx.createOscillator()
      osc.type = params.waveform
      osc.frequency.setValueAtTime(safeFreq, ctx.currentTime)

      const leftGain = ctx.createGain()
      const rightGain = ctx.createGain()
      const rightPhaseGain = ctx.createGain()
      const merger = ctx.createChannelMerger(2)

      const now = ctx.currentTime
      leftGain.gain.setValueAtTime(0, now)
      rightGain.gain.setValueAtTime(0, now)
      leftGain.gain.setTargetAtTime(g.left, now, RAMP_TC_SEC)
      rightGain.gain.setTargetAtTime(g.right, now, RAMP_TC_SEC)
      rightPhaseGain.gain.setValueAtTime(getRightPhaseMultiplier(params.targetPhase ?? 'in-phase', params.channel), now)

      osc.connect(leftGain)
      osc.connect(rightGain)
      rightGain.connect(rightPhaseGain)
      leftGain.connect(merger, 0, 0)
      rightPhaseGain.connect(merger, 0, 1)
      merger.connect(ctx.destination)

      osc.start(now)

      const rig: AudioRig = { ctx, osc, leftGain, rightGain, rightPhaseGain, merger }
      rigRef.current = rig
      return rig
    },
    [getOrCreateContext, stopAudioRig, volume, muted, balance]
  )

  // Live update gain when volume / mute / balance / channel changes during active playback
  useEffect(() => {
    if (mode === 'pan-sweep') return
    const rig = rigRef.current
    if (!rig || rig.ctx.state === 'closed') return
    const now = rig.ctx.currentTime
    rig.leftGain.gain.setTargetAtTime(gains.left, now, RAMP_TC_SEC)
    rig.rightGain.gain.setTargetAtTime(gains.right, now, RAMP_TC_SEC)
  }, [mode, gains.left, gains.right])

  // Live update right channel polarity during phase test
  useEffect(() => {
    const rig = rigRef.current
    if (!rig || rig.ctx.state === 'closed') return
    const mult = mode === 'phase' ? getRightPhaseMultiplier(phasePolarity, 'both') : 1
    rig.rightPhaseGain.gain.setTargetAtTime(mult, rig.ctx.currentTime, 0.01)
  }, [mode, phasePolarity])

  // Live update oscillator waveform
  useEffect(() => {
    const rig = rigRef.current
    if (!rig || rig.ctx.state === 'closed') return
    rig.osc.type = waveform
  }, [waveform])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearScheduled()
      stopAudioRig(true)
      const ctx = audioCtxRef.current
      audioCtxRef.current = null
      if (ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {})
      }
    }
  }, [clearScheduled, stopAudioRig])

  const playContinuousTone = useCallback(
    (channel: StereoChannel, nextFreqHz?: number) => {
      clearScheduled()
      const targetFreq = clampFrequency(nextFreqHz ?? frequencyHz, DEFAULT_TEST_FREQUENCY_HZ)
      setSelectedChannel(channel)
      setFrequencyHz(targetFreq)
      setDisplayFreqHz(targetFreq)
      setSweepProgress(0)
      setSequenceIndex(0)
      setSequenceTotal(0)
      setMode('tone')
      startRig({ channel, freqHz: targetFreq, waveform })
    },
    [clearScheduled, frequencyHz, startRig, waveform]
  )

  const handleFrequencyChange = useCallback(
    (rawHz: number) => {
      const safe = clampFrequency(rawHz, DEFAULT_TEST_FREQUENCY_HZ)
      setFrequencyHz(safe)
      if (mode === 'tone' && rigRef.current && rigRef.current.ctx.state !== 'closed') {
        rigRef.current.osc.frequency.setTargetAtTime(safe, rigRef.current.ctx.currentTime, 0.015)
        setDisplayFreqHz(safe)
      } else if (mode === 'idle') {
        setDisplayFreqHz(safe)
      }
    },
    [mode]
  )

  const playSequence = useCallback(
    (steps: TestToneStep[], nextMode: 'channel-seq' | 'band-seq') => {
      clearScheduled()
      stopAudioRig(true)
      if (!supported || steps.length === 0) return

      setMode(nextMode)
      setSweepProgress(0)
      setSequenceTotal(steps.length)
      setSequenceIndex(1)

      let totalEndMs = 0
      steps.forEach((step, idx) => {
        const startId = window.setTimeout(() => {
          setSequenceIndex(idx + 1)
          setSelectedChannel(step.channel)
          setDisplayFreqHz(step.frequencyHz)
          startRig({
            channel: step.channel,
            freqHz: step.frequencyHz,
            waveform: step.waveform,
          })
        }, step.startOffsetMs)

        const endId = window.setTimeout(() => {
          stopAudioRig(false)
        }, step.endOffsetMs)

        timersRef.current.push(startId, endId)
        if (step.endOffsetMs > totalEndMs) totalEndMs = step.endOffsetMs
      })

      const finishId = window.setTimeout(() => {
        setMode('idle')
        setSequenceIndex(0)
        setSequenceTotal(0)
        setDisplayFreqHz(frequencyHz)
      }, totalEndMs + 140)
      timersRef.current.push(finishId)
    },
    [clearScheduled, stopAudioRig, supported, startRig, frequencyHz]
  )

  const handlePlayChannelSequence = useCallback(() => {
    if (mode === 'channel-seq') {
      stopAll()
      return
    }
    const steps = generateChannelSequence({
      volume,
      muted,
      balance,
      waveform,
      toneDurationMs: 1100,
      gapMs: 250,
    })
    playSequence(steps, 'channel-seq')
  }, [mode, stopAll, volume, muted, balance, waveform, playSequence])

  const handlePlayBandSequence = useCallback(() => {
    if (mode === 'band-seq') {
      stopAll()
      return
    }
    const steps = generateBandCheckSequence({
      channel: selectedChannel,
      volume,
      muted,
      balance,
      waveform,
      toneDurationMs: 900,
      gapMs: 200,
    })
    playSequence(steps, 'band-seq')
  }, [mode, stopAll, selectedChannel, volume, muted, balance, waveform, playSequence])

  const handleToggleSweep = useCallback(() => {
    if (mode === 'sweep') {
      stopAll()
      return
    }
    clearScheduled()
    const config = normalizeSweepConfig({
      startHz: sweepStartHz,
      endHz: sweepEndHz,
      durationSec: sweepDurationSec,
      direction: sweepDirection,
      channel: selectedChannel,
      waveform,
    })
    const rig = startRig({
      channel: config.channel,
      freqHz: config.startHz,
      waveform: config.waveform,
    })
    if (!rig) return

    const { ctx, osc } = rig
    const now = ctx.currentTime
    osc.frequency.setValueAtTime(config.startHz, now)
    osc.frequency.exponentialRampToValueAtTime(config.endHz, now + config.durationSec)

    setMode('sweep')
    setDisplayFreqHz(config.startHz)
    setSweepProgress(0)
    setSequenceIndex(0)
    setSequenceTotal(0)
    sweepMetaRef.current = { startedAtMs: performance.now(), config }

    const tick = () => {
      const meta = sweepMetaRef.current
      if (!meta) return
      const elapsedSec = (performance.now() - meta.startedAtMs) / 1000
      const ratio = Math.min(1, Math.max(0, elapsedSec / meta.config.durationSec))
      setSweepProgress(ratio)
      setDisplayFreqHz(getSweepFrequencyAtTime(meta.config, elapsedSec))
      if (ratio >= 1) {
        sweepMetaRef.current = null
        stopAudioRig(false)
        setMode('idle')
        return
      }
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }, [
    mode,
    stopAll,
    clearScheduled,
    sweepStartHz,
    sweepEndHz,
    sweepDurationSec,
    sweepDirection,
    selectedChannel,
    waveform,
    startRig,
    stopAudioRig,
  ])

  const handlePlayPhaseTest = useCallback(
    (nextPolarity: PhasePolarity) => {
      if (mode === 'phase' && phasePolarity === nextPolarity) {
        stopAll()
        return
      }
      setPhasePolarity(nextPolarity)
      if (mode === 'phase' && rigRef.current && rigRef.current.ctx.state !== 'closed') {
        const mult = getRightPhaseMultiplier(nextPolarity, 'both')
        rigRef.current.rightPhaseGain.gain.setTargetAtTime(mult, rigRef.current.ctx.currentTime, 0.01)
        return
      }
      clearScheduled()
      setSelectedChannel('both')
      setDisplayFreqHz(DEFAULT_PHASE_FREQUENCY_HZ)
      setSweepProgress(0)
      setPanProgress(0)
      setPanPosition(0)
      setSequenceIndex(0)
      setSequenceTotal(0)
      setMode('phase')
      startRig({
        channel: 'both',
        freqHz: DEFAULT_PHASE_FREQUENCY_HZ,
        waveform,
        targetBalance: 0,
        targetPhase: nextPolarity,
      })
    },
    [mode, phasePolarity, stopAll, clearScheduled, startRig, waveform]
  )

  const handleTogglePanSweep = useCallback(() => {
    if (mode === 'pan-sweep') {
      stopAll()
      return
    }
    clearScheduled()
    const safeDuration = clampPanDuration(panDurationSec, DEFAULT_PAN_DURATION_SEC)
    const initialPan = getPanPositionAtProgress(0, panDirection)
    setSelectedChannel('both')
    setDisplayFreqHz(DEFAULT_PAN_FREQUENCY_HZ)
    setSweepProgress(0)
    setSequenceIndex(0)
    setSequenceTotal(0)
    setPanPosition(initialPan)
    setPanProgress(0)

    const rig = startRig({
      channel: 'both',
      freqHz: DEFAULT_PAN_FREQUENCY_HZ,
      waveform,
      targetBalance: 0,
      targetPhase: 'in-phase',
    })
    if (!rig) return

    const initGains = calculateStereoPanGains(initialPan, volumeRef.current, { muted: mutedRef.current })
    const startNow = rig.ctx.currentTime
    rig.leftGain.gain.setValueAtTime(initGains.left, startNow)
    rig.rightGain.gain.setValueAtTime(initGains.right, startNow)

    setMode('pan-sweep')
    panMetaRef.current = {
      startedAtMs: performance.now(),
      durationSec: safeDuration,
      direction: panDirection,
    }

    const tick = () => {
      const meta = panMetaRef.current
      const activeRig = rigRef.current
      if (!meta || !activeRig || activeRig.ctx.state === 'closed') return
      const elapsedSec = (performance.now() - meta.startedAtMs) / 1000
      const ratio = Math.min(1, Math.max(0, elapsedSec / meta.durationSec))
      const pan = getPanPositionAtProgress(ratio, meta.direction)
      const g = calculateStereoPanGains(pan, volumeRef.current, { muted: mutedRef.current })
      const now = activeRig.ctx.currentTime
      activeRig.leftGain.gain.setTargetAtTime(g.left, now, 0.015)
      activeRig.rightGain.gain.setTargetAtTime(g.right, now, 0.015)
      setPanProgress(ratio)
      setPanPosition(pan)
      if (ratio >= 1) {
        panMetaRef.current = null
        stopAudioRig(false)
        setMode('idle')
        setPanPosition(0)
        setPanProgress(0)
        return
      }
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }, [mode, stopAll, clearScheduled, panDurationSec, panDirection, startRig, waveform, stopAudioRig])

  const sliderPos = useMemo(() => frequencyToSlider(frequencyHz), [frequencyHz])
  const outputDbValue = useMemo(() => {
    const peak = Math.max(gains.left, gains.right)
    return gainToDb(peak)
  }, [gains.left, gains.right])

  const statusLabel = useMemo(() => {
    switch (mode) {
      case 'tone':
        return t.statusPlayingTone
      case 'channel-seq':
        return t.statusPlayingChannelSeq
      case 'band-seq':
        return t.statusPlayingBandSeq
      case 'sweep':
        return t.statusPlayingSweep
      case 'pan-sweep':
        return t.statusPlayingPanSweep
      case 'phase':
        return t.statusPlayingPhase
      default:
        return t.statusIdle
    }
  }, [mode, t])

  const sweepSvg = useMemo(() => {
    const w = 480
    const h = 110
    const padX = 12
    const padY = 12
    const innerW = w - padX * 2
    const innerH = h - padY * 2
    const toY = (hz: number) => {
      const norm = frequencyToSlider(hz, MIN_FREQUENCY_HZ, MAX_FREQUENCY_HZ)
      return padY + (1 - norm) * innerH
    }
    const path = sweepCurvePoints
      .map((pt, i) => {
        const x = padX + pt.progress * innerW
        const y = toY(pt.frequencyHz)
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
    const dotX = padX + sweepProgress * innerW
    const dotY = toY(mode === 'sweep' ? displayFreqHz : sweepConfig.startHz)
    return { w, h, padX, padY, innerW, innerH, path, dotX, dotY }
  }, [sweepCurvePoints, sweepProgress, mode, displayFreqHz, sweepConfig.startHz])

  const checklistKeys: CheckItemKey[] = ['left', 'right', 'stereo', 'phase', 'pan', 'bass', 'treble', 'clean']

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy note */}
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Unsupported browser notice */}
        {!supported && (
          <div className="flex items-start gap-3 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-4 text-red-800 dark:text-red-200">
            <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-semibold">{t.unsupportedTitle}</div>
              <p className="mt-1 text-sm">{t.unsupportedDesc}</p>
            </div>
          </div>
        )}

        {/* Safety banner */}
        <div
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
            gains.isHighVolumeWarning
              ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
              : 'border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 text-sky-900 dark:text-sky-100'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
              gains.isHighVolumeWarning ? 'text-amber-600 dark:text-amber-400' : 'text-sky-600 dark:text-sky-400'
            }`}
          />
          <div>
            <span className="font-semibold">
              {gains.isHighVolumeWarning ? t.highVolumeTitle : t.safetyTitle}:{' '}
            </span>
            <span>{gains.isHighVolumeWarning ? t.highVolumeDesc : t.safetyNote}</span>
          </div>
        </div>

        {/* Live Status & Master Control Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <Headphones className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              <h2 className="text-base font-semibold">{t.currentOutput}</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isPlaying
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isPlaying ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'
                  }`}
                />
                {statusLabel}
                {sequenceTotal > 0 ? ` (${sequenceIndex}/${sequenceTotal})` : ''}
              </span>
            </div>

            <button
              type="button"
              onClick={stopAll}
              disabled={!isPlaying}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {t.stopAll}
            </button>
          </div>

          {/* Visual L / R speakers + metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
            {/* Left Speaker Visual */}
            <div
              className={`rounded-xl border p-4 flex items-center justify-between transition-all ${
                leftActive
                  ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 shadow-sm'
                  : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-base transition-colors ${
                    leftActive
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  L
                </div>
                <div>
                  <div className="text-sm font-semibold">{t.leftChannel}</div>
                  <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {Math.round(gains.left * 100)}%
                  </div>
                </div>
              </div>
              <div className="flex items-end gap-1 h-7" aria-hidden="true">
                {[0.45, 0.75, 1, 0.65].map((scale, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(4, Math.round(scale * (leftActive ? 26 * gains.left + 8 : 6)))}px` }}
                    className={`w-1.5 rounded-full transition-all duration-150 ${
                      leftActive ? 'bg-brand-500 animate-pulse' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Center Telemetry */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 p-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.activeFreq}</div>
                <div className="text-lg font-bold font-mono text-brand-600 dark:text-brand-400">
                  {formatFrequency(displayFreqHz)}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.outputDb}</div>
                <div className="text-lg font-bold font-mono">
                  {muted || !Number.isFinite(outputDbValue) ? t.outputMuted : `${outputDbValue.toFixed(1)} dB`}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.activeBand}</div>
                <div className="text-xs font-medium mt-0.5 truncate">{t.bandNames[activeBand.key]}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{t.activeChannels}</div>
                <div className="text-xs font-medium mt-0.5">{t.channelNames[selectedChannel]}</div>
              </div>
            </div>

            {/* Right Speaker Visual */}
            <div
              className={`rounded-xl border p-4 flex items-center justify-between transition-all ${
                rightActive
                  ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 shadow-sm'
                  : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40'
              }`}
            >
              <div className="flex items-end gap-1 h-7" aria-hidden="true">
                {[0.65, 1, 0.75, 0.45].map((scale, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(4, Math.round(scale * (rightActive ? 26 * gains.right + 8 : 6)))}px` }}
                    className={`w-1.5 rounded-full transition-all duration-150 ${
                      rightActive ? 'bg-brand-500 animate-pulse' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm font-semibold">{t.rightChannel}</div>
                  <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {Math.round(gains.right * 100)}%
                  </div>
                </div>
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-base transition-colors ${
                    rightActive
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-200 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }`}
                >
                  R
                </div>
              </div>
            </div>
          </div>

          {/* Volume / Balance / Waveform controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            {/* Master Volume */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="speaker-volume" className="font-medium flex items-center gap-1.5">
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-red-500" />
                  ) : volume >= SAFE_VOLUME_WARNING_THRESHOLD ? (
                    <Volume2 className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Volume1 className="w-4 h-4 text-brand-500" />
                  )}
                  {t.masterVolume}
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-xs font-semibold ${
                      gains.isHighVolumeWarning ? 'text-amber-600 dark:text-amber-400' : 'text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {muted ? '0%' : `${Math.round(volume * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMuted(prev => !prev)}
                    className={`rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
                      muted
                        ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'
                        : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {muted ? t.unmute : t.mute}
                  </button>
                </div>
              </div>
              <input
                id="speaker-volume"
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(volume * 100)}
                onChange={e => {
                  const next = clampGain(Number(e.target.value) / 100, DEFAULT_VOLUME)
                  setVolume(next)
                  if (muted && next > 0) setMuted(false)
                }}
                className="w-full accent-brand-600"
              />
            </div>

            {/* Balance */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="speaker-balance" className="font-medium">
                  {t.balanceLabel}
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-gray-600 dark:text-gray-300">
                    {balance === 0
                      ? t.balanceCenter
                      : balance < 0
                        ? `${t.balanceLeft} ${Math.round(Math.abs(balance) * 100)}%`
                        : `${t.balanceRight} ${Math.round(balance * 100)}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBalance(0)}
                    disabled={balance === 0}
                    className="rounded-md border border-gray-200 dark:border-gray-700 px-2 py-0.5 text-xs hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40"
                  >
                    {t.resetBalance}
                  </button>
                </div>
              </div>
              <input
                id="speaker-balance"
                type="range"
                min={-100}
                max={100}
                step={5}
                value={Math.round(balance * 100)}
                onChange={e => setBalance(clampBalance(Number(e.target.value) / 100, 0))}
                className="w-full accent-brand-600"
              />
            </div>

            {/* Waveform */}
            <div className="flex flex-col gap-2">
              <label htmlFor="speaker-waveform" className="text-sm font-medium">
                {t.waveformLabel}
              </label>
              <select
                id="speaker-waveform"
                value={waveform}
                onChange={e => setWaveform(e.target.value === 'triangle' ? 'triangle' : 'sine')}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="sine">{t.waveformSine}</option>
                <option value="triangle">{t.waveformTriangle}</option>
              </select>
            </div>
          </div>
        </section>

        {/* Left / Right Channel Test Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold">{t.channelSectionTitle}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t.channelSectionDesc}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              disabled={!supported}
              onClick={() =>
                mode === 'tone' && selectedChannel === 'left' ? stopAll() : playContinuousTone('left', 440)
              }
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all disabled:opacity-40 ${
                mode === 'tone' && selectedChannel === 'left'
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 hover:border-brand-400'
              }`}
            >
              {mode === 'tone' && selectedChannel === 'left' ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {t.playLeft} (440 Hz)
            </button>

            <button
              type="button"
              disabled={!supported}
              onClick={() =>
                mode === 'tone' && selectedChannel === 'right' ? stopAll() : playContinuousTone('right', 554.37)
              }
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all disabled:opacity-40 ${
                mode === 'tone' && selectedChannel === 'right'
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 hover:border-brand-400'
              }`}
            >
              {mode === 'tone' && selectedChannel === 'right' ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {t.playRight} (554 Hz)
            </button>

            <button
              type="button"
              disabled={!supported}
              onClick={() =>
                mode === 'tone' && selectedChannel === 'both' ? stopAll() : playContinuousTone('both', 659.25)
              }
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all disabled:opacity-40 ${
                mode === 'tone' && selectedChannel === 'both'
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 hover:border-brand-400'
              }`}
            >
              {mode === 'tone' && selectedChannel === 'both' ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {t.playBoth} (659 Hz)
            </button>

            <button
              type="button"
              disabled={!supported}
              onClick={handlePlayChannelSequence}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-all disabled:opacity-40 ${
                mode === 'channel-seq'
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                  : 'border-brand-200 dark:border-brand-800 bg-brand-50/70 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-950/60'
              }`}
            >
              {mode === 'channel-seq' ? (
                <Square className="w-4 h-4 fill-current" />
              ) : (
                <Activity className="w-4 h-4" />
              )}
              {t.playAutoSequence}
            </button>
          </div>
        </section>

        {/* Headphone Soundstage & Phase Check Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Headphones className="w-4 h-4 text-brand-500" />
              {t.headphoneSectionTitle}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t.headphoneSectionDesc}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Phase / Polarity Test */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{t.phaseTitle}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{t.phaseDesc}</p>
                </div>
                <span
                  className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-mono font-medium ${
                    mode === 'phase' && phasePolarity === 'out-of-phase'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
                  }`}
                >
                  {phasePolarity === 'out-of-phase' ? t.phaseOutBadge : t.phaseInBadge}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!supported}
                  onClick={() => handlePlayPhaseTest('in-phase')}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all disabled:opacity-40 ${
                    mode === 'phase' && phasePolarity === 'in-phase'
                      ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400'
                  }`}
                >
                  {mode === 'phase' && phasePolarity === 'in-phase' ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {t.phaseInBtn}
                </button>
                <button
                  type="button"
                  disabled={!supported}
                  onClick={() => handlePlayPhaseTest('out-of-phase')}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all disabled:opacity-40 ${
                    mode === 'phase' && phasePolarity === 'out-of-phase'
                      ? 'border-amber-600 bg-amber-600 text-white shadow-sm'
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-amber-400'
                  }`}
                >
                  {mode === 'phase' && phasePolarity === 'out-of-phase' ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {t.phaseOutBtn}
                </button>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{t.phaseTip}</p>
            </div>

            {/* Stereo Pan Sweep */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4 text-brand-500" />
                    {t.panSweepTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{t.panSweepDesc}</p>
                </div>
                <button
                  type="button"
                  disabled={!supported}
                  onClick={handleTogglePanSweep}
                  className={`flex-shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-white transition-colors disabled:opacity-40 ${
                    mode === 'pan-sweep' ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'
                  }`}
                >
                  {mode === 'pan-sweep' ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3" />}
                  {mode === 'pan-sweep' ? t.panStopBtn : t.panStartBtn}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
                  {t.panDurationLabel} ({panDurationSec} {t.secondsUnit})
                  <input
                    type="range"
                    min={MIN_PAN_DURATION_SEC}
                    max={MAX_PAN_DURATION_SEC}
                    step={1}
                    value={panDurationSec}
                    onChange={e => setPanDurationSec(clampPanDuration(e.target.value, DEFAULT_PAN_DURATION_SEC))}
                    className="mt-1 w-full accent-brand-600"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
                  {t.panDirectionLabel}
                  <select
                    value={panDirection}
                    onChange={e =>
                      setPanDirection(
                        e.target.value === 'left-to-right' || e.target.value === 'right-to-left'
                          ? e.target.value
                          : 'ping-pong'
                      )
                    }
                    className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1 text-xs font-medium text-gray-900 dark:text-gray-100"
                  >
                    <option value="ping-pong">{t.panDirPingPong}</option>
                    <option value="left-to-right">{t.panDirLtr}</option>
                    <option value="right-to-left">{t.panDirRtl}</option>
                  </select>
                </label>
              </div>

              {/* Live Pan Indicator Bar */}
              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400 mb-1.5">
                  <span>{t.panLeftShort}</span>
                  <span>
                    {t.panPositionLabel}:{' '}
                    {panPosition === 0
                      ? t.panCenterShort
                      : panPosition < 0
                        ? `L ${Math.round(Math.abs(panPosition) * 100)}%`
                        : `R ${Math.round(panPosition * 100)}%`}
                    {mode === 'pan-sweep' ? ` (${Math.round(panProgress * 100)}%)` : ''}
                  </span>
                  <span>{t.panRightShort}</span>
                </div>
                <div className="relative h-3 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-gray-400/60 dark:bg-gray-600" />
                  <div
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-gray-900 transition-all duration-75 ${
                      mode === 'pan-sweep' ? 'bg-emerald-500' : 'bg-brand-600'
                    }`}
                    style={{ left: `${((panPosition + 1) / 2) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Frequency Sweep Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold">{t.sweepSectionTitle}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t.sweepSectionDesc}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!supported}
                onClick={handlePlayBandSequence}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-40 ${
                  mode === 'band-seq'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {mode === 'band-seq' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5" />}
                {t.bandCheckBtn}
              </button>
              <button
                type="button"
                disabled={!supported}
                onClick={handleToggleSweep}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium text-white transition-colors disabled:opacity-40 ${
                  mode === 'sweep' ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'
                }`}
              >
                {mode === 'sweep' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5" />}
                {mode === 'sweep' ? t.sweepStopBtn : t.sweepStartBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
              {t.sweepStartHz}
              <input
                type="number"
                min={MIN_FREQUENCY_HZ}
                max={MAX_FREQUENCY_HZ}
                value={sweepStartHz}
                onChange={e => setSweepStartHz(clampFrequency(e.target.value, MIN_FREQUENCY_HZ))}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-sm font-mono text-gray-900 dark:text-gray-100"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
              {t.sweepEndHz}
              <input
                type="number"
                min={MIN_FREQUENCY_HZ}
                max={MAX_FREQUENCY_HZ}
                value={sweepEndHz}
                onChange={e => setSweepEndHz(clampFrequency(e.target.value, MAX_FREQUENCY_HZ))}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-sm font-mono text-gray-900 dark:text-gray-100"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
              {t.sweepDuration} ({sweepDurationSec} {t.secondsUnit})
              <input
                type="range"
                min={MIN_SWEEP_DURATION_SEC}
                max={MAX_SWEEP_DURATION_SEC}
                step={1}
                value={sweepDurationSec}
                onChange={e => setSweepDurationSec(clampSweepDuration(e.target.value, DEFAULT_SWEEP_DURATION_SEC))}
                className="mt-2 w-full accent-brand-600"
              />
            </label>
            <div className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
              <span>{t.sweepDirection}</span>
              <div className="grid grid-cols-2 gap-1.5 mt-0.5">
                {(['up', 'down'] as const).map(dir => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setSweepDirection(dir)}
                    className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                      sweepDirection === dir
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {dir === 'up' ? t.sweepUp : t.sweepDown}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Logarithmic Sweep Curve SVG */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/50 p-3">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-2">
              <span className="font-mono">
                {formatFrequency(sweepConfig.startHz)} → {formatFrequency(sweepConfig.endHz)} ({sweepConfig.durationSec}{' '}
                {t.secondsUnit})
              </span>
              <span className="font-mono">
                {t.sweepProgress}: {Math.round(sweepProgress * 100)}%
              </span>
            </div>
            <svg viewBox={`0 0 ${sweepSvg.w} ${sweepSvg.h}`} className="w-full h-28 overflow-visible" aria-hidden="true">
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                const y = sweepSvg.padY + ratio * sweepSvg.innerH
                return (
                  <line
                    key={ratio}
                    x1={sweepSvg.padX}
                    x2={sweepSvg.padX + sweepSvg.innerW}
                    y1={y}
                    y2={y}
                    className="stroke-gray-200 dark:stroke-gray-800"
                    strokeDasharray="3 3"
                  />
                )
              })}
              {/* Curve */}
              <path
                d={sweepSvg.path}
                fill="none"
                className="stroke-brand-500"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Progress marker */}
              <circle
                cx={sweepSvg.dotX}
                cy={sweepSvg.dotY}
                r={5.5}
                className={`${mode === 'sweep' ? 'fill-emerald-500' : 'fill-brand-600'} stroke-white dark:stroke-gray-900`}
                strokeWidth={2}
              />
            </svg>
            <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden mt-1">
              <div
                className="h-full bg-brand-600 transition-all duration-75"
                style={{ width: `${Math.round(sweepProgress * 100)}%` }}
              />
            </div>
          </div>
        </section>

        {/* Frequency Presets & Custom Slider Card */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-semibold">{t.toneSectionTitle}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t.toneSectionDesc}</p>
          </div>

          {/* Preset frequency buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 mb-5">
            {FREQUENCY_PRESETS.map(preset => {
              const active = mode === 'tone' && Math.abs(frequencyHz - preset.hz) < 1
              return (
                <button
                  key={preset.hz}
                  type="button"
                  disabled={!supported}
                  onClick={() => (active ? stopAll() : playContinuousTone(selectedChannel, preset.hz))}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition-all disabled:opacity-40 ${
                    active
                      ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/50 hover:border-brand-400'
                  }`}
                >
                  <span className="font-mono text-sm font-semibold">{preset.label}</span>
                  <span
                    className={`text-[11px] mt-0.5 truncate max-w-full ${
                      active ? 'text-brand-100' : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {t.bandNames[preset.band].split(' ')[0]}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Logarithmic slider + exact input */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <label htmlFor="custom-freq-input" className="text-sm font-medium">
                  {t.customFreqLabel}:
                </label>
                <input
                  id="custom-freq-input"
                  type="number"
                  min={MIN_FREQUENCY_HZ}
                  max={MAX_FREQUENCY_HZ}
                  value={Math.round(frequencyHz)}
                  onChange={e => handleFrequencyChange(Number(e.target.value))}
                  className="w-24 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2.5 py-1 text-sm font-mono"
                />
                <span className="text-sm text-gray-500">Hz</span>
              </div>
              <button
                type="button"
                disabled={!supported}
                onClick={() => (mode === 'tone' ? stopAll() : playContinuousTone(selectedChannel, frequencyHz))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium text-white transition-colors disabled:opacity-40 ${
                  mode === 'tone' ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'
                }`}
              >
                {mode === 'tone' ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5" />}
                {mode === 'tone' ? t.stopAll : t.playToneBtn}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              step={1}
              value={Math.round(sliderPos * 1000)}
              onChange={e => handleFrequencyChange(sliderToFrequency(Number(e.target.value) / 1000))}
              className="w-full accent-brand-600"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-1">
              <span>20 Hz</span>
              <span>200 Hz</span>
              <span>1 kHz</span>
              <span>5 kHz</span>
              <span>20 kHz</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{t.updateFreqHint}</p>
          </div>

          {/* Band reference grid */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {FREQUENCY_BANDS.map(band => {
              const highlighted = activeBand.key === band.key && isPlaying
              return (
                <div
                  key={band.key}
                  className={`rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                    highlighted
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-950/30'
                  }`}
                >
                  <div className="font-semibold text-gray-800 dark:text-gray-100">{t.bandNames[band.key]}</div>
                  <div className="text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">{t.bandDescs[band.key]}</div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Checklist & Troubleshooting */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  {t.checklistTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.checklistDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setChecklist(DEFAULT_CHECKLIST)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <RotateCcw className="w-3 h-3" />
                {t.checklistReset}
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {checklistKeys.map(key => (
                <label
                  key={key}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm cursor-pointer transition-colors ${
                    checklist[key]
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                      : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checklist[key]}
                    onChange={e => setChecklist(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="rounded accent-emerald-600"
                  />
                  <span>{t.checklistItems[key]}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold flex items-center gap-2 mb-3">
              <HelpCircle className="w-4 h-4 text-brand-500" />
              {t.tipsTitle}
            </h2>
            <ul className="space-y-2.5 text-sm text-gray-600 dark:text-gray-300 list-disc list-inside leading-relaxed">
              {t.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </ToolPage>
  )
}
