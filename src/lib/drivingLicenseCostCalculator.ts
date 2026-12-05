export type CityTier = 'tier1' | 'tier2' | 'tier3'
export type ClassTypeId = 'standard' | 'fast' | 'vip'

export const MAX_CURRENCY = 200_000
export const MAX_INCLUDED_HOURS = 200
export const MAX_RETAKES = 10
export const MAX_EXTRA_HOURS = 200
export const MAX_TRIPS = 100
export const MAX_ROUND_TRIP_HOURS = 12
export const MIN_EXPECTED_MONTHS = 0.5
export const MAX_EXPECTED_MONTHS = 36

export interface ClassPreset {
  tuition: number
  includedHours: number
  baseMonths: number
}

export interface CityTierPreset {
  id: CityTier
  medicalAndExamFee: number
  subject2RetakeFee: number
  subject3RetakeFee: number
  extraHourlyRate: number
  roundTripTransportFee: number
  roundTripHours: number
  classes: Record<ClassTypeId, ClassPreset>
}

export const CITY_TIER_PRESETS: Record<CityTier, CityTierPreset> = {
  tier1: {
    id: 'tier1',
    medicalAndExamFee: 560,
    subject2RetakeFee: 320,
    subject3RetakeFee: 300,
    extraHourlyRate: 150,
    roundTripTransportFee: 24,
    roundTripHours: 1.5,
    classes: {
      standard: { tuition: 4200, includedHours: 16, baseMonths: 4.5 },
      fast: { tuition: 5600, includedHours: 20, baseMonths: 2.5 },
      vip: { tuition: 7200, includedHours: 30, baseMonths: 1.5 },
    },
  },
  tier2: {
    id: 'tier2',
    medicalAndExamFee: 480,
    subject2RetakeFee: 260,
    subject3RetakeFee: 240,
    extraHourlyRate: 120,
    roundTripTransportFee: 16,
    roundTripHours: 1.2,
    classes: {
      standard: { tuition: 3400, includedHours: 16, baseMonths: 3.8 },
      fast: { tuition: 4500, includedHours: 20, baseMonths: 2.2 },
      vip: { tuition: 5900, includedHours: 30, baseMonths: 1.4 },
    },
  },
  tier3: {
    id: 'tier3',
    medicalAndExamFee: 420,
    subject2RetakeFee: 200,
    subject3RetakeFee: 200,
    extraHourlyRate: 90,
    roundTripTransportFee: 10,
    roundTripHours: 0.9,
    classes: {
      standard: { tuition: 2600, includedHours: 16, baseMonths: 3.2 },
      fast: { tuition: 3400, includedHours: 20, baseMonths: 1.8 },
      vip: { tuition: 4600, includedHours: 28, baseMonths: 1.2 },
    },
  },
}

export interface DrivingLicenseInput {
  cityTier: CityTier

  standardTuition: string
  standardIncludedHours: string
  fastTuition: string
  fastIncludedHours: string
  vipTuition: string
  vipIncludedHours: string
  vipFreeShuttle: boolean
  vipIncludesOneRetake: boolean

  subject2Retakes: string
  subject3Retakes: string
  subject2RetakeFee: string
  subject3RetakeFee: string

  extraPracticeHours: string
  extraHourlyRate: string

  medicalAndExamFee: string
  roundTripTransportFee: string
  roundTripHours: string
  hourlyTimeValue: string
  expectedMonths: string
}

