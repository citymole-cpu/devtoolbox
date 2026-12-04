export type AssetKey =
  | 'cash'
  | 'investments'
  | 'realEstate'
  | 'vehicles'
  | 'housingFund'
  | 'otherAssets'

export type LiabilityKey =
  | 'mortgage'
  | 'carLoan'
  | 'creditCard'
  | 'otherDebts'

export type NetWorthErrorField =
  | AssetKey
  | LiabilityKey
  | 'annualIncome'
  | 'monthlyExpense'
  | 'age'

export type NetWorthErrorCode =
  | 'empty_age'
  | 'invalid_number'
  | 'negative_value'
  | 'value_too_large'
  | 'age_out_of_range'

export type HealthGrade = 'excellent' | 'good' | 'fair' | 'risk'

export type PeerPosition = 'above_range' | 'in_range' | 'below_range' | 'insolvent'

export type EmergencyStatus =
  | 'abundant'
  | 'sufficient'
  | 'tight'
  | 'insufficient'
  | 'unknown'

export type DiagnosticSeverity = 'danger' | 'warning' | 'info' | 'success'

export type DiagnosticCode =
  | 'negative_net_worth'
  | 'excessive_debt_ratio'
  | 'high_debt_ratio'
  | 'zero_debt'
  | 'high_interest_credit_card'
  | 'low_liquidity'
  | 'cash_below_3m'
  | 'low_liquid_ratio'
  | 'high_real_estate_concentration'
  | 'moderate_real_estate_concentration'
  | 'healthy_structure'

export const ASSET_KEYS: AssetKey[] = [
  'cash',
  'investments',
  'realEstate',
  'vehicles',
  'housingFund',
  'otherAssets',
]

export const LIABILITY_KEYS: LiabilityKey[] = [
  'mortgage',
  'carLoan',
  'creditCard',
  'otherDebts',
]

// Debt payoff priority order: high-interest consumer debt first, long-term mortgage last.
export const DEBT_PAYOFF_ORDER: LiabilityKey[] = [
  'creditCard',
  'otherDebts',
  'carLoan',
  'mortgage',
]

export const MAX_MONEY_AMOUNT = 10_000_000_000
export const MIN_AGE = 18
export const MAX_AGE = 100

export interface AgeBenchmark {
  id: string
  minAge: number
  maxAge: number
  label: string
  medianLow: number
  medianMid: number
  medianHigh: number
  incomeMultiplier: number
}

export const AGE_BENCHMARKS: AgeBenchmark[] = [
  { id: '18_25', minAge: 18, maxAge: 25, label: '18–25', medianLow: 50_000, medianMid: 100_000, medianHigh: 200_000, incomeMultiplier: 0.5 },
  { id: '26_30', minAge: 26, maxAge: 30, label: '26–30', medianLow: 200_000, medianMid: 350_000, medianHigh: 600_000, incomeMultiplier: 1.0 },
  { id: '31_35', minAge: 31, maxAge: 35, label: '31–35', medianLow: 500_000, medianMid: 900_000, medianHigh: 1_500_000, incomeMultiplier: 2.0 },
  { id: '36_40', minAge: 36, maxAge: 40, label: '36–40', medianLow: 1_000_000, medianMid: 1_600_000, medianHigh: 2_600_000, incomeMultiplier: 3.0 },
  { id: '41_45', minAge: 41, maxAge: 45, label: '41–45', medianLow: 1_500_000, medianMid: 2_400_000, medianHigh: 3_800_000, incomeMultiplier: 4.0 },
  { id: '46_50', minAge: 46, maxAge: 50, label: '46–50', medianLow: 1_800_000, medianMid: 2_900_000, medianHigh: 4_500_000, incomeMultiplier: 5.5 },
  { id: '51_55', minAge: 51, maxAge: 55, label: '51–55', medianLow: 2_000_000, medianMid: 3_200_000, medianHigh: 5_000_000, incomeMultiplier: 7.0 },
  { id: '56_60', minAge: 56, maxAge: 60, label: '56–60', medianLow: 2_000_000, medianMid: 3_000_000, medianHigh: 4_800_000, incomeMultiplier: 8.5 },
  { id: '61_plus', minAge: 61, maxAge: 100, label: '61+', medianLow: 1_800_000, medianMid: 2_800_000, medianHigh: 4_500_000, incomeMultiplier: 10.0 },
]

