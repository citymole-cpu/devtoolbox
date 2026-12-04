export type DividendTaxInputMode = 'pre_tax' | 'after_tax'
export type HoldingPeriodTier = 'under_1m' | '1m_to_1y' | 'over_1y'

export type DividendYieldErrorCode =
  | 'invalid_shares'
  | 'shares_negative'
  | 'shares_out_of_range'
  | 'invalid_buy_price'
  | 'buy_price_zero_or_negative'
  | 'buy_price_out_of_range'
  | 'invalid_current_price'
  | 'current_price_zero_or_negative'
  | 'current_price_out_of_range'
  | 'invalid_annual_dividend'
  | 'annual_dividend_negative'
  | 'annual_dividend_out_of_range'
  | 'invalid_dividend_growth'
  | 'dividend_growth_out_of_range'
  | 'invalid_price_growth'
  | 'price_growth_out_of_range'
  | 'invalid_holding_years'
  | 'holding_years_not_integer'
  | 'holding_years_out_of_range'

export interface DividendYieldInput {
  /** Number of shares held (>= 0) */
  shares: number
  /** Average purchase price per share (> 0) */
  buyPrice: number
  /** Current share price (> 0) */
  currentPrice: number
  /** Annual cash dividend per share (>= 0) */
  annualDividendPerShare: number
  /** Whether the entered dividend is pre-tax or after-tax */
  dividendTaxMode: DividendTaxInputMode
  /** A-share holding period tax tier */
  holdingPeriodTier: HoldingPeriodTier
  /** Expected annual dividend growth rate (%), e.g. 5 for +5% */
  dividendGrowthRatePercent: number
  /** Expected annual stock price growth rate (%), e.g. 0 for flat price */
  priceGrowthRatePercent: number
  /** Holding horizon in years (integer 1..50) */
  holdingYears: number
}

export interface YearlyDividendProjection {
  year: number
  sharePrice: number
  preTaxDividendPerShare: number
  afterTaxDividendPerShare: number
  dripSharesStart: number
  dripAfterTaxDividend: number
  dripSharesBought: number
  dripSharesEnd: number
  dripMarketValue: number
  dripCumulativeAfterTaxDividend: number
  dripTotalReturnYuan: number
  dripTotalReturnPercent: number
  cashAfterTaxDividend: number
  cashCumulativeAfterTaxDividend: number
  cashMarketValue: number
  cashTotalPortfolioValue: number
  cashTotalReturnPercent: number
  dripExtraGainYuan: number
}

export interface TaxTierComparisonRow {
  tier: HoldingPeriodTier
  taxRatePercent: number
  isCurrent: boolean
  afterTaxDividendPerShare: number
  afterTaxCurrentYieldPercent: number
  afterTaxYieldOnCostPercent: number
  annualAfterTaxDividend: number
  annualTaxAmount: number
  holdingPeriodDripTotalValue: number
  holdingPeriodDripTotalReturnPercent: number
}

export interface DividendGrowthComparisonRow {
  growthRatePercent: number
  isCurrent: boolean
  finalYearAfterTaxDividendPerShare: number
  holdingPeriodDripCumulativeDividend: number
  holdingPeriodDripEndValue: number
  holdingPeriodDripTotalReturnPercent: number
  holdingPeriodDripAnnualizedReturnPercent: number
  holdingPeriodCashTotalValue: number
  dripExtraGainYuan: number
}

export type DividendBenchmarkLevel =
  | 'high_dividend'
  | 'beats_wealth'
  | 'beats_deposit'
  | 'below_deposit'
  | 'zero_dividend'

