import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CPU_BENCHMARK_TASKS,
  DEFAULT_LINEAR_SCORE_CONFIG,
  DEFAULT_LOG_SCORE_CONFIG,
  DEFAULT_ROUNDS,
  ROUND_OPTIONS,
  buildBenchmarkReport,
  classifyBenchmarkTier,
  computeProgressPercent,
  computeRoundStats,
  computeWeightedTotalScore,
  durationToLinearScore,
  durationToLogScore,
  formatDurationMs,
  formatNumber,
  formatScore,
  normalizeRounds,
  runBenchmarkTask,
  type BenchmarkTaskId,
  type BenchmarkTier,
  type ScoringMode,
  type StabilityLevel,
  type TaskBenchmarkResult,
} from '../../lib/cpuBenchmark'
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  Cpu,
  Flame,
  History,
  Info,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Timer,
} from 'lucide-react'

interface LocaleText {
  privacyNote: string
  disclaimerTitle: string
  disclaimerBody: string
  startBtn: string
  rerunBtn: string
  stopBtn: string
  resetBtn: string
  copyReportBtn: string
  copiedBtn: string
  roundsLabel: string
  roundsUnit: string
  scoringModeLabel: string
  modeLog: string
  modeLinear: string
  warmupLabel: string
  warmupHint: string
  statusIdle: string
  statusRunning: string
  statusDone: string
  statusStopped: string
  progressWarmup: string
  progressRunningTask: (taskName: string, round: number, totalRounds: number) => string
  overallScoreLabel: string
  altScoreLabel: (mode: ScoringMode) => string
  tierLabel: string
  totalMedianLabel: string
  avgCvLabel: string
  partialBadge: string
  tierDescs: Record<BenchmarkTier, string>
  stabilityLabels: Record<StabilityLevel, string>
  breakdownTitle: string
  breakdownDesc: string
  colTask: string
  colWeight: string
  colScore: string
  colMedian: string
  colMinMax: string
  colCv: string
  colRounds: string
  emptyBreakdown: string
  taskNames: Record<BenchmarkTaskId, string>
  taskDescs: Record<BenchmarkTaskId, string>
  historyTitle: string
  historyDesc: string
  historyEmpty: string
  historyRunCol: string
  historyScoreCol: string
  historyTierCol: string
  historyModeCol: string
  historyRoundsCol: string
  historyTotalCol: string
  historyCvCol: string
  clearHistoryBtn: string
  methodTitle: string
  methodLogFormula: string
  methodLinearFormula: string
  methodBullets: { title: string; body: string }[]
  hardwareHint: string
  coresLabel: string
}

