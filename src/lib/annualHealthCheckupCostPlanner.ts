export type AgeGroupId = 'child' | 'young_adult' | 'middle_aged' | 'elderly'
export type PackageTierId = 'basic' | 'standard' | 'comprehensive' | 'premium'
export type InstitutionTypeId = 'public_hospital' | 'checkup_center' | 'private_clinic'
export type AddonId =
  | 'cancerScreening'
  | 'cardiovascular'
  | 'gastrointestinal'
  | 'geneticTesting'

export const AGE_GROUP_ORDER: AgeGroupId[] = [
  'child',
  'young_adult',
  'middle_aged',
  'elderly',
]

export const PACKAGE_TIER_ORDER: PackageTierId[] = [
  'basic',
  'standard',
  'comprehensive',
  'premium',
]

export const INSTITUTION_TYPE_ORDER: InstitutionTypeId[] = [
  'public_hospital',
  'checkup_center',
  'private_clinic',
]

export const ADDON_ORDER: AddonId[] = [
  'cancerScreening',
  'cardiovascular',
  'gastrointestinal',
  'geneticTesting',
]

export const MIN_MEMBERS = 1
export const MAX_MEMBERS = 6
export const MAX_MONEY_INPUT = 500_000
export const MAX_INFLATION_RATE_PCT = 30
export const PROJECTION_YEARS = 3

/** Public hospital (1.0x) per-person annual base package price in RMB. */
export const PACKAGE_BASE_PRICES: Record<PackageTierId, Record<AgeGroupId, number>> = {
  basic: {
    child: 320,
    young_adult: 580,
    middle_aged: 720,
    elderly: 880,
  },
  standard: {
    child: 560,
    young_adult: 1180,
    middle_aged: 1480,
    elderly: 1780,
  },
  comprehensive: {
    child: 900,
    young_adult: 2280,
    middle_aged: 2980,
    elderly: 3580,
  },
  premium: {
    child: 1600,
    young_adult: 4580,
    middle_aged: 5880,
    elderly: 6980,
  },
}

export const PACKAGE_COVERAGE_COUNT: Record<PackageTierId, number> = {
  basic: 22,
  standard: 38,
  comprehensive: 56,
  premium: 78,
}

export const INSTITUTION_MULTIPLIER: Record<InstitutionTypeId, number> = {
  public_hospital: 1.0,
  checkup_center: 0.85,
  private_clinic: 1.85,
}

/** Public hospital (1.0x) per-person reference price for each optional add-on. */
export const ADDON_BASE_PRICES: Record<AddonId, number> = {
  cancerScreening: 680,
  cardiovascular: 820,
  gastrointestinal: 1450,
  geneticTesting: 1980,
}

/** Age-specific recommended selectable add-ons (prioritized by clinical relevance). */
export const AGE_GROUP_RECOMMENDED_ADDONS: Record<AgeGroupId, AddonId[]> = {
  child: [],
  young_adult: ['cancerScreening'],
  middle_aged: ['cancerScreening', 'cardiovascular', 'gastrointestinal'],
  elderly: ['cardiovascular', 'cancerScreening', 'gastrointestinal'],
}

export interface HealthCheckupRawInput {
  memberCount: string
  memberAgeGroups: AgeGroupId[]
  packageTier: PackageTierId
  institutionType: InstitutionTypeId
  selectedAddons: Record<AddonId, boolean>
  addonUnitPrices: Record<AddonId, string>
  addonMemberCounts?: Partial<Record<AddonId, string>>
  reimbursementRatePct: string
  annualInflationRatePct: string
}

