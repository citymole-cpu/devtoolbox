import type { Language } from './i18n'
import {
  formatISODate,
  fromUtcMs,
  getTodayISO,
  getWeekdayLabel,
  parseISODate,
  type ParsedDate,
} from './dateCalculator'

export const STANDARD_GESTATION_DAYS = 280 // 40 weeks
export const DEFAULT_CYCLE_LENGTH = 28
export const MIN_CYCLE_LENGTH = 21
export const MAX_CYCLE_LENGTH = 45

const MS_PER_DAY = 86_400_000

export type DueDateErrorCode =
  | 'empty_lmp'
  | 'invalid_lmp'
  | 'lmp_in_future'
  | 'invalid_cycle'

export type TrimesterNumber = 1 | 2 | 3
export type TimelineStatus = 'completed' | 'current' | 'upcoming'

export interface TrimesterInfo {
  number: TrimesterNumber
  startWeek: number
  endWeek: number
  startDate: ParsedDate
  endDate: ParsedDate
  status: TimelineStatus
  names: Record<Language, string>
  weekRangeLabels: Record<Language, string>
}

export interface CheckupMilestone {
  id: string
  startWeek: number
  endWeek: number
  startDate: ParsedDate
  endDate: ParsedDate
  status: TimelineStatus
  title: Record<Language, string>
  weekLabel: Record<Language, string>
  description: Record<Language, string>
}

export interface DueDateResult {
  ok: true
  lmp: ParsedDate
  today: ParsedDate
  cycleLength: number
  cycleAdjustment: number
  effectiveLmp: ParsedDate
  conceptionDate: ParsedDate
  dueDate: ParsedDate
  daysSinceLmp: number
  pregnantDays: number
  pregnantWeeks: number
  pregnantExtraDays: number
  remainingDays: number
  overdueDays: number
  isDueToday: boolean
  isOverdue: boolean
  progressPercent: number
  currentTrimester: TrimesterNumber
  trimesters: TrimesterInfo[]
  milestones: CheckupMilestone[]
}

export interface DueDateError {
  ok: false
  error: DueDateErrorCode
}

interface MilestoneDefinition {
  id: string
  startWeek: number
  endWeek: number
  title: Record<Language, string>
  weekLabel: Record<Language, string>
  description: Record<Language, string>
}

