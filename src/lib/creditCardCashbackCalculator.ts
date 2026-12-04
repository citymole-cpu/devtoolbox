export const MONTHS_PER_YEAR = 12
export const POINTS_VALUATION_UNIT = 10_000
export const MAX_CARDS = 3

export const MAX_MONTHLY_SPEND = 10_000_000
export const MAX_MONTHLY_SWIPES = 5_000
export const MAX_ANNUAL_FEE = 500_000
export const MAX_CASHBACK_PCT = 100
export const MAX_POINTS_PER_YUAN = 1_000
export const MAX_YUAN_PER_10K_POINTS = 100_000
export const MAX_WAIVER_SPEND = 100_000_000
export const MAX_WAIVER_SWIPES = 10_000
export const MAX_POINTS_EXPIRY_MONTHS = 120

export type SpendCategory = 'dining' | 'grocery' | 'transport' | 'other'
export type WaiverMode = 'either' | 'both'

export interface CreditCardInput {
  id: string
  name: string
  annualFee: string
  diningCashbackPct: string
  groceryCashbackPct: string
  transportCashbackPct: string
  otherCashbackPct: string
  pointsPerYuan: string
  yuanPer10kPoints: string
  pointsExpiryMonths: string
  waiverSpendThreshold: string
  waiverSwipeThreshold: string
}

export interface CreditCardCashbackInput {
  monthlySpend: string
  monthlySwipes: string
  diningSharePct: string
  grocerySharePct: string
  transportSharePct: string
  otherSharePct: string
  waiverMode: WaiverMode
  cards: CreditCardInput[]
}

export type CashbackErrorCode =
  | 'no_cards'
  | 'too_many_cards'
  | 'empty_monthly_spend'
  | 'invalid_monthly_spend'
  | 'negative_monthly_spend'
  | 'monthly_spend_out_of_range'
  | 'empty_monthly_swipes'
  | 'invalid_monthly_swipes'
  | 'negative_monthly_swipes'
  | 'monthly_swipes_out_of_range'
  | 'empty_share_pct'
  | 'invalid_share_pct'
  | 'negative_share_pct'
  | 'share_pct_out_of_range'
  | 'share_sum_not_100'
  | 'empty_card_name'
  | 'empty_annual_fee'
  | 'invalid_annual_fee'
  | 'negative_annual_fee'
  | 'annual_fee_out_of_range'
  | 'empty_cashback_pct'
  | 'invalid_cashback_pct'
  | 'negative_cashback_pct'
  | 'cashback_pct_out_of_range'
  | 'empty_points_per_yuan'
  | 'invalid_points_per_yuan'
  | 'negative_points_per_yuan'
  | 'points_per_yuan_out_of_range'
  | 'empty_yuan_per_10k_points'
  | 'invalid_yuan_per_10k_points'
  | 'negative_yuan_per_10k_points'
  | 'yuan_per_10k_points_out_of_range'
  | 'empty_points_expiry_months'
  | 'invalid_points_expiry_months'
  | 'negative_points_expiry_months'
  | 'points_expiry_months_out_of_range'
  | 'empty_waiver_spend'
  | 'invalid_waiver_spend'
  | 'negative_waiver_spend'
  | 'waiver_spend_out_of_range'
  | 'empty_waiver_swipes'
  | 'invalid_waiver_swipes'
  | 'negative_waiver_swipes'
  | 'waiver_swipes_out_of_range'

export interface CashbackError {
  code: CashbackErrorCode
  cardIndex?: number
  cardName?: string
  category?: SpendCategory
  shareSum?: number
}

export type FeeWaiverStatus =
  | 'no_fee'
  | 'rigid_fee'
  | 'waived'
  | 'unmet'

export type ExpiryRiskLevel = 'none' | 'low' | 'moderate' | 'high'

export interface CardCategoryBreakdown {
  category: SpendCategory
  annualSpend: number
  cashbackPct: number
  cashbackAmount: number
  pointsValueAmount: number
  totalReward: number
  effectiveRatePct: number
}

export interface CardEvaluationResult {
  id: string
  name: string
  cardIndex: number
  annualFee: number
  effectiveAnnualFee: number
  feeWaived: boolean
  waiverStatus: FeeWaiverStatus
  waiverSpendThreshold: number
  waiverSwipeThreshold: number
  spendGapToWaive: number
  swipeGapToWaive: number
  extraSpendUnfavorable: boolean

