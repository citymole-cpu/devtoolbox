import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_TARGET_ROUNDS,
  calculateReactionStats,
  classifyReactionTime,
  createInitialSession,
  formatMs,
  formatReactionSummary,
  getRandomWaitDelayMs,
  handleReactionTrigger,
  isSetComplete,
  markReady,
  resetSession,
  type ReactionRatingKey,
  type ReactionSessionState,
} from '../../lib/reactionTimeTest'
import {
  AlertCircle,
  Award,
  BarChart3,
  Clock,
  Eye,
  Info,
  Keyboard,
  RotateCcw,
  ShieldCheck,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react'

interface RatingCopy {
  label: string
  range: string
  comment: string
  badgeClass: string
  dotClass: string
}

interface PerceptionLocale {
  tabReaction: string
  tabColorblind: string
  idleTitle: string
  idleDesc: string
  idleAction: string
  waitingTitle: string
  waitingDesc: string
  readyTitle: string
  readyDesc: string
  earlyTitle: string
  earlyDesc: string
  resultRoundLabel: string
  resultSetCompleteTitle: string
  resultNextRoundHint: string
  resultNewSetHint: string
  roundProgress: (current: number, total: number) => string
  resetButton: string
  copyResultsLabel: string
  copySummaryTitle: string
  roundsTitle: string
  roundItemLabel: (index: number) => string
  emptyRoundText: string
  noRoundsHint: string
  statsTitle: string
  bestLabel: string
  worstLabel: string
  averageLabel: string
  medianLabel: string
  ratingLabel: string
  earlyClicksLabel: string
  spreadLabel: string
  ratingScaleTitle: string
  disclaimerTitle: string
  disclaimerBody: string
  privacyNote: string
  keyboardHint: string
  ratings: Record<ReactionRatingKey, RatingCopy>
  // Colorblind tab
  cbPlateLabel: (id: number, type: string) => string
  cbInputLabel: string
  cbPlaceholder: string
  cbAnswerPrefix: string
  cbSubmit: string
  cbReset: string
  cbScoreTitle: (correct: number, total: number) => string
  cbAllCorrect: string
  cbSomeMissed: string
  cbDisclaimer: string
  cbPlates: { id: number; expected: string; type: string; desc: string }[]
}

const LOCALES: Record<Language, PerceptionLocale> = {
  'zh-CN': {
    tabReaction: '反应速度测试 (Reaction Time)',
    tabColorblind: '色盲与色弱自测 (Color Blindness)',
    idleTitle: '点击或按空格键开始测试',
    idleDesc: '屏幕变为绿色后请立即点击（支持鼠标、触控与空格键）。每组共 5 轮，随机等待 1.5–5 秒。',
    idleAction: '点击此处开始',
    waitingTitle: '保持等待… 等待变绿',
    waitingDesc: '千万不要提前点击，提前点击会判定为抢跑',
    readyTitle: '就是现在！',
    readyDesc: '立即点击屏幕或按空格键',
    earlyTitle: '点早了！还没变绿',
    earlyDesc: '本次不计入成绩，点击或按空格键重新开始本轮',
    resultRoundLabel: '本轮反应时间',
    resultSetCompleteTitle: '已完成 5 轮测试！',
    resultNextRoundHint: '点击或按空格键开始下一轮',
    resultNewSetHint: '点击或按空格键开始新的一组（5 轮）',
    roundProgress: (current, total) => `进度：${current} / ${total} 轮`,
    resetButton: '重置',
    copyResultsLabel: '复制成绩',
    copySummaryTitle: 'DevToolBox 反应速度测试成绩',
    roundsTitle: '轮次记录',
    roundItemLabel: (index) => `第 ${index} 轮`,
    emptyRoundText: '待测',
    noRoundsHint: '完成第一轮后这里会显示每轮毫秒记录',
    statsTitle: '统计结果',
    bestLabel: '最快',
    worstLabel: '最慢',
    averageLabel: '平均值',
    medianLabel: '中位数',
    ratingLabel: '综合评级',
    earlyClicksLabel: '抢跑次数',
    spreadLabel: '波动范围',
    ratingScaleTitle: '评级参考区间',
    disclaimerTitle: '测试说明与免责声明',
    disclaimerBody:
      '本测试结果仅供娱乐参考，并非医学或专业电竞评测。实际读数会受显示器刷新率、系统合成延迟、浏览器事件循环及鼠标/触控/键盘硬件延迟影响（通常存在约 20–60 ms 额外开销）。',
    privacyNote: '纯前端本地运行 · 零网络请求 · 成绩不上传不保存',
    keyboardHint: '支持空格键快速触发（输入框聚焦时不拦截）',
    ratings: {
      'very-fast': {
        label: '极快',
        range: '< 180 ms',
        comment: '反应极为敏锐，接近高频玩家水平',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        dotClass: 'bg-emerald-500',
      },
      fast: {
        label: '快',
        range: '180–230 ms',
        comment: '表现出色，反应速度高于常见均值',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        dotClass: 'bg-blue-500',
      },
      average: {
        label: '平均',
        range: '231–300 ms',
        comment: '处于健康成年人常见反应区间',
        badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        dotClass: 'bg-amber-500',
      },
      slow: {
        label: '偏慢',
        range: '> 300 ms',
        comment: '可能受设备延迟或疲劳影响，可休息后再试',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        dotClass: 'bg-rose-500',
      },
    },
    cbPlateLabel: (id, type) => `图卡 #${id}（${type}）`,
    cbInputLabel: '你看到的数字是？',
    cbPlaceholder: '看不清请留空...',
    cbAnswerPrefix: '参考答案',
    cbSubmit: '提交答案并查看评估',
    cbReset: '重置图卡',
    cbScoreTitle: (correct, total) => `正确率：${correct} / ${total}`,
    cbAllCorrect: '全部答对，未见明显辨识异常。',
    cbSomeMissed: '部分图卡未准确辨识，建议在自然光线下复测或咨询专业眼科医生。',
    cbDisclaimer: '注：简化假同色图卡仅作趣味自测，屏幕色差与亮度会影响结果，不构成医疗诊断依据。',
    cbPlates: [
      { id: 1, expected: '74', type: '红绿视敏度', desc: '常见辨识结果为“74”，红绿色觉异常者可能看成“21”或难以辨认。' },
      { id: 2, expected: '6', type: '色弱甄别', desc: '正常辨识为“6”，色觉较弱者可能难以从底色中分辨。' },
      { id: 3, expected: '29', type: '红绿色盲', desc: '常见辨识结果为“29”，红绿色盲者可能误读为“70”。' },
    ],
  },
  'en-US': {
    tabReaction: 'Reaction Time Test',
    tabColorblind: 'Color Blindness Test',
    idleTitle: 'Click or Press Space to Start',
    idleDesc: 'Click as soon as the panel turns green (mouse, touch, or Space bar). 5 rounds per set with a random 1.5–5s delay.',
    idleAction: 'Click anywhere in this area',
    waitingTitle: 'Wait for green...',
    waitingDesc: 'Do not click yet — early clicks count as a false start',
    readyTitle: 'CLICK NOW!',
    readyDesc: 'Click or press Space immediately',
    earlyTitle: 'Too soon!',
    earlyDesc: 'That attempt was not recorded. Click or press Space to retry this round.',
    resultRoundLabel: 'Reaction Time',
    resultSetCompleteTitle: '5-Round Set Complete!',
    resultNextRoundHint: 'Click or press Space for the next round',
    resultNewSetHint: 'Click or press Space to start a new 5-round set',
    roundProgress: (current, total) => `Progress: ${current} / ${total} rounds`,
    resetButton: 'Reset',
    copyResultsLabel: 'Copy Results',
    copySummaryTitle: 'DevToolBox Reaction Time Test Results',
    roundsTitle: 'Round History',
    roundItemLabel: (index) => `Round ${index}`,
    emptyRoundText: 'Pending',
    noRoundsHint: 'Your millisecond times will appear here after round 1',
    statsTitle: 'Statistics',
    bestLabel: 'Best',
    worstLabel: 'Worst',
    averageLabel: 'Average',
    medianLabel: 'Median',
    ratingLabel: 'Rating',
    earlyClicksLabel: 'Too Early',
    spreadLabel: 'Spread',
    ratingScaleTitle: 'Rating Reference',
    disclaimerTitle: 'About & Disclaimer',
    disclaimerBody:
      'For entertainment and self-reference only — not a medical or professional esports benchmark. Readings include monitor refresh rate, browser event-loop, OS compositor, and input-device latency (typically ~20–60 ms overhead).',
    privacyNote: '100% local in browser · Zero network requests · Nothing saved or uploaded',
    keyboardHint: 'Space bar triggers immediately (ignored when typing in inputs)',
    ratings: {
      'very-fast': {
        label: 'Very Fast',
        range: '< 180 ms',
        comment: 'Sharp reflexes, close to competitive gaming speeds',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        dotClass: 'bg-emerald-500',
      },
      fast: {
        label: 'Fast',
        range: '180–230 ms',
        comment: 'Quick reaction time, faster than typical averages',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        dotClass: 'bg-blue-500',
      },
      average: {
        label: 'Average',
        range: '231–300 ms',
        comment: 'Within the normal visual reaction range for adults',
        badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        dotClass: 'bg-amber-500',
      },
      slow: {
        label: 'Slow',
        range: '> 300 ms',
        comment: 'May reflect fatigue or device latency — try again after a break',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        dotClass: 'bg-rose-500',
      },
    },
    cbPlateLabel: (id, type) => `Plate #${id} (${type})`,
    cbInputLabel: 'What number do you see?',
    cbPlaceholder: 'Leave blank if unclear...',
    cbAnswerPrefix: 'Expected',
    cbSubmit: 'Check Answers',
    cbReset: 'Reset Plates',
    cbScoreTitle: (correct, total) => `Score: ${correct} / ${total}`,
    cbAllCorrect: 'All plates identified correctly.',
    cbSomeMissed: 'Some plates were missed. Consider retesting in natural light or consulting an eye-care specialist.',
    cbDisclaimer: 'Note: Simplified plates are for casual self-checking only. Display calibration affects appearance and this is not a medical diagnosis.',
    cbPlates: [
      { id: 1, expected: '74', type: 'Red-Green Acuity', desc: 'Commonly read as "74". Red-green deficiency may perceive "21" or nothing.' },
      { id: 2, expected: '6', type: 'Color Weakness', desc: 'Typically seen as "6". Harder to separate when color sensitivity is reduced.' },
      { id: 3, expected: '29', type: 'Red-Green Vision', desc: 'Commonly read as "29". Red-green color blindness may perceive "70".' },
    ],
  },
  'ja-JP': {
    tabReaction: '反応速度テスト (Reaction Time)',
    tabColorblind: '色覚・色盲セルフテスト',
    idleTitle: 'クリックまたはスペースキーで開始',
    idleDesc: '画面が緑に変わった瞬間にクリックしてください（マウス・タッチ・スペースキー対応）。5回1セット、待機時間は1.5〜5秒のランダムです。',
    idleAction: 'ここをクリックしてスタート',
    waitingTitle: '緑になるまでお待ちください…',
    waitingDesc: '先にクリックするとフライング判定になります',
    readyTitle: '今すぐクリック！',
    readyDesc: '画面をクリック、またはスペースキーを押してください',
    earlyTitle: '早すぎます！まだ緑ではありません',
    earlyDesc: 'この回は記録されません。クリックまたはスペースキーでやり直してください',
    resultRoundLabel: '今回の反応時間',
    resultSetCompleteTitle: '5回セット完了！',
    resultNextRoundHint: 'クリックまたはスペースキーで次のラウンドへ',
    resultNewSetHint: 'クリックまたはスペースキーで新しい5回セットを開始',
    roundProgress: (current, total) => `進捗：${current} / ${total} 回`,
    resetButton: 'リセット',
    copyResultsLabel: '結果をコピー',
    copySummaryTitle: 'DevToolBox 反応速度テスト結果',
    roundsTitle: 'ラウンド記録',
    roundItemLabel: (index) => `第 ${index} 回`,
    emptyRoundText: '未測定',
    noRoundsHint: '1回目を完了すると各回のミリ秒記録が表示されます',
    statsTitle: '統計結果',
    bestLabel: '最速',
    worstLabel: '最遅',
    averageLabel: '平均',
    medianLabel: '中央値',
    ratingLabel: '総合評価',
    earlyClicksLabel: 'フライング',
    spreadLabel: 'ばらつき',
    ratingScaleTitle: '評価の目安',
    disclaimerTitle: '測定について・免責事項',
    disclaimerBody:
      '本テストは娯楽・参考目的であり、医学的・競技的な公式測定ではありません。モニターのリフレッシュレート、ブラウザ処理、OS描画、入力デバイスの遅延（通常約 20〜60 ms）が結果に含まれます。',
    privacyNote: 'ブラウザ内で完結 · 通信なし · 記録は保存・送信されません',
    keyboardHint: 'スペースキーで即座に反応できます（入力欄フォーカス時は無効）',
    ratings: {
      'very-fast': {
        label: '超高速',
        range: '< 180 ms',
        comment: '非常に鋭い反射速度です',
        badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        dotClass: 'bg-emerald-500',
      },
      fast: {
        label: '速い',
        range: '180–230 ms',
        comment: '一般的な平均より速い優れた反応です',
        badgeClass: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        dotClass: 'bg-blue-500',
      },
      average: {
        label: '平均',
        range: '231–300 ms',
        comment: '健康な成人の一般的な範囲内です',
        badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        dotClass: 'bg-amber-500',
      },
      slow: {
        label: 'やや遅め',
        range: '> 300 ms',
        comment: '疲労やデバイス遅延の影響かもしれません。休憩後に再挑戦してみてください',
        badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        dotClass: 'bg-rose-500',
      },
    },
    cbPlateLabel: (id, type) => `プレート #${id}（${type}）`,
    cbInputLabel: '見える数字は？',
    cbPlaceholder: '分からない場合は空欄...',
    cbAnswerPrefix: '正解',
    cbSubmit: '判定結果を見る',
    cbReset: 'リセット',
    cbScoreTitle: (correct, total) => `正答数：${correct} / ${total}`,
    cbAllCorrect: '全問正解です。顕著な判別異常は見られませんでした。',
    cbSomeMissed: '一部のプレートで判別できませんでした。自然光の下で再確認するか、眼科専門医へご相談ください。',
    cbDisclaimer: '注：簡易プレートは娯楽的なセルフチェック用です。画面の色設定に左右され、医療診断ではありません。',
    cbPlates: [
      { id: 1, expected: '74', type: '赤緑視認性', desc: '一般的には「74」に見えます。赤緑色覚異常では「21」や判読困難になることがあります。' },
      { id: 2, expected: '6', type: '色弱チェック', desc: '通常は「6」と識別できます。色覚感度が低いと見分けにくい場合があります。' },
      { id: 3, expected: '29', type: '赤緑色覚', desc: '一般的には「29」に見えます。赤緑色覚異常では「70」と誤読することがあります。' },
    ],
  },
}

const RATING_ORDER: ReactionRatingKey[] = ['very-fast', 'fast', 'average', 'slow']

const PLATE_SVGS: Record<number, React.ReactNode> = {
  1: (
    <svg viewBox="0 0 160 160" className="w-40 h-40 rounded-full shadow-inner bg-amber-50">
      <circle cx="80" cy="80" r="75" fill="#fde68a" />
      <circle cx="50" cy="60" r="14" fill="#a7f3d0" />
      <circle cx="65" cy="50" r="12" fill="#6ee7b7" />
      <circle cx="80" cy="70" r="16" fill="#f87171" />
      <circle cx="110" cy="80" r="14" fill="#ef4444" />
      <text x="80" y="95" textAnchor="middle" fill="#dc2626" fontSize="48" fontWeight="bold" fontFamily="sans-serif">
        74
      </text>
    </svg>
  ),
  2: (
    <svg viewBox="0 0 160 160" className="w-40 h-40 rounded-full shadow-inner bg-emerald-50">
      <circle cx="80" cy="80" r="75" fill="#d1fae5" />
      <circle cx="45" cy="85" r="15" fill="#fcd34d" />
      <circle cx="115" cy="60" r="16" fill="#fbbf24" />
      <text x="80" y="100" textAnchor="middle" fill="#059669" fontSize="60" fontWeight="bold" fontFamily="sans-serif">
        6
      </text>
    </svg>
  ),
  3: (
    <svg viewBox="0 0 160 160" className="w-40 h-40 rounded-full shadow-inner bg-rose-50">
      <circle cx="80" cy="80" r="75" fill="#ffe4e6" />
      <circle cx="50" cy="65" r="16" fill="#67e8f9" />
      <circle cx="120" cy="100" r="15" fill="#22d3ee" />
      <text x="80" y="95" textAnchor="middle" fill="#e11d48" fontSize="48" fontWeight="bold" fontFamily="sans-serif">
        29
      </text>
    </svg>
  ),
}

export default function PerceptionLab() {
  const { language } = useI18n()
  const copy = LOCALES[language] ?? LOCALES['zh-CN']

  const [tab, setTab] = useState<'reaction' | 'colorblind'>('reaction')
  const [session, setSession] = useState<ReactionSessionState>(() =>
    createInitialSession(DEFAULT_TARGET_ROUNDS)
  )
  const sessionRef = useRef<ReactionSessionState>(session)
  const timerRef = useRef<number | null>(null)

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const commitSession = useCallback((next: ReactionSessionState) => {
    sessionRef.current = next
    setSession(next)
  }, [])

  const scheduleReadyTimer = useCallback(
    (delayMs: number) => {
      clearPendingTimer()
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        const readyAt = performance.now()
        const current = sessionRef.current
        const next = markReady(current, readyAt)
        if (next !== current) {
          commitSession(next)
        }
      }, delayMs)
    },
    [clearPendingTimer, commitSession]
  )

  const triggerReaction = useCallback(() => {
    const now = performance.now()
    const current = sessionRef.current
    const next = handleReactionTrigger(current, now, getRandomWaitDelayMs())
    if (next === current) return

    if (current.phase === 'waiting' && next.phase !== 'waiting') {
      clearPendingTimer()
    }

    commitSession(next)

    if (next.phase === 'waiting' && next.scheduledDelayMs !== null) {
      scheduleReadyTimer(next.scheduledDelayMs)
    }
  }, [clearPendingTimer, commitSession, scheduleReadyTimer])

  const handleReset = useCallback(() => {
    clearPendingTimer()
    commitSession(resetSession(DEFAULT_TARGET_ROUNDS))
  }, [clearPendingTimer, commitSession])

  const handleTabChange = useCallback(
    (nextTab: 'reaction' | 'colorblind') => {
      if (nextTab === tab) return
      if (nextTab === 'colorblind') {
        clearPendingTimer()
        const current = sessionRef.current
        if (current.phase === 'waiting' || current.phase === 'ready') {
          commitSession({
            ...current,
            phase: current.rounds.length > 0 ? 'result' : 'idle',
            lastReactionMs: current.rounds.length > 0 ? current.rounds[current.rounds.length - 1] : null,
            readyAt: null,
            scheduledDelayMs: null,
          })
        }
      }
      setTab(nextTab)
    },
    [tab, clearPendingTimer, commitSession]
  )

  // Cleanup pending timer on unmount
  useEffect(() => {
    return () => {
      clearPendingTimer()
    }
  }, [clearPendingTimer])

  // Keyboard Spacebar support while on the reaction tab
  useEffect(() => {
    if (tab !== 'reaction') return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') return
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return

      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
        // Let focused buttons other than the reaction pad handle Space natively
        if (tag === 'BUTTON' && target.dataset.reactionPad !== 'true') {
          return
        }
      }

      event.preventDefault()
      triggerReaction()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tab, triggerReaction])

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      event.preventDefault()
      triggerReaction()
    },
    [triggerReaction]
  )

  const stats = useMemo(() => calculateReactionStats(session.rounds), [session.rounds])
  const setComplete = isSetComplete(session)
  const lastRoundRating = useMemo(
    () => (session.lastReactionMs !== null ? classifyReactionTime(session.lastReactionMs) : null),
    [session.lastReactionMs]
  )

  const summaryText = useMemo(() => {
    if (!stats) return ''
    const ratingInfo = copy.ratings[stats.rating]
    return formatReactionSummary(stats, session.rounds, session.earlyClicks, {
      title: copy.copySummaryTitle,
      roundsLabel: copy.roundsTitle,
      bestLabel: copy.bestLabel,
      worstLabel: copy.worstLabel,
      averageLabel: copy.averageLabel,
      medianLabel: copy.medianLabel,
      ratingLabel: copy.ratingLabel,
      ratingText: `${ratingInfo.label} (${ratingInfo.range})`,
      earlyClicksLabel: copy.earlyClicksLabel,
      disclaimer: copy.disclaimerBody,
    })
  }, [stats, session.rounds, session.earlyClicks, copy])

  const padClass =
    session.phase === 'idle'
      ? 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
      : session.phase === 'waiting'
      ? 'bg-rose-600'
      : session.phase === 'ready'
      ? 'bg-emerald-500 active:bg-emerald-600'
      : session.phase === 'too-early'
      ? 'bg-amber-600 hover:bg-amber-700'
      : 'bg-indigo-600 hover:bg-indigo-700'

  // Colorblind test state (preserved)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [showResult, setShowResult] = useState(false)

  const correctCount = copy.cbPlates.filter(
    (plate) => (answers[plate.id] || '').trim().toLowerCase() === plate.expected.toLowerCase()
  ).length

  const handleResetColorblind = () => {
    setAnswers({})
    setShowResult(false)
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top tab switcher */}
        <div className="bg-white dark:bg-gray-900 p-2 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleTabChange('reaction')}
            className={`px-3.5 py-2 text-sm rounded-lg font-medium border flex items-center gap-2 transition-colors ${
              tab === 'reaction'
                ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-500 text-brand-700 dark:text-brand-300'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Zap className="w-4 h-4" />
            {copy.tabReaction}
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('colorblind')}
            className={`px-3.5 py-2 text-sm rounded-lg font-medium border flex items-center gap-2 transition-colors ${
              tab === 'colorblind'
                ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-500 text-brand-700 dark:text-brand-300'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <Eye className="w-4 h-4" />
            {copy.tabColorblind}
          </button>
        </div>

        {tab === 'reaction' && (
          <div className="space-y-5">
            {/* Control & progress bar */}
            <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-200">
                  <Timer className="w-4 h-4 text-brand-500" />
                  {copy.roundProgress(session.rounds.length, session.targetRounds)}
                </span>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: session.targetRounds }).map((_, idx) => {
                    const score = session.rounds[idx]
                    const rating = score !== undefined ? classifyReactionTime(score) : null
                    return (
                      <span
                        key={idx}
                        className={`h-2.5 w-6 rounded-full transition-colors ${
                          rating ? copy.ratings[rating].dotClass : 'bg-gray-200 dark:bg-gray-700'
                        }`}
                      />
                    )
                  })}
                </div>
                {session.earlyClicks > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    {copy.earlyClicksLabel}: {session.earlyClicks}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <CopyButton text={summaryText} label={copy.copyResultsLabel} />
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {copy.resetButton}
                </button>
              </div>
            </div>

            {/* Large clickable/touchable test pad */}
            <div
              role="button"
              tabIndex={0}
              data-reaction-pad="true"
              aria-live="polite"
              onPointerDown={handlePointerDown}
              style={{ touchAction: 'manipulation' }}
              className={`w-full min-h-[300px] sm:min-h-[360px] rounded-2xl flex flex-col items-center justify-center p-8 text-white select-none cursor-pointer transition-colors duration-75 shadow-lg outline-none focus-visible:ring-4 focus-visible:ring-brand-400/60 ${padClass}`}
            >
              {session.phase === 'idle' && (
                <div className="text-center space-y-3 max-w-lg">
                  <Zap className="w-16 h-16 mx-auto opacity-95" />
                  <h2 className="text-2xl sm:text-3xl font-bold">{copy.idleTitle}</h2>
                  <p className="text-sm sm:text-base opacity-90">{copy.idleDesc}</p>
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 text-sm font-medium">
                      {copy.idleAction}
                    </span>
                  </div>
                </div>
              )}

              {session.phase === 'waiting' && (
                <div className="text-center space-y-3">
                  <Clock className="w-14 h-14 mx-auto opacity-90 animate-pulse" />
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-wide">
                    {copy.waitingTitle}
                  </h2>
                  <p className="text-sm opacity-90">{copy.waitingDesc}</p>
                </div>
              )}

              {session.phase === 'ready' && (
                <div className="text-center space-y-2">
                  <h2 className="text-4xl sm:text-5xl font-black tracking-wider">
                    {copy.readyTitle}
                  </h2>
                  <p className="text-base font-medium opacity-95">{copy.readyDesc}</p>
                </div>
              )}

              {session.phase === 'too-early' && (
                <div className="text-center space-y-3 max-w-md">
                  <AlertCircle className="w-14 h-14 mx-auto" />
                  <h2 className="text-2xl sm:text-3xl font-bold">{copy.earlyTitle}</h2>
                  <p className="text-sm opacity-95">{copy.earlyDesc}</p>
                </div>
              )}

              {session.phase === 'result' && (
                <div className="text-center space-y-3">
                  <div className="text-xs uppercase tracking-widest opacity-85">
                    {setComplete ? copy.resultSetCompleteTitle : copy.resultRoundLabel}
                  </div>
                  <div className="text-6xl sm:text-7xl font-black font-mono tabular-nums">
                    {session.lastReactionMs !== null ? `${session.lastReactionMs} ms` : '—'}
                  </div>
                  {lastRoundRating && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-sm font-medium">
                      <Award className="w-4 h-4" />
                      <span>
                        {copy.ratings[lastRoundRating].label} ({copy.ratings[lastRoundRating].range})
                      </span>
                    </div>
                  )}
                  <p className="text-sm opacity-90 pt-1">
                    {setComplete ? copy.resultNewSetHint : copy.resultNextRoundHint}
                  </p>
                </div>
              )}
            </div>

            {/* Subtle hints row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400 px-1">
              <span className="inline-flex items-center gap-1.5">
                <Keyboard className="w-3.5 h-3.5" />
                {copy.keyboardHint}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {copy.privacyNote}
              </span>
            </div>

            {/* Stats & Round History grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Statistics card */}
              <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-brand-500" />
                    {copy.statsTitle}
                  </h3>
                  {stats && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${copy.ratings[stats.rating].badgeClass}`}
                    >
                      <Trophy className="w-3 h-3" />
                      {copy.ratings[stats.rating].label}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{copy.bestLabel}</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {stats ? formatMs(stats.best) : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{copy.worstLabel}</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                      {stats ? formatMs(stats.worst) : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{copy.averageLabel}</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-brand-600 dark:text-brand-400">
                      {stats ? formatMs(stats.average) : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{copy.medianLabel}</div>
                    <div className="mt-1 text-lg font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                      {stats ? formatMs(stats.median) : '—'}
                    </div>
                  </div>
                </div>

                {stats && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-600 dark:text-gray-300 border-t border-gray-100 dark:border-gray-800">
                    <span>{copy.ratings[stats.rating].comment}</span>
                    <span className="font-mono tabular-nums text-gray-500 dark:text-gray-400">
                      {copy.spreadLabel}: {formatMs(stats.spread)}
                    </span>
                  </div>
                )}
              </div>

              {/* Round history card */}
              <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 space-y-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Timer className="w-4 h-4 text-brand-500" />
                  {copy.roundsTitle}
                </h3>

                <div className="grid grid-cols-1 gap-2">
                  {Array.from({ length: session.targetRounds }).map((_, idx) => {
                    const value = session.rounds[idx]
                    const rating = value !== undefined ? classifyReactionTime(value) : null
                    const isBest = stats !== null && value === stats.best && session.rounds.length > 1
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-800 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${
                              rating ? copy.ratings[rating].dotClass : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                          />
                          <span className="text-gray-700 dark:text-gray-300 font-medium">
                            {copy.roundItemLabel(idx + 1)}
                          </span>
                          {isBest && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                              {copy.bestLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {rating && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {copy.ratings[rating].label}
                            </span>
                          )}
                          <span className="font-mono font-bold tabular-nums text-gray-900 dark:text-gray-100 min-w-[64px] text-right">
                            {value !== undefined ? `${value} ms` : copy.emptyRoundText}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {session.rounds.length === 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">{copy.noRoundsHint}</p>
                )}
              </div>
            </div>

            {/* Rating scale & Disclaimer */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 space-y-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Award className="w-4 h-4 text-brand-500" />
                  {copy.ratingScaleTitle}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {RATING_ORDER.map((key) => {
                    const item = copy.ratings[key]
                    return (
                      <div
                        key={key}
                        className={`p-2.5 rounded-lg border text-center ${item.badgeClass}`}
                      >
                        <div className="text-xs font-bold">{item.label}</div>
                        <div className="text-[11px] font-mono mt-0.5">{item.range}</div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="bg-amber-50/70 dark:bg-amber-950/20 p-5 rounded-xl border border-amber-200/80 dark:border-amber-900/60 space-y-2">
                <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  {copy.disclaimerTitle}
                </h3>
                <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300/90">
                  {copy.disclaimerBody}
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === 'colorblind' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {copy.cbPlates.map((plate) => (
                <div
                  key={plate.id}
                  className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col items-center space-y-4"
                >
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {copy.cbPlateLabel(plate.id, plate.type)}
                  </span>

                  <div className="p-2 bg-gray-100 dark:bg-gray-800 rounded-2xl">
                    {PLATE_SVGS[plate.id]}
                  </div>

                  <div className="w-full space-y-1.5">
                    <label className="text-xs text-gray-600 dark:text-gray-400 block">
                      {copy.cbInputLabel}
                    </label>
                    <input
                      type="text"
                      value={answers[plate.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [plate.id]: e.target.value })}
                      placeholder={copy.cbPlaceholder}
                      className="w-full px-3 py-1.5 text-sm text-center font-mono bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:border-brand-500"
                    />
                  </div>

                  {showResult && (
                    <div className="text-xs text-gray-600 dark:text-gray-300 p-2.5 bg-gray-50 dark:bg-gray-800/70 rounded-lg border border-gray-100 dark:border-gray-700 text-center w-full">
                      {copy.cbAnswerPrefix}:{' '}
                      <span className="font-bold text-brand-600 dark:text-brand-400">
                        {plate.expected}
                      </span>
                      <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                        {plate.desc}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-col items-center justify-center space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowResult(true)}
                  className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
                >
                  {copy.cbSubmit}
                </button>
                <button
                  type="button"
                  onClick={handleResetColorblind}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  {copy.cbReset}
                </button>
              </div>

              {showResult && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-center max-w-md">
                  <div className="font-bold text-sm text-emerald-800 dark:text-emerald-300">
                    {copy.cbScoreTitle(correctCount, copy.cbPlates.length)}
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                    {correctCount === copy.cbPlates.length ? copy.cbAllCorrect : copy.cbSomeMissed}
                  </p>
                </div>
              )}

              <p className="text-xs text-gray-500 dark:text-gray-400 text-center max-w-xl">
                {copy.cbDisclaimer}
              </p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
