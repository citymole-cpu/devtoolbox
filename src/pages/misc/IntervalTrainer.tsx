import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  type AccidentalPreference,
  type AuditionEvent,
  type IntervalConsonance,
  type IntervalQuality,
  type IntervalTableEntry,
  type PlayMode,
  type QuizDirectionMode,
  type QuizPresetId,
  type QuizQuestion,
  type QuizScoreState,
  type SynthTone,
  COMPOUND_INTERVALS,
  DEFAULT_A4_HZ,
  DEFAULT_PIANO_END_MIDI,
  DEFAULT_PIANO_START_MIDI,
  FLAT_NAMES,
  INTERVAL_TABLE,
  MAX_A4_HZ,
  MIN_A4_HZ,
  QUIZ_PRESETS,
  SHARP_NAMES,
  SIMPLE_INTERVALS,
  buildIntervalSchedule,
  buildPianoKeys,
  calculateIntervalFromMidi,
  clampA4Hz,
  createEmptyQuizScore,
  formatNoteGlyph,
  formatRatio,
  generateQuizQuestion,
  getIntervalBySemitones,
  gradeQuizAnswer,
  midiToFreq,
  midiToNoteInfo,
  transposeBySemitones,
  updateQuizScore,
} from '../../lib/intervalTrainer'
import {
  ArrowLeftRight,
  AudioLines,
  CheckCircle2,
  Ear,
  Music,
  Play,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Square,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react'

type PageTab = 'explore' | 'quiz'
type ActiveSlot = 'a' | 'b'
type TableFilter = 'simple' | 'compound' | 'all'

interface HistoryEntry {
  readonly id: number
  readonly question: QuizQuestion
  readonly selectedSemitones: number
  readonly correct: boolean
}

interface IntervalTextMeta {
  readonly name: string
  readonly feel: string
  readonly hint?: string
}

interface LocaleText {
  privacyNote: string
  tabExplore: string
  tabQuiz: string
  spellingLabel: string
  sharpLabel: string
  flatLabel: string
  a4Label: string
  toneLabel: string
  tones: Record<SynthTone, string>
  volumeLabel: string
  mute: string
  unmute: string
  stop: string
  audioUnsupported: string
  // Explore
  noteALabel: string
  noteBLabel: string
  swapNotes: string
  randomInterval: string
  keyboardSlotLabel: string
  keyboardSlotA: string
  keyboardSlotB: string
  keyboardHint: string
  playMelodic: string
  playReverse: string
  playHarmonic: string
  playBoth: string
  resultTitle: string
  semitonesLabel: string
  signedLabel: (n: number) => string
  degreeLabel: string
  qualityLabel: string
  consonanceLabel: string
  directionLabel: string
  directions: { ascending: string; descending: string; unison: string }
  simpleBadge: string
  compoundBadge: (simpleName: string) => string
  inversionLabel: string
  inversionComplement: string
  playInversion: string
  applyInversion: string
  equalRatioLabel: string
  justRatioLabel: string
  centsLabel: string
  hearingLabel: string
  melodyHintLabel: string
  quickPresetsTitle: string
  noteDetailsTitle: string
  freqUnit: string
  solfegeLabel: string
  qualities: Record<IntervalQuality, string>
  consonances: Record<IntervalConsonance, string>
  // Chart
  chartTitle: string
  chartHint: string
  filterSimple: string
  filterCompound: string
  filterAll: string
  colSymbol: string
  colName: string
  colSemitones: string
  colInversion: string
  colRatio: string
  colConsonance: string
  colFeel: string
  colAudition: string
  // Quiz
  quizMemoryNote: string
  presetLabel: string
  presets: Record<QuizPresetId, string>
  customPoolToggle: string
  customPoolHint: string
  quizDirLabel: string
  quizDirs: Record<QuizDirectionMode, string>
  optionCountLabel: string
  optionAll: string
  fixedRootLabel: string
  fixedRootHint: string
  scoreTotal: string
  scoreCorrect: string
  scoreAccuracy: string
  scoreStreak: string
  scoreBestStreak: string
  resetScore: string
  startQuiz: string
  replayQuestion: string
  replayMelodic: string
  replayHarmonic: string
  nextQuestion: string
  quizPrompt: string
  quizShortcutsHint: string
  answerCorrect: string
  answerWrong: (expected: string) => string
  revealedNotesLabel: string
  poolTooSmall: string
  historyTitle: string
  historyEmpty: string
  colQNum: string
  colExpected: string
  colYourAnswer: string
  colNotes: string
  colResult: string
  replayBtn: string
  intervals: Record<number, IntervalTextMeta>
}

const LOCALES: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote:
      '纯前端音程计算与 Web Audio 实时合成试听，零外部音频、零网络请求、不保存任何数据（不写入 localStorage）。',
    tabExplore: '音程查询与键盘',
    tabQuiz: '听辨练习',
    spellingLabel: '记号偏好',
    sharpLabel: '升号 ♯',
    flatLabel: '降号 ♭',
    a4Label: 'A4 基准',
    toneLabel: '音色',
    tones: {
      piano: '柔和钢琴',
      pluck: '拨弦',
      pad: '温暖合成',
    },
    volumeLabel: '音量',
    mute: '静音',
    unmute: '取消静音',
    stop: '停止',
    audioUnsupported: '当前浏览器不支持 Web Audio API，仍可完整查询音程表与乐理计算结果。',
    noteALabel: '起始音 A',
    noteBLabel: '目标音 B',
    swapNotes: '交换 A / B',
    randomInterval: '随机音程',
    keyboardSlotLabel: '点击琴键设置',
    keyboardSlotA: '音 A',
    keyboardSlotB: '音 B',
    keyboardHint: '点击下方 3 八度钢琴键（C3–C6）设置音 A / 音 B 并实时发声',
    playMelodic: '先后（A → B）',
    playReverse: '反向（B → A）',
    playHarmonic: '同时（和声音程）',
    playBoth: '先先后再同时',
    resultTitle: '音程计算结果',
    semitonesLabel: '半音数',
    signedLabel: (n) => (n > 0 ? `+${n}（上行）` : n < 0 ? `${n}（下行）` : '0（同度）'),
    degreeLabel: '度数',
    qualityLabel: '性质',
    consonanceLabel: '协和度',
    directionLabel: '方向',
    directions: {
      ascending: '上行',
      descending: '下行',
      unison: '同度',
    },
    simpleBadge: '单音程（八度以内）',
    compoundBadge: (simpleName) => `复合音程（等效单音程：${simpleName}）`,
    inversionLabel: '转位音程',
    inversionComplement: '互补至 9 度 / 12 半音',
    playInversion: '试听转位',
    applyInversion: '切换为转位',
    equalRatioLabel: '十二平均律频率比',
    justRatioLabel: '纯律参考比',
    centsLabel: '音分',
    hearingLabel: '听感特征',
    melodyHintLabel: '公版旋律记忆参考',
    quickPresetsTitle: '从音 A 快速跳转常用音程',
    noteDetailsTitle: '两音详细信息',
    freqUnit: 'Hz',
    solfegeLabel: '固定唱名',
    qualities: {
      P: '纯',
      M: '大',
      m: '小',
      A: '增',
      d: '减',
      AA: '倍增',
      dd: '倍减',
    },
    consonances: {
      perfect: '完全协和',
      imperfect: '不完全协和',
      tritone: '三全音（强张力）',
      dissonant: '不协和',
    },
    chartTitle: '音程对照表（单音程与常用复合音程）',
    chartHint: '点击任意一行即可从当前音 A 加载对应音程到计算器；右侧按钮可直接试听',
    filterSimple: '单音程（P1–P8）',
    filterCompound: '复合音程（m9–P15）',
    filterAll: '全部（P1–P15）',
    colSymbol: '符号',
    colName: '音程名称',
    colSemitones: '半音',
    colInversion: '转位',
    colRatio: '频率比（平均律 / 纯律）',
    colConsonance: '协和度',
    colFeel: '听感说明',
    colAudition: '试听',
    quizMemoryNote: '练习计分与最近记录仅保存在当前页面内存中，刷新页面即清空，不写入 localStorage。',
    presetLabel: '难度预设',
    presets: {
      beginner: '入门（M2/m3/M3/P4/P5/P8）',
      simple: '进阶（全部 m2–P8）',
      diatonic: '含同度（P1–P8）',
      compound: '复合音程（m9–P15）',
      all: '综合挑战（m2–P15）',
    },
    customPoolToggle: '自定义练习音程',
    customPoolHint: '至少勾选 2 个音程',
    quizDirLabel: '出题方向',
    quizDirs: {
      ascending: '上行旋律',
      descending: '下行旋律',
      harmonic: '同时发声',
      mixed: '混合随机',
    },
    optionCountLabel: '选项数',
    optionAll: '全部',
    fixedRootLabel: '固定根音 C4（适合入门）',
    fixedRootHint: '开启后每题都以中央 C（C4）为起始音，便于建立相对音感',
    scoreTotal: '已答题数',
    scoreCorrect: '答对',
    scoreAccuracy: '正确率',
    scoreStreak: '当前连对',
    scoreBestStreak: '最高连对',
    resetScore: '重置计分',
    startQuiz: '开始新题',
    replayQuestion: '重播本题',
    replayMelodic: '按先后重播',
    replayHarmonic: '按同时重播',
    nextQuestion: '下一题',
    quizPrompt: '仔细听辨这两个音之间的音程，选择正确答案：',
    quizShortcutsHint: '快捷键：Space / R 重播 · 1–9 选择选项 · Enter / N 下一题',
    answerCorrect: '回答正确！',
    answerWrong: (expected) => `回答有误，正确答案是：${expected}`,
    revealedNotesLabel: '本题两音',
    poolTooSmall: '请至少选择 2 个音程才能开始出题。',
    historyTitle: '本次会话最近 10 题（仅内存）',
    historyEmpty: '尚未作答，听辨并选择选项后将在此显示记录。',
    colQNum: '#',
    colExpected: '正确音程',
    colYourAnswer: '你的选择',
    colNotes: '两音',
    colResult: '结果',
    replayBtn: '重播',
    intervals: {
      0: { name: '纯一度', feel: '完全相同音高，融为一体', hint: '同音反复' },
      1: { name: '小二度', feel: '极度紧张、摩擦感强、半音邻接', hint: '《致爱丽丝》下行起音（E–D♯）' },
      2: { name: '大二度', feel: '轻微紧张、明亮自然的全音级进', hint: '《两只老虎》上行（Do–Re）' },
      3: { name: '小三度', feel: '柔和忧郁、带小调色彩', hint: '《绿袖子》/《勃拉姆斯摇篮曲》上行' },
      4: { name: '大三度', feel: '明亮温暖、典型大调色彩', hint: '《贝多芬第五交响曲》下行起音' },
      5: { name: '纯四度', feel: '稳重开放、带前进与呼应感', hint: '《友谊地久天长》/《奇异恩典》上行' },
      6: { name: '增四度 / 减五度（三全音）', feel: '悬空不稳定、张力极强，倾向解决', hint: '古典和声中的“三全音”张力' },
      7: { name: '纯五度', feel: '空灵饱满、高度协和稳固', hint: '《小星星》上行（Do–Sol）' },
      8: { name: '小六度', feel: '抒情哀婉、宽广富有戏剧性', hint: '大调六度转位小三度，带怀旧感' },
      9: { name: '大六度', feel: '开阔甜蜜、典雅舒展', hint: '《苏格兰民歌 My Bonnie》上行' },
      10: { name: '小七度', feel: '柔和微酸、爵士属七色彩，倾向解决', hint: '属七和弦根音到七音' },
      11: { name: '大七度', feel: '尖锐梦幻、紧贴八度下方，强烈倾向解决', hint: '大七和弦明亮张力' },
      12: { name: '纯八度', feel: '高度融合、同音异高，宽广明亮', hint: '同一音名高八度' },
      13: { name: '小九度', feel: '八度 + 小二度，极其尖锐的跨八度摩擦', hint: '跨八度半音张力' },
      14: { name: '大九度', feel: '八度 + 大二度，开阔且带悬浮抒情色彩', hint: '常见九和弦色彩音' },
      15: { name: '小十度', feel: '八度 + 小三度，宽广深沉的小调感' },
      16: { name: '大十度', feel: '八度 + 大三度，饱满舒展的大调感' },
      17: { name: '纯十一度', feel: '八度 + 纯四度，开阔清朗的挂留感' },
      18: { name: '增十一度 / 减十二度', feel: '八度 + 三全音，现代明亮且悬空' },
      19: { name: '纯十二度', feel: '八度 + 纯五度，极度宏大稳定（3:1 倍频）' },
      20: { name: '小十三度', feel: '八度 + 小六度，辽阔忧郁的戏剧跨度' },
      21: { name: '大十三度', feel: '八度 + 大六度，温暖大气的十三和弦色彩' },
      22: { name: '小十四度', feel: '八度 + 小七度，宽广带蓝调/属七味道' },
      23: { name: '大十四度', feel: '八度 + 大七度，尖锐闪烁的双八度前导感' },
      24: { name: '纯十五度（双八度）', feel: '相隔两个八度，完全融合（4:1 倍频）' },
    },
  },
  'en-US': {
    privacyNote:
      'Pure client-side music interval calculation & real-time Web Audio synthesis. Zero external audio, zero network requests, and nothing saved (no localStorage).',
    tabExplore: 'Interval Explorer & Piano',
    tabQuiz: 'Ear Training Quiz',
    spellingLabel: 'Spelling',
    sharpLabel: 'Sharps ♯',
    flatLabel: 'Flats ♭',
    a4Label: 'A4 Ref',
    toneLabel: 'Tone',
    tones: {
      piano: 'Soft Piano',
      pluck: 'Pluck',
      pad: 'Warm Pad',
    },
    volumeLabel: 'Volume',
    mute: 'Mute',
    unmute: 'Unmute',
    stop: 'Stop',
    audioUnsupported:
      'Web Audio API is unavailable in this browser. You can still browse the interval chart and music theory calculations.',
    noteALabel: 'Note A (Start)',
    noteBLabel: 'Note B (Target)',
    swapNotes: 'Swap A / B',
    randomInterval: 'Random',
    keyboardSlotLabel: 'Click key sets',
    keyboardSlotA: 'Note A',
    keyboardSlotB: 'Note B',
    keyboardHint: 'Click any key on the 3-octave piano (C3–C6) to set Note A or Note B and hear it live.',
    playMelodic: 'Melodic (A → B)',
    playReverse: 'Reverse (B → A)',
    playHarmonic: 'Harmonic (A + B)',
    playBoth: 'Melodic + Harmonic',
    resultTitle: 'Interval Analysis',
    semitonesLabel: 'Semitones',
    signedLabel: (n) => (n > 0 ? `+${n} (ascending)` : n < 0 ? `${n} (descending)` : '0 (unison)'),
    degreeLabel: 'Degree',
    qualityLabel: 'Quality',
    consonanceLabel: 'Consonance',
    directionLabel: 'Direction',
    directions: {
      ascending: 'Ascending',
      descending: 'Descending',
      unison: 'Unison',
    },
    simpleBadge: 'Simple interval (within an octave)',
    compoundBadge: (simpleName) => `Compound interval (simple equiv.: ${simpleName})`,
    inversionLabel: 'Inversion',
    inversionComplement: 'Complements to 9th / 12 semitones',
    playInversion: 'Play inversion',
    applyInversion: 'Apply inversion',
    equalRatioLabel: '12-TET Freq Ratio',
    justRatioLabel: 'Just Ratio Ref',
    centsLabel: 'Cents',
    hearingLabel: 'Ear Character',
    melodyHintLabel: 'Public-Domain Reference',
    quickPresetsTitle: 'Quick Intervals from Note A',
    noteDetailsTitle: 'Selected Notes',
    freqUnit: 'Hz',
    solfegeLabel: 'Fixed Solfège',
    qualities: {
      P: 'Perfect',
      M: 'Major',
      m: 'Minor',
      A: 'Augmented',
      d: 'Diminished',
      AA: 'Doubly Augmented',
      dd: 'Doubly Diminished',
    },
    consonances: {
      perfect: 'Perfect consonance',
      imperfect: 'Imperfect consonance',
      tritone: 'Tritone (tense)',
      dissonant: 'Dissonant',
    },
    chartTitle: 'Interval Reference Chart (Simple & Compound)',
    chartHint: 'Click any row to load that interval from Note A, or use the buttons to audition.',
    filterSimple: 'Simple (P1–P8)',
    filterCompound: 'Compound (m9–P15)',
    filterAll: 'All (P1–P15)',
    colSymbol: 'Symbol',
    colName: 'Name',
    colSemitones: 'Semitones',
    colInversion: 'Inversion',
    colRatio: 'Ratio (ET / Just)',
    colConsonance: 'Consonance',
    colFeel: 'Ear Character',
    colAudition: 'Play',
    quizMemoryNote: 'Quiz scores and recent history stay strictly in memory for this session only (no localStorage).',
    presetLabel: 'Difficulty',
    presets: {
      beginner: 'Beginner (M2/m3/M3/P4/P5/P8)',
      simple: 'Intermediate (m2–P8)',
      diatonic: 'With Unison (P1–P8)',
      compound: 'Compound (m9–P15)',
      all: 'All Intervals (m2–P15)',
    },
    customPoolToggle: 'Customize interval pool',
    customPoolHint: 'Select at least 2 intervals',
    quizDirLabel: 'Direction',
    quizDirs: {
      ascending: 'Ascending',
      descending: 'Descending',
      harmonic: 'Harmonic',
      mixed: 'Mixed',
    },
    optionCountLabel: 'Choices',
    optionAll: 'All',
    fixedRootLabel: 'Fixed root C4 (beginner friendly)',
    fixedRootHint: 'Starts every question on Middle C (C4) to build relative pitch recognition.',
    scoreTotal: 'Answered',
    scoreCorrect: 'Correct',
    scoreAccuracy: 'Accuracy',
    scoreStreak: 'Streak',
    scoreBestStreak: 'Best Streak',
    resetScore: 'Reset Score',
    startQuiz: 'New Question',
    replayQuestion: 'Replay',
    replayMelodic: 'Play Melodic',
    replayHarmonic: 'Play Harmonic',
    nextQuestion: 'Next Question',
    quizPrompt: 'Listen carefully to the two notes and identify the interval:',
    quizShortcutsHint: 'Shortcuts: Space / R replay · 1–9 pick answer · Enter / N next question',
    answerCorrect: 'Correct!',
    answerWrong: (expected) => `Not quite — the correct interval is ${expected}.`,
    revealedNotesLabel: 'Notes played',
    poolTooSmall: 'Select at least 2 intervals to generate quiz questions.',
    historyTitle: 'Last 10 Attempts (In-Memory Only)',
    historyEmpty: 'No attempts yet. Answer a question to see it recorded here.',
    colQNum: '#',
    colExpected: 'Correct',
    colYourAnswer: 'Your Pick',
    colNotes: 'Notes',
    colResult: 'Result',
    replayBtn: 'Replay',
    intervals: {
      0: { name: 'Perfect Unison', feel: 'Same exact pitch, completely blended', hint: 'Repeated note' },
      1: { name: 'Minor 2nd', feel: 'Sharp, gritty half-step tension', hint: 'Für Elise opening (desc. E–D♯)' },
      2: { name: 'Major 2nd', feel: 'Mild tension, smooth whole-step motion', hint: 'Frère Jacques (asc. Do–Re)' },
      3: { name: 'Minor 3rd', feel: 'Warm yet wistful, minor-key color', hint: 'Greensleeves / Brahms’ Lullaby (asc.)' },
      4: { name: 'Major 3rd', feel: 'Bright, cheerful, classic major character', hint: 'Beethoven’s 5th opening (desc.)' },
      5: { name: 'Perfect 4th', feel: 'Open, noble, steady anticipation', hint: 'Amazing Grace / Auld Lang Syne (asc.)' },
      6: { name: 'Tritone (Aug 4th / Dim 5th)', feel: 'Restless, suspended, strong pull to resolve', hint: 'Classic unresolved tritone tension' },
      7: { name: 'Perfect 5th', feel: 'Hollow, heroic, deeply stable consonance', hint: 'Twinkle, Twinkle, Little Star (asc.)' },
      8: { name: 'Minor 6th', feel: 'Bittersweet, yearning, dramatic leap', hint: 'Inversion of M3; nostalgic quality' },
      9: { name: 'Major 6th', feel: 'Open, lyrical, comforting wide leap', hint: 'My Bonnie Lies Over the Ocean (asc.)' },
      10: { name: 'Minor 7th', feel: 'Bluesy dominant tension wanting resolution', hint: 'Root to 7th of a dominant 7 chord' },
      11: { name: 'Major 7th', feel: 'Shimmering, edgy leading-tone pull to octave', hint: 'One semitone shy of the octave' },
      12: { name: 'Perfect Octave', feel: 'Pure fusion, same pitch class higher', hint: 'Exact 2:1 frequency ratio' },
      13: { name: 'Minor 9th', feel: 'Octave + m2; razor-sharp compound dissonance', hint: 'Wide chromatic clash' },
      14: { name: 'Major 9th', feel: 'Octave + M2; airy, lush extended color', hint: 'Classic add9 / maj9 warmth' },
      15: { name: 'Minor 10th', feel: 'Octave + m3; broad, somber minor span' },
      16: { name: 'Major 10th', feel: 'Octave + M3; rich, open major voicing' },
      17: { name: 'Perfect 11th', feel: 'Octave + P4; spacious suspended openness' },
      18: { name: 'Aug 11th / Dim 12th', feel: 'Octave + tritone; luminous modern tension' },
      19: { name: 'Perfect 12th', feel: 'Octave + P5; grand, stable (3:1 ratio)' },
      20: { name: 'Minor 13th', feel: 'Octave + m6; expansive, poignant reach' },
      21: { name: 'Major 13th', feel: 'Octave + M6; warm extended-chord glow' },
      22: { name: 'Minor 14th', feel: 'Octave + m7; wide dominant-color stretch' },
      23: { name: 'Major 14th', feel: 'Octave + M7; sparkling double-octave pull' },
      24: { name: 'Perfect 15th (Double Octave)', feel: 'Two full octaves apart (4:1 ratio)' },
    },
  },
  'ja-JP': {
    privacyNote:
      'ブラウザ完結の音程計算と Web Audio リアルタイム合成試聴。外部音源・通信・localStorage 保存はありません。',
    tabExplore: '音程検索と鍵盤',
    tabQuiz: '聴音トレーニング',
    spellingLabel: '表記',
    sharpLabel: 'シャープ ♯',
    flatLabel: 'フラット ♭',
    a4Label: 'A4 基準',
    toneLabel: '音色',
    tones: {
      piano: 'ソフトピアノ',
      pluck: 'プラック弦',
      pad: 'ウォームパッド',
    },
    volumeLabel: '音量',
    mute: 'ミュート',
    unmute: 'ミュート解除',
    stop: '停止',
    audioUnsupported:
      'お使いのブラウザは Web Audio API に対応していませんが、音程表や理論計算はすべて利用できます。',
    noteALabel: '基準音 A',
    noteBLabel: '対象音 B',
    swapNotes: 'A / B 入替',
    randomInterval: 'ランダム',
    keyboardSlotLabel: '鍵盤クリックで設定',
    keyboardSlotA: '音 A',
    keyboardSlotB: '音 B',
    keyboardHint: '3オクターブ鍵盤（C3–C6）をクリックして音 A / 音 B を選び、リアルタイム試聴できます。',
    playMelodic: '順次（A → B）',
    playReverse: '逆順（B → A）',
    playHarmonic: '同時（和声）',
    playBoth: '順次＋同時',
    resultTitle: '音程判定結果',
    semitonesLabel: '半音数',
    signedLabel: (n) => (n > 0 ? `+${n}（上行）` : n < 0 ? `${n}（下行）` : '0（同度）'),
    degreeLabel: '度数',
    qualityLabel: '音程の質',
    consonanceLabel: '協和度',
    directionLabel: '方向',
    directions: {
      ascending: '上行',
      descending: '下行',
      unison: '同度',
    },
    simpleBadge: '単音程（オクターブ以内）',
    compoundBadge: (simpleName) => `複音程（相当する単音程：${simpleName}）`,
    inversionLabel: '転回音程',
    inversionComplement: '合計 9度 / 12半音で補完',
    playInversion: '転回を試聴',
    applyInversion: '転回に切替',
    equalRatioLabel: '平均律周波数比',
    justRatioLabel: '純正律参考比',
    centsLabel: 'セント',
    hearingLabel: '響きの特徴',
    melodyHintLabel: 'パブリックドメイン楽曲参考',
    quickPresetsTitle: '音 A から定番音程へジャンプ',
    noteDetailsTitle: '選択中の2音詳細',
    freqUnit: 'Hz',
    solfegeLabel: '固定ド階名',
    qualities: {
      P: '完全',
      M: '長',
      m: '短',
      A: '増',
      d: '減',
      AA: '重増',
      dd: '重減',
    },
    consonances: {
      perfect: '完全協和',
      imperfect: '不完全協和',
      tritone: 'トライトーン（強い緊張）',
      dissonant: '不協和',
    },
    chartTitle: '音程早見表（単音程・複音程）',
    chartHint: '行をクリックすると現在の音 A からその音程を読み込みます。右ボタンで直接試聴できます。',
    filterSimple: '単音程（P1–P8）',
    filterCompound: '複音程（m9–P15）',
    filterAll: 'すべて（P1–P15）',
    colSymbol: '記号',
    colName: '音程名',
    colSemitones: '半音',
    colInversion: '転回',
    colRatio: '周波数比（平均律 / 純正律）',
    colConsonance: '協和度',
    colFeel: '響きの説明',
    colAudition: '試聴',
    quizMemoryNote: 'スコアと履歴はこのセッションのメモリ内のみに保持され、localStorage には保存されません。',
    presetLabel: '難易度',
    presets: {
      beginner: '入門（M2/m3/M3/P4/P5/P8）',
      simple: '中級（m2–P8 すべて）',
      diatonic: '同度を含む（P1–P8）',
      compound: '複音程（m9–P15）',
      all: '総合（m2–P15）',
    },
    customPoolToggle: '出題音程をカスタマイズ',
    customPoolHint: '2種類以上選択してください',
    quizDirLabel: '再生方向',
    quizDirs: {
      ascending: '上行',
      descending: '下行',
      harmonic: '同時（和声）',
      mixed: 'ミックス',
    },
    optionCountLabel: '選択肢数',
    optionAll: 'すべて',
    fixedRootLabel: 'ルート音を C4 に固定（入門向け）',
    fixedRootHint: '常に中央ド（C4）を基準音にして相対音感を養います。',
    scoreTotal: '回答数',
    scoreCorrect: '正解',
    scoreAccuracy: '正答率',
    scoreStreak: '連続正解',
    scoreBestStreak: '最高連続',
    resetScore: 'リセット',
    startQuiz: '新しい問題',
    replayQuestion: 'もう一度聴く',
    replayMelodic: '順次で再生',
    replayHarmonic: '同時で再生',
    nextQuestion: '次の問題',
    quizPrompt: '2つの音を聴き比べて、正しい音程を選んでください：',
    quizShortcutsHint: 'ショートカット：Space / R 再再生 · 1–9 回答 · Enter / N 次の問題',
    answerCorrect: '正解です！',
    answerWrong: (expected) => `不正解。正解は「${expected}」です。`,
    revealedNotesLabel: '出題された2音',
    poolTooSmall: '出題するには2つ以上の音程を選択してください。',
    historyTitle: '直近10問の履歴（メモリ内のみ）',
    historyEmpty: 'まだ回答履歴はありません。',
    colQNum: '#',
    colExpected: '正解',
    colYourAnswer: 'あなたの回答',
    colNotes: '2音',
    colResult: '結果',
    replayBtn: '再再生',
    intervals: {
      0: { name: '完全1度', feel: 'まったく同じ高さで完全に融合', hint: '同音反復' },
      1: { name: '短2度', feel: '鋭い緊張感と半音のぶつかり', hint: 'エリーゼのために冒頭（下行）' },
      2: { name: '長2度', feel: '穏やかな緊張と自然な全音進行', hint: 'フレール・ジャック（上行）' },
      3: { name: '短3度', feel: '切なく落ち着いた短調の響き', hint: 'グリーンスリーブス／ブラームスの子守歌' },
      4: { name: '長3度', feel: '明るく温かな長調の響き', hint: 'ベートーヴェン交響曲第5番冒頭（下行）' },
      5: { name: '完全4度', feel: '開放的で力強く、前に進む響き', hint: '蛍の光／アメイジング・グレイス（上行）' },
      6: { name: '増4度／減5度（三全音）', feel: '不安定で強い解決要求を持つ緊張', hint: 'トライトーンの典型的な響き' },
      7: { name: '完全5度', feel: '澄んで安定感のある完全協和音', hint: 'きらきら星（上行）' },
      8: { name: '短6度', feel: '哀愁と広がりを感じさせる跳躍', hint: '長3度の転回形' },
      9: { name: '長6度', feel: '優雅で伸びやかな温かい跳躍', hint: 'スコットランド民謡 My Bonnie（上行）' },
      10: { name: '短7度', feel: 'ブルージーで属七の解決感を伴う響き', hint: 'ドミナントセブンスの7度' },
      11: { name: '長7度', feel: '鋭く幻想的でオクターブへ強く引き寄せる', hint: 'オクターブの半音下' },
      12: { name: '完全8度（オクターブ）', feel: '完全に溶け合う同一音名（2:1）', hint: 'オクターブ上の同じ音' },
      13: { name: '短9度', feel: 'オクターブ＋短2度の非常に鋭い不協和', hint: '広い半音衝突' },
      14: { name: '長9度', feel: 'オクターブ＋長2度の開放的な色彩', hint: 'add9／maj9 の温かい響き' },
      15: { name: '短10度', feel: 'オクターブ＋短3度の深く広い短調感' },
      16: { name: '長10度', feel: 'オクターブ＋長3度の豊かで伸びやかな長調感' },
      17: { name: '完全11度', feel: 'オクターブ＋完全4度の澄んだ浮遊感' },
      18: { name: '増11度／減12度', feel: 'オクターブ＋三全音の現代的な明るさと緊張' },
      19: { name: '完全12度', feel: 'オクターブ＋完全5度の壮大で安定した響き（3:1）' },
      20: { name: '短13度', feel: 'オクターブ＋短6度のドラマチックな広がり' },
      21: { name: '長13度', feel: 'オクターブ＋長6度の豊かなテンション感' },
      22: { name: '短14度', feel: 'オクターブ＋短7度の広がりある属七感' },
      23: { name: '長14度', feel: 'オクターブ＋長7度の煌めく緊張感' },
      24: { name: '完全15度（2オクターブ）', feel: '2オクターブ離れた完全融合（4:1）' },
    },
  },
}