  blendedCashbackRatePct: number
  pointsReturnRatePct: number
  grossReturnRatePct: number
  netReturnRatePct: number

  annualCashback: number
  annualPoints: number
  annualPointsValue: number
  annualGrossReward: number
  netBenefit: number
  monthlyNetBenefit: number

  pointsPerYuan: number
  yuanPer10kPoints: number
  pointsExpiryMonths: number
  pointsEarnedInValidity: number
  estimatedAtRiskPoints: number
  estimatedAtRiskValue: number
  expiryRiskLevel: ExpiryRiskLevel

  categoryBreakdown: CardCategoryBreakdown[]
  isRecommended: boolean
  rank: number
}

export interface SpendBreakevenSegment {
  fromMonthlySpend: number
  toMonthlySpend: number | null
  winnerCardId: string
  winnerCardName: string
}

export interface SpendCrossoverPoint {
  monthlySpend: number
  fromCardId: string
  fromCardName: string
  toCardId: string
  toCardName: string
  reason: 'rate_and_fee' | 'fee_waiver_unlock'
}

export interface CategoryBestMatch {
  category: SpendCategory
  bestCardId: string
  bestCardName: string
  bestEffectiveRatePct: number
  annualSpend: number
  bestReward: number
}

export interface CreditCardCashbackResult {
  monthlySpend: number
  annualSpend: number
  monthlySwipes: number
  annualSwipes: number
  waiverMode: WaiverMode
  shares: Record<SpendCategory, number>
  categoryAnnualSpends: Record<SpendCategory, number>

  cards: CardEvaluationResult[]
  bestCardId: string
  bestCardName: string
  bestNetBenefit: number
  secondBestGap: number | null

  // Combo optimization across categories
  categoryBestMatches: CategoryBestMatch[]
  optimalComboGrossReward: number
  optimalComboGainVsBestSingleGross: number
  hasSplitBenefit: boolean

  // Breakeven curve & crossover points
  crossoverPoints: SpendCrossoverPoint[]
  breakevenSegments: SpendBreakevenSegment[]
  sampleMonthlyPoints: Array<{
    monthlySpend: number
    winnerCardId: string
    cardNets: Array<{ cardId: string; cardName: string; netBenefit: number }>
  }>

  // Advice flags
  hasZeroSpend: boolean
  hasZeroFeeWinnerOverFeeCard: boolean
  hasUnmetWaiverGap: boolean
  hasExpiryRisk: boolean
}

export type CreditCardCashbackOutput =
  | { ok: true; data: CreditCardCashbackResult }
  | { ok: false; error: CashbackError }

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000
}

type ParseFailReason = 'empty' | 'invalid' | 'negative' | 'out_of_range'
type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: ParseFailReason }

function parseNonNegativeNumber(raw: string, max: number): ParseResult {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: false, reason: 'empty' }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { ok: false, reason: 'invalid' }
  if (num < 0) return { ok: false, reason: 'negative' }
  if (num > max) return { ok: false, reason: 'out_of_range' }
  return { ok: true, value: num }
}

function parseField(
  raw: string,
  max: number,
  codeMap: Record<ParseFailReason, CashbackErrorCode>,
  extra?: Partial<CashbackError>
): { ok: true; value: number } | { ok: false; error: CashbackError } {
  const res = parseNonNegativeNumber(raw, max)
  if ('reason' in res) {
    return {
      ok: false,
      error: {
        code: codeMap[res.reason],
        ...extra,
      },
    }
  }
  return { ok: true, value: res.value }
}

interface ParsedCard {
  id: string
  name: string
  cardIndex: number
  annualFee: number
  cashbackPct: Record<SpendCategory, number>
  pointsPerYuan: number
  yuanPer10kPoints: number
  pointsExpiryMonths: number
  waiverSpendThreshold: number
  waiverSwipeThreshold: number
  pointsRate: number
  blendedCashbackRate: number
  grossRate: number
}

