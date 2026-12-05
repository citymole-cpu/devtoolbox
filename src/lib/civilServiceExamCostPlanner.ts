export type CivilExamType =
  | 'national'
  | 'provincial'
  | 'selected_grad'
  | 'public_institution'

export type PrepModeId =
  | 'self_study'
  | 'online_course'
  | 'offline_class'
  | 'closed_bootcamp'
  | 'interview_one_on_one'

export type PrepStageId = 'foundation' | 'reinforcement' | 'sprint_interview'

export const MIN_PREP_MONTHS = 1
export const MAX_PREP_MONTHS = 36
export const MAX_COURSE_FEE = 500_000
export const MAX_MATERIALS_COST = 100_000
export const MAX_EXAM_MOCK_FEE = 50_000
export const MAX_TRAVEL_COST = 100_000
export const MAX_MONTHLY_EXPENSE = 50_000
export const MAX_MONTHLY_SALARY = 500_000

/** 二战追加一轮成本系数（含新版行测申论教材、模考加练、多轮往返差旅与备考周期缓冲） */
export const SECOND_ATTEMPT_COST_MULTIPLIER = 1.25

export interface CivilExamPreset {
  id: CivilExamType
  defaultPrepMonths: number
  basePassRatePct: number
  materialsCost: number
  examAndMockFee: number
  defaultTravelCost: number
  courseFees: Record<PrepModeId, number>
}

export const CIVIL_EXAM_PRESETS: Record<CivilExamType, CivilExamPreset> = {
  national: {
    id: 'national',
    defaultPrepMonths: 9,
    basePassRatePct: 12,
    materialsCost: 900,
    examAndMockFee: 450,
    defaultTravelCost: 1200,
    courseFees: {
      self_study: 0,
      online_course: 2600,
      offline_class: 11800,
      closed_bootcamp: 24000,
      interview_one_on_one: 36000,
    },
  },
  provincial: {
    id: 'provincial',
    defaultPrepMonths: 8,
    basePassRatePct: 16,
    materialsCost: 800,
    examAndMockFee: 400,
    defaultTravelCost: 800,
    courseFees: {
      self_study: 0,
      online_course: 2200,
      offline_class: 9800,
      closed_bootcamp: 19800,
      interview_one_on_one: 30000,
    },
  },
  selected_grad: {
    id: 'selected_grad',
    defaultPrepMonths: 7,
    basePassRatePct: 20,
    materialsCost: 750,
    examAndMockFee: 350,
    defaultTravelCost: 1000,
    courseFees: {
      self_study: 0,
      online_course: 2400,
      offline_class: 10800,
      closed_bootcamp: 21000,
      interview_one_on_one: 32000,
    },
  },
  public_institution: {
    id: 'public_institution',
    defaultPrepMonths: 6,
    basePassRatePct: 22,
    materialsCost: 650,
    examAndMockFee: 300,
    defaultTravelCost: 600,
    courseFees: {
      self_study: 0,
      online_course: 1800,
      offline_class: 7800,
      closed_bootcamp: 15800,
      interview_one_on_one: 24000,
    },
  },
}

const MODE_BASE_PASS_BOOST: Record<PrepModeId, number> = {
  self_study: 0,
  online_course: 5.5,
  offline_class: 8.5,
  closed_bootcamp: 11.5,
  interview_one_on_one: 14.5,
}

export interface CivilServiceExamInput {
  examType: CivilExamType
  prepMonths: string
  prepMode: PrepModeId
  courseFee: string
  materialsCost: string
  examAndMockFee: string
  isRemoteExam: boolean
  travelCost: string
  isRentingForPrep: boolean
  monthlyRent: string
  monthlyLiving: string
  isWorkingPrep: boolean
  currentMonthlySalary: string
  isSecondAttempt: boolean
}