export type DrivingLicenseErrorCode =
  | 'empty_standard_tuition'
  | 'invalid_standard_tuition'
  | 'standard_tuition_out_of_range'
  | 'empty_standard_hours'
  | 'invalid_standard_hours'
  | 'standard_hours_out_of_range'
  | 'empty_fast_tuition'
  | 'invalid_fast_tuition'
  | 'fast_tuition_out_of_range'
  | 'empty_fast_hours'
  | 'invalid_fast_hours'
  | 'fast_hours_out_of_range'
  | 'empty_vip_tuition'
  | 'invalid_vip_tuition'
  | 'vip_tuition_out_of_range'
  | 'empty_vip_hours'
  | 'invalid_vip_hours'
  | 'vip_hours_out_of_range'
  | 'empty_s2_retakes'
  | 'invalid_s2_retakes'
  | 's2_retakes_out_of_range'
  | 'empty_s3_retakes'
  | 'invalid_s3_retakes'
  | 's3_retakes_out_of_range'
  | 'empty_s2_retake_fee'
  | 'invalid_s2_retake_fee'
  | 's2_retake_fee_out_of_range'
  | 'empty_s3_retake_fee'
  | 'invalid_s3_retake_fee'
  | 's3_retake_fee_out_of_range'
  | 'empty_extra_hours'
  | 'invalid_extra_hours'
  | 'extra_hours_out_of_range'
  | 'empty_extra_rate'
  | 'invalid_extra_rate'
  | 'extra_rate_out_of_range'
  | 'empty_medical_exam_fee'
  | 'invalid_medical_exam_fee'
  | 'medical_exam_fee_out_of_range'
  | 'empty_transport_fee'
  | 'invalid_transport_fee'
  | 'transport_fee_out_of_range'
  | 'empty_round_trip_hours'
  | 'invalid_round_trip_hours'
  | 'round_trip_hours_out_of_range'
  | 'empty_hourly_time_value'
  | 'invalid_hourly_time_value'
  | 'hourly_time_value_out_of_range'
  | 'empty_expected_months'
  | 'invalid_expected_months'
  | 'expected_months_out_of_range'

export interface DrivingLicenseError {
  code: DrivingLicenseErrorCode
}

export interface TimelineStage {
  stage: 'registration' | 'subject1' | 'subject2' | 'subject3_4' | 'issuance'
  days: number
}

export interface ClassCostBreakdown {
  id: ClassTypeId
  tuition: number
  includedHours: number
  targetPracticeHours: number
  paidExtraHours: number
  extraPracticeCost: number
  medicalAndExamFee: number
  retakeFeeRaw: number
  retakeWaiverDiscount: number
  retakeCost: number
  tripsCount: number
  transportCost: number
  cashTotal: number
  commuteHours: number
  practiceAndExamHours: number
  totalTimeHours: number
  timeOpportunityCost: number
  comprehensiveTotal: number
  estimatedDays: number
  estimatedMonths: number
  meetsDeadline: boolean
  timeline: TimelineStage[]
}

export interface RetakeSensitivityRow {
  retakeCount: number
  retakeFee: number
  standardCash: number
  fastCash: number
  vipCash: number
  standardMonths: number
  fastMonths: number
  vipMonths: number
  cheapestClass: ClassTypeId
  fastOvertakesVip: boolean
}

export interface PracticeVsRetakeAnalysis {
  avgSingleRetakeFee: number
  singleRetakeExtraTransport: number
  singleRetakeTimeValue: number
  singleRetakeTotalCost: number
  singleRetakeDelayDays: number
  extraHourlyRate: number
  breakevenExtraHoursCash: number | null
  breakevenExtraHoursTotal: number | null
  practiceBetterThanRetakeFor2h: boolean
  practiceHoursLevel: 'low' | 'balanced' | 'ample'
  standardEffectiveHours: number
}

export interface DrivingLicenseResult {
  cityTier: CityTier
  expectedMonths: number
  totalRetakes: number
  subject2Retakes: number
  subject3Retakes: number
  classes: Record<ClassTypeId, ClassCostBreakdown>
  classList: ClassCostBreakdown[]
  cheapestCashClass: ClassTypeId
  fastestClass: ClassTypeId
  bestWithinDeadlineClass: ClassTypeId | null
  bestComprehensiveClass: ClassTypeId
  savingsStandardVsFast: number
  savingsStandardVsVip: number
  fastOvertakesVip: boolean
  retakeSensitivity: RetakeSensitivityRow[]
  practiceAnalysis: PracticeVsRetakeAnalysis
}

export type DrivingLicenseOutcome =
  | { ok: true; data: DrivingLicenseResult }
  | { ok: false; errors: DrivingLicenseError[] }

