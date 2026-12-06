export type ChildAgeStage = 'preschool' | 'primary_low' | 'primary_high' | 'middle_high'
export type BillingMode = 'per_lesson' | 'per_semester' | 'per_year'
export type CourseGroup = 'academic' | 'interest'
export type CourseCategoryId =
  | 'academic_tutoring'
  | 'english'
  | 'coding'
  | 'piano'
  | 'art'
  | 'sports'
  | 'dance'

export type BudgetAlertLevel = 'zero' | 'healthy' | 'moderate' | 'overspending'
export type ComparisonPlanId = 'all_enrolled' | 'top_three' | 'interest_only'

export const COURSE_CATEGORY_ORDER: CourseCategoryId[] = [
  'academic_tutoring',
  'english',
  'coding',
  'piano',
  'art',
  'sports',
  'dance',
]

export const COURSE_GROUP_MAP: Record<CourseCategoryId, CourseGroup> = {
  academic_tutoring: 'academic',
  english: 'academic',
  coding: 'interest',
  piano: 'interest',
  art: 'interest',
  sports: 'interest',
  dance: 'interest',
}

export const AGE_STAGE_ORDER: ChildAgeStage[] = [
  'preschool',
  'primary_low',
  'primary_high',
  'middle_high',
]

export const BILLING_MODE_ORDER: BillingMode[] = [
  'per_lesson',
  'per_semester',
  'per_year',
]

export const SEMESTERS_PER_YEAR = 2
export const DEFAULT_WEEKS_PER_YEAR = 40
export const OVERSPEND_THRESHOLD_PCT = 15
export const MAX_CHILDREN = 10
export const MAX_WEEKS_PER_YEAR = 52
export const MAX_CLASSES_PER_CATEGORY = 20
export const MAX_WEEKLY_LESSONS = 40
export const MAX_MONEY_INPUT = 2_000_000

export interface CourseInputItem {
  id: CourseCategoryId
  classCount: string
  weeklyLessons: string
  unitPrice: string
}

export interface ExtracurricularRawInput {
  childCount: string
  ageStage: ChildAgeStage
  billingMode: BillingMode
  weeksPerYear: string
  courses: CourseInputItem[]
  holidayCampCostPerChild: string
  materialsAndExamCostPerChild: string
  commuteCostPerChild: string
  siblingDiscountEnabled: boolean
  siblingDiscountRatePct: string
  householdMonthlyIncome: string
}

export interface PlannerPreset {
  id: 'primary_balanced' | 'two_kids_overspend' | 'preschool_interest' | 'no_courses'
  input: ExtracurricularRawInput
}

export const DEFAULT_REFERENCE_PRICES: Record<
  CourseCategoryId,
  Record<BillingMode, number>
> = {
  academic_tutoring: { per_lesson: 180, per_semester: 7200, per_year: 14400 },
  english: { per_lesson: 160, per_semester: 6400, per_year: 12800 },
  coding: { per_lesson: 200, per_semester: 4000, per_year: 8000 },
  piano: { per_lesson: 260, per_semester: 5200, per_year: 10400 },
  art: { per_lesson: 150, per_semester: 3000, per_year: 6000 },
  sports: { per_lesson: 120, per_semester: 2400, per_year: 4800 },
  dance: { per_lesson: 130, per_semester: 2600, per_year: 5200 },
}

export function convertCoursePriceBetweenModes(
  price: number,
  weeklyLessons: number,
  weeksPerYear: number,
  fromMode: BillingMode,
  toMode: BillingMode
): number {
  if (fromMode === toMode || !Number.isFinite(price) || price <= 0) {
    return Math.max(0, Math.round(price))
  }
  const safeLessons = Math.max(1, weeklyLessons || 1)
  const safeWeeks = Math.max(1, weeksPerYear || DEFAULT_WEEKS_PER_YEAR)

  let annual = price
  if (fromMode === 'per_lesson') {
    annual = price * safeLessons * safeWeeks
  } else if (fromMode === 'per_semester') {
    annual = price * SEMESTERS_PER_YEAR
  }

  if (toMode === 'per_lesson') {
    return Math.round((annual / (safeLessons * safeWeeks)) * 100) / 100
  }
  if (toMode === 'per_semester') {
    return Math.round((annual / SEMESTERS_PER_YEAR) * 100) / 100
  }
  return Math.round(annual * 100) / 100
}

