export type GradeMode = 'letter' | 'percentage'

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

export interface GradeScaleEntry {
  letter: LetterGrade
  gradePoint: number
  minPercent: number
  maxPercent: number
  midpointPercent: number
}

/**
 * Standard 4.0 GPA scale with +/- increments and percentage equivalents.
 */
export const GRADE_SCALE: readonly GradeScaleEntry[] = [
  { letter: 'A+', gradePoint: 4.0, minPercent: 97, maxPercent: 100, midpointPercent: 98 },
  { letter: 'A', gradePoint: 4.0, minPercent: 93, maxPercent: 96.99, midpointPercent: 95 },
  { letter: 'A-', gradePoint: 3.7, minPercent: 90, maxPercent: 92.99, midpointPercent: 91 },
  { letter: 'B+', gradePoint: 3.3, minPercent: 87, maxPercent: 89.99, midpointPercent: 88 },
  { letter: 'B', gradePoint: 3.0, minPercent: 83, maxPercent: 86.99, midpointPercent: 85 },
  { letter: 'B-', gradePoint: 2.7, minPercent: 80, maxPercent: 82.99, midpointPercent: 81 },
  { letter: 'C+', gradePoint: 2.3, minPercent: 77, maxPercent: 79.99, midpointPercent: 78 },
  { letter: 'C', gradePoint: 2.0, minPercent: 73, maxPercent: 76.99, midpointPercent: 75 },
  { letter: 'C-', gradePoint: 1.7, minPercent: 70, maxPercent: 72.99, midpointPercent: 71 },
  { letter: 'D+', gradePoint: 1.3, minPercent: 67, maxPercent: 69.99, midpointPercent: 68 },
  { letter: 'D', gradePoint: 1.0, minPercent: 63, maxPercent: 66.99, midpointPercent: 65 },
  { letter: 'D-', gradePoint: 0.7, minPercent: 60, maxPercent: 62.99, midpointPercent: 61 },
  { letter: 'F', gradePoint: 0.0, minPercent: 0, maxPercent: 59.99, midpointPercent: 50 },
] as const

const LETTER_MAP = new Map<string, GradeScaleEntry>(
  GRADE_SCALE.map(entry => [entry.letter, entry])
)

export interface CourseInput {
  id: string
  name?: string
  credits: string
  gradeMode: GradeMode
  grade: string
}

export interface CumulativeInput {
  enabled: boolean
  priorGpa: string
  priorCredits: string
}

export type GpaErrorCode =
  | 'no_courses'
  | 'course_credit_empty'
  | 'course_credit_invalid'
  | 'course_credit_non_positive'
  | 'course_credit_too_large'
  | 'course_grade_empty'
  | 'course_letter_invalid'
  | 'course_percentage_invalid'
  | 'course_percentage_out_of_range'
  | 'prior_gpa_empty'
  | 'prior_gpa_invalid'
  | 'prior_gpa_out_of_range'
  | 'prior_credits_empty'
  | 'prior_credits_invalid'
  | 'prior_credits_non_positive'
  | 'prior_credits_too_large'

export interface GpaValidationError {
  code: GpaErrorCode
  courseIndex?: number
  courseId?: string
}

export interface EvaluatedCourse {
  id: string
  name: string
  credits: number
  gradeMode: GradeMode
  rawGrade: string
  letterGrade: LetterGrade
  gradePoint: number
  qualityPoints: number
}

export interface GpaSummary {
  gpa: number
  totalCredits: number
  totalQualityPoints: number
  equivalentLetter: LetterGrade
}

export interface CumulativeGpaSummary extends GpaSummary {
  priorGpa: number
  priorCredits: number
  priorQualityPoints: number
  gpaDelta: number
}

export interface GradeBandCount {
  band: 'A' | 'B' | 'C' | 'D' | 'F'
  courses: number
  credits: number
}

export interface GpaCalculationSuccess {
  ok: true
  courses: EvaluatedCourse[]
  semester: GpaSummary
  cumulative?: CumulativeGpaSummary
  distribution: GradeBandCount[]
}

export interface GpaCalculationFailure {
  ok: false
  errors: GpaValidationError[]
}

