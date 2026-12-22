export type LetterGrade =
  | 'A+'
  | 'A'
  | 'A-'
  | 'B+'
  | 'B'
  | 'B-'
  | 'C+'
  | 'C'
  | 'C-'
  | 'D+'
  | 'D'
  | 'D-'
  | 'F'

export interface GradeScaleBand {
  letter: LetterGrade
  minPercent: number
  maxPercent: number
}

/**
 * Common US grading scale with +/- tiers.
 * Exact cutoffs vary by institution and instructor.
 */
export const US_GRADE_SCALE: readonly GradeScaleBand[] = [
  { letter: 'A+', minPercent: 97, maxPercent: 100 },
  { letter: 'A', minPercent: 93, maxPercent: 96.99 },
  { letter: 'A-', minPercent: 90, maxPercent: 92.99 },
  { letter: 'B+', minPercent: 87, maxPercent: 89.99 },
  { letter: 'B', minPercent: 83, maxPercent: 86.99 },
  { letter: 'B-', minPercent: 80, maxPercent: 82.99 },
  { letter: 'C+', minPercent: 77, maxPercent: 79.99 },
  { letter: 'C', minPercent: 73, maxPercent: 76.99 },
  { letter: 'C-', minPercent: 70, maxPercent: 72.99 },
  { letter: 'D+', minPercent: 67, maxPercent: 69.99 },
  { letter: 'D', minPercent: 63, maxPercent: 66.99 },
  { letter: 'D-', minPercent: 60, maxPercent: 62.99 },
  { letter: 'F', minPercent: 0, maxPercent: 59.99 },
] as const

export const TARGET_LETTER_SCORES: readonly { letter: LetterGrade; minPercent: number }[] = [
  { letter: 'A+', minPercent: 97 },
  { letter: 'A', minPercent: 93 },
  { letter: 'A-', minPercent: 90 },
  { letter: 'B+', minPercent: 87 },
  { letter: 'B', minPercent: 83 },
  { letter: 'B-', minPercent: 80 },
  { letter: 'C+', minPercent: 77 },
  { letter: 'C', minPercent: 73 },
  { letter: 'C-', minPercent: 70 },
  { letter: 'D', minPercent: 63 },
  { letter: 'D-', minPercent: 60 },
] as const

export interface GradeItemInput {
  id: string
  name?: string
  score: string
  maxScore: string
  weight: string
}

export type GradeErrorCode =
  | 'no_items'
  | 'item_empty_row'
  | 'item_score_empty'
  | 'item_score_invalid'
  | 'item_score_negative'
  | 'item_max_score_empty'
  | 'item_max_score_invalid'
  | 'item_max_score_non_positive'
  | 'item_score_exceeds_max'
  | 'item_weight_empty'
  | 'item_weight_invalid'
  | 'item_weight_non_positive'
  | 'item_weight_too_large'

export interface GradeValidationError {
  code: GradeErrorCode
  itemIndex?: number
  itemId?: string
}

export type WeightStatus = 'exact' | 'under' | 'over'

export interface EvaluatedGradeItem {
  id: string
  name: string
  score: number
  maxScore: number
  percentage: number
  weight: number
  normalizedWeight: number
  weightedContribution: number
  normalizedContribution: number
  letterGrade: LetterGrade
}

export interface WeightedGradeSuccess {
  ok: true
  items: EvaluatedGradeItem[]
  totalWeight: number
  weightDelta: number
  weightStatus: WeightStatus
  remainingWeight: number
  rawWeightedScore: number
  normalizedScore: number
  letterGrade: LetterGrade
}

export interface WeightedGradeFailure {
  ok: false
  errors: GradeValidationError[]
}

export type WeightedGradeResult = WeightedGradeSuccess | WeightedGradeFailure

export interface FinalGradeInput {
  currentGrade: string
  finalWeight: string
  targetGrade: string
}

export type FinalGradeErrorCode =
  | 'current_empty'
  | 'current_invalid'
  | 'current_out_of_range'
  | 'final_weight_empty'
  | 'final_weight_invalid'
  | 'final_weight_out_of_range'
  | 'target_empty'
  | 'target_invalid'
  | 'target_out_of_range'

export type FinalGradeStatus = 'achievable' | 'impossible' | 'already_achieved'

export interface FinalGradeSuccess {
  ok: true
  currentGrade: number
  finalWeight: number
  currentWeight: number
  targetGrade: number
  requiredScore: number
  requiredLetter: LetterGrade | null
  status: FinalGradeStatus
  maxPossibleGrade: number
  minPossibleGrade: number
}