export type CivilServiceExamErrorCode =
  | 'empty_prep_months'
  | 'invalid_prep_months'
  | 'prep_months_out_of_range'
  | 'empty_course_fee'
  | 'invalid_course_fee'
  | 'course_fee_out_of_range'
  | 'empty_materials_cost'
  | 'invalid_materials_cost'
  | 'materials_cost_out_of_range'
  | 'empty_exam_mock_fee'
  | 'invalid_exam_mock_fee'
  | 'exam_mock_fee_out_of_range'
  | 'empty_travel_cost'
  | 'invalid_travel_cost'
  | 'travel_cost_out_of_range'
  | 'empty_monthly_rent'
  | 'invalid_monthly_rent'
  | 'monthly_rent_out_of_range'
  | 'empty_monthly_living'
  | 'invalid_monthly_living'
  | 'monthly_living_out_of_range'
  | 'empty_monthly_salary'
  | 'invalid_monthly_salary'
  | 'monthly_salary_out_of_range'

export interface CivilServiceExamError {
  code: CivilServiceExamErrorCode
}

export interface StageAllocation {
  id: PrepStageId
  months: number
  monthRangeLabel: string
  sharePct: number
  coursePortion: number
  materialsPortion: number
  examMockPortion: number
  travelPortion: number
  livingAndRentPortion: number
  secondAttemptPortion: number
  totalAmount: number
}

export interface PrepModeComparisonItem {
  id: PrepModeId
  courseFee: number
  monthlyCourseCost: number
  directTotalCost: number
  comprehensiveTotalCost: number
  diffVsSelfStudy: number
  estimatedPassRatePct: number
  passRateGainPct: number
  /** 相比自学每提升 1% 参考通过率对应的额外投入（元/%），自学为 0 */
  costPerPassGainPct: number
  /** 综合性价比评分（0–100，越高越划算） */
  valueScore: number
  isSelected: boolean
  isCheapest: boolean
  isMostExpensive: boolean
  isBestValue: boolean
}

export interface MonthlyPlanRow {
  monthIndex: number
  stageId: PrepStageId
  milestoneSpend: number
  livingAndRentSpend: number
  secondAttemptBufferSpend: number
  totalMonthSpend: number
  cumulativeSpend: number
  suggestedMonthlySaving: number
  cumulativeSavings: number
}

export interface WorkModeComparison {
  fullTimeDirectCost: number
  fullTimeOpportunityCost: number
  fullTimeComprehensiveCost: number
  inServiceDirectCost: number
  inServiceOpportunityCost: number
  inServiceIncomeEarned: number
  inServiceNetBalance: number
  opportunityExceedsDirectCost: boolean
  opportunityToDirectRatio: number
}

export interface CivilServiceExamResult {
  examType: CivilExamType
  prepMonths: number
  prepMode: PrepModeId
  isRemoteExam: boolean
  isRentingForPrep: boolean
  isWorkingPrep: boolean
  isSecondAttempt: boolean
  secondAttemptMultiplier: number

  courseFee: number
  materialsCost: number
  examAndMockFee: number
  travelCost: number
  totalRentCost: number
  totalLivingCost: number
  baseDirectCost: number
  secondAttemptExtraCost: number
  totalDirectCost: number

  monthlyDirectAverage: number
  activeOpportunityCost: number
  totalComprehensiveCost: number
  currentMonthlySalary: number

  stageAllocations: StageAllocation[]
  modeComparisons: PrepModeComparisonItem[]
  bestValueModeId: PrepModeId
  cheapestModeId: PrepModeId
  mostExpensiveModeId: PrepModeId

  selectedPassRatePct: number
  selfStudyPassRatePct: number
  diffVsSelfStudy: number
  repeatCourseSavingsPotential: number

  workModeComparison: WorkModeComparison
  monthlyPlan: MonthlyPlanRow[]
}

export function createDefaultCivilServiceExamInput(
  examType: CivilExamType = 'national',
  prepMode: PrepModeId = 'online_course'
): CivilServiceExamInput {
  const preset = CIVIL_EXAM_PRESETS[examType]
  return {
    examType,
    prepMonths: String(preset.defaultPrepMonths),
    prepMode,
    courseFee: String(preset.courseFees[prepMode]),
    materialsCost: String(preset.materialsCost),
    examAndMockFee: String(preset.examAndMockFee),
    isRemoteExam: false,
    travelCost: String(preset.defaultTravelCost),
    isRentingForPrep: false,
    monthlyRent: '1200',
    monthlyLiving: '1500',
    isWorkingPrep: false,
    currentMonthlySalary: '7000',
    isSecondAttempt: false,
  }
}