export type GpaCalculationResult = GpaCalculationSuccess | GpaCalculationFailure

const MAX_REASONABLE_CREDITS = 10000

function parseStrictNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) return null
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return null
  return num
}

export function letterToGradePoint(letter: string): number | null {
  const normalized = letter.trim().toUpperCase()
  const entry = LETTER_MAP.get(normalized)
  return entry ? entry.gradePoint : null
}

export function percentageToGradeEntry(score: number): GradeScaleEntry | null {
  if (!Number.isFinite(score) || score < 0 || score > 100) return null
  for (const entry of GRADE_SCALE) {
    if (score >= entry.minPercent) {
      return entry
    }
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1]
}

export function percentageToGradePoint(score: number): number | null {
  const entry = percentageToGradeEntry(score)
  return entry ? entry.gradePoint : null
}

export function letterToMidpointPercent(letter: string): number | null {
  const entry = LETTER_MAP.get(letter.trim().toUpperCase())
  return entry ? entry.midpointPercent : null
}

export function gpaToEquivalentLetter(gpa: number): LetterGrade {
  if (!Number.isFinite(gpa) || gpa <= 0) return 'F'
  if (gpa >= 3.85) return 'A'
  if (gpa >= 3.5) return 'A-'
  if (gpa >= 3.15) return 'B+'
  if (gpa >= 2.85) return 'B'
  if (gpa >= 2.5) return 'B-'
  if (gpa >= 2.15) return 'C+'
  if (gpa >= 1.85) return 'C'
  if (gpa >= 1.5) return 'C-'
  if (gpa >= 1.15) return 'D+'
  if (gpa >= 0.85) return 'D'
  if (gpa >= 0.5) return 'D-'
  return 'F'
}

export function formatGpa(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0.00'
  const safe = Math.abs(value) < 1e-12 ? 0 : value
  return safe.toFixed(decimals)
}

export function formatCredits(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0'
  const safe = Math.abs(value) < 1e-12 ? 0 : value
  return Number(safe.toFixed(maxDecimals)).toString()
}

