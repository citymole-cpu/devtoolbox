import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  COUNTRY_PRESETS,
  EMERGENCY_RESERVE_RATE,
  MAX_CNY_AMOUNT,
  MAX_FOREIGN_AMOUNT,
  MAX_FX_RATE,
  MAX_INFLATION_PCT,
  MAX_PREP_MONTHS,
  MAX_STUDY_YEARS,
  MAX_WEEKLY_HOURS,
  MAX_WEEKS_PER_YEAR,
  MIN_FX_RATE,
  MIN_STUDY_YEARS,
  calculateStudyAbroadPlan,
  createDefaultStudyAbroadInput,
  getCountryPreset,
  getSuggestedMonthlyLiving,
  type AccommodationType,
  type CountryId,
  type LifestyleTier,
  type StudyAbroadErrorCode,
  type StudyAbroadInput,
  type StudyAbroadResult,
} from '../../lib/studyAbroadCostPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Coins,
  Globe,
  GraduationCap,
  Home,
  Info,
  PiggyBank,
  Plane,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: StudyAbroadInput
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'uk_1yr_master',
    input: createDefaultStudyAbroadInput('uk', 'dorm', 'standard'),
  },
  {
    id: 'us_2yr_master_work',
    input: {
      ...createDefaultStudyAbroadInput('us', 'shared', 'standard'),
      existingFundsCny: '350000',
      monthlySavingsCny: '15000',
      monthsUntilDeparture: '18',
      isWorkingPartTime: true,
      partTimeHoursPerWeek: '15',
      partTimeWeeksPerYear: '40',
    },
  },
  {
    id: 'au_2yr_master',
    input: {
      ...createDefaultStudyAbroadInput('au', 'shared', 'standard'),
      existingFundsCny: '250000',
      monthlySavingsCny: '12000',
      monthsUntilDeparture: '18',
      isWorkingPartTime: true,
      partTimeHoursPerWeek: '20',
      partTimeWeeksPerYear: '42',
    },
  },
  {
    id: 'jp_2yr_frugal',
    input: {
      ...createDefaultStudyAbroadInput('jp', 'dorm', 'frugal'),
      existingFundsCny: '100000',
      monthlySavingsCny: '8000',
      monthsUntilDeparture: '12',
      isWorkingPartTime: true,
      partTimeHoursPerWeek: '20',
      partTimeWeeksPerYear: '44',
    },
  },
  {
    id: 'urgent_short_prep',
    input: {
      ...createDefaultStudyAbroadInput('uk', 'studio', 'comfortable'),
      existingFundsCny: '100000',
      monthlySavingsCny: '8000',
      monthsUntilDeparture: '3',
      isWorkingPartTime: false,
    },
  },
]

const QUICK_YEARS = ['1', '1.5', '2', '3', '4']
const QUICK_PREP_MONTHS = ['0', '3', '6', '12', '24']