function parseNumberField(
  raw: string,
  min: number,
  max: number,
  emptyCode: CivilServiceExamErrorCode,
  invalidCode: CivilServiceExamErrorCode,
  rangeCode: CivilServiceExamErrorCode,
  integerOnly = false
): { value: number } | { error: CivilServiceExamError } {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { error: { code: emptyCode } }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || (integerOnly && !Number.isInteger(num))) {
    return { error: { code: invalidCode } }
  }
  if (num < min || num > max) {
    return { error: { code: rangeCode } }
  }
  return { value: num }
}

/**
 * 计算不同报班方式在不同备考时长下的课程吸收与摊销效率系数：
 * 封闭集训营在极短周期（<=4 个月）吸收不充分且月摊销极高；
 * 在 8–14 个月完整备考周期下，集训与专项模块消化更充分。
 */
function getDurationAbsorptionFactor(mode: PrepModeId, prepMonths: number): number {
  if (mode === 'self_study') return 1.0
  if (mode === 'online_course') {
    if (prepMonths < 4) return 0.88
    if (prepMonths <= 12) return 1.08
    return 1.02
  }
  if (mode === 'offline_class') {
    if (prepMonths <= 4) return 0.82
    if (prepMonths <= 10) return 1.05
    return 0.98
  }
  if (mode === 'closed_bootcamp') {
    if (prepMonths <= 4) return 0.70
    if (prepMonths <= 7) return 0.92
    if (prepMonths <= 14) return 1.24
    return 1.12
  }
  // interview_one_on_one
  if (prepMonths <= 4) return 0.90
  if (prepMonths <= 12) return 1.06
  return 1.00
}

function computePassRatePct(
  examType: CivilExamType,
  mode: PrepModeId,
  prepMonths: number,
  isWorkingPrep: boolean,
  isSecondAttempt: boolean
): number {
  const base = CIVIL_EXAM_PRESETS[examType].basePassRatePct
  const durationFactor = getDurationAbsorptionFactor(mode, prepMonths)
  const boost = MODE_BASE_PASS_BOOST[mode] * durationFactor
  const prepLengthBonus = Math.min(4.5, Math.max(-3.0, (prepMonths - 7) * 0.5))
  const workingPenalty = isWorkingPrep ? -2.5 : 0
  const secondAttemptBonus = isSecondAttempt ? 3.5 : 0

  const raw = base + boost + prepLengthBonus + workingPenalty + secondAttemptBonus
  return Math.round(Math.min(80, Math.max(4, raw)) * 10) / 10
}

function splitStageMonths(prepMonths: number): [number, number, number] {
  if (prepMonths === 1) return [0, 0, 1]
  if (prepMonths === 2) return [1, 0, 1]
  const foundation = Math.max(1, Math.round(prepMonths * 0.4))
  const reinforcement = Math.max(1, Math.round(prepMonths * 0.35))
  const sprint = Math.max(1, prepMonths - foundation - reinforcement)
  const sum = foundation + reinforcement + sprint
  if (sum !== prepMonths) {
    return [foundation, Math.max(0, reinforcement - (sum - prepMonths)), sprint]
  }
  return [foundation, reinforcement, sprint]
}

/**
 * 将备考总直接成本按整数元分摊至基础、强化、冲刺+面试三个阶段，
 * 确保三阶段资金合计严格等于 totalDirectCost。
 */