export interface NetWorthPreset {
  id: string
  assets: Record<AssetKey, number>
  liabilities: Record<LiabilityKey, number>
  annualIncome: number
  monthlyExpense: number | null
  age: number
}

export const NET_WORTH_PRESETS: NetWorthPreset[] = [
  {
    id: 'family_three',
    assets: {
      cash: 180_000,
      investments: 320_000,
      realEstate: 2_400_000,
      vehicles: 160_000,
      housingFund: 140_000,
      otherAssets: 40_000,
    },
    liabilities: {
      mortgage: 1_100_000,
      carLoan: 60_000,
      creditCard: 12_000,
      otherDebts: 0,
    },
    annualIncome: 360_000,
    monthlyExpense: 14_000,
    age: 35,
  },
  {
    id: 'debt_free_saver',
    assets: {
      cash: 250_000,
      investments: 450_000,
      realEstate: 0,
      vehicles: 120_000,
      housingFund: 100_000,
      otherAssets: 20_000,
    },
    liabilities: {
      mortgage: 0,
      carLoan: 0,
      creditCard: 0,
      otherDebts: 0,
    },
    annualIncome: 280_000,
    monthlyExpense: 9_000,
    age: 32,
  },
  {
    id: 'high_property_leverage',
    assets: {
      cash: 35_000,
      investments: 20_000,
      realEstate: 2_200_000,
      vehicles: 80_000,
      housingFund: 60_000,
      otherAssets: 0,
    },
    liabilities: {
      mortgage: 1_500_000,
      carLoan: 0,
      creditCard: 15_000,
      otherDebts: 0,
    },
    annualIncome: 260_000,
    monthlyExpense: 13_000,
    age: 30,
  },
  {
    id: 'negative_net_worth',
    assets: {
      cash: 12_000,
      investments: 8_000,
      realEstate: 0,
      vehicles: 60_000,
      housingFund: 15_000,
      otherAssets: 5_000,
    },
    liabilities: {
      mortgage: 0,
      carLoan: 70_000,
      creditCard: 45_000,
      otherDebts: 50_000,
    },
    annualIncome: 150_000,
    monthlyExpense: 10_000,
    age: 27,
  },
]

export interface NetWorthRawInput {
  assets: Record<AssetKey, string>
  liabilities: Record<LiabilityKey, string>
  annualIncome: string
  monthlyExpense: string
  age: string
}

export interface NetWorthInput {
  assets: Record<AssetKey, number>
  liabilities: Record<LiabilityKey, number>
  annualIncome: number
  monthlyExpense: number | null
  age: number
}

export interface AssetBreakdownItem {
  key: AssetKey
  amount: number
  sharePct: number
}

export interface LiabilityBreakdownItem {
  key: LiabilityKey
  amount: number
  sharePct: number
}

export interface DiagnosticItem {
  code: DiagnosticCode
  severity: DiagnosticSeverity
}

export interface DebtPayoffPriorityItem {
  key: LiabilityKey
  amount: number
  sharePct: number
  tier: 'urgent' | 'medium' | 'low'
}

