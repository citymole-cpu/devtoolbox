export type TypingContentLanguage = 'zh' | 'en'
export type TypingDurationSeconds = 60 | 180 | 300
export type TypingUiLanguage = 'zh-CN' | 'en-US' | 'ja-JP'

export interface TypingArticle {
  id: string
  language: TypingContentLanguage
  title: Record<TypingUiLanguage, string>
  content: string
}

export interface TypingHistoryStats {
  totalEntries: number
  historicalErrors: number
}

export interface TypingMetrics {
  typedChars: number
  targetChars: number
  correctChars: number
  uncorrectedErrors: number
  errorCount: number
  totalEntries: number
  accuracy: number
  wpm: number
  rawWpm: number
  cpm: number
  rawCpm: number
  speedValue: number
  speedUnit: 'WPM' | 'CPM'
  progressPercent: number
}

export type EvaluationTier = 'master' | 'fast' | 'steady' | 'practice'

export const TYPING_DURATIONS: readonly TypingDurationSeconds[] = [60, 180, 300]

export const TYPING_ARTICLES: readonly TypingArticle[] = [
  // Chinese articles (each ~130-165 Chinese characters, original prose)
  {
    id: 'zh-morning-focus',
    language: 'zh',
    title: {
      'zh-CN': '清晨的专注力',
      'en-US': 'Morning Focus',
      'ja-JP': '朝の集中力',
    },
    content:
      '清晨的城市尚未完全苏醒，窗外偶尔传来微弱的风声与远处的车鸣。泡一杯温热的清茶坐在书桌前，打开编辑器，将复杂的任务拆解成一个个清晰的小步骤。在这个信息过载的时代，能够不被弹窗和消息打扰，安静地把一件事做深做透，本身就是一种难得的能力。保持呼吸平稳，让手指跟随思考的节奏敲击键盘，你会发现效率与平静其实可以同时拥有。',
  },
  {
    id: 'zh-code-craft',
    language: 'zh',
    title: {
      'zh-CN': '代码的简洁之美',
      'en-US': 'Simplicity in Code',
      'ja-JP': 'コードの簡潔さ',
    },
    content:
      '优秀的软件往往不是由炫技般的复杂技巧堆砌而成的，而是源于对问题本质的准确理解。当你把冗余的判断去掉，为函数起一个直白而准确的名字，让每一段逻辑都只承担单一的职责，整份代码就会像一篇结构严谨的散文一样易于阅读。半年之后再次打开这个文件，哪怕已经忘记当时的上下文，依然能够在一分钟内看懂它的意图，这就是简洁设计的长期回报。',
  },
  {
    id: 'zh-keyboard-rhythm',
    language: 'zh',
    title: {
      'zh-CN': '盲打与指尖节奏',
      'en-US': 'Touch Typing Rhythm',
      'ja-JP': 'タッチタイピングのリズム',
    },
    content:
      '练习盲打就像学习一门乐器，起初总要低头确认每一个键的位置，速度很慢也容易出错。只要坚持把左右手固定在基准键位上，放慢节奏追求准确率，肌肉记忆就会在不知不觉中建立起来。比起一味追求极限速度，稳定而流畅的节奏更加重要，因为一次误触之后的退格修正，往往会打断原本连贯的思路，也会消耗掉好几秒宝贵的时间。',
  },
  {
    id: 'zh-evening-walk',
    language: 'zh',
    title: {
      'zh-CN': '傍晚的河畔散步',
      'en-US': 'Evening Walk by the River',
      'ja-JP': '夕暮れの川辺の散歩',
    },
    content:
      '工作结束后的傍晚，沿着河边的小路慢慢散步，是让大脑从高强度思考中抽离出来的好办法。夕阳把水面染成温暖的橘金色，树影在微风里轻轻摇晃，许多在屏幕前苦思冥想却始终卡住的问题，往往会在放下手机、看向前方风景的十几分钟里突然冒出新的灵感。生活需要紧张的冲刺，也同样需要一段不设目标的留白时光。',
  },
  {
    id: 'zh-reading-notes',
    language: 'zh',
    title: {
      'zh-CN': '读书与记录的习惯',
      'en-US': 'Habit of Reading and Notes',
      'ja-JP': '読書と記録の習慣',
    },
    content:
      '读过很多书却很快忘记，几乎是每个人都会遇到的困扰。其实关键不在于读得有多快，而在于合上书页之后有没有用自己的语言重新整理一遍。哪怕只是写下三五句心得，把书中的观点和自己手头的项目联系起来，知识就会从飘过的文字变成真正可用的工具。多年以后翻看这些零散的笔记，就像在与过去的自己进行一场跨越时间的对话。',
  },
  {
    id: 'zh-tool-building',
    language: 'zh',
    title: {
      'zh-CN': '打造趁手的小工具',
      'en-US': 'Crafting Handy Tools',
      'ja-JP': '使いやすい小さな道具',
    },
    content:
      '日常开发中最省时间的办法，往往不是寻找庞大复杂的平台，而是亲手打磨几件顺手的小工具。不管是批量整理文本格式、快速校验一串配置，还是在本地离线完成数据转换，只要交互足够直接、反馈足够清晰，就能把原本繁琐重复的操作变成几秒钟的小事。好的工具安静地待在手边，不制造多余噪音，只在需要的时候立刻派上用场。',
  },

  // English articles (each ~115-145 words, original ASCII prose)
  {
    id: 'en-clean-habits',
    language: 'en',
    title: {
      'zh-CN': '日常编程的好习惯',
      'en-US': 'Everyday Coding Habits',
      'ja-JP': '日々のコーディング習慣',
    },
    content:
      'Writing reliable software rarely depends on dramatic breakthroughs. Instead, it grows out of small, steady habits practiced every single day. Naming variables clearly, keeping functions focused on one job, and reading error messages carefully before guessing will save hours of frustration later. When you take an extra minute to simplify a tangled condition or write a short test for an edge case, you give your future self a calmer morning. Code reviews also become much smoother when every change has a clear purpose and predictable boundaries. Good tools help us move quickly, yet thoughtful structure is what keeps a project pleasant to maintain months after the first release.',
  },
  {
    id: 'en-typing-flow',
    language: 'en',
    title: {
      'zh-CN': '打字流畅度与思考',
      'en-US': 'Typing Flow and Clear Thinking',
      'ja-JP': 'タイピングの滑らかさと思考',
    },
    content:
      'When your fingers know where every letter lives, the keyboard disappears between your mind and the screen. You stop spending attention on finding punctuation marks and start focusing on the shape of your sentences. Accuracy always comes before speed in genuine practice. If you rush too early, your hands learn bad shortcuts that are hard to unlearn later. Slow down enough to keep your rhythm even, correct mistakes calmly, and let muscle memory build naturally over time. Consistent daily sessions of just ten minutes work far better than rare marathons. Before long, steady accuracy turns into effortless speed without feeling forced.',
  },
  {
    id: 'en-quiet-desk',
    language: 'en',
    title: {
      'zh-CN': '安静书桌与深度工作',
      'en-US': 'A Quiet Desk for Deep Work',
      'ja-JP': '静かな机と深い集中',
    },
    content:
      'A cluttered workspace often mirrors a scattered mind. Clearing away old sticky notes, closing twenty unused browser tabs, and silencing nonurgent alerts can change how an entire afternoon feels. Deep work does not require five uninterrupted hours in a cabin; even forty focused minutes with a clear goal can move a difficult problem forward. Pick one meaningful task, keep only the windows you truly need, and resist checking messages until the timer finishes. Preparing a short checklist before you start also removes hesitation between steps. By the end of the session, both the progress and the calm will feel earned.',
  },
  {
    id: 'en-debugging-mindset',
    language: 'en',
    title: {
      'zh-CN': '排查问题的耐心艺术',
      'en-US': 'The Patience of Debugging',
      'ja-JP': 'デバッグにおける忍耐力',
    },
    content:
      'Every stubborn bug carries a clue if we stay patient enough to observe what the program is actually doing rather than what we hope it does. Start by reproducing the symptom in the smallest possible case. Check assumptions one by one, verify the inputs at each boundary, and avoid changing three things at once before running the test again. Writing down what you have already ruled out prevents you from circling back to the same dead end. Often the flaw hides in a tiny detail we scrolled past twice because it looked too simple to fail. Treat debugging like detective work, and every mystery becomes a clear lesson.',
  },
  {
    id: 'en-local-first',
    language: 'en',
    title: {
      'zh-CN': '本地优先与隐私保护',
      'en-US': 'Local Tools and Data Privacy',
      'ja-JP': 'ローカル処理とプライバシー',
    },
    content:
      'Modern browsers are remarkably capable engines. Tasks that once required sending files across the internet to a distant server can now happen instantly inside a single tab on your own machine. Processing text, converting data formats, or running small checks locally brings two immediate rewards: zero network waiting time and complete control over sensitive content. Even when your connection drops on a train or in a quiet cafe, browser tools continue working smoothly without interruption. You never have to wonder where a snippet of configuration or a private draft might end up when nothing ever leaves your device. Simple, fast, and private utilities remain timeless.',
  },
  {
    id: 'en-learning-craft',
    language: 'en',
    title: {
      'zh-CN': '持续精进的复利效应',
      'en-US': 'Compounding Small Improvements',
      'ja-JP': '小さな改善の積み重ね',
    },
    content:
      'Mastery in any technical craft arrives quietly through consistent repetition. Nobody becomes fluent in a language, an editor, or a keyboard layout over a single weekend. What matters is showing up for ten or fifteen deliberate minutes whenever your schedule allows. Pay attention to the keys or patterns that trip you up most often, practice those transitions gently, and measure progress over weeks rather than minutes. Keeping a simple log of speed and accuracy helps you notice steady gains even on tired days. Small improvements may seem invisible today, yet after a few months they add up to confidence you can feel in every line you write.',
  },
]