export const PLANNER_PRESETS: PlannerPreset[] = [
  {
    id: 'primary_balanced',
    input: {
      childCount: '1',
      ageStage: 'primary_low',
      billingMode: 'per_lesson',
      weeksPerYear: '40',
      courses: [
        { id: 'academic_tutoring', classCount: '1', weeklyLessons: '2', unitPrice: '180' },
        { id: 'english', classCount: '1', weeklyLessons: '2', unitPrice: '160' },
        { id: 'coding', classCount: '0', weeklyLessons: '1', unitPrice: '200' },
        { id: 'piano', classCount: '1', weeklyLessons: '1', unitPrice: '260' },
        { id: 'art', classCount: '0', weeklyLessons: '1', unitPrice: '150' },
        { id: 'sports', classCount: '1', weeklyLessons: '1', unitPrice: '120' },
        { id: 'dance', classCount: '0', weeklyLessons: '1', unitPrice: '130' },
      ],
      holidayCampCostPerChild: '2400',
      materialsAndExamCostPerChild: '1200',
      commuteCostPerChild: '1200',
      siblingDiscountEnabled: false,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '25000',
    },
  },
  {
    id: 'two_kids_overspend',
    input: {
      childCount: '2',
      ageStage: 'primary_high',
      billingMode: 'per_lesson',
      weeksPerYear: '40',
      courses: [
        { id: 'academic_tutoring', classCount: '1', weeklyLessons: '2', unitPrice: '200' },
        { id: 'english', classCount: '1', weeklyLessons: '2', unitPrice: '180' },
        { id: 'coding', classCount: '1', weeklyLessons: '1', unitPrice: '200' },
        { id: 'piano', classCount: '0', weeklyLessons: '1', unitPrice: '260' },
        { id: 'art', classCount: '1', weeklyLessons: '1', unitPrice: '150' },
        { id: 'sports', classCount: '1', weeklyLessons: '1', unitPrice: '130' },
        { id: 'dance', classCount: '0', weeklyLessons: '1', unitPrice: '130' },
      ],
      holidayCampCostPerChild: '4000',
      materialsAndExamCostPerChild: '1800',
      commuteCostPerChild: '1500',
      siblingDiscountEnabled: true,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '24000',
    },
  },
  {
    id: 'preschool_interest',
    input: {
      childCount: '1',
      ageStage: 'preschool',
      billingMode: 'per_semester',
      weeksPerYear: '40',
      courses: [
        { id: 'academic_tutoring', classCount: '0', weeklyLessons: '1', unitPrice: '7200' },
        { id: 'english', classCount: '0', weeklyLessons: '1', unitPrice: '6400' },
        { id: 'coding', classCount: '0', weeklyLessons: '1', unitPrice: '4000' },
        { id: 'piano', classCount: '0', weeklyLessons: '1', unitPrice: '5200' },
        { id: 'art', classCount: '1', weeklyLessons: '1', unitPrice: '3000' },
        { id: 'sports', classCount: '1', weeklyLessons: '2', unitPrice: '2400' },
        { id: 'dance', classCount: '1', weeklyLessons: '1', unitPrice: '2600' },
      ],
      holidayCampCostPerChild: '0',
      materialsAndExamCostPerChild: '600',
      commuteCostPerChild: '800',
      siblingDiscountEnabled: false,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '18000',
    },
  },
  {
    id: 'no_courses',
    input: {
      childCount: '1',
      ageStage: 'primary_low',
      billingMode: 'per_lesson',
      weeksPerYear: '40',
      courses: COURSE_CATEGORY_ORDER.map(id => ({
        id,
        classCount: '0',
        weeklyLessons: '1',
        unitPrice: String(DEFAULT_REFERENCE_PRICES[id].per_lesson),
      })),
      holidayCampCostPerChild: '0',
      materialsAndExamCostPerChild: '0',
      commuteCostPerChild: '0',
      siblingDiscountEnabled: false,
      siblingDiscountRatePct: '10',
      householdMonthlyIncome: '20000',
    },
  },
]