export interface NetWorthResult {
  assets: Record<AssetKey, number>
  liabilities: Record<LiabilityKey, number>
  annualIncome: number
  age: number
  totalAssets: number
  totalLiabilities: number
  netWorth: number
  isInsolvent: boolean
  debtToAssetRatioPct: number | null
  debtToIncomeRatio: number | null
  netWorthToIncomeRatio: number | null
  liquidAssets: number
  liquidAssetsRatioPct: number
  cashRatioPct: number
  realEstateRatioPct: number
  effectiveMonthlyExpense: number
  isMonthlyExpenseEstimated: boolean
  liquidCoverageMonths: number | null
  cashCoverageMonths: number | null
  emergencyTarget3M: number
  emergencyTarget6M: number
  emergencyStatus: EmergencyStatus
  emergencyGap3M: number
  emergencyGap6M: number
  investableSurplusAbove6M: number
  growthAllocationPct: number
  stableAllocationPct: number
  assetBreakdown: AssetBreakdownItem[]
  liabilityBreakdown: LiabilityBreakdownItem[]
  debtPayoffPriorities: DebtPayoffPriorityItem[]
  ageBenchmark: AgeBenchmark
  incomeAdjustedTarget: number
  peerPosition: PeerPosition
  benchmarkBarPct: number
  healthScore: number
  healthGrade: HealthGrade
  diagnostics: DiagnosticItem[]
}

export type NetWorthParseResponse =
  | { result: NetWorthResult }
  | { error: NetWorthErrorCode; errorField: NetWorthErrorField }

function roundMoney(val: number): number {
  return Math.round(val * 100) / 100
}

function roundPct(val: number): number {
  return Math.round(val * 10) / 10
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function parseMoneyField(
  raw: string,
  field: NetWorthErrorField,
  emptyAsNull = false
):
  | { value: number | null }
  | { error: NetWorthErrorCode; errorField: NetWorthErrorField } {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { value: emptyAsNull ? null : 0 }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: 'invalid_number', errorField: field }
  }
  if (num < 0) {
    return { error: 'negative_value', errorField: field }
  }
  if (num > MAX_MONEY_AMOUNT) {
    return { error: 'value_too_large', errorField: field }
  }
  return { value: roundMoney(num) }
}

function parseAgeField(
  raw: string
): { value: number } | { error: NetWorthErrorCode; errorField: NetWorthErrorField } {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return { error: 'empty_age', errorField: 'age' }
  }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) {
    return { error: 'invalid_number', errorField: 'age' }
  }
  if (!Number.isInteger(num) || num < MIN_AGE || num > MAX_AGE) {
    return { error: 'age_out_of_range', errorField: 'age' }
  }
  return { value: num }
}

export function getAgeBenchmark(age: number): AgeBenchmark {
  for (const bracket of AGE_BENCHMARKS) {
    if (age >= bracket.minAge && age <= bracket.maxAge) {
      return bracket
    }
  }
  return AGE_BENCHMARKS[AGE_BENCHMARKS.length - 1]
}