function evaluateFeeWaiverAtSpend(
  card: ParsedCard,
  annualSpend: number,
  annualSwipes: number,
  waiverMode: WaiverMode
): {
  feeWaived: boolean
  effectiveFee: number
  waiverStatus: FeeWaiverStatus
  spendGap: number
  swipeGap: number
} {
  if (card.annualFee <= 0) {
    return {
      feeWaived: true,
      effectiveFee: 0,
      waiverStatus: 'no_fee',
      spendGap: 0,
      swipeGap: 0,
    }
  }

  const hasSpendRule = card.waiverSpendThreshold > 0
  const hasSwipeRule = card.waiverSwipeThreshold > 0

  if (!hasSpendRule && !hasSwipeRule) {
    return {
      feeWaived: false,
      effectiveFee: card.annualFee,
      waiverStatus: 'rigid_fee',
      spendGap: 0,
      swipeGap: 0,
    }
  }

  const spendMet = hasSpendRule ? annualSpend >= card.waiverSpendThreshold : false
  const swipeMet = hasSwipeRule ? annualSwipes >= card.waiverSwipeThreshold : false

  const spendGap = hasSpendRule ? round2(Math.max(0, card.waiverSpendThreshold - annualSpend)) : 0
  const swipeGap = hasSwipeRule
    ? Math.ceil(Math.max(0, card.waiverSwipeThreshold - annualSwipes))
    : 0

  let feeWaived = false
  if (hasSpendRule && hasSwipeRule) {
    feeWaived = waiverMode === 'both' ? spendMet && swipeMet : spendMet || swipeMet
  } else if (hasSpendRule) {
    feeWaived = spendMet
  } else {
    feeWaived = swipeMet
  }

  return {
    feeWaived,
    effectiveFee: feeWaived ? 0 : card.annualFee,
    waiverStatus: feeWaived ? 'waived' : 'unmet',
    spendGap,
    swipeGap,
  }
}

function netBenefitAtMonthlySpend(
  card: ParsedCard,
  monthlySpend: number,
  annualSwipesForNonZero: number,
  waiverMode: WaiverMode
): number {
  const annualSpend = monthlySpend * MONTHS_PER_YEAR
  const swipes = monthlySpend > 0 ? annualSwipesForNonZero : 0
  const waiver = evaluateFeeWaiverAtSpend(card, annualSpend, swipes, waiverMode)
  return round2(annualSpend * card.grossRate - waiver.effectiveFee)
}