export type PlannerErrorCode =
  | 'INVALID_CHILD_COUNT'
  | 'INVALID_WEEKS'
  | 'INVALID_COURSE_INPUT'
  | 'NEGATIVE_EXTRA_COST'
  | 'INVALID_DISCOUNT_RATE'
  | 'INVALID_INCOME'
  | 'OUT_OF_RANGE'

export interface ParsedCourseItem {
  id: CourseCategoryId
  group: CourseGroup
  classCount: number
  weeklyLessons: number
  unitPrice: number
  perClassAnnualGross: number
  categoryAnnualGrossPerChild: number
  categoryAnnualGrossTotal: number
  categoryAnnualNetTotal: number
}

export interface CostBreakdownItem {
  key: 'academicTuition' | 'interestTuition' | 'holidayCamp' | 'materialsAndExam' | 'commute'
  amount: number
  sharePct: number
}

export interface ComparisonPlanItem {
  id: ComparisonPlanId
  keptCourseIds: CourseCategoryId[]
  classCountPerChild: number
  weeklyLessonsPerChild: number
  annualCost: number
  perChildAnnualCost: number
  incomeSharePct: number
  annualSavingsVsAll: number
}

export interface SemesterFundingRow {
  semesterIndex: 1 | 2
  tuitionNet: number
  holidayCamp: number
  materialsAndCommute: number
  semesterTotal: number
  monthlyReserve: number
  sharePct: number
}

export interface DropCourseSavingItem {
  courseId: CourseCategoryId
  group: CourseGroup
  classCount: number
  weeklyLessonsPerClass: number
  singleClassTuitionNetSaved: number
  proportionalExtraSaved: number
  annualSavings: number
  newIncomeSharePct: number
}

export interface ExtracurricularPlannerResult {
  childCount: number
  ageStage: ChildAgeStage
  billingMode: BillingMode
  weeksPerYear: number
  totalEnrolledClassesPerChild: number
  totalWeeklyLessonsPerChild: number
  courses: ParsedCourseItem[]
  tuitionGrossTotal: number
  siblingDiscountApplied: boolean
  siblingDiscountRatePct: number
  siblingDiscountAmount: number
  tuitionNetTotal: number
  holidayCampTotal: number
  materialsAndExamTotal: number
  commuteTotal: number
  annualTotalCost: number
  perChildAnnualCost: number
  monthlyAverageCost: number
  academicTuitionNet: number
  interestTuitionNet: number
  academicSharePct: number
  interestSharePct: number
  householdAnnualIncome: number
  incomeSharePct: number
  budgetAlertLevel: BudgetAlertLevel
  isOverspending: boolean
  breakdown: CostBreakdownItem[]
  comparisonPlans: ComparisonPlanItem[]
  semesterSchedule: SemesterFundingRow[]
  dropCourseRankings: DropCourseSavingItem[]
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundPct(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10
}

function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

function parsePositiveInteger(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isInteger(n) || n <= 0) return null
  return n
}

function parseNonNegativeInteger(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isInteger(n) || n < 0) return null
  return n
}

export type ParseResult =
  | { ok: true; data: ExtracurricularPlannerResult }
  | { ok: false; error: PlannerErrorCode }