const MILESTONE_DEFINITIONS: readonly MilestoneDefinition[] = [
  {
    id: 'first-ultrasound',
    startWeek: 6,
    endWeek: 8,
    title: {
      'zh-CN': '早孕 B 超与建档',
      'en-US': 'First Ultrasound & Registration',
      'ja-JP': '初診エコー・母子手帳交付',
    },
    weekLabel: {
      'zh-CN': '孕 6–8 周',
      'en-US': 'Weeks 6–8',
      'ja-JP': '妊娠 6〜8 週',
    },
    description: {
      'zh-CN': '确认宫内妊娠、胎心胎芽，并核对孕周与预产期。',
      'en-US': 'Confirm intrauterine pregnancy, fetal heartbeat, and dating.',
      'ja-JP': '胎嚢・心拍の確認と出産予定日の確定を行います。',
    },
  },
  {
    id: 'nt-scan',
    startWeek: 11,
    endWeek: 13,
    title: {
      'zh-CN': 'NT 筛查（颈项透明层检查）',
      'en-US': 'NT Scan (Nuchal Translucency)',
      'ja-JP': 'NT 検査（胎児首のむくみ測定）',
    },
    weekLabel: {
      'zh-CN': '孕 11–13 周+6 天',
      'en-US': 'Weeks 11–13+6',
      'ja-JP': '妊娠 11〜13 週+6 日',
    },
    description: {
      'zh-CN': '早期 B 超测量胎儿颈项透明层厚度，初筛染色体异常风险。',
      'en-US': 'Ultrasound measuring nuchal translucency to assess early chromosomal risk.',
      'ja-JP': '超音波で胎児の首の後ろのむくみを測定する初期スクリーニングです。',
    },
  },
  {
    id: 'down-syndrome-screening',
    startWeek: 15,
    endWeek: 20,
    title: {
      'zh-CN': '唐氏筛查 / 无创 DNA（NIPT）',
      'en-US': 'Down Syndrome Screening / NIPT',
      'ja-JP': '母体血清マーカー / NIPT（出生前検査）',
    },
    weekLabel: {
      'zh-CN': '孕 15–20 周',
      'en-US': 'Weeks 15–20',
      'ja-JP': '妊娠 15〜20 週',
    },
    description: {
      'zh-CN': '筛查 21-三体等常见染色体异常（NIPT 通常 12 周后即可进行）。',
      'en-US': 'Screens for trisomy 21 and other chromosomal conditions (NIPT available from week 12).',
      'ja-JP': '21トリソミーなどの染色体異常リスクを評価します（NIPT は 12 週以降可能）。',
    },
  },
  {
    id: 'anatomy-scan',
    startWeek: 20,
    endWeek: 24,
    title: {
      'zh-CN': '大排畸（系统胎儿超声）',
      'en-US': 'Mid-Pregnancy Anatomy Scan',
      'ja-JP': '中期胎児精密超音波（スクリーニング）',
    },
    weekLabel: {
      'zh-CN': '孕 20–24 周',
      'en-US': 'Weeks 20–24',
      'ja-JP': '妊娠 20〜24 週',
    },
    description: {
      'zh-CN': '全面评估胎儿头颅、心脏、脊柱及各脏器结构发育情况。',
      'en-US': 'Detailed ultrasound examining fetal organs, spine, heart, and growth.',
      'ja-JP': '胎児の心臓や脳・骨格・各臓器の発育を詳しく確認します。',
    },
  },
  {
    id: 'ogtt',
    startWeek: 24,
    endWeek: 28,
    title: {
      'zh-CN': '糖耐量试验（OGTT）',
      'en-US': 'Glucose Tolerance Test (OGTT)',
      'ja-JP': '妊娠糖尿病スクリーニング（OGTT）',
    },
    weekLabel: {
      'zh-CN': '孕 24–28 周',
      'en-US': 'Weeks 24–28',
      'ja-JP': '妊娠 24〜28 週',
    },
    description: {
      'zh-CN': '口服葡萄糖耐量试验，筛查妊娠期糖尿病（GDM）。',
      'en-US': 'Oral glucose tolerance test to screen for gestational diabetes.',
      'ja-JP': '経口ブドウ糖負荷試験により妊娠糖尿病の有無を確認します。',
    },
  },
  {
    id: 'growth-scan',
    startWeek: 28,
    endWeek: 32,
    title: {
      'zh-CN': '小排畸与胎儿生长评估',
      'en-US': 'Third-Trimester Growth Scan',
      'ja-JP': '後期胎児発育チェック・超音波検査',
    },
    weekLabel: {
      'zh-CN': '孕 28–32 周',
      'en-US': 'Weeks 28–32',
      'ja-JP': '妊娠 28〜32 週',
    },
    description: {
      'zh-CN': '复查胎儿生长指标、胎盘成熟度、胎位与羊水量。',
      'en-US': 'Checks fetal growth, position, placenta, and amniotic fluid volume.',
      'ja-JP': '胎児の推定体重、胎位、胎盤の位置や羊水量をチェックします。',
    },
  },
  {
    id: 'gbs-nst',
    startWeek: 35,
    endWeek: 37,
    title: {
      'zh-CN': 'GBS 筛查与胎心监护（NST）',
      'en-US': 'GBS Screening & Non-Stress Test',
      'ja-JP': 'GBS 検査・ノンストレステスト（NST）',
    },
    weekLabel: {
      'zh-CN': '孕 35–37 周',
      'en-US': 'Weeks 35–37',
      'ja-JP': '妊娠 35〜37 週',
    },
    description: {
      'zh-CN': '进行 B 族链球菌筛查，36 周起通常每周一次产检并开展胎心监护。',
      'en-US': 'Group B Strep swab and routine weekly prenatal visits with fetal heart monitoring.',
      'ja-JP': 'B群溶連菌（GBS）検査と、週1回の健診・胎児心拍モニタリングを開始します。',
    },
  },
  {
    id: 'full-term',
    startWeek: 37,
    endWeek: 40,
    title: {
      'zh-CN': '足月待产与分娩评估',
      'en-US': 'Full-Term & Delivery Assessment',
      'ja-JP': '正期産・分娩準備と最終評価',
    },
    weekLabel: {
      'zh-CN': '孕 37–40 周',
      'en-US': 'Weeks 37–40',
      'ja-JP': '妊娠 37〜40 週',
    },
    description: {
      'zh-CN': '进入足月期，评估胎头入盆、宫颈条件与临产征兆，做好待产准备。',
      'en-US': 'Baby is full term; monitor labor signs, fetal position, and delivery readiness.',
      'ja-JP': '正期産に入り、胎位や子宮口の状態を確認しながら出産の兆候に備えます。',
    },
  },
]