export interface FinalGradeFailure {
  ok: false
  errors: FinalGradeErrorCode[]
}

export type FinalGradeResult = FinalGradeSuccess | FinalGradeFailure

export interface FinalGradeScenario {
  letter: LetterGrade
  targetPercent: number
  requiredScore: number
  status: FinalGradeStatus
}

const EPS = 1e-9
const WEIGHT_EPS = 1e-6
const MAX_WEIGHT = 10000

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return null
  return num
}

export function percentageToLetter(score: number): LetterGrade {
  if (!Number.isFinite(score) || score <= 0) return 'F'
  for (const band of US_GRADE_SCALE) {
    if (score + EPS >= band.minPercent) {
      return band.letter
    }
  }
  return 'F'
}

export function formatScore(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return (0).toFixed(decimals)
  const safe = Math.abs(value) < 1e-12 ? 0 : value
  return safe.toFixed(decimals)
}

export function formatCompactNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0'
  const safe = Math.abs(value) < 1e-12 ? 0 : value
  return Number(safe.toFixed(maxDecimals)).toString()
}

export function calculateWeightedGrade(items: GradeItemInput[]): WeightedGradeResult {
  if (!items || items.length === 0) {
    return {
      ok: false,
      errors: [{ code: 'no_items' }],
    }
  }

  const errors: GradeValidationError[] = []
  interface ParsedRow {
    id: string
    name: string
    score: number
    maxScore: number
    percentage: number
    weight: number
  }
  const parsed: ParsedRow[] = []

  items.forEach((item, index) => {
    const scoreRaw = item.score.trim()
    const maxRaw = item.maxScore.trim()
    const weightRaw = item.weight.trim()

    if (!scoreRaw && !maxRaw && !weightRaw) {
      errors.push({ code: 'item_empty_row', itemIndex: index, itemId: item.id })
      return
    }

    let score: number | null = null
    let maxScore: number | null = null
    let weight: number | null = null

    if (!scoreRaw) {
      errors.push({ code: 'item_score_empty', itemIndex: index, itemId: item.id })
    } else {
      const n = parseStrictNumber(scoreRaw)
      if (n === null) {
        errors.push({ code: 'item_score_invalid', itemIndex: index, itemId: item.id })
      } else if (n < 0) {
        errors.push({ code: 'item_score_negative', itemIndex: index, itemId: item.id })
      } else {
        score = n
      }
    }

    if (!maxRaw) {
      errors.push({ code: 'item_max_score_empty', itemIndex: index, itemId: item.id })
    } else {
      const n = parseStrictNumber(maxRaw)
      if (n === null) {
        errors.push({ code: 'item_max_score_invalid', itemIndex: index, itemId: item.id })
      } else if (n <= 0) {
        errors.push({ code: 'item_max_score_non_positive', itemIndex: index, itemId: item.id })
      } else {
        maxScore = n
      }
    }

    if (score !== null && maxScore !== null && score > maxScore + EPS) {
      errors.push({ code: 'item_score_exceeds_max', itemIndex: index, itemId: item.id })
    }

    if (!weightRaw) {
      errors.push({ code: 'item_weight_empty', itemIndex: index, itemId: item.id })
    } else {
      const n = parseStrictNumber(weightRaw)
      if (n === null) {
        errors.push({ code: 'item_weight_invalid', itemIndex: index, itemId: item.id })
      } else if (n <= 0) {
        errors.push({ code: 'item_weight_non_positive', itemIndex: index, itemId: item.id })
      } else if (n > MAX_WEIGHT) {
        errors.push({ code: 'item_weight_too_large', itemIndex: index, itemId: item.id })
      } else {
        weight = n
      }
    }

    if (score !== null && maxScore !== null && weight !== null && score <= maxScore + EPS) {
      parsed.push({
        id: item.id,
        name: item.name?.trim() || '',
        score,
        maxScore,
        percentage: (score / maxScore) * 100,
        weight,
      })
    }
  })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const totalWeight = parsed.reduce((sum, r) => sum + r.weight, 0)
  if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
    return { ok: false, errors: [{ code: 'item_weight_non_positive' }] }
  }

  const weightDelta = totalWeight - 100
  const weightStatus: WeightStatus =
    Math.abs(weightDelta) <= WEIGHT_EPS ? 'exact' : weightDelta < 0 ? 'under' : 'over'
  const remainingWeight = weightDelta < -WEIGHT_EPS ? 100 - totalWeight : 0

  const evaluated: EvaluatedGradeItem[] = parsed.map(r => {
    const weightedContribution = (r.percentage * r.weight) / 100
    const normalizedWeight = (r.weight / totalWeight) * 100
    const normalizedContribution = (r.percentage * r.weight) / totalWeight
    return {
      ...r,
      normalizedWeight,
      weightedContribution,
      normalizedContribution,
      letterGrade: percentageToLetter(r.percentage),
    }
  })

  const rawWeightedScore = evaluated.reduce((sum, r) => sum + r.weightedContribution, 0)
  const normalizedScore = evaluated.reduce((sum, r) => sum + r.normalizedContribution, 0)

  return {
    ok: true,
    items: evaluated,
    totalWeight,
    weightDelta,
    weightStatus,
    remainingWeight,
    rawWeightedScore,
    normalizedScore,
    letterGrade: percentageToLetter(normalizedScore),
  }
}