export interface DividendYieldSummary {
  shares: number
  buyPrice: number
  currentPrice: number
  initialCostBasis: number
  currentMarketValue: number
  unrealizedGainYuan: number
  unrealizedGainPercent: number
  dividendTaxMode: DividendTaxInputMode
  holdingPeriodTier: HoldingPeriodTier
  taxRatePercent: number
  preTaxDividendPerShare: number
  afterTaxDividendPerShare: number
  preTaxCurrentYieldPercent: number
  afterTaxCurrentYieldPercent: number
  preTaxYieldOnCostPercent: number
  afterTaxYieldOnCostPercent: number
  annualPreTaxDividend: number
  annualAfterTaxDividend: number
  annualDividendTax: number
  annualTaxSavedIfOverOneYear: number
  holdingYears: number
  dividendGrowthRatePercent: number
  priceGrowthRatePercent: number
  dripEndingShares: number
  dripAddedShares: number
  dripEndingMarketValue: number
  dripCumulativeAfterTaxDividend: number
  dripTotalReturnYuan: number
  dripTotalReturnPercent: number
  dripAnnualizedReturnPercent: number
  dripTotalReturnOnCostPercent: number
  cashEndingMarketValue: number
  cashCumulativeAfterTaxDividend: number
  cashTotalPortfolioValue: number
  cashTotalReturnYuan: number
  cashTotalReturnPercent: number
  cashAnnualizedReturnPercent: number
  dripExtraGainYuan: number
  tenYearDripEndingValue: number
  tenYearDripCumulativeDividend: number
  tenYearDripTotalReturnPercent: number
  tenYearCashCumulativeDividend: number
  tenYearCashEndingMarketValue: number
  yieldBenchmarkLevel: DividendBenchmarkLevel
  yearlySeries: YearlyDividendProjection[]
  taxTierComparisons: TaxTierComparisonRow[]
  growthComparisons: DividendGrowthComparisonRow[]
}

export type DividendYieldCalculationResult =
  | { ok: true; data: DividendYieldSummary }
  | { ok: false; error: DividendYieldErrorCode }

export const MAX_SHARES = 100_000_000
export const MAX_SHARE_PRICE = 1_000_000
export const MAX_DIVIDEND_PER_SHARE = 100_000
export const MIN_GROWTH_PERCENT = -30
export const MAX_GROWTH_PERCENT = 50
export const MIN_HOLDING_YEARS = 1
export const MAX_HOLDING_YEARS = 50
export const TEN_YEAR_HORIZON = 10

export const DEPOSIT_BENCHMARK_PERCENT = 1.75
export const WEALTH_BENCHMARK_PERCENT = 3.0
export const HIGH_DIVIDEND_BENCHMARK_PERCENT = 4.5

export const HOLDING_PERIOD_TAX_RATES: Record<HoldingPeriodTier, number> = {
  under_1m: 0.2,
  '1m_to_1y': 0.1,
  over_1y: 0,
}

const HOLDING_TIERS_ORDER: HoldingPeriodTier[] = ['under_1m', '1m_to_1y', 'over_1y']
const BASE_DIVIDEND_GROWTH_SCENARIOS = [-5, 0, 3, 5, 8, 10]

export interface DividendScenarioPreset {
  id: string
  shares: string
  buyPrice: string
  currentPrice: string
  annualDividendPerShare: string
  dividendTaxMode: DividendTaxInputMode
  holdingPeriodTier: HoldingPeriodTier
  dividendGrowthRatePercent: string
  priceGrowthRatePercent: string
  holdingYears: string
}

export const DIVIDEND_SCENARIO_PRESETS: DividendScenarioPreset[] = [
  {
    id: 'high-dividend-bluechip',
    shares: '10000',
    buyPrice: '5.20',
    currentPrice: '5.80',
    annualDividendPerShare: '0.32',
    dividendTaxMode: 'pre_tax',
    holdingPeriodTier: 'over_1y',
    dividendGrowthRatePercent: '3',
    priceGrowthRatePercent: '2',
    holdingYears: '10',
  },
  {
    id: 'short-term-20pct-tax',
    shares: '5000',
    buyPrice: '18.00',
    currentPrice: '20.00',
    annualDividendPerShare: '1.00',
    dividendTaxMode: 'pre_tax',
    holdingPeriodTier: 'under_1m',
    dividendGrowthRatePercent: '5',
    priceGrowthRatePercent: '0',
    holdingYears: '5',
  },
  {
    id: 'flat-price-drip-growth',
    shares: '4000',
    buyPrice: '25.00',
    currentPrice: '25.00',
    annualDividendPerShare: '1.25',
    dividendTaxMode: 'pre_tax',
    holdingPeriodTier: 'over_1y',
    dividendGrowthRatePercent: '6',
    priceGrowthRatePercent: '0',
    holdingYears: '10',
  },
  {
    id: 'mid-term-10pct-tax',
    shares: '8000',
    buyPrice: '12.50',
    currentPrice: '14.00',
    annualDividendPerShare: '0.56',
    dividendTaxMode: 'pre_tax',
    holdingPeriodTier: '1m_to_1y',
    dividendGrowthRatePercent: '8',
    priceGrowthRatePercent: '3',
    holdingYears: '10',
  },
]