function formatCny(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

function formatCnyPrecise(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatForeign(value: number, symbol: string, currencyCode: string): string {
  const decimals = currencyCode === 'JPY' || currencyCode === 'KRW' ? 0 : 0
  return `${symbol}${value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  countrySectionTitle: string
  countryNames: Record<CountryId, string>
  countryTags: Record<CountryId, string>
  accommodationLabel: string
  accommodationLabels: Record<AccommodationType, { title: string; desc: string }>
  lifestyleLabel: string
  lifestyleLabels: Record<LifestyleTier, string>
  costParamsTitle: string
  studyYearsLabel: string
  yearsUnit: string
  tuitionLabel: (code: string) => string
  livingLabel: (code: string) => string
  oneTimeLabel: string
  oneTimeHint: string
  fxRateLabel: (code: string) => string
  inflationLabel: string
  fundingParamsTitle: string
  existingFundsLabel: string
  monthlySavingsLabel: string
  prepMonthsLabel: string
  monthsUnit: string
  partTimeToggleLabel: string
  partTimeToggleHint: string
  partTimeWageLabel: (code: string) => string
  partTimeHoursLabel: string
  partTimeWeeksLabel: string
  visaLimitWarning: (limit: number) => string
  kpiGrossTotal: string
  kpiGrossSub: (tuition: string, living: string, oneTime: string) => string
  kpiEmergencyNote: (amt: string) => string
  kpiNetTotal: string
  kpiNetPartTimeSaved: (saved: string, pct: string) => string
  kpiNetNoPartTime: string
  kpiGapTitle: string
  kpiShortfallVal: (amt: string) => string
  kpiSurplusVal: (amt: string) => string
  kpiRequiredMonthly: (amt: string) => string
  kpiImmediateNeeded: (amt: string) => string
  kpiRequiredWithEmergency: (amt: string) => string
  kpiPrepTimeTitle: string
  kpiPrepSub: (until: number, needed: string) => string
  kpiPrepCovered: string
  kpiPrepOnTrack: string
  kpiPrepInsufficient: string
  unreachableLabel: string
  conclusionTitle: string
  getConclusion: (res: StudyAbroadResult) => {
    level: 'success' | 'warning' | 'danger'
    headline: string
    bullets: string[]
  }
  yearlyTitle: string
  colYear: string
  colInflation: string
  colTuition: string
  colLiving: string
  colOneTime: string
  colPartTime: string
  colGross: string
  colNet: string
  colCumNet: string
  yearLabel: (n: number, frac: number) => string
  countryCompareTitle: string
  countryCompareSubtitle: (years: number) => string
  colCountry: string
  colAnnualTuition: string
  colMonthlyLiving: string
  colTotalGross: string
  colTotalNet: string
  colDiffCurrent: string
  badgeCurrent: string
  badgeCheapest: string
  fxTitle: string
  fxSubtitle: string
  colFxChange: string
  colFxRate: string
  colFxGross: string
  colFxNet: string
  colFxDiff: string
  colFxShortfall: string
  fxBaseLabel: string
  timelineTitle: string
  timelineSubtitle: (months: number) => string
  legendCurrentPlan: string
  legendRecommendedPlan: string
  legendTargetNet: string
  legendTargetEmergency: string
  yAxisWan: string
  monthTick: (m: number) => string
  colMonth: string
  colCurrentFunds: string
  colRecommendedFunds: string
  colProgress: string
  colMilestone: string
  milestoneStart: string
  milestoneDeparture: string
  milestoneQuarter: string
  milestoneHalf: string
  milestonePreDepart: string
  disclaimer: string
  errors: Record<StudyAbroadErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Quick Scenario Presets',
      presetLabels: {
        uk_1yr_master: { title: 'UK · 1-Yr Master', subtitle: 'Standard dorm, 12m prep' },
        us_2yr_master_work: { title: 'US · 2-Yr + Part-Time', subtitle: 'Shared apt, 15h/wk' },
        au_2yr_master: { title: 'AU · 2-Yr Master', subtitle: 'Shared + 20h/wk work' },
        jp_2yr_frugal: { title: 'Japan · 2-Yr Frugal', subtitle: 'Low tuition + 20h/wk' },
        urgent_short_prep: { title: 'Urgent · 3m Left', subtitle: 'Short prep warning demo' },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Plan',
      countrySectionTitle: 'Destination, Housing & Lifestyle',
      countryNames: {
        uk: 'United Kingdom',
        us: 'United States',
        au: 'Australia',
        ca: 'Canada',
        jp: 'Japan',
        kr: 'South Korea',
        eu: 'Continental Europe',
        sg: 'Singapore',
      },
      countryTags: {
        uk: '1-yr taught master popular',
        us: 'Top tuition & living tier',
        au: 'High min wage for part-time',
        ca: 'Balanced tuition & living',
        jp: 'Low tuition + 28h/wk cap',
        kr: 'Affordable East Asia',
        eu: 'Public low/free tuition',
        sg: 'Compact 1-yr programs',
      },
      accommodationLabel: 'Accommodation Type',
      accommodationLabels: {
        dorm: { title: 'Campus Dorm', desc: 'Balanced & convenient' },
        shared: { title: 'Shared Flat', desc: 'Most cost-effective' },
        studio: { title: 'Private Studio', desc: 'Independent, higher rent' },
      },
      lifestyleLabel: 'Lifestyle Tier',
      lifestyleLabels: {
        frugal: 'Frugal (0.85×)',
        standard: 'Standard (1.0×)',
        comfortable: 'Comfortable (1.25×)',
      },
      costParamsTitle: 'Program Duration, Tuition, Living & FX',
      studyYearsLabel: 'Program Duration',
      yearsUnit: 'yrs',
      tuitionLabel: code => `Annual Tuition (${code}/yr)`,
      livingLabel: code => `Monthly Living Cost (${code}/mo)`,
      oneTimeLabel: 'One-Time Costs (CNY)',
      oneTimeHint: 'Round-trip flights, visa fee, health insurance, initial setup',
      fxRateLabel: code => `Exchange Rate (1 ${code} = ? CNY)`,
      inflationLabel: 'Annual Cost Inflation (%)',
      fundingParamsTitle: 'Funding Readiness & Part-Time Work',
      existingFundsLabel: 'Existing Funds (CNY)',
      monthlySavingsLabel: 'Current Monthly Savings (CNY/mo)',
      prepMonthsLabel: 'Months Until Departure',
      monthsUnit: 'mo',
      partTimeToggleLabel: 'Include Part-Time Work During Study',
      partTimeToggleHint: 'Estimate net study cost after legal part-time wages',
      partTimeWageLabel: code => `Part-Time Hourly Wage (${code}/hr)`,
      partTimeHoursLabel: 'Weekly Hours (hrs/wk)',
      partTimeWeeksLabel: 'Working Weeks / Year',
      visaLimitWarning: limit =>
        `Note: Typical student visa term-time cap is ${limit} hrs/wk for this destination.`,
      kpiGrossTotal: 'Gross Study Cost',
      kpiGrossSub: (t, l, o) => `Tuition ${t} + Living ${l} + One-time ${o}`,
      kpiEmergencyNote: amt => `Recommended +10% reserve: ¥${amt}`,
      kpiNetTotal: 'Net Cost (After Part-Time)',
      kpiNetPartTimeSaved: (saved, pct) => `Part-time offsets ¥${saved} (${pct}%)`,
      kpiNetNoPartTime: 'Part-time disabled (same as gross)',
      kpiGapTitle: 'Funding Shortfall & Monthly Need',
      kpiShortfallVal: amt => `Shortfall ¥${amt}`,
      kpiSurplusVal: amt => `Surplus ¥${amt}`,
      kpiRequiredMonthly: amt => `Need ¥${amt}/mo before departure`,
      kpiImmediateNeeded: amt => `Immediate lump sum needed: ¥${amt}`,
      kpiRequiredWithEmergency: amt => `Incl. 10% reserve: ¥${amt}/mo`,
      kpiPrepTimeTitle: 'Preparation Horizon',
      kpiPrepSub: (until, needed) => `${until} mo left · need ${needed} at current pace`,
      kpiPrepCovered: 'Fully Funded',
      kpiPrepOnTrack: 'On Track',
      kpiPrepInsufficient: 'Insufficient Time',
      unreachableLabel: '∞ (save > 0 needed)',
      conclusionTitle: 'Planning Assessment & Actionable Advice',
      getConclusion: res => {
        const bullets: string[] = []
        if (res.prepStatus === 'covered') {
          bullets.push(
            `Your existing funds (¥${formatCny(res.existingFundsCny)}) already cover the estimated net cost (¥${formatCny(res.netTotalCostCny)}).`
          )
        } else if (res.prepStatus === 'on_track') {
          bullets.push(
            `Saving ¥${formatCny(res.monthlySavingsCny)}/mo over ${res.monthsUntilDeparture} months will reach ¥${formatCny(res.projectedFundsAtDepartureCny)}, covering your net target.`
          )
        } else {
          bullets.push(
            `At departure you face an estimated shortfall of ¥${formatCny(res.shortfallAtDepartureCny)}. Increasing monthly savings to ¥${formatCny(Math.ceil(res.requiredMonthlySavingsCny))}/mo closes the base gap.`
          )
          if (res.isPrepTimeUnderOneYear) {
            bullets.push(
              `Preparation time (${res.monthsUntilDeparture} mo) is under 12 months. Ideally start saving 1–2 years in advance, or consider lower-tuition countries (e.g. ${res.countryComparisons.find(c => c.isCheapest)?.countryId.toUpperCase()}) or legal part-time work.`
            )
          } else {
            bullets.push(
              'Consider prioritizing lower-tuition destinations, shared housing, or part-time work to reduce net cash pressure.'
            )
          }
        }
        bullets.push(
          `Always keep a 10% emergency reserve (¥${formatCny(res.emergencyReserveCny)}) for FX spikes, medical needs, or unexpected housing deposits.`
        )
        if (res.isWorkingPartTime) {
          bullets.push(
            'Note: First-year tuition and visa proof-of-funds are usually required upfront before part-time earnings arrive.'
          )
        }
        return {
          level:
            res.prepStatus === 'covered' || res.prepStatus === 'on_track'
              ? 'success'
              : res.prepStatus === 'insufficient_time_critical'
              ? 'danger'
              : 'warning',
          headline:
            res.prepStatus === 'covered'
              ? 'Funding Ready — Existing savings cover net study cost'
              : res.prepStatus === 'on_track'
              ? 'On Track — Monthly saving plan meets departure target'
              : res.prepStatus === 'insufficient_time_critical'
              ? 'Urgent Warning — Very short preparation time & funding shortfall'
              : 'Funding Gap Alert — Savings pace falls short before departure',
          bullets,
        }
      },
      yearlyTitle: 'Year-by-Year Cost Breakdown',
      colYear: 'Year',
      colInflation: 'Inflation',
      colTuition: 'Tuition',
      colLiving: 'Living',
      colOneTime: 'One-Time',
      colPartTime: 'Part-Time',
      colGross: 'Gross (CNY)',
      colNet: 'Net (CNY)',
      colCumNet: 'Cumulative Net',
      yearLabel: (n, frac) => (frac < 1 ? `Year ${n} (${frac} yr)` : `Year ${n}`),
      countryCompareTitle: 'Destination Cost Comparison',
      countryCompareSubtitle: years =>
        `Comparing ${years} yr(s) with current housing, lifestyle, inflation & part-time settings`,
      colCountry: 'Destination',
      colAnnualTuition: 'Annual Tuition',
      colMonthlyLiving: 'Monthly Living',
      colTotalGross: 'Gross Total (CNY)',
      colTotalNet: 'Net Total (CNY)',
      colDiffCurrent: 'Diff vs Current',
      badgeCurrent: 'Current',
      badgeCheapest: 'Lowest',
      fxTitle: 'Exchange Rate Sensitivity (±10%)',
      fxSubtitle: 'Impact on overseas tuition, living & part-time income (domestic CNY costs fixed)',
      colFxChange: 'FX Change',
      colFxRate: 'FX Rate',
      colFxGross: 'Gross Cost (CNY)',
      colFxNet: 'Net Cost (CNY)',
      colFxDiff: 'Net Change',
      colFxShortfall: 'Departure Shortfall',
      fxBaseLabel: 'Baseline (0%)',
      timelineTitle: 'Funding Preparation Timeline',
      timelineSubtitle: m =>
        m > 0
          ? `Projected savings accumulation over ${m} months before departure`
          : 'Immediate departure snapshot (0 months prep)',
      legendCurrentPlan: 'Current Monthly Plan',
      legendRecommendedPlan: 'Recommended Plan',
      legendTargetNet: 'Target Net Cost',
      legendTargetEmergency: 'Target + 10% Reserve',
      yAxisWan: '10k CNY',
      monthTick: m => `M${m}`,
      colMonth: 'Month',
      colCurrentFunds: 'Current Plan',
      colRecommendedFunds: 'Recommended Plan',
      colProgress: 'Progress',
      colMilestone: 'Milestone',
      milestoneStart: 'Start saving & language prep',
      milestoneDeparture: 'Departure & tuition due',
      milestoneQuarter: 'Application / offer prep',
      milestoneHalf: 'Visa & FX batch exchange',
      milestonePreDepart: 'Flights & housing deposit',
      disclaimer:
        'Disclaimer: All figures are estimates for financial planning reference only. Actual tuition, living expenses, visa rules, and exchange rates vary by university, city, and market conditions.',
      errors: {
        empty_study_years: 'Please enter program duration in years.',
        invalid_study_years: 'Program duration must be a valid number.',
        study_years_out_of_range: `Program duration must be between ${MIN_STUDY_YEARS} and ${MAX_STUDY_YEARS} years.`,
        empty_tuition: 'Please enter annual tuition.',
        invalid_tuition: 'Annual tuition must be a valid number.',
        tuition_out_of_range: `Annual tuition must be between 0 and ${MAX_FOREIGN_AMOUNT.toLocaleString()}.`,
        empty_living: 'Please enter monthly living cost.',
        invalid_living: 'Monthly living cost must be a valid number.',
        living_out_of_range: `Monthly living cost must be between 0 and ${MAX_FOREIGN_AMOUNT.toLocaleString()}.`,
        empty_one_time: 'Please enter one-time costs.',
        invalid_one_time: 'One-time costs must be a valid number.',
        one_time_out_of_range: `One-time costs must be between 0 and ${MAX_CNY_AMOUNT.toLocaleString()}.`,
        empty_exchange_rate: 'Please enter the exchange rate.',
        invalid_exchange_rate: 'Exchange rate must be a valid number.',
        exchange_rate_out_of_range: `Exchange rate must be between ${MIN_FX_RATE} and ${MAX_FX_RATE}.`,
        empty_inflation: 'Please enter annual inflation rate.',
        invalid_inflation: 'Annual inflation rate must be a valid number.',
        inflation_out_of_range: `Annual inflation rate must be between 0% and ${MAX_INFLATION_PCT}%.`,
        empty_existing_funds: 'Please enter existing funds (0 allowed).',
        invalid_existing_funds: 'Existing funds must be a valid number.',
        existing_funds_out_of_range: `Existing funds must be between 0 and ${MAX_CNY_AMOUNT.toLocaleString()}.`,
        empty_monthly_savings: 'Please enter monthly savings (0 allowed).',
        invalid_monthly_savings: 'Monthly savings must be a valid number.',
        monthly_savings_out_of_range: `Monthly savings must be between 0 and ${MAX_CNY_AMOUNT.toLocaleString()}.`,
        empty_prep_months: 'Please enter months until departure.',
        invalid_prep_months: 'Months until departure must be a whole integer.',
        prep_months_out_of_range: `Months until departure must be between 0 and ${MAX_PREP_MONTHS}.`,
        empty_part_time_wage: 'Please enter part-time hourly wage.',
        invalid_part_time_wage: 'Part-time hourly wage must be a valid number.',
        part_time_wage_out_of_range: `Hourly wage must be between 0 and ${MAX_FOREIGN_AMOUNT.toLocaleString()}.`,
        empty_part_time_hours: 'Please enter weekly part-time hours.',
        invalid_part_time_hours: 'Weekly hours must be a valid number.',
        part_time_hours_out_of_range: `Weekly hours must be between 0 and ${MAX_WEEKLY_HOURS}.`,
        empty_part_time_weeks: 'Please enter working weeks per year.',
        invalid_part_time_weeks: 'Working weeks per year must be a valid number.',
        part_time_weeks_out_of_range: `Working weeks per year must be between 0 and ${MAX_WEEKS_PER_YEAR}.`,
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'よく使う留学シナリオ',
      presetLabels: {
        uk_1yr_master: { title: '英国 · 1年制修士', subtitle: '学生寮・準備12ヶ月' },
        us_2yr_master_work: { title: '米国 · 2年制+バイト', subtitle: 'シェア・週15時間' },
        au_2yr_master: { title: '豪州 · 2年制修士', subtitle: 'シェア+週20時間' },
        jp_2yr_frugal: { title: '日本 · 2年制節約', subtitle: '学費抑えめ+週20時間' },
        urgent_short_prep: { title: '緊急 · 残り3ヶ月', subtitle: '準備期間不足アラート例' },
      },
      resetBtn: '初期値に戻す',
      clearBtn: 'クリア',
      copyReport: '計画をコピー',
      countrySectionTitle: '留学先・住居形態・生活水準',
      countryNames: {
        uk: 'イギリス (UK)',
        us: 'アメリカ (US)',
        au: 'オーストラリア (AU)',
        ca: 'カナダ (CA)',
        jp: '日本 (JP)',
        kr: '韓国 (KR)',
        eu: '欧州大陸 (EU)',
        sg: 'シンガポール (SG)',
      },
      countryTags: {
        uk: '1年制修士が人気',
        us: '学費・生活費が高水準',
        au: '高い最低時給でバイト有利',
        ca: '学費と生活費のバランス良',
        jp: '低学費・週28時間まで可',
        kr: '東アジアの比較的手頃な費用',
        eu: '国公立は低学費・無料も',
        sg: '短期集中1年制が充実',
      },
      accommodationLabel: '住居形態',
      accommodationLabels: {
        dorm: { title: '学生寮', desc: '通学便利・標準予算' },
        shared: { title: 'ルームシェア', desc: '家賃を抑えやすい' },
        studio: { title: '一人暮らし', desc: '快適だが家賃高め' },
      },
      lifestyleLabel: '生活スタイル',
      lifestyleLabels: {
        frugal: '節約型 (0.85×)',
        standard: '標準 (1.0×)',
        comfortable: '余裕型 (1.25×)',
      },
      costParamsTitle: '修業年限・学費・生活費・為替',
      studyYearsLabel: '留学期間（年数）',
      yearsUnit: '年',
      tuitionLabel: code => `年間学費 (${code}/年)`,
      livingLabel: code => `月間生活費 (${code}/月)`,
      oneTimeLabel: '初期・一時費用 (CNY)',
      oneTimeHint: '往復航空券・ビザ申請費・海外保険・初期生活準備など',
      fxRateLabel: code => `為替レート (1 ${code} = ? CNY)`,
      inflationLabel: '年間インフレ率 (%)',
      fundingParamsTitle: '資金準備・アルバイト設定',
      existingFundsLabel: '現在の準備済み資金 (CNY)',
      monthlySavingsLabel: '毎月の積立可能額 (CNY/月)',
      prepMonthsLabel: '出発までの残り月数',
      monthsUnit: 'ヶ月',
      partTimeToggleLabel: '留学中のアルバイト収入を差し引く',
      partTimeToggleHint: '現地での合法的なパートタイム収入で実質負担を軽減',
      partTimeWageLabel: code => `バイト時給 (${code}/時)`,
      partTimeHoursLabel: '週間労働時間 (時間/週)',
      partTimeWeeksLabel: '年間稼働週数 (週/年)',
      visaLimitWarning: limit =>
        `注意：この留学先の学生ビザ週間労働上限の目安は ${limit} 時間/週です。`,
      kpiGrossTotal: '留学総費用（総額）',
      kpiGrossSub: (t, l, o) => `学費 ${t} + 生活費 ${l} + 一時費用 ${o}`,
      kpiEmergencyNote: amt => `推奨10%予備費：¥${amt}`,
      kpiNetTotal: '実質費用（バイト控除後）',
      kpiNetPartTimeSaved: (saved, pct) => `バイト収入で ¥${saved} (${pct}%) 軽減`,
      kpiNetNoPartTime: 'バイト未設定（総額と同額）',
      kpiGapTitle: '資金不足額・必要月額積立',
      kpiShortfallVal: amt => `不足 ¥${amt}`,
      kpiSurplusVal: amt => `余裕 ¥${amt}`,
      kpiRequiredMonthly: amt => `出発まで毎月 ¥${amt} の積立が必要`,
      kpiImmediateNeeded: amt => `即時不足一括額：¥${amt}`,
      kpiRequiredWithEmergency: amt => `10%予備費込み：¥${amt}/月`,
      kpiPrepTimeTitle: '準備期間評価',
      kpiPrepSub: (until, needed) => `残り ${until} ヶ月 · 現ペースで ${needed} 必要`,
      kpiPrepCovered: '資金達成済み',
      kpiPrepOnTrack: '計画通り達成可能',
      kpiPrepInsufficient: '準備期間・積立不足',
      unreachableLabel: '∞（月額積立 > 0 が必要）',
      conclusionTitle: '診断結果と資金準備アドバイス',
      getConclusion: res => {
        const bullets: string[] = []
        if (res.prepStatus === 'covered') {
          bullets.push(
            `現在の資金（¥${formatCny(res.existingFundsCny)}）で実質留学費用（¥${formatCny(res.netTotalCostCny)}）をカバーできます。`
          )
        } else if (res.prepStatus === 'on_track') {
          bullets.push(
            `毎月 ¥${formatCny(res.monthlySavingsCny)} を ${res.monthsUntilDeparture} ヶ月積み立てると出発時に ¥${formatCny(res.projectedFundsAtDepartureCny)} に達し、実質費用を満たせます。`
          )
        } else {
          bullets.push(
            `出発時点で約 ¥${formatCny(res.shortfallAtDepartureCny)} の不足が見込まれます。毎月 ¥${formatCny(Math.ceil(res.requiredMonthlySavingsCny))} に増額すると基本目標を達成できます。`
          )
          if (res.isPrepTimeUnderOneYear) {
            bullets.push(
              `準備期間（${res.monthsUntilDeparture} ヶ月）が1年未満です。理想は1〜2年前からの貯蓄開始ですが、学費が安い国やアルバイト活用もご検討ください。`
            )
          } else {
            bullets.push(
              '学費の低い国・シェアハウス・アルバイトの組み合わせで必要資金を抑えられます。'
            )
          }
        }
        bullets.push(
          `為替急変や医療・住居保証金に備え、総費用の10%（¥${formatCny(res.emergencyReserveCny)}）を緊急予備費として確保することをおすすめします。`
        )
        if (res.isWorkingPartTime) {
          bullets.push(
            '注意：初年度の学費やビザ資金証明はアルバイト開始前に一括で準備する必要があります。'
          )
        }
        return {
          level:
            res.prepStatus === 'covered' || res.prepStatus === 'on_track'
              ? 'success'
              : res.prepStatus === 'insufficient_time_critical'
              ? 'danger'
              : 'warning',
          headline:
            res.prepStatus === 'covered'
              ? '資金十分 — 手元資金で実質費用をカバー可能'
              : res.prepStatus === 'on_track'
              ? '計画順調 — 出発までに目標額へ到達見込み'
              : res.prepStatus === 'insufficient_time_critical'
              ? '緊急警告 — 準備期間が極めて短く資金不足'
              : '資金不足アラート — 現在の積立ペースでは出発時に不足',
          bullets,
        }
      },
      yearlyTitle: '年別費用内訳',
      colYear: '学年',
      colInflation: '物価係数',
      colTuition: '学費',
      colLiving: '生活費',
      colOneTime: '一時費用',
      colPartTime: 'バイト控除',
      colGross: '総支出 (CNY)',
      colNet: '実質支出 (CNY)',
      colCumNet: '累計実質支出',
      yearLabel: (n, frac) => (frac < 1 ? `${n}年目 (${frac}年)` : `${n}年目`),
      countryCompareTitle: '主要留学先の費用比較',
      countryCompareSubtitle: years =>
        `留学期間 ${years} 年・現在の住居/生活水準/インフレ/バイト条件で横並び比較`,
      colCountry: '留学先',
      colAnnualTuition: '年間学費',
      colMonthlyLiving: '月間生活費',
      colTotalGross: '総費用 (CNY)',
      colTotalNet: '実質費用 (CNY)',
      colDiffCurrent: '現在案との差額',
      badgeCurrent: '選択中',
      badgeCheapest: '最安',
      fxTitle: '為替変動感度分析 (±10%)',
      fxSubtitle: '外貨建て学費・生活費・バイト収入への影響（国内CNY初期費用は固定）',
      colFxChange: '為替変動',
      colFxRate: '換算レート',
      colFxGross: '総費用 (CNY)',
      colFxNet: '実質費用 (CNY)',
      colFxDiff: '実質増減額',
      colFxShortfall: '出発時不足額',
      fxBaseLabel: '基準 (0%)',
      timelineTitle: '資金準備タイムライン',
      timelineSubtitle: m =>
        m > 0 ? `出発前 ${m} ヶ月間の資金積立推移` : '即時出発（準備月数 0 ヶ月）',
      legendCurrentPlan: '現在の積立計画',
      legendRecommendedPlan: '推奨積立ペース',
      legendTargetNet: '目標実質費用',
      legendTargetEmergency: '目標+10%予備費',
      yAxisWan: '万元',
      monthTick: m => `${m}ヶ月`,
      colMonth: '経過月',
      colCurrentFunds: '現在計画累計',
      colRecommendedFunds: '推奨計画累計',
      colProgress: '達成率',
      colMilestone: '準備マイルストーン',
      milestoneStart: '積立開始・語学試験準備',
      milestoneDeparture: '出発・初年度学費納入',
      milestoneQuarter: '出願準備・学校選定',
      milestoneHalf: 'ビザ準備・分割両替',
      milestonePreDepart: '航空券・寮/住居手配',
      disclaimer:
        '免責事項：本ツールの試算結果は計画の参考用概算値です。実際の費用は大学・都市・為替相場の変動および個人の生活スタイルにより異なります。',
      errors: {
        empty_study_years: '留学期間を入力してください。',
        invalid_study_years: '留学期間は有効な数値を入力してください。',
        study_years_out_of_range: `留学期間は ${MIN_STUDY_YEARS}〜${MAX_STUDY_YEARS} 年で入力してください。`,
        empty_tuition: '年間学費を入力してください。',
        invalid_tuition: '年間学費は有効な数値を入力してください。',
        tuition_out_of_range: `年間学費は 0〜${MAX_FOREIGN_AMOUNT.toLocaleString()} の範囲で入力してください。`,
        empty_living: '月間生活費を入力してください。',
        invalid_living: '月間生活費は有効な数値を入力してください。',
        living_out_of_range: `月間生活費は 0〜${MAX_FOREIGN_AMOUNT.toLocaleString()} の範囲で入力してください。`,
        empty_one_time: '初期費用を入力してください。',
        invalid_one_time: '初期費用は有効な数値を入力してください。',
        one_time_out_of_range: `初期費用は 0〜${MAX_CNY_AMOUNT.toLocaleString()} の範囲で入力してください。`,
        empty_exchange_rate: '為替レートを入力してください。',
        invalid_exchange_rate: '為替レートは有効な数値を入力してください。',
        exchange_rate_out_of_range: `為替レートは ${MIN_FX_RATE}〜${MAX_FX_RATE} の範囲で入力してください。`,
        empty_inflation: '年間インフレ率を入力してください。',
        invalid_inflation: '年間インフレ率は有効な数値を入力してください。',
        inflation_out_of_range: `年間インフレ率は 0〜${MAX_INFLATION_PCT}% で入力してください。`,
        empty_existing_funds: '準備済み資金を入力してください（0可）。',
        invalid_existing_funds: '準備済み資金は有効な数値を入力してください。',
        existing_funds_out_of_range: `準備済み資金は 0〜${MAX_CNY_AMOUNT.toLocaleString()} で入力してください。`,
        empty_monthly_savings: '毎月積立額を入力してください（0可）。',
        invalid_monthly_savings: '毎月積立額は有効な数値を入力してください。',
        monthly_savings_out_of_range: `毎月積立額は 0〜${MAX_CNY_AMOUNT.toLocaleString()} で入力してください。`,
        empty_prep_months: '出発までの月数を入力してください。',
        invalid_prep_months: '出発までの月数は整数で入力してください。',
        prep_months_out_of_range: `出発までの月数は 0〜${MAX_PREP_MONTHS} ヶ月で入力してください。`,
        empty_part_time_wage: 'バイト時給を入力してください。',
        invalid_part_time_wage: 'バイト時給は有効な数値を入力してください。',
        part_time_wage_out_of_range: `バイト時給は 0〜${MAX_FOREIGN_AMOUNT.toLocaleString()} で入力してください。`,
        empty_part_time_hours: '週間労働時間を入力してください。',
        invalid_part_time_hours: '週間労働時間は有効な数値を入力してください。',
        part_time_hours_out_of_range: `週間労働時間は 0〜${MAX_WEEKLY_HOURS} 時間で入力してください。`,
        empty_part_time_weeks: '年間稼働週数を入力してください。',
        invalid_part_time_weeks: '年間稼働週数は有効な数値を入力してください。',
        part_time_weeks_out_of_range: `年間稼働週数は 0〜${MAX_WEEKS_PER_YEAR} 週で入力してください。`,
      },
    }
  }

  return {
    presetsTitle: '常用留学场景预设',
    presetLabels: {
      uk_1yr_master: { title: '英国 · 1 年制硕士', subtitle: '学校宿舍 · 12 个月准备' },
      us_2yr_master_work: { title: '美国 · 2 年制+兼职', subtitle: '合租 · 每周打工 15h' },
      au_2yr_master: { title: '澳洲 · 2 年制硕士', subtitle: '合租 · 每周打工 20h' },
      jp_2yr_frugal: { title: '日本 · 2 年制节俭', subtitle: '低学费 · 每周打工 20h' },
      urgent_short_prep: { title: '紧急 · 仅剩 3 个月', subtitle: '准备时间不足提醒示例' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制规划报告',
    countrySectionTitle: '留学国家/地区、住宿方式与生活方式',
    countryNames: {
      uk: '英国 (UK)',
      us: '美国 (US)',
      au: '澳大利亚 (AU)',
      ca: '加拿大 (CA)',
      jp: '日本 (JP)',
      kr: '韩国 (KR)',
      eu: '欧陆 (德/法等)',
      sg: '新加坡 (SG)',
    },
    countryTags: {
      uk: '1 年制授课硕热门',
      us: '学费与生活费第一梯队',
      au: '时薪高，打工抵扣明显',
      ca: '学费生活费较均衡',
      jp: '学费亲民 · 合法 28h/周',
      kr: '东亚高性价比之选',
      eu: '公立院校低/免学费',
      sg: '学制紧凑 · 交通便利',
    },
    accommodationLabel: '住宿方式（自动刷新参考月生活费，可手动微调）',
    accommodationLabels: {
      dorm: { title: '学校宿舍', desc: '省心安全，预算适中' },
      shared: { title: '校外合租', desc: '分摊房租，性价比高' },
      studio: { title: '独立单间', desc: '隐私度高，房租偏贵' },
    },
    lifestyleLabel: '生活方式档位',
    lifestyleLabels: {
      frugal: '节俭型 (0.85×)',
      standard: '标准型 (1.0×)',
      comfortable: '舒适型 (1.25×)',
    },
    costParamsTitle: '学制、学费、生活费与汇率参数',
    studyYearsLabel: '学制年数',
    yearsUnit: '年',
    tuitionLabel: code => `年均学费（${code}/年）`,
    livingLabel: code => `月均生活费（${code}/月，含住宿）`,
    oneTimeLabel: '往返机票与签证保险等一次性费用（元）',
    oneTimeHint: '包含首程/往返机票、签证办理、体检、海外医保及落地安家费',
    fxRateLabel: code => `参考汇率（1 ${code} = ? 人民币）`,
    inflationLabel: '学费与生活费年均涨幅（%）',
    fundingParamsTitle: '资金准备与兼职打工参数',
    existingFundsLabel: '已备留学资金（元）',
    monthlySavingsLabel: '当前每月可存金额（元/月）',
    prepMonthsLabel: '距离入学还有几个月',
    monthsUnit: '个月',
    partTimeToggleLabel: '留学期间兼职打工（抵扣生活费）',
    partTimeToggleHint: '按合法兼职时薪与周工时估算打工收入及抵扣后净花费',
    partTimeWageLabel: code => `兼职时薪（${code}/小时）`,
    partTimeHoursLabel: '每周工时（小时/周）',
    partTimeWeeksLabel: '每年打工周数（周/年）',
    visaLimitWarning: limit =>
      `提示：该目的地学期内学生签证常见法定工时上限约为 ${limit} 小时/周，请注意合规。`,
    kpiGrossTotal: '留学总花费（含一次性费用）',
    kpiGrossSub: (t, l, o) => `学费 ${t} + 生活费 ${l} + 一次性 ${o}`,
    kpiEmergencyNote: amt => `建议额外预留 10% 应急金：¥${amt}`,
    kpiNetTotal: '打工抵扣后净花费',
    kpiNetPartTimeSaved: (saved, pct) => `兼职可抵扣 ¥${saved}（占总花费 ${pct}%）`,
    kpiNetNoPartTime: '未开启打工（与总花费一致）',
    kpiGapTitle: '资金缺口与每月需存金额',
    kpiShortfallVal: amt => `出发时缺口 ¥${amt}`,
    kpiSurplusVal: amt => `出发时富余 ¥${amt}`,
    kpiRequiredMonthly: amt => `达标需月存 ¥${amt}/月`,
    kpiImmediateNeeded: amt => `需立即补足资金：¥${amt}`,
    kpiRequiredWithEmergency: amt => `含 10% 应急金需月存：¥${amt}/月`,
    kpiPrepTimeTitle: '准备时间与节奏评估',
    kpiPrepSub: (until, needed) => `距入学 ${until} 个月 · 按当前月存需 ${needed}`,
    kpiPrepCovered: '资金已足额',
    kpiPrepOnTrack: '按期可达成',
    kpiPrepInsufficient: '准备时间/存款不足',
    unreachableLabel: '∞（需月存 > 0）',
    conclusionTitle: '规划诊断与实操建议',
    getConclusion: res => {
      const bullets: string[] = []
      const cheapest = res.countryComparisons.find(c => c.isCheapest)
      if (res.prepStatus === 'covered') {
        bullets.push(
          `当前已备资金（¥${formatCny(res.existingFundsCny)}）已能覆盖预估净花费（¥${formatCny(res.netTotalCostCny)}），资金准备充裕。`
        )
      } else if (res.prepStatus === 'on_track') {
        bullets.push(
          `按每月存 ¥${formatCny(res.monthlySavingsCny)} 坚持 ${res.monthsUntilDeparture} 个月，入学前预计可攒到 ¥${formatCny(res.projectedFundsAtDepartureCny)}，能够覆盖净花费目标。`
        )
      } else {
        bullets.push(
          `按当前存款节奏，入学时仍有约 ¥${formatCny(res.shortfallAtDepartureCny)} 的资金缺口；若要补齐基础目标，每月需存约 ¥${formatCny(Math.ceil(res.requiredMonthlySavingsCny))}。`
        )
        if (res.isPrepTimeUnderOneYear) {
          bullets.push(
            `距离入学仅 ${res.monthsUntilDeparture} 个月（不足 1 年），准备时间较为紧张！建议尽量提前 1–2 年开始存钱；若短期难以提升月存额，可优先考虑学费更低的国家/地区（如对比表最低方案 ${cheapest ? cheapest.countryId.toUpperCase() : ''}）或合法兼职。`
          )
        } else {
          bullets.push(
            `缺口较大时，建议优先对比学费较低或允许较长合法工时的国家/地区，并结合校外合租与提前分批换汇降低支出压力。`
          )
        }
      }
      bullets.push(
        `无论是否缺口，强烈建议额外预留总花费的 10%（约 ¥${formatCny(res.emergencyReserveCny)}）作为应急备用金，应对汇率波动、医疗或租房押金等突发开支。`
      )
      if (res.isWorkingPartTime) {
        bullets.push(
          '现金流提示：首年学费及签证保证金通常需在出发前预先备齐，打工收入主要用于在读期间抵扣日常开销。'
        )
      }
      return {
        level:
          res.prepStatus === 'covered' || res.prepStatus === 'on_track'
            ? 'success'
            : res.prepStatus === 'insufficient_time_critical'
            ? 'danger'
            : 'warning',
        headline:
          res.prepStatus === 'covered'
            ? '资金充裕 — 已备资金已覆盖留学净花费'
            : res.prepStatus === 'on_track'
            ? '节奏稳健 — 入学前可按计划攒够所需资金'
            : res.prepStatus === 'insufficient_time_critical'
            ? '准备时间严重不足提醒 — 距入学不足 6 个月且存在资金缺口'
            : '资金缺口提醒 — 当前月存速度在入学前难以补足全部费用',
        bullets,
      }
    },
    yearlyTitle: '留学分年费用明细表',
    colYear: '学年',
    colInflation: '涨幅系数',
    colTuition: '学费',
    colLiving: '生活费',
    colOneTime: '一次性费用',
    colPartTime: '兼职抵扣',
    colGross: '当年总花费 (CNY)',
    colNet: '当年净花费 (CNY)',
    colCumNet: '累计净花费 (CNY)',
    yearLabel: (n, frac) => (frac < 1 ? `第 ${n} 年（折算 ${frac} 年）` : `第 ${n} 年`),
    countryCompareTitle: '不同国家/地区留学方案对比表',
    countryCompareSubtitle: years =>
      `按相同 ${years} 年学制、当前住宿方式、生活方式、通胀率与打工设定横向对比`,
    colCountry: '国家/地区',
    colAnnualTuition: '参考年学费',
    colMonthlyLiving: '参考月生活费',
    colTotalGross: '总花费 (CNY)',
    colTotalNet: '净花费 (CNY)',
    colDiffCurrent: '与当前方案差额',
    badgeCurrent: '当前选择',
    badgeCheapest: '总花费最低',
    fxTitle: '汇率波动敏感度分析（±10%）',
    fxSubtitle: '测算外币汇率涨跌对学费、生活费及兼职收入的影响（国内人民币一次性费用不变）',
    colFxChange: '汇率波动幅度',
    colFxRate: '对应汇率',
    colFxGross: '总花费 (CNY)',
    colFxNet: '净花费 (CNY)',
    colFxDiff: '净花费变化',
    colFxShortfall: '入学时资金缺口',
    fxBaseLabel: '基准汇率 (0%)',
    timelineTitle: '资金准备时间线（图表 + 节点表）',
    timelineSubtitle: m =>
      m > 0 ? `出发前 ${m} 个月资金累计进度对比` : '当前为 0 个月立即出发状态',
    legendCurrentPlan: '当前月存曲线',
    legendRecommendedPlan: '达标建议月存曲线',
    legendTargetNet: '目标净花费线',
    legendTargetEmergency: '目标+10%应急金线',
    yAxisWan: '万元',
    monthTick: m => `第${m}月`,
    colMonth: '时间节点',
    colCurrentFunds: '按当前计划累计',
    colRecommendedFunds: '按建议月存累计',
    colProgress: '当前达成率',
    colMilestone: '阶段关键事项',
    milestoneStart: '启动储蓄、备考语言/标化',
    milestoneDeparture: '启程入学、缴纳首期学费',
    milestoneQuarter: '院校申请、准备保证金存款',
    milestoneHalf: '办理签证、分批关注汇率购汇',
    milestonePreDepart: '预订机票、落实宿舍/租房押金',
    disclaimer:
      '风险提示：以上计算结果与各国预设费用仅供参考，均为估算值。实际留学花销受学校与城市差异、专业学费浮动、实时汇率及个人消费习惯影响，请以官方录取通知及实时汇率为准。',
    errors: {
      empty_study_years: '请输入学制年数。',
      invalid_study_years: '学制年数请输入有效数字。',
      study_years_out_of_range: `学制年数需在 ${MIN_STUDY_YEARS} 到 ${MAX_STUDY_YEARS} 年之间。`,
      empty_tuition: '请输入年均学费。',
      invalid_tuition: '年均学费请输入有效数字。',
      tuition_out_of_range: `年均学费需在 0 到 ${MAX_FOREIGN_AMOUNT.toLocaleString()} 之间。`,
      empty_living: '请输入月均生活费。',
      invalid_living: '月均生活费请输入有效数字。',
      living_out_of_range: `月均生活费需在 0 到 ${MAX_FOREIGN_AMOUNT.toLocaleString()} 之间。`,
      empty_one_time: '请输入一次性费用（机票签证保险等）。',
      invalid_one_time: '一次性费用请输入有效数字。',
      one_time_out_of_range: `一次性费用需在 0 到 ${MAX_CNY_AMOUNT.toLocaleString()} 元之间。`,
      empty_exchange_rate: '请输入参考汇率。',
      invalid_exchange_rate: '汇率请输入有效数字。',
      exchange_rate_out_of_range: `汇率需在 ${MIN_FX_RATE} 到 ${MAX_FX_RATE} 之间。`,
      empty_inflation: '请输入年均涨幅。',
      invalid_inflation: '年均涨幅请输入有效数字。',
      inflation_out_of_range: `年均涨幅需在 0% 到 ${MAX_INFLATION_PCT}% 之间。`,
      empty_existing_funds: '请输入已备留学资金（无请填 0）。',
      invalid_existing_funds: '已备资金请输入有效数字。',
      existing_funds_out_of_range: `已备资金需在 0 到 ${MAX_CNY_AMOUNT.toLocaleString()} 元之间。`,
      empty_monthly_savings: '请输入每月可存金额（无请填 0）。',
      invalid_monthly_savings: '每月可存金额请输入有效数字。',
      monthly_savings_out_of_range: `每月可存金额需在 0 到 ${MAX_CNY_AMOUNT.toLocaleString()} 元之间。`,
      empty_prep_months: '请输入距离入学月数。',
      invalid_prep_months: '距离入学月数请输入整数。',
      prep_months_out_of_range: `距离入学月数需在 0 到 ${MAX_PREP_MONTHS} 个月之间。`,
      empty_part_time_wage: '请输入兼职时薪。',
      invalid_part_time_wage: '兼职时薪请输入有效数字。',
      part_time_wage_out_of_range: `兼职时薪需在 0 到 ${MAX_FOREIGN_AMOUNT.toLocaleString()} 之间。`,
      empty_part_time_hours: '请输入每周打工工时。',
      invalid_part_time_hours: '每周工时请输入有效数字。',
      part_time_hours_out_of_range: `每周工时需在 0 到 ${MAX_WEEKLY_HOURS} 小时之间。`,
      empty_part_time_weeks: '请输入每年打工周数。',
      invalid_part_time_weeks: '每年打工周数请输入有效数字。',
      part_time_weeks_out_of_range: `每年打工周数需在 0 到 ${MAX_WEEKS_PER_YEAR} 周之间。`,
    },
  }
}

export default function StudyAbroadCostPlanner() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [input, setInput] = useState<StudyAbroadInput>(() =>
    createDefaultStudyAbroadInput('uk', 'dorm', 'standard')
  )

  const parsed = useMemo(() => calculateStudyAbroadPlan(input), [input])
  const result = 'result' in parsed ? parsed.result : null
  const error = 'error' in parsed ? parsed.error : null

  const activePreset = getCountryPreset(input.countryId)

  const handleSelectCountry = (countryId: CountryId) => {
    const preset = getCountryPreset(countryId)
    setInput(prev => ({
      ...prev,
      countryId,
      studyYears: String(preset.defaultStudyYears),
      annualTuitionForeign: String(preset.annualTuitionForeign),
      monthlyLivingForeign: String(
        getSuggestedMonthlyLiving(countryId, prev.accommodationType, prev.lifestyleTier)
      ),
      oneTimeCostCny: String(preset.oneTimeCostCny),
      exchangeRate: String(preset.fxRateToCny),
      partTimeHourlyWageForeign: String(preset.partTimeHourlyWageForeign),
    }))
  }

  const handleSelectAccommodation = (accommodationType: AccommodationType) => {
    setInput(prev => ({
      ...prev,
      accommodationType,
      monthlyLivingForeign: String(
        getSuggestedMonthlyLiving(prev.countryId, accommodationType, prev.lifestyleTier)
      ),
    }))
  }

  const handleSelectLifestyle = (lifestyleTier: LifestyleTier) => {
    setInput(prev => ({
      ...prev,
      lifestyleTier,
      monthlyLivingForeign: String(
        getSuggestedMonthlyLiving(prev.countryId, prev.accommodationType, lifestyleTier)
      ),
    }))
  }

  const handleReset = () => {
    setInput(createDefaultStudyAbroadInput('uk', 'dorm', 'standard'))
  }

  const handleClear = () => {
    setInput({
      countryId: 'uk',
      accommodationType: 'dorm',
      lifestyleTier: 'standard',
      studyYears: '',
      annualTuitionForeign: '',
      monthlyLivingForeign: '',
      oneTimeCostCny: '',
      exchangeRate: '',
      annualInflationRatePct: '',
      existingFundsCny: '',
      monthlySavingsCny: '',
      monthsUntilDeparture: '',
      isWorkingPartTime: false,
      partTimeHourlyWageForeign: '',
      partTimeHoursPerWeek: '',
      partTimeWeeksPerYear: '',
    })
  }

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    const cName = ui.countryNames[result.country.id]
    return [
      `${cName} (${result.studyYears} ${ui.yearsUnit})`,
      `${ui.kpiGrossTotal}: ¥${formatCny(result.grossTotalCostCny)} (+10%: ¥${formatCny(result.grossTotalWithEmergencyCny)})`,
      `${ui.kpiNetTotal}: ¥${formatCny(result.netTotalCostCny)}`,
      `${ui.existingFundsLabel}: ¥${formatCny(result.existingFundsCny)}`,
      `${ui.kpiGapTitle}: ¥${formatCny(result.shortfallAtDepartureCny)} / ¥${formatCny(Math.ceil(result.requiredMonthlySavingsCny))}`,
    ].join('\n')
  }, [result, ui])

  const conclusion = useMemo(
    () => (result ? ui.getConclusion(result) : null),
    [result, ui]
  )

  // Timeline rows for table (sample sensibly when monthsUntilDeparture is large)
  const timelineTableRows = useMemo(() => {
    if (!result) return []
    const pts = result.timelinePoints
    if (pts.length <= 15) return pts
    const step = pts.length <= 36 ? 3 : 6
    const selected: typeof pts = []
    for (let i = 0; i < pts.length; i++) {
      if (i === 0 || i === pts.length - 1 || i % step === 0) {
        selected.push(pts[i])
      }
    }
    return selected
  }, [result])

  // SVG chart geometry
  const chartData = useMemo(() => {
    if (!result || result.timelinePoints.length === 0) return null
    const pts = result.timelinePoints
    const width = 680
    const height = 240
    const padL = 56
    const padR = 20
    const padT = 20
    const padB = 34
    const plotW = width - padL - padR
    const plotH = height - padT - padB

    const maxVal = Math.max(
      result.netTotalWithEmergencyCny,
      result.projectedFundsAtDepartureCny,
      result.existingFundsCny,
      10000
    )
    const maxMonth = Math.max(1, result.monthsUntilDeparture)

    const toX = (m: number) =>
      pts.length === 1 ? padL + plotW / 2 : padL + (m / maxMonth) * plotW
    const toY = (v: number) => padT + plotH - (v / maxVal) * plotH

    const currentPath = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.month).toFixed(1)} ${toY(p.currentPlanFundsCny).toFixed(1)}`)
      .join(' ')
    const recommendedPath = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.month).toFixed(1)} ${toY(p.recommendedPlanFundsCny).toFixed(1)}`)
      .join(' ')

    const yTargetNet = toY(result.netTotalCostCny)
    const yTargetEmergency = toY(result.netTotalWithEmergencyCny)

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio => ({
      val: maxVal * ratio,
      y: toY(maxVal * ratio),
    }))

    const xTickIndices = Array.from(
      new Set([
        0,
        Math.floor(maxMonth * 0.25),
        Math.floor(maxMonth * 0.5),
        Math.floor(maxMonth * 0.75),
        maxMonth,
      ])
    ).sort((a, b) => a - b)

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      toX,
      toY,
      currentPath,
      recommendedPath,
      yTargetNet,
      yTargetEmergency,
      yTicks,
      xTickIndices,
      lastPoint: pts[pts.length - 1],
    }
  }, [result])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {result && <CopyButton text={copySummaryText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {SCENARIO_PRESETS.map(p => {
              const lbl = ui.presetLabels[p.id]
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setInput({ ...p.input })}
                  className="text-left p-2.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-brand-400 dark:hover:border-brand-500 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 transition-all"
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {lbl.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {lbl.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Country, Accommodation & Lifestyle Selector */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Globe className="w-4 h-4 text-brand-500" />
            <span>{ui.countrySectionTitle}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {COUNTRY_PRESETS.map(c => {
              const active = input.countryId === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectCountry(c.id)}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/40'
                      : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.countryNames[c.id]}
                    </span>
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                      {c.currencyCode}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {ui.countryTags[c.id]}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-gray-100 dark:border-gray-800">
            {/* Accommodation */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                <Home className="w-3.5 h-3.5 text-gray-400" />
                <span>{ui.accommodationLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['dorm', 'shared', 'studio'] as AccommodationType[]).map(acc => {
                  const active = input.accommodationType === acc
                  const info = ui.accommodationLabels[acc]
                  return (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => handleSelectAccommodation(acc)}
                      className={`text-left p-2.5 rounded-lg border transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{info.title}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {info.desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Lifestyle */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                <Coins className="w-3.5 h-3.5 text-gray-400" />
                <span>{ui.lifestyleLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['frugal', 'standard', 'comfortable'] as LifestyleTier[]).map(tier => {
                  const active = input.lifestyleTier === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleSelectLifestyle(tier)}
                      className={`p-2.5 rounded-lg border text-xs font-semibold transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      {ui.lifestyleLabels[tier]}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Cost Parameters & Funding Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Cost & FX */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <GraduationCap className="w-4 h-4 text-brand-500" />
              <span>{ui.costParamsTitle}</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.studyYearsLabel}
                </label>
                <div className="flex items-center gap-1">
                  {QUICK_YEARS.map(y => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setInput(prev => ({ ...prev, studyYears: y }))}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                        input.studyYears === y
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                      }`}
                    >
                      {y}
                      {ui.yearsUnit}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step="0.5"
                value={input.studyYears}
                onChange={e => setInput(prev => ({ ...prev, studyYears: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.tuitionLabel(activePreset.currencyCode)}
                </label>
                <input
                  type="number"
                  value={input.annualTuitionForeign}
                  onChange={e =>
                    setInput(prev => ({ ...prev, annualTuitionForeign: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.livingLabel(activePreset.currencyCode)}
                </label>
                <input
                  type="number"
                  value={input.monthlyLivingForeign}
                  onChange={e =>
                    setInput(prev => ({ ...prev, monthlyLivingForeign: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.oneTimeLabel}
              </label>
              <input
                type="number"
                value={input.oneTimeCostCny}
                onChange={e => setInput(prev => ({ ...prev, oneTimeCostCny: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{ui.oneTimeHint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.fxRateLabel(activePreset.currencyCode)}
                </label>
                <input
                  type="number"
                  step="0.001"
                  value={input.exchangeRate}
                  onChange={e => setInput(prev => ({ ...prev, exchangeRate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.inflationLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={input.annualInflationRatePct}
                  onChange={e =>
                    setInput(prev => ({ ...prev, annualInflationRatePct: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          </div>

          {/* Right: Funding & Part-time */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <PiggyBank className="w-4 h-4 text-brand-500" />
              <span>{ui.fundingParamsTitle}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.existingFundsLabel}
                </label>
                <input
                  type="number"
                  value={input.existingFundsCny}
                  onChange={e =>
                    setInput(prev => ({ ...prev, existingFundsCny: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.monthlySavingsLabel}
                </label>
                <input
                  type="number"
                  value={input.monthlySavingsCny}
                  onChange={e =>
                    setInput(prev => ({ ...prev, monthlySavingsCny: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.prepMonthsLabel}
                </label>
                <div className="flex items-center gap-1">
                  {QUICK_PREP_MONTHS.map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setInput(prev => ({ ...prev, monthsUntilDeparture: m }))}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                        input.monthsUntilDeparture === m
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                      }`}
                    >
                      {m}
                      {ui.monthsUnit}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step="1"
                value={input.monthsUntilDeparture}
                onChange={e =>
                  setInput(prev => ({ ...prev, monthsUntilDeparture: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Part-time toggle */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={input.isWorkingPartTime}
                  onChange={e =>
                    setInput(prev => ({ ...prev, isWorkingPartTime: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.partTimeToggleLabel}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.partTimeToggleHint}
                  </div>
                </div>
              </label>

              {input.isWorkingPartTime && (
                <div className="space-y-3 bg-gray-50 dark:bg-gray-800/40 rounded-lg p-3 border border-gray-200 dark:border-gray-800">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                        {ui.partTimeWageLabel(activePreset.currencyCode)}
                      </label>
                      <input
                        type="number"
                        value={input.partTimeHourlyWageForeign}
                        onChange={e =>
                          setInput(prev => ({
                            ...prev,
                            partTimeHourlyWageForeign: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                        {ui.partTimeHoursLabel}
                      </label>
                      <input
                        type="number"
                        value={input.partTimeHoursPerWeek}
                        onChange={e =>
                          setInput(prev => ({
                            ...prev,
                            partTimeHoursPerWeek: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                        {ui.partTimeWeeksLabel}
                      </label>
                      <input
                        type="number"
                        value={input.partTimeWeeksPerYear}
                        onChange={e =>
                          setInput(prev => ({
                            ...prev,
                            partTimeWeeksPerYear: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </div>
                  </div>
                  {result?.exceedsVisaHoursLimit && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{ui.visaLimitWarning(result.visaMaxWeeklyHours)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Validation Error Alert */}
        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{ui.errors[error.code]}</span>
          </div>
        )}

        {/* Results */}
        {result && conclusion && (
          <>
            {/* Conclusion & Actionable Advice */}
            <div
              className={`rounded-xl border p-5 space-y-2.5 ${
                conclusion.level === 'success'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/70'
                  : conclusion.level === 'danger'
                  ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/80'
                  : 'bg-amber-50/80 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                {conclusion.level === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                ) : conclusion.level === 'danger' ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                )}
                <span>
                  {ui.conclusionTitle} · {conclusion.headline}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300 list-disc pl-5">
                {conclusion.bullets.map((b, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* KPI 1: Gross Total */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiGrossTotal}</span>
                  <Plane className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatCny(result.grossTotalCostCny)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiGrossSub(
                    `¥${formatCny(result.totalTuitionCny)}`,
                    `¥${formatCny(result.totalLivingCny)}`,
                    `¥${formatCny(result.oneTimeCostCny)}`
                  )}
                </div>
                <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  {ui.kpiEmergencyNote(formatCny(result.emergencyReserveCny))}
                </div>
              </div>

              {/* KPI 2: Net Cost */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiNetTotal}</span>
                  <Briefcase className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  ¥{formatCny(result.netTotalCostCny)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.isWorkingPartTime
                    ? ui.kpiNetPartTimeSaved(
                        formatCny(result.totalPartTimeIncomeCny),
                        result.grossTotalCostCny > 0
                          ? ((result.totalPartTimeIncomeCny / result.grossTotalCostCny) * 100).toFixed(1)
                          : '0.0'
                      )
                    : ui.kpiNetNoPartTime}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  +{(EMERGENCY_RESERVE_RATE * 100).toFixed(0)}%: ¥
                  {formatCny(result.netTotalWithEmergencyCny)}
                </div>
              </div>

              {/* KPI 3: Funding Gap & Required Monthly */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiGapTitle}</span>
                  <Calculator className="w-4 h-4 text-indigo-500" />
                </div>
                <div
                  className={`text-2xl font-bold font-mono ${
                    result.shortfallAtDepartureCny > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.shortfallAtDepartureCny > 0
                    ? ui.kpiShortfallVal(formatCny(result.shortfallAtDepartureCny))
                    : ui.kpiSurplusVal(formatCny(result.surplusAtDepartureCny))}
                </div>
                <div className="text-[11px] text-gray-700 dark:text-gray-300 font-medium">
                  {result.monthsUntilDeparture > 0
                    ? ui.kpiRequiredMonthly(formatCny(Math.ceil(result.requiredMonthlySavingsCny)))
                    : ui.kpiImmediateNeeded(formatCny(result.initialFundingGapCny))}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiRequiredWithEmergency(
                    formatCny(Math.ceil(result.requiredMonthlyWithEmergencyCny))
                  )}
                </div>
              </div>

              {/* KPI 4: Prep Time Status */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiPrepTimeTitle}</span>
                  <CalendarClock className="w-4 h-4 text-amber-500" />
                </div>
                <div
                  className={`text-xl font-bold ${
                    result.prepStatus === 'covered' || result.prepStatus === 'on_track'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {result.prepStatus === 'covered'
                    ? ui.kpiPrepCovered
                    : result.prepStatus === 'on_track'
                    ? ui.kpiPrepOnTrack
                    : ui.kpiPrepInsufficient}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPrepSub(
                    result.monthsUntilDeparture,
                    result.monthsNeededAtCurrentSavings === null
                      ? ui.unreachableLabel
                      : `${result.monthsNeededAtCurrentSavings} ${ui.monthsUnit}`
                  )}
                </div>
              </div>
            </div>

            {/* Yearly Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <TrendingUp className="w-4 h-4 text-brand-500" />
                <span>{ui.yearlyTitle}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colYear}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colInflation}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTuition}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colLiving}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colOneTime}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colPartTime}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colGross}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colNet}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colCumNet}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.yearlyBreakdown.map(row => (
                      <tr
                        key={row.yearNumber}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                      >
                        <td className="py-2.5 px-3 text-xs font-medium text-gray-900 dark:text-gray-100">
                          {ui.yearLabel(row.yearNumber, row.yearFraction)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                          {row.inflationFactor.toFixed(3)}×
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          <div>
                            {formatForeign(
                              row.tuitionForeign,
                              result.country.currencySymbol,
                              result.country.currencyCode
                            )}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            ¥{formatCny(row.tuitionCny)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          <div>
                            {formatForeign(
                              row.livingForeign,
                              result.country.currencySymbol,
                              result.country.currencyCode
                            )}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            ¥{formatCny(row.livingCny)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                          ¥{formatCny(row.oneTimeCostCny)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">
                          {row.partTimeIncomeCny > 0 ? `-¥${formatCny(row.partTimeIncomeCny)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-medium text-gray-800 dark:text-gray-200">
                          ¥{formatCny(row.grossTotalCny)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatCny(row.netTotalCny)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-brand-600 dark:text-brand-400">
                          ¥{formatCny(row.cumulativeNetCny)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Country Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Globe className="w-4 h-4 text-brand-500" />
                  <span>{ui.countryCompareTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.countryCompareSubtitle(result.studyYears)}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colCountry}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colAnnualTuition}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colMonthlyLiving}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTotalGross}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colTotalNet}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colDiffCurrent}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.countryComparisons.map(c => (
                      <tr
                        key={c.countryId}
                        className={
                          c.isCurrent
                            ? 'bg-brand-50/40 dark:bg-brand-950/20'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                        }
                      >
                        <td className="py-2.5 px-3 text-xs font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{ui.countryNames[c.countryId]}</span>
                            {c.isCurrent && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                {ui.badgeCurrent}
                              </span>
                            )}
                            {c.isCheapest && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                                {ui.badgeCheapest}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          <div>{formatForeign(c.annualTuitionForeign, c.currencySymbol, c.currencyCode)}</div>
                          <div className="text-[10px] text-gray-400">¥{formatCny(c.annualTuitionCny)}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          <div>{formatForeign(c.monthlyLivingForeign, c.currencySymbol, c.currencyCode)}</div>
                          <div className="text-[10px] text-gray-400">¥{formatCny(c.monthlyLivingCny)}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                          ¥{formatCny(c.grossTotalCny)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatCny(c.netTotalCny)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono text-xs font-medium ${
                            c.isCurrent
                              ? 'text-gray-400'
                              : c.diffFromCurrentNetCny < 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {c.isCurrent
                            ? '—'
                            : `${c.diffFromCurrentNetCny > 0 ? '+' : '-'}¥${formatCny(
                                Math.abs(c.diffFromCurrentNetCny)
                              )}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FX Sensitivity Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Coins className="w-4 h-4 text-brand-500" />
                  <span>{ui.fxTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.fxSubtitle}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colFxChange}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colFxRate}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colFxGross}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colFxNet}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colFxDiff}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colFxShortfall}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.fxSensitivity.map(row => {
                      const isBase = row.deltaPct === 0
                      return (
                        <tr
                          key={row.deltaPct}
                          className={
                            isBase
                              ? 'bg-brand-50/40 dark:bg-brand-950/20 font-medium'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="py-2.5 px-3 text-xs text-gray-900 dark:text-gray-100">
                            {isBase
                              ? ui.fxBaseLabel
                              : `${row.deltaPct > 0 ? '+' : ''}${(row.deltaPct * 100).toFixed(0)}%`}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            {row.adjustedRate.toFixed(4)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-700 dark:text-gray-300">
                            ¥{formatCny(row.grossTotalCny)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-gray-900 dark:text-gray-100">
                            ¥{formatCny(row.netTotalCny)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono text-xs ${
                              isBase
                                ? 'text-gray-400'
                                : row.netDiffCny < 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isBase
                              ? '—'
                              : `${row.netDiffCny > 0 ? '+' : '-'}¥${formatCny(
                                  Math.abs(row.netDiffCny)
                                )}`}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono text-xs ${
                              row.shortfallAtDepartureCny > 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            ¥{formatCny(row.shortfallAtDepartureCny)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Funding Timeline Chart & Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    <CalendarClock className="w-4 h-4 text-brand-500" />
                    <span>{ui.timelineTitle}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.timelineSubtitle(result.monthsUntilDeparture)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-600 dark:text-gray-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-brand-500 inline-block" />
                    {ui.legendCurrentPlan}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
                    {ui.legendRecommendedPlan}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-indigo-500 inline-block border-t border-dashed" />
                    {ui.legendTargetNet}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-amber-500 inline-block" />
                    {ui.legendTargetEmergency}
                  </span>
                </div>
              </div>

              {chartData && (
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                    className="w-full min-w-[500px] h-56"
                  >
                    {/* Y-axis grid & labels */}
                    {chartData.yTicks.map((t, i) => (
                      <g key={i}>
                        <line
                          x1={chartData.padL}
                          x2={chartData.width - chartData.padR}
                          y1={t.y}
                          y2={t.y}
                          stroke="currentColor"
                          className="text-gray-200 dark:text-gray-800"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={chartData.padL - 8}
                          y={t.y + 4}
                          textAnchor="end"
                          className="fill-gray-400 text-[10px] font-mono"
                        >
                          {(t.val / 10000).toFixed(1)}
                          {ui.yAxisWan === '10k CNY' ? 'w' : ''}
                        </text>
                      </g>
                    ))}

                    {/* Target Net Line */}
                    <line
                      x1={chartData.padL}
                      x2={chartData.width - chartData.padR}
                      y1={chartData.yTargetNet}
                      y2={chartData.yTargetNet}
                      stroke="#6366f1"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                    />

                    {/* Target + 10% Emergency Line */}
                    <line
                      x1={chartData.padL}
                      x2={chartData.width - chartData.padR}
                      y1={chartData.yTargetEmergency}
                      y2={chartData.yTargetEmergency}
                      stroke="#f59e0b"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />

                    {/* Recommended Plan Curve */}
                    {result.monthsUntilDeparture > 0 && (
                      <path
                        d={chartData.recommendedPath}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Current Plan Curve */}
                    {result.monthsUntilDeparture > 0 ? (
                      <path
                        d={chartData.currentPath}
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="2.5"
                      />
                    ) : (
                      <circle
                        cx={chartData.toX(0)}
                        cy={chartData.toY(result.existingFundsCny)}
                        r="5"
                        fill="#3b82f6"
                      />
                    )}

                    {/* End point dot */}
                    <circle
                      cx={chartData.toX(chartData.lastPoint.month)}
                      cy={chartData.toY(chartData.lastPoint.currentPlanFundsCny)}
                      r="4"
                      fill="#3b82f6"
                    />

                    {/* X-axis labels */}
                    {chartData.xTickIndices.map(m => (
                      <text
                        key={m}
                        x={chartData.toX(m)}
                        y={chartData.height - 10}
                        textAnchor="middle"
                        className="fill-gray-400 text-[10px] font-mono"
                      >
                        {ui.monthTick(m)}
                      </text>
                    ))}
                  </svg>
                </div>
              )}

              {/* Timeline Table */}
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="sticky top-0 bg-white dark:bg-gray-900 z-10">
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 px-3 text-left font-medium">{ui.colMonth}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colCurrentFunds}</th>
                      <th className="py-2 px-3 text-right font-medium">
                        {ui.colRecommendedFunds}
                      </th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProgress}</th>
                      <th className="py-2 px-3 text-left font-medium">{ui.colMilestone}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {timelineTableRows.map(pt => {
                      const totalM = result.monthsUntilDeparture
                      let milestone = ''
                      if (pt.month === 0 && totalM === 0) milestone = ui.milestoneDeparture
                      else if (pt.month === 0) milestone = ui.milestoneStart
                      else if (pt.month === totalM) milestone = ui.milestoneDeparture
                      else if (pt.month <= Math.ceil(totalM * 0.35))
                        milestone = ui.milestoneQuarter
                      else if (pt.month <= Math.ceil(totalM * 0.75)) milestone = ui.milestoneHalf
                      else milestone = ui.milestonePreDepart

                      return (
                        <tr
                          key={pt.month}
                          className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                        >
                          <td className="py-2 px-3 text-xs font-mono text-gray-800 dark:text-gray-200">
                            {ui.monthTick(pt.month)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-xs text-gray-900 dark:text-gray-100">
                            ¥{formatCnyPrecise(pt.currentPlanFundsCny)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-xs text-emerald-600 dark:text-emerald-400">
                            ¥{formatCnyPrecise(pt.recommendedPlanFundsCny)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                            {pt.progressPct.toFixed(1)}%
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-600 dark:text-gray-400">
                            {milestone}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 p-4 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-gray-400" />
          <p className="leading-relaxed">{ui.disclaimer}</p>
        </div>
      </div>
    </ToolPage>
  )
}
