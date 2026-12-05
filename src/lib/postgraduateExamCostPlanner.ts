export type TargetSchoolType = 'normal' | 'project211' | 'project985' | 'hot_major'
export type PrepModeId = 'self_study' | 'online_course' | 'bootcamp' | 'one_on_one'
export type PrepStageId = 'foundation' | 'reinforcement' | 'sprint'

export const MIN_PREP_MONTHS = 1
export const MAX_PREP_MONTHS = 36
export const MAX_COURSE_FEE = 500_000
export const MAX_MATERIALS_COST = 100_000
export const MAX_EXAM_MOCK_FEE = 50_000
export const MAX_MONTHLY_EXPENSE = 50_000
export const MAX_MONTHLY_SALARY = 500_000

/** 二战追加一轮成本系数（含新版教材、模考加练、复试与备考周期缓冲） */
export const SECOND_ATTEMPT_COST_MULTIPLIER = 1.25

export interface SchoolTypePreset {
  id: TargetSchoolType
  defaultPrepMonths: number
  basePassRatePct: number
  materialsCost: number
  examAndMockFee: number
  courseFees: Record<PrepModeId, number>
}

export const SCHOOL_TYPE_PRESETS: Record<TargetSchoolType, SchoolTypePreset> = {
  normal: {
    id: 'normal',
    defaultPrepMonths: 8,
    basePassRatePct: 32,
    materialsCost: 800,
    examAndMockFee: 550,
    courseFees: {
      self_study: 0,
      online_course: 2400,
      bootcamp: 15000,
      one_on_one: 28000,
    },
  },
  project211: {
    id: 'project211',
    defaultPrepMonths: 10,
    basePassRatePct: 24,
    materialsCost: 1000,
    examAndMockFee: 650,
    courseFees: {
      self_study: 0,
      online_course: 2800,
      bootcamp: 18000,
      one_on_one: 34000,
    },
  },
  project985: {
    id: 'project985',
    defaultPrepMonths: 12,
    basePassRatePct: 16,
    materialsCost: 1300,
    examAndMockFee: 800,
    courseFees: {
      self_study: 0,
      online_course: 3400,
      bootcamp: 22000,
      one_on_one: 42000,
    },
  },
  hot_major: {
    id: 'hot_major',
    defaultPrepMonths: 12,
    basePassRatePct: 12,
    materialsCost: 1500,
    examAndMockFee: 950,
    courseFees: {
      self_study: 0,
      online_course: 3800,
      bootcamp: 26000,
      one_on_one: 48000,
    },
  },
}

const MODE_BASE_PASS_BOOST: Record<PrepModeId, number> = {
  self_study: 0,
  online_course: 6.5,
  bootcamp: 10.5,
  one_on_one: 14.5,
}

export interface PostgraduateExamInput {
  targetSchoolType: TargetSchoolType
  prepMonths: string
  prepMode: PrepModeId
  courseFee: string
  materialsCost: string
  examAndMockFee: string
  isRentingForPrep: boolean
  monthlyRent: string
  monthlyLiving: string
  isWorkingPrep: boolean
  currentMonthlySalary: string
  isSecondAttempt: boolean
}

export type PostgraduateExamErrorCode =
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
  | 'empty_monthly_rent'
  | 'invalid_monthly_rent'
  | 'monthly_rent_out_of_range'
  | 'empty_monthly_living'
  | 'invalid_monthly_living'
  | 'monthly_living_out_of_range'
  | 'empty_monthly_salary'
  | 'invalid_monthly_salary'
  | 'monthly_salary_out_of_range'

export interface PostgraduateExamError {
  code: PostgraduateExamErrorCode
}

export interface StageAllocation {
  id: PrepStageId
  months: number
  monthRangeLabel: string
  sharePct: number
  coursePortion: number
  materialsPortion: number
  examMockPortion: number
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
  /** 相比自学每提升 1% 通过率对应的额外直接成本（元/%），自学为 0 */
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

export interface PostgraduateExamResult {
  targetSchoolType: TargetSchoolType
  prepMonths: number
  prepMode: PrepModeId
  isRentingForPrep: boolean
  isWorkingPrep: boolean
  isSecondAttempt: boolean
  secondAttemptMultiplier: number

