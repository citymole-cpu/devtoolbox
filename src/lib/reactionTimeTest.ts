export const MIN_WAIT_MS = 1500
export const MAX_WAIT_MS = 5000
export const DEFAULT_TARGET_ROUNDS = 5

export type ReactionPhase = 'idle' | 'waiting' | 'ready' | 'too-early' | 'result'
export type ReactionRatingKey = 'very-fast' | 'fast' | 'average' | 'slow'

export interface ReactionSessionState {
  phase: ReactionPhase
  rounds: number[]
  targetRounds: number
  lastReactionMs: number | null
  earlyClicks: number
  readyAt: number | null
  scheduledDelayMs: number | null
}

export interface ReactionStats {
  count: number
  best: number
  worst: number
  average: number
  median: number
  spread: number
  rating: ReactionRatingKey
}

export interface ReactionSummaryLabels {
  title: string
  roundsLabel: string
  bestLabel: string
  worstLabel: string
  averageLabel: string
  medianLabel: string
  ratingLabel: string
  ratingText: string
  earlyClicksLabel: string
  disclaimer: string
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

export function isValidReactionMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function sanitizeTargetRounds(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_TARGET_ROUNDS
  }
  const rounded = Math.floor(value)
  if (rounded < 1) return DEFAULT_TARGET_ROUNDS
  return Math.min(rounded, 20)
}

export function createInitialSession(
  targetRounds: number = DEFAULT_TARGET_ROUNDS
): ReactionSessionState {
  return {
    phase: 'idle',
    rounds: [],
    targetRounds: sanitizeTargetRounds(targetRounds),
    lastReactionMs: null,
    earlyClicks: 0,
    readyAt: null,
    scheduledDelayMs: null,
  }
}

export function resetSession(
  targetRounds: number = DEFAULT_TARGET_ROUNDS
): ReactionSessionState {
  return createInitialSession(targetRounds)
}

export function getRandomWaitDelayMs(randomValue?: number): number {
  const raw = randomValue === undefined ? Math.random() : randomValue
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0.5
  const span = MAX_WAIT_MS - MIN_WAIT_MS + 1
  return Math.min(MAX_WAIT_MS, MIN_WAIT_MS + Math.floor(clamped * span))
}

export function sanitizeWaitDelayMs(delayMs?: number): number {
  if (typeof delayMs !== 'number' || !Number.isFinite(delayMs)) {
    return getRandomWaitDelayMs()
  }
  return Math.min(MAX_WAIT_MS, Math.max(MIN_WAIT_MS, Math.round(delayMs)))
}

export function isSetComplete(state: ReactionSessionState): boolean {
  return state.rounds.length >= state.targetRounds
}

export function classifyReactionTime(ms: number): ReactionRatingKey | null {
  if (!isValidReactionMs(ms)) return null
  if (ms < 180) return 'very-fast'
  if (ms <= 230) return 'fast'
  if (ms <= 300) return 'average'
  return 'slow'
}

export function calculateReactionStats(rounds: number[]): ReactionStats | null {
  if (!Array.isArray(rounds)) return null
  const valid = rounds.filter(isValidReactionMs)
  if (valid.length === 0) return null

  const sorted = [...valid].sort((a, b) => a - b)
  const count = sorted.length
  const best = sorted[0]
  const worst = sorted[count - 1]
  const sum = sorted.reduce((acc, value) => acc + value, 0)
  const average = roundToOneDecimal(sum / count)

  const mid = Math.floor(count / 2)
  const medianRaw = count % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  const median = roundToOneDecimal(medianRaw)
  const spread = roundToOneDecimal(worst - best)
  const rating = classifyReactionTime(average) ?? 'slow'

  return {
    count,
    best,
    worst,
    average,
    median,
    spread,
    rating,
  }
}

export function startRound(
  state: ReactionSessionState,
  delayMs?: number
): ReactionSessionState {
  if (state.phase === 'waiting' || state.phase === 'ready') {
    return state
  }

  const shouldResetSet = state.phase === 'result' && isSetComplete(state)
  return {
    ...state,
    phase: 'waiting',
    rounds: shouldResetSet ? [] : state.rounds,
    earlyClicks: shouldResetSet ? 0 : state.earlyClicks,
    lastReactionMs: null,
    readyAt: null,
    scheduledDelayMs: sanitizeWaitDelayMs(delayMs),
  }
}

export function markReady(
  state: ReactionSessionState,
  nowMs: number
): ReactionSessionState {
  if (state.phase !== 'waiting') return state
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs) || nowMs < 0) {
    return state
  }
  return {
    ...state,
    phase: 'ready',
    readyAt: nowMs,
  }
}

export function handleReactionTrigger(
  state: ReactionSessionState,
  nowMs: number,
  nextDelayMs?: number
): ReactionSessionState {
  switch (state.phase) {
    case 'idle':
    case 'too-early':
    case 'result':
      return startRound(state, nextDelayMs)

    case 'waiting':
      return {
        ...state,
        phase: 'too-early',
        readyAt: null,
        scheduledDelayMs: null,
        lastReactionMs: null,
        earlyClicks: state.earlyClicks + 1,
      }

    case 'ready': {
      if (
        state.readyAt === null ||
        typeof nowMs !== 'number' ||
        !Number.isFinite(nowMs) ||
        nowMs < state.readyAt
      ) {
        return state
      }
      const elapsed = Math.max(1, Math.round(nowMs - state.readyAt))
      return {
        ...state,
        phase: 'result',
        rounds: [...state.rounds, elapsed],
        lastReactionMs: elapsed,
        readyAt: null,
        scheduledDelayMs: null,
      }
    }
  }
}

export function formatMs(ms: number): string {
  if (!Number.isFinite(ms)) return '—'
  return Number.isInteger(ms) ? `${ms} ms` : `${ms.toFixed(1)} ms`
}

export function formatReactionSummary(
  stats: ReactionStats,
  rounds: number[],
  earlyClicks: number,
  labels: ReactionSummaryLabels
): string {
  const validRounds = rounds.filter(isValidReactionMs)
  const roundList = validRounds.map((ms, idx) => `#${idx + 1}: ${ms} ms`).join(', ')
  const lines = [
    labels.title,
    `${labels.roundsLabel}: ${roundList}`,
    `${labels.averageLabel}: ${formatMs(stats.average)} | ${labels.medianLabel}: ${formatMs(stats.median)}`,
    `${labels.bestLabel}: ${formatMs(stats.best)} | ${labels.worstLabel}: ${formatMs(stats.worst)}`,
    `${labels.ratingLabel}: ${labels.ratingText}`,
  ]
  if (earlyClicks > 0) {
    lines.push(`${labels.earlyClicksLabel}: ${earlyClicks}`)
  }
  lines.push(labels.disclaimer)
  return lines.join('\n')
}