function buildStageAllocations(
  prepMonths: number,
  prepMode: PrepModeId,
  courseFee: number,
  materialsCost: number,
  examAndMockFee: number,
  travelCost: number,
  totalLivingAndRent: number,
  secondAttemptExtraCost: number,
  totalDirectCost: number
): StageAllocation[] {
  const [m1, m2, m3] = splitStageMonths(prepMonths)
  const stageMonths = [m1, m2, m3]
  const ids: PrepStageId[] = ['foundation', 'reinforcement', 'sprint_interview']

  const isInterviewFocus = prepMode === 'interview_one_on_one'
  const courseWeights =
    m1 === 0 && m2 === 0
      ? [0, 0, 1]
      : m2 === 0
      ? isInterviewFocus
        ? [0.45, 0, 0.55]
        : [0.65, 0, 0.35]
      : isInterviewFocus
      ? [0.35, 0.25, 0.40]
      : [0.55, 0.30, 0.15]

  const materialsWeights =
    m1 === 0 && m2 === 0 ? [0, 0, 1] : m2 === 0 ? [0.65, 0, 0.35] : [0.55, 0.30, 0.15]
  const examWeights =
    m1 === 0 && m2 === 0 ? [0, 0, 1] : m2 === 0 ? [0.20, 0, 0.80] : [0.10, 0.25, 0.65]
  const travelWeights =
    m1 === 0 && m2 === 0 ? [0, 0, 1] : m2 === 0 ? [0.15, 0, 0.85] : [0.05, 0.15, 0.80]
  const timeWeights = stageMonths.map(m => m / prepMonths)

  const splitByWeights = (total: number, w: number[]): [number, number, number] => {
    const a = Math.round(total * w[0])
    const b = Math.round(total * w[1])
    const c = total - a - b
    return [a, b, c]
  }

  const cSplit = splitByWeights(courseFee, courseWeights)
  const matSplit = splitByWeights(materialsCost, materialsWeights)
  const exSplit = splitByWeights(examAndMockFee, examWeights)
  const trSplit = splitByWeights(travelCost, travelWeights)
  const lrSplit = splitByWeights(totalLivingAndRent, timeWeights)
  const saSplit = splitByWeights(secondAttemptExtraCost, timeWeights)

  const rawTotals = [0, 1, 2].map(
    i => cSplit[i] + matSplit[i] + exSplit[i] + trSplit[i] + lrSplit[i] + saSplit[i]
  )
  const diff = totalDirectCost - (rawTotals[0] + rawTotals[1] + rawTotals[2])
  saSplit[2] += diff

  let cursor = 1
  return ids.map((id, i) => {
    const months = stageMonths[i]
    const startM = cursor
    const endM = cursor + months - 1
    cursor += months
    const rangeLabel = months === 0 ? '-' : startM === endM ? `M${startM}` : `M${startM}-M${endM}`
    const totalAmount =
      cSplit[i] + matSplit[i] + exSplit[i] + trSplit[i] + lrSplit[i] + saSplit[i]
    const sharePct =
      totalDirectCost > 0 ? Math.round((totalAmount / totalDirectCost) * 1000) / 10 : 0
    return {
      id,
      months,
      monthRangeLabel: rangeLabel,
      sharePct,
      coursePortion: cSplit[i],
      materialsPortion: matSplit[i],
      examMockPortion: exSplit[i],
      travelPortion: trSplit[i],
      livingAndRentPortion: lrSplit[i],
      secondAttemptPortion: saSplit[i],
      totalAmount,
    }
  })
}

function buildMonthlyPlan(
  prepMonths: number,
  stageAllocations: StageAllocation[],
  totalDirectCost: number
): MonthlyPlanRow[] {
  const [s1, s2, s3] = stageAllocations
  const monthStages: PrepStageId[] = []
  for (let i = 0; i < s1.months; i++) monthStages.push('foundation')
  for (let i = 0; i < s2.months; i++) monthStages.push('reinforcement')
  for (let i = 0; i < s3.months; i++) monthStages.push('sprint_interview')

  const stageMap: Record<PrepStageId, StageAllocation> = {
    foundation: s1,
    reinforcement: s2,
    sprint_interview: s3,
  }

  const perStageMonthIdx: Record<PrepStageId, number> = {
    foundation: 0,
    reinforcement: 0,
    sprint_interview: 0,
  }

  const baseMonthlySaving = Math.floor(totalDirectCost / prepMonths)
  const savingRemainder = totalDirectCost - baseMonthlySaving * prepMonths

  let cumulativeSpend = 0
  let cumulativeSavings = 0

  return monthStages.map((stageId, idx) => {
    const st = stageMap[stageId]
    const mCount = Math.max(1, st.months)
    const posInStage = perStageMonthIdx[stageId]
    perStageMonthIdx[stageId] += 1

    const milestoneTotal =
      st.coursePortion + st.materialsPortion + st.examMockPortion + st.travelPortion
    const milestoneSpend = posInStage === 0 ? milestoneTotal : 0

    const lrBase = Math.floor(st.livingAndRentPortion / mCount)
    const lrRem = st.livingAndRentPortion - lrBase * mCount
    const livingAndRentSpend = lrBase + (posInStage === 0 ? lrRem : 0)

    const saBase = Math.floor(st.secondAttemptPortion / mCount)
    const saRem = st.secondAttemptPortion - saBase * mCount
    const secondAttemptBufferSpend = saBase + (posInStage === 0 ? saRem : 0)

    const totalMonthSpend = milestoneSpend + livingAndRentSpend + secondAttemptBufferSpend
    cumulativeSpend += totalMonthSpend

    const suggestedMonthlySaving = baseMonthlySaving + (idx < savingRemainder ? 1 : 0)
    cumulativeSavings += suggestedMonthlySaving

    return {
      monthIndex: idx + 1,
      stageId,
      milestoneSpend,
      livingAndRentSpend,
      secondAttemptBufferSpend,
      totalMonthSpend,
      cumulativeSpend,
      suggestedMonthlySaving,
      cumulativeSavings,
    }
  })
}