export function calculateGpa(
  courses: CourseInput[],
  cumulativeInput?: CumulativeInput
): GpaCalculationResult {
  const errors: GpaValidationError[] = []

  if (!courses || courses.length === 0) {
    return {
      ok: false,
      errors: [{ code: 'no_courses' }],
    }
  }

  const evaluated: EvaluatedCourse[] = []

  courses.forEach((course, index) => {
    const creditTrimmed = course.credits.trim()
    let parsedCredits: number | null = null

    if (!creditTrimmed) {
      errors.push({ code: 'course_credit_empty', courseIndex: index, courseId: course.id })
    } else {
      const num = parseStrictNumber(creditTrimmed)
      if (num === null) {
        errors.push({ code: 'course_credit_invalid', courseIndex: index, courseId: course.id })
      } else if (num <= 0) {
        errors.push({ code: 'course_credit_non_positive', courseIndex: index, courseId: course.id })
      } else if (num > MAX_REASONABLE_CREDITS) {
        errors.push({ code: 'course_credit_too_large', courseIndex: index, courseId: course.id })
      } else {
        parsedCredits = num
      }
    }

    const gradeTrimmed = course.grade.trim()
    let resolvedEntry: GradeScaleEntry | null = null

    if (!gradeTrimmed) {
      errors.push({ code: 'course_grade_empty', courseIndex: index, courseId: course.id })
    } else if (course.gradeMode === 'letter') {
      const entry = LETTER_MAP.get(gradeTrimmed.toUpperCase())
      if (!entry) {
        errors.push({ code: 'course_letter_invalid', courseIndex: index, courseId: course.id })
      } else {
        resolvedEntry = entry
      }
    } else {
      const score = parseStrictNumber(gradeTrimmed)
      if (score === null) {
        errors.push({ code: 'course_percentage_invalid', courseIndex: index, courseId: course.id })
      } else if (score < 0 || score > 100) {
        errors.push({ code: 'course_percentage_out_of_range', courseIndex: index, courseId: course.id })
      } else {
        resolvedEntry = percentageToGradeEntry(score)
      }
    }

    if (parsedCredits !== null && resolvedEntry !== null) {
      const qualityPoints = parsedCredits * resolvedEntry.gradePoint
      evaluated.push({
        id: course.id,
        name: course.name?.trim() || '',
        credits: parsedCredits,
        gradeMode: course.gradeMode,
        rawGrade: gradeTrimmed,
        letterGrade: resolvedEntry.letter,
        gradePoint: resolvedEntry.gradePoint,
        qualityPoints,
      })
    }
  })

  let parsedPriorGpa: number | null = null
  let parsedPriorCredits: number | null = null

  if (cumulativeInput?.enabled) {
    const gpaTrimmed = cumulativeInput.priorGpa.trim()
    if (!gpaTrimmed) {
      errors.push({ code: 'prior_gpa_empty' })
    } else {
      const val = parseStrictNumber(gpaTrimmed)
      if (val === null) {
        errors.push({ code: 'prior_gpa_invalid' })
      } else if (val < 0 || val > 4) {
        errors.push({ code: 'prior_gpa_out_of_range' })
      } else {
        parsedPriorGpa = val
      }
    }

    const creditsTrimmed = cumulativeInput.priorCredits.trim()
    if (!creditsTrimmed) {
      errors.push({ code: 'prior_credits_empty' })
    } else {
      const val = parseStrictNumber(creditsTrimmed)
      if (val === null) {
        errors.push({ code: 'prior_credits_invalid' })
      } else if (val <= 0) {
        errors.push({ code: 'prior_credits_non_positive' })
      } else if (val > MAX_REASONABLE_CREDITS) {
        errors.push({ code: 'prior_credits_too_large' })
      } else {
        parsedPriorCredits = val
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const totalCredits = evaluated.reduce((sum, c) => sum + c.credits, 0)
  const totalQualityPoints = evaluated.reduce((sum, c) => sum + c.qualityPoints, 0)

  if (!Number.isFinite(totalCredits) || totalCredits <= 0 || !Number.isFinite(totalQualityPoints)) {
    return {
      ok: false,
      errors: [{ code: 'course_credit_non_positive' }],
    }
  }

  const semesterGpa = totalQualityPoints / totalCredits
  const semester: GpaSummary = {
    gpa: semesterGpa,
    totalCredits,
    totalQualityPoints,
    equivalentLetter: gpaToEquivalentLetter(semesterGpa),
  }

  let cumulative: CumulativeGpaSummary | undefined
  if (cumulativeInput?.enabled && parsedPriorGpa !== null && parsedPriorCredits !== null) {
    const priorQualityPoints = parsedPriorGpa * parsedPriorCredits
    const cumCredits = parsedPriorCredits + totalCredits
    const cumQualityPoints = priorQualityPoints + totalQualityPoints
    const cumGpa = cumQualityPoints / cumCredits
    cumulative = {
      priorGpa: parsedPriorGpa,
      priorCredits: parsedPriorCredits,
      priorQualityPoints,
      totalCredits: cumCredits,
      totalQualityPoints: cumQualityPoints,
      gpa: cumGpa,
      gpaDelta: cumGpa - parsedPriorGpa,
      equivalentLetter: gpaToEquivalentLetter(cumGpa),
    }
  }

  const bandMap: Record<'A' | 'B' | 'C' | 'D' | 'F', GradeBandCount> = {
    A: { band: 'A', courses: 0, credits: 0 },
    B: { band: 'B', courses: 0, credits: 0 },
    C: { band: 'C', courses: 0, credits: 0 },
    D: { band: 'D', courses: 0, credits: 0 },
    F: { band: 'F', courses: 0, credits: 0 },
  }

  for (const c of evaluated) {
    const band = c.letterGrade[0] as 'A' | 'B' | 'C' | 'D' | 'F'
    bandMap[band].courses += 1
    bandMap[band].credits += c.credits
  }

  return {
    ok: true,
    courses: evaluated,
    semester,
    cumulative,
    distribution: [bandMap.A, bandMap.B, bandMap.C, bandMap.D, bandMap.F],
  }
}