function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim()
  if (trimmed === '') return Number.NaN
  return Number(trimmed)
}

export function getDividendTaxRate(tier: HoldingPeriodTier): number {
  return HOLDING_PERIOD_TAX_RATES[tier]
}

export function validateDividendYieldInput(
  input: DividendYieldInput
): DividendYieldErrorCode | null {
  if (!Number.isFinite(input.shares)) return 'invalid_shares'
  if (input.shares < 0) return 'shares_negative'
  if (input.shares > MAX_SHARES) return 'shares_out_of_range'

  if (!Number.isFinite(input.buyPrice)) return 'invalid_buy_price'
  if (input.buyPrice <= 0) return 'buy_price_zero_or_negative'
  if (input.buyPrice > MAX_SHARE_PRICE) return 'buy_price_out_of_range'

  if (!Number.isFinite(input.currentPrice)) return 'invalid_current_price'
  if (input.currentPrice <= 0) return 'current_price_zero_or_negative'
  if (input.currentPrice > MAX_SHARE_PRICE) return 'current_price_out_of_range'

  if (!Number.isFinite(input.annualDividendPerShare)) return 'invalid_annual_dividend'
  if (input.annualDividendPerShare < 0) return 'annual_dividend_negative'
  if (input.annualDividendPerShare > MAX_DIVIDEND_PER_SHARE) {
    return 'annual_dividend_out_of_range'
  }

  if (!Number.isFinite(input.dividendGrowthRatePercent)) return 'invalid_dividend_growth'
  if (
    input.dividendGrowthRatePercent < MIN_GROWTH_PERCENT ||
    input.dividendGrowthRatePercent > MAX_GROWTH_PERCENT
  ) {
    return 'dividend_growth_out_of_range'
  }

  if (!Number.isFinite(input.priceGrowthRatePercent)) return 'invalid_price_growth'
  if (
    input.priceGrowthRatePercent < MIN_GROWTH_PERCENT ||
    input.priceGrowthRatePercent > MAX_GROWTH_PERCENT
  ) {
    return 'price_growth_out_of_range'
  }

  if (!Number.isFinite(input.holdingYears)) return 'invalid_holding_years'
  if (!Number.isInteger(input.holdingYears)) return 'holding_years_not_integer'
  if (input.holdingYears < MIN_HOLDING_YEARS || input.holdingYears > MAX_HOLDING_YEARS) {
    return 'holding_years_out_of_range'
  }

  return null
}

function simulateProjection(params: {
  shares: number
  currentPrice: number
  preTaxDividendPerShare: number
  taxRate: number
  dividendGrowthRatePercent: number
  priceGrowthRatePercent: number
  years: number
}): YearlyDividendProjection[] {
  const {
    shares,
    currentPrice,
    preTaxDividendPerShare,
    taxRate,
    dividendGrowthRatePercent,
    priceGrowthRatePercent,
    years,
  } = params

  const gd = dividendGrowthRatePercent / 100
  const gp = priceGrowthRatePercent / 100
  const initialMarketValue = shares * currentPrice

  let dripShares = shares
  let dripCumulativeDividend = 0
  let cashCumulativeDividend = 0

  const rows: YearlyDividendProjection[] = []

  for (let year = 1; year <= years; year++) {
    const sharePrice = currentPrice * Math.pow(1 + gp, year)
    const preTaxDiv = preTaxDividendPerShare * Math.pow(1 + gd, year - 1)
    const afterTaxDiv = preTaxDiv * (1 - taxRate)

    const dripSharesStart = dripShares
    const dripAfterTaxDividend = dripSharesStart * afterTaxDiv
    const dripSharesBought = sharePrice > 0 ? dripAfterTaxDividend / sharePrice : 0
    const dripSharesEnd = dripSharesStart + dripSharesBought
    dripShares = dripSharesEnd

    dripCumulativeDividend += dripAfterTaxDividend
    const dripMarketValue = dripSharesEnd * sharePrice
    const dripTotalReturnYuan = dripMarketValue - initialMarketValue
    const dripTotalReturnPercent =
      initialMarketValue > 0 ? (dripTotalReturnYuan / initialMarketValue) * 100 : 0

    const cashAfterTaxDividend = shares * afterTaxDiv
    cashCumulativeDividend += cashAfterTaxDividend
    const cashMarketValue = shares * sharePrice
    const cashTotalPortfolioValue = cashMarketValue + cashCumulativeDividend
    const cashTotalReturnPercent =
      initialMarketValue > 0
        ? ((cashTotalPortfolioValue - initialMarketValue) / initialMarketValue) * 100
        : 0

    const dripExtraGainYuan = dripMarketValue - cashTotalPortfolioValue

    rows.push({
      year,
      sharePrice,
      preTaxDividendPerShare: preTaxDiv,
      afterTaxDividendPerShare: afterTaxDiv,
      dripSharesStart,
      dripAfterTaxDividend,
      dripSharesBought,
      dripSharesEnd,
      dripMarketValue,
      dripCumulativeAfterTaxDividend: dripCumulativeDividend,
      dripTotalReturnYuan,
      dripTotalReturnPercent,
      cashAfterTaxDividend,
      cashCumulativeAfterTaxDividend: cashCumulativeDividend,
      cashMarketValue,
      cashTotalPortfolioValue,
      cashTotalReturnPercent,
      dripExtraGainYuan,
    })
  }

  return rows
}