function addDaysUtc(base: ParsedDate, days: number): ParsedDate {
  return fromUtcMs(base.utcMs + days * MS_PER_DAY)
}

/**
 * Parse flexible user date input (YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD) strictly against calendar validity.
 */
export function parseFlexibleDate(input: string): ParsedDate | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(trimmed)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < 1 || year > 9999) return null
  return parseISODate(formatISODate(year, month, day))
}

function getTimelineStatus(todayMs: number, startMs: number, endMs: number): TimelineStatus {
  if (todayMs < startMs) return 'upcoming'
  if (todayMs > endMs) return 'completed'
  return 'current'
}

export function calculateDueDate(
  lmpStr: string,
  cycleLength: number = DEFAULT_CYCLE_LENGTH,
  todayStr?: string
): DueDateResult | DueDateError {
  if (!lmpStr.trim()) {
    return { ok: false, error: 'empty_lmp' }
  }

  const lmp = parseFlexibleDate(lmpStr)
  if (!lmp) {
    return { ok: false, error: 'invalid_lmp' }
  }

  if (
    !Number.isFinite(cycleLength) ||
    !Number.isInteger(cycleLength) ||
    cycleLength < MIN_CYCLE_LENGTH ||
    cycleLength > MAX_CYCLE_LENGTH
  ) {
    return { ok: false, error: 'invalid_cycle' }
  }

  const resolvedTodayStr = todayStr?.trim() ? todayStr : getTodayISO()
  const today = parseFlexibleDate(resolvedTodayStr) ?? parseISODate(getTodayISO())!

  if (lmp.utcMs > today.utcMs) {
    return { ok: false, error: 'lmp_in_future' }
  }

  const cycleAdjustment = cycleLength - DEFAULT_CYCLE_LENGTH
  const effectiveLmp = addDaysUtc(lmp, cycleAdjustment)
  const dueDate = addDaysUtc(lmp, STANDARD_GESTATION_DAYS + cycleAdjustment)
  const conceptionDate = addDaysUtc(lmp, cycleLength - 14)

  const daysSinceLmp = Math.round((today.utcMs - lmp.utcMs) / MS_PER_DAY)
  const rawPregnantDays = daysSinceLmp - cycleAdjustment
  const pregnantDays = Math.max(0, rawPregnantDays)
  const pregnantWeeks = Math.floor(pregnantDays / 7)
  const pregnantExtraDays = pregnantDays % 7

  const diffToDue = Math.round((dueDate.utcMs - today.utcMs) / MS_PER_DAY)
  const remainingDays = Math.max(0, diffToDue)
  const overdueDays = diffToDue < 0 ? Math.abs(diffToDue) : 0
  const isDueToday = diffToDue === 0
  const isOverdue = diffToDue < 0

  const progressPercent = Math.min(
    100,
    Math.max(0, Number(((pregnantDays / STANDARD_GESTATION_DAYS) * 100).toFixed(1)))
  )

  const currentTrimester: TrimesterNumber =
    pregnantDays < 91 ? 1 : pregnantDays < 196 ? 2 : 3

  const trimesters: TrimesterInfo[] = [
    {
      number: 1,
      startWeek: 0,
      endWeek: 12,
      startDate: effectiveLmp,
      endDate: addDaysUtc(effectiveLmp, 90), // 12w6d
      status: currentTrimester > 1 ? 'completed' : 'current',
      names: {
        'zh-CN': '孕早期（第一孕期）',
        'en-US': 'First Trimester',
        'ja-JP': '妊娠初期（第1トリメスター）',
      },
      weekRangeLabels: {
        'zh-CN': '孕 1–12 周（0–12 周+6 天）',
        'en-US': 'Weeks 1–12 (0–12w6d)',
        'ja-JP': '妊娠 1〜12 週（0〜12週6日）',
      },
    },
    {
      number: 2,
      startWeek: 13,
      endWeek: 27,
      startDate: addDaysUtc(effectiveLmp, 91), // 13w0d
      endDate: addDaysUtc(effectiveLmp, 195), // 27w6d
      status: currentTrimester > 2 ? 'completed' : currentTrimester === 2 ? 'current' : 'upcoming',
      names: {
        'zh-CN': '孕中期（第二孕期）',
        'en-US': 'Second Trimester',
        'ja-JP': '妊娠中期（第2トリメスター）',
      },
      weekRangeLabels: {
        'zh-CN': '孕 13–27 周（13 周–27 周+6 天）',
        'en-US': 'Weeks 13–27 (13w0d–27w6d)',
        'ja-JP': '妊娠 13〜27 週（13週0日〜27週6日）',
      },
    },
    {
      number: 3,
      startWeek: 28,
      endWeek: 40,
      startDate: addDaysUtc(effectiveLmp, 196), // 28w0d
      endDate: dueDate, // 40w0d
      status: isOverdue ? 'completed' : currentTrimester === 3 ? 'current' : 'upcoming',
      names: {
        'zh-CN': '孕晚期（第三孕期）',
        'en-US': 'Third Trimester',
        'ja-JP': '妊娠後期（第3トリメスター）',
      },
      weekRangeLabels: {
        'zh-CN': '孕 28–40 周（28 周–预产期）',
        'en-US': 'Weeks 28–40 (28w0d–Due Date)',
        'ja-JP': '妊娠 28〜40 週（28週0日〜出産予定日）',
      },
    },
  ]

  const milestones: CheckupMilestone[] = MILESTONE_DEFINITIONS.map(def => {
    const startDate = addDaysUtc(effectiveLmp, def.startWeek * 7)
    const endDate =
      def.endWeek === 40
        ? dueDate
        : addDaysUtc(effectiveLmp, def.endWeek * 7 + 6)
    return {
      id: def.id,
      startWeek: def.startWeek,
      endWeek: def.endWeek,
      startDate,
      endDate,
      status: getTimelineStatus(today.utcMs, startDate.utcMs, endDate.utcMs),
      title: def.title,
      weekLabel: def.weekLabel,
      description: def.description,
    }
  })

  return {
    ok: true,
    lmp,
    today,
    cycleLength,
    cycleAdjustment,
    effectiveLmp,
    conceptionDate,
    dueDate,
    daysSinceLmp,
    pregnantDays,
    pregnantWeeks,
    pregnantExtraDays,
    remainingDays,
    overdueDays,
    isDueToday,
    isOverdue,
    progressPercent,
    currentTrimester,
    trimesters,
    milestones,
  }
}

export { getTodayISO, getWeekdayLabel }