  courseFee: number
  materialsCost: number
  examAndMockFee: number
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

export function createDefaultPostgraduateExamInput(
  schoolType: TargetSchoolType = 'project211',
  prepMode: PrepModeId = 'online_course'
): PostgraduateExamInput {
  const preset = SCHOOL_TYPE_PRESETS[schoolType]
  return {
    targetSchoolType: schoolType,
    prepMonths: String(preset.defaultPrepMonths),
    prepMode,
    courseFee: String(preset.courseFees[prepMode]),
    materialsCost: String(preset.materialsCost),
    examAndMockFee: String(preset.examAndMockFee),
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
  emptyCode: PostgraduateExamErrorCode,
  invalidCode: PostgraduateExamErrorCode,
  rangeCode: PostgraduateExamErrorCode,
  integerOnly = false
): { value: number } | { error: PostgraduateExamError } {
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
 * 计算不同备考模式在不同备考时长下的通过率吸收系数：
 * 集训班在极短备考期（<=5个月）吸收不充分且月摊销昂贵；
 * 9-15个月系统全周期备考时吸收系数最高；超长备考（>15个月）略微边际递减。
 */
function getDurationAbsorptionFactor(mode: PrepModeId, prepMonths: number): number {
  if (mode === 'self_study') return 1.0
  if (mode === 'online_course') {
    if (prepMonths < 5) return 0.85
    if (prepMonths <= 14) return 1.05
    return 1.0
  }
  if (mode === 'bootcamp') {
    if (prepMonths <= 5) return 0.72
    if (prepMonths <= 8) return 0.92
    if (prepMonths <= 15) return 1.22
    return 1.1
  }
  // one_on_one
  if (prepMonths <= 4) return 0.88
  if (prepMonths <= 14) return 1.08
  return 1.02
}

function computePassRatePct(
  schoolType: TargetSchoolType,
  mode: PrepModeId,
  prepMonths: number,
  isWorkingPrep: boolean,
  isSecondAttempt: boolean
): number {
  const base = SCHOOL_TYPE_PRESETS[schoolType].basePassRatePct
  const durationFactor = getDurationAbsorptionFactor(mode, prepMonths)
  const boost = MODE_BASE_PASS_BOOST[mode] * durationFactor
  const prepLengthBonus = Math.min(4, Math.max(-3, (prepMonths - 8) * 0.45))
  const workingPenalty = isWorkingPrep ? -3.0 : 0
  const secondAttemptBonus = isSecondAttempt ? 4.0 : 0

  const raw = base + boost + prepLengthBonus + workingPenalty + secondAttemptBonus
  return Math.round(Math.min(85, Math.max(5, raw)) * 10) / 10
}

function splitStageMonths(prepMonths: number): [number, number, number] {
  if (prepMonths === 1) return [0, 0, 1]
  if (prepMonths === 2) return [1, 0, 1]
  const foundation = Math.max(1, Math.round(prepMonths * 0.4))
  const reinforcement = Math.max(1, Math.round(prepMonths * 0.35))
  const sprint = Math.max(1, prepMonths - foundation - reinforcement)
  // 若总和超出（例如 prepMonths=3 时 1+1+1=3 刚好，一般不会超，保险起见校正）
  const sum = foundation + reinforcement + sprint
  if (sum !== prepMonths) {
    return [foundation, Math.max(0, reinforcement - (sum - prepMonths)), sprint]
  }
  return [foundation, reinforcement, sprint]
}

/**
 * 按精确整数元分摊到基础/强化/冲刺三阶段，确保三阶段合计严格等于 totalDirectCost。
 */
function buildStageAllocations(
  prepMonths: number,
  courseFee: number,
  materialsCost: number,
  examAndMockFee: number,
  totalLivingAndRent: number,
  secondAttemptExtraCost: number,
  totalDirectCost: number
): StageAllocation[] {
  const [m1, m2, m3] = splitStageMonths(prepMonths)
  const stageMonths = [m1, m2, m3]
  const ids: PrepStageId[] = ['foundation', 'reinforcement', 'sprint']

  // 各大类费用在三阶段的分配权重（确保 months === 0 的阶段不分配费用，以保证月度计划与阶段合计一致）
  const courseWeights =
    m1 === 0 && m2 === 0 ? [0, 0, 1] : m2 === 0 ? [0.7, 0, 0.3] : [0.6, 0.3, 0.1]
  const materialsWeights =
    m1 === 0 && m2 === 0 ? [0, 0, 1] : m2 === 0 ? [0.65, 0, 0.35] : [0.55, 0.3, 0.15]
  const examWeights =
    m1 === 0 && m2 === 0 ? [0, 0, 1] : m2 === 0 ? [0.2, 0, 0.8] : [0.1, 0.25, 0.65]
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
  const lrSplit = splitByWeights(totalLivingAndRent, timeWeights)
  const saSplit = splitByWeights(secondAttemptExtraCost, timeWeights)

  const rawTotals = [0, 1, 2].map(
    i => cSplit[i] + matSplit[i] + exSplit[i] + lrSplit[i] + saSplit[i]
  )
  // 校正因分项四舍五入可能带来的 1 元差额到冲刺阶段（确保总和严格相等）
  const diff = totalDirectCost - (rawTotals[0] + rawTotals[1] + rawTotals[2])
  saSplit[2] += diff

  let cursor = 1
  return ids.map((id, i) => {
    const months = stageMonths[i]
    const startM = cursor
    const endM = cursor + months - 1
    cursor += months
    const rangeLabel = months === 0 ? '-' : startM === endM ? `M${startM}` : `M${startM}-M${endM}`
    const totalAmount = cSplit[i] + matSplit[i] + exSplit[i] + lrSplit[i] + saSplit[i]
    const sharePct = totalDirectCost > 0 ? Math.round((totalAmount / totalDirectCost) * 1000) / 10 : 0
    return {
      id,
      months,
      monthRangeLabel: rangeLabel,
      sharePct,
      coursePortion: cSplit[i],
      materialsPortion: matSplit[i],
      examMockPortion: exSplit[i],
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
  for (let i = 0; i < s3.months; i++) monthStages.push('sprint')

  // 将各阶段的 milestone（报班+资料+模考报名）、生活房租、二战系数缓冲均摊到阶段内各月，并把余数并入阶段首月/末月
  const stageMap: Record<PrepStageId, StageAllocation> = {
    foundation: s1,
    reinforcement: s2,
    sprint: s3,
  }

  const perStageMonthIdx: Record<PrepStageId, number> = {
    foundation: 0,
    reinforcement: 0,
    sprint: 0,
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

    const milestoneTotal = st.coursePortion + st.materialsPortion + st.examMockPortion
    // 阶段首月集中采购教材/报班/报名费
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

export function calculatePostgraduateExamCost(
  input: PostgraduateExamInput
): { result: PostgraduateExamResult } | { error: PostgraduateExamError } {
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
  const totalRentCost = Math.round(monthlyRentValue * prepMonths)
  const totalLivingCost = Math.round(livingRes.value * prepMonths)
  const currentMonthlySalary = Math.round(salaryRes.value)

  const secondAttemptMultiplier = input.isSecondAttempt ? SECOND_ATTEMPT_COST_MULTIPLIER : 1.0
  const baseDirectCost =
    courseFee + materialsCost + examAndMockFee + totalRentCost + totalLivingCost
  const totalDirectCost = Math.round(baseDirectCost * secondAttemptMultiplier)
  const secondAttemptExtraCost = totalDirectCost - baseDirectCost

  const fullTimeOpportunityCost = Math.round(currentMonthlySalary * prepMonths)
  const activeOpportunityCost = input.isWorkingPrep ? 0 : fullTimeOpportunityCost
  const totalComprehensiveCost = totalDirectCost + activeOpportunityCost
  const monthlyDirectAverage = Math.round(totalDirectCost / prepMonths)

  const stageAllocations = buildStageAllocations(
    prepMonths,
    courseFee,
    materialsCost,
    examAndMockFee,
    totalRentCost + totalLivingCost,
    secondAttemptExtraCost,
    totalDirectCost
  )

  const monthlyPlan = buildMonthlyPlan(prepMonths, stageAllocations, totalDirectCost)

  // 横向对比 4 种报班方式
  const preset = SCHOOL_TYPE_PRESETS[input.targetSchoolType]
  const modeIds: PrepModeId[] = ['self_study', 'online_course', 'bootcamp', 'one_on_one']
  const nonCourseDirectBase =
    materialsCost + examAndMockFee + totalRentCost + totalLivingCost

  const selfStudyPassRatePct = computePassRatePct(
    input.targetSchoolType,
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
      input.targetSchoolType,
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

    // 性价比评分：通过率 / 直接总成本（万元）并考虑报班边际回报与时长摊销
    const costInWan = Math.max(0.2, modeDirectTotal / 10_000)
    const rawEfficiency =
      (estimatedPassRatePct * (modeId === 'online_course' ? 1.15 : modeId === 'bootcamp' ? getDurationAbsorptionFactor('bootcamp', prepMonths) : 1.0)) /
      costInWan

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
  let mostExpensiveModeId: PrepModeId = 'one_on_one'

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

  // 二战若已选面授集训或一对一，改用网课+专项刷题可压缩的重复报班支出估算
  const repeatCourseSavingsPotential =
    input.isSecondAttempt && courseFee > preset.courseFees.online_course * 0.5
      ? Math.round((courseFee - Math.min(courseFee, Math.round(preset.courseFees.online_course * 0.5))) * secondAttemptMultiplier)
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
      targetSchoolType: input.targetSchoolType,
      prepMonths,
      prepMode: input.prepMode,
      isRentingForPrep: input.isRentingForPrep,
      isWorkingPrep: input.isWorkingPrep,
      isSecondAttempt: input.isSecondAttempt,
      secondAttemptMultiplier,
      courseFee,
      materialsCost,
      examAndMockFee,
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
