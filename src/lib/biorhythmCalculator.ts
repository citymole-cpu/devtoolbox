import type { Language } from './i18n'
import { parseFlexibleDate } from './ageCalculator'
import {
  fromUtcMs,
  getTodayISO,
  getWeekdayLabel,
  type ParsedDate,
} from './dateCalculator'

const MS_PER_DAY = 86_400_000

export const DEFAULT_BIRTH_DATE = '1995-06-15'
export const FORECAST_DAYS = 30
export const PRE_CONTEXT_DAYS = 5
export const CRITICAL_THRESHOLD_PERCENT = 15

export type BiorhythmCycleId = 'physical' | 'emotional' | 'intellectual'
export type BiorhythmPhase = 'high' | 'low' | 'critical'

export type BiorhythmErrorCode =
  | 'empty_birth'
  | 'invalid_birth'
  | 'invalid_target'
  | 'birth_in_future'
  | 'birth_after_target'

export interface BiorhythmCycleMeta {
  id: BiorhythmCycleId
  period: 23 | 28 | 33
  color: string
  peakDayInCycle: number
  troughDayInCycle: number
}

export const BIORHYTHM_CYCLES: readonly BiorhythmCycleMeta[] = [
  {
    id: 'physical',
    period: 23,
    color: '#ef4444',
    peakDayInCycle: Math.round(23 / 4), // 6 (+99.8%)
    troughDayInCycle: Math.round((3 * 23) / 4), // 17 (-99.8%)
  },
  {
    id: 'emotional',
    period: 28,
    color: '#3b82f6',
    peakDayInCycle: Math.round(28 / 4), // 7 (+100.0%)
    troughDayInCycle: Math.round((3 * 28) / 4), // 21 (-100.0%)
  },
  {
    id: 'intellectual',
    period: 33,
    color: '#8b5cf6',
    peakDayInCycle: Math.round(33 / 4), // 8 (+99.9%)
    troughDayInCycle: Math.round((3 * 33) / 4), // 25 (-99.9%)
  },
] as const

export const BIORHYTHM_DISCLAIMER: Record<Language, string> = {
  'zh-CN':
    '仅供娱乐参考，缺乏科学依据：经典生物节律（体力 23 天、情绪 28 天、智力 33 天）属于伪科学假说，尚无现代医学或统计学实证支持，请勿作为健康、医疗、工作或重大决策依据。',
  'en-US':
    'For entertainment only — no scientific evidence: The classic 23/28/33-day biorhythm model is a pseudoscientific hypothesis unsupported by peer-reviewed medical or statistical evidence. Do not use it for health, clinical, or major life decisions.',
  'ja-JP':
    '娯楽・参考専用（科学的根拠なし）：バイオリズム理論（身体23日・感情28日・知性33日の正弦波モデル）は科学的・医学的根拠が実証されていない仮説です。健康判断や重要な意思決定には使用せず、娯楽としてお楽しみください。',
}

export interface UpcomingMilestone {
  date: ParsedDate
  daysUntil: number
}

export interface CycleDayStatus {
  id: BiorhythmCycleId
  period: number
  color: string
  raw: number
  percentage: number
  phase: BiorhythmPhase
  isCritical: boolean
  isPeakDay: boolean
  isTroughDay: boolean
  cycleDay: number
  nextPeak: UpcomingMilestone
  nextTrough: UpcomingMilestone
  nextCritical: UpcomingMilestone
}

export interface BiorhythmPoint {
  offset: number
  date: ParsedDate
  daysLived: number
  physical: number
  emotional: number
  intellectual: number
  composite: number
  isToday: boolean
  isTarget: boolean
  criticalCycles: BiorhythmCycleId[]
}

export interface BiorhythmResult {
  ok: true
  birth: ParsedDate
  target: ParsedDate
  today: ParsedDate
  daysLived: number
  cycles: Record<BiorhythmCycleId, CycleDayStatus>
  cycleList: CycleDayStatus[]
  compositePercentage: number
  criticalCyclesToday: BiorhythmCycleId[]
  futureCurve: BiorhythmPoint[]
  chartCurve: BiorhythmPoint[]
  disclaimer: Record<Language, string>
}