export function calculateNetWorth(input: NetWorthInput): NetWorthResult {
  const { assets, liabilities, annualIncome, monthlyExpense, age } = input

  const totalAssets = roundMoney(
    ASSET_KEYS.reduce((sum, key) => sum + assets[key], 0)
  )
  const totalLiabilities = roundMoney(
    LIABILITY_KEYS.reduce((sum, key) => sum + liabilities[key], 0)
  )
  const netWorth = roundMoney(totalAssets - totalLiabilities)
  const isInsolvent = netWorth < 0 || (totalAssets === 0 && totalLiabilities > 0)

  const debtToAssetRatioPct =
    totalAssets > 0
      ? roundPct((totalLiabilities / totalAssets) * 100)
      : totalLiabilities > 0
        ? null
        : 0

  const debtToIncomeRatio =
    annualIncome > 0 ? roundPct(totalLiabilities / annualIncome) : null
  const netWorthToIncomeRatio =
    annualIncome > 0 ? roundPct(netWorth / annualIncome) : null

  const liquidAssets = roundMoney(assets.cash + assets.investments)
  const liquidAssetsRatioPct =
    totalAssets > 0 ? roundPct((liquidAssets / totalAssets) * 100) : 0
  const cashRatioPct =
    totalAssets > 0 ? roundPct((assets.cash / totalAssets) * 100) : 0
  const realEstateRatioPct =
    totalAssets > 0 ? roundPct((assets.realEstate / totalAssets) * 100) : 0

  const isMonthlyExpenseEstimated = monthlyExpense === null
  const effectiveMonthlyExpense =
    monthlyExpense !== null
      ? monthlyExpense
      : annualIncome > 0
        ? roundMoney((annualIncome / 12) * 0.5)
        : 0

  const liquidCoverageMonths =
    effectiveMonthlyExpense > 0
      ? roundPct(liquidAssets / effectiveMonthlyExpense)
      : null
  const cashCoverageMonths =
    effectiveMonthlyExpense > 0
      ? roundPct(assets.cash / effectiveMonthlyExpense)
      : null

  const emergencyTarget3M = roundMoney(effectiveMonthlyExpense * 3)
  const emergencyTarget6M = roundMoney(effectiveMonthlyExpense * 6)
  const emergencyGap3M = Math.max(0, roundMoney(emergencyTarget3M - liquidAssets))
  const emergencyGap6M = Math.max(0, roundMoney(emergencyTarget6M - liquidAssets))
  const investableSurplusAbove6M = Math.max(
    0,
    roundMoney(liquidAssets - emergencyTarget6M)
  )

  let emergencyStatus: EmergencyStatus
  if (effectiveMonthlyExpense <= 0) {
    emergencyStatus = 'unknown'
  } else if (liquidAssets < emergencyTarget3M) {
    emergencyStatus = 'insufficient'
  } else if (assets.cash < emergencyTarget3M) {
    emergencyStatus = 'tight'
  } else if (liquidAssets >= emergencyTarget6M) {
    emergencyStatus = 'abundant'
  } else {
    emergencyStatus = 'sufficient'
  }

  // Age-based asset allocation guidance (Rule of 105 bounded to 20%..80% growth)
  const growthAllocationPct = clamp(105 - age, 20, 80)
  const stableAllocationPct = 100 - growthAllocationPct

  const assetBreakdown: AssetBreakdownItem[] = ASSET_KEYS.map(key => ({
    key,
    amount: assets[key],
    sharePct: totalAssets > 0 ? roundPct((assets[key] / totalAssets) * 100) : 0,
  }))

  const liabilityBreakdown: LiabilityBreakdownItem[] = LIABILITY_KEYS.map(key => ({
    key,
    amount: liabilities[key],
    sharePct:
      totalLiabilities > 0 ? roundPct((liabilities[key] / totalLiabilities) * 100) : 0,
  }))

  const debtPayoffPriorities: DebtPayoffPriorityItem[] = DEBT_PAYOFF_ORDER.filter(
    key => liabilities[key] > 0
  ).map(key => ({
    key,
    amount: liabilities[key],
    sharePct:
      totalLiabilities > 0 ? roundPct((liabilities[key] / totalLiabilities) * 100) : 0,
    tier:
      key === 'creditCard'
        ? 'urgent'
        : key === 'otherDebts' || key === 'carLoan'
          ? 'medium'
          : 'low',
  }))

  const ageBenchmark = getAgeBenchmark(age)
  const incomeAdjustedTarget = roundMoney(
    annualIncome * ageBenchmark.incomeMultiplier
  )

  let peerPosition: PeerPosition
  if (isInsolvent) {
    peerPosition = 'insolvent'
  } else if (netWorth > ageBenchmark.medianHigh) {
    peerPosition = 'above_range'
  } else if (netWorth >= ageBenchmark.medianLow) {
    peerPosition = 'in_range'
  } else {
    peerPosition = 'below_range'
  }

  // Map netWorth into 0..100 for benchmark progress bar (0 -> 0, medianLow -> 30, medianMid -> 55, medianHigh -> 80, 1.5*medianHigh -> 100)
  let benchmarkBarPct = 0
  if (netWorth > 0) {
    if (netWorth <= ageBenchmark.medianLow) {
      benchmarkBarPct = (netWorth / ageBenchmark.medianLow) * 30
    } else if (netWorth <= ageBenchmark.medianHigh) {
      benchmarkBarPct =
        30 +
        ((netWorth - ageBenchmark.medianLow) /
          (ageBenchmark.medianHigh - ageBenchmark.medianLow)) *
          50
    } else {
      const cap = ageBenchmark.medianHigh * 1.5
      benchmarkBarPct =
        80 + clamp((netWorth - ageBenchmark.medianHigh) / (cap - ageBenchmark.medianHigh), 0, 1) * 20
    }
  }
  benchmarkBarPct = roundPct(clamp(benchmarkBarPct, 0, 100))

  // Health Score (0..100)
  // 1. Solvency & Leverage (35 pts)
  let solvencyScore = 0
  if (!isInsolvent && totalAssets > 0) {
    if (totalLiabilities === 0) {
      solvencyScore = 35
    } else if (debtToAssetRatioPct !== null) {
      if (debtToAssetRatioPct <= 30) solvencyScore = 32
      else if (debtToAssetRatioPct <= 50) solvencyScore = 25
      else if (debtToAssetRatioPct <= 70) solvencyScore = 15
      else solvencyScore = 5
    }
    if (liabilities.creditCard > 0) {
      solvencyScore = Math.max(0, solvencyScore - 3)
    }
  } else if (totalAssets === 0 && totalLiabilities === 0) {
    solvencyScore = 15
  }

  // 2. Liquidity & Emergency Reserve (30 pts)
  let liquidityScore = 0
  if (effectiveMonthlyExpense > 0 && liquidCoverageMonths !== null) {
    if (liquidCoverageMonths >= 6) liquidityScore = 30
    else if (liquidCoverageMonths >= 3) liquidityScore = assets.cash >= emergencyTarget3M ? 24 : 20
    else if (liquidCoverageMonths >= 1) liquidityScore = 10
    else liquidityScore = 3
  } else if (totalAssets > 0) {
    if (liquidAssetsRatioPct >= 20) liquidityScore = 26
    else if (liquidAssetsRatioPct >= 10) liquidityScore = 18
    else liquidityScore = 8
  }

  // 3. Asset Structure & Concentration (20 pts)
  let structureScore = 0
  if (totalAssets > 0) {
    if (realEstateRatioPct > 80) structureScore = 6
    else if (realEstateRatioPct > 65) structureScore = 13
    else structureScore = 20
  }

  // 4. Wealth Accumulation vs Peer/Income Benchmark (15 pts)
  let accumulationScore = 0
  if (netWorth > 0) {
    const refTarget =
      incomeAdjustedTarget > 0
        ? Math.min(ageBenchmark.medianMid, incomeAdjustedTarget)
        : ageBenchmark.medianMid
    if (netWorth >= ageBenchmark.medianHigh || (incomeAdjustedTarget > 0 && netWorth >= incomeAdjustedTarget * 1.2)) {
      accumulationScore = 15
    } else if (netWorth >= ageBenchmark.medianLow || (refTarget > 0 && netWorth >= refTarget * 0.7)) {
      accumulationScore = 11
    } else {
      accumulationScore = 6
    }
  }

  const healthScore = clamp(
    Math.round(solvencyScore + liquidityScore + structureScore + accumulationScore),
    0,
    100
  )

  let healthGrade: HealthGrade
  if (healthScore >= 85) healthGrade = 'excellent'
  else if (healthScore >= 70) healthGrade = 'good'
  else if (healthScore >= 50) healthGrade = 'fair'
  else healthGrade = 'risk'

  // Diagnostics
  const diagnostics: DiagnosticItem[] = []

  if (isInsolvent) {
    diagnostics.push({ code: 'negative_net_worth', severity: 'danger' })
  }

  if (debtToAssetRatioPct === null || debtToAssetRatioPct > 70) {
    diagnostics.push({ code: 'excessive_debt_ratio', severity: 'danger' })
  } else if (debtToAssetRatioPct > 50) {
    diagnostics.push({ code: 'high_debt_ratio', severity: 'warning' })
  } else if (totalLiabilities === 0 && totalAssets > 0) {
    diagnostics.push({ code: 'zero_debt', severity: 'success' })
  }

  if (liabilities.creditCard > 0) {
    diagnostics.push({ code: 'high_interest_credit_card', severity: 'warning' })
  }

  if (emergencyStatus === 'insufficient') {
    diagnostics.push({ code: 'low_liquidity', severity: 'danger' })
  } else if (emergencyStatus === 'tight') {
    diagnostics.push({ code: 'cash_below_3m', severity: 'info' })
  } else if (totalAssets > 0 && liquidAssetsRatioPct < 10) {
    diagnostics.push({ code: 'low_liquid_ratio', severity: 'warning' })
  }

  if (realEstateRatioPct > 80) {
    diagnostics.push({ code: 'high_real_estate_concentration', severity: 'warning' })
  } else if (realEstateRatioPct > 65) {
    diagnostics.push({ code: 'moderate_real_estate_concentration', severity: 'info' })
  }

  const hasAlerts = diagnostics.some(
    d => d.severity === 'danger' || d.severity === 'warning'
  )
  if (!hasAlerts && totalAssets > 0) {
    diagnostics.push({ code: 'healthy_structure', severity: 'success' })
  }

  return {
    assets,
    liabilities,
    annualIncome,
    age,
    totalAssets,
    totalLiabilities,
    netWorth,
    isInsolvent,
    debtToAssetRatioPct,
    debtToIncomeRatio,
    netWorthToIncomeRatio,
    liquidAssets,
    liquidAssetsRatioPct,
    cashRatioPct,
    realEstateRatioPct,
    effectiveMonthlyExpense,
    isMonthlyExpenseEstimated,
    liquidCoverageMonths,
    cashCoverageMonths,
    emergencyTarget3M,
    emergencyTarget6M,
    emergencyStatus,
    emergencyGap3M,
    emergencyGap6M,
    investableSurplusAbove6M,
    growthAllocationPct,
    stableAllocationPct,
    assetBreakdown,
    liabilityBreakdown,
    debtPayoffPriorities,
    ageBenchmark,
    incomeAdjustedTarget,
    peerPosition,
    benchmarkBarPct,
    healthScore,
    healthGrade,
    diagnostics,
  }
}

