import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  ACCIDENT_FACTORS,
  BRAND_TIER_THREE_YEAR_RETENTION,
  CONDITION_FACTORS,
  MAX_AGE_YEARS,
  MAX_MILEAGE_WAN_KM,
  MAX_ORIGINAL_PRICE_YUAN,
  calculateUsedCarValue,
  type AccidentRecord,
  type AmountUnit,
  type BrandRetentionTier,
  type UsedCarErrorCode,
  type VehicleCondition,
  type YearlyResidualPoint,
} from '../../lib/usedCarValueEstimator'
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Gauge,
  Info,
  LineChart,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingDown,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  unit: AmountUnit
  price: string
  brandTier: BrandRetentionTier
  customRetention: string
  age: string
  mileage: string
  condition: VehicleCondition
  accident: AccidentRecord
  label: Record<Language, string>
}

const DEFAULT_PRESET: ScenarioPreset = {
  id: 'high-3y-5w',
  unit: 'wan',
  price: '20',
  brandTier: 'high',
  customRetention: '70',
  age: '3',
  mileage: '5',
  condition: 'good',
  accident: 'none',
  label: {
    'zh-CN': '3年5万km 高保值日系',
    'en-US': '3yr 50k km High Retention',
    'ja-JP': '3年 5万km 高リセール',
  },
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  DEFAULT_PRESET,
  {
    id: 'german-3y',
    unit: 'wan',
    price: '30',
    brandTier: 'mid_german',
    customRetention: '62',
    age: '3',
    mileage: '4.5',
    condition: 'good',
    accident: 'none',
    label: {
      'zh-CN': '3年4.5万km 德系中档',
      'en-US': '3yr 45k km German Mid',
      'ja-JP': '3年 4.5万km ドイツ系',
    },
  },
  {
    id: 'old-10y',
    unit: 'wan',
    price: '15',
    brandTier: 'mass_domestic',
    customRetention: '55',
    age: '10',
    mileage: '15',
    condition: 'fair',
    accident: 'none',
    label: {
      'zh-CN': '10年15万km 老车参考',
      'en-US': '10yr 150k km Older Car',
      'ja-JP': '10年 15万km 経年車',
    },
  },
  {
    id: 'near-new-0y',
    unit: 'wan',
    price: '20',
    brandTier: 'high',
    customRetention: '70',
    age: '0',
    mileage: '0.3',
    condition: 'excellent',
    accident: 'none',
    label: {
      'zh-CN': '0年准新车 (3000km)',
      'en-US': '0yr Near-New (3k km)',
      'ja-JP': '0年 ほぼ新車 (3000km)',
    },
  },
  {
    id: 'major-accident',
    unit: 'wan',
    price: '25',
    brandTier: 'mid_german',
    customRetention: '62',
    age: '4',
    mileage: '6',
    condition: 'fair',
    accident: 'major',
    label: {
      'zh-CN': '4年 大事故扣减示例',
      'en-US': '4yr Major Accident Impact',
      'ja-JP': '4年 修復歴あり試算',
    },
  },
]

const PRICE_CHIPS_WAN = ['10', '15', '20', '30', '50']
const AGE_CHIPS = ['0', '1', '3', '5', '8', '10']
const MILEAGE_CHIPS = ['0', '1', '3', '5', '10', '15']

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatWan(valueYuan: number): string {
  return (valueYuan / 10_000).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function scalePriceInput(raw: string, factor: number): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return raw
  const scaled = num * factor
  return Number.isInteger(scaled) ? String(scaled) : String(Number(scaled.toFixed(6)))
}

interface UiCopy {
  presetsTitle: string
  copyResult: string
  resetBtn: string
  clearBtn: string
  vehicleCardTitle: string
  unitLabel: string
  unitWan: string
  unitYuan: string
  priceLabel: (unit: AmountUnit) => string
  pricePlaceholder: (unit: AmountUnit) => string
  brandTierLabel: string
  brandTiers: Record<
    BrandRetentionTier,
    { title: string; examples: string; badge: string }
  >
  customRetentionLabel: string
  customRetentionHint: string
  ageLabel: string
  ageUnit: string
  mileageLabel: string
  mileageUnit: string
  mileageHint: (expectedWan: number) => string
  conditionLabel: string
  conditions: Record<VehicleCondition, { title: string; hint: string }>
  accidentLabel: string
  accidents: Record<AccidentRecord, { title: string; hint: string }>
  validationTitle: string
  errors: Record<UsedCarErrorCode, string>
  conclusionTitle: string
  advicePrimeTitle: string
  advicePrimeBody: (retention: number, threshold: number, nextDropWan: string) => string
  adviceKeepTitle: string
  adviceKeepBody: (retention: number, threshold: number, nextDropWan: string) => string
  adviceSellTitle: string
  adviceSellBody: (retention: number, threshold: number) => string
  adviceMajorAccidentNote: string
  adviceNearNewNote: string
  kpiEstimatedValue: string
  kpiEstimatedSub: (wanStr: string) => string
  kpiRetentionRate: string
  kpiRetentionSub: (ageF: number, mileF: number, condF: number, accF: number) => string
  kpiCumulativeDep: string
  kpiCumulativeSub: (origWan: string) => string
  kpiAnnualDep: string
  kpiAnnualSubZeroAge: string
  kpiAnnualSubYears: (years: number, nextDropWan: string) => string
  conditionRangeTitle: string
  conditionRangeSub: (minWan: string, maxWan: string) => string
  currentTag: string
  chartTitle: string
  chartSubtitle: string
  chartLegendStandard: string
  chartLegendProjected: string
  chartLegendThreshold: string
  chartLegendCurrent: (age: number) => string
  chartYAxisLabel: string
  chartYearTick: (y: number) => string
  tableTitle: string
  tableShowAll: string
  tableCollapse: string
  colYear: string
  colStandardVal: string
  colStandardRate: string
  colProjectedVal: string
  colProjectedRate: string
  colCumulativeDep: string
  disclaimerTitle: string
  disclaimerBullets: string[]
  yuanUnit: string
  wanYuanUnit: string
  yuanPerYear: string
  copySummary: {
    header: string
    priceLine: (origWan: string, tierTitle: string, age: number, mileage: number) => string
    condAccLine: (cond: string, acc: string) => string
    valueLine: (valYuan: string, valWan: string, rate: number) => string
    depLine: (cumWan: string, annualYuan: string) => string
    rangeLine: (minWan: string, maxWan: string) => string
    note: string
  }
}