export function parseAndCalculateExtracurricularTuition(
  raw: ExtracurricularRawInput
): ParseResult {
  const childCount = parsePositiveInteger(raw.childCount)
  if (childCount === null || childCount > MAX_CHILDREN) {
    return { ok: false, error: 'INVALID_CHILD_COUNT' }
  }

  const weeksPerYear = parsePositiveInteger(raw.weeksPerYear)
  if (weeksPerYear === null || weeksPerYear > MAX_WEEKS_PER_YEAR) {
    return { ok: false, error: 'INVALID_WEEKS' }
  }

  const holidayCampCostPerChild = parseNonNegativeNumber(raw.holidayCampCostPerChild)
  const materialsAndExamCostPerChild = parseNonNegativeNumber(raw.materialsAndExamCostPerChild)
  const commuteCostPerChild = parseNonNegativeNumber(raw.commuteCostPerChild)
  if (
    holidayCampCostPerChild === null ||
    materialsAndExamCostPerChild === null ||
    commuteCostPerChild === null
  ) {
    return { ok: false, error: 'NEGATIVE_EXTRA_COST' }
  }
  if (
    holidayCampCostPerChild > MAX_MONEY_INPUT ||
    materialsAndExamCostPerChild > MAX_MONEY_INPUT ||
    commuteCostPerChild > MAX_MONEY_INPUT
  ) {
    return { ok: false, error: 'OUT_OF_RANGE' }
  }

  const siblingDiscountRatePct = parseNonNegativeNumber(raw.siblingDiscountRatePct)
  if (siblingDiscountRatePct === null || siblingDiscountRatePct > 100) {
    return { ok: false, error: 'INVALID_DISCOUNT_RATE' }
  }

  const householdMonthlyIncome = parseNonNegativeNumber(raw.householdMonthlyIncome)
  if (householdMonthlyIncome === null || householdMonthlyIncome > MAX_MONEY_INPUT) {
    return { ok: false, error: 'INVALID_INCOME' }
  }

  const parsedCoursesRaw: Array<{
    id: CourseCategoryId
    group: CourseGroup
    classCount: number
    weeklyLessons: number
    unitPrice: number
    perClassAnnualGross: number
  }> = []

  for (const item of raw.courses) {
    const classCount = parseNonNegativeInteger(item.classCount)
    const weeklyLessons = parseNonNegativeNumber(item.weeklyLessons)
    const unitPrice = parseNonNegativeNumber(item.unitPrice)
    if (
      classCount === null ||
      weeklyLessons === null ||
      unitPrice === null ||
      classCount > MAX_CLASSES_PER_CATEGORY ||
      weeklyLessons > MAX_WEEKLY_LESSONS ||
      unitPrice > MAX_MONEY_INPUT
    ) {
      return { ok: false, error: 'INVALID_COURSE_INPUT' }
    }

    let perClassAnnualGross = 0
    if (raw.billingMode === 'per_lesson') {
      perClassAnnualGross = unitPrice * weeklyLessons * weeksPerYear
    } else if (raw.billingMode === 'per_semester') {
      perClassAnnualGross = unitPrice * SEMESTERS_PER_YEAR
    } else {
      perClassAnnualGross = unitPrice
    }

    parsedCoursesRaw.push({
      id: item.id,
      group: COURSE_GROUP_MAP[item.id],
      classCount,
      weeklyLessons,
      unitPrice,
      perClassAnnualGross: roundMoney(perClassAnnualGross),
    })
  }

  const siblingDiscountApplied = raw.siblingDiscountEnabled && childCount >= 2
  const effectiveDiscountFactor = siblingDiscountApplied
    ? 1 - siblingDiscountRatePct / 100
    : 1

  const courses: ParsedCourseItem[] = parsedCoursesRaw.map(c => {
    const categoryAnnualGrossPerChild = roundMoney(c.classCount * c.perClassAnnualGross)
    const categoryAnnualGrossTotal = roundMoney(categoryAnnualGrossPerChild * childCount)
    const categoryAnnualNetTotal = roundMoney(categoryAnnualGrossTotal * effectiveDiscountFactor)
    return {
      ...c,
      categoryAnnualGrossPerChild,
      categoryAnnualGrossTotal,
      categoryAnnualNetTotal,
    }
  })

  const totalEnrolledClassesPerChild = courses.reduce((acc, c) => acc + c.classCount, 0)
  const totalWeeklyLessonsPerChild = roundPct(
    courses.reduce((acc, c) => acc + c.classCount * c.weeklyLessons, 0)
  )

  const tuitionGrossTotal = roundMoney(
    courses.reduce((acc, c) => acc + c.categoryAnnualGrossTotal, 0)
  )
  const tuitionNetTotal = roundMoney(
    courses.reduce((acc, c) => acc + c.categoryAnnualNetTotal, 0)
  )
  const siblingDiscountAmount = roundMoney(Math.max(0, tuitionGrossTotal - tuitionNetTotal))

  const holidayCampTotal = roundMoney(holidayCampCostPerChild * childCount)
  const materialsAndExamTotal = roundMoney(materialsAndExamCostPerChild * childCount)
  const commuteTotal = roundMoney(commuteCostPerChild * childCount)
  const extrasTotal = roundMoney(holidayCampTotal + materialsAndExamTotal + commuteTotal)

  const annualTotalCost = roundMoney(tuitionNetTotal + extrasTotal)
  const perChildAnnualCost = roundMoney(annualTotalCost / childCount)
  const monthlyAverageCost = roundMoney(annualTotalCost / 12)

  const academicTuitionNet = roundMoney(
    courses
      .filter(c => c.group === 'academic')
      .reduce((acc, c) => acc + c.categoryAnnualNetTotal, 0)
  )
  const interestTuitionNet = roundMoney(
    courses
      .filter(c => c.group === 'interest')
      .reduce((acc, c) => acc + c.categoryAnnualNetTotal, 0)
  )

  const academicSharePct =
    tuitionNetTotal > 0 ? roundPct((academicTuitionNet / tuitionNetTotal) * 100) : 0
  const interestSharePct =
    tuitionNetTotal > 0 ? roundPct(100 - academicSharePct) : 0

  const householdAnnualIncome = roundMoney(householdMonthlyIncome * 12)
  const incomeSharePct =
    householdAnnualIncome > 0
      ? roundPct((annualTotalCost / householdAnnualIncome) * 100)
      : 0

  const isOverspending =
    householdAnnualIncome > 0 && incomeSharePct > OVERSPEND_THRESHOLD_PCT
  let budgetAlertLevel: BudgetAlertLevel = 'healthy'
  if (annualTotalCost === 0) {
    budgetAlertLevel = 'zero'
  } else if (isOverspending) {
    budgetAlertLevel = 'overspending'
  } else if (incomeSharePct > 10) {
    budgetAlertLevel = 'moderate'
  }

  const breakdownRaw: Array<{ key: CostBreakdownItem['key']; amount: number }> = [
    { key: 'academicTuition', amount: academicTuitionNet },
    { key: 'interestTuition', amount: interestTuitionNet },
    { key: 'holidayCamp', amount: holidayCampTotal },
    { key: 'materialsAndExam', amount: materialsAndExamTotal },
    { key: 'commute', amount: commuteTotal },
  ]
  const breakdown: CostBreakdownItem[] = breakdownRaw.map(item => ({
    key: item.key,
    amount: item.amount,
    sharePct: annualTotalCost > 0 ? roundPct((item.amount / annualTotalCost) * 100) : 0,
  }))

  // Expand active class slots so we can accurately build top-3 and interest-only plans
  const activeClassSlots = courses.flatMap(c =>
    Array.from({ length: c.classCount }, () => ({
      id: c.id,
      group: c.group,
      weeklyLessons: c.weeklyLessons,
      annualNetTotal: roundMoney(c.perClassAnnualGross * childCount * effectiveDiscountFactor),
    }))
  )

  const buildPlanFromSlots = (
    planId: ComparisonPlanId,
    slots: typeof activeClassSlots
  ): ComparisonPlanItem => {
    const classCountPerChild = slots.length
    const weeklyLessonsPerChild = roundPct(
      slots.reduce((acc, s) => acc + s.weeklyLessons, 0)
    )
    const planTuitionNet = roundMoney(
      slots.reduce((acc, s) => acc + s.annualNetTotal, 0)
    )
    const extraScale =
      totalEnrolledClassesPerChild > 0
        ? classCountPerChild / totalEnrolledClassesPerChild
        : 1
    const planExtras =
      classCountPerChild === 0 && totalEnrolledClassesPerChild > 0
        ? 0
        : roundMoney(extrasTotal * extraScale)
    const planAnnualCost =
      planId === 'all_enrolled' ? annualTotalCost : roundMoney(planTuitionNet + planExtras)
    const planPerChild = roundMoney(planAnnualCost / childCount)
    const planIncomeShare =
      householdAnnualIncome > 0
        ? roundPct((planAnnualCost / householdAnnualIncome) * 100)
        : 0
    const keptCourseIds = Array.from(new Set(slots.map(s => s.id)))
    return {
      id: planId,
      keptCourseIds,
      classCountPerChild,
      weeklyLessonsPerChild,
      annualCost: planAnnualCost,
      perChildAnnualCost: planPerChild,
      incomeSharePct: planIncomeShare,
      annualSavingsVsAll: roundMoney(Math.max(0, annualTotalCost - planAnnualCost)),
    }
  }

  // Top 3 most cost-effective courses (up to 3 slots) for budget-conscious selection
  const topThreeSlots = [...activeClassSlots]
    .sort((a, b) => a.annualNetTotal - b.annualNetTotal)
    .slice(0, 3)

  const interestSlots = activeClassSlots.filter(s => s.group === 'interest')

  const comparisonPlans: ComparisonPlanItem[] = [
    buildPlanFromSlots('all_enrolled', activeClassSlots),
    buildPlanFromSlots('top_three', topThreeSlots),
    buildPlanFromSlots('interest_only', interestSlots),
  ]

  // Two-semester funding schedule whose rows strictly sum to annualTotalCost
  const sem1Tuition = roundMoney(tuitionNetTotal / 2)
  const sem2Tuition = roundMoney(tuitionNetTotal - sem1Tuition)
  const sem1Camp = roundMoney(holidayCampTotal / 2)
  const sem2Camp = roundMoney(holidayCampTotal - sem1Camp)
  const materialsAndCommuteTotal = roundMoney(materialsAndExamTotal + commuteTotal)
  const sem1MatCommute = roundMoney(materialsAndCommuteTotal / 2)
  const sem2MatCommute = roundMoney(materialsAndCommuteTotal - sem1MatCommute)

  const sem1Total = roundMoney(sem1Tuition + sem1Camp + sem1MatCommute)
  const sem2Total = roundMoney(annualTotalCost - sem1Total)

  const semesterSchedule: SemesterFundingRow[] = [
    {
      semesterIndex: 1,
      tuitionNet: sem1Tuition,
      holidayCamp: sem1Camp,
      materialsAndCommute: sem1MatCommute,
      semesterTotal: sem1Total,
      monthlyReserve: roundMoney(sem1Total / 6),
      sharePct: annualTotalCost > 0 ? roundPct((sem1Total / annualTotalCost) * 100) : 0,
    },
    {
      semesterIndex: 2,
      tuitionNet: sem2Tuition,
      holidayCamp: sem2Camp,
      materialsAndCommute: sem2MatCommute,
      semesterTotal: sem2Total,
      monthlyReserve: roundMoney(sem2Total / 6),
      sharePct: annualTotalCost > 0 ? roundPct(100 - roundPct((sem1Total / annualTotalCost) * 100)) : 0,
    },
  ]

  // Drop-one-course savings ranking sorted strictly descending by annualSavings
  const perClassExtraShare =
    totalEnrolledClassesPerChild > 0
      ? roundMoney(extrasTotal / totalEnrolledClassesPerChild)
      : 0

  const dropCourseRankings: DropCourseSavingItem[] = courses
    .filter(c => c.classCount > 0)
    .map(c => {
      const singleClassTuitionNetSaved = roundMoney(
        c.perClassAnnualGross * childCount * effectiveDiscountFactor
      )
      const annualSavings = roundMoney(singleClassTuitionNetSaved + perClassExtraShare)
      const remainingCost = Math.max(0, annualTotalCost - annualSavings)
      const newIncomeSharePct =
        householdAnnualIncome > 0
          ? roundPct((remainingCost / householdAnnualIncome) * 100)
          : 0
      return {
        courseId: c.id,
        group: c.group,
        classCount: c.classCount,
        weeklyLessonsPerClass: c.weeklyLessons,
        singleClassTuitionNetSaved,
        proportionalExtraSaved: perClassExtraShare,
        annualSavings,
        newIncomeSharePct,
      }
    })
    .sort((a, b) => b.annualSavings - a.annualSavings)

  return {
    ok: true,
    data: {
      childCount,
      ageStage: raw.ageStage,
      billingMode: raw.billingMode,
      weeksPerYear,
      totalEnrolledClassesPerChild,
      totalWeeklyLessonsPerChild,
      courses,
      tuitionGrossTotal,
      siblingDiscountApplied,
      siblingDiscountRatePct,
      siblingDiscountAmount,
      tuitionNetTotal,
      holidayCampTotal,
      materialsAndExamTotal,
      commuteTotal,
      annualTotalCost,
      perChildAnnualCost,
      monthlyAverageCost,
      academicTuitionNet,
      interestTuitionNet,
      academicSharePct,
      interestSharePct,
      householdAnnualIncome,
      incomeSharePct,
      budgetAlertLevel,
      isOverspending,
      breakdown,
      comparisonPlans,
      semesterSchedule,
      dropCourseRankings,
    },
  }
}