function computeCagrPercent(startValue: number, endValue: number, years: number): number {
  if (startValue <= 0 || endValue <= 0 || years <= 0) return 0
  return (Math.pow(endValue / startValue, 1 / years) - 1) * 100
}

function resolveBenchmarkLevel(afterTaxCurrentYieldPercent: number): DividendBenchmarkLevel {
  if (afterTaxCurrentYieldPercent <= 0) return 'zero_dividend'
  if (afterTaxCurrentYieldPercent >= HIGH_DIVIDEND_BENCHMARK_PERCENT) return 'high_dividend'
  if (afterTaxCurrentYieldPercent >= WEALTH_BENCHMARK_PERCENT) return 'beats_wealth'
  if (afterTaxCurrentYieldPercent >= DEPOSIT_BENCHMARK_PERCENT) return 'beats_deposit'
  return 'below_deposit'
}

export function calculateDividendYield(input: DividendYieldInput): DividendYieldCalculationResult {
  const err = validateDividendYieldInput(input)
  if (err) return { ok: false, error: err }

  const taxRate = getDividendTaxRate(input.holdingPeriodTier)
  const taxRatePercent = taxRate * 100

  let preTaxDividendPerShare: number
  let afterTaxDividendPerShare: number

  if (input.dividendTaxMode === 'pre_tax') {
    preTaxDividendPerShare = input.annualDividendPerShare
    afterTaxDividendPerShare = preTaxDividendPerShare * (1 - taxRate)
  } else {
    afterTaxDividendPerShare = input.annualDividendPerShare
    preTaxDividendPerShare =
      taxRate < 1 ? afterTaxDividendPerShare / (1 - taxRate) : afterTaxDividendPerShare
  }

  const initialCostBasis = input.shares * input.buyPrice
  const currentMarketValue = input.shares * input.currentPrice
  const unrealizedGainYuan = currentMarketValue - initialCostBasis
  const unrealizedGainPercent =
    initialCostBasis > 0 ? (unrealizedGainYuan / initialCostBasis) * 100 : 0

  const preTaxCurrentYieldPercent = (preTaxDividendPerShare / input.currentPrice) * 100
  const afterTaxCurrentYieldPercent = (afterTaxDividendPerShare / input.currentPrice) * 100
  const preTaxYieldOnCostPercent = (preTaxDividendPerShare / input.buyPrice) * 100
  const afterTaxYieldOnCostPercent = (afterTaxDividendPerShare / input.buyPrice) * 100

  const annualPreTaxDividend = input.shares * preTaxDividendPerShare
  const annualAfterTaxDividend = input.shares * afterTaxDividendPerShare
  const annualDividendTax = annualPreTaxDividend - annualAfterTaxDividend
  const annualTaxSavedIfOverOneYear = annualDividendTax

  const scheduleYears = Math.max(TEN_YEAR_HORIZON, input.holdingYears)
  const yearlySeries = simulateProjection({
    shares: input.shares,
    currentPrice: input.currentPrice,
    preTaxDividendPerShare,
    taxRate,
    dividendGrowthRatePercent: input.dividendGrowthRatePercent,
    priceGrowthRatePercent: input.priceGrowthRatePercent,
    years: scheduleYears,
  })

  const horizonPoint = yearlySeries[input.holdingYears - 1]
  const tenYearPoint = yearlySeries[TEN_YEAR_HORIZON - 1]

  const dripEndingShares = horizonPoint.dripSharesEnd
  const dripAddedShares = dripEndingShares - input.shares
  const dripEndingMarketValue = horizonPoint.dripMarketValue
  const dripCumulativeAfterTaxDividend = horizonPoint.dripCumulativeAfterTaxDividend
  const dripTotalReturnYuan = horizonPoint.dripTotalReturnYuan
  const dripTotalReturnPercent = horizonPoint.dripTotalReturnPercent
  const dripAnnualizedReturnPercent = computeCagrPercent(
    currentMarketValue,
    dripEndingMarketValue,
    input.holdingYears
  )
  const dripTotalReturnOnCostPercent =
    initialCostBasis > 0 ? ((dripEndingMarketValue - initialCostBasis) / initialCostBasis) * 100 : 0

  const cashEndingMarketValue = horizonPoint.cashMarketValue
  const cashCumulativeAfterTaxDividend = horizonPoint.cashCumulativeAfterTaxDividend
  const cashTotalPortfolioValue = horizonPoint.cashTotalPortfolioValue
  const cashTotalReturnYuan = cashTotalPortfolioValue - currentMarketValue
  const cashTotalReturnPercent = horizonPoint.cashTotalReturnPercent
  const cashAnnualizedReturnPercent = computeCagrPercent(
    currentMarketValue,
    cashTotalPortfolioValue,
    input.holdingYears
  )
  const dripExtraGainYuan = horizonPoint.dripExtraGainYuan

  const taxTierComparisons: TaxTierComparisonRow[] = HOLDING_TIERS_ORDER.map(tier => {
    const tierTaxRate = getDividendTaxRate(tier)
    const tierAfterTaxPerShare = preTaxDividendPerShare * (1 - tierTaxRate)
    const tierAnnualAfterTax = input.shares * tierAfterTaxPerShare
    const tierAnnualTax = annualPreTaxDividend - tierAnnualAfterTax
    const tierSeries = simulateProjection({
      shares: input.shares,
      currentPrice: input.currentPrice,
      preTaxDividendPerShare,
      taxRate: tierTaxRate,
      dividendGrowthRatePercent: input.dividendGrowthRatePercent,
      priceGrowthRatePercent: input.priceGrowthRatePercent,
      years: input.holdingYears,
    })
    const tierLast = tierSeries[tierSeries.length - 1]
    return {
      tier,
      taxRatePercent: tierTaxRate * 100,
      isCurrent: tier === input.holdingPeriodTier,
      afterTaxDividendPerShare: tierAfterTaxPerShare,
      afterTaxCurrentYieldPercent: (tierAfterTaxPerShare / input.currentPrice) * 100,
      afterTaxYieldOnCostPercent: (tierAfterTaxPerShare / input.buyPrice) * 100,
      annualAfterTaxDividend: tierAnnualAfterTax,
      annualTaxAmount: tierAnnualTax,
      holdingPeriodDripTotalValue: tierLast.dripMarketValue,
      holdingPeriodDripTotalReturnPercent: tierLast.dripTotalReturnPercent,
    }
  })

  const growthRatesSet = new Set<number>(BASE_DIVIDEND_GROWTH_SCENARIOS)
  growthRatesSet.add(input.dividendGrowthRatePercent)
  const sortedGrowthRates = [...growthRatesSet].sort((a, b) => a - b)

  const growthComparisons: DividendGrowthComparisonRow[] = sortedGrowthRates.map(rate => {
    const compSeries = simulateProjection({
      shares: input.shares,
      currentPrice: input.currentPrice,
      preTaxDividendPerShare,
      taxRate,
      dividendGrowthRatePercent: rate,
      priceGrowthRatePercent: input.priceGrowthRatePercent,
      years: input.holdingYears,
    })
    const compLast = compSeries[compSeries.length - 1]
    return {
      growthRatePercent: rate,
      isCurrent: Math.abs(rate - input.dividendGrowthRatePercent) < 1e-9,
      finalYearAfterTaxDividendPerShare: compLast.afterTaxDividendPerShare,
      holdingPeriodDripCumulativeDividend: compLast.dripCumulativeAfterTaxDividend,
      holdingPeriodDripEndValue: compLast.dripMarketValue,
      holdingPeriodDripTotalReturnPercent: compLast.dripTotalReturnPercent,
      holdingPeriodDripAnnualizedReturnPercent: computeCagrPercent(
        currentMarketValue,
        compLast.dripMarketValue,
        input.holdingYears
      ),
      holdingPeriodCashTotalValue: compLast.cashTotalPortfolioValue,
      dripExtraGainYuan: compLast.dripExtraGainYuan,
    }
  })

  return {
    ok: true,
    data: {
      shares: input.shares,
      buyPrice: input.buyPrice,
      currentPrice: input.currentPrice,
      initialCostBasis,
      currentMarketValue,
      unrealizedGainYuan,
      unrealizedGainPercent,
      dividendTaxMode: input.dividendTaxMode,
      holdingPeriodTier: input.holdingPeriodTier,
      taxRatePercent,
      preTaxDividendPerShare,
      afterTaxDividendPerShare,
      preTaxCurrentYieldPercent,
      afterTaxCurrentYieldPercent,
      preTaxYieldOnCostPercent,
      afterTaxYieldOnCostPercent,
      annualPreTaxDividend,
      annualAfterTaxDividend,
      annualDividendTax,
      annualTaxSavedIfOverOneYear,
      holdingYears: input.holdingYears,
      dividendGrowthRatePercent: input.dividendGrowthRatePercent,
      priceGrowthRatePercent: input.priceGrowthRatePercent,
      dripEndingShares,
      dripAddedShares,
      dripEndingMarketValue,
      dripCumulativeAfterTaxDividend,
      dripTotalReturnYuan,
      dripTotalReturnPercent,
      dripAnnualizedReturnPercent,
      dripTotalReturnOnCostPercent,
      cashEndingMarketValue,
      cashCumulativeAfterTaxDividend,
      cashTotalPortfolioValue,
      cashTotalReturnYuan,
      cashTotalReturnPercent,
      cashAnnualizedReturnPercent,
      dripExtraGainYuan,
      tenYearDripEndingValue: tenYearPoint.dripMarketValue,
      tenYearDripCumulativeDividend: tenYearPoint.dripCumulativeAfterTaxDividend,
      tenYearDripTotalReturnPercent: tenYearPoint.dripTotalReturnPercent,
      tenYearCashCumulativeDividend: tenYearPoint.cashCumulativeAfterTaxDividend,
      tenYearCashEndingMarketValue: tenYearPoint.cashMarketValue,
      yieldBenchmarkLevel: resolveBenchmarkLevel(afterTaxCurrentYieldPercent),
      yearlySeries,
      taxTierComparisons,
      growthComparisons,
    },
  }
}

export interface RawDividendYieldInput {
  shares: string
  buyPrice: string
  currentPrice: string
  annualDividendPerShare: string
  dividendTaxMode: DividendTaxInputMode
  holdingPeriodTier: HoldingPeriodTier
  dividendGrowthRatePercent: string
  priceGrowthRatePercent: string
  holdingYears: string
}

export function parseAndCalculateDividendYield(
  raw: RawDividendYieldInput
): DividendYieldCalculationResult {
  return calculateDividendYield({
    shares: parseStrictNumber(raw.shares),
    buyPrice: parseStrictNumber(raw.buyPrice),
    currentPrice: parseStrictNumber(raw.currentPrice),
    annualDividendPerShare: parseStrictNumber(raw.annualDividendPerShare),
    dividendTaxMode: raw.dividendTaxMode,
    holdingPeriodTier: raw.holdingPeriodTier,
    dividendGrowthRatePercent: parseStrictNumber(raw.dividendGrowthRatePercent),
    priceGrowthRatePercent: parseStrictNumber(raw.priceGrowthRatePercent),
    holdingYears: parseStrictNumber(raw.holdingYears),
  })
}