function classifyRequiredScore(requiredScore: number): FinalGradeStatus {
  if (requiredScore > 100 + EPS) return 'impossible'
  if (requiredScore < -EPS) return 'already_achieved'
  return 'achievable'
}

export function calculateRequiredFinalScore(input: FinalGradeInput): FinalGradeResult {
  const errors: FinalGradeErrorCode[] = []

  let currentGrade: number | null = null
  let finalWeight: number | null = null
  let targetGrade: number | null = null

  const currentRaw = input.currentGrade.trim()
  if (!currentRaw) {
    errors.push('current_empty')
  } else {
    const n = parseStrictNumber(currentRaw)
    if (n === null) {
      errors.push('current_invalid')
    } else if (n < 0 || n > 100) {
      errors.push('current_out_of_range')
    } else {
      currentGrade = n
    }
  }

  const weightRaw = input.finalWeight.trim()
  if (!weightRaw) {
    errors.push('final_weight_empty')
  } else {
    const n = parseStrictNumber(weightRaw)
    if (n === null) {
      errors.push('final_weight_invalid')
    } else if (n <= 0 || n > 100) {
      errors.push('final_weight_out_of_range')
    } else {
      finalWeight = n
    }
  }

  const targetRaw = input.targetGrade.trim()
  if (!targetRaw) {
    errors.push('target_empty')
  } else {
    const n = parseStrictNumber(targetRaw)
    if (n === null) {
      errors.push('target_invalid')
    } else if (n < 0 || n > 100) {
      errors.push('target_out_of_range')
    } else {
      targetGrade = n
    }
  }

  if (errors.length > 0 || currentGrade === null || finalWeight === null || targetGrade === null) {
    return { ok: false, errors }
  }

  const currentWeight = 100 - finalWeight
  const requiredScore = (targetGrade * 100 - currentGrade * currentWeight) / finalWeight
  const safeRequired = Math.abs(requiredScore) < 1e-12 ? 0 : requiredScore
  const status = classifyRequiredScore(safeRequired)
  const minPossibleGrade = (currentGrade * currentWeight) / 100
  const maxPossibleGrade = minPossibleGrade + finalWeight

  return {
    ok: true,
    currentGrade,
    finalWeight,
    currentWeight,
    targetGrade,
    requiredScore: safeRequired,
    requiredLetter: status === 'achievable' ? percentageToLetter(safeRequired) : null,
    status,
    maxPossibleGrade,
    minPossibleGrade,
  }
}

export function buildFinalGradeScenarios(
  currentGrade: number,
  finalWeight: number
): FinalGradeScenario[] {
  if (
    !Number.isFinite(currentGrade) ||
    !Number.isFinite(finalWeight) ||
    currentGrade < 0 ||
    currentGrade > 100 ||
    finalWeight <= 0 ||
    finalWeight > 100
  ) {
    return []
  }

  const currentWeight = 100 - finalWeight
  return TARGET_LETTER_SCORES.map(target => {
    const requiredScore = (target.minPercent * 100 - currentGrade * currentWeight) / finalWeight
    const safeRequired = Math.abs(requiredScore) < 1e-12 ? 0 : requiredScore
    return {
      letter: target.letter,
      targetPercent: target.minPercent,
      requiredScore: safeRequired,
      status: classifyRequiredScore(safeRequired),
    }
  })
}