function buildBreakevenAnalysis(
  parsedCards: ParsedCard[],
  currentMonthlySpend: number,
  annualSwipes: number,
  waiverMode: WaiverMode
): {
  crossoverPoints: SpendCrossoverPoint[]
  breakevenSegments: SpendBreakevenSegment[]
  sampleMonthlyPoints: CreditCardCashbackResult['sampleMonthlyPoints']
} {
  if (parsedCards.length === 0) {
    return { crossoverPoints: [], breakevenSegments: [], sampleMonthlyPoints: [] }
  }

  const maxWaiverMonthly = parsedCards.reduce(
    (acc, c) => Math.max(acc, c.waiverSpendThreshold / MONTHS_PER_YEAR),
    0
  )
  const horizonMax = Math.max(30_000, currentMonthlySpend * 2, maxWaiverMonthly * 1.3)

  const pickWinnerAt = (m: number): ParsedCard => {
    let best = parsedCards[0]
    let bestNet = netBenefitAtMonthlySpend(best, m, annualSwipes, waiverMode)
    for (let i = 1; i < parsedCards.length; i++) {
      const candidate = parsedCards[i]
      const net = netBenefitAtMonthlySpend(candidate, m, annualSwipes, waiverMode)
      if (net > bestNet + 1e-6) {
        best = candidate
        bestNet = net
      }
    }
    return best
  }

  // Collect all potential boundary points: 0, waiver jump points, linear intersections
  const boundaries = new Set<number>([0, horizonMax])
  const waiverMonthlyThresholds = new Set<number>()

  for (const c of parsedCards) {
    if (c.annualFee > 0 && c.waiverSpendThreshold > 0) {
      const mWaive = c.waiverSpendThreshold / MONTHS_PER_YEAR
      if (mWaive > 0 && mWaive <= horizonMax) {
        boundaries.add(mWaive)
        waiverMonthlyThresholds.add(round2(mWaive))
      }
    }
  }

  // Tiny epsilon above 0 because swipe condition can turn on at m > 0
  if (annualSwipes > 0) {
    boundaries.add(1)
  }

  // For each pair and each fee regime (effectiveFee with/without waiver), compute linear intersection
  for (let i = 0; i < parsedCards.length; i++) {
    for (let j = i + 1; j < parsedCards.length; j++) {
      const a = parsedCards[i]
      const b = parsedCards[j]
      const rateDiff = a.grossRate - b.grossRate
      if (Math.abs(rateDiff) < 1e-9) continue

      const feeOptionsA = a.annualFee > 0 ? [0, a.annualFee] : [0]
      const feeOptionsB = b.annualFee > 0 ? [0, b.annualFee] : [0]
      for (const fa of feeOptionsA) {
        for (const fb of feeOptionsB) {
          const mCross = (fa - fb) / (MONTHS_PER_YEAR * rateDiff)
          if (mCross > 0 && mCross <= horizonMax) {
            boundaries.add(mCross)
          }
        }
      }
    }
  }

  const sortedPoints = Array.from(boundaries).sort((x, y) => x - y)
  // Deduplicate close boundary values
  const dedupedPoints: number[] = []
  for (const p of sortedPoints) {
    if (dedupedPoints.length === 0 || p - dedupedPoints[dedupedPoints.length - 1] > 0.5) {
      dedupedPoints.push(p)
    }
  }

  // Evaluate winner in the interior of each sub-interval
  interface RawSegment {
    from: number
    to: number
    winner: ParsedCard
  }
  const rawSegments: RawSegment[] = []
  for (let k = 0; k < dedupedPoints.length - 1; k++) {
    const start = dedupedPoints[k]
    const end = dedupedPoints[k + 1]
    const mid = (start + end) / 2
    const winner = pickWinnerAt(mid)
    if (
      rawSegments.length > 0 &&
      rawSegments[rawSegments.length - 1].winner.id === winner.id
    ) {
      rawSegments[rawSegments.length - 1].to = end
    } else {
      rawSegments.push({ from: start, to: end, winner })
    }
  }

  const breakevenSegments: SpendBreakevenSegment[] = rawSegments.map((seg, idx) => ({
    fromMonthlySpend: round2(seg.from),
    toMonthlySpend: idx === rawSegments.length - 1 ? null : round2(seg.to),
    winnerCardId: seg.winner.id,
    winnerCardName: seg.winner.name,
  }))

  const crossoverPoints: SpendCrossoverPoint[] = []
  for (let idx = 1; idx < rawSegments.length; idx++) {
    const prev = rawSegments[idx - 1]
    const curr = rawSegments[idx]
    const mRound = round2(curr.from)
    // Skip artificial m=1 artifact if m=0..1 had different swipe evaluation
    if (mRound <= 1) continue
    const isWaiverJump = Array.from(waiverMonthlyThresholds).some(
      w => Math.abs(w - mRound) < 2
    )
    crossoverPoints.push({
      monthlySpend: mRound,
      fromCardId: prev.winner.id,
      fromCardName: prev.winner.name,
      toCardId: curr.winner.id,
      toCardName: curr.winner.name,
      reason: isWaiverJump ? 'fee_waiver_unlock' : 'rate_and_fee',
    })
  }

  // Sample grid for clean comparison table/chart
  const baseSamples = [0, 1000, 2000, 3000, 5000, 8000, 10000, 15000, 20000, 30000]
  const sampleSet = new Set<number>(baseSamples.filter(s => s <= horizonMax))
  if (currentMonthlySpend > 0) {
    sampleSet.add(round2(currentMonthlySpend))
  }
  for (const cp of crossoverPoints) {
    sampleSet.add(cp.monthlySpend)
  }
  const sortedSamples = Array.from(sampleSet).sort((a, b) => a - b)

  const sampleMonthlyPoints = sortedSamples.map(m => {
    const winner = pickWinnerAt(m)
    return {
      monthlySpend: m,
      winnerCardId: winner.id,
      cardNets: parsedCards.map(c => ({
        cardId: c.id,
        cardName: c.name,
        netBenefit: netBenefitAtMonthlySpend(c, m, annualSwipes, waiverMode),
      })),
    }
  })

  return {
    crossoverPoints,
    breakevenSegments,
    sampleMonthlyPoints,
  }
}