export interface BiorhythmError {
  ok: false
  error: BiorhythmErrorCode
}

function roundOneDecimal(value: number): number {
  const rounded = Math.round(value * 10) / 10
  return rounded === 0 ? 0 : rounded
}

export function computeCycleSine(daysLived: number, period: number): number {
  const mod = ((daysLived % period) + period) % period
  if (mod === 0 || mod * 2 === period) {
    return 0
  }
  return Math.sin((2 * Math.PI * mod) / period)
}

export function computeCyclePercentage(daysLived: number, period: number): number {
  return roundOneDecimal(computeCycleSine(daysLived, period) * 100)
}

export function classifyCyclePhase(percentage: number): BiorhythmPhase {
  if (Math.abs(percentage) < CRITICAL_THRESHOLD_PERCENT) {
    return 'critical'
  }
  return percentage > 0 ? 'high' : 'low'
}

export function isCriticalDay(daysLived: number, period: number): boolean {
  const rawPct = Math.abs(computeCycleSine(daysLived, period) * 100)
  return rawPct < CRITICAL_THRESHOLD_PERCENT
}

function findNextCycleDayOffset(
  daysLived: number,
  period: number,
  targetMod: number
): number {
  const currentMod = ((daysLived % period) + period) % period
  let delta = (targetMod - currentMod + period) % period
  if (delta === 0) delta = period
  return delta
}

function findNextCriticalOffset(daysLived: number, period: number): number {
  const currentIsCritical = isCriticalDay(daysLived, period)
  const currentMod = ((daysLived % period) + period) % period

  for (let k = 1; k <= period; k++) {
    const candidateDays = daysLived + k
    if (!isCriticalDay(candidateDays, period)) continue

    // If target day is already on the first half of an odd-period half-cycle crossing
    // (e.g. day 11 of 23 or day 16 of 33), skip day 12 / 17 of the same crossing.
    const candidateMod = ((candidateDays % period) + period) % period
    if (k === 1 && currentIsCritical && currentMod !== 0 && candidateMod !== 0) {
      continue
    }
    return k
  }
  return period
}

function buildCycleStatus(
  meta: BiorhythmCycleMeta,
  daysLived: number,
  targetUtcMs: number
): CycleDayStatus {
  const raw = computeCycleSine(daysLived, meta.period)
  const percentage = roundOneDecimal(raw * 100)
  const phase = classifyCyclePhase(percentage)
  const cycleDay = ((daysLived % meta.period) + meta.period) % meta.period

  const nextPeakDays = findNextCycleDayOffset(daysLived, meta.period, meta.peakDayInCycle)
  const nextTroughDays = findNextCycleDayOffset(daysLived, meta.period, meta.troughDayInCycle)
  const nextCriticalDays = findNextCriticalOffset(daysLived, meta.period)

  return {
    id: meta.id,
    period: meta.period,
    color: meta.color,
    raw,
    percentage,
    phase,
    isCritical: phase === 'critical',
    isPeakDay: cycleDay === meta.peakDayInCycle,
    isTroughDay: cycleDay === meta.troughDayInCycle,
    cycleDay,
    nextPeak: {
      date: fromUtcMs(targetUtcMs + nextPeakDays * MS_PER_DAY),
      daysUntil: nextPeakDays,
    },
    nextTrough: {
      date: fromUtcMs(targetUtcMs + nextTroughDays * MS_PER_DAY),
      daysUntil: nextTroughDays,
    },
    nextCritical: {
      date: fromUtcMs(targetUtcMs + nextCriticalDays * MS_PER_DAY),
      daysUntil: nextCriticalDays,
    },
  }
}