const LOCALE_TEXT: Record<Language, LocaleText> = {
  'zh-CN': {
    privacyNote: '100% 浏览器本地运行，零上传、零外部依赖、零持久化（结果仅存于当前内存，不写入 localStorage）。',
    disclaimerTitle: '重要说明：本机浏览器 JS 单核相对估算',
    disclaimerBody:
      '本工具通过纯前端 JavaScript 计算负载估算当前标签页的单核相对性能。结果会受浏览器引擎、JIT 预热、后台标签页、系统散热降频及省电模式明显影响，并非专业硬件跑分工具，也请勿直接用于跨平台绝对对比。',
    startBtn: '开始跑分',
    rerunBtn: '重新跑分',
    stopBtn: '停止测试',
    resetBtn: '重置',
    copyReportBtn: '复制报告',
    copiedBtn: '已复制',
    roundsLabel: '每项轮数',
    roundsUnit: '轮',
    scoringModeLabel: '计分方式',
    modeLog: '对数归一化',
    modeLinear: '线性吞吐率',
    warmupLabel: '预热轮次',
    warmupHint: '正式计时前先轻度预热 JIT，减少冷启动抖动',
    statusIdle: '就绪',
    statusRunning: '分块运行中',
    statusDone: '已完成',
    statusStopped: '已中止',
    progressWarmup: '正在预热 JS 引擎…',
    progressRunningTask: (taskName, round, totalRounds) => `正在运行「${taskName}」第 ${round} / ${totalRounds} 轮`,
    overallScoreLabel: '综合相对分',
    altScoreLabel: mode => (mode === 'log' ? '线性吞吐参考分' : '对数归一化参考分'),
    tierLabel: '参考等级',
    totalMedianLabel: '中位耗时合计',
    avgCvLabel: '平均波动（CV%）',
    partialBadge: '部分结果',
    tierDescs: {
      S: '极高单核响应（显著高于参考基准）',
      A: '强劲单核响应（高于参考基准）',
      B: '接近参考基准（日常流畅）',
      C: '低于参考基准（可能受负载或省电影响）',
      D: '明显偏慢（建议关闭省电模式或后台标签）',
      unknown: '等待完成测试',
    },
    stabilityLabels: {
      high: '稳定',
      medium: '轻微波动',
      low: '波动较大',
      single: '单轮',
      unknown: '—',
    },
    breakdownTitle: '分项测试明细',
    breakdownDesc: '每项通过 setTimeout 分块异步执行，避免长时间卡死页面。基准参考分均为 1000。',
    colTask: '测试项',
    colWeight: '权重',
    colScore: '得分',
    colMedian: '中位耗时',
    colMinMax: '最快 / 最慢',
    colCv: '变异系数',
    colRounds: '各轮耗时',
    emptyBreakdown: '点击「开始跑分」运行 5 项单核 JS 计算基准测试。',
    taskNames: {
      integer: '整数与位运算',
      float: '浮点数学',
      string: '字符串与正则',
      sorting: '数组排序与二分',
      json: 'JSON 序列化/解析',
    },
    taskDescs: {
      integer: '埃拉托斯特尼素数筛 + 32 位位混合哈希循环',
      float: '三角函数、开方、反正切与标量向量累积',
      string: '拼接、切分反转、正则替换与字符校验和',
      sorting: '确定性伪随机数组排序（TypedArray + Array）与二分查找',
      json: '嵌套对象 JSON.stringify / JSON.parse 与递归求和',
    },
    historyTitle: '本次会话记录（仅内存）',
    historyDesc: '最多保留最近 5 次跑分结果用于同设备前后对比（例如切换省电模式），刷新页面即清空，不写入 localStorage。',
    historyEmpty: '暂无会话记录，完成一次测试后自动加入此处。',
    historyRunCol: '序号 / 时间',
    historyScoreCol: '总分',
    historyTierCol: '等级',
    historyModeCol: '模式',
    historyRoundsCol: '轮数',
    historyTotalCol: '中位耗时合计',
    historyCvCol: '平均 CV%',
    clearHistoryBtn: '清空记录',
    methodTitle: '计分方法与局限说明',
    methodLogFormula: '对数分 = clamp(round(1000 + 500 × log2(参考耗时 / 实测中位耗时)), 50, 5000)',
    methodLinearFormula: '线性分 = clamp(round(1000 × 参考耗时 / 实测中位耗时), 10, 10000)',
    methodBullets: [
      {
        title: '为什么采用单核 JS 负载？',
        body: '浏览器主线程默认在单一 JS 线程中运行，页面滚动、脚本解析与交互响应大多依赖单核吞吐。本测试无需 Worker 或额外权限，可直接在当前标签页安全估算。',
      },
      {
        title: '为什么需要看变异系数（CV%）？',
        body: '多轮测量若 CV% 超过 15%，通常说明后台进程、浏览器垃圾回收（GC）或系统降频正在干扰结果。建议关闭无关标签页并保持设备供电后重测。',
      },
      {
        title: '防死代码消除与确定性',
        body: '每个测试项使用固定种子伪随机数据，并计算校验和以防止 JS 引擎直接优化跳过循环。所有任务均为纯本地运算，不会发送任何网络请求。',
      },
    ],
    hardwareHint: '浏览器报告的逻辑核心数（仅供参考）',
    coresLabel: '逻辑核心',
  },
  'en-US': {
    privacyNote: '100% local in your browser. Zero uploads, zero external dependencies, zero persistence (no localStorage).',
    disclaimerTitle: 'Important: Local Browser Single-Core JS Relative Estimate',
    disclaimerBody:
      'This tool estimates single-core JavaScript performance in the current browser tab using pure client-side workloads. Results vary with browser engine, JIT warmup, background tabs, thermal throttling, and power-saving mode. It is NOT a professional hardware benchmark.',
    startBtn: 'Start Benchmark',
    rerunBtn: 'Run Again',
    stopBtn: 'Stop',
    resetBtn: 'Reset',
    copyReportBtn: 'Copy Report',
    copiedBtn: 'Copied',
    roundsLabel: 'Rounds',
    roundsUnit: '',
    scoringModeLabel: 'Scoring',
    modeLog: 'Logarithmic',
    modeLinear: 'Linear Throughput',
    warmupLabel: 'JIT Warmup',
    warmupHint: 'Run a brief warmup pass before timed rounds to reduce cold-start jitter',
    statusIdle: 'Ready',
    statusRunning: 'Running',
    statusDone: 'Completed',
    statusStopped: 'Stopped',
    progressWarmup: 'Warming up JS engine…',
    progressRunningTask: (taskName, round, totalRounds) => `Running "${taskName}" — round ${round} / ${totalRounds}`,
    overallScoreLabel: 'Overall Relative Score',
    altScoreLabel: mode => (mode === 'log' ? 'Linear throughput ref' : 'Logarithmic ref'),
    tierLabel: 'Reference Tier',
    totalMedianLabel: 'Sum of Medians',
    avgCvLabel: 'Avg Volatility (CV%)',
    partialBadge: 'Partial',
    tierDescs: {
      S: 'Very fast single-core JS (well above baseline)',
      A: 'Strong single-core JS (above baseline)',
      B: 'Near reference baseline',
      C: 'Below baseline (load or power-saving may apply)',
      D: 'Noticeably slow (check power mode / background tabs)',
      unknown: 'Run benchmark to see tier',
    },
    stabilityLabels: {
      high: 'Stable',
      medium: 'Moderate',
      low: 'Noisy',
      single: 'Single run',
      unknown: '—',
    },
    breakdownTitle: 'Task Breakdown',
    breakdownDesc: 'Tasks run asynchronously in chunks to keep the page responsive. Baseline reference score is 1000.',
    colTask: 'Task',
    colWeight: 'Weight',
    colScore: 'Score',
    colMedian: 'Median',
    colMinMax: 'Best / Worst',
    colCv: 'CV%',
    colRounds: 'Rounds (ms)',
    emptyBreakdown: 'Click "Start Benchmark" to run 5 deterministic single-core JS workloads.',
    taskNames: {
      integer: 'Integer & Bitwise',
      float: 'Floating-Point Math',
      string: 'String & Regex',
      sorting: 'Sorting & Binary Search',
      json: 'JSON Stringify/Parse',
    },
    taskDescs: {
      integer: 'Prime sieve plus 32-bit bitwise mixing hash loop',
      float: 'Trigonometry, sqrt, atan2, and scalar vector accumulation',
      string: 'Concatenation, split/reverse/join, regex replace, and checksum',
      sorting: 'Deterministic PRNG TypedArray & Array sort with binary search',
      json: 'Nested object JSON.stringify / JSON.parse and traversal sum',
    },
    historyTitle: 'Session History (Memory Only)',
    historyDesc: 'Keeps up to the last 5 runs in memory for quick comparisons (e.g. battery vs. plugged in). Cleared on reload.',
    historyEmpty: 'No runs recorded in this session yet.',
    historyRunCol: 'Run / Time',
    historyScoreCol: 'Score',
    historyTierCol: 'Tier',
    historyModeCol: 'Mode',
    historyRoundsCol: 'Rounds',
    historyTotalCol: 'Median Sum',
    historyCvCol: 'Avg CV%',
    clearHistoryBtn: 'Clear',
    methodTitle: 'Scoring Methodology & Limitations',
    methodLogFormula: 'Log score = clamp(round(1000 + 500 × log2(refMs / medianMs)), 50, 5000)',
    methodLinearFormula: 'Linear score = clamp(round(1000 × refMs / medianMs), 10, 10000)',
    methodBullets: [
      {
        title: 'Why single-core JS?',
        body: 'Browser UI, scripting, and DOM interactions mostly depend on main-thread single-core throughput. Running directly in the tab provides an instant relative estimate without permissions.',
      },
      {
        title: 'Why check CV%?',
        body: 'A CV% above 15% across rounds suggests background CPU load, garbage collection spikes, or throttling. Close unused tabs and plug in power for steadier numbers.',
      },
      {
        title: 'Deterministic & anti-DCE',
        body: 'Every workload uses seeded pseudo-random data and accumulates checksums so JS engines cannot optimize loops away. Zero network requests are made.',
      },
    ],
    hardwareHint: 'Logical cores reported by browser (reference only)',
    coresLabel: 'logical cores',
  },
  'ja-JP': {
    privacyNote: '100% ブラウザローカル動作。外部送信・外部依存・永続保存（localStorage）なし。',
    disclaimerTitle: '重要：ブラウザ JS シングルスレッドの相対推定値',
    disclaimerBody:
      '本ツールは純粋なフロントエンド JS 計算負荷で現在のタブのシングルスレッド相対性能を推定します。ブラウザエンジン・JIT ウォームアップ・バックグラウンドタブ・サーマルスロットリング・省電力モードの影響を大きく受け、専門的なハードウェアベンチマークではありません。',
    startBtn: 'ベンチマーク開始',
    rerunBtn: '再計測',
    stopBtn: '停止',
    resetBtn: 'リセット',
    copyReportBtn: 'レポートをコピー',
    copiedBtn: 'コピーしました',
    roundsLabel: 'ラウンド数',
    roundsUnit: '回',
    scoringModeLabel: 'スコア方式',
    modeLog: '対数正規化',
    modeLinear: '線形スループット',
    warmupLabel: 'JIT 予熱',
    warmupHint: '計測前に軽くウォームアップして初回ジッターを軽減します',
    statusIdle: '待機中',
    statusRunning: '実行中',
    statusDone: '完了',
    statusStopped: '中断',
    progressWarmup: 'JS エンジンをウォームアップ中…',
    progressRunningTask: (taskName, round, totalRounds) => `「${taskName}」実行中（${round} / ${totalRounds} 回目）`,
    overallScoreLabel: '総合相対スコア',
    altScoreLabel: mode => (mode === 'log' ? '線形スループット参考値' : '対数正規化参考値'),
    tierLabel: '参考ランク',
    totalMedianLabel: '中央値合計時間',
    avgCvLabel: '平均変動係数（CV%）',
    partialBadge: '一部結果',
    tierDescs: {
      S: '非常に高速（基準値を大きく上回る）',
      A: '高速（基準値を上回る）',
      B: '基準値付近（標準的な快適さ）',
      C: '基準値未満（負荷や省電力の影響の可能性）',
      D: 'やや低速（省電力モード・他タブを確認）',
      unknown: '計測を実行すると表示されます',
    },
    stabilityLabels: {
      high: '安定',
      medium: 'やや変動',
      low: '変動大',
      single: '単回',
      unknown: '—',
    },
    breakdownTitle: '項目別テスト詳細',
    breakdownDesc: 'UI が固まらないよう setTimeout でチャンク分割実行します。基準スコアは 1000 です。',
    colTask: 'テスト項目',
    colWeight: '重み',
    colScore: 'スコア',
    colMedian: '中央値',
    colMinMax: '最速 / 最遅',
    colCv: 'CV%',
    colRounds: '各回 (ms)',
    emptyBreakdown: '「ベンチマーク開始」を押すと 5 項目の JS 計算テストを実行します。',
    taskNames: {
      integer: '整数・ビット演算',
      float: '浮動小数点演算',
      string: '文字列・正規表現',
      sorting: '配列ソート・二分探索',
      json: 'JSON シリアライズ/パース',
    },
    taskDescs: {
      integer: '素数ふるい＋32 ビットビット混合ハッシュループ',
      float: '三角関数・平方根・atan2 とベクトル累積演算',
      string: '結合・分割反転・正規表現置換・チェックサム計算',
      sorting: '固定シード擬似乱数の TypedArray / Array ソートと二分探索',
      json: 'ネスト構造の JSON.stringify / JSON.parse と合計検証',
    },
    historyTitle: 'セッション履歴（メモリのみ）',
    historyDesc: '省電力切替などの比較用に直近 5 件をメモリに保持します。再読み込みで消去され、localStorage は使いません。',
    historyEmpty: 'このセッションの履歴はまだありません。',
    historyRunCol: '回数 / 時刻',
    historyScoreCol: 'スコア',
    historyTierCol: 'ランク',
    historyModeCol: '方式',
    historyRoundsCol: '回数',
    historyTotalCol: '中央値合計',
    historyCvCol: '平均 CV%',
    clearHistoryBtn: '履歴をクリア',
    methodTitle: '計算方式と制限事項',
    methodLogFormula: '対数スコア = clamp(round(1000 + 500 × log2(基準時間 / 中央値)), 50, 5000)',
    methodLinearFormula: '線形スコア = clamp(round(1000 × 基準時間 / 中央値), 10, 10000)',
    methodBullets: [
      {
        title: 'なぜシングルスレッド JS なのか？',
        body: 'ブラウザの UI 描画やスクリプト処理は主にメインスレッドのシングルスレッド性能に依存します。特別な権限なしで手軽に相対性能を確認できます。',
      },
      {
        title: '変動係数（CV%）の目安',
        body: 'CV% が 15% を超える場合はバックグラウンド負荷、GC、スロットリングなどの影響が疑われます。不要なタブを閉じて再計測してください。',
      },
      {
        title: '決定論と最適化防止',
        body: '各テストは固定シードデータとチェックサム計算を用い、JS エンジンによるループ削除を防止しています。外部通信は一切行いません。',
      },
    ],
    hardwareHint: 'ブラウザ通知の論理コア数（参考）',
    coresLabel: '論理コア',
  },
}