const QUICK_INTERVAL_SEMITONES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 19]
const OCTAVE_OPTIONS = [1, 2, 3, 4, 5, 6, 7]

function getConsonanceBadgeClass(consonance: IntervalConsonance): string {
  switch (consonance) {
    case 'perfect':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
    case 'imperfect':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
    case 'tritone':
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
    case 'dissonant':
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
  }
}

export default function IntervalTrainer() {
  const { language } = useI18n()
  const t = LOCALES[language] ?? LOCALES['zh-CN']

  // Shared audio & display controls (in-memory only)
  const [tab, setTab] = useState<PageTab>('explore')
  const [spelling, setSpelling] = useState<AccidentalPreference>('sharp')
  const [a4Hz, setA4Hz] = useState<number>(DEFAULT_A4_HZ)
  const [tone, setTone] = useState<SynthTone>('piano')
  const [volume, setVolume] = useState<number>(0.75)
  const [muted, setMuted] = useState<boolean>(false)
  const [audioSupported, setAudioSupported] = useState<boolean>(true)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [playingMidis, setPlayingMidis] = useState<Set<number>>(() => new Set())

  // Explore state
  const [noteAMidi, setNoteAMidi] = useState<number>(60) // C4
  const [noteBMidi, setNoteBMidi] = useState<number>(64) // E4 (Major 3rd)
  const [activeSlot, setActiveSlot] = useState<ActiveSlot>('b')
  const [tableFilter, setTableFilter] = useState<TableFilter>('simple')

  // Quiz state (strictly in-memory)
  const [presetId, setPresetId] = useState<QuizPresetId>('beginner')
  const [customPool, setCustomPool] = useState<number[]>([2, 3, 4, 5, 7, 12])
  const [showCustomPool, setShowCustomPool] = useState<boolean>(false)
  const [directionMode, setDirectionMode] = useState<QuizDirectionMode>('ascending')
  const [optionCount, setOptionCount] = useState<number>(4)
  const [fixedRootC4, setFixedRootC4] = useState<boolean>(false)
  const [score, setScore] = useState<QuizScoreState>(() => createEmptyQuizScore())
  const [questionSeq, setQuestionSeq] = useState<number>(1)
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  // Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const activeNodesRef = useRef<OscillatorNode[]>([])
  const timersRef = useRef<number[]>([])

  const stopAudio = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    activeNodesRef.current.forEach((osc) => {
      try {
        osc.stop()
        osc.disconnect()
      } catch {
        // already stopped
      }
    })
    activeNodesRef.current = []
    setIsPlaying(false)
    setPlayingMidis(new Set())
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

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        muted ? 0 : volume * 0.45,
        audioCtxRef.current.currentTime,
        0.02
      )
    }
  }, [volume, muted])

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
      const ctx = new AudioCtx()
      const gain = ctx.createGain()
      gain.gain.value = muted ? 0 : volume * 0.45
      gain.connect(ctx.destination)
      audioCtxRef.current = ctx
      masterGainRef.current = gain
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [muted, volume])

  const triggerTone = useCallback(
    (ctx: AudioContext, freq: number, startTime: number, durationSec: number, synthTone: SynthTone) => {
      if (!Number.isFinite(freq) || freq <= 0) return
      const dest = masterGainRef.current ?? ctx.destination
      const env = ctx.createGain()
      env.connect(dest)

      if (synthTone === 'piano') {
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const mix2 = ctx.createGain()
        const filter = ctx.createBiquadFilter()
        osc1.type = 'triangle'
        osc2.type = 'sine'
        osc1.frequency.setValueAtTime(freq, startTime)
        osc2.frequency.setValueAtTime(freq * 2, startTime)
        mix2.gain.value = 0.18
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(4800, freq * 6), startTime)
        filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.8), startTime + durationSec)

        osc1.connect(filter)
        osc2.connect(mix2)
        mix2.connect(filter)
        filter.connect(env)

        env.gain.setValueAtTime(0.0001, startTime)
        env.gain.linearRampToValueAtTime(0.55, startTime + 0.015)
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.18, durationSec))

        osc1.start(startTime)
        osc2.start(startTime)
        osc1.stop(startTime + Math.max(0.2, durationSec + 0.04))
        osc2.stop(startTime + Math.max(0.2, durationSec + 0.04))
        activeNodesRef.current.push(osc1, osc2)
      } else if (synthTone === 'pluck') {
        const osc = ctx.createOscillator()
        const filter = ctx.createBiquadFilter()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(freq, startTime)
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(4200, freq * 7), startTime)
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(250, freq * 1.2),
          startTime + Math.min(0.6, durationSec)
        )
        osc.connect(filter)
        filter.connect(env)

        env.gain.setValueAtTime(0.0001, startTime)
        env.gain.linearRampToValueAtTime(0.45, startTime + 0.006)
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.15, durationSec))

        osc.start(startTime)
        osc.stop(startTime + Math.max(0.18, durationSec + 0.03))
        activeNodesRef.current.push(osc)
      } else {
        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const filter = ctx.createBiquadFilter()
        osc1.type = 'sine'
        osc2.type = 'triangle'
        osc1.frequency.setValueAtTime(freq, startTime)
        osc2.frequency.setValueAtTime(freq * 1.004, startTime)
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(Math.min(2400, freq * 4), startTime)
        osc1.connect(filter)
        osc2.connect(filter)
        filter.connect(env)

        env.gain.setValueAtTime(0.0001, startTime)
        env.gain.linearRampToValueAtTime(0.32, startTime + 0.08)
        env.gain.setValueAtTime(0.28, startTime + Math.max(0.1, durationSec * 0.65))
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.22, durationSec + 0.12))

        osc1.start(startTime)
        osc2.start(startTime)
        osc1.stop(startTime + Math.max(0.25, durationSec + 0.16))
        osc2.stop(startTime + Math.max(0.25, durationSec + 0.16))
        activeNodesRef.current.push(osc1, osc2)
      }
    },
    []
  )

  const runSchedule = useCallback(
    (events: AuditionEvent[]) => {
      stopAudio()
      if (events.length === 0) return
      const ctx = ensureAudioContext()
      if (!ctx) return

      setIsPlaying(true)
      const startAt = ctx.currentTime + 0.02
      let maxEnd = 0
      const grouped = new Map<number, number[]>()

      events.forEach((ev) => {
        triggerTone(ctx, ev.freq, startAt + ev.startOffsetSec, ev.durationSec, tone)
        maxEnd = Math.max(maxEnd, ev.startOffsetSec + ev.durationSec)
        const key = Math.round(ev.startOffsetSec * 1000)
        const cur = grouped.get(key)
        if (cur) cur.push(ev.midi)
        else grouped.set(key, [ev.midi])
      })

      grouped.forEach((midis, delayMs) => {
        const id = window.setTimeout(() => {
          setPlayingMidis(new Set(midis))
        }, delayMs)
        timersRef.current.push(id)
      })

      const endId = window.setTimeout(() => {
        setIsPlaying(false)
        setPlayingMidis(new Set())
      }, Math.round(maxEnd * 1000) + 120)
      timersRef.current.push(endId)
    },
    [stopAudio, ensureAudioContext, triggerTone, tone]
  )

  const playSingleNote = useCallback(
    (midi: number) => {
      const freq = midiToFreq(midi, a4Hz)
      if (freq === null) return
      const ctx = ensureAudioContext()
      if (!ctx) return
      triggerTone(ctx, freq, ctx.currentTime, 0.7, tone)
      setPlayingMidis(new Set([midi]))
      const id = window.setTimeout(() => {
        setPlayingMidis((prev) => {
          const next = new Set(prev)
          next.delete(midi)
          return next
        })
      }, 400)
      timersRef.current.push(id)
    },
    [a4Hz, ensureAudioContext, triggerTone, tone]
  )

  const playInterval = useCallback(
    (midiA: number, midiB: number, mode: PlayMode) => {
      runSchedule(buildIntervalSchedule(midiA, midiB, mode, a4Hz))
    },
    [runSchedule, a4Hz]
  )

  // Derived explore values
  const pianoKeys = useMemo(
    () => buildPianoKeys(DEFAULT_PIANO_START_MIDI, DEFAULT_PIANO_END_MIDI, spelling, a4Hz),
    [spelling, a4Hz]
  )
  const whiteKeys = useMemo(() => pianoKeys.filter((k) => !k.isBlack), [pianoKeys])
  const blackKeys = useMemo(() => pianoKeys.filter((k) => k.isBlack), [pianoKeys])

  const intervalResult = useMemo(
    () => calculateIntervalFromMidi(noteAMidi, noteBMidi, spelling, a4Hz),
    [noteAMidi, noteBMidi, spelling, a4Hz]
  )

  const noteAInfo = useMemo(() => midiToNoteInfo(noteAMidi, spelling, a4Hz), [noteAMidi, spelling, a4Hz])
  const noteBInfo = useMemo(() => midiToNoteInfo(noteBMidi, spelling, a4Hz), [noteBMidi, spelling, a4Hz])
  const pitchNames = spelling === 'flat' ? FLAT_NAMES : SHARP_NAMES

  const displayedTableEntries = useMemo(() => {
    if (tableFilter === 'simple') return SIMPLE_INTERVALS
    if (tableFilter === 'compound') return COMPOUND_INTERVALS
    return INTERVAL_TABLE
  }, [tableFilter])

  const getIntervalText = useCallback(
    (semitones: number): IntervalTextMeta => {
      return t.intervals[semitones] ?? t.intervals[semitones % 12] ?? { name: `${semitones} st`, feel: '' }
    },
    [t]
  )

  const handlePianoClick = useCallback(
    (midi: number) => {
      if (activeSlot === 'a') {
        setNoteAMidi(midi)
        playSingleNote(midi)
      } else {
        setNoteBMidi(midi)
        playSingleNote(midi)
      }
    },
    [activeSlot, playSingleNote]
  )

  const handleSwapNotes = useCallback(() => {
    setNoteAMidi(noteBMidi)
    setNoteBMidi(noteAMidi)
  }, [noteAMidi, noteBMidi])

  const handleRandomInterval = useCallback(() => {
    const semi = 1 + Math.floor(Math.random() * 12)
    const dir = Math.random() < 0.7 ? 1 : -1
    const base = 54 + Math.floor(Math.random() * 18) // F#3..B4
    const target = base + dir * semi
    const clampedTarget = Math.max(DEFAULT_PIANO_START_MIDI, Math.min(DEFAULT_PIANO_END_MIDI, target))
    setNoteAMidi(base)
    setNoteBMidi(clampedTarget)
    playInterval(base, clampedTarget, 'melodic')
  }, [playInterval])

  const handleApplyIntervalFromA = useCallback(
    (semitones: number) => {
      const up = transposeBySemitones(noteAMidi, semitones, 'ascending', {
        preference: spelling,
        a4Hz,
        minMidi: DEFAULT_PIANO_START_MIDI,
        maxMidi: DEFAULT_PIANO_END_MIDI,
      })
      if (up) {
        setNoteBMidi(up.midi)
        playInterval(noteAMidi, up.midi, 'melodic')
        return
      }
      const down = transposeBySemitones(noteAMidi, semitones, 'descending', {
        preference: spelling,
        a4Hz,
        minMidi: DEFAULT_PIANO_START_MIDI,
        maxMidi: DEFAULT_PIANO_END_MIDI,
      })
      if (down) {
        setNoteBMidi(down.midi)
        playInterval(noteAMidi, down.midi, 'melodic')
      }
    },
    [noteAMidi, spelling, a4Hz, playInterval]
  )

  const handlePlayInversion = useCallback(() => {
    if (!intervalResult) return
    // Invert the interval by raising the lower note up an octave above the upper note.
    const invLow = intervalResult.highMidi
    const invHigh = Math.min(108, intervalResult.lowMidi + 12 * Math.max(1, Math.ceil(intervalResult.semitones / 12)))
    playInterval(invLow, invHigh, 'melodic')
  }, [intervalResult, playInterval])

  const handleApplyInversion = useCallback(() => {
    if (!intervalResult) return
    const targetSemis = intervalResult.inversion.semitones
    handleApplyIntervalFromA(targetSemis)
  }, [intervalResult, handleApplyIntervalFromA])

  // Quiz helpers
  const activePool = customPool
  const canStartQuiz = activePool.length >= 2

  const handleSelectPreset = useCallback((id: QuizPresetId) => {
    setPresetId(id)
    const found = QUIZ_PRESETS.find((p) => p.id === id)
    if (found) setCustomPool([...found.semitones])
  }, [])

  const handleTogglePoolSemitone = useCallback((semi: number) => {
    setCustomPool((prev) => {
      if (prev.includes(semi)) return prev.filter((x) => x !== semi)
      return [...prev, semi].sort((a, b) => a - b)
    })
  }, [])

  const startNewQuestion = useCallback(
    (autoPlay: boolean = true) => {
      const effectiveOptionCount = optionCount === 0 ? activePool.length : optionCount
      const q = generateQuizQuestion(
        {
          pool: activePool,
          directionMode,
          optionCount: effectiveOptionCount,
          fixedRootMidi: fixedRootC4 ? 60 : null,
          rootMinMidi: 48,
          rootMaxMidi: 72,
        },
        questionSeq
      )
      setCurrentQuestion(q)
      setSelectedAnswer(null)
      setQuestionSeq((n) => n + 1)
      if (q && autoPlay) {
        const mode: PlayMode = q.direction === 'harmonic' ? 'harmonic' : 'melodic'
        playInterval(q.rootMidi, q.targetMidi, mode)
      }
    },
    [activePool, directionMode, optionCount, fixedRootC4, questionSeq, playInterval]
  )

  const handleAnswer = useCallback(
    (semitones: number) => {
      if (!currentQuestion || selectedAnswer !== null) return
      const grade = gradeQuizAnswer(currentQuestion, semitones)
      if (!grade) return
      setSelectedAnswer(semitones)
      setScore((prev) => updateQuizScore(prev, grade.correct))
      setHistory((prev) =>
        [
          {
            id: currentQuestion.id,
            question: currentQuestion,
            selectedSemitones: semitones,
            correct: grade.correct,
          },
          ...prev,
        ].slice(0, 10)
      )
    },
    [currentQuestion, selectedAnswer]
  )

  const replayCurrentQuestion = useCallback(
    (modeOverride?: PlayMode) => {
      if (!currentQuestion) return
      const mode: PlayMode =
        modeOverride ?? (currentQuestion.direction === 'harmonic' ? 'harmonic' : 'melodic')
      playInterval(currentQuestion.rootMidi, currentQuestion.targetMidi, mode)
    },
    [currentQuestion, playInterval]
  )

  // Keyboard shortcuts in Quiz tab
  useEffect(() => {
    if (tab !== 'quiz') return
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return
      }
      if (!currentQuestion) return
      if (e.code === 'Space' || e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        replayCurrentQuestion()
        return
      }
      if (selectedAnswer === null && e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1
        const opt = currentQuestion.options[idx]
        if (opt) {
          e.preventDefault()
          handleAnswer(opt.semitones)
        }
        return
      }
      if (selectedAnswer !== null && (e.key === 'Enter' || e.key === 'n' || e.key === 'N')) {
        e.preventDefault()
        startNewQuestion(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tab, currentQuestion, selectedAnswer, replayCurrentQuestion, handleAnswer, startNewQuestion])

  // Render helper for 3-octave interactive piano
  const renderPiano = (
    highlightA: number | null,
    highlightB: number | null,
    interactive: boolean,
    quizHighlightMode?: boolean
  ) => {
    const totalWhites = whiteKeys.length
    const whiteWidthPct = 100 / Math.max(1, totalWhites)

    return (
      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-[660px] h-40 select-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 p-1">
          <div className="relative w-full h-full flex">
            {whiteKeys.map((key) => {
              const isA = highlightA === key.midi
              const isB = highlightB === key.midi
              const isPlayingKey = playingMidis.has(key.midi)
              const baseClass = isPlayingKey
                ? 'bg-amber-200 dark:bg-amber-600/70'
                : isA && isB
                  ? 'bg-purple-200 dark:bg-purple-800/80'
                  : isA
                    ? 'bg-brand-100 dark:bg-brand-900/70'
                    : isB
                      ? 'bg-emerald-100 dark:bg-emerald-900/70'
                      : 'bg-white dark:bg-gray-100 hover:bg-gray-50 dark:hover:bg-white'

              return (
                <button
                  key={key.midi}
                  type="button"
                  disabled={!interactive}
                  onClick={() => interactive && handlePianoClick(key.midi)}
                  title={`${key.displayName} (${key.solfege})`}
                  className={`relative flex-1 h-full border border-gray-300 dark:border-gray-500 rounded-b-md transition-colors flex flex-col items-center justify-end pb-1.5 text-[10px] font-medium ${baseClass} ${
                    interactive ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {(isA || isB) && (
                    <span
                      className={`mb-1 inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold text-white ${
                        isA && isB ? 'bg-purple-600' : isA ? 'bg-brand-600' : 'bg-emerald-600'
                      }`}
                    >
                      {quizHighlightMode ? (isA && isB ? '1·2' : isA ? '1' : '2') : isA && isB ? 'AB' : isA ? 'A' : 'B'}
                    </span>
                  )}
                  <span
                    className={`${
                      key.pitchClass === 0
                        ? 'text-gray-900 font-semibold'
                        : 'text-gray-500'
                    }`}
                  >
                    {key.pitchClass === 0 ? key.displayName : key.displayPitchName}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Black keys overlaid */}
          {blackKeys.map((key) => {
            const isA = highlightA === key.midi
            const isB = highlightB === key.midi
            const isPlayingKey = playingMidis.has(key.midi)
            const leftPct = (key.whiteIndex + 0.68) * whiteWidthPct
            const widthPct = whiteWidthPct * 0.64

            const bgClass = isPlayingKey
              ? 'bg-amber-500 border-amber-600'
              : isA && isB
                ? 'bg-purple-600 border-purple-700'
                : isA
                  ? 'bg-brand-600 border-brand-700'
                  : isB
                    ? 'bg-emerald-600 border-emerald-700'
                    : 'bg-gray-900 hover:bg-gray-800 border-gray-950'

            return (
              <button
                key={key.midi}
                type="button"
                disabled={!interactive}
                onClick={() => interactive && handlePianoClick(key.midi)}
                title={`${key.displayName} (${key.solfege})`}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className={`absolute top-1 h-[58%] z-10 rounded-b-md border transition-colors flex flex-col items-center justify-end pb-1 text-[9px] text-white font-semibold shadow ${bgClass} ${
                  interactive ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {(isA || isB) && (
                  <span className="leading-none mb-0.5 text-[8px] font-bold">
                    {quizHighlightMode ? (isA && isB ? '1·2' : isA ? '1' : '2') : isA && isB ? 'AB' : isA ? 'A' : 'B'}
                  </span>
                )}
                <span className="leading-none">{key.displayPitchName}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const accuracyPct = score.total > 0 ? Math.round((score.correct / score.total) * 100) : 0

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy / Zero-persistence notice */}
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>{t.privacyNote}</span>
        </div>

        {!audioSupported && (
          <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
            {t.audioUnsupported}
          </div>
        )}

        {/* Mode Tabs & Global Audio Controls */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
              <button
                type="button"
                onClick={() => {
                  stopAudio()
                  setTab('explore')
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  tab === 'explore'
                    ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <AudioLines className="w-4 h-4" />
                {t.tabExplore}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAudio()
                  setTab('quiz')
                  if (!currentQuestion && canStartQuiz) {
                    startNewQuestion(false)
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  tab === 'quiz'
                    ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Ear className="w-4 h-4" />
                {t.tabQuiz}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {/* Spelling toggle */}
              <div className="flex items-center gap-1.5">
                <span className="text-gray-500 dark:text-gray-400">{t.spellingLabel}</span>
                <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSpelling('sharp')}
                    className={`px-2 py-1 font-medium ${
                      spelling === 'sharp'
                        ? 'bg-brand-600 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {t.sharpLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpelling('flat')}
                    className={`px-2 py-1 font-medium ${
                      spelling === 'flat'
                        ? 'bg-brand-600 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {t.flatLabel}
                  </button>
                </div>
              </div>

              {/* Tone selector */}
              <label className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                <span>{t.toneLabel}</span>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as SynthTone)}
                  className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-gray-800 dark:text-gray-200"
                >
                  <option value="piano">{t.tones.piano}</option>
                  <option value="pluck">{t.tones.pluck}</option>
                  <option value="pad">{t.tones.pad}</option>
                </select>
              </label>

              {/* A4 calibration */}
              <label className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                <span>{t.a4Label}</span>
                <input
                  type="number"
                  min={MIN_A4_HZ}
                  max={MAX_A4_HZ}
                  step={1}
                  value={a4Hz}
                  onChange={(e) => setA4Hz(clampA4Hz(Number(e.target.value)))}
                  className="w-16 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-1.5 py-1 text-gray-800 dark:text-gray-200 font-mono"
                />
                <span>Hz</span>
              </label>

              {/* Volume & Mute */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="p-1.5 rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  title={muted ? t.unmute : t.mute}
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label={t.volumeLabel}
                  className="w-20 accent-brand-600"
                />
              </div>

              {isPlaying && (
                <button
                  type="button"
                  onClick={stopAudio}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 font-medium"
                >
                  <Square className="w-3 h-3 fill-current" />
                  {t.stop}
                </button>
              )}
            </div>
          </div>
        </div>

        {tab === 'explore' ? (
          <>
            {/* Dual Note Selector + Result Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Dual Note Picker & Playback */}
              <div className="lg:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Note A */}
                  <div className="rounded-lg border border-brand-200 dark:border-brand-800/70 bg-brand-50/40 dark:bg-brand-950/20 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                        {t.noteALabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => playSingleNote(noteAMidi)}
                        className="text-xs text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" />
                        {noteAInfo?.displayName}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={noteAInfo?.pitchClass ?? 0}
                        onChange={(e) => {
                          const pc = Number(e.target.value)
                          const oct = noteAInfo?.octave ?? 4
                          const next = Math.max(0, Math.min(127, (oct + 1) * 12 + pc))
                          setNoteAMidi(next)
                        }}
                        className="flex-1 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-sm font-medium"
                      >
                        {pitchNames.map((name, idx) => (
                          <option key={name} value={idx}>
                            {formatNoteGlyph(name)}
                          </option>
                        ))}
                      </select>
                      <select
                        value={noteAInfo?.octave ?? 4}
                        onChange={(e) => {
                          const oct = Number(e.target.value)
                          const pc = noteAInfo?.pitchClass ?? 0
                          const next = Math.max(0, Math.min(127, (oct + 1) * 12 + pc))
                          setNoteAMidi(next)
                        }}
                        className="w-16 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-sm font-mono"
                      >
                        {OCTAVE_OPTIONS.map((oct) => (
                          <option key={oct} value={oct}>
                            {oct}
                          </option>
                        ))}
                      </select>
                    </div>
                    {noteAInfo && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 flex justify-between font-mono">
                        <span>MIDI {noteAInfo.midi}</span>
                        <span>{noteAInfo.solfege}</span>
                        <span>{noteAInfo.freq.toFixed(2)} {t.freqUnit}</span>
                      </div>
                    )}
                  </div>

                  {/* Note B */}
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        {t.noteBLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => playSingleNote(noteBMidi)}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" />
                        {noteBInfo?.displayName}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={noteBInfo?.pitchClass ?? 4}
                        onChange={(e) => {
                          const pc = Number(e.target.value)
                          const oct = noteBInfo?.octave ?? 4
                          const next = Math.max(0, Math.min(127, (oct + 1) * 12 + pc))
                          setNoteBMidi(next)
                        }}
                        className="flex-1 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-sm font-medium"
                      >
                        {pitchNames.map((name, idx) => (
                          <option key={name} value={idx}>
                            {formatNoteGlyph(name)}
                          </option>
                        ))}
                      </select>
                      <select
                        value={noteBInfo?.octave ?? 4}
                        onChange={(e) => {
                          const oct = Number(e.target.value)
                          const pc = noteBInfo?.pitchClass ?? 4
                          const next = Math.max(0, Math.min(127, (oct + 1) * 12 + pc))
                          setNoteBMidi(next)
                        }}
                        className="w-16 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1.5 text-sm font-mono"
                      >
                        {OCTAVE_OPTIONS.map((oct) => (
                          <option key={oct} value={oct}>
                            {oct}
                          </option>
                        ))}
                      </select>
                    </div>
                    {noteBInfo && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 flex justify-between font-mono">
                        <span>MIDI {noteBInfo.midi}</span>
                        <span>{noteBInfo.solfege}</span>
                        <span>{noteBInfo.freq.toFixed(2)} {t.freqUnit}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Swap / Random */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSwapNotes}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    {t.swapNotes}
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomInterval}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    {t.randomInterval}
                  </button>
                </div>

                {/* Playback controls */}
                <div className="flex flex-wrap gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => playInterval(noteAMidi, noteBMidi, 'melodic')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white px-3 py-2 text-xs font-semibold transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {t.playMelodic}
                  </button>
                  <button
                    type="button"
                    onClick={() => playInterval(noteAMidi, noteBMidi, 'harmonic')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-semibold transition-colors"
                  >
                    <Music className="w-3.5 h-3.5" />
                    {t.playHarmonic}
                  </button>
                  <button
                    type="button"
                    onClick={() => playInterval(noteAMidi, noteBMidi, 'both')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    {t.playBoth}
                  </button>
                  <button
                    type="button"
                    onClick={() => playInterval(noteAMidi, noteBMidi, 'melodic-reverse')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-600 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    {t.playReverse}
                  </button>
                </div>

                {/* Quick presets */}
                <div className="flex flex-col gap-1.5 pt-1 border-t border-gray-100 dark:border-gray-800">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">{t.quickPresetsTitle}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_INTERVAL_SEMITONES.map((semi) => {
                      const entry = getIntervalBySemitones(semi)
                      if (!entry) return null
                      const isActive = intervalResult?.semitones === semi
                      return (
                        <button
                          key={semi}
                          type="button"
                          onClick={() => handleApplyIntervalFromA(semi)}
                          className={`px-2 py-1 rounded text-[11px] font-mono font-medium border transition-colors ${
                            isActive
                              ? 'bg-brand-600 text-white border-brand-600'
                              : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                          }`}
                        >
                          {entry.primarySymbol}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Interval Result Card */}
              <div className="lg:col-span-7 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col gap-4">
                {intervalResult && (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                          {t.resultTitle}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                            {getIntervalText(intervalResult.semitones).name}
                          </h2>
                          <span className="rounded-md bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 px-2.5 py-0.5 text-sm font-mono font-semibold text-brand-700 dark:text-brand-300">
                            {intervalResult.shortName}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${getConsonanceBadgeClass(
                            intervalResult.consonance
                          )}`}
                        >
                          {t.consonances[intervalResult.consonance]}
                        </span>
                        <span className="rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                          {intervalResult.isCompound
                            ? t.compoundBadge(intervalResult.simpleEntry.shortName)
                            : t.simpleBadge}
                        </span>
                      </div>
                    </div>

                    {/* Key metrics grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.semitonesLabel}</div>
                        <div className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                          {intervalResult.semitones}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {t.signedLabel(intervalResult.signedSemitones)}
                        </div>
                      </div>

                      <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.degreeLabel} / {t.qualityLabel}</div>
                        <div className="text-lg font-bold text-gray-900 dark:text-white">
                          {t.qualities[intervalResult.quality]} {intervalResult.degree}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {t.directions[intervalResult.direction]}
                        </div>
                      </div>

                      <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.equalRatioLabel}</div>
                        <div className="text-base font-bold font-mono text-gray-900 dark:text-white">
                          {formatRatio(intervalResult.equalRatio)}
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {t.justRatioLabel}: {intervalResult.justRatio ?? '—'}
                        </div>
                      </div>

                      <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3">
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.centsLabel}</div>
                        <div className="text-lg font-bold font-mono text-gray-900 dark:text-white">
                          {intervalResult.cents}¢
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400">
                          {intervalResult.lowNote.displayName} → {intervalResult.highNote.displayName}
                        </div>
                      </div>
                    </div>

                    {/* Inversion card */}
                    <div className="rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                          {t.inversionLabel} · <span className="font-normal opacity-80">{t.inversionComplement}</span>
                        </div>
                        <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                          <span className="text-base font-bold text-gray-900 dark:text-white">
                            {getIntervalText(intervalResult.inversion.semitones).name}
                          </span>
                          <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                            {intervalResult.inversion.shortName} · {intervalResult.inversion.semitones} st
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handlePlayInversion}
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-gray-900 px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                        >
                          <Play className="w-3 h-3" />
                          {t.playInversion}
                        </button>
                        <button
                          type="button"
                          onClick={handleApplyInversion}
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1.5 text-xs font-medium text-white"
                        >
                          {t.applyInversion}
                        </button>
                      </div>
                    </div>

                    {/* Hearing feel & public domain melody hint */}
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 p-3.5 flex flex-col gap-1.5 text-xs">
                      <div>
                        <span className="font-semibold text-gray-700 dark:text-gray-200">{t.hearingLabel}：</span>
                        <span className="text-gray-600 dark:text-gray-300">
                          {getIntervalText(intervalResult.semitones).feel}
                        </span>
                      </div>
                      {getIntervalText(intervalResult.semitones).hint && (
                        <div>
                          <span className="font-semibold text-gray-700 dark:text-gray-200">
                            {t.melodyHintLabel}：
                          </span>
                          <span className="text-gray-600 dark:text-gray-300">
                            {getIntervalText(intervalResult.semitones).hint}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Interactive 3-Octave Piano Keyboard */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">{t.keyboardHint}</span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-gray-500 dark:text-gray-400">{t.keyboardSlotLabel}:</span>
                  <div className="inline-flex rounded-md border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setActiveSlot('a')}
                      className={`px-2.5 py-1 font-medium ${
                        activeSlot === 'a'
                          ? 'bg-brand-600 text-white'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {t.keyboardSlotA}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlot('b')}
                      className={`px-2.5 py-1 font-medium ${
                        activeSlot === 'b'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {t.keyboardSlotB}
                    </button>
                  </div>
                </div>
              </div>
              {renderPiano(noteAMidi, noteBMidi, true)}
            </div>

            {/* Interval Reference Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">{t.chartTitle}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{t.chartHint}</p>
                </div>
                <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1 text-xs">
                  {(['simple', 'compound', 'all'] as TableFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTableFilter(f)}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        tableFilter === f
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {f === 'simple' ? t.filterSimple : f === 'compound' ? t.filterCompound : t.filterAll}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{t.colSymbol}</th>
                      <th className="py-2 pr-3 font-medium">{t.colName}</th>
                      <th className="py-2 pr-3 font-medium">{t.colSemitones}</th>
                      <th className="py-2 pr-3 font-medium">{t.colInversion}</th>
                      <th className="py-2 pr-3 font-medium">{t.colRatio}</th>
                      <th className="py-2 pr-3 font-medium">{t.colConsonance}</th>
                      <th className="py-2 pr-3 font-medium">{t.colFeel}</th>
                      <th className="py-2 text-right font-medium">{t.colAudition}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {displayedTableEntries.map((entry: IntervalTableEntry) => {
                      const meta = getIntervalText(entry.semitones)
                      const isCurrent = intervalResult?.semitones === entry.semitones
                      return (
                        <tr
                          key={entry.id}
                          onClick={() => handleApplyIntervalFromA(entry.semitones)}
                          className={`cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-brand-50/70 dark:bg-brand-950/30'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                          }`}
                        >
                          <td className="py-2 pr-3 font-mono font-semibold text-brand-700 dark:text-brand-300 whitespace-nowrap">
                            {entry.shortName}
                          </td>
                          <td className="py-2 pr-3 font-medium text-gray-900 dark:text-white whitespace-nowrap">
                            {meta.name}
                          </td>
                          <td className="py-2 pr-3 font-mono text-gray-700 dark:text-gray-300">
                            {entry.semitones}
                          </td>
                          <td className="py-2 pr-3 font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {entry.inversionShortName} ({entry.inversionSemitones})
                          </td>
                          <td className="py-2 pr-3 font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                            {formatRatio(entry.equalRatio)} / {entry.justRatio}
                          </td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${getConsonanceBadgeClass(
                                entry.consonance
                              )}`}
                            >
                              {t.consonances[entry.consonance]}
                            </span>
                          </td>
                          <td className="py-2 pr-3 text-gray-600 dark:text-gray-300 min-w-[180px]">
                            <div>{meta.feel}</div>
                            {meta.hint && (
                              <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                                {meta.hint}
                              </div>
                            )}
                          </td>
                          <td
                            className="py-2 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleApplyIntervalFromA(entry.semitones)}
                                className="rounded border border-gray-200 dark:border-gray-700 px-1.5 py-1 text-[10px] font-medium hover:bg-brand-50 dark:hover:bg-brand-950/40"
                                title={t.playMelodic}
                              >
                                →
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const up = transposeBySemitones(noteAMidi, entry.semitones, 'ascending', {
                                    minMidi: DEFAULT_PIANO_START_MIDI,
                                    maxMidi: DEFAULT_PIANO_END_MIDI,
                                  })
                                  if (up) {
                                    setNoteBMidi(up.midi)
                                    playInterval(noteAMidi, up.midi, 'harmonic')
                                  } else {
                                    const down = transposeBySemitones(noteAMidi, entry.semitones, 'descending', {
                                      minMidi: DEFAULT_PIANO_START_MIDI,
                                      maxMidi: DEFAULT_PIANO_END_MIDI,
                                    })
                                    if (down) {
                                      setNoteBMidi(down.midi)
                                      playInterval(noteAMidi, down.midi, 'harmonic')
                                    }
                                  }
                                }}
                                className="rounded border border-gray-200 dark:border-gray-700 px-1.5 py-1 text-[10px] font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                title={t.playHarmonic}
                              >
                                ∥
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* ---------- Ear Training Quiz Tab ---------- */
          <div className="flex flex-col gap-5">
            <div className="text-xs text-gray-500 dark:text-gray-400 px-1">{t.quizMemoryNote}</div>

            {/* Settings card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">{t.presetLabel}</span>
                  <select
                    value={presetId}
                    onChange={(e) => handleSelectPreset(e.target.value as QuizPresetId)}
                    className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-gray-800 dark:text-gray-200"
                  >
                    {QUIZ_PRESETS.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {t.presets[preset.id]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">{t.quizDirLabel}</span>
                  <select
                    value={directionMode}
                    onChange={(e) => setDirectionMode(e.target.value as QuizDirectionMode)}
                    className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-gray-800 dark:text-gray-200"
                  >
                    <option value="ascending">{t.quizDirs.ascending}</option>
                    <option value="descending">{t.quizDirs.descending}</option>
                    <option value="harmonic">{t.quizDirs.harmonic}</option>
                    <option value="mixed">{t.quizDirs.mixed}</option>
                  </select>
                </label>

                <label className="flex items-center gap-1.5">
                  <span className="text-gray-500 dark:text-gray-400 font-medium">{t.optionCountLabel}</span>
                  <select
                    value={optionCount}
                    onChange={(e) => setOptionCount(Number(e.target.value))}
                    className="rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2.5 py-1.5 text-gray-800 dark:text-gray-200"
                  >
                    <option value={4}>4</option>
                    <option value={6}>6</option>
                    <option value={0}>{t.optionAll}</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700 dark:text-gray-300" title={t.fixedRootHint}>
                  <input
                    type="checkbox"
                    checked={fixedRootC4}
                    onChange={(e) => setFixedRootC4(e.target.checked)}
                    className="accent-brand-600 rounded"
                  />
                  {t.fixedRootLabel}
                </label>

                <button
                  type="button"
                  onClick={() => setShowCustomPool((v) => !v)}
                  className="ml-auto rounded-md border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  {t.customPoolToggle} ({activePool.length})
                </button>
              </div>

              {showCustomPool && (
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-2">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">{t.customPoolHint}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {INTERVAL_TABLE.map((entry) => {
                      const checked = activePool.includes(entry.semitones)
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => handleTogglePoolSemitone(entry.semitones)}
                          className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                            checked
                              ? 'bg-brand-600 text-white border-brand-600'
                              : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700'
                          }`}
                        >
                          {entry.primarySymbol} {getIntervalText(entry.semitones).name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Scoreboard */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 text-center">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.scoreTotal}</div>
                <div className="text-xl font-bold font-mono text-gray-900 dark:text-white">{score.total}</div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 text-center">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.scoreCorrect}</div>
                <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{score.correct}</div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 text-center">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.scoreAccuracy}</div>
                <div className="text-xl font-bold font-mono text-brand-600 dark:text-brand-400">{accuracyPct}%</div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 text-center">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.scoreStreak}</div>
                <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400">{score.streak}</div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 text-center">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{t.scoreBestStreak}</div>
                <div className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">{score.bestStreak}</div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setScore(createEmptyQuizScore())
                    setHistory([])
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.resetScore}
                </button>
              </div>
            </div>

            {/* Active Question Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm flex flex-col gap-4">
              {!canStartQuiz ? (
                <div className="text-sm text-amber-700 dark:text-amber-300">{t.poolTooSmall}</div>
              ) : !currentQuestion ? (
                <div className="flex flex-col items-center gap-3 py-6">
                  <button
                    type="button"
                    onClick={() => startNewQuestion(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-semibold"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {t.startQuiz}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Q#{currentQuestion.id} · {t.quizDirs[currentQuestion.direction]}
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white mt-0.5">
                        {t.quizPrompt}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => replayCurrentQuestion()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white px-3.5 py-2 text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {t.replayQuestion}
                      </button>
                      <button
                        type="button"
                        onClick={() => replayCurrentQuestion('melodic')}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        {t.replayMelodic}
                      </button>
                      <button
                        type="button"
                        onClick={() => replayCurrentQuestion('harmonic')}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        {t.replayHarmonic}
                      </button>
                      <button
                        type="button"
                        onClick={() => startNewQuestion(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-semibold"
                      >
                        {t.nextQuestion}
                      </button>
                    </div>
                  </div>

                  {/* Option buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const meta = getIntervalText(opt.semitones)
                      const isAnswered = selectedAnswer !== null
                      const isSelected = selectedAnswer === opt.semitones
                      const isCorrect = opt.semitones === currentQuestion.semitones

                      let cls =
                        'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-800 dark:text-gray-100 hover:border-brand-400 hover:bg-brand-50/40 dark:hover:bg-brand-950/30'
                      if (isAnswered) {
                        if (isCorrect) {
                          cls =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                        } else if (isSelected) {
                          cls =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                        } else {
                          cls = 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900 text-gray-400'
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleAnswer(opt.semitones)}
                          className={`rounded-xl border-2 p-3 text-left transition-all flex flex-col gap-0.5 ${cls}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold">{opt.shortName}</span>
                            {idx < 9 && (
                              <span className="text-[10px] font-mono opacity-60">[{idx + 1}]</span>
                            )}
                          </div>
                          <span className="text-sm font-semibold">{meta.name}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Feedback */}
                  {selectedAnswer !== null && (() => {
                    const correct = selectedAnswer === currentQuestion.semitones
                    const expectedMeta = getIntervalText(currentQuestion.semitones)
                    const rootInfo = midiToNoteInfo(currentQuestion.rootMidi, spelling, a4Hz)
                    const targetInfo = midiToNoteInfo(currentQuestion.targetMidi, spelling, a4Hz)
                    return (
                      <div
                        className={`rounded-xl border p-4 flex flex-col gap-3 ${
                          correct
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                            : 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          {correct ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                          )}
                          <span className={correct ? 'text-emerald-800 dark:text-emerald-200' : 'text-rose-800 dark:text-rose-200'}>
                            {correct
                              ? t.answerCorrect
                              : t.answerWrong(`${expectedMeta.name} (${currentQuestion.interval.shortName})`)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-700 dark:text-gray-300">
                          <span>
                            <strong>{t.revealedNotesLabel}:</strong>{' '}
                            {rootInfo?.displayName} → {targetInfo?.displayName} ({currentQuestion.semitones} st)
                          </span>
                          <span>
                            <strong>{t.inversionLabel}:</strong>{' '}
                            {getIntervalText(currentQuestion.interval.inversionSemitones).name} (
                            {currentQuestion.interval.inversionShortName})
                          </span>
                          <span>
                            <strong>{t.hearingLabel}:</strong> {expectedMeta.feel}
                          </span>
                        </div>
                        {renderPiano(currentQuestion.rootMidi, currentQuestion.targetMidi, false, true)}
                      </div>
                    )
                  })()}

                  <div className="text-[11px] text-gray-400 dark:text-gray-500">{t.quizShortcutsHint}</div>
                </>
              )}
            </div>

            {/* Session History */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{t.historyTitle}</h3>
              {history.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400">{t.historyEmpty}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400">
                        <th className="py-1.5 pr-3">{t.colQNum}</th>
                        <th className="py-1.5 pr-3">{t.colExpected}</th>
                        <th className="py-1.5 pr-3">{t.colYourAnswer}</th>
                        <th className="py-1.5 pr-3">{t.colNotes}</th>
                        <th className="py-1.5 pr-3">{t.colResult}</th>
                        <th className="py-1.5 text-right">{t.colAudition}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {history.map((item) => {
                        const rNote = midiToNoteInfo(item.question.rootMidi, spelling, a4Hz)
                        const tNote = midiToNoteInfo(item.question.targetMidi, spelling, a4Hz)
                        const pickedEntry = getIntervalBySemitones(item.selectedSemitones)
                        return (
                          <tr key={item.id}>
                            <td className="py-1.5 pr-3 font-mono text-gray-500">#{item.id}</td>
                            <td className="py-1.5 pr-3 font-medium text-gray-900 dark:text-white">
                              {getIntervalText(item.question.semitones).name} ({item.question.interval.shortName})
                            </td>
                            <td className="py-1.5 pr-3 text-gray-600 dark:text-gray-300">
                              {getIntervalText(item.selectedSemitones).name} ({pickedEntry?.shortName ?? '—'})
                            </td>
                            <td className="py-1.5 pr-3 font-mono text-gray-600 dark:text-gray-400">
                              {rNote?.displayName} → {tNote?.displayName}
                            </td>
                            <td className="py-1.5 pr-3">
                              {item.correct ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">✓</span>
                              ) : (
                                <span className="text-rose-600 dark:text-rose-400 font-semibold">✗</span>
                              )}
                            </td>
                            <td className="py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  playInterval(
                                    item.question.rootMidi,
                                    item.question.targetMidi,
                                    item.question.direction === 'harmonic' ? 'harmonic' : 'melodic'
                                  )
                                }
                                className="rounded border border-gray-200 dark:border-gray-700 px-2 py-0.5 text-[10px] hover:bg-gray-50 dark:hover:bg-gray-800"
                              >
                                {t.replayBtn}
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