function buildPoint(
  offset: number,
  targetUtcMs: number,
  birthUtcMs: number,
  todayIso: string
): BiorhythmPoint {
  const dateUtcMs = targetUtcMs + offset * MS_PER_DAY
  const date = fromUtcMs(dateUtcMs)
  const daysLived = Math.round((dateUtcMs - birthUtcMs) / MS_PER_DAY)

  const physical = computeCyclePercentage(daysLived, 23)
  const emotional = computeCyclePercentage(daysLived, 28)
  const intellectual = computeCyclePercentage(daysLived, 33)
  const composite = roundOneDecimal((physical + emotional + intellectual) / 3)

  const criticalCycles: BiorhythmCycleId[] = []
  if (isCriticalDay(daysLived, 23)) criticalCycles.push('physical')
  if (isCriticalDay(daysLived, 28)) criticalCycles.push('emotional')
  if (isCriticalDay(daysLived, 33)) criticalCycles.push('intellectual')

  return {
    offset,
    date,
    daysLived,
    physical,
    emotional,
    intellectual,
    composite,
    isToday: date.iso === todayIso,
    isTarget: offset === 0,
    criticalCycles,
  }
}

export function calculateBiorhythm(
  birthStr: string,
  targetStr?: string,
  todayStr?: string
): BiorhythmResult | BiorhythmError {
  if (!birthStr || !birthStr.trim()) {
    return { ok: false, error: 'empty_birth' }
  }

  const birth = parseFlexibleDate(birthStr)
  if (!birth) {
    return { ok: false, error: 'invalid_birth' }
  }

  const resolvedTodayStr = todayStr && todayStr.trim() ? todayStr : getTodayISO()
  const today = parseFlexibleDate(resolvedTodayStr) ?? parseFlexibleDate(getTodayISO())!

  if (birth.utcMs > today.utcMs) {
    return { ok: false, error: 'birth_in_future' }
  }

  const usingDefaultTarget = !targetStr || !targetStr.trim()
  const target = usingDefaultTarget ? today : parseFlexibleDate(targetStr)
  if (!target) {
    return { ok: false, error: 'invalid_target' }
  }

  if (birth.utcMs > target.utcMs) {
    return { ok: false, error: 'birth_after_target' }
  }

  const daysLived = Math.round((target.utcMs - birth.utcMs) / MS_PER_DAY)

  const cycleList = BIORHYTHM_CYCLES.map(meta =>
    buildCycleStatus(meta, daysLived, target.utcMs)
  )
  const cycles = {
    physical: cycleList[0],
    emotional: cycleList[1],
    intellectual: cycleList[2],
  }

  const compositePercentage = roundOneDecimal(
    (cycles.physical.percentage +
      cycles.emotional.percentage +
      cycles.intellectual.percentage) /
      3
  )
  const criticalCyclesToday = cycleList
    .filter(c => c.isCritical)
    .map(c => c.id)

  const futureCurve: BiorhythmPoint[] = []
  for (let offset = 0; offset <= FORECAST_DAYS; offset++) {
    futureCurve.push(buildPoint(offset, target.utcMs, birth.utcMs, today.iso))
  }

  const preStartOffset = daysLived === 0 ? 0 : -Math.min(PRE_CONTEXT_DAYS, daysLived)
  const chartCurve: BiorhythmPoint[] = []
  for (let offset = preStartOffset; offset <= FORECAST_DAYS; offset++) {
    chartCurve.push(buildPoint(offset, target.utcMs, birth.utcMs, today.iso))
  }

  return {
    ok: true,
    birth,
    target,
    today,
    daysLived,
    cycles,
    cycleList,
    compositePercentage,
    criticalCyclesToday,
    futureCurve,
    chartCurve,
    disclaimer: BIORHYTHM_DISCLAIMER,
  }
}

export function addDaysISO(baseIso: string, deltaDays: number): string {
  const parsed = parseFlexibleDate(baseIso)
  if (!parsed) return getTodayISO()
  return fromUtcMs(parsed.utcMs + deltaDays * MS_PER_DAY).iso
}

export { getTodayISO, getWeekdayLabel }
