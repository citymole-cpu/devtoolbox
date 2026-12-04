import { useEffect, useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_BENCHMARKS,
  ASSET_KEYS,
  LIABILITY_KEYS,
  NET_WORTH_PRESETS,
  parseAndCalculateNetWorth,
  type AssetKey,
  type DiagnosticCode,
  type EmergencyStatus,
  type HealthGrade,
  type LiabilityKey,
  type NetWorthErrorCode,
  type NetWorthErrorField,
  type NetWorthPreset,
  type NetWorthRawInput,
  type PeerPosition,
} from '../../lib/netWorthCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Info,
  Landmark,
  PieChart,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'

const STORAGE_KEY = 'devtoolbox:net-worth-calculator:v1'
const DEFAULT_PRESET = NET_WORTH_PRESETS[0]

const ASSET_COLORS: Record<AssetKey, { stroke: string; dot: string; bar: string }> = {
  cash: { stroke: '#10b981', dot: 'bg-emerald-500', bar: 'bg-emerald-500' },
  investments: { stroke: '#3b82f6', dot: 'bg-blue-500', bar: 'bg-blue-500' },
  realEstate: { stroke: '#f97316', dot: 'bg-orange-500', bar: 'bg-orange-500' },
  vehicles: { stroke: '#8b5cf6', dot: 'bg-violet-500', bar: 'bg-violet-500' },
  housingFund: { stroke: '#06b6d4', dot: 'bg-cyan-500', bar: 'bg-cyan-500' },
  otherAssets: { stroke: '#6b7280', dot: 'bg-gray-500', bar: 'bg-gray-500' },
}

const LIABILITY_DOTS: Record<LiabilityKey, string> = {
  creditCard: 'bg-rose-500',
  otherDebts: 'bg-amber-500',
  carLoan: 'bg-orange-500',
  mortgage: 'bg-indigo-500',
}

function presetToRaw(preset: NetWorthPreset): NetWorthRawInput {
  return {
    assets: {
      cash: String(preset.assets.cash),
      investments: String(preset.assets.investments),
      realEstate: String(preset.assets.realEstate),
      vehicles: String(preset.assets.vehicles),
      housingFund: String(preset.assets.housingFund),
      otherAssets: String(preset.assets.otherAssets),
    },
    liabilities: {
      mortgage: String(preset.liabilities.mortgage),
      carLoan: String(preset.liabilities.carLoan),
      creditCard: String(preset.liabilities.creditCard),
      otherDebts: String(preset.liabilities.otherDebts),
    },
    annualIncome: String(preset.annualIncome),
    monthlyExpense: preset.monthlyExpense !== null ? String(preset.monthlyExpense) : '',
    age: String(preset.age),
  }
}