export function calculateCreditCardCashback(
  input: CreditCardCashbackInput
): CreditCardCashbackOutput {
  if (!input.cards || input.cards.length === 0) {
    return { ok: false, error: { code: 'no_cards' } }
  }
  if (input.cards.length > MAX_CARDS) {
    return { ok: false, error: { code: 'too_many_cards' } }
  }

  const spendRes = parseField(input.monthlySpend, MAX_MONTHLY_SPEND, {
    empty: 'empty_monthly_spend',
    invalid: 'invalid_monthly_spend',
    negative: 'negative_monthly_spend',
    out_of_range: 'monthly_spend_out_of_range',
  })
  if ('error' in spendRes) return { ok: false, error: spendRes.error }

  const swipesRes = parseField(input.monthlySwipes, MAX_MONTHLY_SWIPES, {
    empty: 'empty_monthly_swipes',
    invalid: 'invalid_monthly_swipes',
    negative: 'negative_monthly_swipes',
    out_of_range: 'monthly_swipes_out_of_range',
  })
  if ('error' in swipesRes) return { ok: false, error: swipesRes.error }

  const shareInputs: Array<{ category: SpendCategory; raw: string }> = [
    { category: 'dining', raw: input.diningSharePct },
    { category: 'grocery', raw: input.grocerySharePct },
    { category: 'transport', raw: input.transportSharePct },
    { category: 'other', raw: input.otherSharePct },
  ]

  const shares: Record<SpendCategory, number> = {
    dining: 0,
    grocery: 0,
    transport: 0,
    other: 0,
  }

  for (const item of shareInputs) {
    const r = parseField(
      item.raw,
      100,
      {
        empty: 'empty_share_pct',
        invalid: 'invalid_share_pct',
        negative: 'negative_share_pct',
        out_of_range: 'share_pct_out_of_range',
      },
      { category: item.category }
    )
    if ('error' in r) return { ok: false, error: r.error }
    shares[item.category] = r.value
  }

  const shareSum = round2(shares.dining + shares.grocery + shares.transport + shares.other)
  if (Math.abs(shareSum - 100) > 0.05) {
    return {
      ok: false,
      error: {
        code: 'share_sum_not_100',
        shareSum,
      },
    }
  }

  const parsedCards: ParsedCard[] = []
  for (let i = 0; i < input.cards.length; i++) {
    const card = input.cards[i]
    const trimmedName = card.name.trim()
    if (!trimmedName) {
      return { ok: false, error: { code: 'empty_card_name', cardIndex: i } }
    }

    const feeRes = parseField(
      card.annualFee,
      MAX_ANNUAL_FEE,
      {
        empty: 'empty_annual_fee',
        invalid: 'invalid_annual_fee',
        negative: 'negative_annual_fee',
        out_of_range: 'annual_fee_out_of_range',
      },
      { cardIndex: i, cardName: trimmedName }
    )
    if ('error' in feeRes) return { ok: false, error: feeRes.error }

    const catCashback: Record<SpendCategory, number> = {
      dining: 0,
      grocery: 0,
      transport: 0,
      other: 0,
    }
    const catEntries: Array<{ category: SpendCategory; raw: string }> = [
      { category: 'dining', raw: card.diningCashbackPct },
      { category: 'grocery', raw: card.groceryCashbackPct },
      { category: 'transport', raw: card.transportCashbackPct },
      { category: 'other', raw: card.otherCashbackPct },
    ]
    for (const cItem of catEntries) {
      const cbRes = parseField(
        cItem.raw,
        MAX_CASHBACK_PCT,
        {
          empty: 'empty_cashback_pct',
          invalid: 'invalid_cashback_pct',
          negative: 'negative_cashback_pct',
          out_of_range: 'cashback_pct_out_of_range',
        },
        { cardIndex: i, cardName: trimmedName, category: cItem.category }
      )
      if ('error' in cbRes) return { ok: false, error: cbRes.error }
      catCashback[cItem.category] = cbRes.value
    }

    const ppyRes = parseField(
      card.pointsPerYuan,
      MAX_POINTS_PER_YUAN,
      {
        empty: 'empty_points_per_yuan',
        invalid: 'invalid_points_per_yuan',
        negative: 'negative_points_per_yuan',
        out_of_range: 'points_per_yuan_out_of_range',
      },
      { cardIndex: i, cardName: trimmedName }
    )
    if ('error' in ppyRes) return { ok: false, error: ppyRes.error }

    const yppRes = parseField(
      card.yuanPer10kPoints,
      MAX_YUAN_PER_10K_POINTS,
      {
        empty: 'empty_yuan_per_10k_points',
        invalid: 'invalid_yuan_per_10k_points',
        negative: 'negative_yuan_per_10k_points',
        out_of_range: 'yuan_per_10k_points_out_of_range',
      },
      { cardIndex: i, cardName: trimmedName }
    )
    if ('error' in yppRes) return { ok: false, error: yppRes.error }

    const expRes = parseField(
      card.pointsExpiryMonths,
      MAX_POINTS_EXPIRY_MONTHS,
      {
        empty: 'empty_points_expiry_months',
        invalid: 'invalid_points_expiry_months',
        negative: 'negative_points_expiry_months',
        out_of_range: 'points_expiry_months_out_of_range',
      },
      { cardIndex: i, cardName: trimmedName }
    )
    if ('error' in expRes) return { ok: false, error: expRes.error }

    const wSpendRes = parseField(
      card.waiverSpendThreshold,
      MAX_WAIVER_SPEND,
      {
        empty: 'empty_waiver_spend',
        invalid: 'invalid_waiver_spend',
        negative: 'negative_waiver_spend',
        out_of_range: 'waiver_spend_out_of_range',
      },
      { cardIndex: i, cardName: trimmedName }
    )
    if ('error' in wSpendRes) return { ok: false, error: wSpendRes.error }

    const wSwipesRes = parseField(
      card.waiverSwipeThreshold,
      MAX_WAIVER_SWIPES,
      {
        empty: 'empty_waiver_swipes',
        invalid: 'invalid_waiver_swipes',
        negative: 'negative_waiver_swipes',
        out_of_range: 'waiver_swipes_out_of_range',
      },
      { cardIndex: i, cardName: trimmedName }
    )
    if ('error' in wSwipesRes) return { ok: false, error: wSwipesRes.error }

    const blendedCashbackRate =
      (shares.dining / 100) * (catCashback.dining / 100) +
      (shares.grocery / 100) * (catCashback.grocery / 100) +
      (shares.transport / 100) * (catCashback.transport / 100) +
      (shares.other / 100) * (catCashback.other / 100)

    const pointsRate = ppyRes.value * (yppRes.value / POINTS_VALUATION_UNIT)

    parsedCards.push({
      id: card.id,
      name: trimmedName,
      cardIndex: i,
      annualFee: round2(feeRes.value),
      cashbackPct: catCashback,
      pointsPerYuan: ppyRes.value,
      yuanPer10kPoints: yppRes.value,
      pointsExpiryMonths: Math.round(expRes.value),
      waiverSpendThreshold: round2(wSpendRes.value),
      waiverSwipeThreshold: Math.round(wSwipesRes.value),
      blendedCashbackRate,
      pointsRate,
      grossRate: blendedCashbackRate + pointsRate,
    })
  }

  const monthlySpend = round2(spendRes.value)
  const annualSpend = round2(monthlySpend * MONTHS_PER_YEAR)
  const monthlySwipes = monthlySpend > 0 ? swipesRes.value : 0
  const annualSwipes = round2(monthlySwipes * MONTHS_PER_YEAR)

  const categoryOrder: SpendCategory[] = ['dining', 'grocery', 'transport', 'other']
  const categoryAnnualSpends: Record<SpendCategory, number> = {
    dining: round2(annualSpend * (shares.dining / 100)),
    grocery: round2(annualSpend * (shares.grocery / 100)),
    transport: round2(annualSpend * (shares.transport / 100)),
    other: round2(annualSpend * (shares.other / 100)),
  }

  const rawEvaluations: CardEvaluationResult[] = parsedCards.map(c => {
    const categoryBreakdown: CardCategoryBreakdown[] = categoryOrder.map(cat => {
      const catSpend = categoryAnnualSpends[cat]
      const cbPct = c.cashbackPct[cat]
      const cbAmt = round2(catSpend * (cbPct / 100))
      const ptsAmt = round2(catSpend * c.pointsRate)
      return {
        category: cat,
        annualSpend: catSpend,
        cashbackPct: cbPct,
        cashbackAmount: cbAmt,
        pointsValueAmount: ptsAmt,
        totalReward: round2(cbAmt + ptsAmt),
        effectiveRatePct: round3(cbPct + c.pointsRate * 100),
      }
    })

    const annualCashback = round2(annualSpend * c.blendedCashbackRate)
    const annualPoints = Math.round(annualSpend * c.pointsPerYuan)
    const annualPointsValue = round2(
      (annualPoints / POINTS_VALUATION_UNIT) * c.yuanPer10kPoints
    )
    const annualGrossReward = round2(annualCashback + annualPointsValue)

    const waiver = evaluateFeeWaiverAtSpend(c, annualSpend, annualSwipes, input.waiverMode)
    const netBenefit = round2(annualGrossReward - waiver.effectiveFee)
    const monthlyNetBenefit = round2(netBenefit / MONTHS_PER_YEAR)

    const blendedCashbackRatePct = round3(c.blendedCashbackRate * 100)
    const pointsReturnRatePct = round3(c.pointsRate * 100)
    const grossReturnRatePct = round3(c.grossRate * 100)
    const netReturnRatePct =
      annualSpend > 0 ? round3((netBenefit / annualSpend) * 100) : 0

    // Is chasing waiver spend worth it?
    // Extra spend needed * grossRate + annualFee compared vs extraSpendNeeded
    // In fact, spending `spendGap` solely for waiver costs `spendGap` cash to save `annualFee`
    const extraSpendUnfavorable =
      waiver.waiverStatus === 'unmet' &&
      waiver.spendGap > 0 &&
      waiver.spendGap > c.annualFee + waiver.spendGap * c.grossRate

    // Points expiry estimation
    let pointsEarnedInValidity = 0
    let estimatedAtRiskPoints = 0
    let estimatedAtRiskValue = 0
    let expiryRiskLevel: ExpiryRiskLevel = 'none'

    if (c.pointsExpiryMonths > 0 && annualPoints > 0 && c.yuanPer10kPoints > 0) {
      pointsEarnedInValidity = Math.round(
        annualPoints * (c.pointsExpiryMonths / MONTHS_PER_YEAR)
      )
      if (pointsEarnedInValidity < POINTS_VALUATION_UNIT) {
        estimatedAtRiskPoints = pointsEarnedInValidity
        expiryRiskLevel = 'high'
      } else {
        const remainder = pointsEarnedInValidity % POINTS_VALUATION_UNIT
        estimatedAtRiskPoints = remainder
        if (c.pointsExpiryMonths <= 12 && remainder > 0) {
          expiryRiskLevel = 'moderate'
        } else if (remainder > 0 || c.pointsExpiryMonths <= 24) {
          expiryRiskLevel = 'low'
        }
      }
      estimatedAtRiskValue = round2(
        (estimatedAtRiskPoints / POINTS_VALUATION_UNIT) * c.yuanPer10kPoints
      )
    }

    return {
      id: c.id,
      name: c.name,
      cardIndex: c.cardIndex,
      annualFee: c.annualFee,
      effectiveAnnualFee: waiver.effectiveFee,
      feeWaived: waiver.feeWaived,
      waiverStatus: waiver.waiverStatus,
      waiverSpendThreshold: c.waiverSpendThreshold,
      waiverSwipeThreshold: c.waiverSwipeThreshold,
      spendGapToWaive: waiver.spendGap,
      swipeGapToWaive: waiver.swipeGap,
      extraSpendUnfavorable,
      blendedCashbackRatePct,
      pointsReturnRatePct,
      grossReturnRatePct,
      netReturnRatePct,
      annualCashback,
      annualPoints,
      annualPointsValue,
      annualGrossReward,
      netBenefit,
      monthlyNetBenefit,
      pointsPerYuan: c.pointsPerYuan,
      yuanPer10kPoints: c.yuanPer10kPoints,
      pointsExpiryMonths: c.pointsExpiryMonths,
      pointsEarnedInValidity,
      estimatedAtRiskPoints,
      estimatedAtRiskValue,
      expiryRiskLevel,
      categoryBreakdown,
      isRecommended: false,
      rank: 1,
    }
  })

  // Rank cards by netBenefit descending (tie-breaker: lower effectiveAnnualFee, then original index)
  const ranked = [...rawEvaluations].sort((a, b) => {
    if (Math.abs(b.netBenefit - a.netBenefit) > 1e-6) {
      return b.netBenefit - a.netBenefit
    }
    if (a.effectiveAnnualFee !== b.effectiveAnnualFee) {
      return a.effectiveAnnualFee - b.effectiveAnnualFee
    }
    return a.cardIndex - b.cardIndex
  })

  const bestCardId = ranked[0].id
  const bestCardName = ranked[0].name
  const bestNetBenefit = ranked[0].netBenefit
  const secondBestGap =
    ranked.length > 1 ? round2(ranked[0].netBenefit - ranked[1].netBenefit) : null

  const cardsWithRanks = rawEvaluations.map(card => {
    const rankIndex = ranked.findIndex(r => r.id === card.id)
    return {
      ...card,
      rank: rankIndex + 1,
      isRecommended: card.id === bestCardId,
    }
  })

  // Category best matches (for card combo suggestion)
  const categoryBestMatches: CategoryBestMatch[] = categoryOrder.map(cat => {
    let bestCard = cardsWithRanks[0]
    let bestRow = bestCard.categoryBreakdown.find(b => b.category === cat)!
    for (let i = 1; i < cardsWithRanks.length; i++) {
      const candidate = cardsWithRanks[i]
      const row = candidate.categoryBreakdown.find(b => b.category === cat)!
      if (row.effectiveRatePct > bestRow.effectiveRatePct + 1e-6) {
        bestCard = candidate
        bestRow = row
      }
    }
    return {
      category: cat,
      bestCardId: bestCard.id,
      bestCardName: bestCard.name,
      bestEffectiveRatePct: bestRow.effectiveRatePct,
      annualSpend: bestRow.annualSpend,
      bestReward: bestRow.totalReward,
    }
  })

  const optimalComboGrossReward = round2(
    categoryBestMatches.reduce((sum, m) => sum + m.bestReward, 0)
  )
  const bestSingleCard = cardsWithRanks.find(c => c.id === bestCardId)!
  const optimalComboGainVsBestSingleGross = round2(
    Math.max(0, optimalComboGrossReward - bestSingleCard.annualGrossReward)
  )
  const uniqueComboCardIds = new Set(
    categoryBestMatches.filter(m => m.annualSpend > 0).map(m => m.bestCardId)
  )
  const hasSplitBenefit =
    uniqueComboCardIds.size > 1 && optimalComboGainVsBestSingleGross >= 1

  const { crossoverPoints, breakevenSegments, sampleMonthlyPoints } =
    buildBreakevenAnalysis(
      parsedCards,
      monthlySpend,
      swipesRes.value * MONTHS_PER_YEAR,
      input.waiverMode
    )

  const hasZeroSpend = monthlySpend === 0
  const hasZeroFeeWinnerOverFeeCard =
    bestSingleCard.effectiveAnnualFee === 0 &&
    cardsWithRanks.some(
      c => c.id !== bestCardId && c.effectiveAnnualFee > 0 && c.netBenefit < bestSingleCard.netBenefit
    )
  const hasUnmetWaiverGap = cardsWithRanks.some(c => c.waiverStatus === 'unmet')
  const hasExpiryRisk = cardsWithRanks.some(
    c => c.expiryRiskLevel === 'moderate' || c.expiryRiskLevel === 'high'
  )

  return {
    ok: true,
    data: {
      monthlySpend,
      annualSpend,
      monthlySwipes,
      annualSwipes,
      waiverMode: input.waiverMode,
      shares,
      categoryAnnualSpends,
      cards: cardsWithRanks,
      bestCardId,
      bestCardName,
      bestNetBenefit,
      secondBestGap,
      categoryBestMatches,
      optimalComboGrossReward,
      optimalComboGainVsBestSingleGross,
      hasSplitBenefit,
      crossoverPoints,
      breakevenSegments,
      sampleMonthlyPoints,
      hasZeroSpend,
      hasZeroFeeWinnerOverFeeCard,
      hasUnmetWaiverGap,
      hasExpiryRisk,
    },
  }
}