export function createDefaultDrivingLicenseInput(cityTier: CityTier = 'tier2'): DrivingLicenseInput {
  const preset = CITY_TIER_PRESETS[cityTier]
  return {
    cityTier,
    standardTuition: String(preset.classes.standard.tuition),
    standardIncludedHours: String(preset.classes.standard.includedHours),
    fastTuition: String(preset.classes.fast.tuition),
    fastIncludedHours: String(preset.classes.fast.includedHours),
    vipTuition: String(preset.classes.vip.tuition),
    vipIncludedHours: String(preset.classes.vip.includedHours),
    vipFreeShuttle: true,
    vipIncludesOneRetake: false,

    subject2Retakes: '0',
    subject3Retakes: '0',
    subject2RetakeFee: String(preset.subject2RetakeFee),
    subject3RetakeFee: String(preset.subject3RetakeFee),

    extraPracticeHours: '4',
    extraHourlyRate: String(preset.extraHourlyRate),

    medicalAndExamFee: String(preset.medicalAndExamFee),
    roundTripTransportFee: String(preset.roundTripTransportFee),
    roundTripHours: String(preset.roundTripHours),
    hourlyTimeValue: '40',
    expectedMonths: '3.5',
  }
}

export function round2(value: number): number {
  return Math.round((value + 1e-9) * 100) / 100
}

export function round1(value: number): number {
  return Math.round((value + 1e-9) * 10) / 10
}

function parseBounded(
  raw: string,
  min: number,
  max: number,
  allowMinEqual: boolean,
  codes: {
    empty: DrivingLicenseErrorCode
    invalid: DrivingLicenseErrorCode
    range: DrivingLicenseErrorCode
  },
  requireInteger = false
): { value?: number; error?: DrivingLicenseErrorCode } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { error: codes.empty }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num) || (requireInteger && !Number.isInteger(num))) {
    return { error: codes.invalid }
  }
  const tooLow = allowMinEqual ? num < min : num <= min
  if (tooLow || num > max) {
    return { error: codes.range }
  }
  return { value: num }
}

function buildTimeline(
  cityTier: CityTier,
  classId: ClassTypeId,
  s2Retakes: number,
  s3Retakes: number
): { timeline: TimelineStage[]; totalDays: number } {
  // Base stage durations (days) by city tier & class type
  const tierFactor = cityTier === 'tier1' ? 1.15 : cityTier === 'tier2' ? 1.0 : 0.85

  const baseStages: Record<ClassTypeId, { reg: number; s1: number; s2: number; s34: number; issue: number; retakeWait: number }> = {
    standard: { reg: 7, s1: 24, s2: 45, s34: 38, issue: 5, retakeWait: 16 },
    fast: { reg: 4, s1: 15, s2: 24, s34: 20, issue: 4, retakeWait: 12 },
    vip: { reg: 3, s1: 12, s2: 14, s34: 12, issue: 3, retakeWait: 10 },
  }

  const cfg = baseStages[classId]
  const regDays = Math.max(2, Math.round(cfg.reg * tierFactor))
  const s1Days = Math.max(7, Math.round(cfg.s1 * tierFactor))
  const s2Days = Math.max(10, Math.round(cfg.s2 * tierFactor) + s2Retakes * cfg.retakeWait)
  const s34Days = Math.max(10, Math.round(cfg.s34 * tierFactor) + s3Retakes * cfg.retakeWait)
  const issueDays = cfg.issue

  const timeline: TimelineStage[] = [
    { stage: 'registration', days: regDays },
    { stage: 'subject1', days: s1Days },
    { stage: 'subject2', days: s2Days },
    { stage: 'subject3_4', days: s34Days },
    { stage: 'issuance', days: issueDays },
  ]
  const totalDays = regDays + s1Days + s2Days + s34Days + issueDays
  return { timeline, totalDays }
}