interface SessionSnapshot {
  id: number
  timeStr: string
  score: number | null
  tier: BenchmarkTier
  mode: ScoringMode
  rounds: number
  totalMedianMs: number | null
  avgCvPercent: number | null
}

type RunStatus = 'idle' | 'running' | 'done' | 'stopped'

function yieldToBrowser(): Promise<void> {
  return new Promise(resolve => {
    window.setTimeout(resolve, 18)
  })
}

function getTierBadgeClasses(tier: BenchmarkTier): string {
  switch (tier) {
    case 'S':
      return 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-300 dark:bg-fuchsia-950/50 dark:text-fuchsia-300 dark:border-fuchsia-800'
    case 'A':
      return 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
    case 'B':
      return 'bg-sky-100 text-sky-700 border-sky-300 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800'
    case 'C':
      return 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
    case 'D':
      return 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
    default:
      return 'bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700'
  }
}

function getScoreBarColor(tier: BenchmarkTier): string {
  switch (tier) {
    case 'S':
      return 'bg-fuchsia-500'
    case 'A':
      return 'bg-emerald-500'
    case 'B':
      return 'bg-sky-500'
    case 'C':
      return 'bg-amber-500'
    case 'D':
      return 'bg-rose-500'
    default:
      return 'bg-gray-400'
  }
}