export interface HealthCheckupPreset {
  id:
    | 'family_of_three'
    | 'parents_comprehensive'
    | 'single_young_adult'
    | 'premium_whole_family'
  input: HealthCheckupRawInput
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundPct(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10
}

export function getPackageReferencePrice(
  tier: PackageTierId,
  ageGroup: AgeGroupId,
  institutionType: InstitutionTypeId
): number {
  return roundMoney(PACKAGE_BASE_PRICES[tier][ageGroup] * INSTITUTION_MULTIPLIER[institutionType])
}

export function getAddonReferencePrices(
  institutionType: InstitutionTypeId
): Record<AddonId, number> {
  const multiplier = INSTITUTION_MULTIPLIER[institutionType]
  return {
    cancerScreening: roundMoney(ADDON_BASE_PRICES.cancerScreening * multiplier),
    cardiovascular: roundMoney(ADDON_BASE_PRICES.cardiovascular * multiplier),
    gastrointestinal: roundMoney(ADDON_BASE_PRICES.gastrointestinal * multiplier),
    geneticTesting: roundMoney(ADDON_BASE_PRICES.geneticTesting * multiplier),
  }
}

export function getAddonReferencePriceStrings(
  institutionType: InstitutionTypeId
): Record<AddonId, string> {
  const prices = getAddonReferencePrices(institutionType)
  return {
    cancerScreening: String(prices.cancerScreening),
    cardiovascular: String(prices.cardiovascular),
    gastrointestinal: String(prices.gastrointestinal),
    geneticTesting: String(prices.geneticTesting),
  }
}

export const HEALTH_CHECKUP_PRESETS: HealthCheckupPreset[] = [
  {
    id: 'family_of_three',
    input: {
      memberCount: '3',
      memberAgeGroups: ['middle_aged', 'middle_aged', 'child'],
      packageTier: 'standard',
      institutionType: 'public_hospital',
      selectedAddons: {
        cancerScreening: true,
        cardiovascular: false,
        gastrointestinal: false,
        geneticTesting: false,
      },
      addonUnitPrices: getAddonReferencePriceStrings('public_hospital'),
      addonMemberCounts: {
        cancerScreening: '2',
      },
      reimbursementRatePct: '25',
      annualInflationRatePct: '5',
    },
  },
  {
    id: 'parents_comprehensive',
    input: {
      memberCount: '2',
      memberAgeGroups: ['elderly', 'elderly'],
      packageTier: 'comprehensive',
      institutionType: 'public_hospital',
      selectedAddons: {
        cancerScreening: true,
        cardiovascular: true,
        gastrointestinal: true,
        geneticTesting: false,
      },
      addonUnitPrices: getAddonReferencePriceStrings('public_hospital'),
      reimbursementRatePct: '40',
      annualInflationRatePct: '6',
    },
  },
  {
    id: 'single_young_adult',
    input: {
      memberCount: '1',
      memberAgeGroups: ['young_adult'],
      packageTier: 'basic',
      institutionType: 'checkup_center',
      selectedAddons: {
        cancerScreening: false,
        cardiovascular: false,
        gastrointestinal: false,
        geneticTesting: false,
      },
      addonUnitPrices: getAddonReferencePriceStrings('checkup_center'),
      reimbursementRatePct: '20',
      annualInflationRatePct: '4',
    },
  },
  {
    id: 'premium_whole_family',
    input: {
      memberCount: '4',
      memberAgeGroups: ['middle_aged', 'middle_aged', 'elderly', 'child'],
      packageTier: 'premium',
      institutionType: 'private_clinic',
      selectedAddons: {
        cancerScreening: true,
        cardiovascular: true,
        gastrointestinal: true,
        geneticTesting: true,
      },
      addonUnitPrices: getAddonReferencePriceStrings('private_clinic'),
      addonMemberCounts: {
        cancerScreening: '3',
        cardiovascular: '3',
        gastrointestinal: '3',
        geneticTesting: '4',
      },
      reimbursementRatePct: '50',
      annualInflationRatePct: '5',
    },
  },
]

export type PlannerErrorCode =
  | 'INVALID_MEMBER_COUNT'
  | 'INVALID_AGE_GROUPS'
  | 'INVALID_ADDON_PRICE'
  | 'INVALID_ADDON_COUNT'
  | 'INVALID_REIMBURSEMENT_RATE'
  | 'INVALID_INFLATION_RATE'
  | 'OUT_OF_RANGE'

export interface MemberCheckupDetail {
  memberIndex: number
  ageGroup: AgeGroupId
  packageCost: number
  addonsAllocatedCost: number
  grossCost: number
  reimbursementAmount: number
  netCost: number
}

export interface AddonBreakdownItem {
  id: AddonId
  selected: boolean
  unitPrice: number
  appliedCount: number
  subtotal: number
  shareOfGrossPct: number
}

export interface TierComparisonItem {
  tier: PackageTierId
  isCurrent: boolean
  coverageCount: number
  packageTotal: number
  addonsTotal: number
  grossTotal: number
  reimbursementAmount: number
  netTotal: number
  perMemberNetCost: number
  diffVsCurrentNet: number
}

export interface AgeGroupRecommendation {
  ageGroup: AgeGroupId
  memberCountInGroup: number
  memberIndices: number[]
  recommendedAddonIds: AddonId[]
}

export interface ThreeYearProjectionPoint {
  year: 1 | 2 | 3
  inflationFactor: number
  grossTotal: number
  reimbursementAmount: number
  netTotal: number
  perMemberNetCost: number
  deltaNetFromYear1: number
}

export interface HealthCheckupPlannerResult {
  memberCount: number
  memberAgeGroups: AgeGroupId[]
  packageTier: PackageTierId
  institutionType: InstitutionTypeId
  reimbursementRatePct: number
  annualInflationRatePct: number
  packageTotal: number
  addonsTotal: number
  grossTotal: number
  reimbursementAmount: number
  netTotal: number
  perMemberGrossCost: number
  perMemberNetCost: number
  packageSharePct: number
  addonsSharePct: number
  memberDetails: MemberCheckupDetail[]
  addonBreakdown: AddonBreakdownItem[]
  tierComparison: TierComparisonItem[]
  ageRecommendations: AgeGroupRecommendation[]
  threeYearProjection: ThreeYearProjectionPoint[]
  threeYearCumulativeGross: number
  threeYearCumulativeNet: number
}

export type ParseResult =
  | { ok: true; data: HealthCheckupPlannerResult }
  | { ok: false; error: PlannerErrorCode }

function parseIntegerInRange(raw: string, min: number, max: number): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isInteger(n) || n < min || n > max) return null
  return n
}