function getUiCopy(language: Language): UiCopy {
  if (language === 'en-US') {
    return {
      presetsTitle: 'Quick Scenario Presets',
      copyResult: 'Copy Result',
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      vehicleCardTitle: 'Vehicle & Usage Parameters',
      unitLabel: 'Price Unit',
      unitWan: '10k CNY',
      unitYuan: 'CNY',
      priceLabel: unit =>
        unit === 'wan' ? 'Original MSRP / Purchase Price (×10,000 CNY)' : 'Original MSRP / Purchase Price (CNY)',
      pricePlaceholder: unit => (unit === 'wan' ? '20' : '200000'),
      brandTierLabel: 'Brand Retention Tier (3-Year Reference)',
      brandTiers: {
        high: {
          title: 'High Retention (Toyota / Honda / Lexus)',
          examples: 'Strong resale demand & slower depreciation',
          badge: '3Y ~70%',
        },
        mid_german: {
          title: 'Mid Tier (VW / BMW / Mercedes / Audi)',
          examples: 'Mainstream German & joint-venture brands',
          badge: '3Y ~62%',
        },
        mass_domestic: {
          title: 'Standard Tier (US / Korean / Domestic)',
          examples: 'General ICE & mainstream domestic models',
          badge: '3Y ~55%',
        },
        ev_fast: {
          title: 'EV / New Energy Reference',
          examples: 'Faster tech iteration & battery aging factor',
          badge: '3Y ~48%',
        },
        custom: {
          title: 'Custom 3-Year Retention',
          examples: 'Enter your own 3-year retention benchmark',
          badge: 'Custom',
        },
      },
      customRetentionLabel: 'Custom 3-Year Retention Rate (%)',
      customRetentionHint: 'Range: 20% – 95%',
      ageLabel: 'Vehicle Age',
      ageUnit: 'years',
      mileageLabel: 'Total Mileage',
      mileageUnit: '×10,000 km',
      mileageHint: exp => `Typical pace (~15k km/yr): ${exp} ×10k km`,
      conditionLabel: 'Vehicle Condition',
      conditions: {
        excellent: { title: 'Excellent', hint: 'Mint / near-new wear (100%)' },
        good: { title: 'Good', hint: 'Normal wear, well maintained (95%)' },
        fair: { title: 'Fair', hint: 'Visible wear / reconditioning needed (87%)' },
        poor: { title: 'Poor', hint: 'Heavy wear / mechanical repair needed (75%)' },
      },
      accidentLabel: 'Accident History',
      accidents: {
        none: { title: 'No Accident', hint: 'Original structure & clean record (100%)' },
        minor: { title: 'Minor Accident', hint: 'Cosmetic repaint / panel replacement (90%)' },
        major: { title: 'Major Accident', hint: 'Structural / airbag / flood damage (68%)' },
      },
      validationTitle: 'Please check your inputs',
      errors: {
        empty_price: 'Please enter the original MSRP or purchase price.',
        invalid_price: 'Original price must be a valid number.',
        price_out_of_range: `Original price must be > 0 and ≤ ${(MAX_ORIGINAL_PRICE_YUAN / 10_000).toLocaleString('en-US')} ×10k CNY.`,
        empty_custom_retention: 'Please enter a custom 3-year retention percentage.',
        invalid_custom_retention: 'Custom 3-year retention must be a valid number.',
        custom_retention_out_of_range: 'Custom 3-year retention must be between 20% and 95%.',
        empty_age: 'Please enter vehicle age (0 for near-new).',
        invalid_age: 'Vehicle age must be a valid number.',
        age_out_of_range: `Vehicle age must be between 0 and ${MAX_AGE_YEARS} years.`,
        empty_mileage: 'Please enter total mileage (0 if unused).',
        invalid_mileage: 'Mileage must be a valid number.',
        mileage_out_of_range: `Mileage must be between 0 and ${MAX_MILEAGE_WAN_KM} ×10k km.`,
      },
      conclusionTitle: 'Resale Timing & Valuation Advice',
      advicePrimeTitle: 'Prime Resale Window (High Residual Value)',
      advicePrimeBody: (ret, threshold, nextDrop) =>
        `Current retention is ${ret.toFixed(1)}%, where market demand and resale liquidity are strong. If you plan to upgrade soon, selling now recovers a high share of value. Otherwise, keeping it 1–2 more years adds ~${nextDrop} ×10k CNY in next-year depreciation. Consider selling before retention drops below ${threshold}%.`,
      adviceKeepTitle: 'Better Value to Keep Driving',
      adviceKeepBody: (ret, threshold, nextDrop) =>
        `With ${ret.toFixed(1)}% retention, the steepest early depreciation has passed (next-year drop is ~${nextDrop} ×10k CNY). Keeping the car for another few years lowers your annualized ownership cost unless you need a replacement. Re-evaluate selling once retention nears ${threshold}% or maintenance spikes.`,
      adviceSellTitle: 'Low Residual Stage: Sell Soon or Drive to End-of-Life',
      adviceSellBody: (ret, threshold) =>
        `Retention is ${ret.toFixed(1)}% (below the ${threshold}% reference threshold). Annual dollar depreciation is now modest, so either sell promptly while it remains easy to transfer, or keep it as a low-cost daily commuter if mechanical reliability is solid.`,
      adviceMajorAccidentNote:
        'Major accident history sharply reduces market liquidity (~32% valuation deduction). Expect stricter buyer inspection and transparent disclosure.',
      adviceNearNewNote:
        'Near-new vehicle (≤ 0.5 yr & ≤ 5,000 km): actual dealer trade-in quotes typically still discount registration tax and first-owner transfer.',
      kpiEstimatedValue: 'Estimated Residual Value',
      kpiEstimatedSub: wan => `≈ ${wan} ×10,000 CNY`,
      kpiRetentionRate: 'Residual Retention Rate',
      kpiRetentionSub: (a, m, c, acc) =>
        `Age ${a}% × Mile ${m}% × Cond ${c}% × Acc ${acc}%`,
      kpiCumulativeDep: 'Cumulative Depreciation',
      kpiCumulativeSub: orig => `From original ${orig} ×10k CNY`,
      kpiAnnualDep: 'Annual Avg Depreciation',
      kpiAnnualSubZeroAge: '0 years elapsed (near-new reference)',
      kpiAnnualSubYears: (yrs, nextDrop) =>
        `Over ${yrs} yr · Next 1 yr est. -${nextDrop} ×10k`,
      conditionRangeTitle: 'Estimated Value Range Across Conditions',
      conditionRangeSub: (minW, maxW) => `Range: ${minW} – ${maxW} ×10,000 CNY`,
      currentTag: 'Selected',
      chartTitle: 'Residual Value Curve (Year 0 – Year N)',
      chartSubtitle: 'Projected vehicle curve vs. brand standard depreciation curve (40% threshold shown)',
      chartLegendStandard: 'Brand Standard (Good)',
      chartLegendProjected: 'Current Profile Projected',
      chartLegendThreshold: '40% Sell Threshold',
      chartLegendCurrent: age => `Current (${age} yr)`,
      chartYAxisLabel: 'Value (×10,000 CNY)',
      chartYearTick: y => `Y${y}`,
      tableTitle: 'Year-by-Year Residual Value Schedule',
      tableShowAll: 'Show All Years',
      tableCollapse: 'Collapse',
      colYear: 'Year',
      colStandardVal: 'Brand Standard Value',
      colStandardRate: 'Standard Rate',
      colProjectedVal: 'Projected Value',
      colProjectedRate: 'Projected Rate',
      colCumulativeDep: 'Cumulative Depreciation',
      disclaimerTitle: 'Model Reference & Disclaimer',
      disclaimerBullets: [
        'Estimates are derived from a parametric depreciation curve, brand retention tiers, mileage pace (15,000 km/yr benchmark), condition, and accident factors.',
        'Actual transaction prices depend on trim level, regional demand, service history, on-site inspection, and real-time market quotes.',
        'Results are for reference only and do not constitute an official appraisal or binding purchase offer.',
      ],
      yuanUnit: 'CNY',
      wanYuanUnit: '×10k CNY',
      yuanPerYear: 'CNY/yr',
      copySummary: {
        header: 'Used Car Residual Value Estimate (DevToolBox)',
        priceLine: (orig, tier, age, mile) =>
          `Original: ${orig} ×10k CNY | ${tier} | Age: ${age} yr | Mileage: ${mile} ×10k km`,
        condAccLine: (cond, acc) => `Condition: ${cond} | Accident: ${acc}`,
        valueLine: (valY, valW, rate) =>
          `Estimated Value: ${valY} CNY (${valW} ×10k) | Retention: ${rate}%`,
        depLine: (cumW, annY) =>
          `Cumulative Depreciation: ${cumW} ×10k CNY | Annual Avg: ${annY} CNY/yr`,
        rangeLine: (minW, maxW) => `Condition Range: ${minW} – ${maxW} ×10k CNY`,
        note: 'Note: Based on depreciation model & brand retention reference; actual price depends on inspection & market.',
      },
    }
  }

  if (language === 'ja-JP') {
    return {
      presetsTitle: 'クイック試算プリセット',
      copyResult: '結果をコピー',
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      vehicleCardTitle: '車両・使用状況パラメータ',
      unitLabel: '価格単位',
      unitWan: '万元',
      unitYuan: '元',
      priceLabel: unit => (unit === 'wan' ? '新車価格 / 購入価格（万元）' : '新車価格 / 購入価格（元）'),
      pricePlaceholder: unit => (unit === 'wan' ? '20' : '200000'),
      brandTierLabel: 'ブランドリセール区分（3年参考残価率）',
      brandTiers: {
        high: {
          title: '高リセール（トヨタ / ホンダ / レクサス等）',
          examples: '中古需要が高く値落ちが緩やか',
          badge: '3年 ~70%',
        },
        mid_german: {
          title: '中位（VW / BMW / ベンツ / アウディ等）',
          examples: 'ドイツ車・主流合弁ブランド参考',
          badge: '3年 ~62%',
        },
        mass_domestic: {
          title: '標準（米国系 / 韓国系 / 主流国産車）',
          examples: '一般ガソリン車・主流モデル参考',
          badge: '3年 ~55%',
        },
        ev_fast: {
          title: 'EV・新エネルギー車参考',
          examples: '技術更新とバッテリー劣化を織り込み',
          badge: '3年 ~48%',
        },
        custom: {
          title: 'カスタム 3年残価率',
          examples: '任意の3年参考残価率を指定',
          badge: '任意設定',
        },
      },
      customRetentionLabel: 'カスタム3年残価率（%）',
      customRetentionHint: '入力範囲：20% – 95%',
      ageLabel: '車齢（経過年数）',
      ageUnit: '年',
      mileageLabel: '走行距離',
      mileageUnit: '万km',
      mileageHint: exp => `標準走行ペース（年1.5万km）：${exp} 万km`,
      conditionLabel: '車両状態（コンディション）',
      conditions: {
        excellent: { title: '極上（優秀）', hint: '新車同様・傷みごく少（100%）' },
        good: { title: '良好', hint: '通常使用・整備良好（95%）' },
        fair: { title: '一般', hint: '使用感あり・軽整備要（87%）' },
        poor: { title: '要整備（低）', hint: '劣化大・修理費用要（75%）' },
      },
      accidentLabel: '修復歴・事故歴',
      accidents: {
        none: { title: '事故なし', hint: '骨格損傷なし・記録良好（100%）' },
        minor: { title: '軽微な接触', hint: '板金塗装・外装部品交換（90%）' },
        major: { title: '修復歴あり（大事故）', hint: '骨格損傷・エアバッグ・冠水等（68%）' },
      },
      validationTitle: '入力内容をご確認ください',
      errors: {
        empty_price: '新車価格または購入価格を入力してください。',
        invalid_price: '価格は有効な数値で入力してください。',
        price_out_of_range: `価格は 0 より大きく ${(MAX_ORIGINAL_PRICE_YUAN / 10_000).toLocaleString('en-US')} 万元以下にしてください。`,
        empty_custom_retention: 'カスタム3年残価率を入力してください。',
        invalid_custom_retention: 'カスタム3年残価率は数値で入力してください。',
        custom_retention_out_of_range: 'カスタム3年残価率は 20%〜95% の範囲で入力してください。',
        empty_age: '車齢を入力してください（新車同様は 0）。',
        invalid_age: '車齢は有効な数値で入力してください。',
        age_out_of_range: `車齢は 0〜${MAX_AGE_YEARS} 年の範囲で入力してください。`,
        empty_mileage: '走行距離を入力してください（未走行は 0）。',
        invalid_mileage: '走行距離は有効な数値で入力してください。',
        mileage_out_of_range: `走行距離は 0〜${MAX_MILEAGE_WAN_KM} 万km の範囲で入力してください。`,
      },
      conclusionTitle: '売却タイミング・評価アドバイス',
      advicePrimeTitle: '高リセール期（今売ると回収率が高い）',
      advicePrimeBody: (ret, threshold, nextDrop) =>
        `現在の残価率は ${ret.toFixed(1)}% と高く、中古市場での需要が旺盛な時期です。乗り換え予定があるなら今手放すのが有利です。継続保有する場合、今後1年の予想値落ちは約 ${nextDrop} 万元です。目安として残価率 ${threshold}% を下回る前の売却検討がおすすめです。`,
      adviceKeepTitle: '乗り続けが割安な安定期',
      adviceKeepBody: (ret, threshold, nextDrop) =>
        `残価率は ${ret.toFixed(1)}% で初期の急落は一巡し、今後1年の値落ちは約 ${nextDrop} 万元と緩やかです。急ぎの買い替え理由がなければあと数年乗り続ける方が年間償却コストを抑えられます。残価率 ${threshold}% 前後や整備費増加時に再検討してください。`,
      adviceSellTitle: '低残価ステージ（早めの売却または乗り潰し推奨）',
      adviceSellBody: (ret, threshold) =>
        `残価率が ${ret.toFixed(1)}%（目安 ${threshold}% 未満）まで低下しています。年間の値落ち額自体は小さいため、故障リスクが増える前に売却するか、機関状態が良ければ実用車として最後まで乗り潰すのが合理的です。`,
      adviceMajorAccidentNote:
        '修復歴あり（大事故）は査定減額（約32%減）に加え流通性も低下するため、現車査定と履歴の正確な開示が重要です。',
      adviceNearNewNote:
        '新古車・登録間もない車両（0.5年以下かつ0.5万km以下）は、実市場では諸費用・名義変更分の値引きも査定に影響します。',
      kpiEstimatedValue: '推定残価（現在価値）',
      kpiEstimatedSub: wan => `約 ${wan} 万元`,
      kpiRetentionRate: '総合残価率',
      kpiRetentionSub: (a, m, c, acc) =>
        `年数 ${a}% × 距離 ${m}% × 状態 ${c}% × 事故 ${acc}%`,
      kpiCumulativeDep: '累計値落ち額',
      kpiCumulativeSub: orig => `新車価格 ${orig} 万元から`,
      kpiAnnualDep: '年平均値落ち額',
      kpiAnnualSubZeroAge: '経過年数 0 年（新車同様）',
      kpiAnnualSubYears: (yrs, nextDrop) =>
        `${yrs} 年平均 · 今後1年予想 -${nextDrop} 万元`,
      conditionRangeTitle: '車両状態別の推定残価レンジ',
      conditionRangeSub: (minW, maxW) => `評価レンジ：${minW} 〜 ${maxW} 万元`,
      currentTag: '選択中',
      chartTitle: '年別残価推移カーブ（0〜N年目）',
      chartSubtitle: 'ブランド標準カーブと現在の車両条件による推移（破線 40% は売却検討ライン）',
      chartLegendStandard: 'ブランド標準（良好）',
      chartLegendProjected: '現在条件の推移予測',
      chartLegendThreshold: '40% 売却目安ライン',
      chartLegendCurrent: age => `現在 (${age}年目)`,
      chartYAxisLabel: '残価（万元）',
      chartYearTick: y => `${y}年`,
      tableTitle: '年別残価・償却スケジュール表',
      tableShowAll: '全期間を表示',
      tableCollapse: '折りたたむ',
      colYear: '経過年',
      colStandardVal: 'ブランド標準残価',
      colStandardRate: '標準残価率',
      colProjectedVal: '条件反映残価',
      colProjectedRate: '反映残価率',
      colCumulativeDep: '累計値落ち額',
      disclaimerTitle: '推算モデルと免責事項',
      disclaimerBullets: [
        '本ツールは減価償却モデル、ブランド別残価区分、走行距離係数（年1.5万km基準）、状態・事故係数に基づく参考試算です。',
        '実際の成約価格はグレード・地域需要・整備記録・実車査定および市場相場によって大きく変動します。',
        '試算結果は参考用であり、公式査定額や買取保証を示すものではありません。',
      ],
      yuanUnit: '元',
      wanYuanUnit: '万元',
      yuanPerYear: '元/年',
      copySummary: {
        header: '中古車残価見積もり結果（DevToolBox）',
        priceLine: (orig, tier, age, mile) =>
          `新車価格: ${orig} 万元 | ${tier} | 車齢: ${age} 年 | 走行距離: ${mile} 万km`,
        condAccLine: (cond, acc) => `車両状態: ${cond} | 事故歴: ${acc}`,
        valueLine: (valY, valW, rate) =>
          `推定残価: ${valY} 元（${valW} 万元）| 残価率: ${rate}%`,
        depLine: (cumW, annY) =>
          `累計値落ち: ${cumW} 万元 | 年平均値落ち: ${annY} 元/年`,
        rangeLine: (minW, maxW) => `状態別レンジ: ${minW} 〜 ${maxW} 万元`,
        note: '※減価償却モデルと参考残価率に基づく試算であり、実価格は現車査定と市場相場に準じます。',
      },
    }
  }

  // zh-CN
  return {
    presetsTitle: '快捷场景预设',
    copyResult: '复制结果',
    resetBtn: '重置预设',
    clearBtn: '清空',
    vehicleCardTitle: '车辆与使用参数',
    unitLabel: '价格单位',
    unitWan: '万元',
    unitYuan: '元',
    priceLabel: unit => (unit === 'wan' ? '新车指导价 / 购车价（万元）' : '新车指导价 / 购车价（元）'),
    pricePlaceholder: unit => (unit === 'wan' ? '20' : '200000'),
    brandTierLabel: '品牌保值率档位（3年参考保值率）',
    brandTiers: {
      high: {
        title: '高保值（丰田 / 本田 / 雷克萨斯等）',
        examples: '日系主力保值品牌参考，流通需求高',
        badge: '3年 ~70%',
      },
      mid_german: {
        title: '中档（大众 / 宝马 / 奔驰 / 奥迪等）',
        examples: '德系及主流合资品牌参考',
        badge: '3年 ~62%',
      },
      mass_domestic: {
        title: '标准（美系 / 韩系 / 主流国产参考）',
        examples: '别克、福特、主流自主品牌参考',
        badge: '3年 ~55%',
      },
      ev_fast: {
        title: '纯电 / 新能源参考',
        examples: '迭代较快且含电池衰减折价参考',
        badge: '3年 ~48%',
      },
      custom: {
        title: '自定义 3 年保值率',
        examples: '手动指定该车型的 3 年参考保值率',
        badge: '自定义',
      },
    },
    customRetentionLabel: '自定义 3 年保值率（%）',
    customRetentionHint: '有效范围：20% – 95%',
    ageLabel: '车龄',
    ageUnit: '年',
    mileageLabel: '行驶里程',
    mileageUnit: '万公里',
    mileageHint: exp => `参考标准里程（年均 1.5 万公里）：约 ${exp} 万公里`,
    conditionLabel: '车况评级',
    conditions: {
      excellent: { title: '优秀', hint: '准新成色，无明显磨损（100%）' },
      good: { title: '良好', hint: '正常使用痕迹，保养规范（95%）' },
      fair: { title: '一般', hint: '存在磨损或需小额整备（87%）' },
      poor: { title: '较差', hint: '老化明显或需较大维修（75%）' },
    },
    accidentLabel: '事故记录',
    accidents: {
      none: { title: '无事故', hint: '原版车况，无结构损伤（100%）' },
      minor: { title: '小事故', hint: '局部钣金喷漆或外覆盖件更换（90%）' },
      major: { title: '大事故', hint: '结构件损伤 / 气囊弹出 / 泡水火烧（68%）' },
    },
    validationTitle: '请检查输入参数',
    errors: {
      empty_price: '请输入新车指导价或购车价。',
      invalid_price: '购车价必须是有效数字。',
      price_out_of_range: `购车价需大于 0 且不超过 ${(MAX_ORIGINAL_PRICE_YUAN / 10_000).toLocaleString('en-US')} 万元。`,
      empty_custom_retention: '请输入自定义 3 年保值率。',
      invalid_custom_retention: '自定义 3 年保值率必须是有效数字。',
      custom_retention_out_of_range: '自定义 3 年保值率需在 20% 到 95% 之间。',
      empty_age: '请输入车龄（准新车可填 0）。',
      invalid_age: '车龄必须是有效数字。',
      age_out_of_range: `车龄需在 0 到 ${MAX_AGE_YEARS} 年之间。`,
      empty_mileage: '请输入行驶里程（未行驶可填 0）。',
      invalid_mileage: '行驶里程必须是有效数字。',
      mileage_out_of_range: `行驶里程需在 0 到 ${MAX_MILEAGE_WAN_KM} 万公里之间。`,
    },
    conclusionTitle: '买卖时机与残值建议',
    advicePrimeTitle: '保值黄金期：当前出手回血比例高',
    advicePrimeBody: (ret, threshold, nextDrop) =>
      `当前残值率约 ${ret.toFixed(1)}%，仍处于二手市场高关注区间。若近期有换车打算，现在出手资金回笼比例高；若继续自用，未来 1 年预计再贬值约 ${nextDrop} 万元。一般建议在残值率跌破 ${threshold}% 前评估置换。`,
    adviceKeepTitle: '折旧趋缓期：继续再开几年更划算',
    adviceKeepBody: (ret, threshold, nextDrop) =>
      `当前残值率 ${ret.toFixed(1)}%，前期快速折旧期已过，未来 1 年预计贬值约 ${nextDrop} 万元，年均分摊成本明显下降。若无刚性换车需求，继续持有 2–3 年通常更划算；当残值率低于 ${threshold}% 或维保明显增多时再考虑出手。`,
    adviceSellTitle: '低残值阶段：建议择机出手或开到报废',
    adviceSellBody: (ret, threshold) =>
      `当前残值率已低于 ${threshold}%（约 ${ret.toFixed(1)}%），每年绝对贬值额已较小，但老车故障与维保概率上升。若车况稳定且年维修花费低，继续代步最省钱；若想省心或维修开支偏高，趁仍好出手时尽早置换更合适。`,
    adviceMajorAccidentNote:
      '大事故记录会显著压低市场成交价（模型按 68% 系数大幅扣减）并影响流通速度，交易时务必如实披露并结合专业检测报价。',
    adviceNearNewNote:
      '车龄接近 0 年的准新车：实际二手行情通常还会扣除购置税、上牌费及过户折价，具体以本地车商报价为准。',
    kpiEstimatedValue: '估算当前残值',
    kpiEstimatedSub: wan => `约 ${wan} 万元`,
    kpiRetentionRate: '综合残值率',
    kpiRetentionSub: (a, m, c, acc) =>
      `车龄 ${a}% × 里程 ${m}% × 车况 ${c}% × 事故 ${acc}%`,
    kpiCumulativeDep: '累计贬值金额',
    kpiCumulativeSub: orig => `较新车价 ${orig} 万元`,
    kpiAnnualDep: '年均贬值金额',
    kpiAnnualSubZeroAge: '车龄为 0 年（准新车基准）',
    kpiAnnualSubYears: (yrs, nextDrop) =>
      `已使用 ${yrs} 年 · 未来 1 年预计再跌 ${nextDrop} 万元`,
    conditionRangeTitle: '不同车况下的残值区间',
    conditionRangeSub: (minW, maxW) => `估值区间：${minW} – ${maxW} 万元`,
    currentTag: '当前车况',
    chartTitle: '按年残值走势图（第 0–N 年）',
    chartSubtitle: '对比品牌标准折旧曲线与当前车况/里程推算走势（虚线为 40% 建议出手警戒线）',
    chartLegendStandard: '品牌标准曲线（良好）',
    chartLegendProjected: '当前车况推算曲线',
    chartLegendThreshold: '40% 建议出手参考线',
    chartLegendCurrent: age => `当前位置（${age}年）`,
    chartYAxisLabel: '车辆残值（万元）',
    chartYearTick: y => `第${y}年`,
    tableTitle: '第 0–N 年残值明细表',
    tableShowAll: '展开全部年份',
    tableCollapse: '收起部分年份',
    colYear: '车龄',
    colStandardVal: '品牌标准残值',
    colStandardRate: '标准残值率',
    colProjectedVal: '当前条件推算',
    colProjectedRate: '推算残值率',
    colCumulativeDep: '累计贬值',
    disclaimerTitle: '模型说明与免责声明',
    disclaimerBullets: [
      '本工具基于参数化折旧衰减模型与主流品牌保值率参考档位（按年均 1.5 万公里标准里程、车况系数与事故扣减系数综合测算）。',
      '实际二手车成交价受具体车型配置、颜色、过户次数、维保记录、区域供需及实车检测结果影响较大。',
      '所有估算结果仅供参考，不作为正式评估报告或交易报价依据，实际成交请以专业检测与市场行情为准。',
    ],
    yuanUnit: '元',
    wanYuanUnit: '万元',
    yuanPerYear: '元/年',
    copySummary: {
      header: '二手车残值估算结果（DevToolBox）',
      priceLine: (orig, tier, age, mile) =>
        `新车价：${orig} 万元 | 品牌档：${tier} | 车龄：${age} 年 | 里程：${mile} 万公里`,
      condAccLine: (cond, acc) => `车况：${cond} | 事故记录：${acc}`,
      valueLine: (valY, valW, rate) =>
        `估算残值：${valY} 元（${valW} 万元）| 残值率：${rate}%`,
      depLine: (cumW, annY) =>
        `累计贬值：${cumW} 万元 | 年均贬值：${annY} 元/年`,
      rangeLine: (minW, maxW) => `不同车况估值区间：${minW} – ${maxW} 万元`,
      note: '注：估算基于折旧模型与品牌保值率参考，实际成交价以车况检测与市场行情为准，结果仅供参考。',
    },
  }
}