export default function CpuBenchmark() {
  const { language } = useI18n()
  const txt = LOCALE_TEXT[language]

  const [rounds, setRounds] = useState<number>(DEFAULT_ROUNDS)
  const [scoringMode, setScoringMode] = useState<ScoringMode>('log')
  const [enableWarmup, setEnableWarmup] = useState<boolean>(true)
  const [status, setStatus] = useState<RunStatus>('idle')
  const [progressText, setProgressText] = useState<string>('')
  const [completedSteps, setCompletedSteps] = useState<number>(0)
  const [totalSteps, setTotalSteps] = useState<number>(0)
  const [results, setResults] = useState<TaskBenchmarkResult[]>([])
  const [activeTaskId, setActiveTaskId] = useState<BenchmarkTaskId | null>(null)
  const [copied, setCopied] = useState<boolean>(false)
  const [history, setHistory] = useState<SessionSnapshot[]>([])

  const cancelRef = useRef<boolean>(false)
  const runCounterRef = useRef<number>(0)
  const copyTimerRef = useRef<number | null>(null)

  const logicalCores = useMemo(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency > 0) {
      return navigator.hardwareConcurrency
    }
    return null
  }, [])

  useEffect(() => {
    return () => {
      cancelRef.current = true
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const overall = useMemo(() => {
    const scoreMap: Partial<Record<BenchmarkTaskId, number | null>> = {}
    for (const r of results) {
      scoreMap[r.id] = scoringMode === 'linear' ? r.linearScore : r.logScore
    }
    return computeWeightedTotalScore(scoreMap, CPU_BENCHMARK_TASKS, scoringMode)
  }, [results, scoringMode])

  const altOverall = useMemo(() => {
    const altMode: ScoringMode = scoringMode === 'log' ? 'linear' : 'log'
    const scoreMap: Partial<Record<BenchmarkTaskId, number | null>> = {}
    for (const r of results) {
      scoreMap[r.id] = altMode === 'linear' ? r.linearScore : r.logScore
    }
    return computeWeightedTotalScore(scoreMap, CPU_BENCHMARK_TASKS, altMode)
  }, [results, scoringMode])

  const totalMedianMs = useMemo(() => {
    const medians = results.map(r => r.stats.median).filter((v): v is number => v !== null && v > 0)
    if (medians.length === 0) return null
    return medians.reduce((a, b) => a + b, 0)
  }, [results])

  const avgCvPercent = useMemo(() => {
    const cvs = results
      .filter(r => r.stats.validCount >= 2 && r.stats.cvPercent !== null)
      .map(r => r.stats.cvPercent as number)
    if (cvs.length === 0) return null
    return cvs.reduce((a, b) => a + b, 0) / cvs.length
  }, [results])

  const progressPercent = useMemo(() => computeProgressPercent(completedSteps, totalSteps), [completedSteps, totalSteps])

  const barMaxScore = useMemo(() => {
    const scores = results
      .map(r => (scoringMode === 'linear' ? r.linearScore : r.logScore))
      .filter((v): v is number => v !== null)
    const defaultCap = scoringMode === 'linear' ? 2500 : 2000
    const highest = scores.length > 0 ? Math.max(...scores) : 0
    return Math.max(defaultCap, Math.ceil(highest / 500) * 500)
  }, [results, scoringMode])

  const startBenchmark = useCallback(async () => {
    const targetRounds = normalizeRounds(rounds)
    const warmupSteps = enableWarmup ? 1 : 0
    const plannedTotal = warmupSteps + CPU_BENCHMARK_TASKS.length * targetRounds

    cancelRef.current = false
    setStatus('running')
    setResults([])
    setActiveTaskId(null)
    setCompletedSteps(0)
    setTotalSteps(plannedTotal)
    setProgressText(enableWarmup ? txt.progressWarmup : '')

    let doneSteps = 0

    if (enableWarmup) {
      await yieldToBrowser()
      if (cancelRef.current) {
        setStatus('stopped')
        setActiveTaskId(null)
        return
      }
      runBenchmarkTask('integer', 0.12)
      runBenchmarkTask('float', 0.12)
      runBenchmarkTask('string', 0.12)
      doneSteps += 1
      setCompletedSteps(doneSteps)
    }

    const collected: TaskBenchmarkResult[] = []

    for (const task of CPU_BENCHMARK_TASKS) {
      if (cancelRef.current) break
      setActiveTaskId(task.id)

      const roundDurations: number[] = []
      let lastChecksum = 0

      for (let r = 1; r <= targetRounds; r += 1) {
        if (cancelRef.current) break
        setProgressText(txt.progressRunningTask(txt.taskNames[task.id], r, targetRounds))
        await yieldToBrowser()
        if (cancelRef.current) break

        const output = runBenchmarkTask(task.id, task.defaultIterations)
        roundDurations.push(output.durationMs)
        lastChecksum = (lastChecksum + output.checksum) >>> 0
        doneSteps += 1
        setCompletedSteps(doneSteps)

        const partialStats = computeRoundStats(roundDurations)
        const partialResult: TaskBenchmarkResult = {
          id: task.id,
          weight: task.weight,
          refMs: task.refMs,
          roundsMs: [...roundDurations],
          stats: partialStats,
          logScore: durationToLogScore(partialStats.median, task.refMs),
          linearScore: durationToLinearScore(partialStats.median, task.refMs),
          checksum: lastChecksum,
        }
        setResults([...collected, partialResult])
      }

      if (roundDurations.length > 0) {
        const finalStats = computeRoundStats(roundDurations)
        collected.push({
          id: task.id,
          weight: task.weight,
          refMs: task.refMs,
          roundsMs: roundDurations,
          stats: finalStats,
          logScore: durationToLogScore(finalStats.median, task.refMs),
          linearScore: durationToLinearScore(finalStats.median, task.refMs),
          checksum: lastChecksum,
        })
        setResults([...collected])
      }
    }

    setActiveTaskId(null)
    if (cancelRef.current) {
      setStatus('stopped')
      setProgressText('')
      return
    }

    setStatus('done')
    setProgressText('')

    // Save snapshot in React memory only (never localStorage)
    const scoreMap: Partial<Record<BenchmarkTaskId, number | null>> = {}
    for (const r of collected) {
      scoreMap[r.id] = scoringMode === 'linear' ? r.linearScore : r.logScore
    }
    const finalOverall = computeWeightedTotalScore(scoreMap, CPU_BENCHMARK_TASKS, scoringMode)
    const medians = collected.map(r => r.stats.median).filter((v): v is number => v !== null && v > 0)
    const sumMedian = medians.length > 0 ? medians.reduce((a, b) => a + b, 0) : null
    const cvs = collected
      .filter(r => r.stats.validCount >= 2 && r.stats.cvPercent !== null)
      .map(r => r.stats.cvPercent as number)
    const meanCv = cvs.length > 0 ? cvs.reduce((a, b) => a + b, 0) / cvs.length : null

    runCounterRef.current += 1
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    setHistory(prev =>
      [
        {
          id: runCounterRef.current,
          timeStr,
          score: finalOverall.score,
          tier: finalOverall.tier,
          mode: scoringMode,
          rounds: targetRounds,
          totalMedianMs: sumMedian,
          avgCvPercent: meanCv,
        },
        ...prev,
      ].slice(0, 5),
    )
  }, [enableWarmup, rounds, scoringMode, txt])

  const stopBenchmark = useCallback(() => {
    cancelRef.current = true
  }, [])

  const resetBenchmark = useCallback(() => {
    cancelRef.current = true
    setStatus('idle')
    setResults([])
    setActiveTaskId(null)
    setCompletedSteps(0)
    setTotalSteps(0)
    setProgressText('')
    setCopied(false)
  }, [])

  const handleCopyReport = useCallback(async () => {
    if (results.length === 0) return
    const text = buildBenchmarkReport({
      locale: language,
      scoringMode,
      rounds,
      overall,
      totalMedianMs,
      avgCvPercent,
      results,
      timestampIso: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    })
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopied(true)
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800)
  }, [avgCvPercent, language, overall, results, rounds, scoringMode, totalMedianMs])

  const isRunning = status === 'running'
  const statusBadgeClass =
    status === 'running'
      ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
      : status === 'done'
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
        : status === 'stopped'
          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'

  const statusText =
    status === 'running'
      ? txt.statusRunning
      : status === 'done'
        ? txt.statusDone
        : status === 'stopped'
          ? txt.statusStopped
          : txt.statusIdle

  const resultById = useMemo(() => {
    const map = new Map<BenchmarkTaskId, TaskBenchmarkResult>()
    for (const r of results) map.set(r.id, r)
    return map
  }, [results])

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy & Disclaimer */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <div className="font-semibold">{txt.disclaimerTitle}</div>
              <p className="text-amber-800/90 dark:text-amber-200/90 leading-relaxed">{txt.disclaimerBody}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/20 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
              <span>{txt.privacyNote}</span>
            </div>
            {logicalCores !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/80 dark:bg-gray-900/60 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:text-gray-300 border border-emerald-200/80 dark:border-emerald-900" title={txt.hardwareHint}>
                <Cpu className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {logicalCores} {txt.coresLabel}
              </span>
            )}
          </div>
        </div>

        {/* Controls */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={startBenchmark}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white px-5 py-2.5 text-sm font-semibold transition-colors shadow-sm"
                >
                  <Play className="w-4 h-4" />
                  <span>{status === 'done' || status === 'stopped' ? txt.rerunBtn : txt.startBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopBenchmark}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 text-sm font-semibold transition-colors shadow-sm"
                >
                  <Square className="w-4 h-4" />
                  <span>{txt.stopBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetBenchmark}
                disabled={isRunning && results.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 px-3.5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{txt.resetBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyReport}
                disabled={results.length === 0 || isRunning}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 px-3.5 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors disabled:opacity-50"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? txt.copiedBtn : txt.copyReportBtn}</span>
              </button>

              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClass}`}>
                {statusText}
              </span>
            </div>

            {/* Settings */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{txt.roundsLabel}:</span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                  {ROUND_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      type="button"
                      disabled={isRunning}
                      onClick={() => setRounds(opt)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors disabled:opacity-50 ${
                        rounds === opt
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {opt}
                      {txt.roundsUnit}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-gray-500 dark:text-gray-400 text-xs font-medium">{txt.scoringModeLabel}:</span>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-0.5">
                  {(['log', 'linear'] as const).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setScoringMode(mode)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        scoringMode === mode
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {mode === 'log' ? txt.modeLog : txt.modeLinear}
                    </button>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-gray-600 dark:text-gray-300" title={txt.warmupHint}>
                <input
                  type="checkbox"
                  checked={enableWarmup}
                  disabled={isRunning}
                  onChange={e => setEnableWarmup(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500 disabled:opacity-50"
                />
                <span>{txt.warmupLabel}</span>
              </label>
            </div>
          </div>

          {/* Progress Bar */}
          {(isRunning || totalSteps > 0) && (
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
                <span className="truncate font-medium">
                  {isRunning ? progressText : status === 'done' ? txt.statusDone : txt.statusStopped}
                </span>
                <span className="font-mono tabular-nums flex-shrink-0">
                  {completedSteps} / {totalSteps} ({progressPercent}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isRunning ? 'bg-brand-500' : status === 'done' ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Summary KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
              <span>{txt.overallScoreLabel}</span>
              <Flame className="w-4 h-4 text-brand-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
                {formatScore(overall.score)}
              </span>
              {results.length > 0 && !overall.isComplete && (
                <span className="rounded bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  {txt.partialBadge}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {txt.altScoreLabel(scoringMode)}: <span className="font-mono">{formatScore(altOverall.score)}</span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
              <span>{txt.tierLabel}</span>
              <BarChart3 className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <span className={`inline-flex items-center justify-center min-w-[2.5rem] h-9 px-2.5 rounded-lg border text-xl font-bold ${getTierBadgeClasses(overall.tier)}`}>
                {overall.tier === 'unknown' ? '—' : overall.tier}
              </span>
              <span className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                {txt.tierDescs[overall.tier]}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
              <span>{txt.totalMedianLabel}</span>
              <Timer className="w-4 h-4 text-sky-500" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
              {formatDurationMs(totalMedianMs)}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {overall.validTaskCount} / {overall.totalTaskCount} tasks
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500 dark:text-gray-400">
              <span>{txt.avgCvLabel}</span>
              <Cpu className="w-4 h-4 text-violet-500" />
            </div>
            <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-gray-900 dark:text-gray-100">
              {avgCvPercent !== null ? `${formatNumber(avgCvPercent, 1)}%` : '—'}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {avgCvPercent === null
                ? txt.stabilityLabels[rounds === 1 && results.length > 0 ? 'single' : 'unknown']
                : avgCvPercent < 5
                  ? txt.stabilityLabels.high
                  : avgCvPercent < 15
                    ? txt.stabilityLabels.medium
                    : txt.stabilityLabels.low}
            </div>
          </div>
        </section>

        {/* Task Breakdown */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          <div className="border-b border-gray-100 dark:border-gray-800 px-5 py-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{txt.breakdownTitle}</h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{txt.breakdownDesc}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs font-medium text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3">{txt.colTask}</th>
                  <th className="px-3 py-3 text-right">{txt.colWeight}</th>
                  <th className="px-4 py-3 min-w-[200px]">{txt.colScore}</th>
                  <th className="px-3 py-3 text-right">{txt.colMedian}</th>
                  <th className="px-3 py-3 text-right">{txt.colMinMax}</th>
                  <th className="px-3 py-3 text-right">{txt.colCv}</th>
                  <th className="px-5 py-3">{txt.colRounds}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {CPU_BENCHMARK_TASKS.map(task => {
                  const res = resultById.get(task.id)
                  const score = res ? (scoringMode === 'linear' ? res.linearScore : res.logScore) : null
                  const tier = classifyBenchmarkTier(score, scoringMode)
                  const barPct = score !== null ? Math.min(100, Math.max(2, (score / barMaxScore) * 100)) : 0
                  const isActive = activeTaskId === task.id

                  return (
                    <tr
                      key={task.id}
                      className={`transition-colors ${
                        isActive ? 'bg-brand-50/50 dark:bg-brand-950/20' : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                      }`}
                    >
                      <td className="px-5 py-3.5 align-top">
                        <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-gray-100">
                          {isActive && (
                            <span className="inline-block h-2 w-2 rounded-full bg-brand-500 animate-pulse" />
                          )}
                          <span>{txt.taskNames[task.id]}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {txt.taskDescs[task.id]}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs text-gray-500 dark:text-gray-400 align-top">
                        {Math.round(task.weight * 100)}%
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                            {formatScore(score)}
                          </span>
                          {score !== null && (
                            <span className={`inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-bold ${getTierBadgeClasses(tier)}`}>
                              {tier}
                            </span>
                          )}
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${getScoreBarColor(tier)}`}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums text-gray-900 dark:text-gray-100 align-top whitespace-nowrap">
                        {formatDurationMs(res?.stats.median)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400 align-top whitespace-nowrap">
                        {res ? `${formatDurationMs(res.stats.min)} / ${formatDurationMs(res.stats.max)}` : '—'}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs tabular-nums align-top whitespace-nowrap">
                        {res && res.stats.validCount >= 2 && res.stats.cvPercent !== null ? (
                          <span
                            className={
                              res.stats.stability === 'high'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : res.stats.stability === 'medium'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {formatNumber(res.stats.cvPercent, 1)}%
                          </span>
                        ) : (
                          <span className="text-gray-400">
                            {res ? txt.stabilityLabels[res.stats.stability] : '—'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        {res && res.roundsMs.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {res.roundsMs.map((ms, idx) => (
                              <span
                                key={`${task.id}-${idx}`}
                                className="inline-flex items-center rounded bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-gray-600 dark:text-gray-300"
                              >
                                {formatNumber(ms, ms >= 100 ? 0 : 1)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {results.length === 0 && !isRunning && (
            <div className="border-t border-gray-100 dark:border-gray-800 px-5 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              {txt.emptyBreakdown}
            </div>
          )}
        </section>

        {/* Session History (In-Memory Only) */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 dark:border-gray-800 px-5 py-3.5">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <History className="w-4 h-4 text-gray-500" />
                <span>{txt.historyTitle}</span>
              </h2>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{txt.historyDesc}</p>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="rounded-md border border-gray-200 dark:border-gray-700 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors flex-shrink-0"
              >
                {txt.clearHistoryBtn}
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="px-5 py-5 text-xs text-gray-500 dark:text-gray-400">{txt.historyEmpty}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="px-5 py-2.5">{txt.historyRunCol}</th>
                    <th className="px-3 py-2.5 text-right">{txt.historyScoreCol}</th>
                    <th className="px-3 py-2.5 text-center">{txt.historyTierCol}</th>
                    <th className="px-3 py-2.5">{txt.historyModeCol}</th>
                    <th className="px-3 py-2.5 text-right">{txt.historyRoundsCol}</th>
                    <th className="px-3 py-2.5 text-right">{txt.historyTotalCol}</th>
                    <th className="px-5 py-2.5 text-right">{txt.historyCvCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {history.map(item => (
                    <tr key={item.id}>
                      <td className="px-5 py-2.5 font-mono text-gray-600 dark:text-gray-300">
                        #{item.id} · {item.timeStr}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {formatScore(item.score)}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold ${getTierBadgeClasses(item.tier)}`}>
                          {item.tier === 'unknown' ? '—' : item.tier}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-gray-600 dark:text-gray-300">
                        {item.mode === 'log' ? txt.modeLog : txt.modeLinear}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-gray-600 dark:text-gray-300">
                        {item.rounds}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-gray-600 dark:text-gray-300">
                        {formatDurationMs(item.totalMedianMs)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-gray-600 dark:text-gray-300">
                        {item.avgCvPercent !== null ? `${formatNumber(item.avgCvPercent, 1)}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Methodology & Limitations */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{txt.methodTitle}</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3 text-gray-700 dark:text-gray-300 border border-gray-100 dark:border-gray-800">
              {txt.methodLogFormula}
              <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                base={DEFAULT_LOG_SCORE_CONFIG.baseScore}, slope={DEFAULT_LOG_SCORE_CONFIG.slope}, range=[
                {DEFAULT_LOG_SCORE_CONFIG.minScore}, {DEFAULT_LOG_SCORE_CONFIG.maxScore}]
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 p-3 text-gray-700 dark:text-gray-300 border border-gray-100 dark:border-gray-800">
              {txt.methodLinearFormula}
              <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                base={DEFAULT_LINEAR_SCORE_CONFIG.baseScore}, range=[
                {DEFAULT_LINEAR_SCORE_CONFIG.minScore}, {DEFAULT_LINEAR_SCORE_CONFIG.maxScore}]
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
            {txt.methodBullets.map(item => (
              <div key={item.title} className="space-y-1">
                <div className="font-semibold text-gray-900 dark:text-gray-100">{item.title}</div>
                <p className="leading-relaxed text-gray-600 dark:text-gray-400">{item.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