function loadSavedRaw(): NetWorthRawInput {
  const fallback = presetToRaw(DEFAULT_PRESET)
  if (typeof window === 'undefined') return fallback
  try {
    const rawStr = window.localStorage.getItem(STORAGE_KEY)
    if (!rawStr) return fallback
    const parsed = JSON.parse(rawStr) as Partial<NetWorthRawInput>
    if (!parsed || typeof parsed !== 'object') return fallback
    return {
      assets: { ...fallback.assets, ...(parsed.assets || {}) },
      liabilities: { ...fallback.liabilities, ...(parsed.liabilities || {}) },
      annualIncome:
        typeof parsed.annualIncome === 'string' ? parsed.annualIncome : fallback.annualIncome,
      monthlyExpense:
        typeof parsed.monthlyExpense === 'string'
          ? parsed.monthlyExpense
          : fallback.monthlyExpense,
      age: typeof parsed.age === 'string' ? parsed.age : fallback.age,
    }
  } catch {
    return fallback
  }
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number, lang: Language): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (lang === 'en-US') {
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M`
    if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}K`
    return `${sign}${Math.round(abs)}`
  }
  if (abs >= 10_000) {
    return `${sign}${(abs / 10_000).toFixed(1)}${lang === 'ja-JP' ? '万円' : '万'}`
  }
  return `${sign}${Math.round(abs).toLocaleString('en-US')}`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  assetsTitle: string
  assetsHint: string
  liabilitiesTitle: string
  liabilitiesHint: string
  profileTitle: string
  assetLabels: Record<AssetKey, { name: string; hint: string }>
  liabilityLabels: Record<LiabilityKey, { name: string; hint: string }>
  annualIncomeLabel: string
  annualIncomePlaceholder: string
  ageLabel: string
  agePlaceholder: string
  monthlyExpenseLabel: string
  monthlyExpensePlaceholder: string
  monthlyExpenseEstimatedNote: (amt: string) => string
  subtotalAssets: string
  subtotalLiabilities: string
  kpiNetWorth: string
  kpiInsolventBadge: string
  kpiNetWorthIncomeSub: (ratio: number | null) => string
  kpiTotalAssetsLiab: string
  kpiAssetsSub: (amt: string) => string
  kpiLiabSub: (amt: string) => string
  kpiDebtRatio: string
  kpiDebtInfinite: string
  kpiDebtBadges: { zero: string; low: string; moderate: string; high: string; danger: string }
  kpiLiquidRatio: string
  kpiLiquidSub: (amt: string, months: number | null) => string
  healthTitle: string
  healthScoreUnit: string
  healthGrades: Record<HealthGrade, { label: string; summary: string }>
  diagnosticMessages: Record<DiagnosticCode, { title: string; desc: string }>
  donutTitle: string
  donutCenter: string
  donutEmpty: string
  realEstateShareNote: (pct: number) => string
  benchmarkTitle: string
  benchmarkSubtitle: (ageLabel: string) => string
  peerPositions: Record<PeerPosition, string>
  benchmarkMedianRangeLabel: string
  benchmarkMedianMidLabel: string
  benchmarkIncomeTargetLabel: string
  benchmarkAgeTableTitle: string
  colAgeBracket: string
  colMedianRange: string
  colMedianMid: string
  colIncomeMultiple: string
  badgeYourBracket: string
  adviceTitle: string
  emergencyCardTitle: string
  emergencyStatuses: Record<EmergencyStatus, string>
  emergencyBody: (params: {
    status: EmergencyStatus
    liquid: string
    cash: string
    target3m: string
    target6m: string
    gap3m: string
    months: number | null
  }) => string
  debtCardTitle: string
  debtZeroBody: string
  debtPriorityTiers: Record<'urgent' | 'medium' | 'low', string>
  debtPriorityNotes: Record<LiabilityKey, string>
  investCardTitle: string
  investBodyNeedsReserve: (gap3m: string, target6m: string) => string
  investBodyReady: (surplus: string, growthPct: number, stablePct: number, age: number) => string
  disclaimer: string
  fieldNames: Record<NetWorthErrorField, string>
  errors: Record<NetWorthErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Household Presets',
      presetLabels: {
        family_three: { title: 'Family of 3', subtitle: 'Age 35 · Balanced' },
        debt_free_saver: { title: 'Debt-Free Saver', subtitle: '0% Debt · High Liquidity' },
        high_property_leverage: { title: 'High Property Share', subtitle: '>80% Real Estate' },
        negative_net_worth: { title: 'Negative Net Worth', subtitle: 'Insolvent Example' },
      },
      resetBtn: 'Reset Preset',
      clearBtn: 'Clear',
      copyReport: 'Copy Summary',
      assetsTitle: 'Household Assets',
      assetsHint: 'Enter current market value or account balances',
      liabilitiesTitle: 'Household Liabilities',
      liabilitiesHint: 'Enter remaining principal or unpaid balances',
      profileTitle: 'Income, Age & Expenses',
      assetLabels: {
        cash: { name: 'Cash & Deposits', hint: 'Checking, savings, T+0 money funds' },
        investments: { name: 'Financial Investments', hint: 'Stocks, funds, bonds, wealth products' },
        realEstate: { name: 'Real Estate Market Value', hint: 'Current estimated market value' },
        vehicles: { name: 'Vehicles Market Value', hint: 'Current resale value' },
        housingFund: { name: 'Housing Provident Fund', hint: 'Locked / housing fund balance' },
        otherAssets: { name: 'Other Assets', hint: 'Receivables, valuables, etc.' },
      },
      liabilityLabels: {
        mortgage: { name: 'Mortgage Balance', hint: 'Remaining home loan principal' },
        carLoan: { name: 'Auto Loan Balance', hint: 'Remaining car financing' },
        creditCard: { name: 'Credit Card Debt', hint: 'Revolving / installment balance' },
        otherDebts: { name: 'Other Liabilities', hint: 'Consumer loans, personal IOUs' },
      },
      annualIncomeLabel: 'Household Annual Income',
      annualIncomePlaceholder: 'e.g. 360000',
      ageLabel: 'Primary Earner Age (18–100)',
      agePlaceholder: 'e.g. 35',
      monthlyExpenseLabel: 'Monthly Living Expense (Optional)',
      monthlyExpensePlaceholder: 'Blank = auto 50% of monthly income',
      monthlyExpenseEstimatedNote: amt => `Auto-estimated at ${amt}/mo (50% of monthly income)`,
      subtotalAssets: 'Total Assets',
      subtotalLiabilities: 'Total Liabilities',
      kpiNetWorth: 'Household Net Worth',
      kpiInsolventBadge: 'Negative Net Worth',
      kpiNetWorthIncomeSub: r =>
        r === null ? 'Enter annual income for ratio' : `${r}× annual income`,
      kpiTotalAssetsLiab: 'Assets vs Liabilities',
      kpiAssetsSub: amt => `Assets: ${amt}`,
      kpiLiabSub: amt => `Debt: ${amt}`,
      kpiDebtRatio: 'Debt-to-Asset Ratio',
      kpiDebtInfinite: '>100% (No Assets)',
      kpiDebtBadges: {
        zero: 'Debt Free',
        low: 'Healthy (≤30%)',
        moderate: 'Moderate (30–50%)',
        high: 'Elevated (50–70%)',
        danger: 'High Risk (>70%)',
      },
      kpiLiquidRatio: 'Liquid Assets Ratio',
      kpiLiquidSub: (amt, mos) =>
        mos === null ? `Liquid: ${amt}` : `Liquid: ${amt} · ~${mos} mos expense`,
      healthTitle: 'Financial Health Score & Diagnostics',
      healthScoreUnit: '/ 100',
      healthGrades: {
        excellent: { label: 'Excellent', summary: 'Strong solvency, healthy liquidity, and well-diversified assets.' },
        good: { label: 'Good', summary: 'Solid balance sheet with minor areas to optimize.' },
        fair: { label: 'Needs Attention', summary: 'Watch leverage, liquidity buffer, or concentration risks.' },
        risk: { label: 'High Risk', summary: 'Prioritize liquidity and high-interest debt reduction.' },
      },
      diagnosticMessages: {
        negative_net_worth: {
          title: 'Negative Net Worth (Liabilities Exceed Assets)',
          desc: 'Total liabilities exceed total assets. Focus on halting new consumer debt and paying down high-interest balances first.',
        },
        excessive_debt_ratio: {
          title: 'Excessive Debt Ratio (>70%)',
          desc: 'High financial leverage leaves little margin for income shocks or interest rate changes.',
        },
        high_debt_ratio: {
          title: 'Elevated Debt Ratio (50%–70%)',
          desc: 'Debt exceeds half of total assets. Keep steady cash reserves and avoid adding non-essential loans.',
        },
        zero_debt: {
          title: 'Zero Liabilities',
          desc: 'You have 0% debt-to-asset ratio with zero debt service pressure.',
        },
        high_interest_credit_card: {
          title: 'Active Credit Card Debt',
          desc: 'Credit card debt typically carries high APR; prioritize paying it off before making low-yield investments.',
        },
        low_liquidity: {
          title: 'Insufficient Liquidity (<3 Months of Expenses)',
          desc: 'Liquid assets (cash + investments) cover fewer than 3 months of expenses. Build your emergency buffer first.',
        },
        cash_below_3m: {
          title: 'Cash Deposits Below 3 Months (Covered by Investments)',
          desc: 'Broad liquid assets exceed 3 months, but T+0 cash alone is under 3 months. Keep 3 months in cash/MMF for fast access.',
        },
        low_liquid_ratio: {
          title: 'Low Liquid Asset Share (<10%)',
          desc: 'Under 10% of total assets are liquid; large unexpected expenses could force illiquid asset sales.',
        },
        high_real_estate_concentration: {
          title: 'Real Estate Concentration >80%',
          desc: 'Over 80% of assets are tied up in property, creating concentration and liquidity risks.',
        },
        moderate_real_estate_concentration: {
          title: 'High Real Estate Share (65%–80%)',
          desc: 'Property dominates your balance sheet; direct new savings toward liquid financial assets.',
        },
        healthy_structure: {
          title: 'Balanced Asset & Liability Structure',
          desc: 'Leverage, liquidity reserve, and asset diversification are all in a healthy range.',
        },
      },
      donutTitle: 'Asset Structure Breakdown',
      donutCenter: 'Total Assets',
      donutEmpty: 'Enter assets > 0 to view structure breakdown',
      realEstateShareNote: pct => `Real estate accounts for ${pct}% of total assets`,
      benchmarkTitle: 'Age-Group Net Worth Benchmark',
      benchmarkSubtitle: age => `Peer reference range for age ${age}`,
      peerPositions: {
        above_range: 'Above Peer Range',
        in_range: 'Within Peer Median Range',
        below_range: 'Below Peer Range',
        insolvent: 'Negative Net Worth',
      },
      benchmarkMedianRangeLabel: 'Peer Median Reference Band',
      benchmarkMedianMidLabel: 'Reference Midpoint',
      benchmarkIncomeTargetLabel: 'Income-Adjusted Age Benchmark',
      benchmarkAgeTableTitle: 'Reference Median Ranges by Age Bracket',
      colAgeBracket: 'Age Bracket',
      colMedianRange: 'Median Ref. Range',
      colMedianMid: 'Midpoint',
      colIncomeMultiple: 'Income Multiplier',
      badgeYourBracket: 'Current',
      adviceTitle: 'Actionable Recommendations',
      emergencyCardTitle: 'Emergency Reserve Check',
      emergencyStatuses: {
        abundant: 'Abundant (≥6 mos)',
        sufficient: 'Sufficient (3–6 mos)',
        tight: 'Cash Tight (<3 mos cash)',
        insufficient: 'Insufficient (<3 mos)',
        unknown: 'Add income or expense',
      },
      emergencyBody: ({ status, liquid, cash, target3m, target6m, gap3m, months }) => {
        if (status === 'unknown') {
          return 'Enter annual income or monthly expense to evaluate whether your liquid assets cover 3–6 months of spending.'
        }
        if (status === 'insufficient') {
          return `Liquid assets (${liquid}) cover ~${months} months, below the 3-month floor (${target3m}). Priority: build ${gap3m} more into cash/money-market funds before taking investment risk.`
        }
        if (status === 'tight') {
          return `Total liquid assets (${liquid}, ~${months} mos) exceed 3 months, though cash (${cash}) alone is under ${target3m}. Keep at least 3 months in highly liquid cash or MMF.`
        }
        if (status === 'sufficient') {
          return `Liquid assets (${liquid}, ~${months} mos) meet the 3-month baseline (${target3m}) and are approaching the 6-month target (${target6m}).`
        }
        return `Liquid assets (${liquid}, ~${months} mos) exceed the 6-month safety target (${target6m}), providing a strong emergency cushion.`
      },
      debtCardTitle: 'Debt Reduction Priority',
      debtZeroBody: 'No outstanding liabilities. Maintain your zero-debt advantage and focus on steady asset accumulation.',
      debtPriorityTiers: {
        urgent: 'Priority 1 · High APR',
        medium: 'Priority 2 · Medium APR',
        low: 'Priority 3 · Long-Term Low APR',
      },
      debtPriorityNotes: {
        creditCard: 'Pay off first to stop high revolving interest.',
        otherDebts: 'Verify interest rate; pay down high-rate consumer loans next.',
        carLoan: 'Backed by a depreciating asset; avoid taking new auto debt.',
        mortgage: 'Typically lower rate; keep normal payments unless debt ratio >60%.',
      },
      investCardTitle: 'Investable Asset Allocation Hint',
      investBodyNeedsReserve: (gap3m, target6m) =>
        `Prioritize closing the ${gap3m} 3-month liquidity gap (and aiming toward ${target6m} for 6 months) in demand deposits or money market funds before allocating into volatile assets.`,
      investBodyReady: (surplus, growthPct, stablePct, age) =>
        `Beyond a 6-month emergency reserve, investable liquid assets are ~${surplus}. For age ${age}, an educational reference split is ~${growthPct}% growth assets (broad index/equity funds) and ~${stablePct}% defensive assets (bonds/CDs).`,
      disclaimer:
        'All data is saved locally in your browser and never uploaded to any server. Results and age benchmarks are for personal planning reference only and do not constitute financial advice.',
      fieldNames: {
        cash: 'Cash & Deposits',
        investments: 'Financial Investments',
        realEstate: 'Real Estate',
        vehicles: 'Vehicles',
        housingFund: 'Housing Fund',
        otherAssets: 'Other Assets',
        mortgage: 'Mortgage Balance',
        carLoan: 'Auto Loan',
        creditCard: 'Credit Card Debt',
        otherDebts: 'Other Liabilities',
        annualIncome: 'Annual Income',
        monthlyExpense: 'Monthly Expense',
        age: 'Age',
      },
      errors: {
        empty_age: 'Please enter an age between 18 and 100',
        invalid_number: 'Please enter a valid number',
        negative_value: 'Amount cannot be negative',
        value_too_large: 'Value exceeds supported maximum',
        age_out_of_range: 'Age must be an integer between 18 and 100',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'モデル世帯プリセット',
      presetLabels: {
        family_three: { title: '3人家族（標準）', subtitle: '35歳 · バランス型' },
        debt_free_saver: { title: '無借金堅実世帯', subtitle: '負債0% · 高流動性' },
        high_property_leverage: { title: '不動産集中世帯', subtitle: '不動産比率80%超' },
        negative_net_worth: { title: '債務超過サンプル', subtitle: '純資産マイナス' },
      },
      resetBtn: 'サンプルに戻す',
      clearBtn: 'クリア',
      copyReport: '結果をコピー',
      assetsTitle: '世帯資産',
      assetsHint: '時価評価額または現在の残高を入力してください',
      liabilitiesTitle: '世帯負債',
      liabilitiesHint: '現在のローン残高・未払残高を入力してください',
      profileTitle: '年収・年齢・月間支出',
      assetLabels: {
        cash: { name: '現金・預貯金', hint: '普通預金、定期預金、MMFなど' },
        investments: { name: '金融投資資産', hint: '株式、投資信託、債券など' },
        realEstate: { name: '不動産時価', hint: '自宅・保有不動産の推定時価' },
        vehicles: { name: '車両時価', hint: '保有車両の現在売却目安' },
        housingFund: { name: '住宅積立金残高', hint: '公的住宅積立・企業積立残高' },
        otherAssets: { name: 'その他資産', hint: '未収金・貴金属など' },
      },
      liabilityLabels: {
        mortgage: { name: '住宅ローン残高', hint: '住宅ローンの残元本' },
        carLoan: { name: '自動車ローン残高', hint: 'カーローンの残元本' },
        creditCard: { name: 'クレジットカード残債', hint: 'リボ・分割・未決済残高' },
        otherDebts: { name: 'その他負債', hint: 'カードローン・個人借入など' },
      },
      annualIncomeLabel: '世帯年収',
      annualIncomePlaceholder: '例: 360000',
      ageLabel: '世帯主年齢（18〜100歳）',
      agePlaceholder: '例: 35',
      monthlyExpenseLabel: '月間生活費（任意）',
      monthlyExpensePlaceholder: '空欄時は月収の50%で自動概算',
      monthlyExpenseEstimatedNote: amt => `月収の50%（${amt}/月）で自動概算中`,
      subtotalAssets: '総資産',
      subtotalLiabilities: '総負債',
      kpiNetWorth: '世帯純資産',
      kpiInsolventBadge: '債務超過（負債＞資産）',
      kpiNetWorthIncomeSub: r => (r === null ? '年収入力で倍率表示' : `年収の ${r} 倍`),
      kpiTotalAssetsLiab: '総資産 vs 総負債',
      kpiAssetsSub: amt => `総資産: ${amt}`,
      kpiLiabSub: amt => `総負債: ${amt}`,
      kpiDebtRatio: '負債比率（負債/総資産）',
      kpiDebtInfinite: '100%超（資産0）',
      kpiDebtBadges: {
        zero: '無借金',
        low: '健全（30%以下）',
        moderate: '適正（30–50%）',
        high: 'やや高め（50–70%）',
        danger: '高リスク（70%超）',
      },
      kpiLiquidRatio: '流動資産比率',
      kpiLiquidSub: (amt, mos) =>
        mos === null ? `流動資産: ${amt}` : `流動資産: ${amt} · 約${mos}ヶ月分`,
      healthTitle: '家計健全度スコア＆診断',
      healthScoreUnit: '/ 100点',
      healthGrades: {
        excellent: { label: '極めて良好', summary: '低い負債比率、十分な流動性、バランスの良い資産構成です。' },
        good: { label: '堅実', summary: '全体的に健全ですが、一部改善余地があります。' },
        fair: { label: '要見直し', summary: '負債水準・流動性・資産集中リスクに注意が必要です。' },
        risk: { label: '警戒が必要', summary: '緊急予備資金の確保と高金利負債の圧縮を優先してください。' },
      },
      diagnosticMessages: {
        negative_net_worth: {
          title: '純資産がマイナス（債務超過）',
          desc: '総負債が総資産を上回っています。新規借入を止め、高金利債務の返済を最優先にしてください。',
        },
        excessive_debt_ratio: {
          title: '負債比率が過大（70%超）',
          desc: 'レバレッジが非常に高く、収入減少や金利上昇への耐性が低い状態です。',
        },
        high_debt_ratio: {
          title: '負債比率が高め（50%〜70%）',
          desc: '総資産の半分以上が負債です。手元流動性を厚めに保ち、追加借入を控えてください。',
        },
        zero_debt: {
          title: '無借金状態（負債比率 0%）',
          desc: '負債返済の負担がなく、キャッシュフローの自由度が高い状態です。',
        },
        high_interest_credit_card: {
          title: 'クレジットカード残債あり',
          desc: 'カードリボ・分割手数料は高金利になりやすいため、投資より先に完済を検討してください。',
        },
        low_liquidity: {
          title: '流動性不足（支出の3ヶ月分未満）',
          desc: '流動資産が月間支出の3ヶ月分を下回っています。まず生活防衛資金の確保が最優先です。',
        },
        cash_below_3m: {
          title: '現金預金が3ヶ月未満（投資資産でカバー）',
          desc: '広義の流動資産は3ヶ月分以上ありますが、即時引出可能な現金預金は3ヶ月未満です。',
        },
        low_liquid_ratio: {
          title: '流動資産比率が低い（10%未満）',
          desc: '総資産に占める流動資産が10%未満です。急な出費時に非流動資産の売却を迫られるリスクがあります。',
        },
        high_real_estate_concentration: {
          title: '不動産比率が80%超',
          desc: '資産の80%以上が不動産に集中しており、換金性と分散性が低下しています。',
        },
        moderate_real_estate_concentration: {
          title: '不動産比率が高め（65%〜80%）',
          desc: '不動産の割合が高いため、今後の余剰資金は金融資産への分散をおすすめします。',
        },
        healthy_structure: {
          title: '健全な資産・負債バランス',
          desc: '負債比率・流動性・資産分散のすべてが良好な水準にあります。',
        },
      },
      donutTitle: '資産構成割合（ドーナツグラフ）',
      donutCenter: '総資産',
      donutEmpty: '資産を入力すると構成比が表示されます',
      realEstateShareNote: pct => `不動産が総資産の ${pct}% を占めています`,
      benchmarkTitle: '同年代の純資産参考レンジ比較',
      benchmarkSubtitle: age => `${age}歳層の参考水準`,
      peerPositions: {
        above_range: '同年代レンジ上限超え',
        in_range: '同年代中央レンジ内',
        below_range: '同年代レンジ下限未満',
        insolvent: '債務超過（マイナス）',
      },
      benchmarkMedianRangeLabel: '同年代中央値参考レンジ',
      benchmarkMedianMidLabel: '参考中央目安',
      benchmarkIncomeTargetLabel: '年齢×年収目安ベンチマーク',
      benchmarkAgeTableTitle: '年齢層別の純資産参考レンジ一覧',
      colAgeBracket: '年齢層',
      colMedianRange: '中央値参考レンジ',
      colMedianMid: '中央目安',
      colIncomeMultiple: '年収倍率目安',
      badgeYourBracket: '該当',
      adviceTitle: '診断結論とアクション提案',
      emergencyCardTitle: '緊急予備資金（生活防衛資金）',
      emergencyStatuses: {
        abundant: '十分（6ヶ月以上）',
        sufficient: '適正（3〜6ヶ月）',
        tight: '現金やや少（3ヶ月未満）',
        insufficient: '不足（3ヶ月未満）',
        unknown: '年収・支出を入力してください',
      },
      emergencyBody: ({ status, liquid, cash, target3m, target6m, gap3m, months }) => {
        if (status === 'unknown') {
          return '年収または月間生活費を入力すると、3〜6ヶ月分の生活防衛資金が充足しているか判定できます。'
        }
        if (status === 'insufficient') {
          return `流動資産（${liquid}）は支出の約${months}ヶ月分で、最低ライン3ヶ月分（${target3m}）を下回っています。リスク資産への投資前に、まず${gap3m}の現金・預金を積み上げてください。`
        }
        if (status === 'tight') {
          return `流動資産合計（${liquid}・約${months}ヶ月分）は3ヶ月分以上ありますが、現金預金（${cash}）のみでは${target3m}未満です。3ヶ月分は即時換金できる口座に確保しましょう。`
        }
        if (status === 'sufficient') {
          return `流動資産（${liquid}・約${months}ヶ月分）は3ヶ月基準（${target3m}）を満たしており、理想の6ヶ月水準（${target6m}）に向かっています。`
        }
        return `流動資産（${liquid}・約${months}ヶ月分）は6ヶ月基準（${target6m}）を上回っており、緊急予備資金は十分です。`
      },
      debtCardTitle: '負債圧縮の優先順位',
      debtZeroBody: '現在負債はありません。無借金の優位性を保ちつつ、着実な資産形成を継続できます。',
      debtPriorityTiers: {
        urgent: '優先度1 · 高金利',
        medium: '優先度2 · 中金利',
        low: '優先度3 · 長期低金利',
      },
      debtPriorityNotes: {
        creditCard: '金利負担が最も重いため最優先で完済をおすすめします。',
        otherDebts: '適用金利を確認し、高金利の借入から順次返済してください。',
        carLoan: '減価資産に対する負債のため、新規借入の抑制が有効です。',
        mortgage: '低金利の長期負債は通常返済を維持し、負債率60%超なら繰上返済を検討。',
      },
      investCardTitle: '投資可能資産の配分ヒント',
      investBodyNeedsReserve: (gap3m, target6m) =>
        `まずは3ヶ月分の緊急資金不足額（${gap3m}）を埋め、6ヶ月水準（${target6m}）に向けて普通預金やMMFを確保した上で、余剰資金を投資に回すのが安全です。`,
      investBodyReady: (surplus, growthPct, stablePct, age) =>
        `6ヶ月分の緊急予備資金を除いた投資可能資産は約 ${surplus} です。${age}歳の参考配分目安として、成長資産（インデックス株等）約${growthPct}%・安定資産（債券・定期等）約${stablePct}%のバランスが目安になります。`,
      disclaimer:
        '入力データはすべてブラウザのローカル環境にのみ保存され、サーバーへ送信されることはありません。試算結果および年齢別参考レンジは家計管理の目安であり、投資・融資の助言ではありません。',
      fieldNames: {
        cash: '現金・預貯金',
        investments: '金融投資資産',
        realEstate: '不動産時価',
        vehicles: '車両時価',
        housingFund: '住宅積立金',
        otherAssets: 'その他資産',
        mortgage: '住宅ローン残高',
        carLoan: '自動車ローン',
        creditCard: 'クレジットカード残債',
        otherDebts: 'その他負債',
        annualIncome: '世帯年収',
        monthlyExpense: '月間生活費',
        age: '年齢',
      },
      errors: {
        empty_age: '18〜100歳の年齢を入力してください',
        invalid_number: '有効な数値を入力してください',
        negative_value: 'マイナスの値は入力できません',
        value_too_large: '入力値が上限を超えています',
        age_out_of_range: '年齢は18〜100の整数で入力してください',
      },
    }
  }

  return {
    presetsTitle: '典型家庭场景',
    presetLabels: {
      family_three: { title: '普通三口之家', subtitle: '35岁 · 结构均衡' },
      debt_free_saver: { title: '无负债稳健家庭', subtitle: '负债率0% · 高流动性' },
      high_property_leverage: { title: '高房产占比家庭', subtitle: '房产>80% · 现金偏少' },
      negative_net_worth: { title: '资不抵债示例', subtitle: '净资产为负 · 风险预警' },
    },
    resetBtn: '恢复示例',
    clearBtn: '清空',
    copyReport: '复制诊断报告',
    assetsTitle: '家庭资产明细（元）',
    assetsHint: '填写当前估算市值或账户余额',
    liabilitiesTitle: '家庭负债明细（元）',
    liabilitiesHint: '填写当前剩余本金或待还金额',
    profileTitle: '家庭收入、年龄与支出',
    assetLabels: {
      cash: { name: '现金存款', hint: '活期、定期存款、余额宝/货币基金等' },
      investments: { name: '理财投资', hint: '股票、基金、债券、银行理财等' },
      realEstate: { name: '房产市值', hint: '自住/投资房产当前估算市值' },
      vehicles: { name: '车辆市值', hint: '名下车辆当前二手估价' },
      housingFund: { name: '公积金余额', hint: '个人及配偶住房公积金账户余额' },
      otherAssets: { name: '其他资产', hint: '应收款、保单现金价值、贵金属等' },
    },
    liabilityLabels: {
      mortgage: { name: '房贷余额', hint: '商贷 + 公积金贷款剩余本金' },
      carLoan: { name: '车贷余额', hint: '汽车按揭/分期剩余本金' },
      creditCard: { name: '信用卡欠款', hint: '已出/未出账单及账单分期余额' },
      otherDebts: { name: '其他负债', hint: '消费贷、经营贷、亲友借款等' },
    },
    annualIncomeLabel: '家庭年收入（元/年）',
    annualIncomePlaceholder: '如 360000',
    ageLabel: '家庭主要成员年龄（18–100岁）',
    agePlaceholder: '如 35',
    monthlyExpenseLabel: '家庭月均支出（元/月，可选）',
    monthlyExpensePlaceholder: '留空按月收入 50% 自动估算',
    monthlyExpenseEstimatedNote: amt => `当前未单独填写月支出，按月均收入 50%（${amt}/月）自动估算`,
    subtotalAssets: '资产小计',
    subtotalLiabilities: '负债小计',
    kpiNetWorth: '家庭净资产',
    kpiInsolventBadge: '资不抵债（净资产为负）',
    kpiNetWorthIncomeSub: r =>
      r === null ? '填写年收入可测算收入倍数' : `相当于家庭年收入的 ${r} 倍`,
    kpiTotalAssetsLiab: '总资产 vs 总负债',
    kpiAssetsSub: amt => `总资产 ¥${amt}`,
    kpiLiabSub: amt => `总负债 ¥${amt}`,
    kpiDebtRatio: '资产负债率',
    kpiDebtInfinite: '>100%（无资产）',
    kpiDebtBadges: {
      zero: '无负债',
      low: '健康低杠杆（≤30%）',
      moderate: '适中（30%–50%）',
      high: '偏高提醒（50%–70%）',
      danger: '过高预警（>70%）',
    },
    kpiLiquidRatio: '流动资产占比',
    kpiLiquidSub: (amt, mos) =>
      mos === null ? `流动资产 ¥${amt}` : `流动资产 ¥${amt} · 可覆盖约 ${mos} 个月支出`,
    healthTitle: '财务健康度评分与诊断',
    healthScoreUnit: '/ 100 分',
    healthGrades: {
      excellent: { label: '财务极佳', summary: '偿债能力强、流动资金充足、资产结构均衡。' },
      good: { label: '财务稳健', summary: '整体资产负债健康，仅有个别结构项可继续优化。' },
      fair: { label: '有待优化', summary: '需重点关注负债比例、应急流动性或资产集中风险。' },
      risk: { label: '风险预警', summary: '建议优先补充应急备用金并压降高息负债。' },
    },
    diagnosticMessages: {
      negative_net_worth: {
        title: '净资产为负（资不抵债）',
        desc: '当前总负债已超过总资产。建议立即停止新增消费负债，盘点现金流优先清偿高息债务。',
      },
      excessive_debt_ratio: {
        title: '资产负债率过高（>70%）',
        desc: '家庭财务杠杆偏高，抗收入波动与利率变化的安全垫较薄，需控制新增借贷并留足应急现金。',
      },
      high_debt_ratio: {
        title: '资产负债率偏高（50%–70%）',
        desc: '负债超过总资产的一半，建议保持至少 6 个月支出的高流动性备付金，量力提前压降高息债务。',
      },
      zero_debt: {
        title: '零负债状态（资产负债率 0%）',
        desc: '无任何月供与利息包袱，家庭现金流自由度高，可稳健推进长期资产配置。',
      },
      high_interest_credit_card: {
        title: '存在信用卡欠款',
        desc: '信用卡循环利息或分期折算年化成本通常较高，建议优先结清后再配置低收益理财。',
      },
      low_liquidity: {
        title: '流动性不足（流动资产不足 3 个月支出）',
        desc: '现金存款与理财投资合计低于 3 个月基本支出，若遇收入中断容易被迫折价变卖资产。',
      },
      cash_below_3m: {
        title: '现金存款不足 3 个月（理财资产可兜底）',
        desc: '广义流动资产已达标，但 T+0 现金存款不足 3 个月支出，建议保留至少 3 个月现金或货币基金。',
      },
      low_liquid_ratio: {
        title: '流动资产占比较低（<10%）',
        desc: '总资产中可快速变现部分不足 10%，突发大额开支时周转空间偏紧。',
      },
      high_real_estate_concentration: {
        title: '房产占比过高（>80%）',
        desc: '超八成资产沉淀在房产中，资产流动性偏弱且易受单一市场周期影响，建议后续增量向金融资产倾斜。',
      },
      moderate_real_estate_concentration: {
        title: '房产占比较高（65%–80%）',
        desc: '房产是当前核心资产，后续家庭结余建议优先配置流动性更强的多元金融资产。',
      },
      healthy_structure: {
        title: '资产负债结构健康',
        desc: '负债水平、应急流动性与房产集中度均处于合理区间，抗风险能力良好。',
      },
    },
    donutTitle: '资产结构占比（环形图）',
    donutCenter: '总资产',
    donutEmpty: '填写资产金额后将展示资产结构占比',
    realEstateShareNote: pct => `其中房产占比 ${pct}%`,
    benchmarkTitle: '按年龄段净资产水平参考对比',
    benchmarkSubtitle: age => `${age} 岁同龄家庭中位数参考区间`,
    peerPositions: {
      above_range: '高于同龄参考区间上限',
      in_range: '处于同龄中位数参考区间内',
      below_range: '低于同龄参考区间下限',
      insolvent: '负净资产（资不抵债）',
    },
    benchmarkMedianRangeLabel: '同龄人中位数参考区间',
    benchmarkMedianMidLabel: '区间参考中位值',
    benchmarkIncomeTargetLabel: '结合年龄与年收入经验参考线',
    benchmarkAgeTableTitle: '各年龄段家庭净资产参考区间对照表',
    colAgeBracket: '年龄段',
    colMedianRange: '同龄中位数参考区间',
    colMedianMid: '参考中位值',
    colIncomeMultiple: '年收入经验倍数',
    badgeYourBracket: '当前所在',
    adviceTitle: '结论与财务规划建议',
    emergencyCardTitle: '1. 紧急备用金是否充足',
    emergencyStatuses: {
      abundant: '充足（≥6 个月）',
      sufficient: '达标（3–6 个月）',
      tight: '现金偏紧（现金<3 个月）',
      insufficient: '不足（<3 个月）',
      unknown: '请填写年收入或月支出',
    },
    emergencyBody: ({ status, liquid, cash, target3m, target6m, gap3m, months }) => {
      if (status === 'unknown') {
        return '填写家庭年收入或月均支出后，可自动判断流动资产是否满足 3–6 个月紧急备用金要求。'
      }
      if (status === 'insufficient') {
        return `当前流动资产（¥${liquid}）仅覆盖约 ${months} 个月支出，低于 3 个月安全底线（¥${target3m}）。建议先暂停高风险投资，优先补足 ¥${gap3m} 至活期/货币基金。`
      }
      if (status === 'tight') {
        return `广义流动资产（¥${liquid}，约 ${months} 个月）已超 3 个月，但纯现金存款（¥${cash}）低于 ¥${target3m}。建议把至少 3 个月开支留在 T+0 现金或货币基金中。`
      }
      if (status === 'sufficient') {
        return `当前流动资产（¥${liquid}，约 ${months} 个月）已满足 3 个月基础备用金（¥${target3m}），可继续稳步攒至 6 个月理想水位（¥${target6m}）。`
      }
      return `当前流动资产（¥${liquid}，约 ${months} 个月）已超过 6 个月应急备用金目标（¥${target6m}），家庭流动性安全垫充足。`
    },
    debtCardTitle: '2. 降低负债率的清偿优先级',
    debtZeroBody: '当前无任何家庭负债，无需承担利息支出，可将全部结余用于应急保障与长期复利积累。',
    debtPriorityTiers: {
      urgent: '第一优先级 · 高息',
      medium: '第二优先级 · 中息',
      low: '第三优先级 · 长期低息',
    },
    debtPriorityNotes: {
      creditCard: '利率/手续费通常最高，建议优先全额结清。',
      otherDebts: '核对实际年化利率，优先压缩高息消费贷或网贷。',
      carLoan: '对应贬值资产，按期归还并避免叠加新车贷。',
      mortgage: '长期低息杠杆可保持正常月供；若总负债率>60%再适度提前还贷。',
    },
    investCardTitle: '3. 可投资资产配置提示',
    investBodyNeedsReserve: (gap3m, target6m) =>
      `由于应急备用金尚未满足 3 个月底线，建议先补齐 ¥${gap3m} 流动性缺口并向 6 个月目标（¥${target6m}）靠拢（以存款、货币基金为主），暂缓加仓高波动权益资产。`,
    investBodyReady: (surplus, growthPct, stablePct, age) =>
      `扣除 6 个月紧急备用金后，可用于中长期配置的流动资产约 ¥${surplus}。结合 ${age} 岁风险承受周期，可参考「${growthPct}% 权益成长类（宽基指数/偏股基金）+ ${stablePct}% 稳健固收类（国债/纯债/定存）」动态再平衡。`,
    disclaimer:
      '隐私与免责声明：所有输入与计算数据仅保存在本地浏览器，不上传至任何服务器；测算结果与同龄净资产参考区间仅供个人财务规划参考，不构成任何投资或信贷建议。',
    fieldNames: {
      cash: '现金存款',
      investments: '理财投资',
      realEstate: '房产市值',
      vehicles: '车辆市值',
      housingFund: '公积金余额',
      otherAssets: '其他资产',
      mortgage: '房贷余额',
      carLoan: '车贷余额',
      creditCard: '信用卡欠款',
      otherDebts: '其他负债',
      annualIncome: '家庭年收入',
      monthlyExpense: '家庭月均支出',
      age: '年龄',
    },
    errors: {
      empty_age: '请输入 18–100 之间的年龄',
      invalid_number: '请输入有效数字',
      negative_value: '金额不能为负数',
      value_too_large: '输入数值过大，超出支持范围',
      age_out_of_range: '年龄需为 18–100 之间的整数',
    },
  }
}