export function calculateCivilServiceExamCost(
  input: CivilServiceExamInput
): { result: CivilServiceExamResult } | { error: CivilServiceExamError } {
  const prepMonthsRes = parseNumberField(
    input.prepMonths,
    MIN_PREP_MONTHS,
    MAX_PREP_MONTHS,
    'empty_prep_months',
    'invalid_prep_months',
    'prep_months_out_of_range',
    true
  )
  if ('error' in prepMonthsRes) return prepMonthsRes

  const courseFeeRes = parseNumberField(
    input.courseFee,
    0,
    MAX_COURSE_FEE,
    'empty_course_fee',
    'invalid_course_fee',
    'course_fee_out_of_range'
  )
  if ('error' in courseFeeRes) return courseFeeRes

  const materialsRes = parseNumberField(
    input.materialsCost,
    0,
    MAX_MATERIALS_COST,
    'empty_materials_cost',
    'invalid_materials_cost',
    'materials_cost_out_of_range'
  )
  if ('error' in materialsRes) return materialsRes

  const examMockRes = parseNumberField(
    input.examAndMockFee,
    0,
    MAX_EXAM_MOCK_FEE,
    'empty_exam_mock_fee',
    'invalid_exam_mock_fee',
    'exam_mock_fee_out_of_range'
  )
  if ('error' in examMockRes) return examMockRes

  let travelCostValue = 0
  if (input.isRemoteExam) {
    const travelRes = parseNumberField(
      input.travelCost,
      0,
      MAX_TRAVEL_COST,
      'empty_travel_cost',
      'invalid_travel_cost',
      'travel_cost_out_of_range'
    )
    if ('error' in travelRes) return travelRes
    travelCostValue = travelRes.value
  }

  let monthlyRentValue = 0
  if (input.isRentingForPrep) {
    const rentRes = parseNumberField(
      input.monthlyRent,
      0,
      MAX_MONTHLY_EXPENSE,
      'empty_monthly_rent',
      'invalid_monthly_rent',
      'monthly_rent_out_of_range'
    )
    if ('error' in rentRes) return rentRes
    monthlyRentValue = rentRes.value
  }

  const livingRes = parseNumberField(
    input.monthlyLiving,
    0,
    MAX_MONTHLY_EXPENSE,
    'empty_monthly_living',
    'invalid_monthly_living',
    'monthly_living_out_of_range'
  )
  if ('error' in livingRes) return livingRes

  const salaryRes = parseNumberField(
    input.currentMonthlySalary,
    0,
    MAX_MONTHLY_SALARY,
    'empty_monthly_salary',
    'invalid_monthly_salary',
    'monthly_salary_out_of_range'
  )
  if ('error' in salaryRes) return salaryRes

  const prepMonths = prepMonthsRes.value
  const courseFee = Math.round(courseFeeRes.value)
  const materialsCost = Math.round(materialsRes.value)
  const examAndMockFee = Math.round(examMockRes.value)
  const travelCost = Math.round(travelCostValue)
  const totalRentCost = Math.round(monthlyRentValue * prepMonths)
  const totalLivingCost = Math.round(livingRes.value * prepMonths)
  const currentMonthlySalary = Math.round(salaryRes.value)

  const secondAttemptMultiplier = input.isSecondAttempt ? SECOND_ATTEMPT_COST_MULTIPLIER : 1.0
  const baseDirectCost =
    courseFee + materialsCost + examAndMockFee + travelCost + totalRentCost + totalLivingCost
  const totalDirectCost = Math.round(baseDirectCost * secondAttemptMultiplier)
  const secondAttemptExtraCost = totalDirectCost - baseDirectCost

  const fullTimeOpportunityCost = Math.round(currentMonthlySalary * prepMonths)
  const activeOpportunityCost = input.isWorkingPrep ? 0 : fullTimeOpportunityCost
  const totalComprehensiveCost = totalDirectCost + activeOpportunityCost
  const monthlyDirectAverage = Math.round(totalDirectCost / prepMonths)

  const stageAllocations = buildStageAllocations(
    prepMonths,
    input.prepMode,
    courseFee,
    materialsCost,
    examAndMockFee,
    travelCost,
    totalRentCost + totalLivingCost,
    secondAttemptExtraCost,
    totalDirectCost
  )

  const monthlyPlan = buildMonthlyPlan(prepMonths, stageAllocations, totalDirectCost)

  // 横向对比 5 种报班方式
  const preset = CIVIL_EXAM_PRESETS[input.examType]
  const modeIds: PrepModeId[] = [
    'self_study',
    'online_course',
    'offline_class',
    'closed_bootcamp',
    'interview_one_on_one',
  ]
  const nonCourseDirectBase =
    materialsCost + examAndMockFee + travelCost + totalRentCost + totalLivingCost

  const selfStudyPassRatePct = computePassRatePct(
    input.examType,
    'self_study',
    prepMonths,
    input.isWorkingPrep,
    input.isSecondAttempt
  )

  const rawModes = modeIds.map(modeId => {
    const modeCourseFee =
      modeId === input.prepMode ? courseFee : preset.courseFees[modeId]
    const modeBaseDirect = nonCourseDirectBase + modeCourseFee
    const modeDirectTotal = Math.round(modeBaseDirect * secondAttemptMultiplier)
    const modeComprehensive = modeDirectTotal + activeOpportunityCost
    const monthlyCourseCost = Math.round(modeCourseFee / prepMonths)
    const estimatedPassRatePct = computePassRatePct(
      input.examType,
      modeId,
      prepMonths,
      input.isWorkingPrep,
      input.isSecondAttempt
    )
    const passRateGainPct = Math.round((estimatedPassRatePct - selfStudyPassRatePct) * 10) / 10
    const costPerPassGainPct =
      passRateGainPct > 0 && modeCourseFee > 0
        ? Math.round((modeCourseFee * secondAttemptMultiplier) / passRateGainPct)
        : 0

    // 性价比评分：兼顾参考上岸率、总直接成本与备考周期对课程吸收的增益
    const costInWan = Math.max(0.25, modeDirectTotal / 10_000)
    const absorptionBoost =
      modeId === 'online_course'
        ? 1.15
        : modeId === 'closed_bootcamp'
        ? getDurationAbsorptionFactor('closed_bootcamp', prepMonths)
        : modeId === 'offline_class'
        ? getDurationAbsorptionFactor('offline_class', prepMonths)
        : 1.0
    const rawEfficiency = (estimatedPassRatePct * absorptionBoost) / costInWan

    return {
      id: modeId,
      courseFee: modeCourseFee,
      monthlyCourseCost,
      directTotalCost: modeDirectTotal,
      comprehensiveTotalCost: modeComprehensive,
      estimatedPassRatePct,
      passRateGainPct,
      costPerPassGainPct,
      rawEfficiency,
    }
  })

  const selfStudyDirectCost = rawModes[0].directTotalCost
  const maxRawEff = Math.max(...rawModes.map(m => m.rawEfficiency), 1)
  const minDirect = Math.min(...rawModes.map(m => m.directTotalCost))
  const maxDirect = Math.max(...rawModes.map(m => m.directTotalCost))

  let bestValueModeId: PrepModeId = 'online_course'
  let bestEff = -1
  let cheapestModeId: PrepModeId = 'self_study'
  let mostExpensiveModeId: PrepModeId = 'interview_one_on_one'

  for (const item of rawModes) {
    if (item.rawEfficiency > bestEff) {
      bestEff = item.rawEfficiency
      bestValueModeId = item.id
    }
    if (item.directTotalCost === minDirect) cheapestModeId = item.id
    if (item.directTotalCost === maxDirect) mostExpensiveModeId = item.id
  }

  const modeComparisons: PrepModeComparisonItem[] = rawModes.map(item => ({
    id: item.id,
    courseFee: item.courseFee,
    monthlyCourseCost: item.monthlyCourseCost,
    directTotalCost: item.directTotalCost,
    comprehensiveTotalCost: item.comprehensiveTotalCost,
    diffVsSelfStudy: item.directTotalCost - selfStudyDirectCost,
    estimatedPassRatePct: item.estimatedPassRatePct,
    passRateGainPct: item.passRateGainPct,
    costPerPassGainPct: item.costPerPassGainPct,
    valueScore: Math.round((item.rawEfficiency / maxRawEff) * 100),
    isSelected: item.id === input.prepMode,
    isCheapest: item.directTotalCost === minDirect,
    isMostExpensive: item.directTotalCost === maxDirect,
    isBestValue: item.id === bestValueModeId,
  }))

  const selectedComparison = modeComparisons.find(m => m.id === input.prepMode)!
  const onlineComparison = modeComparisons.find(m => m.id === 'online_course')!

  // 二战若选用高价面授/集训/一对一，改用网课+专项真题刷题可压缩的重复报班支出估算
  const repeatCourseSavingsPotential =
    input.isSecondAttempt && courseFee > preset.courseFees.online_course * 0.5
      ? Math.round(
          (courseFee - Math.min(courseFee, Math.round(preset.courseFees.online_course * 0.5))) *
            secondAttemptMultiplier
        )
      : 0

  const opportunityExceedsDirectCost = fullTimeOpportunityCost > totalDirectCost
  const opportunityToDirectRatio =
    totalDirectCost > 0
      ? Math.round((fullTimeOpportunityCost / totalDirectCost) * 100) / 100
      : 0

  const workModeComparison: WorkModeComparison = {
    fullTimeDirectCost: totalDirectCost,
    fullTimeOpportunityCost,
    fullTimeComprehensiveCost: totalDirectCost + fullTimeOpportunityCost,
    inServiceDirectCost: totalDirectCost,
    inServiceOpportunityCost: 0,
    inServiceIncomeEarned: fullTimeOpportunityCost,
    inServiceNetBalance: fullTimeOpportunityCost - totalDirectCost,
    opportunityExceedsDirectCost,
    opportunityToDirectRatio,
  }

  return {
    result: {
      examType: input.examType,
      prepMonths,
      prepMode: input.prepMode,
      isRemoteExam: input.isRemoteExam,
      isRentingForPrep: input.isRentingForPrep,
      isWorkingPrep: input.isWorkingPrep,
      isSecondAttempt: input.isSecondAttempt,
      secondAttemptMultiplier,
      courseFee,
      materialsCost,
      examAndMockFee,
      travelCost,
      totalRentCost,
      totalLivingCost,
      baseDirectCost,
      secondAttemptExtraCost,
      totalDirectCost,
      monthlyDirectAverage,
      activeOpportunityCost,
      totalComprehensiveCost,
      currentMonthlySalary,
      stageAllocations,
      modeComparisons,
      bestValueModeId: bestValueModeId ?? onlineComparison.id,
      cheapestModeId,
      mostExpensiveModeId,
      selectedPassRatePct: selectedComparison.estimatedPassRatePct,
      selfStudyPassRatePct,
      diffVsSelfStudy: selectedComparison.diffVsSelfStudy,
      repeatCourseSavingsPotential,
      workModeComparison,
      monthlyPlan,
    },
  }
}