function computeClassBreakdown(params: {
  id: ClassTypeId
  cityTier: CityTier
  tuition: number
  includedHours: number
  targetPracticeHours: number
  extraHourlyRate: number
  medicalAndExamFee: number
  s2Retakes: number
  s3Retakes: number
  s2RetakeFee: number
  s3RetakeFee: number
  vipFreeShuttle: boolean
  vipIncludesOneRetake: boolean
  roundTripTransportFee: number
  roundTripHours: number
  hourlyTimeValue: number
  expectedMonths: number
}): ClassCostBreakdown {
  const {
    id,
    cityTier,
    tuition,
    includedHours,
    targetPracticeHours,
    extraHourlyRate,
    medicalAndExamFee,
    s2Retakes,
    s3Retakes,
    s2RetakeFee,
    s3RetakeFee,
    vipFreeShuttle,
    vipIncludesOneRetake,
    roundTripTransportFee,
    roundTripHours,
    hourlyTimeValue,
    expectedMonths,
  } = params

  const paidExtraHours = Math.max(0, round1(targetPracticeHours - includedHours))
  const extraPracticeCost = round2(paidExtraHours * extraHourlyRate)

  const retakeFeeRaw = round2(s2Retakes * s2RetakeFee + s3Retakes * s3RetakeFee)
  let retakeWaiverDiscount = 0
  if (id === 'vip' && vipIncludesOneRetake && s2Retakes + s3Retakes > 0) {
    // Waive the higher single retake fee once (e.g. Subject 2 if >= 1 else Subject 3)
    retakeWaiverDiscount = s2Retakes > 0 ? s2RetakeFee : s3RetakeFee
  }
  const retakeCost = round2(Math.max(0, retakeFeeRaw - retakeWaiverDiscount))

  const practiceEffectiveHours = Math.max(includedHours, targetPracticeHours)
  const practiceTrips = Math.ceil(practiceEffectiveHours / 2)
  const examTrips = 4 + s2Retakes + s3Retakes // Subject 1, 2, 3, 4 + retakes
  const tripsCount = practiceTrips + examTrips

  const transportUnitFee = id === 'vip' && vipFreeShuttle ? 0 : roundTripTransportFee
  const transportCost = round2(tripsCount * transportUnitFee)

  const cashTotal = round2(
    tuition + extraPracticeCost + medicalAndExamFee + retakeCost + transportCost
  )

  // VIP shuttle reduces waiting/transfer friction slightly or uses same roundTripHours unless waived;
  // Shuttle still takes travel time in a car, so commuteHours reflects actual travel time.
  const commuteHours = round1(tripsCount * roundTripHours)
  const examHours = round1((4 + s2Retakes + s3Retakes) * 2.5)
  const practiceAndExamHours = round1(practiceEffectiveHours + examHours)
  const totalTimeHours = round1(commuteHours + practiceAndExamHours)
  const timeOpportunityCost = round2(totalTimeHours * hourlyTimeValue)
  const comprehensiveTotal = round2(cashTotal + timeOpportunityCost)

  const { timeline, totalDays } = buildTimeline(cityTier, id, s2Retakes, s3Retakes)
  const estimatedMonths = round1(totalDays / 30)
  const meetsDeadline = estimatedMonths <= expectedMonths + 1e-9

  return {
    id,
    tuition: round2(tuition),
    includedHours: round1(includedHours),
    targetPracticeHours: round1(targetPracticeHours),
    paidExtraHours,
    extraPracticeCost,
    medicalAndExamFee: round2(medicalAndExamFee),
    retakeFeeRaw,
    retakeWaiverDiscount: round2(retakeWaiverDiscount),
    retakeCost,
    tripsCount,
    transportCost,
    cashTotal,
    commuteHours,
    practiceAndExamHours,
    totalTimeHours,
    timeOpportunityCost,
    comprehensiveTotal,
    estimatedDays: totalDays,
    estimatedMonths,
    meetsDeadline,
    timeline,
  }
}