export function getArticlesByLanguage(language: TypingContentLanguage): TypingArticle[] {
  return TYPING_ARTICLES.filter(article => article.language === language)
}

export function pickRandomArticle(
  language: TypingContentLanguage,
  excludeId?: string,
  randomFn: () => number = Math.random
): TypingArticle {
  const pool = getArticlesByLanguage(language)
  const candidates = excludeId && pool.length > 1
    ? pool.filter(article => article.id !== excludeId)
    : pool
  const index = Math.min(
    candidates.length - 1,
    Math.max(0, Math.floor(randomFn() * candidates.length))
  )
  return candidates[index]
}

export function countArticleWords(content: string, language: TypingContentLanguage): number {
  if (language === 'zh') {
    return Array.from(content).length
  }
  const trimmed = content.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

/**
 * Compute typing deltas between previous typed text and newly entered typed text
 * so that mistakes fixed later via backspace remain recorded in historical statistics.
 */
export function updateTypingHistory(
  prevTyped: string,
  nextTyped: string,
  target: string,
  prevHistory: TypingHistoryStats
): TypingHistoryStats {
  if (nextTyped.length <= prevTyped.length) {
    return prevHistory
  }

  let addedEntries = 0
  let addedErrors = 0
  const maxCheck = Math.min(nextTyped.length, target.length)
  for (let i = prevTyped.length; i < maxCheck; i++) {
    addedEntries += 1
    if (nextTyped[i] !== target[i]) {
      addedErrors += 1
    }
  }

  return {
    totalEntries: prevHistory.totalEntries + addedEntries,
    historicalErrors: prevHistory.historicalErrors + addedErrors,
  }
}

export function evaluateTyping(
  target: string,
  typed: string,
  elapsedSeconds: number,
  language: TypingContentLanguage,
  history?: TypingHistoryStats
): TypingMetrics {
  const targetChars = target.length
  const clampedTyped = typed.slice(0, targetChars)
  const typedChars = clampedTyped.length

  let correctChars = 0
  let uncorrectedErrors = 0
  for (let i = 0; i < typedChars; i++) {
    if (clampedTyped[i] === target[i]) {
      correctChars += 1
    } else {
      uncorrectedErrors += 1
    }
  }

  const totalEntries = history
    ? Math.max(typedChars, history.totalEntries)
    : typedChars
  const errorCount = history
    ? Math.max(uncorrectedErrors, history.historicalErrors)
    : uncorrectedErrors

  const accuracy =
    totalEntries === 0
      ? 100
      : Math.max(
          0,
          Math.min(100, Math.round(((totalEntries - errorCount) / totalEntries) * 1000) / 10)
        )

  const minutes = elapsedSeconds > 0 ? elapsedSeconds / 60 : 0
  const wpm = minutes > 0 ? Math.round(correctChars / 5 / minutes) : 0
  const rawWpm = minutes > 0 ? Math.round(typedChars / 5 / minutes) : 0
  const cpm = minutes > 0 ? Math.round(correctChars / minutes) : 0
  const rawCpm = minutes > 0 ? Math.round(typedChars / minutes) : 0

  const speedValue = language === 'en' ? wpm : cpm
  const speedUnit: 'WPM' | 'CPM' = language === 'en' ? 'WPM' : 'CPM'
  const progressPercent =
    targetChars > 0 ? Math.min(100, Math.round((typedChars / targetChars) * 1000) / 10) : 0

  return {
    typedChars,
    targetChars,
    correctChars,
    uncorrectedErrors,
    errorCount,
    totalEntries,
    accuracy,
    wpm,
    rawWpm,
    cpm,
    rawCpm,
    speedValue,
    speedUnit,
    progressPercent,
  }
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function getEvaluationTier(
  metrics: TypingMetrics,
  language: TypingContentLanguage
): EvaluationTier {
  if (language === 'en') {
    if (metrics.wpm >= 70 && metrics.accuracy >= 96) return 'master'
    if (metrics.wpm >= 45 && metrics.accuracy >= 92) return 'fast'
    if (metrics.wpm >= 25 && metrics.accuracy >= 85) return 'steady'
    return 'practice'
  }
  if (metrics.cpm >= 90 && metrics.accuracy >= 96) return 'master'
  if (metrics.cpm >= 55 && metrics.accuracy >= 92) return 'fast'
  if (metrics.cpm >= 30 && metrics.accuracy >= 85) return 'steady'
  return 'practice'
}

export function getEvaluationComment(
  metrics: TypingMetrics,
  contentLang: TypingContentLanguage,
  uiLang: TypingUiLanguage
): string {
  const tier = getEvaluationTier(metrics, contentLang)
  const comments: Record<TypingUiLanguage, Record<EvaluationTier, string>> = {
    'zh-CN': {
      master: '指尖如飞且零失误般稳定，你的盲打节奏已经达到专业水准！',
      fast: '速度流畅、准确率出色，继续保持这份稳定的输入节奏！',
      steady: '表现稳健，先把准确率稳在 95% 以上，速度自然会跟着提升。',
      practice: '不错的开始！放慢一点节奏先保证少出错，肌肉记忆会越练越快。',
    },
    'en-US': {
      master: 'Blazing speed and razor-sharp accuracy — truly effortless touch typing!',
      fast: 'Smooth rhythm and strong accuracy. Keep building on this solid momentum!',
      steady: 'Steady pace! Focus on pushing accuracy above 95% and speed will follow.',
      practice: 'Good warm-up! Slow down slightly to build clean muscle memory first.',
    },
    'ja-JP': {
      master: '圧倒的なスピードと正確なタッチ！プロ並みの入力リズムです。',
      fast: 'スムーズなテンポと高い正確率です。この調子でさらに伸ばしましょう！',
      steady: '安定した入力です。正確率 95% 以上を意識すると速度も自然に上がります。',
      practice: '良いスタートです！まずは正確さを意識して指の動きを定着させましょう。',
    },
  }
  return comments[uiLang][tier]
}

export function buildTypingSummaryText(params: {
  articleTitle: string
  contentLanguage: TypingContentLanguage
  durationSeconds: TypingDurationSeconds
  elapsedSeconds: number
  metrics: TypingMetrics
  comment: string
  uiLang: TypingUiLanguage
}): string {
  const {
    articleTitle,
    contentLanguage,
    durationSeconds,
    elapsedSeconds,
    metrics,
    comment,
    uiLang,
  } = params
  const roundedElapsed = Math.max(1, Math.round(elapsedSeconds))
  const durationMinutes = Math.round(durationSeconds / 60)

  if (uiLang === 'en-US') {
    const langLabel = contentLanguage === 'zh' ? 'Chinese' : 'English'
    return [
      `DevToolBox Typing Speed Test`,
      `Passage: ${articleTitle} (${langLabel})`,
      `Mode: ${durationMinutes} min | Elapsed: ${roundedElapsed}s`,
      `${metrics.speedUnit}: ${metrics.speedValue}`,
      `Accuracy: ${metrics.accuracy}%`,
      `Typed Characters: ${metrics.typedChars} / ${metrics.targetChars}`,
      `Errors: ${metrics.errorCount}`,
      `Comment: ${comment}`,
    ].join('\n')
  }

  if (uiLang === 'ja-JP') {
    const langLabel = contentLanguage === 'zh' ? '中国語' : '英語'
    return [
      `DevToolBox タイピング速度テスト`,
      `文章: ${articleTitle}（${langLabel}）`,
      `設定時間: ${durationMinutes}分 | 経過: ${roundedElapsed}秒`,
      `${metrics.speedUnit}: ${metrics.speedValue}`,
      `正確率: ${metrics.accuracy}%`,
      `入力文字数: ${metrics.typedChars} / ${metrics.targetChars}`,
      `ミス数: ${metrics.errorCount}`,
      `評価: ${comment}`,
    ].join('\n')
  }

  const langLabel = contentLanguage === 'zh' ? '中文' : '英文'
  return [
    `DevToolBox 打字速度测试成绩`,
    `文章：${articleTitle}（${langLabel}）`,
    `时长档位：${durationMinutes} 分钟 | 实际用时：${roundedElapsed} 秒`,
    `${metrics.speedUnit}：${metrics.speedValue}`,
    `准确率：${metrics.accuracy}%`,
    `总字数：${metrics.typedChars} / ${metrics.targetChars}`,
    `错误数：${metrics.errorCount}`,
    `评价：${comment}`,
  ].join('\n')
}