export function parseAndCalculateNetWorth(
  raw: NetWorthRawInput
): NetWorthParseResponse {
  const parsedAssets = {} as Record<AssetKey, number>
  for (const key of ASSET_KEYS) {
    const res = parseMoneyField(raw.assets[key], key)
    if ('error' in res) return res
    parsedAssets[key] = res.value ?? 0
  }

  const parsedLiabilities = {} as Record<LiabilityKey, number>
  for (const key of LIABILITY_KEYS) {
    const res = parseMoneyField(raw.liabilities[key], key)
    if ('error' in res) return res
    parsedLiabilities[key] = res.value ?? 0
  }

  const incomeRes = parseMoneyField(raw.annualIncome, 'annualIncome')
  if ('error' in incomeRes) return incomeRes

  const monthlyExpenseRes = parseMoneyField(
    raw.monthlyExpense,
    'monthlyExpense',
    true
  )
  if ('error' in monthlyExpenseRes) return monthlyExpenseRes

  const ageRes = parseAgeField(raw.age)
  if ('error' in ageRes) return ageRes

  return {
    result: calculateNetWorth({
      assets: parsedAssets,
      liabilities: parsedLiabilities,
      annualIncome: incomeRes.value ?? 0,
      monthlyExpense: monthlyExpenseRes.value,
      age: ageRes.value,
    }),
  }
}