function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return 0
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

const AGE_PRIORITY_WEIGHT: Record<AgeGroupId, number> = {
  elderly: 4,
  middle_aged: 3,
  young_adult: 2,
  child: 1,
}

export function parseAndCalculateAnnualHealthCheckup(
  raw: HealthCheckupRawInput
): ParseResult {
  const memberCount = parseIntegerInRange(raw.memberCount, MIN_MEMBERS, MAX_MEMBERS)
  if (memberCount === null) {
    return { ok: false, error: 'INVALID_MEMBER_COUNT' }
  }

  if (!Array.isArray(raw.memberAgeGroups) || raw.memberAgeGroups.length < memberCount) {
    return { ok: false, error: 'INVALID_AGE_GROUPS' }
  }
  const activeAgeGroups = raw.memberAgeGroups.slice(0, memberCount)

  const reimbursementRatePct = parseNonNegativeNumber(raw.reimbursementRatePct)
  if (reimbursementRatePct === null || reimbursementRatePct > 100) {
    return { ok: false, error: 'INVALID_REIMBURSEMENT_RATE' }
  }

  const annualInflationRatePct = parseNonNegativeNumber(raw.annualInflationRatePct)
  if (annualInflationRatePct === null || annualInflationRatePct > MAX_INFLATION_RATE_PCT) {
    return { ok: false, error: 'INVALID_INFLATION_RATE' }
  }

  const addonUnitPrices = {} as Record<AddonId, number>
  const addonAppliedCounts = {} as Record<AddonId, number>

  for (const addonId of ADDON_ORDER) {
    const unitPrice = parseNonNegativeNumber(raw.addonUnitPrices[addonId] ?? '')
    if (unitPrice === null) {
      return { ok: false, error: 'INVALID_ADDON_PRICE' }
    }
    if (unitPrice > MAX_MONEY_INPUT) {
      return { ok: false, error: 'OUT_OF_RANGE' }
    }
    addonUnitPrices[addonId] = unitPrice

    const rawCountStr = raw.addonMemberCounts?.[addonId]
    if (rawCountStr !== undefined && rawCountStr.trim() !== '') {
      const parsedCount = parseIntegerInRange(rawCountStr, 1, memberCount)
      if (parsedCount === null) {
        return { ok: false, error: 'INVALID_ADDON_COUNT' }
      }
      addonAppliedCounts[addonId] = parsedCount
    } else {
      addonAppliedCounts[addonId] = memberCount
    }
  }

  // Calculate add-ons total and per-member allocation (prioritizing older members when partial).
  const memberAddonCosts = new Array<number>(memberCount).fill(0)
  const sortedMemberIndicesByAge = activeAgeGroups
    .map((ageGroup, idx) => ({ idx, weight: AGE_PRIORITY_WEIGHT[ageGroup] }))
    .sort((a, b) => b.weight - a.weight || a.idx - b.idx)
    .map(item => item.idx)

  let addonsTotal = 0
  const addonSubtotals = {} as Record<AddonId, number>

  for (const addonId of ADDON_ORDER) {
    const selected = Boolean(raw.selectedAddons[addonId])
    const unitPrice = addonUnitPrices[addonId]
    const count = selected ? addonAppliedCounts[addonId] : 0
    const subtotal = roundMoney(unitPrice * count)
    addonSubtotals[addonId] = subtotal
    addonsTotal = roundMoney(addonsTotal + subtotal)

    if (selected && unitPrice > 0) {
      for (let k = 0; k < count; k++) {
        const targetIdx = sortedMemberIndicesByAge[k]
        memberAddonCosts[targetIdx] = roundMoney(memberAddonCosts[targetIdx] + unitPrice)
      }
    }
  }

  const memberPackageCosts = activeAgeGroups.map(age =>
    getPackageReferencePrice(raw.packageTier, age, raw.institutionType)
  )
  const packageTotal = roundMoney(
    memberPackageCosts.reduce((sum, cost) => sum + cost, 0)
  )
  const grossTotal = roundMoney(packageTotal + addonsTotal)
  const reimbursementRatio = reimbursementRatePct / 100
  const reimbursementAmount = roundMoney(grossTotal * reimbursementRatio)
  const netTotal = roundMoney(Math.max(0, grossTotal - reimbursementAmount))
  const perMemberGrossCost = roundMoney(grossTotal / memberCount)
  const perMemberNetCost = roundMoney(netTotal / memberCount)

  const memberDetails: MemberCheckupDetail[] = activeAgeGroups.map((ageGroup, idx) => {
    const pkg = memberPackageCosts[idx]
    const addon = memberAddonCosts[idx]
    const memberGross = roundMoney(pkg + addon)
    const memberReimb = roundMoney(memberGross * reimbursementRatio)
    const memberNet = roundMoney(Math.max(0, memberGross - memberReimb))
    return {
      memberIndex: idx + 1,
      ageGroup,
      packageCost: pkg,
      addonsAllocatedCost: addon,
      grossCost: memberGross,
      reimbursementAmount: memberReimb,
      netCost: memberNet,
    }
  })

  const addonBreakdown: AddonBreakdownItem[] = ADDON_ORDER.map(id => {
    const selected = Boolean(raw.selectedAddons[id])
    const subtotal = addonSubtotals[id]
    return {
      id,
      selected,
      unitPrice: addonUnitPrices[id],
      appliedCount: selected ? addonAppliedCounts[id] : 0,
      subtotal,
      shareOfGrossPct: grossTotal > 0 ? roundPct((subtotal / grossTotal) * 100) : 0,
    }
  })

  const tierComparison: TierComparisonItem[] = PACKAGE_TIER_ORDER.map(tier => {
    const tierPackageTotal = roundMoney(
      activeAgeGroups.reduce(
        (sum, age) => sum + getPackageReferencePrice(tier, age, raw.institutionType),
        0
      )
    )
    const tierGross = roundMoney(tierPackageTotal + addonsTotal)
    const tierReimb = roundMoney(tierGross * reimbursementRatio)
    const tierNet = roundMoney(Math.max(0, tierGross - tierReimb))
    const tierPerMemberNet = roundMoney(tierNet / memberCount)
    return {
      tier,
      isCurrent: tier === raw.packageTier,
      coverageCount: PACKAGE_COVERAGE_COUNT[tier],
      packageTotal: tierPackageTotal,
      addonsTotal,
      grossTotal: tierGross,
      reimbursementAmount: tierReimb,
      netTotal: tierNet,
      perMemberNetCost: tierPerMemberNet,
      diffVsCurrentNet: roundMoney(tierNet - netTotal),
    }
  })

  // Age-based recommendation list for the age groups present in this family (oldest first).
  const ageGroupBucket = new Map<AgeGroupId, number[]>()
  activeAgeGroups.forEach((age, idx) => {
    const list = ageGroupBucket.get(age) ?? []
    list.push(idx + 1)
    ageGroupBucket.set(age, list)
  })

  const ageRecommendations: AgeGroupRecommendation[] = [...AGE_GROUP_ORDER]
    .reverse()
    .filter(age => ageGroupBucket.has(age))
    .map(age => {
      const indices = ageGroupBucket.get(age) ?? []
      return {
        ageGroup: age,
        memberCountInGroup: indices.length,
        memberIndices: indices,
        recommendedAddonIds: AGE_GROUP_RECOMMENDED_ADDONS[age],
      }
    })

  // 3-year projection: Year 1 equals current annual cost; Years 2 & 3 compound by inflation rate.
  const r = annualInflationRatePct / 100
  const threeYearProjection: ThreeYearProjectionPoint[] = ([1, 2, 3] as const).map(year => {
    const factor = (1 + r) ** (year - 1)
    const yGross = year === 1 ? grossTotal : roundMoney(grossTotal * factor)
    const yReimb = year === 1 ? reimbursementAmount : roundMoney(yGross * reimbursementRatio)
    const yNet = year === 1 ? netTotal : roundMoney(Math.max(0, yGross - yReimb))
    const yPerMember = year === 1 ? perMemberNetCost : roundMoney(yNet / memberCount)
    return {
      year,
      inflationFactor: Math.round(factor * 10000) / 10000,
      grossTotal: yGross,
      reimbursementAmount: yReimb,
      netTotal: yNet,
      perMemberNetCost: yPerMember,
      deltaNetFromYear1: year === 1 ? 0 : roundMoney(yNet - netTotal),
    }
  })

  const threeYearCumulativeGross = roundMoney(
    threeYearProjection.reduce((sum, p) => sum + p.grossTotal, 0)
  )
  const threeYearCumulativeNet = roundMoney(
    threeYearProjection.reduce((sum, p) => sum + p.netTotal, 0)
  )

  return {
    ok: true,
    data: {
      memberCount,
      memberAgeGroups: activeAgeGroups,
      packageTier: raw.packageTier,
      institutionType: raw.institutionType,
      reimbursementRatePct,
      annualInflationRatePct,
      packageTotal,
      addonsTotal,
      grossTotal,
      reimbursementAmount,
      netTotal,
      perMemberGrossCost,
      perMemberNetCost,
      packageSharePct: grossTotal > 0 ? roundPct((packageTotal / grossTotal) * 100) : 0,
      addonsSharePct: grossTotal > 0 ? roundPct((addonsTotal / grossTotal) * 100) : 0,
      memberDetails,
      addonBreakdown,
      tierComparison,
      ageRecommendations,
      threeYearProjection,
      threeYearCumulativeGross,
      threeYearCumulativeNet,
    },
  }
}