export default function UsedCarValueEstimator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [unit, setUnit] = useState<AmountUnit>(DEFAULT_PRESET.unit)
  const [priceInput, setPriceInput] = useState<string>(DEFAULT_PRESET.price)
  const [brandTier, setBrandTier] = useState<BrandRetentionTier>(DEFAULT_PRESET.brandTier)
  const [customRetention, setCustomRetention] = useState<string>(DEFAULT_PRESET.customRetention)
  const [ageInput, setAgeInput] = useState<string>(DEFAULT_PRESET.age)
  const [mileageInput, setMileageInput] = useState<string>(DEFAULT_PRESET.mileage)
  const [condition, setCondition] = useState<VehicleCondition>(DEFAULT_PRESET.condition)
  const [accident, setAccident] = useState<AccidentRecord>(DEFAULT_PRESET.accident)
  const [showAllRows, setShowAllRows] = useState<boolean>(false)

  const outcome = useMemo(
    () =>
      calculateUsedCarValue({
        originalPriceInput: priceInput,
        unit,
        brandTier,
        customThreeYearRetentionInput: customRetention,
        ageYearsInput: ageInput,
        mileageWanKmInput: mileageInput,
        condition,
        accident,
      }),
    [priceInput, unit, brandTier, customRetention, ageInput, mileageInput, condition, accident]
  )

  const handleUnitChange = (nextUnit: AmountUnit) => {
    if (nextUnit === unit) return
    const factor = nextUnit === 'yuan' ? 10_000 : 1 / 10_000
    setPriceInput(prev => scalePriceInput(prev, factor))
    setUnit(nextUnit)
  }

  const applyPreset = (p: ScenarioPreset) => {
    setUnit(p.unit)
    setPriceInput(p.price)
    setBrandTier(p.brandTier)
    setCustomRetention(p.customRetention)
    setAgeInput(p.age)
    setMileageInput(p.mileage)
    setCondition(p.condition)
    setAccident(p.accident)
  }

  const clearAll = () => {
    setPriceInput('')
    setAgeInput('')
    setMileageInput('')
    if (brandTier === 'custom') {
      setCustomRetention('')
    }
  }

  const expectedMileagePreview = useMemo(() => {
    const a = Number(ageInput)
    if (!Number.isFinite(a) || a < 0) return null
    return Math.round(a * 1.5 * 100) / 100
  }, [ageInput])

  const displayedRows = useMemo(() => {
    if (!('data' in outcome)) return []
    const rows = outcome.data.yearlySeries
    if (showAllRows || rows.length <= 12) return rows
    return [...rows.slice(0, 8), rows[rows.length - 1]]
  }, [outcome, showAllRows])

  const copyText = useMemo(() => {
    if (!('data' in outcome)) return ''
    const d = outcome.data
    return [
      ui.copySummary.header,
      ui.copySummary.priceLine(
        formatWan(d.originalPriceYuan),
        ui.brandTiers[d.brandTier].title,
        d.ageYears,
        d.mileageWanKm
      ),
      ui.copySummary.condAccLine(
        ui.conditions[d.condition].title,
        ui.accidents[d.accident].title
      ),
      ui.copySummary.valueLine(
        formatMoney(d.estimatedValueYuan),
        formatWan(d.estimatedValueYuan),
        d.retentionPercent
      ),
      ui.copySummary.depLine(
        formatWan(d.cumulativeDepreciationYuan),
        formatMoney(d.annualDepreciationYuan)
      ),
      ui.copySummary.rangeLine(
        formatWan(d.minConditionValueYuan),
        formatWan(d.maxConditionValueYuan)
      ),
      ui.copySummary.note,
    ].join('\n')
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-950/40 dark:hover:text-orange-400 transition-colors"
              >
                {p.label[language]}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <Car className="w-4 h-4 text-orange-500" />
              <h2>{ui.vehicleCardTitle}</h2>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{ui.unitLabel}:</span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleUnitChange('wan')}
                  className={`px-2.5 py-1 font-medium transition-colors ${
                    unit === 'wan'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.unitWan}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('yuan')}
                  className={`px-2.5 py-1 font-medium transition-colors ${
                    unit === 'yuan'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.unitYuan}
                </button>
              </div>
            </div>
          </div>

          {/* Row 1: Price, Age, Mileage */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Original Price */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.priceLabel(unit)}
              </label>
              <input
                type="number"
                step={unit === 'wan' ? '0.5' : '1000'}
                min="0"
                value={priceInput}
                onChange={e => setPriceInput(e.target.value)}
                placeholder={ui.pricePlaceholder(unit)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {PRICE_CHIPS_WAN.map(w => {
                  const target = unit === 'wan' ? w : String(Number(w) * 10_000)
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setPriceInput(target)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                        priceInput === target
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {w}{ui.wanYuanUnit === '×10k CNY' ? '0k' : '万'}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Age */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.ageLabel} ({ui.ageUnit})
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max={MAX_AGE_YEARS}
                value={ageInput}
                onChange={e => setAgeInput(e.target.value)}
                placeholder="3"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {AGE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAgeInput(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      ageInput === v
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}{ui.ageUnit === 'years' ? 'y' : '年'}
                  </button>
                ))}
              </div>
            </div>

            {/* Mileage */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.mileageLabel} ({ui.mileageUnit})
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max={MAX_MILEAGE_WAN_KM}
                value={mileageInput}
                onChange={e => setMileageInput(e.target.value)}
                placeholder="5"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {MILEAGE_CHIPS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setMileageInput(v)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      mileageInput === v
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {v}{ui.mileageUnit === '×10,000 km' ? 'w' : '万'}
                  </button>
                ))}
              </div>
              {expectedMileagePreview !== null && (
                <span className="mt-1 block text-[11px] text-gray-400">
                  {ui.mileageHint(expectedMileagePreview)}
                </span>
              )}
            </div>
          </div>

          {/* Brand Retention Tier */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
              {ui.brandTierLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {(
                ['high', 'mid_german', 'mass_domestic', 'ev_fast', 'custom'] as BrandRetentionTier[]
              ).map(tier => {
                const active = brandTier === tier
                const info = ui.brandTiers[tier]
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => {
                      setBrandTier(tier)
                      if (tier !== 'custom') {
                        setCustomRetention(String(BRAND_TIER_THREE_YEAR_RETENTION[tier]))
                      }
                    }}
                    className={`text-left rounded-lg border p-3 transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/50 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-700 dark:text-orange-300'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {info.title}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-2">
                        {info.examples}
                      </span>
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium ${
                          active
                            ? 'bg-orange-500 text-white'
                            : 'bg-gray-200/80 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {info.badge}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            {brandTier === 'custom' && (
              <div className="pt-1 max-w-xs">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.customRetentionLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min="20"
                  max="95"
                  value={customRetention}
                  onChange={e => setCustomRetention(e.target.value)}
                  placeholder="65"
                  className="w-full px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <span className="mt-0.5 block text-[11px] text-gray-400">
                  {ui.customRetentionHint}
                </span>
              </div>
            )}
          </div>

          {/* Condition & Accident */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Condition */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                <Gauge className="w-3.5 h-3.5 text-blue-500" />
                <span>{ui.conditionLabel}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['excellent', 'good', 'fair', 'poor'] as VehicleCondition[]).map(c => {
                  const active = condition === c
                  const info = ui.conditions[c]
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCondition(c)}
                      className={`text-left rounded-lg border p-2.5 transition-colors ${
                        active
                          ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/50 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-blue-700 dark:text-blue-300'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {info.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                        {info.hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Accident */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                <span>{ui.accidentLabel}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['none', 'minor', 'major'] as AccidentRecord[]).map(a => {
                  const active = accident === a
                  const info = ui.accidents[a]
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAccident(a)}
                      className={`text-left rounded-lg border p-2.5 transition-colors ${
                        active
                          ? a === 'major'
                            ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30'
                            : 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-950/50 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? a === 'major'
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-emerald-700 dark:text-emerald-300'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {info.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                        {info.hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{ui.validationTitle}</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-xs sm:text-sm">
              {outcome.errors.map((err, i) => (
                <li key={`${err.code}-${i}`}>{ui.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Results */}
        {'data' in outcome && (
          <>
            {/* Conclusion Banner */}
            <div
              className={`rounded-xl border p-4 flex items-start gap-3 ${
                outcome.data.advicePhase === 'prime_resale'
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100'
                  : outcome.data.advicePhase === 'keep_driving'
                  ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20 text-blue-900 dark:text-blue-100'
                  : 'border-orange-200 dark:border-orange-900/60 bg-orange-50/60 dark:bg-orange-950/20 text-orange-900 dark:text-orange-100'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
              <div className="space-y-1 text-sm">
                <div className="font-semibold">
                  {ui.conclusionTitle} ·{' '}
                  {outcome.data.advicePhase === 'prime_resale'
                    ? ui.advicePrimeTitle
                    : outcome.data.advicePhase === 'keep_driving'
                    ? ui.adviceKeepTitle
                    : ui.adviceSellTitle}
                </div>
                <p className="text-xs sm:text-sm">
                  {outcome.data.advicePhase === 'prime_resale'
                    ? ui.advicePrimeBody(
                        outcome.data.retentionPercent,
                        outcome.data.suggestedSellThresholdPercent,
                        formatWan(outcome.data.nextYearDepreciationYuan)
                      )
                    : outcome.data.advicePhase === 'keep_driving'
                    ? ui.adviceKeepBody(
                        outcome.data.retentionPercent,
                        outcome.data.suggestedSellThresholdPercent,
                        formatWan(outcome.data.nextYearDepreciationYuan)
                      )
                    : ui.adviceSellBody(
                        outcome.data.retentionPercent,
                        outcome.data.suggestedSellThresholdPercent
                      )}
                </p>
                {outcome.data.hasMajorAccident && (
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    {ui.adviceMajorAccidentNote}
                  </p>
                )}
                {outcome.data.isNearNew && (
                  <p className="text-xs opacity-90">{ui.adviceNearNewNote}</p>
                )}
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiEstimatedValue}
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  {formatMoney(outcome.data.estimatedValueYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanUnit}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiEstimatedSub(formatWan(outcome.data.estimatedValueYuan))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiRetentionRate}
                </div>
                <div
                  className={`mt-1 text-xl font-bold font-mono ${
                    outcome.data.retentionPercent >= 60
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : outcome.data.retentionPercent >= 40
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {outcome.data.retentionPercent.toFixed(2)}%
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiRetentionSub(
                    outcome.data.ageFactor,
                    outcome.data.mileageFactor,
                    outcome.data.conditionFactor,
                    outcome.data.accidentFactor
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiCumulativeDep}
                </div>
                <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatMoney(outcome.data.cumulativeDepreciationYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanUnit}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiCumulativeSub(formatWan(outcome.data.originalPriceYuan))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiAnnualDep}</div>
                <div className="mt-1 text-xl font-bold font-mono text-purple-600 dark:text-purple-400">
                  {formatMoney(outcome.data.annualDepreciationYuan)}{' '}
                  <span className="text-xs font-normal">{ui.yuanPerYear}</span>
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {outcome.data.ageYears <= 0
                    ? ui.kpiAnnualSubZeroAge
                    : ui.kpiAnnualSubYears(
                        outcome.data.ageYears,
                        formatWan(outcome.data.nextYearDepreciationYuan)
                      )}
                </div>
              </div>
            </div>

            {/* Condition Range Breakdown */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                  <TrendingDown className="w-4 h-4 text-blue-500" />
                  <h3>{ui.conditionRangeTitle}</h3>
                </div>
                <span className="text-xs font-mono font-medium text-blue-600 dark:text-blue-400">
                  {ui.conditionRangeSub(
                    formatWan(outcome.data.minConditionValueYuan),
                    formatWan(outcome.data.maxConditionValueYuan)
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {outcome.data.conditionRange.map(item => {
                  const isCurrent = item.condition === outcome.data.condition
                  const info = ui.conditions[item.condition]
                  const barPct =
                    outcome.data.maxConditionValueYuan > 0
                      ? (item.estimatedValueYuan / outcome.data.maxConditionValueYuan) * 100
                      : 0
                  return (
                    <div
                      key={item.condition}
                      className={`rounded-lg border p-3.5 space-y-2 ${
                        isCurrent
                          ? 'border-orange-500 bg-orange-50/60 dark:bg-orange-950/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                          {info.title} ({Math.round(item.factor * 100)}%)
                        </span>
                        {isCurrent && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-orange-500 text-white">
                            {ui.currentTag}
                          </span>
                        )}
                      </div>
                      <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                        {formatWan(item.estimatedValueYuan)}{' '}
                        <span className="text-xs font-normal text-gray-500">{ui.wanYuanUnit}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                        <span>{formatMoney(item.estimatedValueYuan)} {ui.yuanUnit}</span>
                        <span>{item.retentionPercent.toFixed(1)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isCurrent ? 'bg-orange-500' : 'bg-blue-500/70'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, barPct)).toFixed(1)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Residual Curve SVG Chart */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                    <LineChart className="w-4 h-4 text-orange-500" />
                    <h3>{ui.chartTitle}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.chartSubtitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-blue-500 inline-block rounded" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {ui.chartLegendStandard}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-orange-500 inline-block rounded" />
                    <span className="text-gray-600 dark:text-gray-300">
                      {ui.chartLegendProjected}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-500 inline-block" />
                    <span className="text-rose-600 dark:text-rose-400">
                      {ui.chartLegendThreshold}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {ui.chartLegendCurrent(outcome.data.ageYears)}
                    </span>
                  </span>
                </div>
              </div>

              <ResidualValueSvgChart
                series={outcome.data.yearlySeries}
                originalPriceYuan={outcome.data.originalPriceYuan}
                currentAge={outcome.data.ageYears}
                currentValueYuan={outcome.data.estimatedValueYuan}
                thresholdPercent={outcome.data.suggestedSellThresholdPercent}
                yAxisLabel={ui.chartYAxisLabel}
                yearTick={ui.chartYearTick}
              />
            </div>

            {/* Yearly Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h3>
                {outcome.data.yearlySeries.length > 12 && (
                  <button
                    type="button"
                    onClick={() => setShowAllRows(v => !v)}
                    className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    {showAllRows ? ui.tableCollapse : ui.tableShowAll}
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">{ui.colYear}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colStandardVal}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colStandardRate}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colProjectedVal}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colProjectedRate}</th>
                      <th className="px-4 py-2.5 text-right font-medium">{ui.colCumulativeDep}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono">
                    {displayedRows.map(row => {
                      const isCurrentYear = Math.round(outcome.data.ageYears) === row.year
                      const cumDep = Math.max(
                        0,
                        outcome.data.originalPriceYuan - row.projectedValueYuan
                      )
                      return (
                        <tr
                          key={row.year}
                          className={
                            isCurrentYear
                              ? 'bg-orange-50/70 dark:bg-orange-950/20'
                              : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/40'
                          }
                        >
                          <td className="px-4 py-2 font-sans text-gray-700 dark:text-gray-300 font-medium">
                            {ui.chartYearTick(row.year)}
                          </td>
                          <td className="px-4 py-2 text-right text-blue-600 dark:text-blue-400">
                            {formatWan(row.standardValueYuan)} {ui.wanYuanUnit}
                          </td>
                          <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-400">
                            {row.standardRetentionPercent.toFixed(1)}%
                          </td>
                          <td className="px-4 py-2 text-right text-orange-600 dark:text-orange-400 font-semibold">
                            {formatWan(row.projectedValueYuan)} {ui.wanYuanUnit}
                          </td>
                          <td className="px-4 py-2 text-right text-gray-700 dark:text-gray-300">
                            {row.projectedRetentionPercent.toFixed(1)}%
                          </td>
                          <td className="px-4 py-2 text-right text-gray-600 dark:text-gray-400">
                            {formatWan(cumDep)} {ui.wanYuanUnit}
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
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <ul className="list-disc pl-4 space-y-0.5">
              {ui.disclaimerBullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

function ResidualValueSvgChart({
  series,
  originalPriceYuan,
  currentAge,
  currentValueYuan,
  thresholdPercent,
  yAxisLabel,
  yearTick,
}: {
  series: YearlyResidualPoint[]
  originalPriceYuan: number
  currentAge: number
  currentValueYuan: number
  thresholdPercent: number
  yAxisLabel: string
  yearTick: (y: number) => string
}) {
  const width = 680
  const height = 260
  const padLeft = 64
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const maxYear = series.length > 0 ? series[series.length - 1].year : 10
  const yMaxWan = Math.max(0.5, originalPriceYuan / 10_000)

  const toY = (valWan: number) => padTop + ((yMaxWan - valWan) / yMaxWan) * innerH
  const toX = (year: number) =>
    maxYear <= 0 ? padLeft : padLeft + (year / maxYear) * innerW

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(ratio => Math.round(ratio * yMaxWan * 100) / 100)

  const standardPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(s.standardValueYuan / 10_000).toFixed(1)}`)
    .join(' ')
  const projectedPoints = series
    .map(s => `${toX(s.year).toFixed(1)},${toY(s.projectedValueYuan / 10_000).toFixed(1)}`)
    .join(' ')

  const xTickIndices = useMemo(() => {
    const count = series.length
    if (count <= 8) return series.map((_, idx) => idx)
    const step = Math.ceil((count - 1) / 6)
    const indices: number[] = []
    for (let i = 0; i < count; i += step) {
      indices.push(i)
    }
    if (indices[indices.length - 1] !== count - 1) {
      indices.push(count - 1)
    }
    return indices
  }, [series])

  const thresholdY = toY((originalPriceYuan * (thresholdPercent / 100)) / 10_000)
  const clampedAge = Math.min(maxYear, Math.max(0, currentAge))
  const currentX = toX(clampedAge)
  const currentY = toY(currentValueYuan / 10_000)

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {/* Grid lines & Y labels */}
        {yTicks.map((val, i) => {
          const y = toY(val)
          return (
            <g key={i}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={i === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {val.toLocaleString('en-US')}
              </text>
            </g>
          )
        })}

        {/* 40% threshold line */}
        <line
          x1={padLeft}
          y1={thresholdY}
          x2={width - padRight}
          y2={thresholdY}
          stroke="#f43f5e"
          strokeWidth="1.3"
          strokeDasharray="5 4"
        />

        {/* X axis ticks */}
        {xTickIndices.map(idx => (
          <text
            key={idx}
            x={toX(series[idx].year)}
            y={height - 10}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {yearTick(series[idx].year)}
          </text>
        ))}

        {/* Lines */}
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeOpacity="0.75"
          points={standardPoints}
        />
        <polyline
          fill="none"
          stroke="#f97316"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={projectedPoints}
        />

        {/* Points */}
        {series.map(s => (
          <g key={s.year}>
            <circle
              cx={toX(s.year)}
              cy={toY(s.standardValueYuan / 10_000)}
              r={2.5}
              fill="#3b82f6"
              fillOpacity="0.8"
            />
            <circle
              cx={toX(s.year)}
              cy={toY(s.projectedValueYuan / 10_000)}
              r={3}
              fill="#f97316"
            />
          </g>
        ))}

        {/* Current age highlight */}
        <line
          x1={currentX}
          y1={padTop}
          x2={currentX}
          y2={padTop + innerH}
          stroke="#10b981"
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <circle
          cx={currentX}
          cy={currentY}
          r={5.5}
          fill="#10b981"
          stroke="#ffffff"
          strokeWidth="2"
        />
      </svg>
    </div>
  )
}