export default function NetWorthCalculator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [rawInput, setRawInput] = useState<NetWorthRawInput>(loadSavedRaw)

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rawInput))
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [rawInput])

  const applyPreset = (preset: NetWorthPreset) => {
    setRawInput(presetToRaw(preset))
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setRawInput({
      assets: {
        cash: '0',
        investments: '0',
        realEstate: '0',
        vehicles: '0',
        housingFund: '0',
        otherAssets: '0',
      },
      liabilities: {
        mortgage: '0',
        carLoan: '0',
        creditCard: '0',
        otherDebts: '0',
      },
      annualIncome: '0',
      monthlyExpense: '',
      age: '35',
    })
  }

  const updateAsset = (key: AssetKey, val: string) => {
    setRawInput(prev => ({ ...prev, assets: { ...prev.assets, [key]: val } }))
  }

  const updateLiability = (key: LiabilityKey, val: string) => {
    setRawInput(prev => ({
      ...prev,
      liabilities: { ...prev.liabilities, [key]: val },
    }))
  }

  const response = useMemo(() => parseAndCalculateNetWorth(rawInput), [rawInput])
  const result = 'result' in response ? response.result : null
  const errorMessage =
    'error' in response
      ? `${ui.fieldNames[response.errorField]}: ${ui.errors[response.error]}`
      : null

  const quickAssetSubtotal = useMemo(
    () =>
      ASSET_KEYS.reduce((sum, key) => {
        const n = Number(rawInput.assets[key].trim() || 0)
        return sum + (Number.isFinite(n) && n > 0 ? n : 0)
      }, 0),
    [rawInput.assets]
  )

  const quickLiabilitySubtotal = useMemo(
    () =>
      LIABILITY_KEYS.reduce((sum, key) => {
        const n = Number(rawInput.liabilities[key].trim() || 0)
        return sum + (Number.isFinite(n) && n > 0 ? n : 0)
      }, 0),
    [rawInput.liabilities]
  )

  const donutSegments = useMemo(() => {
    if (!result || result.totalAssets <= 0) return []
    const radius = 52
    const circumference = 2 * Math.PI * radius
    let offset = 0
    return result.assetBreakdown
      .filter(item => item.amount > 0)
      .map(item => {
        const frac = item.amount / result.totalAssets
        const dash = frac * circumference
        const seg = {
          key: item.key,
          amount: item.amount,
          sharePct: item.sharePct,
          stroke: ASSET_COLORS[item.key].stroke,
          dashArray: `${dash} ${circumference - dash}`,
          dashOffset: -offset,
        }
        offset += dash
        return seg
      })
  }, [result])

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    return [
      `${ui.kpiNetWorth}: ${formatMoney(result.netWorth)}`,
      `${ui.subtotalAssets}: ${formatMoney(result.totalAssets)}`,
      `${ui.subtotalLiabilities}: ${formatMoney(result.totalLiabilities)}`,
      `${ui.kpiDebtRatio}: ${
        result.debtToAssetRatioPct === null
          ? ui.kpiDebtInfinite
          : `${result.debtToAssetRatioPct}%`
      }`,
      `${ui.kpiLiquidRatio}: ${result.liquidAssetsRatioPct}% (${formatMoney(result.liquidAssets)})`,
      `${ui.healthTitle}: ${result.healthScore}${ui.healthScoreUnit} (${ui.healthGrades[result.healthGrade].label})`,
      `${ui.benchmarkTitle} (${result.ageBenchmark.label}): ${ui.peerPositions[result.peerPosition]}`,
    ].join('\n')
  }, [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}
            </span>
            {NET_WORTH_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1.5 text-left rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 hover:border-orange-400 dark:hover:border-orange-500 transition-colors"
                >
                  <div className="text-xs font-medium text-gray-800 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {result && <CopyButton text={copySummaryText} label={ui.copyReport} />}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.resetBtn}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {ui.clearBtn}
            </button>
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Assets */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" />
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.assetsTitle}
                  </h2>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.assetsHint}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                {ui.subtotalAssets}: {formatMoney(quickAssetSubtotal)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ASSET_KEYS.map(key => {
                const info = ui.assetLabels[key]
                const hasError = 'errorField' in response && response.errorField === key
                return (
                  <div key={key}>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      <span className={`w-2 h-2 rounded-full ${ASSET_COLORS[key].dot}`} />
                      {info.name}
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="1000"
                      min="0"
                      value={rawInput.assets[key]}
                      onChange={e => updateAsset(key, e.target.value)}
                      className={`input-field font-mono ${
                        hasError ? 'border-red-500 focus:ring-red-500' : ''
                      }`}
                    />
                    <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                      {info.hint}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right: Liabilities & Household Profile */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-rose-500" />
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.liabilitiesTitle}
                    </h2>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.liabilitiesHint}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  {ui.subtotalLiabilities}: {formatMoney(quickLiabilitySubtotal)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {LIABILITY_KEYS.map(key => {
                  const info = ui.liabilityLabels[key]
                  const hasError = 'errorField' in response && response.errorField === key
                  return (
                    <div key={key}>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        <span className={`w-2 h-2 rounded-full ${LIABILITY_DOTS[key]}`} />
                        {info.name}
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="1000"
                        min="0"
                        value={rawInput.liabilities[key]}
                        onChange={e => updateLiability(key, e.target.value)}
                        className={`input-field font-mono ${
                          hasError ? 'border-red-500 focus:ring-red-500' : ''
                        }`}
                      />
                      <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                        {info.hint}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.profileTitle}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {ui.annualIncomeLabel}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="10000"
                    min="0"
                    value={rawInput.annualIncome}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, annualIncome: e.target.value }))
                    }
                    placeholder={ui.annualIncomePlaceholder}
                    className={`input-field font-mono ${
                      'errorField' in response && response.errorField === 'annualIncome'
                        ? 'border-red-500 focus:ring-red-500'
                        : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {ui.ageLabel}
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    step="1"
                    min="18"
                    max="100"
                    value={rawInput.age}
                    onChange={e => setRawInput(prev => ({ ...prev, age: e.target.value }))}
                    placeholder={ui.agePlaceholder}
                    className={`input-field font-mono ${
                      'errorField' in response && response.errorField === 'age'
                        ? 'border-red-500 focus:ring-red-500'
                        : ''
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {ui.monthlyExpenseLabel}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="500"
                    min="0"
                    value={rawInput.monthlyExpense}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, monthlyExpense: e.target.value }))
                    }
                    placeholder={ui.monthlyExpensePlaceholder}
                    className={`input-field font-mono ${
                      'errorField' in response && response.errorField === 'monthlyExpense'
                        ? 'border-red-500 focus:ring-red-500'
                        : ''
                    }`}
                  />
                </div>
              </div>

              {result && result.isMonthlyExpenseEstimated && result.effectiveMonthlyExpense > 0 && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.monthlyExpenseEstimatedNote(formatMoney(result.effectiveMonthlyExpense))}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {result && (
          <>
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* 1. Net Worth */}
              <div
                className={`rounded-xl border p-4 ${
                  result.isInsolvent
                    ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800/60'
                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiNetWorth}
                  </span>
                  {result.isInsolvent && (
                    <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">
                      {ui.kpiInsolventBadge}
                    </span>
                  )}
                </div>
                <div
                  className={`mt-2 text-2xl font-bold font-mono tracking-tight ${
                    result.isInsolvent
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {formatMoney(result.netWorth)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiNetWorthIncomeSub(result.netWorthToIncomeRatio)}
                </div>
              </div>

              {/* 2. Total Assets & Liabilities */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalAssetsLiab}
                </div>
                <div className="mt-2 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatCompactMoney(result.totalAssets, language)}
                  <span className="text-gray-400 mx-1.5">/</span>
                  <span className="text-rose-600 dark:text-rose-400">
                    {formatCompactMoney(result.totalLiabilities, language)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiAssetsSub(formatMoney(result.totalAssets))}</span>
                  <span>{ui.kpiLiabSub(formatMoney(result.totalLiabilities))}</span>
                </div>
              </div>

              {/* 3. Debt-to-Asset Ratio */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiDebtRatio}
                  </span>
                  {(() => {
                    const r = result.debtToAssetRatioPct
                    const badge =
                      r === null || r > 70
                        ? { text: ui.kpiDebtBadges.danger, cls: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' }
                        : r > 50
                          ? { text: ui.kpiDebtBadges.high, cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300' }
                          : r > 30
                            ? { text: ui.kpiDebtBadges.moderate, cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300' }
                            : r > 0
                              ? { text: ui.kpiDebtBadges.low, cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' }
                              : { text: ui.kpiDebtBadges.zero, cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' }
                    return (
                      <span className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${badge.cls}`}>
                        {badge.text}
                      </span>
                    )
                  })()}
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {result.debtToAssetRatioPct === null
                    ? ui.kpiDebtInfinite
                    : `${result.debtToAssetRatioPct}%`}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {result.debtToIncomeRatio !== null
                    ? `Debt / Income: ${result.debtToIncomeRatio}×`
                    : ui.subtotalLiabilities + ': ' + formatMoney(result.totalLiabilities)}
                </div>
              </div>

              {/* 4. Liquid Assets Ratio */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.kpiLiquidRatio}
                </div>
                <div
                  className={`mt-2 text-2xl font-bold font-mono ${
                    result.emergencyStatus === 'insufficient'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-sky-600 dark:text-sky-400'
                  }`}
                >
                  {result.liquidAssetsRatioPct}%
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiLiquidSub(
                    formatCompactMoney(result.liquidAssets, language),
                    result.liquidCoverageMonths
                  )}
                </div>
              </div>
            </div>

            {/* Financial Health Score & Diagnostics */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-mono border ${
                      result.healthGrade === 'excellent'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                        : result.healthGrade === 'good'
                          ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300'
                          : result.healthGrade === 'fair'
                            ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300'
                            : 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300'
                    }`}
                  >
                    <span className="text-xl font-bold leading-none">{result.healthScore}</span>
                    <span className="text-[10px] opacity-80">{ui.healthScoreUnit}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-orange-500" />
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.healthTitle}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                          result.healthGrade === 'excellent'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                            : result.healthGrade === 'good'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                              : result.healthGrade === 'fair'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                        }`}
                      >
                        {ui.healthGrades[result.healthGrade].label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.healthGrades[result.healthGrade].summary}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.diagnostics.map(item => {
                  const copy = ui.diagnosticMessages[item.code]
                  const cls =
                    item.severity === 'danger'
                      ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-200'
                      : item.severity === 'warning'
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200'
                        : item.severity === 'success'
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                          : 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60 text-blue-800 dark:text-blue-200'
                  return (
                    <div key={item.code} className={`rounded-lg border p-3 flex items-start gap-2.5 ${cls}`}>
                      {item.severity === 'danger' || item.severity === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      ) : item.severity === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      ) : (
                        <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">{copy.title}</div>
                        <p className="mt-0.5 text-[11px] opacity-90 leading-relaxed">{copy.desc}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Charts Row: Asset Structure Donut + Age-Group Peer Benchmark */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Asset Structure Donut */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PieChart className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.donutTitle}
                    </h3>
                  </div>
                  {result.totalAssets > 0 && (
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.realEstateShareNote(result.realEstateRatioPct)}
                    </span>
                  )}
                </div>

                {result.totalAssets <= 0 ? (
                  <div className="py-10 text-center text-xs text-gray-400 dark:text-gray-500">
                    {ui.donutEmpty}
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
                    <div className="relative w-36 h-36 flex-shrink-0">
                      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                        <circle
                          cx="70"
                          cy="70"
                          r="52"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="16"
                          className="text-gray-100 dark:text-gray-800"
                        />
                        {donutSegments.map(seg => (
                          <circle
                            key={seg.key}
                            cx="70"
                            cy="70"
                            r="52"
                            fill="none"
                            stroke={seg.stroke}
                            strokeWidth="16"
                            strokeDasharray={seg.dashArray}
                            strokeDashoffset={seg.dashOffset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <span className="text-[10px] text-gray-500 dark:text-gray-400">
                          {ui.donutCenter}
                        </span>
                        <span className="text-xs font-bold font-mono text-gray-900 dark:text-gray-100">
                          {formatCompactMoney(result.totalAssets, language)}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      {result.assetBreakdown.map(item => (
                        <div key={item.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1.5 text-gray-700 dark:text-gray-300 truncate">
                              <span
                                className={`w-2 h-2 rounded-full flex-shrink-0 ${ASSET_COLORS[item.key].dot}`}
                              />
                              {ui.assetLabels[item.key].name}
                            </span>
                            <span className="font-mono text-gray-600 dark:text-gray-400 ml-2">
                              {formatCompactMoney(item.amount, language)} · {item.sharePct}%
                            </span>
                          </div>
                          <div className="w-full h-1 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${ASSET_COLORS[item.key].bar}`}
                              style={{ width: `${item.sharePct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Age-Group Peer Benchmark */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-orange-500" />
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.benchmarkTitle}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.benchmarkSubtitle(result.ageBenchmark.label)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                      result.peerPosition === 'above_range'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                        : result.peerPosition === 'in_range'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                          : result.peerPosition === 'below_range'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                    }`}
                  >
                    {ui.peerPositions[result.peerPosition]}
                  </span>
                </div>

                {/* Benchmark Metrics + Progress Gauge */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.benchmarkMedianRangeLabel}
                    </div>
                    <div className="mt-1 text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatCompactMoney(result.ageBenchmark.medianLow, language)} –{' '}
                      {formatCompactMoney(result.ageBenchmark.medianHigh, language)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.benchmarkMedianMidLabel}
                    </div>
                    <div className="mt-1 text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatCompactMoney(result.ageBenchmark.medianMid, language)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.benchmarkIncomeTargetLabel}
                    </div>
                    <div className="mt-1 text-sm font-bold font-mono text-gray-900 dark:text-gray-100">
                      {result.annualIncome > 0
                        ? formatCompactMoney(result.incomeAdjustedTarget, language)
                        : '—'}
                    </div>
                  </div>
                </div>

                {/* Visual Range Bar */}
                <div className="space-y-1.5">
                  <div className="relative h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                    <div
                      className="absolute inset-y-0 bg-blue-100 dark:bg-blue-900/40"
                      style={{ left: '30%', width: '50%' }}
                    />
                    <div
                      className={`h-full rounded-full transition-all ${
                        result.isInsolvent ? 'bg-red-500' : 'bg-orange-500'
                      }`}
                      style={{ width: `${result.benchmarkBarPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-gray-400">
                    <span>0</span>
                    <span>{formatCompactMoney(result.ageBenchmark.medianLow, language)}</span>
                    <span>{formatCompactMoney(result.ageBenchmark.medianMid, language)}</span>
                    <span>{formatCompactMoney(result.ageBenchmark.medianHigh, language)}</span>
                  </div>
                </div>

                {/* Age Bracket Reference Table */}
                <div className="overflow-x-auto pt-1">
                  <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {ui.benchmarkAgeTableTitle}
                  </div>
                  <table className="w-full text-[11px] text-left">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-1.5 px-2 font-medium">{ui.colAgeBracket}</th>
                        <th className="py-1.5 px-2 font-medium text-right">{ui.colMedianRange}</th>
                        <th className="py-1.5 px-2 font-medium text-right">{ui.colMedianMid}</th>
                        <th className="py-1.5 px-2 font-medium text-right">{ui.colIncomeMultiple}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {AGE_BENCHMARKS.map(b => {
                        const isCurrent = b.id === result.ageBenchmark.id
                        return (
                          <tr
                            key={b.id}
                            className={
                              isCurrent
                                ? 'bg-orange-50/70 dark:bg-orange-950/30 font-semibold text-gray-900 dark:text-gray-100'
                                : 'text-gray-600 dark:text-gray-400'
                            }
                          >
                            <td className="py-1.5 px-2">
                              <span className="inline-flex items-center gap-1.5">
                                {b.label}
                                {isCurrent && (
                                  <span className="px-1.5 py-0.5 text-[9px] rounded bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300">
                                    {ui.badgeYourBracket}
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono">
                              {formatCompactMoney(b.medianLow, language)} –{' '}
                              {formatCompactMoney(b.medianHigh, language)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono">
                              {formatCompactMoney(b.medianMid, language)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono">
                              {b.incomeMultiplier}×
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Conclusions & Actionable Recommendations */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.adviceTitle}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Emergency Reserve */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.emergencyCardTitle}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${
                        result.emergencyStatus === 'abundant' ||
                        result.emergencyStatus === 'sufficient'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                          : result.emergencyStatus === 'insufficient'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                      }`}
                    >
                      {ui.emergencyStatuses[result.emergencyStatus]}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                    {ui.emergencyBody({
                      status: result.emergencyStatus,
                      liquid: formatMoney(result.liquidAssets),
                      cash: formatMoney(result.assets.cash),
                      target3m: formatMoney(result.emergencyTarget3M),
                      target6m: formatMoney(result.emergencyTarget6M),
                      gap3m: formatMoney(result.emergencyGap3M),
                      months: result.liquidCoverageMonths,
                    })}
                  </p>
                </div>

                {/* 2. Debt Reduction Priority */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-3.5 h-3.5 text-rose-500" />
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.debtCardTitle}
                    </span>
                  </div>
                  {result.debtPayoffPriorities.length === 0 ? (
                    <p className="text-xs leading-relaxed text-emerald-700 dark:text-emerald-300">
                      {ui.debtZeroBody}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {result.debtPayoffPriorities.map(item => (
                        <li key={item.key} className="text-xs space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-gray-800 dark:text-gray-200">
                              {ui.liabilityLabels[item.key].name} (
                              {formatCompactMoney(item.amount, language)})
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] rounded ${
                                item.tier === 'urgent'
                                  ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                                  : item.tier === 'medium'
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                                    : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                              }`}
                            >
                              {ui.debtPriorityTiers[item.tier]}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.debtPriorityNotes[item.key]}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* 3. Investable Asset Allocation */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.investCardTitle}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                    {result.emergencyStatus === 'insufficient'
                      ? ui.investBodyNeedsReserve(
                          formatMoney(result.emergencyGap3M),
                          formatMoney(result.emergencyTarget6M)
                        )
                      : ui.investBodyReady(
                          formatMoney(result.investableSurplusAbove6M),
                          result.growthAllocationPct,
                          result.stableAllocationPct,
                          result.age
                        )}
                  </p>
                </div>
              </div>
            </div>

            {/* Privacy & Reference Disclaimer */}
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.disclaimer}
            </p>
          </>
        )}
      </div>
    </ToolPage>
  )
}