export function calculateDrivingLicenseCosts(input: DrivingLicenseInput): DrivingLicenseOutcome {
  const errors: DrivingLicenseError[] = []

  const standardTuition = parseBounded(input.standardTuition, 0, MAX_CURRENCY, false, {
    empty: 'empty_standard_tuition',
    invalid: 'invalid_standard_tuition',
    range: 'standard_tuition_out_of_range',
  })
  if (standardTuition.error) errors.push({ code: standardTuition.error })

  const standardHours = parseBounded(input.standardIncludedHours, 0, MAX_INCLUDED_HOURS, false, {
    empty: 'empty_standard_hours',
    invalid: 'invalid_standard_hours',
    range: 'standard_hours_out_of_range',
  })
  if (standardHours.error) errors.push({ code: standardHours.error })

  const fastTuition = parseBounded(input.fastTuition, 0, MAX_CURRENCY, false, {
    empty: 'empty_fast_tuition',
    invalid: 'invalid_fast_tuition',
    range: 'fast_tuition_out_of_range',
  })
  if (fastTuition.error) errors.push({ code: fastTuition.error })

  const fastHours = parseBounded(input.fastIncludedHours, 0, MAX_INCLUDED_HOURS, false, {
    empty: 'empty_fast_hours',
    invalid: 'invalid_fast_hours',
    range: 'fast_hours_out_of_range',
  })
  if (fastHours.error) errors.push({ code: fastHours.error })

  const vipTuition = parseBounded(input.vipTuition, 0, MAX_CURRENCY, false, {
    empty: 'empty_vip_tuition',
    invalid: 'invalid_vip_tuition',
    range: 'vip_tuition_out_of_range',
  })
  if (vipTuition.error) errors.push({ code: vipTuition.error })

  const vipHours = parseBounded(input.vipIncludedHours, 0, MAX_INCLUDED_HOURS, false, {
    empty: 'empty_vip_hours',
    invalid: 'invalid_vip_hours',
    range: 'vip_hours_out_of_range',
  })
  if (vipHours.error) errors.push({ code: vipHours.error })

  const s2Retakes = parseBounded(
    input.subject2Retakes,
    0,
    MAX_RETAKES,
    true,
    {
      empty: 'empty_s2_retakes',
      invalid: 'invalid_s2_retakes',
      range: 's2_retakes_out_of_range',
    },
    true
  )
  if (s2Retakes.error) errors.push({ code: s2Retakes.error })

  const s3Retakes = parseBounded(
    input.subject3Retakes,
    0,
    MAX_RETAKES,
    true,
    {
      empty: 'empty_s3_retakes',
      invalid: 'invalid_s3_retakes',
      range: 's3_retakes_out_of_range',
    },
    true
  )
  if (s3Retakes.error) errors.push({ code: s3Retakes.error })

  const s2RetakeFee = parseBounded(input.subject2RetakeFee, 0, MAX_CURRENCY, true, {
    empty: 'empty_s2_retake_fee',
    invalid: 'invalid_s2_retake_fee',
    range: 's2_retake_fee_out_of_range',
  })
  if (s2RetakeFee.error) errors.push({ code: s2RetakeFee.error })

  const s3RetakeFee = parseBounded(input.subject3RetakeFee, 0, MAX_CURRENCY, true, {
    empty: 'empty_s3_retake_fee',
    invalid: 'invalid_s3_retake_fee',
    range: 's3_retake_fee_out_of_range',
  })
  if (s3RetakeFee.error) errors.push({ code: s3RetakeFee.error })

  const extraHours = parseBounded(input.extraPracticeHours, 0, MAX_EXTRA_HOURS, true, {
    empty: 'empty_extra_hours',
    invalid: 'invalid_extra_hours',
    range: 'extra_hours_out_of_range',
  })
  if (extraHours.error) errors.push({ code: extraHours.error })

  const extraRate = parseBounded(input.extraHourlyRate, 0, MAX_CURRENCY, true, {
    empty: 'empty_extra_rate',
    invalid: 'invalid_extra_rate',
    range: 'extra_rate_out_of_range',
  })
  if (extraRate.error) errors.push({ code: extraRate.error })

  const medicalExamFee = parseBounded(input.medicalAndExamFee, 0, MAX_CURRENCY, true, {
    empty: 'empty_medical_exam_fee',
    invalid: 'invalid_medical_exam_fee',
    range: 'medical_exam_fee_out_of_range',
  })
  if (medicalExamFee.error) errors.push({ code: medicalExamFee.error })

  const transportFee = parseBounded(input.roundTripTransportFee, 0, MAX_CURRENCY, true, {
    empty: 'empty_transport_fee',
    invalid: 'invalid_transport_fee',
    range: 'transport_fee_out_of_range',
  })
  if (transportFee.error) errors.push({ code: transportFee.error })

  const tripHours = parseBounded(input.roundTripHours, 0, MAX_ROUND_TRIP_HOURS, true, {
    empty: 'empty_round_trip_hours',
    invalid: 'invalid_round_trip_hours',
    range: 'round_trip_hours_out_of_range',
  })
  if (tripHours.error) errors.push({ code: tripHours.error })

  const hourlyTimeVal = parseBounded(input.hourlyTimeValue, 0, MAX_CURRENCY, true, {
    empty: 'empty_hourly_time_value',
    invalid: 'invalid_hourly_time_value',
    range: 'hourly_time_value_out_of_range',
  })
  if (hourlyTimeVal.error) errors.push({ code: hourlyTimeVal.error })

  const expectedMonths = parseBounded(
    input.expectedMonths,
    MIN_EXPECTED_MONTHS,
    MAX_EXPECTED_MONTHS,
    true,
    {
      empty: 'empty_expected_months',
      invalid: 'invalid_expected_months',
      range: 'expected_months_out_of_range',
    }
  )
  if (expectedMonths.error) errors.push({ code: expectedMonths.error })

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const stdTu = standardTuition.value!
  const stdHr = standardHours.value!
  const fstTu = fastTuition.value!
  const fstHr = fastHours.value!
  const vipTu = vipTuition.value!
  const vipHr = vipHours.value!
  const s2R = s2Retakes.value!
  const s3R = s3Retakes.value!
  const s2F = s2RetakeFee.value!
  const s3F = s3RetakeFee.value!
  const extHr = extraHours.value!
  const extRate = extraRate.value!
  const medFee = medicalExamFee.value!
  const trFee = transportFee.value!
  const trHr = tripHours.value!
  const timeVal = hourlyTimeVal.value!
  const expMonths = expectedMonths.value!

  const targetPracticeHours = round1(stdHr + extHr)

  const commonParams = {
    cityTier: input.cityTier,
    targetPracticeHours,
    extraHourlyRate: extRate,
    medicalAndExamFee: medFee,
    s2Retakes: s2R,
    s3Retakes: s3R,
    s2RetakeFee: s2F,
    s3RetakeFee: s3F,
    vipFreeShuttle: input.vipFreeShuttle,
    vipIncludesOneRetake: input.vipIncludesOneRetake,
    roundTripTransportFee: trFee,
    roundTripHours: trHr,
    hourlyTimeValue: timeVal,
    expectedMonths: expMonths,
  }

  const standard = computeClassBreakdown({
    ...commonParams,
    id: 'standard',
    tuition: stdTu,
    includedHours: stdHr,
  })
  const fast = computeClassBreakdown({
    ...commonParams,
    id: 'fast',
    tuition: fstTu,
    includedHours: fstHr,
  })
  const vip = computeClassBreakdown({
    ...commonParams,
    id: 'vip',
    tuition: vipTu,
    includedHours: vipHr,
  })

  const classList = [standard, fast, vip]
  const classes: Record<ClassTypeId, ClassCostBreakdown> = { standard, fast, vip }

  const sortedByCash = [...classList].sort((a, b) => a.cashTotal - b.cashTotal)
  const cheapestCashClass = sortedByCash[0].id

  const sortedBySpeed = [...classList].sort((a, b) => a.estimatedDays - b.estimatedDays)
  const fastestClass = sortedBySpeed[0].id

  const withinDeadline = sortedByCash.filter(c => c.meetsDeadline)
  const bestWithinDeadlineClass = withinDeadline.length > 0 ? withinDeadline[0].id : null

  const sortedByComprehensive = [...classList].sort(
    (a, b) => a.comprehensiveTotal - b.comprehensiveTotal
  )
  const bestComprehensiveClass = sortedByComprehensive[0].id

  // Retake sensitivity table (0 to 5 total retakes, split evenly across S2 and S3)
  const retakeSensitivity: RetakeSensitivityRow[] = [0, 1, 2, 3, 4, 5].map(r => {
    const rowS2 = Math.ceil(r / 2)
    const rowS3 = Math.floor(r / 2)
    const rStd = computeClassBreakdown({
      ...commonParams,
      s2Retakes: rowS2,
      s3Retakes: rowS3,
      id: 'standard',
      tuition: stdTu,
      includedHours: stdHr,
    })
    const rFast = computeClassBreakdown({
      ...commonParams,
      s2Retakes: rowS2,
      s3Retakes: rowS3,
      id: 'fast',
      tuition: fstTu,
      includedHours: fstHr,
    })
    const rVip = computeClassBreakdown({
      ...commonParams,
      s2Retakes: rowS2,
      s3Retakes: rowS3,
      id: 'vip',
      tuition: vipTu,
      includedHours: vipHr,
    })
    const rowBest = [rStd, rFast, rVip].sort((a, b) => a.cashTotal - b.cashTotal)[0].id
    return {
      retakeCount: r,
      retakeFee: round2(rowS2 * s2F + rowS3 * s3F),
      standardCash: rStd.cashTotal,
      fastCash: rFast.cashTotal,
      vipCash: rVip.cashTotal,
      standardMonths: rStd.estimatedMonths,
      fastMonths: rFast.estimatedMonths,
      vipMonths: rVip.estimatedMonths,
      cheapestClass: rowBest,
      fastOvertakesVip: rFast.cashTotal > rVip.cashTotal,
    }
  })

  // Practice vs Retake analysis
  const avgSingleRetakeFee = round2((s2F + s3F) / 2)
  const singleRetakeExtraTransport = round2(trFee)
  const singleRetakeTimeValue = round2((trHr + 2.5) * timeVal)
  const singleRetakeTotalCost = round2(
    avgSingleRetakeFee + singleRetakeExtraTransport + singleRetakeTimeValue
  )
  const singleRetakeCashCost = round2(avgSingleRetakeFee + singleRetakeExtraTransport)

  const breakevenExtraHoursCash =
    extRate > 0 ? round1(singleRetakeCashCost / extRate) : null
  const breakevenExtraHoursTotal =
    extRate > 0 ? round1(singleRetakeTotalCost / extRate) : null
  const practiceBetterThanRetakeFor2h = extRate * 2 <= singleRetakeTotalCost

  const standardEffectiveHours = round1(Math.max(stdHr, targetPracticeHours))
  const practiceHoursLevel: 'low' | 'balanced' | 'ample' =
    standardEffectiveHours < 16 ? 'low' : standardEffectiveHours < 24 ? 'balanced' : 'ample'

  return {
    ok: true,
    data: {
      cityTier: input.cityTier,
      expectedMonths: expMonths,
      totalRetakes: s2R + s3R,
      subject2Retakes: s2R,
      subject3Retakes: s3R,
      classes,
      classList,
      cheapestCashClass,
      fastestClass,
      bestWithinDeadlineClass,
      bestComprehensiveClass,
      savingsStandardVsFast: round2(fast.cashTotal - standard.cashTotal),
      savingsStandardVsVip: round2(vip.cashTotal - standard.cashTotal),
      fastOvertakesVip: fast.cashTotal > vip.cashTotal,
      retakeSensitivity,
      practiceAnalysis: {
        avgSingleRetakeFee,
        singleRetakeExtraTransport,
        singleRetakeTimeValue,
        singleRetakeTotalCost,
        singleRetakeDelayDays: 14,
        extraHourlyRate: extRate,
        breakevenExtraHoursCash,
        breakevenExtraHoursTotal,
        practiceBetterThanRetakeFor2h,
        practiceHoursLevel,
        standardEffectiveHours,
      },
    },
  }
}
